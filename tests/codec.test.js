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

  assert.equal(packed.v, 3);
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

test('packMain leaves out ids the browser rebuilds, and keeps the rest', () => {
  const synthetic = {
    stories: [
      { id: 'stefan-cel-mare-si-sfant', title: 'Ștefan cel Mare și Sfânt', author: 'A' },
      { id: 'skazka', title: 'Сказка', author: 'B' },
      { id: 'alt-id', title: 'Alt titlu', author: 'C' },
    ],
    versions: [
      { id: 'stefan-cel-mare-si-sfant', storyId: 'stefan-cel-mare-si-sfant', title: 'Ștefan cel Mare și Sfânt', sourceId: 's', duration: 200, moods: [], castCount: 0, links: [] },
      { id: 'stefan-cel-mare-si-sfant-disc', storyId: 'stefan-cel-mare-si-sfant', title: 'Ștefan cel Mare și Sfânt, citește X', sourceId: 's', duration: 200, moods: [], castCount: 0, links: [] },
      { id: 'skazka-1', storyId: 'skazka', title: 'Сказка', sourceId: 's', duration: 200, moods: [], castCount: 0, links: [] },
      { id: 'other', storyId: 'alt-id', title: 'Cu totul altceva', sourceId: 's', duration: 200, moods: [], castCount: 0, links: [] },
      { id: 'lost-1', storyId: 'lost', title: 'Fără poveste', sourceId: 's', duration: 200, moods: [], castCount: 0, links: [] },
    ],
    sources: [{ id: 's', name: 'S', type: 'audio', url: 'https://example.com' }],
    collections: [{ id: 'c', title: 'C', type: 'series', sourceId: 's', items: ['stefan-cel-mare-si-sfant-disc', 'missing', 'other', 'stefan-cel-mare-si-sfant'] }],
  };
  const packed = packMain(synthetic);
  assert.deepEqual(packed.stories.map((r) => r[0]), [0, 'skazka', 'alt-id']);
  assert.deepEqual(packed.versions.map((r) => r[0]), [0, '-disc', '-1', 'other', '-1']);
  assert.deepEqual(packed.versions.map((r) => r[1]), [0, 0, 1, 1, 'lost']);
  assert.deepEqual(packed.versions.map((r) => r[2]), [null, [', citește X'], null, 'Cu totul altceva', 'Fără poveste']);
  assert.deepEqual(packed.collections[0].items, [1, 'missing', 2, -3]);
  assert.deepEqual(unpackMain(JSON.parse(JSON.stringify(packed))), synthetic);
});
