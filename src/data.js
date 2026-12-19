// the catalog without its long texts; see vite.config.js
const getUrls = () => globalThis.__CATALOG_URLS__ || {};
import { label, ENUMS } from './i18n.js';
import { set, state } from './store.js';
import { unpackMain } from './catalog-codec.js';
import {
  authorsOf, splitNames, rawPartsOf, rawLinksOf, hasParts, hasNonYoutubeLink,
  filterLinks, partsOf as partsOfFiltered, fitsAge as fitsAgeOnly, fitsYoutube as fitsYoutubeOnly,
  fitsRecording, score, byRecommended as byRec, norm, compareRo,
  DURATIONS, FILTER_KEYS, applyFilters, sortVersions as sortVer,
  similarStories as findSimilar, duplicateMap as findDuplicates,
  searchIndexer, searchInput, runSearch, shardOf, titleRanks, putPages, indexPeople,
} from './catalog-logic.js';

export {
  authorsOf, splitNames, rawPartsOf, rawLinksOf, hasParts, hasNonYoutubeLink,
  score, norm, compareRo, DURATIONS, FILTER_KEYS, applyFilters,
};

export const REPO = 'https://github.com/liviux/povesteca';

export const sources = [];
export const collections = [];
// the whole catalogue; `stories` and `versions` below hold only what fits Settings (age + YouTube toggle)
export const allStories = [];
export const allVersions = [];
export const storyById = new Map();
export const versionById = new Map();
export const sourceById = new Map();
export const collectionById = new Map();
export const allVersionsByStory = new Map();
export const allVersionsBySource = new Map();
export const collectionOf = new Map();

export const stories = [];
export const versions = [];
export const versionsByStory = new Map();
export const versionsBySource = new Map();
export const storiesByAuthor = new Map();

export let loadError = null;
let mainPromise = null;
let randomRank = new Map();
export let randomStoryRank = new Map();

export const partsOf = (v) => partsOfFiltered(v, state.hideYoutube);
export const linksOf = (v, partIdx = 0) => filterLinks(v, partIdx, state.hideYoutube);
export const byRecommended = (ratings = {}) => byRec(ratings, state.hideYoutube);

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const groupInto = (list, key, target) => {
  target.clear();
  for (const x of list) {
    let bucket = target.get(x[key]);
    if (!bucket) target.set(x[key], (bucket = []));
    bucket.push(x);
  }
};

export const fitsAge = (v) => fitsAgeOnly(v, state.maxAge);
export const fitsYoutube = (v) => fitsYoutubeOnly(v, state.hideYoutube);
export const fits = (v) => fitsRecording(v, state);
export const storyFits = (s) => (allVersionsByStory.get(s.id) || []).some(fits);

function refit() {
  versions.splice(0, Infinity, ...allVersions.filter(fits));
  stories.splice(0, Infinity, ...allStories.filter(storyFits));
  groupInto(versions, 'storyId', versionsByStory);
  groupInto(versions, 'sourceId', versionsBySource);
  storiesByAuthor.clear();
  for (const s of stories) {
    for (const a of authorsOf(s)) {
      let bucket = storiesByAuthor.get(a);
      if (!bucket) storiesByAuthor.set(a, (bucket = []));
      bucket.push(s);
    }
  }
}

export function hydrateMain(raw) {
  const catalog = unpackMain(raw);
  for (const v of catalog.versions || []) v.moods ??= [];
  sources.splice(0, Infinity, ...(catalog.sources || []));
  collections.splice(0, Infinity, ...(catalog.collections || []));
  allStories.splice(0, Infinity, ...(catalog.stories || []));
  allVersions.splice(0, Infinity, ...(catalog.versions || []));

  storyById.clear();
  for (const s of allStories) storyById.set(s.id, s);
  versionById.clear();
  for (const v of allVersions) versionById.set(v.id, v);
  versionOrder.clear();
  allVersions.forEach((v, i) => versionOrder.set(v.id, i));
  peopleByVersion.clear(); // the recordings are new objects: their people are indexed again as their credits arrive
  versionsByPerson.clear();
  sourceById.clear();
  for (const s of sources) sourceById.set(s.id, s);
  collectionById.clear();
  for (const c of collections) collectionById.set(c.id, c);

  groupInto(allVersions, 'storyId', allVersionsByStory);
  groupInto(allVersions, 'sourceId', allVersionsBySource);

  collectionOf.clear();
  for (const c of collections) c.items.forEach((id, i) => collectionOf.set(id, { c, i }));

  titleRank = null;
  randomRank = new Map(shuffle(allVersions).map((v, i) => [v.id, i]));
  randomStoryRank = new Map(shuffle(allStories).map((s, i) => [s.id, i]));

  // Re-apply common/lang details if somehow loaded earlier
  if (commonData) applyCommonData(commonData);
  for (const [l, d] of Object.entries(langData)) applyLangData(l, d);
  refit();
}

