import { useEffect, useRef, useState } from 'preact/hooks';
import { versionById, storyById, sourceById, cover, audioUrl, linkUrl, linkLabel, versions, shuffle, partsOf, linksOf, hasParts, hasNonYoutubeLink, loadStoryShard } from './data.js';
import { spanOf as rawSpanOf, spanEnd as rawSpanEnd, savedPartPos as rawSavedPartPos, savedOffset as rawSavedOffset, findActiveLinkIndex, clampLinkIndex } from './catalog-logic.js';
import { fmtDur, fmtTime } from './i18n.js';
import { state, set, setPlayer, useStore, useT, addHistory, navigate } from './store.js';
import { Icon, Cover, Pick } from './ui.jsx';

/*
 * Two engines, one set of controls:
 *  - archive / audio: plain <audio> on a direct file, or hls.js (native on Safari) for .m3u8 streams.
 *    Everything works: seek, saved position, lock screen, timer.
 *  - youtube: official IFrame API. Play/pause/seek/position/timer work; the video must stay visible,
 *    and phones stop it when the screen locks. We say so instead of pretending.
 * A recording with several links falls back to the next one if a link fails.
 */
let audio, hls, yt, ytHost, ytApi, poll, sleepTimer, lastSave = 0;
let audioActive = false, pendingSeek = null, loadSeq = 0, activeLink = null;
let lastVol = state.volume > 0 ? state.volume : 100;
let ytReady = false, prevYtMuted = null, prevYtVol = null, ytStart = 0, ytCheckedStart = true;
// the next part's video is loading in the same player: the old video's end and time must not finish that part too
let ytSwitching = false;

// time changes every second; keep it out of the main store so pages don't re-render
const clock = { time: 0, duration: 0 };
const clockSubs = new Set();
const partOf = (v, partIdx = state.player.part) => {
  const ps = partsOf(v);
  return ps[Math.max(0, Math.min(partIdx || 0, ps.length - 1))];
};
const spanOf = (v, i = state.player.link, partIdx = state.player.part) => rawSpanOf(v, i, partIdx, state.hideYoutube);
const spanEnd = (v, i = state.player.link, dur = clock.duration, partIdx = state.player.part) => rawSpanEnd(v, i, dur, partIdx, state.hideYoutube);
export function savedPartPos(v, raw = state.pos[v?.id]) {
  return rawSavedPartPos(v, raw, state.hideYoutube);
}
export function savedOffset(v, raw = state.pos[v?.id]) {
  return rawSavedOffset(v, raw, state.hideYoutube);
}
function saveTime(v, partIdx, linkIdx, time) {
  const { start } = spanOf(v, linkIdx, partIdx);
  const rel = Math.max(0, time - start);
  if (hasParts(v)) {
    if (partIdx === 0 && rel <= 5) return;
    const canonical = spanOf(v, 0, partIdx).start + Math.floor(rel);
    const cur = state.pos[v.id];
    if (cur?.p === partIdx && cur?.t === canonical) return; // paused: nothing new to save or redraw
    set({ pos: { ...state.pos, [v.id]: { p: partIdx, t: canonical } } });
    return;
  }
  if (rel <= 5) return;
  const canonical = spanOf(v, 0, 0).start + Math.floor(rel);
  if (state.pos[v.id] === canonical) return;
  set({ pos: { ...state.pos, [v.id]: canonical } });
}
function tick(time, duration) {
  clock.time = time;
  if (duration > 0 && Number.isFinite(duration)) clock.duration = duration;
  clockSubs.forEach((f) => f());
  const p = state.player, v = versionById.get(p.id), { start, end } = spanOf(v, p.link, p.part);
  if (end && time >= end) return finish();
  if (v && Date.now() - lastSave > 15000 && time > start + 5) { lastSave = Date.now(); saveTime(v, p.part, p.link, time); }
  if (p.sleepAt) applyVolume();
}
export function useClock() {
  const [, f] = useState(0);
  useEffect(() => { const g = () => f((n) => n + 1); clockSubs.add(g); return () => clockSubs.delete(g); }, []);
  return clock;
}

const isAudio = (t) => t === 'archive' || t === 'audio';
const castable = (l) => isAudio(l?.type);
const isHls = (url) => /\.m3u8(\?|$)/i.test(url || '');
const isPlayable = (l) => isAudio(l?.type) || l?.type === 'youtube';
const playhead = () => clock.time;
let castMod = null, castLoad = null, castReqGen = 0;
const isCasting = () => Boolean(castMod?.isCasting());
function loadCast() {
  return (castLoad ||= import('./cast.js').then((m) => {
    m.bindPlayer({ tick, finish, savePos, applyVolume, stopEngines, play, playhead });
    castMod = m;
    return m;
  }, (e) => {
    castLoad = null;
    throw e;
  }));
}
async function startCast(v, partIdx, linkIdx, at) {
  const gen = ++castReqGen;
  try {
    const m = await loadCast();
    if (gen !== castReqGen) return;
    return m.startCasting(v, partIdx, linkIdx, at);
  } catch {
    setPlayer({ castNote: 'castErr' });
    setTimeout(() => { if (state.player.castNote === 'castErr') setPlayer({ castNote: null }); }, 4000);
  }
}
function abortCast() {
  castReqGen++;
  castMod?.castAbort();
}
function stopCast() {
  castMod?.stopCasting();
}
const playbackError = (status) => status === 408 || status === 429 || (status >= 500 && status < 600)
  ? 'sourceUnavailable' : 'playErr';
