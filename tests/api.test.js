import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pageHandler, { renderPage, createHandler, seoShard, splitSeo, SEO_SHARDS } from '../api/page.js';

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(txt) { this.body = txt; },
  };
}

function streamReq(method, chunks, headers = {}) {
  return {
    method,
    headers,
    async *[Symbol.asyncIterator]() {
      for (const c of chunks) yield c;
    },
  };
}

test('api/ratings dev/memory mode handles GET, POST, streamed bodies, rate limits, and VERCEL=1 503', async () => {
  const envKeys = ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'VERCEL'];
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
  const origFetch = globalThis.fetch;
  const origNow = Date.now;

  for (const k of envKeys) delete process.env[k];
  globalThis.fetch = () => { throw new Error('Unexpected network call in dev-mode unit test'); };

  try {
    const { default: ratingsHandler } = await import('../api/ratings.js');

    // GET initially empty
    let res = mockRes();
    await ratingsHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), {});

    // Method not allowed
    res = mockRes();
    await ratingsHandler({ method: 'DELETE', headers: {} }, res);
    assert.equal(res.statusCode, 405);

    // Bad payload (missing/invalid id or stars)
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'bad id!', stars: 5 }, headers: {} }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 6 }, headers: {} }, res);
    assert.equal(res.statusCode, 400);

    // Streamed malformed JSON & oversized (>10KB) body -> 400
    res = mockRes();
    await ratingsHandler(streamReq('POST', ['{bad', 'json']), res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await ratingsHandler(streamReq('POST', ['{"id":"a",', 'x'.repeat(11000)]), res);
    assert.equal(res.statusCode, 400);

    // Valid streamed POST vote
    let now = 1_700_000_000_000;
    Date.now = () => now;
    res = mockRes();
    await ratingsHandler(
      streamReq('POST', ['{"id":"capra-disc",', '"stars":5}'], { 'x-forwarded-for': '1.2.3.4, 9.9.9.9' }),
      res,
    );
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [5, 1] });

    // Second vote from same IP within 20 min hits 'wait' rate limit
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'alta-poveste', stars: 4 }, headers: { 'x-forwarded-for': '1.2.3.4' } }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(JSON.parse(res.body).error, 'wait');

    // Advance 25 minutes: gap expired, same recording within 24h hits 'today' and rolls back gap via DEL
    now += 25 * 60 * 1000;
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 4 }, headers: { 'x-forwarded-for': '1.2.3.4' } }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(JSON.parse(res.body).error, 'today');

    // Because gap was rolled back via DEL, voting for a DIFFERENT recording right away succeeds
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'alta-poveste', stars: 4 }, headers: { 'x-forwarded-for': '1.2.3.4' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [4, 1] });

    // Vote from different IP via socket.remoteAddress accumulates
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 3 }, headers: {}, socket: { remoteAddress: '5.6.7.8' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [8, 2] });

    // GET reflects accumulated votes
    res = mockRes();
    await ratingsHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { 'capra-disc': [8, 2], 'alta-poveste': [4, 1] });

    // On Vercel without Redis env vars, returns 503 off
    process.env.VERCEL = '1';
    res = mockRes();
    await ratingsHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 503);
    assert.deepEqual(JSON.parse(res.body), { error: 'off' });
  } finally {
    Date.now = origNow;
    globalThis.fetch = origFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});

