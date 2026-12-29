/** Artwork for Abyss Expedition: zones, caves, chests, relics and the kraken. */
import { TAU, mixHex } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';
import { drawDecoy } from './runnerArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { ZONE_H } from '../data/abyss.js';

const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export const ZONE_LOOK = [
  { water: ['#55d3e8', '#2b9cc4'], wall: '#d99a6c', edge: '#f0b98a' },
  { water: ['#2b8fb5', '#1c5f86'], wall: '#5d4a3c', edge: '#7d6450' },
  { water: ['#3a4f9a', '#33307a'], wall: '#3d3570', edge: '#6a5cb8' },
  { water: ['#235a5c', '#123a45'], wall: '#4b5a4a', edge: '#7a8a68' },
  { water: ['#0d2440', '#040a18'], wall: '#101a2c', edge: '#26395a' },
  { water: ['#1a2760', '#3f3288'], wall: '#7d789c', edge: '#d6d1f0' },
];

/** Water and far shapes; cam is the world y at the top of the screen. */
export function drawAbyssBack(ctx, W, cam, t, zones = 5) {
  const at = (y) => { const z = Math.max(0, Math.min(zones - 0.001, y / ZONE_H)), i = Math.floor(z), k = z - i, a = ZONE_LOOK[i].water, b = ZONE_LOOK[Math.min(zones - 1, i + 1)].water; return k < 0.8 ? mixHex(a[0], a[1], k / 0.8) : mixHex(a[1], b[0], (k - 0.8) / 0.2); };
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, at(cam)); g.addColorStop(1, at(cam + WORLD_H));
  ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  ctx.save(); ctx.translate(0, -cam * 0.6);
  // one big shape per zone, at 60% of the scroll speed
  ZONE_LOOK.slice(0, zones).forEach((look, i) => {
    const y = (i + 0.55) * ZONE_H * 0.6 + 260;
    if (y < cam * 0.6 - 700 || y > cam * 0.6 + WORLD_H + 700) return;
    ctx.save(); ctx.translate(W / 2, y); ctx.globalAlpha = 0.3; ctx.fillStyle = look.edge; ctx.strokeStyle = look.edge; ctx.lineCap = 'round';
    if (i === 0) for (let k = -3; k <= 3; k++) { ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(k * 170, 300); ctx.lineTo(k * 170, 60 + Math.abs(k) * 40); ctx.moveTo(k * 170, 180); ctx.lineTo(k * 170 + 66, 90); ctx.stroke(); }
    if (i === 1) { ctx.rotate(-0.12); ctx.beginPath(); ctx.moveTo(-520, 40); ctx.lineTo(560, 40); ctx.quadraticCurveTo(470, 300, 220, 320); ctx.lineTo(-300, 320); ctx.quadraticCurveTo(-480, 240, -520, 40); ctx.fill(); ctx.fillRect(-240, -420, 26, 470); ctx.fillRect(150, -330, 26, 380); ctx.beginPath(); ctx.moveTo(-210, -390); ctx.quadraticCurveTo(-30, -230, -210, -70); ctx.fill(); }
    if (i === 2) for (let k = -4; k <= 4; k++) { ctx.beginPath(); const h = 240 + hash(k + 9) * 330; ctx.moveTo(k * 140 - 60, 320); ctx.lineTo(k * 140 + k * 14, 320 - h); ctx.lineTo(k * 140 + 60, 320); ctx.fill(); }
    if (i === 3) { for (let k = -3; k <= 3; k++) { ctx.fillRect(k * 170 - 34, -120, 68, 440); ctx.fillRect(k * 170 - 50, -140, 100, 30); } ctx.beginPath(); ctx.moveTo(-640, -140); ctx.lineTo(0, -330); ctx.lineTo(640, -140); ctx.fill(); }
    if (i === 5) { ctx.globalAlpha = 0.55; circle(ctx, '#e9e4ff', 0, 60, 330); for (const [a, b, r] of [[-120, -30, 62], [110, 130, 80], [60, -120, 44], [-90, 200, 50]]) circle(ctx, '#bdb4e6', a, b, r); ctx.globalAlpha = 0.9; for (let k = 0; k < 30; k++) circle(ctx, '#ffffff', (hash(k, 7) - 0.5) * W, (hash(k, 8) - 0.5) * 1100, 2 + hash(k, 9) * 3 * (0.7 + 0.3 * Math.sin(t * 3 + k))); }
    if (i === 4) for (let k = 0; k < 26; k++) circle(ctx, k % 3 ? '#4a7fd0' : '#7ff0d8', (hash(k) - 0.5) * W, (hash(k, 1) - 0.5) * 900, 4 + Math.sin(t * 2 + k) * 2);
    ctx.restore();
  });
  ctx.restore();
}

