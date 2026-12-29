/** Artwork for The Salty Snail, a diner in a sunken ship. */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';
import { drawFishAt, drawShark } from './minigameArt.js';
import { drawCrab } from './towerArt.js';
import { DISHES } from '../data/diner.js';

export function drawDiner(ctx, W, t) {
  ctx.fillStyle = '#6b4630'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#74502f' : '#7d5636'; ctx.fillRect(-2, i * 82, W + 4, 78); }
  ctx.fillStyle = 'rgba(50,28,14,0.5)'; for (let i = 0; i < 24; i++) ctx.fillRect((i * 397) % W, Math.floor((i * 5) % 8) * 82, 5, 78);
  // portholes onto the sea
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * W / 5, y = 318;
    circle(ctx, '#c98a2b', x, y, 92); circle(ctx, '#ffc85c', x, y, 84); circle(ctx, '#3fb4d6', x, y, 72);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 72, 0, TAU); ctx.clip();
    ctx.fillStyle = '#2b8fb5'; ctx.beginPath(); ctx.arc(x - 24, y + 74, 48, 0, TAU); ctx.arc(x + 42, y + 82, 44, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < 3; k++) { const p = (t * 0.25 + k / 3 + i * 0.2) % 1; ctx.beginPath(); ctx.arc(x - 26 + k * 26, y + 74 - p * 148, 7 - k, 0, TAU); ctx.fill(); } ctx.restore();
  }
  // fairy lights
  ctx.strokeStyle = '#3a2214'; ctx.lineWidth = 4; ctx.beginPath(); for (let s = 0; s < 4; s++) { ctx.moveTo(s * W / 4, 176); ctx.quadraticCurveTo((s + 0.5) * W / 4, 232, (s + 1) * W / 4, 176); } ctx.stroke();
  for (let s = 0; s < 4; s++) for (let i = 1; i < 7; i++) { const k = i / 7; circle(ctx, ['#ffd23f', '#ff7a8f', '#7ff0d8', '#8fb6ff'][(i + s) % 4], (s + k) * W / 4, 182 + 112 * k * (1 - k), 9 + Math.sin(t * 3 + i + s) * 1.5); }
}

export function drawTable(ctx, x, y) {
  ctx.fillStyle = '#4a2c18'; ctx.fillRect(x - 13, y + 14, 26, 70);
  fillEll(ctx, '#a3642f', x, y + 16, 134, 26); fillEll(ctx, '#d99a5b', x, y + 7, 134, 26); fillEll(ctx, 'rgba(255,255,255,0.18)', x - 30, y + 1, 60, 8);
}

export function drawCounterTop(ctx, W, y) {
  ctx.fillStyle = '#2f7f8f'; ctx.fillRect(-2, y + 24, W + 4, WORLD_H - y); ctx.fillStyle = '#e9f5f2'; ctx.fillRect(-2, y, W + 4, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; for (let x = 0; x < W; x += 120) ctx.fillRect(x, y + 26, 60, WORLD_H - y);
}

/** A steaming bowl of soup. */
function bowl(ctx, x, y, s, color, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const k of [-10, 6]) { ctx.beginPath(); ctx.moveTo(k, -14); ctx.quadraticCurveTo(k + 8 + Math.sin(t * 3 + k) * 4, -22, k, -31); ctx.stroke(); }
  ctx.fillStyle = '#4fa3c7'; ctx.beginPath(); ctx.moveTo(-30, -4); ctx.quadraticCurveTo(-26, 26, 0, 26); ctx.quadraticCurveTo(26, 26, 30, -4); ctx.fill(); fillEll(ctx, '#eaf6fb', 0, -4, 30, 10); fillEll(ctx, color, 0, -4, 25, 7); circle(ctx, 'rgba(255,255,255,0.6)', -8, -5, 3);
  ctx.restore();
}

