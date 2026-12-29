/**
 * The eight regulars who order fish, and the room
 * a delivered fish now lives in (for letters). Portraits are busts centred on
 * the face, about 100 wide and 120 high, in the game's flat style.
 */
import { TAU } from '../core/util.js';
import { GIFT_ART, fill, circle, oval, poly, line, arc, box, curve } from './giftArt.js';
import { FISH_BOUNDS } from './fishArt.js';
import { fishPalette, paintFish, portraitFit } from './geneArt.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { CUSTOMER_BY_ID } from '../data/customers.js';

function body(c, col, collar) { curve(c, col, -48, 66, [-46, 32, -16, 30], [0, 40, 16, 30], [46, 32, 48, 66]); if (collar) poly(c, collar, [[-17, 29], [0, 48], [17, 29], [0, 36]]); }
function face(c, skin, { eyes = '#2b2b3a', blush = 'rgba(240,110,110,0.35)', mouth = 9, r = 27 } = {}) {
  box(c, skin, -9, 18, 18, 18);
  circle(c, skin, -r, 2, 6); circle(c, skin, r, 2, 6);
  oval(c, skin, 0, 0, r, r + 3);
  circle(c, blush, -15, 9, 5.5); circle(c, blush, 15, 9, 5.5);
  circle(c, eyes, -10, -1, 3.6); circle(c, eyes, 10, -1, 3.6); circle(c, '#fff', -9, -2.2, 1.2); circle(c, '#fff', 11, -2.2, 1.2);
  if (mouth) arc(c, '#8c3f3f', 2.6, 0, 8, mouth, 0.35, Math.PI - 0.35);
}

