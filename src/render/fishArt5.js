/**
 * Twelve more fish with special homes (v33), so every kind of tank suits at least four.
 * Same conventions as fishArt4.js: facing right, centred, about 100 units long.
 */
import { TAU } from '../core/util.js';
import { ell, fillEll, circle, eye, smile, clipped, growTail, growFin, finSize, standing } from './fishKit.js';
import { finTri, forkTail, sideFin, teeth } from './fishArt4.js';

export const PALETTES5 = {
  arcticTuna:    { base: { body: '#7fb2dc', belly: '#f7fcff', back: '#33618f', snow: '#ffffff', fin: '#4d80b0', finlet: '#ffd66b', mouth: '#2c4f73' } },
  pepperLoach:   { base: { body: '#f2683c', belly: '#ffd9a0', back: '#cf4526', bar: '#7a2418', fin: '#ff9a4a', whisker: '#ffc27a', mouth: '#7a2418' } },
  mirrorScaler:  { base: { body: '#c4d3ea', belly: '#f4f8ff', back: '#8fa6cc', scale: '#ffffff', shine: '#9fdcff', gleam: '#ffe07a', fin: '#a58fe0', mouth: '#5c6c92' } },
  paintedParrotfish: { base: { body: '#23c4b2', belly: '#ffe066', back: '#4a78e8', cheek: '#ff7eb0', scale: '#7ff0df', fin: '#ff7eb0', edge: '#ffd23f', beak: '#fff4d8', mouth: '#0f7468' } },
  stormMarlin:   { base: { body: '#3f66c4', belly: '#eef4ff', back: '#1f3676', bar: '#8fb4ff', fin: '#2c4a9a', edge: '#6f9bff', bill: '#2a427f', mouth: '#1b2c5e' } },
  torrentFlyer:  { base: { body: '#4fa8e0', belly: '#f2fbff', back: '#2a6fae', fin: '#9fe4f2', rib: '#4fb6d6', mouth: '#1f5480' } },
  dumboDrifter:  { base: { body: '#ff9d86', belly: '#ffd3c0', back: '#ee7a6a', fin: '#ff8674', inner: '#ffc3ae', mouth: '#a83f3f' } },
  shyJawfish:    { base: { body: '#f0cf6a', belly: '#fff5d4', back: '#caa044', bar: '#b58a3a', fin: '#7cc7d9', edge: '#3f8ea6', mouth: '#8a4a2e', inside: '#c96a5a' } },
  paperNautilus: { base: { body: '#fff3e2', belly: '#ffffff', back: '#ecd2b4', stripe: '#d9774a', flesh: '#f7a9b8', arm: '#ee8ba2', mouth: '#a24a60' } },
  sabrePike:     { base: { body: '#7f9a4a', belly: '#eff2c8', back: '#566d2e', bar: '#c9d98a', fin: '#c98a3a', tooth: '#ffffff', mouth: '#4a2a20' } },
  veilStinger:   { base: { bell: '#8f7af0', rim: '#6a52d8', inner: '#d9cfff', tent: '#b7a6ff', veil: '#efeaff', glow: '#fff3a8', mouth: '#4a38a8' } },
  thunderRay:    { base: { body: '#4a5a92', belly: '#cfd9f7', back: '#35427a', edge: '#2a3563', bolt: '#ffe45c', mouth: '#1c244a' } },
};

