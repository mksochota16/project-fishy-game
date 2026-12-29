/** Drawings for the Shipwreck: rooms with their furniture, walls, doors, chests, jars and the plan. */
import { TAU } from '../core/util.js';
import { circle, oval, poly, line, arc, box, curve } from './giftArt.js';
import { RW, RH, COLS, ROWS, LOCKS, cellOf, doorPoint } from '../data/wreck.js';

const FLOOR = RH - 40;
const round = (c, col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** Furniture per room, standing on FLOOR and hanging on the wall. */
const FURNITURE = {
  'Main deck'(c, t) { box(c, '#6b4a2a', 530, 30, 40, FLOOR - 30); for (let i = 0; i < 5; i++) line(c, '#8a6a45', 6, [[550, 70 + i * 70], [420 - i * 34, FLOOR]]); curve(c, '#cfc3a4', 572, 80, [800, 120 + Math.sin(t) * 14, 860, 250], [700, 270, 572, 330]); arc(c, '#a8733f', 16, 250, 330, 72, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(c, '#a8733f', 10, [[250 + Math.cos(a) * 18, 330 + Math.sin(a) * 18], [250 + Math.cos(a) * 104, 330 + Math.sin(a) * 104]]); } circle(c, '#e2b659', 250, 330, 20); },
  Galley(c) { round(c, '#4a5568', 420, FLOOR - 170, 260, 170, 12); round(c, '#2b3444', 450, FLOOR - 120, 90, 84, 8); circle(c, '#ff9a3c', 495, FLOOR - 70, 18); oval(c, '#5a6b80', 610, FLOOR - 186, 56, 30); box(c, '#8a5a35', 120, 200, 260, 14); for (let i = 0; i < 4; i++) { circle(c, ['#e8504f', '#5fb3e8', '#f2b92e', '#7fc97a'][i], 155 + i * 62, 178, 22); } for (let i = 0; i < 4; i++) { line(c, '#7d8a96', 6, [[760 + i * 62, 150], [760 + i * 62, 200]]); oval(c, '#9aa8b0', 760 + i * 62, 224, 24, 28); } },
  'Crew bunks'(c, t) { for (const x of [160, 460, 760]) for (const y of [210, 350]) { const s = Math.sin(t * 1.2 + x) * 6; line(c, '#c9b58a', 5, [[x, y], [x + 30, y + 40]]); line(c, '#c9b58a', 5, [[x + 220, y], [x + 190, y + 40]]); curve(c, y < 300 ? '#d98a5a' : '#6fa8c9', x + 26, y + 36, [x + 110, y + 116 + s, x + 194, y + 36], [x + 110, y + 70 + s, x + 26, y + 36]); } },
  'Map room'(c) { round(c, '#8a5a35', 330, FLOOR - 120, 440, 26, 6); box(c, '#6b4a2a', 360, FLOOR - 96, 26, 96); box(c, '#6b4a2a', 714, FLOOR - 96, 26, 96); poly(c, '#f0dfb0', [[400, FLOOR - 122], [640, FLOOR - 122], [620, FLOOR - 150], [420, FLOOR - 150]]); circle(c, '#5fb3e8', 700, FLOOR - 170, 44); curve(c, '#7fc97a', 670, FLOOR - 190, [700, FLOOR - 200, 716, FLOOR - 170], [690, FLOOR - 150, 670, FLOOR - 190]); round(c, '#f0dfb0', 330, 120, 440, 230, 8); curve(c, '#c9a868', 380, 200, [470, 130, 540, 210], [470, 290, 380, 200]); curve(c, '#c9a868', 590, 250, [660, 180, 720, 260], [650, 320, 590, 250]); c.setLineDash([12, 10]); line(c, '#e8504f', 5, [[470, 210], [560, 300], [650, 250]]); c.setLineDash([]); },
  'Cannon deck'(c) { for (const x of [250, 640]) { round(c, '#8a5a35', x, FLOOR - 70, 190, 44, 8); circle(c, '#5b3c24', x + 40, FLOOR - 18, 24); circle(c, '#5b3c24', x + 150, FLOOR - 18, 24); round(c, '#3a4454', x + 10, FLOOR - 128, 230, 62, 26); circle(c, '#232b38', x + 232, FLOOR - 97, 24); round(c, '#0f3a52', x + 40, 180, 130, 110, 12); arc(c, '#8a5a35', 12, x + 105, 235, 74, 0, TAU); } for (let i = 0; i < 6; i++) circle(c, '#3a4454', 480 + (i % 3) * 40 + (i > 2 ? 20 : 0), FLOOR - 20 - (i > 2 ? 34 : 0), 20); },
  'Cargo hold'(c) { for (const [x, y, s] of [[180, 0, 150], [330, 0, 120], [210, 150, 120], [760, 0, 160], [900, 0, 110]]) { box(c, '#b07a4a', x, FLOOR - y - s, s, s); box(c, '#8a5a35', x, FLOOR - y - s, s, 12); box(c, '#8a5a35', x, FLOOR - y - 12, s, 12); line(c, '#8a5a35', 10, [[x + 8, FLOOR - y - 8], [x + s - 8, FLOOR - y - s + 8]]); } for (const x of [500, 610]) { oval(c, '#9c653c', x, FLOOR - 66, 50, 66); box(c, '#4a5568', x - 47, FLOOR - 92, 94, 9); box(c, '#4a5568', x - 47, FLOOR - 46, 94, 9); } },
  'Music room'(c, t) { round(c, '#6b3f2a', 360, FLOOR - 230, 330, 230, 12); box(c, '#fff8e6', 380, FLOOR - 128, 290, 34); for (let i = 0; i < 12; i++) box(c, '#2b2b3a', 394 + i * 23, FLOOR - 128, 10, 20); round(c, '#8a5a35', 370, FLOOR - 94, 310, 16, 4); poly(c, '#f0dfb0', [[470, FLOOR - 214], [580, FLOOR - 214], [580, FLOOR - 140], [470, FLOOR - 140]]); circle(c, '#c9824a', 200, 330, 48); circle(c, '#c9824a', 200, 262, 34); circle(c, '#3a2a20', 200, 318, 13); box(c, '#6b4a2a', 193, 130, 14, 130); for (let i = 0; i < 3; i++) { const x = 780 + i * 80, y = 220 + Math.sin(t * 1.5 + i) * 16; c.globalAlpha *= 0.6; circle(c, '#ffe680', x, y, 13); line(c, '#ffe680', 5, [[x + 11, y], [x + 11, y - 46]]); c.globalAlpha /= 0.6; } },
  'Sail loft'(c, t) { for (const [x, col] of [[150, '#e9dfc4'], [440, '#d98a8a'], [730, '#cfd9e4']]) { box(c, '#6b4a2a', x - 10, 90, 240, 14); curve(c, col, x, 104, [x + 20 + Math.sin(t + x) * 10, 260, x + 10, 380], [x + 110, 420, x + 210, 380], [x + 200 + Math.sin(t + x) * 10, 260, x + 220, 104]); } for (const x of [300, 640]) { oval(c, '#c9b58a', x, FLOOR - 22, 66, 24); oval(c, '#a8946a', x, FLOOR - 28, 30, 9); } },
  'Sick bay'(c) { round(c, '#e8eef4', 330, FLOOR - 100, 340, 50, 12); box(c, '#9aa8b0', 340, FLOOR - 50, 14, 50); box(c, '#9aa8b0', 646, FLOOR - 50, 14, 50); round(c, '#fff', 340, FLOOR - 128, 90, 40, 14); round(c, '#fff', 200, 150, 170, 170, 12); box(c, '#e8504f', 270, 180, 30, 110); box(c, '#e8504f', 230, 220, 110, 30); box(c, '#8a5a35', 640, 250, 280, 14); for (let i = 0; i < 5; i++) { round(c, ['#7fe0c8', '#ff9ab0', '#ffd23f', '#a9c8ff', '#c9a0ff'][i], 660 + i * 52, 196, 34, 54, 8); box(c, '#6b4a2a', 670 + i * 52, 184, 14, 13); } },
  Workshop(c) { round(c, '#8a5a35', 320, FLOOR - 130, 420, 30, 6); box(c, '#6b4a2a', 350, FLOOR - 100, 30, 100); box(c, '#6b4a2a', 680, FLOOR - 100, 30, 100); round(c, '#c9a878', 260, 130, 540, 180, 10); line(c, '#6b4a2a', 12, [[330, 170], [330, 280]]); box(c, '#7d8a96', 296, 160, 70, 26); poly(c, '#9aa8b0', [[430, 170], [580, 190], [580, 226], [430, 236]]); round(c, '#8a5a35', 580, 176, 60, 56, 14); arc(c, '#7d8a96', 12, 720, 196, 24, 0.6, 5.6); line(c, '#7d8a96', 14, [[720, 220], [720, 286]]); round(c, '#e8504f', 480, FLOOR - 170, 110, 40, 6); },
  Library(c) { for (const x of [140, 420, 700]) { round(c, '#6b4a2a', x, 110, 240, FLOOR - 110, 8); for (let r = 0; r < 4; r++) { box(c, '#4a3220', x + 14, 128 + r * 110, 212, 92); for (let i = 0; i < 8; i++) { const h = 56 + ((i * 7 + r * 5 + x) % 4) * 9; box(c, ['#e8504f', '#3f8fd0', '#f2b92e', '#5fae5a', '#a777e3', '#d98a5a'][(i * 3 + r + x) % 6], x + 18 + i * 26, 220 + r * 110 - h, 21, h); } } } },
  "Captain's cabin"(c, t) { round(c, '#0f3a52', 330, 120, 440, 210, 20); for (let i = 0; i < 4; i++) box(c, '#e2b659', 326 + i * 146, 116, 12, 218); box(c, '#e2b659', 326, 220, 448, 12); curve(c, '#a8323f', 320, 100, [300, 260, 230, 380], [250, 220, 250, 100]); curve(c, '#a8323f', 780, 100, [800, 260, 870, 380], [850, 220, 850, 100]); round(c, '#7a4a22', 400, FLOOR - 130, 300, 130, 10); round(c, '#8f5a2c', 380, FLOOR - 146, 340, 24, 8); circle(c, '#ffe680', 660, FLOOR - 172, 16 + Math.sin(t * 6) * 2); box(c, '#e2b659', 650, FLOOR - 158, 20, 14); round(c, '#2b2b3a', 440, FLOOR - 184, 90, 36, 14); oval(c, '#2b2b3a', 485, FLOOR - 150, 74, 10); },
};
export function drawRoom(ctx, room, t) {
  const deck = room.kind === 'Main deck', cabin = room.kind === "Captain's cabin";
  ctx.fillStyle = deck ? '#1f6f8f' : cabin ? '#6b2f3a' : '#3f5a5f'; ctx.fillRect(0, 0, RW, RH);
  if (!deck) { ctx.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 66; y < RH; y += 66) ctx.fillRect(0, y, RW, 5); for (let i = 0; i < 9; i++) ctx.fillRect((i * 263 + room.seed * 400) % RW, 66 * (i % 9), 5, 66); }
  FURNITURE[room.kind]?.(ctx, t);
  // things grown over the years
  for (let i = 0; i < 4; i++) { const x = 90 + ((room.seed * 977 + i * 0.29) % 1) * (RW - 180); ctx.strokeStyle = i % 2 ? '#4f9a62' : '#3f7f5a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.quadraticCurveTo(x + 16, FLOOR - 40, x + Math.sin(t * 1.3 + i) * 12, FLOOR - 74 - i * 8); ctx.stroke(); }
  ctx.fillStyle = 'rgba(8,60,84,0.3)'; ctx.fillRect(0, 0, RW, RH);
}
/** Beams around a room, open where a door is. */
export function drawWalls(ctx, x, y, doors) {
  const T = 26, beam = (a, b, w, h) => { ctx.fillStyle = '#5b3c24'; ctx.fillRect(a, b, w, h); ctx.fillStyle = '#8a5a35'; if (w > h) ctx.fillRect(a, b, w, 9); else ctx.fillRect(a, b, 9, h); };
  const has = (px, py) => doors.some((d) => Math.abs(d.x - px) < 2 && Math.abs(d.y - py) < 2), G = 124;
  for (const wy of [y, y + RH]) { if (has(x + RW / 2, wy)) { beam(x - T, wy - T, RW / 2 - G + T, T * 2); beam(x + RW / 2 + G, wy - T, RW / 2 - G + T, T * 2); } else beam(x - T, wy - T, RW + T * 2, T * 2); }
  for (const wx of [x, x + RW]) { if (has(wx, y + RH / 2)) { beam(wx - T, y - T, T * 2, RH / 2 - G + T); beam(wx - T, y + RH / 2 + G, T * 2, RH / 2 - G + T); } else beam(wx - T, y - T, T * 2, RH + T * 2); }
}
export function drawDoor(ctx, p, e, shake) {
  ctx.save(); ctx.translate(p.x + shake, p.y); if (!p.vertical) ctx.rotate(Math.PI / 2);
  if (e.kind === 'crate') { for (const y of [-62, 62]) { box(ctx, '#b97c4b', -60, y - 60, 120, 120); box(ctx, '#8a5a35', -60, y - 60, 120, 13); box(ctx, '#8a5a35', -60, y + 47, 120, 13); line(ctx, '#8a5a35', 12, [[-50, y + 48], [50, y - 48]]); } } else {
    const c = LOCKS[e.lock].color; round(ctx, '#6b4a2a', -20, -124, 40, 248, 6); round(ctx, c, -26, -100, 52, 24, 6); round(ctx, c, -26, 76, 52, 24, 6); circle(ctx, c, 0, 0, 40); circle(ctx, '#2b2b3a', 0, -8, 11); poly(ctx, '#2b2b3a', [[-6, -4], [6, -4], [10, 20], [-10, 20]]);
  }
  ctx.restore();
}
export function drawChest(ctx, c, t) {
  ctx.save(); ctx.translate(c.x, c.y + 34); ctx.scale(c.big ? 1.6 : 1.1, c.big ? 1.6 : 1.1);
  const lift = c.done ? 1 : c.open * 0.35, wood = c.big ? '#a8323f' : '#9c653c';
  if (c.done) { oval(ctx, '#ffe680', 0, -46, 38, 14); for (let i = 0; i < 3; i++) circle(ctx, '#ffd23f', -20 + i * 20, -52, 10); }
  round(ctx, wood, -48, -46, 96, 46, 6); box(ctx, '#e2b659', -48, -28, 96, 7); box(ctx, '#e2b659', -34, -46, 8, 46); box(ctx, '#e2b659', 26, -46, 8, 46);
  ctx.save(); ctx.translate(-48, -46); ctx.rotate(-lift * 1.1); curve(ctx, wood, 0, 0, [4, -36, 48, -36], [92, -36, 96, 0]); line(ctx, '#e2b659', 6, [[0, 0], [96, 0]]); ctx.restore();
  if (!c.done) { round(ctx, '#ffd23f', -10, -40, 20, 22, 5); if (c.open > 0) arc(ctx, '#fff', 8, 0, -106, 22, -Math.PI / 2, -Math.PI / 2 + TAU * c.open); else if (c.big) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3); circle(ctx, '#ffe680', 30, -84, 6); circle(ctx, '#ffe680', -26, -92, 4); } }
  ctx.restore();
}
export function drawKey(ctx, x, y, color, s, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.5) * 0.15); for (const [c, w] of [['rgba(255,255,255,0.85)', 17], [color, 10]]) { arc(ctx, c, w, -20, 0, 14, 0, TAU); line(ctx, c, w, [[-5, 0], [34, 0]]); line(ctx, c, w, [[20, 0], [20, 14]]); line(ctx, c, w, [[33, 0], [33, 12]]); } ctx.restore();
}
/** A big jar: the back is drawn behind the fish, the front half in front of it. */
export function drawJar(ctx, x, y, front) {
  ctx.save(); ctx.translate(x, y + 34); if (!front) { curve(ctx, '#7a3f2a', -40, -150, [-96, -90, -56, 0], [0, 12, 56, 0], [96, -90, 40, -150]); oval(ctx, '#3a1f18', 0, -150, 46, 14); } else { ctx.globalAlpha *= 0.72; curve(ctx, '#c9714a', -76, -76, [-78, -30, -54, 0], [0, 12, 54, 0], [78, -30, 76, -76], [0, -56, -76, -76]); line(ctx, '#f0c08a', 6, [[-62, -40], [-30, -28], [0, -40], [30, -28], [62, -40]]); } ctx.restore();
}
/** The plan of the ship: rooms you have seen, doors and where you are. */
export function drawPlan(ctx, x, y, g, t) {
  const w = 62, h = 46, at = (i) => { const [c, r] = cellOf(i); return [x + 12 + c * w, y + 12 + r * h]; };
  round(ctx, 'rgba(6,30,50,0.6)', x, y, COLS * w + 24, ROWS * h + 24 + 50, 18);
  for (const r of g.plan.rooms) { const [a, b] = at(r.i), seen = g.seen[r.i]; ctx.fillStyle = seen ? (r.i === g.plan.last ? '#c9606a' : '#8fc4d4') : 'rgba(255,255,255,0.12)'; ctx.fillRect(a + 3, b + 3, w - 6, h - 6); if (seen && g.plan.chests.some((c) => c.room === r.i && !c.done)) box(ctx, '#ffd23f', a + w - 19, b + 8, 10, 10); }
  for (const e of Object.values(g.plan.edges)) if (g.seen[e.a] || g.seen[e.b]) { const [a, b] = at(Math.min(e.a, e.b)), v = doorPoint(e.a, e.b).vertical, px = v ? a + w : a + w / 2, py = v ? b + h / 2 : b + h; if (e.kind === 'lock') circle(ctx, LOCKS[e.lock].color, px, py, 8); else box(ctx, e.kind === 'crate' ? '#b97c4b' : '#8fc4d4', px - 6, py - 6, 12, 12); }
  const c = g.x / RW, r = g.y / RH; circle(ctx, '#fff', x + 12 + c * w, y + 12 + r * h, 8 + Math.sin(t * 5) * 1.5); circle(ctx, '#ff9a3c', x + 12 + c * w, y + 12 + r * h, 5);
  for (let s = 1; s <= 3; s++) { ctx.globalAlpha = g.keys.includes(s) ? 1 : 0.22; drawKey(ctx, x + 50 + (s - 1) * 84, y + ROWS * h + 46, LOCKS[s].color, 0.75); } ctx.globalAlpha = 1;
}
