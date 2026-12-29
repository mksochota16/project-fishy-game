/** Drawings for life in special water (sim/waterLife.js): tiny bottom dwellers and the events. */
import { TAU } from '../core/util.js';
import { SAND_Y } from './background.js';
import { picture, drawGlow } from './envArt.js';
import { circle, oval, poly, line, arc, box, curve } from './giftArt.js';

const DWELL = {
  // ice shrimp
  icy(c, t) { const s = Math.sin(t * 5); for (let i = 0; i < 4; i++) line(c, '#bfe6f7', 2, [[-6 + i * 5, -5], [-8 + i * 5 + s * 2, 1]]); for (let i = 0; i < 5; i++) oval(c, i % 2 ? '#d9f4ff' : '#a8dcf5', 12 - i * 6, -10 - Math.sin(i * 0.8) * 3, 6 - i * 0.5, 6.4 - i * 0.7); poly(c, '#8fcdec', [[-13, -9], [-23, -15], [-21, -3]]); circle(c, '#21405c', 15, -13, 2.2); line(c, '#8fcdec', 1.6, [[17, -13], [30, -20 + s]]); line(c, '#8fcdec', 1.6, [[17, -11], [31, -12 + s]]); },
  // hermit crab
  warm(c, t) { const s = Math.sin(t * 6); for (let i = 0; i < 3; i++) line(c, '#e8743a', 3, [[2 + i * 5, -6], [6 + i * 6 + s * 1.6, 1]]); oval(c, '#ff9a58', 11, -8, 9, 6); circle(c, '#e2b07a', -5, -13, 12); arc(c, '#b97f49', 2.4, -5, -13, 7, 0, 4.6); arc(c, '#b97f49', 2, -5, -13, 3, 1, 5); line(c, '#ff9a58', 2.4, [[14, -11], [16, -20]]); line(c, '#ff9a58', 2.4, [[10, -11], [10, -19]]); circle(c, '#26263a', 16, -21, 2.5); circle(c, '#26263a', 10, -20, 2.5); oval(c, '#e8743a', 21, -6 + s, 5, 3.6, -0.4); },
  // glow snail
  dark(c, t) { drawGlow(c, -2, -14, 30 + Math.sin(t * 2) * 4, '150,255,220', 0.6); c.globalAlpha = c.__a; curve(c, '#5fd3bd', -18, 0, [-10, -9, 8, -7], [16, -16, 21, -10], [22, -1, 15, 0]); circle(c, '#4c5bd0', -3, -14, 11); arc(c, '#b9fff0', 2.6, -3, -14, 6.5, 0, 4.8); circle(c, '#b9fff0', -3, -14, 2); line(c, '#5fd3bd', 2, [[17, -10], [20, -19]]); line(c, '#5fd3bd', 2, [[14, -10], [14, -18]]); circle(c, '#f5fff0', 20, -20, 2.4); circle(c, '#f5fff0', 14, -19, 2.4); },
  // sun slug
  bright(c, t) { const s = Math.sin(t * 3) * 2; curve(c, '#ffcf3a', -20, 0, [-22, -13, -4, -13 - s * 0.4], [14, -14, 20, -4], [20, 0, 16, 0]); for (let i = 0; i < 5; i++) line(c, i % 2 ? '#ff6fa8' : '#ff9a3c', 4, [[-14 + i * 5.6, -11], [-17 + i * 5.6 + s * 0.6, -20 - (i % 2) * 3]]); line(c, '#ff6fa8', 2.6, [[15, -8], [20, -18]]); line(c, '#ff6fa8', 2.6, [[11, -10], [12, -19]]); circle(c, '#26263a', 14, -5, 1.8); },
  // feather star, leaning with the current
  fast(c, t) { for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.36, b = Math.sin(t * 3 + i) * 0.1 - 0.12, x = Math.cos(a + b) * 26, y = -5 + Math.sin(a + b) * 27; line(c, i % 2 ? '#d64f7a' : '#f07a52', 3.4, [[0, -4], [x * 0.55, -5 + (y + 5) * 0.7], [x, y]]); circle(c, '#ffd0a8', x, y, 2.6); } oval(c, '#8f3557', 0, -3, 6, 4.4); },
  // tube worms
  deep(c, t) { [[-11, 20], [0, 30], [10, 17]].forEach(([x, h], i) => { const s = Math.sin(t * 1.4 + i) * 2; line(c, '#f1e8d6', 6, [[x, 0], [x + s, -h]]); oval(c, '#ff4f58', x + s, -h - 5, 5.4, 8); line(c, '#ffb0a8', 1.6, [[x + s, -h - 10], [x + s, -h]]); }); },
};
const FACES = { fast: 0, deep: 0 };
export function drawDweller(ctx, id, x, y, dir, t, show) {
  ctx.save(); ctx.globalAlpha = ctx.__a = show; ctx.translate(x, y + (1 - show) * 10); ctx.scale((FACES[id] === 0 ? 1 : dir) * 1.25, 1.25); DWELL[id](ctx, t); ctx.restore();
}

