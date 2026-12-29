/** Artwork for the pirate market: the stalls, Captain Inkbeard and his shells with hats. */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';

const COUNTER = 610;
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export function drawMarket(ctx, W, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, '#151a42'); g.addColorStop(0.65, '#3d2f6b'); g.addColorStop(1, '#5d3f6e');
  ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  // far stalls with striped roofs
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * W / 6, y = 330 + (i % 2) * 34, w = W / 7;
    ctx.fillStyle = '#2b2450'; ctx.fillRect(x - w / 2 + 10, y, w - 20, 300);
    ctx.fillStyle = `rgba(255,190,90,${0.26 + Math.sin(t * 2 + i) * 0.05})`; ctx.fillRect(x - w / 2 + 24, y + 40, w - 48, 120);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#e9dcc8' : ['#b0476a', '#4a6fb0', '#4f9074'][i % 3]; ctx.globalAlpha = 0.7; ctx.beginPath(); const a = x - w / 2 + k * w / 6; ctx.moveTo(a + 8, y - 50); ctx.lineTo(a + w / 6 + 8 * (k < 5 ? 1 : -1), y - 50); ctx.lineTo(a + w / 6, y + 14); ctx.arc(a + w / 12, y + 14, w / 12, 0, Math.PI); ctx.fill(); ctx.globalAlpha = 1; }
    for (let k = 0; k < 3; k++) circle(ctx, ['#d98a4a', '#7fb06a', '#c9628a'][(i + k) % 3], x - 50 + k * 50, y + 146, 17);
  }
  // a string of lanterns
  ctx.strokeStyle = '#0e1130'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-5, 130); ctx.quadraticCurveTo(W / 2, 270, W + 5, 130); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9, x = k * W, y = 130 + 280 * k * (1 - k) + 26 + Math.sin(t * 1.5 + i) * 3, c = ['255,170,80', '255,110,120', '120,220,200'][i % 3];
    const gl = ctx.createRadialGradient(x, y, 5, x, y, 110); gl.addColorStop(0, `rgba(${c},0.5)`); gl.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = gl; ctx.fillRect(x - 110, y - 110, 220, 220);
    fillEll(ctx, `rgb(${c})`, x, y, 21, 26); ctx.fillStyle = '#0e1130'; ctx.fillRect(x - 11, y - 30, 22, 7); ctx.fillRect(x - 11, y + 23, 22, 7);
  }
}

/** The wooden counter, in front of the captain. */
export function drawCounter(ctx, W) {
  ctx.fillStyle = '#8d5a34'; ctx.fillRect(-2, COUNTER, W + 4, 74);
  ctx.fillStyle = '#a97044'; ctx.fillRect(-2, COUNTER, W + 4, 20);
  ctx.fillStyle = '#5b3820'; ctx.fillRect(-2, COUNTER + 74, W + 4, WORLD_H - COUNTER - 74);
  ctx.strokeStyle = '#472a17'; ctx.lineWidth = 5; for (let x = 60; x < W; x += 150) { ctx.beginPath(); ctx.moveTo(x, COUNTER + 76); ctx.lineTo(x, WORLD_H); ctx.stroke(); }
  for (const x of [130, W - 130]) {
    ctx.fillStyle = '#7a4a28'; ctx.beginPath(); ctx.moveTo(x - 80, 690); ctx.quadraticCurveTo(x - 104, 790, x - 80, WORLD_H); ctx.lineTo(x + 80, WORLD_H); ctx.quadraticCurveTo(x + 104, 790, x + 80, 690); ctx.fill();
    ctx.fillStyle = '#b8bfc9'; ctx.fillRect(x - 91, 730, 182, 15); ctx.fillRect(x - 91, 840, 182, 15);
    for (let i = 0; i < 9; i++) circle(ctx, i % 2 ? '#ffd23f' : '#f0b51e', x - 60 + i * 15, 684 - hash(i) * 20, 17);
  }
}