// Arctic Tuna: a plump torpedo with a frosty back and little yellow finlets
function arcticTuna(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.4;
  // a crescent tail on a thin stalk
  ctx.save(); ctx.translate(-50, 0); ctx.rotate(a.tail); growTail(ctx); ctx.fillStyle = p.fin;
  ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(2, -16, -16, -29); ctx.quadraticCurveTo(-11, -12, -11, 0); ctx.quadraticCurveTo(-11, 12, -16, 29); ctx.quadraticCurveTo(2, 16, 8, 4); ctx.closePath(); ctx.fill(); ctx.restore();
  finTri(ctx, p.fin, -4, -18, -2 + f, -38, 12, -19);
  finTri(ctx, p.fin, -14, 16, -20 - f, 36, 2, 18);
  for (let i = 0; i < 4; i++) { finTri(ctx, p.finlet, -20 - i * 7, -15 + i * 2.6, -26 - i * 7, -23 + i * 2.6, -14 - i * 7, -17 + i * 2.6); finTri(ctx, p.finlet, -24 - i * 6, 13 - i * 2.6, -30 - i * 6, 21 - i * 2.6, -18 - i * 6, 15 - i * 2.6); }
  const body = () => { ctx.beginPath(); ctx.moveTo(-52, 0); ctx.quadraticCurveTo(-26, -21, 6, -22); ctx.quadraticCurveTo(38, -20, 52, 0); ctx.quadraticCurveTo(38, 19, 6, 20); ctx.quadraticCurveTo(-26, 19, -52, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    ctx.fillStyle = p.back; ctx.beginPath(); ctx.moveTo(-56, -1); ctx.quadraticCurveTo(-4, -14, 56, -7); ctx.lineTo(56, -26); ctx.lineTo(-56, -26); ctx.closePath(); ctx.fill();
    fillEll(ctx, p.belly, 2, 19, 46, 12);
    // frost lying on the back
    ctx.fillStyle = p.snow; ctx.beginPath(); ctx.moveTo(-34, -30);
    for (let i = 0; i <= 6; i++) { const x = -30 + i * 9; ctx.lineTo(x, -16 - Math.sin((i / 6) * Math.PI) * 4); ctx.lineTo(x + 4.5, -10 - Math.sin((i / 6) * Math.PI) * 5); }
    ctx.lineTo(30, -30); ctx.closePath(); ctx.fill();
  });
  sideFin(ctx, a, p.fin, 14, 5, 13, 4.5, 0.4);
  eye(ctx, 33, -4, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 45, 6, 6, p.mouth);
}

// Pepper Loach: long and stripy, always tasting the sand with its whiskers
function pepperLoach(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.6;
  ctx.save(); ctx.translate(-44, 0); ctx.rotate(a.tail); growTail(ctx); fillEll(ctx, p.fin, -9, 0, 14, 10); ctx.strokeStyle = p.bar; ctx.lineWidth = 2; for (const y of [-4, 4]) { ctx.beginPath(); ctx.moveTo(-1, y * 0.4); ctx.lineTo(-19, y); ctx.stroke(); } ctx.restore();
  finTri(ctx, p.fin, -16, -12, -10 + f, -28, 4, -14);
  finTri(ctx, p.fin, -26, 10, -24 - f, 23, -12, 12);
  const body = () => { ctx.beginPath(); ctx.moveTo(-48, 0); ctx.quadraticCurveTo(-38, -13, -6, -14); ctx.quadraticCurveTo(32, -17, 46, 0); ctx.quadraticCurveTo(46, 9, 34, 12); ctx.quadraticCurveTo(-34, 16, -48, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -4, -16, 48, 7);
    fillEll(ctx, p.belly, 2, 14, 44, 6);
    ctx.strokeStyle = p.bar; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = -36 + i * 12; ctx.beginPath(); ctx.moveTo(x, -16); ctx.quadraticCurveTo(x + 4, -5, x, 3); ctx.stroke(); }
  });
  ctx.strokeStyle = p.whisker; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const w = Math.sin(a.t * 3 + i) * 2.5; ctx.beginPath(); ctx.moveTo(43 - i * 4, 7 + i); ctx.quadraticCurveTo(50 - i * 5, 12, 50 - i * 7 + w, 20 + i); ctx.stroke(); }
  sideFin(ctx, a, p.fin, 14, 7, 10, 5);
  eye(ctx, 29, -5, 7, a.blink, a.sad, p.body);
  smile(ctx, 42, 3, 5, p.mouth);
}

