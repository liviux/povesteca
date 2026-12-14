import test from 'node:test';
import assert from 'node:assert/strict';
import { DICT, ENUMS, label, plural, fmtTime, fmtDur } from '../src/i18n.js';

test('i18n label, plural, fmtTime, and fmtDur handle all boundary values', () => {
  assert.equal(label('genre', 'basm', 'ro'), 'Basm');
  assert.equal(label('genre', 'basm', 'en'), 'Fairy tale');
  assert.equal(label('genre', 'unknown-val', 'ro'), 'unknown-val');
  assert.equal(label('unknown-group', 'basm'), 'basm');
  assert.ok(ENUMS.themes.animale.ro);

  // Romanian pluralization rules (1, 0, 2..19, 20+, 100, 101..119, 120+)
  assert.equal(plural(1, 'poveste', 'povești', 'de povești'), '1 poveste');
  assert.equal(plural(0, 'poveste', 'povești', 'de povești'), '0 povești');
  assert.equal(plural(2, 'poveste', 'povești', 'de povești'), '2 povești');
  assert.equal(plural(19, 'poveste', 'povești', 'de povești'), '19 povești');
  assert.equal(plural(20, 'poveste', 'povești', 'de povești'), '20 de povești');
  assert.equal(plural(100, 'poveste', 'povești', 'de povești'), '100 de povești');
  assert.equal(plural(105, 'poveste', 'povești', 'de povești'), '105 povești');
  assert.equal(plural(120, 'poveste', 'povești', 'de povești'), '120 de povești');

  assert.equal(fmtTime(-5), '0:00');
  assert.equal(fmtTime(65), '1:05');
  assert.equal(fmtTime(3665), '1:01:05');

  assert.equal(fmtDur(300), '5 min');
  assert.equal(fmtDur(3600), '1 h 00 min');
  assert.equal(fmtDur(5460), '1 h 31 min');
});

test('DICT.ro and DICT.en share keys, invoke all dynamic formatters, and use comma-below diacritics', () => {
  assert.deepEqual(Object.keys(DICT.ro).sort(), Object.keys(DICT.en).sort());

  for (const [lang, dict] of Object.entries(DICT)) {
    for (const [k, v] of Object.entries(dict)) {
      if (typeof v !== 'function') continue;
      // Call with varied counts/args to hit singular, plural, null, and truthy branches
      for (const arg of [0, 1, 2, 5, 25]) {
        const out = v(arg, '2 povești', '3 înregistrări');
        assert.ok(out != null, `${lang}.${k}(${arg}) returned null`);
      }
      if (k === 'aboutBuiltP1') {
        assert.ok(v('5 schimbări').mid);
        assert.equal(v(null).mid, undefined);
      }
      if (k === 'resumePart') {
        assert.match(v(2, '0:30'), /2/);
        assert.ok(!v(2, null).includes('null'));
      }
    }
  }

  // Ensure ageRange covers both a < b and a >= b in RO & EN
  assert.equal(DICT.ro.ageRange(5, 10), '5–10 ani');
  assert.equal(DICT.ro.ageRange(10, 10), '10 ani');
  assert.equal(DICT.en.ageRange(5, 10), '5–10 years');
  assert.equal(DICT.en.ageRange(10, 10), '10 years');

  // Ensure EN.ytNote isn't overwritten by RO.ytNote and all cast keys exist in both languages
  assert.notEqual(DICT.en.ytNote, DICT.ro.ytNote);
  for (const k of ['cast', 'castStop', 'castUnavailable', 'castErr', 'castNoSpeed', 'ytMusic', 'ytMusicShort']) {
    assert.ok(DICT.ro[k], `Missing DICT.ro.${k}`);
    assert.ok(DICT.en[k], `Missing DICT.en.${k}`);
  }

  // Ensure Romanian text uses comma-below ș/ț, never cedilla ş/ţ
  const roText = JSON.stringify(DICT.ro);
  assert.equal(/[şţŞŢ]/.test(roText), false, 'Found cedilla ş/ţ in DICT.ro');
});
