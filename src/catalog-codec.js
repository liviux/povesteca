// Compact lossless codec for catalog-main JSON.
// Cuts repetitive strings (authors, enums, dates, URL prefixes, story/source/version IDs)
// before shipping to the browser, without changing catalog/*.json on disk.

const LINK_TYPES = ['audio', 'youtube', 'archive', 'link'];

// Ids the browser can rebuild exactly are left out: most story ids are the slug of the title, most
// recording ids are the story id plus a suffix. The slug uses a fixed table, not normalize(), so every
// browser gets the same result, 5x faster; a title it can't slug back to its id keeps the id.
const FOLD = new Uint8Array(0x250); // char code -> a-z/0-9 code, 0 = word break
for (let c = 48; c <= 57; c++) FOLD[c] = c;
for (let c = 97; c <= 122; c++) FOLD[c] = FOLD[c - 32] = c;
for (const [chars, to] of [['ăâáàäĂÂÁÀÄ', 'a'], ['îíÎÍ', 'i'], ['șşȘŞ', 's'], ['țţȚŢ', 't'], ['éèëÉÈË', 'e'], ['óöőÓÖŐ', 'o'], ['úüűÚÜŰ', 'u'], ['çÇ', 'c'], ['ñÑ', 'n']]) {
  for (const ch of chars) FOLD[ch.charCodeAt(0)] = to.charCodeAt(0);
}
function slug(title) {
  const out = [];
  let gap = false;
  for (let i = 0; i < title.length; i++) {
    const c = title.charCodeAt(i), f = c < 0x250 ? FOLD[c] : 0;
    if (!f) { gap = true; continue; }
    if (gap && out.length) out.push(45); // '-'
    out.push(f);
    gap = false;
  }
  return String.fromCharCode(...out);
}

function interner() {
  const map = new Map();
  const list = [];
  const idx = (val) => {
    if (val == null) return null;
    let i = map.get(val);
    if (i === undefined) {
      i = list.length;
      map.set(val, i);
      list.push(val);
    }
    return i;
  };
  return { list, idx };
}

function trim(arr) {
  let n = arr.length;
  while (n > 0 && arr[n - 1] == null) n--;
  return n === arr.length ? arr : arr.slice(0, n);
}

