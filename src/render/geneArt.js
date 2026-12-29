/**
 * Draws a fish with its own inherited looks: shifted colours, eye, fin and
 * tail size, body shape and soft body shading. Every place that draws a real
 * fish goes through paintFish().
 *
 * The shading is painted by the fish art itself (fishKit.js: clipped), right
 * on the plain body: cut to its outline and under the pattern, side fin and
 * eye. It is always a softly fading shade of the fish's own colour.
 */
import { mixHex } from '../core/util.js';
import { FISH_ART, FISH_BOUNDS, paletteFor, shiftHex } from './fishArt.js';
import { eyeScaleNow, setEyeScale, setLook } from './fishKit.js';
import { traits, TINTS } from '../sim/genes.js';

const cache = new Map();
const FINS = /fin|tail|spike|stripe|dots?$|spot|crest|frill|ray|ribbon|mane|horn|antenna|lure/i;
const step = (v, s) => Math.round(v / s) * s;

/** Palette and cache key for a fish: species, morph, shiny and its own colour genes. */
export function fishPalette(sp, f, morph = 0) {
  const m = f?.morph || morph || 0, shiny = !!f?.shiny, T = traits(f);
  const hue = step(T.hue, 4), fin = step(T.fin, 6), light = step(T.light, 3), belly = step(T.belly, 7);
  const key = `${sp.art}|${sp.palette || ''}|${m}|${shiny ? 1 : 0}|${hue}|${fin}|${light}|${belly}`;
  const base = paletteFor(sp, m, shiny);
  if (!base || (!hue && !fin && !light && !belly)) return { pal: base, key };
  let pal = cache.get(key);
  if (!pal) {
    if (cache.size > 600) cache.clear();
    pal = {};
    for (const [k, v] of Object.entries(base)) {
      const turn = FINS.test(k) ? fin : k === 'belly' ? hue + belly : hue;
      pal[k] = typeof v === 'string' && v[0] === '#' && v.length === 7 ? shiftHex(v, turn, light / 100) : v;
    }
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
};
const luma = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
const shades = new Map();
/** The shade for a body colour: { rgb, a } with the strongest opacity. */
function shadeOf(body, mark, tint) {
  const base = /^#[0-9a-f]{6}$/i.test(body || '') ? body : '#cfeef8', key = `${base}|${mark}|${tint}`;
  let out = shades.get(key);
  if (!out) {
    if (shades.size > 600) shades.clear();
    const l = luma(base), turn = TINTS[tint] || 0;
    // very pale fish get slightly darker stripes, everything else lighter ones
    const dark = mark === 'back' || (mark === 'tail' ? l > 0.45 : mark === 'stripes' && l > 0.82);
    // darker and lighter keep the colour's strength, so no fish turns grey or muddy
    const turned = shiftHex(base, mark === 'tail' ? turn * 0.8 || 14 : turn, dark ? -0.15 : 0.16);
    const c = dark ? (l > 0.82 ? mixHex(base, '#5a7fb0', 0.4) : turned) : mixHex(turned, '#ffffff', mark === 'tail' ? 0.12 : mark === 'belly' ? 0.45 : 0.32), n = parseInt(c.slice(1), 16);
    out = { rgb: `${n >> 16},${(n >> 8) & 255},${n & 255}`, a: { belly: 0.85, back: 0.8, tail: 0.8, stripes: dark ? 0.55 : 0.65 }[mark] };
    shades.set(key, out);
  }
  return out;
}

function shade(ctx, art, pal, T, fade) {
  const box = BODY[art];
  if (!box) return;
  const [x0, y0, x1, y1, face, upright] = box, w = x1 - x0, h = y1 - y0;
  const { rgb, a } = shadeOf(pal.body || pal.bell || pal.shell || pal.top, T.mark, T.tint);
  const col = (k) => `rgba(${rgb},${(a * fade * k).toFixed(3)})`;
  if (T.mark === 'belly' || T.mark === 'back') {
    // a wide soft glow along the edge that fades towards the face
    const top = T.mark === 'back', cx = upright ? (top ? x0 : x1) : x0 + w * 0.42, cy = upright ? (y0 + y1) / 2 : top ? y0 : y1;
    ctx.translate(cx, cy); ctx.scale(upright ? w * 0.75 : w * 0.62, upright ? h * 0.62 : h * 0.62);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col(1)); g.addColorStop(0.45, col(0.72)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    return;
  }
  // along the body, from the tail to where the face starts
  const from = upright ? y1 : x0, to = T.mark === 'tail' ? from + (face - from) * 0.95 : face, slant = upright ? 0 : (to - from) * 0.05;
  const g = upright ? ctx.createLinearGradient(0, from, 0, to) : ctx.createLinearGradient(from, slant, to, -slant);
  if (T.mark === 'tail') { g.addColorStop(0, col(1)); g.addColorStop(0.3, col(0.8)); g.addColorStop(1, col(0)); } else {
    const n = Math.max(2, Math.min(5, Math.round(Math.abs(to - from) / 15)));
    for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, q = 0.36 / n; g.addColorStop(m - q, col(0)); g.addColorStop(m - q * 0.35, col(1)); g.addColorStop(m + q * 0.35, col(1)); g.addColorStop(m + q, col(0)); }
  }
  ctx.fillStyle = g;
  if (upright) ctx.fillRect(x0 - 8, to, w + 16, from - to + 8); else ctx.fillRect(x0 - 8, y0 - 8, to - x0 + 8, h + 16);
}

/** Draw a fish's art with its own looks. The caller has set position, scale and palette. */
export function paintFish(ctx, sp, pal, anim, f, fade = 1) {
  const art = FISH_ART[sp.art], T = traits(f), eyes = eyeScaleNow();
  if (T.shape) ctx.scale(1 + T.shape / 100, 1 - T.shape / 100);
  if (T.eye) setEyeScale(eyes * (1 + T.eye / 100));
  setLook(1 + T.finSize / 100, 1 + T.tailSize / 100, T.mark === 'none' ? null : (c) => shade(c, sp.art, pal, T, fade));
  try { art(ctx, pal, anim); } finally { setLook(); setEyeScale(eyes); }
}
export { FISH_BOUNDS };
