import { storyById, audioUrl, cover, linksOf, partsOf, hasParts } from './data.js';
import { setPlayer, state } from './store.js';

/*
 * Casting (Google Nest, Chromecast): the phone hands the speaker the audio's address, and the speaker
 * fetches it by itself; the app only keeps the remote control. The official Web Sender SDK is loaded on
 * the first Cast click, never before, so nothing reaches Google until someone asks for the speaker.
 * The default media receiver plays the direct files and the HLS streams, which is every link except
 * YouTube; the dock sends a YouTube-only recording to the YouTube Music app instead, which is allowed
 * to play it.
 * While casting, the speaker is the clock: the poll below feeds the same tick() the local engines use,
 * so the progress bar, the saved position, the end of a story side or part and the sleep timer keep working.
 */
const noop = () => {};
const hooks = { tick: noop, finish: noop, savePos: noop, applyVolume: noop, stopEngines: noop, play: noop, playhead: () => 0 };
let pollMs = 1000, noteMs = 4000, sdkMs = 8000;
let sdk, ctx, session, media, pollCast, noteTimer, starting = false, wantPlaying = false, shown = null;
let manualStop = false, reqId = 1, castGen = 0, castFloor = 0, intentAt = 0;

export function bindPlayer(h = {}) {
  Object.assign(hooks, h);
  if (h.pollMs) pollMs = h.pollMs;
  if (h.noteMs) noteMs = h.noteMs;
  if (h.sdkMs) sdkMs = h.sdkMs;
}

const getChromeCast = () => globalThis.chrome?.cast || globalThis.window?.chrome?.cast;
const getCastFramework = () => globalThis.cast?.framework || globalThis.window?.cast?.framework;

// The media object's own command methods (pause, play, seek) go through a channel that is dead on this
// sender: their callbacks never fire and the commands never arrive. The session's raw message channel
// works, and the media protocol's message types are bare PAUSE/PLAY/SEEK/STOP (anything else the
// receiver acknowledges and ignores), so every control goes through here.
function mediaCmd(type, extra) {
  const m = liveMedia() || media;
  if (!session || !m) return;
  session.sendMessage('urn:x-cast:com.google.cast.media', { type, requestId: reqId++, mediaSessionId: m.mediaSessionId, ...extra }, noop, noop);
}

export const castable = (l) => l?.type === 'archive' || l?.type === 'audio';
export const isCasting = () => Boolean(session && media);

// a new story picked or the player closed while a cast attempt waits on the device list: that
// attempt is nobody's anymore and must let go of whatever it acquires
export const castAbort = () => { castGen++; };

// what the receiver has to be told the stream is: HLS playlists, then the file's own extension,
// and only for the few archive files without one the catalog type decides
export const contentType = (url, type) => /\.m3u8(\?|$)/i.test(url) ? 'application/vnd.apple.mpegurl'
  : /\.(mp4|m4a)(\?|$)/i.test(url) ? 'audio/mp4'
  : /\.mp3(\?|$)/i.test(url) ? 'audio/mpeg'
  : type === 'archive' ? 'audio/mp4' : 'audio/mpeg';

function loadSdk() {
  return (sdk ||= new Promise((res) => {
    let done = false;
    let timer = null;
    const over = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      res(Boolean(ok) && Boolean(getChromeCast()));
    };
    if (typeof window === 'undefined' || typeof document === 'undefined') return over(false);
    window.__onGCastApiAvailable = over;
    const s = document.createElement('script');
    s.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    s.onerror = () => over(false);
    document.head.append(s);
    // a blocked script must not leave the button waiting forever (the YouTube API is capped the same way)
    timer = setTimeout(() => over(false), sdkMs);
  }));
}

function note(code) {
  clearTimeout(noteTimer);
  setPlayer({ castNote: code });
  noteTimer = setTimeout(() => { noteTimer = null; setPlayer({ castNote: null }); }, noteMs);
}

function drop() {
  clearInterval(pollCast);
  pollCast = null;
  media = null;
  wantPlaying = false;
  shown = null;
  intentAt = 0;
}