function collectPrefixes(urls) {
  const counts = new Map();
  for (const u of urls) {
    if (typeof u !== 'string' || !/^https?:\/\//i.test(u)) continue;
    let pos = u.indexOf('://');
    if (pos < 0) continue;
    pos += 3;
    while (true) {
      const slash = u.indexOf('/', pos);
      if (slash < 0) break;
      const p = u.slice(0, slash + 1);
      counts.set(p, (counts.get(p) || 0) + 1);
      pos = slash + 1;
    }
  }
  const candidates = [];
  for (const [p, count] of counts) {
    if (count >= 4 && count * (p.length - 5) > p.length + 12) candidates.push(p);
  }
  // longest prefix first so the deepest shared path wins
  candidates.sort((a, b) => b.length - a.length);
  const usedCounts = new Map();
  const match = (u) => {
    for (const p of candidates) {
      if (u.startsWith(p)) return p;
    }
    return null;
  };
  for (const u of urls) {
    if (typeof u !== 'string') continue;
    const p = match(u);
    if (p) usedCounts.set(p, (usedCounts.get(p) || 0) + 1);
  }
  const finalList = candidates.filter((p) => (usedCounts.get(p) || 0) >= 3);
  const pIndex = new Map(finalList.map((p, i) => [p, i]));
  const packUrl = (u) => {
    if (typeof u !== 'string') return u;
    for (const p of finalList) {
      if (u.startsWith(p)) return [pIndex.get(p), u.slice(p.length)];
    }
    return u;
  };
  return { prefixes: finalList, packUrl };
}

export function packMain({ stories, versions, sources, collections }) {
  const a = interner();
  const g = interner();
  const o = interner();
  const k = interner();
  const vT = interner();
  const x = interner();
  const m = interner();
  const d = interner();
  const t = interner();
  const w = interner();

  const urls = [];
  for (const ver of versions) {
    if (typeof ver.cover === 'string') urls.push(ver.cover);
    for (const l of ver.links || []) { urls.push(l.url, l.page); }
    for (const pt of ver.parts || []) {
      for (const l of pt.links || []) { urls.push(l.url, l.page); }
    }
  }
  const { prefixes, packUrl } = collectPrefixes(urls);

  const storyIdxById = new Map(stories.map((s, i) => [s.id, i]));
  const storyTitleById = new Map(stories.map((s) => [s.id, s.title]));
  const sourceIdxById = new Map(sources.map((s, i) => [s.id, i]));
  const versionIdxById = new Map(versions.map((v, i) => [v.id, i]));

  const packedStories = stories.map((s) => {
    const author = Array.isArray(s.author) ? s.author.map(a.idx) : a.idx(s.author);
    return trim([
      typeof s.title === 'string' && slug(s.title) === s.id ? 0 : s.id,
      s.title,
      author,
      g.idx(s.genre),
      o.idx(s.origin),
      s.year ?? null,
      s.altTitles ?? null,
    ]);
  });

  const packLink = (l) => {
    const ti = LINK_TYPES.indexOf(l.type);
    const via = w.idx(l.via);
    const page = l.page != null ? packUrl(l.page) : null;
    if (ti === 0) return trim([0, packUrl(l.url), via, page, l.start ?? null, l.end ?? null]);
    if (ti === 1) return trim([1, l.id, via, page, l.start ?? null, l.end ?? null]);
    if (ti === 2) return trim([2, l.id, l.file, via, page, l.start ?? null, l.end ?? null]);
    if (ti === 3) return trim([3, packUrl(l.url), via, page, l.start ?? null, l.end ?? null]);
    return l;
  };

  const packPart = (pt) => trim([
    pt.title,
    pt.duration,
    (pt.links || []).map(packLink),
    pt.start ?? null,
    pt.end ?? null,
  ]);

  const packCover = (c) => (c === false ? 0 : typeof c === 'string' ? packUrl(c) : null);

  // story and collection references are stored as the step from the previous one: recordings mostly
  // follow their stories in order, so most steps are 1 and cost next to nothing compressed
  let prevStory = 0;
  const packedVersions = versions.map((ver) => {
    const stTitle = storyTitleById.get(ver.storyId);
    const sid = ver.storyId;
    const si = storyIdxById.get(sid);
    const storyRef = si == null ? sid : si - prevStory;
    if (si != null) prevStory = si;
    return trim([
      // valid ids never start with '-', so '-suffix' can only mean "the story id + suffix"
      typeof ver.id !== 'string' || !sid ? ver.id : ver.id === sid ? 0 : ver.id.startsWith(sid + '-') ? ver.id.slice(sid.length) : ver.id,
      storyRef,
      ver.title === stTitle ? null : stTitle && ver.title?.startsWith(stTitle) ? [ver.title.slice(stTitle.length)] : ver.title,
      sourceIdxById.get(ver.sourceId) ?? ver.sourceId,
      ver.duration,
      k.idx(ver.kind),
      vT.idx(ver.voices),
      x.idx(ver.sfx),
      m.idx(ver.music),
      (ver.moods || []).map(d.idx),
      ver.age ?? null,
      ver.quality ?? null,
      ver.year ?? null,
      t.idx(ver.addedAt),
      ver.castCount ?? 0,
      packCover(ver.cover),
      ver.links ? ver.links.map(packLink) : null,
      ver.parts ? ver.parts.map(packPart) : null,
      ver.start ?? null,
      ver.end ?? null,
    ]);
  });

  const packedCollections = collections.map((c) => {
    let prev = 0;
    return {
      ...c,
      items: (c.items || []).map((id) => {
        const i = versionIdxById.get(id);
        if (i == null) return id;
        const step = i - prev;
        prev = i;
        return step;
      }),
    };
  });

  return {
    v: 3,
    t: {
      a: a.list,
      g: g.list,
      o: o.list,
      k: k.list,
      v: vT.list,
      x: x.list,
      m: m.list,
      d: d.list,
      t: t.list,
      w: w.list,
      p: prefixes,
    },
    stories: packedStories,
    versions: packedVersions,
    sources,
    collections: packedCollections,
  };
}

export function unpackMain(data) {
  if (!data || data.v !== 3) return data;
  const tbl = data.t || {};
  const { a = [], g = [], o = [], k = [], v: vT = [], x = [], m = [], d = [], t = [], w = [], p = [] } = tbl;
  const sources = data.sources || [];
  const unpackUrl = (u) => (Array.isArray(u) ? (p[u[0]] || '') + u[1] : u);

  const stories = data.stories.map((row) => {
    const [id, title, authorRaw, genreIdx, originIdx, year, altTitles] = row;
    const s = {
      id: id === 0 ? slug(title) : id,
      title,
      author: Array.isArray(authorRaw) ? authorRaw.map((i) => a[i]) : a[authorRaw],
    };
    if (genreIdx != null) s.genre = g[genreIdx];
    if (year != null) s.year = year;
    if (originIdx != null) s.origin = o[originIdx];
    if (altTitles != null) s.altTitles = altTitles;
    return s;
  });

  const unpackLink = (l) => {
    if (!Array.isArray(l)) return l;
    const ti = l[0];
    const type = LINK_TYPES[ti];
    if (ti === 0 || ti === 3) {
      const out = { type, url: unpackUrl(l[1]) };
      if (l[2] != null) out.via = w[l[2]];
      if (l[3] != null) out.page = unpackUrl(l[3]);
      if (l[4] != null) out.start = l[4];
      if (l[5] != null) out.end = l[5];
      return out;
    }
    if (ti === 1) {
      const out = { type, id: l[1] };
      if (l[2] != null) out.via = w[l[2]];
      if (l[3] != null) out.page = unpackUrl(l[3]);
      if (l[4] != null) out.start = l[4];
      if (l[5] != null) out.end = l[5];
      return out;
    }
    if (ti === 2) {
      const out = { type, id: l[1], file: l[2] };
      if (l[3] != null) out.via = w[l[3]];
      if (l[4] != null) out.page = unpackUrl(l[4]);
      if (l[5] != null) out.start = l[5];
      if (l[6] != null) out.end = l[6];
      return out;
    }
    return l;
  };

  const unpackPart = (row) => {
    const out = { title: row[0], duration: row[1], links: (row[2] || []).map(unpackLink) };
    if (row[3] != null) out.start = row[3];
    if (row[4] != null) out.end = row[4];
    return out;
  };

  let prevStory = 0;
  const versions = data.versions.map((row) => {
    const [
      id, storyIdx, titleRaw, sourceIdx, duration,
      kindIdx, voicesIdx, sfxIdx, musicIdx, moodsIdx,
      age, quality, year, addedAtIdx, castCount,
      coverRaw, linksRaw, partsRaw, start, end,
    ] = row;
    const st = typeof storyIdx === 'number' ? stories[(prevStory += storyIdx)] : null;
    const src = typeof sourceIdx === 'number' ? sources[sourceIdx] : null;
    const storyId = st ? st.id : storyIdx;
    const ver = {
      id: id === 0 ? storyId : id?.[0] === '-' ? storyId + id : id,
      storyId,
      title: titleRaw == null ? (st?.title || '') : Array.isArray(titleRaw) ? (st?.title || '') + titleRaw[0] : titleRaw,
      sourceId: src ? src.id : sourceIdx,
    };
    if (linksRaw != null) ver.links = linksRaw.map(unpackLink);
    if (duration != null) ver.duration = duration;
    if (kindIdx != null) ver.kind = k[kindIdx];
    if (voicesIdx != null) ver.voices = vT[voicesIdx];
    if (sfxIdx != null) ver.sfx = x[sfxIdx];
    if (musicIdx != null) ver.music = m[musicIdx];
    ver.moods = (moodsIdx || []).map((i) => d[i]);
    if (age != null) ver.age = age;
    if (quality != null) ver.quality = quality;
    if (addedAtIdx != null) ver.addedAt = t[addedAtIdx];
    if (coverRaw === 0) ver.cover = false;
    else if (coverRaw != null) ver.cover = unpackUrl(coverRaw);
    if (year != null) ver.year = year;
    if (partsRaw != null) ver.parts = partsRaw.map(unpackPart);
    if (start != null) ver.start = start;
    if (end != null) ver.end = end;
    ver.castCount = castCount ?? 0;
    return ver;
  });

  const collections = (data.collections || []).map((c) => {
    let prev = 0;
    return {
      ...c,
      items: (c.items || []).map((it) => (typeof it === 'number' ? versions[(prev += it)]?.id : it)).filter(Boolean),
    };
  });

  return { stories, versions, sources, collections };
}
