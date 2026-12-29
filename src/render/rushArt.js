/** Artwork for the Current rush jet ride: hazards, the submarine and the record flag. */
import { TAU } from '../core/util.js';
import { circle, fillEll, eye } from './fishKit.js';

/** An electric eel stretched between two posts, from (x1, y1) to (x2, y2). */
export function drawEelGate(ctx, x1, y1, x2, y2, t) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const wave = (k, a, s) => { const w = Math.sin(k * 14 + t * s) * a * Math.sin(k * Math.PI); return [x1 + dx * k + nx * w, y1 + dy * k + ny * w]; };
  const line = (a, s) => { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = wave(i / 24, a, s); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(255,240,110,${0.3 + Math.sin(t * 20) * 0.1})`; ctx.lineWidth = 58; line(10, 5);
  ctx.strokeStyle = '#6a4bc4'; ctx.lineWidth = 30; line(10, 5);
  ctx.strokeStyle = '#a78bf0'; ctx.lineWidth = 9; line(10, 5);
  // sparks
  ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) { const k = i / 12, j = i % 12 ? (Math.sin(i * 91 + Math.floor(t * 14) * 37) * 34) : 0; const x = x1 + dx * k + nx * j, y = y1 + dy * k + ny * j; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  for (const [x, y, face] of [[x1, y1, 0], [x2, y2, 1]]) {
    circle(ctx, '#4b5a68', x, y, 34); circle(ctx, '#71828f', x - 6, y - 7, 23);
    if (face) { circle(ctx, '#6a4bc4', x, y, 25); eye(ctx, x + 6, y - 5, 9, 0); }
  }
}

/** A spiky old sea mine, slowly turning. */
export function drawMine(ctx, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 1.2);
  ctx.strokeStyle = '#2b3640'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 1.28, Math.sin(a) * r * 1.28); ctx.stroke(); }
  circle(ctx, '#3d4b58', 0, 0, r);
  ctx.restore();
  fillEll(ctx, '#5d6f7e', x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.25, -0.5);
  circle(ctx, Math.sin(t * 9) > 0 ? '#ff5d5d' : '#8f2f35', x, y, r * 0.26);
}

/** A torpedo swordfish, facing left. */
export function drawSwordfish(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(150, i * 24); ctx.lineTo(260, i * 24); ctx.stroke(); }
  ctx.fillStyle = '#2f5f9e';
  ctx.beginPath(); ctx.moveTo(92, 0); ctx.lineTo(140, -46 + Math.sin(t * 30) * 8); ctx.lineTo(120, 0); ctx.lineTo(140, 46 + Math.sin(t * 30) * 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -24); ctx.lineTo(28, -70); ctx.lineTo(42, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a86cf'; ctx.beginPath(); ctx.moveTo(-86, 2); ctx.quadraticCurveTo(-20, -44, 104, 0); ctx.quadraticCurveTo(-10, 42, -86, 2); ctx.fill();
  ctx.fillStyle = '#dcebf7'; ctx.beginPath(); ctx.moveTo(-80, 6); ctx.quadraticCurveTo(-10, 40, 96, 3); ctx.quadraticCurveTo(0, 18, -80, 6); ctx.fill();
  ctx.fillStyle = '#c9d5de'; ctx.beginPath(); ctx.moveTo(-74, -6); ctx.lineTo(-178, 0); ctx.lineTo(-76, 8); ctx.closePath(); ctx.fill();
  eye(ctx, -46, -8, 10, 0);
  ctx.strokeStyle = '#1f3f6e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-62, -22); ctx.lineTo(-36, -16); ctx.stroke();
  ctx.restore();
}

/** A little yellow submarine; the fish sits in the round window (draw it between back and front). */
export function drawSub(ctx, x, y, t, front) {
  ctx.save();
  ctx.translate(x, y);
  if (!front) {
    ctx.fillStyle = '#8a97a3'; ctx.save(); ctx.translate(-118, 4); ctx.scale(1, Math.cos(t * 22)); ctx.fillRect(-9, -42, 18, 84); ctx.restore();
    ctx.fillStyle = '#e8a412'; ctx.fillRect(-32, -92, 60, 40); ctx.fillRect(4, -122, 12, 36); ctx.fillRect(4, -122, 34, 12);
    fillEll(ctx, '#ffc83d', 0, 0, 116, 66); fillEll(ctx, '#ffdf7f', -10, -30, 74, 18);
    ctx.fillStyle = '#e8a412'; ctx.fillRect(-96, 26, 190, 12);
    circle(ctx, '#bfefff', 26, -2, 47);
  } else {
    ctx.strokeStyle = '#d8503f'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(26, -2, 48, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(26, -2, 34, 3.6, 4.6); ctx.stroke();
    circle(ctx, '#8a97a3', 112, 18, 13);
  }
  ctx.restore();
}

/** The record flag, standing on the sea floor. */
export function drawFlag(ctx, x, floor, text, t) {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 5, floor - 420, 10, 430);
  ctx.fillStyle = '#ff8a3c';
  ctx.beginPath(); ctx.moveTo(x + 5, floor - 420);
  for (let i = 0; i <= 10; i++) ctx.lineTo(x + 5 + i * 20, floor - 420 + Math.sin(i * 0.8 - t * 5) * i * 0.9);
  for (let i = 10; i >= 0; i--) ctx.lineTo(x + 5 + i * 20, floor - 320 + Math.sin(i * 0.8 - t * 5) * i * 0.9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '900 36px ui-rounded, "Nunito", system-ui, sans-serif';
  ctx.fillText('Best', x + 105, floor - 376); ctx.fillText(text, x + 105, floor - 336);
}
