// Pure catalog, search, filter, similarity and playback-position helpers.
// Zero Vite/DOM/browser dependencies so both the app and Node tests run the exact same logic.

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

export const hasParts = (v) => Boolean(v?.parts?.length > 1);
export const hasNonYoutubeLink = (links) => Boolean(links?.some((l) => l?.type && l.type !== 'youtube'));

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
  return list.filter((v) => {
    const s = storyById.get(v.storyId);
    if (!s) return false;
    if (f.kind && v.kind !== f.kind) return false;
    if (f.voices && v.voices !== f.voices) return false;
    if (f.sfx && v.sfx !== f.sfx) return false;
    if (f.music && v.music !== f.music) return false;
    if (f.mood && !f.mood.split(',').every((m) => (v.moods || []).includes(m))) return false;
    if (f.minAge && (v.age || 0) < +f.minAge) return false;
    if (f.age && (v.age || 0) > +f.age) return false;
    if (f.dur) {
      const [a, b] = DURATIONS[f.dur] || [0, 1e9];
      if (v.duration < a || v.duration >= b) return false;
    }
    if (f.genre && s.genre !== f.genre) return false;
    if (f.origin && s.origin !== f.origin) return false;
    if (f.theme && !s.themes?.includes(f.theme)) return false;
    if (f.author && !authorsOf(s).includes(f.author)) return false;
    if (f.char && !s.characters?.includes(f.char)) return false;
    if (f.source && v.sourceId !== f.source) return false;
    if (f.col && !collectionById.get(f.col)?.items.includes(v.id)) return false;
    if (f.person && !(peopleByVersion.get(v.id) || []).includes(f.person)) return false;
    return true;
  });
}

export function sortVersions(list, sort, ratings = {}, rel, { storyById, randomRank, hideYoutube = false }) {
  const by = {
    relevanta: (a, b) => (rel?.get(b.id) || 0) - (rel?.get(a.id) || 0),
    aleator: (a, b) => (randomRank?.get(a.id) ?? 0) - (randomRank?.get(b.id) ?? 0),
    recomandate: byRecommended(ratings, hideYoutube),
    rating: (a, b) => score(ratings[b.id]) - score(ratings[a.id]),
    scurte: (a, b) => a.duration - b.duration,
    lungi: (a, b) => b.duration - a.duration,
    titlu: (a, b) => compareRo(storyById.get(a.storyId)?.title, storyById.get(b.storyId)?.title),
    recente: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''),
  }[sort] || byRecommended(ratings, hideYoutube);
  return [...list].sort((a, b) => by(a, b) || compareRo(storyById.get(a.storyId)?.title, storyById.get(b.storyId)?.title));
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

export function* searchIndexer(allVersions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS }) {
  const ids = new Map(), voc = [], list = [];
  const id = (x) => {
    let i = ids.get(x);
    if (i === undefined) {
      ids.set(x, (i = voc.length));
      voc.push(x);
    }
    return i;
  };
  const once = new Map();
  const cached = (key, text) => once.get(key) || once.set(key, searchWords(text()).map(id)).get(key);
  const en = (k, val) => (val == null ? [] : cached(k + ':' + val, () => [label(k, val, 'ro'), label(k, val, 'en'), ...(ENUMS[k]?.[val]?.kw || [])].join(' ')));
  for (const v of allVersions) {
    const s = storyById.get(v.storyId);
    if (!s) continue;
    const col = collectionOf.get(v.id)?.c;
    list.push({
      v,
      fields: [
        [10, searchWords([s.title, ...(s.altTitles || []), v.title].join(' ')).map(id)],
        [6, searchWords([...authorsOf(s), ...(s.characters || []), ...(peopleByVersion.get(v.id) || [])].join(' ')).map(id)],
        [4, searchWords([sourceById.get(v.sourceId)?.name, col?.title, col?.code, s.year, v.year, label('origin', s.origin, 'ro'), label('origin', s.origin, 'en'), ...(v.parts || []).map((p) => p.title)].join(' ')).map(id)],
        [2, [
          ...cached(s.id, () => [s.summary?.ro, s.summary?.en].join(' ')),
          ...(s.themes || []).flatMap((t) => en('themes', t)),
          ...(v.moods || []).flatMap((m) => en('moods', m)),
          ...en('kind', v.kind), ...en('voices', v.voices), ...en('sfx', v.sfx), ...en('music', v.music), ...en('genre', s.genre),
        ]],
      ],
    });
    yield;
  }
  const buckets = new Map();
  voc.forEach((x, i) => {
    for (const c of new Set([x[0], x[1]])) {
      if (!c) continue;
      (buckets.get(c) || buckets.set(c, []).get(c)).push(i);
    }
  });
  return { index: list, vocab: voc, buckets, seen: new Map(), cache: new Map() };
}

export function buildSearchStateSync(allVersions, ctx) {
  const gen = searchIndexer(allVersions, ctx);
  while (true) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

export function runSearch(state, q) {
  const qs = searchWords(q).filter((w) => !STOP.has(w));
  if (!qs.length || !state?.index) return null;
  const key = qs.join(' ');
  const cached = state.cache.get(key);
  if (cached) return new Map(cached);

  const matchWord = (w) => {
    let hit = state.seen.get(w);
    if (hit) return hit;
    hit = new Uint8Array(state.vocab.length);
    const cand = new Set();
    for (const c of w.length > 1 ? [w[0], w[1]] : [w[0]]) {
      const list = state.buckets?.get(c);
      if (list) for (const i of list) cand.add(i);
    }
    for (const i of cand) {
      const x = state.vocab[i];
      if (x.startsWith(w)) hit[i] = 2;
      else if (w.length >= 4 && (nearWord(w, x, w.length + 1) || nearWord(w, x))) hit[i] = 1;
    }
    if (state.seen.size > 50) state.seen.clear();
    state.seen.set(w, hit);
    return hit;
  };

  const hits = qs.map(matchWord);
  const out = new Map();
  for (const { v, fields } of state.index) {
    let total = 0;
    for (const hit of hits) {
      let best = 0;
      for (const [weight, ws] of fields) {
        if (weight <= best) continue;
        let m = 0;
        for (const i of ws) if (hit[i] > m && (m = hit[i]) === 2) break;
        if (m) best = m === 2 ? weight : weight * 0.6;
      }
      if (!best) { total = 0; break; }
      total += best;
    }
    if (total) out.set(v.id, total);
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
