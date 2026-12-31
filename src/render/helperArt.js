/**
 * Artwork for helper creatures and machines. Every function draws at the
 * origin, facing right, about 60–100 world units across; `t` is time in
 * seconds and `a` holds animation state.
 */
import { TAU } from '../core/util.js';
import { fillEll, circle, eye, smile } from './fishKit.js';

const rrPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** Hermit crab: spiral shell, stalk eyes, walking legs. `a.walk` cycles while moving, `a.carry` shows a held treasure. */
export function drawCrab(ctx, t, a = {}) {
  const w = a.walk || 0;
  // legs
  ctx.strokeStyle = '#d9503a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = w * 10 + i * 2.1;
    const lift = Math.max(0, Math.sin(ph)) * 4;
    const x0 = 8 + i * 7;
    ctx.beginPath(); ctx.moveTo(x0, 4); ctx.quadraticCurveTo(x0 + 8, -2, x0 + 12 + Math.cos(ph) * 3, 14 - lift); ctx.stroke();
  }
  // shell (on the back, to the left)
  ctx.save();
  ctx.translate(-10, -10);
  fillEll(ctx, '#f2c38b', 0, 0, 26, 22);
  ctx.strokeStyle = '#c98f55';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < 40; k++) {
    const ang = k * 0.32, r = 22 - k * 0.5;
    const x = Math.cos(ang) * r, y = Math.sin(ang) * r * 0.85;
    k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  fillEll(ctx, 'rgba(255,255,255,0.45)', -8, -10, 8, 4, -0.5);
  ctx.restore();
  // body and claw
  fillEll(ctx, '#ef6a4c', 16, 0, 16, 11);
  const clawOpen = 0.25 + Math.max(0, Math.sin(t * 3)) * 0.25;
  ctx.save();
  ctx.translate(32, 2);
  fillEll(ctx, '#ef6a4c', 4, 0, 9, 7);
  ctx.fillStyle = '#e2563a';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.arc(8, 0, 9, -clawOpen - 0.9, -clawOpen); ctx.closePath(); ctx.fill();
  ctx.restore();
  // eye stalks
  ctx.strokeStyle = '#ef6a4c';
  ctx.lineWidth = 3;
  const bob = Math.sin(t * 4) * 1.5;
  for (const dx of [12, 22]) {
    ctx.beginPath(); ctx.moveTo(dx, -8); ctx.lineTo(dx + 2, -22 + bob); ctx.stroke();
    eye(ctx, dx + 2, -24 + bob, 4.5, a.blink || 0);
  }
  smile(ctx, 24, 3, 6, '#9c2f1f');
  if (a.carry) a.carry(ctx, 34, -6);
}