const engineType = () => (
  audioActive ? 'audio'
  : yt ? 'youtube'
  : linksOf(versionById.get(state.player.id), state.player.part)[state.player.link]?.type
);
const fadeFactor = () => {
  const { sleepAt } = state.player;
  return sleepAt ? Math.max(0, Math.min(1, (sleepAt - Date.now()) / 10000)) : 1;
};
function applyVolume(ytTarget = yt, fade = fadeFactor()) {
  const muted = state.muted || state.volume === 0;
  const v = muted ? 0 : Math.max(0, Math.min(100, state.volume * fade));
  if (isCasting()) castMod.castVolume(muted, v);
  if (audio) {
    audio.muted = muted;
    audio.volume = v / 100;
  }
  if (ytTarget) {
    try {
      if (muted) ytTarget.mute?.();
      else {
        ytTarget.unMute?.();
        ytTarget.setVolume?.(Math.round(v));
      }
      prevYtMuted = muted;
      if (!muted) prevYtVol = Math.round(v);
    } catch {}
  }
}

export function play(id, from, linkIdx = 0, partIdx = null) {
  const v = versionById.get(id);
  if (!v) return;
  abortCast(); // this story is the listener's choice now: a cast attempt still waiting on the device list must let go
  const ps = partsOf(v);
  const clampLink = (p, l) => Math.max(0, Math.min(l, (ps[p]?.links?.length || 1) - 1));
  let pIdx, idx, start;
  if (partIdx != null) {
    pIdx = Math.max(0, Math.min(partIdx, ps.length - 1));
    idx = clampLink(pIdx, linkIdx);
    const { start: s0 } = spanOf(v, idx, pIdx);
    start = typeof from === 'number' ? from : s0;
  } else if (from === 'start') {
    pIdx = 0;
    idx = clampLink(0, linkIdx);
    start = spanOf(v, idx, 0).start;
  } else if (typeof from === 'number') {
    pIdx = state.player.id === id ? Math.max(0, Math.min(state.player.part || 0, ps.length - 1)) : 0;
    idx = clampLink(pIdx, linkIdx);
    start = from;
  } else {
    const sp = savedPartPos(v, state.pos[id]);
    const resumable = hasParts(v)
      ? (sp.part > 0 || sp.offset > 10) && sp.totalOffset < v.duration - 20
      : sp.offset > 10 && sp.offset < v.duration - 20;
    pIdx = resumable ? sp.part : 0;
    idx = clampLink(pIdx, linkIdx);
    const { start: s0 } = spanOf(v, idx, pIdx);
    start = resumable ? s0 + sp.offset : s0;
  }
  const link = ps[pIdx]?.links?.[idx];
  if (link?.type === 'link') {
    closePlayer();
    window.open(linkUrl(link), '_blank', 'noopener');
    return;
  }
  stopEngines();
  const { start: s0, end: e0 } = spanOf(v, idx, pIdx);
  const lim = e0 || (s0 + (ps[pIdx]?.duration || v.duration));
  setPlayer({ id, status: 'loading', part: pIdx, link: idx, error: null });
  loadStoryShard(v.storyId).catch(() => {}); // the "open at" page of the link comes with the story's details
  clock.duration = lim;
  tick(start, lim);
  addHistory(id);
  if (hasParts(v) && pIdx > 0 && start === s0) {
    set({ pos: { ...state.pos, [id]: { p: pIdx, t: spanOf(v, 0, pIdx).start } } });
  } else if (pIdx === 0 && from === 'start' && state.pos[id] != null) {
    const pos = { ...state.pos }; delete pos[id];
    set({ pos });
  }
  startLink(v, pIdx, idx, start);
}
// Every story has the same chance, however many recordings it has. No story comes back until all the
// others in the list have had their turn, and stories in the history come last.
const surprised = new Set();
export function surprise(list = versions) {
  const pool = list.length ? list : versions;
  const ids = [...new Set(pool.map((v) => v.storyId))];
  const heard = new Set(state.history.map((h) => versionById.get(h.id)?.storyId));
  const now = versionById.get(state.player.id)?.storyId;
  let fresh = ids.filter((id) => !surprised.has(id) && !heard.has(id));
  if (!fresh.length) fresh = ids.filter((id) => !surprised.has(id));
  if (!fresh.length) { ids.forEach((id) => surprised.delete(id)); fresh = ids.filter((id) => id !== now); }
  const sid = shuffle(fresh.length ? fresh : ids)[0];
  if (!sid) return;
  surprised.add(sid);
  const v = shuffle(pool.filter((x) => x.storyId === sid))[0];
  play(v.id);
  navigate(`/inregistrare/${v.id}`);
}
export function switchPart(idx) {
  const v = versionById.get(state.player.id);
  if (!v || !hasParts(v)) return;
  const next = Math.max(0, Math.min(idx, v.parts.length - 1));
  play(v.id, 'start', 0, next);
}
export function switchLink(idx) {
  const { id, part, link } = state.player;
  const v = versionById.get(id);
  const links = linksOf(v, part);
  if (!v || links.length < 2) return;
  const next = typeof idx === 'number' ? idx : (link + 1) % links.length;
  const { start: sNext, end: eNext } = spanOf(v, next, part);
  const at = sNext + Math.max(0, clock.time - spanOf(v, link, part).start);
  stopEngines();
  setPlayer({ status: 'loading', link: next, error: null });
  const lim = eNext || (sNext + (partOf(v, part)?.duration || v.duration));
  clock.duration = lim;
  tick(at, lim);
  startLink(v, part, next, at);
}

function startLink(v, partIdx, i, at) {
  const l = linksOf(v, partIdx)[i];
  if (!isPlayable(l)) return setPlayer({ status: 'error' });
  activeLink = l;
  setPlayer({ part: partIdx, link: i, status: 'loading' });
  if (isCasting()) {
    if (castable(l)) { castMod.recast(v, partIdx, i, at); mediaSession(v, partIdx); return; }
    stopCast(); // YouTube cannot be cast: the phone sings again
  }
  (isAudio(l.type) ? startAudio : startYouTube)(v, l, at);
  mediaSession(v, partIdx);
}
function nextLink(error = 'playErr') {
  const { id, part, link } = state.player;
  const v = versionById.get(id);
  const links = linksOf(v, part);
  stopEngines();
  const next = link + 1;
  if (!isPlayable(links[next])) return setPlayer({ status: 'error', error });
  const { start: sNext, end: eNext } = spanOf(v, next, part);
  const at = sNext + Math.max(0, clock.time - spanOf(v, link, part).start);
  clock.duration = eNext || (sNext + (partOf(v, part)?.duration || v.duration));
  startLink(v, part, next, at);
}

