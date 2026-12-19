import test from 'node:test';
import assert from 'node:assert/strict';
import { packMain } from '../src/catalog-codec.js';
import { shardOf } from '../src/catalog-logic.js';

const sampleRaw = {
  stories: [
    { id: 's1', title: 'Capra cu trei iezi', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', year: 1875 },
    { id: 's2', title: 'Povestea lui Harap-Alb', author: 'Ion Creangă', genre: 'basm', origin: 'romanian', year: 1877 },
    { id: 's3', title: 'Războiul lumilor', author: 'H. G. Wells', genre: 'roman', origin: 'british', year: 1898 },
  ],
  versions: [
    {
      id: 'v1', storyId: 's1', title: 'Capra (Electrecord)', sourceId: 'src1', duration: 600,
      kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta',
      moods: ['linistitoare'], age: 4, quality: 5, year: 1965, addedAt: '2026-11-22', castCount: 4,
      cover: 'https://eteatru.ro/pic.jpg',
      links: [
        { type: 'audio', url: 'https://eteatru.ro/capra.mp3', page: 'https://eteatru.ro/spectacole/capra', via: 'eTeatru' },
        { type: 'youtube', id: 'aaaaaaaaaaa', via: 'Canal' },
      ],
    },
    {
      id: 'v1-yt', storyId: 's1', title: 'Capra YT', sourceId: 'src2', duration: 590,
      kind: 'narata', voices: 'narator', sfx: 'fara', music: 'fara',
      moods: ['amuzanta'], age: 4, quality: 3, addedAt: '2026-11-23', castCount: 0,
      cover: false,
      links: [{ type: 'youtube', id: 'bbbbbbbbbbb' }],
    },
    {
      id: 'v2', storyId: 's2', title: 'Harap-Alb', sourceId: 'src1', duration: 1500,
      kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta',
      moods: ['aventuroasa'], age: 6, quality: 5, addedAt: '2026-11-24', castCount: 8,
      links: [
        { type: 'archive', id: 'disc-harap', file: 'harap.mp3' },
        { type: 'archive', id: 'disc-harap-2', file: 'harap2.mp3' },
      ],
    },
    {
      id: 'v3', storyId: 's3', title: 'Războiul lumilor', sourceId: 'src1', duration: 3600,
      kind: 'teatru-radiofonic', voices: 'distributie', sfx: 'bogate', music: 'importanta',
      moods: ['intensa'], age: 12, quality: 5, addedAt: '2026-12-13', castCount: 10,
      links: [{ type: 'audio', url: 'https://example.com/wells.mp3' }],
    },
  ],
  sources: [
    { id: 'src1', name: 'Electrecord', type: 'audio', url: 'https://eteatru.ro', description: { ro: 'Ro', en: 'En' } },
    { id: 'src2', name: 'YouTube', type: 'youtube', url: 'https://youtube.com', description: { ro: 'YT', en: 'YT' } },
  ],
  collections: [
    { id: 'col1', title: 'Disc 1', type: 'disc', sourceId: 'src1', items: ['v1', 'v2'] },
  ],
};

const commonFixture = {
  stories: {
    s1: { themes: ['animale', 'familie'], characters: ['Capra', 'Lupul'] },
    s2: { themes: ['animale', 'curaj'], characters: ['Harap-Alb'] },
    s3: { themes: ['aventura', 'stiinta'], characters: ['Marțienii'] },
  },
  versions: {
    v1: { estimated: ['moods'], credits: { director: 'Ion Vova', narrator: ['Mariana Mihuț'], cast: [{ role: 'Capra', name: 'Silvia Chicoș' }] } },
    'v1-yt': { estimated: ['age'], credits: { narrator: ['Cineva'] } },
    v2: { estimated: [], credits: { director: 'Ion Vova; Alt Regizor', cast: [{ role: 'Spânul', name: 'Marin Moraru' }] } },
    v3: { estimated: [], credits: { director: 'Dan Puican' } },
  },
  wiki: {
    people: { 'Ion Creangă': { wikipedia: 'https://ro.wikipedia.org/wiki/Ion_Creang%C4%83', photo: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Pic.jpg/200px-Pic.jpg', page: 'https://commons.wikimedia.org/wiki/File:Pic.jpg', license: 'Public domain' } } },
    stories: { s1: { wikipedia: 'https://ro.wikipedia.org/wiki/Capra_cu_trei_iezi' } },
  },
};

const browseFixture = {
  filters: { authors: ['H. G. Wells', 'Ion Creangă'], characters: ['Capra'], crew: ['Ion Vova'], origins: ['british', 'romanian'], themes: ['animale', 'aventura'], storiesWithChar: { Capra: 1 }, storiesWithTheme: { animale: 2 }, storiesFrom: { romanian: 2 }, recsWith: { 'Ion Vova': 2 } },
};

const roFixture = { stories: { s1: { summary: { ro: 'O capră pleacă după mâncare.' } }, s2: { summary: { ro: 'Fiu de crai.' } }, s3: { summary: { ro: 'Invazie.' } } } };
const enFixture = { stories: { s1: { summary: { en: 'A goat goes out for food.' } }, s2: { summary: { en: 'King son.' } }, s3: { summary: { en: 'Invasion.' } } } };

test('data.js handles load errors, retries, hydration, Settings toggles, details/search, covers, and links', async () => {
  const origFetch = globalThis.fetch;
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  globalThis.__CATALOG_URLS__ = {
    main: '/mock/main.json',
    common: '/mock/common.json',
    browse: '/mock/browse.json',
    ro: '/mock/ro.json',
    en: '/mock/en.json',
  };

  try {
    const data = await import('../src/data.js');
    const store = await import('../src/store.js');

    // Initial loadMain failure sets loadError and mainError, and allows retry
    globalThis.fetch = async () => ({ ok: false, status: 503 });
    await assert.rejects(() => data.loadMain(), /catalog 503/);
    assert.ok(data.loadError);
    assert.equal(store.state.mainError, true);

    // Retry loadMain succeeds via __MAIN_FETCH__ and hydrates packed main
    // the build leaves the links' pages out of the first file; they come back with the story's details
    const packedMain = packMain({ ...sampleRaw, versions: sampleRaw.versions.map((v) => (v.id === 'v1' ? { ...v, links: v.links.map(({ page, ...l }) => l) } : v)) });
    const s1ShardUrl = `/mock/shard/ro-${shardOf('s1')}.json`;
    globalThis.__CATALOG_URLS__.shardBase = '/mock/shard/';
    globalThis.fetch = async (url) => {
      if (url === '/mock/main.json') return { ok: true, json: async () => packedMain };
      if (url === '/mock/common.json') return { ok: true, json: async () => commonFixture };
      if (url === '/mock/browse.json') return { ok: true, json: async () => browseFixture };
      if (url === '/mock/ro.json') return { ok: true, json: async () => roFixture };
      if (url === '/mock/en.json') return { ok: true, json: async () => enFixture };
      if (url === s1ShardUrl) {
        return {
          ok: true,
          json: async () => ({
            stories: { s1: { characters: ['Capra'], themes: ['animale'], summary: { ro: 'O capră pleacă.' } } },
            versions: { v1: { ...commonFixture.versions.v1, pages: ['https://eteatru.ro/spectacole/capra', null] } },
            wiki: { stories: commonFixture.wiki.stories, people: commonFixture.wiki.people },
          }),
        };
      }
      return { ok: false, status: 404 };
    };
    globalThis.__MAIN_FETCH__ = Promise.resolve({ ok: true, json: async () => packedMain });

    await data.loadMain();
    assert.equal(data.loadError, null);
    assert.equal(store.state.mainReady, true);
    assert.equal(data.allStories.length, 3);
    assert.equal(data.allVersions.length, 4);
    assert.equal(data.sources.length, 2);
    assert.equal(data.collections.length, 1);

    // Second call resolves immediately via mainReady guard
    await data.loadMain();

    // Story shard failure + retry recovery + collection shards
    const origFetchSaved = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: false, status: 503 });
    await assert.rejects(() => data.loadStoryShard('s1', 'ro'));
    globalThis.fetch = origFetchSaved;
    assert.equal(data.versionById.get('v1').links[0].page, undefined);
    await data.loadStoryShard('s1', 'ro');
    assert.ok(store.state.shardRev >= 1);
    assert.equal(data.versionById.get('v1').links[0].page, 'https://eteatru.ro/spectacole/capra');
    assert.equal(data.versionById.get('v1').links[1].page, undefined);
    assert.equal(data.versionById.get('v1').pages, undefined);
    assert.ok(data.versionsByPerson.get('Ion Vova')?.some((v) => v.id === 'v1'));
    await data.loadStoryShard('s1', 'ro'); // cached shard fast path
    await data.loadCollectionShards('missing-col', 'ro');

    // loadBrowse error + retry recovery
    globalThis.fetch = async () => ({ ok: false, status: 500 });
    await assert.rejects(() => data.loadBrowse());
    globalThis.fetch = origFetchSaved;
    await data.loadBrowse();
    assert.equal(data.catalogFilters.themes.length, 2);
    assert.equal(store.state.filtersReady, true);

    // loadCommon: credits and photos only (no summaries, no search index), retried after a failure
    globalThis.fetch = async () => ({ ok: false, status: 502 });
    await assert.rejects(() => data.loadCommon());
    const asked = [];
    globalThis.fetch = (url) => { asked.push(url); return origFetchSaved(url); };
    await data.loadCommon();
    await data.loadCommon(); // cached
    assert.deepEqual(asked, ['/mock/common.json']);
    assert.equal(store.state.commonReady, true);
    assert.equal(store.state.searchReady, false);

    // loadDetails failure + retry recovery (ro & en) + incremental search indexing
    globalThis.fetch = async () => ({ ok: false, status: 502 });
    await assert.rejects(() => data.loadDetails('ro'));
    globalThis.fetch = origFetchSaved;
    await data.loadDetails('ro');
    await data.loadDetails('en');
    // Wait for incremental searchIndexer setTimeout steps to complete
    for (let i = 0; i < 30 && !store.state.searchReady; i++) {
      await new Promise((r) => setTimeout(r, 15));
    }
    assert.equal(store.state.searchReady, true);
    assert.ok(data.search('mancare')?.has('v1'));
    assert.ok(data.search('invasion')?.has('v3'));
    assert.ok((await data.searchAsync('mancare'))?.has('v1'));
    // After full details loaded, loadStoryShard & loadCollectionShards short-circuit cleanly
    await data.loadStoryShard('s2', 'ro');
    await data.loadCollectionShards('col1', 'en');
    delete globalThis.__CATALOG_URLS__.shardBase;

    // Exercise Worker path + onerror fallback in prepareSearch & searchAsync
    const origWorker = globalThis.Worker;
    let lastWorker = null;
    globalThis.Worker = class MockWorker {
      constructor() { lastWorker = this; }
      postMessage(msg) {
        if (msg.type === 'build') setTimeout(() => this.onmessage?.({ data: { type: 'ready', seq: msg.seq } }), 2);
        else if (msg.type === 'search') {
          const entries = msg.q === 'mancare' ? [['v1', 10]] : null;
          setTimeout(() => this.onmessage?.({ data: { type: 'result', reqId: msg.reqId, entries } }), 2);
        }
      }
      terminate() {}
    };
    data.prepareSearch();
    for (let i = 0; i < 20 && !store.state.searchReady; i++) await new Promise((r) => setTimeout(r, 5));
    assert.equal(store.state.searchReady, true);
    assert.ok((await data.searchAsync('mancare'))?.has('v1'));
    assert.equal(await data.searchAsync('si cu de'), null);
    // Trigger onerror fallback -> rebuilds incrementally on main thread
    lastWorker.onerror();
    for (let i = 0; i < 20 && !store.state.searchReady; i++) await new Promise((r) => setTimeout(r, 5));
    globalThis.Worker = origWorker;

    // Settings filters: maxAge & hideYoutube
    data.setMaxAge(6);
    assert.equal(data.limited(), true);
    assert.equal(data.limitedAge(), true);
    assert.equal(data.fitsAge(data.versionById.get('v3')), false);
    assert.equal(data.hiddenCount(data.allVersions), 1);
    assert.equal(data.hiddenReason(data.allVersions), 'age');

    data.setHideYoutube(true);
    assert.equal(data.fitsYoutube(data.versionById.get('v1-yt')), false);
    assert.equal(data.fitsYoutube(data.versionById.get('v1')), true);
    assert.equal(data.linksOf(data.versionById.get('v1')).length, 1);
    assert.equal(data.hiddenReason(data.allVersions), 'both');
    assert.equal(data.hiddenReason([data.versionById.get('v1-yt')]), 'yt');
    assert.equal(data.hiddenReason([]), null);

    data.setMaxAge(14);
    data.setHideYoutube(false);
    assert.equal(data.limited(), false);

    // Covers, portrait, URLs, labels, people, rolesIn, bestVersion, sortVersions, similarStories, duplicateMap
    assert.match(data.resized('https://eteatru.ro/pic.jpg', 180), /^https:\/\/wsrv\.nl\//);
    assert.equal(data.resized('https://example.com/pic.jpg', 180), 'https://example.com/pic.jpg');
    assert.equal(data.resized('not-a-url'), 'not-a-url');
    assert.match(data.portrait('https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Pic.jpg/200px-Pic.jpg', 160), /\/330px-/);
    assert.match(data.portrait('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/Pic.jpg/330px-Pic.jpg', 32), /\/120px-/);
    assert.equal(data.portrait('https://other.example/a.jpg', 160), 'https://other.example/a.jpg');

    assert.equal(data.cover(data.versionById.get('v1-yt')), null);
    assert.match(data.cover(data.versionById.get('v1')), /^https:\/\/wsrv\.nl\//);
    assert.equal(data.cover(data.versionById.get('v2')), 'https://archive.org/services/img/disc-harap');
    assert.equal(data.cover(data.versionById.get('v3')), null);
    assert.ok(data.storyCover(data.storyById.get('s1')));

    assert.equal(data.linkUrl({ type: 'archive', id: 'a1' }), 'https://archive.org/details/a1');
    assert.equal(data.linkUrl({ type: 'youtube', id: 'abc' }), 'https://www.youtube.com/watch?v=abc');
    assert.equal(data.linkUrl({ type: 'audio', url: 'https://x/a.mp3', page: 'https://x/p' }), 'https://x/p');
    assert.equal(data.linkUrl({ type: 'link', url: 'https://x' }), 'https://x');
    assert.equal(data.audioUrl({ type: 'archive', id: 'a1', file: 'f 1.mp3' }), 'https://archive.org/download/a1/f%201.mp3');

    const dupLinks = [
      { type: 'archive', id: 'x1', file: 'a.mp3' },
      { type: 'archive', id: 'x2', file: 'b.mp3' },
    ];
    assert.equal(data.linkLabel(dupLinks[0], null, dupLinks), 'Internet Archive 1');
    assert.equal(data.linkLabel(dupLinks[1], null, dupLinks), 'Internet Archive 2');
    assert.equal(data.linkLabel(null), '');

    assert.ok(data.personInfo('Ion Creangă')?.photo);
    assert.ok(data.storyLinks('s1')?.wikipedia);
    assert.equal(data.personUrl('Ion Creangă'), '/persoana/Ion%20Creang%C4%83');
    assert.deepEqual(data.rolesIn(data.versionById.get('v1'), 'Ion Vova'), ['director']);
    assert.deepEqual(data.rolesIn(data.versionById.get('v1'), 'Mariana Mihuț'), ['narrator']);
    assert.deepEqual(data.rolesIn(data.versionById.get('v1'), 'Silvia Chicoș'), ['cast']);
    assert.ok(data.people(data.versionById.get('v1')).includes('Ion Vova'));

    assert.equal(data.bestVersion('s1').id, 'v1');
    assert.equal(data.sortVersions(data.versions, 'scurte')[0].id, 'v1-yt');
    assert.equal(data.similarStories('s1', 4)[0].id, 's2');
    assert.ok(data.duplicateMap([data.versionById.get('v1'), data.versionById.get('v1-yt')]) instanceof Map);
    assert.equal(data.shuffle([1, 2, 3]).length, 3);
  } finally {
    globalThis.fetch = origFetch;
  }
});
