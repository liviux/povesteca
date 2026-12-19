import { versionById, authorsOf, fits, hiddenCount, hiddenReason, limited, portrait, personInfo, personUrl, compareRo } from '../data.js';
import { useT, state, navigate } from '../store.js';
import { Icon } from '../ui.jsx';

const BASE_URL = 'https://povesteca.top';
const DEFAULT_DESC = 'Povești audio de calitate pentru copii, în limba română: teatru radiofonic și alte povești jucate de actori, cu regie, muzică sau efecte sonore.';

export function setMeta({ title: txt, description, canonical } = {}) {
  document.title = txt ? `${txt} · Povesteca` : 'Povesteca · povești audio pentru copii';
  const desc = (description || DEFAULT_DESC).slice(0, 160);
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
  const link = document.querySelector('link[rel="canonical"]');
  if (link) link.setAttribute('href', BASE_URL + (canonical ?? location.pathname));
}

const preconnected = new Set();
export function preconnectOrigin(url) {
  if (!url || typeof document === 'undefined') return;
  try {
    const o = new URL(url).origin;
    if (preconnected.has(o)) return;
    preconnected.add(o);
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = o;
    // <audio>, <img> and the YouTube frame don't use CORS; only hls.js streams do
    if (/\.m3u8(\?|$)/i.test(url)) link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  } catch {}
}

export function Shelf({ id, heading, more, children, action }) {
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

export function SearchForm({ value, onInput, inputRef }) {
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

export const PAGE_SIZE = 24;
export const cnt = (n) => <span class="muted">({n})</span>;
export const find = (k, v) => `/explorare?${k}=${encodeURIComponent(v)}`;
export const stats = (...parts) => parts.filter(Boolean).map((x) => x.replace(/ /g, '\u00a0')).join(' · ');
export const countBy = (list, keys) => { const m = new Map(); for (const x of list) for (const k of keys(x)) m.set(k, (m.get(k) || 0) + 1); return m; };
export const byName = compareRo;
export const colItems = (c) => c.items.map((id) => versionById.get(id)).filter((v) => v && fits(v));

export const hiddenNote = (input, t) => {
  if (!limited()) return null;
  const n = Array.isArray(input) ? hiddenCount(input) : input?.count || 0;
  if (!n) return null;
  const reason = Array.isArray(input) ? hiddenReason(input) : input?.reason || 'age';
  const msg = reason === 'both' ? t.hiddenBySettings(n) : reason === 'yt' ? t.hiddenByYt(n) : t.hiddenByAge(n);
  return <small class="muted hidden-note"> ({msg})</small>;
};

export function HiddenGate({ age, reason, onShow }) {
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

export const ext = (href, txt, cls = 'btn ghost') => href && <a class={cls} href={href} target="_blank" rel="noopener">{txt}<Icon n="ext" size={14} /></a>;

export function PersonLink({ name }) {
  const photo = personInfo(name)?.photo;
  return <a class="person-link" href={personUrl(name)}>{photo && <img key={photo.src} class="avatar" src={portrait(photo.src, 32)} alt="" width="32" height="32" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}{name}</a>;
}

export const Authors = ({ s }) => authorsOf(s).map((a, i) => <>{i ? ', ' : ''}<PersonLink name={a} /></>);

export function More({ total, shown, onMore }) {
  const [t] = useT();
  return total > shown && <p class="results-more"><button type="button" class="btn ghost" onClick={onMore}>{t.showMore(total - shown)}</button></p>;
}
