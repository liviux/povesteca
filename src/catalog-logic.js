// Pure catalog, search, filter, similarity and playback-position helpers.
// Zero Vite/DOM/browser dependencies so both the app and Node tests run the exact same logic.

export const SHARD_COUNT = 32;
export function shardOf(id) {
  let h = 2166136261;
  const s = String(id || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % SHARD_COUNT;
}

export const authorsOf = (s) => [].concat(s?.author || []);
export const splitNames = (x) => (x ? x.split(/; |, | si | și /) : []);

export const rawPartsOf = (v) => (
  v?.parts?.length
    ? v.parts
    : v
      ? [{ title: null, duration: v.duration, start: v.start, end: v.end, links: v.links || [] }]
      : []
);

export const rawLinksOf = (v, partIdx = 0) => {
  const parts = rawPartsOf(v);
  return parts[Math.max(0, Math.min(partIdx, parts.length - 1))]?.links || [];
};

// The links' "open at" pages wait for the story's details (they are a fifth of the first file): the build takes
// them out with withoutPages, ships pagesOf in the details, and the browser puts them back with putPages
const allLinksOf = (v) => [...(v.links || []), ...(v.parts || []).flatMap((pt) => pt.links || [])];
export function pagesOf(v) {
  const pages = allLinksOf(v).map((l) => l.page ?? null);
  return pages.some(Boolean) ? pages : null;
}
const noPage = ({ page, ...l }) => l;
export const withoutPages = (v) => ({
  ...v,
  ...(v.links && { links: v.links.map(noPage) }),
  ...(v.parts && { parts: v.parts.map((pt) => (pt.links ? { ...pt, links: pt.links.map(noPage) } : pt)) }),
});
export function putPages(v, pages) {
  allLinksOf(v).forEach((l, i) => { if (pages[i]) l.page = pages[i]; });
}

export const hasParts = (v) => Boolean(v?.parts?.length > 1);
export const hasNonYoutubeLink = (links) => Boolean(links?.some((l) => l?.type && l.type !== 'youtube'));
export const findActiveLinkIndex = (links, activeLink) => (activeLink ? (links || []).indexOf(activeLink) : -1);
export const clampLinkIndex = (links, idx) => Math.max(0, Math.min(idx || 0, Math.max(0, (links?.length || 1) - 1)));

export function filterLinksList(links, hideYoutube = false) {
  const raw = links || [];
  if (!hideYoutube) return raw;
  const kept = raw.filter((l) => l?.type !== 'youtube');
  return kept.length ? kept : raw;
}

export function filterLinks(v, partIdx = 0, hideYoutube = false) {
  return filterLinksList(rawLinksOf(v, partIdx), hideYoutube);
}

export function partsOf(v, hideYoutube = false) {
  const raw = rawPartsOf(v);
  if (!hideYoutube) return raw;
  return raw.map((pt) => ({ ...pt, links: filterLinksList(pt.links, true) }));
}

export const fitsAge = (v, maxAge = 14) => !maxAge || (v?.age || 0) <= maxAge;

export function fitsYoutube(v, hideYoutube = false) {
  if (!hideYoutube) return true;
  const ps = rawPartsOf(v);
  return ps.length > 0 && ps.every((pt) => hasNonYoutubeLink(pt.links));
}

export const fitsRecording = (v, { maxAge = 14, hideYoutube = false } = {}) =>
  fitsAge(v, maxAge) && fitsYoutube(v, hideYoutube);

// --- Ratings & recommendation order ---
export function score(r) {
  // Bayesian average: one 5-star vote does not beat many 4-star ones
  const [sum, n] = r || [0, 0];
  return (3 * 3.5 + sum) / (3 + n);
}

export const linkRank = (v, hideYoutube = false) =>
  ({ audio: 0, youtube: 1, archive: 2 }[filterLinks(v, 0, hideYoutube)[0]?.type] ?? 3);

export const byRecommended = (ratings = {}, hideYoutube = false) => (a, b) =>
  ((ratings[b.id]?.[1] || 0) >= 3 ? score(ratings[b.id]) : 0) - ((ratings[a.id]?.[1] || 0) >= 3 ? score(ratings[a.id]) : 0) ||
  (b.quality || 0) - (a.quality || 0) ||
  linkRank(a, hideYoutube) - linkRank(b, hideYoutube);

// --- Text normalization & Romanian collation ---
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const roCollator = new Intl.Collator('ro');
export const compareRo = (a, b) => roCollator.compare(String(a || ''), String(b || ''));

const STOP = new Set('si cu de la pe in o un una a al ale ai despre pentru care din ce mai sau the of and with about for to an'.split(' '));
export const searchWords = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

// --- Filters & Sorting ---
export const DURATIONS = { mic: [0, 360], scurt: [360, 900], mediu: [900, 1800], lung: [1800, 3600], foarte: [3600, 1e9] };
export const FILTER_KEYS = [
  'show', 'minAge', 'kind', 'voices', 'sfx', 'music', 'mood',
  'age', 'dur', 'genre', 'origin', 'theme', 'author', 'char', 'source', 'col', 'person',
];

export function applyFilters(list, f, { storyById, collectionById, peopleByVersion }) {
  const moods = f.mood ? f.mood.split(',') : null;
  const minAge = f.minAge ? +f.minAge : 0;
  const maxAge = f.age ? +f.age : 0;
  const durRange = f.dur ? DURATIONS[f.dur] || [0, 1e9] : null;
  const colItems = f.col ? new Set(collectionById.get(f.col)?.items || []) : null;
  return list.filter((v) => {
    const s = storyById.get(v.storyId);
    if (!s) return false;
    if (f.kind && v.kind !== f.kind) return false;
    if (f.voices && v.voices !== f.voices) return false;
    if (f.sfx && v.sfx !== f.sfx) return false;
    if (f.music && v.music !== f.music) return false;
    if (moods && !moods.every((m) => (v.moods || []).includes(m))) return false;
    if (minAge && (v.age || 0) < minAge) return false;
    if (maxAge && (v.age || 0) > maxAge) return false;
    if (durRange && (v.duration < durRange[0] || v.duration >= durRange[1])) return false;
    if (f.genre && s.genre !== f.genre) return false;
    if (f.origin && s.origin !== f.origin) return false;
    if (f.theme && !s.themes?.includes(f.theme)) return false;
    if (f.author && !authorsOf(s).includes(f.author)) return false;
    if (f.char && !s.characters?.includes(f.char)) return false;
    if (f.source && v.sourceId !== f.source) return false;
    if (colItems && !colItems.has(v.id)) return false;
    if (f.person && !(peopleByVersion.get(v.id) || []).includes(f.person)) return false;
    return true;
  });
}

// Each story's place in A-Z order (equal titles share one): comparing two numbers orders exactly like compareRo on
// the titles, without calling Intl in every comparison of a long sort.
export function titleRanks(storyById) {
  const byTitle = [...storyById.values()].sort((a, b) => compareRo(a.title, b.title));
  const rank = new Map();
  byTitle.forEach((s, i) => rank.set(s.id, i && compareRo(byTitle[i - 1].title, s.title) === 0 ? rank.get(byTitle[i - 1].id) : i));
  return rank;
}

export function sortVersions(list, sort, ratings = {}, rel, { storyById, randomRank, hideYoutube = false, titleRank }) {
  const rec = !['relevanta', 'aleator', 'rating', 'scurte', 'lungi', 'titlu', 'recente'].includes(sort); // also unknown values
  // every key is worked out once per recording, not in each of the n·log n comparisons
  const rows = list.map((v) => {
    const r = ratings[v.id];
    return {
      v,
      a: rec ? ((r?.[1] || 0) >= 3 ? score(r) : 0)
        : sort === 'rating' ? score(r)
        : sort === 'relevanta' ? rel?.get(v.id) || 0
        : sort === 'aleator' ? randomRank?.get(v.id) ?? 0
        : sort === 'recente' ? v.addedAt || ''
        : v.duration,
      b: rec ? v.quality || 0 : 0,
      c: rec ? linkRank(v, hideYoutube) : 0,
      // ties fall back to the title, or to its A-Z place when titleRank is given (a missing story first, like '')
      t: titleRank ? titleRank.get(v.storyId) ?? -1 : storyById.get(v.storyId)?.title,
    };
  });
  const by = rec ? (x, y) => y.a - x.a || y.b - x.b || x.c - y.c
    : sort === 'rating' || sort === 'relevanta' || sort === 'lungi' ? (x, y) => y.a - x.a
    : sort === 'aleator' || sort === 'scurte' ? (x, y) => x.a - y.a
    : sort === 'recente' ? (x, y) => y.a.localeCompare(x.a)
    : () => 0;
  const tie = titleRank ? (x, y) => x.t - y.t : (x, y) => compareRo(x.t, y.t);
  return rows.sort((x, y) => by(x, y) || tie(x, y)).map((x) => x.v);
}

// --- Similar stories ---
const GENERIC_AUTHOR = /^(folclor|poveste populara|basm popular|legenda populara|mitologi|anonim|necunoscut)/;
const isGenericAuthor = (name) => GENERIC_AUTHOR.test(norm(name));

export function similarStories(storyId, { stories, storyById, bestVersion, limit = 8 }) {
  const target = storyById.get(storyId);
  if (!target) return [];
  const tThemes = target.themes || [];
  const tChars = new Set(target.characters || []);
  const tAuthors = authorsOf(target);
  const tv = bestVersion(storyId);
  const tMoods = new Set(tv?.moods || []);
  if (!tThemes.length && !tChars.size && !tAuthors.some((a) => !isGenericAuthor(a))) return [];

  const themeDf = new Map();
  for (const s of stories) {
    for (const th of s.themes || []) themeDf.set(th, (themeDf.get(th) || 0) + 1);
  }
  const themeWeight = (th) => Math.max(0.6, 2.2 - Math.log10(Math.max(1, themeDf.get(th) || 1)) * 0.65);

  const scored = [];
  for (const s of stories) {
    if (s.id === storyId) continue;

    let charScore = 0;
    for (const ch of s.characters || []) {
      if (tChars.has(ch)) charScore += 5;
    }
    charScore = Math.min(10, charScore);

    let themeScore = 0;
    for (const th of s.themes || []) {
      if (tThemes.includes(th)) themeScore += themeWeight(th);
    }

    let realAuthorMatch = false;
    let authorScore = 0;
    const sAuthors = authorsOf(s);
    for (const a of sAuthors) {
      if (tAuthors.includes(a)) {
        if (isGenericAuthor(a)) authorScore = Math.max(authorScore, 0.5);
        else {
          realAuthorMatch = true;
          authorScore += 3.5;
        }
      }
    }
    authorScore = Math.min(4.5, authorScore);

    if (charScore === 0 && themeScore === 0 && !realAuthorMatch) continue;

    let total = charScore + themeScore + authorScore;
    if (target.genre && s.genre === target.genre) total += 1.4;
    if (target.origin && s.origin === target.origin) total += 1.0;

    const cv = bestVersion(s.id);
    if (tv?.age != null && cv?.age != null) {
      const diff = Math.abs(tv.age - cv.age);
      if (diff <= 1) total += 1.0;
      else if (diff >= 4) total -= 1.5;
    }
    let moodHits = 0;
    for (const m of cv?.moods || []) if (tMoods.has(m)) moodHits++;
    total += Math.min(2.4, moodHits * 0.8);

    if (total < 3.2) continue;
    scored.push({ s, total, q: cv?.quality || 0 });
  }

  scored.sort((a, b) => b.total - a.total || b.q - a.q || compareRo(a.s.title, b.s.title));
  return scored.slice(0, limit).map((x) => x.s);
}

// --- Cross-source duplicate heuristics ---
export const ORIGINAL_MODERN = new Set([
  'afostodata', 'oameni-mici-si-mari',
  'teatrul-puck', 'teatrul-gong', 'somnorosi', 'yt-teatrul-ion-creanga', 'yt-opera-comica',
  'yt-minireactor', 'yt-teatrul-colibri', 'cutiuta-cu-povesti', 'pippin-cel-curios',
  'radio-moldova',
]);

// Adds the people of recordings whose credits just arrived (the details, a story's shard) without going over the
// whole catalog again; each person's list keeps catalog order (order: recording id -> its place in the catalog)
export function indexPeople(vs, people, { order, peopleByVersion, versionsByPerson }) {
  const place = (list, v) => {
    const k = order.get(v.id);
    if (!list.length || order.get(list[list.length - 1].id) < k) return list.length; // in catalog order: at the end
    let lo = 0, hi = list.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (order.get(list[mid].id) < k) lo = mid + 1; else hi = mid; }
    return lo;
  };
  for (const v of vs) {
    const old = peopleByVersion.get(v.id) || [];
    const ps = people(v);
    peopleByVersion.set(v.id, ps);
    if (old.length === ps.length && old.every((n, i) => n === ps[i])) continue; // the same credits again
    const before = new Set(old), now = new Set(ps);
    for (const n of before) {
      if (now.has(n)) continue;
      const list = versionsByPerson.get(n) || [];
      const i = list.indexOf(v);
      if (i >= 0) list.splice(i, 1);
      if (!list.length) versionsByPerson.delete(n);
    }
    for (const n of now) {
      if (before.has(n)) continue;
      let list = versionsByPerson.get(n);
      if (!list) versionsByPerson.set(n, (list = []));
      list.splice(place(list, v), 0, v);
    }
  }
}

