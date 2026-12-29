/**
 * Draws a fish with its own inherited looks: shifted colours, eye, fin and
 * tail size, body shape and a marking (belly, back, two-tone or stripes).
 * Every place that draws a real fish goes through paintFish().
 *
 * The marking is painted by the fish art itself (fishKit.js: clipped), right
 * on the plain body: cut to its outline and under the species' pattern, side
 * fin and eye. Its colour is always one that shows well on that body.
 */
import { mixHex } from '../core/util.js';
import { FISH_ART, FISH_BOUNDS, paletteFor, shiftHex } from './fishArt.js';
import { eyeScaleNow, setEyeScale, setLook } from './fishKit.js';
import { traits, TINTS, stripeCount } from '../sim/genes.js';
import { SEX_ROOM, shownSex } from '../data/sexLooks.js';
import { paintSex } from './sexArt.js';

const cache = new Map();
// a species' own dots turn with the body, not the fins: red or pink dots would look like a rash
const FINS = /fin|tail|spike|stripe|crest|frill|ray|ribbon|mane|horn|antenna|lure/i;
const step = (v, s) => Math.round(v / s) * s;

/** Palette and cache key for a fish: species, morph, shiny and its own colour genes. */
export function fishPalette(sp, f, morph = 0) {
  const m = f?.morph || morph || 0, shiny = !!f?.shiny, T = traits(f);
  const hue = step(T.hue, 4), fin = step(T.fin, 6), light = step(T.light, 3), belly = step(T.belly, 7);
  const mark = T.mark === 'belly' || T.mark === 'back' ? `${T.mark}${T.tint}` : '';
  const key = `${sp.art}|${sp.palette || ''}|${m}|${shiny ? 1 : 0}|${hue}|${fin}|${light}|${belly}|${mark}`;
  const base = paletteFor(sp, m, shiny);
  if (!base || (!hue && !fin && !light && !belly && !mark)) return { pal: base, key };
  let pal = cache.get(key);
  if (!pal) {
    if (cache.size > 600) cache.clear();
    pal = {};
    for (const [k, v] of Object.entries(base)) {
      const turn = FINS.test(k) ? fin : k === 'belly' ? hue + belly : hue;
      pal[k] = typeof v === 'string' && v[0] === '#' && v.length === 7 ? shiftHex(v, turn, light / 100) : v;
    }
    // a coloured belly or back takes over that part of the species' own drawing
    const part = !mark ? null : T.mark === 'belly' ? 'belly' : pal.body ? ['top', 'back'].find((k) => pal[k]) : null;
    if (part && pal[part]) pal[part] = markTint(pal.body || pal[part], T.tint, T.mark, pal[part]).hex;
    cache.set(key, pal);
  }
  return { pal, key };
}

// ---------- body shading ----------

