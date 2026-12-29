/**
 * Shop species 13–30 (the 2.0 roster). Same conventions as fishArt.js:
 * facing right, centred, ~100 units long at scale 1, flat fills, big eyes.
 * anim: tail, fin, phase, blink, t, sad, puff.
 */
import { TAU } from '../core/util.js';
import { ell, fillEll, circle, eye, smile, clipped, growTail, growFin, finSize, standing } from './fishKit.js';

export const PALETTES3 = {
  pebbleGoby:   { base: { body: '#c9b28c', belly: '#efe3c8', spot: '#8a6c4a', fin: '#e9a45c', dot: '#5fb6e8', mouth: '#7a5a3a' } },
  mintMolly:    { base: { body: '#7fe0b8', belly: '#e4fff2', back: '#4fc39a', fin: '#2fa880', edge: '#ffe066', mouth: '#2e8f6a' } },
  emberWrasse:  { base: { body: '#ff7a3c', belly: '#ffc08a', head: '#ffd23f', line: '#4fb8ff', fin: '#ff5a3c', mouth: '#a8401f' }, phoenix: { body: '#ff3b2a', belly: '#ffb03a', head: '#ffe14a', line: '#fff4b0', fin: '#ff7a1a', mouth: '#8a1a0a', shimmer: true } },
  tigerBarb:    { base: { body: '#ffcf4a', belly: '#fff0b0', band: '#2b2b3a', fin: '#ff5a4a', mouth: '#b04a2a' } },
  pufferPom:    { base: { body: '#ffd65c', belly: '#fff6d8', spot: '#a8743a', fin: '#ffb347', mouth: '#a8743a' }, harlequin: { body: '#3a8fe8', belly: '#dff0ff', spot: '#ffd23f', fin: '#ffd23f', mouth: '#1a4a8a' } },
  curlySeahorse:{ base: { body: '#ff9a4a', belly: '#ffd2a0', ridge: '#e8742a', fin: '#ffe2b0', snout: '#ff8a3a' }, twin: { body: '#a77ce8', belly: '#e0c8ff', ridge: '#7f54c8', fin: '#bff0ff', snout: '#9a6ae0', twin: true } },
  glassAngel:   { base: { body: '#dff3ff', stripe: '#a8cfe8', fin: '#c8ecff', edge: '#7ab8e0', mouth: '#7a9fb8' }, snow: { body: '#ffffff', stripe: '#cfe8ff', fin: '#eaf6ff', edge: '#8fc8ff', mouth: '#8aa8c8' } },
  jellyBell:    { base: { bell: '#ffa8d8', rim: '#ff7ec0', inner: '#ffe0f2', tent: '#ffc4e6', glow: '#fff0ff' }, moonlit: { bell: '#bcd4ff', rim: '#8ab0ff', inner: '#eef4ff', tent: '#d4e4ff', glow: '#ffffff' } },
  flutterfin:   { base: { body: '#ffe04a', belly: '#fffbe0', band: '#2b2b3a', fin: '#ffb83a', spot: '#2b2b3a', mouth: '#a8801f' } },
  paddleTurtle: { base: { shell: '#5fae6a', plate: '#8fd18a', rim: '#3f8a4f', skin: '#a8e0a0', spot: '#6fbf72', mouth: '#2f6a3a' }, pearl: { shell: '#f4e6f0', plate: '#ffffff', rim: '#d8b8d0', skin: '#ffe0ec', spot: '#f0c0d8', mouth: '#a8708a', shimmer: true } },
  sapphireTang: { base: { body: '#2f6fe8', belly: '#7fb0ff', mark: '#1a2a5a', tail: '#ffd23f', fin: '#2a5ac8', mouth: '#1a3a8a' }, royal: { body: '#7a3ad8', belly: '#c8a0ff', mark: '#2a0a5a', tail: '#ffcc33', fin: '#5a2ab0', mouth: '#3a1a7a', shimmer: true } },
  thornyLionet: { base: { body: '#ff6a5a', stripe: '#fff2e8', spine: '#ff8a7a', web: 'rgba(255,190,170,0.55)', fin: '#ffb0a0', mouth: '#a8302a' } },
  lanternAngler:{ base: { body: '#5a4a8a', belly: '#8a7ac0', spot: '#7a6ab0', fin: '#6a5aa0', lure: '#fff27a', lureCore: '#ffffff', tooth: '#ffffff', mouth: '#2a1a4a' }, abyss: { body: '#1a1f3a', belly: '#2f3a6a', spot: '#3a4a8a', fin: '#2a3060', lure: '#7ae8ff', lureCore: '#ffffff', lureGlow: 'rgba(120,230,255,0.9)', tooth: '#dff8ff', mouth: '#05060f' } },
  speckledMoray:{ base: { body: '#8ab84a', belly: '#d8f0a0', spot: '#3a5a2a', fin: '#a8d060', mouth: '#2a3a1a' }, leviathan: { body: '#173a4a', belly: '#2f6a7a', spot: '#7affd8', fin: '#1f5a6a', mouth: '#05141a' } },
  paintboxDragonet: { base: { body: '#ff8a3a', swirl: '#3ab8ff', swirl2: '#3ad8a0', fin: '#ff5a8a', edge: '#ffe04a', mouth: '#8a3a1a' }, aurora: { body: '#3ad8a0', swirl: '#b06aff', swirl2: '#ff7ad8', fin: '#6ad8ff', edge: '#e0fff4', mouth: '#1a5a4a', shimmer: true } },
  hammerPup:    { base: { body: '#8aa8c0', back: '#6a88a8', belly: '#f0f6fa', fin: '#7a98b8', mouth: '#4a6a88' }, storm: { body: '#4a5568', back: '#2d3748', belly: '#cbd5e0', fin: '#3a4558', mouth: '#1a202c', bolt: '#ffe066' } },
  giantSunfloat:{ base: { body: '#b8c8d8', back: '#98aac0', belly: '#eef4fa', spot: '#d8e4f0', fin: '#8aa0b8', mouth: '#6a8098' }, solar: { body: '#ffc23a', back: '#ff9a1a', belly: '#fff0a8', spot: '#fff8d0', fin: '#ff8a1a', mouth: '#a8500a', shimmer: true } },
  velvetManta:  { base: { top: '#2a3a5a', belly: '#eef2fa', edge: '#4a5a8a', spot: '#ffffff', mouth: '#1a2a4a' }, celestial: { top: '#141a4a', belly: '#c8d4ff', edge: '#2a3a8a', spot: '#fff6b0', mouth: '#0a0f2a', stars: true } },
};

