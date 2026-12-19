// Vercel serverless HTML shell renderer: injects per-route title, description, canonical,
// Open Graph / Twitter cards, JSON-LD structured data, and real 404/noindex status codes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'https://povesteca.top';
const DEFAULT_IMG = `${BASE}/icon-512.png`;
const DEFAULT_DESC = 'Povești audio de calitate pentru copii, în limba română: teatru radiofonic și alte povești jucate de actori, cu regie, muzică sau efecte sonore.';
const KIND_RO = {
  'teatru-radiofonic': 'Teatru radiofonic',
  dramatizare: 'Poveste dramatizată',
  narata: 'Poveste citită',
  educativa: 'Educativă',
};

const esc = (s) => String(s || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const jsonLdTag = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const fmtDur = (sec) => {
  const m = Math.round((sec || 0) / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};

const safeDecode = (s) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

// The SEO index ships as 32 shards keyed by id, so a cold start parses one to three of them instead of all 2.6 MB.
// Same FNV-1a as shardOf in src/catalog-logic.js, which this function doesn't import: its Intl setup costs ~9 ms.
export const SEO_SHARDS = 32;
export function seoShard(id) {
  const s = String(id);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % SEO_SHARDS;
}
// Used by scripts/seo-index.js: { kind: { id: row } } becomes SEO_SHARDS objects of the same shape
export function splitSeo(index) {
  const shards = Array.from({ length: SEO_SHARDS }, () => ({}));
  for (const [kind, rows] of Object.entries(index)) {
    for (const [id, row] of Object.entries(rows)) (shards[seoShard(id)][kind] ||= {})[id] = row;
  }
  return shards;
}

function buildHead({ title, description, canonical, image, imageSize, ogType = 'website', noindex = false, ld }) {
  const fullTitle = title ? `${title} · Povesteca` : 'Povesteca · povești audio pentru copii';
  const desc = (description || DEFAULT_DESC).slice(0, 200);
  const img = image || DEFAULT_IMG;
  const lines = [
    `<title>${esc(fullTitle)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    noindex ? '<meta name="robots" content="noindex" />' : null,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(title || 'Povesteca')}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    imageSize ? `<meta property="og:image:width" content="${imageSize[0]}" />\n    <meta property="og:image:height" content="${imageSize[1]}" />` : null,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:type" content="${ogType}" />`,
    '<meta property="og:locale" content="ro_RO" />',
    '<meta property="og:site_name" content="Povesteca" />',
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${esc(title || 'Povesteca')}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    ld ? jsonLdTag(ld) : null,
  ].filter(Boolean);
  return lines.join('\n    ');
}

export function renderPage(rawPath, template, seo) {
  const pathOnly = String(rawPath || '/').split('?')[0].split('#')[0];
  const cleanPath = pathOnly.startsWith('/') ? pathOnly : '/' + pathOnly;
  const seg = cleanPath.split('/').filter(Boolean).map(safeDecode);

  let status = 200;
  let meta;
  let noscriptText = 'Povesteca are nevoie de JavaScript ca să redea poveștile.';

  if (seg.length === 0) {
    const [stN, vN, srcN] = seo('stats', '') || [0, 0, 0];
    meta = {
      title: null,
      description: `${DEFAULT_DESC} ${stN} de povești și ${vN} înregistrări din ${srcN} de surse gratuite.`,
      canonical: `${BASE}/`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
      ld: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Povesteca',
        url: `${BASE}/`,
        inLanguage: 'ro',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${BASE}/explorare?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    };
  } else if (seg[0] === 'explorare' && seg.length === 1) {
    meta = {
      title: 'Explorează',
      description: 'Caută și filtrează povești audio românești pentru copii după vârstă, gen, temă, atmosferă, durată, autor sau distribuție.',
      canonical: `${BASE}/explorare`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
    };
  } else if (seg[0] === 'surse' && seg.length === 1) {
    meta = {
      title: 'Surse',
      description: 'Arhivele, posturile de radio, teatrele și canalele de unde provin poveștile audio din catalogul Povesteca.',
      canonical: `${BASE}/surse`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
    };
  } else if (seg[0] === 'despre' && seg.length === 1) {
    meta = {
      title: 'Despre proiect',
      description: 'Cum este construit și verificat catalogul Povesteca: povești audio în limba română pentru copii până la 14 ani, fără conturi, reclame sau voci AI.',
      canonical: `${BASE}/despre`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
    };
  } else if (seg[0] === 'ale-mele' && seg.length === 1) {
    meta = {
      title: 'Ale mele',
      description: 'Poveștile salvate și istoricul tău de ascultare, păstrate doar în browserul acestui dispozitiv.',
      canonical: `${BASE}/ale-mele`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
      noindex: true,
    };
  } else if (seg[0] === 'poveste' && seg[1] && seo('stories', seg[1])) {
    const id = seg[1];
    const [stTitle, authors, , year, summary, cover] = seo('stories', id);
    const authorStr = (authors || []).join(', ');
    const canonical = `${BASE}/poveste/${encodeURIComponent(id)}`;
    const desc = summary || `${stTitle} de ${authorStr} — poveste audio în limba română pe Povesteca.`;
    meta = {
      title: stTitle,
      description: desc,
      canonical,
      image: cover || DEFAULT_IMG,
      imageSize: cover ? null : [512, 512],
      ogType: 'book',
      ld: {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: stTitle,
        inLanguage: 'ro',
        url: canonical,
        ...(authors?.length ? { author: authors.map((name) => ({ '@type': 'Person', name })) } : {}),
        ...(year ? { datePublished: String(year) } : {}),
        ...(cover ? { image: cover } : {}),
        ...(summary ? { description: summary } : {}),
      },
    };
    noscriptText = `${stTitle}${authorStr ? ` de ${authorStr}` : ''}. ${summary || ''} (Povesteca are nevoie de JavaScript ca să redea poveștile.)`.trim();
  } else if (seg[0] === 'inregistrare' && seg[1] && seo('versions', seg[1])) {
    const id = seg[1];
    const [storyId, vTitle, srcId, dur, kind, , vCover] = seo('versions', id);
    const st = seo('stories', storyId);
    const [stTitle, authors, , , summary, stCover] = st || ['', [], null, null, '', null];
    const srcName = seo('sources', srcId)?.[0];
    const canonical = `${BASE}/inregistrare/${encodeURIComponent(id)}`;
    const cover = vCover || stCover;
    const prefix = [KIND_RO[kind], dur ? fmtDur(dur) : null, srcName].filter(Boolean).join(' · ');
    const desc = summary ? `${prefix ? prefix + ' — ' : ''}${summary}` : `${stTitle} (${vTitle}) — ${prefix || 'poveste audio pe Povesteca'}.`;
    meta = {
      title: stTitle || vTitle,
      description: desc,
      canonical,
      image: cover || DEFAULT_IMG,
      imageSize: cover ? null : [512, 512],
      ogType: 'music.song',
      ld: {
        '@context': 'https://schema.org',
        '@type': 'AudioObject',
        name: stTitle || vTitle,
        ...(vTitle && vTitle !== stTitle ? { alternateName: vTitle } : {}),
        inLanguage: 'ro',
        url: canonical,
        ...(dur ? { duration: `PT${dur}S` } : {}),
        ...(cover ? { thumbnailUrl: cover } : {}),
        ...(desc ? { description: desc } : {}),
        ...(srcName ? { publisher: { '@type': 'Organization', name: srcName } } : {}),
      },
    };
    noscriptText = `${stTitle} (${vTitle}) · ${prefix}. ${summary || ''} (Povesteca are nevoie de JavaScript ca să redea poveștile.)`.trim();
  } else if ((seg[0] === 'persoana' || seg[0] === 'autor') && seg[1]) {
    const name = seg.slice(1).join('/');
    const p = seo('people', name);
    if (p) {
      const [sCount, vCount, photo, wiki, gr] = p;
      const canonical = `${BASE}/persoana/${encodeURIComponent(name)}`;
      const parts = [sCount ? `${sCount} povești` : null, vCount ? `${vCount} înregistrări` : null].filter(Boolean);
      const desc = `${name} pe Povesteca${parts.length ? ` (${parts.join(' · ')})` : ''} — povești audio în limba română.`;
      const sameAs = [wiki, gr].filter(Boolean);
      meta = {
        title: name,
        description: desc,
        canonical,
        image: photo || DEFAULT_IMG,
        imageSize: photo ? null : [512, 512],
        ogType: 'profile',
        ld: {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name,
          url: canonical,
          ...(photo ? { image: photo } : {}),
          ...(sameAs.length ? { sameAs } : {}),
        },
      };
      noscriptText = `${desc} (Povesteca are nevoie de JavaScript ca să redea poveștile.)`;
    }
  } else if (seg[0] === 'sursa' && seg[1] && seo('sources', seg[1])) {
    const id = seg[1];
    const [name, descRo] = seo('sources', id);
    const canonical = `${BASE}/sursa/${encodeURIComponent(id)}`;
    meta = {
      title: name,
      description: descRo || `${name} — sursă de povești audio pe Povesteca.`,
      canonical,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
      ld: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name,
        description: descRo || DEFAULT_DESC,
        url: canonical,
      },
    };
  } else if (seg[0] === 'colectie' && seg[1] && seo('collections', seg[1])) {
    const id = seg[1];
    const [cTitle, descRo] = seo('collections', id);
    const canonical = `${BASE}/colectie/${encodeURIComponent(id)}`;
    meta = {
      title: cTitle,
      description: descRo || `${cTitle} — colecție de povești audio pe Povesteca.`,
      canonical,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
      ld: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: cTitle,
        description: descRo || DEFAULT_DESC,
        url: canonical,
      },
    };
  }

  if (!meta) {
    status = 404;
    meta = {
      title: 'Pagina nu există',
      description: DEFAULT_DESC,
      canonical: `${BASE}${cleanPath}`,
      image: DEFAULT_IMG,
      imageSize: [512, 512],
      noindex: true,
    };
  }

  const headHtml = buildHead(meta);
  const seoRe = /<!-- __SEO_HEAD__ -->[\s\S]*?<!-- \/__SEO_HEAD__ -->/;
  let html = seoRe.test(template)
    ? template.replace(seoRe, headHtml)
    : template.replace(/<title>[\s\S]*?<\/title>/, headHtml);
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript>${esc(noscriptText)}</noscript>`);
  return { status, html };
}

let cachedTemplate = null;
const shards = [];
// seo('stories', id) and the like: each shard is read from disk the first time a route needs it
const seoFromDisk = (kind, id) => {
  const n = seoShard(id);
  const rows = (shards[n] ||= JSON.parse(readFileSync(join(process.cwd(), 'dist', '_seo', `${n}.json`), 'utf8')))[kind];
  // own keys only: /poveste/constructor used to find Object.prototype.constructor and crash with a 500
  return rows && Object.hasOwn(rows, id) ? rows[id] : undefined;
};
function loadAssets() {
  if (!cachedTemplate) {
    cachedTemplate = readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf8');
  }
  return { template: cachedTemplate, seo: seoFromDisk };
}

export function createHandler(load = loadAssets) {
  return function handler(req, res) {
    const urlObj = new URL(req.url || '/', BASE);
    const targetPath = (typeof req.query?.path === 'string' ? req.query.path : urlObj.searchParams.get('path')) || urlObj.pathname;
    const { template, seo } = load();
    const { status, html } = renderPage(targetPath, template, seo);
    res.statusCode = status;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    // Pages only change with a deploy, and each deploy has its own CDN cache key; Vercel drops s-maxage and swr for browsers
    res.setHeader(
      'cache-control',
      status === 200
        ? 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800'
        : 'public, max-age=0, s-maxage=3600',
    );
    res.end(html);
  };
}

export default createHandler();
