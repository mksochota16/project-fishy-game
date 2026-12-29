/** Artwork for Big Gulp: three open seas and everything edible in them. */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';

const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const mod = (a, n) => ((a % n) + n) % n;

const BACK = {
  bay: { top: '#4fd0e6', bottom: '#1a78a8', far: '#2f9fc4', near: '#ff9d8a' },
  lake: { top: '#a6dba0', bottom: '#3c8a78', far: '#5fae8c', near: '#4f9a4a' },
  ice: { top: '#d3effb', bottom: '#4a86bd', far: '#9ccbe8', near: '#eef9ff' },
  night: { top: '#1d2a6b', bottom: '#0a0f33', far: '#3c4fb0', near: '#36e0c8' },
  candy: { top: '#ffd0e6', bottom: '#b86bc4', far: '#e59ad6', near: '#ff7fb0' },
};

/** Endless backdrop; (cx, cy) is the camera centre and z the zoom, both only used for parallax. */
export function drawSea(ctx, sea, W, cx, cy, z, t) {
  const b = BACK[sea];
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, b.top); g.addColorStop(1, b.bottom);
  ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  for (const [layer, depth, n] of [[0, 0.25, 7], [1, 0.5, 6]]) {
    const TW = W + 700, TH = WORLD_H + 700;
    ctx.globalAlpha = layer ? 0.32 : 0.4;
    for (let i = 0; i < n; i++) {
      const id = layer * 50 + i;
      const x = mod(hash(id) * TW - cx * z * depth, TW) - 350, y = mod(hash(id, 1) * TH - cy * z * depth, TH) - 350;
      const s = 0.8 + hash(id, 2) * 0.8;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = layer ? b.near : b.far;
      if (sea === 'bay') { fillEll(ctx, ctx.fillStyle, 0, 60, 170, 44); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 32; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(0, -70); ctx.moveTo(0, 0); ctx.lineTo(64, -60); ctx.moveTo(0, 20); ctx.lineTo(-64, -36); ctx.stroke(); }
      else if (sea === 'lake') { ctx.beginPath(); ctx.arc(0, 0, 120, 0.35, TAU - 0.2); ctx.lineTo(0, 0); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(30 + Math.sin(t + i) * 12, 190, 0, 330); ctx.stroke(); }
      else if (sea === 'night') { fillEll(ctx, ctx.fillStyle, 0, -30, 74, 52); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 11; ctx.lineCap = 'round'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 24, 0); ctx.quadraticCurveTo(k * 24 + Math.sin(t * 1.5 + k + i) * 26, 60, k * 28, 130); ctx.stroke(); } }
      else if (sea === 'candy') { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(0, -10); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -70, 74, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 11; ctx.beginPath(); for (let k = 0; k < 30; k++) ctx.lineTo(Math.cos(k * 0.42) * k * 2.1, -70 + Math.sin(k * 0.42) * k * 2.1); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(-170, -50); ctx.lineTo(-70, -100); ctx.lineTo(90, -90); ctx.lineTo(180, -30); ctx.lineTo(70, 110); ctx.lineTo(-20, 170); ctx.lineTo(-90, 70); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // specks that show the movement
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) { const x = mod(hash(i, 5) * (W + 60) - cx * z, W + 60) - 30, y = mod(hash(i, 6) * (WORLD_H + 60) - cy * z - t * 14, WORLD_H + 60) - 30; ctx.beginPath(); ctx.arc(x, y, 2 + hash(i, 7) * 4, 0, TAU); ctx.fill(); }
}

