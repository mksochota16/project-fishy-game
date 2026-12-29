/** Drawings for the Moon grotto: the cave, beams, mirrors, crystals and glow creatures. Cells are about 107 wide. */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, oval, poly, line, arc, curve } from './giftArt.js';

export const LIGHT = { w: '#f4f1ff', r: '#ff6b6b', g: '#6bf08a', u: '#5fa8ff', o: '#ffe9a3' };

export function drawCave(ctx, W, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, '#39407f'); g.addColorStop(1, '#130f36'); ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  const m = ctx.createRadialGradient(W * 0.8, 60, 20, W * 0.8, 60, 520); m.addColorStop(0, 'rgba(225,230,255,0.4)'); m.addColorStop(1, 'rgba(225,230,255,0)'); ctx.fillStyle = m; ctx.fillRect(0, 0, W, 640); circle(ctx, '#eef0ff', W * 0.8, 60, 44);
  for (let i = 0; i < 13; i++) { const x = i * W / 12, h = 60 + (i * 53) % 90; poly(ctx, '#1d1a49', [[x - 60, -4], [x + 60, -4], [x + 6, h]]); poly(ctx, '#0f0c2c', [[x - 90, WORLD_H + 4], [x + 80, WORLD_H + 4], [x + 10, WORLD_H - 40 - (i * 37) % 70]]); }
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const x = s ? W - 30 - i * 34 : 30 + i * 34, h = 80 + (i * 47) % 70; poly(ctx, ['#7d6be0', '#5fa8e8', '#c98af0'][i % 3], [[x - 16, WORLD_H], [x + 16, WORLD_H], [x + 12, WORLD_H - h], [x, WORLD_H - h - 24], [x - 12, WORLD_H - h]]); poly(ctx, 'rgba(255,255,255,0.25)', [[x - 10, WORLD_H], [x - 2, WORLD_H], [x - 2, WORLD_H - h], [x - 9, WORLD_H - h]]); }
  for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.25 + 0.35 * Math.sin(t * 1.4 + i * 2.1) ** 2; circle(ctx, '#cfd8ff', (i * 0.137 % 1) * W, (i * 0.219 % 1) * WORLD_H, 3); } ctx.globalAlpha = 1;
}
export function drawBeams(ctx, rays, at, t) {
  ctx.lineCap = 'round';
  for (const [w, a] of [[26, 0.16], [13, 0.4], [5, 1]]) for (const r of rays) { const p = at(r.x0, r.y0), q = at(r.x1, r.y1); ctx.globalAlpha = a * (0.9 + 0.1 * Math.sin(t * 5)); ctx.strokeStyle = w === 5 && r.tint !== 'w' ? '#ffffff' : LIGHT[r.tint]; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
/** A mirror or splitter lying along the x axis. */
export function drawPiece(ctx, split, t) {
  circle(ctx, 'rgba(140,150,230,0.28)', 0, 0, 44);
  if (split) { poly(ctx, 'rgba(190,240,255,0.75)', [[-42, 0], [0, -15], [42, 0], [0, 15]]); poly(ctx, 'rgba(255,255,255,0.7)', [[-42, 0], [0, -15], [0, 0]]); line(ctx, '#ffffff', 3, [[-42, 0], [42, 0]]); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3); circle(ctx, '#fff', 0, 0, 5); ctx.globalAlpha = 1; } else { line(ctx, '#c98a3a', 19, [[-34, 0], [34, 0]]); line(ctx, '#e8f4ff', 10, [[-34, 0], [34, 0]]); line(ctx, '#9fd0f5', 3, [[-30, 2], [30, 2]]); circle(ctx, '#ffd23f', -38, 0, 7); circle(ctx, '#ffd23f', 38, 0, 7); }
}
export function drawSource(ctx, a, t) { circle(ctx, 'rgba(255,255,255,0.18)', 0, 0, 46 + Math.sin(t * 3) * 3); circle(ctx, '#dfe3ff', 0, 0, 32); circle(ctx, '#c3c9f2', -9, -8, 7); circle(ctx, '#c3c9f2', 10, 9, 9); circle(ctx, '#c3c9f2', 9, -12, 4); ctx.save(); ctx.rotate(a); poly(ctx, '#ffffff', [[36, -11], [50, 0], [36, 11]]); ctx.restore(); }
export function drawTint(ctx, c, t) { const k = LIGHT[{ R: 'r', G: 'g', U: 'u' }[c]]; ctx.globalAlpha = 0.35 + 0.12 * Math.sin(t * 2); circle(ctx, k, 0, 0, 42); ctx.globalAlpha = 0.9; poly(ctx, k, [[0, -36], [24, -14], [24, 14], [0, 36], [-24, 14], [-24, -14]]); ctx.globalAlpha = 1; poly(ctx, 'rgba(255,255,255,0.45)', [[0, -36], [-24, -14], [-24, 14], [0, 0]]); }
export function drawPool(ctx, id, t) { const c = id === '1' ? '#8f7bff' : '#3fd0c0'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.35 + i * 0.25; arc(ctx, i === 2 ? '#fff' : c, 6, 0, 0, 40 - i * 12 + Math.sin(t * 3 + i) * 2, t * (i % 2 ? -1 : 1) * 1.5, t * (i % 2 ? -1 : 1) * 1.5 + 4.8); } ctx.globalAlpha = 1; }
export function drawRockCell(ctx, seed) { curve(ctx, '#4a4680', -44, 34, [-52, -20, -14, -40], [34, -46, 44, 4], [50, 40, -44, 34]); curve(ctx, '#625da0', -34, 6, [-36, -22, -10, -32], [14, -34, 24, -14], [0, -14, -34, 6]); circle(ctx, '#35316a', 14 - seed % 9, 14, 6); }
/** A sleeper: grey and curled up until its light comes (k 0..1). Its lantern shows the colour it wants. */
export function drawSleeper(ctx, want, kind, k, t, dance) {
  const c = LIGHT[want], hop = dance ? -Math.abs(Math.sin(t * 7)) * 14 : 0; ctx.translate(0, hop);
  if (k > 0) { ctx.globalAlpha = 0.35 * k; circle(ctx, c, 0, 0, 52 + Math.sin(t * 3) * 3); ctx.globalAlpha = 1; }
  const body = k > 0.5 ? c : '#7a7ca8', dark = '#2a2550';
  if (kind % 4 === 0) { for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); for (let i = 0; i < 3; i++) line(ctx, k > 0.5 ? '#ff9ac2' : '#8f8fb8', 6, [[24, -6 + i * 4], [40, -20 + i * 12 + Math.sin(t * 2 + i) * 2]]); ctx.restore(); } } else if (kind % 4 === 1) { for (const s of [-1, 1]) oval(ctx, body, s * 17, -28, 10, 18, s * 0.35); } else if (kind % 4 === 2) { for (const s of [-1, 1]) curve(ctx, body, s * 20, -2, [s * 54, -28 - k * 8, s * 46, 12], [s * 34, 6, s * 20, 16]); } else for (let i = 0; i < 5; i++) { const a = Math.PI + 0.4 + i * 0.58; poly(ctx, body, [[Math.cos(a - 0.2) * 24, Math.sin(a - 0.2) * 24], [Math.cos(a) * 42, Math.sin(a) * 42], [Math.cos(a + 0.2) * 24, Math.sin(a + 0.2) * 24]]); }
  circle(ctx, body, 0, 2, 30); oval(ctx, 'rgba(255,255,255,0.4)', 0, 14, 17, 12);
  if (k > 0.5) { for (const s of [-1, 1]) { circle(ctx, '#fff', s * 11, -3, 8); circle(ctx, dark, s * 11 + 1, -2, 5); } arc(ctx, dark, 3.4, 0, 6, 7, 0.3, 2.84); } else { for (const s of [-1, 1]) arc(ctx, dark, 3.4, s * 11, -4, 6, 0.3, 2.84); ctx.fillStyle = '#dfe3ff'; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('z', 26, -26 + Math.sin(t * 2) * 3); if (want !== 'o') { circle(ctx, '#fff', -30, 28, 13); circle(ctx, c, -30, 28, 10); } }
}