export function loadMain() {
  if (state.mainReady) return Promise.resolve();
  if (mainPromise) return mainPromise;
  const pre = globalThis.__MAIN_FETCH__;
  globalThis.__MAIN_FETCH__ = null;
  return (mainPromise = (pre || fetch(getUrls().main))
    .then((r) => {
      if (!r.ok) throw new Error(`catalog ${r.status}`);
      return r.json();
    })
    .then((raw) => {
      loadError = null;
      hydrateMain(raw);
      set({ mainReady: true, mainError: false });
    })
    .catch((e) => {
      loadError = e;
      mainPromise = null;
      console.error('catalog:', e);
      set({ mainError: true });
      throw e;
    }));
}

// The long texts (summaries in the current language, credits, characters, themes, the "≈" marks,
// people's photos and links) come in separate files, a moment after the page.
let wiki = { people: {}, stories: {} };
export let catalogFilters = null;
let commonPromise;
let commonData = null;
const langPromises = {};
const langData = {};
let commonLoaded = false;
let detailsChanged = false;
const loadedLangs = new Set();

const loadJson = (url) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
});

let browsePromise;
export function loadBrowse() {
  return browsePromise ||= loadJson(getUrls().browse).then((d) => {
    catalogFilters = d.filters || null;
    set({ filtersReady: true });
  }).catch((e) => {
    browsePromise = null;
    throw e;
  });
}

// a recording's credits and "≈" marks; `pages` goes back onto its links, in the order the build listed them
function mergeVersion(id, { pages, ...x }) {
  const v = versionById.get(id);
  if (!v) return;
  Object.assign(v, x);
  if (pages) putPages(v, pages);
}

function applyCommonData(d) {
  for (const [id, x] of Object.entries(d.stories || {})) Object.assign(storyById.get(id) || {}, x);
  for (const [id, x] of Object.entries(d.versions || {})) mergeVersion(id, x);
  if (d.wiki) wiki = d.wiki;
  refreshPeople(d.versions);
}

function applyLangData(lang, d) {
  for (const [id, x] of Object.entries(d.stories || {})) {
    const s = storyById.get(id);
    if (s) s.summary = { ...(s.summary || {}), ...(x.summary || {}) };
  }
}

function mergeCommon(d) {
  commonData = d;
  applyCommonData(d);
  commonLoaded = true;
  detailsChanged = true;
}

function mergeLanguage(lang, d) {
  langData[lang] = d;
  applyLangData(lang, d);
  loadedLangs.add(lang);
  detailsChanged = true;
}

// credits, characters, themes and photos, without the summaries or the search index: enough for people's pages
export function loadCommon() {
  return commonPromise ||= loadJson(getUrls().common).then((d) => {
    mergeCommon(d);
    set({ commonReady: true });
  }).catch((e) => {
    commonPromise = null;
    throw e;
  });
}

export function loadDetails(lang = 'ro') {
  const code = lang === 'en' ? 'en' : 'ro';
  const u = getUrls();
  const p = Promise.all([
    loadCommon(),
    langPromises[code] ||= loadJson(u[code]).then((d) => mergeLanguage(code, d)),
  ]).then(() => {
    if (detailsChanged) {
      detailsChanged = false;
      prepareSearch();
    }
  });
  return p.catch((e) => {
    if (!loadedLangs.has(code)) langPromises[code] = null;
    throw e;
  });
}

const shardPromises = new Map();
const loadedShards = new Set();

function mergeShard(d) {
  for (const [id, x] of Object.entries(d.stories || {})) {
    const s = storyById.get(id);
    if (!s) continue;
    if (x.characters) s.characters = x.characters;
    if (x.themes) s.themes = x.themes;
    if (x.summary) s.summary = { ...(s.summary || {}), ...x.summary };
  }
  for (const [id, x] of Object.entries(d.versions || {})) mergeVersion(id, x);
  if (d.wiki) {
    Object.assign(wiki.stories, d.wiki.stories);
    Object.assign(wiki.people, d.wiki.people);
  }
  refreshPeople(d.versions);
}

