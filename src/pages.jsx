import { useMemo, useState, useEffect, useRef } from 'preact/hooks';
import {
  stories, versions, sources, collections, storyById, versionById, sourceById, collectionById, versionsByStory, versionsBySource,
  allStories, allVersions, allVersionsByStory, allVersionsBySource, fits, fitsAge, fitsYoutube, storyFits, hiddenCount, hiddenReason, limited,
  storiesByAuthor, authorsOf, collectionOf, peopleByVersion, catalogFilters, loadBrowse, norm, compareRo, cover, storyCover, portrait, linkUrl, linkLabel, linksOf, partsOf, hasParts, duplicateMap, search, applyFilters, sortVersions, shuffle, randomStoryRank, bestVersion, similarStories, FILTER_KEYS, DURATIONS, splitNames, REPO, personInfo, storyLinks, personUrl, rolesIn,
} from './data.js';
import { label, ENUMS, fmtDur, fmtTime } from './i18n.js';
import { useStore, useT, set, state, navigate, toggleIn, voteBlock, vote } from './store.js';
import { play, toggle, switchLink, closePlayer, savedOffset, savedPartPos, surprise } from './player.jsx';
import { Icon, Cover, PlayButton, FavButton, Rating, Traits, VersionCard, StoryCard, Pick } from './ui.jsx';

const BASE_URL = 'https://povesteca.top';
const DEFAULT_DESC = 'Povești audio de calitate pentru copii, în limba română: teatru radiofonic și alte povești jucate de actori, cu regie, muzică sau efecte sonore.';
function setMeta({ title: txt, description, canonical } = {}) {
  document.title = txt ? `${txt} · Povesteca` : 'Povesteca · povești audio pentru copii';
  const desc = (description || DEFAULT_DESC).slice(0, 160);
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
  const link = document.querySelector('link[rel="canonical"]');
  if (link) link.setAttribute('href', BASE_URL + (canonical ?? location.pathname));
}

function Shelf({ id, heading, more, children, action }) {
  const [t] = useT();
  return (
    <section class="shelf-section" aria-labelledby={id}>
      <div class="shelf-head">
        <h2 id={id}>{heading}</h2>
        {action}
        {more && <a class="more" href={more}>{t.seeAll}<Icon n="right" size={16} /></a>}
      </div>
      <div class="shelf">{children}</div>
    </section>
  );
}

// a new random pick on every visit, kept while browsing so Back shows the same cards (new age or YouTube setting picks again)
const pick = (f) => shuffle(versions.filter(f)).slice(0, 12);
let picks, picksKey;
function homePicks() {
  const key = `${state.maxAge}:${state.hideYoutube}:${state.mainReady}`;
  if (picks && picksKey === key) return picks;
  picksKey = key;
  return (picks = {
    tonight: pick((v) => v.moods.includes('linistitoare')),
    radio: pick((v) => v.kind === 'teatru-radiofonic'),
    cast: pick((v) => (v.castCount || 0) >= 8),
    short: pick((v) => v.duration < 900),
  });
}

export function Home() {
  const s = useStore();
  const [t] = useT();
  const [seed, setSeed] = useState(0);
  const discover = useMemo(() => shuffle(stories).slice(0, 8), [seed, s.maxAge, s.hideYoutube, s.mainReady]);
  useEffect(() => setMeta({ canonical: '/' }), []);
  if (!versions.length) return <main id="main" tabindex="-1" class="wrap page"><p class="empty">{t.empty}</p></main>;

  const cont = s.history.map((h) => versionById.get(h.id)).filter((v) => v && fits(v) && savedOffset(v, s.pos[v.id]) > 10).slice(0, 10);
  const R = s.ratings;
  const picks = homePicks();
  const rows = [
    ['continue', cont, null],
    ['tonight', picks.tonight, '/explorare?mood=linistitoare&sort=scurte'],
    ['radio', picks.radio, '/explorare?kind=teatru-radiofonic'],
    ['cast', picks.cast, '/explorare?voices=distributie'],
    ['short', picks.short, '/explorare?sort=scurte'],
    ['top', sortVersions(versions.filter((v) => R[v.id]?.[1]), 'rating', R).slice(0, 12), '/explorare?sort=rating'],
  ];
  return (
    <main id="main" tabindex="-1">
      <section class="hero">
        <div class="wrap hero-inner">
          <div class="hero-text">
            <h1>{t.heroTitle}</h1>
            <p class="lead">{t.heroSub}</p>
          </div>
          <div class="hero-box">
            <SearchForm />
            <div class="hero-actions">
              <button type="button" class="btn accent" onClick={() => surprise(versions)}><Icon n="shuffle" />{t.surprise}</button>
              <a class="btn ghost" href="/explorare"><Icon n="filter" />{t.explore}</a>
              <button type="button" class="btn ghost" onClick={() => set({ player: { ...state.player, night: true } })}><Icon n="moon" />{t.night}</button>
            </div>
          </div>
        </div>
      </section>
      <div class="wrap shelves">
        {rows.filter(([, list]) => list.length).map(([k, list, more]) => (
          <Shelf id={'sec-' + k} heading={t.sec[k]} more={more}>
            {list.map((v) => <VersionCard v={v} progress={k === 'continue' ? Math.min(1, savedOffset(v, s.pos[v.id]) / v.duration) : null} />)}
          </Shelf>
        ))}
        <Shelf id="sec-discover" heading={t.sec.discover}
          action={<button type="button" class="btn small ghost" onClick={() => setSeed(seed + 1)}><Icon n="shuffle" size={16} />{t.others}</button>}>
          {discover.map((x) => <StoryCard s={x} />)}
        </Shelf>
      </div>
    </main>
  );
}

function SearchForm({ value, onInput, inputRef }) {
  const [t] = useT();
  return (
    <form class="search" role="search" onSubmit={(e) => {
      e.preventDefault();
      // on Explore the results already follow the typing; Enter only closes the phone keyboard
      if (onInput) return e.currentTarget.q.blur();
      const q = new FormData(e.currentTarget).get('q').trim();
      navigate('/explorare' + (q ? '?q=' + encodeURIComponent(q) : ''));
    }}>
      <Icon n="search" />
      <input ref={inputRef} name="q" type="search" defaultValue={value} onInput={onInput} placeholder={t.searchPh} aria-label={t.searchPh} autocomplete="off" enterkeyhint="search" />
      {!onInput && <button type="submit" class="btn primary">{t.search}</button>}
    </form>
  );
}

const PAGE_SIZE = 24;
// "(12)" after a heading, like "Înregistrări (6)" on a story page
const cnt = (n) => <span class="muted">({n})</span>;
// a value on a story or recording page that opens Browse filtered by it
const find = (k, v) => `/explorare?${k}=${encodeURIComponent(v)}`;
// "19 surse · 1172 de povești": a line may break only between the totals, never inside one
const stats = (...parts) => parts.filter(Boolean).map((x) => x.replace(/ /g, '\u00a0')).join(' · ');
const countBy = (list, keys) => { const m = new Map(); for (const x of list) for (const k of keys(x)) m.set(k, (m.get(k) || 0) + 1); return m; };
const byName = compareRo;
// a record's or series' recordings that fit the age chosen in Settings
const colItems = (c) => c.items.map((id) => versionById.get(id)).filter((v) => v && fits(v));
// "(3 ascunse de vârsta aleasă)" / "(3 ascunse · doar pe YouTube)" after a count, only when something is hidden
const hiddenNote = (input, t) => {
  if (!limited()) return null;
  const n = Array.isArray(input) ? hiddenCount(input) : input?.count || 0;
  if (!n) return null;
  const reason = Array.isArray(input) ? hiddenReason(input) : input?.reason || 'age';
  const msg = reason === 'both' ? t.hiddenBySettings(n) : reason === 'yt' ? t.hiddenByYt(n) : t.hiddenByAge(n);
  return <small class="muted hidden-note"> ({msg})</small>;
};

