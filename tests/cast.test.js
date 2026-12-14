import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };

const { state, setPlayer } = await import('../src/store.js');
const { storyById } = await import('../src/data.js');
const cast = await import('../src/cast.js');

const story1 = { id: 's1', title: 'Capra cu trei iezi' };
const story2 = { id: 's2', title: 'Povestea lui Harap-Alb' };
storyById.set('s1', story1);
storyById.set('s2', story2);

const vArchive = {
  id: 'v1', storyId: 's1', title: 'Electrecord', cover: 'https://eteatru.ro/pic.jpg',
  links: [{ type: 'archive', id: 'disc-1', file: 'capra.mp3' }],
};
const vMulti = {
  id: 'v2', storyId: 's2', title: 'Radio', cover: false,
  parts: [
    { title: 'Partea 1', duration: 300, links: [{ type: 'audio', url: 'https://example.com/p1.m3u8' }] },
    { title: 'Partea 2', duration: 300, links: [{ type: 'audio', url: 'https://example.com/p2.mp4' }] },
  ],
};

function setupMockEnv({ withChrome = true, withCtx = true, currentSession = null, requestSessionImpl, loadMediaImpl } = {}) {
  const appended = [];
  const messages = [];
  const volCalls = [];
  const endedSessions = [];
  const ticks = [];
  const plays = [];
  let finishes = 0, saves = 0, stops = 0, vols = 0;

  const makeMediaObj = (opts = {}) => {
    const listeners = [];
    return {
      mediaSessionId: opts.mediaSessionId ?? 10,
      playerState: opts.playerState ?? 'PLAYING',
      idleReason: opts.idleReason ?? null,
      currentTime: opts.currentTime ?? 12,
      duration: opts.duration ?? 600,
      media: opts.media ?? { contentDuration: 550 },
      getEstimatedTime: opts.getEstimatedTime,
      addUpdateListener: (fn) => listeners.push(fn),
      _emit: (alive) => listeners.forEach((fn) => fn(alive)),
    };
  };

  const sessionListeners = [];
  const defaultSession = {
    media: [makeMediaObj()],
    loadMedia: (req, res, rej) => {
      if (loadMediaImpl) return loadMediaImpl(req, res, rej, defaultSession);
      res({ mediaSessionId: defaultSession.media?.[0]?.mediaSessionId || 10 });
    },
    addUpdateListener: (fn) => sessionListeners.push(fn),
    getSessionState: () => defaultSession._state || 'connected',
    sendMessage: (ns, msg) => messages.push({ ns, msg }),
    setReceiverVolumeLevel: (v) => volCalls.push(['vol', v]),
    setReceiverMuted: (m) => volCalls.push(['mute', m]),
    _emit: (alive) => sessionListeners.forEach((fn) => fn(alive)),
  };

  const ctxMock = {
    _opts: null,
    _session: currentSession,
    setOptions: (o) => { ctxMock._opts = o; },
    getCurrentSession: () => ctxMock._session,
    requestSession: () => {
      if (requestSessionImpl) return requestSessionImpl(ctxMock, defaultSession);
      ctxMock._session = defaultSession;
      return Promise.resolve();
    },
    endCurrentSession: (stop) => {
      endedSessions.push(stop);
      ctxMock._session = null;
    },
  };

  globalThis.window = {
    __onGCastApiAvailable: null,
  };
  globalThis.document = {
    createElement: (tag) => ({ tagName: tag, src: '', onerror: null }),
    head: {
      append: (el) => {
        appended.push(el);
        queueMicrotask(() => {
          if (el._fail) el.onerror?.();
          else if (!el._hang) globalThis.window.__onGCastApiAvailable?.(true);
        });
      },
    },
  };

  if (withChrome) {
    globalThis.chrome = {
      cast: {
        AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' },
        media: {
          DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845',
          StreamType: { BUFFERED: 'BUFFERED' },
          PlayerState: { PLAYING: 'PLAYING', PAUSED: 'PAUSED', BUFFERING: 'BUFFERING', IDLE: 'IDLE' },
          IdleReason: { FINISHED: 'FINISHED', ERROR: 'ERROR' },
          MediaInfo: function MediaInfo(url, type) { this.contentId = url; this.contentType = type; },
          GenericMediaMetadata: function GenericMediaMetadata() {},
          LoadRequest: function LoadRequest(info) { this.media = info; },
        },
      },
    };
    globalThis.window.chrome = globalThis.chrome;
  } else {
    delete globalThis.chrome;
  }

  if (withCtx) {
    globalThis.cast = { framework: { CastContext: { getInstance: () => ctxMock } } };
    globalThis.window.cast = globalThis.cast;
  } else {
    delete globalThis.cast;
  }

  cast.bindPlayer({
    pollMs: 15,
    noteMs: 30,
    sdkMs: 25,
    tick: (t, d) => ticks.push([t, d]),
    finish: () => { finishes++; setPlayer({ status: 'ended' }); },
    savePos: () => { saves++; },
    applyVolume: () => { vols++; },
    stopEngines: () => { stops++; },
    play: (...args) => plays.push(args),
    playhead: () => 42,
  });

  return {
    appended, messages, volCalls, endedSessions, ticks, plays, defaultSession, ctxMock, makeMediaObj,
    counts: () => ({ finishes, saves, stops, vols }),
  };
}

