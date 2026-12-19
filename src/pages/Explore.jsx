import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  stories, versions, sources, collections, storyById, sourceById, collectionById, versionsBySource,
  allVersions, fits, hiddenReason, limited, storiesByAuthor, peopleByVersion, catalogFilters, loadBrowse,
  norm, compareRo, search, searchAsync, applyFilters, sortVersions, randomStoryRank, FILTER_KEYS, DURATIONS, personUrl,
} from '../data.js';
import { label, ENUMS } from '../i18n.js';
import { useStore, useT, state, navigate } from '../store.js';
import { surprise } from '../player.jsx';
import { Icon, VersionCard, StoryCard, Pick } from '../ui.jsx';
import { Shelf, SearchForm, PAGE_SIZE, cnt, countBy, byName, colItems, hiddenNote, setMeta } from './shared.jsx';

// the long lists in Explore's filters, A to Z, with how many there are of each in the whole catalogue.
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

const normWords = (x) => ' ' + norm(x).replace(/[^a-z0-9]+/g, ' ').trim();

// a themed list you can type into, instead of the browser's endless <select>
function Combo({ id, legend, value, items, onPick }) {
  const [t] = useT();
  const [q, setQ] = useState(null); // null: closed
  const [act, setAct] = useState(0);
  const box = useRef();
  const field = useRef();
  const ul = useRef();
  const open = q != null;
  const indexed = useMemo(() => (open ? items.map(([v, txt, n]) => [v, txt, n, normWords(txt)]) : []), [items, open]); // only once it opens
  const cur = items.find(([v]) => v === value)?.[1] || '';
  const nq = q == null ? '' : normWords(q);
  const list = q == null ? [] : [['', t.any], ...(!nq.trim() ? indexed : indexed.filter(([, , , nw]) => nw.includes(nq)))];
  useEffect(() => {
    if (!open) return;
    const out = (e) => !box.current?.contains(e.target) && setQ(null);
    const esc = (e) => e.key === 'Escape' && setQ(null);
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e) => ul.current?.contains(e.target) || setQ(null);
    addEventListener('scroll', away, true);
    return () => removeEventListener('scroll', away, true);
  }, [open]);
  useEffect(() => {
    const el = ul.current;
    const item = el?.querySelector('.act');
    if (!el || !item) return;
    el.scrollTop = Math.max(0, item.offsetTop - (el.clientHeight - item.offsetHeight) / 2);
  }, [act, q]);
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
            {list.slice(0, 300).map(([v, txt, n], i) => (
              <li key={v || '_any'} id={`${id}-${i}`} role="option" aria-selected={v === (value || '')} class={i === act ? 'act' : null}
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
  const s = useStore((x) => [x.details, x.filtersReady, x.searchReady, x.ratings, x.maxAge, x.hideYoutube, x.mainReady]);
  const [details, filtersReady, searchReady, ratings, maxAge, hideYoutube, mainReady] = s;
  const [t, lang] = useT();
  const filtersRef = useRef();
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = filtersRef.current;
      if (!el) return;
      if (getComputedStyle(el).position !== 'sticky') { el.style.maxHeight = ''; return; }
      const dock = document.querySelector('.dock.open');
      const bottom = dock ? dock.getBoundingClientRect().top : innerHeight;
      el.style.maxHeight = `${Math.max(200, bottom - Math.max(el.getBoundingClientRect().top, 0) - 16)}px`;
    };
    const fit = () => { raf ||= requestAnimationFrame(measure); };
    fit();
    const dockEl = document.querySelector('.dock');
    const ro = new ResizeObserver(fit);
    if (dockEl) ro.observe(dockEl);
    ro.observe(document.documentElement);
    const mo = dockEl ? new MutationObserver(fit) : null;
    mo?.observe(dockEl, { attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', fit, { passive: true });
    addEventListener('resize', fit);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect(); mo?.disconnect(); removeEventListener('scroll', fit); removeEventListener('resize', fit);
    };
  }, []);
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
  useEffect(() => {
    if (q === lastCommit.current) return;
    typed.current = q;
    lastCommit.current = q;
    if (inputRef.current) inputRef.current.value = q;
  }, [q]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const needsCredits = Boolean(f.char || f.person || f.theme);
  const waiting = Boolean(q || needsCredits) && (!details || (needsCredits && !filtersReady) || (Boolean(q) && !searchReady));

  const [rel, setRel] = useState(() => (!waiting && q ? search(q) : null));
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (!q) { setRel(null); setSearching(false); return; }
    if (waiting) return;
    let alive = true;
    const syncRes = search(q);
    if (syncRes !== null) { setRel(syncRes); setSearching(false); return; }
    setSearching(true);
    searchAsync(q).then((res) => { if (alive) { setRel(res); setSearching(false); } });
    return () => { alive = false; };
  }, [q, waiting, details, searchReady]);
  const busy = waiting || searching;

  const L = filterLists();
  const sort = p.get('sort') || (rel ? 'relevanta' : 'aleator');
  useEffect(() => { setMeta({ title: t.explore, canonical: '/explorare' }); setLimit(PAGE_SIZE); }, [query, lang]);

  const update = (k, v) => {
    clearTimeout(timer.current);
    const n = new URLSearchParams(query);
    if (typed.current !== q) {
      typed.current ? n.set('q', typed.current) : n.delete('q');
      lastCommit.current = typed.current;
    }
    v ? n.set(k, v) : n.delete(k);
    navigate('/explorare' + (n.toString() ? '?' + n : ''), true);
  };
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
    () => (busy ? [] : sortVersions(applyFilters(rel ? versions.filter((v) => rel.has(v.id)) : versions, f, { storyById, collectionById, peopleByVersion }), sort, ratings, rel)),
    [query, details, ratings, sort, rel, busy, maxAge, hideYoutube, mainReady],
  );
  const hiddenInfo = useMemo(() => {
    if (busy || !limited()) return null;
    const allMatch = applyFilters(rel ? allVersions.filter((v) => rel.has(v.id)) : allVersions, f, { storyById, collectionById, peopleByVersion });
    const hiddenItems = allMatch.filter((v) => !fits(v));
    return hiddenItems.length ? { count: hiddenItems.length, reason: hiddenReason(hiddenItems) } : null;
  }, [list]);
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
    : k === 'minAge' ? t.ageRange(v, maxAge) : k === 'age' ? t.ageOpt(v) : k === 'dur' ? t.durOpt[v] : k === 'theme' ? label('themes', v, lang)
    : k === 'source' ? sourceById.get(v)?.name : k === 'col' ? collectionById.get(v)?.title
    : ENUMS[k]?.[v] ? label(k, v, lang) : v;
  const [dragMin, setDragMin] = useState(null);
  useEffect(() => { setDragMin(null); }, [f.minAge, maxAge]);
  useEffect(() => {
    if (f.minAge && +f.minAge > maxAge) update('minAge', '');
  }, [maxAge, f.minAge]);
  const committedMin = f.minAge ? Math.max(3, Math.min(+f.minAge, maxAge)) : 3;
  const curMin = dragMin ?? committedMin;
  const pMin = ((curMin - 3) / 11) * 100;
  const pMax = ((maxAge - 3) / 11) * 100;
  const commitMin = (raw) => {
    const v = Math.max(3, Math.min(+raw, maxAge));
    setDragMin(null);
    const next = v > 3 ? String(v) : '';
    if (next !== (f.minAge || '')) update('minAge', next);
  };

  const originItems = useMemo(() => L.origins.map((o) => [o, label('origin', o, lang), L.storiesFrom.get(o)]).sort((a, b) => compareRo(a[1], b[1])), [L, lang]);
  const themeItems = useMemo(() => L.themes.map((th) => [th, label('themes', th, lang), L.storiesWithTheme.get(th)]).sort((a, b) => compareRo(a[1], b[1])), [L, lang]);
  const authorItems = useMemo(() => L.authors.map((a) => [a, a, storiesByAuthor.get(a).length]), [L]);
  const charItems = useMemo(() => L.characters.map((c) => [c, c, L.storiesWithChar.get(c)]), [L]);
  const crewItems = useMemo(() => L.crew.map((n) => [n, n, L.recsWith.get(n)]), [L]);
  const sourceItems = useMemo(() => sources.filter((x) => versionsBySource.has(x.id)).map((x) => [x.id, x.name, versionsBySource.get(x.id).length]), [L]);
  const colItemsList = useMemo(() => collections.map((c) => [c, colItems(c).length]).filter(([, n]) => n).map(([c, n]) => [c.id, c.code ? `${c.code} · ${c.title}` : c.title, n]), [L]);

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
            <button key={k} type="button" class="chip on" onClick={() => update(k, '')} aria-label={`${t.remove}: ${t.f[k]} ${activeLabel(k, v)}`}>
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
          {maxAge > 3 && (
            <div class="fgroup age-range-group">
              <div class="age-range-head">
                <label class="legend" for="f-minAge">{t.f.minAge}</label>
                <span class={'age-range-pill' + (curMin > 3 ? ' active' : '')}>{t.ageRange(curMin, maxAge)}</span>
              </div>
              <div class="age-slider" style={{ '--pmin': `${pMin}%`, '--pmax': `${pMax}%` }}>
                <div class="age-slider-track" aria-hidden="true">
                  <span class="age-slider-fill" />
                  {maxAge < 14 && <span class="age-slider-locked" />}
                  <span class="age-slider-max" title={t.maxAgeOn(maxAge)} />
                </div>
                <input
                  id="f-minAge"
                  type="range"
                  class="age-slider-input"
                  min="3"
                  max="14"
                  step="1"
                  value={curMin}
                  aria-valuemin={3}
                  aria-valuemax={maxAge}
                  aria-valuenow={curMin}
                  aria-valuetext={t.ageRange(curMin, maxAge)}
                  onInput={(e) => {
                    const v = Math.max(3, Math.min(+e.currentTarget.value, maxAge));
                    if (v !== +e.currentTarget.value) e.currentTarget.value = String(v);
                    setDragMin(v);
                  }}
                  onChange={(e) => commitMin(e.currentTarget.value)}
                  onPointerUp={() => dragMin != null && commitMin(dragMin)}
                  onPointerCancel={() => setDragMin(null)}
                  onBlur={() => setDragMin(null)}
                />
              </div>
              <div class="age-slider-scale" aria-hidden="true" style={{ '--pmax': `${pMax}%` }}>
                <span class="age-tick-start">3</span>
                <span class={'age-tick-max' + (maxAge === 14 ? ' at-end' : '')}>{maxAge}</span>
                {maxAge <= 11 && <span class="age-tick-end">14</span>}
              </div>
            </div>
          )}
          {chips('genre')}{chips('kind')}{chips('voices')}{chips('sfx')}{chips('music')}{chips('mood', 'moods')}
          <fieldset class="fgroup"><legend>{t.f.dur}</legend><div class="chips">{Object.keys(DURATIONS).map((d) => opt('dur', d, t.durOpt[d]))}</div></fieldset>
          {combo('origin', originItems)}
          {combo('theme', themeItems)}
          {combo('author', authorItems)}
          {combo('char', charItems)}
          {combo('person', crewItems)}
          {combo('source', sourceItems)}
          {combo('col', colItemsList)}
        </aside>
        <section class="results">
          <div class="results-head">
            <p class="count" aria-live="polite">{busy ? t.loading : f.show === 'povesti' ? t.nStories(storyList.length) : f.show ? t.nRec(list.length) : `${t.nStories(storyList.length)} · ${t.nRec(list.length)}`}{hiddenNote(hiddenInfo, t)}</p>
            <Pick label={t.sortBy} value={sort} items={Object.entries(t.sorts).filter(([k]) => k !== 'relevanta' || rel)} onPick={(v) => update('sort', v)} />
            <button type="button" class="btn small accent" disabled={!list.length} onClick={() => surprise(list)}><Icon n="shuffle" size={16} />{t.surprise}</button>
          </div>
          {busy ? <p class="empty">{t.loading}</p> : list.length === 0 ? <p class="empty">{t.noResults}</p>
            : f.show === 'povesti' ? <>
                <div class="shelf grid">{storyList.slice(0, limit).map((x) => <StoryCard key={x.id} s={x} />)}</div>
                {more(storyList.length)}
              </>
            : <>
                {!f.show && (
                  <Shelf id="res-stories" heading={<>{t.storiesH} {cnt(storyList.length)}</>} more={storyList.length > 6 ? onlyStories : null}>
                    {storyList.slice(0, 6).map((x) => <StoryCard key={x.id} s={x} />)}
                  </Shelf>
                )}
                {!f.show && <div class="shelf-head res-recs"><h2>{t.recordings} {cnt(list.length)}</h2></div>}
                <div class="shelf grid">{shown.map((v) => <VersionCard key={v.id} v={v} />)}</div>
                {more(list.length)}
              </>}
        </section>
      </div>
    </main>
  );
}