// a story or recording hidden by Settings (age and/or YouTube toggle), opened from a direct link
function HiddenGate({ age, reason, onShow }) {
  const [t] = useT();
  const h = reason === 'both' ? t.bothHiddenH : reason === 'yt' ? t.ytHiddenH : t.tooOldH;
  const desc = reason === 'both' ? t.bothHidden(age, state.maxAge) : reason === 'yt' ? t.ytHidden : t.tooOld(age, state.maxAge);
  return (
    <main id="main" tabindex="-1" class="wrap page empty-page">
      <img src="/mark.webp" alt="" width="112" height="95" />
      <h1>{h}</h1>
      <p class="lead">{desc}</p>
      <div class="actions">
        <button type="button" class="btn primary" onClick={onShow}>{t.showAnyway}</button>
        <a class="btn ghost" href="/">{t.home}</a>
      </div>
    </main>
  );
}
// the long lists in Explore's filters, A to Z, with how many there are of each in the whole catalogue.
// Worked out the first time Explore opens, not when the app starts.
let lists, listsKey;
function filterLists() {
  const key = `${catalogFilters ? 'details' : 'main'}:${state.maxAge}:${state.hideYoutube}:${state.mainReady}:${state.details}`;
  if (lists && listsKey === key) return lists;
  const available = {
    minAge: new Set(versions.map((v) => v.age).filter((a) => a >= 3)),
    kind: new Set(versions.map((v) => v.kind)),
    voices: new Set(versions.map((v) => v.voices)),
    sfx: new Set(versions.map((v) => v.sfx)),
    music: new Set(versions.map((v) => v.music)),
    moods: new Set(versions.flatMap((v) => v.moods)),
    genre: new Set(stories.map((s) => s.genre)),
  };
  if (!catalogFilters) {
    const storiesFrom = countBy(stories, (s) => (s.origin ? [s.origin] : []));
    listsKey = key;
    return (lists = {
      storiesWithChar: new Map(), storiesWithTheme: new Map(), storiesFrom, recsWith: new Map(), available,
      crew: [], characters: [], themes: [],
      authors: [...storiesByAuthor.keys()].filter(Boolean).sort(byName),
      origins: [...storiesFrom.keys()].sort((a, b) => byName(label('origin', a, 'ro'), label('origin', b, 'ro'))),
    });
  }
  const toMap = (o) => new Map(Object.entries(o || {}));
  listsKey = key;
  if (!limited()) return (lists = {
    ...catalogFilters,
    themes: catalogFilters.themes || [],
    storiesWithChar: toMap(catalogFilters.storiesWithChar),
    storiesWithTheme: toMap(catalogFilters.storiesWithTheme),
    storiesFrom: toMap(catalogFilters.storiesFrom),
    recsWith: toMap(catalogFilters.recsWith),
    available,
  });
  // with a Settings filter active, count again over what fits, and leave out names left with nothing
  const storiesWithChar = countBy(stories, (s) => s.characters || []);
  const storiesWithTheme = countBy(stories, (s) => s.themes || []);
  const storiesFrom = countBy(stories, (s) => (s.origin ? [s.origin] : []));
  const recsWith = countBy(versions, (v) => new Set(peopleByVersion.get(v.id) || []));
  return (lists = {
    storiesWithChar, storiesWithTheme, storiesFrom, recsWith, available,
    authors: catalogFilters.authors.filter((a) => storiesByAuthor.has(a)),
    characters: catalogFilters.characters.filter((c) => storiesWithChar.has(c)),
    themes: (catalogFilters.themes || []).filter((th) => storiesWithTheme.has(th)),
    crew: catalogFilters.crew.filter((n) => recsWith.has(n)),
    origins: catalogFilters.origins.filter((o) => storiesFrom.has(o)),
  });
}