function cleanup() {
  cast._resetForTest();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.chrome;
  delete globalThis.cast;
  setPlayer({ id: null, status: 'idle', part: 0, link: 0, cast: false, castNote: null, error: null });
}

test('castable and contentType classify links and stream extensions accurately', () => {
  assert.equal(cast.castable({ type: 'audio' }), true);
  assert.equal(cast.castable({ type: 'archive' }), true);
  assert.equal(cast.castable({ type: 'youtube' }), false);
  assert.equal(cast.castable(null), false);

  assert.equal(cast.contentType('https://x/a.m3u8?k=1', 'audio'), 'application/vnd.apple.mpegurl');
  assert.equal(cast.contentType('https://x/a.mp4', 'audio'), 'audio/mp4');
  assert.equal(cast.contentType('https://x/a.m4a?v=2', 'audio'), 'audio/mp4');
  assert.equal(cast.contentType('https://x/a.mp3', 'archive'), 'audio/mpeg');
  assert.equal(cast.contentType('https://archive.org/download/id/noext', 'archive'), 'audio/mp4');
  assert.equal(cast.contentType('https://x/stream', 'audio'), 'audio/mpeg');
});

test('startCasting handles unavailable SDK, script errors, timeouts, and missing context', async () => {
  try {
    // No window/document -> castUnavailable and resumes phone if playing
    cast._resetForTest();
    delete globalThis.window;
    delete globalThis.document;
    const plays = [];
    cast.bindPlayer({ pollMs: 15, noteMs: 25, sdkMs: 25, play: (...a) => plays.push(a), savePos: () => {}, stopEngines: () => {} });
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 55);
    assert.equal(state.player.castNote, 'castUnavailable');
    assert.deepEqual(plays, [['v1', 55, 0, 0]]);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(state.player.castNote, null);

    // Script onerror -> castUnavailable, paused does not auto-resume phone
    cast._resetForTest();
    const envErr = setupMockEnv();
    globalThis.document.head.append = (el) => queueMicrotask(() => el.onerror?.());
    setPlayer({ id: 'v1', status: 'paused', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 10);
    assert.equal(state.player.castNote, 'castUnavailable');
    assert.equal(envErr.plays.length, 0);

    // Script timeout -> castUnavailable
    cast._resetForTest();
    setupMockEnv();
    globalThis.document.head.append = () => {};
    await cast.startCasting(vArchive, 0, 0, 10);
    assert.equal(state.player.castNote, 'castUnavailable');

    // Missing cast.framework -> castUnavailable
    cast._resetForTest();
    setupMockEnv({ withCtx: false });
    await cast.startCasting(vArchive, 0, 0, 10);
    assert.equal(state.player.castNote, 'castUnavailable');

    // requestSession resolves without session -> castUnavailable
    cast._resetForTest();
    setupMockEnv({ requestSessionImpl: () => Promise.resolve() });
    await cast.startCasting(vArchive, 0, 0, 10);
    assert.equal(state.player.castNote, 'castUnavailable');
  } finally {
    cleanup();
  }
});