export function duplicateMap(vs, peopleByVersion) {
  const creditSet = (v) => new Set((peopleByVersion.get(v.id) || []).map((n) => norm(n)).filter((n) => n.length >= 4));
  const out = new Map();
  const seen = [];
  for (const v of vs) {
    const cV = creditSet(v);
    for (const { u, cU } of seen) {
      if (u.sourceId === v.sourceId) continue;
      if (ORIGINAL_MODERN.has(u.sourceId) || ORIGINAL_MODERN.has(v.sourceId)) continue;
      const durDiff = Math.abs((u.duration || 0) - (v.duration || 0));
      let shared = 0;
      for (const p of cV) if (cU.has(p)) shared++;
      const sameYear = Boolean(u.year && v.year && u.year === v.year);
      const sameVoice = u.voices === v.voices || (u.voices !== 'narator' && v.voices !== 'narator');
      if (
        (shared >= 2 && durDiff <= 180) ||
        (sameYear && sameVoice && durDiff <= 90) ||
        (sameVoice && Math.min(u.duration || 0, v.duration || 0) >= 180 && durDiff <= 20)
      ) {
        out.set(v.id, u);
        break;
      }
    }
    seen.push({ u: v, cU: cV });
  }
  return out;
}

// --- Search engine (prefix + typo tolerance, diacritic-insensitive) ---
const rowA = [], rowB = [];
export function nearWord(a, b, n = b.length) {
  n = Math.min(n, b.length);
  if (Math.abs(a.length - n) > 2) return false;
  const max = a.length >= 7 ? 2 : 1;
  let prev = rowA, cur = rowB;
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const c = a.charCodeAt(i - 1);
    let rowMin = cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (c === b.charCodeAt(j - 1) ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return false;
    [prev, cur] = [cur, prev];
  }
  return prev[n] <= max;
}