// Mirror Scaler: a tall silver disc whose big scales flash one after another
function mirrorScaler(ctx, p, a) {
  const f = Math.sin(a.fin) * 2;
  forkTail(ctx, a, -32, 22, 20, 20, p.fin);
  standing(ctx, -26, () => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-26, -18); ctx.quadraticCurveTo(-20 + f, -46, 4 + f, -44); ctx.quadraticCurveTo(10, -34, 20, -26); ctx.closePath(); ctx.fill(); });
  standing(ctx, 26, () => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-26, 18); ctx.quadraticCurveTo(-20 - f, 44, 0 - f, 42); ctx.quadraticCurveTo(6, 34, 14, 27); ctx.closePath(); ctx.fill(); });
  const body = () => ell(ctx, 2, 0, 36, 30);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -2, -30, 38, 11);
    fillEll(ctx, p.belly, 6, 28, 32, 11);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
      const x = -26 + i * 11 + (r % 2) * 5.5, y = -15 + r * 10, g = Math.max(0, Math.sin(a.t * 1.8 - (i + r) * 0.8));
      if (x > 12) continue;
      const tile = () => { ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y - 5.5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5.5); ctx.closePath(); ctx.fill(); };
      ctx.fillStyle = (i + r) % 2 ? p.shine : p.scale; tile();
      ctx.save(); ctx.globalAlpha *= g; ctx.fillStyle = (i + r) % 3 ? p.scale : p.gleam; tile(); ctx.restore();
    }
  });
  // one bright star wandering over the scales
  const k = (a.t * 0.35) % 1, sx = -22 + k * 34, sy = Math.sin(k * 9) * 12, sr = 7 * Math.sin(k * Math.PI);
  ctx.fillStyle = p.scale; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? sr * 0.28 : sr, q = i * TAU / 8; ctx.lineTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r); } ctx.fill();
  sideFin(ctx, a, p.fin, 10, 10, 10, 5);
  eye(ctx, 23, -6, 8.5, a.blink, a.sad, p.body);
  smile(ctx, 34, 7, 6, p.mouth);
}

// Painted Parrotfish: turquoise, pink and yellow, with a big friendly beak
function paintedParrot(ctx, p, a) {
  const f = Math.sin(a.fin) * 2;
  ctx.save(); ctx.translate(-38, 0); ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(4, -7); ctx.quadraticCurveTo(-14, -12, -24, -22); ctx.quadraticCurveTo(-18, 0, -24, 22); ctx.quadraticCurveTo(-14, 12, 4, 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.edge; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-22, -18); ctx.quadraticCurveTo(-17, 0, -22, 18); ctx.stroke(); ctx.restore();
  const long = (x0, x1, y, dir) => standing(ctx, y, () => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(x0, y - dir * 6); ctx.quadraticCurveTo(x0 + 2, y + dir * (13 + f), (x0 + x1) / 2, y + dir * (12 - f)); ctx.quadraticCurveTo(x1 - 4, y + dir * 11, x1, y - dir * 3); ctx.closePath(); ctx.fill(); });
  long(-32, 20, -21, -1); long(-28, 4, 20, 1);
  const body = () => { ctx.beginPath(); ctx.moveTo(-42, 0); ctx.quadraticCurveTo(-24, -25, 6, -25); ctx.quadraticCurveTo(36, -23, 42, -2); ctx.quadraticCurveTo(40, 20, 10, 24); ctx.quadraticCurveTo(-24, 24, -42, 0); ctx.closePath(); };
  // the beak sticks out in front
  ctx.fillStyle = p.beak; ctx.beginPath(); ctx.moveTo(36, -8); ctx.quadraticCurveTo(52, -6, 50, 3); ctx.quadraticCurveTo(51, 11, 35, 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.mouth; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -8, -26, 42, 13);
    fillEll(ctx, p.belly, 0, 25, 36, 11);
    ctx.strokeStyle = p.scale; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-28 + i * 10 + (r % 2) * 5, -7 + r * 9, 5, -1.2, 1.2); ctx.stroke(); }
    ctx.strokeStyle = p.cheek; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(42, -12); ctx.quadraticCurveTo(22, -20, 12, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 13); ctx.quadraticCurveTo(24, 16, 14, 6); ctx.stroke();
  });
  ctx.strokeStyle = p.mouth; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(50, 3); ctx.quadraticCurveTo(44, 5, 38, 2); ctx.stroke();
  sideFin(ctx, a, p.edge, 6, 8, 11, 5);
  eye(ctx, 26, -6, 8, a.blink, a.sad, p.body);
}