test('api/ratings Redis REST pipeline mode handles success and upstream errors safely', async () => {
  const envKeys = ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'VERCEL'];
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
  const origFetch = globalThis.fetch;

  for (const k of envKeys) delete process.env[k];
  process.env.KV_REST_API_URL = 'https://redis.test.invalid';
  process.env.KV_REST_API_TOKEN = 'test-token';

  let mockFetch;
  globalThis.fetch = (url, opts) => mockFetch(url, opts);

  try {
    const { default: redisHandler } = await import('../api/ratings.js');

    // GET via Redis pipeline
    mockFetch = async (url, opts) => {
      assert.equal(url, 'https://redis.test.invalid/pipeline');
      assert.equal(opts.headers.authorization, 'Bearer test-token');
      return {
        ok: true,
        json: async () => [
          { result: ['v1', '9', 'v-only-count', '0'] },
          { result: ['v1', '2', 'v-only-count', '1'] },
        ],
      };
    };
    let res = mockRes();
    await redisHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { v1: [9, 2], 'v-only-count': [0, 1] });
    assert.equal(res.headers['cache-control'], 'public, max-age=30, s-maxage=30, stale-while-revalidate=86400');

    // POST via single atomic Redis EVAL pipeline
    const seenCmds = [];
    let luaResult = ['ok', 14, 3];
    mockFetch = async (_, opts) => {
      const cmds = JSON.parse(opts.body);
      seenCmds.push(cmds);
      return { ok: true, json: async () => [{ result: luaResult }] };
    };
    res = mockRes();
    await redisHandler({ method: 'POST', body: { id: 'v1', stars: 5 }, headers: { 'x-forwarded-for': '9.8.7.6' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [14, 3] });
    assert.equal(res.headers['cache-control'], 'no-store'); // the voter's fresh total is never cached
    assert.equal(seenCmds.length, 1);
    assert.equal(seenCmds[0][0][0], 'EVAL');

    luaResult = ['wait'];
    res = mockRes();
    await redisHandler({ method: 'POST', body: { id: 'v1', stars: 5 }, headers: { 'x-forwarded-for': '9.8.7.6' } }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(JSON.parse(res.body).error, 'wait');

    luaResult = ['today'];
    res = mockRes();
    await redisHandler({ method: 'POST', body: { id: 'v1', stars: 5 }, headers: { 'x-forwarded-for': '9.8.7.6' } }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(JSON.parse(res.body).error, 'today');

    luaResult = null;
    res = mockRes();
    await redisHandler({ method: 'POST', body: { id: 'v1', stars: 5 }, headers: { 'x-forwarded-for': '9.8.7.6' } }, res);
    assert.equal(res.statusCode, 503);

    // Non-200 HTTP from Redis -> 503
    mockFetch = async () => ({ ok: false, status: 500 });
    res = mockRes();
    await redisHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 503);

    // Malformed / error entry inside Redis pipeline response -> 503
    mockFetch = async () => ({ ok: true, json: async () => [{ error: 'ERR oops' }, { result: [] }] });
    res = mockRes();
    await redisHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 503);

    mockFetch = async () => ({ ok: true, json: async () => 'not-an-array' });
    res = mockRes();
    await redisHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 503);
  } finally {
    globalThis.fetch = origFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});

const TEMPLATE = `<!doctype html><html lang="ro"><head>
<!-- __SEO_HEAD__ -->
<title>Default</title>
<!-- /__SEO_HEAD__ -->
</head><body><div id="app"></div><noscript>Default</noscript></body></html>`;

const SEO = {
  stats: { '': [3707, 4406, 44] },
  stories: {
    'capra-iezi': ['Capra cu <trei> "iezi"', ['Ion Creangă'], 'basm', 1875, 'O capră pleacă în pădure.', 'https://img.example/capra.jpg', 2],
    'fara-coperta': ['Fără copertă', [], 'poveste', null, '', null, 1],
  },
  versions: {
    'capra-disc': ['capra-iezi', 'Capra cu trei iezi (1965)', 'src1', 600, 'teatru-radiofonic', 1965, null],
    'long-rec': ['fara-coperta', 'Fără copertă', 'src2', 4200, 'narata', null, 'https://img.example/long.jpg'],
  },
  sources: {
    src1: ['Electrecord', 'Discuri vechi românești.', 50],
    src2: ['Altă sursă', '', 5],
  },
  collections: {
    col1: ['EXE 01166', 'Disc cu 2 povești.', 'src1', 2, 'disc'],
    col2: ['Serie fără descriere', '', 'src2', 3, 'series'],
  },
  people: {
    'Ion Creangă': [10, 0, 'https://upload.wikimedia.org/creanga.jpg', 'https://ro.wikipedia.org/wiki/Ion_Creang%C4%83', null],
    'Actor Fără Poză': [0, 4, null, null, null],
  },
};
const seo = (kind, id) => SEO[kind]?.[id];

