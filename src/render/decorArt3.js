/**
 * Decorations that suit special water (v36): three each for icy, warm, dark,
 * bright, fast and deep tanks, though they may stand anywhere. Same conventions
 * as decorArt.js: origin at the base centre, growing upward.
 */
import { TAU } from '../core/util.js';
import { fill, circle, oval, poly, line, arc, box, curve } from './giftArt.js';

const rnd = (seed, i) => { const v = Math.sin(seed * 12.99 + i * 78.23) * 43758.5; return v - Math.floor(v); };

// ---------- icy ----------
function iceCave(c, t) {
  curve(c, '#9fd4ec', -92, 0, [-104, -70, -62, -98], [-30, -138, 14, -120], [82, -116, 92, -52], [104, -20, 96, 0]);
  curve(c, '#d3f1fd', -92, 0, [-104, -70, -62, -98], [-30, -138, 14, -120], [-30, -104, -52, -66], [-70, -40, -70, 0]);
  curve(c, '#2f6f9c', -44, 0, [-48, -72, 4, -74], [56, -72, 52, 0]); curve(c, '#1f4f7c', -30, 0, [-32, -54, 6, -56], [42, -54, 40, 0]);
  for (const [x, h] of [[-26, 20], [-8, 28], [12, 22], [30, 16]]) poly(c, '#e9faff', [[x - 6, -72 + Math.abs(x) * 0.16], [x + 6, -72 + Math.abs(x) * 0.16], [x, -72 + h]]);
  oval(c, '#f7fdff', 0, -114, 48, 11, 0.05); oval(c, '#f7fdff', -70, -4, 30, 8); oval(c, '#f7fdff', 74, -3, 26, 7);
  const k = 0.4 + 0.4 * Math.sin(t * 1.6); c.globalAlpha = k; circle(c, '#fff', -58, -84, 4); circle(c, '#fff', 66, -70, 3); c.globalAlpha = 1;
}
function snowman(c, t) {
  c.save(); c.rotate(Math.sin(t * 0.9) * 0.02);
  circle(c, '#e4f3fb', 0, -28, 32); circle(c, '#fff', -4, -31, 28); circle(c, '#e4f3fb', 0, -78, 23); circle(c, '#fff', -3, -80, 20);
  line(c, '#8a5a38', 4, [[-26, -40], [-52, -58], [-60, -54]]); line(c, '#8a5a38', 4, [[-52, -58], [-54, -68]]); line(c, '#8a5a38', 4, [[26, -40], [50, -62], [58, -60]]);
  curve(c, '#e8504f', -22, -62, [0, -50, 22, -62], [24, -54, 20, -50], [0, -40, -20, -50]); box(c, '#e8504f', 6, -52, 11, 26); box(c, '#ffb3a6', 6, -32, 11, 5);
  circle(c, '#26364a', -8, -84, 3.2); circle(c, '#26364a', 8, -84, 3.2); poly(c, '#ff9b38', [[-2, -78], [-2, -73], [20, -73]]); arc(c, '#26364a', 2.4, 0, -74, 9, 0.5, 1.6);
  circle(c, '#26364a', 0, -34, 3); circle(c, '#26364a', 0, -20, 3); oval(c, '#37436b', 0, -98, 26, 5); box(c, '#37436b', -16, -124, 32, 26); box(c, '#5fc7e8', -16, -106, 32, 6); c.restore();
}
function frostTree(c, t) {
  const s = Math.sin(t * 0.8) * 2, tw = (x0, y0, a, l, w) => { if (l < 12) { circle(c, '#f4fcff', x0, y0, 4.5); return; } const x = x0 + Math.cos(a) * l, y = y0 + Math.sin(a) * l; line(c, '#a7d9f0', w, [[x0, y0], [x, y]]); line(c, '#e6f8ff', w * 0.35, [[x0 - 1, y0], [x - 1, y]]); tw(x, y, a - 0.5, l * 0.68, w * 0.7); tw(x, y, a + 0.42, l * 0.72, w * 0.7); };
  tw(s * 0.2, 0, -Math.PI / 2 + s * 0.01, 46, 12); oval(c, '#f2fbff', 0, 0, 34, 7);
}
// ---------- warm ----------
function hotSpring(c, t) {
  for (const [x, w] of [[-52, 24], [-28, 20], [30, 22], [54, 22]]) oval(c, '#8d7563', x, -10, w, 15); oval(c, '#a78c76', -44, -16, 16, 8); oval(c, '#a78c76', 44, -16, 16, 8);
  oval(c, '#2fc6c0', 0, -20, 50, 13); oval(c, '#8ff0e2', 0, -21, 38, 8); oval(c, '#8d7563', 0, -4, 46, 11); oval(c, '#a78c76', -10, -7, 24, 6);
  for (let i = 0; i < 6; i++) { const p = (t * 0.3 + i / 6) % 1; c.globalAlpha = Math.sin(p * Math.PI) * 0.7; circle(c, '#e9fffb', Math.sin(i * 2.4) * 26 + Math.sin(t * 1.4 + i) * 6, -24 - p * 70, 4 + p * 5); } c.globalAlpha = 1;
}
function parasol(c, t) {
  c.save(); c.rotate(0.1 + Math.sin(t * 0.7) * 0.015); box(c, '#f3e7cf', -4, -130, 8, 130);
  const P = ['#ff7a59', '#fff3dc']; for (let i = 0; i < 6; i++) { const a = -76 + i * 25.4, b = a + 25.4; c.beginPath(); c.moveTo(0, -156); c.quadraticCurveTo(a * 0.86, -146, a, -108); c.quadraticCurveTo((a + b) / 2, -98, b, -108); c.quadraticCurveTo(b * 0.86, -146, 0, -156); fill(c, P[i % 2]); }
  circle(c, '#ffd23f', 0, -158, 6); c.restore(); oval(c, '#f0d59a', 0, 0, 36, 8); oval(c, '#5fc7e8', 46, -10, 15, 14); arc(c, '#fff', 4, 46, -10, 11, 2.6, 4.6);
}
function tikiFace(c, t) {
  curve(c, '#8a5a34', -36, 0, [-44, -70, -32, -112], [0, -126, 32, -112], [44, -70, 36, 0]); curve(c, '#a8733f', -36, 0, [-44, -70, -32, -112], [-14, -120, -8, -118], [-22, -60, -16, 0]);
  for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4 + Math.sin(t + i) * 0.03; c.save(); c.translate(0, -110); c.rotate(a); curve(c, i % 2 ? '#5aa84a' : '#7cc45a', -7, 0, [-14, -26, 0, -48], [14, -26, 7, 0]); c.restore(); }
  poly(c, '#5c3820', [[-28, -92], [-4, -82], [-6, -74], [-28, -80]]); poly(c, '#5c3820', [[28, -92], [4, -82], [6, -74], [28, -80]]); for (const s of [-1, 1]) { oval(c, '#fff4d8', s * 15, -70, 9, 8); circle(c, '#3a2416', s * 15, -69, 4); }
  poly(c, '#5c3820', [[0, -72], [10, -50], [-10, -50]]); curve(c, '#3a2416', -24, -40, [0, -30, 24, -40], [22, -14, 0, -13], [-22, -14, -24, -40]); for (const x of [-14, -5, 5, 14]) box(c, '#fff4d8', x - 3.5, -36, 7, 9);
  for (const [x, col] of [[-24, '#ff7a59'], [24, '#ff7a59'], [0, '#ffd23f']]) circle(c, col, x, -6, 4);
}
// ---------- dark ----------
function glowMushrooms(c, t) {
  for (const [x, h, r, col, hi, ph] of [[-34, 46, 22, '#6a5bd6', '#a79bff', 0], [30, 58, 25, '#2fb6b0', '#8ff5e6', 2], [0, 86, 32, '#b25be0', '#f0b4ff', 1], [52, 26, 14, '#6a5bd6', '#a79bff', 3]]) {
    const s = Math.sin(t * 0.9 + ph) * 2; curve(c, '#dcd3f2', x - 6, 0, [x - 5, -h / 2, x - 4 + s, -h], [x, -h - 4, x + 4 + s, -h], [x + 6, -h / 2, x + 7, 0]);
    curve(c, col, x - r + s, -h, [x - r * 0.8 + s, -h - r * 1.25, x + s, -h - r * 1.2], [x + r * 0.8 + s, -h - r * 1.25, x + r + s, -h], [x + s, -h + 9, x - r + s, -h]);
    const k = 0.65 + 0.35 * Math.sin(t * 1.7 + ph); c.globalAlpha = k; for (const [a, b, q] of [[-0.45, 0.4, 0.17], [0.1, 0.75, 0.2], [0.5, 0.32, 0.14]]) circle(c, hi, x + a * r + s, -h - b * r, q * r); oval(c, hi, x + s, -h + 1, r * 0.8, 3); c.globalAlpha = 1;
  }
}
function lanternPost(c, t) {
  oval(c, '#4a5568', 0, -3, 24, 7); box(c, '#4a5568', -5, -118, 10, 116); box(c, '#66748c', -5, -118, 4, 116); line(c, '#4a5568', 7, [[0, -114], [28, -122], [34, -112]]);
  c.save(); c.translate(34, -112); c.rotate(Math.sin(t * 1.1) * 0.08); box(c, '#3a4356', -13, 0, 26, 6); const k = 0.75 + 0.25 * Math.sin(t * 3); poly(c, `rgba(255,214,110,${k})`, [[-11, 6], [11, 6], [15, 36], [-15, 36]]); circle(c, '#fff6cf', 0, 24, 6); line(c, '#3a4356', 3, [[-11, 6], [-15, 36]]); line(c, '#3a4356', 3, [[11, 6], [15, 36]]); line(c, '#3a4356', 3, [[0, 6], [0, 14]]); box(c, '#3a4356', -17, 36, 34, 6); c.restore();
  curve(c, '#3f8a5c', -6, 0, [-26, -20, -8, -44], [-12, -22, 4, 0]);
}
function moonbells(c, t) {
  for (const [x, h, d, ph] of [[-20, 84, -1, 0], [6, 112, 1, 1.5], [28, 66, 1, 3]]) {
    const s = Math.sin(t * 0.9 + ph) * 5; c.strokeStyle = '#3f7f7a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x, -h, x + d * 26 + s, -h - 4); c.stroke();
    for (const [u, z] of [[1, 1], [0.62, 0.8]]) { const bx = x + (d * 26 + s) * u * u, by = -h * (0.3 + 0.7 * u) + 2; c.save(); c.translate(bx, by); c.scale(z, z); c.rotate(s * 0.02); curve(c, '#8fb7ff', -4, 0, [-14, 8, -15, 26], [-8, 20, 0, 28], [8, 20, 15, 26], [14, 8, 4, 0]); c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + ph + u); circle(c, '#f4fbff', 0, 24, 5); c.globalAlpha = 1; c.restore(); }
  }
  curve(c, '#4f9a90', -30, 0, [-40, -26, -52, -28], [-34, -10, -16, 0]); curve(c, '#4f9a90', 14, 0, [36, -20, 56, -22], [40, -6, 30, 0]);
}
// ---------- bright ----------
function rainbowCoral(c, t) {
  ['#ff5d6c', '#ff9b38', '#ffd83d', '#63cf5f', '#3fb6f0', '#8a6bf0'].forEach((col, i) => { const a = -1.05 + i * 0.42 + Math.sin(t * 0.7 + i) * 0.02, l = 84 + (i % 2) * 20; c.save(); c.rotate(a); line(c, col, 15, [[0, -6], [0, -l]]); line(c, col, 11, [[0, -l * 0.55], [15, -l * 0.8]]); circle(c, '#fff', -2, -l, 3); circle(c, '#fff', 15, -l * 0.8, 2.4); c.restore(); });
  oval(c, '#f7e6c4', 0, -2, 36, 11);
}
function prism(c, t) {
  oval(c, '#cbb38a', 0, -3, 36, 8); const k = 0.3 + 0.12 * Math.sin(t * 1.2);
  ['255,93,108', '255,155,56', '255,216,61', '99,207,95', '63,182,240', '138,107,240'].forEach((q, i) => poly(c, `rgba(${q},${k})`, [[14, -62], [96, -86 + i * 15], [96, -71 + i * 15]])); poly(c, 'rgba(255,255,235,0.5)', [[-14, -60], [-90, -98], [-90, -88]]);
  poly(c, '#bfeaf7', [[0, -112], [46, -10], [-46, -10]]); poly(c, '#e8faff', [[0, -112], [0, -10], [-46, -10]]); poly(c, '#97d3ea', [[-46, -10], [0, -28], [46, -10]]); line(c, '#fff', 3, [[-6, -88], [-30, -32]]);
}
function sunflower(c, t) {
  const s = Math.sin(t * 0.7) * 5; c.strokeStyle = '#4f9a44'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -60, s, -112); c.stroke();
  curve(c, '#6fbf52', -4, -34, [-30, -62, -50, -52], [-34, -30, -4, -30]); curve(c, '#6fbf52', -4, -52, [24, -80, 44, -68], [30, -48, -4, -46]);
  c.save(); c.translate(s, -120); c.rotate(s * 0.02); for (let i = 0; i < 14; i++) { c.save(); c.rotate(i * TAU / 14); oval(c, i % 2 ? '#ffd23f' : '#ffb52e', 0, -29, 7.5, 15); c.restore(); } circle(c, '#8a5224', 0, 0, 20); circle(c, '#a86a30', 0, 0, 13); circle(c, '#2b2b3a', -6, -3, 2.4); circle(c, '#2b2b3a', 6, -3, 2.4); arc(c, '#2b2b3a', 2.2, 0, 1, 6, 0.4, Math.PI - 0.4); c.restore();
}
// ---------- fast ----------
function waterwheel(c, t) {
  poly(c, '#7a4f2c', [[-46, 0], [-8, -74], [8, -74], [46, 0], [32, 0], [0, -58], [-32, 0]]); c.save(); c.translate(0, -76); c.rotate(-t * 0.9);
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); box(c, '#8d5e35', -3, -58, 6, 58); box(c, '#c08a4e', -13, -66, 26, 12); c.restore(); } arc(c, '#a8733f', 8, 0, 0, 48, 0, TAU); arc(c, '#a8733f', 6, 0, 0, 24, 0, TAU); circle(c, '#5c3820', 0, 0, 9); c.restore();
  for (let i = 0; i < 4; i++) { const p = (t * 0.8 + i / 4) % 1; c.globalAlpha = 1 - p; circle(c, '#eafcff', -50 - p * 46, -50 + Math.sin(i * 3) * 18, 5 - p * 2); } c.globalAlpha = 1;
}
function pennants(c, t) {
  box(c, '#b98550', -3, -140, 7, 140); circle(c, '#ffd23f', 0, -142, 6);
  ['#ff5d6c', '#ffd83d', '#3fb6f0'].forEach((col, i) => { const y = -134 + i * 34; c.beginPath(); c.moveTo(-2, y); for (let k = 1; k <= 6; k++) c.lineTo(-2 - k * 13, y + k * 2 + Math.sin(t * 5 - k * 0.9 + i) * k * 1.1); for (let k = 6; k >= 1; k--) c.lineTo(-2 - k * 13, y + 24 - k * 1.6 + Math.sin(t * 5 - k * 0.9 + i) * k * 1.1); c.lineTo(-2, y + 24); c.closePath(); fill(c, col); }); oval(c, '#9aa7b4', 0, -2, 20, 7);
}
function riverStones(c, t, seed = 1) {
  const C = ['#8fa0ae', '#a9b7c1', '#7b8d9e', '#b8a894']; [[-44, 24, 15], [44, 26, 14], [4, 36, 20], [-16, 26, 13, 28], [20, 22, 11, 32], [2, 16, 8, 50]].forEach(([x, w, h, y = 0], i) => { oval(c, C[Math.floor(rnd(seed, i) * 4)], x, -y - h * 0.7, w, h); oval(c, 'rgba(255,255,255,0.3)', x - w * 0.25, -y - h * 1.1, w * 0.45, h * 0.3); });
  const s = Math.sin(t * 2.4) * 5; curve(c, '#5fae58', -30, -12, [-46, -26, -72 + s, -22], [-48, -14, -30, -6]);
}
// ---------- deep ----------
function deepVent(c, t) {
  curve(c, '#4a4458', -44, 0, [-26, -46, -22, -98], [-14, -106, -6, -98], [-2, -40, 6, 0]); curve(c, '#5d566f', -4, 0, [6, -76, 10, -134], [20, -142, 30, -134], [34, -60, 50, 0]); oval(c, '#ff9a4a', -14, -99, 7, 3); oval(c, '#ff9a4a', 20, -135, 9, 3.5);
  for (let i = 0; i < 7; i++) { const p = (t * 0.35 + i / 7) % 1, r = i % 2; c.globalAlpha = (1 - p) * 0.55; circle(c, '#2a2636', (r ? 20 : -14) + Math.sin(t + i * 2) * 8 * p, (r ? -136 : -100) - p * 52, 6 + p * 11); } c.globalAlpha = 1;
  for (const [x, h] of [[-54, 38], [-42, 52], [54, 44], [64, 30]]) { const s = Math.sin(t * 1.3 + x) * 3; line(c, '#f3ead8', 7, [[x, 0], [x + s, -h]]); oval(c, '#ff5a5f', x + s, -h - 6, 6, 9); } line(c, '#ff7a3a', 3, [[2, -10], [8, -36], [3, -54]]);
}
function whaleBones(c) {
  for (let i = 0; i < 6; i++) { const x = -64 + i * 25, h = 92 - Math.abs(i - 2.5) * 13; arc(c, '#cfc6b0', 8, x + 16, 2, h * 0.5, Math.PI, Math.PI * 1.75); c.strokeStyle = '#efe8d6'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x - 10, -h * 0.8, x + 26, -h); c.stroke(); }
  curve(c, '#efe8d6', 72, 0, [66, -48, 104, -46], [140, -34, 136, 0]); circle(c, '#4a4458', 96, -24, 7); line(c, '#cfc6b0', 3, [[84, -8], [132, -8]]); oval(c, '#e6cf9c', 0, 1, 92, 7);
}
function divingBell(c, t) {
  c.save(); c.rotate(Math.sin(t * 0.6) * 0.02); for (const s of [-1, 1]) line(c, '#7a5a1e', 8, [[s * 26, -24], [s * 40, 0]]); circle(c, '#c98a2a', 0, -62, 47); circle(c, '#e6ab42', -5, -66, 39); box(c, '#a86f1c', -47, -66, 94, 8); for (let i = 0; i < 6; i++) circle(c, '#ffe08a', -40 + i * 16, -62, 2.6);
  circle(c, '#a86f1c', 4, -70, 23); circle(c, '#274b6d', 4, -70, 17); c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2); circle(c, '#ffe9a0', 4, -70, 14); c.globalAlpha = 1; oval(c, '#fff', -2, -77, 5, 3, -0.6);
  box(c, '#a86f1c', -12, -118, 24, 11); arc(c, '#7a5a1e', 5, 0, -122, 9, Math.PI, TAU); c.restore();
}