const PEOPLE = {
  captain(c) {
    body(c, '#26466d', '#f4f7fb'); circle(c, '#ffc93d', -9, 56, 3); circle(c, '#ffc93d', 9, 56, 3);
    face(c, '#eeb48c', { mouth: 0 });
    curve(c, '#f2f5f8', -29, -2, [-32, 34, 0, 42], [32, 34, 29, -2], [18, 10, 0, 7], [-18, 10, -29, -2]);
    oval(c, '#fff', -8, 11, 10, 5, 0.2); oval(c, '#fff', 8, 11, 10, 5, -0.2); arc(c, '#9c4a45', 2.6, 0, 14, 6, 0.5, Math.PI - 0.5);
    circle(c, '#e89a78', 0, 5, 5);
    curve(c, '#f7fafc', -32, -20, [-38, -48, 0, -46], [38, -48, 32, -20]); box(c, '#1c3352', -30, -25, 60, 9); curve(c, '#16283f', -27, -17, [0, -6, 27, -17]);
    circle(c, '#ffc93d', 0, -30, 5);
  },
  singer(c) {
    oval(c, '#7d2b4a', 0, -8, 37, 38); circle(c, '#7d2b4a', 0, -44, 15); body(c, '#c23a75');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) circle(c, '#ffd1e4', s * (20 + i * 7), 34 + i * 3, 6);
    face(c, '#a96a48', { blush: 'rgba(230,70,90,0.35)', mouth: 0 }); oval(c, '#c62f52', 0, 14, 7, 4.5); oval(c, '#7a1a33', 0, 13.5, 4.5, 1.8);
    curve(c, '#7d2b4a', -28, -6, [-24, -34, 4, -30], [28, -28, 28, -4], [18, -20, 0, -19], [-18, -18, -28, -6]);
    line(c, '#2b2b3a', 2, [[-15, -5], [-18, -8]]); line(c, '#2b2b3a', 2, [[15, -5], [18, -8]]);
    circle(c, '#ffd23f', -28, 12, 4); circle(c, '#ffd23f', 28, 12, 4); circle(c, '#ff8fc0', 21, -30, 7); circle(c, '#ffe26a', 21, -30, 3);
  },
  professor(c) {
    body(c, '#6f7f4a', '#f7f3e6'); poly(c, '#b5462f', [[-11, 33], [-11, 45], [0, 39], [11, 45], [11, 33], [0, 39]]);
    for (const s of [-1, 1]) { circle(c, '#dfe3e8', s * 27, -10, 12); circle(c, '#dfe3e8', s * 31, 3, 9); circle(c, '#dfe3e8', s * 22, -22, 10); }
    face(c, '#f3c9a6', { mouth: 7 });
    curve(c, '#dfe3e8', -12, 9, [-6, 3, 0, 8], [6, 3, 12, 9], [6, 13, 0, 11], [-6, 13, -12, 9]);
    for (const s of [-1, 1]) { circle(c, 'rgba(190,235,250,0.5)', s * 10.5, -1, 9.5); arc(c, '#5a3d2b', 2.6, s * 10.5, -1, 9.5, 0, TAU); } line(c, '#5a3d2b', 2.6, [[-1.5, -2], [1.5, -2]]);
    line(c, '#c4cad2', 3, [[-15, -14], [-6, -15]]); line(c, '#c4cad2', 3, [[6, -15], [15, -14]]);
  },
  courier(c) {
    for (const [x, y] of [[-26, -8], [26, -8], [-29, 8], [29, 8], [-24, 20], [24, 20]]) circle(c, '#2a1c1c', x, y, 11);
    body(c, '#ff8a2e'); line(c, '#5c3a24', 7, [[-30, 38], [22, 66]]); face(c, '#7c4a30', { blush: 'rgba(255,120,90,0.25)', mouth: 10 });
    curve(c, '#fff', -6, 11.5, [0, 19, 6, 11.5]);
    curve(c, '#ffd23f', -31, -8, [-34, -44, 0, -44], [34, -44, 31, -8], [0, -20, -31, -8]); line(c, '#e8792a', 5, [[0, -43], [0, -17]]);
    for (const s of [-1, 1]) oval(c, '#3b4654', s * 13, -24, 12, 8); for (const s of [-1, 1]) oval(c, '#9fe3f5', s * 13, -24, 8, 5);
  },
  gardener(c) {
    body(c, '#7db05a'); for (const s of [-1, 1]) box(c, '#4c6fa8', s * 20 - 5, 32, 10, 36); box(c, '#4c6fa8', -24, 52, 48, 16);
    face(c, '#d99a72', { mouth: 0 }); curve(c, '#b9bdb6', -25, 7, [-26, 40, 0, 44], [26, 40, 25, 7], [12, 12, 0, 10], [-12, 12, -25, 7]); arc(c, '#8c3f3f', 2.6, 0, 14, 6, 0.4, Math.PI - 0.4); circle(c, '#e0835f', 0, 6, 5.5);
    oval(c, '#e2b659', 0, -20, 46, 9); curve(c, '#f0ca74', -25, -21, [-26, -50, 0, -48], [26, -50, 25, -21]); box(c, '#5f9c4a', -25, -28, 50, 7);
    circle(c, '#ff8fb0', 20, -32, 6); circle(c, '#ffe26a', 20, -32, 2.6);
  },
  kid(c) {
    body(c, '#4f9ae8'); poly(c, '#ffd23f', [[0, 42], [3, 50], [11, 50], [5, 55], [7, 63], [0, 58], [-7, 63], [-5, 55], [-11, 50], [-3, 50]]);
    curve(c, '#c9582e', -30, 4, [-40, -36, -4, -38], [36, -42, 31, 4]);
    face(c, '#f8cfb0', { mouth: 11 }); box(c, '#fff', -4, 16.5, 8, 4);
    for (const [x, y] of [[-17, 4], [-12, 7], [12, 7], [17, 4]]) circle(c, '#d98a63', x, y, 1.5);
    curve(c, '#e0703c', -29, -6, [-28, -38, 2, -33], [30, -34, 29, -6], [20, -22, 8, -16], [2, -24, -6, -15], [-16, -22, -29, -6]); curve(c, '#e0703c', -4, -33, [2, -50, 12, -44], [6, -40, 7, -32]);
  },
  star(c) {
    curve(c, '#20204a', -34, 44, [-46, -44, 0, -42], [46, -44, 34, 44]); body(c, '#51479c');
    for (const [x, y, r] of [[-28, 50, 2.4], [-12, 58, 1.8], [16, 54, 2.6], [32, 60, 1.8], [2, 47, 1.6]]) circle(c, '#ffe26a', x, y, r);
    face(c, '#e6b48e', { mouth: 6 }); curve(c, '#20204a', -29, 4, [-30, -36, 0, -34], [30, -36, 29, 4], [24, -16, 0, -17], [-24, -16, -29, 4]);
    arc(c, '#ffe9a0', 4, 0, -29, 8, 0.2, Math.PI - 0.2); circle(c, '#ffe9a0', -28, 18, 3); circle(c, '#ffe9a0', 28, 18, 3);
  },
  acrobat(c) {
    body(c, '#e0463f'); for (const x of [-30, -10, 10, 30]) poly(c, '#ffd23f', [[x, 38], [x + 7, 49], [x, 60], [x - 7, 49]]);
    face(c, '#c98a62', { mouth: 10 }); poly(c, '#4fb3e8', [[-10, -13], [-6, -6], [-10, 7], [-14, -6]]); circle(c, '#2b2b3a', -10, -1, 3.6); circle(c, '#fff', -9, -2.2, 1.2);
    curve(c, '#1f1b26', -28, -4, [-30, -36, 0, -33], [30, -36, 28, -4], [22, -20, 0, -20], [-22, -20, -28, -4]); circle(c, '#1f1b26', 0, -41, 11); box(c, '#ffd23f', -9, -35, 18, 5);
    line(c, '#1f1b26', 2.4, [[-1, 13], [-9, 10], [-13, 6]]); line(c, '#1f1b26', 2.4, [[1, 13], [9, 10], [13, 6]]);
  },
};