/** Rock on both sides, coloured by zone, with zone decorations growing on its edges. */
export function drawAbyssWalls(ctx, W, walls, cam, t) {
  const y0 = Math.max(0, Math.floor(cam / 100) - 2), y1 = Math.min(walls.length - 1, y0 + 14);
  for (const side of [-1, 1]) {
    const X = (i) => (side < 0 ? walls[i].l : W - walls[i].r), out = side < 0 ? -10 : W + 10;
    for (let i = y0; i < y1; i++) {
      const look = ZONE_LOOK[Math.min(5, Math.floor(i * 100 / ZONE_H))];
      ctx.fillStyle = look.wall; ctx.beginPath(); ctx.moveTo(out, i * 100 - 1); ctx.lineTo(X(i), i * 100 - 1); ctx.lineTo(X(i + 1), i * 100 + 101); ctx.lineTo(out, i * 100 + 101); ctx.fill();
      ctx.strokeStyle = look.edge; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(i), i * 100); ctx.lineTo(X(i + 1), i * 100 + 100); ctx.stroke();
    }
    for (let i = y0; i < y1; i++) {
      if (hash(i, side + 3) < 0.45 || walls[i].cave) continue;
      const z = Math.min(4, Math.floor(i * 100 / ZONE_H)), x = X(i), y = i * 100, d = -side, s = 0.8 + hash(i, 4) * 0.5;
      ctx.save(); ctx.translate(x, y); ctx.scale(d * s, s);
      if (z === 0) { ctx.strokeStyle = ['#ff7a9a', '#ffb04d', '#c77dff'][i % 3]; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(40, -10, 58, -50 + Math.sin(t + i) * 6); ctx.moveTo(28, -10); ctx.lineTo(70, -8); ctx.stroke(); }
      else if (z === 1) { ctx.fillStyle = '#8a6a48'; ctx.save(); ctx.rotate(-0.3 + hash(i) * 0.5); ctx.fillRect(-10, -9, 110, 18); ctx.restore(); ctx.strokeStyle = '#3f7f5a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(50, 6); ctx.quadraticCurveTo(60 + Math.sin(t * 2 + i) * 8, 40, 48, 76); ctx.stroke(); }
      else if (z === 2) { for (const [a, h, c] of [[-0.5, 74, '#8f7dff'], [0.1, 96, '#6fd6ff'], [0.6, 60, '#c79bff']]) { ctx.save(); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(h, 0); ctx.lineTo(0, 13); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(h, 0); ctx.lineTo(0, -3); ctx.fill(); ctx.restore(); } }
      else if (z === 3) { ctx.fillStyle = '#93a07c'; ctx.fillRect(-10, -22, 74, 44); ctx.fillStyle = '#5c6a50'; circle(ctx, '#5c6a50', 22, -5, 6); circle(ctx, '#5c6a50', 44, -5, 6); ctx.fillRect(18, 9, 30, 5); }
      else { ctx.strokeStyle = '#8a3550'; ctx.lineWidth = 11; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-4, k * 16 - 16); ctx.lineTo(44 + k * 8 + Math.sin(t * 2 + k + i) * 5, k * 22 - 28); ctx.stroke(); circle(ctx, '#ff6f8f', 48 + k * 8, k * 22 - 28, 9); } }
      ctx.restore();
    }
  }
}