const WVAL = [2, 4, 6, 10];

export function* searchIndexer(allVersions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS }) {
  const postingsMap = new Map();
  const add = (w, vi, wBits) => {
    let p = postingsMap.get(w);
    if (!p) postingsMap.set(w, (p = []));
    const entry = (vi << 2) | wBits;
    const last = p.length - 1;
    if (last >= 0 && (p[last] >>> 2) === vi) {
      if (wBits > (p[last] & 3)) p[last] = entry;
    } else {
      p.push(entry);
    }
  };
  const once = new Map();
  const cached = (key, text) => once.get(key) || once.set(key, searchWords(text())).get(key);
  const en = (k, val) => (val == null ? [] : cached(k + ':' + val, () => [label(k, val, 'ro'), label(k, val, 'en'), ...(ENUMS[k]?.[val]?.kw || [])].join(' ')));
  const versionIds = [];
  for (const v of allVersions) {
    const s = storyById.get(v.storyId);
    if (!s) continue;
    const vi = versionIds.length;
    versionIds.push(v.id);
    const col = collectionOf.get(v.id)?.c;
    for (const w of cached(s.id, () => [s.summary?.ro, s.summary?.en].join(' '))) add(w, vi, 0);
    for (const t of s.themes || []) for (const w of en('themes', t)) add(w, vi, 0);
    for (const m of v.moods || []) for (const w of en('moods', m)) add(w, vi, 0);
    for (const w of en('kind', v.kind)) add(w, vi, 0);
    for (const w of en('voices', v.voices)) add(w, vi, 0);
    for (const w of en('sfx', v.sfx)) add(w, vi, 0);
    for (const w of en('music', v.music)) add(w, vi, 0);
    for (const w of en('genre', s.genre)) add(w, vi, 0);
    for (const w of searchWords([sourceById.get(v.sourceId)?.name, col?.title, col?.code, s.year, v.year, label('origin', s.origin, 'ro'), label('origin', s.origin, 'en'), ...(v.parts || []).map((p) => p.title)].join(' '))) add(w, vi, 1);
    for (const w of searchWords([...authorsOf(s), ...(s.characters || []), ...(peopleByVersion.get(v.id) || [])].join(' '))) add(w, vi, 2);
    for (const w of searchWords([s.title, ...(s.altTitles || []), v.title].join(' '))) add(w, vi, 3);
    yield;
  }
  const vocab = [...postingsMap.keys()].sort();
  const postings = vocab.map((w) => Uint32Array.from(postingsMap.get(w)));
  const byCharLen = new Map();
  for (let i = 0; i < vocab.length; i++) {
    const x = vocab[i];
    const len = x.length;
    const chars = x[1] && x[1] !== x[0] ? [x[0], x[1]] : [x[0]];
    for (const c of chars) {
      let lenMap = byCharLen.get(c);
      if (!lenMap) byCharLen.set(c, (lenMap = new Map()));
      let bucket = lenMap.get(len);
      if (!bucket) lenMap.set(len, (bucket = []));
      bucket.push(i);
    }
  }
  return { versionIds, vocab, postings, byCharLen, seen: new Map(), cache: new Map() };
}