/** Body of each drawing: left, top, right, bottom, where the face starts, and 1 for fish that swim upright. */
export const BODY = {
  sunnyDotfish: [-38, -31, 38, 31, 4], bubblePuff: [-34, -34, 34, 34, 0], stripeDart: [-46, -18, 56, 17, 26], cherryGuppy: [-19, -16, 35, 16, 13],
  ribbonEel: [-80, -14, 68, 14, 46], moonDisc: [-34, -42, 34, 42, 4], lanternTetra: [-28, -13, 34, 12, 12], fanfinBetta: [-26, -14, 34, 14, 13],
  spottedBoxfish: [-34, -24, 36, 22, 7], zebraGlider: [-44, -24, 44, 24, 18], pearlbackGrouper: [-46, -30, 52, 29, 20], leafyDrifter: [-14, -36, 12, 50, -34, 1],
  starlightRay: [-34, -48, 30, 0, 18], crystalFinling: [-36, -20, 36, 20, 11], pebbleGoby: [-36, -18, 38, 17, 8], mintMolly: [-36, -23, 36, 23, 10],
  emberWrasse: [-46, -16, 48, 14, 14], tigerBarb: [-32, -28, 38, 25, 11], pufferPom: [-30, -26, 30, 26, 3], curlySeahorse: [-16, -30, 11, 26, -30, 1],
  glassAngel: [-22, -32, 32, 32, 10], jellyBell: [-36, -34, 36, 8, -14, 1], flutterfin: [-28, -29, 32, 29, 12], paddleTurtle: [-34, -28, 32, 8, 30],
  sapphireTang: [-36, -25, 36, 25, 13], thornyLionet: [-36, -18, 40, 18, 15], lanternAngler: [-34, -30, 34, 30, 3], speckledMoray: [-100, -18, 52, 18, 30],
  paintboxDragonet: [-34, -18, 38, 17, 13], hammerPup: [-44, -14, 34, 13, 26], giantSunfloat: [-36, -38, 42, 38, 17], velvetManta: [-34, -13, 38, 11, 19],
  razorPiranha: [-38, -31, 40, 31, 10], voltEel: [-104, -17, 67, 17, 38], ghostGlassfish: [-34, -21, 38, 20, 11], silverBarracuda: [-58, -13, 64, 12, 26],
  stoneStinger: [-38, -27, 41, 21, 12], reefShark: [-54, -18, 57, 16, 8], emperorArowana: [-52, -15, 56, 18, 28],
  sunDancer: [-33, -28, 37, 28, 10], frostFinner: [-36, -22, 41, 20, 13], riverRacer: [-51, -18, 55, 16, 26], glimmerSquid: [-18, -19, 58, 19, 58],
  lavaSnapper: [-38, -28, 42, 25, 14], snowCrab: [-31, -18, 31, 18, 31], gulperGhost: [-24, -24, 54, 10, 26],
  arcticTuna: [-52, -22, 52, 20, 24], pepperLoach: [-48, -16, 46, 14, 20], mirrorScaler: [-34, -30, 38, 30, 13], paintedParrotfish: [-42, -25, 42, 24, 10],
  stormMarlin: [-54, -16, 48, 15, 22], torrentFlyer: [-46, -14, 46, 12, 20], dumboDrifter: [-28, -32, 28, 10, -16, 1], shyJawfish: [-43, -21, 40, 19, 2],
  paperNautilus: [-39, -33, 25, 29, 25], sabrePike: [-56, -16, 67, 14, 22], veilStinger: [-35, -40, 35, 9, -17, 1], thunderRay: [-38, -16, 43, 14, 20],
};
const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** How different two colours look, 0 to about 1. */
const apart = (a, b) => { const p = rgbOf(a), q = rgbOf(b); return Math.sqrt(0.3 * (p[0] - q[0]) ** 2 + 0.59 * (p[1] - q[1]) ** 2 + 0.11 * (p[2] - q[2]) ** 2) / 255; };
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
const tints = new Map();
/**
 * The colour of a marking on a body: { i, hex }, where i is its place in TINTS.
 * When the inherited colour would hardly show, the next one that does is used.
 */
export function markTint(body, tint, mark, over = body) {
  const base = isHex(body) ? body : '#cfeef8', old = isHex(over) ? over : base, key = `${base}|${old}|${tint}|${mark}`;
  let out = tints.get(key);
  if (out) return out;
  if (tints.size > 800) tints.clear();
  const colour = (i) => (i === 0 ? mixHex(shiftHex(base, 0, 0.18), '#ffffff', 0.4) : i === 1 ? shiftHex(base, -8, -0.2) : mixHex(TINTS[i][1], base, 0.07));
  // big dark areas look dirty on bright fish, thin dark stripes don't
  const dirty = (i) => mark !== 'stripes' && apart(base, '#000000') > 0.5 && (i === 9 || (i === 1 && mark === 'belly'));
  let best = null;
  for (let k = 0; k < TINTS.length; k++) {
    const i = (tint + k) % TINTS.length, hex = colour(i), d = Math.min(apart(hex, base), apart(hex, old) + 0.08);
    if (dirty(i)) continue;
    if (d >= 0.17) { best = { i, hex }; break; }
    if (!best || d > best.d) best = { i, hex, d };
  }
  tints.set(key, best);
  return best;
}
const bodyOf = (pal) => pal.body || pal.bell || pal.shell || pal.top;
/** Name of the colour a fish's marking shows, or ''. */
export function markColour(sp, f) {
  const T = traits(f);
  if (T.mark === 'none') return '';
  const base = paletteFor(sp, f.morph, f.shiny), body = isHex(bodyOf(base)) ? shiftHex(bodyOf(base), step(T.hue, 4), step(T.light, 3) / 100) : '';
  return TINTS[markTint(body, T.tint, T.mark).i][0];
}