// Storm Marlin: a long spear of a nose and a sail that ripples like a flag
function stormMarlin(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.5;
  ctx.save(); ctx.translate(-52, 0); ctx.rotate(a.tail); growTail(ctx); ctx.fillStyle = p.fin;
  ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(0, -16, -20, -30); ctx.quadraticCurveTo(-13, -12, -12, 0); ctx.quadraticCurveTo(-13, 12, -20, 30); ctx.quadraticCurveTo(0, 16, 8, 4); ctx.closePath(); ctx.fill(); ctx.restore();
  standing(ctx, -10, () => {
    const top = []; for (let i = 0; i <= 8; i++) top.push([24 - i * 7, -13 - Math.sin(Math.pow(i / 8, 0.7) * Math.PI) * 28 - (i === 8 ? 0 : 5) + Math.sin(a.t * 4 - i * 0.9) * 1.8]);
    ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(26, -8); for (const [x, y] of top) ctx.lineTo(x, y); ctx.lineTo(-34, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = p.edge; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(top[i][0] + 2, -10); ctx.lineTo(top[i][0], top[i][1] + 3); ctx.stroke(); }
  });
  finTri(ctx, p.fin, -34, 8, -36 - f, 24, -22, 11);
  // the bill
  ctx.fillStyle = p.bill; ctx.beginPath(); ctx.moveTo(38, -8); ctx.quadraticCurveTo(58, -5, 86, -3); ctx.quadraticCurveTo(60, 0, 40, 2); ctx.closePath(); ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(-54, 0); ctx.quadraticCurveTo(-26, -14, 10, -16); ctx.quadraticCurveTo(36, -15, 48, -4); ctx.quadraticCurveTo(48, 4, 38, 8); ctx.quadraticCurveTo(10, 17, -14, 13); ctx.quadraticCurveTo(-36, 9, -54, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    ctx.fillStyle = p.back; ctx.beginPath(); ctx.moveTo(-56, -1); ctx.quadraticCurveTo(0, -10, 52, -6); ctx.lineTo(52, -20); ctx.lineTo(-56, -20); ctx.closePath(); ctx.fill();
    fillEll(ctx, p.belly, 0, 15, 46, 8);
    ctx.strokeStyle = p.bar; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-34 + i * 10, -8); ctx.lineTo(-36 + i * 10, 3); ctx.stroke(); }
  });
  sideFin(ctx, a, p.fin, 14, 7, 15, 4, 0.5);
  eye(ctx, 31, -4, 6.6, a.blink, a.sad, p.body);
  ctx.strokeStyle = p.mouth; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(47, 1); ctx.quadraticCurveTo(42, 5, 35, 4); ctx.stroke();
}

// Torrent Flyer: a flying fish with wide see-through wings
function torrentFlyer(ctx, p, a) {
  const flap = Math.sin(a.fin * 0.9), f = Math.sin(a.fin) * 1.5;
  forkTail(ctx, a, -42, 24, 16, 26, p.fin);
  const wing = (tip, alpha) => {
    ctx.save(); ctx.translate(12, 0); growFin(ctx); ctx.globalAlpha *= alpha; ctx.fillStyle = p.fin;
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.quadraticCurveTo(-2, tip * 0.8, -34, tip); ctx.quadraticCurveTo(-30, tip * 0.55, -38, tip * 0.42); ctx.quadraticCurveTo(-26, tip * 0.25, -14, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = p.rib; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for (const [x, y] of [[-32, 0.94], [-31, 0.68], [-34, 0.45]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-12, tip * y * 0.55, x, tip * y); ctx.stroke(); }
    ctx.restore();
  };
  wing(-42 - flap * 8, 0.75);
  finTri(ctx, p.fin, -34, -8, -36 + f, -20, -22, -10);
  const body = () => { ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-24, -13, 8, -14); ctx.quadraticCurveTo(36, -13, 46, -1); ctx.quadraticCurveTo(38, 11, 8, 12); ctx.quadraticCurveTo(-24, 11, -46, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -2, -14, 48, 8);
    fillEll(ctx, p.belly, 2, 12, 42, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(12, -1); ctx.stroke();
  });
  wing(34 + flap * 8, 0.9);
  eye(ctx, 29, -4, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 40, 4, 5, p.mouth);
}