/** The hatch in the kraken's floor; `half` is half its width. */
export function drawHatch(ctx, x, y, half, open, t) {
  ctx.fillStyle = '#6a7488'; ctx.fillRect(x - half - 22, y - 12, 26, 102); ctx.fillRect(x + half - 4, y - 12, 26, 102);
  if (open) { const g = ctx.createLinearGradient(0, y - 230, 0, y + 90); g.addColorStop(0, 'rgba(214,205,255,0)'); g.addColorStop(1, `rgba(214,205,255,${0.6 + Math.sin(t * 2) * 0.08})`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - half, y + 90); ctx.lineTo(x + half, y + 90); ctx.lineTo(x + half + 60, y - 230); ctx.lineTo(x - half - 60, y - 230); ctx.fill(); return; }
  ctx.fillStyle = '#4d576b'; ctx.fillRect(x - half, y - 6, half * 2, 30); ctx.fillStyle = '#8a95ab'; for (let i = 0; i < 6; i++) circle(ctx, '#8a95ab', x - half + 22 + i * (half * 2 - 44) / 5, y + 8, 5);
  circle(ctx, '#c9a2ff', x, y - 4, 24 + Math.sin(t * 2) * 2); circle(ctx, '#241540', x, y - 8, 8); ctx.fillStyle = '#241540'; ctx.fillRect(x - 4, y - 6, 8, 16);
}

export function drawLoot(ctx, kind, x, y, s, t) {
  if (kind === 'moonpearl') { circle(ctx, 'rgba(214,205,255,0.4)', x, y, (21 + Math.sin(t * 4) * 2) * s); circle(ctx, '#f4f0ff', x, y, 14 * s); circle(ctx, '#c9bdf5', x + 4 * s, y + 4 * s, 7 * s); circle(ctx, '#ffffff', x - 5 * s, y - 5 * s, 4 * s); return; }
  if (kind === 'coins') { for (const [a, b] of [[-11, 5], [11, 5], [0, -6]]) drawTreasure(ctx, 'coin', x + a * s, y + b * s, s * 0.8, t); return; }
  if (kind !== 'idol' && kind !== 'crown') { drawTreasure(ctx, kind, x, y, s, t); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#ffc93d'; ctx.strokeStyle = '#a87410'; ctx.lineWidth = 2;
  if (kind === 'idol') { ctx.fillRect(-12, -12, 24, 26); ctx.strokeRect(-12, -12, 24, 26); circle(ctx, '#2fb58a', -5, -4, 3.4); circle(ctx, '#2fb58a', 5, -4, 3.4); ctx.fillStyle = '#a87410'; ctx.fillRect(-7, 5, 14, 4); ctx.fillStyle = '#ffc93d'; ctx.beginPath(); ctx.arc(0, -13, 9, Math.PI, 0); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(-20, -10); ctx.lineTo(-9, 0); ctx.lineTo(0, -16); ctx.lineTo(9, 0); ctx.lineTo(20, -10); ctx.lineTo(18, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); circle(ctx, '#ff5d8f', 0, 5, 3.6); circle(ctx, '#5fb6ff', -10, 6, 2.8); circle(ctx, '#5fb6ff', 10, 6, 2.8); }
  ctx.restore();
}

export function drawChest(ctx, x, y, open, t) {
  ctx.save(); ctx.translate(x, y);
  if (open) { circle(ctx, `rgba(255,225,120,${0.3 + Math.sin(t * 5) * 0.1})`, 0, -20, 74); }
  ctx.fillStyle = '#8a5226'; ctx.fillRect(-52, -22, 104, 52); ctx.fillStyle = '#ffc93d'; ctx.fillRect(-52, -22, 10, 52); ctx.fillRect(42, -22, 10, 52);
  ctx.save(); ctx.translate(-52, -22); if (open) ctx.rotate(-0.9); ctx.fillStyle = '#a3642f'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -36, 52, -36); ctx.quadraticCurveTo(98, -36, 104, 0); ctx.fill(); ctx.fillStyle = '#ffc93d'; ctx.fillRect(0, -7, 104, 7); ctx.restore();
  if (!open) { circle(ctx, '#ffc93d', 0, -8, 14); circle(ctx, '#5b3410', 0, -11, 4); ctx.fillStyle = '#5b3410'; ctx.fillRect(-2, -10, 4, 10); }
  ctx.restore();
}
export function drawKey(ctx, x, y, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); circle(ctx, 'rgba(255,240,150,0.35)', 0, 0, 40 + Math.sin(t * 5) * 4); ctx.rotate(0.5);
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-15, 0, 11, 0, TAU); ctx.moveTo(-4, 0); ctx.lineTo(26, 0); ctx.lineTo(26, 11); ctx.moveTo(15, 0); ctx.lineTo(15, 9); ctx.stroke(); ctx.restore();
}