/** A small three-cornered fin; the tip (second point) moves with the fin size. */
const finTri = (ctx, color, x0, y0, x1, y1, x2, y2) => {
  const base = (y0 + y2) / 2;
  y1 = base + (y1 - base) * finSize();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.closePath(); ctx.fill();
};

function forkTail(ctx, p, a, x, len, spread, color) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = color || p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-len * 0.4, -spread * 0.3, -len, -spread);
  ctx.quadraticCurveTo(-len * 0.6, 0, -len, spread);
  ctx.quadraticCurveTo(-len * 0.4, spread * 0.3, 4, 0);
  ctx.fill();
  ctx.restore();
}

function roundTail(ctx, p, a, x, r, color) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(a.tail); growTail(ctx);
  fillEll(ctx, color || p.fin, -r * 0.8, 0, r, r * 0.8);
  ctx.restore();
}

// 1. Pebble Goby: stubby, eyes on top, two dorsals, speckles
function pebbleGoby(ctx, p, a) {
  roundTail(ctx, p, a, -34, 14);
  const f = Math.sin(a.fin) * 2;
  finTri(ctx, p.fin, -12, -14, -4 + f, -36, 6, -16);
  finTri(ctx, p.fin, -30, -10, -24 - f, -28, -14, -14);
  for (const [x, y] of [[-6, -26], [-22, -20]]) circle(ctx, p.dot, x, y, 2.2);
  const body = () => { ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-30, -18, 4, -18); ctx.quadraticCurveTo(36, -18, 38, 2); ctx.quadraticCurveTo(36, 18, 0, 17); ctx.quadraticCurveTo(-30, 16, -36, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, 14, 36, 10);
    for (const [x, y, r] of [[-24, -4, 3], [-14, -10, 2.4], [-18, 6, 2.2], [-4, -6, 3], [8, -10, 2], [-8, 4, 2], [14, 0, 2.4]]) circle(ctx, p.spot, x, y, r);
  });
  ctx.save(); ctx.translate(0, 12); ctx.rotate(0.3 + Math.sin(a.fin * 1.4) * 0.3); growFin(ctx); fillEll(ctx, p.fin, -6, 0, 10, 5); ctx.restore();
  eye(ctx, 18, -16, 8.5, a.blink, a.sad, p.body);
  eye(ctx, 28, -14, 6.5, a.blink, a.sad, p.body);
  smile(ctx, 34, 6, 7, p.mouth);
}

// 2. Mint Molly: deep body, big sail dorsal, yellow-edged tail
function mintMolly(ctx, p, a) {
  forkTail(ctx, p, a, -30, 26, 20);
  ctx.save(); ctx.translate(-30, 0); ctx.rotate(a.tail); growTail(ctx);
  ctx.strokeStyle = p.edge; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, -20); ctx.quadraticCurveTo(-16, 0, -26, 20); ctx.stroke();
  ctx.restore();
  const f = Math.sin(a.fin) * 3;
  standing(ctx, -18, () => {
  ctx.fillStyle = p.fin;
  ctx.beginPath(); ctx.moveTo(-22, -16); ctx.quadraticCurveTo(-20 + f, -48, 8, -42); ctx.quadraticCurveTo(14, -30, 14, -20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.edge; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-20 + f * 0.5, -40); ctx.quadraticCurveTo(-4, -46, 8, -42); ctx.stroke();
  });
  finTri(ctx, p.fin, -6, 20, 0 - f, 34, 10, 20);
  const body = () => ell(ctx, 0, 0, 36, 23);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => { fillEll(ctx, p.back, -4, -22, 40, 10); fillEll(ctx, p.belly, 8, 16, 34, 12); });
  ctx.save(); ctx.translate(4, 6); ctx.rotate(0.5 + Math.sin(a.fin * 1.3) * 0.25); growFin(ctx); fillEll(ctx, p.fin, -7, 0, 9, 4.5); ctx.restore();
  eye(ctx, 20, -6, 8.5, a.blink, a.sad, p.body);
  smile(ctx, 33, 4, 6, p.mouth);
}

// 3. Ember Wrasse: long cigar body, yellow head, blue face lines
function emberWrasse(ctx, p, a) {
  roundTail(ctx, p, a, -44, 13);
  const f = Math.sin(a.fin) * 2;
  ctx.fillStyle = p.fin;
  standing(ctx, -9, () => {
  ctx.beginPath(); ctx.moveTo(-38, -10); ctx.quadraticCurveTo(-10, -26 + f, 18, -14); ctx.lineTo(18, -10); ctx.lineTo(-38, -6); ctx.closePath(); ctx.fill();
  });
  standing(ctx, 9, () => {
  ctx.beginPath(); ctx.moveTo(-34, 8); ctx.quadraticCurveTo(-16, 20 - f, 0, 10); ctx.closePath(); ctx.fill();
  });
  const body = () => { ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-36, -16, 6, -15); ctx.quadraticCurveTo(40, -13, 48, 2); ctx.quadraticCurveTo(40, 14, 4, 14); ctx.quadraticCurveTo(-36, 14, -46, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 0, 12, 46, 7);
    ctx.fillStyle = p.head; ctx.fillRect(14, -20, 40, 40);
    ctx.strokeStyle = p.line; ctx.lineWidth = 2.4;
    for (const dy of [-6, 2]) { ctx.beginPath(); ctx.moveTo(18, dy); ctx.quadraticCurveTo(32, dy - 4, 46, dy + 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-36, -2); ctx.lineTo(10, -4); ctx.stroke();
  });
  ctx.save(); ctx.translate(10, 6); ctx.rotate(0.5 + Math.sin(a.fin * 1.5) * 0.3); growFin(ctx); fillEll(ctx, p.fin, -6, 0, 8, 4); ctx.restore();
  eye(ctx, 30, -4, 7, a.blink, a.sad, p.head);
  smile(ctx, 44, 5, 5, p.mouth);
}