// Dumbo Drifter: a small round octopus with flapping ears and a skirt of arms
function dumboDrifter(ctx, p, a) {
  const pulse = (Math.sin(a.t * 2.2 + a.phase * 0.05) + 1) / 2, flap = Math.sin(a.t * 3.2) * 0.35;
  // arms joined by a skirt
  const n = 6, w = 27 + pulse * 6, tips = [];
  for (let i = 0; i <= n; i++) { const k = i / n * 2 - 1; tips.push([k * w, 27 - Math.abs(k) * 7 + Math.sin(a.t * 2.4 + i) * 2 - pulse * 3]); }
  ctx.fillStyle = p.back; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-30, 12, tips[0][0], tips[0][1]);
  for (let i = 1; i <= n; i++) ctx.quadraticCurveTo((tips[i][0] + tips[i - 1][0]) / 2, 15, tips[i][0], tips[i][1]);
  ctx.quadraticCurveTo(30, 12, 24, 0); ctx.closePath(); ctx.fill();
  for (const [x, y] of tips) circle(ctx, p.inner, x, y, 3.4);
  // ears
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 20, -17); ctx.rotate(s * (-0.5 + flap)); growFin(ctx); fillEll(ctx, p.fin, s * 14, 0, 16, 9.5); fillEll(ctx, p.inner, s * 14, 1, 10, 5); ctx.restore(); }
  const body = () => { ctx.beginPath(); ctx.moveTo(-26, 4); ctx.bezierCurveTo(-32, -44, 32, -44, 26, 4); ctx.quadraticCurveTo(0, 14, -26, 4); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => { fillEll(ctx, p.belly, 3, 6, 22, 9); fillEll(ctx, 'rgba(255,255,255,0.4)', -10, -24, 8, 4, -0.5); });
  eye(ctx, -5, -8, 7.5, a.blink, a.sad, p.body); eye(ctx, 14, -8, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 5, 3, 7, p.mouth);
}

// Shy Jawfish: a huge head, huge eyes and a slim tail, standing in the sand
function shyJawfish(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.6, gulp = 0.5 + 0.5 * Math.sin(a.t * 1.3);
  ctx.save(); ctx.translate(-40, 2); ctx.rotate(a.tail); growTail(ctx); fillEll(ctx, p.fin, -7, 0, 12, 9); ctx.restore();
  standing(ctx, -8, () => { ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-40, -2); ctx.quadraticCurveTo(-34, -20 + f, -14, -21 - f); ctx.quadraticCurveTo(-2, -25, 6, -14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = p.edge; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-36, -9); ctx.quadraticCurveTo(-28, -18 + f, -14, -20 - f); ctx.quadraticCurveTo(-4, -23, 3, -16); ctx.stroke(); });
  finTri(ctx, p.fin, -32, 7, -28 - f, 19, -10, 13);
  const body = () => { ctx.beginPath(); ctx.moveTo(-43, 2); ctx.quadraticCurveTo(-26, -8, -6, -15); ctx.quadraticCurveTo(12, -25, 30, -15); ctx.quadraticCurveTo(41, -6, 38, 7); ctx.quadraticCurveTo(32, 20, 10, 18); ctx.quadraticCurveTo(-24, 14, -43, 2); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 8, 18, 38, 9);
    ctx.strokeStyle = p.bar; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = -31 + i * 9; ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x - 2, 3 + i); ctx.stroke(); }
    // the wide mouth
    ctx.fillStyle = p.inside; ctx.beginPath(); ctx.moveTo(12, 6); ctx.quadraticCurveTo(26, 4, 41, 1); ctx.quadraticCurveTo(38, 11 + gulp * 5, 24, 12 + gulp * 4); ctx.quadraticCurveTo(15, 11, 12, 6); ctx.fill();
    ctx.strokeStyle = p.mouth; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(12, 6); ctx.quadraticCurveTo(26, 4, 41, 1); ctx.stroke();
  });
  sideFin(ctx, a, p.fin, -4, 8, 10, 6);
  eye(ctx, 11, -13, 9.5, a.blink, a.sad, p.back); eye(ctx, 28, -11, 8, a.blink, a.sad, p.back);
}

