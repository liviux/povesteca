import { render } from 'preact';
import urls from 'virtual:catalog-urls';
import { inject } from '@vercel/analytics';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useRoute, useStore, useT, set, setPlayer, loadRatings, state } from './store.js';
import { Home } from './pages/Home.jsx';
import { Dock, Night, surprise } from './player.jsx';
import { Icon } from './ui.jsx';
import { REPO, loadMain, loadDetails, loadCommon, setMaxAge, setHideYoutube, fitsYoutube, allStories, allVersions, allVersionsByStory } from './data.js';
import { version } from '../package.json';
import './styles.css';
import plastilinaCss from './themes/plastilina.css?url';
import caietCss from './themes/caiet.css?url';
import galerieCss from './themes/galerie.css?url';
import afisCss from './themes/afis.css?url';
import hartaCss from './themes/harta.css?url';
import cosmosCss from './themes/cosmos.css?url';
import jeleuCss from './themes/jeleu.css?url';
import vinilCss from './themes/vinil.css?url';
import hartieCss from './themes/hartie.css?url';
import abtibildCss from './themes/abtibild.css?url';
import ieCss from './themes/ie.css?url';
import umbreCss from './themes/umbre.css?url';
import radioCss from './themes/radio.css?url';

function lazy(loader) {
  let Comp = null;
  let promise = null;
  return function LazyRoute(props) {
    const [, bump] = useState(0);
    if (!Comp) {
      promise ||= loader().then((c) => { Comp = c; }, (e) => { promise = null; console.warn('chunk:', e); });
      promise.then(() => bump((n) => n + 1));
      return <MainSkeleton />;
    }
    return <Comp {...props} />;
  };
}
const Explore = lazy(() => import('./pages/Explore.jsx').then((m) => m.Explore));
const StoryPage = lazy(() => import('./pages/Detail.jsx').then((m) => m.StoryPage));
const VersionPage = lazy(() => import('./pages/Detail.jsx').then((m) => m.VersionPage));
const PersonPage = lazy(() => import('./pages/Detail.jsx').then((m) => m.PersonPage));
const SourcesPage = lazy(() => import('./pages/Detail.jsx').then((m) => m.SourcesPage));
const SourcePage = lazy(() => import('./pages/Detail.jsx').then((m) => m.SourcePage));
const CollectionPage = lazy(() => import('./pages/Detail.jsx').then((m) => m.CollectionPage));
const Mine = lazy(() => import('./pages/Detail.jsx').then((m) => m.Mine));
const NotFound = lazy(() => import('./pages/Detail.jsx').then((m) => m.NotFound));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx').then((m) => m.AboutPage));
const Changelog = lazy(() => import('./changelog.jsx').then((m) => m.Changelog));

// Anonymous, cookieless traffic counts; Vercel's script also counts in-app page changes.
inject();

// in pairs, each pair built on one design guide (loaded on demand from src/themes/)
const THEMES = ['clasic', 'plastilina', 'caiet', 'galerie', 'afis', 'harta', 'cosmos', 'jeleu', 'vinil', 'hartie', 'abtibild', 'ie', 'umbre', 'radio'];
// a theme saved before it was retired (Băieți, Fete) falls back to the classic one
if (!THEMES.includes(state.theme)) state.theme = 'clasic';
const THEME_CSS = {
  plastilina: plastilinaCss, caiet: caietCss, galerie: galerieCss, afis: afisCss,
  harta: hartaCss, cosmos: cosmosCss, jeleu: jeleuCss, vinil: vinilCss,
  hartie: hartieCss, abtibild: abtibildCss, ie: ieCss, umbre: umbreCss, radio: radioCss,
};
const loadedThemes = new Set(['clasic']);
function loadThemeCss(theme) {
  const url = THEME_CSS[theme];
  if (loadedThemes.has(theme) || !url) return Promise.resolve();
  if (document.querySelector(`link[data-theme-css="${theme}"]`)) { loadedThemes.add(theme); return Promise.resolve(); }
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.dataset.themeCss = theme;
    link.onload = () => { loadedThemes.add(theme); resolve(); };
    link.onerror = () => resolve();
    document.head.append(link);
  });
}
loadThemeCss(state.theme);

