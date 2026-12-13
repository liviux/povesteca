import test from 'node:test';
import assert from 'node:assert/strict';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';

function setupBrowserEnv(initialRaw) {
  const storage = new Map(initialRaw !== undefined ? [['povesteca:v1', initialRaw]] : []);
  const winListeners = new Map();
  const docListeners = new Map();
  const historyCalls = [];
  const scrollCalls = [];

  globalThis.localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
  };
  globalThis.location = { pathname: '/', search: '' };
  globalThis.history = {
    pushState: (_, __, url) => {
      const [p, q = ''] = url.split('?');
      globalThis.location.pathname = p;
      globalThis.location.search = q ? '?' + q : '';
      historyCalls.push(['push', url]);
    },
    replaceState: (_, __, url) => {
      const [p, q = ''] = url.split('?');
      globalThis.location.pathname = p;
      globalThis.location.search = q ? '?' + q : '';
      historyCalls.push(['replace', url]);
    },
  };
  globalThis.addEventListener = (t, f) => (winListeners.get(t) || winListeners.set(t, new Set()).get(t)).add(f);
  globalThis.removeEventListener = (t, f) => winListeners.get(t)?.delete(f);
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.window = {
    scrollTo: (x, y) => scrollCalls.push([x, y]),
    dispatchEvent: (ev) => {
      for (const f of winListeners.get(ev.type) || []) f(ev);
    },
  };
  globalThis.Event = class Event { constructor(type) { this.type = type; } };
  globalThis.document = {
    addEventListener: (t, f) => (docListeners.get(t) || docListeners.set(t, new Set()).get(t)).add(f),
    removeEventListener: (t, f) => docListeners.get(t)?.delete(f),
  };

  return { storage, winListeners, docListeners, historyCalls, scrollCalls };
}

function makeFakeDom() {
  const makeNode = (tag) => ({
    nodeType: tag === '#text' ? 3 : 1,
    tagName: tag.toUpperCase(),
    childNodes: [],
    style: {},
    set data(v) { this._data = v; },
    get data() { return this._data; },
    set textContent(v) { this._data = v; },
    get textContent() { return this._data || ''; },
    appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const i = ref ? this.childNodes.indexOf(ref) : -1;
      if (i >= 0) this.childNodes.splice(i, 0, c);
      else this.childNodes.push(c);
      return c;
    },
    removeChild(c) {
      const i = this.childNodes.indexOf(c);
      if (i >= 0) this.childNodes.splice(i, 1);
      c.parentNode = null;
      return c;
    },
    remove() {
      this.parentNode?.removeChild(this);
    },
    setAttribute() {},
    removeAttribute() {},
  });
  globalThis.document.createElement = (t) => makeNode(t);
  globalThis.document.createElementNS = (_, t) => makeNode(t);
  globalThis.document.createTextNode = (txt) => {
    const n = makeNode('#text');
    n.data = txt;
    return n;
  };
  return makeNode('div');
}

