import { useEffect, useMemo, useState } from 'preact/hooks';
import { stories, versions, versionById, fits, sortVersions, shuffle } from '../data.js';
import { useStore, useT, set, state } from '../store.js';
import { savedOffset, surprise } from '../player.jsx';
import { Icon, VersionCard, StoryCard } from '../ui.jsx';
import { Shelf, SearchForm, setMeta } from './shared.jsx';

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

function ContinueShelf({ heading }) {
  const [history, pos] = useStore((s) => [s.history, s.pos, s.maxAge, s.hideYoutube, s.mainReady]);
  const cont = history.map((h) => versionById.get(h.id)).filter((v) => v && fits(v) && savedOffset(v, pos[v.id]) > 10).slice(0, 10);
  if (!cont.length) return null;
  return (
    <Shelf id="sec-continue" heading={heading}>
      {cont.map((v, i) => <VersionCard key={v.id} v={v} eager={i < 4} progress={Math.min(1, savedOffset(v, pos[v.id]) / v.duration)} />)}
    </Shelf>
  );
}

function TopRatedShelf({ heading }) {
  const [R] = useStore((s) => [s.ratings, s.maxAge, s.hideYoutube, s.mainReady]);
  const top = useMemo(() => sortVersions(versions.filter((v) => R[v.id]?.[1]), 'rating', R).slice(0, 12), [R, state.maxAge, state.hideYoutube, state.mainReady]);
  if (!top.length) return null;
  return (
    <Shelf id="sec-top" heading={heading} more="/explorare?sort=rating">
      {top.map((v) => <VersionCard key={v.id} v={v} />)}
    </Shelf>
  );
}

export function Home() {
  const [maxAge, hideYoutube, mainReady] = useStore((s) => [s.maxAge, s.hideYoutube, s.mainReady]);
  const [t] = useT();
  const [seed, setSeed] = useState(0);
  const discover = useMemo(() => shuffle(stories).slice(0, 8), [seed, maxAge, hideYoutube, mainReady]);
  useEffect(() => setMeta({ canonical: '/' }), []);
  if (mainReady && !versions.length) return <main id="main" tabindex="-1" class="wrap page"><p class="empty">{t.empty}</p></main>;

  const p = homePicks();
  const staticRows = [
    ['tonight', p.tonight, '/explorare?mood=linistitoare&sort=scurte'],
    ['radio', p.radio, '/explorare?kind=teatru-radiofonic'],
    ['cast', p.cast, '/explorare?voices=distributie'],
    ['short', p.short, '/explorare?sort=scurte'],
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
      {!mainReady ? (
        <div class="wrap shelves" aria-busy="true" aria-label={t.loading}>
          <div class="shelf grid">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} class="card skeleton-card" aria-hidden="true"><span /><span /><span /></div>)}</div>
        </div>
      ) : <div class="wrap shelves">
        <ContinueShelf heading={t.sec.continue} />
        {staticRows.filter(([, list]) => list.length).map(([k, list, more], rowIdx) => (
          <Shelf key={k} id={'sec-' + k} heading={t.sec[k]} more={more}>
            {list.map((v, i) => <VersionCard key={v.id} v={v} eager={rowIdx === 0 && i < 4} />)}
          </Shelf>
        ))}
        <TopRatedShelf heading={t.sec.top} />
        <Shelf id="sec-discover" heading={t.sec.discover}
          action={<button type="button" class="btn small ghost" onClick={() => setSeed(seed + 1)}><Icon n="shuffle" size={16} />{t.others}</button>}>
          {discover.map((x) => <StoryCard key={x.id} s={x} />)}
        </Shelf>
      </div>}
    </main>
  );
}