// 4. Tigerstripe Barb: diamond body, four bold bands, red tips
function tigerBarb(ctx, p, a) {
  forkTail(ctx, p, a, -30, 22, 18, p.belly);
  ctx.save(); ctx.translate(-30, 0); ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-22, -18); ctx.lineTo(-14, -12); ctx.lineTo(-18, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-22, 18); ctx.lineTo(-14, 12); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  const f = Math.sin(a.fin) * 2;
  finTri(ctx, p.band, -10, -24, -2 + f, -40, 10, -24);
  finTri(ctx, p.fin, -2 + f, -40, 3, -36, 6, -30);
  finTri(ctx, p.fin, -4, 22, 2 - f, 34, 10, 22);
  const body = () => { ctx.beginPath(); ctx.moveTo(-32, 0); ctx.quadraticCurveTo(-10, -32, 12, -26); ctx.quadraticCurveTo(36, -14, 38, 2); ctx.quadraticCurveTo(34, 16, 10, 24); ctx.quadraticCurveTo(-12, 28, -32, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 6, 16, 30, 10);
    ctx.fillStyle = p.band;
    for (const x of [-22, -6, 10]) { ctx.beginPath(); ctx.moveTo(x - 4, -34); ctx.lineTo(x + 4, -34); ctx.lineTo(x + 2, 34); ctx.lineTo(x - 6, 34); ctx.closePath(); ctx.fill(); }
    ctx.fillRect(24, -30, 5, 60);
    ctx.fillStyle = p.fin; fillEll(ctx, p.fin, 40, 2, 6, 6);
  });
  eye(ctx, 20, -6, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 34, 5, 5, p.mouth);
}

// 5. Puffer Pom: spotted puffer with a beak; puffs up (a.puff)
function pufferPom(ctx, p, a) {
  const puff = a.puff || 0;
  const R = 30 + puff * 12, Ry = 26 + puff * 16;
  roundTail(ctx, p, a, -R + 2, 11 - puff * 3);
  if (puff > 0.05) {
    ctx.fillStyle = p.spot;
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU;
      const x = Math.cos(ang) * R, y = Math.sin(ang) * Ry, len = 8 * puff;
      ctx.beginPath(); ctx.moveTo(x - Math.sin(ang) * 3, y + Math.cos(ang) * 3); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.lineTo(x + Math.sin(ang) * 3, y - Math.cos(ang) * 3); ctx.fill();
    }
  }
  const f = Math.sin(a.fin) * 2;
  finTri(ctx, p.fin, -12, -Ry + 4, -4 + f, -Ry - 10, 6, -Ry + 4);
  const body = () => ell(ctx, 0, 0, R, Ry);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, Ry * 0.55, R * 0.95, Ry * 0.55);
    for (const [x, y, r] of [[-14, -12, 3.4], [-2, -16, 2.6], [-20, 2, 3], [-8, -2, 2.4], [6, -8, 2.2], [-16, 12, 2.2]]) circle(ctx, p.spot, x * (R / 30), y * (Ry / 26), r);
    fillEll(ctx, 'rgba(255,255,255,0.35)', -8, -Ry * 0.6, R * 0.4, Ry * 0.16, -0.3);
  });
  ctx.save(); ctx.translate(6, 4); ctx.rotate(0.6 + Math.sin(a.fin * 2) * 0.4); growFin(ctx); fillEll(ctx, p.fin, -5, 0, 8, 4); ctx.restore();
  eye(ctx, R * 0.45, -Ry * 0.28, 9, a.blink, a.sad, p.body);
  fillEll(ctx, p.mouth, R - 2, 4, 5, 4);
  fillEll(ctx, p.belly, R - 1, 4, 2.4, 2);
}

// 6. Curly Seahorse (upright)
function curlySeahorse(ctx, p, a) {
  ctx.save();
  ctx.translate(-4, 0);
  // curled tail
  ctx.strokeStyle = p.body; ctx.lineWidth = 10; ctx.lineCap = 'round';
  const curl = Math.sin(a.t * 1.2) * 3;
  ctx.beginPath(); ctx.moveTo(-2, 22); ctx.quadraticCurveTo(-12, 46, 2, 54 + curl); ctx.quadraticCurveTo(14, 58, 12, 46); ctx.quadraticCurveTo(8, 40, 2, 46); ctx.stroke();
  if (p.twin) {
    ctx.strokeStyle = p.ridge; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-4, 20); ctx.quadraticCurveTo(-22, 36, -20, 50 - curl); ctx.quadraticCurveTo(-18, 60, -10, 56); ctx.quadraticCurveTo(-6, 50, -12, 48); ctx.stroke();
    ctx.strokeStyle = p.body; ctx.lineWidth = 10;
  }
  // body
  const body = () => { ctx.beginPath(); ctx.moveTo(-6, -30); ctx.quadraticCurveTo(-22, -4, -6, 26); ctx.quadraticCurveTo(14, 14, 10, -14); ctx.quadraticCurveTo(8, -26, -6, -30); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {});
  ctx.fillStyle = p.belly;
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.quadraticCurveTo(12, 0, -2, 22); ctx.quadraticCurveTo(4, 4, 0, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.ridge; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-14 + Math.abs(i - 2.5), -16 + i * 7); ctx.lineTo(6 - Math.abs(i - 3), -14 + i * 7); ctx.stroke(); }
  // dorsal fin flutter
  ctx.fillStyle = p.fin;
  const fl = Math.sin(a.fin * 4) * 4;
  ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-14 + (fl - 14) * finSize(), 2, -14, 12); ctx.closePath(); ctx.fill();
  // head, crown and snout
  fillEll(ctx, p.body, 0, -36, 13, 12);
  ctx.fillStyle = p.ridge;
  for (const [x, y] of [[-8, -48], [-2, -50], [4, -48]]) { ctx.beginPath(); ctx.moveTo(x - 3, y + 4); ctx.lineTo(x, y - 4); ctx.lineTo(x + 3, y + 4); ctx.fill(); }
  ctx.fillStyle = p.snout;
  ctx.beginPath(); ctx.moveTo(8, -40); ctx.lineTo(28, -38); ctx.quadraticCurveTo(31, -34, 28, -31); ctx.lineTo(8, -30); ctx.closePath(); ctx.fill();
  eye(ctx, 2, -38, 5.5, a.blink, a.sad, p.body);
  ctx.restore();
}