const grads = new Map();
function shade(ctx, art, pal, T, fade) {
  const box = BODY[art];
  if (!box) return;
  const [x0, y0, x1, y1, face, upright] = box, w = x1 - x0, h = y1 - y0;
  const rgb = rgbOf(markTint(bodyOf(pal), T.tint, T.mark).hex).join(','), a = Math.round((0.9 + T.bold * 0.01) * fade * 50) / 50;
  const reach = (T.reach + 10) / 20;   // 0 small, 1 large
  // the same gradient is used every frame, so it is kept
  const key = `${art}|${T.mark}|${rgb}|${a}|${T.reach}|${T.many}|${T.width}`;
  let g = grads.get(key);
  const fresh = !g, col = (k) => `rgba(${rgb},${(a * k).toFixed(3)})`;
  if (fresh && grads.size > 400) grads.clear();
  if (T.mark === 'belly' || T.mark === 'back') {
    // a wide curve along the edge of the body
    const top = T.mark === 'back', cx = upright ? (top ? x0 : x1) : x0 + w * 0.42, cy = upright ? (y0 + y1) / 2 : top ? y0 : y1, big = 0.42 + 0.3 * reach;
    ctx.translate(cx, cy); ctx.scale(upright ? w * big * 1.2 : w * 0.72, upright ? h * 0.62 : h * big);
    if (fresh) {
      grads.set(key, g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1));
      g.addColorStop(0, col(1)); g.addColorStop(0.72, col(1)); g.addColorStop(1, col(0));
    }
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    return;
  }
  // along the body, from the tail towards the face
  const n = stripeCount(T), from = upright ? y1 : x0, all = Math.abs(face - from);
  // many stripes need some length, or they run together
  const part = T.mark === 'tail' ? 0.5 + 0.5 * reach : Math.min(1, Math.max(0.55 + 0.45 * reach, (n * 4.6) / all));
  const to = from + (face - from) * part, slant = upright ? 0 : (to - from) * 0.05;
  if (fresh) grads.set(key, g = upright ? ctx.createLinearGradient(0, from, 0, to) : ctx.createLinearGradient(from, slant, to, -slant));
  if (!fresh) { /* ready */ } else if (T.mark === 'tail') { g.addColorStop(0, col(1)); g.addColorStop(0.7, col(1)); g.addColorStop(1, col(0)); } else {
    const q = Math.min(0.66 / n, Math.max((0.3 + (T.width + 10) * 0.017) / n, 2 / (all * part))) / 2, edge = Math.min(q * 0.45, 1.2 / Math.abs(to - from));
    for (let i = 0; i < n; i++) { const m = (i + 0.5) / n; g.addColorStop(m - q, col(0)); g.addColorStop(m - q + edge, col(1)); g.addColorStop(m + q - edge, col(1)); g.addColorStop(m + q, col(0)); }
  }
  ctx.fillStyle = g;
  if (upright) ctx.fillRect(x0 - 8, to, w + 16, from - to + 8); else ctx.fillRect(x0 - 8, y0 - 8, to - x0 + 8, h + 16);
}

/**
 * Draw a fish's art with its own looks. The caller has set position, scale and palette.
 * `sex`: whose feature to show; adults show their own.
 */
export function paintFish(ctx, sp, pal, anim, f, fade = 1, sex = shownSex(f)) {
  const art = FISH_ART[sp.art], T = traits(f), eyes = eyeScaleNow();
  if (T.shape) ctx.scale(1 + T.shape / 100, 1 - T.shape / 100);
  if (T.eye) setEyeScale(eyes * (1 + T.eye / 100 / (eyes * eyes))); // young fish have big eyes already
  setLook(1 + T.finSize / 100, 1 + T.tailSize / 100, T.mark === 'none' ? null : (c) => shade(c, sp.art, pal, T, fade));
  try {
    if (sex) paintSex(ctx, sp.art, sex, false, pal, anim, fade);
    art(ctx, pal, anim);
    if (sex) paintSex(ctx, sp.art, sex, true, pal, anim, fade);
  } finally { setLook(); setEyeScale(eyes); }
}
/**
 * How much smaller a portrait has to be drawn, and how far to move it, so big
 * fins, a tall crest or a long tail still fit. `w` and `h`: half the size of
 * the picture, in the units of the drawing.
 */
export function portraitFit(f, art, w, h, sex = shownSex(f)) {
  const T = traits(f), tail = Math.max(0, T.tailSize) / 100, fin = Math.max(0, T.finSize) / 100;
  const out = { k: 1 / (1 + 0.55 * Math.max(tail, fin) + Math.max(0, T.shape) / 100), dx: 12 * tail, dy: 0 }, room = SEX_ROOM[art]?.[sex];
  if (!room) return out;
  const [x0, y0, x1, y1] = room, k = Math.min(1, (w * 1.9) / (x1 - x0), (h * 1.9) / (y1 - y0)), W = (w * 0.95) / k, H = (h * 0.95) / k;
  const move = (a, b, lim) => (a < -lim ? -lim - a : b > lim ? lim - b : 0);
  return { k: out.k * k, dx: Math.max(out.dx, 0) + move(x0, x1, W), dy: move(y0, y1, H) };
}
export { FISH_BOUNDS };
