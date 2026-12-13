import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packMain, unpackMain } from '../src/catalog-codec.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../catalog/${n}.json`, import.meta.url), 'utf8'));
const REMOVE = {
  stories: ['summary', 'characters', 'themes', 'age', 'addedAt'],
  versions: ['estimated', 'credits', 'disc', 'audioVerified'],
};
const pick = (x, keys, keep) => Object.fromEntries(Object.entries(x).filter(([k]) => keys.includes(k) === keep));

test('packMain / unpackMain round-trips the full catalog losslessly and shrinks payload > 40%', () => {
  const main = {
    stories: load('stories').map((x) => pick(x, REMOVE.stories, false)),
    versions: load('versions').map((x) => ({ ...pick(x, REMOVE.versions, false), castCount: x.credits?.cast?.length || 0 })),
    sources: load('sources'),
    collections: load('collections'),
  };

  const rawJson = JSON.stringify(main);
  const packed = packMain(main);
  const packedJson = JSON.stringify(packed);
  const unpacked = unpackMain(JSON.parse(packedJson));

  assert.equal(packed.v, 2);
  assert.ok(packedJson.length < rawJson.length * 0.6, `expected >40% shrink, got ${packedJson.length} vs ${rawJson.length}`);
  assert.deepEqual(unpacked, main);
});

test('unpackMain returns v1 / unpacked input unchanged', () => {
  const plain = { stories: [{ id: 'a' }], versions: [], sources: [], collections: [] };
  assert.equal(unpackMain(plain), plain);
  assert.equal(unpackMain(null), null);
});

test('packMain / unpackMain handles external links, part start/end, multi-author, altTitles, and url prefixes', () => {
  const synthetic = {
    stories: [
      { id: 'st-multi', title: 'Poveste dublă', author: ['Autor 1', 'Autor 2'], genre: 'poveste', origin: 'romanian', year: 2020, altTitles: ['Alt Titlu'] },
    ],
    versions: [
      {
        id: 'ver-ext', storyId: 'st-multi', title: 'Poveste dublă', sourceId: 'src-a', duration: 400,
        kind: 'narata', voices: 'narator', sfx: 'fara', music: 'fara', moods: [], castCount: 0,
        cover: 'https://cdn.example.com/img/a.jpg',
        links: [
          { type: 'link', url: 'https://cdn.example.com/page/1', via: 'Site', page: 'https://cdn.example.com/p/1', start: 5, end: 100 },
          { type: 'archive', id: 'arc1', file: 'f.mp3', via: 'IA', page: 'https://archive.org/details/arc1', start: 10, end: 200 },
          { type: 'youtube', id: 'zzzzzzzzzzz', via: 'YT', page: 'https://cdn.example.com/yt', start: 0, end: 300 },
        ],
      },
      {
        id: 'ver-parts', storyId: 'st-multi', title: 'Alt titlu versiune', sourceId: 'src-a', duration: 600,
        kind: 'dramatizare', voices: 'mai-multe', sfx: 'discrete', music: 'ambientala', moods: ['magica'],
        age: 6, quality: 4, year: 2021, addedAt: '2026-12-01', castCount: 2, cover: false, start: 0, end: 600,
        parts: [
          { title: 'P1', duration: 300, start: 5, end: 305, links: [{ type: 'audio', url: 'https://cdn.example.com/audio/1.mp3' }] },
          { title: 'P2', duration: 300, start: 0, end: 300, links: [{ type: 'audio', url: 'https://cdn.example.com/audio/2.mp3' }] },
        ],
      },
    ],
    sources: [{ id: 'src-a', name: 'Src A', type: 'audio', url: 'https://cdn.example.com' }],
    collections: [{ id: 'col-a', title: 'Col A', type: 'series', sourceId: 'src-a', items: ['ver-ext', 'ver-parts'] }],
  };
  const unpacked = unpackMain(JSON.parse(JSON.stringify(packMain(synthetic))));
  assert.deepEqual(unpacked, synthetic);
});