// 7. Glass Angel: translucent angelfish with trailing fins
function glassAngel(ctx, p, a) {
  const f = Math.sin(a.fin) * 3;
  ctx.globalAlpha *= 0.92;
  forkTail(ctx, p, a, -20, 22, 16);
  ctx.fillStyle = p.fin;
  standing(ctx, -26, () => {
  ctx.beginPath(); ctx.moveTo(-14, -26); ctx.quadraticCurveTo(-24 + f, -62, -36 + f, -72); ctx.quadraticCurveTo(-8, -54, 12, -26); ctx.closePath(); ctx.fill();
  });
  standing(ctx, 26, () => {
  ctx.beginPath(); ctx.moveTo(-14, 26); ctx.quadraticCurveTo(-24 - f, 62, -36 - f, 72); ctx.quadraticCurveTo(-8, 54, 12, 26); ctx.closePath(); ctx.fill();
  });
  ctx.strokeStyle = p.edge; ctx.lineWidth = 2;
  standing(ctx, -26, () => { ctx.beginPath(); ctx.moveTo(-36 + f, -72); ctx.quadraticCurveTo(-12, -52, 10, -28); ctx.stroke(); });
  standing(ctx, 26, () => { ctx.beginPath(); ctx.moveTo(-36 - f, 72); ctx.quadraticCurveTo(-12, 52, 10, 28); ctx.stroke(); });
  const body = () => { ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-12, -34, 10, -30); ctx.quadraticCurveTo(30, -14, 32, 0); ctx.quadraticCurveTo(30, 14, 10, 30); ctx.quadraticCurveTo(-12, 34, -22, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    ctx.fillStyle = p.stripe;
    for (const x of [-10, 8]) { ctx.beginPath(); ctx.moveTo(x - 3, -36); ctx.lineTo(x + 3, -36); ctx.lineTo(x + 5, 36); ctx.lineTo(x - 1, 36); ctx.closePath(); ctx.fill(); }
    fillEll(ctx, 'rgba(255,255,255,0.6)', 0, -16, 20, 6, -0.3);
  });
  ctx.strokeStyle = p.fin; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, 16); ctx.quadraticCurveTo(10, 40, 4 + f, 58); ctx.stroke();
  ctx.globalAlpha /= 0.92;
  eye(ctx, 18, -4, 7, a.blink, a.sad, p.body);
  smile(ctx, 29, 4, 4, p.mouth);
}

// 8. Jelly Bell: pulsing bell with trailing tentacles
function jellyBell(ctx, p, a) {
  const pulse = (Math.sin(a.t * 2.2 + a.phase * 0.05) + 1) / 2;
  const w = 34 + pulse * 6, h = 30 - pulse * 5;
  const glow = ctx.createRadialGradient(0, -6, 4, 0, -6, 70);
  glow.addColorStop(0, 'rgba(255,220,250,0.35)');
  glow.addColorStop(1, 'rgba(255,200,240,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -6, 70, 0, TAU); ctx.fill();
  // tentacles
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x0 = -w * 0.8 + (i / 6) * w * 1.6;
    ctx.strokeStyle = i % 2 ? p.tent : p.rim;
    ctx.lineWidth = i % 2 ? 2.5 : 4;
    ctx.beginPath(); ctx.moveTo(x0, 4);
    const len = 46 + (i % 3) * 10;
    for (let k = 1; k <= 4; k++) {
      const y = 4 + (len * k) / 4;
      ctx.lineTo(x0 + Math.sin(a.t * 2 + i + k * 1.1) * (4 + k * 2), y);
    }
    ctx.stroke();
  }
  // frilly oral arms
  ctx.fillStyle = p.inner;
  for (const dx of [-8, 8]) {
    ctx.beginPath(); ctx.moveTo(dx - 4, 2);
    for (let k = 0; k <= 5; k++) ctx.lineTo(dx + Math.sin(a.t * 3 + k + dx) * 6 + (k % 2 ? 4 : -4), 2 + k * 7);
    ctx.lineTo(dx + 4, 2); ctx.closePath(); ctx.fill();
  }
  // bell
  ctx.globalAlpha *= 0.9;
  const bell = () => {
    ctx.beginPath(); ctx.moveTo(-w, 4); ctx.bezierCurveTo(-w, -h * 1.6, w, -h * 1.6, w, 4);
    for (let i = 6; i >= 0; i--) { const x = -w + (i / 6) * w * 2; ctx.quadraticCurveTo(x + w / 6, 10, x, 4); }
    ctx.closePath();
  };
  bell(); ctx.fillStyle = p.bell; ctx.fill();
  clipped(ctx, bell, () => {});
  ctx.globalAlpha /= 0.9;
  fillEll(ctx, p.inner, 0, -h * 0.5, w * 0.55, h * 0.45);
  fillEll(ctx, 'rgba(255,255,255,0.55)', -w * 0.4, -h * 0.9, w * 0.25, h * 0.15, -0.5);
  eye(ctx, -9, -6, 5, a.blink, a.sad, p.bell);
  eye(ctx, 9, -6, 5, a.blink, a.sad, p.bell);
  smile(ctx, 0, 1, 5, p.rim);
}

