/** Artwork for the Current rush jet ride: hazards, the submarine and the record flag. */
import { TAU } from '../core/util.js';
import { circle, fillEll, eye } from './fishKit.js';
import { drawTurtle } from './runnerArt.js';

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

/** A whirlpool, spinning. */
export function drawWhirl(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(12,60,100,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 118, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) { const r = 20 + i * 18, a = t * (5 - i * 0.6) + i; ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.85)' : 'rgba(150,225,255,0.85)'; ctx.lineWidth = 12 - i; for (const k of [0, Math.PI]) { ctx.beginPath(); ctx.arc(0, 0, r, a + k, a + k + 2); ctx.stroke(); } }
  circle(ctx, '#0c3c64', 0, 0, 13);
  ctx.restore();
}

/** The giant squid, facing left; `x` is about the middle of its head. */
export function drawSquid(ctx, x, y, t, sad) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const y0 = -80 + i * 32, w = Math.sin(t * 3 + i) * 34; ctx.strokeStyle = i % 2 ? '#c8486b' : '#e0607f'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(-40, y0 * 0.7); ctx.quadraticCurveTo(-120, y0 * 1.6 + w, -170, y0 * 1.9 - w * 0.6); ctx.stroke(); }
  ctx.fillStyle = '#c8486b'; ctx.beginPath(); ctx.moveTo(110, -20); ctx.lineTo(270, -150); ctx.lineTo(250, 0); ctx.lineTo(270, 150); ctx.lineTo(110, 20); ctx.fill();
  fillEll(ctx, '#ef7a94', 60, 0, 170, 122); fillEll(ctx, 'rgba(255,255,255,0.25)', 70, -62, 96, 26);
  for (const [dx, dy, r] of [[140, 30, 16], [110, 66, 11], [170, -14, 12]]) circle(ctx, '#e0607f', dx, dy, r);
  for (const dy of [-36, 36]) { circle(ctx, '#ffffff', -44, dy, 31); circle(ctx, '#1f2a3a', -56, dy, 14); circle(ctx, '#ffffff', -60, dy - 5, 5); }
  ctx.strokeStyle = '#8f2f4a'; ctx.lineWidth = 11; ctx.beginPath();
  if (sad) { ctx.moveTo(-72, -78); ctx.lineTo(-22, -84); ctx.moveTo(-72, 78); ctx.lineTo(-22, 84); } else { ctx.moveTo(-84, -56); ctx.lineTo(-20, -80); ctx.moveTo(-84, 56); ctx.lineTo(-20, 80); } ctx.stroke();
  ctx.restore();
}

/** One long arm from the squid at (x1, y1) to its tip at (x2, y2). */
export function drawTentacle(ctx, x1, y1, x2, y2, t) {
  const mid = x1 - Math.min(260, (x1 - x2) / 2);
  ctx.lineCap = 'round';
  for (const [c, w] of [['#a93656', 128], ['#e0607f', 104]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mid + 120, y2, mid, y2); ctx.lineTo(x2, y2 + Math.sin(t * 20) * 5); ctx.stroke(); }
  for (let x = mid; x > x2; x -= 92) { circle(ctx, '#ffc1cf', x, y2 + 24, 19); circle(ctx, '#e0607f', x, y2 + 24, 9); }
}

/** The pirates' submarine, facing left. */
export function drawPirateSub(ctx, x, y, t, sad) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#8a97a3'; ctx.save(); ctx.translate(232, 6); ctx.scale(1, Math.cos(t * 20)); ctx.fillRect(-12, -84, 24, 168); ctx.restore();
  ctx.fillStyle = '#4a2f3f'; ctx.fillRect(-10, -190, 130, 90); ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(60, -180); ctx.lineTo(60, -330); ctx.stroke();
  ctx.fillStyle = '#1f2433'; ctx.beginPath(); ctx.moveTo(64, -326); for (let i = 0; i <= 8; i++) ctx.lineTo(64 + i * 17, -326 + Math.sin(i * 0.9 - t * 6) * i * 1.4); for (let i = 8; i >= 0; i--) ctx.lineTo(64 + i * 17, -236 + Math.sin(i * 0.9 - t * 6) * i * 1.4); ctx.fill();
  circle(ctx, '#ffffff', 126, -288, 19); ctx.fillStyle = '#ffffff'; ctx.fillRect(116, -276, 20, 16); circle(ctx, '#1f2433', 119, -289, 5); circle(ctx, '#1f2433', 133, -289, 5);
  fillEll(ctx, '#6b4258', 20, 0, 226, 122); fillEll(ctx, '#8d5a75', 6, -52, 160, 38); ctx.fillStyle = '#e8b53a'; ctx.fillRect(-176, 40, 386, 17);
  // teeth painted on the bow, a cannon and two angry windows
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-190 + i * 30, 16); ctx.lineTo(-162 + i * 30, 16); ctx.lineTo(-176 + i * 30, 42); ctx.fill(); }
  ctx.fillStyle = '#39424e'; ctx.fillRect(-256, -22, 80, 42); circle(ctx, '#1b2129', -256, -1, 22);
  for (const dx of [-86, 26]) { circle(ctx, '#e8b53a', dx, -30, 42); circle(ctx, '#bfefff', dx, -30, 31); circle(ctx, '#1f2433', dx - 8, -28, 11); ctx.strokeStyle = '#3a2331'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(dx - 36, sad ? -58 : -44); ctx.lineTo(dx + 34, sad ? -62 : -68); ctx.stroke(); }
  ctx.restore();
}