// the speaker walked away (the Google Home app, another cast client, an error): the phone goes back to
// being the player, quietly paused where the speaker left off
function gone() {
  if (manualStop) return; // stopCasting already handed the phone back; leaving the session fires this too
  drop();
  session = null;
  castFloor = 0;
  const ended = state.player.status === 'ended';
  setPlayer(ended ? { cast: false } : { cast: false, status: 'paused' });
  if (!ended) hooks.savePos();
}

// The media handle loadMedia hands back is a snapshot: it goes stale immediately, answers nothing and
// commands sent through it vanish (seen live: session.media[0] ticks along while the snapshot sits
// frozen at IDLE/0). The live object lives in session.media and keeps itself current, so every second
// we re-resolve it and drive the player from its own fields; update listeners, attached once per
// object, only speed things up. A fresh LOAD's mediaSessionId is the floor: while the speaker swaps
// stories the previous one may still sit un-idled in session.media, and its clock must not be fed to
// the story the listener is now about.
const liveSet = new WeakSet();
const liveMedia = () => {
  const arr = ((session && (session.media || (typeof session.getMediaSession === 'function' ? [session.getMediaSession()].filter(Boolean) : []))) || [])
    .filter((x) => x && !(x.mediaSessionId < castFloor));
  return arr.find((x) => !x.idleReason) || arr[arr.length - 1] || null;
};

function follow() {
  drop();
  wantPlaying = true; // LoadRequest.autoplay: the story starts rolling on the speaker
  let prev; // the last playerState seen on the speaker
  const poll = () => {
    if (state.player.status === 'ended') return;
    const m = liveMedia();
    if (!m) return;
    if (m !== media) {
      media = m;
      if (!liveSet.has(m)) {
        liveSet.add(m);
        m.addUpdateListener((alive) => {
          if (media !== m) return;
          if (!alive) return gone();
          poll(); // something moved: refresh right away instead of waiting for the next second
        });
      }
    }
    const cc = getChromeCast();
    const S = cc.media.PlayerState;
    if (m.playerState && m.playerState !== prev) {
      prev = m.playerState;
      // whatever the speaker says outranks the last intent we had: pausing from Google Home
      // or another app shows up here within a second and steers the seek resume state with it
      if (prev === S.PLAYING || prev === S.BUFFERING) wantPlaying = true;
      else if (prev === S.PAUSED) { wantPlaying = false; hooks.savePos(); }
      else if (prev === S.IDLE) {
        if (m.idleReason === cc.media.IdleReason.FINISHED) return hooks.finish();
        // the receiver gave up on the story rather than finishing it: hand the phone back at the
        // playhead instead of leaving two silences behind an error chip
        note('castErr');
        const { id, part, link } = state.player;
        const cur = hooks.playhead();
        stopCasting();
        return id ? hooks.play(id, cur, link, part) : setPlayer({ status: 'error', error: 'playErr' });
      }
    }
    // a command the receiver ignored leaves the dock corrected but the intent wrong (a Pause that
    // never landed, say); once an in-flight command can no longer be blamed — the grace past the
    // last intent — the receiver's own state becomes the intent again, so the next Pause click
    // means Pause rather than the undo of a flip nobody heard, and a seek carries the truth
    if ((prev === S.PLAYING || prev === S.PAUSED) && Date.now() - intentAt > 3000) wantPlaying = prev === S.PLAYING;
    // shown mirrors what the dock shows, optimistic flips included, so a command the speaker
    // never honoured is corrected on the next poll instead of sticking on screen
    const want = prev === S.PLAYING ? 'playing' : prev === S.PAUSED ? 'paused' : prev === S.BUFFERING ? 'loading' : shown;
    if (want && want !== shown) { shown = want; setPlayer({ status: want }); }
    const time = m.getEstimatedTime?.() ?? m.currentTime ?? 0;
    const dur = m.duration || m.media?.contentDuration || 0;
    if (time > 0 || prev === S.PLAYING || prev === S.PAUSED) hooks.tick(time, dur || undefined);
  };
  pollCast = setInterval(poll, pollMs);
  poll();
}

