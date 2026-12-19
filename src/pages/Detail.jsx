import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  stories, versions, sources, collections, storyById, versionById, sourceById, collectionById, versionsByStory, versionsBySource,
  allVersions, allVersionsByStory, allVersionsBySource, fits, fitsAge, fitsYoutube, storyFits, hiddenCount, hiddenReason, limited,
  storiesByAuthor, authorsOf, collectionOf, versionsByPerson, compareRo, cover, storyCover, portrait, linkUrl, linkLabel, linksOf, partsOf, hasParts,
  duplicateMap, sortVersions, bestVersion, similarStories, splitNames, personInfo, storyLinks, personUrl, rolesIn, loadStoryShard, loadCollectionShards,
} from '../data.js';
import { label, fmtDur, fmtTime } from '../i18n.js';
import { useStore, useT, set, toggleIn, voteBlock, vote } from '../store.js';
import { play, toggle, switchLink, closePlayer, savedOffset, savedPartPos, surprise } from '../player.jsx';
import { Icon, Cover, PlayButton, FavButton, Rating, Traits, VersionCard, StoryCard, Pick } from '../ui.jsx';
import { PAGE_SIZE, cnt, find, stats, colItems, hiddenNote, HiddenGate, ext, PersonLink, Authors, More, setMeta, preconnectOrigin } from './shared.jsx';