/** A crumb or small snack with radius r. */
export function drawSnack(ctx, sea, n, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + n) * 0.3); ctx.scale(r / 20, r / 20);
  if (sea === 'lake') {
    if (n % 3 === 0) { ctx.fillStyle = '#f7d36b'; ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(20, -6); ctx.lineTo(16, 14); ctx.lineTo(-20, 14); ctx.fill(); circle(ctx, '#e0b03e', -8, 4, 4); circle(ctx, '#e0b03e', 7, 6, 3); }
    else if (n % 3 === 1) { circle(ctx, '#e8564a', 0, 2, 18); ctx.fillStyle = '#5da84f'; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(0, -6); ctx.lineTo(10, -14); ctx.lineTo(0, -20); ctx.fill(); circle(ctx, '#ffb3a6', -6, -3, 4); }
    else { circle(ctx, '#d99a5b', 0, 0, 19); circle(ctx, '#7a4a22', -6, -5, 4); circle(ctx, '#7a4a22', 7, -2, 3.5); circle(ctx, '#7a4a22', -1, 8, 4); }
  } else if (sea === 'night') {
    const c = ['#7ffff0', '#ffe26b', '#ff8fe0'][n % 3]; ctx.globalAlpha = 0.35; circle(ctx, c, 0, 0, 27 + Math.sin(t * 4 + n) * 4); ctx.globalAlpha = 1; circle(ctx, c, 0, 0, 13); circle(ctx, '#ffffff', -4, -4, 5);
  } else if (sea === 'candy') {
    if (n % 2) { ctx.fillStyle = ['#ff5d8f', '#5fc4ff', '#ffb52e'][n % 3]; ctx.beginPath(); ctx.moveTo(-28, -11); ctx.lineTo(-11, 0); ctx.lineTo(-28, 11); ctx.moveTo(28, -11); ctx.lineTo(11, 0); ctx.lineTo(28, 11); ctx.fill(); circle(ctx, ctx.fillStyle, 0, 0, 15); circle(ctx, 'rgba(255,255,255,0.6)', -5, -5, 5); }
    else { ctx.fillStyle = ['#ff7a8f', '#8fe07a', '#c79bff'][n % 3]; ctx.beginPath(); ctx.arc(0, 2, 16, Math.PI, 0); ctx.lineTo(16, 16); ctx.lineTo(-16, 16); ctx.fill(); circle(ctx, '#26303d', -5, 3, 2.5); circle(ctx, '#26303d', 6, 3, 2.5); }
  } else if (sea === 'ice') {
    circle(ctx, ['#ffb0cf', '#fff1b8', '#b8f0d6'][n % 3], 0, 0, 18); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 12, -Math.sin(a) * 12); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke(); }
  } else {
    ctx.strokeStyle = ['#ff9a5c', '#ffc65c', '#ff7a8f'][n % 3]; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0.6, 5); ctx.stroke(); circle(ctx, '#26303d', 9, -9, 3);
  }
  ctx.restore();
}

export function drawSpecial(ctx, kind, x, y, r, t) {
  circle(ctx, 'rgba(255,255,255,0.4)', x, y, r * 1.45 + Math.sin(t * 5) * r * 0.08);
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 24, r / 24);
  if (kind === 'chilli') { ctx.fillStyle = '#e23b2e'; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(20, -14, 14, 10); ctx.quadraticCurveTo(6, 26, -16, 24); ctx.quadraticCurveTo(4, 10, -10, -14); ctx.fill(); ctx.strokeStyle = '#4f9a4a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-2, -14); ctx.lineTo(4, -25); ctx.stroke(); }
  else if (kind === 'mint') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-32, -12); ctx.lineTo(-16, 0); ctx.lineTo(-32, 12); ctx.moveTo(32, -12); ctx.lineTo(16, 0); ctx.lineTo(32, 12); ctx.fill(); circle(ctx, '#e8fff8', 0, 0, 19); ctx.strokeStyle = '#4fc7a4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 11, t, t + 4.4); ctx.stroke(); }
  else { ctx.fillStyle = '#b06bea'; ctx.beginPath(); ctx.ellipse(0, -5, 18, 21, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 20); ctx.lineTo(6, 20); ctx.lineTo(0, 13); ctx.fill(); fillEll(ctx, '#e3c6ff', -7, -13, 5, 7, 0.4); }
  ctx.restore();
}

