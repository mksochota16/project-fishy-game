/**
 * Hand-authored vector fish. Each draw function renders one fish facing RIGHT,
 * centred on the origin, about 100 units long at scale 1.
 *
 * Style follows reference-idea-image.jpg: flat fills, no outlines, big white
 * eyes with dark pupils, contrasting fins, simple dot/stripe patterns.
 *
 * Signature: draw(ctx, palette, anim)
 *   anim.tail  – tail swing angle (radians)
 *   anim.fin   – fin flutter phase (radians)
 *   anim.blink – 0 open … 1 closed
 *   anim.t     – time in seconds (for shimmer etc.)
 */
import { BELLA_ART, BELLA_PALETTES, BELLA_BOUNDS } from './bellaArt.js';
import { TAU, mixHex } from '../core/util.js';
import { ell, fillEll, circle, eye, smile, clipped, growTail, growFin, standing } from './fishKit.js';
import { FISH_ART2, FISH_BOUNDS2, PALETTES2 } from './fishArt2.js';
import { FISH_ART3, FISH_BOUNDS3, PALETTES3 as SHOP3 } from './fishArt3.js';
import { FISH_ART4, FISH_BOUNDS4, PALETTES4 } from './fishArt4.js';
import { FISH_ART5, FISH_BOUNDS5, PALETTES5 } from './fishArt5.js';

const PALETTES3 = { ...SHOP3, ...PALETTES4, ...PALETTES5 };

// ---------- palettes ----------
// Each species can have several palettes: 'base', a rare 'shiny' variant, and
// special ones used by breeding-only legendaries ('golden', 'rainbow').

export const PALETTES = {
  sunnyDotfish: {
    base:   { body: '#ffb42e', belly: '#ffd66b', top: '#ff9a1f', fin: '#ff6a3d', dots: '#ef5a2a', mouth: '#b8481f' },
    shiny:  { body: '#ff8fb8', belly: '#ffd0e2', top: '#f774a6', fin: '#b679ff', dots: '#ffffff', mouth: '#a8406f' },
    golden: { body: '#ffd23a', belly: '#fff0a8', top: '#f5b80c', fin: '#ffb300', dots: '#fff7d0', mouth: '#a3700a', shimmer: true },
  },
  bubblePuff: {
    base:  { body: '#8fd2fb', belly: '#eaf8ff', spike: '#5aa7e6', fin: '#5aa7e6', cheek: '#ffb0c6', mouth: '#e0567a' },
    shiny: { body: '#c9a4ff', belly: '#f4ecff', spike: '#9b6ce8', fin: '#9b6ce8', cheek: '#ff9ec2', mouth: '#c84f86' },
  },
  stripeDart: {
    base:  { body: '#7bd567', back: '#4fb04f', belly: '#cff3a8', stripe: '#2e8b57', fin: '#ffd23f' },
    shiny: { body: '#6fd8e8', back: '#3fb0c9', belly: '#d7f8ff', stripe: '#1f5f9b', fin: '#ff8a3d' },
    neon:  { body: '#1f2440', back: '#141830', belly: '#3a4070', stripe: '#3affe8', fin: '#ff4fd8', shimmer: true },
  },
  cherryGuppy: {
    base:  { body: '#ff4f62', belly: '#ffa2ab', tail: '#ffc23a', tailRay: '#ff9126', fin: '#ffd85c' },
    shiny: { body: '#3b4cc9', belly: '#9aa8ff', tail: '#5ef0d0', tailRay: '#2bbfa3', fin: '#a8fff0' },
  },
};

// ---------- species ----------