function applyPendingSeek() {
  if (!audioActive || pendingSeek == null) return;
  const target = pendingSeek;
  pendingSeek = null;
  if (target > 0 && Math.abs(audio.currentTime - target) > 1) {
    try { audio.currentTime = target; } catch {}
  }
}
function ensureAudio() {
  if (audio) return;
  audio = new Audio();
  audio.preload = 'auto';
  audio.addEventListener('loadedmetadata', () => {
    if (!audioActive) return;
    applyPendingSeek();
    audio.defaultPlaybackRate = audio.playbackRate = state.rate;
    const v = versionById.get(state.player.id), { start } = spanOf(v);
    tick(Math.max(audio.currentTime, start), audio.duration);
  });
  audio.addEventListener('timeupdate', () => {
    if (!audioActive || pendingSeek != null) return;
    tick(audio.currentTime, audio.duration);
  });
  audio.addEventListener('playing', () => {
    if (!audioActive) return;
    applyPendingSeek();
    setPlayer({ status: 'playing' });
  });
  audio.addEventListener('waiting', () => audioActive && setPlayer({ status: 'loading' }));
  audio.addEventListener('pause', () => {
    if (audioActive && !audio.ended && state.player.status !== 'ended') { setPlayer({ status: 'paused' }); savePos(); }
  });
  audio.addEventListener('ended', () => audioActive && finish());
  audio.addEventListener('error', async () => {
    if (!audioActive || hls) return;
    const { id, part, link } = state.player;
    const v = versionById.get(id);
    const links = linksOf(v, part);
    if (isPlayable(links[link + 1])) return nextLink();
    const seq = loadSeq;
    let status;
    // shortcut: native audio hides HTTP errors, so check headers when the source allows it.
    if ([MediaError.MEDIA_ERR_NETWORK, MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED].includes(audio.error?.code)) {
      try {
        const response = await fetch(audioUrl(links[link]), { method: 'HEAD', signal: AbortSignal.timeout(2500) });
        status = response.status;
      } catch {}
    }
    if (seq === loadSeq) nextLink(playbackError(status));
  });
}

async function startAudio(v, l, at) {
  const seq = ++loadSeq;
  ensureAudio();
  audioActive = true;
  applyVolume();
  const url = audioUrl(l);
  const playAudio = () => audio.play().catch(() => {
    if (seq === loadSeq && !audio.error) setPlayer({ status: 'paused' });
  });
  if (isHls(url)) {
    let Hls;
    try {
      ({ default: Hls } = await import('hls.js/light'));
    } catch {
      if (seq === loadSeq) nextLink();
      return;
    }
    if (seq !== loadSeq || !audioActive) return;
    if (Hls.isSupported()) {
      pendingSeek = null;
      let recovered = false;
      const h = new Hls({ startPosition: at > 0 ? at : -1 });
      hls = h;
      h.on(Hls.Events.MEDIA_ATTACHED, () => seq === loadSeq && h.loadSource(url));
      h.on(Hls.Events.MANIFEST_PARSED, () => {
        if (seq !== loadSeq) return;
        audio.defaultPlaybackRate = audio.playbackRate = state.rate;
        playAudio();
      });
      h.on(Hls.Events.ERROR, (_, data) => {
        if (seq !== loadSeq || !data?.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
          recovered = true;
          h.recoverMediaError();
          return;
        }
        nextLink(playbackError(data.response?.code));
      });
      h.attachMedia(audio);
      return;
    }
    if (!audio.canPlayType('application/vnd.apple.mpegurl')) return nextLink();
    pendingSeek = at > 0 ? at : null;
    audio.src = url;
    audio.defaultPlaybackRate = audio.playbackRate = state.rate;
    playAudio();
    return;
  }
  pendingSeek = at > 0 ? at : null;
  audio.src = url + (at > 0 ? `#t=${Math.floor(at)}` : '');
  audio.defaultPlaybackRate = audio.playbackRate = state.rate; // a new src resets playbackRate to the default
  playAudio();
}