/** The giant treat at the end; r is its radius. */
export function drawBoss(ctx, sea, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t) * 0.08); ctx.scale(r / 100, r / 100);
  if (sea === 'lake') {
    ctx.fillStyle = '#3f8f47'; ctx.beginPath(); ctx.arc(0, -40, 110, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#f4ffe0'; ctx.beginPath(); ctx.arc(0, -40, 97, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ff5f6b'; ctx.beginPath(); ctx.arc(0, -40, 88, 0, Math.PI); ctx.fill();
    for (const [a, b] of [[-55, -14], [-24, 6], [24, 6], [55, -14], [0, 34]]) fillEll(ctx, '#3a2020', a, b, 5, 9);
  } else if (sea === 'night') {
    ctx.globalAlpha = 0.3; circle(ctx, '#ffe9a0', 0, 0, 124 + Math.sin(t * 3) * 6); ctx.globalAlpha = 1;
    circle(ctx, '#ffe9a0', 0, 0, 98); circle(ctx, '#f3cf6a', -44, -46, 20); circle(ctx, '#f3cf6a', 52, -36, 14); circle(ctx, '#f3cf6a', 36, 58, 22); circle(ctx, '#f3cf6a', -52, 44, 12);
  } else if (sea === 'candy') {
    circle(ctx, '#d98a4e', 0, 0, 100); ctx.fillStyle = '#ff7fb0'; ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = i * TAU / 28, q = 88 + Math.sin(i * 3.1) * 7; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fill(); circle(ctx, '#d98a4e', 0, 0, 34); circle(ctx, '#a85fb8', 0, 0, 26);
    for (let i = 0; i < 14; i++) { ctx.save(); ctx.rotate(i * 0.45 + 0.2); ctx.fillStyle = ['#fff1a8', '#8fe0ff', '#ffffff'][i % 3]; ctx.fillRect(48 + (i % 3) * 10, -3, 15, 7); ctx.restore(); }
  } else if (sea === 'ice') {
    ctx.fillStyle = '#d99a5b'; ctx.beginPath(); ctx.moveTo(-52, 10); ctx.lineTo(52, 10); ctx.lineTo(0, 112); ctx.fill();
    circle(ctx, '#ff9ccb', -34, -14, 44); circle(ctx, '#fff1b8', 34, -14, 44); circle(ctx, '#9fe0ff', 0, -58, 46); circle(ctx, '#e23b2e', 6, -106, 13);
  } else {
    ctx.fillStyle = '#ffe0a8'; ctx.fillRect(-96, -10, 192, 96); ctx.fillStyle = '#ff8fb5'; ctx.fillRect(-96, 28, 192, 18);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-100, -14); for (let i = 0; i <= 6; i++) { const q = -100 + i * 33.3; ctx.lineTo(q, 6 + (i % 2) * 16); } ctx.lineTo(100, -14); ctx.quadraticCurveTo(0, -42, -100, -14); ctx.fill();
    for (const q of [-52, 0, 52]) { ctx.fillStyle = '#6fb7f2'; ctx.fillRect(q - 5, -72, 10, 48); fillEll(ctx, '#ffc83d', q, -82 + Math.sin(t * 9 + q) * 2, 7, 12); }
  }
  const ey = sea === 'bay' ? 58 : sea === 'candy' ? -58 : 0;
  eye(ctx, -24, ey, 13, 0); eye(ctx, 24, ey, 13, 0);
  ctx.restore();
}

/** Pictures for the perk cards, about 150 wide. */
export function drawPerk(ctx, id, x, y, w) {
  const c = { fins: '#5fb6ff', mouth: '#ff8a7a', magnet: '#ffd34d', shield: '#a9e8ff', belly: '#9fe07a', gold: '#ffe28a', party: '#d9a6ff' }[id];
  ctx.fillStyle = c; ctx.fillRect(x - w / 2, y - 130, w, 260);
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'fins') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 15; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-30 + k * 34, -34); ctx.lineTo(k * 34, 0); ctx.lineTo(-30 + k * 34, 34); ctx.stroke(); } }
  if (id === 'mouth') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 56, 0.6, TAU - 0.6); ctx.fill(); circle(ctx, '#26303d', 2, -30, 8); circle(ctx, '#ffd23f', 58, 0, 13); }
  if (id === 'magnet') { ctx.strokeStyle = '#ff4f5e'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-32, 42); ctx.lineTo(-32, -6); ctx.arc(0, -6, 32, Math.PI, 0); ctx.lineTo(32, 42); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-46, 32, 28, 20); ctx.fillRect(18, 32, 28, 20); }
  if (id === 'shield') { circle(ctx, 'rgba(255,255,255,0.6)', 0, 0, 54); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 54, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 38, 3.5, 4.5); ctx.stroke(); }
  if (id === 'belly') { circle(ctx, '#ffffff', 0, 0, 54); ctx.strokeStyle = '#3f8f47'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.stroke(); }
  if (id === 'gold') { circle(ctx, '#e0a21c', -16, 8, 40); circle(ctx, '#ffd23f', -20, 3, 36); circle(ctx, '#e0a21c', 26, -10, 40); circle(ctx, '#ffd23f', 22, -15, 36); ctx.fillStyle = '#a87410'; ctx.font = '900 40px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('x2', 22, 0); }
  if (id === 'party') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 26 : 60; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); circle(ctx, '#ff5d8f', 0, 0, 15); }
  ctx.restore();
}