// ---------- Story ----------
// worked out just after the page is on screen, so opening a story doesn't wait for it (the shelf comes a frame later)
function useSimilar(storyId, ready, deps) {
  const [sim, setSim] = useState(null);
  useEffect(() => {
    if (!storyId || !ready) return;
    let timer;
    const frame = requestAnimationFrame(() => { timer = setTimeout(() => setSim({ storyId, list: similarStories(storyId, 8) })); });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [storyId, ready, ...deps]);
  return sim?.storyId === storyId ? sim.list : [];
}

export function StoryPage({ id }) {
  const [details, shardRev, maxAge, hideYoutube, ratings, mainReady] = useStore((s) => [s.details, s.shardRev, s.maxAge, s.hideYoutube, s.ratings, s.mainReady]);
  const [t, lang] = useT();
  const story = storyById.get(id);
  const [sort, setSort] = useState('recomandate');
  const [all, setAll] = useState(false); // "Arată oricum": the recordings hidden by Settings too
  useEffect(() => { if (story) loadStoryShard(story.id, lang).catch(() => {}); }, [id, lang]);
  const summary = story?.summary?.[lang] || story?.summary?.ro || story?.summary?.en;
  useEffect(() => { story && setMeta({ title: story.title, description: summary, canonical: `/poveste/${story.id}` }); }, [id, summary, lang]);
  useEffect(() => { setAll(false); }, [id]);
  const ready = details || Boolean(story && (story.summary?.[lang] !== undefined || story.characters || story.themes));
  const best = story ? bestVersion(id, ratings, all) : null;
  useEffect(() => {
    const l = best && linksOf(best, 0)[0];
    if (l) preconnectOrigin(l.type === 'youtube' ? 'https://www.youtube.com' : l.url);
  }, [best?.id]);
  const similar = useSimilar(story?.id, ready, [shardRev, maxAge, hideYoutube, ratings, mainReady]);
  if (!story) return <NotFound />;
  const every = allVersionsByStory.get(id) || [];
  const hidden = all ? 0 : hiddenCount(every);
  if (hidden && hidden === every.length) {
    const reason = hiddenReason(every);
    const tooOld = every.filter((v) => !fitsAge(v));
    const minAge = Math.min(...(tooOld.length ? tooOld : every).map((v) => v.age || 0));
    return <HiddenGate age={minAge} reason={reason} onShow={() => setAll(true)} />;
  }
  const vs = sortVersions(all ? every : versionsByStory.get(id) || [], sort, ratings);
  const dups = duplicateMap(vs);
  const book = storyLinks(story.id);
  const hiddenMsg = hidden > 0 ? (() => {
    const r = hiddenReason(every);
    return r === 'both' ? t.hiddenBySettings(hidden) : r === 'yt' ? t.hiddenByYt(hidden) : t.hiddenByAge(hidden);
  })() : null;
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <section class="detail-hero">
        <Cover src={best ? cover(best, 240) : storyCover(story, 240)} title={story.title} seed={best?.id} eager />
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
  const [pid, plink, pstatus] = useStore((s) => (s.player.id === v.id ? [s.player.id, s.player.link, s.player.status] : [null, null, null]));
  const [t, lang] = useT();
  const who = names(v, t);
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
              const active = pid === v.id && plink === i && pstatus !== 'ended';
              const playing = active && ['playing', 'loading'].includes(pstatus);
              return (
                <button key={i} type="button" class="mirror-btn" aria-pressed={active}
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
  const s = useStore((x) => [x.details, x.shardRev, x.maxAge, x.hideYoutube, x.ratings, x.mainReady, x.pos[id], x.player.id, x.player.part, x.player.link, x.player.status]);
  const [details, shardRev, maxAge, hideYoutube, ratings, mainReady, savedPos, pid, ppart, plink, pstatus] = s;
  const [t, lang] = useT();
  const v = versionById.get(id);
  const [all, setAll] = useState(false);
  const st = v ? storyById.get(v.storyId) : null;
  useEffect(() => { if (st) loadStoryShard(st.id, lang).catch(() => {}); }, [st?.id, lang]);
  const stSum = st?.summary?.[lang] || st?.summary?.ro || st?.summary?.en;
  useEffect(() => { st && setMeta({ title: st.title, description: stSum, canonical: `/inregistrare/${v.id}` }); }, [id, stSum, lang]);
  useEffect(() => { setAll(false); }, [id]);
  const ready = details || Boolean(v && (v.credits || v.estimated || st?.summary?.[lang] !== undefined));
  const curLinks0 = v ? linksOf(v, 0) : [];
  useEffect(() => {
    const l = curLinks0[0];
    if (l) preconnectOrigin(l.type === 'youtube' ? 'https://www.youtube.com' : l.url);
  }, [v?.id]);
  const similar = useSimilar(st?.id, ready, [shardRev, maxAge, hideYoutube, ratings, mainReady]);
  if (!v) return <NotFound />;
  if (!all && !fits(v)) {
    const reason = !fitsAge(v) && !fitsYoutube(v) ? 'both' : !fitsYoutube(v) ? 'yt' : 'age';
    return <HiddenGate age={v.age} reason={reason} onShow={() => setAll(true)} />;
  }
  const story = st;
  const src = sourceById.get(v.sourceId);
  const colOf = collectionOf.get(v.id);
  const items = colOf && colItems(colOf.c).map((x) => x.id);
  if (items && !items.includes(v.id)) items.splice(colOf.c.items.filter((x) => items.includes(x) || x === v.id).indexOf(v.id), 0, v.id);
  const col = colOf && { c: colOf.c, i: items.indexOf(v.id), items };
  const c = v.credits || {};
  const crew = ['director', 'adaptation', 'music', 'songs', 'soundDesign', 'narrator'].filter((k) => c[k]?.length);
  const est = (k) => v.estimated?.includes(k) && <abbr class="est" title={t.estimated}>≈</abbr>;
  const ps = partsOf(v);
  const multi = ps.length > 1;
  const sp = savedPartPos(v, savedPos);
  const canResume = multi
    ? (sp.part > 0 || sp.offset > 10) && sp.totalOffset < v.duration - 20
    : sp.offset > 10 && sp.offset < v.duration - 20;
  const person = (n) => <PersonLink name={n} />;
  const others = (versionsByStory.get(story.id) || []).filter((x) => x.id !== v.id);
  const curPart = multi ? (pid === v.id ? ppart : sp.part) : 0;
  const curLinks = linksOf(v, curPart);
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <section class="detail-hero">
        <Cover src={cover(v, 240)} title={story.title} seed={v.id} eager />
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
              const active = pid === v.id && ppart === i && !['ended', 'error'].includes(pstatus);
              const playing = active && ['playing', 'loading'].includes(pstatus);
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
                        const mActive = active && plink === li;
                        const mPlaying = mActive && ['playing', 'loading'].includes(pstatus);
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
              if (l.type === 'link') return <li key={i} class="link-row"><a class="mirror-btn" href={linkUrl(l)} target="_blank" rel="noopener"><span>{lbl}</span><Icon n="ext" size={16} /></a></li>;
              const active = pid === v.id && ppart === curPart && plink === i && !['ended', 'error'].includes(pstatus);
              const playing = active && ['playing', 'loading'].includes(pstatus);
              return (
                <li key={i} class="link-row">
                  <button type="button" class="mirror-btn" aria-pressed={active}
                    onClick={() => (active ? toggle() : pid === v.id && ppart === curPart && !['ended', 'error'].includes(pstatus) ? switchLink(i) : play(v.id, undefined, i))}>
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
            {crew.length > 0 && (
              <dl class="facts">
                {crew.map((k) => <><dt>{t.credits[k]}</dt><dd>{(Array.isArray(c[k]) ? c[k] : splitNames(c[k])).map((n, i) => <>{i ? ', ' : ''}{person(n)}</>)}</dd></>)}
              </dl>
            )}
            {c.cast?.length > 0 && <ul class="cast">{c.cast.map((x) => <li key={x.name + (x.role || '')}>{x.role && <span class="muted">{x.role}</span>}{person(x.name)}</li>)}</ul>}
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
  const [ratingsOk, myVote] = useStore((s) => [s.ratingsOk, s.votes[id]]);
  const [t] = useT();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (ratingsOk === false) return <p class="rate muted small">{t.votesOff}</p>;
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
        <span class="label">{myVote && Date.now() - myVote.at < 864e5 ? t.yourVote(myVote.stars) : t.rate}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" disabled={busy} aria-label={t.starA(n)} class={myVote && n <= myVote.stars ? 'on' : ''} onClick={() => doVote(n)}><Icon n="star" size={26} /></button>
        ))}
      </div>
      {msg && <p class="small" role="status">{msg}</p>}
    </div>
  );
}