test('startCasting loads single-part and multi-part media, handles controls, polling, and stopCasting', async () => {
  try {
    let loadedReq;
    const env = setupMockEnv({
      loadMediaImpl: (req, res, _rej, sess) => {
        loadedReq = req;
        res({ mediaSessionId: sess.media[0].mediaSessionId });
      },
    });
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });

    // Concurrent guard: second call while starting is ignored
    const p1 = cast.startCasting(vArchive, 0, 0, 33.7);
    const p2 = cast.startCasting(vArchive, 0, 0, 99);
    await Promise.all([p1, p2]);

    assert.equal(cast.isCasting(), true);
    assert.equal(state.player.cast, true);
    assert.equal(env.counts().stops, 1);
    assert.equal(env.counts().vols, 1);
    assert.equal(loadedReq.media.contentType, 'audio/mpeg');
    assert.equal(loadedReq.media.metadata.title, 'Capra cu trei iezi');
    assert.equal(loadedReq.media.metadata.subtitle, 'Electrecord');
    assert.ok(loadedReq.media.metadata.images[0].url.includes('wsrv.nl'));
    assert.equal(loadedReq.currentTime, 33);
    assert.equal(env.ticks[0][0], 12);

    // castToggle pauses, then castSeek stays paused (PLAYBACK_PAUSE)
    cast.castToggle();
    assert.equal(state.player.status, 'paused');
    assert.equal(env.messages.at(-1).msg.type, 'PAUSE');
    cast.castSeek(120.8);
    assert.deepEqual(env.messages.at(-1).msg, { type: 'SEEK', requestId: 2, mediaSessionId: 10, currentTime: 120, resumeState: 'PLAYBACK_PAUSE' });

    // castToggle resumes, then castSeek uses PLAYBACK_START
    cast.castToggle();
    assert.equal(state.player.status, 'playing');
    assert.equal(env.messages.at(-1).msg.type, 'PLAY');
    cast.castSeek(150);
    assert.equal(env.messages.at(-1).msg.resumeState, 'PLAYBACK_START');

    // castVolume clamps and sends mute
    cast.castVolume(false, 80);
    cast.castVolume(true, 50);
    assert.deepEqual(env.volCalls, [['vol', 0.8], ['mute', false], ['vol', 0], ['mute', true]]);

    // stopCasting stops media, leaves session, ignores subsequent session gone() callback
    cast.stopCasting();
    assert.equal(cast.isCasting(), false);
    assert.equal(state.player.cast, false);
    assert.equal(env.messages.at(-1).msg.type, 'STOP');
    assert.deepEqual(env.endedSessions, [true]);
    env.defaultSession._emit(false);
    assert.equal(state.player.cast, false);

    // Multi-part recording using thin wrapper getSessionObj + part 1
    cast._resetForTest();
    let wrapperReq;
    const env2 = setupMockEnv({
      loadMediaImpl: (req, res) => { wrapperReq = req; res({ mediaSessionId: 10 }); },
    });
    env2.ctxMock._session = { getSessionObj: () => env2.defaultSession };
    setPlayer({ id: 'v2', status: 'loading', part: 1, link: 0 });
    await cast.startCasting(vMulti, 1, 0, 0);
    assert.equal(wrapperReq.media.contentId, 'https://example.com/p2.mp4');
    assert.equal(wrapperReq.media.contentType, 'audio/mp4');
    assert.equal(wrapperReq.media.metadata.title, 'Povestea lui Harap-Alb · Partea 2');
    assert.equal(wrapperReq.media.metadata.images, undefined);
  } finally {
    cleanup();
  }
});