/** Snail seen against the glass: swirl shell, soft body, eye stalks. */
export function drawSnail(ctx, t, a = {}) {
  const stretch = 1 + Math.sin(t * 2) * 0.06;
  // body (a soft slug shape)
  ctx.fillStyle = '#f3d6a5';
  ctx.beginPath();
  ctx.moveTo(-30 * stretch, 14);
  ctx.quadraticCurveTo(-34 * stretch, 2, -18, 2);
  ctx.lineTo(18, 0);
  ctx.quadraticCurveTo(34 * stretch, -2, 36 * stretch, 10);
  ctx.quadraticCurveTo(34 * stretch, 16, 20, 16);
  ctx.closePath();
  ctx.fill();
  // eye stalks
  ctx.strokeStyle = '#e7c48e';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const wig = Math.sin(t * 3) * 2;
  ctx.beginPath(); ctx.moveTo(28 * stretch, 2); ctx.lineTo(34 * stretch + wig, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24 * stretch, 2); ctx.lineTo(26 * stretch - wig, -16); ctx.stroke();
  circle(ctx, '#3b2a1e', 34 * stretch + wig, -19, 3.4);
  circle(ctx, '#3b2a1e', 26 * stretch - wig, -17, 3);
  circle(ctx, '#fff', 35 * stretch + wig, -20, 1.1);
  // shell
  const g = ctx.createRadialGradient(-6, -16, 3, -2, -10, 26);
  g.addColorStop(0, a.shell2 || '#ffb35c');
  g.addColorStop(1, a.shell || '#d9733a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(-2, -10, 22, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,20,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < 46; k++) {
    const ang = -k * 0.3, r = 19 - k * 0.4;
    const x = -2 + Math.cos(ang) * r, y = -10 + Math.sin(ang) * r;
    k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  fillEll(ctx, 'rgba(255,255,255,0.5)', -10, -22, 7, 3.5, -0.4);
}

/** Playful shrimp: curved striped body, long antennae, flicking tail. `a.flick` 0..1. */
export function drawShrimp(ctx, t, a = {}) {
  const flick = a.flick || 0;
  ctx.lineCap = 'round';
  // antennae
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.6;
  for (const k of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(24, -6);
    ctx.quadraticCurveTo(50, -26 - k * 10 + Math.sin(t * 3 + k) * 6, 70, -6 - k * 16 + Math.sin(t * 2 + k) * 8);
    ctx.stroke();
  }
  // legs
  ctx.strokeStyle = '#ff9aa8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = -6 + i * 6, sw = Math.sin(t * 12 + i) * 3;
    ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x + sw, 14); ctx.stroke();
  }
  // tail fan
  ctx.save();
  ctx.translate(-22, -2);
  ctx.rotate(-0.4 - flick * 0.9);
  ctx.fillStyle = '#ff6f87';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -10); ctx.lineTo(-18, 2); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  // body segments (red with white stripe like a real reef shrimp)
  for (let i = 0; i < 5; i++) {
    const x = -18 + i * 9, y = -Math.sin((i / 4) * Math.PI) * 5;
    fillEll(ctx, i % 2 ? '#ff5c78' : '#ff7088', x, y, 8, 8 - Math.abs(i - 2));
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(0, -14, 24, -6); ctx.stroke();
  fillEll(ctx, '#ff7088', 24, -3, 9, 7);
  circle(ctx, '#1d2a3a', 28, -6, 2.6);
  circle(ctx, '#fff', 29, -7, 0.9);
}

/** Cuddly starfish: five soft arms and a smile. `a.stroke` 0..1: the lower front arm strokes a fish. */
export function drawStarfish(ctx, t, a = {}) {
  const stroke = a.stroke || 0, R = 34, r = 17;
  const tip = (i) => {
    let ang = -Math.PI / 2 + (i * TAU) / 5 + Math.sin(t * 1.8 + i * 1.3) * 0.07, len = R;
    if (i === 2) { ang += stroke * Math.sin(t * 7) * 0.38; len += stroke * 9; } // the stroking arm
    return [Math.cos(ang) * len, Math.sin(ang) * len];
  };
  const dent = (i) => { const ang = -Math.PI / 2 + ((i + 0.5) * TAU) / 5; return [Math.cos(ang) * r, Math.sin(ang) * r]; };
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(...dent(4));
    for (let i = 0; i < 5; i++) { ctx.lineTo(...tip(i)); ctx.lineTo(...dent(i)); }
    ctx.closePath();
  };
  ctx.save();
  ctx.rotate(Math.sin(t * 0.9) * 0.08);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // wide round strokes make the arms soft and plump
  body(); ctx.strokeStyle = '#e8648f'; ctx.lineWidth = 17; ctx.stroke();
  body(); ctx.strokeStyle = '#ff9dbd'; ctx.lineWidth = 12; ctx.stroke(); ctx.fillStyle = '#ff9dbd'; ctx.fill();
  for (let i = 0; i < 5; i++) { const [x, y] = tip(i); for (const k of [0.62, 0.86]) circle(ctx, '#ffd0df', x * k, y * k, 3.4 - k); }
  // face
  for (const s of [-1, 1]) {
    circle(ctx, '#2b2340', s * 7, -4, 3.6); circle(ctx, '#fff', s * 7 + 1.2, -5.3, 1.3);
    fillEll(ctx, 'rgba(255,90,130,0.45)', s * 13, 3, 4, 2.6);
  }
  ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 1, 4.5, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}

