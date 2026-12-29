/**
 * Fish with special homes (v31): hunters, dangerous neighbours and loners.
 * Same conventions as fishArt3.js: facing right, centred, about 100 units long.
 * Extra anim value: `gape` 0..1 opens a hunter's mouth.
 */
import { TAU } from '../core/util.js';
import { ell, fillEll, circle, eye, smile, clipped, growTail, growFin, finSize, standing } from './fishKit.js';

export const PALETTES4 = {
  razorPiranha:   { base: { body: '#7d93b8', belly: '#ff5a48', back: '#566a92', spot: '#a9bbd8', fin: '#e8473c', tooth: '#ffffff', mouth: '#5a1a22' } },
  voltEel:        { base: { body: '#3b4a8c', belly: '#ffd84a', back: '#2c3870', bolt: '#ffe95c', fin: '#5a6cc0', mouth: '#1a2048' } },
  ghostGlassfish: { base: { body: '#dfe6ff', belly: '#f6f2ff', bone: '#a9b4e6', fin: '#c9d2fb', heart: '#ff9ec4', mouth: '#8f98c8' } },
  silverBarracuda:{ base: { body: '#b9c8d6', belly: '#f2f7fb', back: '#6f8ba3', bar: '#5b758d', fin: '#7f98ae', tooth: '#ffffff', mouth: '#33475a' } },
  stoneStinger:   { base: { body: '#a08468', belly: '#cdb595', back: '#7d6650', bump: '#b89c7c', moss: '#7fae5a', fin: '#c98a5c', spine: '#f0d9a8', mouth: '#5a4030' } },
  reefShark:      { base: { body: '#6f8ea8', belly: '#f4f8fb', back: '#54728c', fin: '#5b7a95', tip: '#2f4458', gill: '#47627a', tooth: '#ffffff', mouth: '#7a2a38' } },
  emperorArowana: { base: { body: '#e8a72e', belly: '#ffe08a', back: '#b8601e', scale: '#fff0b0', fin: '#e0572e', edge: '#ffc94a', mouth: '#7a3a12' } },
};

const finTri = (ctx, color, x0, y0, x1, y1, x2, y2) => {
  const base = (y0 + y2) / 2;
  y1 = base + (y1 - base) * finSize();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.closePath(); ctx.fill();
};
/** A tail with an upper and a lower lobe. */
function forkTail(ctx, a, x, len, up, down, color) {
  ctx.save(); ctx.translate(x, 0); ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(5, -3); ctx.quadraticCurveTo(-len * 0.4, -up * 0.35, -len, -up);
  ctx.quadraticCurveTo(-len * 0.55, 0, -len * 0.85, down); ctx.quadraticCurveTo(-len * 0.35, down * 0.4, 5, 3);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
const sideFin = (ctx, a, color, x, y, rx, ry, rot = 0.6) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + Math.sin(a.fin * 1.4) * 0.25); growFin(ctx);
  fillEll(ctx, color, -rx * 0.7, 0, rx, ry); ctx.restore();
};
/** Triangle teeth along a line. */
function teeth(ctx, color, x0, y0, x1, y1, n, h) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = i / n, q = (i + 1) / n, m = (p + q) / 2;
    ctx.moveTo(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p);
    ctx.lineTo(x0 + (x1 - x0) * m, y0 + (y1 - y0) * m + h);
    ctx.lineTo(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q);
  }
  ctx.fill();
}

