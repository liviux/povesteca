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