/** Octopus sitting on the sand: round head, curling tentacles. `a.wave` raises one arm. */
export function drawOctopus(ctx, t, a = {}) {
  const col = '#a777e3', dark = '#8656c7';
  ctx.lineCap = 'round';
  // tentacles
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const k = (i % 3) + 1;
    const raise = a.wave && i === 5 ? a.wave : 0;
    ctx.strokeStyle = i % 2 ? col : dark;
    ctx.lineWidth = 9 - k;
    ctx.beginPath();
    const x0 = side * (6 + k * 4);
    ctx.moveTo(x0, 6);
    const sw = Math.sin(t * 1.8 + i) * 6;
    const ex = side * (18 + k * 10) + sw, ey = 22 - raise * 60;
    ctx.quadraticCurveTo(side * (10 + k * 9), 26 - raise * 30, ex, ey);
    ctx.quadraticCurveTo(ex + side * 8, ey - 6, ex + side * 4 + sw * 0.4, ey - 12);
    ctx.stroke();
  }
  // head
  const breathe = 1 + Math.sin(t * 1.6) * 0.03;
  fillEll(ctx, col, 0, -18, 30 * breathe, 30 * breathe);
  fillEll(ctx, 'rgba(255,255,255,0.25)', -10, -34, 10, 6, -0.4);
  for (const [sx, sy, r] of [[-14, -26, 3], [12, -32, 2.5], [18, -16, 2]]) circle(ctx, '#c39cf0', sx, sy, r);
  eye(ctx, -10, -12, 6.5, a.blink || 0);
  eye(ctx, 10, -12, 6.5, a.blink || 0);
  smile(ctx, 0, -1, 9, '#5b2f99');
  fillEll(ctx, 'rgba(255,120,170,0.45)', -18, -2, 5, 3);
  fillEll(ctx, 'rgba(255,120,170,0.45)', 18, -2, 5, 3);
}

/** Seahorse nurse with a little cap. Upright, facing right. */
export function drawNurse(ctx, t, a = {}) {
  const col = '#ff9fc0', dark = '#f07aa3';
  ctx.save();
  ctx.rotate(Math.sin(t * 1.4) * 0.05);
  // curled tail
  ctx.strokeStyle = col;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 14);
  ctx.quadraticCurveTo(-8, 40, 4, 46);
  ctx.quadraticCurveTo(14, 48, 10, 38);
  ctx.stroke();
  // body
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-18, 0, -4, 18);
  ctx.quadraticCurveTo(12, 10, 8, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-10 + i, -8 + i * 6); ctx.lineTo(4, -6 + i * 6); ctx.stroke(); }
  // back fin
  ctx.fillStyle = '#ffd1e1';
  const fl = Math.sin(t * 16) * 3;
  ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-22 + fl, -2); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
  // head and snout
  fillEll(ctx, col, 0, -28, 12, 11);
  ctx.fillStyle = col;
  rrPath(ctx, 6, -31, 18, 7, 3.5);
  ctx.fill();
  eye(ctx, 2, -30, 4.5, a.blink || 0);
  // nurse cap
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(8, -40); ctx.lineTo(6, -48); ctx.lineTo(-8, -46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff4d6d';
  ctx.fillRect(-2, -46, 3, 7);
  ctx.fillRect(-4.5, -44, 8, 3);
  ctx.restore();
}

/** Hang-on-back filter at the top edge with an intake tube and an outflow of bubbles. */
/** Auto-feeder: an orange hopper hanging from the top. `shake` 0..0.8 while it feeds; `slides` shows its rail. */
export function drawFeeder(ctx, t, { shake = 0, slides = false, w = 0, x = 0 } = {}) {
  if (slides) { ctx.fillStyle = 'rgba(92,127,149,0.55)'; ctx.fillRect(-x, 6, w, 7); }
  const k = Math.min(1, shake * 3);
  ctx.fillStyle = '#5c7f95'; ctx.fillRect(-5, 0, 10, 26);
  ctx.save();
  ctx.translate(0, 24); ctx.rotate(Math.sin(t * 42) * 0.09 * k);
  ctx.fillStyle = '#ff9a3c'; rrPath(ctx, -40, 0, 80, 56, 12); ctx.fill();
  ctx.fillStyle = '#e67d22'; ctx.beginPath(); ctx.moveTo(-26, 55); ctx.lineTo(26, 55); ctx.lineTo(13, 74); ctx.lineTo(-13, 74); ctx.closePath(); ctx.fill();
  // window with the food inside
  ctx.fillStyle = '#fff1d6'; rrPath(ctx, -28, 9, 56, 30, 8); ctx.fill();
  const c = ['#e8833a', '#f2b14a', '#d8602f'];
  for (let i = 0; i < 9; i++) fillEll(ctx, c[i % 3], -20 + (i % 5) * 10, 33 - Math.floor(i / 5) * 7 + Math.sin(t * 40 + i * 2) * 1.5 * k, 5, 3.6);
  fillEll(ctx, k > 0 ? '#9fe36b' : '#ffe08a', 31, 47, 4, 4);
  // the flap opens while it feeds
  ctx.fillStyle = '#5c7f95'; ctx.save(); ctx.translate(-13, 74); ctx.rotate(k * 1.1); ctx.fillRect(0, 0, 26, 5); ctx.restore();
  ctx.restore();
}