test('startCasting handles stale abort, cancel/no_devices, sleep-timer pause, and missing link', async () => {
  try {
    // Abort during requestSession -> releases acquired session
    let resolveReq;
    const env = setupMockEnv({
      requestSessionImpl: (ctx, sess) => new Promise((r) => {
        resolveReq = () => { ctx._session = sess; r(); };
      }),
    });
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    const pending = cast.startCasting(vArchive, 0, 0, 10);
    await new Promise((r) => setTimeout(r, 10));
    cast.castAbort();
    resolveReq();
    await pending;
    assert.equal(cast.isCasting(), false);
    assert.deepEqual(env.endedSessions, [true]);
    assert.equal(env.plays.length, 0);

    // Abort during loadMedia -> releases session
    cast._resetForTest();
    let resolveLoad;
    const envLoadAbort = setupMockEnv({
      loadMediaImpl: (_req, res) => { resolveLoad = () => res({ mediaSessionId: 10 }); },
    });
    const pendingLoad = cast.startCasting(vArchive, 0, 0, 10);
    await new Promise((r) => setTimeout(r, 10));
    cast.castAbort();
    resolveLoad();
    await pendingLoad;
    assert.deepEqual(envLoadAbort.endedSessions, [true]);

    // Cancel / no_devices_available errors stay silent and resume phone if playing
    cast._resetForTest();
    const envCancel = setupMockEnv({ requestSessionImpl: () => Promise.reject('cancel') });
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 20);
    assert.equal(state.player.castNote, null);
    assert.deepEqual(envCancel.plays, [['v1', 20, 0, 0]]);

    cast._resetForTest();
    setupMockEnv({ requestSessionImpl: () => Promise.reject({ code: 'no_devices_available' }) });
    await cast.startCasting(vArchive, 0, 0, 20);
    assert.equal(state.player.castNote, null);

    // Missing link -> real castErr + resumes phone
    cast._resetForTest();
    const envNoLink = setupMockEnv();
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 5, 15);
    assert.equal(state.player.castNote, 'castErr');
    assert.deepEqual(envNoLink.plays, [['v1', 15, 5, 0]]);

    // Sleep timer castPause() during device picker pauses speaker immediately after load
    cast._resetForTest();
    let resolveSleepReq;
    const envSleep = setupMockEnv({
      requestSessionImpl: (ctx, sess) => new Promise((r) => {
        resolveSleepReq = () => { ctx._session = sess; r(); };
      }),
    });
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    const sleepCast = cast.startCasting(vArchive, 0, 0, 5);
    await new Promise((r) => setTimeout(r, 10));
    cast.castPause();
    resolveSleepReq();
    await sleepCast;
    assert.equal(state.player.status, 'paused');
    assert.equal(envSleep.messages.some((m) => m.msg.type === 'PAUSE'), true);
  } finally {
    cleanup();
  }
});

