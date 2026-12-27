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
import { TAU, mixHex } from '../core/util.js';

// ---------- shared helpers ----------

function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}
function fillEll(ctx, color, x, y, rx, ry, rot = 0) {
  ctx.fillStyle = color;
  ell(ctx, x, y, rx, ry, rot);
  ctx.fill();
}
function circle(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/**
 * Big cartoon eye: white sclera, dark pupil looking forward, glint.
 * `sad` (0..1) lowers a droopy eyelid in `lid` colour for unwell fish.
 */
function eye(ctx, x, y, r, blink = 0, sad = 0, lid = '#888') {
  const open = 1 - blink * 0.92;
  fillEll(ctx, '#ffffff', x, y, r, r * open);
  if (open > 0.35) {
    ctx.save();
    ell(ctx, x, y, r, r * open);
    ctx.clip();
    const look = sad > 0.3 ? 0.4 : 0.05; // sad fish look down
    circle(ctx, '#1f2a3a', x + r * 0.28, y + r * look, r * 0.58);
    circle(ctx, '#ffffff', x + r * 0.12, y + r * (look - 0.27), r * 0.2);
    if (sad > 0.05) {
      // droopy lid: lower at the back of the eye, higher at the front
      ctx.fillStyle = lid;
      const drop = sad * r * 0.9;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.2, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y - r + drop * 0.55);
      ctx.lineTo(x - r * 1.2, y - r + drop * 1.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.strokeStyle = '#1f2a3a';
    ctx.lineWidth = r * 0.22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y);
    ctx.quadraticCurveTo(x, y + r * 0.35, x + r * 0.8, y);
    ctx.stroke();
  }
}

function smile(ctx, x, y, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - w * 0.15);
  ctx.quadraticCurveTo(x, y + w * 0.35, x + w * 0.3, y - w * 0.25);
  ctx.stroke();
}

/** Run `fn` clipped to the current body path builder. */
function clipped(ctx, bodyPath, fn) {
  ctx.save();
  bodyPath();
  ctx.clip();
  fn();
  ctx.restore();
}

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
  ctx.rotate(a.tail);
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
  ctx.beginPath();
  ctx.moveTo(-20, -24);
  ctx.quadraticCurveTo(-8 + f, -46, 14, -27);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, 26);
  ctx.quadraticCurveTo(-2 - f, 40, 10, 27);
  ctx.closePath();
  ctx.fill();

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
  ctx.rotate(0.5 + Math.sin(a.fin * 1.3) * 0.25);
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
  ctx.rotate(a.tail * 1.2);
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
  ctx.rotate(0.4 + Math.sin(a.fin * 1.6) * 0.35);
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
  ctx.rotate(a.tail * 0.9);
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
  ctx.beginPath();
  ctx.moveTo(-26, -13);
  ctx.quadraticCurveTo(-8, -28 + f, 16, -15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, 13);
  ctx.quadraticCurveTo(-12, 24 - f, 0, 15);
  ctx.closePath();
  ctx.fill();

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
  ctx.rotate(0.6 + Math.sin(a.fin * 1.4) * 0.3);
  fillEll(ctx, p.fin, -6, 0, 8, 3.5);
  ctx.restore();

  eye(ctx, 36, -4, 8.5, a.blink, a.sad, p.body);
}

function cherryGuppy(ctx, p, a) {
  // huge flowing tail – two-segment bend so it ripples
  ctx.save();
  ctx.translate(-14, 0);
  ctx.rotate(a.tail * 0.7);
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
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.quadraticCurveTo(-4, -32, -24 + f, -26);
  ctx.quadraticCurveTo(-14, -18, -12, -10);
  ctx.closePath();
  ctx.fill();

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
  ctx.rotate(0.6 + Math.sin(a.fin * 1.5) * 0.3);
  fillEll(ctx, p.fin, -5, 0, 7, 3.2);
  ctx.restore();

  eye(ctx, 22, -4, 8, a.blink, a.sad, p.body);
}

export const FISH_ART = { sunnyDotfish, bubblePuff, stripeDart, cherryGuppy };

/** Hit/selection radius of the art at scale 1 (rough body ellipse). */
export const FISH_BOUNDS = {
  sunnyDotfish: { rx: 50, ry: 36 },
  bubblePuff:   { rx: 46, ry: 42 },
  stripeDart:   { rx: 58, ry: 22 },
  cherryGuppy:  { rx: 50, ry: 28 },
};

export function hasArt(species) {
  return !!FISH_ART[species.art];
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

export function paletteFor(species, variant = 'base') {
  const set = PALETTES[species.art];
  if (!set) return null;
  if (species.palette && set[species.palette]) return set[species.palette];
  return set[variant] || set.base;
}