// ---------- Sources ----------
export function SourcesPage() {
  useStore((s) => [s.maxAge, s.hideYoutube, s.mainReady]);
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
            <li key={src.id} class="src-card">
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

function photoSource(p) {
  if (p.source) return p.source;
  if (/wikimedia\.org/.test(p.page)) return 'Wikimedia Commons';
  if (/flickr\.com/.test(p.page)) return 'Flickr';
  if (/culturalia\.ro/.test(p.page)) return 'Culturalia';
  if (/archive\.org/.test(p.page)) return 'Internet Archive';
  try { return new URL(p.page).hostname.replace(/^www\./, ''); } catch { return p.page; }
}
const photoLicense = (lic, t) => (/^public domain$/i.test(lic) ? t.publicDomain : /^attribution$/i.test(lic) ? t.attribution : lic);

export function PersonPage({ name }) {
  const [commonReady, shardRev, maxAge, hideYoutube, mainReady] = useStore((s) => [s.commonReady, s.shardRev, s.maxAge, s.hideYoutube, s.mainReady]);
  const [t, lang] = useT();
  const written = storiesByAuthor.get(name) || [];
  const performedAll = useMemo(() => (versionsByPerson.get(name) || []).filter((v) => rolesIn(v, name).length), [name, commonReady, shardRev, mainReady]);
  const performed = performedAll.filter(fits);
  const [limit, setLimit] = useState({ s: PAGE_SIZE, v: PAGE_SIZE });
  useEffect(() => { name && setMeta({ title: name, canonical: personUrl(name) }); setLimit({ s: PAGE_SIZE, v: PAGE_SIZE }); }, [name, lang]);
  const ready = commonReady;
  const everyVs = useMemo(() => {
    const writtenVs = written.flatMap((st) => allVersionsByStory.get(st.id) || []);
    return [...new Set([...writtenVs, ...performedAll])];
  }, [name, performedAll, maxAge, hideYoutube, mainReady]);
  if (ready && !everyVs.length && !written.length) return <NotFound />;
  const w = personInfo(name);
  const sorted = [...written].sort((a, b) => (a.year || 9999) - (b.year || 9999) || compareRo(a.title, b.title));
  const allVs = [...new Set([...sorted.flatMap((st) => versionsByStory.get(st.id) || []), ...performed])];
  const roles = [...new Set([...(written.length ? ['author'] : []), ...performed.flatMap((v) => rolesIn(v, name))])];
  return (
    <main id="main" tabindex="-1" class="wrap page">
      <header class={'page-head' + (w?.photo ? ' person-head' : '')}>
        {w?.photo && <img key={w.photo.src} class="person-photo" src={portrait(w.photo.src, 160)} alt="" width="160" height="160" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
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
          <div class="shelf grid">{[0, 1, 2, 3].map((i) => <div key={i} class="card skeleton-card" aria-hidden="true"><span /><span /><span /></div>)}</div>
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
  const [maxAge, hideYoutube, ratings, mainReady] = useStore((s) => [s.maxAge, s.hideYoutube, s.ratings, s.mainReady]);
  const [t, lang] = useT();
  const src = sourceById.get(id);
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => { src && setMeta({ title: src.name, description: src.description[lang] || src.description.ro, canonical: `/sursa/${src.id}` }); setLimit(PAGE_SIZE); }, [id, lang]);
  // sorted once, not again on every "Show more"
  const vs = useMemo(() => sortVersions(versionsBySource.get(id) || [], 'titlu'), [id, maxAge, hideYoutube, ratings, mainReady]);
  if (!src) return <NotFound />;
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
          <ul class="col-list">{cols.map((c) => <li key={c.id}><a href={`/colectie/${c.id}`}><Icon n="disc" size={18} /><strong>{c.title}</strong>{c.code && <span class="muted">{c.code}</span>}</a></li>)}</ul>
        </section>
      )}
      <section class="shelf-section" aria-labelledby="recs">
        <div class="shelf-head"><h2 id="recs">{t.recordings} {cnt(vs.length)}</h2></div>
        <div class="shelf grid">{shown.map((v) => <VersionCard key={v.id} v={v} />)}</div>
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
  useStore((s) => [s.details, s.shardRev, s.maxAge, s.hideYoutube, s.ratings, s.mainReady]);
  const [t, lang] = useT();
  const c = collectionById.get(id);
  useEffect(() => { c && loadCollectionShards(c.id, lang).catch(() => {}); }, [id, lang]);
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
        <ol class="compare">{colItems(c).map((v) => <li key={v.id}><VersionRow v={v} /></li>)}</ol>
      </section>
    </main>
  );
}