test('follow tracks receiver states, castFloor, update listeners, IDLE finish/error, and gone()', async () => {
  try {
    const env = setupMockEnv();
    const oldMedia = env.makeMediaObj({ mediaSessionId: 5, playerState: 'PLAYING', currentTime: 999, duration: 999 });
    const newMedia = env.makeMediaObj({
      mediaSessionId: 20,
      playerState: 'BUFFERING',
      getEstimatedTime: () => 25,
      duration: 0,
      media: { contentDuration: 400 },
    });
    env.defaultSession.media = [oldMedia, newMedia];
    env.defaultSession.loadMedia = (_req, res) => res({ mediaSessionId: 20 });

    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 0);
    assert.equal(state.player.status, 'loading');
    assert.ok(!env.ticks.some(([t]) => t === 999));

    // Receiver transitions to PAUSED -> saves pos & updates status
    newMedia.playerState = 'PAUSED';
    newMedia._emit(true);
    assert.equal(state.player.status, 'paused');
    assert.ok(env.counts().saves >= 2);
    assert.deepEqual(env.ticks.at(-1), [25, 400]);

    // Receiver transitions to PLAYING -> status playing
    newMedia.playerState = 'PLAYING';
    newMedia._emit(true);
    assert.equal(state.player.status, 'playing');

    // Update listener alive=false -> gone() pauses phone cleanly
    newMedia._emit(false);
    assert.equal(cast.isCasting(), false);
    assert.equal(state.player.cast, false);
    assert.equal(state.player.status, 'paused');

    // IDLE + FINISHED -> finish() sets ended and poll stops updating
    cast._resetForTest();
    const envFin = setupMockEnv();
    envFin.defaultSession.media = [envFin.makeMediaObj({ mediaSessionId: 10, playerState: 'PLAYING' })];
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 0);
    envFin.defaultSession.media[0].playerState = 'IDLE';
    envFin.defaultSession.media[0].idleReason = 'FINISHED';
    envFin.defaultSession.media[0]._emit(true);
    assert.equal(envFin.counts().finishes, 1);
    assert.equal(state.player.status, 'ended');
    // Disconnected session when already ended keeps status ended
    envFin.defaultSession._state = 'disconnected';
    envFin.defaultSession._emit(true);
    assert.equal(state.player.cast, false);
    assert.equal(state.player.status, 'ended');

    // IDLE + ERROR -> hands back to phone at playhead
    cast._resetForTest();
    const envIdleErr = setupMockEnv();
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 0);
    envIdleErr.defaultSession.media[0].playerState = 'IDLE';
    envIdleErr.defaultSession.media[0].idleReason = 'ERROR';
    envIdleErr.defaultSession.media[0]._emit(true);
    assert.equal(state.player.castNote, 'castErr');
    assert.deepEqual(envIdleErr.plays, [['v1', 42, 0, 0]]);
  } finally {
    cleanup();
  }
});

test('recast updates castFloor, handles failure fallback, and uses getMediaSession fallback', async () => {
  try {
    const env = setupMockEnv();
    const m2 = env.makeMediaObj({ mediaSessionId: 30, playerState: 'PLAYING', currentTime: 5, duration: 300 });
    delete env.defaultSession.media;
    env.defaultSession.getMediaSession = () => m2;

    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 0);
    assert.equal(cast.isCasting(), true);

    // recast to multi-part recording
    env.defaultSession.loadMedia = (_req, res) => res({ mediaSessionId: 31 });
    m2.mediaSessionId = 31;
    await cast.recast(vMulti, 1, 0, 10);
    assert.equal(cast.isCasting(), true);

    // recast failure falls back to local playback on phone
    env.defaultSession.loadMedia = (_req, _res, rej) => rej(new Error('fail'));
    await cast.recast(vMulti, 1, 0, 77);
    assert.equal(cast.isCasting(), false);
    assert.equal(state.player.castNote, 'castErr');
    assert.deepEqual(env.plays, [['v2', 77, 0, 1]]);

    // stale recast ignores resolution and rejection, and idle controls no-op safely
    cast.castToggle();
    cast.castSeek(10);
    cast._resetForTest();
    const envStale = setupMockEnv();
    setPlayer({ id: 'v1', status: 'playing', part: 0, link: 0 });
    await cast.startCasting(vArchive, 0, 0, 0);
    let resolveRecast;
    envStale.defaultSession.loadMedia = (_req, res) => { resolveRecast = () => res({ mediaSessionId: 40 }); };
    const pRecast = cast.recast(vMulti, 0, 0, 5);
    cast.castAbort();
    resolveRecast();
    await pRecast;
    assert.equal(envStale.plays.length, 0);
  } finally {
    cleanup();
  }
});
