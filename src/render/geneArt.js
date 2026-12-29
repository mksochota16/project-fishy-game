/**
 * Draws a fish with its own inherited looks: shifted colours, body shape and
 * markings. Every place that draws a real fish goes through paintFish().
 *
 * Markings must stay on the body and off the eye for every species, so each
 * species is drawn once into a small hidden canvas and measured.
 */
import { TAU } from '../core/util.js';
import { FISH_ART, FISH_BOUNDS, paletteFor, shiftHex } from './fishArt.js';
import { setEyeLog, eyeScaleNow, setEyeScale } from './fishKit.js';
import { traits, seeded, TINTS } from '../sim/genes.js';

const cache = new Map();
const FINS = /fin|tail|spike|stripe|dots?$|spot|crest|frill|ray|ribbon|mane|horn|antenna|lure/i;
const step = (v, s) => Math.round(v / s) * s;

/** Palette and cache key for a fish: species, morph, shiny and its own colour genes. */
export function fishPalette(sp, f, morph = 0) {
  const m = f?.morph || morph || 0, shiny = !!f?.shiny, T = traits(f);
  const hue = step(T.hue, 4), fin = step(T.fin, 8), light = step(T.light, 3);
  const key = `${sp.art}|${sp.palette || ''}|${m}|${shiny ? 1 : 0}|${hue}|${fin}|${light}`;
  const base = paletteFor(sp, m, shiny);
  if (!base || (!hue && !fin && !light)) return { pal: base, key };
  let pal = cache.get(key);
  if (!pal) {
    if (cache.size > 600) cache.clear();
    pal = {};
    for (const [k, v] of Object.entries(base)) pal[k] = typeof v === 'string' && v[0] === '#' && v.length === 7 ? shiftHex(v, FINS.test(k) ? fin : hue, light / 100) : v;
    cache.set(key, pal);
  }
  return { pal, key };
}

// ---------- where markings can go ----------

const spots = new Map();
const N = 160;             // hidden canvas size; one pixel is about one art unit
/** Safe places on a species' body: { dots: [[x, y, r]], bars: [[x, top, bottom]], back }. */
function bodyMap(sp, opaque = 235) {
  let out = spots.get(sp.art);
  if (out && opaque === 235) return out;
  out = { dots: [], bars: [] };
  spots.set(sp.art, out);
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }), eyes = [], keep = eyeScaleNow();
  g.translate(N / 2, N / 2);
  // the eye is measured at its young, larger size so it stays clear at every age
  setEyeScale(1.45);
  setEyeLog((ctx, x, y, r) => { const m = ctx.getTransform(); eyes.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r]); });
  // two tail and fin positions: only what is covered in both counts as body
  const solid = new Uint8Array(N * N).fill(1);
  for (const [tail, fin] of [[0.32, 1.5], [-0.32, 4.6]]) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.restore();
    g.save(); FISH_ART[sp.art](g, paletteFor(sp, 0, false), { tail, fin, phase: fin, blink: 0, t: 0.1, sad: 0, puff: 0, happy: true }); g.restore();
    const px = g.getImageData(0, 0, N, N).data;
    for (let i = 0; i < N * N; i++) if (px[i * 4 + 3] < opaque) solid[i] = 0;
  }
  setEyeLog(null); setEyeScale(keep);
  // distance to the edge of the body (two passes)
  const d = new Float32Array(N * N);
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (solid[i]) d[i] = Math.min(d[i - 1] + 1, d[i - N] + 1, d[i - N - 1] + 1.41, d[i - N + 1] + 1.41); }
  for (let y = N - 2; y > 0; y--) for (let x = N - 2; x > 0; x--) { const i = y * N + x; if (solid[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + N] + 1, d[i + N + 1] + 1.41, d[i + N - 1] + 1.41); }
  for (const [ex, ey, r] of eyes) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[y * N + x] = Math.min(d[y * N + x], Math.max(0, Math.hypot(x - ex, y - ey) - r - 2));
  // the face stays plain: nothing in front of the eye
  const front = eyes.length ? Math.max(...eyes.map((e) => e[0] - e[2])) : N;
  const depth = (x, y) => (x < front ? d[y * N + x] : 0);
  const r = seeded(sp.art), used = [];
  for (let n = 0; n < 900 && used.length < 14; n++) {
    const x = 4 + Math.floor(r() * (N - 8)), y = 4 + Math.floor(r() * (N - 8)), k = depth(x, y);
    if (k < 4.5) continue;
    const rad = Math.min(k - 1.5, 3.2 + r() * 3.4);
    if (used.some(([a, b, q]) => Math.hypot(a - x, b - y) < q + rad + 3)) continue;
    used.push([x, y, rad]); out.dots.push([x - N / 2, y - N / 2, rad]);
  }
  // stripes: straight runs through the thickest part of the body
  let left = N, right = 0, deep = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (depth(x, y) > 5) { left = Math.min(left, x); right = Math.max(right, x); deep = Math.max(deep, depth(x, y)); }
  const count = Math.max(2, Math.min(4, Math.round((right - left) / 14)));
  for (let i = 0; i < count && right > left; i++) {
    const x = Math.round(left + (right - left) * (i + 0.5) / count);
    let best = [0, 0], from = -1;
    for (let y = 0; y <= N; y++) { const ok = y < N && depth(x, y) > 4; if (ok && from < 0) from = y; if (!ok && from >= 0) { if (y - from > best[1] - best[0]) best = [from, y]; from = -1; } }
    if (best[1] - best[0] > 5) out.bars.push([x - N / 2, best[0] - N / 2, best[1] - N / 2]);
  }
  if (out.dots.length < 2 && opaque === 235) return bodyMap(sp, 110); // see-through fish
  return out;
}

function drawMarks(ctx, sp, T, fade) {
  const map = bodyMap(sp);
  ctx.save();
  ctx.globalAlpha *= (T.mark === 'freckles' ? 0.8 : 0.62) * fade;
  ctx.fillStyle = ctx.strokeStyle = TINTS[T.tint][1];
  if (T.mark === 'stripes') {
    ctx.lineCap = 'round'; ctx.lineWidth = 5;
    for (const [x, y0, y1] of map.bars) { ctx.beginPath(); ctx.moveTo(x, y0 + 1); ctx.quadraticCurveTo(x - 3, (y0 + y1) / 2, x, y1 - 1); ctx.stroke(); }
  } else if (T.mark === 'patch') {
    // the biggest dots nearest the back, run together
    for (const [x, y, r] of [...map.dots].sort((a, b) => a[1] - b[1]).slice(0, 4)) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, 0, 0, TAU); ctx.fill(); }
  } else {
    const small = T.mark === 'freckles';
    for (const [x, y, r] of small ? map.dots : map.dots.slice(0, 8)) { ctx.beginPath(); ctx.arc(x, y, small ? Math.min(2, r * 0.45) : r, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

/** Draw a fish's art with its shape and markings. The caller has set position, scale and palette. */
export function paintFish(ctx, sp, pal, anim, f, fade = 1) {
  const art = FISH_ART[sp.art], T = traits(f);
  if (T.shape) ctx.scale(1 + T.shape / 100, 1 - T.shape / 100);
  if (anim.puff && T.mark !== 'none') fade *= 1 - 0.3 * anim.puff;
  art(ctx, pal, anim);
  if (T.mark !== 'none') drawMarks(ctx, sp, T, fade);
}
export { FISH_BOUNDS, bodyMap };