// Only the fields searchIndexer reads, for the copy sent to the search worker: copying the whole catalog
// (links, credits, covers) froze the page for a moment. tests/catalog-logic.test.js checks it against the indexer.
const pick = (o, keys) => { const r = {}; for (const k of keys) if (o?.[k] !== undefined) r[k] = o[k]; return r; };
const VERSION_KEYS = ['id', 'storyId', 'sourceId', 'title', 'year', 'kind', 'voices', 'sfx', 'music', 'moods'];
const STORY_KEYS = ['id', 'title', 'altTitles', 'author', 'characters', 'summary', 'themes', 'genre', 'year', 'origin'];
export function searchInput(allVersions, { storyById, sourceById, collectionOf }) {
  return {
    versions: allVersions.map((v) => ({ ...pick(v, VERSION_KEYS), ...(v.parts && { parts: v.parts.map((p) => ({ title: p.title })) }) })),
    stories: [...storyById].map(([id, st]) => [id, pick(st, STORY_KEYS)]),
    sources: [...sourceById].map(([id, src]) => [id, { name: src.name }]),
    collectionOf: [...collectionOf].map(([id, x]) => [id, { c: x.c && { title: x.c.title, code: x.c.code } }]),
  };
}

export function buildSearchStateSync(allVersions, ctx) {
  const gen = searchIndexer(allVersions, ctx);
  while (true) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

function prefixIds(vocab, w) {
  let lo = 0, hi = vocab.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (vocab[mid] < w) lo = mid + 1;
    else hi = mid;
  }
  const res = [];
  for (let i = lo; i < vocab.length && vocab[i].startsWith(w); i++) res.push(i);
  return res;
}

