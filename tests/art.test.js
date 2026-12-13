import test from 'node:test';
import assert from 'node:assert/strict';
import { art } from '../src/art.js';

test('art() generates cached deterministic covers across layouts, palettes, and motifs', () => {
  const layouts = new Set();
  for (let i = 0; i < 200; i++) {
    const title = i === 0 ? '' : i % 3 === 0 ? 'Un singur' : `Povestea numărul ${i} despre zmei și pădure`;
    const seed = `seed-${i}`;
    const res = art(title, seed);
    assert.ok(res.layout >= 0 && res.layout <= 5);
    layouts.add(res.layout);
    assert.ok(Array.isArray(res.words));
    assert.ok(res.style['--cover-bg'].includes('oklch('));
    assert.ok(res.style['--t'].startsWith('oklch('));
    assert.ok(res.style['--t2'].startsWith('oklch('));
    assert.ok(res.style['--m'].startsWith('oklch('));
    assert.ok(res.style['--mt'].startsWith('oklch('));
    assert.match(res.style['--rot'], /^-?\d+(\.\d+)?deg$/);
    assert.ok(Number(res.style['--fs']) > 0 && Number(res.style['--fs']) <= 22);
  }
  assert.equal(layouts.size, 6, 'expected all 6 layouts to be exercised');
  // Cache returns identical object reference
  assert.equal(art('Ursul păcălit', 'ursul-disc'), art('Ursul păcălit', 'ursul-disc'));
  // Default seed parameter uses title
  const def = art('Capra cu trei iezi');
  assert.equal(def, art('Capra cu trei iezi', 'Capra cu trei iezi'));
});