/** Relics, about 60 units wide at scale 1. `dark` draws only a shadow for the ones not found yet. */
export function drawRelic(ctx, id, x, y, s, t, dark = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const c = (hex) => (dark ? '#31546b' : hex), E = (hex, a, b, r1, r2, q) => fillEll(ctx, c(hex), a, b, r1, r2, q), C = (hex, a, b, r) => circle(ctx, c(hex), a, b, r);
  const L = (hex, w, ...p) => { ctx.strokeStyle = c(hex); ctx.lineWidth = w; ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); };
  const P = (hex, ...p) => { ctx.fillStyle = c(hex); ctx.beginPath(); p.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill(); };
  if (id === 'bell') { P('#e0a63a', [-8, -22], [8, -22], [18, 12], [25, 18], [-25, 18], [-18, 12]); C('#a87410', 0, 23, 6); C('#e0a63a', 0, -25, 6); }
  if (id === 'lamp') { E('#ffc93d', -2, 6, 23, 12); P('#ffc93d', [14, 4], [32, -10], [24, 10]); C('#ffc93d', -4, -9, 7); ctx.strokeStyle = c('#c98a2b'); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-24, 4, 9, 1.2, 5); ctx.stroke(); E('#a87410', -2, 21, 14, 5); }
  if (id === 'mirror') { E('#c98a2b', 0, -7, 19, 22); E('#bfefff', 0, -7, 14, 17); L('#c98a2b', 9, [0, 14], [0, 29]); L('#ffffff', 3, [-6, -11], [3, -19]); }
  if (id === 'dice') { P('#ffffff', [-24, -6], [-2, -14], [8, 8], [-14, 18]); P('#ffd6d6', [6, -20], [26, -14], [21, 7], [1, 1]); for (const [a, b] of [[-14, -2], [-4, 6], [11, -11], [17, -5]]) C('#d8503f', a, b, 3); }
  if (id === 'flute') { L('#f0e4cc', 13, [-26, 14], [26, -14]); for (const q of [-10, 2, 14]) C('#7a6240', q, -q * 0.54, 3); }
  if (id === 'shellphone') { E('#ff9fb8', 0, 0, 19, 27); E('#ffe0e8', 0, -9, 12, 10); for (let i = 0; i < 6; i++) C('#b8506f', (i % 3 - 1) * 9, 8 + Math.floor(i / 3) * 9, 3); }
  if (id === 'moonstone') { C('#cfe0ff', 0, 0, 23); C('#ffffff', -7, -8, 7); ctx.strokeStyle = c('#8fa8f0'); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(2, 2, 14, -0.8, 1.6); ctx.stroke(); }
  if (id === 'comet') { P('#bfe6f5', [-19, -18], [19, -18], [22, 26], [-22, 26]); C('#ffe26b', 5, 9, 9); L('#ffe26b', 5, [0, 4], [-12, -9]); ctx.fillStyle = c('#a9743f'); ctx.fillRect(-15, -28, 30, 10); }
  if (id === 'rocket') { P('#e2574c', [0, -29], [12, -8], [12, 14], [-12, 14], [-12, -8]); P('#8fa3b5', [-12, 4], [-23, 20], [-12, 16]); P('#8fa3b5', [12, 4], [23, 20], [12, 16]); C('#bfefff', 0, -5, 6); P('#ffc93d', [-7, 16], [7, 16], [0, 29]); }
  if (id === 'owl') { E('#c5d0dc', 0, 3, 20, 24); P('#c5d0dc', [-18, -12], [-15, -28], [-4, -18]); P('#c5d0dc', [18, -12], [15, -28], [4, -18]); C('#ffffff', -8, -7, 8); C('#ffffff', 8, -7, 8); C('#26303d', -8, -7, 4); C('#26303d', 8, -7, 4); P('#ffb03d', [-4, 0], [4, 0], [0, 8]); }
  if (id === 'hourglass') { P('#bfe6f5', [-15, -22], [15, -22], [2, 0], [15, 22], [-15, 22], [-2, 0]); P('#ffc93d', [-9, 20], [9, 20], [0, 8]); L('#a9743f', 7, [-19, -25], [19, -25]); L('#a9743f', 7, [-19, 25], [19, 25]); }
  if (id === 'crownlet') { P('#d9d2ff', [-24, 16], [-27, -14], [-12, 0], [0, -24], [12, 0], [27, -14], [24, 16]); C('#8f7dff', 0, 6, 6); C('#ffffff', 0, -24, 5); C('#ffffff', -27, -14, 4); C('#ffffff', 27, -14, 4); }
  if (id === 'conch') { E('#ffb08a', 0, 0, 27, 18, -0.4); E('#ffe0cc', 9, 3, 12, 8, -0.4); C('#ff8f6b', -20, 10, 8); }
  if (id === 'compass') { C('#c98a2b', 0, 0, 26); C('#fff6df', 0, 0, 20); P('#e2574c', [0, -16], [5, 0], [-5, 0]); P('#3f6fb0', [0, 16], [5, 0], [-5, 0]); }
  if (id === 'mask') { E('#4fb58a', 0, 0, 22, 28); E('#1f4a3a', -8, -6, 5, 7); E('#1f4a3a', 8, -6, 5, 7); ctx.strokeStyle = c('#1f4a3a'); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 6, 10, 0.2, Math.PI - 0.2); ctx.stroke(); }
  if (id === 'goblet') { P('#ffc93d', [-20, -26], [20, -26], [8, 4], [4, 20], [16, 27], [-16, 27], [-4, 20], [-8, 4]); C('#5fd6c4', 0, -12, 6); }
  if (id === 'anchor') { L('#8fa3b5', 8, [0, -18], [0, 22]); L('#8fa3b5', 7, [-13, -8], [13, -8]); ctx.beginPath(); ctx.arc(0, 2, 21, 0.3, Math.PI - 0.3); ctx.stroke(); C('#8fa3b5', 0, -23, 7); }
  if (id === 'skull') { C('#a8ecff', 0, -5, 23); P('#a8ecff', [-12, 10], [12, 10], [9, 27], [-9, 27]); C('#2f6f9a', -8, -4, 6); C('#2f6f9a', 8, -4, 6); }
  if (id === 'clock') { C('#a9743f', 0, 0, 26); C('#fff6df', 0, 0, 20); L('#3a2a1a', 4, [0, -13], [0, 0], [9, 5]); }
  if (id === 'trident') { L('#ffb03d', 6, [0, 28], [0, -26]); L('#ffb03d', 5, [-15, -22], [-13, -4], [13, -4], [15, -22]); }
  if (id === 'harp') { L('#4f9a5a', 7, [-14, 26], [-18, -20], [18, -26], [12, 22], [-14, 26]); for (const q of [-7, 1, 9]) L('#d8f0c0', 2, [q, -21], [q, 20]); }
  if (id === 'egg') { E('#9a5fd0', 0, 2, 20, 26); C('#d6b3ff', -6, -6, 5); C('#d6b3ff', 8, 4, 4); C('#d6b3ff', -3, 13, 4); }
  if (id === 'key') { ctx.strokeStyle = c('#c0c9d2'); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -15, 11, 0, TAU); ctx.moveTo(0, -4); ctx.lineTo(0, 26); ctx.lineTo(11, 26); ctx.moveTo(0, 14); ctx.lineTo(9, 14); ctx.stroke(); }
  if (id === 'star') { ctx.fillStyle = c('#ffe26b'); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 12 : 28; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); }
  ctx.restore();
}