// the three last themes have a moving scene behind the page (src/fx); three.js is downloaded only for them
const FX = { ie: () => import('./fx/ie.js'), umbre: () => import('./fx/umbre.js'), radio: () => import('./fx/radio.js') };
let fxStop = null, fxTheme = null;
function runFx(theme) {
  if (theme === fxTheme) return;
  fxTheme = theme;
  fxStop?.(); fxStop = null;
  FX[theme]?.().then((m) => { if (fxTheme === theme) fxStop = m.start(); }, (e) => console.warn('fx:', e));
}

// Explore and searches need the summaries and the search index; people and "Mine" pages only the credits and
// photos (common); Story/Version/Collection load their own 32-way shard
const needsDetails = (path, query) => /^\/explorare(\/|$)/.test(path) || /[?&]q=./.test(query);
const needsCommon = (path) => /^\/(persoana|autor|ale-mele)(\/|$)/.test(path);

const MAX_AGE = 14;
const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

// Settings: language, the oldest age to show, theme. Kept in the browser like the rest.
function Settings() {
  const [lang, maxAge, hideYoutube, theme, mainReady] = useStore((s) => [s.lang, s.maxAge, s.hideYoutube, s.theme, s.mainReady]);
  const [t] = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !e.target.closest?.('.theme-menu') && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', close); addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); removeEventListener('keydown', esc); };
  }, [open]);
  const activeNotes = [
    maxAge < MAX_AGE && t.maxAgeOn(maxAge),
    hideYoutube && t.hideYoutubeOn,
  ].filter(Boolean);
  const label = activeNotes.length ? `${t.settings} · ${activeNotes.join(' · ')}` : t.settings;
  const count = open && mainReady; // the counts show only in the open menu
  const ageHidV = count ? allVersions.filter((v) => v.age > maxAge).length : 0;
  const ageHidS = count ? allStories.filter((st) => !(allVersionsByStory.get(st.id) || []).some((v) => (v.age || 0) <= maxAge)).length : 0;
  const ytHidV = count ? allVersions.filter((v) => !fitsYoutube(v)).length : 0;
  const ytHidS = count ? allStories.filter((st) => !(allVersionsByStory.get(st.id) || []).some(fitsYoutube)).length : 0;
  return (
    <div class="theme-menu">
      <button type="button" class="icon-btn" aria-expanded={open} aria-haspopup="true" aria-label={label} title={label} onClick={() => setOpen(!open)}>
        <span class="gear">
          <Icon n="gear" />
          {(maxAge < MAX_AGE || hideYoutube) && (
            <b class={'age-badge' + (maxAge === MAX_AGE ? ' yt-dot' : hideYoutube ? ' yt-on' : '')} aria-hidden="true">
              {maxAge < MAX_AGE ? maxAge : ''}
            </b>
          )}
        </span>
        <span class="nav-txt">{t.settings}</span>
      </button>
      {open && (
        <div class="theme-pop" role="group" aria-label={t.settings}>
          <div class="set-group set-row" role="group" aria-labelledby="set-lang"><p class="set-label" id="set-lang">{t.language}</p>
            <div class="chips">
              {[['ro', 'Română'], ['en', 'English']].map(([k, txt]) => (
                <button key={k} type="button" class="chip" lang={k} aria-pressed={lang === k} onClick={() => set({ lang: k })}>{txt}</button>
              ))}
            </div>
          </div>
          <div class="set-group" role="group" aria-labelledby="set-age"><p class="set-label" id="set-age">{t.maxAge}</p>
            <p class="set-hint" id="age-hint" aria-live="polite">{ageHidV > 0 ? t.maxAgeHides(t.nStories(ageHidS), t.nRec(ageHidV)) : t.maxAgeHint}</p>
            <div class="chips age-chips" aria-describedby="age-hint">
              {AGES.map((n) => (
                <button key={n} type="button" class="chip" aria-pressed={maxAge === n} aria-label={t.ageOpt(n)} onClick={() => setMaxAge(n)}>{n}</button>
              ))}
            </div>
          </div>
          <div class="set-group">
            <div class="set-row">
              <div class="set-row-text">
                <p class="set-label" id="set-yt">{t.hideYoutube}</p>
                <p class="set-hint" id="yt-hint" aria-live="polite">
                  {hideYoutube && ytHidV > 0 ? t.hideYoutubeHides(t.nStories(ytHidS), t.nRec(ytHidV)) : t.hideYoutubeHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                class="set-switch"
                aria-checked={hideYoutube}
                aria-labelledby="set-yt"
                aria-describedby="yt-hint"
                onClick={() => setHideYoutube(!hideYoutube)}
              >
                <span class="switch-track"><span class="switch-thumb" /></span>
              </button>
            </div>
          </div>
          <div class="set-group" role="group" aria-labelledby="set-theme"><p class="set-label" id="set-theme">{t.theme}</p>
            <div class="swatches">
              {THEMES.map((x) => (
                <button key={x} type="button" class={'swatch sw-' + x} aria-pressed={theme === x} onClick={() => set({ theme: x })}>
                  <i /><span>{t.themes[x]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// First-visit dialog: explains the maximum age filter and requires the parent to pick one before continuing.
function AgeGate() {
  const [t] = useT();
  const ref = useRef();
  const done = useRef(false);
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    document.body.classList.add('modal-open');
    if (ref.current && !ref.current.open) ref.current.showModal();
    return () => document.body.classList.remove('modal-open');
  }, []);
  const fitsPick = (v) => (v.age || 0) <= picked;
  const hidV = picked == null ? 0 : allVersions.filter((v) => !fitsPick(v)).length;
  const hidS = picked == null ? 0 : allStories.filter((st) => !(allVersionsByStory.get(st.id) || []).some(fitsPick)).length;
  const confirm = () => {
    if (picked == null) return;
    done.current = true;
    ref.current?.close();
    setMaxAge(picked);
    set({ ageAsked: true });
  };
  return (
    <dialog
      ref={ref}
      class="age-gate"
      closedby="none"
      aria-labelledby="age-gate-h"
      aria-describedby="age-gate-desc"
      onCancel={(e) => e.preventDefault()}
      onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()}
      onClose={() => { if (!done.current && ref.current && !ref.current.open) ref.current.showModal(); }}
    >
      <div class="age-gate-inner">
        <h2 id="age-gate-h" class="age-gate-title">{t.ageGateH}</h2>
        <p class="age-gate-desc" id="age-gate-desc">{t.ageGateDesc}</p>
        <div class="age-gate-grid" role="group" aria-label={t.maxAge} aria-describedby="age-gate-status">
          {AGES.map((n) => (
            <button type="button" class="chip" aria-pressed={picked === n} aria-label={t.ageOpt(n)} onClick={() => setPicked(n)}>{n}</button>
          ))}
        </div>
        <p class="age-gate-status" id="age-gate-status" aria-live="polite">
          {picked == null
            ? t.ageGatePick
            : hidV > 0
              ? t.ageGateHides(picked, t.nStories(hidS), t.nRec(hidV))
              : t.ageGateAll(picked, t.nStories(allStories.length), t.nRec(allVersions.length))}
        </p>
        <div class="age-gate-foot">
          <p class="age-gate-note">{t.ageGateLater}</p>
          <button type="button" class="btn primary" disabled={picked == null} onClick={confirm}>{t.ageGateOk}</button>
        </div>
      </div>
    </dialog>
  );
}

function Header({ path }) {
  const [t] = useT();
  const link = (href, icon, text, also) => (
    <a class="nav-link" href={href} aria-current={path === href || also?.test(path) ? 'page' : null}>
      <Icon n={icon} /><span class="nav-txt">{text}</span>
    </a>
  );
  return (
    <header class="site-head">
      <div class="wrap head-inner">
        <a class="brand" href="/" aria-label="Povesteca">
          <img src="/mark.webp" alt="" width="56" height="48" />
          <img class="wordmark" src="/wordmark.webp" alt="Povesteca" width="148" height="31" />
        </a>
        <nav class="head-nav" aria-label="Meniu">
          {link('/explorare', 'search', t.explore)}
          {link('/surse', 'library', t.sources, /^\/sursa\//)}
          {link('/ale-mele', 'heart', t.mine)}
          <button type="button" class="nav-link" onClick={() => setPlayer({ night: true })}><Icon n="moon" /><span class="nav-txt">{t.night}</span></button>
          <button type="button" class="nav-link nav-surprise" onClick={() => surprise()}><Icon n="shuffle" /><span class="nav-txt">{t.surprise}</span></button>
          <Settings />
        </nav>
      </div>
    </header>
  );
}

function Footer({ path }) {
  const [t] = useT();
  return (
    <footer class="site-foot">
      <div class="wrap">
        <p>{t.footer}</p>
        <p class="foot-links">
          <button type="button" class="link-btn" title={t.version(version)} onClick={() => set({ news: true })}>v{version} · {t.news}</button>
          <a href={REPO} target="_blank" rel="noopener">{t.code}<Icon n="ext" size={14} /></a>
          <a class="foot-about" href="/despre" aria-current={path === '/despre' ? 'page' : null}>{t.aboutProject}</a>
        </p>
      </div>
    </footer>
  );
}

function App() {
  const url = useRoute();
  const [theme, lang, mainReady, mainError, ageAsked] = useStore((s) => [s.theme, s.lang, s.mainReady, s.mainError, s.ageAsked]);
  const [t] = useT();
  useEffect(() => { loadRatings(); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    loadThemeCss(theme);
  }, [theme, lang]);
  // three.js (585 kB) waits for the catalog instead of sharing the first download with it
  useEffect(() => { if (mainReady || mainError) runFx(theme); }, [theme, mainReady, mainError]);
  const [path, query = ''] = url.split('?');
  useEffect(() => {
    if (!mainReady) return;
    if (needsDetails(path, query)) details();
    else if (needsCommon(path)) loadCommon().catch(() => {});
  }, [path, query, lang, mainReady]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path]);
  const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  // Home's title, search and buttons don't need the catalog: they show at once, the shelves wait for it
  const page = !mainReady
    ? (mainError ? <LoadError /> : !seg.length ? <Home /> : <MainSkeleton />)
    : !seg.length ? <Home />
    : seg[0] === 'explorare' ? <Explore query={query} />
    : seg[0] === 'poveste' && seg[1] ? <StoryPage id={seg[1]} />
    : seg[0] === 'inregistrare' && seg[1] ? <VersionPage id={seg[1]} />
    : (seg[0] === 'persoana' || seg[0] === 'autor') && seg[1] ? <PersonPage name={seg.slice(1).join('/')} />
    : seg[0] === 'surse' && !seg[1] ? <SourcesPage />
    : seg[0] === 'sursa' && seg[1] ? <SourcePage id={seg[1]} />
    : seg[0] === 'colectie' && seg[1] ? <CollectionPage id={seg[1]} />
    : seg[0] === 'ale-mele' ? <Mine />
    : seg[0] === 'despre' && !seg[1] ? <AboutPage />
    : <NotFound />;
  return (
    <>
      <a class="skip-link" href="#main">{t.skip}</a>
      <Header path={path} />
      {page}
      <Footer path={path} />
      <Dock />
      <Overlays />
      {mainReady && !ageAsked && <AgeGate />}
    </>
  );
}

// on their own, so opening one doesn't re-render the page under it; they stay right after the Dock (CSS: .dock ~ .night)
function Overlays() {
  const [news, night] = useStore((s) => [s.news, s.player.night]);
  return <>{news && <Changelog onClose={() => set({ news: false })} />}{night && <Night />}</>;
}

function MainSkeleton() {
  const [t] = useT();
  return (
    <main id="main" tabIndex="-1" class="wrap page main-skeleton" aria-busy="true" aria-label={t.loading}>
      <div class="skeleton-hero">
        <span class="sk-title" />
        <span class="sk-sub" />
      </div>
      <div class="shelf grid">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} class="card skeleton-card" aria-hidden="true"><span /><span /><span /></div>)}
      </div>
    </main>
  );
}

function LoadError() {
  const [t] = useT();
  useEffect(() => { document.title = t.catalogError; }, [t.catalogError]);
  return (
    <main id="main" tabIndex="-1" class="wrap page">
      <h1>{t.catalogError}</h1>
      <p class="lead">{t.catalogErrorHint}</p>
      <p><button type="button" class="btn primary" onClick={() => loadMain().catch(() => {})}>{t.retry}</button></p>
    </main>
  );
}

// the long texts load after the page is on screen; a language change fetches the other summaries too
let detailsLang = null;
const details = () => loadDetails(state.lang).then(() => {
  if (!state.details || detailsLang !== state.lang) {
    detailsLang = state.lang;
    set({ details: true });
  }
}, () => {});
globalThis.__CATALOG_URLS__ ||= urls;
loadMain().catch(() => {});
// the code of the page opened from a link downloads alongside the catalog, not after it (the browser keeps one copy
// of a module, so lazy()'s own import() later gets this same download)
const route = location.pathname.split('/')[1];
if (route === 'explorare') import('./pages/Explore.jsx').catch(() => {});
else if (/^(poveste|inregistrare|persoana|autor|surse|sursa|colectie|ale-mele)$/.test(route)) import('./pages/Detail.jsx').catch(() => {});
else if (route === 'despre') import('./pages/AboutPage.jsx').catch(() => {});
render(<App />, document.getElementById('app'));