// Razor Piranha: round and red-bellied, with a cheeky underbite
function razorPiranha(ctx, p, a) {
  const f = Math.sin(a.fin) * 2, g = a.gape || 0;
  forkTail(ctx, a, -34, 20, 20, 20, p.fin);
  finTri(ctx, p.back, -20, -22, -10 + f, -46, 8, -28);
  finTri(ctx, p.fin, -22, 20, -16 - f, 42, 4, 28);
  const body = () => { ctx.beginPath(); ctx.moveTo(-38, 0); ctx.quadraticCurveTo(-22, -32, 6, -31); ctx.quadraticCurveTo(32, -28, 39, -4); ctx.quadraticCurveTo(43, 14, 26, 25); ctx.quadraticCurveTo(-12, 38, -38, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 8, 30, 42, 19);
    fillEll(ctx, p.back, -4, -32, 38, 10);
    for (const [x, y] of [[-22, -6], [-12, -14], [-12, 2], [-2, -6]]) { ctx.strokeStyle = p.spot; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(x, y, 4, -1.1, 1.1); ctx.stroke(); }
    // mouth
    ctx.fillStyle = p.mouth;
    ctx.beginPath(); ctx.moveTo(16, 9 + g * 2); ctx.quadraticCurveTo(28, 6 - g * 5, 44, 3 - g * 7); ctx.lineTo(44, 13 + g * 9); ctx.quadraticCurveTo(28, 19 + g * 9, 16, 9 + g * 2); ctx.fill();
    teeth(ctx, p.tooth, 21, 14 + g * 5, 43, 12 + g * 9, 5, -6);
    teeth(ctx, p.tooth, 23, 7 - g * 2, 43, 4 - g * 6, 4, 4);
  });
  sideFin(ctx, a, p.fin, -2, 8, 9, 5);
  eye(ctx, 20, -10, 8.5, a.blink, a.sad, p.body);
  // a small cross eyebrow
  ctx.strokeStyle = p.back; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(11, -21); ctx.lineTo(27, -17); ctx.stroke();
}

// Volt Eel: long wavy body, yellow belly, a lightning line that flickers
function voltEel(ctx, p, a) {
  const N = 14, L = 150, pts = [];
  for (let i = 0; i <= N; i++) { const k = i / N; pts.push([46 - k * L, Math.sin(a.phase * 0.9 - k * 5) * 9 * k, 15 * (1 - k * 0.7) + 2]); }
  // one long fin below
  ctx.fillStyle = p.fin; ctx.beginPath();
  pts.forEach(([x, y, r], i) => { if (i < 3) return; const w = r + (6 + Math.sin(a.fin * 2 + i) * 1.5) * finSize(); i === 3 ? ctx.moveTo(x, y + r - 2) : ctx.lineTo(x, y + w); });
  for (let i = N; i >= 3; i--) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
  const body = () => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] - pts[0][2]);
    for (const [x, y, r] of pts) ctx.lineTo(x, y - r);
    for (let i = N; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + pts[i][2]);
    ctx.quadraticCurveTo(68, 12, 66, 0); ctx.quadraticCurveTo(64, -15, 46, -17); ctx.closePath();
  };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 48, 14, 24, 8);
    pts.forEach(([x, y, r], i) => { if (i < N) fillEll(ctx, p.belly, x, y + r * 0.85, 8, r * 0.35); });
    ctx.globalAlpha *= 0.65 + 0.35 * Math.sin(a.t * 7);
    ctx.strokeStyle = p.bolt; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 1; i < N; i++) { const [x, y, r] = pts[i]; const yy = y - r * 0.2 + (i % 2 ? -1 : 1) * r * 0.32; i === 1 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
    ctx.stroke();
  });
  // sparks
  ctx.strokeStyle = p.bolt; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const on = Math.sin(a.t * 5 + i * 2.1); if (on < 0.55) continue;
    const [x, y, r] = pts[3 + i * 4]; ctx.beginPath(); ctx.moveTo(x, y - r - 3); ctx.lineTo(x + 4, y - r - 8); ctx.lineTo(x, y - r - 10); ctx.lineTo(x + 5, y - r - 16); ctx.stroke();
  }
  sideFin(ctx, a, p.fin, 28, 7, 8, 5);
  eye(ctx, 50, -6, 6.5, a.blink, a.sad, p.body);
  smile(ctx, 61, 5, 6, p.mouth);
}