// ---------- Mine ----------
export function Mine() {
  const [favStories, favVersions, favPeople, favSources, favCols, history, pos] = useStore((s) => [
    s.favStories, s.favVersions, s.favPeople, s.favSources, s.favCols, s.history, s.pos, s.commonReady, s.maxAge, s.hideYoutube, s.mainReady,
  ]);
  const [t, lang] = useT();
  useEffect(() => setMeta({ title: t.mine, canonical: '/ale-mele' }), [lang]);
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
    card: <VersionCard v={v} progress={progress ? Math.min(1, savedOffset(v, pos[v.id]) / v.duration) : null} />,
  }));
  const saved = [
    ...favStories.map((id) => storyById.get(id)).filter((x) => x && storyFits(x)).map((x) => ({ key: x.id, title: x.title, remove: () => toggleIn('favStories', x.id), card: <StoryCard s={x} /> })),
    ...rec(favVersions, (id) => toggleIn('favVersions', id)),
  ];
  const hist = rec(history.map((h) => h.id), (id) => set({ history: history.filter((h) => h.id !== id) }), true);
  const favLists = { favPeople, favSources, favCols };
  const rows = (id, heading, key, item) => {
    const items = favLists[key].map(item).filter(Boolean);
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
  const withPerson = (n) => {
    const writtenVs = (storiesByAuthor.get(n) || []).flatMap((st) => versionsByStory.get(st.id) || []);
    const creditVs = (versionsByPerson.get(n) || []).filter(fits);
    return [...new Set([...writtenVs, ...creditVs])];
  };
  const pool = [...new Set([
    ...favVersions.map((id) => versionById.get(id)).filter((v) => v && fits(v)),
    ...favStories.flatMap((id) => versionsByStory.get(id) || []),
    ...favPeople.flatMap(withPerson),
    ...favSources.flatMap((id) => versionsBySource.get(id) || []),
    ...favCols.flatMap((id) => { const c = collectionById.get(id); return c ? colItems(c) : []; }),
  ].filter(Boolean))];
  const none = !saved.length && !hist.length && !favPeople.length && !favSources.length && !favCols.length;
  const hiddenStoryObjs = limited() ? favStories.map((id) => storyById.get(id)).filter((st) => st && !storyFits(st)) : [];
  const hiddenVerIds = limited() ? [...new Set([...favVersions, ...history.map((h) => h.id)].filter((id) => versionById.get(id) && !fits(versionById.get(id))))] : [];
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
