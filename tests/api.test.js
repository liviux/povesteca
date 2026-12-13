import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPage } from '../api/page.js';

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(txt) { this.body = txt; },
  };
}

test('api/ratings GET, POST, validation, and rate limits work in dev/memory mode', async () => {
  const envKeys = ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'VERCEL'];
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
  const origFetch = globalThis.fetch;

  for (const k of envKeys) delete process.env[k];
  globalThis.fetch = () => { throw new Error('Unexpected network call in unit test'); };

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

    // Bad payload
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'bad id!', stars: 5 }, headers: {} }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 6 }, headers: {} }, res);
    assert.equal(res.statusCode, 400);

    // Valid vote
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 5 }, headers: { 'x-forwarded-for': '1.2.3.4' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [5, 1] });

    // Second vote from same IP within 20 min hits wait rate limit
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'alta-poveste', stars: 4 }, headers: { 'x-forwarded-for': '1.2.3.4' } }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(JSON.parse(res.body).error, 'wait');

    // Vote from different IP on same story accumulates
    res = mockRes();
    await ratingsHandler({ method: 'POST', body: { id: 'capra-disc', stars: 3 }, headers: { 'x-forwarded-for': '5.6.7.8' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.body), { rating: [8, 2] });

    // On Vercel without Redis env vars, returns 503 off
    process.env.VERCEL = '1';
    res = mockRes();
    await ratingsHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 503);
    assert.deepEqual(JSON.parse(res.body), { error: 'off' });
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
  stats: [3707, 4406, 44],
  stories: {
    'capra-iezi': ['Capra cu <trei> "iezi"', ['Ion Creangă'], 'basm', 1875, 'O capră pleacă în pădure.', 'https://img.example/capra.jpg', 2],
  },
  versions: {
    'capra-disc': ['capra-iezi', 'Capra cu trei iezi (1965)', 'src1', 600, 'teatru-radiofonic', 1965, null],
  },
  sources: {
    src1: ['Electrecord', 'Discuri vechi românești.', 50],
  },
  collections: {
    col1: ['EXE 01166', 'Disc cu 2 povești.', 'src1', 2, 'disc'],
  },
  people: {
    'Ion Creangă': [10, 0, 'https://upload.wikimedia.org/creanga.jpg', 'https://ro.wikipedia.org/wiki/Ion_Creang%C4%83', null],
  },
};

test('api/page renderPage generates dynamic OG, canonical, JSON-LD, noindex and 404', () => {
  // Story with HTML special characters properly escaped
  const st = renderPage('/poveste/capra-iezi', TEMPLATE, SEO);
  assert.equal(st.status, 200);
  assert.match(st.html, /<title>Capra cu &lt;trei&gt; &quot;iezi&quot; · Povesteca<\/title>/);
  assert.match(st.html, /<link rel="canonical" href="https:\/\/povesteca\.top\/poveste\/capra-iezi" \/>/);
  assert.match(st.html, /<meta property="og:image" content="https:\/\/img\.example\/capra\.jpg" \/>/);
  const stLd = JSON.parse(st.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(stLd['@type'], 'Book');

  // Version falls back to story cover and builds AudioObject JSON-LD
  const ver = renderPage('/inregistrare/capra-disc', TEMPLATE, SEO);
  assert.equal(ver.status, 200);
  assert.match(ver.html, /<meta property="og:image" content="https:\/\/img\.example\/capra\.jpg" \/>/);
  const verLd = JSON.parse(ver.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(verLd['@type'], 'AudioObject');
  assert.equal(verLd.duration, 'PT600S');

  // /autor/:name canonicalizes to /persoana/:name
  const person = renderPage('/autor/Ion%20Creang%C4%83', TEMPLATE, SEO);
  assert.equal(person.status, 200);
  assert.match(person.html, /<link rel="canonical" href="https:\/\/povesteca\.top\/persoana\/Ion%20Creang%C4%83" \/>/);
  assert.match(person.html, /<meta property="og:image" content="https:\/\/upload\.wikimedia\.org\/creanga\.jpg" \/>/);

  // /ale-mele gets noindex
  const mine = renderPage('/ale-mele', TEMPLATE, SEO);
  assert.equal(mine.status, 200);
  assert.match(mine.html, /<meta name="robots" content="noindex" \/>/);

  // Unknown route returns 404 + noindex
  const missing = renderPage('/nu-exista/nimic', TEMPLATE, SEO);
  assert.equal(missing.status, 404);
  assert.match(missing.html, /<meta name="robots" content="noindex" \/>/);
});