async function loadMedia(v, partIdx, linkIdx, at) {
  const l = linksOf(v, partIdx)[linkIdx];
  if (!l) throw new Error('no_link');
  const url = audioUrl(l);
  const cc = getChromeCast();
  const info = new cc.media.MediaInfo(url, contentType(url, l.type));
  info.streamType = cc.media.StreamType.BUFFERED; // seek works on a plain file
  const md = new cc.media.GenericMediaMetadata();
  const storyTitle = storyById.get(v.storyId)?.title || v.title;
  const pt = hasParts(v) ? partsOf(v)[partIdx] : null;
  md.title = pt ? `${storyTitle} · ${pt.title}` : storyTitle;
  md.subtitle = v.title;
  const img = cover(v, 360, 'jpg');
  if (img) md.images = [{ url: img }];
  info.metadata = md;
  const req = new cc.media.LoadRequest(info);
  req.currentTime = Math.max(0, Math.floor(at || 0)); // the story side of a shared record starts here
  req.autoplay = true;
  return new Promise((res, rej) => session.loadMedia(req, res, rej));
}

export async function startCasting(v, partIdx, linkIdx, at) {
  if (starting) return;
  starting = true;
  const gen = ++castGen; // the device list stays open as long as the human takes: by the time it
  const stale = () => gen !== castGen; // closes, the player may be closed or singing another story
  manualStop = false; // a fresh cast: gone() watches the speaker again
  castFloor = 0; // a new session numbers its media from the start
  const startAt = Date.now();
  // the speaker takes over the phone: the local engine stops the moment the device list opens,
  // otherwise the story plays twice and the two clocks fight over the progress bar
  const resume = state.player.status === 'playing' || state.player.status === 'loading';
  hooks.savePos();
  hooks.stopEngines();
  const off = () => { if (!stale() && resume) hooks.play(v.id, at, linkIdx, partIdx); }; // the phone sings on
  const release = () => { // an attempt nobody waits for anymore, but the speaker already answers it
    drop();
    session = null;
    castFloor = 0;
    setPlayer({ cast: false });
    try { ctx?.endCurrentSession(true); } catch {}
  };
  try {
    if (!(await loadSdk())) { note('castUnavailable'); return off(); }
    ctx ||= getCastFramework()?.CastContext?.getInstance();
    if (!ctx) { note('castUnavailable'); return off(); }
    const cc = getChromeCast();
    // the context must be initialized before it will open a session; without this requestSession
    // rejects with an empty error on some platforms
    ctx.setOptions({
      receiverApplicationId: cc.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
      autoJoinPolicy: cc.AutoJoinPolicy.ORIGIN_SCOPED,
    });
    // an open session from a tab reloaded earlier is joined quietly, without the device list.
    // requestSession() on the wire resolves with null and getCurrentSession() answers with a thin
    // wrapper; the plain session with the media API (addUpdateListener, loadMedia) is under getSessionObj
    if (!ctx.getCurrentSession()) await ctx.requestSession();
    if (stale()) return release();
    const fw = ctx.getCurrentSession();
    session = typeof fw?.addUpdateListener === 'function' ? fw : fw?.getSessionObj?.();
    if (!session) { note('castUnavailable'); return off(); }
    const s = session;
    // the session can also fall ill without dying: the framework reports a disconnected state while
    // the listener itself still answers alive. Bare string on purpose: the enums live on the old
    // chrome.cast namespace, which is undefined when this listener fires early (seen live)
    session.addUpdateListener((alive) => { if (!alive || s.getSessionState?.() === 'disconnected') gone(); });
    const snap = await loadMedia(v, partIdx, linkIdx, at);
    castFloor = snap?.mediaSessionId || castFloor; // the clock follows this media, never the previous one
    if (stale()) return release();
    const pausedDuringOpen = intentAt > startAt;
    follow();
    setPlayer({ cast: true });
    hooks.applyVolume();
    // the sleep timer (or anything else) paused the story while the device list was open — the
    // speaker must respect that too, not autoplay the kid to sleep with a story it never asked for
    if (pausedDuringOpen) castPause();
  } catch (e) {
    if (stale()) return;
    // the framework rejects with a bare code string, the old API with an error object
    const code = typeof e === 'string' ? e : e?.code;
    // closing the device list, or finding none in it, is not something to complain about; a speaker
    // that refuses the load is the speaker's problem, not the source's: the phone carries on
    if (code !== 'cancel' && code !== 'no_devices_available') note('castErr');
    off();
  } finally {
    starting = false;
  }
}