export const DECOR_ART3 = {
  iceCave: { draw: iceCave, sway: true, w: 200, h: 130 }, snowman: { draw: snowman, sway: true, w: 122, h: 126 }, frostTree: { draw: frostTree, sway: true, w: 120, h: 136 },
  hotSpring: { draw: hotSpring, sway: true, w: 156, h: 90, bubbles: true }, parasol: { draw: parasol, sway: true, w: 170, h: 166 }, tikiFace: { draw: tikiFace, sway: true, w: 92, h: 158 },
  glowMushrooms: { draw: glowMushrooms, sway: true, w: 130, h: 126 }, lanternPost: { draw: lanternPost, sway: true, w: 96, h: 126 }, moonbells: { draw: moonbells, sway: true, w: 130, h: 122 },
  rainbowCoral: { draw: rainbowCoral, sway: true, w: 200, h: 112 }, prism: { draw: prism, sway: true, w: 190, h: 114 }, sunflower: { draw: sunflower, sway: true, w: 106, h: 164 },
  waterwheel: { draw: waterwheel, sway: true, w: 160, h: 144 }, pennants: { draw: pennants, sway: true, w: 150, h: 150 }, riverStones: { draw: riverStones, sway: true, w: 142, h: 70 },
  deepVent: { draw: deepVent, sway: true, w: 146, h: 190, bubbles: true }, whaleBones: { draw: whaleBones, sway: false, w: 230, h: 98 }, divingBell: { draw: divingBell, sway: true, w: 100, h: 134 },
};
/** Which of them light up in the dark: [rgb, height above the base, radius]. */
export const DECOR_GLOW3 = {
  glowMushrooms: ['200,150,255', 70, 120], lanternPost: ['255,214,110', 90, 130], moonbells: ['170,205,255', 80, 110], deepVent: ['255,140,70', 100, 110], divingBell: ['255,230,150', 70, 90], prism: ['255,250,220', 60, 80], iceCave: ['190,235,255', 60, 110], hotSpring: ['150,255,235', 30, 80],
};