// 9. Flutterfin Butterfly: round disc, eye band, false eyespot, pointed snout
function flutterfin(ctx, p, a) {
  roundTail(ctx, p, a, -28, 11, p.belly);
  const f = Math.sin(a.fin) * 2;
  ctx.fillStyle = p.fin;
  standing(ctx, -16, () => {
  ctx.beginPath(); ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-22, -34 + f, 6, -30); ctx.lineTo(8, -20); ctx.closePath(); ctx.fill();
  });
  standing(ctx, 15, () => {
  ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(-22, 32 - f, 6, 28); ctx.lineTo(8, 18); ctx.closePath(); ctx.fill();
  });
  const body = () => { ctx.beginPath(); ctx.moveTo(-28, 0); ctx.quadraticCurveTo(-24, -30, 4, -28); ctx.quadraticCurveTo(26, -22, 30, -4); ctx.lineTo(44, 0); ctx.lineTo(30, 4); ctx.quadraticCurveTo(26, 24, 4, 28); ctx.quadraticCurveTo(-24, 30, -28, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 10, 6, 26, 18);
    ctx.fillStyle = p.band; ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(22, -30); ctx.lineTo(24, 30); ctx.lineTo(16, 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,40,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 9, -26); ctx.lineTo(-10 + i * 9, 26); ctx.stroke(); }
    circle(ctx, p.spot, -16, -12, 5);
    circle(ctx, p.belly, -16, -12, 2.2);
  });
  eye(ctx, 19, -6, 6, a.blink, a.sad, p.band);
  smile(ctx, 42, 1, 3, p.mouth);
}

// 10. Paddle Turtle: domed shell, paddling flippers
function paddleTurtle(ctx, p, a) {
  const sw = Math.sin(a.fin * 1.2);
  // back flipper
  ctx.save(); ctx.translate(-20, 12); ctx.rotate(0.6 + sw * 0.3); growFin(ctx); fillEll(ctx, p.skin, -6, 0, 12, 6); ctx.restore();
  ctx.save(); ctx.translate(-26, 4); ctx.rotate(a.tail); growTail(ctx); fillEll(ctx, p.skin, -6, 0, 7, 3); ctx.restore();
  // far front flipper
  ctx.save(); ctx.translate(14, 6); ctx.rotate(0.9 - sw * 0.6); growFin(ctx); fillEll(ctx, p.rim, -4, 12, 7, 18, -0.2); ctx.restore();
  // head
  fillEll(ctx, p.skin, 38, -2, 14, 11);
  circle(ctx, p.spot, 34, -8, 2.2); circle(ctx, p.spot, 42, -10, 1.8);
  eye(ctx, 42, -4, 5.5, a.blink, a.sad, p.skin);
  smile(ctx, 49, 3, 4, p.mouth);
  // shell
  const shell = () => { ctx.beginPath(); ctx.moveTo(-34, 8); ctx.bezierCurveTo(-32, -34, 26, -38, 32, 8); ctx.closePath(); };
  shell(); ctx.fillStyle = p.shell; ctx.fill();
  clipped(ctx, shell, () => {
    ctx.fillStyle = p.plate;
    for (const [x, y] of [[-14, -10], [4, -14], [20, -6], [-22, 2], [-4, 2], [14, 4]]) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const an = (k / 6) * TAU; ctx.lineTo(x + Math.cos(an) * 8, y + Math.sin(an) * 7); }
      ctx.closePath(); ctx.fill();
    }
    fillEll(ctx, 'rgba(255,255,255,0.3)', -6, -20, 16, 5, -0.2);
  });
  ctx.fillStyle = p.rim; ctx.fillRect(-36, 6, 70, 6);
  fillEll(ctx, p.rim, 34, 9, 3, 3); fillEll(ctx, p.rim, -36, 9, 3, 3);
  // near front flipper
  ctx.save(); ctx.translate(10, 10); ctx.rotate(0.7 + sw * 0.6); growFin(ctx); fillEll(ctx, p.skin, -4, 14, 8, 20, -0.2); ctx.restore();
}

// 11. Sapphire Tang: oval, palette swoosh, yellow tail
function sapphireTang(ctx, p, a) {
  forkTail(ctx, p, a, -32, 22, 18, p.tail);
  const f = Math.sin(a.fin) * 2;
  ctx.fillStyle = p.fin;
  standing(ctx, -15, () => {
  ctx.beginPath(); ctx.moveTo(-30, -8); ctx.quadraticCurveTo(-10, -32 + f, 20, -24); ctx.lineTo(20, -18); ctx.closePath(); ctx.fill();
  });
  standing(ctx, 14, () => {
  ctx.beginPath(); ctx.moveTo(-30, 8); ctx.quadraticCurveTo(-10, 30 - f, 16, 22); ctx.lineTo(16, 16); ctx.closePath(); ctx.fill();
  });
  ctx.strokeStyle = p.mark; ctx.lineWidth = 2.5;
  standing(ctx, -15, () => {
  ctx.beginPath(); ctx.moveTo(-30, -9); ctx.quadraticCurveTo(-10, -33 + f, 20, -25); ctx.stroke();
  });
  const body = () => ell(ctx, 0, 0, 36, 25);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 8, 18, 30, 10);
    ctx.fillStyle = p.mark;
    ctx.beginPath(); ctx.moveTo(18, -14); ctx.bezierCurveTo(0, -24, -30, -14, -34, 4); ctx.bezierCurveTo(-26, -4, -16, 0, -22, 10); ctx.bezierCurveTo(-8, -4, 6, -8, 18, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.tail; ctx.beginPath(); ctx.moveTo(-36, 6); ctx.lineTo(-26, 4); ctx.lineTo(-36, 12); ctx.closePath(); ctx.fill();
  });
  ctx.save(); ctx.translate(6, 6); ctx.rotate(0.5 + Math.sin(a.fin * 1.3) * 0.3); growFin(ctx); fillEll(ctx, p.tail, -6, 0, 8, 4); ctx.restore();
  eye(ctx, 22, -6, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 34, 5, 5, p.mouth);
}