function fuzzyIds(state, w, skip) {
  const out = [];
  const max = w.length >= 7 ? 2 : 1;
  const minLen = w.length - max;
  const seen = new Set(skip);
  const chars = w.length > 1 && w[1] !== w[0] ? [w[0], w[1]] : [w[0]];
  for (const c of chars) {
    const lenMap = state.byCharLen.get(c);
    if (!lenMap) continue;
    for (const [len, bucket] of lenMap) {
      if (len < minLen) continue;
      for (const idx of bucket) {
        if (seen.has(idx)) continue;
        seen.add(idx);
        const x = state.vocab[idx];
        if (nearWord(w, x, w.length + 1) || nearWord(w, x)) out.push(idx);
      }
    }
  }
  return out;
}

export function runSearch(state, q) {
  const qs = searchWords(q).filter((w) => !STOP.has(w));
  if (!qs.length || !state?.versionIds) return null;
  const key = qs.join(' ');
  const cached = state.cache.get(key);
  if (cached) return new Map(cached);

  const matchWord = (w, allowFuzzy) => {
    const ck = `${allowFuzzy ? 'f' : 'e'}:${w}`;
    let m = state.seen.get(ck);
    if (m) return m;
    const exact = prefixIds(state.vocab, w);
    const fuzzy = allowFuzzy && w.length >= 4 ? fuzzyIds(state, w, exact) : [];
    let est = 0;
    for (const i of exact) est += state.postings[i].length;
    for (const i of fuzzy) est += state.postings[i].length;
    m = { exact, fuzzy, est };
    if (state.seen.size > 50) state.seen.clear();
    state.seen.set(ck, m);
    return m;
  };

  const evaluate = (terms) => {
    const ordered = [...terms].sort((a, b) => a.est - b.est);
    let scores = null;
    for (const term of ordered) {
      const cur = new Map();
      const apply = (ids, mult) => {
        for (const tid of ids) {
          const post = state.postings[tid];
          for (let k = 0; k < post.length; k++) {
            const entry = post[k];
            const vi = entry >>> 2;
            if (scores && !scores.has(vi)) continue;
            const wt = WVAL[entry & 3] * mult;
            if (wt > (cur.get(vi) || 0)) cur.set(vi, wt);
          }
        }
      };
      apply(term.exact, 1);
      apply(term.fuzzy, 0.6);
      if (!cur.size) return new Map();
      if (!scores) scores = cur;
      else {
        const next = new Map();
        for (const [vi, wt] of cur) next.set(vi, scores.get(vi) + wt);
        scores = next;
      }
    }
    const out = new Map();
    for (const [vi, total] of scores) out.set(state.versionIds[vi], total);
    return out;
  };

  let out = evaluate(qs.map((w) => {
    const m = matchWord(w, false);
    return !m.exact.length && w.length >= 4 ? matchWord(w, true) : m;
  }));
  if (!out.size && qs.some((w) => w.length >= 4)) {
    out = evaluate(qs.map((w) => matchWord(w, true)));
  }
  if (out.size) {
    state.cache.set(key, out);
    if (state.cache.size > 20) state.cache.delete(state.cache.keys().next().value);
  }
  return out;
}