/** The kraken curled up on the trench floor at (x, floor). wake 0..1; awake = eyes open and arms up. */
export function drawKraken(ctx, x, floor, wake, awake, t) {
  const br = Math.sin(t * (awake ? 9 : 1.3)) * (awake ? 6 : 10), body = awake ? '#c03f5f' : '#6f3f86', dark = awake ? '#8f2745' : '#512c66';
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1, k = i % 4, lift = awake ? 330 - k * 50 : 20 + wake * 60;
    ctx.strokeStyle = k % 2 ? body : dark; ctx.lineWidth = 56 - k * 6; ctx.beginPath(); ctx.moveTo(x + s * 70, floor - 60); ctx.quadraticCurveTo(x + s * (200 + k * 80), floor + 20, x + s * (250 + k * 105) + Math.sin(t * (awake ? 6 : 1) + i) * 18, floor - lift - k * 8); ctx.stroke();
  }
  fillEll(ctx, body, x, floor - 170 - br, 190, 180 + br); fillEll(ctx, 'rgba(255,255,255,0.1)', x - 70, floor - 250 - br, 56, 70, 0.5);
  for (const s of [-1, 1]) {
    if (awake || wake > 0.6) { eye(ctx, x + s * 66, floor - 140, awake ? 38 : 26, awake ? 0 : 0.4); }
    else { ctx.strokeStyle = '#2c1538'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x + s * 66, floor - 146, 26, 0.3, Math.PI - 0.3); ctx.stroke(); }
  }
  ctx.strokeStyle = '#2c1538'; ctx.lineWidth = 9; ctx.beginPath(); if (awake) ctx.arc(x, floor - 60, 30, Math.PI + 0.2, -0.2); else ctx.arc(x, floor - 92, 18, 0.3, Math.PI - 0.3); ctx.stroke();
  if (!awake) { ctx.fillStyle = `rgba(255,255,255,${0.8 - wake * 0.7})`; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const p = (t * 0.4 + i / 3) % 1; ctx.font = `900 ${30 + p * 34}px ui-rounded, system-ui, sans-serif`; ctx.fillText('z', x + 190 + p * 80, floor - 280 - p * 150); } }
}