function loadYT() {
  return (ytApi ||= new Promise((res) => {
    let done = false;
    const finish = () => { if (!done) { done = true; res(); } };
    window.onYouTubeIframeAPIReady = finish;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = finish;
    document.head.append(s);
    // a blocked script must not leave the player on "loading" forever
    setTimeout(finish, 8000);
  }));
}
async function startYouTube(v, l, at) {
  const seq = ++loadSeq;
  ytReady = false;
  prevYtMuted = null;
  prevYtVol = null;
  await loadYT();
  if (seq !== loadSeq || state.player.id !== v.id || !ytHost) return;
  if (!window.YT?.Player) return nextLink();
  const el = document.createElement('div');
  ytHost.replaceChildren(el);
  const { end } = spanOf(v, state.player.link, state.player.part);
  ytStart = at;
  ytCheckedStart = !(at > 0);
  try {
    yt = new window.YT.Player(el, {
      host: 'https://www.youtube-nocookie.com', videoId: l.id, width: '100%', height: '100%',
      playerVars: { start: Math.floor(at), ...(end ? { end } : {}), autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: (e) => {
          if (seq !== loadSeq) return;
          e.target.setPlaybackRate(state.rate);
          applyVolume(e.target);
          ytReady = true;
          e.target.playVideo();
        },
        onPlaybackRateChange: (e) => set({ rate: e.data }), // changed from YouTube's own settings menu
        onStateChange: (e) => {
          if (seq !== loadSeq) return;
          const S = window.YT.PlayerState;
          if (e.data === S.PLAYING) {
            ytSwitching = false;
            if (!ytCheckedStart) {
              ytCheckedStart = true;
              if ((e.target.getCurrentTime?.() || 0) < ytStart - 5) e.target.seekTo(ytStart, true);
            }
            setPlayer({ status: 'playing' });
          }
          if (e.data === S.PAUSED) { setPlayer({ status: 'paused' }); savePos(); }
          if (e.data === S.BUFFERING) setPlayer({ status: 'loading' });
          if (e.data === S.ENDED && !ytSwitching) finish();
        },
        onError: () => seq === loadSeq && nextLink(),
      },
    });
  } catch {
    return nextLink();
  }
  clearInterval(poll);
  poll = setInterval(() => {
    if (!yt?.getCurrentTime || ytSwitching) return;
    const t = yt.getCurrentTime();
    const st = yt.getPlayerState?.();
    if (state.player.status === 'loading' && st === window.YT.PlayerState.ENDED) return;
    if (ytStart > 0 && t < 1 && st !== window.YT.PlayerState.PLAYING) return;
    // keep our slider in sync if the listener adjusts mute/volume inside the YouTube frame
    if (ytReady && !state.player.sleepAt && st === window.YT.PlayerState.PLAYING) {
      try {
        const m = Boolean(yt.isMuted?.());
        const yv = yt.getVolume?.();
        if (prevYtMuted !== null && m !== prevYtMuted) {
          prevYtMuted = m;
          if (m) {
            if (state.volume > 0) lastVol = state.volume;
            set({ muted: true });
          } else {
            const next = typeof yv === 'number' && Number.isFinite(yv) && yv > 0 ? Math.round(yv) : (state.volume || lastVol || 100);
            lastVol = next;
            prevYtVol = next;
            set({ volume: next, muted: false });
          }
        } else if (!m && typeof yv === 'number' && Number.isFinite(yv) && prevYtVol !== null && Math.abs(yv - prevYtVol) >= 2) {
          const next = Math.max(0, Math.min(100, Math.round(yv)));
          prevYtVol = next;
          if (next > 0) lastVol = next;
          set({ volume: next, muted: next === 0 });
        }
      } catch {}
    }
    tick(t, yt.getDuration());
  }, 1000);
}

function savePos() {
  const { id, part, link } = state.player;
  const v = versionById.get(id);
  if (v) saveTime(v, part, link, clock.time);
}
function finish() {
  if (state.player.status === 'ended') return; // the YouTube poll keeps seeing the end mark after the story stops
  const { id, part, sleepEnd } = state.player;
  const v = versionById.get(id);
  const ps = partsOf(v);
  if (v && part < ps.length - 1) {
    const nextPart = part + 1;
    if (sleepEnd) {
      pauseEngines();
      const sNext = spanOf(v, 0, nextPart).start;
      set({
        pos: { ...state.pos, [id]: { p: nextPart, t: sNext } },
        player: { ...state.player, status: 'ended', sleepAt: 0, sleepEnd: false },
      });
      return;
    }
    const nextLinkObj = ps[nextPart]?.links?.[0];
    if (engineType() === 'youtube' && nextLinkObj?.type === 'youtube' && yt && ytReady && typeof yt.loadVideoById === 'function') {
      try {
        const { start: s0, end: e0 } = spanOf(v, 0, nextPart);
        const lim = e0 || (s0 + (ps[nextPart]?.duration || v.duration));
        ytStart = s0;
        ytCheckedStart = !(s0 > 0);
        activeLink = nextLinkObj;
        setPlayer({ status: 'loading', part: nextPart, link: 0, error: null });
        clock.duration = lim;
        tick(s0, lim);
        set({ pos: { ...state.pos, [id]: { p: nextPart, t: spanOf(v, 0, nextPart).start } } });
        mediaSession(v, nextPart);
        ytSwitching = true;
        yt.loadVideoById({ videoId: nextLinkObj.id, startSeconds: Math.floor(s0), ...(e0 ? { endSeconds: e0 } : {}) });
        return;
      } catch {}
    }
    play(id, 'start', 0, nextPart);
    return;
  }
  pauseEngines();
  const pos = { ...state.pos }; delete pos[id];
  set({ pos, player: { ...state.player, status: 'ended', sleepAt: 0, sleepEnd: false } });
}
function stopEngines() {
  loadSeq++;
  ytSwitching = false;
  audioActive = false;
  activeLink = null;
  pendingSeek = null;
  ytReady = false;
  prevYtMuted = null;
  prevYtVol = null;
  clearInterval(poll);
  if (hls) { try { hls.destroy(); } catch {} hls = null; }
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  if (yt) { try { yt.destroy(); } catch {} yt = null; }
  ytHost?.replaceChildren();
}
function pauseEngines() {
  if (audioActive && audio) audio.pause();
  yt?.pauseVideo?.();
  castMod?.castPause();
}

export function toggle() {
  const p = state.player;
  if (p.status === 'error') return;
  if (isCasting()) return p.status === 'ended' ? play(p.id, state.pos[p.id] ? undefined : 'start', p.link) : castMod.castToggle();
  if (p.status === 'ended') return play(p.id, state.pos[p.id] ? undefined : 'start');
  if (p.status === 'playing' || p.status === 'loading') return pauseEngines();
  // the speaker's departure left the player paused with no engine under it: load the story anew
  if (!audioActive && !audio?.src && !yt) return play(p.id, playhead(), p.link, p.part);
  applyVolume();
  if (isAudio(engineType())) audio.play().catch(() => {}); else yt?.playVideo?.();
}
export function seekTo(t) {
  pendingSeek = null;
  if (isCasting()) { castMod.castSeek(t); tick(t); return; }
  if (isAudio(engineType()) && audio) audio.currentTime = t; else yt?.seekTo?.(t, true);
  tick(t);
}
export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
export function setRate(r) {
  set({ rate: r });
  if (audio) audio.defaultPlaybackRate = audio.playbackRate = r;
  yt?.setPlaybackRate?.(r);
}
export function setVolume(vol) {
  const next = Math.max(0, Math.min(100, Math.round(vol)));
  if (next > 0) lastVol = next;
  set({ volume: next, muted: next === 0 });
  applyVolume();
}
export function toggleMute() {
  if (state.muted || state.volume === 0) {
    const next = state.volume > 0 ? state.volume : (lastVol || 100);
    set({ volume: next, muted: false });
  } else {
    lastVol = state.volume;
    set({ muted: true });
  }
  applyVolume();
}
export const seekBy = (d) => {
  const v = versionById.get(state.player.id), { start } = spanOf(v);
  seekTo(Math.max(start, Math.min(spanEnd(v) || 1e9, clock.time + d)));
};
export function closePlayer() {
  savePos(); stopEngines(); clearTimeout(sleepTimer);
  abortCast(); // a cast attempt waiting on the device list loses its player: let it go
  if (isCasting()) stopCast();
  setPlayer({ id: null, status: 'idle', sleepAt: 0, sleepEnd: false, night: false, part: 0, link: 0, cast: false, castNote: null });
}