test('api/page renderPage generates dynamic OG, canonical, JSON-LD, noindex and 404 across all routes', () => {
  // Home
  const home = renderPage('/', TEMPLATE, seo);
  assert.equal(home.status, 200);
  assert.match(home.html, /<title>Povesteca · povești audio pentru copii<\/title>/);
  assert.match(home.html, /3707 de povești și 4406 înregistrări din 44 de surse/);
  const homeLd = JSON.parse(home.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(homeLd['@type'], 'WebSite');

  // Static pages
  for (const path of ['/explorare', '/surse', '/despre']) {
    const r = renderPage(path + '?q=test#hash', TEMPLATE, seo);
    assert.equal(r.status, 200);
    assert.ok(!r.html.includes('noindex'));
  }

  // Story with cover + HTML escaping + year + summary
  const st = renderPage('/poveste/capra-iezi', TEMPLATE, seo);
  assert.equal(st.status, 200);
  assert.match(st.html, /<title>Capra cu &lt;trei&gt; &quot;iezi&quot; · Povesteca<\/title>/);
  assert.match(st.html, /<link rel="canonical" href="https:\/\/povesteca\.top\/poveste\/capra-iezi" \/>/);
  assert.match(st.html, /<meta property="og:image" content="https:\/\/img\.example\/capra\.jpg" \/>/);
  const stLd = JSON.parse(st.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(stLd['@type'], 'Book');
  assert.equal(stLd.datePublished, '1875');

  // Story without cover/summary/year
  const st2 = renderPage('poveste/fara-coperta', TEMPLATE, seo);
  assert.equal(st2.status, 200);
  assert.match(st2.html, /icon-512\.png/);

  // Version falls back to story cover and builds AudioObject JSON-LD
  const ver = renderPage('/inregistrare/capra-disc', TEMPLATE, seo);
  assert.equal(ver.status, 200);
  assert.match(ver.html, /<meta property="og:image" content="https:\/\/img\.example\/capra\.jpg" \/>/);
  const verLd = JSON.parse(ver.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(verLd['@type'], 'AudioObject');
  assert.equal(verLd.duration, 'PT600S');
  assert.equal(verLd.alternateName, 'Capra cu trei iezi (1965)');

  // Long version >= 60 min where vTitle === stTitle omits alternateName
  const verLong = renderPage('/inregistrare/long-rec', TEMPLATE, seo);
  assert.equal(verLong.status, 200);
  const longLd = JSON.parse(verLong.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(longLd.alternateName, undefined);
  assert.match(verLong.html, /1 h 10 min/);

  // /autor/:name canonicalizes to /persoana/:name
  const person = renderPage('/autor/Ion%20Creang%C4%83', TEMPLATE, seo);
  assert.equal(person.status, 200);
  assert.match(person.html, /<link rel="canonical" href="https:\/\/povesteca\.top\/persoana\/Ion%20Creang%C4%83" \/>/);
  assert.match(person.html, /<meta property="og:image" content="https:\/\/upload\.wikimedia\.org\/creanga\.jpg" \/>/);

  // Person with recordings only and no photo
  const actor = renderPage('/persoana/Actor%20F%C4%83r%C4%83%20Poz%C4%83', TEMPLATE, seo);
  assert.equal(actor.status, 200);
  assert.match(actor.html, /4 înregistrări/);

  // Sources & Collections (with and without description)
  assert.equal(renderPage('/sursa/src1', TEMPLATE, seo).status, 200);
  assert.equal(renderPage('/sursa/src2', TEMPLATE, seo).status, 200);
  assert.equal(renderPage('/colectie/col1', TEMPLATE, seo).status, 200);
  assert.equal(renderPage('/colectie/col2', TEMPLATE, seo).status, 200);

  // /ale-mele gets noindex
  const mine = renderPage('/ale-mele', TEMPLATE, seo);
  assert.equal(mine.status, 200);
  assert.match(mine.html, /<meta name="robots" content="noindex" \/>/);

  // Unknown route & malformed percent encoding return 404 + noindex
  const missing = renderPage('/nu-exista/%E0%A4%A', TEMPLATE, seo);
  assert.equal(missing.status, 404);
  assert.match(missing.html, /<meta name="robots" content="noindex" \/>/);

  // Template fallback without SEO comments still works
  const fallback = renderPage('/despre', '<title>X</title><noscript>Y</noscript>', seo);
  assert.equal(fallback.status, 200);
  assert.match(fallback.html, /<title>Despre proiect · Povesteca<\/title>/);
});

test('api/page createHandler sets HTTP status, headers, and routes from query or URL', () => {
  const handler = createHandler(() => ({ template: TEMPLATE, seo }));

  let res = mockRes();
  handler({ url: '/api/page?path=/poveste/capra-iezi', query: { path: '/poveste/capra-iezi' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(res.headers['cache-control'], 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');

  res = mockRes();
  handler({ url: '/api/page?path=/missing-route' }, res);
  assert.equal(res.statusCode, 404);
  assert.equal(res.headers['cache-control'], 'public, max-age=0, s-maxage=3600');

  res = mockRes();
  handler({ url: '/surse' }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.body, /<title>Surse · Povesteca<\/title>/);
});

test('api/page splits the SEO index into shards and reads only the ones a route needs', () => {
  const shards = splitSeo(SEO);
  assert.equal(shards.length, SEO_SHARDS);
  const merged = {};
  for (const sh of shards) for (const [kind, rows] of Object.entries(sh)) Object.assign((merged[kind] ||= {}), rows);
  assert.deepEqual(merged, SEO);
  for (const [kind, rows] of Object.entries(SEO)) for (const id in rows) assert.equal(shards[seoShard(id)][kind][id], rows[id]);

  const dir = mkdtempSync(join(tmpdir(), 'povesteca-seo-'));
  const cwd = process.cwd();
  try {
    mkdirSync(join(dir, 'dist', '_seo'), { recursive: true });
    writeFileSync(join(dir, 'dist', 'index.html'), TEMPLATE);
    // only the shards these routes need exist, so reading any other one would throw
    const needed = new Set(['', 'capra-disc', 'capra-iezi', 'src1', 'Ion Creangă', 'col1', 'constructor', '__proto__'].map(seoShard));
    assert.ok(needed.size < SEO_SHARDS);
    for (const n of needed) writeFileSync(join(dir, 'dist', '_seo', `${n}.json`), JSON.stringify(shards[n]));
    process.chdir(dir);
    for (const path of ['/', '/inregistrare/capra-disc', '/autor/Ion%20Creang%C4%83', '/colectie/col1', '/despre', '/nu-exista']) {
      const res = mockRes();
      pageHandler({ url: '/api/page?path=' + encodeURIComponent(path) }, res);
      const want = renderPage(path, TEMPLATE, seo);
      assert.equal(res.statusCode, want.status, path);
      assert.equal(res.body, want.html, path);
    }
    // ids named like Object.prototype keys are plain 404s, not crashes
    for (const path of ['/poveste/constructor', '/sursa/__proto__', '/persoana/constructor', '/inregistrare/__proto__', '/colectie/constructor']) {
      const res = mockRes();
      pageHandler({ url: '/api/page?path=' + encodeURIComponent(path) }, res);
      assert.equal(res.statusCode, 404, path);
    }
  } finally {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  }
});