export function drawGear(ctx, id, x, y, tier, t) {
  ctx.save(); ctx.translate(x, y);
  if (id === 'lantern') { circle(ctx, `rgba(255,230,130,${0.25 + tier * 0.1})`, 0, 8, 60 + tier * 12 + Math.sin(t * 4) * 3); ctx.fillStyle = '#4a5a68'; ctx.fillRect(-28, -40, 56, 13); ctx.fillRect(-32, 44, 64, 13); ctx.fillStyle = '#ffe58a'; ctx.fillRect(-23, -27, 46, 71); circle(ctx, '#fff8d8', 0, 12, 13); ctx.strokeStyle = '#4a5a68'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -42, 20, Math.PI, 0); ctx.stroke(); }
  else if (id === 'decoy') { if (!tier) ctx.globalAlpha = 0.55; for (let i = Math.max(1, tier) - 1; i >= 0; i--) drawDecoy(ctx, (i - (Math.max(1, tier) - 1) / 2) * 62, i % 2 ? 16 : 4, 1.05, t + i); }
  else if (id === 'bag') { const s = 1 + tier * 0.1; ctx.scale(s, s); ctx.fillStyle = '#b5793f'; ctx.beginPath(); ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-66, 40, -30, 54); ctx.lineTo(30, 54); ctx.quadraticCurveTo(66, 40, 22, -26); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-25, -30, 50, 10); ctx.fillStyle = '#96612f'; ctx.beginPath(); ctx.moveTo(-22, -30); ctx.lineTo(-34, -50); ctx.lineTo(0, -40); ctx.lineTo(34, -50); ctx.lineTo(22, -30); ctx.fill(); }
  else for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 27, 0); ctx.rotate(s * 0.15); ctx.fillStyle = ['#5fb6ff', '#4fc7a4', '#ffa63d', '#ff5d8f'][tier]; ctx.beginPath(); ctx.moveTo(-12, -44); ctx.lineTo(12, -44); ctx.lineTo(27, 50); ctx.quadraticCurveTo(0, 36, -27, 50); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 34); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