// Ghost Glassfish: see-through, with little bones and a pink heart
function ghostGlassfish(ctx, p, a) {
  const f = Math.sin(a.fin) * 2.5;
  ctx.save(); ctx.globalAlpha *= 0.75;
  forkTail(ctx, a, -28, 26, 20, 20, p.fin);
  standing(ctx, -16, () => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-16, -14); ctx.quadraticCurveTo(-12 + f, -42, 4 + f, -40); ctx.quadraticCurveTo(0, -26, 12, -17); ctx.closePath(); ctx.fill(); });
  finTri(ctx, p.fin, -18, 14, -14 - f, 34, 4, 18);
  ctx.restore();
  const body = () => { ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-14, -22, 10, -20); ctx.quadraticCurveTo(36, -14, 38, 1); ctx.quadraticCurveTo(34, 17, 8, 20); ctx.quadraticCurveTo(-16, 20, -34, 0); ctx.closePath(); };
  ctx.save(); ctx.globalAlpha *= 0.62; body(); ctx.fillStyle = p.body; ctx.fill(); ctx.restore();
  clipped(ctx, body, () => {
    ctx.save(); ctx.globalAlpha *= 0.5; fillEll(ctx, p.belly, 8, 16, 28, 9); ctx.restore();
    ctx.strokeStyle = p.bone; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-8, -4, 12, -2); ctx.stroke();
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) { const x = -25 + i * 6, h = 4 + i * 1.5; ctx.beginPath(); ctx.moveTo(x + 2, -2 - h); ctx.quadraticCurveTo(x - 1, -2, x + 1, h); ctx.stroke(); }
    const beat = 1 + 0.16 * Math.max(0, Math.sin(a.t * 4));
    ctx.save(); ctx.translate(11, 9); ctx.scale(beat, beat); circle(ctx, p.heart, -2, -1, 3); circle(ctx, p.heart, 2, -1, 3); ctx.fillStyle = p.heart; ctx.beginPath(); ctx.moveTo(-4.7, 0.4); ctx.lineTo(4.7, 0.4); ctx.lineTo(0, 6); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(4, -18, 16, -13); ctx.stroke();
  });
  sideFin(ctx, a, p.fin, 2, 7, 8, 4);
  eye(ctx, 21, -4, 9, a.blink, a.sad, p.body);
  smile(ctx, 33, 7, 4, p.mouth);
}

// Silver Barracuda: a long silver arrow with a toothy jaw
function silverBarracuda(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.6, g = a.gape || 0;
  forkTail(ctx, a, -54, 20, 19, 19, p.fin);
  finTri(ctx, p.fin, -36, -9, -34 + f, -26, -20, -11);
  finTri(ctx, p.fin, -2, -12, 0 + f, -27, 12, -12);
  finTri(ctx, p.fin, -36, 8, -33 - f, 24, -20, 10);
  // lower jaw, a little longer than the upper one
  ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(28, 9); ctx.quadraticCurveTo(50, 11 + g * 8, 68, 4 + g * 12); ctx.lineTo(40, 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.mouth; ctx.beginPath(); ctx.moveTo(38, 2); ctx.lineTo(63, 0 - g * 3); ctx.lineTo(64, 3.5 + g * 10); ctx.closePath(); ctx.fill();
  teeth(ctx, p.tooth, 45, 4 + g * 4, 64, 3.5 + g * 10, 4, -4);
  const body = () => { ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-40, -12, 6, -13); ctx.quadraticCurveTo(34, -13, 64, -1 - g * 4); ctx.lineTo(42, 3); ctx.quadraticCurveTo(30, 12, 4, 12); ctx.quadraticCurveTo(-40, 11, -58, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -4, -13, 60, 6);
    fillEll(ctx, p.belly, -6, 12, 52, 6);
    ctx.fillStyle = p.bar;
    for (let i = 0; i < 7; i++) { const x = -44 + i * 9; ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x + 4, -14); ctx.lineTo(x + 1, -2); ctx.closePath(); ctx.fill(); }
  });
  teeth(ctx, p.tooth, 44, 1.5, 61, -0.5 - g * 3, 4, 3.5);
  sideFin(ctx, a, p.fin, 12, 5, 8, 3.6);
  eye(ctx, 33, -4, 6.2, a.blink, a.sad, p.body);
}