export function drawFilter(ctx, t) {
  // intake tube
  ctx.fillStyle = 'rgba(200,230,240,0.55)';
  ctx.fillRect(-6, 20, 12, 230);
  ctx.fillStyle = 'rgba(160,200,215,0.7)';
  for (let y = 236; y < 250; y += 4) ctx.fillRect(-8, y, 16, 2);
  // box
  ctx.fillStyle = '#5c7f95';
  rrPath(ctx, -34, -30, 68, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#7aa0b6';
  rrPath(ctx, -30, -26, 60, 18, 7);
  ctx.fill();
  circle(ctx, '#9fe36b', 20, 10, 3.5);
  // outflow lip and water curtain
  ctx.fillStyle = '#4b6b80';
  ctx.fillRect(-40, 18, 26, 8);
  const g = ctx.createLinearGradient(0, 26, 0, 70);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-38, 26, 22, 44);
  for (let i = 0; i < 4; i++) {
    const k = ((t * 0.9 + i / 4) % 1);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-27 + Math.sin(i * 2.3) * 8, 40 + k * 70, 2 + k * 3, 0, TAU); ctx.stroke();
  }
}

/** Toy diver helmet on the sand. `a.puff` (0..1) right after a bubble ring. */
export function drawDiver(ctx, t, a = {}) {
  const puff = a.puff || 0;
  // base
  ctx.fillStyle = '#7c5a3a';
  rrPath(ctx, -30, 18, 60, 12, 5);
  ctx.fill();
  // helmet
  const s = 1 + puff * 0.08;
  ctx.save();
  ctx.scale(s, s);
  const g = ctx.createRadialGradient(-10, -14, 4, 0, -4, 34);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(1, '#d19a2c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -4, 28, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b07d22';
  ctx.fillRect(-26, 14, 52, 8);
  // round window
  circle(ctx, '#8f6418', 6, -4, 15);
  circle(ctx, '#2f6f8f', 6, -4, 12);
  fillEll(ctx, 'rgba(255,255,255,0.5)', 1, -9, 5, 3, -0.6);
  for (const [bx, by] of [[-20, -8], [-14, -26], [16, -24], [24, 4]]) circle(ctx, '#f6cf5c', bx, by, 2.6);
  ctx.restore();
  // valve on top
  ctx.fillStyle = '#b07d22';
  ctx.fillRect(-4, -38, 8, 8);
  if (puff > 0) circle(ctx, `rgba(255,255,255,${puff * 0.6})`, 0, -46, 6 * (1 + puff));
}

/** Egg warmer: soft orange glow drawn under an egg. */
export function drawWarmGlow(ctx, x, y, t, tier = 1) {
  const r = 34 + tier * 6 + Math.sin(t * 2 + x) * 3;
  const g = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, r);
  g.addColorStop(0, 'rgba(255,190,90,0.55)');
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y - 8, r, 0, TAU); ctx.fill();
}

