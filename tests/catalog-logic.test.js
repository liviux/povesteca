import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fitsAge, fitsYoutube, fitsRecording, filterLinks, partsOf,
  applyFilters, sortVersions, similarStories, duplicateMap, score,
  buildSearchStateSync, runSearch, spanOf, savedPartPos, savedOffset,
  SHARD_COUNT, shardOf, findActiveLinkIndex, clampLinkIndex, pagesOf, withoutPages, putPages, indexPeople,
} from '../src/catalog-logic.js';
import { label, ENUMS } from '../src/i18n.js';

const sampleStories = [
  { id: 's1', title: 'Capra cu trei iezi', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', themes: ['animale', 'familie', 'curaj'], characters: ['Capra', 'Lupul'], summary: { ro: 'O capră pleacă în pădure.', en: 'A goat goes to the forest.' } },
  { id: 's2', title: 'Punguța cu doi bani', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', themes: ['animale', 'istetime'], characters: ['Cocoșul', 'Boierul'], summary: { ro: 'Un cocoș găsește o punguță.', en: 'A rooster finds a purse.' } },
  { id: 's3', title: 'Ursul păcălit de vulpe', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', themes: ['animale', 'istetime', 'padure'], characters: ['Ursul', 'Vulpea'], summary: { ro: 'Vulpea îl păcălește pe urs.', en: 'The fox tricks the bear.' } },
  { id: 's4', title: 'Războiul lumilor', author: 'H. G. Wells', genre: 'roman', origin: 'british', themes: ['aventura', 'stiinta', 'supravietuire'], characters: ['Marțienii'], summary: { ro: 'Invazie marțiană pe Pământ.', en: 'Martian invasion.' } },
  { id: 's5', title: 'Povestea lui Harap-Alb', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', themes: ['curaj', 'prietenie', 'zmei'], characters: ['Harap-Alb', 'Spânul'], summary: { ro: 'Un fiu de crai pleacă la drum.', en: 'A prince sets out on a journey.' } },
  { id: 's6', title: 'Basm popular', author: 'folclor românesc', genre: 'basm', origin: 'romanian', themes: ['magie'], characters: ['Făt-Frumos'], summary: { ro: 'Voinic în căutarea zânei.', en: 'Hero seeking fairy.' } },
];

const sampleVersions = [
  { id: 'v1', storyId: 's1', title: 'Capra cu trei iezi (disc)', sourceId: 'src1', duration: 600, kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta', moods: ['linistitoare'], age: 4, quality: 5, year: 1965, links: [{ type: 'audio', url: 'https://example.com/a.mp3' }, { type: 'youtube', id: 'aaaaaaaaaaa' }] },
  { id: 'v1b', storyId: 's1', title: 'Capra YT mirror', sourceId: 'src2', duration: 590, kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta', moods: ['linistitoare'], age: 4, quality: 4, year: 1965, links: [{ type: 'youtube', id: 'bbbbbbbbbbb' }] },
  { id: 'v2', storyId: 's2', title: 'Punguța cu doi bani', sourceId: 'src1', duration: 480, kind: 'narata', voices: 'narator', sfx: 'fara', music: 'fara', moods: ['amuzanta'], age: 3, quality: 4, links: [{ type: 'youtube', id: 'ccccccccccc' }] },
  { id: 'v3', storyId: 's3', title: 'Ursul păcălit', sourceId: 'src1', duration: 540, kind: 'dramatizare', voices: 'distributie', sfx: 'discrete', music: 'ambientala', moods: ['amuzanta'], age: 4, quality: 4, links: [{ type: 'archive', id: 'disc1', file: 'urs.mp3', start: 60, end: 600 }] },
  { id: 'v4', storyId: 's4', title: 'Războiul lumilor', sourceId: 'src1', duration: 3800, kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta', moods: ['intensa', 'aventuroasa'], age: 12, quality: 5, links: [{ type: 'audio', url: 'https://example.com/w.mp3' }] },
  {
    id: 'v5', storyId: 's5', title: 'Harap-Alb (2 părți)', sourceId: 'src1', duration: 1500, kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta', moods: ['aventuroasa'], age: 8, quality: 5,
    parts: [
      { title: 'Partea 1', duration: 700, links: [{ type: 'audio', url: 'https://example.com/h1.mp3', start: 10 }, { type: 'youtube', id: 'ddddddddddd', start: 0 }] },
      { title: 'Partea 2', duration: 800, links: [{ type: 'youtube', id: 'eeeeeeeeeee' }] },
    ],
  },
  { id: 'v6', storyId: 's6', title: 'Basm', sourceId: 'src1', duration: 500, kind: 'narata', voices: 'narator', sfx: 'fara', music: 'fara', moods: [], age: 6, quality: 3, links: [{ type: 'audio', url: 'https://example.com/b.mp3' }] },
];

const storyById = new Map(sampleStories.map((s) => [s.id, s]));
const sourceById = new Map([['src1', { id: 'src1', name: 'Electrecord' }], ['src2', { id: 'src2', name: 'Canal YT' }]]);
const collectionById = new Map([['col1', { id: 'col1', items: ['v1', 'v3'] }]]);
const collectionOf = new Map([['v1', { c: collectionById.get('col1'), i: 0 }], ['v3', { c: collectionById.get('col1'), i: 1 }]]);
const peopleByVersion = new Map([
  ['v1', ['Ion Creangă', 'Marin Moraru', 'Tamara Buciuceanu']],
  ['v1b', ['Marin Moraru', 'Tamara Buciuceanu']],
  ['v4', ['Victor Rebengiuc']],
]);

test('fitsAge, fitsYoutube, fitsRecording and filterLinks work accurately', () => {
  assert.equal(fitsAge(sampleVersions[4], 10), false); // age 12 > 10
  assert.equal(fitsAge(sampleVersions[4], 12), true);

  // v1 has [audio, youtube] -> stays visible, youtube link removed
  assert.equal(fitsYoutube(sampleVersions[0], true), true);
  assert.deepEqual(filterLinks(sampleVersions[0], 0, true), [{ type: 'audio', url: 'https://example.com/a.mp3' }]);

  // v1b is YouTube-only -> hidden when hideYoutube=true, falls back to raw links if forced open
  assert.equal(fitsYoutube(sampleVersions[1], true), false);
  assert.equal(fitsRecording(sampleVersions[1], { maxAge: 14, hideYoutube: true }), false);
  assert.deepEqual(filterLinks(sampleVersions[1], 0, true), [{ type: 'youtube', id: 'bbbbbbbbbbb' }]);

  // v5 has Part 1 [audio, yt] and Part 2 [yt-only] -> whole recording hidden when hideYoutube=true
  assert.equal(fitsYoutube(sampleVersions[5], true), false);
  assert.equal(partsOf(sampleVersions[5], true)[0].links.length, 1);
  assert.equal(partsOf(sampleVersions[5], true)[0].links[0].type, 'audio');
  assert.equal(partsOf(sampleVersions[5], true)[1].links[0].type, 'youtube');

  // Reconcile active playing link index across hideYoutube toggles
  const ytFirstVer = {
    id: 'vy',
    links: [{ type: 'youtube', id: 'yyyyyyyyyyy' }, { type: 'archive', id: 'discY', file: 'y.mp3' }],
  };
  const filteredHideOn = filterLinks(ytFirstVer, 0, true);
  assert.equal(filteredHideOn.length, 1);
  const playingArchive = filteredHideOn[0];
  const linksAfterShowYt = filterLinks(ytFirstVer, 0, false);
  assert.equal(findActiveLinkIndex(linksAfterShowYt, playingArchive), 1);
  assert.equal(findActiveLinkIndex(filteredHideOn, linksAfterShowYt[0]), -1);
  assert.equal(findActiveLinkIndex(linksAfterShowYt, null), -1);
  assert.equal(clampLinkIndex(filteredHideOn, 5), 0);
  assert.equal(clampLinkIndex(linksAfterShowYt, -2), 0);

  // Audio -> YouTube -> Archive: hiding YouTube while playing Archive moves index from 2 to 1
  const midYtVer = {
    id: 'vm',
    links: [{ type: 'audio', url: 'https://example.com/1.mp3' }, { type: 'youtube', id: 'zzzzzzzzzzz' }, { type: 'archive', id: 'discM', file: 'm.mp3' }],
  };
  const activeMidArchive = midYtVer.links[2];
  assert.equal(findActiveLinkIndex(filterLinks(midYtVer, 0, true), activeMidArchive), 1);
});

test('applyFilters supports minAge, theme, and combined filters', () => {
  const ctx = { storyById, collectionById, peopleByVersion };
  const min8 = applyFilters(sampleVersions, { minAge: '8' }, ctx);
  assert.deepEqual(min8.map((v) => v.id), ['v4', 'v5']);

  const themeIstetime = applyFilters(sampleVersions, { theme: 'istetime' }, ctx);
  assert.deepEqual(themeIstetime.map((v) => v.id), ['v2', 'v3']);

  const colFiltered = applyFilters(sampleVersions, { col: 'col1', dur: 'scurt' }, ctx);
  assert.deepEqual(colFiltered.map((v) => v.id), ['v1', 'v3']);
});

test('search handles diacritics, typos, stopwords and field weights', () => {
  const state = buildSearchStateSync(sampleVersions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS });
  // Without diacritics + stopword
  const r1 = runSearch(state, 'punguta cu doi bani');
  assert.ok(r1.has('v2'));
  // One-letter typo ("razbouil" -> "razboiul")
  const r2 = runSearch(state, 'razbouil lumilor');
  assert.ok(r2.has('v4'));
  // Person match ("Moraru")
  const r3 = runSearch(state, 'Moraru');
  assert.ok(r3.has('v1') && r3.has('v1b'));
  // Title score beats summary score
  const r4 = runSearch(state, 'ursul');
  assert.ok(r4.get('v3') >= 10);
});

test('similarStories ranks related tales and respects filtered pool', () => {
  const active = sampleStories.filter((s) => s.id !== 's4');
  const vByS = new Map(sampleVersions.map((v) => [v.storyId, v]));
  const sim = similarStories('s2', {
    stories: active,
    storyById,
    bestVersion: (sid) => vByS.get(sid),
    limit: 5,
  });
  // s3 shares author Ion Creanga, themes animale + istetime, genre, origin, close age -> should be top!
  assert.equal(sim[0].id, 's3');
  assert.ok(!sim.some((s) => s.id === 's2')); // excludes self
  assert.ok(!sim.some((s) => s.id === 's6')); // unrelated folktale excluded
});

test('duplicateMap, Bayesian score, and sortVersions', () => {
  const dups = duplicateMap([sampleVersions[0], sampleVersions[1]], peopleByVersion);
  assert.equal(dups.get('v1b')?.id, 'v1');
  assert.ok(score([5, 1]) < score([45, 10])); // 1 five-star < 10 4.5-stars
  const sorted = sortVersions(sampleVersions, 'scurte', {}, null, { storyById });
  assert.equal(sorted[0].id, 'v2');
});

test('player spanOf, savedPartPos, savedOffset handle timestamped and multi-part recordings', () => {
  const discVer = sampleVersions[3]; // start 60, end 600
  assert.deepEqual(spanOf(discVer, 0, 0, false), { start: 60, end: 600 });
  assert.equal(savedOffset(discVer, 180, false), 120);

  const multiVer = sampleVersions[5]; // Part 0 [audio start=10, yt start=0]
  assert.deepEqual(spanOf(multiVer, 0, 0, false), { start: 10, end: 0 });
  assert.deepEqual(spanOf(multiVer, 1, 0, false), { start: 0, end: 0 });
  // When hideYoutube=true, link 0 is audio (start 10)
  assert.deepEqual(spanOf(multiVer, 0, 0, true), { start: 10, end: 0 });
  assert.deepEqual(savedPartPos(multiVer, { p: 1, t: 250 }, true), { part: 1, offset: 250, totalOffset: 950 });
  assert.deepEqual(savedPartPos(null, null), { part: 0, offset: 0, totalOffset: 0 });
  assert.deepEqual(savedPartPos(discVer, { t: 120 }), { part: 0, offset: 60, totalOffset: 60 });
});

test('applyFilters, sortVersions, search cache, nearWord, and similarStories edge cases', () => {
  const ctx = { storyById, collectionById, peopleByVersion };
  // Exercise every filter branch
  assert.equal(applyFilters(sampleVersions, { kind: 'dramatizare', voices: 'distributie', sfx: 'discrete', music: 'ambientala', mood: 'amuzanta', age: '5', genre: 'basm', origin: 'romanian', author: 'Ion Creangă', char: 'Vulpea', source: 'src1' }, ctx).length, 1);
  assert.equal(applyFilters(sampleVersions, { person: 'Victor Rebengiuc' }, ctx).length, 1);
  assert.equal(applyFilters([{ id: 'orphan', storyId: 'missing' }], {}, ctx).length, 0);

  // All sort modes + fallback
  const rel = new Map([['v2', 10], ['v1', 20]]);
  const randomRank = new Map(sampleVersions.map((v, i) => [v.id, sampleVersions.length - i]));
  const ratings = { v1: [15, 3], v2: [12, 3], v4: [5, 1] };
  for (const mode of ['relevanta', 'aleator', 'recomandate', 'rating', 'scurte', 'lungi', 'titlu', 'recente', 'unknown-sort']) {
    const res = sortVersions(sampleVersions, mode, ratings, rel, { storyById, randomRank });
    assert.equal(res.length, sampleVersions.length);
  }

  // Search cache hit, cache eviction (>20 queries), empty/stopword queries, single-char & 2-typo long words
  const sState = buildSearchStateSync(sampleVersions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS });
  assert.equal(runSearch(sState, ''), null);
  assert.equal(runSearch(sState, 'si cu de'), null);
  assert.ok(runSearch(sState, 'u') instanceof Map);
  // Cached hit + >20 unique searches to cover cache & seen eviction
  for (let i = 0; i < 55; i++) runSearch(sState, `qword${i} razboiu${i % 2 ? 'x' : 'l'}`);
  assert.ok(runSearch(sState, 'razboiul') instanceof Map);
  assert.ok(runSearch(sState, 'razboiul') instanceof Map); // cache hit

  // Similar stories: missing target, no themes/chars/non-generic author, character overlap, age >= 4 penalty
  assert.deepEqual(similarStories('missing-id', { stories: sampleStories, storyById, bestVersion: () => null }), []);
  const sMap = new Map(sampleStories.map((s) => [s.id, s]));
  sMap.set('s-empty', { id: 's-empty', title: 'Goala', author: 'anonim' });
  assert.deepEqual(similarStories('s-empty', { stories: sampleStories, storyById: sMap, bestVersion: () => null }), []);

  const extraStories = [
    ...sampleStories,
    { id: 's7', title: 'Capra 2', author: 'Alt Autor', genre: 'basm', origin: 'romanian', themes: ['familie'], characters: ['Capra'] },
  ];
  const extMap = new Map(extraStories.map((s) => [s.id, s]));
  const vByS = new Map(sampleVersions.map((v) => [v.storyId, v]));
  vByS.set('s7', { id: 'v7', storyId: 's7', age: 4, quality: 5, moods: ['linistitoare'] });
  const simCapra = similarStories('s1', { stories: extraStories, storyById: extMap, bestVersion: (id) => vByS.get(id), limit: 5 });
  assert.ok(simCapra.some((s) => s.id === 's7'));

  // duplicateMap with ORIGINAL_MODERN and same source skipped
  assert.equal(duplicateMap([sampleVersions[0], sampleVersions[2]], peopleByVersion).size, 0);

  // shardOf maps story IDs deterministically across SHARD_COUNT buckets
  assert.equal(SHARD_COUNT, 32);
  const sA = shardOf('capra-cu-trei-iezi');
  assert.equal(sA, shardOf('capra-cu-trei-iezi'));
  assert.ok(sA >= 0 && sA < SHARD_COUNT);
  assert.ok(shardOf('') >= 0 && shardOf('') < SHARD_COUNT);
});

test('searchInput keeps every field the search index reads', async () => {
  const { readFileSync } = await import('node:fs');
  const load = (n) => JSON.parse(readFileSync(new URL(`../catalog/${n}.json`, import.meta.url), 'utf8'));
  const { searchInput } = await import('../src/catalog-logic.js');
  const { people } = await import('../src/data.js');
  const versions = load('versions'), stories = load('stories'), sources = load('sources'), collections = load('collections');
  const storyById = new Map(stories.map((s) => [s.id, s]));
  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const collectionOf = new Map();
  for (const c of collections) c.items.forEach((id, i) => collectionOf.set(id, { c, i }));
  const peopleByVersion = new Map(versions.map((v) => [v.id, people(v)]));
  const full = buildSearchStateSync(versions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS });
  // what the worker receives: the slim copy, after a structured clone
  const msg = structuredClone(searchInput(versions, { storyById, sourceById, collectionOf }));
  const slim = buildSearchStateSync(msg.versions, {
    storyById: new Map(msg.stories), sourceById: new Map(msg.sources), collectionOf: new Map(msg.collectionOf), peopleByVersion, label, ENUMS,
  });
  assert.ok(full.vocab.length > 1000 && full.versionIds.length > 1000);
  assert.deepEqual(slim.versionIds, full.versionIds);
  assert.deepEqual(slim.vocab, full.vocab);
  assert.deepEqual(slim.postings, full.postings);
});

// sortVersions as it was before keys were worked out once per recording: the order must not change
function referenceSort(list, sort, ratings = {}, rel, { storyById, randomRank, hideYoutube = false }, { score, linkRank, compareRo }) {
  let cache = null;
  if (!sort || sort === 'recomandate' || !['relevanta', 'aleator', 'rating', 'scurte', 'lungi', 'titlu', 'recente'].includes(sort)) {
    cache = new Map(list.map((v) => [v.id, [(ratings[v.id]?.[1] || 0) >= 3 ? score(ratings[v.id]) : 0, v.quality || 0, linkRank(v, hideYoutube)]]));
  } else if (sort === 'rating') {
    cache = new Map(list.map((v) => [v.id, score(ratings[v.id])]));
  }
  const rec = (a, b) => { const ra = cache.get(a.id), rb = cache.get(b.id); return rb[0] - ra[0] || rb[1] - ra[1] || ra[2] - rb[2]; };
  const by = {
    relevanta: (a, b) => (rel?.get(b.id) || 0) - (rel?.get(a.id) || 0),
    aleator: (a, b) => (randomRank?.get(a.id) ?? 0) - (randomRank?.get(b.id) ?? 0),
    recomandate: rec,
    rating: (a, b) => cache.get(b.id) - cache.get(a.id),
    scurte: (a, b) => a.duration - b.duration,
    lungi: (a, b) => b.duration - a.duration,
    titlu: (a, b) => compareRo(storyById.get(a.storyId)?.title, storyById.get(b.storyId)?.title),
    recente: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''),
  }[sort] || rec;
  return [...list].sort((a, b) => by(a, b) || compareRo(storyById.get(a.storyId)?.title, storyById.get(b.storyId)?.title));
}

test('sortVersions keeps the previous order in every mode, with or without titleRank', async () => {
  const { readFileSync } = await import('node:fs');
  const { titleRanks, score, linkRank, compareRo } = await import('../src/catalog-logic.js');
  const load = (n) => JSON.parse(readFileSync(new URL(`../catalog/${n}.json`, import.meta.url), 'utf8'));
  const versions = load('versions'), stories = load('stories');
  const storyById = new Map(stories.map((s) => [s.id, s]));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ratings = {}, rel = new Map();
  for (const v of versions) {
    if (rnd() < 0.3) ratings[v.id] = [Math.floor(rnd() * 40), 1 + Math.floor(rnd() * 8)];
    if (rnd() < 0.5) rel.set(v.id, Math.floor(rnd() * 5));
  }
  const randomRank = new Map(versions.map((v) => [v.id, Math.floor(rnd() * 50)]));
  const list = [...versions, { id: 'orphan', storyId: 'no-such-story', duration: 300 }];
  const titleRank = titleRanks(storyById);
  for (const sort of [undefined, 'recomandate', 'relevanta', 'aleator', 'rating', 'scurte', 'lungi', 'titlu', 'recente', 'other']) {
    const want = referenceSort(list, sort, ratings, rel, { storyById, randomRank }, { score, linkRank, compareRo }).map((v) => v.id);
    const ids = (ctx) => sortVersions(list, sort, ratings, rel, ctx).map((v) => v.id);
    assert.deepEqual(ids({ storyById, randomRank }), want, String(sort));
    assert.deepEqual(ids({ storyById, randomRank, titleRank }), want, String(sort) + ' with titleRank');
  }
});

test('the links\' pages left out of the first file go back onto the same links', async () => {
  const { readFileSync } = await import('node:fs');
  const versions = JSON.parse(readFileSync(new URL('../catalog/versions.json', import.meta.url), 'utf8'));
  let restored = 0;
  for (const v of versions) {
    const pages = pagesOf(v);
    const back = structuredClone(withoutPages(v));
    assert.ok(![...(back.links || []), ...(back.parts || []).flatMap((pt) => pt.links || [])].some((l) => 'page' in l));
    if (pages) { putPages(back, pages); restored++; }
    assert.deepEqual(back, v);
  }
  assert.ok(restored > 1000);
  assert.equal(pagesOf({ links: [{ type: 'youtube', id: 'x' }] }), null);
});

test('indexPeople, shard by shard, ends where a full rebuild does, in catalog order', async () => {
  const { readFileSync } = await import('node:fs');
  const versions = JSON.parse(readFileSync(new URL('../catalog/versions.json', import.meta.url), 'utf8'));
  const people = (v) => [...(v.credits?.narrator || []), ...(v.credits?.cast || []).map((x) => x.name), ...(v.credits?.director ? [v.credits.director] : [])];
  const full = new Map();
  for (const v of versions) for (const n of new Set(people(v))) full.set(n, [...(full.get(n) || []), v.id]);
  const maps = { order: new Map(versions.map((v, i) => [v.id, i])), peopleByVersion: new Map(), versionsByPerson: new Map() };
  const shards = Array.from({ length: SHARD_COUNT }, (_, k) => versions.filter((v) => shardOf(v.storyId) === k));
  for (const k of [7, 0, 31, 3, 7, ...Array.from({ length: SHARD_COUNT }, (_, i) => SHARD_COUNT - 1 - i)]) indexPeople(shards[k], people, maps);
  indexPeople(versions, people, maps); // the details file after the shards: nothing moves
  const ids = (m) => Object.fromEntries([...m].map(([n, vs]) => [n, vs.map((v) => v.id)]).sort(([a], [b]) => (a < b ? -1 : 1)));
  assert.deepEqual(ids(maps.versionsByPerson), Object.fromEntries([...full].sort(([a], [b]) => (a < b ? -1 : 1))));
  // a credit that changes moves the recording off the old name
  const v = versions.find((x) => x.credits?.director);
  const old = v.credits.director;
  const changed = { ...v, credits: { ...v.credits, director: 'Nimeni Altcineva' } };
  maps.order.set(changed.id, maps.order.get(v.id));
  indexPeople([v], () => [], maps);
  indexPeople([changed], people, maps);
  assert.ok(!(maps.versionsByPerson.get(old) || []).some((x) => x.id === v.id));
  assert.deepEqual(maps.versionsByPerson.get('Nimeni Altcineva').map((x) => x.id), [v.id]);
});
