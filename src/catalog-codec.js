// Compact lossless codec for catalog-main JSON.
// Cuts repetitive strings (authors, enums, dates, URL prefixes, story/source/version IDs)
// before shipping to the browser, without changing catalog/*.json on disk.

const LINK_TYPES = ['audio', 'youtube', 'archive', 'link'];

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
      s.id,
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

  const packedVersions = versions.map((ver) => {
    const stTitle = storyTitleById.get(ver.storyId);
    return trim([
      ver.id,
      storyIdxById.get(ver.storyId) ?? ver.storyId,
      ver.title === stTitle ? null : ver.title,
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

  const packedCollections = collections.map((c) => ({
    ...c,
    items: (c.items || []).map((id) => (versionIdxById.has(id) ? versionIdxById.get(id) : id)),
  }));

  return {
    v: 2,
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
  if (!data || data.v !== 2) return data;
  const tbl = data.t || {};
  const { a = [], g = [], o = [], k = [], v: vT = [], x = [], m = [], d = [], t = [], w = [], p = [] } = tbl;
  const sources = data.sources || [];
  const unpackUrl = (u) => (Array.isArray(u) ? (p[u[0]] || '') + u[1] : u);

  const stories = data.stories.map((row) => {
    const [id, title, authorRaw, genreIdx, originIdx, year, altTitles] = row;
    const s = {
      id,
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

  const versions = data.versions.map((row) => {
    const [
      id, storyIdx, titleRaw, sourceIdx, duration,
      kindIdx, voicesIdx, sfxIdx, musicIdx, moodsIdx,
      age, quality, year, addedAtIdx, castCount,
      coverRaw, linksRaw, partsRaw, start, end,
    ] = row;
    const st = typeof storyIdx === 'number' ? stories[storyIdx] : null;
    const src = typeof sourceIdx === 'number' ? sources[sourceIdx] : null;
    const ver = {
      id,
      storyId: st ? st.id : storyIdx,
      title: titleRaw == null ? (st?.title || '') : titleRaw,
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

  const collections = (data.collections || []).map((c) => ({
    ...c,
    items: (c.items || []).map((it) => (typeof it === 'number' ? versions[it]?.id : it)).filter(Boolean),
  }));

  return { stories, versions, sources, collections };
}