export function setSleep(min) {
  clearTimeout(sleepTimer);
  applyVolume(yt, 1);
  if (min === 'end') return setPlayer({ sleepAt: 0, sleepMin: 0, sleepEnd: true });
  if (!min) return setPlayer({ sleepAt: 0, sleepMin: 0, sleepEnd: false });
  const at = Date.now() + min * 60e3;
  sleepTimer = setTimeout(() => { pauseEngines(); setPlayer({ sleepAt: 0 }); }, min * 60e3);
  setPlayer({ sleepAt: at, sleepMin: min, sleepEnd: false });
}

function mediaSession(v, partIdx = state.player.part) {
  if (!('mediaSession' in navigator)) return;
  const s = storyById.get(v.storyId);
  const ps = partsOf(v);
  const pt = hasParts(v) ? ps[partIdx] : null;
  const pic = cover(v, 180, 'jpg');
  navigator.mediaSession.metadata = new MediaMetadata({
    title: pt ? `${s.title} · ${pt.title}` : s.title,
    artist: v.title,
    album: 'Povesteca',
    artwork: pic ? [{ src: pic, sizes: '360x360', type: 'image/jpeg' }] : [],
  });
  const h = {
    play: toggle,
    pause: toggle,
    seekbackward: () => seekBy(-15),
    seekforward: () => seekBy(30),
    previoustrack: hasParts(v) && partIdx > 0 ? () => switchPart(partIdx - 1) : null,
    nexttrack: hasParts(v) && partIdx < ps.length - 1 ? () => switchPart(partIdx + 1) : null,
    stop: closePlayer,
  };
  for (const k in h) try { navigator.mediaSession.setActionHandler(k, h[k]); } catch {}
}

// "Desktop site" on a phone, or a page zoomed in with two fingers: the browser keeps fixed bars at the bottom of
// the zoomed-out page, often off screen. Then the player goes to the bottom of what is on screen, at its phone size.
const vv = window.visualViewport;
let dockEl = null;
function pinDock() {
  const el = dockEl;
  if (!el || !vv) return;
  const z = Math.abs(vv.scale - 1) > 0.01 || Math.abs(vv.width - document.documentElement.clientWidth) > 1;
  Object.assign(el.style, z
    ? { top: `${vv.offsetTop + vv.height}px`, bottom: 'auto', left: `${vv.offsetLeft}px`, width: `${vv.width * vv.scale}px`, transform: `scale(${1 / vv.scale}) translateY(-100%)` }
    : { top: '', bottom: '', left: '', width: '', transform: '' });
  document.body.style.setProperty('--dock-h', el.offsetHeight ? `${el.offsetHeight / (z ? vv.scale : 1)}px` : '');
}
vv?.addEventListener('resize', pinDock);
addEventListener('resize', pinDock);
vv?.addEventListener('scroll', pinDock);

// ---------- UI ----------
function Progress({ big }) {
  const c = useClock();
  const [id, link, part] = useStore((s) => [s.player.id, s.player.link, s.player.part]);
  const [t] = useT();
  const [drag, setDrag] = useState(null);
  const v = versionById.get(id), { start } = spanOf(v, link, part);
  const max = Math.max(1, Math.floor(spanEnd(v, link, c.duration, part) - start));
  const at = (e) => { const r = e.currentTarget.getBoundingClientRect(); return Math.round(max * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); };
  const shown = drag ?? Math.max(0, Math.min(max, c.time - start));
  return (
    <div class={'progress-row' + (big ? ' big' : '')}>
      <span class="time">{fmtTime(shown)}</span>
      <input type="range" min="0" max={max} step="1" value={Math.floor(shown)} aria-label={t.seek}
        style={{ '--p': `${(100 * shown) / max}%` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(at(e)); }}
        onPointerMove={(e) => drag != null && setDrag(at(e))}
        onPointerUp={(e) => { if (drag != null) seekTo(start + at(e)); setDrag(null); }}
        onPointerCancel={() => setDrag(null)}
        onInput={(e) => drag == null && seekTo(start + +e.currentTarget.value)} />
      <span class="time">{fmtTime(max)}</span>
    </div>
  );
}

function RatePick() {
  const [rate, casting] = useStore((s) => [s.rate, s.player.cast]);
  const [t, lang] = useT();
  // the default media receiver has no speed control: while casting, the speed shown is the phone's, not active
  if (casting) return <span class="dock-rate cast-disabled" title={t.castNoSpeed} aria-label={t.castNoSpeed}>{rate.toLocaleString(lang) + '×'}</span>;
  return (
    <Pick label={t.speed} cls={'dock-rate' + (rate !== 1 ? ' on' : '')} value={rate} items={RATES.map((r) => [r, r.toLocaleString(lang) + '×'])} onPick={setRate}>
      {rate.toLocaleString(lang) + '×'}
    </Pick>
  );
}