// a new story, part, or another link picked while casting: same session, new media
export async function recast(v, partIdx, linkIdx, at) {
  const gen = ++castGen;
  const stale = () => gen !== castGen;
  clearInterval(pollCast);
  pollCast = null;
  try {
    const snap = await loadMedia(v, partIdx, linkIdx, at);
    if (stale()) return;
    castFloor = snap?.mediaSessionId || castFloor;
    follow();
    hooks.applyVolume();
  } catch {
    if (stale()) return;
    // the speaker refused the new story and may still be playing the old one: leave exactly one
    // silence, not two — the old media is stopped, the session released, the phone carries the
    // new story from the picked position
    note('castErr');
    if (session) stopCasting();
    hooks.play(v.id, at, linkIdx, partIdx);
  }
}

export function stopCasting() {
  manualStop = true;
  hooks.savePos(); // where the speaker got to is where the phone picks the story up
  mediaCmd('STOP'); // silence the speaker
  drop();
  session = null;
  castFloor = 0;
  setPlayer({ cast: false });
  // the tab must also leave the session: while Chrome keeps it attached to the (now silent)
  // speaker, the phone's own audio can vanish into that route and nothing plays locally
  try { ctx?.endCurrentSession(true); } catch {}
}

export function castToggle() {
  if (!session || !media) return;
  // the speaker's answer arrives with delay, so we flip our intent and the dock on the spot and send
  // the matching command; the polled state corrects both when it says otherwise (Google Home)
  wantPlaying = !wantPlaying;
  intentAt = Date.now();
  shown = wantPlaying ? 'playing' : 'paused';
  setPlayer({ status: shown });
  if (!wantPlaying) hooks.savePos();
  mediaCmd(wantPlaying ? 'PLAY' : 'PAUSE');
}

// also the sleep timer's hand: while the device list is still open there is nothing to pause yet,
// but the recorded intent tells startCasting to load the story paused instead of rolling
export const castPause = () => {
  wantPlaying = false;
  intentAt = Date.now();
  if (!session || !media) return;
  shown = 'paused';
  setPlayer({ status: 'paused' });
  mediaCmd('PAUSE');
};

// the intent decides, never the last report: a seek sent right after Pause must stay paused even
// while the speaker's PAUSED still travels back
export function castSeek(t) {
  if (!media) return;
  intentAt = Date.now();
  mediaCmd('SEEK', { currentTime: Math.max(0, Math.floor(t)), resumeState: wantPlaying ? 'PLAYBACK_START' : 'PLAYBACK_PAUSE' });
}

// one way for now: the slider moves the speaker's volume, not the other way around
export function castVolume(muted, vol) {
  try {
    session?.setReceiverVolumeLevel?.(muted ? 0 : Math.max(0, Math.min(1, vol / 100)), noop, noop);
    session?.setReceiverMuted?.(Boolean(muted), noop, noop);
  } catch {}
}

export function _resetForTest() {
  clearInterval(pollCast);
  clearTimeout(noteTimer);
  pollCast = null;
  noteTimer = null;
  sdk = null;
  ctx = null;
  session = null;
  media = null;
  starting = false;
  wantPlaying = false;
  shown = null;
  manualStop = false;
  reqId = 1;
  castGen = 0;
  castFloor = 0;
  intentAt = 0;
  pollMs = 1000;
  noteMs = 4000;
  sdkMs = 8000;
  Object.assign(hooks, { tick: noop, finish: noop, savePos: noop, applyVolume: noop, stopEngines: noop, play: noop, playhead: () => 0 });
}