/** Mood lamp: warm light from the top left corner over the whole tank. */
export function drawLampGlow(ctx, worldW, t, tier = 1) {
  const a = 0.1 + tier * 0.04 + Math.sin(t * 0.7) * 0.015;
  const g = ctx.createRadialGradient(worldW * 0.15, -80, 40, worldW * 0.15, -80, worldW * 0.7);
  g.addColorStop(0, `rgba(255,214,140,${a * 2})`);
  g.addColorStop(0.5, `rgba(255,190,120,${a})`);
  g.addColorStop(1, 'rgba(255,180,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, worldW, 900);
}

/** Icons for the shop rows, drawn on a small canvas. */
export function drawHelperIcon(g, id, w, h) {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  const s = Math.min(w, h) / 100;
  g.scale(s, s);
  const t = 0.6;
  switch (id) {
    case 'snail': g.translate(-2, 10); drawSnail(g, t); break;
    case 'crab': g.translate(-6, 10); drawCrab(g, t); break;
    case 'shrimp': g.translate(-14, 6); g.scale(0.9, 0.9); drawShrimp(g, t); break;
    case 'starfish': g.translate(0, 3); drawStarfish(g, t); break;
    case 'octopus': g.translate(0, 10); g.scale(0.85, 0.85); drawOctopus(g, t); break;
    case 'nurse': g.translate(-4, 4); g.scale(0.85, 0.85); drawNurse(g, t); break;
    case 'filter': g.translate(4, -10); g.scale(0.9, 0.9); g.save(); g.beginPath(); g.rect(-60, -40, 120, 100); g.clip(); drawFilter(g, t); g.restore(); break;
    case 'bubbler': g.translate(0, 4); g.scale(0.9, 0.9); drawDiver(g, t, { puff: 0.6 }); break;
    case 'incubator': {
      drawWarmGlow(g, 0, 18, t, 2);
      for (const [x, c] of [[-14, '#fff1d6'], [0, '#ffe4f0'], [14, '#e6f7ff']]) { fillEll(g, c, x, 8, 9, 12); fillEll(g, 'rgba(255,255,255,0.7)', x - 3, 2, 3, 4); }
      break;
    }
    case 'feeder': {
      g.fillStyle = '#ff9a3c'; rrPath(g, -22, -30, 44, 40, 8); g.fill();
      g.fillStyle = '#ffd08a'; rrPath(g, -16, -24, 32, 12, 4); g.fill();
      g.fillStyle = '#5c7f95'; g.fillRect(-8, 10, 16, 8);
      for (const [x, y] of [[-6, 28], [4, 34], [-2, 42], [8, 24]]) fillEll(g, '#ffb35c', x, y, 4, 3);
      break;
    }
    case 'sorter': {
      g.fillStyle = '#7aa0b6'; rrPath(g, -30, -10, 60, 34, 8); g.fill();
      for (const [x, c] of [[-16, '#ffb3c7'], [0, '#bfe6ff'], [16, '#ffd84d']]) circle(g, c, x, -18, 8);
      g.fillStyle = '#5c7f95'; for (const x of [-16, 0, 16]) g.fillRect(x - 6, 0, 12, 18);
      break;
    }
    case 'timer': {
      circle(g, '#ffffff', 0, 0, 30); g.strokeStyle = '#ff9a3c'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke();
      g.strokeStyle = '#1f4a5c'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.moveTo(0, 0); g.lineTo(12, 6); g.stroke();
      circle(g, '#ff9a3c', 0, -38, 6);
      break;
    }
    case 'lamp': {
      const gr = g.createRadialGradient(0, 4, 2, 0, 4, 44);
      gr.addColorStop(0, 'rgba(255,220,140,0.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 4, 44, 0, TAU); g.fill();
      g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(-22, -10); g.lineTo(22, -10); g.lineTo(14, -34); g.lineTo(-14, -34); g.closePath(); g.fill();
      circle(g, '#fff3c4', 0, -4, 10);
      break;
    }
    case 'alarm': {
      fillEll(g, '#fff1d6', -4, 10, 18, 24);
      g.fillStyle = '#ffc83d'; g.beginPath(); g.moveTo(10, -30); g.quadraticCurveTo(30, -30, 30, -8); g.lineTo(34, -2); g.lineTo(6, -2); g.lineTo(10, -8); g.quadraticCurveTo(10, -30, 10, -30); g.closePath(); g.fill();
      circle(g, '#ffc83d', 20, 2, 4);
      g.strokeStyle = '#ff9a3c'; g.lineWidth = 3; g.lineCap = 'round';
      for (const a of [-0.6, -0.2]) { g.beginPath(); g.arc(20, -16, 22, a - 0.15, a + 0.15); g.stroke(); }
      break;
    }
    default: break;
  }
  g.restore();
}