/** A regular, drawn to fill a canvas. */
export function drawCustomer(canvas, id) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, room = CUSTOMER_BY_ID[id].room;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = room[0]; g.fillRect(0, 0, w, h);
  const k = Math.min(w / 104, h / 118); g.setTransform(k, 0, 0, k, w / 2, h - 64 * k); PEOPLE[id](g);
}

/** The picture in a letter: the fish in its new tank, in its new owner's room. `t` moves it a little. */
export function drawLetterScene(canvas, who, fish, t = 0) {
  const g = canvas.getContext('2d'), W = 420, H = 240, room = CUSTOMER_BY_ID[who].room, dark = who === 'star';
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  box(g, room[0], 0, 0, W, H);
  for (let x = 14; x < W; x += 42) box(g, 'rgba(255,255,255,0.13)', x, 0, 16, 186);
  // window
  box(g, room[1], 22, 24, 82, 82); box(g, dark ? '#1a1c45' : '#a6e3fa', 28, 30, 70, 70);
  if (dark) for (const [x, y] of [[40, 44], [58, 66], [80, 42], [88, 82], [46, 86]]) circle(g, '#ffe9a0', x, y, 2); else { circle(g, '#ffe26a', 80, 48, 11); oval(g, '#fff', 50, 72, 14, 6); }
  box(g, room[1], 60, 24, 6, 82); box(g, room[1], 22, 62, 82, 6);
  // table, tank and stand
  box(g, room[1], 0, 196, W, 44); box(g, 'rgba(255,255,255,0.15)', 0, 196, W, 6);
  const x = 122, y = 40, w = 196, h = 156;
  box(g, '#3f5566', x - 7, y - 9, w + 14, 12); box(g, '#3f5566', x - 7, y + h - 6, w + 14, 10);
  const water = g.createLinearGradient(0, y, 0, y + h); water.addColorStop(0, '#8ae8f5'); water.addColorStop(1, '#2f9fcb'); box(g, water, x, y + 3, w, h - 9);
  curve(g, '#e8cf95', x, y + h - 6, [x, y + h - 26, x + 70, y + h - 24], [x + 140, y + h - 32, x + w, y + h - 20], [x + w, y + h - 10, x + w, y + h - 6]);
  for (const [px, c] of [[x + 22, '#4fa860'], [x + 34, '#6fc46a'], [x + w - 24, '#e06a8a']]) { g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, y + h - 20); g.quadraticCurveTo(px + 9 * Math.sin(t + px), y + h - 48, px + 5 * Math.sin(t * 1.2 + px), y + h - 74); g.stroke(); }
  const sp = SPECIES_BY_ID[fish.speciesId], b = FISH_BOUNDS[sp.art] || { rx: 50, ry: 35 };
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2 + Math.sin(t * 0.7) * 14, y + h * 0.46 + Math.sin(t * 1.4) * 5);
  const k = Math.min(128 / (2 * b.rx), 82 / (2 * b.ry)), fit = portraitFit(fish, sp.art, w / 2 / k, h / 2 / k); g.scale(k * fit.k, k * fit.k); g.translate(fit.dx, fit.dy);
  paintFish(g, sp, fishPalette(sp, fish).pal, { tail: Math.sin(t * 5) * 0.25, fin: t * 4, phase: t * 6, blink: 0, t, sad: 0 }, fish); g.restore();
  for (let i = 0; i < 4; i++) { const p = (t * 0.2 + i / 4) % 1; circle(g, 'rgba(255,255,255,0.6)', x + w - 40 + Math.sin(i * 3 + t) * 7, y + h - 22 - p * (h - 40), 2.5 + i % 2 * 1.5); }
  box(g, 'rgba(255,255,255,0.28)', x + 9, y + 10, 9, h - 40);
  // the owner looks on
  g.save(); g.translate(368, 160); g.scale(0.86, 0.86); PEOPLE[who](g); g.restore(); box(g, room[1], 318, 214, 102, 26);
  // the regular's own decoration stands on the table
  g.save(); g.translate(62, 202); const art = GIFT_ART[CUSTOMER_BY_ID[who].gift], q = 78 / Math.max(art.w, art.h); g.scale(q, q); art.draw(g, t, 1); g.restore();
}