// 12. Thorny Lionet: striped, fan of spines, feathery pectorals
function thornyLionet(ctx, p, a) {
  roundTail(ctx, p, a, -34, 12, p.fin);
  const f = Math.sin(a.fin) * 3;
  // dorsal spines with web
  standing(ctx, -13, () => {
  ctx.fillStyle = p.web;
  ctx.beginPath(); ctx.moveTo(-26, -14);
  for (let i = 0; i < 7; i++) ctx.lineTo(-24 + i * 7 + f * (i / 6), -50 + Math.abs(i - 2) * 4);
  ctx.lineTo(22, -12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.spine; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-22 + i * 7, -14); ctx.lineTo(-24 + i * 7 + f * (i / 6), -50 + Math.abs(i - 2) * 4); ctx.stroke(); }
  });
  // feathery pectoral fan (behind body)
  ctx.save(); ctx.translate(4, 6); growFin(ctx);
  for (let i = 0; i < 6; i++) {
    const an = 0.6 + i * 0.22 + Math.sin(a.fin * 1.2 + i * 0.3) * 0.08;
    ctx.fillStyle = i % 2 ? p.fin : p.web;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(an) * 20 - 18, Math.sin(an) * 30, Math.cos(an) * 6 - 34, Math.sin(an) * 44); ctx.lineTo(Math.cos(an) * 6 - 28, Math.sin(an) * 44 - 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const body = () => { ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-28, -18, 6, -18); ctx.quadraticCurveTo(36, -16, 40, 2); ctx.quadraticCurveTo(34, 18, 4, 18); ctx.quadraticCurveTo(-28, 18, -36, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    ctx.fillStyle = p.stripe;
    for (let i = 0; i < 7; i++) { const x = -32 + i * 10; ctx.beginPath(); ctx.moveTo(x, -22); ctx.quadraticCurveTo(x + 5, 0, x, 22); ctx.lineTo(x + 3.5, 22); ctx.quadraticCurveTo(x + 8.5, 0, x + 3.5, -22); ctx.closePath(); ctx.fill(); }
  });
  // little face tentacles
  ctx.strokeStyle = p.spine; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(26, -12); ctx.quadraticCurveTo(30, -24, 24, -28); ctx.stroke();
  eye(ctx, 24, -5, 7, a.blink, a.sad, p.body);
  smile(ctx, 37, 5, 5, p.mouth);
}

// 13. Lantern Angler: round dark body, big toothy grin, glowing lure
function lanternAngler(ctx, p, a) {
  roundTail(ctx, p, a, -32, 12);
  const f = Math.sin(a.fin) * 2;
  finTri(ctx, p.fin, -16, -26, -6 + f, -36, 6, -28);
  // lure glow
  const lx = 36 + Math.sin(a.t * 1.6) * 4, ly = -50 + Math.cos(a.t * 2) * 3;
  const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 30);
  g.addColorStop(0, p.lureGlow || 'rgba(255,250,170,0.9)');
  g.addColorStop(1, 'rgba(255,240,120,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = p.fin; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, -28); ctx.quadraticCurveTo(24, -62, lx, ly); ctx.stroke();
  circle(ctx, p.lure, lx, ly, 7);
  circle(ctx, p.lureCore, lx - 1.5, ly - 1.5, 3);
  const body = () => ell(ctx, 0, 0, 34, 30);
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 0, 22, 34, 14);
    for (const [x, y, r] of [[-18, -12, 3], [-6, -20, 2.4], [-22, 4, 2.6], [4, -10, 2]]) circle(ctx, p.spot, x, y, r);
    // big mouth
    ctx.fillStyle = p.mouth;
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.quadraticCurveTo(22, 26, 36, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.tooth;
    for (let i = 0; i < 5; i++) { const x = 10 + i * 5.4; ctx.beginPath(); ctx.moveTo(x, 6 + i * 0.3); ctx.lineTo(x + 2.4, 11); ctx.lineTo(x + 4.8, 6); ctx.fill(); }
  });
  ctx.save(); ctx.translate(-4, 10); ctx.rotate(0.6 + Math.sin(a.fin * 1.3) * 0.3); growFin(ctx); fillEll(ctx, p.fin, -6, 0, 9, 5); ctx.restore();
  eye(ctx, 14, -10, 9, a.blink, a.sad, p.body);
}

// 14. Speckled Moray: long wavy body, open mouth, continuous fin
function speckledMoray(ctx, p, a) {
  const N = 14, L = 150;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const x = 50 - k * L;
    const y = Math.sin(a.phase * 0.9 - k * 5) * 9 * k;
    pts.push([x, y, 16 * (1 - k * 0.75) + 2]);
  }
  // dorsal fin ribbon
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  pts.forEach(([x, y, r], i) => { if (i < 2) return; i === 2 ? ctx.moveTo(x, y - r) : ctx.lineTo(x, y - r - 6 * finSize()); });
  for (let i = N; i >= 2; i--) ctx.lineTo(pts[i][0], pts[i][1] - pts[i][2] + 2);
  ctx.closePath(); ctx.fill();
  // body
  const body = () => {
    ctx.beginPath();
    pts.forEach(([x, y, r], i) => (i ? ctx.lineTo(x, y - r) : ctx.moveTo(x, y - r)));
    for (let i = N; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + pts[i][2]);
    ctx.closePath();
  };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    pts.forEach(([x, y, r], i) => { if (i < N) fillEll(ctx, p.belly, x, y + r * 0.7, 8, r * 0.35); });
    pts.forEach(([x, y, r], i) => { if (i % 2 === 0 && i > 0) { circle(ctx, p.spot, x + 3, y - r * 0.3, 2.4); circle(ctx, p.spot, x - 4, y + r * 0.2, 1.8); } });
  });
  // head: open mouth
  const gape = 0.5 + Math.sin(a.t * 1.5) * 0.25;
  ctx.fillStyle = p.mouth;
  ctx.beginPath(); ctx.moveTo(38, 2); ctx.lineTo(60, -2 - gape * 4); ctx.lineTo(60, 4 + gape * 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.body;
  ctx.beginPath(); ctx.moveTo(30, -14); ctx.quadraticCurveTo(56, -14, 62, -2 - gape * 4); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, 14); ctx.quadraticCurveTo(52, 14, 60, 5 + gape * 6); ctx.lineTo(40, 3); ctx.closePath(); ctx.fill();
  eye(ctx, 42, -8, 6, a.blink, a.sad, p.body);
}