function VolumeControl({ big }) {
  const [volume, muted] = useStore((s) => [s.volume, s.muted]);
  const [t] = useT();
  const vol = muted ? 0 : volume;
  const icon = vol === 0 ? 'vol0' : vol <= 50 ? 'vol1' : 'vol2';
  return (
    <div class={'dock-vol' + (big ? ' big' : '') + (vol === 0 ? ' muted' : '')}>
      <button type="button" class="icon-btn vol-btn" aria-label={vol === 0 ? t.unmute : t.mute}
        title={vol === 0 ? t.unmute : t.mute} aria-pressed={vol === 0} onClick={toggleMute}>
        <Icon n={icon} size={20} />
      </button>
      <input type="range" class="vol-range" min="0" max="100" step="1" value={vol}
        aria-label={t.volume} aria-valuetext={`${vol}%`} title={`${t.volume}: ${vol}%`}
        style={{ '--p': `${vol}%` }}
        onInput={(e) => setVolume(+e.currentTarget.value)} />
    </div>
  );
}

function Controls({ big, castBtn }) {
  const [id, status, part, hideYoutube] = useStore((s) => [s.player.id, s.player.status, s.player.part, s.hideYoutube]);
  const [t] = useT();
  const v = versionById.get(id);
  const multi = hasParts(v);
  const ps = partsOf(v);
  const busy = status === 'playing' || status === 'loading';
  void hideYoutube;
  return (
    <div class={'controls' + (big ? ' big' : '')}>
      {!big && <span class="dock-m-only controls-start">{castBtn}<RatePick /></span>}
      <span class="controls-mid">
        {multi && !big && <button type="button" class="icon-btn part-nav" aria-label={t.prevPart} title={t.prevPart} disabled={part <= 0} onClick={() => switchPart(part - 1)}><Icon n="prevTrack" size={18} /></button>}
        <button type="button" class="icon-btn skip" aria-label={t.back15} onClick={() => seekBy(-15)}><Icon n="back" /><small>15</small></button>
        <button type="button" class={'main-play' + (status === 'loading' ? ' loading' : '')} aria-label={busy ? t.pause : t.play} onClick={toggle}>
          <Icon n={busy ? 'pause' : 'play'} size={big ? 34 : 26} />
        </button>
        <button type="button" class="icon-btn skip" aria-label={t.fwd30} onClick={() => seekBy(30)}><Icon n="fwd" /><small>30</small></button>
        {multi && !big && <button type="button" class="icon-btn part-nav" aria-label={t.nextPart} title={t.nextPart} disabled={part >= ps.length - 1} onClick={() => switchPart(part + 1)}><Icon n="nextTrack" size={18} /></button>}
      </span>
      {!big && (
        <span class="controls-end">
          <button type="button" class="icon-btn nav-surprise" aria-label={t.surprise} title={t.surprise} onClick={() => surprise()}><Icon n="shuffle" /></button>
          <button type="button" class="icon-btn dock-m-only" aria-label={t.night} title={t.night} onClick={() => setPlayer({ night: true })}><Icon n="moon" /></button>
        </span>
      )}
    </div>
  );
}

function PartPick({ v, p, cls, children }) {
  const [t] = useT();
  const ps = partsOf(v);
  return (
    <Pick label={t.switchPart} cls={cls} value={p.part} items={ps.map((pt, i) => [i, `${i + 1}. ${pt.title} (${fmtDur(pt.duration)})`])} onPick={switchPart}>
      {children}<Icon n="right" size={14} style={{ transform: 'rotate(90deg)' }} />
    </Pick>
  );
}

// looks like a pill, opens the list of the recording's links, so any one can be picked
function SourcePick({ v, p, links, cls, children }) {
  const [t] = useT();
  const src = sourceById.get(v.sourceId);
  return (
    <Pick label={t.switchSource} cls={cls} value={p.link} items={links.map((l, i) => [i, linkLabel(l, src, links)])} onPick={switchLink}>
      {children}<Icon n="right" size={14} style={{ transform: 'rotate(90deg)' }} />
    </Pick>
  );
}

function SleepChip({ multi }) {
  const [sleepAt, sleepEnd] = useStore((s) => [s.player.sleepAt, s.player.sleepEnd]);
  useClock(); // re-render each second for the countdown
  const [t] = useT();
  if (!sleepAt && !sleepEnd) return null;
  return (
    <span class="sleep-chip"><Icon n="moon" size={14} />
      {sleepEnd ? (multi ? t.atPartEnd : t.atEnd) : fmtTime((sleepAt - Date.now()) / 1000)}
    </span>
  );
}

// the speaker is offered only by the links that can be fetched by it directly; a YouTube-only recording
// goes one tap further, to the YouTube Music app, which is allowed to cast it
function CastButton({ v, p, link, linkIdx, night = false }) {
  const [t] = useT();
  if (p.cast) return (
    <button type="button" class={night ? 'chip cast-btn on' : 'icon-btn cast-btn on'} aria-pressed="true" aria-label={t.castStop} title={t.castStop}
      onClick={() => {
        const at = p.status === 'ended' ? spanOf(v, linkIdx, p.part).start : playhead();
        stopCast();
        play(p.id, at, linkIdx, p.part);
      }}>
      <Icon n="chromecast" />{night && <span>{t.castStop}</span>}
    </button>
  );
  if (castable(link)) return (
    <button type="button" class={night ? 'chip cast-btn' : 'icon-btn cast-btn'} aria-label={t.cast} title={t.cast}
      onClick={() => startCast(v, p.part, linkIdx, p.status === 'ended' ? spanOf(v, linkIdx, p.part).start : playhead())}>
      <Icon n="chromecast" />{night && <span>{t.cast}</span>}
    </button>
  );
  if (link?.type === 'youtube' && link.id) return (
    <a class={night ? 'chip cast-btn yt-music-night' : 'yt-music cast-btn'} href={`https://music.youtube.com/watch?v=${link.id}`} target="_blank" rel="noopener"
      aria-label={t.ytMusic} title={t.ytMusic}>
      <span>{night ? t.ytMusic : t.ytMusicShort}</span><Icon n="ext" size={16} />
    </a>
  );
  return null;
}