// --- Pure playback position / span helpers ---
export function partOf(v, partIdx = 0, hideYoutube = false) {
  const ps = partsOf(v, hideYoutube);
  return ps[Math.max(0, Math.min(partIdx || 0, ps.length - 1))];
}

export function spanOf(v, linkIdx = 0, partIdx = 0, hideYoutube = false) {
  const pt = partOf(v, partIdx, hideYoutube);
  const l = pt?.links?.[linkIdx];
  return { start: l?.start ?? pt?.start ?? v?.start ?? 0, end: l?.end ?? pt?.end ?? v?.end ?? 0 };
}

export function spanEnd(v, linkIdx = 0, dur = 0, partIdx = 0, hideYoutube = false) {
  const pt = partOf(v, partIdx, hideYoutube);
  const { start, end } = spanOf(v, linkIdx, partIdx, hideYoutube);
  return end || (dur > start ? dur : start + (pt?.duration || v?.duration || 0));
}

export function savedPartPos(v, raw, hideYoutube = false) {
  if (!v || raw == null) return { part: 0, offset: 0, totalOffset: 0 };
  if (hasParts(v) && typeof raw === 'object') {
    const ps = partsOf(v, hideYoutube);
    const part = Math.max(0, Math.min(raw.p || 0, ps.length - 1));
    const offset = Math.max(0, (raw.t || 0) - spanOf(v, 0, part, hideYoutube).start);
    const before = ps.slice(0, part).reduce((s, p) => s + p.duration, 0);
    return { part, offset, totalOffset: before + offset };
  }
  const num = typeof raw === 'number' ? raw : raw?.t || 0;
  const offset = Math.max(0, num - spanOf(v, 0, 0, hideYoutube).start);
  return { part: 0, offset, totalOffset: offset };
}

export function savedOffset(v, raw, hideYoutube = false) {
  return savedPartPos(v, raw, hideYoutube).totalOffset;
}
