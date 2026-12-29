/** Drawings for the fishing pond: water by depth, the jetty with its fisher, the hook and small things. */
import { TAU, mixHex } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, oval, poly, line, arc, box, curve } from './giftArt.js';
import { FONT } from '../minigames/adventure.js';

const DEPTH = ['#4fd0de', '#2fa3bd', '#1f6fa5', '#1a4380', '#0c1c46'];
const at = (y) => { const k = Math.max(0, Math.min(3.999, y / 1000)), i = Math.floor(k); return mixHex(DEPTH[i], DEPTH[i + 1], k - i); };
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };

/** `y0`: world depth at the top of the screen (negative above the surface). */
export function drawPondWater(ctx, W, y0, reach, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, at(y0)); g.addColorStop(1, at(y0 + WORLD_H)); ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
  if (y0 < 900) { ctx.fillStyle = `rgba(255,255,255,${0.09 * (1 - Math.max(0, y0) / 900)})`; for (let i = 0; i < 5; i++) { const x = (i * 350 + t * 9) % (W + 300) - 150, y = -y0; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 110, y); ctx.lineTo(x + 330, y + 1100); ctx.lineTo(x + 90, y + 1100); ctx.fill(); } }
  // the rocky slope on both sides, with plants that change with depth
  for (const s of [-1, 1]) for (let i = Math.max(0, Math.floor(y0 / 170) - 1); i * 170 < y0 + WORLD_H + 170; i++) {
    const x = s < 0 ? -30 : W + 30, y = i * 170 + 110 - y0, r = 62 + hash(i, s) * 46, L = Math.min(3, Math.floor(i * 170 / 1000));
    oval(ctx, mixHex(at(i * 170), '#16324a', 0.42), x, y, r, 120); oval(ctx, mixHex(at(i * 170), '#ffffff', 0.1), x - s * 8, y - 40, r * 0.6, 46);
    if (hash(i, s + 5) > 0.45) { const px = x - s * (r - 8); if (L < 2) for (let k = 0; k < 3; k++) { ctx.strokeStyle = ['#4f9a52', '#76b04c', '#3f7f5a'][k]; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, y + k * 14); ctx.quadraticCurveTo(px - s * 30, y - 30, px - s * (34 + k * 12) + Math.sin(t + i + k) * 9, y - 74 + k * 26); ctx.stroke(); } else for (let k = 0; k < 3; k++) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.6 + i + k); circle(ctx, L === 2 ? '#8fd8ff' : '#a9ffe6', px - s * (12 + k * 14), y - 20 + k * 20, 6 - k); ctx.globalAlpha = 1; } }
  }
  if (y0 > 1600) { ctx.fillStyle = 'rgba(210,230,255,0.4)'; for (let i = 0; i < 26; i++) { const y = ((hash(i) * WORLD_H + t * 16 - y0) % WORLD_H + WORLD_H) % WORLD_H; ctx.fillRect(hash(i, 1) * W, y, 3.4, 3.4); } }
  // end of the line
  const end = reach - y0 + 40; if (end < WORLD_H + 20) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([18, 16]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, end); ctx.lineTo(W, end); ctx.stroke(); ctx.setLineDash([]); }
}

/** Sky, shore and the pelican on its jetty; y 0 is the surface. Returns the tip of the rod. */
export function drawShore(ctx, W, cam, t, { bend = 0, casts = 0 } = {}) {
  const tip = { x: 372 - bend * 26, y: -196 + bend * 84 };
  if (cam > 420) return tip;
  const sky = ctx.createLinearGradient(0, -340, 0, 0); sky.addColorStop(0, '#8fd6ff'); sky.addColorStop(1, '#e8f9ff'); ctx.fillStyle = sky; ctx.fillRect(-2, -342, W + 4, 342);
  circle(ctx, '#fff3b0', W - 230, -230, 52);
  for (let i = 0; i < 4; i++) { const x = ((i * 430 + t * 11) % (W + 300)) - 150, y = -260 + (i % 2) * 66; oval(ctx, '#fff', x, y, 68, 24); oval(ctx, '#fff', x + 46, y - 13, 44, 23); oval(ctx, '#fff', x - 44, y - 5, 38, 18); }
  curve(ctx, '#7fc97a', W * 0.42, 0, [W * 0.7, -84, W + 10, -46], [W + 10, -20, W + 10, 0]); curve(ctx, '#69b56a', W * 0.62, 0, [W * 0.85, -60, W + 10, -30], [W + 10, -10, W + 10, 0]);
  for (const [x, h] of [[W * 0.78, 92], [W * 0.84, 116]]) { ctx.strokeStyle = '#a8733f'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, -34); ctx.quadraticCurveTo(x + 6, -34 - h * 0.6, x + 20, -34 - h); ctx.stroke(); for (let k = 0; k < 6; k++) { ctx.save(); ctx.translate(x + 20, -34 - h); ctx.rotate(k * 1.05 + Math.sin(t * 0.8 + k) * 0.05); oval(ctx, k % 2 ? '#4fa04e' : '#66b85a', 30, 0, 32, 9); ctx.restore(); } }
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 15; i++) ctx.fillRect((i * 113 + t * 18) % (W + 40) - 20, 6 + (i % 3) * 15 + Math.sin(t * 2 + i) * 3, 36, 3.5);
  // jetty
  for (const x of [54, 160, 268]) box(ctx, '#8a5a35', x, -64, 20, 250); box(ctx, '#b97c4b', -10, -76, 320, 26); for (let x = 0; x < 310; x += 44) box(ctx, '#9c653c', x, -76, 3, 26);
  // bait bucket: one worm per cast left
  poly(ctx, '#5fb3e8', [[24, -132], [94, -132], [86, -76], [32, -76]]); box(ctx, '#3f8fc4', 21, -136, 76, 9); for (let i = 0; i < casts; i++) arc(ctx, '#ff8fa8', 7, 34 + i * 13, -140, 7, Math.PI, TAU - 0.3);
  // pelican with a straw hat
  const b = Math.sin(t * 1.6) * 2; ctx.save(); ctx.translate(196, -76 + b * 0.4);
  line(ctx, '#ff9a3c', 7, [[-12, -20], [-14, 0], [-26, 0]]); line(ctx, '#ff9a3c', 7, [[14, -20], [14, 0], [2, 0]]); oval(ctx, '#f7fafc', 0, -52, 42, 35, -0.15); curve(ctx, '#d5e0ea', -40, -60, [-16, -30, 20, -40], [4, -72, -40, -60]);
  curve(ctx, '#f7fafc', 6, -66, [42, -90, 14, -124], [22, -152, 44, -134], [54, -84, 26, -40]); circle(ctx, '#f7fafc', 30, -134, 21); curve(ctx, '#ffb84d', 42, -140, [84, -142, 116, -128], [82, -96, 40, -122]); line(ctx, '#e8923a', 3, [[44, -133], [112, -128]]); circle(ctx, '#2b2b3a', 34, -139, 3.6);
  oval(ctx, '#e2b659', 26, -151, 40, 8, -0.1); curve(ctx, '#f0ca74', 6, -153, [8, -180, 26, -178], [48, -178, 46, -155]); box(ctx, '#e8504f', 7, -160, 39, 6); ctx.restore();
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(212, -112); ctx.quadraticCurveTo(300, -178 + bend * 10, tip.x, tip.y); ctx.stroke(); curve(ctx, '#d5e0ea', 176, -146, [214, -146, 238, -118], [214, -96, 178, -112]);
  return tip;
}