const strip = (key, rgb) => picture(key, 2, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(0.65, `rgba(${rgb},0.75)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h); });
/** Curtains of light near the surface. */
export function drawAurora(ctx, W, t, k) {
  ctx.save();
  [['90,255,190', 0, 70, 220], ['200,130,255', 2.6, 20, 190]].forEach(([rgb, ph, y0, h]) => {
    const pic = strip(`aur${rgb}`, rgb);
    for (let x = -20; x < W; x += 40) { const n = x * 0.006 + ph; ctx.globalAlpha = k * (0.42 + 0.3 * Math.sin(n * 2.3 + t * 0.9)); ctx.drawImage(pic, x, y0 + Math.sin(n + t * 0.35) * 44 - 40, 41, h + Math.sin(n * 1.7 - t * 0.5) * 50); }
  });
  ctx.restore();
}
export function drawHeat(ctx, W, t, k) { ctx.save(); for (let i = 0; i < 5; i++) drawGlow(ctx, W * (0.1 + i * 0.2) + Math.sin(t * 0.4 + i) * 60, 420 + Math.sin(t * 0.6 + i * 2) * 90, 260, '255,214,120', k * 0.32); ctx.restore(); }
const BOW = ['255,90,100', '255,160,60', '255,222,70', '100,215,100', '70,180,250', '145,110,245'];
export function drawRainbow(ctx, W, k) { ctx.save(); ctx.lineWidth = 27; BOW.forEach((c, i) => { ctx.strokeStyle = `rgba(${c},${0.42 * k})`; ctx.beginPath(); ctx.ellipse(W / 2, SAND_Y + 40, W * 0.44 - i * 26, 590 - i * 26, 0, Math.PI, TAU); ctx.stroke(); }); ctx.restore(); }

const MOTE = { icy: '170,255,225', warm: '255,214,90', dark: '130,240,255' };
export function drawMote(ctx, id, q, t) {
  const gone = q.got === undefined ? 0 : q.got / 0.35, r = q.r * (1 + gone), rgb = MOTE[id] || BOW[q.hue], tw = 0.8 + 0.2 * Math.sin(t * 5 + q.ph);
  ctx.save(); drawGlow(ctx, q.x, q.y, r * 2.1, rgb, (1 - gone) * tw); ctx.globalAlpha = 1 - gone;
  if (id === 'icy') { ctx.translate(q.x, q.y); ctx.rotate(t * 0.8 + q.ph); ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const z = i % 2 ? r * 0.26 : r * 0.8, a = i * TAU / 8; ctx.lineTo(Math.cos(a) * z, Math.sin(a) * z); } ctx.fill(); }
  else if (id === 'warm') { curve(ctx, '#ffd23f', q.x, q.y - r * 0.95, [q.x + r * 0.9, q.y + r * 0.1, q.x, q.y + r * 0.7], [q.x - r * 0.9, q.y + r * 0.1, q.x, q.y - r * 0.95]); oval(ctx, '#fff3b8', q.x - r * 0.15, q.y + r * 0.15, r * 0.18, r * 0.28); }
  else if (id === 'dark') for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.5 + q.ph; circle(ctx, i % 2 ? '#c9fbff' : '#8df0d8', q.x + Math.cos(a) * r * 0.6, q.y + Math.sin(a * 1.3) * r * 0.55, 3 + (i % 3)); }
  else { circle(ctx, `rgb(${rgb})`, q.x, q.y, r * 0.62); oval(ctx, 'rgba(255,255,255,0.8)', q.x - r * 0.2, q.y - r * 0.24, r * 0.2, r * 0.13, -0.6); }
  ctx.restore();
}

/** A big, gentle whale swimming to the right. `sung`: seconds since it was greeted, or -1. */
export function drawWhale(c, x, y, t, sung) {
  c.save(); c.translate(x, y); c.scale(1.25, 1.25); const s = Math.sin(t * 1.1);
  c.save(); c.translate(-196, -10); c.rotate(s * 0.14); curve(c, '#345f94', 20, -14, [-30, -10, -62, -44 + s * 8], [-66, -10, -44, 2], [-66, 16, -58, 44 + s * 8], [-26, 14, 20, 12]); c.restore();
  curve(c, '#3f6fa8', -206, -10, [-120, -66, 20, -84], [170, -92, 206, -8], [204, 58, 60, 66], [-80, 62, -206, -2]);
  curve(c, '#dce9f4', 200, 8, [196, 58, 60, 66], [-50, 62, -120, 26], [0, 40, 70, 24], [140, 12, 200, 8]);
  for (let i = 0; i < 6; i++) line(c, '#b4cbe0', 3, [[180 - i * 9, 16 + i * 3], [60 - i * 24, 50 - i * 1.5]]);
  c.save(); c.translate(56, 34); c.rotate(0.5 + s * 0.16); curve(c, '#345f94', -16, 0, [-26, 50, -62, 86], [2, 72, 24, 4]); c.restore();
  poly(c, '#345f94', [[-70, -62], [-94, -86], [-104, -50]]); circle(c, '#fff', 142, -14, 10); circle(c, '#1d2b3a', 145, -13, 6.4); circle(c, '#fff', 147, -16, 2.2);
  if (sung >= 0 && sung < 2) arc(c, '#1d2b3a', 3, 142, -12, 12, Math.PI * 1.15, Math.PI * 1.85); arc(c, '#24466f', 3.4, 166, -6, 26, 0.7, 1.9);
  for (let i = 0; i < 4; i++) circle(c, 'rgba(255,255,255,0.28)', 40 - i * 34, -54 + (i % 2) * 14, 5 - i * 0.6);
  if (sung >= 0) for (let i = 0; i < 5; i++) { const p = (sung * 0.4 + i / 5) % 1; if (sung > 6) break; c.globalAlpha = (1 - p) * Math.min(1, 6 - sung); circle(c, '#ffb3d1', 110 + i * 9 + Math.sin(sung * 3 + i) * 12, -92 - p * 70, 6); c.globalAlpha = 1; }
  c.restore();
}