/** The soup pot; soup = { food, k: 0..1 cooked, left: bowls } or null. */
export function drawPot(ctx, x, y, r, soup, t) {
  ctx.fillStyle = `rgb(255,${120 + Math.sin(t * 8) * 30},50)`; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * 0.34 - r * 0.15, y + 66); ctx.lineTo(x + i * r * 0.34, y + 40 + Math.sin(t * 9 + i) * 6); ctx.lineTo(x + i * r * 0.34 + r * 0.15, y + 66); ctx.fill(); }
  ctx.fillStyle = '#3b4654'; ctx.beginPath(); ctx.moveTo(x - r, y - 26); ctx.quadraticCurveTo(x - r * 1.05, y + 48, x, y + 48); ctx.quadraticCurveTo(x + r * 1.05, y + 48, x + r, y - 26); ctx.fill(); fillEll(ctx, '#66778a', x, y - 26, r, r * 0.3);
  fillEll(ctx, !soup ? '#26303d' : soup.food === 'carrot' ? '#ff9a3c' : '#c9a27a', x, y - 26, r * 0.84, r * 0.22);
  if (!soup) return;
  if (soup.k < 1) {
    for (let i = 0; i < 4; i++) { const p = (t * 1.4 + i / 4) % 1; circle(ctx, `rgba(255,255,255,${0.8 * (1 - p)})`, x + Math.sin(i * 5) * r * 0.5, y - 28 - p * 30, 5 + p * 5); }
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x, y - 78, 21, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - 78, 21, -Math.PI / 2, -Math.PI / 2 + TAU * soup.k); ctx.stroke();
  } else for (let i = 0; i < soup.left; i++) bowl(ctx, x + (i - (soup.left - 1) / 2) * r * 0.9, y - 66 + Math.sin(t * 6) * 3, r / 78, soup.food === 'carrot' ? '#ff9a3c' : '#c9a27a', t);
}

/** One ingredient, about 60 wide at scale 1. A "+" at the end means grilled. */
export function drawFood(ctx, id, x, y, s, t = 0) {
  const done = id.endsWith('+'); const k = id.replace(/[+~]/, '');
  if (id.endsWith('~')) { bowl(ctx, x, y, s, k === 'carrot' ? '#ff9a3c' : '#c9a27a', t); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  if (k === 'kelp') { for (const [a, c] of [[-0.5, '#3f9e57'], [0, '#6fc46a'], [0.5, '#4fae5c']]) { ctx.save(); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-22, 0, 0, -30); ctx.quadraticCurveTo(22, 0, 0, 26); ctx.fill(); ctx.restore(); } }
  if (k === 'apple') { circle(ctx, '#e8564a', 0, 3, 24); fillEll(ctx, '#ffb3a6', -8, -6, 7, 5, -0.5); ctx.strokeStyle = '#4f7a2f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(5, -30); ctx.stroke(); }
  if (k === 'juice') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-19, -24, 38, 52); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(-15, -12, 30, 36); circle(ctx, '#ffd9a0', -5, 8, 4); circle(ctx, '#ffd9a0', 6, 0, 3); ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(5, 10); ctx.lineTo(14, -38); ctx.stroke(); }
  if (k === 'bun') { ctx.fillStyle = '#e6a04f'; ctx.beginPath(); ctx.arc(0, 4, 29, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#f2c07a'; ctx.fillRect(-29, 6, 58, 16); for (const [a, b] of [[-13, -9], [0, -16], [13, -9]]) fillEll(ctx, '#fff3cf', a, b, 4, 2.5, 0.4); }
  if (k === 'patty') { fillEll(ctx, done ? '#6b3a1c' : '#d9707a', 0, 0, 29, 17); fillEll(ctx, done ? '#8a5228' : '#f0989f', 0, -4, 25, 12); if (done) { ctx.strokeStyle = '#4a2410'; ctx.lineWidth = 4; for (const q of [-11, 0, 11]) { ctx.beginPath(); ctx.moveTo(q - 5, -11); ctx.lineTo(q + 5, 4); ctx.stroke(); } } }
  if (k === 'shrimp') { ctx.strokeStyle = done ? '#ff7a4a' : '#b7c3cc'; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(-2, 2, 16, 0.7, 4.9); ctx.stroke(); circle(ctx, '#26303d', 7, -13, 4); if (done) { ctx.strokeStyle = '#ffd0b0'; ctx.lineWidth = 4; for (const a of [1.6, 2.6, 3.6]) { ctx.beginPath(); ctx.moveTo(-2 + Math.cos(a) * 10, 2 + Math.sin(a) * 10); ctx.lineTo(-2 + Math.cos(a) * 23, 2 + Math.sin(a) * 23); ctx.stroke(); } } }
  if (k === 'carrot') { ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(0, -22, 14, -10); ctx.lineTo(2, 31); ctx.lineTo(-3, 31); ctx.fill(); ctx.strokeStyle = '#4fa85a'; ctx.lineWidth = 7; for (const q of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(q, -31); ctx.stroke(); } ctx.strokeStyle = '#d96a18'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, 1); ctx.moveTo(1, 12); ctx.lineTo(7, 11); ctx.stroke(); }
  if (k === 'mush') { ctx.fillStyle = '#f3e6d2'; ctx.fillRect(-9, 0, 18, 26); ctx.fillStyle = '#a86ad0'; ctx.beginPath(); ctx.arc(0, 2, 28, Math.PI, 0); ctx.fill(); circle(ctx, '#ead2ff', -12, -10, 5); circle(ctx, '#ead2ff', 8, -14, 6); circle(ctx, '#ead2ff', 17, -4, 4); }
  if (k === 'coal') { fillEll(ctx, '#2a2422', 0, 0, 27, 16); for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; ctx.fillStyle = `rgba(60,55,55,${0.6 * (1 - p)})`; ctx.beginPath(); ctx.arc(Math.sin(i * 4 + p * 4) * 12, -14 - p * 52, 9 + p * 12, 0, TAU); ctx.fill(); } }
  ctx.restore();
}