function sunnyDotfish(ctx, p, a) {
  // tail
  ctx.save();
  ctx.translate(-30, 0);
  ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-10, -8, -26, -24);
  ctx.quadraticCurveTo(-18, 0, -26, 24);
  ctx.quadraticCurveTo(-10, 8, 4, 0);
  ctx.fill();
  ctx.restore();

  // dorsal + ventral fins
  const f = Math.sin(a.fin) * 2;
  ctx.fillStyle = p.fin;
  standing(ctx, -25, () => {
  ctx.beginPath();
  ctx.moveTo(-20, -24);
  ctx.quadraticCurveTo(-8 + f, -46, 14, -27);
  ctx.closePath();
  ctx.fill();
  });
  standing(ctx, 26, () => {
  ctx.beginPath();
  ctx.moveTo(-10, 26);
  ctx.quadraticCurveTo(-2 - f, 40, 10, 27);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => ell(ctx, 0, 0, 38, 31);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.top, -4, -30, 44, 14);
    fillEll(ctx, p.belly, 6, 20, 36, 17);
    const dots = [[-18, -10, 4.2], [-6, -16, 3.4], [-22, 6, 3.6], [-10, 2, 4.4], [2, -4, 3], [-4, 14, 3.2], [-26, -2, 2.6], [10, 10, 2.6]];
    for (const [x, y, r] of dots) circle(ctx, p.dots, x, y, r);
    if (p.shimmer) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      const sx = ((a.t * 40) % 140) - 70;
      ctx.beginPath();
      ctx.moveTo(sx - 8, -40); ctx.lineTo(sx + 6, -40); ctx.lineTo(sx - 10, 40); ctx.lineTo(sx - 24, 40);
      ctx.fill();
    }
  });

  // pectoral fin
  ctx.save();
  ctx.translate(2, 8);
  ctx.rotate(0.5 + Math.sin(a.fin * 1.3) * 0.25); growFin(ctx);
  fillEll(ctx, p.fin, -8, 0, 10, 5);
  ctx.restore();

  eye(ctx, 17, -7, 11, a.blink, a.sad, p.body);
  smile(ctx, 33, 8, 8, p.mouth);
}

function bubblePuff(ctx, p, a) {
  const puff = a.puff || 0; // 0..1 inflation
  const R = 34 + puff * 8;

  // tail
  ctx.save();
  ctx.translate(-R + 4, 0);
  ctx.rotate(a.tail * 1.2); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-8, -18, -18, -14);
  ctx.quadraticCurveTo(-12, 0, -18, 14);
  ctx.quadraticCurveTo(-8, 18, 4, 0);
  ctx.fill();
  ctx.restore();

  // soft spikes around the rim
  ctx.fillStyle = p.spike;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI * 0.85 + (i / (n - 1)) * Math.PI * 1.7 + Math.PI; // skip the face side
    const cx = Math.cos(ang), cy = Math.sin(ang);
    const len = 7 + puff * 6;
    ctx.beginPath();
    ctx.moveTo(cx * (R - 2) - cy * 4, cy * (R - 2) + cx * 4);
    ctx.lineTo(cx * (R + len), cy * (R + len));
    ctx.lineTo(cx * (R - 2) + cy * 4, cy * (R - 2) - cx * 4);
    ctx.fill();
  }

  const body = () => { ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, R * 0.62, R * 0.95, R * 0.6);
    fillEll(ctx, 'rgba(255,255,255,0.35)', -10, -R * 0.55, R * 0.45, R * 0.2, -0.3);
  });

  // little side fin
  ctx.save();
  ctx.translate(-2, 10);
  ctx.rotate(0.4 + Math.sin(a.fin * 1.6) * 0.35); growFin(ctx);
  fillEll(ctx, p.fin, -7, 0, 9, 5);
  ctx.restore();

  fillEll(ctx, p.cheek, 22, 10, 6, 4);
  eye(ctx, 14, -8, 12.5, a.blink, a.sad, p.body);
  // round "o" mouth
  fillEll(ctx, p.mouth, R - 3, 6, 3.6, 4.2);
}

function stripeDart(ctx, p, a) {
  // forked tail
  ctx.save();
  ctx.translate(-42, 0);
  ctx.rotate(a.tail * 0.9); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-20, -18);
  ctx.quadraticCurveTo(-12, 0, -20, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // long low dorsal + anal fin
  const f = Math.sin(a.fin) * 1.5;
  ctx.fillStyle = p.fin;
  standing(ctx, -13, () => {
  ctx.beginPath();
  ctx.moveTo(-26, -13);
  ctx.quadraticCurveTo(-8, -28 + f, 16, -15);
  ctx.closePath();
  ctx.fill();
  });
  standing(ctx, 13, () => {
  ctx.beginPath();
  ctx.moveTo(-22, 13);
  ctx.quadraticCurveTo(-12, 24 - f, 0, 15);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(56, 3);
    ctx.quadraticCurveTo(44, -18, 4, -18);
    ctx.quadraticCurveTo(-34, -17, -46, 0);
    ctx.quadraticCurveTo(-34, 16, 4, 17);
    ctx.quadraticCurveTo(44, 17, 56, 3);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, 0, -18, 60, 9);
    fillEll(ctx, p.belly, 8, 15, 50, 9);
    ctx.fillStyle = p.stripe;
    for (const x of [-30, -14, 2, 18]) {
      ctx.beginPath();
      ctx.moveTo(x, -20); ctx.lineTo(x + 7, -20); ctx.lineTo(x + 3, 20); ctx.lineTo(x - 4, 20);
      ctx.fill();
    }
  });

  ctx.save();
  ctx.translate(22, 6);
  ctx.rotate(0.6 + Math.sin(a.fin * 1.4) * 0.3); growFin(ctx);
  fillEll(ctx, p.fin, -6, 0, 8, 3.5);
  ctx.restore();

  eye(ctx, 36, -4, 8.5, a.blink, a.sad, p.body);
}