export function loadStoryShard(storyId, lang = state.lang) {
  const code = lang === 'en' ? 'en' : 'ro';
  if (commonLoaded && loadedLangs.has(code)) return Promise.resolve();
  const u = getUrls();
  if (!u.shardBase) return loadDetails(code);
  const key = `${code}-${shardOf(storyId)}`;
  if (loadedShards.has(key)) return Promise.resolve();
  if (shardPromises.has(key)) return shardPromises.get(key);
  const p = loadJson(`${u.shardBase}${key}.json`)
    .then((d) => {
      mergeShard(d);
      loadedShards.add(key);
      set({ shardRev: state.shardRev + 1 });
    })
    .catch((e) => {
      shardPromises.delete(key);
      throw e;
    });
  shardPromises.set(key, p);
  return p;
}

export function loadCollectionShards(collectionId, lang = state.lang) {
  const col = collectionById.get(collectionId);
  if (!col) return Promise.resolve();
  const storyIds = [...new Set(col.items.map((vid) => versionById.get(vid)?.storyId).filter(Boolean))];
  return Promise.all(storyIds.map((sid) => loadStoryShard(sid, lang)));
}

export function setMaxAge(n) {
  state.maxAge = n;
  refit();
  set({ maxAge: n });
}

export function setHideYoutube(on) {
  const next = Boolean(on);
  state.hideYoutube = next;
  refit();
  set({ hideYoutube: next });
}

export const hiddenCount = (list) => (limited() ? (list || []).filter((v) => v && !fits(v)).length : 0);
export const hiddenReason = (list) => {
  const items = (list || []).filter((v) => v && !fits(v));
  if (!items.length) return null;
  const hasAge = items.some((v) => !fitsAge(v));
  const hasYt = items.some((v) => !fitsYoutube(v));
  return hasAge && hasYt ? 'both' : hasYt ? 'yt' : 'age';
};
// true while Settings (age or YouTube filter) hides something
export const limited = () => versions.length < allVersions.length;
export const limitedAge = () => state.maxAge > 0 && state.maxAge < 14;

