import { useEffect } from 'preact/hooks';
import { allStories, allVersions, sources, REPO } from '../data.js';
import { useStore, useT, set } from '../store.js';
import { Icon } from '../ui.jsx';
import { stats, setMeta } from './shared.jsx';

export function AboutPage() {
  useStore((s) => s.mainReady);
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