// 15. Paintbox Dragonet: swirly psychedelic colours, sail dorsal
function paintboxDragonet(ctx, p, a) {
  roundTail(ctx, p, a, -32, 13, p.swirl);
  const f = Math.sin(a.fin) * 3;
  standing(ctx, -15, () => {
  ctx.fillStyle = p.fin;
  ctx.beginPath(); ctx.moveTo(-20, -14); ctx.quadraticCurveTo(-20 + f, -34, -4, -32); ctx.quadraticCurveTo(8, -28, 8, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.edge; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-19 + f * 0.5, -28); ctx.quadraticCurveTo(-8, -36, 4, -29); ctx.stroke();
  });
  const body = () => { ctx.beginPath(); ctx.moveTo(-34, 2); ctx.quadraticCurveTo(-28, -18, 4, -18); ctx.quadraticCurveTo(34, -16, 38, 4); ctx.quadraticCurveTo(32, 18, 2, 17); ctx.quadraticCurveTo(-28, 16, -34, 2); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    const curves = [[-26, -6, 14, p.swirl], [-8, 6, 12, p.swirl2], [8, -8, 10, p.swirl], [-18, 12, 9, p.swirl2], [20, 8, 8, p.swirl2]];
    for (const [x, y, r, c] of curves) { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0.3, 4.6); ctx.stroke(); }
  });
  ctx.save(); ctx.translate(2, 10); ctx.rotate(0.3 + Math.sin(a.fin * 1.5) * 0.4); growFin(ctx); fillEll(ctx, p.fin, -6, 0, 12, 6); ctx.restore();
  eye(ctx, 22, -10, 7.5, a.blink, a.sad, p.body);
  smile(ctx, 35, 6, 5, p.mouth);
}

// 16. Hammer Pup: baby hammerhead
function hammerPup(ctx, p, a) {
  // crescent tail
  ctx.save(); ctx.translate(-42, 0); ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = p.back;
  ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(-10, -18, -18, -32); ctx.quadraticCurveTo(-12, -6, -10, 4); ctx.quadraticCurveTo(-14, 10, -12, 16); ctx.quadraticCurveTo(-4, 8, 4, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  const f = Math.sin(a.fin) * 1.5;
  ctx.fillStyle = p.back;
  standing(ctx, -12, () => {
  ctx.beginPath(); ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-4 + f, -40, 8, -14); ctx.closePath(); ctx.fill();
  });
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-26, -16); ctx.lineTo(-22, -6); ctx.closePath(); ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(-44, 0); ctx.quadraticCurveTo(-30, -14, 6, -14); ctx.quadraticCurveTo(28, -12, 34, -4); ctx.lineTo(34, 6); ctx.quadraticCurveTo(26, 12, 4, 13); ctx.quadraticCurveTo(-30, 12, -44, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 0, 12, 40, 8); fillEll(ctx, p.back, -4, -14, 40, 6);
    if (p.bolt) {
      const fl = 0.6 + 0.4 * Math.max(0, Math.sin(a.t * 5));
      ctx.strokeStyle = p.bolt; ctx.globalAlpha *= fl; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(-22, 2); ctx.lineTo(-16, -6); ctx.lineTo(-4, 2); ctx.lineTo(4, -5); ctx.lineTo(16, 1); ctx.stroke();
      ctx.globalAlpha /= fl;
    } for (const x of [14, 18, 22]) { ctx.strokeStyle = p.back; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x - 2, 6); ctx.stroke(); } });
  // pectoral
  ctx.save(); ctx.translate(4, 8); ctx.rotate(0.5 + Math.sin(a.fin) * 0.15); growFin(ctx); ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, 18); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
  // hammer head (seen from the side: a wide flat bar with eyes at the ends)
  ctx.fillStyle = p.body;
  ctx.beginPath(); ctx.moveTo(30, -6); ctx.quadraticCurveTo(44, -22, 50, -20); ctx.quadraticCurveTo(54, -16, 52, -8); ctx.quadraticCurveTo(54, 2, 50, 10); ctx.quadraticCurveTo(44, 12, 32, 8); ctx.closePath(); ctx.fill();
  fillEll(ctx, p.belly, 46, 6, 6, 3);
  eye(ctx, 48, -15, 5.5, a.blink, a.sad, p.body);
  smile(ctx, 44, 7, 5, p.mouth);
}

