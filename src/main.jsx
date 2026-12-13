import { render } from 'preact';
import urls from 'virtual:catalog-urls';
import { inject } from '@vercel/analytics';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useRoute, useStore, useT, set, setPlayer, loadRatings, state } from './store.js';
import { Home, Explore, StoryPage, VersionPage, PersonPage, SourcesPage, SourcePage, CollectionPage, Mine, AboutPage, NotFound } from './pages.jsx';
import { Dock, Night, surprise } from './player.jsx';
import { Icon } from './ui.jsx';
import { Changelog } from './changelog.jsx';
import { REPO, loadMain, loadDetails, setMaxAge, setHideYoutube, fitsYoutube, stories, versions, allStories, allVersions, allVersionsByStory } from './data.js';
import { version } from '../package.json';
import './styles.css';

// Anonymous, cookieless traffic counts; Vercel's script also counts in-app page changes.
inject();

// in pairs, each pair built on one design guide (loaded on demand from src/themes/)
const THEMES = ['clasic', 'plastilina', 'caiet', 'galerie', 'afis', 'harta', 'cosmos', 'jeleu', 'vinil', 'hartie', 'abtibild', 'ie', 'umbre', 'radio'];
// a theme saved before it was retired (Băieți, Fete) falls back to the classic one
if (!THEMES.includes(state.theme)) state.theme = 'clasic';
const THEME_CSS = {
  plastilina: () => import('./themes/plastilina.css'),
  caiet: () => import('./themes/caiet.css'),
  galerie: () => import('./themes/galerie.css'),
  afis: () => import('./themes/afis.css'),
  harta: () => import('./themes/harta.css'),
  cosmos: () => import('./themes/cosmos.css'),
  jeleu: () => import('./themes/jeleu.css'),
  vinil: () => import('./themes/vinil.css'),
  hartie: () => import('./themes/hartie.css'),
  abtibild: () => import('./themes/abtibild.css'),
  ie: () => import('./themes/ie.css'),
  umbre: () => import('./themes/umbre.css'),
  radio: () => import('./themes/radio.css'),
};
const loadedThemes = new Set(['clasic']);
function loadThemeCss(theme) {
  if (loadedThemes.has(theme) || !THEME_CSS[theme]) return Promise.resolve();
  return THEME_CSS[theme]().then(() => { loadedThemes.add(theme); }, (e) => console.warn('theme css:', e));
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

// pages with credits, photos, summaries or the search index; the rest render from the main catalog alone
const needsDetails = (path, query) =>
  /^\/(poveste|inregistrare|persoana|autor|ale-mele|colectie)(\/|$)/.test(path) ||
  /^\/explorare(\/|$)/.test(path) || /[?&]q=./.test(query);

const MAX_AGE = 14;
const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

// Settings: language, the oldest age to show, theme. Kept in the browser like the rest.
function Settings() {
  const s = useStore();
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
    s.maxAge < MAX_AGE && t.maxAgeOn(s.maxAge),
    s.hideYoutube && t.hideYoutubeOn,
  ].filter(Boolean);
  const label = activeNotes.length ? `${t.settings} · ${activeNotes.join(' · ')}` : t.settings;
  const ageHidV = s.mainReady ? allVersions.filter((v) => v.age > s.maxAge).length : 0;
  const ageHidS = s.mainReady ? allStories.filter((st) => !(allVersionsByStory.get(st.id) || []).some((v) => (v.age || 0) <= s.maxAge)).length : 0;
  const ytHidV = s.mainReady ? allVersions.filter((v) => !fitsYoutube(v)).length : 0;
  const ytHidS = s.mainReady ? allStories.filter((st) => !(allVersionsByStory.get(st.id) || []).some(fitsYoutube)).length : 0;
  return (
    <div class="theme-menu">
      <button type="button" class="icon-btn" aria-expanded={open} aria-haspopup="true" aria-label={label} title={label} onClick={() => setOpen(!open)}>
        <span class="gear">
          <Icon n="gear" />
          {(s.maxAge < MAX_AGE || s.hideYoutube) && (
            <b class={'age-badge' + (s.maxAge === MAX_AGE ? ' yt-dot' : s.hideYoutube ? ' yt-on' : '')} aria-hidden="true">
              {s.maxAge < MAX_AGE ? s.maxAge : ''}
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
                <button type="button" class="chip" lang={k} aria-pressed={s.lang === k} onClick={() => set({ lang: k })}>{txt}</button>
              ))}
            </div>
          </div>
          <div class="set-group" role="group" aria-labelledby="set-age"><p class="set-label" id="set-age">{t.maxAge}</p>
            <p class="set-hint" id="age-hint" aria-live="polite">{ageHidV > 0 ? t.maxAgeHides(t.nStories(ageHidS), t.nRec(ageHidV)) : t.maxAgeHint}</p>
            <div class="chips age-chips" aria-describedby="age-hint">
              {AGES.map((n) => (
                <button type="button" class="chip" aria-pressed={s.maxAge === n} aria-label={t.ageOpt(n)} onClick={() => setMaxAge(n)}>{n}</button>
              ))}
            </div>
          </div>
          <div class="set-group">
            <div class="set-row">
              <div class="set-row-text">
                <p class="set-label" id="set-yt">{t.hideYoutube}</p>
                <p class="set-hint" id="yt-hint" aria-live="polite">
                  {s.hideYoutube && ytHidV > 0 ? t.hideYoutubeHides(t.nStories(ytHidS), t.nRec(ytHidV)) : t.hideYoutubeHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                class="set-switch"
                aria-checked={s.hideYoutube}
                aria-labelledby="set-yt"
                aria-describedby="yt-hint"
                onClick={() => setHideYoutube(!s.hideYoutube)}
              >
                <span class="switch-track"><span class="switch-thumb" /></span>
              </button>
            </div>
          </div>
          <div class="set-group" role="group" aria-labelledby="set-theme"><p class="set-label" id="set-theme">{t.theme}</p>
            <div class="swatches">
              {THEMES.map((x) => (
                <button type="button" class={'swatch sw-' + x} aria-pressed={s.theme === x} onClick={() => set({ theme: x })}>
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
    if (ref.current && !ref.current.open) ref.current.showModal();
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
  const s = useStore();
  const [t] = useT();
  useEffect(() => { loadRatings(); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.lang = s.lang;
    loadThemeCss(s.theme);
    runFx(s.theme);
  }, [s.theme, s.lang]);
  const [path, query = ''] = url.split('?');
  // the summaries, photos and "≈" marks right after the first page; tried again on the next page if they failed.
  // Only pages that show them ask for them; the others don't pay for the download or the search index.
  useEffect(() => { if (s.mainReady && needsDetails(path, query)) details(); }, [path, query, s.lang, s.mainReady]);
  // after moving to another page, put keyboard and screen reader focus at its start
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path]);
  const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  const page = !s.mainReady
    ? (s.mainError ? <LoadError /> : <MainSkeleton />)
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
      {s.news && <Changelog onClose={() => set({ news: false })} />}
      {s.player.night && <Night />}
      {s.mainReady && !s.ageAsked && <AgeGate />}
    </>
  );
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
render(<App />, document.getElementById('app'));
