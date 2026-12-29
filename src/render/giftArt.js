/** Decorations the regulars give as a thank-you at five hearts (Play → Orders). */
import { TAU } from '../core/util.js';

export const fill = (c, col) => { c.fillStyle = col; c.fill(); };
export const circle = (c, col, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); fill(c, col); };
export const oval = (c, col, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); fill(c, col); };
export const poly = (c, col, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); fill(c, col); };
export const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
export const arc = (c, col, w, x, y, r, a, b) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
export const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
/** Filled curve through control points: start, then [cx, cy, x, y]… */
export const curve = (c, col, x, y, ...q) => { c.beginPath(); c.moveTo(x, y); for (const [a, b, d, e] of q) c.quadraticCurveTo(a, b, d, e); c.closePath(); fill(c, col); };


// ---------- thank-you decorations (origin at the base centre, growing upward) ----------

function shipWheel(c, t) {
  poly(c, '#7a4a28', [[-34, 0], [-20, -50], [20, -50], [34, 0]]); poly(c, '#96602f', [[-22, 0], [-12, -50], [12, -50], [22, 0]]);
  c.save(); c.translate(0, -88); c.rotate(Math.sin(t * 0.5) * 0.35);
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); box(c, '#8a5429', -4, -60, 8, 60); circle(c, '#b87a3e', 0, -60, 7); c.restore(); }
  arc(c, '#b87a3e', 11, 0, 0, 39, 0, TAU); arc(c, '#d99a56', 3, 0, 0, 42, 0, TAU); circle(c, '#ffc93d', 0, 0, 13); circle(c, '#ffe48a', -3, -3, 5); c.restore();
}
function gramophone(c, t) {
  box(c, '#7a3b2a', -42, -34, 84, 34); box(c, '#96503a', -48, -40, 96, 9); box(c, '#ffc93d', -30, -22, 60, 5); oval(c, '#2b2b3a', 0, -43, 34, 8); oval(c, '#e0463f', 0, -43, 11, 3);
  line(c, '#c99300', 7, [[26, -44], [34, -74], [16, -84]]);
  const s = 1 + Math.sin(t * 6) * 0.02; c.save(); c.translate(14, -86); c.rotate(-0.5); c.scale(s, s); curve(c, '#ffc93d', 0, 8, [-14, -20, -46, -56], [0, -78, 46, -56], [14, -20, 0, -8]); oval(c, '#c98a1c', 0, -57, 46, 15); oval(c, '#7a4a12', 0, -56, 30, 9); c.restore();
  for (let i = 0; i < 2; i++) { const p = (t * 0.3 + i / 2) % 1; c.globalAlpha = Math.sin(p * Math.PI); const x = -46 - p * 20, y = -120 - p * 40; circle(c, '#ff8fc0', x, y, 5); line(c, '#ff8fc0', 3, [[x + 4, y], [x + 4, y - 18], [x + 12, y - 14]]); c.globalAlpha = 1; }
}
function brassGlobe(c, t) {
  oval(c, '#7a4a28', 0, -5, 34, 8); box(c, '#96602f', -6, -32, 12, 28); arc(c, '#ffc93d', 6, 0, -72, 45, -1.1, 2.1);
  circle(c, '#4fb3e8', 0, -72, 38); c.save(); c.beginPath(); c.arc(0, -72, 38, 0, TAU); c.clip(); const d = ((t * 9) % 120) - 60;
  for (const o of [-120, 0, 120]) { oval(c, '#6fc46a', d + o - 12, -86, 19, 12, 0.4); oval(c, '#6fc46a', d + o + 8, -62, 14, 17, -0.3); oval(c, '#f2e2a8', d + o + 44, -72, 10, 14); } c.restore();
  oval(c, 'rgba(255,255,255,0.35)', -14, -88, 11, 7, -0.6); circle(c, '#ffc93d', 0, -112, 5);
}
function mailbox(c, t) {
  box(c, '#7a4a28', -6, -62, 12, 62); curve(c, '#d8433f', -40, -60, [-40, -104, -8, -104], [44, -104, 44, -60]); box(c, '#e8635a', -40, -72, 84, 12);
  curve(c, '#a82f2c', -40, -60, [-40, -100, -12, -100], [14, -100, 14, -60]); box(c, '#fff', -28, -80, 28, 6);
  const up = Math.sin(t * 0.8) > 0 ? -0.1 : 1.3; c.save(); c.translate(34, -82); c.rotate(up); box(c, '#ffd23f', -3, -34, 6, 34); box(c, '#ffd23f', -3, -34, 18, 12); c.restore();
  poly(c, '#fff8e0', [[-26, -84], [-4, -90], [0, -78], [-22, -74]]);
}
function gardenGnome(c, t) {
  c.save(); c.rotate(Math.sin(t) * 0.02); curve(c, '#4c6fa8', -30, 0, [-32, -44, 0, -46], [32, -44, 30, 0]); box(c, '#5c3a24', -29, -22, 58, 7); box(c, '#ffc93d', -6, -23, 12, 9);
  circle(c, '#f0b890', 0, -56, 16); curve(c, '#f7fafc', -18, -56, [-22, -20, 0, -16], [22, -20, 18, -56], [0, -44, -18, -56]); circle(c, '#e89070', 0, -53, 5); circle(c, '#2b2b3a', -6, -60, 2.2); circle(c, '#2b2b3a', 6, -60, 2.2);
  curve(c, '#e0463f', -21, -64, [-10, -100, 7, -122], [16, -92, 21, -64], [0, -72, -21, -64]); oval(c, '#7a4a28', -16, -3, 13, 6); oval(c, '#7a4a28', 16, -3, 13, 6); c.restore();
}
function toyRobot(c, t) {
  const b = Math.abs(Math.sin(t * 2)) * 2; for (const s of [-1, 1]) { box(c, '#7a8fa3', s * 14 - 7, -22, 14, 20); box(c, '#4f6478', s * 15 - 11, -7, 22, 7); }
  box(c, '#4fb3e8', -28, -68 - b, 56, 48); box(c, '#2f8fc4', -20, -60 - b, 40, 24); circle(c, '#ff6b5e', -10, -48 - b, 5); circle(c, '#ffd23f', 3, -48 - b, 5); box(c, '#b6ff9e', 11, -53 - b, 5, 10);
  for (const s of [-1, 1]) line(c, '#7a8fa3', 8, [[s * 30, -60 - b], [s * 41, -46 - b + Math.sin(t * 2) * s * 5]]);
  box(c, '#b9c9d6', -22, -104 - b, 44, 34); circle(c, '#fff', -9, -88 - b, 7); circle(c, '#fff', 9, -88 - b, 7); circle(c, '#2b2b3a', -9 + Math.sin(t) * 2, -88 - b, 3.4); circle(c, '#2b2b3a', 9 + Math.sin(t) * 2, -88 - b, 3.4); box(c, '#4f6478', -9, -77 - b, 18, 3);
  line(c, '#7a8fa3', 3, [[0, -104 - b], [0, -118 - b]]); circle(c, Math.sin(t * 5) > 0 ? '#ff6b5e' : '#ffb3a6', 0, -120 - b, 5);
}
function telescope(c, t) {
  for (const x of [-34, 4, 36]) line(c, '#7a4a28', 6, [[0, -68], [x, 0]]);
  c.save(); c.translate(0, -76); c.rotate(-0.55 + Math.sin(t * 0.3) * 0.08); box(c, '#51479c', -30, -11, 62, 22); box(c, '#6d62c0', -30, -11, 62, 6); box(c, '#ffc93d', 30, -15, 12, 30); box(c, '#ffc93d', -36, -10, 8, 20); box(c, '#3b3478', -52, -7, 18, 14); oval(c, '#bfe9ff', 43, 0, 4, 13); c.restore();
  circle(c, '#ffc93d', 0, -70, 7); const k = 0.5 + 0.5 * Math.sin(t * 2); c.globalAlpha = k; circle(c, '#ffe9a0', 58, -132, 3.5); c.globalAlpha = 1 - k; circle(c, '#ffe9a0', 34, -142, 2.6); c.globalAlpha = 1;
}
function circusTent(c, t) {
  box(c, '#f7efe0', -56, -58, 112, 58); for (let i = 0; i < 7; i += 2) box(c, '#e0463f', -56 + i * 16, -58, 16, 58); curve(c, '#4a2440', -15, 0, [-15, -40, 0, -46], [15, -40, 15, 0]);
  for (let i = 0; i < 6; i++) poly(c, i % 2 ? '#f7efe0' : '#e0463f', [[0, -122], [-66 + i * 22, -56], [-44 + i * 22, -56]]);
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-55 + i * 22, -56, 11, 0, Math.PI); fill(c, i % 2 ? '#e0463f' : '#ffd23f'); }
  line(c, '#c99300', 4, [[0, -120], [0, -146]]); const f = Math.sin(t * 3) * 4; curve(c, '#ffd23f', 0, -146, [14, -150 + f, 28, -140], [14, -136 + f, 0, -132]);
}

export const GIFT_ART = {
  shipWheel: { draw: shipWheel, sway: true, w: 136, h: 156 },
  gramophone: { draw: gramophone, sway: true, w: 140, h: 156 },
  brassGlobe: { draw: brassGlobe, sway: true, w: 100, h: 120 },
  mailbox: { draw: mailbox, sway: true, w: 100, h: 120 },
  gardenGnome: { draw: gardenGnome, sway: true, w: 76, h: 124 },
  toyRobot: { draw: toyRobot, sway: true, w: 98, h: 128 },
  telescope: { draw: telescope, sway: true, w: 126, h: 148 },
  circusTent: { draw: circusTent, sway: true, w: 134, h: 152 },
};