// 17. Giant Sunfloat: tall disc, no tail, big flapping fins
function giantSunfloat(ctx, p, a) {
  const flap = Math.sin(a.fin * 0.9) * 0.35;
  ctx.save(); ctx.translate(-14, -30); ctx.rotate(-flap); growFin(ctx);
  ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.quadraticCurveTo(-14, -40, -2, -54); ctx.quadraticCurveTo(10, -36, 10, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(-14, 30); ctx.rotate(flap); growFin(ctx);
  ctx.fillStyle = p.fin; ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(-14, 40, -2, 54); ctx.quadraticCurveTo(10, 36, 10, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
  // clavus (frilly back edge instead of a tail)
  ctx.fillStyle = p.back;
  ctx.beginPath(); ctx.moveTo(-34, -28);
  for (let i = 0; i <= 8; i++) { const y = -28 + i * 7; ctx.quadraticCurveTo(-46 + Math.sin(a.t * 2 + i) * 2, y + 3.5, -34 - (i % 2) * 2, y + 7); }
  ctx.lineTo(-30, 28); ctx.lineTo(-30, -28); ctx.closePath(); ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(-36, -24); ctx.quadraticCurveTo(-10, -44, 22, -30); ctx.quadraticCurveTo(42, -16, 42, 0); ctx.quadraticCurveTo(42, 16, 22, 30); ctx.quadraticCurveTo(-10, 44, -36, 24); ctx.closePath(); };
  body(); ctx.fillStyle = p.body; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, -4, -34, 48, 16);
    fillEll(ctx, p.belly, 8, 30, 44, 16);
    for (const [x, y, r] of [[-20, -8, 4], [-6, 6, 3.4], [-24, 12, 3], [6, -14, 3], [14, 12, 2.6], [-12, -20, 2.4]]) circle(ctx, p.spot, x, y, r);
  });
  ctx.save(); ctx.translate(16, 4); ctx.rotate(0.3 + Math.sin(a.fin * 1.2) * 0.3); growFin(ctx); fillEll(ctx, p.fin, -4, 0, 8, 5); ctx.restore();
  eye(ctx, 26, -8, 7.5, a.blink, a.sad, p.body);
  fillEll(ctx, p.mouth, 41, 4, 3.5, 3);
}

// 18. Velvet Manta: wide wings flapping, cephalic fins, white belly
function velvetManta(ctx, p, a) {
  const flap = Math.sin(a.fin * 0.8);
  // tail whip
  ctx.strokeStyle = p.top; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 2); ctx.quadraticCurveTo(-50, 4 + flap * 4, -66, -2 + Math.sin(a.t * 2) * 6); ctx.stroke();
  // far wing (behind)
  ctx.fillStyle = p.edge;
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(0, -30 - flap * 18, 18, -40 - flap * 26); ctx.quadraticCurveTo(14, -16, 24, -4); ctx.closePath(); ctx.fill();
  // body
  const body = () => { ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-20, -14, 14, -12); ctx.quadraticCurveTo(34, -8, 38, 0); ctx.quadraticCurveTo(34, 8, 14, 10); ctx.quadraticCurveTo(-20, 12, -34, 0); ctx.closePath(); };
  body(); ctx.fillStyle = p.top; ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, 10, 36, 6);
    if (p.stars) for (let i = 0; i < 6; i++) { const tw = 0.5 + 0.5 * Math.sin(a.t * 2.4 + i * 2.3); circle(ctx, p.spot, -26 + i * 10, -6 + (i % 3) * 3, 0.8 + tw * 1.2); }
  });
  // near wing
  const wing = () => { ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(-4, 20 + flap * 20, 12, 38 + flap * 30); ctx.quadraticCurveTo(14, 16, 26, 4); ctx.closePath(); };
  wing(); ctx.fillStyle = p.top; ctx.fill();
  clipped(ctx, wing, () => {
    if (p.stars) for (let i = 0; i < 9; i++) { const tw = 0.5 + 0.5 * Math.sin(a.t * 3 + i * 1.7); circle(ctx, p.spot, -12 + (i * 37) % 34, 2 + (i * 23) % 30 + flap * 10 * ((i % 3) / 3), 0.8 + tw * 1.4); }
    fillEll(ctx, p.belly, 8, 26 + flap * 20, 14, 10);
    for (const [x, y] of [[0, 8], [6, 14], [-6, 12]]) circle(ctx, p.spot, x, y + flap * 6, 1.6);
  });
  // cephalic fins (horn-like lobes)
  ctx.fillStyle = p.top;
  ctx.beginPath(); ctx.moveTo(32, -6); ctx.quadraticCurveTo(46, -12, 48, -4); ctx.quadraticCurveTo(42, -2, 34, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(32, 6); ctx.quadraticCurveTo(46, 12, 48, 4); ctx.quadraticCurveTo(42, 2, 34, 2); ctx.closePath(); ctx.fill();
  eye(ctx, 26, -6, 5, a.blink, a.sad, p.top);
  smile(ctx, 36, 2, 5, p.belly);
}

export const FISH_ART3 = {
  pebbleGoby, mintMolly, emberWrasse, tigerBarb, pufferPom, curlySeahorse, glassAngel, jellyBell, flutterfin,
  paddleTurtle, sapphireTang, thornyLionet, lanternAngler, speckledMoray, paintboxDragonet, hammerPup, giantSunfloat, velvetManta,
};

export const FISH_BOUNDS3 = {
  pebbleGoby: { rx: 46, ry: 24 },
  mintMolly: { rx: 50, ry: 34 },
  emberWrasse: { rx: 56, ry: 20 },
  tigerBarb: { rx: 46, ry: 32 },
  pufferPom: { rx: 42, ry: 34 },
  curlySeahorse: { rx: 28, ry: 54 },
  glassAngel: { rx: 40, ry: 60 },
  jellyBell: { rx: 40, ry: 56 },
  flutterfin: { rx: 46, ry: 34 },
  paddleTurtle: { rx: 56, ry: 34 },
  sapphireTang: { rx: 52, ry: 30 },
  thornyLionet: { rx: 50, ry: 44 },
  lanternAngler: { rx: 46, ry: 40 },
  speckledMoray: { rx: 82, ry: 22 },
  paintboxDragonet: { rx: 46, ry: 34 },
  hammerPup: { rx: 64, ry: 24 },
  giantSunfloat: { rx: 48, ry: 58 },
  velvetManta: { rx: 60, ry: 44 },
};