// Paper Nautilus: a thin striped shell with a shy pink face looking out
function paperNautilus(ctx, p, a) {
  // arms in front
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const y = 2 + i * 4.6, w = Math.sin(a.t * 2.2 + i * 0.9) * 4; ctx.save(); ctx.translate(24, y); growTail(ctx); ctx.strokeStyle = i % 2 ? p.arm : p.flesh; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(12, 1 + w * 0.4, 20 + (i % 2) * 5, w + (i - 1) * 3); ctx.stroke(); ctx.restore(); }
  const body = () => { ctx.beginPath(); ctx.moveTo(25, -10); ctx.bezierCurveTo(20, -42, -36, -42, -39, -4); ctx.bezierCurveTo(-40, 28, 0, 34, 20, 22); ctx.quadraticCurveTo(12, 6, 25, -10); ctx.closePath(); };
  // the head, half inside the shell
  fillEll(ctx, p.flesh, 21, 5, 15, 17);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -6, 30, 34, 10);
    // flame stripes running from the middle of the spiral to the rim
    ctx.strokeStyle = p.stripe; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const q = -0.5 - i * 0.56; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(-9 + Math.cos(q) * 40, -4 + Math.sin(q) * 38); ctx.quadraticCurveTo(-9 + Math.cos(q + 0.2) * 26, -4 + Math.sin(q + 0.2) * 25, -9 + Math.cos(q + 0.42) * 16, -4 + Math.sin(q + 0.42) * 15); ctx.stroke(); }
    ctx.strokeStyle = p.back; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k <= 30; k++) { const q = k / 30 * TAU * 1.4, r = 1.5 + k * 0.38; ctx.lineTo(-9 + Math.cos(q) * r, -4 + Math.sin(q) * r); } ctx.stroke();
    fillEll(ctx, 'rgba(255,255,255,0.6)', -14, -28, 12, 4, -0.2);
  });
  // the rim
  ctx.strokeStyle = p.back; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(25, -10); ctx.quadraticCurveTo(12, 6, 20, 22); ctx.stroke();
  eye(ctx, 26, -1, 7.5, a.blink, a.sad, p.flesh);
  smile(ctx, 29, 11, 5, p.mouth);
}