export function drawHook(ctx, x, y, t, zapped) {
  ctx.save(); ctx.translate(x + (zapped ? Math.sin(t * 60) * 5 : 0), y); circle(ctx, '#ff5d5d', 0, -14, 9); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = zapped ? '#ffe680' : '#e8eef4'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 14); ctx.arc(-10, 14, 10, 0, Math.PI * 0.95); ctx.stroke(); arc(ctx, '#ff8fa8', 7, -14, 18, 7, 0.4, 3.4); ctx.restore();
}
export function drawJelly(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); const s = 1 + Math.sin(t * 2.4) * 0.06; ctx.scale(s, 2 - s); for (let i = -2; i <= 2; i++) { ctx.strokeStyle = 'rgba(240,190,255,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(i * 11, 4); ctx.quadraticCurveTo(i * 13 + Math.sin(t * 2 + i) * 9, 30, i * 11, 58); ctx.stroke(); }
  curve(ctx, '#c77dff', -34, 6, [-34, -40, 0, -40], [34, -40, 34, 6], [16, 14, 0, 6], [-16, 14, -34, 6]); oval(ctx, 'rgba(255,255,255,0.45)', -12, -18, 9, 6, -0.5); circle(ctx, '#3a2455', -9, -6, 3.4); circle(ctx, '#3a2455', 9, -6, 3.4); ctx.restore();
}
export function drawJunk(ctx, id, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2);
  if (id === 'boot') { poly(ctx, '#6b4a2a', [[-10, -34], [12, -34], [12, 4], [34, 8], [38, 18], [30, 24], [-12, 24]]); box(ctx, '#4a3220', -14, 20, 50, 6); } else if (id === 'can') { box(ctx, '#9aa8b0', -16, -24, 32, 48); box(ctx, '#c4513f', -16, -10, 32, 18); box(ctx, '#7d8a96', -16, -26, 32, 5); } else for (let i = -2; i <= 2; i++) { ctx.strokeStyle = '#4f8a3c'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(i * 6, 20); ctx.quadraticCurveTo(i * 16, -10, i * 10, -34); ctx.stroke(); }
  ctx.restore();
}
/** How tight the line is, and what to do. */
export function drawTension(ctx, W, F, t) {
  const w = Math.min(760, W - 300), x = W / 2 - w / 2, y = 800, pull = F.pull > 0 || F.warn > 0, c = F.tension > 0.78 ? '#ff5d5d' : F.tension > 0.5 ? '#ffb52e' : '#5fd36a';
  ctx.fillStyle = 'rgba(6,30,50,0.6)'; ctx.beginPath(); ctx.roundRect(x - 12, y - 12, w + 24, 64, 30); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, w, 40); ctx.fillStyle = c; ctx.fillRect(x, y, w * Math.min(1, F.tension), 40); ctx.fillStyle = '#ff5d5d'; ctx.fillRect(x + w * 0.8, y, 4, 40);
  ctx.textAlign = 'center'; ctx.font = `900 ${pull ? 56 + Math.sin(t * 20) * 3 : 38}px ${FONT}`; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(6,30,50,0.7)'; const text = pull ? 'Let go!' : F.tension < 0.15 ? 'Reel, or it slips off!' : 'Hold to reel'; ctx.strokeText(text, W / 2, y - 34); ctx.fillStyle = pull ? '#ffe680' : '#fff'; ctx.fillText(text, W / 2, y - 34);
}
