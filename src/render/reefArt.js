/** Artwork for Reef Rescue: a reef that goes from faded to alive, and the special pieces. */
import { TAU, mixHex } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';

const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const PLACE = [
  { top: '#86e6f2', bottom: '#2a9fc0', sand: '#f0d9a0', coral: ['#ff7a9a', '#ffb04d', '#c77dff'] },
  { top: '#a6e6bf', bottom: '#2c8a7c', sand: '#d8cf98', coral: ['#5cc46b', '#ffd34d', '#ff8a5c'] },
  { top: '#d5f0fb', bottom: '#5a97cc', sand: '#e6eef4', coral: ['#7fb8ff', '#c9a5ff', '#ff9ccb'] },
  { top: '#c3b4ee', bottom: '#4a4a94', sand: '#cdbd9c', coral: ['#ffc23d', '#ff6f91', '#5fd6c4'] },
  { top: '#9fd8d2', bottom: '#2d6f7d', sand: '#cbb28a', coral: ['#ffb04d', '#5fd0ff', '#ff7a6a'] },
  { top: '#b9a6e6', bottom: '#38306e', sand: '#a99cc2', coral: ['#c77dff', '#7ff0d8', '#ff8fc0'] },
  { top: '#ffd3e0', bottom: '#b0568f', sand: '#ffe3cf', coral: ['#ff5d8f', '#ffd34d', '#ff9c6a'] },
  { top: '#7d8fe0', bottom: '#1f2560', sand: '#c8cbe8', coral: ['#fff0a8', '#9ec7ff', '#d3a6ff'] },
];
const FADED = '#a9b4ba';

/** One clump of coral; `alive` 0..1 blends from grey to full colour. */
export function drawPatch(ctx, x, y, place, alive, seed, t, s = 1) {
  const cs = PLACE[place].coral;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const c = mixHex(FADED, cs[(i + seed) % 3], alive), dx = (i - 2) * 30, h = 40 + hash(seed * 7 + i) * 46, sway = Math.sin(t * 1.6 + i + seed) * 7 * alive;
    if (i % 2) { ctx.strokeStyle = c; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(dx, 30); ctx.quadraticCurveTo(dx, -h * 0.3, dx + sway, -h); ctx.moveTo(dx, 0); ctx.lineTo(dx + 20 + sway, -h * 0.55); ctx.stroke(); }
    else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, 6, 22 + hash(seed + i) * 10, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(dx - 7, -3, 7, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

export function drawReefScene(ctx, W, place, alive, t) {
  const p = PLACE[place], g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, mixHex('#b9c8cf', p.top, 0.35 + alive * 0.65)); g.addColorStop(1, mixHex('#5f7886', p.bottom, 0.35 + alive * 0.65));
  ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  for (let i = 0; i < 5; i++) { const x = W * (i + 0.3) / 5 + Math.sin(t * 0.3 + i) * 30; ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x + 100, -5); ctx.lineTo(x - 60, WORLD_H); ctx.lineTo(x - 240, WORLD_H); ctx.fill(); }
  ctx.fillStyle = mixHex('#c2c5bf', p.sand, alive); ctx.beginPath(); ctx.moveTo(-5, 860); ctx.quadraticCurveTo(W / 2, 800, W + 5, 860); ctx.lineTo(W + 5, WORLD_H + 5); ctx.lineTo(-5, WORLD_H + 5); ctx.fill();
  const n = Math.ceil(W / 190);
  for (let i = 0; i <= n; i++) drawPatch(ctx, i * W / n, 830 + (i % 2) * 14, place, alive, i, t, 1.25);
  // little fish come back as the reef recovers
  for (let i = 0; i < Math.round(alive * 9); i++) {
    const dir = i % 2 ? 1 : -1, x = ((hash(i) * W + dir * t * (30 + i * 5)) % (W + 100) + W + 100) % (W + 100) - 50, y = 240 + hash(i, 1) * 520;
    ctx.fillStyle = p.coral[i % 3]; ctx.beginPath(); ctx.ellipse(x, y, 17, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - dir * 13, y); ctx.lineTo(x - dir * 28, y - 10); ctx.lineTo(x - dir * 28, y + 10); ctx.fill(); circle(ctx, '#26303d', x + dir * 9, y - 2, 2.5);
  }
}