// Sabre Pike: a long green ambusher with two fangs
function sabrePike(ctx, p, a) {
  const f = Math.sin(a.fin) * 1.6, g = a.gape || 0;
  forkTail(ctx, a, -52, 20, 19, 19, p.fin);
  finTri(ctx, p.fin, -40, -9, -36 + f, -28, -20, -12);
  finTri(ctx, p.fin, -40, 8, -36 - f, 26, -20, 11);
  // lower jaw
  ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(24, 10); ctx.quadraticCurveTo(46, 13 + g * 9, 65, 7 + g * 14); ctx.quadraticCurveTo(66, 3 + g * 12, 60, 2 + g * 9); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.mouth; ctx.beginPath(); ctx.moveTo(34, 3); ctx.lineTo(62, -1 - g * 4); ctx.lineTo(61, 4 + g * 11); ctx.closePath(); ctx.fill();
  teeth(ctx, p.tooth, 42, 4.5 + g * 4, 60, 4 + g * 11, 4, -3.5);
  const body = () => { ctx.beginPath(); ctx.moveTo(-56, 0); ctx.quadraticCurveTo(-40, -13, 0, -15); ctx.quadraticCurveTo(26, -17, 38, -9); ctx.quadraticCurveTo(52, -7 - g * 3, 66, -5 - g * 6); ctx.quadraticCurveTo(69, 0 - g * 5, 62, 1 - g * 3); ctx.lineTo(36, 4); ctx.quadraticCurveTo(26, 14, 0, 14); ctx.quadraticCurveTo(-40, 12, -56, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -4, -16, 58, 7);
    fillEll(ctx, p.belly, -4, 14, 48, 6);
    ctx.strokeStyle = p.bar; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = -42 + i * 11; ctx.beginPath(); ctx.moveTo(x + 3, -7); ctx.lineTo(x - 1, 4); ctx.stroke(); }
  });
  // the two sabres
  ctx.fillStyle = p.tooth; for (const x of [50, 58]) { ctx.beginPath(); ctx.moveTo(x - 2.6, 0.5 - g * 3); ctx.quadraticCurveTo(x - 1, 9 - g * 2, x - 3, 14 - g * 2); ctx.quadraticCurveTo(x + 3, 9 - g * 2, x + 2.8, 0 - g * 3); ctx.closePath(); ctx.fill(); }
  sideFin(ctx, a, p.fin, 10, 7, 10, 4.5);
  eye(ctx, 30, -6, 6.8, a.blink, a.sad, p.body);
  ctx.strokeStyle = p.back; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(23, -15); ctx.lineTo(36, -11.5); ctx.stroke();
}