/** A finished dish. */
export function drawDish(ctx, id, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (id === 'juice') { drawFood(ctx, 'juice', 0, 0, 1.1); ctx.restore(); return; }
  if (id === 'fizz') { drawFood(ctx, 'juice', -9, 2, 1); drawFood(ctx, 'apple', 21, 14, 0.55); ctx.restore(); return; }
  if (id === 'soup') { drawFood(ctx, 'carrot~', 0, 2, 1.25); ctx.restore(); return; }
  if (id === 'chowder') { drawFood(ctx, 'bun', 26, 12, 0.6); drawFood(ctx, 'mush~', -10, 2, 1.15); ctx.restore(); return; }
  if (id === 'stew') { drawFood(ctx, 'carrot~', 0, 4, 1.25); drawFood(ctx, 'shrimp+', 2, -10, 0.62); ctx.restore(); return; }
  fillEll(ctx, '#ffffff', 0, 20, 48, 13); fillEll(ctx, '#d5e4ec', 0, 19, 36, 8);
  if (id === 'platter') { drawFood(ctx, 'patty+', -17, 4, 0.85); drawFood(ctx, 'shrimp+', 17, -1, 0.7); drawFood(ctx, 'apple', 2, 11, 0.42); }
  else if (id === 'sandwich') { ctx.fillStyle = '#f2c07a'; ctx.beginPath(); ctx.ellipse(0, 14, 31, 8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5cc46b'; ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-30 + i * 10, i % 2 ? 8 : 1); ctx.stroke(); ctx.fillStyle = '#e6a04f'; ctx.beginPath(); ctx.arc(0, 1, 29, Math.PI, 0); ctx.fill(); }
  else if (id === 'salad' || id === 'feast') { for (const [a, b] of [[-16, 4], [0, -2], [16, 4]]) drawFood(ctx, 'kelp', a, b, 0.62); drawFood(ctx, 'apple', -7, 9, 0.42); drawFood(ctx, 'apple', 14, 11, 0.36); if (id === 'feast') drawFood(ctx, 'shrimp+', 2, -8, 0.72); }
  else {
    ctx.fillStyle = '#f2c07a'; ctx.beginPath(); ctx.ellipse(0, 12, 31, 9, 0, 0, TAU); ctx.fill();
    if (id === 'roll') { drawFood(ctx, 'shrimp+', -10, -2, 0.62); drawFood(ctx, 'shrimp+', 13, -2, 0.62); } else drawFood(ctx, 'patty+', 0, 3, 1);
    if (id === 'deluxe') { ctx.strokeStyle = '#5cc46b'; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-30 + i * 10, i % 2 ? -1 : -9); ctx.stroke(); }
    ctx.fillStyle = '#e6a04f'; ctx.beginPath(); ctx.arc(0, id === 'deluxe' ? -10 : -7, 29, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}

/** Speech bubble with the dishes still wanted and what goes into the first one. */
export function drawOrder(ctx, x, y, dishes, k, t) {
  const n = dishes.length, cols = Math.min(4, n), rows = Math.ceil(n / 4), one = n === 1, cw = one ? 150 : 62, h = one ? 118 : 22 + rows * 58, w = Math.max(150, cols * cw + 24);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, w / 2 + 14, h / 2 + 12, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 18, y + h / 2 - 4); ctx.lineTo(x + 18, y + h / 2 - 4); ctx.lineTo(x, y + h / 2 + 32); ctx.fill();
  if (one) {
    drawDish(ctx, dishes[0], x, y - 20, 1);
    const need = DISHES[dishes[0]].need; if (need.length > 1) need.forEach((f, i) => drawFood(ctx, f, x + (i - (need.length - 1) / 2) * 42, y + 32, 0.55));
  } else dishes.forEach((d, i) => { const r = Math.floor(i / 4), inRow = Math.min(4, n - r * 4); drawDish(ctx, d, x + (i % 4 - (inRow - 1) / 2) * cw, y + (r - (rows - 1) / 2) * 58, 0.62); });
  if (k !== null) { // patience ring
    ctx.lineWidth = 10; ctx.strokeStyle = k > 0.5 ? '#5cc46b' : k > 0.25 ? '#ffb91f' : (Math.sin(t * 14) > 0 ? '#ff4a4a' : '#ff9a8a');
    ctx.beginPath(); ctx.ellipse(x, y, w / 2 + 14, h / 2 + 12, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  }
}

/** A guest sitting at (x, y). mood 0 angry … 1 happy; swell 0..1 only for the pufferfish. */
export function drawGuest(ctx, g, x, y, mood, t, swell = 0) {
  const shake = mood < 0.25 ? Math.sin(t * 30) * 4 : 0, bob = Math.sin(t * 2 + x) * 5; x += shake; y += bob;
  if (g.kind === 'crab') { ctx.save(); ctx.translate(x, y + 24); ctx.scale(2, 2); drawCrab(ctx, 0, 24, t * (mood < 0.4 ? 2 : 0.7)); ctx.restore(); return; }
  if (g.kind === 'turtle') { drawFishAt(ctx, 'paddle_turtle', x, y, 1.7, 1, t * 0.4); ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 4; for (const q of [48, 72]) { ctx.beginPath(); ctx.arc(x + q, y - 12, 11, 0, TAU); ctx.stroke(); } return; }
  if (g.kind === 'puffer') { drawFishAt(ctx, 'puffer_pom', x, y - swell * 14, 1.3 + swell * 1.25, 1, t, { puff: swell }); return; }
  if (g.kind === 'shark') { drawShark(ctx, x, y - 10, 1.15, 1, t, { open: 0.15 }); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + 44, y + 26); ctx.lineTo(x + 96, y + 20); ctx.lineTo(x + 70, y + 66); ctx.fill(); return; }
  if (g.kind === 'critic') { y += 26; drawFishAt(ctx, 'pearlback_grouper', x, y, 1.4, 1, t); ctx.fillStyle = '#26303d'; ctx.fillRect(x - 6, y - 118, 66, 50); ctx.fillRect(x - 24, y - 72, 102, 11); ctx.fillStyle = '#d8503f'; ctx.fillRect(x - 6, y - 84, 66, 10); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + 50, y - 12, 19, 0, TAU); ctx.moveTo(x + 50, y + 8); ctx.lineTo(x + 40, y + 50); ctx.stroke(); return; }
  if (g.kind === 'pony') { drawFishAt(ctx, 'curly_seahorse', x, y - 4, 1.9, 1, t); ctx.fillStyle = '#c98a4e'; ctx.fillRect(x - 58, y + 8, 38, 32); ctx.fillStyle = '#a86c34'; ctx.fillRect(x - 58, y + 8, 38, 9); return; }
  if (g.kind === 'angler') { drawFishAt(ctx, 'lantern_angler', x, y, 1.5, 1, g.awake ? t : t * 0.3); if (!g.awake) { ctx.fillStyle = '#6fa8ff'; ctx.beginPath(); ctx.moveTo(x - 34, y - 56); ctx.lineTo(x + 36, y - 60); ctx.lineTo(x - 40, y - 112); ctx.fill(); circle(ctx, '#ffffff', x - 42, y - 112, 11); } return; }
  if (g.kind === 'clam') {
    const o = swell ? 0.03 : 0.42 + Math.sin(t * 2) * 0.05;
    if (!swell) { circle(ctx, '#fff6df', x, y + 6, 26); eye(ctx, x - 9, y, 8, 0); eye(ctx, x + 10, y, 8, 0); ctx.strokeStyle = '#8f62b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + 11, 7, 0.3, Math.PI - 0.3); ctx.stroke(); }
    for (const q of [-1, 1]) { ctx.save(); ctx.translate(x, y + 30); ctx.scale(1, q); ctx.translate(0, q < 0 ? o * 92 : 0); ctx.fillStyle = q < 0 ? '#c79be8' : '#a877d0'; ctx.beginPath(); ctx.moveTo(-86, 0); for (let i = 0; i <= 8; i++) { const a = Math.PI - i * Math.PI / 8; ctx.quadraticCurveTo(Math.cos(a + 0.2) * 92, Math.sin(a + 0.2) * 60, Math.cos(a) * 84, Math.sin(a) * 50); } ctx.fill(); ctx.restore(); }
    return;
  }
  if (g.kind === 'royal') { drawFishAt(ctx, 'velvet_manta', x, y + 6, 1.55, 1, t); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x - 4, y - 28); ctx.lineTo(x - 10, y - 70); ctx.lineTo(x + 10, y - 52); ctx.lineTo(x + 25, y - 78); ctx.lineTo(x + 40, y - 52); ctx.lineTo(x + 60, y - 70); ctx.lineTo(x + 54, y - 28); ctx.fill(); circle(ctx, '#ff5d8f', x + 25, y - 42, 6); return; }
  if (g.kind === 'octopus') {
    ctx.strokeStyle = '#d9628f'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 27; ctx.beginPath(); ctx.moveTo(x + a * 0.4, y + 20); ctx.quadraticCurveTo(x + a, y + 30, x + a * 1.15, y + 62 + Math.sin(t * 4 + i) * 9); ctx.stroke(); }
    fillEll(ctx, '#ff85ad', x, y - 12, 60, 64); eye(ctx, x - 21, y - 14, 13, 0); eye(ctx, x + 21, y - 14, 13, 0); ctx.strokeStyle = '#8f2f55'; ctx.lineWidth = 5; ctx.beginPath(); if (mood > 0.4) ctx.arc(x, y + 8, 12, 0.2, Math.PI - 0.2); else ctx.arc(x, y + 22, 12, Math.PI + 0.3, -0.3); ctx.stroke(); return;
  }
  if (g.kind === 'party') {
    [[-66, 14, 0.75], [66, 14, 0.75], [0, -4, 1.05]].forEach(([a, b, s], i) => { drawFishAt(ctx, g.sp3[i], x + a, y + b - Math.abs(Math.sin(t * 5 + i)) * 12, s, i === 1 ? -1 : 1, t); ctx.fillStyle = ['#ff5d8f', '#4fb3e8', '#ffd23f'][i]; const q = y + b - 34 * s - Math.abs(Math.sin(t * 5 + i)) * 12; ctx.beginPath(); ctx.moveTo(x + a - 17, q); ctx.lineTo(x + a + 17, q); ctx.lineTo(x + a, q - 44); ctx.fill(); });
    return;
  }
  drawFishAt(ctx, g.sp, x, y, 1.35, 1, t, { happy: mood > 0.35 });
}

export function drawGrill(ctx, x, y, w, t) {
  ctx.fillStyle = '#4a3038'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 26, y + 90); ctx.lineTo(x - w / 2 + 10, y - 26); ctx.lineTo(x + w / 2 - 10, y - 26); ctx.lineTo(x + w / 2 + 26, y + 90); ctx.fill();
  ctx.fillStyle = `rgb(255,${110 + Math.sin(t * 6) * 26},50)`; ctx.fillRect(x - w / 2 + 14, y - 16, w - 28, 36);
  ctx.strokeStyle = '#1f1a1e'; ctx.lineWidth = 7; for (let i = 0; i <= 8; i++) { const q = x - w / 2 + 16 + i * (w - 32) / 8; ctx.beginPath(); ctx.moveTo(q, y - 20); ctx.lineTo(q, y + 22); ctx.stroke(); }
}