export function Dock() {
  const [p, hideYoutube] = useStore((s) => [s.player, s.hideYoutube, s.mainReady, s.shardRev, s.commonReady]);
  const [t] = useT();
  const dockRef = useRef();
  const v = versionById.get(p.id);
  const multi = hasParts(v);
  const curParts = partsOf(v);
  const curPart = curParts[p.part] || curParts[0];
  const curLinks = linksOf(v, p.part);
  const activeIdx = findActiveLinkIndex(curLinks, activeLink);
  const linkIdx = activeIdx >= 0 ? activeIdx : clampLinkIndex(curLinks, p.link);
  const link = curLinks[linkIdx];
  const hasVideo = Boolean(v && !audioActive && !p.cast && link?.type === 'youtube' && !['idle', 'ended', 'error'].includes(p.status));
  const castBtn = v && (p.status !== 'error' || p.cast) ? <CastButton v={v} p={p} link={link} linkIdx={linkIdx} /> : null;
  const mirrorName = link && curLinks.length > 1 ? linkLabel(link, sourceById.get(v.sourceId), curLinks) : null;
  const sub = p.status === 'loading' ? t.loading
    : multi ? `${curPart?.title} (${p.part + 1}/${curParts.length})${mirrorName ? ` · ${mirrorName}` : ''}`
    : mirrorName ? `${v.title} · ${mirrorName}` : v?.title;
  useEffect(() => {
    if (!v || ['idle', 'ended', 'error'].includes(p.status)) return;
    const filtered = linksOf(v, p.part);
    const syncedIdx = findActiveLinkIndex(filtered, activeLink);
    if (syncedIdx >= 0) {
      if (syncedIdx !== p.link) setPlayer({ link: syncedIdx });
      return;
    }
    if (!hideYoutube || !hasNonYoutubeLink(filtered)) return;
    if (yt && filtered[0]?.type !== 'youtube') {
      const rawStart = activeLink?.start ?? partOf(v, p.part)?.start ?? v.start ?? 0;
      const { start: sNext, end: eNext } = spanOf(v, 0, p.part);
      const at = sNext + Math.max(0, clock.time - rawStart);
      stopEngines();
      setPlayer({ status: 'loading', link: 0, error: null });
      const lim = eNext || (sNext + (partOf(v, p.part)?.duration || v.duration));
      clock.duration = lim;
      tick(at, lim);
      startLink(v, p.part, 0, at);
    } else if (p.link >= filtered.length || filtered[p.link]?.type === 'youtube') {
      setPlayer({ link: 0 });
    }
  }, [hideYoutube]);
  useEffect(() => {
    const el = dockRef.current;
    dockEl = el;
    if (!el || typeof ResizeObserver === 'undefined') return pinDock;
    const ro = new ResizeObserver(pinDock);
    ro.observe(el);
    pinDock();
    return () => { ro.disconnect(); dockEl = null; };
  }, []);
  const open = Boolean(v);
  const playing = p.status === 'playing';
  useEffect(() => {
    document.body.classList.toggle('dock-open', open);
    document.body.classList.toggle('dock-video', hasVideo);
    document.body.classList.toggle('dock-playing', playing);
    pinDock();
  }, [open, hasVideo, playing]);
  return (
    <div ref={dockRef} class={'dock' + (v ? ' open' : '') + (hasVideo ? ' has-video' : '') + (playing ? ' playing' : '')} aria-hidden={!v}>
      <div class="yt-frame" ref={(el) => { ytHost = el; }} />
      {hasVideo && <p class="yt-note">{t.ytNote}</p>}
      {v && p.castNote && <p class="cast-note" role="status">{t[p.castNote]}</p>}
      {v && (
        <div class="dock-bar" role="region" aria-label={t.nowPlaying}>
          <a class="dock-info" href={`/inregistrare/${v.id}`}>
            <Cover src={cover(v, 56)} title={storyById.get(v.storyId).title} seed={v.id} size={56} eager />
            <span class="dock-text">
              <strong>{storyById.get(v.storyId).title}</strong>
              <small>{sub}</small>
            </span>
          </a>
            {p.status === 'error'
            ? (
              <div class="dock-err-actions">
                <p class="dock-error" role="alert">{t[p.error] || t.playErr}</p>
                <div class="dock-error-buttons">
                  {curLinks.length > 1 && <button type="button" class="btn primary small" onClick={() => switchLink()}>{`${t.switchShort} (${((linkIdx + 1) % curLinks.length) + 1}/${curLinks.length})`}</button>}
                  <a class="btn ghost small dock-open-source" href={linkUrl(link || curLinks[0])} target="_blank" rel="noopener" aria-label={t.openAt} title={t.openAt}><span>{t.openAt}</span><Icon n="ext" size={16} /></a>
                </div>
              </div>
            )
            : <div class="dock-main"><Controls castBtn={castBtn} /><Progress /></div>}
          <div class="dock-side">
            {multi && (
              <PartPick v={v} p={p} cls="dock-part">{`${p.part + 1}/${curParts.length}`}</PartPick>
            )}
            {curLinks.length > 1 && p.status !== 'error' && (
              <SourcePick v={v} p={{ ...p, link: linkIdx }} links={curLinks} cls="dock-switch">{`${linkIdx + 1}/${curLinks.length}`}<span class="sw-txt">{` · ${t.switchShort}`}</span></SourcePick>
            )}
            <SleepChip multi={multi} />
            {p.status !== 'error' && <VolumeControl />}
            {castBtn && <span class="dock-d-only">{castBtn}</span>}
            <span class="dock-d-only dock-d-rate"><RatePick /></span>
            <button type="button" class="icon-btn dock-d-only" aria-label={t.night} title={t.night} onClick={() => setPlayer({ night: true })}><Icon n="moon" /></button>
            <button type="button" class="icon-btn" aria-label={t.closePlayer} onClick={closePlayer}><Icon n="close" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Night() {
  const [p, history, favVersions] = useStore((s) => [s.player, s.history, s.favVersions, s.hideYoutube]);
  const [t] = useT();
  const v = versionById.get(p.id);
  const multi = hasParts(v);
  const curParts = partsOf(v);
  const curPart = curParts[p.part] || curParts[0];
  const curLinks = linksOf(v, p.part);
  const activeIdx = findActiveLinkIndex(curLinks, activeLink);
  const linkIdx = activeIdx >= 0 ? activeIdx : clampLinkIndex(curLinks, p.link);
  const ref = useRef();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setPlayer({ night: false });
    addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll', 'night-open');
    const behind = [...ref.current.parentNode.children].filter((el) => !el.matches('.night, .dock'));
    behind.forEach((el) => { el.inert = true; });
    const back = document.activeElement;
    ref.current.querySelector('button')?.focus();
    return () => {
      removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll', 'night-open');
      behind.forEach((el) => { el.inert = false; });
      back?.focus?.();
    };
  }, []);
  const last = history.find((h) => versionById.has(h.id) && h.id !== p.id);
  // picked once, when the screen opens
  const [picks] = useState(() => shuffle([...new Set([
    ...favVersions.map((id) => versionById.get(id)).filter((x) => x && (x.moods.includes('somn') || x.moods.includes('linistitoare'))),
    ...versions.filter((x) => x.moods.includes('somn')),
  ])].filter((x) => x.id !== p.id)).slice(0, 4));
  const controllable = isPlayable(curLinks[linkIdx]) && p.status !== 'error';
  const timers = [10, 20, 30];
  return (
    <div class="night" ref={ref} role="dialog" aria-modal="true" aria-label={t.nightH}>
      <div class="night-inner">
        <header class="night-head">
          <h2><Icon n="moon" /> {t.nightH}</h2>
          <button type="button" class="icon-btn" aria-label={t.close} onClick={() => setPlayer({ night: false })}><Icon n="close" /></button>
        </header>
        {v ? (
          <section class="night-now">
            <Cover src={cover(v, 180)} title={storyById.get(v.storyId).title} seed={v.id} eager />
            <h3>{storyById.get(v.storyId).title}</h3>
            <p class="muted">{v.title}</p>
            {multi && (
              <div class="night-parts">
                <button type="button" class="icon-btn" aria-label={t.prevPart} title={t.prevPart} disabled={p.part <= 0} onClick={() => switchPart(p.part - 1)}><Icon n="prevTrack" size={18} /></button>
                <PartPick v={v} p={p} cls="chip">{`${curPart?.title} (${p.part + 1}/${curParts.length})`}</PartPick>
                <button type="button" class="icon-btn" aria-label={t.nextPart} title={t.nextPart} disabled={p.part >= curParts.length - 1} onClick={() => switchPart(p.part + 1)}><Icon n="nextTrack" size={18} /></button>
              </div>
            )}
            {curLinks.length > 1 && (
              <p class="night-source">
                <span>{linkLabel(curLinks[linkIdx], sourceById.get(v.sourceId), curLinks)}</span>
                <SourcePick v={v} p={{ ...p, link: linkIdx }} links={curLinks} cls="chip">{`${t.switchShort} (${linkIdx + 1}/${curLinks.length})`}</SourcePick>
              </p>
            )}
            {p.status === 'error' ? <p role="alert">{t[p.error] || t.playErr}</p> : <><Controls big /><Progress big /><VolumeControl big /></>}
            {(p.status !== 'error' || p.cast) && (p.cast || castable(curLinks[linkIdx]) || (curLinks[linkIdx]?.type === 'youtube' && curLinks[linkIdx]?.id)) && (
              <div class="night-cast">
                <CastButton v={v} p={p} link={curLinks[linkIdx]} linkIdx={linkIdx} night />
                {p.castNote && <p class="muted small" role="status">{t[p.castNote]}</p>}
              </div>
            )}
            <div class="night-timer">
              <p class="label">{t.stopAfter}</p>
              {controllable ? (
                <div class="chips" role="group" aria-label={t.stopAfter}>
                  {timers.map((m) => <button key={m} type="button" class="chip" aria-pressed={!!p.sleepAt && p.sleepMin === m} onClick={() => setSleep(m)}>{m} min</button>)}
                  <button type="button" class="chip" aria-pressed={p.sleepEnd} onClick={() => setSleep('end')}>{multi ? t.atPartEnd : t.atEnd}</button>
                  <button type="button" class="chip" aria-pressed={!p.sleepAt && !p.sleepEnd} onClick={() => setSleep(0)}>{t.noTimer}</button>
                </div>
              ) : <p class="muted">{t.noControl}</p>}
              <p class="muted small" aria-live="polite">{p.sleepEnd ? (multi ? t.stopsAtPartEnd : t.stopsAtEnd) : p.sleepAt ? <SleepLine /> : ''}</p>
            </div>
          </section>
        ) : (
          <section class="night-now">
            <p class="muted">{t.nothingPlaying}</p>
            {last && <button type="button" class="btn primary" onClick={() => play(last.id)}><Icon n="play" />{t.resumeLast}: {storyById.get(versionById.get(last.id).storyId).title}</button>}
          </section>
        )}
        {picks.length > 0 && (
          <section class="night-picks">
            <h3>{v ? t.forSleep : t.pickCalm}</h3>
            <ul>
              {picks.map((x) => (
                <li key={x.id}><button type="button" onClick={() => play(x.id)}>
                  <Cover src={cover(x, 56)} title={storyById.get(x.storyId).title} seed={x.id} size={56} />
                  <span>{storyById.get(x.storyId).title}<small>{Math.round(x.duration / 60)} min</small></span>
                </button></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
function SleepLine() {
  const sleepAt = useStore((s) => s.player.sleepAt);
  useClock();
  const [t] = useT();
  return t.stopsIn(fmtTime((sleepAt - Date.now()) / 1000));
}
