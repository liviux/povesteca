// The moving scene behind the page in the three "live" themes (Ie, Teatru de umbre, Radio cu lămpi).
// It's downloaded only when one of them is chosen (see main.jsx); the other themes never load three.js.
// The canvas sits behind the page and never takes a tap: the page's own links and buttons always win.
// A tap on an empty spot of the page (not on a link, button, card or field) goes to the scene.
import { WebGLRenderer } from 'three';

const reduced = matchMedia('(prefers-reduced-motion: reduce)'); // asked every frame, so the query is made once
export const calm = () => reduced.matches;
export const dark = () => document.documentElement.hasAttribute('data-dark');
export const coarse = () => matchMedia('(pointer: coarse)').matches;

// what counts as "the page's own": a tap there is never the scene's
const OWN = 'a, button, input, select, textarea, label, summary, [role="button"], [role="listbox"], .card, .vrow, .dock, .theme-pop, .search, dialog, .night, iframe, .yt-frame, .yt-note';

export function makeStage({ alpha = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'low-power' });
  } catch (e) {
    console.warn('fx: no WebGL, the theme stays still', e);
    return null; // the theme's CSS alone still looks finished
  }
  document.body.prepend(canvas);
  document.body.classList.add('fx-live');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse() ? 1.5 : 2));

  const size = { w: innerWidth, h: innerHeight };
  // x, y in CSS pixels from the top left; nx, ny from -1 to 1 (ny up); still: no pointer seen yet
  const pointer = { x: size.w / 2, y: size.h / 2, nx: 0, ny: 0, seen: false, at: 0 };
  const resizers = new Set(), tappers = new Set();
  const off = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };

  const resize = () => {
    size.w = innerWidth; size.h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse() ? 1.5 : 2));
    renderer.setSize(size.w, size.h, false);
    resizers.forEach((f) => f(size));
  };
  on(window, 'resize', resize);
  on(window, 'pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.nx = (e.clientX / size.w) * 2 - 1; pointer.ny = -((e.clientY / size.h) * 2 - 1);
    pointer.seen = true; pointer.at = performance.now();
  }, { passive: true });
  on(window, 'pointerdown', (e) => {
    if (e.button || e.target.closest?.(OWN)) return;
    tappers.forEach((f) => f(e.clientX, e.clientY, e));
  });

  let loopFn = null, prev = 0;
  // 120 and 144 Hz screens get every other frame (60 or 72 a second), close to what the scenes were made for
  const tick = (t) => { if (t - prev < 9) return; prev = t; loopFn(t / 1000); };
  // no frames while the tab is hidden or the opaque Good night screen covers the scene
  const start = () => renderer.setAnimationLoop(loopFn && !calm() && !document.hidden && !document.body.classList.contains('night-open') ? tick : null);
  on(reduced, 'change', () => { start(); loopFn?.(performance.now() / 1000); });
  on(document, 'visibilitychange', () => { start(); if (!document.hidden && calm()) loopFn?.(performance.now() / 1000); });
  const classes = new MutationObserver(start);
  classes.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  off.push(() => classes.disconnect());

  const stage = {
    canvas, renderer, size, pointer,
    onResize: (f) => { resizers.add(f); f(size); },
    onTap: (f) => tappers.add(f),
    on,
    // f(seconds) runs every frame; with "reduce motion" it runs once, so the scene still shows, standing still
    loop(f) { loopFn = f; start(); if (calm()) f(performance.now() / 1000); },
    dispose() {
      renderer.setAnimationLoop(null);
      off.forEach((f) => f());
      renderer.dispose();
      renderer.forceContextLoss(); // browsers keep only a few contexts; switching themes often must not run out
      document.body.classList.remove('fx-live');
      canvas.remove();
    },
  };
  resize();
  return stage;
}
