/**
 * Paints what only males or only females have. What and where is in
 * data/sexLooks.js; here are the building blocks.
 */
import { mixHex, TAU } from '../core/util.js';
import { SEX_LOOKS } from '../data/sexLooks.js';
import { circle, fillEll, eyeScaleNow, growTail, standing } from './fishKit.js';

const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
function stroke(ctx, c, w, path) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); path(); ctx.stroke(); }
function shape(ctx, c, pts) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }

/** Every block gets (ctx, a, colour, ...arguments); `colour(name)` turns a palette name into a colour. */
const BLOCKS = {
  /** A leaf from its foot to its tip, `w` wide in the middle and bent sideways. */
  leaf(ctx, a, col, x0, y0, x1, y1, w, bend, c) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, b = bend + Math.sin(a.t * 2 + x0) * 0.8, mx = x0 + dx * 0.45, my = y0 + dy * 0.45;
    ctx.fillStyle = col(c); ctx.beginPath(); ctx.moveTo(x0 + nx * w * 0.35, y0 + ny * w * 0.35);
    ctx.quadraticCurveTo(mx + nx * (b + w * 0.75), my + ny * (b + w * 0.75), x1, y1);
    ctx.quadraticCurveTo(mx + nx * (b - w * 0.75), my + ny * (b - w * 0.75), x0 - nx * w * 0.35, y0 - ny * w * 0.35); ctx.closePath(); ctx.fill();
  },
  /** `n` points on a line, the middle ones tallest. */
  spikes(ctx, a, col, x0, y0, x1, y1, n, h, c) {
    const pts = [x0, y0 + 6];
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, tall = h * (0.72 + 0.28 * Math.sin(k * Math.PI)), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; pts.push(x + (k - 0.6) * 9, y - tall, x0 + (x1 - x0) * ((i + 1) / n), y0 + (y1 - y0) * ((i + 1) / n) - (i < n - 1 ? h * 0.18 : 0)); }
    pts.push(x1, y1 + 6); shape(ctx, col(c), pts);
  },
  oval(ctx, a, col, x, y, rx, ry, rot, c) { fillEll(ctx, col(c), x, y, rx, ry, rot); },
  dot(ctx, a, col, x, y, r, c) { circle(ctx, col(c), x, y, r); },
  poly(ctx, a, col, pts, c) { shape(ctx, col(c), pts); },
  line(ctx, a, col, x0, y0, cx, cy, x1, y1, w, c) { stroke(ctx, col(c), w, () => { ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); }); },
  /** Round tufts in a row along a curve. */
  fluff(ctx, a, col, x0, y0, cx, cy, x1, y1, n, r, c) {
    ctx.fillStyle = col(c);
    for (let i = 0; i < n; i++) { const k = i / (n - 1), q = 1 - k; ctx.beginPath(); ctx.arc(q * q * x0 + 2 * q * k * cx + k * k * x1, q * q * y0 + 2 * q * k * cy + k * k * y1, r, 0, TAU); ctx.fill(); }
  },
  /** Pearls on a string. */
  beads(ctx, a, col, x0, y0, cx, cy, x1, y1, n, r, c) { BLOCKS.line(ctx, a, col, x0, y0, cx, cy, x1, y1, r * 0.7, c); BLOCKS.fluff(ctx, a, col, x0, y0, cx, cy, x1, y1, n, r, c); },
  glow(ctx, a, col, x, y, r, c) { ctx.save(); ctx.globalAlpha *= 0.3 + 0.15 * Math.sin(a.t * 3); circle(ctx, col(c), x, y, r * 2); ctx.restore(); circle(ctx, col(c), x, y, r); circle(ctx, 'rgba(255,255,255,0.75)', x - r * 0.25, y - r * 0.25, r * 0.4); },
  bolt(ctx, a, col, x, y, s, c) { shape(ctx, col(c), [x + 0.35 * s, y - s, x - 0.6 * s, y + 0.15 * s, x - 0.05 * s, y + 0.15 * s, x - 0.4 * s, y + s, x + 0.65 * s, y - 0.2 * s, x + 0.1 * s, y - 0.2 * s]); },
  star(ctx, a, col, x, y, r, c) { const p = []; for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * TAU / 10, d = i % 2 ? r * 0.48 : r; p.push(x + Math.cos(q) * d, y + Math.sin(q) * d); } shape(ctx, col(c), p); },
  sun(ctx, a, col, x, y, r, c) { const p = []; for (let i = 0; i < 16; i++) { const q = i * TAU / 16, d = i % 2 ? r * 0.68 : r * 1.25; p.push(x + Math.cos(q) * d, y + Math.sin(q) * d); } shape(ctx, col(c), p); circle(ctx, 'rgba(255,255,255,0.45)', x, y, r * 0.38); },
  heart(ctx, a, col, x, y, s, c) { ctx.fillStyle = col(c); ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.7, y - s * 1.2, x, y - s * 0.35); ctx.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.7, y - s * 0.2, x, y + s * 0.9); ctx.fill(); },
  moon(ctx, a, col, x, y, r, c) { ctx.fillStyle = col(c); ctx.beginPath(); ctx.arc(x, y, r, 0.5, TAU - 1.2); ctx.quadraticCurveTo(x - r * 0.5, y - r * 0.1, x + r * Math.cos(0.5), y + r * Math.sin(0.5)); ctx.closePath(); ctx.fill(); },
  diamond(ctx, a, col, x, y, rx, ry, c) { shape(ctx, col(c), [x, y - ry, x + rx, y, x, y + ry, x - rx, y]); shape(ctx, 'rgba(255,255,255,0.5)', [x, y - ry, x, y, x - rx, y]); },
  flake(ctx, a, col, x, y, r, c) { stroke(ctx, col(c), r * 0.3, () => { for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3 + 0.26, u = Math.cos(q) * r, v = Math.sin(q) * r; ctx.moveTo(x - u, y - v); ctx.lineTo(x + u, y + v); } }); },
  flower(ctx, a, col, x, y, r, c, c2) { for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i * TAU / 5; circle(ctx, col(c), x + Math.cos(q) * r * 0.62, y + Math.sin(q) * r * 0.62, r * 0.48); } circle(ctx, col(c2), x, y, r * 0.42); },
  shell(ctx, a, col, x, y, r, c, c2) {
    ctx.fillStyle = col(c); ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x - r * 1.4, y + r * 0.2, x - r * 0.9, y - r * 0.5); ctx.quadraticCurveTo(x, y - r * 1.4, x + r * 0.9, y - r * 0.5); ctx.quadraticCurveTo(x + r * 1.4, y + r * 0.2, x, y + r); ctx.fill();
    stroke(ctx, col(c2), r * 0.18, () => { for (const k of [-0.55, 0, 0.55]) { ctx.moveTo(x, y + r * 0.75); ctx.lineTo(x + k * r, y - r * 0.6); } });
  },
  swirl(ctx, a, col, x, y, r, c) { stroke(ctx, col(c), r * 0.42, () => { for (let i = 0; i <= 22; i++) { const k = i / 22, q = -Math.PI / 2 - k * TAU * 1.25; ctx.lineTo(x + Math.cos(q) * r * (1 - k * 0.85), y + Math.sin(q) * r * (1 - k * 0.85)); } }); },
  bow(ctx, a, col, x, y, s, c) { shape(ctx, col(c), [x, y, x - s, y - s * 0.65, x - s, y + s * 0.65]); shape(ctx, col(c), [x, y, x + s, y - s * 0.65, x + s, y + s * 0.65]); circle(ctx, mixHex(col(c), '#ffffff', 0.35), x, y, s * 0.32); },
  /** Round an eye of size `r`: grows with a fish that has big eyes. */
  ring(ctx, a, col, x, y, r, w, c) { stroke(ctx, col(c), w, () => ctx.arc(x, y, r * eyeScaleNow() + w * 0.4, 0, TAU)); },
  lashes(ctx, a, col, x, y, r, c) {
    r *= eyeScaleNow();
    stroke(ctx, col(c), Math.max(2.2, r * 0.3), () => { for (const q of [-2.75, -2.2, -1.65]) { const u = Math.cos(q), v = Math.sin(q); ctx.moveTo(x + u * r, y + v * r); ctx.quadraticCurveTo(x + u * r * 1.6, y + v * r * 1.4, x + u * r * 1.95 - r * 0.15, y + v * r * 2); } });
  },
  /** Two lips, seen from the side, with the mouth at (x, y). */
  lips(ctx, a, col, x, y, s, c) { fillEll(ctx, col(c), x, y - s * 0.34, s * 0.72, s * 0.46, 0.35); fillEll(ctx, col(c), x - s * 0.06, y + s * 0.36, s * 0.66, s * 0.46, -0.3); stroke(ctx, 'rgba(60,10,30,0.55)', s * 0.13, () => { ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x + s * 0.6, y); }); },
  veil(ctx, a, col, x, y, w, h, c) { ctx.save(); ctx.globalAlpha *= 0.82; ctx.fillStyle = col(c); ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + 4, x + w, y); ctx.lineTo(x + w * 0.96, y + h); for (let i = 5; i >= 0; i--) { const u = x - w * 0.96 + (i / 6) * w * 1.92; ctx.quadraticCurveTo(u + w * 0.16, y + h + 6, u, y + h); } ctx.closePath(); ctx.fill(); ctx.restore(); },
  fan(ctx, a, col, x, y, r, q0, q1, n, c, c2) {
    ctx.fillStyle = col(c); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, q0, q1); ctx.closePath(); ctx.fill();
    stroke(ctx, col(c2), 3, () => { for (let i = 0; i < n; i++) { const q = q0 + (q1 - q0) * (i / (n - 1)); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } });
  },
  smoke(ctx, a, col, x, y, c) { for (let i = 0; i < 3; i++) { const k = (a.t * 0.35 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 0.85 * (1 - k * 0.7); circle(ctx, col(c), x + Math.sin(a.t + i * 2) * 3 - k * 6, y + 4 - k * 17, 3.5 + k * 4); ctx.restore(); } },
};
export const SEX_BLOCKS = Object.keys(BLOCKS);

/**
 * Paint the blocks of one layer: `front` false is behind the fish, true in front.
 * `fade` below 1 (a pale, unwell fish) takes the strength out of fixed colours.
 */
export function paintSex(ctx, art, sex, front, pal, a, fade = 1) {
  const L = SEX_LOOKS[art]?.[sex];
  if (!L) return;
  const base = pal.body || pal.bell || pal.shell || pal.top;
  const col = (c) => (c[0] !== '#' ? pal[c] || base : fade < 1 && isHex(base) ? mixHex(c, base, (1 - fade) * 0.8) : c);
  const blocks = L.draw.filter(([name]) => (name.endsWith('!') ? sex === 'm' : sex === 'f') === front);
  if (!blocks.length) return;
  const run = () => { for (const [name, ...args] of blocks) BLOCKS[name.replace('!', '')](ctx, a, col, ...args); };
  ctx.save();
  if (L.at) { const [x, y] = L.at(a); ctx.translate(x, y); }
  if (L.tail) { const [x, y, k] = L.tail; ctx.translate(x, y); ctx.rotate(a.tail * k); growTail(ctx); }
  if (L.fin !== undefined) standing(ctx, L.fin, run); else run();
  ctx.restore();
}