// Veil Stinger: a violet jelly with a long pale veil and glowing stinger tips
function veilStinger(ctx, p, a) {
  const pulse = (Math.sin(a.t * 1.8 + a.phase * 0.05) + 1) / 2, w = 31 + pulse * 5, h = 33 - pulse * 4;
  // the veil: wide soft ribbons
  for (let i = 0; i < 4; i++) {
    const x0 = -w * 0.6 + (i / 3) * w * 1.2, s = (k) => x0 + Math.sin(a.t * 1.5 + i * 1.3 + k * 1.2) * (3 + k * 3);
    ctx.save(); ctx.globalAlpha *= 0.72; ctx.fillStyle = i % 2 ? p.veil : p.tent; ctx.beginPath(); ctx.moveTo(x0 - 7, 0);
    for (let k = 1; k <= 16; k++) ctx.lineTo(s(k / 4) - 6 + k / 4, k * 3.3);
    ctx.quadraticCurveTo(s(4.2), 61, s(4) + 2, 52.8); for (let k = 15; k >= 1; k--) ctx.lineTo(s(k / 4) + 6 - k / 4, k * 3.3); ctx.lineTo(x0 + 7, 0); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // thin stingers
  ctx.lineCap = 'round'; ctx.lineWidth = 2.2; ctx.strokeStyle = p.rim;
  for (let i = 0; i < 4; i++) { const x0 = -w * 0.85 + (i / 3) * w * 1.7, x1 = x0 + Math.sin(a.t * 2 + i) * 7; ctx.beginPath(); ctx.moveTo(x0, 3); ctx.quadraticCurveTo(x0 + Math.sin(a.t * 2 + i + 1) * 8, 26, x1, 48); ctx.stroke(); circle(ctx, p.glow, x1, 48, 3.4); }
  const body = () => { ctx.beginPath(); ctx.moveTo(-w, 5); ctx.bezierCurveTo(-w * 0.95, -h * 1.7, w * 0.95, -h * 1.7, w, 5); for (let i = 5; i >= 0; i--) { const x = -w + (i / 6) * w * 2; ctx.quadraticCurveTo(x + w / 6, 12, x, 5); } ctx.closePath(); };
  body(); ctx.fillStyle = p.bell; ctx.fill();
  clipped(ctx, body, () => {
    ctx.strokeStyle = p.rim; ctx.lineWidth = 3.4; for (const k of [-0.62, -0.22, 0.22, 0.62]) { ctx.beginPath(); ctx.moveTo(k * w * 0.35, -h * 1.3); ctx.quadraticCurveTo(k * w * 1.2, -h * 0.8, k * w * 1.25, 8); ctx.stroke(); }
    fillEll(ctx, 'rgba(255,255,255,0.5)', -w * 0.4, -h * 0.9, w * 0.24, h * 0.13, -0.5);
  });
  eye(ctx, -8, -8, 6, a.blink, a.sad, p.bell); eye(ctx, 11, -8, 6, a.blink, a.sad, p.bell);
  smile(ctx, 2, 1, 6, p.mouth);
}

// Thunder Ray: storm-blue wings with lightning running along them
function thunderRay(ctx, p, a) {
  const flap = Math.sin(a.fin * 0.8), spark = 0.6 + 0.4 * Math.sin(a.t * 7);
  // whip tail ending in a bolt
  const tx = -72, ty = Math.sin(a.t * 2) * 6;
  ctx.save(); ctx.translate(-32, 0); growTail(ctx); ctx.translate(32, 0);
  ctx.strokeStyle = p.back; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-32, 0); ctx.quadraticCurveTo(-52, 5 + flap * 4, tx, ty); ctx.stroke();
  ctx.fillStyle = p.bolt; ctx.beginPath(); ctx.moveTo(tx + 6, ty - 8); ctx.lineTo(tx - 8, ty + 1); ctx.lineTo(tx - 1, ty + 1); ctx.lineTo(tx - 6, ty + 10); ctx.lineTo(tx + 9, ty - 1); ctx.lineTo(tx + 2, ty - 1); ctx.closePath(); ctx.fill(); ctx.restore();
  // far wing
  ctx.fillStyle = p.edge; ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-8, -28 - flap * 14, 4, -38 - flap * 22); ctx.quadraticCurveTo(20, -20 - flap * 6, 28, -6); ctx.closePath(); ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(-38, 0); ctx.quadraticCurveTo(-18, -17, 16, -15); ctx.quadraticCurveTo(38, -12, 43, 0); ctx.quadraticCurveTo(38, 11, 16, 13); ctx.quadraticCurveTo(-18, 14, -38, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => { fillEll(ctx, p.back, 0, -16, 40, 6); fillEll(ctx, p.belly, 8, 13, 34, 7); });
  // near wing with its lightning
  const tip = 40 + flap * 24;
  const wing = () => { ctx.beginPath(); ctx.moveTo(-26, 1); ctx.quadraticCurveTo(-14, 20 + flap * 14, -2, tip); ctx.quadraticCurveTo(16, 22 + flap * 8, 24, 5); ctx.quadraticCurveTo(0, -3, -26, 1); ctx.closePath(); };
  wing(); ctx.fillStyle = p.back; ctx.fill();
  ctx.save(); ctx.globalAlpha *= spark; ctx.strokeStyle = p.bolt; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(4, 5); ctx.lineTo(-4, tip * 0.35); ctx.lineTo(5, tip * 0.42); ctx.lineTo(-1, tip * 0.75); ctx.stroke(); ctx.restore();
  eye(ctx, 29, -5, 6.8, a.blink, a.sad, p.body);
  smile(ctx, 39, 4, 6, p.mouth);
}

export const FISH_ART5 = { arcticTuna, pepperLoach, mirrorScaler, paintedParrotfish: paintedParrot, stormMarlin, torrentFlyer, dumboDrifter, shyJawfish, paperNautilus, sabrePike, veilStinger, thunderRay };

export const FISH_BOUNDS5 = {
  arcticTuna: { rx: 60, ry: 34 }, pepperLoach: { rx: 58, ry: 24 }, mirrorScaler: { rx: 50, ry: 42 }, paintedParrotfish: { rx: 56, ry: 34 },
  stormMarlin: { rx: 78, ry: 38 }, torrentFlyer: { rx: 60, ry: 40 }, dumboDrifter: { rx: 44, ry: 38 }, shyJawfish: { rx: 50, ry: 26 },
  paperNautilus: { rx: 46, ry: 38 }, sabrePike: { rx: 70, ry: 26 }, veilStinger: { rx: 42, ry: 54 }, thunderRay: { rx: 66, ry: 42 },
};
