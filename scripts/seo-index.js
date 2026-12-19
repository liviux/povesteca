// Writes dist/_seo/<shard>.json after the build so api/page.js can inject per-route OG meta & JSON-LD.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { authorsOf, rawLinksOf, splitNames } from '../src/catalog-logic.js';
import { SEO_SHARDS, splitSeo } from '../api/page.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../catalog/${n}.json`, import.meta.url), 'utf8'));
const [stories, versions, sources, collections, wiki] = ['stories', 'versions', 'sources', 'collections', 'wiki'].map(load);

const HEAVY = /(^|\.)(discogs\.com|eteatru\.ro|libsyn\.com|cloudfront\.net|radiomoldova\.md|srr\.ro|radiomures\.ro|minipovesti\.ro|povestilecristinei\.ro)$/i;
function ogCoverUrl(v) {
  if (!v || v.cover === false) return null;
  let src = typeof v.cover === 'string' ? v.cover : null;
  if (!src) {
    for (const l of rawLinksOf(v, 0)) {
      if (l.type === 'archive') { src = `https://archive.org/services/img/${l.id}`; break; }
      if (l.type === 'youtube') { src = `https://i.ytimg.com/vi/${l.id}/hqdefault.jpg`; break; }
    }
  }
  if (!src) return null;
  try {
    const host = new URL(src).hostname;
    if (HEAVY.test(host)) return `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=600&h=600&fit=cover&output=jpg&q=80`;
  } catch {}
  return src;
}

const byStory = new Map();
const bySource = new Map();
for (const v of versions) {
  (byStory.get(v.storyId) || byStory.set(v.storyId, []).get(v.storyId)).push(v);
  (bySource.get(v.sourceId) || bySource.set(v.sourceId, []).get(v.sourceId)).push(v);
}

const linkRank = (v) => ({ audio: 0, youtube: 1, archive: 2 }[rawLinksOf(v, 0)[0]?.type] ?? 3);
const bestForStory = (sid) => {
  const vs = byStory.get(sid) || [];
  return [...vs].sort((a, b) => (b.quality || 0) - (a.quality || 0) || linkRank(a) - linkRank(b))[0];
};

const storyMap = {};
for (const s of stories) {
  const vs = byStory.get(s.id) || [];
  const best = bestForStory(s.id);
  storyMap[s.id] = [
    s.title,
    authorsOf(s),
    s.genre || null,
    s.year ?? null,
    s.summary?.ro || s.summary?.en || '',
    ogCoverUrl(best),
    vs.length,
  ];
}

const versionMap = {};
for (const v of versions) {
  versionMap[v.id] = [
    v.storyId,
    v.title,
    v.sourceId,
    v.duration,
    v.kind || null,
    v.year ?? null,
    ogCoverUrl(v),
  ];
}

const sourceMap = {};
for (const src of sources) {
  sourceMap[src.id] = [src.name, src.description?.ro || '', (bySource.get(src.id) || []).length];
}

const collectionMap = {};
for (const c of collections) {
  collectionMap[c.id] = [c.title, c.description?.ro || '', c.sourceId, (c.items || []).length, c.type || 'series'];
}

const personStoryCount = new Map();
const personRecCount = new Map();
for (const s of stories) {
  for (const a of authorsOf(s)) if (a) personStoryCount.set(a, (personStoryCount.get(a) || 0) + 1);
}
for (const v of versions) {
  const c = v.credits || {};
  const set = new Set([
    ...(c.narrator || []),
    ...(c.cast || []).map((x) => x.name),
    ...[c.director, c.adaptation, c.music, c.songs, c.soundDesign].flatMap(splitNames),
  ]);
  for (const n of set) if (n) personRecCount.set(n, (personRecCount.get(n) || 0) + 1);
}
const allPeopleNames = new Set([...personStoryCount.keys(), ...personRecCount.keys(), ...Object.keys(wiki.people || {})]);
const peopleMap = {};
for (const n of allPeopleNames) {
  const w = wiki.people?.[n];
  peopleMap[n] = [
    personStoryCount.get(n) || 0,
    personRecCount.get(n) || 0,
    w?.photo?.src || null,
    w?.wikipedia || null,
    w?.goodreads || null,
  ];
}

const seo = {
  stats: { '': [stories.length, versions.length, sources.length] }, // one row, keyed '' so it shards like the rest
  stories: storyMap,
  versions: versionMap,
  sources: sourceMap,
  collections: collectionMap,
  people: peopleMap,
};

mkdirSync(fileURLToPath(new URL('../dist/_seo', import.meta.url)), { recursive: true });
let size = 0;
splitSeo(seo).forEach((shard, n) => {
  const out = JSON.stringify(shard);
  size += out.length;
  writeFileSync(fileURLToPath(new URL(`../dist/_seo/${n}.json`, import.meta.url)), out);
});
console.log(`seo-index: ${(size / 1024).toFixed(1)} KB in ${SEO_SHARDS} shards (${stories.length} stories, ${versions.length} versions, ${allPeopleNames.size} people)`);