test('store.js state mutations, toggleIn, addHistory, navigate, hooks, and ratings API work end-to-end', async () => {
  const env = setupBrowserEnv(JSON.stringify({ maxAge: 7, volume: 150, muted: 1, hideYoutube: 1 }));
  const root = makeFakeDom();
  const origFetch = globalThis.fetch;

  try {
    const store = await import('../src/store.js');
    assert.equal(store.state.maxAge, 7);
    assert.equal(store.state.volume, 100);
    assert.equal(store.state.ageAsked, true);

    // Mount a Preact component using useStore (full and selector-based), useT, useRoute
    let latest, selRenders = 0;
    function Probe() {
      const s = store.useStore();
      const [t, lang] = store.useT();
      const route = store.useRoute();
      latest = { lang, route, exploreLabel: t.explore, favCount: s.favStories.length };
      return h('div', null, route);
    }
    function SelProbe() {
      selRenders++;
      const pair = store.useStore((x) => [x.maxAge, x.hideYoutube]);
      return h('span', null, pair.join(':'));
    }
    await act(() => {
      render(h('div', null, h(Probe), h(SelProbe)), root);
    });
    assert.equal(latest.lang, 'ro');
    assert.equal(latest.route, '/');
    assert.equal(selRenders, 1);

    // set(obj) and set(fn) + setPlayer (selector probe stays at 1 render for unrelated player/lang change)
    await act(() => {
      store.setPlayer({ status: 'playing' });
    });
    assert.equal(store.state.player.status, 'playing');
    assert.equal(selRenders, 1);

    await act(() => {
      store.set((prev) => ({ lang: prev.lang === 'ro' ? 'en' : 'ro' }));
    });
    assert.equal(latest.lang, 'en');
    assert.equal(latest.exploreLabel, 'Browse');
    assert.equal(selRenders, 1);

    await act(() => {
      store.set({ maxAge: 8 });
    });
    assert.equal(selRenders, 2);

    // toggleIn adds and removes
    store.toggleIn('favStories', 's1');
    assert.deepEqual(store.state.favStories, ['s1']);
    store.toggleIn('favStories', 's1');
    assert.deepEqual(store.state.favStories, []);

    // addHistory deduplicates and caps at 40 entries
    for (let i = 0; i < 45; i++) store.addHistory(`v-${i}`);
    assert.equal(store.state.history.length, 40);
    assert.equal(store.state.history[0].id, 'v-44');
    store.addHistory('v-10');
    assert.equal(store.state.history.length, 40);
    assert.equal(store.state.history[0].id, 'v-10');

    // Flush pending debounced save via pagehide
    for (const f of env.winListeners.get('pagehide') || []) f();
    const saved = JSON.parse(env.storage.get('povesteca:v1'));
    assert.equal(saved.lang, 'en');
    assert.equal(saved.history.length, 40);

    // navigate pushState, no-op on same URL, replaceState
    await act(() => {
      store.navigate('/explorare?q=urs');
    });
    assert.equal(latest.route, '/explorare?q=urs');
    assert.equal(env.scrollCalls.length, 1);

    await act(() => {
      store.navigate('/explorare?q=urs'); // same URL -> no-op
    });
    assert.equal(env.historyCalls.length, 1);

    await act(() => {
      store.navigate('/surse', true);
    });
    assert.equal(env.historyCalls[1][0], 'replace');
    assert.equal(env.scrollCalls.length, 1); // replaceState doesn't scroll

    // Simulated link click interception in useRoute's document click listener
    const clickHandlers = [...(env.docListeners.get('click') || [])];
    assert.ok(clickHandlers.length > 0);
    let prevented = false;
    await act(() => {
      clickHandlers[0]({
        button: 0,
        target: { closest: () => ({ target: '', hasAttribute: () => false, getAttribute: () => '/despre' }) },
        preventDefault() { prevented = true; },
      });
    });
    assert.equal(prevented, true);
    assert.equal(globalThis.location.pathname, '/despre');

    // External/API links ignored
    prevented = false;
    clickHandlers[0]({
      button: 0,
      target: { closest: () => ({ target: '', hasAttribute: () => false, getAttribute: () => '/api/ratings' }) },
      preventDefault() { prevented = true; },
    });
    assert.equal(prevented, false);

    // Unmount component cleanly
    await act(() => {
      render(null, root);
    });

    // loadRatings: failure -> ratingsOk=false; success + sessionStorage + __RATINGS_FETCH__
    const sess = new Map();
    globalThis.sessionStorage = { getItem: (k) => (sess.has(k) ? sess.get(k) : null), setItem: (k, v) => sess.set(k, v) };
    globalThis.fetch = async () => ({ ok: false });
    await store.loadRatings();
    assert.equal(store.state.ratingsOk, false);

    globalThis.__RATINGS_FETCH__ = Promise.resolve({ ok: true, json: async () => ({ v1: [10, 2] }) });
    await store.loadRatings();
    assert.equal(store.state.ratingsOk, true);
    assert.deepEqual(store.state.ratings, { v1: [10, 2] });
    assert.ok(sess.has('povesteca:ratings'));

    // Cached sessionStorage ratings still work when subsequent background fetch fails
    globalThis.fetch = async () => ({ ok: false });
    await store.loadRatings();
    assert.equal(store.state.ratingsOk, true);

    // vote & voteBlock
    assert.equal(store.voteBlock('v1'), null);
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ rating: [15, 3] }) });
    const okVote = await store.vote('v1', 5);
    assert.deepEqual(okVote, { ok: true });
    assert.deepEqual(store.voteBlock('v1'), { reason: 'today' });
    assert.deepEqual(store.voteBlock('v2')?.reason, 'wait');

    // 429 wait error updates lastVoteAt
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ error: 'wait', retryAfter: 120 }) });
    const waitRes = await store.vote('v2', 4);
    assert.deepEqual(waitRes, { ok: false, error: 'wait', minutes: 2 });

    // Network/JSON failure fallback
    globalThis.fetch = async () => ({ ok: false, json: async () => { throw new Error('bad'); } });
    const errRes = await store.vote('v3', 3);
    assert.deepEqual(errRes, { ok: false, error: 'off', minutes: 1 });

    // Flush any remaining saveTimer
    for (const f of env.winListeners.get('pagehide') || []) f();
  } finally {
    globalThis.fetch = origFetch;
  }
});