// Stone Stinger: a grumpy lump of rock with mossy tufts and spines
function stoneStinger(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.5;
  ctx.save(); ctx.translate(-34, 4); ctx.rotate(a.tail * 0.7); growTail(ctx); fillEll(ctx, p.fin, -9, 0, 13, 11); ctx.strokeStyle = p.back; ctx.lineWidth = 2; for (const y of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(-2, y * 0.5); ctx.lineTo(-18, y * 1.6); ctx.stroke(); } ctx.restore();
  standing(ctx, -16, () => {
    ctx.strokeStyle = p.spine; ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) { const x = -28 + i * 8; ctx.beginPath(); ctx.moveTo(x, -14 - Math.sin(i / 5 * 3) * 8); ctx.lineTo(x - 4 + f, -29 - Math.sin(i / 5 * 3) * 10); ctx.stroke(); }
  });
  const body = () => {
    ctx.beginPath(); ctx.moveTo(-38, 6); ctx.quadraticCurveTo(-38, -10, -27, -13); ctx.quadraticCurveTo(-22, -25, -10, -21); ctx.quadraticCurveTo(0, -31, 11, -23);
    ctx.quadraticCurveTo(26, -27, 30, -14); ctx.quadraticCurveTo(43, -8, 40, 5); ctx.quadraticCurveTo(40, 20, 18, 21); ctx.lineTo(-20, 21); ctx.quadraticCurveTo(-36, 20, -38, 6); ctx.closePath();
  };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, 23, 40, 8);
    for (const [x, y, r] of [[-24, -3, 7], [-9, -13, 6], [-12, 7, 5], [4, 0, 5], [8, -18, 5]]) { circle(ctx, p.back, x + 1, y + 1.5, r); circle(ctx, p.bump, x, y, r * 0.86); }
  });
  ctx.strokeStyle = p.moss; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [x, y] of [[-31, -10], [-3, -23], [27, -18]]) for (const d of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + d * 0.5, y - 6, x + d + Math.sin(a.t * 2 + x + d) * 1.5, y - 10); ctx.stroke(); }
  sideFin(ctx, a, p.fin, 2, 14, 13, 8, 0.35);
  eye(ctx, 21, -9, 7.5, a.blink, Math.max(0.28, a.sad), p.back);
  // grumpy mouth
  ctx.strokeStyle = p.mouth; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, 9); ctx.quadraticCurveTo(30, 2, 38, 7); ctx.stroke();
}

// Reef Shark: sleek, white-bellied, with dark fin tips and a big grin
function reefShark(ctx, p, a) {
  const g = a.gape || 0, f = Math.sin(a.fin) * 1.5;
  forkTail(ctx, a, -48, 24, 30, 17, p.fin);
  const tri = (pts, tip) => {
    ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.quadraticCurveTo(pts[6], pts[7], pts[8], pts[9]); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); circle(ctx, p.tip, pts[4], pts[5], tip); ctx.restore();
  };
  standing(ctx, -14, () => { tri([-12, -13, -6, -34, -14 + f, -42, 6, -34, 14, -15], 9); });
  finTri(ctx, p.fin, -40, -7, -44 + f, -18, -28, -10);
  finTri(ctx, p.fin, -34, 8, -38 - f, 20, -22, 10);
  const body = () => { ctx.beginPath(); ctx.moveTo(-54, -1); ctx.quadraticCurveTo(-30, -16, 6, -18); ctx.quadraticCurveTo(40, -18, 57, -5); ctx.quadraticCurveTo(54, 4, 44, 9); ctx.quadraticCurveTo(24, 18, 0, 16); ctx.quadraticCurveTo(-32, 12, -54, -1); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, 0, -18, 54, 7);
    ctx.fillStyle = p.belly; ctx.beginPath(); ctx.moveTo(-54, 1); ctx.quadraticCurveTo(-10, 7, 26, 4); ctx.quadraticCurveTo(44, 1, 60, -1); ctx.lineTo(60, 24); ctx.lineTo(-54, 24); ctx.closePath(); ctx.fill();
    // the grin
    ctx.fillStyle = p.mouth;
    ctx.beginPath(); ctx.moveTo(26, 5 - g * 2); ctx.quadraticCurveTo(42, 6 - g * 3, 53, 0 - g * 4); ctx.quadraticCurveTo(48, 12 + g * 10, 36, 11 + g * 10); ctx.quadraticCurveTo(28, 9 + g * 5, 26, 5 - g * 2); ctx.fill();
    teeth(ctx, p.tooth, 29, 5.4 - g * 2, 52, 1 - g * 4, 6, 4.5);
    if (g > 0.2) teeth(ctx, p.tooth, 32, 10 + g * 9, 47, 9 + g * 9, 4, -4);
    ctx.strokeStyle = p.gill; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(8 + i * 4, -6); ctx.quadraticCurveTo(5 + i * 4, 0, 8 + i * 4, 5); ctx.stroke(); }
  });
  ctx.save(); ctx.translate(2, 9); ctx.rotate(0.15 + Math.sin(a.fin * 0.9) * 0.12); growFin(ctx);
  ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(8, -3); ctx.quadraticCurveTo(-2, 14, -18, 22); ctx.quadraticCurveTo(-14, 6, -8, -3); ctx.closePath(); ctx.fill();
  ctx.clip(); circle(ctx, p.tip, -18, 22, 8); ctx.restore();
  eye(ctx, 34, -7, 6.5, a.blink, a.sad, p.body);
}