export function drawTorpedo(ctx, x, y, t) {
  for (let i = 0; i < 7; i++) circle(ctx, `rgba(235,250,255,${0.8 - i * 0.1})`, x + 130 + i * 44, y + Math.sin(t * 20 + i) * 14, 24 + i * 5);
  fillEll(ctx, '#39424e', x, y, 132, 62); fillEll(ctx, '#5d6b7a', x - 10, y - 24, 90, 17); ctx.fillStyle = '#d8503f'; ctx.fillRect(x + 40, y - 60, 24, 120);
  ctx.fillStyle = '#39424e'; ctx.beginPath(); ctx.moveTo(x + 90, y); ctx.lineTo(x + 160, y - 76); ctx.lineTo(x + 146, y); ctx.lineTo(x + 160, y + 76); ctx.fill();
  circle(ctx, '#ffffff', x - 70, y - 8, 17); circle(ctx, '#1f2433', x - 76, y - 7, 8);
}

export function drawBossShot(ctx, kind, x, y, t) {
  if (kind === 'squid') { circle(ctx, 'rgba(90,58,134,0.35)', x + 24, y, 30); circle(ctx, '#4a2f73', x, y, 34 + Math.sin(t * 14) * 3); circle(ctx, '#8a6bc0', x - 10, y - 11, 9); }
  else { circle(ctx, 'rgba(235,250,255,0.6)', x + 36, y, 20); circle(ctx, '#2b3340', x, y, 33); circle(ctx, '#67748a', x - 10, y - 11, 9); }
}

/** A dolphin facing right, about 260 wide at scale 1. */
export function drawDolphin(ctx, x, y, s, roll, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(roll);
  const f = Math.sin(t * 9) * 14;
  ctx.fillStyle = '#4f86b8'; ctx.beginPath(); ctx.moveTo(-104, 0); ctx.lineTo(-156, -30 + f); ctx.lineTo(-138, 2 + f * 0.6); ctx.lineTo(-156, 30 + f); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-26, -34); ctx.quadraticCurveTo(-26, -78, -54, -88); ctx.quadraticCurveTo(4, -86, 26, -32); ctx.fill();
  ctx.fillStyle = '#6ba4d6'; ctx.beginPath(); ctx.moveTo(-116, 2); ctx.quadraticCurveTo(-40, -58, 50, -40); ctx.quadraticCurveTo(84, -34, 94, -8); ctx.lineTo(136, 2); ctx.quadraticCurveTo(132, 14, 92, 14); ctx.quadraticCurveTo(20, 58, -116, 2); ctx.fill();
  ctx.fillStyle = '#e3f1fb'; ctx.beginPath(); ctx.moveTo(-70, 16); ctx.quadraticCurveTo(20, 24, 130, 8); ctx.quadraticCurveTo(110, 16, 90, 16); ctx.quadraticCurveTo(20, 54, -70, 16); ctx.fill();
  ctx.fillStyle = '#4f86b8'; ctx.beginPath(); ctx.moveTo(14, 26); ctx.quadraticCurveTo(-6, 62, -34, 66); ctx.quadraticCurveTo(-18, 34, -14, 24); ctx.fill();
  eye(ctx, 70, -14, 9, 0); ctx.strokeStyle = '#2f5f8c'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(126, 6); ctx.quadraticCurveTo(104, 12, 88, 4); ctx.stroke();
  ctx.restore();
}

/** A turtle in a suit of armour; fewer plates are left after each bump. */
export function drawTank(ctx, x, y, s, t, plates = 3) {
  drawTurtle(ctx, x, y, s, t);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b9c6d3'; ctx.strokeStyle = '#7d8c9c'; ctx.lineWidth = 5;
  for (let i = 0; i < plates; i++) { ctx.beginPath(); ctx.arc(-52 + i * 50, -20 - (i === 1 ? 16 : 0), 27, 0, TAU); ctx.fill(); ctx.stroke(); circle(ctx, '#eef4f9', -58 + i * 50, -28 - (i === 1 ? 16 : 0), 7); }
  ctx.beginPath(); ctx.arc(104, -10, 30, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d8503f'; ctx.beginPath(); ctx.moveTo(96, -38); ctx.quadraticCurveTo(70, -74, 56, -50); ctx.quadraticCurveTo(80, -46, 98, -34); ctx.fill();
  ctx.restore();
}