// Covers: keep using rawLinksOf so recordings with [audio, youtube] still show covers when YouTube is hidden
const PROXY = 'https://wsrv.nl/';
const HEAVY = /(^|\.)(discogs\.com|eteatru\.ro|libsyn\.com|cloudfront\.net|radiomoldova\.md|srr\.ro|radiomures\.ro|minipovesti\.ro|povestilecristinei\.ro)$/i;
export function resized(url, size = 180, format = 'webp', fit = 'cover') {
  if (!url || !/^https?:\/\//i.test(url)) return url;
  let host;
  try { host = new URL(url).hostname; } catch { return url; }
  if (!HEAVY.test(host)) return url;
  const px = Math.max(32, Math.round(size * 2));
  return `${PROXY}?url=${encodeURIComponent(url)}&w=${px}&h=${px}&fit=${fit}&output=${format}&q=80`;
}
const WIKI_STEPS = [20, 40, 60, 120, 250, 330, 500, 960, 1280];
export function portrait(url, size = 160) {
  if (!url || !/wikimedia\.org\//i.test(url)) return url;
  const want = Math.max(32, Math.round(size * 2));
  const px = WIKI_STEPS.find((w) => w >= want) || 330;
  return url.replace(/\/\d+px-/, `/${px}px-`);
}
function sourceCover(v) {
  if (!v || v.cover === false) return null;
  if (typeof v.cover === 'string') return v.cover;
  for (const l of rawLinksOf(v, 0)) {
    if (l.type === 'archive') return `https://archive.org/services/img/${l.id}`;
    if (l.type === 'youtube') return `https://i.ytimg.com/vi/${l.id}/mqdefault.jpg`;
  }
  return null;
}
export function cover(v, size = 180, format = 'webp') {
  const src = sourceCover(v);
  return src ? resized(src, size, format) : null;
}
export const storyCover = (s, size = 180) => cover(bestVersion(s.id), size);

export function linkUrl(l) {
  if (l.type === 'archive') return `https://archive.org/details/${l.id}`;
  if (l.type === 'youtube') return `https://www.youtube.com/watch?v=${l.id}`;
  if (l.type === 'audio') return l.page || l.url;
  return l.url;
}
export function linkLabel(l, src, links) {
  if (!l) return '';
  const name = (x) => {
    const host = x.type === 'youtube' ? 'YouTube' : x.type === 'archive' ? 'Internet Archive' : (x.via || src?.name || 'Audio');
    return host + (x.via && x.via !== host ? ` · ${x.via}` : '');
  };
  const same = (links || []).filter((x) => name(x) === name(l));
  return same.length > 1 ? `${name(l)} ${same.indexOf(l) + 1}` : name(l);
}
export const audioUrl = (l) => (l.type === 'archive' ? `https://archive.org/download/${l.id}/${encodeURIComponent(l.file)}` : l.url);

export const personInfo = (name) => wiki.people[name];
export const storyLinks = (id) => wiki.stories[id];
export const personUrl = (name) => `/persoana/${encodeURIComponent(name)}`;
export function rolesIn(v, name) {
  const c = v.credits || {};
  return [
    c.narrator?.includes(name) && 'narrator', c.cast?.some((x) => x.name === name) && 'cast',
    ...['director', 'adaptation', 'music', 'songs', 'soundDesign'].map((k) => splitNames(c[k]).includes(name) && k),
  ].filter(Boolean);
}
export const people = (v) => {
  const c = v.credits || {};
  return [...(c.narrator || []), ...(c.cast || []).map((x) => x.name), ...[c.director, c.adaptation, c.music, c.songs, c.soundDesign].flatMap(splitNames)];
};
export const peopleByVersion = new Map();
export const versionsByPerson = new Map();
const versionOrder = new Map();
const refreshPeople = (versionsData = {}) => indexPeople(
  Object.keys(versionsData).map((id) => versionById.get(id)).filter(Boolean), people,
  { order: versionOrder, peopleByVersion, versionsByPerson },
);

export function bestVersion(storyId, ratings = {}, all = false) {
  const vs = (all ? allVersionsByStory : versionsByStory).get(storyId) || [];
  return vs.length < 2 ? vs[0] : [...vs].sort(byRecommended(ratings))[0];
}

let titleRank = null; // built on the first long sort (Explore, a big source), cleared by hydrateMain
export function sortVersions(list, sort, ratings = {}, rel) {
  if (list.length > 300) titleRank ||= titleRanks(storyById);
  return sortVer(list, sort, ratings, rel, { storyById, randomRank, hideYoutube: state.hideYoutube, titleRank });
}

export function similarStories(storyId, limit = 8) {
  return findSimilar(storyId, {
    stories,
    storyById,
    bestVersion: (sid) => bestVersion(sid, state.ratings),
    limit,
  });
}

export function duplicateMap(vs) {
  return findDuplicates(vs, peopleByVersion);
}

// --- Search index built off-thread in a Worker when available, else incrementally off the frame ---
let searchState = null, searchJob = null, searchWorker = null, searchSeq = 0, reqSeq = 0;
const pendingQueries = new Map();

function prepareSearchIncremental(own) {
  const step = () => {
    for (const end = performance.now() + 10; searchJob === own && performance.now() < end;) {
      const r = own.next();
      if (r.done) {
        searchState = r.value;
        searchJob = null;
        return set({ searchReady: true });
      }
    }
    if (searchJob === own) setTimeout(step);
  };
  setTimeout(step);
}

function startWorkerSearch(seq, fallback) {
  if (typeof globalThis.Worker === 'undefined') return false;
  try {
    searchWorker ||= new Worker(new URL('./workers/searchWorker.js', import.meta.url), { type: 'module' });
  } catch { return false; }
  searchWorker.onmessage = (e) => {
    const msg = e.data;
    if (msg?.type === 'ready' && msg.seq === searchSeq) {
      searchJob = null;
      set({ searchReady: true });
    } else if (msg?.type === 'result') {
      const cb = pendingQueries.get(msg.reqId);
      if (cb) {
        pendingQueries.delete(msg.reqId);
        cb(msg.entries ? new Map(msg.entries) : null);
      }
    }
  };
  searchWorker.onerror = () => {
    searchWorker?.terminate?.();
    searchWorker = null;
    if (searchJob === fallback) prepareSearchIncremental(fallback);
  };
  searchWorker.postMessage({
    type: 'build',
    seq,
    ...searchInput(allVersions, { storyById, sourceById, collectionOf }),
    peopleByVersion: [...peopleByVersion.entries()],
  });
  return true;
}

export function prepareSearch() {
  set({ searchReady: false });
  const seq = ++searchSeq;
  const own = (searchJob = searchIndexer(allVersions, {
    storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS,
  }));
  if (!startWorkerSearch(seq, own)) prepareSearchIncremental(own);
}

export function search(q) {
  if (searchJob || !searchState) return null;
  return runSearch(searchState, q);
}

export function searchAsync(q) {
  if (searchJob) return Promise.resolve(null);
  if (searchWorker) {
    return new Promise((resolve) => {
      const reqId = ++reqSeq;
      pendingQueries.set(reqId, resolve);
      searchWorker.postMessage({ type: 'search', reqId, q });
    });
  }
  return Promise.resolve(search(q));
}