// Emperor Arowana: a long golden blade with big scales, whiskers and red fins
function emperorArowana(ctx, p, a) {
  const f = Math.sin(a.fin) * 2;
  ctx.save(); ctx.translate(-48, 1); ctx.rotate(a.tail); growTail(ctx); fillEll(ctx, p.fin, -9, 0, 14, 12); ctx.strokeStyle = p.edge; ctx.lineWidth = 1.8; for (const y of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(0, y * 0.3); ctx.lineTo(-20, y); ctx.stroke(); } ctx.restore();
  const long = (y, dir) => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-46, y); ctx.quadraticCurveTo(-42, y + dir * (18 + f), -18, y + dir * (17 - f)); ctx.quadraticCurveTo(-8, y + dir * 12, 0, y + dir * 1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = p.edge; ctx.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const x = -40 + i * 7; ctx.beginPath(); ctx.moveTo(x + 3, y + dir * 2); ctx.lineTo(x, y + dir * 13); ctx.stroke(); } };
  standing(ctx, -10, () => long(-9, -1)); standing(ctx, 12, () => long(11, 1));
  const body = () => { ctx.beginPath(); ctx.moveTo(-52, 0); ctx.quadraticCurveTo(-44, -12, -10, -15); ctx.lineTo(34, -15); ctx.quadraticCurveTo(50, -15, 56, -8); ctx.quadraticCurveTo(50, 6, 36, 12); ctx.quadraticCurveTo(8, 21, -16, 17); ctx.quadraticCurveTo(-44, 13, -52, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -2, -17, 56, 6);
    fillEll(ctx, p.belly, 2, 18, 44, 7);
    ctx.strokeStyle = p.scale; ctx.lineWidth = 1.9;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const x = -38 + i * 9 + (r % 2) * 4.5, y = -6 + r * 7.5, on = 0.45 + 0.4 * Math.sin(a.t * 1.6 - i * 0.7 - r); ctx.save(); ctx.globalAlpha *= on; ctx.beginPath(); ctx.arc(x, y, 5, -1.25, 1.25); ctx.stroke(); ctx.restore(); }
    ctx.strokeStyle = p.back; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(26, 0, 13, 1.9, 4.4); ctx.stroke();
  });
  // whiskers on the chin
  ctx.strokeStyle = p.edge; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const d of [0, 5]) { ctx.beginPath(); ctx.moveTo(52, -3); ctx.quadraticCurveTo(64, 0 + d, 68, 9 + d + Math.sin(a.t * 2 + d) * 3); ctx.stroke(); }
  sideFin(ctx, a, p.fin, 20, 8, 13, 4.5, 0.4);
  eye(ctx, 40, -7, 6.2, a.blink, a.sad, p.body);
  ctx.strokeStyle = p.mouth; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(55, -6); ctx.quadraticCurveTo(50, 2, 43, 4); ctx.stroke();
}

export const FISH_ART4 = { razorPiranha, voltEel, ghostGlassfish, silverBarracuda, stoneStinger, reefShark, emperorArowana };

export const FISH_BOUNDS4 = {
  razorPiranha: { rx: 48, ry: 38 },
  voltEel: { rx: 86, ry: 26 },
  ghostGlassfish: { rx: 48, ry: 36 },
  silverBarracuda: { rx: 72, ry: 24 },
  stoneStinger: { rx: 48, ry: 36 },
  reefShark: { rx: 66, ry: 36 },
  emperorArowana: { rx: 68, ry: 30 },
};
