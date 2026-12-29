/** Drawings for the kelp forest: water, kelp walls, gates, streams and the nest. */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, oval, line } from './giftArt.js';
import { CELL } from '../data/kelp.js';

export function drawForest(ctx, W, cx, cy, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, '#5fc7a8'); g.addColorStop(1, '#17786f'); ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  // tall kelp far behind, moving slower than the maze
  for (let i = 0; i < 12; i++) { const x = ((i * 190 - cx * 0.35) % (W + 300) + W + 300) % (W + 300) - 150; ctx.strokeStyle = 'rgba(10,80,70,0.3)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(x, WORLD_H + 10); ctx.quadraticCurveTo(x + 40, 450, x + Math.sin(t * 0.6 + i) * 34, -10); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,220,0.07)'; for (let i = 0; i < 5; i++) { const x = (i * 420 + t * 9) % (W + 300) - 150; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 120, 0); ctx.lineTo(x + 280, WORLD_H); ctx.lineTo(x + 60, WORLD_H); ctx.fill(); }
}
const GREENS = ['#2f7d3f', '#3f9448', '#27703f', '#4fa552'];
/** One wall between two cells, centred at (x, y). */
export function drawKelpWall(ctx, x, y, up, seed, t) {
  ctx.save(); ctx.translate(x, y); if (up) ctx.rotate(Math.PI / 2);
  const H = CELL / 2; line(ctx, '#1f5f3a', 30, [[-H, 0], [H, 0]]);
  for (let i = 0; i < 6; i++) { const px = -H + (i + 0.5) * CELL / 6, s = Math.sin(t * 1.4 + seed + i) * 0.14; for (const d of [-1, 1]) { ctx.save(); ctx.translate(px, 0); ctx.rotate(d * (0.6 + (i % 3) * 0.24) + s); oval(ctx, GREENS[(seed + i + (d > 0 ? 1 : 0)) % 4], 0, -d * d * 17, 10, 23); ctx.restore(); ctx.save(); ctx.translate(px + 14, 0); ctx.rotate(Math.PI + d * (0.6 + (i % 3) * 0.24) + s); oval(ctx, GREENS[(seed + i + 2) % 4], 0, -17, 10, 23); ctx.restore(); } }
  if (seed % 3 === 0) { circle(ctx, '#c9d86a', -40, -4, 7); circle(ctx, '#e4ee9a', -42, -6, 3); circle(ctx, '#c9d86a', 38, 6, 6); }
  ctx.restore();
}
/** A curtain of kelp: closed, or folded to both sides. `soon`: about to change. */
export function drawGate(ctx, x, y, up, open, soon, t) {
  ctx.save(); ctx.translate(x, y); if (!up) ctx.rotate(Math.PI / 2);
  const H = CELL / 2, shake = soon ? Math.sin(t * 30) * 4 : 0;
  for (const s of [-1, 1]) { circle(ctx, '#e8a33c', 0, s * (H - 14), 17); circle(ctx, '#ffd48e', -4, s * (H - 14) - 4, 7); }
  for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3, py = open ? s * (H - 24 - k * 9) : -H + 28 + i * 33; ctx.save(); ctx.translate(shake, py); ctx.rotate(Math.sin(t * 2 + i) * 0.1 + (open ? 0 : 1.57)); oval(ctx, i % 2 ? '#e8a33c' : '#f2bd5e', 0, 0, open ? 15 : 22, open ? 9 : 14); ctx.restore(); }
  ctx.restore();
}
export function drawStream(ctx, x, y, angle, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = 'rgba(200,240,255,0.32)'; ctx.fillRect(-60, -46, 120, 92);
  for (let i = 0; i < 3; i++) { const u = ((t * 1.3 + i / 3) % 1), px = -60 + u * 120; ctx.globalAlpha = Math.sin(u * Math.PI); line(ctx, '#ffffff', 9, [[px - 15, -26], [px + 8, 0], [px - 15, 26]]); } ctx.globalAlpha = 1; ctx.restore();
}
export function drawNest(ctx, p, t) {
  circle(ctx, 'rgba(255,200,225,0.28)', p.x, p.y, 88 + Math.sin(t * 2) * 5); oval(ctx, '#c98a5a', p.x, p.y + 26, 72, 34); oval(ctx, '#8f5a35', p.x, p.y + 18, 56, 22);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(ctx, i % 2 ? '#e0ac74' : '#b0784a', 7, [[p.x + Math.cos(a) * 64, p.y + 26 + Math.sin(a) * 28], [p.x + Math.cos(a + 0.5) * 70, p.y + 22 + Math.sin(a + 0.5) * 30]]); }
  ctx.fillStyle = '#ff8fb8'; ctx.beginPath(); const y = p.y - 66 + Math.sin(t * 2) * 5; ctx.moveTo(p.x, y + 18); ctx.bezierCurveTo(p.x - 34, y - 6, p.x - 16, y - 28, p.x, y - 10); ctx.bezierCurveTo(p.x + 16, y - 28, p.x + 34, y - 6, p.x, y + 18); ctx.fill();
}