function cherryGuppy(ctx, p, a) {
  // huge flowing tail – two-segment bend so it ripples
  ctx.save();
  ctx.translate(-14, 0);
  ctx.rotate(a.tail * 0.7); growTail(ctx);
  const bend = Math.sin(a.fin * 0.8) * 6 + a.tail * 14;
  ctx.fillStyle = p.tail;
  ctx.beginPath();
  ctx.moveTo(4, -4);
  ctx.bezierCurveTo(-14, -16, -34, -36 + bend * 0.3, -54, -30 + bend);
  ctx.quadraticCurveTo(-62, 0 + bend, -54, 30 + bend);
  ctx.bezierCurveTo(-34, 36 + bend * 0.3, -14, 16, 4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.tailRay;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.moveTo(-6, k * 6);
    ctx.quadraticCurveTo(-28, k * 26 + bend * 0.4, -48, k * 46 + bend);
    ctx.stroke();
  }
  ctx.restore();

  // dorsal flag fin
  const f = Math.sin(a.fin) * 3;
  ctx.fillStyle = p.fin;
  standing(ctx, -11, () => {
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.quadraticCurveTo(-4, -32, -24 + f, -26);
  ctx.quadraticCurveTo(-14, -18, -12, -10);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => ell(ctx, 8, 0, 27, 16);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 12, 12, 24, 8);
    fillEll(ctx, 'rgba(255,255,255,0.25)', 4, -10, 16, 4);
  });

  ctx.save();
  ctx.translate(12, 6);
  ctx.rotate(0.6 + Math.sin(a.fin * 1.5) * 0.3); growFin(ctx);
  fillEll(ctx, p.fin, -5, 0, 7, 3.2);
  ctx.restore();

  eye(ctx, 22, -4, 8, a.blink, a.sad, p.body);
}

export const FISH_ART = { sunnyDotfish, bubblePuff, stripeDart, cherryGuppy, ...FISH_ART2, ...FISH_ART3, ...FISH_ART4, ...FISH_ART5, ...BELLA_ART };

/** Hit/selection radius of the art at scale 1 (rough body ellipse). */
export const FISH_BOUNDS = {
  sunnyDotfish: { rx: 50, ry: 36 },
  bubblePuff:   { rx: 46, ry: 42 },
  stripeDart:   { rx: 58, ry: 22 },
  cherryGuppy:  { rx: 50, ry: 28 },
  ...FISH_BOUNDS2,
  ...FISH_BOUNDS3,
  ...FISH_BOUNDS4,
  ...FISH_BOUNDS5,
  ...BELLA_BOUNDS,
};

export function hasArt(species) {
  return !!FISH_ART[species.art];
}

const youngCache = new Map();

/** Young fish are pastel: colours mixed toward soft white by `amount` (0..1), cached in 10 steps. */
export function youngPalette(pal, key, amount) {
  const step = Math.round(amount * 10);
  if (step === 0) return pal;
  const k = key + '|' + step;
  let out = youngCache.get(k);
  if (!out) {
    out = {};
    for (const [name, v] of Object.entries(pal)) {
      out[name] = typeof v === 'string' && v[0] === '#' ? mixHex(v, '#f4f7fb', step / 10) : v;
    }
    youngCache.set(k, out);
  }
  return out;
}

const paleCache = new Map();

/** Palette washed out toward grey-blue by `amount` (0..1), cached in 10 steps. */
export function palePalette(pal, key, amount) {
  const step = Math.round(amount * 10);
  if (step === 0) return pal;
  const k = key + '|' + step;
  let out = paleCache.get(k);
  if (!out) {
    out = {};
    for (const [name, v] of Object.entries(pal)) {
      out[name] = typeof v === 'string' && v[0] === '#' ? mixHex(v, '#a9bcc6', step / 10 * 0.6) : v;
    }
    paleCache.set(k, out);
  }
  return out;
}