/** Captain Inkbeard. mood: 'sly' | 'happy' | 'angry'; `arms` are up to two points on the counter he is holding. */
export function drawInkbeard(ctx, x, y, mood, t, arms = []) {
  const bob = Math.sin(t * 2) * 5, body = mood === 'angry' ? '#d8506a' : '#8a5bc7', dark = mood === 'angry' ? '#a83450' : '#6a429f';
  ctx.lineCap = 'round';
  // tentacles resting on the counter, or holding shells
  const reach = arms.length ? arms : [];
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1, k = i % 3, hold = reach[i === 2 ? 0 : i === 3 ? 1 : -1];
    const ex = hold ? hold.x : x + s * (110 + k * 85), ey = hold ? hold.y : COUNTER + 6 + Math.sin(t * 3 + i) * 5;
    ctx.strokeStyle = k === 1 ? dark : body; ctx.lineWidth = 36 - k * 4;
    ctx.beginPath(); ctx.moveTo(x + s * 40, y + 70); ctx.quadraticCurveTo((x + ex) / 2, y + 180 - (hold ? 120 : 0), ex, ey); ctx.stroke();
  }
  fillEll(ctx, body, x, y + bob, 112, 118); fillEll(ctx, body, x, y + 86 + bob, 92, 62);
  fillEll(ctx, 'rgba(255,255,255,0.14)', x - 38, y - 40 + bob, 36, 48, 0.4);
  // ink beard
  ctx.fillStyle = '#1c1c33'; ctx.beginPath(); ctx.moveTo(x - 72, y + 44 + bob);
  for (let i = 0; i <= 6; i++) ctx.lineTo(x - 72 + i * 24, y + (i % 2 ? 128 : 84) + bob + Math.sin(t * 3 + i) * 5);
  ctx.quadraticCurveTo(x, y + 24 + bob, x - 72, y + 44 + bob); ctx.fill();
  ctx.strokeStyle = '#ffb3c7'; ctx.lineWidth = 7; ctx.beginPath();
  if (mood === 'angry') ctx.arc(x, y + 76 + bob, 20, Math.PI + 0.4, TAU - 0.4); else ctx.arc(x, y + 48 + bob, mood === 'happy' ? 30 : 22, 0.25, Math.PI - (mood === 'happy' ? 0.25 : 0.9));
  ctx.stroke();
  // one good eye and an eye patch
  eye(ctx, x + 34, y - 4 + bob, 24, mood === 'happy' ? 1 : 0);
  ctx.strokeStyle = '#1c1c33'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 100, y - 44 + bob); ctx.lineTo(x + 86, y - 36 + bob); ctx.stroke(); circle(ctx, '#1c1c33', x - 36, y - 2 + bob, 29);
  ctx.beginPath(); if (mood === 'angry') { ctx.moveTo(x + 10, y - 30 + bob); ctx.lineTo(x + 58, y - 46 + bob); } else { ctx.moveTo(x + 8, y - 42 + bob); ctx.quadraticCurveTo(x + 34, y - 58 + bob, x + 60, y - 38 + bob); } ctx.stroke();
  // hat
  ctx.fillStyle = '#20264d'; ctx.beginPath(); ctx.moveTo(x - 146, y - 66 + bob); ctx.quadraticCurveTo(x - 96, y - 186 + bob, x, y - 176 + bob); ctx.quadraticCurveTo(x + 96, y - 186 + bob, x + 146, y - 66 + bob); ctx.quadraticCurveTo(x, y - 112 + bob, x - 146, y - 66 + bob); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 142, y - 68 + bob); ctx.quadraticCurveTo(x, y - 114 + bob, x + 142, y - 68 + bob); ctx.stroke();
  circle(ctx, '#ffffff', x, y - 138 + bob, 17); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 9, y - 126 + bob, 18, 12); circle(ctx, '#20264d', x - 6, y - 139 + bob, 4.5); circle(ctx, '#20264d', x + 6, y - 139 + bob, 4.5);
}

const HATS = ['#e2574c', '#3f8fd6', '#46a86b', '#e0a02a', '#9a5fd0'];

/** A shell at (x, y); the hat is drawn separately because hats can swap. */
export function drawShellCup(ctx, x, y, tilt, bad) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = bad ? '#ff9fae' : '#ffc9b0'; ctx.beginPath(); ctx.moveTo(-68, 8); ctx.quadraticCurveTo(-66, -76, 0, -82); ctx.quadraticCurveTo(66, -76, 68, 8); ctx.fill();
  ctx.strokeStyle = '#e08f74'; ctx.lineWidth = 5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 7, 6); ctx.quadraticCurveTo(i * 20, -30, i * 14, -74); ctx.stroke(); }
  ctx.fillStyle = '#f0a88c'; ctx.fillRect(-68, 2, 136, 13);
  ctx.restore();
}
export function drawShellHat(ctx, i, x, y, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = HATS[i % HATS.length]; ctx.beginPath(); ctx.moveTo(-52, -68); ctx.quadraticCurveTo(-30, -116, 0, -112); ctx.quadraticCurveTo(30, -116, 52, -68); ctx.quadraticCurveTo(0, -88, -52, -68); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-50, -69); ctx.quadraticCurveTo(0, -90, 50, -69); ctx.stroke(); circle(ctx, '#ffffff', 0, -98, 6);
  ctx.restore();
}

export function drawPearlBall(ctx, x, y) {
  const g = ctx.createRadialGradient(x - 7, y - 9, 2, x, y, 24); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9c8ff');
  circle(ctx, 'rgba(255,255,255,0.35)', x, y, 30); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.fill();
}

export function drawBubbleText(ctx, x, y, text, W) {
  ctx.font = '900 34px ui-rounded, "Nunito", system-ui, sans-serif'; const w = ctx.measureText(text).width + 56;
  x = Math.min(x, W - w - 24); // stay on narrow screens
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2 + 16, 44, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 34, y + 20); ctx.lineTo(x - 26, y + 54); ctx.lineTo(x + 84, y + 34); ctx.fill();
  ctx.fillStyle = '#2b2450'; ctx.textAlign = 'center'; ctx.fillText(text, x + w / 2, y + 12);
}