// a themed list you can type into, instead of the browser's endless <select>: "ion" keeps only the names with "ion"
function Combo({ id, legend, value, items, onPick }) {
  const [t] = useT();
  const [q, setQ] = useState(null); // null: closed
  const [act, setAct] = useState(0);
  const box = useRef();
  const field = useRef();
  const ul = useRef();
  const open = q != null;
  const cur = items.find(([v]) => v === value)?.[1] || '';
  // matches at the start of a word, without diacritics: "ion" finds Ion and Ionel, not Vissarion
  const words = (x) => ' ' + norm(x).replace(/[^a-z0-9]+/g, ' ').trim();
  const list = q == null ? [] : [['', t.any], ...items.filter(([, txt]) => words(txt).includes(words(q)))];
  // close only on a click outside the field and its list. A click on the list's own scrollbar
  // stays inside, so dragging the bar no longer makes the list disappear.
  useEffect(() => {
    if (!open) return;
    const out = (e) => !box.current?.contains(e.target) && setQ(null);
    const esc = (e) => e.key === 'Escape' && setQ(null);
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  // the list is fixed over the page, so scrolling the filter panel or the page would leave it behind
  useEffect(() => {
    if (!open) return;
    const away = (e) => ul.current?.contains(e.target) || setQ(null);
    addEventListener('scroll', away, true);
    return () => removeEventListener('scroll', away, true);
  }, [open]);
  // keep the highlighted line in view without scrolling the page or the filter panel
  useEffect(() => {
    const el = ul.current;
    const item = el?.querySelector('.act');
    if (!el || !item) return;
    el.scrollTop = Math.max(0, item.offsetTop - (el.clientHeight - item.offsetHeight) / 2);
  }, [act, q]);
  // under the field when it fits, above it otherwise, always inside the viewport. Fixed positioning
  // lets the list float over the page instead of stretching the scrolling filter panel.
  const placement = (() => {
    const rect = open ? field.current?.getBoundingClientRect() : null;
    if (!rect) return null;
    const margin = 12, gap = 6;
    const below = innerHeight - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const up = below < 300 && above > below;
    const width = Math.min(rect.width, innerWidth - margin * 2);
    const left = Math.min(Math.max(margin, rect.left), innerWidth - margin - width);
    return {
      up,
      style: {
        left: `${left}px`, width: `${width}px`,
        maxHeight: `${Math.max(132, Math.min(264, innerHeight * 0.6, up ? above : below))}px`,
        ...(up ? { top: 'auto', bottom: `${innerHeight - rect.top + gap}px` } : { top: `${rect.bottom + gap}px`, bottom: 'auto' }),
      },
    };
  })();
  const pick = (v) => { setQ(null); onPick(v); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (q == null) { setQ(''); setAct(0); return; }
      setAct(Math.max(0, Math.min(Math.min(list.length, 300) - 1, act + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Enter' && q != null) { e.preventDefault(); if (list[act]) pick(list[act][0]); }
    else if (e.key === 'Escape' && q != null) { e.stopPropagation(); setQ(null); }
    else if (e.key === 'Tab') setQ(null);
  };
  return (
    <div class="fgroup combo" ref={box}>
      <label class="legend" for={id}>{legend}</label>
      <div class="combo-field" ref={field}>
        <input id={id} type="text" role="combobox" autocomplete="off" spellcheck={false} aria-autocomplete="list" aria-expanded={open}
          aria-controls={id + '-list'} aria-activedescendant={open && list[act] ? `${id}-${act}` : undefined}
          placeholder={cur || t.any} value={q ?? (cur || t.any)}
          onFocus={() => { setQ(''); setAct(0); }} onClick={() => q == null && setQ('')}
          onInput={(e) => { setQ(e.currentTarget.value); setAct(0); }} onKeyDown={onKey} />
        <Icon n="right" size={16} style={{ transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }} />
        {open && (
          <ul id={id + '-list'} role="listbox" class={'combo-list' + (placement?.up ? ' up' : '')} ref={ul} aria-label={legend}
            style={placement?.style}>
            {/* ponytail: the first 300 only, so a slow phone opens 1300 names fast; typing finds the rest */}
            {list.slice(0, 300).map(([v, txt, n], i) => (
              <li id={`${id}-${i}`} role="option" aria-selected={v === (value || '')} class={i === act ? 'act' : null}
                onMouseDown={(e) => e.preventDefault()} onClick={() => pick(v)}>{txt}{n && <span class="combo-n">{n}</span>}</li>
            ))}
            {list.length === 1 && <li class="combo-none" role="presentation">{t.noMatch}</li>}
            {list.length > 300 && <li class="combo-none" role="presentation">{t.typeMore(list.length - 300)}</li>}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- Explore ----------
export function Explore({ query }) {
  const s = useStore();
  const [t, lang] = useT();
  // the sticky filter panel starts lower than its sticky spot until the page scrolls, so a CSS max-height
  // pushes its end under the player: size it to what is actually visible between its top and the player
  const filtersRef = useRef();
  useEffect(() => {
    const fit = () => {
      const el = filtersRef.current;
      if (!el) return;
      if (getComputedStyle(el).position !== 'sticky') { el.style.maxHeight = ''; return; }
      const dock = document.querySelector('.dock.open');
      const bottom = dock ? dock.getBoundingClientRect().top : innerHeight;
      el.style.maxHeight = `${Math.max(200, bottom - Math.max(el.getBoundingClientRect().top, 0) - 16)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    // the player opening or closing changes only a class, so watch for that too
    const mo = new MutationObserver(fit);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', fit, { passive: true });
    addEventListener('resize', fit);
    return () => { ro.disconnect(); mo.disconnect(); removeEventListener('scroll', fit); removeEventListener('resize', fit); };
  }, []);
  // the sorted lists only Explore needs; they arrive after the page and fill the filter panel
  useEffect(() => { loadBrowse().catch(() => {}); }, []);
  const p = new URLSearchParams(query);
  const f = Object.fromEntries(FILTER_KEYS.filter((k) => p.get(k)).map((k) => [k, p.get(k)]));
  const q = p.get('q') || '';
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const typed = useRef(q);
  const lastCommit = useRef(q);
  const timer = useRef();
  const inputRef = useRef();
  const queryRef = useRef(query);
  queryRef.current = query;
  // the input is uncontrolled while typing; the page re-renders only after the debounce, never per key.
  // A URL we just wrote ourselves must not overwrite what was typed meanwhile (the phone can be slow).
  useEffect(() => {
    if (q === lastCommit.current) return;
    typed.current = q;
    lastCommit.current = q;
    if (inputRef.current) inputRef.current.value = q;
  }, [q]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // summaries, credits, filter lists and the index are on their way; character/person/theme filters need the lists
  const needsCredits = Boolean(f.char || f.person || f.theme);
  const waiting = Boolean(q || needsCredits) && (!s.details || (needsCredits && !s.filtersReady) || (Boolean(q) && !s.searchReady));
  const rel = useMemo(() => (waiting ? null : search(q)), [q, s.details, waiting]);
  const L = filterLists();
  const sort = p.get('sort') || (rel ? 'relevanta' : 'aleator');
  useEffect(() => { setMeta({ title: t.explore, canonical: '/explorare' }); setLimit(PAGE_SIZE); }, [query, lang]);

  const update = (k, v) => {
    clearTimeout(timer.current);
    const n = new URLSearchParams(query);
    // typing is debounced; a filter clicked meanwhile keeps what was typed
    if (typed.current !== q) {
      typed.current ? n.set('q', typed.current) : n.delete('q');
      lastCommit.current = typed.current;
    }
    v ? n.set(k, v) : n.delete(k);
    navigate('/explorare' + (n.toString() ? '?' + n : ''), true);
  };
  // 300 ms: the input stays immediate, the search runs after the last key, not on every key.
  // If another key arrived while the timer was waiting, start the wait again instead of searching
  // for half a word (on a slow phone the timer can run before the key event behind it).
  const searchFor = (value) => {
    typed.current = value;
    clearTimeout(timer.current);
    const commit = () => {
      const current = inputRef.current?.value ?? value;
      if (current !== value) {
        value = current;
        typed.current = current;
        timer.current = setTimeout(commit, 300);
        return;
      }
      lastCommit.current = value;
      const n = new URLSearchParams(queryRef.current);
      value ? n.set('q', value) : n.delete('q');
      navigate('/explorare' + (n.toString() ? '?' + n : ''), true);
    };
    timer.current = setTimeout(commit, 300);
  };
  const list = useMemo(
    () => (waiting ? [] : sortVersions(applyFilters(rel ? versions.filter((v) => rel.has(v.id)) : versions, f, { storyById, collectionById, peopleByVersion }), sort, s.ratings, rel)),
    [query, s.details, s.ratings, sort, rel, waiting, s.maxAge, s.hideYoutube, s.mainReady],
  );
  // what the same search would find without the age or YouTube setting, so "0 results" can say why
  const hiddenInfo = useMemo(() => {
    if (waiting || !limited()) return null;
    const allMatch = applyFilters(rel ? allVersions.filter((v) => rel.has(v.id)) : allVersions, f, { storyById, collectionById, peopleByVersion });
    const hiddenItems = allMatch.filter((v) => !fits(v));
    return hiddenItems.length ? { count: hiddenItems.length, reason: hiddenReason(hiddenItems) } : null;
  }, [list]);
  // a story is in the results when one of its recordings is, in the order of its first recording;
  // with the random sort it gets its own random order instead of following the recordings
  const storyList = useMemo(() => {
    const ids = [...new Set(list.map((v) => v.storyId))];
    if (sort === 'aleator') ids.sort((a, b) => randomStoryRank.get(a) - randomStoryRank.get(b));
    return ids.map((id) => storyById.get(id));
  }, [list, sort]);
  const shown = list.slice(0, limit);
  const active = Object.entries(f);
  const onlyStories = '/explorare?' + new URLSearchParams({ ...Object.fromEntries(p), show: 'povesti' });
  const more = (total) => total > limit && (
    <p class="results-more">
      <button type="button" class="btn ghost" onClick={() => setLimit(limit + PAGE_SIZE)}>{t.showMore(total - limit)}</button>
    </p>
  );

  const opt = (k, v, txt, ariaLabel) => {
    const on = k === 'mood' ? (f.mood || '').split(',').includes(v) : f[k] === v;
    const next = k === 'mood' ? (on ? (f.mood || '').split(',').filter((x) => x !== v) : [...(f.mood ? f.mood.split(',') : []), v]).join(',') : on ? '' : v;
    return <button type="button" class="chip" aria-pressed={on} aria-label={ariaLabel} onClick={() => update(k, next)}>{txt}</button>;
  };
  const chips = (k, group = k) => {
    const have = L.available[k] || L.available[group];
    return (
      <fieldset class="fgroup"><legend>{t.f[k]}</legend>
        <div class="chips">{Object.keys(ENUMS[group]).filter((v) => have?.has(v)).map((v) => opt(k, v, label(group, v, lang)))}</div>
      </fieldset>
    );
  };
  const combo = (k, items) => <Combo id={'f-' + k} legend={t.f[k]} value={f[k] || ''} items={items} onPick={(v) => update(k, v)} />;
  const activeLabel = (k, v) => k === 'show' ? (v === 'povesti' ? t.storiesH : t.recordings) : k === 'mood' ? v.split(',').map((m) => label('moods', m, lang)).join(', ')
    : k === 'minAge' ? t.ageFrom(v) : k === 'age' ? t.ageOpt(v) : k === 'dur' ? t.durOpt[v] : k === 'theme' ? label('themes', v, lang)
    : k === 'source' ? sourceById.get(v)?.name : k === 'col' ? collectionById.get(v)?.title
    : ENUMS[k]?.[v] ? label(k, v, lang) : v;
  const minAges = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].filter((n) => n <= s.maxAge && L.available.minAge?.has(n));

  return (
    <main id="main" tabindex="-1" class="wrap page explore">
      <h1 class="sr-only">{t.explore}</h1>
      <div class="explore-top">
        <SearchForm value={q} inputRef={inputRef} onInput={(e) => searchFor(e.currentTarget.value)} />
        <button type="button" class="btn ghost filters-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon n="filter" />{t.filters}{active.length ? ` (${active.length})` : ''}
        </button>
      </div>
      {active.length > 0 && (
        <div class="active-filters">
          {active.map(([k, v]) => (
            <button type="button" class="chip on" onClick={() => update(k, '')} aria-label={`${t.remove}: ${t.f[k]} ${activeLabel(k, v)}`}>
              <span class="muted">{t.f[k]}:</span> {activeLabel(k, v)} <Icon n="close" size={14} />
            </button>
          ))}
          {f.author && <a class="link-btn" href={personUrl(f.author)}>{t.allByAuthor(f.author)}</a>}
          <button type="button" class="link-btn" onClick={() => navigate('/explorare' + (q ? '?q=' + encodeURIComponent(q) : ''), true)}>{t.clear}</button>
        </div>
      )}
      <div class="explore-grid">
        <aside ref={filtersRef} class={'filters' + (open ? ' open' : '')} aria-label={t.filters}>
          <fieldset class="fgroup"><legend>{t.f.show}</legend><div class="chips">{opt('show', 'povesti', t.storiesH)}{opt('show', 'inregistrari', t.recordings)}</div></fieldset>
          {minAges.length > 1 && (
            <fieldset class="fgroup">
              <legend>{t.f.minAge}</legend>
              <div class="chips min-age-chips">{minAges.map((n) => opt('minAge', String(n), `${n}+`, t.ageFrom(n)))}</div>
            </fieldset>
          )}
          {chips('genre')}{chips('kind')}{chips('voices')}{chips('sfx')}{chips('music')}{chips('mood', 'moods')}
          <fieldset class="fgroup"><legend>{t.f.dur}</legend><div class="chips">{Object.keys(DURATIONS).map((d) => opt('dur', d, t.durOpt[d]))}</div></fieldset>
          {/* how many there are of each, in the whole catalogue: stories for story fields, recordings for the rest */}
          {combo('origin', L.origins.map((o) => [o, label('origin', o, lang), L.storiesFrom.get(o)]).sort((a, b) => compareRo(a[1], b[1])))}
          {combo('theme', L.themes.map((th) => [th, label('themes', th, lang), L.storiesWithTheme.get(th)]).sort((a, b) => compareRo(a[1], b[1])))}
          {combo('author', L.authors.map((a) => [a, a, storiesByAuthor.get(a).length]))}
          {combo('char', L.characters.map((c) => [c, c, L.storiesWithChar.get(c)]))}
          {combo('person', L.crew.map((n) => [n, n, L.recsWith.get(n)]))}
          {combo('source', sources.filter((x) => versionsBySource.has(x.id)).map((x) => [x.id, x.name, versionsBySource.get(x.id).length]))}
          {combo('col', collections.map((c) => [c, colItems(c).length]).filter(([, n]) => n).map(([c, n]) => [c.id, c.code ? `${c.code} · ${c.title}` : c.title, n]))}
        </aside>
        <section class="results">
          <div class="results-head">
            <p class="count" aria-live="polite">{waiting ? t.loading : f.show === 'povesti' ? t.nStories(storyList.length) : f.show ? t.nRec(list.length) : `${t.nStories(storyList.length)} · ${t.nRec(list.length)}`}{hiddenNote(hiddenInfo, t)}</p>
            <Pick label={t.sortBy} value={sort} items={Object.entries(t.sorts).filter(([k]) => k !== 'relevanta' || rel)} onPick={(v) => update('sort', v)} />
            <button type="button" class="btn small accent" disabled={!list.length} onClick={() => surprise(list)}><Icon n="shuffle" size={16} />{t.surprise}</button>
          </div>
          {waiting ? <p class="empty">{t.loading}</p> : list.length === 0 ? <p class="empty">{t.noResults}</p>
            : f.show === 'povesti' ? <>
                <div class="shelf grid">{storyList.slice(0, limit).map((x) => <StoryCard s={x} />)}</div>
                {more(storyList.length)}
              </>
            : <>
                {!f.show && (
                  <Shelf id="res-stories" heading={<>{t.storiesH} {cnt(storyList.length)}</>} more={storyList.length > 6 ? onlyStories : null}>
                    {storyList.slice(0, 6).map((x) => <StoryCard s={x} />)}
                  </Shelf>
                )}
                {!f.show && <div class="shelf-head res-recs"><h2>{t.recordings} {cnt(list.length)}</h2></div>}
                <div class="shelf grid">{shown.map((v) => <VersionCard v={v} />)}</div>
                {more(list.length)}
              </>}
        </section>
      </div>
    </main>
  );
}

// ---------- Story ----------
export function StoryPage({ id }) {
  const s = useStore();
  const [t, lang] = useT();
  const story = storyById.get(id);
  const [sort, setSort] = useState('recomandate');
  const [all, setAll] = useState(false); // "Arată oricum": the recordings hidden by Settings too
  const summary = story?.summary?.[lang] || story?.summary?.ro || story?.summary?.en;
  useEffect(() => { story && setMeta({ title: story.title, description: summary, canonical: `/poveste/${story.id}` }); }, [id, summary, lang]);
  useEffect(() => { setAll(false); }, [id]);
  const similar = useMemo(() => (story && s.details ? similarStories(story.id, 8) : []), [id, s.details, s.maxAge, s.hideYoutube, s.ratings, s.mainReady]);
  if (!story) return <NotFound />;
  const every = allVersionsByStory.get(id) || [];
  const hidden = all ? 0 : hiddenCount(every);
  if (hidden && hidden === every.length) {
    const reason = hiddenReason(every);
    const tooOld = every.filter((v) => !fitsAge(v));
    const minAge = Math.min(...(tooOld.length ? tooOld : every).map((v) => v.age || 0));
    return <HiddenGate age={minAge} reason={reason} onShow={() => setAll(true)} />;
  }
  const vs = sortVersions(all ? every : versionsByStory.get(id) || [], sort, s.ratings);
  const best = bestVersion(id, s.ratings, all);
  const dups = duplicateMap(vs);
  const book = storyLinks(story.id);
  const ready = s.details;
  const hiddenMsg = hidden > 0 ? (() => {
    const r = hiddenReason(every);
    return r === 'both' ? t.hiddenBySettings(hidden) : r === 'yt' ? t.hiddenByYt(hidden) : t.hiddenByAge(hidden);
  })() : null;
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <section class="detail-hero">
        <Cover src={best ? cover(best, 240) : storyCover(story, 240)} title={story.title} seed={best?.id} />
        <div class="detail-text">
          <p class="eyebrow"><a href={find('genre', story.genre)}>{label('genre', story.genre, lang)}</a></p>
          <h1>{story.title}</h1>
          <p class="byline">{t.by} <Authors s={story} />{story.year ? ` · ${story.year}` : ''}</p>
          {summary ? <p class="lead">{summary}</p> : !ready && <div class="skeleton-text" aria-hidden="true"><span /><span /></div>}
          <div class="actions">
            {best && <PlayButton v={best} cls="btn primary big" label={t.play} />}
            <FavButton list="favStories" id={story.id} title={story.title} withText />
          </div>
          <dl class="tags">
            {story.origin && <><dt>{t.facts.origin}</dt><dd><a class="tag" href={`/explorare?origin=${encodeURIComponent(story.origin)}`}>{label('origin', story.origin, lang)}</a></dd></>}
            {story.year && <><dt>{t.facts.storyYear}</dt><dd>{story.year}</dd></>}
            {story.characters?.length > 0 && <><dt>{t.characters}</dt><dd>{story.characters.map((x) => <a class="tag" href={find('char', x)}>{x}</a>)}</dd></>}
            {book && <><dt>{t.aboutBook}</dt><dd>{ext(book.wikipedia, 'Wikipedia', 'tag')}{ext(book.goodreads, 'Goodreads', 'tag')}</dd></>}
            {story.themes?.length > 0 && <><dt>{t.themesH}</dt><dd>{story.themes.map((x) => <a class="tag" href={find('theme', x)}>{label('themes', x, lang)}</a>)}</dd></>}
          </dl>
          {!ready && <div class="skeleton-tags" aria-hidden="true"><span /><span /><span /></div>}
        </div>
      </section>
      <section aria-labelledby="vh">
        <div class="shelf-head">
          <h2 id="vh">{t.recordings} {cnt(vs.length)}</h2>
          {hiddenMsg && <button type="button" class="link-btn" onClick={() => setAll(true)}>{hiddenMsg} · {t.showThem}</button>}
          {vs.length > 1 && (
            <Pick label={t.sortBy} value={sort} items={['recomandate', 'rating', 'scurte', 'lungi'].map((k) => [k, t.sorts[k]])} onPick={setSort} />
          )}
        </div>
        <div class="compare">{vs.map((v) => <VersionRow key={v.id} v={v} best={vs.length > 1 && v.id === best.id} dupOf={dups.get(v.id)} />)}</div>
      </section>
      {similar.length > 0 && (
        <section class="shelf-section" aria-labelledby="sim-st">
          <div class="shelf-head"><h2 id="sim-st">{t.similarStories}</h2></div>
          <div class="shelf">{similar.map((x) => <StoryCard key={x.id} s={x} />)}</div>
        </section>
      )}
    </main>
  );
}

function names(v, t) {
  const c = v.credits || {};
  const list = [...(c.narrator || []).map((n) => n), ...(c.cast || []).map((x) => x.name)];
  const uniq = [...new Set(list)];
  return uniq.length ? uniq.slice(0, 3).join(', ') + (uniq.length > 3 ? ` ${t.more(uniq.length - 3)}` : '') : null;
}

function VersionRow({ v, best, dupOf }) {
  const s = useStore();
  const [t, lang] = useT();
  const who = names(v, t);
  const p = s.player;
  const src = sourceById.get(v.sourceId);
  const firstLinks = linksOf(v, 0);
  return (
    <article class={'vrow' + (best ? ' best' : '')}>
      <Cover src={cover(v, 96)} title={storyById.get(v.storyId).title} seed={v.id} size={96} />
      <div class="vrow-body">
        {(best || dupOf) && (
          <div class="vrow-badges">
            {best && <span class="badge">{t.recommended}</span>}
            {dupOf && <span class="badge dup">{t.possibleDup(sourceById.get(dupOf.sourceId).name)}</span>}
          </div>
        )}
        <h3><a href={`/inregistrare/${v.id}`}>{v.title}</a></h3>
        <p class="card-sub">{label('kind', v.kind, lang)} · {fmtDur(v.duration)}{hasParts(v) ? ` · ${t.nParts(v.parts.length)}` : ''}{v.year ? ` · ${v.year}` : ''} · {src.name}</p>
        {who && <p class="who"><Icon n={v.voices === 'narator' ? 'mic' : 'cast'} size={16} />{who}</p>}
        <div class="card-foot"><Traits v={v} /><Rating id={v.id} compact /></div>
        {!hasParts(v) && firstLinks.length > 1 && (
          <div class="vrow-mirrors">
            <span class="muted">{t.otherMirrors}:</span>
            {firstLinks.map((l, i) => {
              const active = p.id === v.id && p.link === i && p.status !== 'ended';
              const playing = active && ['playing', 'loading'].includes(p.status);
              return (
                <button type="button" class="mirror-btn" aria-pressed={active}
                  onClick={() => (playing ? toggle() : play(v.id, undefined, i))}>
                  <Icon n={playing ? 'pause' : 'play'} size={12} />
                  <span>{linkLabel(l, src, firstLinks)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div class="vrow-actions">
        <PlayButton v={v} cls="btn primary" label={t.play} />
      </div>
    </article>
  );
}

// ---------- Version ----------
export function VersionPage({ id }) {
  const s = useStore();
  const [t, lang] = useT();
  const v = versionById.get(id);
  const [all, setAll] = useState(false);
  const st = v ? storyById.get(v.storyId) : null;
  const stSum = st?.summary?.[lang] || st?.summary?.ro || st?.summary?.en;
  useEffect(() => { st && setMeta({ title: st.title, description: stSum, canonical: `/inregistrare/${v.id}` }); }, [id, stSum, lang]);
  useEffect(() => { setAll(false); }, [id]);
  const similar = useMemo(() => (st && s.details ? similarStories(st.id, 8) : []), [st?.id, s.details, s.maxAge, s.hideYoutube, s.ratings, s.mainReady]);
  if (!v) return <NotFound />;
  if (!all && !fits(v)) {
    const reason = !fitsAge(v) && !fitsYoutube(v) ? 'both' : !fitsYoutube(v) ? 'yt' : 'age';
    return <HiddenGate age={v.age} reason={reason} onShow={() => setAll(true)} />;
  }
  const story = st;
  const src = sourceById.get(v.sourceId);
  // the record's neighbours that fit Settings; one opened anyway still gets its place on the record
  const colOf = collectionOf.get(v.id);
  const items = colOf && colItems(colOf.c).map((x) => x.id);
  if (items && !items.includes(v.id)) items.splice(colOf.c.items.filter((x) => items.includes(x) || x === v.id).indexOf(v.id), 0, v.id);
  const col = colOf && { c: colOf.c, i: items.indexOf(v.id), items };
  const c = v.credits || {};
  // the credits that go in the top box, in this order (the cast has its own list below it)
  const crew = ['director', 'adaptation', 'music', 'songs', 'soundDesign', 'narrator'].filter((k) => c[k]?.length);
  const est = (k) => v.estimated?.includes(k) && <abbr class="est" title={t.estimated}>≈</abbr>;
  const ps = partsOf(v);
  const multi = ps.length > 1;
  const sp = savedPartPos(v, s.pos[v.id]);
  const canResume = multi
    ? (sp.part > 0 || sp.offset > 10) && sp.totalOffset < v.duration - 20
    : sp.offset > 10 && sp.offset < v.duration - 20;
  const person = (n) => <PersonLink name={n} />;
  const others = (versionsByStory.get(story.id) || []).filter((x) => x.id !== v.id);
  const p = s.player;
  const curPart = multi ? (p.id === v.id ? p.part : sp.part) : 0;
  const curLinks = linksOf(v, curPart);
  const ready = s.details;
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <section class="detail-hero">
        <Cover src={cover(v, 240)} title={story.title} seed={v.id} />
        <div class="detail-text">
          <p class="eyebrow"><a href={`/poveste/${story.id}`}>{t.story}: {story.title}</a></p>
          <h1>{v.title}</h1>
          <p class="byline"><Authors s={story} /> · {label('kind', v.kind, lang)} · {fmtDur(v.duration)}{multi ? ` · ${t.nParts(ps.length)}` : ''}</p>
          <div class="actions">
            {canResume
              ? <><PlayButton v={v} cls="btn primary big" label={multi ? t.resumePart(sp.part + 1, sp.offset >= 5 ? fmtTime(sp.offset) : null) : t.resume(fmtTime(sp.offset))} /><PlayButton v={v} cls="btn ghost" label={t.fromStart} from="start" /></>
              : <PlayButton v={v} cls="btn primary big" label={t.play} />}
            <FavButton list="favVersions" id={v.id} title={v.title} withText />
          </div>
          <Rate id={v.id} />
        </div>
      </section>

      {multi && (
        <section class="parts-section" aria-labelledby="parts-h">
          <h2 id="parts-h">{t.partsH} {cnt(ps.length)}</h2>
          <ol class="parts-list">
            {ps.map((pt, i) => {
              const active = p.id === v.id && p.part === i && !['ended', 'error'].includes(p.status);
              const playing = active && ['playing', 'loading'].includes(p.status);
              const first = pt.links[0];
              return (
                <li key={i} class={active ? 'on' : null}>
                  {first.type === 'link' ? (
                    <a class="part-row" href={linkUrl(first)} target="_blank" rel="noopener" onClick={closePlayer}>
                      <span class="part-num">{i + 1}</span>
                      <span class="part-icon"><Icon n="ext" size={14} /></span>
                      <span class="part-title">{pt.title}</span>
                      <span class="part-dur">{fmtDur(pt.duration)}</span>
                    </a>
                  ) : (
                    <button type="button" class="part-row" aria-pressed={active}
                      onClick={() => (active ? toggle() : play(v.id, 'start', 0, i))}>
                      <span class="part-num">{i + 1}</span>
                      <span class="part-icon"><Icon n={playing ? 'pause' : 'play'} size={14} /></span>
                      <span class="part-title">{pt.title}</span>
                      <span class="part-dur">{fmtDur(pt.duration)}</span>
                    </button>
                  )}
                  {pt.links.length > 1 && (
                    <div class="part-mirrors">
                      {pt.links.map((l, li) => {
                        const mActive = active && p.link === li;
                        const mPlaying = mActive && ['playing', 'loading'].includes(p.status);
                        const lbl = linkLabel(l, src, pt.links);
                        if (l.type === 'link') {
                          return <a key={li} class="mirror-btn" href={linkUrl(l)} target="_blank" rel="noopener"><span>{lbl}</span><Icon n="ext" size={14} /></a>;
                        }
                        return (
                          <button key={li} type="button" class="mirror-btn" aria-pressed={mActive}
                            onClick={() => (mActive ? toggle() : play(v.id, 'start', li, i))}>
                            <Icon n={mPlaying ? 'pause' : 'play'} size={12} />
                            <span>{lbl}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div class="detail-cols">
        <section aria-labelledby="ab">
          <h2 id="ab">{t.about}</h2>
          <dl class="facts">
            <dt>{t.facts.duration}</dt><dd>{fmtDur(v.duration)}</dd>
            {multi && <><dt>{t.facts.parts}</dt><dd>{t.nParts(ps.length)}</dd></>}
            {story.year && <><dt>{t.facts.storyYear}</dt><dd>{story.year}</dd></>}
            {v.year && <><dt>{t.facts.recYear}</dt><dd>{v.year}</dd></>}
            {story.origin && <><dt>{t.facts.origin}</dt><dd><a href={`/explorare?origin=${encodeURIComponent(story.origin)}`}>{label('origin', story.origin, lang)}</a></dd></>}
            {['kind', 'voices', 'music', 'sfx'].filter((k) => v[k] != null).map((k) => <><dt>{t.facts[k]}</dt><dd><a href={find(k, v[k])}>{label(k, v[k], lang)}</a>{est(k)}</dd></>)}
            {v.moods.length > 0 && <><dt>{t.facts.moods}</dt><dd>{v.moods.map((m, i) => <>{i ? ', ' : ''}<a href={find('mood', m)}>{label('moods', m, lang)}</a></>)}{est('moods')}</dd></>}
            {v.age != null && <><dt>{t.facts.age}</dt><dd>{t.ageFrom(v.age)}{est('age')}</dd></>}
            <dt>{t.facts.source}</dt><dd><a href={`/sursa/${src.id}`}>{src.name}</a></dd>
            {col && <><dt>{t.facts.disc}</dt><dd>{col.c.code ? <><a href={`/colectie/${col.c.id}`}>{col.c.code}</a> · {col.c.title}</> : <a href={`/colectie/${col.c.id}`}>{col.c.title}</a>}</dd></>}
            <dt class="links-dt">{t.facts.links}</dt>
            <dd class="links-dd"><ul class="links">{curLinks.map((l, i) => {
              const lbl = linkLabel(l, src, curLinks);
              if (l.type === 'link') return <li class="link-row"><a class="mirror-btn" href={linkUrl(l)} target="_blank" rel="noopener"><span>{lbl}</span><Icon n="ext" size={16} /></a></li>;
              const active = p.id === v.id && p.part === curPart && p.link === i && !['ended', 'error'].includes(p.status);
              const playing = active && ['playing', 'loading'].includes(p.status);
              return (
                <li class="link-row">
                  <button type="button" class="mirror-btn" aria-pressed={active}
                    onClick={() => (active ? toggle() : p.id === v.id && p.part === curPart && !['ended', 'error'].includes(p.status) ? switchLink(i) : play(v.id, undefined, i))}>
                    <Icon n={playing ? 'pause' : 'play'} size={12} />
                    <span>{lbl}</span>
                  </button>
                  <a class="mirror-ext" href={linkUrl(l)} target="_blank" rel="noopener" aria-label={`${lbl} · ${t.openAt}`}>
                    <Icon n="ext" size={14} />
                  </a>
                </li>
              );
            })}</ul></dd>
          </dl>
        </section>
        {!ready && (
          <section aria-labelledby="cr">
            <h2 id="cr">{t.credits.cast}</h2>
            <div class="skeleton-text" aria-hidden="true"><span /><span /><span /></div>
          </section>
        )}
        {(crew.length > 0 || c.cast?.length > 0) && (
          <section aria-labelledby="cr">
            <h2 id="cr">{t.credits.cast}</h2>
            {/* each box only when it has someone in it: a recording with only a cast shows no empty box above it, and the other way round */}
            {crew.length > 0 && (
              <dl class="facts">
                {crew.map((k) => <><dt>{t.credits[k]}</dt><dd>{(Array.isArray(c[k]) ? c[k] : splitNames(c[k])).map((n, i) => <>{i ? ', ' : ''}{person(n)}</>)}</dd></>)}
              </dl>
            )}
            {c.cast?.length > 0 && <ul class="cast">{c.cast.map((x) => <li>{x.role && <span class="muted">{x.role}</span>}{person(x.name)}</li>)}</ul>}
          </section>
        )}
      </div>

      {col && (
        <nav class="disc-nav" aria-label={col.c.type === 'disc' ? t.fromDisc : t.fromCol}>
          <p><Icon n="disc" size={18} />{col.c.type === 'disc' ? t.fromDisc : t.fromCol} <a href={`/colectie/${col.c.id}`}>{col.c.title}</a></p>
          <div>
            {col.i > 0 && <a class="btn ghost small" href={`/inregistrare/${col.items[col.i - 1]}`}><Icon n="left" size={16} />{storyById.get(versionById.get(col.items[col.i - 1]).storyId).title}</a>}
            {col.i < col.items.length - 1 && <a class="btn ghost small" href={`/inregistrare/${col.items[col.i + 1]}`}>{storyById.get(versionById.get(col.items[col.i + 1]).storyId).title}<Icon n="right" size={16} /></a>}
          </div>
        </nav>
      )}

      {others.length > 0 && (
        <section class="shelf-section" aria-labelledby="ov">
          <div class="shelf-head"><h2 id="ov">{t.otherVersions}</h2></div>
          <div class="shelf">{others.map((x) => <VersionCard key={x.id} v={x} />)}</div>
        </section>
      )}
      {similar.length > 0 && (
        <section class="shelf-section" aria-labelledby="sim-st">
          <div class="shelf-head"><h2 id="sim-st">{t.similarStories}</h2></div>
          <div class="shelf">{similar.map((x) => <StoryCard key={x.id} s={x} />)}</div>
        </section>
      )}
    </main>
  );
}

function Rate({ id }) {
  const s = useStore();
  const [t] = useT();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (s.ratingsOk === false) return <p class="rate muted small">{t.votesOff}</p>;
  const mine = s.votes[id];
  const doVote = async (n) => {
    const b = voteBlock(id);
    if (b) return setMsg(b.reason === 'today' ? t.votedToday : t.waitVote(b.minutes));
    setBusy(true);
    const r = await vote(id, n).catch(() => ({ ok: false, error: 'off' }));
    setBusy(false);
    setMsg(r.ok ? t.thanks : r.error === 'today' ? t.votedToday : r.error === 'wait' ? t.waitVote(r.minutes) : t.votesOff);
  };
  return (
    <div class="rate">
      <Rating id={id} />
      <div class="stars" role="group" aria-label={t.rate}>
        <span class="label">{mine && Date.now() - mine.at < 864e5 ? t.yourVote(mine.stars) : t.rate}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" disabled={busy} aria-label={t.starA(n)} class={mine && n <= mine.stars ? 'on' : ''} onClick={() => doVote(n)}><Icon n="star" size={26} /></button>
        ))}
      </div>
      {msg && <p class="small" role="status">{msg}</p>}
    </div>
  );
}

// ---------- Sources ----------
export function SourcesPage() {
  useStore();
  const [t, lang] = useT();
  useEffect(() => setMeta({ title: t.sources, description: t.sourcesLead, canonical: '/surse' }), [lang]);
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class="page-head">
        <h1>{t.sources}</h1>
        <p class="lead muted">{stats(t.nSources(sources.length), t.nStories(stories.length), t.nRec(versions.length))}{hiddenNote(allVersions, t)}</p>
        <p class="lead">{t.sourcesLead}</p>
      </header>
      <ul class="src-list">
        {sources.map((src) => {
          const vs = versionsBySource.get(src.id) || [];
          return (
            <li class="src-card">
              <div class="src-body">
                <p class="eyebrow">{t.platform[src.type] || src.type} · {t.nRec(vs.length)}{hiddenNote(allVersionsBySource.get(src.id), t)}</p>
                <h2><a href={`/sursa/${src.id}`}>{src.name}</a></h2>
                <p>{src.description[lang] || src.description.ro}</p>
                <div class="actions">
                  <a class="btn primary" href={`/sursa/${src.id}`}>{t.seeRecs}</a>
                  <a class="btn ghost" href={src.url} target="_blank" rel="noopener">{t.sourceSite}<Icon n="ext" size={16} /></a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

// ---------- About ----------
export function AboutPage() {
  useStore();
  const [t, lang] = useT();
  useEffect(() => setMeta({ title: t.aboutProject, description: t.aboutLead, canonical: '/despre' }), [lang]);
  const changes = typeof __COMMITS__ === 'number' && __COMMITS__ > 0 ? t.nChanges(__COMMITS__) : null;
  const built = t.aboutBuiltP1(changes);
  return (
    <main id="main" tabindex="-1" class="wrap page about-page">
      <header class="page-head">
        <h1>{t.aboutProject}</h1>
        <p class="lead muted">{stats(t.nStories(allStories.length), t.nRec(allVersions.length), t.nSources(sources.length))}</p>
        <p class="lead">{t.aboutLead}</p>
      </header>
      <div class="about-sections">
        <section class="about-card" aria-labelledby="about-catalog">
          <h2 id="about-catalog">{t.aboutCatalogH}</h2>
          <p>{t.aboutCatalogIntro}</p>
          <ul class="about-list">
            {t.aboutRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
        <section class="about-card" aria-labelledby="about-built">
          <h2 id="about-built">{t.aboutBuiltH}</h2>
          <p>
            {built.before}
            {built.mid && (
              <>
                <button type="button" class="link-btn about-inline" aria-haspopup="dialog" title={t.news} onClick={() => set({ news: true })}>{changes}</button>
                {built.mid}
              </>
            )}
            <a class="link-btn about-inline" href={`${REPO}/blob/main/AGENTS.md`} target="_blank" rel="noopener">{built.rules}</a>
            {built.end}
          </p>
          <p>{t.aboutBuiltP2}</p>
          <p>{t.aboutBuiltP3}</p>
        </section>
        <section class="about-card" aria-labelledby="about-features">
          <h2 id="about-features">{t.aboutFeaturesH}</h2>
          <ul class="about-features">
            {t.aboutFeatures.map(([head, body]) => (
              <li key={head}><h3>{head}</h3><p>{body}</p></li>
            ))}
          </ul>
        </section>
        <section class="about-card" aria-labelledby="about-privacy">
          <h2 id="about-privacy">{t.aboutPrivacyH}</h2>
          <p>{t.aboutPrivacyP1}</p>
          <p>{t.aboutPrivacyP2}</p>
          <div class="actions">
            <a class="btn ghost" href="/surse">{t.aboutSeeSources}</a>
          </div>
        </section>
        <section class="about-card about-contact" aria-labelledby="about-contact">
          <h2 id="about-contact">{t.aboutContactH}</h2>
          <p>{t.aboutContactP}</p>
          <div class="actions">
            <a class="btn primary" href="https://liviu.ovh" target="_blank" rel="noopener">liviu.ovh<Icon n="ext" size={16} /></a>
            <a class="btn ghost" href={`${REPO}/issues`} target="_blank" rel="noopener">{t.aboutIssues}<Icon n="ext" size={16} /></a>
            <a class="btn ghost" href={REPO} target="_blank" rel="noopener">{t.code}<Icon n="ext" size={16} /></a>
          </div>
        </section>
      </div>
    </main>
  );
}

// ---------- People: authors and everyone in the credits ----------
// an outside link (Wikipedia, Goodreads), shown only when it exists
const ext = (href, txt, cls = 'btn ghost') => href && <a class={cls} href={href} target="_blank" rel="noopener">{txt}<Icon n="ext" size={14} /></a>;

// a name with its photo, when there is one; the photo's credit is on the person's page
function PersonLink({ name }) {
  const photo = personInfo(name)?.photo;
  return <a class="person-link" href={personUrl(name)}>{photo && <img class="avatar" src={portrait(photo.src, 32)} alt="" width="32" height="32" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}{name}</a>;
}

const Authors = ({ s }) => authorsOf(s).map((a, i) => <>{i ? ', ' : ''}<PersonLink name={a} /></>);

function photoSource(p) {
  if (p.source) return p.source;
  if (/wikimedia\.org/.test(p.page)) return 'Wikimedia Commons';
  if (/flickr\.com/.test(p.page)) return 'Flickr';
  if (/culturalia\.ro/.test(p.page)) return 'Culturalia';
  if (/archive\.org/.test(p.page)) return 'Internet Archive';
  try { return new URL(p.page).hostname.replace(/^www\./, ''); } catch { return p.page; }
}
const photoLicense = (lic, t) => (/^public domain$/i.test(lic) ? t.publicDomain : /^attribution$/i.test(lic) ? t.attribution : lic);

function More({ total, shown, onMore }) {
  const [t] = useT();
  return total > shown && <p class="results-more"><button type="button" class="btn ghost" onClick={onMore}>{t.showMore(total - shown)}</button></p>;
}

export function PersonPage({ name }) {
  const s = useStore();
  const [t, lang] = useT();
  const written = storiesByAuthor.get(name) || [];
  const performedAll = useMemo(() => allVersions.filter((v) => rolesIn(v, name).length), [name, s.details, s.mainReady]);
  const performed = performedAll.filter(fits);
  const [limit, setLimit] = useState({ s: PAGE_SIZE, v: PAGE_SIZE });
  useEffect(() => { name && setMeta({ title: name, canonical: personUrl(name) }); setLimit({ s: PAGE_SIZE, v: PAGE_SIZE }); }, [name, lang]);
  const ready = s.details;
  // everything of theirs, Settings filters aside: a person with only hidden recordings isn't "not found"
  const everyVs = useMemo(() => [...new Set([...allVersions.filter((v) => authorsOf(storyById.get(v.storyId)).includes(name)), ...performedAll])], [name, performedAll]);
  if (ready && !everyVs.length && !written.length) return <NotFound />;
  const w = personInfo(name);
  const sorted = [...written].sort((a, b) => (a.year || 9999) - (b.year || 9999) || compareRo(a.title, b.title));
  const allVs = [...new Set([...sorted.flatMap((st) => versionsByStory.get(st.id) || []), ...performed])];
  const roles = [...new Set([...(written.length ? ['author'] : []), ...performed.flatMap((v) => rolesIn(v, name))])];
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class={'page-head' + (w?.photo ? ' person-head' : '')}>
        {w?.photo && <img class="person-photo" src={portrait(w.photo.src, 160)} alt="" width="160" height="160" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
        {!w?.photo && !ready && <span class="person-photo skeleton" aria-hidden="true" />}
        <div class="person-text">
          <p class="eyebrow"><a href="/explorare">{t.explore}</a> · {roles.map((r) => t.roleNames[r]).join(' · ')}</p>
          <h1>{name}</h1>
          <p class="lead muted">{stats(written.length && t.nStories(written.length), ready ? t.nRec(allVs.length) : t.loading)}{ready && hiddenNote(everyVs, t)}</p>
          <div class="actions">
            <button type="button" class="btn accent" disabled={!allVs.length} onClick={() => surprise(allVs)}><Icon n="shuffle" size={16} />{t.surprise}</button>
            <FavButton list="favPeople" id={name} title={name} withText onText={t.favOn} />
            <a class="btn ghost" href={`/explorare?${written.length ? 'author' : 'person'}=${encodeURIComponent(name)}`}>{t.filterInExplore}</a>
            {ext(w?.wikipedia, 'Wikipedia')}{ext(w?.goodreads, 'Goodreads')}
          </div>
        </div>
      </header>
      {sorted.length > 0 && (
        <section class="shelf-section" aria-labelledby="pers-st">
          <div class="shelf-head"><h2 id="pers-st">{t.storiesH} {cnt(sorted.length)}</h2></div>
          <div class="shelf grid">{sorted.slice(0, limit.s).map((st) => <StoryCard key={st.id} s={st} />)}</div>
          <More total={sorted.length} shown={limit.s} onMore={() => setLimit({ ...limit, s: limit.s + PAGE_SIZE })} />
        </section>
      )}
      {!ready && (
        <section class="shelf-section" aria-labelledby="pers-rec">
          <div class="shelf-head"><h2 id="pers-rec">{t.recordings}</h2></div>
          <div class="shelf grid">{[0, 1, 2, 3].map((i) => <div class="card skeleton-card" aria-hidden="true"><span /><span /><span /></div>)}</div>
        </section>
      )}
      {performed.length > 0 && (
        <section class="shelf-section" aria-labelledby="pers-rec">
          <div class="shelf-head"><h2 id="pers-rec">{t.recordings} {cnt(performed.length)}</h2></div>
          <div class="shelf grid">{performed.slice(0, limit.v).map((v) => <VersionCard key={v.id} v={v} />)}</div>
          <More total={performed.length} shown={limit.v} onMore={() => setLimit({ ...limit, v: limit.v + PAGE_SIZE })} />
        </section>
      )}
      {w?.photo && (
        <p class="photo-credit">
          {t.photo}: {w.photo.by && <>{w.photo.by} · </>}{photoLicense(w.photo.license, t)} · <a href={w.photo.page} target="_blank" rel="noopener">{photoSource(w.photo)}</a>
        </p>
      )}
    </main>
  );
}

// ---------- Source & collection ----------
export function SourcePage({ id }) {
  useStore();
  const [t, lang] = useT();
  const src = sourceById.get(id);
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => { src && setMeta({ title: src.name, description: src.description[lang] || src.description.ro, canonical: `/sursa/${src.id}` }); setLimit(PAGE_SIZE); }, [id, lang]);
  if (!src) return <NotFound />;
  const vs = sortVersions(versionsBySource.get(id) || [], 'titlu');
  const shown = vs.slice(0, limit);
  const cols = collections.filter((c) => c.sourceId === id && colItems(c).length);
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class="page-head">
        <p class="eyebrow"><a href="/surse">{t.sources}</a> · {t.platform[src.type] || src.type}</p>
        <h1>{src.name}</h1>
        <p class="lead muted">{stats(t.nStories(new Set(vs.map((v) => v.storyId)).size), t.nRec(vs.length))}{hiddenNote(allVersionsBySource.get(id), t)}</p>
        <p class="lead">{src.description[lang] || src.description.ro}</p>
        <div class="actions"><FavButton list="favSources" id={src.id} title={src.name} withText onText={t.favOn} /><a class="btn ghost" href={src.url} target="_blank" rel="noopener">{t.sourceSite}<Icon n="ext" size={16} /></a></div>
      </header>
      {cols.length > 0 && (
        <section class="shelf-section" aria-labelledby="cols">
          <div class="shelf-head"><h2 id="cols">{t.collections} {cnt(cols.length)}</h2></div>
          <ul class="col-list">{cols.map((c) => <li><a href={`/colectie/${c.id}`}><Icon n="disc" size={18} /><strong>{c.title}</strong>{c.code && <span class="muted">{c.code}</span>}</a></li>)}</ul>
        </section>
      )}
      <section class="shelf-section" aria-labelledby="recs">
        <div class="shelf-head"><h2 id="recs">{t.recordings} {cnt(vs.length)}</h2></div>
        <div class="shelf grid">{shown.map((v) => <VersionCard v={v} />)}</div>
        {vs.length > limit && (
          <p class="results-more">
            <button type="button" class="btn ghost" onClick={() => setLimit(limit + PAGE_SIZE)}>{t.showMore(vs.length - limit)}</button>
          </p>
        )}
      </section>
    </main>
  );
}

export function CollectionPage({ id }) {
  useStore();
  const [t, lang] = useT();
  const c = collectionById.get(id);
  useEffect(() => { c && setMeta({ title: c.title, description: c.description?.[lang] || c.description?.ro, canonical: `/colectie/${c.id}` }); }, [id, lang]);
  if (!c) return <NotFound />;
  const src = sourceById.get(c.sourceId);
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class="page-head">
        <p class="eyebrow"><Icon n="disc" size={16} /> {c.code && <>{c.code} · </>}<a href={`/sursa/${src.id}`}>{src.name}</a></p>
        <h1>{c.title}</h1>
        {c.description && <p class="lead">{c.description[lang] || c.description.ro}</p>}
        <div class="actions"><FavButton list="favCols" id={c.id} title={c.title} withText onText={t.favOn} />{c.url && <a class="btn ghost" href={c.url} target="_blank" rel="noopener">{c.url.includes('discogs.com') ? 'Discogs' : t.sourceSite}<Icon n="ext" size={16} /></a>}</div>
      </header>
      <section class="shelf-section" aria-labelledby="on-disc">
        <div class="shelf-head"><h2 id="on-disc">{c.type === 'disc' ? t.onDisc : t.inCol} {cnt(colItems(c).length)}{hiddenNote(c.items.map((x) => versionById.get(x)), t)}</h2></div>
        <ol class="compare">{colItems(c).map((v) => <li><VersionRow v={v} /></li>)}</ol>
      </section>
    </main>
  );
}

// ---------- Mine ----------
export function Mine() {
  const s = useStore();
  const [t, lang] = useT();
  useEffect(() => setMeta({ title: t.mine, canonical: '/ale-mele' }), [lang]);
  // items: [{ key, title, card, remove }]
  const block = (id, heading, items, extra) => items.length > 0 && (
    <section class="shelf-section" aria-labelledby={'m-' + id}>
      <div class="shelf-head"><h2 id={'m-' + id}>{heading} {cnt(items.length)}</h2>{extra}</div>
      <div class="shelf grid">{items.map((x) => (
        <div class="removable" key={x.key}>{x.card}
          <button type="button" class="remove" aria-label={t.removeA(x.title)} onClick={x.remove}><Icon n="close" size={16} /></button>
        </div>
      ))}</div>
    </section>
  );
  const rec = (list, remove, progress) => list.map((id) => versionById.get(id)).filter((v) => v && fits(v)).map((v) => ({
    key: v.id, title: storyById.get(v.storyId).title, remove: () => remove(v.id),
    card: <VersionCard v={v} progress={progress ? Math.min(1, savedOffset(v, s.pos[v.id]) / v.duration) : null} />,
  }));
  const saved = [
    ...s.favStories.map((id) => storyById.get(id)).filter((x) => x && storyFits(x)).map((x) => ({ key: x.id, title: x.title, remove: () => toggleIn('favStories', x.id), card: <StoryCard s={x} /> })),
    ...rec(s.favVersions, (id) => toggleIn('favVersions', id)),
  ];
  const hist = rec(s.history.map((h) => h.id), (id) => set({ history: s.history.filter((h) => h.id !== id) }), true);
  // people, sources and records: one row each, with a remove button
  const rows = (id, heading, key, item) => {
    const items = s[key].map(item).filter(Boolean);
    return items.length > 0 && (
      <section class="shelf-section" aria-labelledby={'m-' + id}>
        <div class="shelf-head"><h2 id={'m-' + id}>{heading} {cnt(items.length)}</h2></div>
        <ul class="col-list">{items.map((x) => (
          <li class="fav-row" key={x.key}>
            <a href={x.href}>{x.icon}<span class="fav-text"><strong>{x.title}</strong>{x.sub && <span class="muted">{x.sub}</span>}</span></a>
            <button type="button" class="icon-btn" aria-label={t.removeA(x.title)} onClick={() => toggleIn(key, x.key)}><Icon n="close" size={16} /></button>
          </li>
        ))}</ul>
      </section>
    );
  };
  const withPerson = (n) => versions.filter((v) => (peopleByVersion.get(v.id) || []).includes(n) || authorsOf(storyById.get(v.storyId)).includes(n));
  // everything kept in favourites, as recordings: the button below picks one of them at random
  const pool = [...new Set([
    ...s.favVersions.map((id) => versionById.get(id)).filter((v) => v && fits(v)),
    ...s.favStories.flatMap((id) => versionsByStory.get(id) || []),
    ...s.favPeople.flatMap(withPerson),
    ...s.favSources.flatMap((id) => versionsBySource.get(id) || []),
    ...s.favCols.flatMap((id) => { const c = collectionById.get(id); return c ? colItems(c) : []; }),
  ].filter(Boolean))];
  const none = !saved.length && !hist.length && !s.favPeople.length && !s.favSources.length && !s.favCols.length;
  // favourites and history kept but hidden by Settings (age or YouTube filter)
  const hiddenStoryObjs = limited() ? s.favStories.map((id) => storyById.get(id)).filter((st) => st && !storyFits(st)) : [];
  const hiddenVerIds = limited() ? [...new Set([...s.favVersions, ...s.history.map((h) => h.id)].filter((id) => versionById.get(id) && !fits(versionById.get(id))))] : [];
  const hiddenMine = hiddenStoryObjs.length + hiddenVerIds.length;
  const hiddenMineReason = hiddenMine > 0
    ? hiddenReason([...hiddenVerIds.map((id) => versionById.get(id)), ...hiddenStoryObjs.flatMap((st) => allVersionsByStory.get(st.id) || [])])
    : null;
  const hiddenMineMsg = hiddenMineReason === 'both' ? t.hiddenMineSettings(hiddenMine)
    : hiddenMineReason === 'yt' ? t.hiddenMineYt(hiddenMine)
    : t.hiddenMine(hiddenMine);
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class="page-head">
        <h1>{t.mine}</h1><p class="muted">{t.mineSub}</p>
        {pool.length > 0 && <div class="actions"><button type="button" class="btn accent" onClick={() => surprise(pool)}><Icon n="shuffle" />{t.surpriseFav}</button></div>}
      </header>
      {none && <p class="empty">{t.mineEmpty}</p>}
      {hiddenMine > 0 && <p class="muted">{hiddenMineMsg}</p>}
      {block('saved', t.savedH, saved)}
      {rows('people', t.peopleH, 'favPeople', (n) => {
        const photo = personInfo(n)?.photo;
        return { key: n, title: n, href: personUrl(n), sub: t.nRec(withPerson(n).length),
          icon: photo ? <img class="avatar" src={portrait(photo.src, 32)} alt="" width="32" height="32" loading="lazy" /> : <span class="avatar initial" aria-hidden="true">{n[0]}</span> };
      })}
      {rows('sources', t.sources, 'favSources', (id) => {
        const x = sourceById.get(id);
        return x && { key: id, title: x.name, href: `/sursa/${id}`, sub: t.nRec(versionsBySource.get(id)?.length || 0), icon: <Icon n="library" size={18} /> };
      })}
      {rows('cols', t.collections, 'favCols', (id) => {
        const c = collectionById.get(id);
        return c && { key: id, title: c.title, href: `/colectie/${id}`, sub: c.code, icon: <Icon n="disc" size={18} /> };
      })}
      {block('history', t.history, hist,
        <button type="button" class="link-btn" onClick={() => set({ history: [], pos: {} })}>{t.clearHistory}</button>)}
    </main>
  );
}

export function NotFound() {
  const [t, lang] = useT();
  useEffect(() => setMeta({ title: t.notFound }), [lang]);
  return (
    <main id="main" tabindex="-1" class="wrap page empty-page">
      <img src="/mark.webp" alt="" width="112" height="95" />
      <h1>{t.notFound}</h1>
      <a class="btn primary" href="/">{t.home}</a>
    </main>
  );
}