const liftCache = new Map();
/** A brighter, pinker "shiny" take on a palette, for morphs without a hand-made shiny. */
function shinyLift(pal, key) {
  let out = liftCache.get(key);
  if (!out) {
    out = {};
    for (const [k, v] of Object.entries(pal)) out[k] = typeof v === 'string' && v[0] === '#' ? mixHex(v, '#ffd6f2', 0.35) : v;
    out.shimmer = true;
    liftCache.set(key, out);
  }
  return out;
}

/**
 * Palette for a species colour morph (0 = base, 1/2 = inherited morphs `m1`/`m2`)
 * and the separate shiny flag. Breeding-only species with a fixed `palette` keep it.
 * (Old callers may still pass 'shiny'/'base' as the second argument.)
 */
export function paletteFor(species, morph = 0, shiny = false) {
  if (typeof morph === 'string') { shiny = morph === 'shiny'; morph = 0; }
  const set = PALETTES[species.art] || PALETTES2[species.art] || PALETTES3[species.art] || BELLA_PALETTES[species.art] || PALETTES_EXTRA[species.art];
  if (!set) return null;
  let base = set.base;
  if (species.palette && set[species.palette]) base = set[species.palette];
  else if (morph && !species.breedingOnly) base = set['m' + morph] || morphPalette(set.base, species.art, morph);
  if (!shiny) return base;
  if (!morph && !species.palette && set.shiny) return set.shiny;
  return shinyLift(base, `${species.art}|${species.palette || morph}`);
}

/** Extra palette sets registered by later art modules. */
export const PALETTES_EXTRA = {};

// ---------- colour morphs ----------
// Every shop species has two inherited colour morphs besides its base colours.
// They are made by turning the palette around the colour wheel (and giving
// pale fish some colour), so each one looks like a natural relative.

const MORPH_SHIFT = { 1: { hue: 48, sat: 1.12, minSat: 0.28, light: 0 }, 2: { hue: 175, sat: 1.05, minSat: 0.38, light: -0.04 } };

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v) => Math.round(Math.min(255, Math.max(0, (v + m) * 255)));
  return '#' + ((1 << 24) | (to(r) << 16) | (to(g) << 8) | to(b)).toString(16).slice(1);
}

/** One colour turned round the colour wheel by `hue` degrees and made lighter or darker. Near-white and near-black stay. */
export function shiftHex(hex, hue, light = 0) {
  const [h, s, l] = hexToHsl(hex);
  if (l > 0.93 || l < 0.12) return hex;
  return hslToHex(h + hue, s, Math.min(0.92, Math.max(0.1, l + light)));
}

const morphCache = new Map();
export function morphPalette(pal, art, morph) {
  const key = art + '|' + morph;
  let out = morphCache.get(key);
  if (out) return out;
  const sh = MORPH_SHIFT[morph] || MORPH_SHIFT[1];
  out = {};
  for (const [k, v] of Object.entries(pal)) {
    if (typeof v !== 'string' || v[0] !== '#' || v.length !== 7) { out[k] = v; continue; }
    const [h, s, l] = hexToHsl(v);
    // keep near-white and near-black details (bellies, pupils, teeth) recognisable
    if (l > 0.93 || l < 0.12) { out[k] = v; continue; }
    out[k] = hslToHex(h + sh.hue, Math.min(1, Math.max(s * sh.sat, l > 0.25 && l < 0.85 ? sh.minSat : s)), Math.min(0.92, Math.max(0.1, l + sh.light)));
  }
  morphCache.set(key, out);
  return out;
}

const HUE_NAMES = [[15, 'Ruby'], [40, 'Amber'], [62, 'Golden'], [90, 'Lime'], [150, 'Jade'], [185, 'Teal'], [215, 'Azure'], [250, 'Cobalt'], [285, 'Violet'], [320, 'Orchid'], [345, 'Rose'], [360, 'Ruby']];

/** A short colour name for a morph ("Violet", "Jade"…), from its main body colour. */
export function morphName(species, morph) {
  if (!morph) return 'Classic';
  const set = PALETTES[species.art] || PALETTES2[species.art] || PALETTES3[species.art] || BELLA_PALETTES[species.art] || PALETTES_EXTRA[species.art];
  if (!set) return `Morph ${morph}`;
  const pal = set['m' + morph] || morphPalette(set.base, species.art, morph);
  const main = pal.body || pal.bell || pal.top || pal.shell || Object.values(pal).find((v) => typeof v === 'string' && v[0] === '#');
  const [h, s, l] = hexToHsl(main);
  if (s < 0.15) return l > 0.6 ? 'Pearl' : 'Slate';
  return HUE_NAMES.find(([lim]) => h < lim)[1];
}