/** The body of a special piece, drawn behind (row, col, puffer) or instead of (rainbow, turtle) the treasure. */
export function drawPiece(ctx, kind, x, y, cell, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(cell / 104, cell / 104);
  if (kind === 'row' || kind === 'col') {
    if (kind === 'col') ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#3f7fcc'; ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(24, -20); ctx.quadraticCurveTo(-10, -40, -36, -8); ctx.lineTo(-50, -26); ctx.lineTo(-46, 0); ctx.lineTo(-50, 26); ctx.lineTo(-36, 8); ctx.quadraticCurveTo(-10, 40, 24, 20); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 50, 0); ctx.lineTo(s * 37, -8); ctx.lineTo(s * 37, 8); ctx.fill(); }
  } else if (kind === 'puffer') {
    ctx.fillStyle = '#ff9f43'; const r = 40 + Math.sin(t * 4) * 2; ctx.beginPath();
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; ctx.lineTo(Math.cos(a) * (i % 2 ? r : r + 11), Math.sin(a) * (i % 2 ? r : r + 11)); } ctx.fill(); circle(ctx, '#fff0cf', 0, 0, 33);
  } else if (kind === 'rainbow') {
    ['#ff6b6b', '#ffb04d', '#ffe26b', '#6fd98a', '#5fb6ff', '#b98aff'].forEach((c, i) => circle(ctx, c, 0, 0, 43 - i * 5 + Math.sin(t * 5 + i) * 1.5));
    circle(ctx, '#ffffff', 0, 0, 13); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 36, 3.6, 4.6); ctx.stroke();
  } else {
    const s = Math.sin(t * 5) * 3;
    fillEll(ctx, '#8fd16a', -28, 24 + s, 13, 9); fillEll(ctx, '#8fd16a', 20, 26 - s, 13, 9); circle(ctx, '#8fd16a', 36, 4, 17); eye(ctx, 40, 0, 7, 0);
    ctx.fillStyle = '#4f9a5a'; ctx.beginPath(); ctx.arc(-4, 14, 36, Math.PI, 0); ctx.fill(); ctx.fillRect(-42, 12, 76, 8); ctx.fillStyle = '#86c77a'; ctx.beginPath(); ctx.arc(-4, 8, 15, Math.PI, 0); ctx.fill(); circle(ctx, '#86c77a', -26, 4, 6); circle(ctx, '#86c77a', 18, 4, 6);
  }
  ctx.restore();
}

/** A locked treasure chest. */
export function drawLock(ctx, x, y, c) {
  ctx.save(); ctx.translate(x, y); ctx.scale(c / 104, c / 104);
  ctx.fillStyle = '#8a5a35'; ctx.fillRect(-42, -8, 84, 44); ctx.fillStyle = '#a97044'; ctx.beginPath(); ctx.moveTo(-42, -8); ctx.quadraticCurveTo(-40, -42, 0, -42); ctx.quadraticCurveTo(40, -42, 42, -8); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-42, -12, 84, 9); ctx.fillRect(-30, -34, 9, 70); ctx.fillRect(21, -34, 9, 70); circle(ctx, '#ffd23f', 0, 4, 15); circle(ctx, '#5a3a1c', 0, 1, 5); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-2.5, 2, 5, 10);
  ctx.restore();
}

/** A grumpy blob of ink. */
export function drawInk(ctx, x, y, c, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(c / 104, c / 104);
  ctx.fillStyle = '#4a2f73'; ctx.beginPath();
  for (let i = 0; i <= 20; i++) { const a = i * TAU / 20, r = 42 + Math.sin(a * 5 + t * 2) * 6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill();
  circle(ctx, 'rgba(255,255,255,0.22)', -16, -20, 9); eye(ctx, -13, -2, 10, 0); eye(ctx, 13, -2, 10, 0);
  ctx.strokeStyle = '#d3b6ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 27, 10, Math.PI + 0.4, -0.4); ctx.stroke();
  ctx.restore();
}

export function drawWeed(ctx, x, y, c, layers, t) {
  ctx.fillStyle = layers > 1 ? 'rgba(30,110,60,0.62)' : 'rgba(70,170,90,0.45)'; ctx.fillRect(x + 2, y + 2, c - 4, c - 4);
  ctx.strokeStyle = layers > 1 ? '#1f7a44' : '#3f9e57'; ctx.lineWidth = c * 0.075; ctx.lineCap = 'round';
  for (let i = 0; i < 3 + (layers > 1 ? 2 : 0); i++) { const q = x + c * (0.16 + i * (layers > 1 ? 0.17 : 0.34)), s = Math.sin(t * 2 + i) * c * 0.07; ctx.beginPath(); ctx.moveTo(q, y + c - 4); ctx.quadraticCurveTo(q - s, y + c * 0.5, q + s, y + c * 0.14); ctx.stroke(); }
}

export function drawIce(ctx, x, y, c) {
  const r = c * 0.45;
  ctx.fillStyle = 'rgba(190,232,255,0.6)'; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = c * 0.05; ctx.strokeRect(x - r, y - r, r * 2, r * 2);
  ctx.beginPath(); ctx.moveTo(x - r * 0.7, y - r * 0.2); ctx.lineTo(x - r * 0.2, y - r * 0.7); ctx.moveTo(x - r * 0.6, y + r * 0.3); ctx.lineTo(x + r * 0.3, y - r * 0.6); ctx.stroke();
}
