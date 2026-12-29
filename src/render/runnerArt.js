/**
 * Artwork for the Shark escape chase: five places with parallax backdrops,
 * their obstacles, power-ups, the turtle, boats for the sea leap and the
 * safe cave. Flat cartoon style, all drawn in code.
 */
import { TAU } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';
import { drawFishAt, drawNet, drawSceneWater } from './minigameArt.js';

export const FLOOR_Y = 790;

/** Colours of each place; `far`/`near` name the silhouettes drawn behind the lanes. */
const LOOK = {
  reef:  { top: '#58d3e6', bottom: '#1787ae', far: '#2f9fbd', near: '#1f86a6', floor: '#ecd49b', dot: '#d9bc7d' },
  wreck: { top: '#4fa9b8', bottom: '#17516e', far: '#2f7c8f', near: '#235f74', floor: '#c9b48a', dot: '#ad9668' },
  kelp:  { top: '#6fcf9c', bottom: '#17705f', far: '#3a9c7c', near: '#247f63', floor: '#b9b27a', dot: '#9a935c' },
  vents: { top: '#8a4d63', bottom: '#2b1b33', far: '#55303f', near: '#3d2331', floor: '#4a3440', dot: '#ff8a3c' },
  city:  { top: '#6f8fe0', bottom: '#2b3a86', far: '#5470c4', near: '#4159a8', floor: '#cfc6b0', dot: '#afa58c' },
  ice:   { top: '#c9f1ff', bottom: '#4a9cc9', far: '#9ed6ec', near: '#7cc0df', floor: '#eaf7ff', dot: '#c5e2f0' },
  night: { top: '#2a2560', bottom: '#120f33', far: '#3a2f78', near: '#241d54', floor: '#3b3560', dot: '#6a5fa8' },
  storm: { top: '#5b7486', bottom: '#1c2f40', far: '#41586a', near: '#30465a', floor: '#6d7266', dot: '#565b50' },
};

/** Stable pseudo-random 0..1 for tile i. */
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

const SHAPES = {
  reef(ctx, i, h) {
    if (hash(i, 2) < 0.5) {
      ctx.beginPath(); ctx.moveTo(-190, 0); ctx.quadraticCurveTo(0, -h * 1.8, 190, 0); ctx.fill();
    } else {
      ctx.lineCap = 'round';
      for (const [dx, k] of [[-60, 0.7], [0, 1], [60, 0.8]]) { ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx * 0.3, -h * k * 0.6, dx * 1.6, -h * k); ctx.stroke(); }
    }
  },
  wreck(ctx, i, h) {
    if (hash(i, 2) < 0.55) {
      // a tilted hull with ribs and a broken mast
      poly(ctx, [[-200, 0], [-170, -h * 0.75], [150, -h * 0.5], [210, 0]]);
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(-40, -h * 0.5); ctx.lineTo(10, -h * 1.9); ctx.moveTo(-50, -h * 1.45); ctx.lineTo(70, -h * 1.35); ctx.stroke();
    } else {
      ctx.lineWidth = 16;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 60, 0); ctx.quadraticCurveTo(k * 60 + 46, -h * 0.7, k * 60 + 8, -h * 1.1); ctx.stroke(); }
    }
  },
  kelp(ctx, i, h, t) {
    ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) {
      const hh = h * (2 + hash(i, k + 5) * 1.5), sway = Math.sin(t * 0.9 + i + k) * 26;
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(k * 62, 0); ctx.bezierCurveTo(k * 62 - 40, -hh * 0.35, k * 62 + 50, -hh * 0.65, k * 62 + sway, -hh); ctx.stroke();
    }
  },
  vents(ctx, i, h, t) {
    poly(ctx, [[-170, 0], [-55, -h * 1.5], [55, -h * 1.5], [170, 0]]);
    const c = ctx.fillStyle;
    ctx.fillStyle = '#8f4a3a';
    ctx.beginPath(); ctx.ellipse(0, -h * 1.5, 55, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,140,0.08)';
    for (let k = 0; k < 4; k++) { const p = (t * 0.3 + k / 4 + hash(i)) % 1; ctx.beginPath(); ctx.arc(Math.sin(p * 7 + i) * 22, -h * 1.5 - p * 230, 20 + p * 34, 0, TAU); ctx.fill(); }
    ctx.fillStyle = c;
  },
  city(ctx, i, h) {
    if (hash(i, 2) < 0.5) {
      // temple front
      for (let k = -2; k <= 2; k++) ctx.fillRect(k * 66 - 15, -h * 1.2, 30, h * 1.2);
      ctx.fillRect(-172, -h * 1.2 - 24, 344, 28);
      poly(ctx, [[-180, -h * 1.2 - 22], [0, -h * 1.2 - 100], [180, -h * 1.2 - 22]]);
    } else {
      ctx.fillRect(-60, -h * 1.7, 120, h * 1.7);
      ctx.beginPath(); ctx.arc(0, -h * 1.7, 74, Math.PI, 0); ctx.fill();
      ctx.fillRect(-5, -h * 1.7 - 120, 10, 60);
    }
  },
  ice(ctx, i, h) {
    // jagged bergs with a lit side
    poly(ctx, [[-190, 0], [-150, -h * 0.9], [-90, -h * 1.5], [-20, -h * 0.9], [40, -h * 1.8], [120, -h * 0.8], [190, 0]]);
    const c = ctx.fillStyle; ctx.fillStyle = 'rgba(255,255,255,0.32)';
    poly(ctx, [[-90, -h * 1.5], [-20, -h * 0.9], [-60, 0], [-110, 0]]); poly(ctx, [[40, -h * 1.8], [120, -h * 0.8], [90, 0], [30, 0]]);
    ctx.fillStyle = c;
  },
  storm(ctx, i, h, t) {
    // leaning rocks, and lightning far above now and then
    poly(ctx, [[-180, 0], [-130, -h * 0.8], [-60, -h * 1.3], [30, -h * 0.7], [110, -h * 1.1], [190, 0]]);
    if (Math.sin(t * 1.7 + i * 2.3) > 0.985) { ctx.lineWidth = 9; const c = ctx.strokeStyle; ctx.strokeStyle = 'rgba(255,250,190,0.9)'; ctx.beginPath(); ctx.moveTo(0, -820); ctx.lineTo(-50, -640); ctx.lineTo(10, -610); ctx.lineTo(-40, -420); ctx.stroke(); ctx.strokeStyle = c; }
  },
  night(ctx, i, h) {
    // towers with lit windows and coloured roof lights
    const hh = h * (1.7 + hash(i, 6)), w = 74 + hash(i, 7) * 40;
    ctx.fillRect(-w, -hh, w * 2, hh); ctx.fillRect(-w * 0.45, -hh - 60, w * 0.9, 62);
    const c = ctx.fillStyle;
    for (let r = 0; r < Math.floor(hh / 44) - 1; r++) for (let k = 0; k < 4; k++) if (hash(i * 7 + r, k) > 0.45) { ctx.fillStyle = hash(i + r, k + 3) > 0.5 ? 'rgba(255,222,120,0.75)' : 'rgba(130,230,255,0.6)'; ctx.fillRect(-w + 18 + k * (w * 2 - 36) / 4, -hh + 24 + r * 44, 18, 22); }
    ctx.fillStyle = ['#ff5fa8', '#5ff0ff', '#b06bff'][Math.abs(i) % 3]; ctx.fillRect(-w * 0.45, -hh - 66, w * 0.9, 8);
    ctx.fillStyle = c;
  },
};

/** A place's full backdrop. `scroll` is how far the camera has travelled (px). */
export function drawPlace(ctx, id, W, scroll, t) {
  const c = LOOK[id];
  drawSceneWater(ctx, W, WORLD_H, c.top, c.bottom);
  // light from above
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 4; i++) {
    const x = ((i * 570 - scroll * 0.08) % (W + 500) + W + 500) % (W + 500) - 100;
    poly(ctx, [[x, -5], [x + 120, -5], [x - 80, WORLD_H], [x - 330, WORLD_H]]);
  }
  for (const [layer, speed, step, lo, hi] of [['far', 0.22, 430, 110, 200], ['near', 0.5, 610, 80, 140]]) {
    const off = scroll * speed;
    for (let i = Math.floor((off - 300) / step); i * step - off < W + 300; i++) {
      ctx.save();
      ctx.translate(i * step - off + hash(i, 9) * 120, FLOOR_Y + 20);
      ctx.fillStyle = ctx.strokeStyle = c[layer];
      SHAPES[id](ctx, i + (layer === 'far' ? 0 : 50), lo + hash(i, 4) * (hi - lo), t);
      ctx.restore();
    }
  }
  ctx.fillStyle = c.floor;
  ctx.fillRect(-2, FLOOR_Y, W + 4, WORLD_H - FLOOR_Y + 4);
  ctx.fillStyle = c.dot;
  for (let i = Math.floor((scroll - 100) / 150); i * 150 - scroll < W + 100; i++) {
    ctx.beginPath(); ctx.ellipse(i * 150 - scroll + hash(i) * 90, FLOOR_Y + 26 + hash(i, 1) * 60, 18 + hash(i, 2) * 20, 6, 0, 0, TAU); ctx.fill();
  }
}

// ---------- obstacles (centred on 0, 0; about 130 × 140) ----------

const OBSTACLE = {
  coral(ctx) {
    ctx.lineCap = 'round';
    for (const [c, w] of [['#c23f63', 40], ['#ff6f8f', 28]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(0, -44); ctx.moveTo(0, 20); ctx.quadraticCurveTo(-46, 10, -44, -34); ctx.moveTo(0, 34); ctx.quadraticCurveTo(46, 22, 44, -20); ctx.stroke();
    }
    for (const [x, y] of [[-2, -44], [-45, -34], [43, -20], [2, 8], [-30, 8]]) circle(ctx, '#ffc0cf', x, y, 6);
  },
  rock(ctx) {
    ctx.fillStyle = '#5f6f7d'; poly(ctx, [[-66, 62], [-58, -12], [-18, -62], [36, -52], [64, 4], [62, 62]]);
    ctx.fillStyle = '#7f909e'; poly(ctx, [[-46, 30], [-44, -8], [-14, -46], [24, -38], [4, 6]]);
    fillEll(ctx, '#6fb562', 10, -50, 34, 11, 0.1);
  },
  clam(ctx, t) {
    const o = 0.32 + Math.sin(t * 4) * 0.22;
    for (const s of [1, -1]) {
      ctx.save(); ctx.translate(46, 8); ctx.rotate(s * o); ctx.scale(1, s);
      ctx.fillStyle = '#c79be8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, 66, -84, 50); ctx.quadraticCurveTo(-116, 26, -104, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8f62b8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const [x, y] of [[-88, 30], [-66, 42], [-40, 38]]) { ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(x, y); ctx.stroke(); }
      ctx.restore();
    }
    circle(ctx, '#ffffff', -26, 8, 13);
  },
  jelly(ctx, t) { drawFishAt(ctx, 'jelly_bell', 0, 0, 1.35, 1, t); },
  anchor(ctx, t) {
    ctx.translate(0, -90); ctx.rotate(Math.sin(t * 2.2) * 0.16);
    ctx.strokeStyle = '#8b95a0'; ctx.lineWidth = 7; ctx.setLineDash([14, 8]);
    ctx.beginPath(); ctx.moveTo(0, -520); ctx.lineTo(0, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#3c4955'; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, 140); ctx.moveTo(-32, 48); ctx.lineTo(32, 48); ctx.moveTo(-54, 96); ctx.quadraticCurveTo(-42, 142, 0, 142); ctx.quadraticCurveTo(42, 142, 54, 96); ctx.stroke();
    ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 8, 16, 0, TAU); ctx.stroke();
  },
  crate(ctx) {
    ctx.fillStyle = '#8a5a30'; ctx.fillRect(-58, -58, 116, 116);
    ctx.fillStyle = '#c08a4e'; for (let i = 0; i < 4; i++) ctx.fillRect(-52, -52 + i * 27, 104, 22);
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(50, 50); ctx.stroke();
  },
  net(ctx, t) { drawNet(ctx, 0, 0, 100, 140, t); },
  log(ctx) {
    ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-60, -34, 120, 70);
    fillEll(ctx, '#6d4a2f', 60, 1, 18, 35); fillEll(ctx, '#c89a68', -60, 1, 18, 35); fillEll(ctx, '#a97c4c', -60, 1, 10, 20);
    ctx.strokeStyle = '#553720'; ctx.lineWidth = 4;
    for (const y of [-14, 6, 22]) { ctx.beginPath(); ctx.moveTo(-30, y); ctx.lineTo(50, y - 3); ctx.stroke(); }
    fillEll(ctx, '#6fb562', 10, -36, 38, 10);
  },
  tangle(ctx, t) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + Math.sin(t + i) * 0.1;
      ctx.strokeStyle = i % 2 ? '#8fd14f' : '#5aa83a'; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 24, Math.sin(a) * 24, 34, a, a + 3.6); ctx.stroke();
    }
  },
  spire(ctx, t) {
    ctx.fillStyle = '#231621'; poly(ctx, [[-62, 66], [-40, -20], [-20, 0], [4, -70], [28, -6], [46, -30], [62, 66]]);
    ctx.strokeStyle = `rgba(255,${130 + Math.sin(t * 3) * 40},50,1)`; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 58); ctx.lineTo(-14, 26); ctx.lineTo(4, 10); ctx.lineTo(6, -30); ctx.moveTo(4, 10); ctx.lineTo(28, 40); ctx.stroke();
  },
  steam(ctx, t) {
    for (let i = 0; i < 9; i++) {
      const p = (t * 1.3 + i / 9) % 1;
      ctx.fillStyle = `rgba(255,${225 - i * 5},205,${0.75 * (1 - p * 0.6)})`;
      ctx.beginPath(); ctx.arc(Math.sin(i * 2.4 + t * 3) * 26 * p, 56 - p * 120, 17 + p * 22, 0, TAU); ctx.fill();
    }
    fillEll(ctx, '#231621', 0, 64, 46, 13); fillEll(ctx, '#ff8a3c', 0, 62, 28, 6);
  },
  crust(ctx, t) {
    circle(ctx, '#7a3b2b', 0, 0, 62); circle(ctx, '#a4553a', -8, -8, 50);
    ctx.strokeStyle = `rgba(255,210,90,${0.75 + Math.sin(t * 6) * 0.25})`; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-50, -10); ctx.lineTo(-14, 4); ctx.lineTo(0, -34); ctx.moveTo(-14, 4); ctx.lineTo(10, 44); ctx.moveTo(10, 10); ctx.lineTo(50, -6); ctx.stroke();
  },
  column(ctx) {
    ctx.fillStyle = '#e9e3d2'; ctx.fillRect(-36, -50, 72, 100);
    ctx.fillStyle = '#c7bfa8'; for (const x of [-24, -4, 16]) ctx.fillRect(x, -48, 9, 96);
    ctx.fillStyle = '#f7f3e6'; ctx.fillRect(-52, -68, 104, 22); ctx.fillRect(-52, 46, 104, 22);
  },
  statue(ctx) {
    ctx.fillStyle = '#8fa3a0'; ctx.fillRect(-50, 40, 100, 28);
    fillEll(ctx, '#a9bcb8', 4, -8, 52, 40); ctx.fillStyle = '#a9bcb8'; poly(ctx, [[44, -8], [74, -42], [74, 26]]);
    ctx.fillStyle = '#8fa3a0'; poly(ctx, [[-10, -44], [10, -72], [26, -40]]);
    circle(ctx, '#7a8f8b', -26, -16, 8); fillEll(ctx, '#6fb562', 14, -42, 26, 8);
  },
  vase(ctx) {
    ctx.fillStyle = '#d9743f';
    ctx.beginPath(); ctx.moveTo(-24, -58); ctx.lineTo(24, -58); ctx.quadraticCurveTo(16, -38, 40, -16); ctx.quadraticCurveTo(66, 24, 24, 62); ctx.lineTo(-24, 62); ctx.quadraticCurveTo(-66, 24, -40, -16); ctx.quadraticCurveTo(-16, -38, -24, -58); ctx.fill();
    ctx.fillStyle = '#2f2a4a'; ctx.fillRect(-48, 0, 96, 10); ctx.fillRect(-48, 22, 96, 6);
    ctx.fillStyle = '#ffd59a'; ctx.fillRect(-28, -62, 56, 9);
  },
  berg(ctx) {
    ctx.fillStyle = '#8fc9e8'; poly(ctx, [[-66, 50], [-56, -14], [-22, -66], [6, -32], [34, -58], [66, 4], [54, 60], [-20, 68]]);
    ctx.fillStyle = '#e6f8ff'; poly(ctx, [[-22, -66], [6, -32], [-8, 20], [-48, 10], [-56, -14]]); poly(ctx, [[34, -58], [66, 4], [30, 14], [14, -26]]);
    ctx.fillStyle = '#6aaed4'; poly(ctx, [[-8, 20], [30, 14], [54, 60], [-20, 68]]);
  },
  icicle(ctx) {
    ctx.fillStyle = '#a9dcf5'; ctx.fillRect(-62, -78, 124, 26);
    for (const [x, h, w] of [[-42, 88, 20], [0, 138, 25], [42, 104, 20]]) { ctx.fillStyle = '#a9dcf5'; poly(ctx, [[x - w, -56], [x + w, -56], [x, -66 + h]]); ctx.fillStyle = '#f2fcff'; poly(ctx, [[x - w * 0.6, -56], [x - w * 0.1, -56], [x - 2, -76 + h]]); }
  },
  iceblock(ctx) {
    ctx.fillStyle = 'rgba(150,220,250,0.9)'; ctx.fillRect(-56, -56, 112, 112); ctx.fillStyle = 'rgba(235,252,255,0.9)'; ctx.fillRect(-56, -56, 112, 16); ctx.fillRect(-56, -56, 16, 112);
    // somebody's lunch is frozen inside
    fillEll(ctx, '#ff9a5c', 2, 8, 27, 16); ctx.fillStyle = '#ff9a5c'; poly(ctx, [[-20, 8], [-40, -8], [-40, 24]]); circle(ctx, '#1f2a3a', 16, 3, 4);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(30, -44); ctx.lineTo(44, -26); ctx.moveTo(14, 46); ctx.lineTo(44, 20); ctx.stroke();
  },
  lamp(ctx, t) {
    ctx.fillStyle = `rgba(255,226,130,${0.24 + Math.sin(t * 9) * 0.04})`; circle(ctx, ctx.fillStyle, 0, -42, 62);
    ctx.strokeStyle = '#8a7fd0'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 68); ctx.lineTo(0, -12); ctx.stroke(); ctx.fillStyle = '#8a7fd0'; ctx.fillRect(-34, 58, 68, 14);
    ctx.fillStyle = '#fff0b0'; poly(ctx, [[-24, -68], [24, -68], [32, -18], [-32, -18]]); ctx.fillStyle = '#6a5fb8'; poly(ctx, [[-34, -66], [0, -90], [34, -66]]); ctx.fillRect(-36, -20, 72, 9);
  },
  taxi(ctx, t) {
    ctx.fillStyle = 'rgba(255,240,160,0.35)'; poly(ctx, [[-62, 10], [-150, -14], [-150, 46]]);
    ctx.fillStyle = '#ffc51f'; ctx.beginPath(); ctx.moveTo(-70, 38); ctx.lineTo(-68, 0); ctx.lineTo(-42, -6); ctx.lineTo(-22, -42); ctx.lineTo(34, -42); ctx.lineTo(54, -6); ctx.lineTo(70, 0); ctx.lineTo(70, 38); ctx.fill();
    ctx.fillStyle = '#bfefff'; poly(ctx, [[-32, -8], [-17, -34], [2, -34], [2, -8]]); poly(ctx, [[10, -8], [10, -34], [29, -34], [43, -8]]);
    ctx.fillStyle = '#1f2a3a'; for (let i = 0; i < 9; i++) ctx.fillRect(-66 + i * 15, 4 + (i % 2) * 8, 8, 8);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-16, -60, 40, 18); circle(ctx, '#fff6c0', -66, 12, 8);
    for (const x of [-36, 36]) { circle(ctx, '#1f2a3a', x, 40, 18); circle(ctx, '#aab6c4', x, 40, 8); }
  },
  neon(ctx, t) {
    ctx.fillStyle = '#1b1740'; ctx.fillRect(-60, -50, 120, 100); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.strokeStyle = Math.sin(t * 11) > -0.85 ? '#ff5fa8' : '#6a2f55'; ctx.strokeRect(-52, -42, 104, 84);
    ctx.strokeStyle = '#5ff0ff'; ctx.beginPath(); ctx.ellipse(-4, 0, 26, 15, 0, 0, TAU); ctx.moveTo(22, 0); ctx.lineTo(38, -14); ctx.lineTo(38, 14); ctx.lineTo(22, 0); ctx.stroke();
  },
};
export const OBSTACLE_KINDS = Object.keys(OBSTACLE);

/** One obstacle; breakable ones carry a pulsing golden outline so they read at speed. */
export function drawObstacle(ctx, kind, x, y, t, breakable = false) {
  ctx.save();
  ctx.translate(x, y);
  if (breakable) {
    const p = 0.6 + Math.sin(t * 6) * 0.3;
    ctx.strokeStyle = `rgba(255,226,110,${p})`;
    ctx.fillStyle = 'rgba(255,236,150,0.22)';
    ctx.lineWidth = 7;
    ctx.setLineDash([22, 13]);
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
  }
  OBSTACLE[kind](ctx, t);
  ctx.restore();
}

// ---------- power-ups and friends ----------

/** kind: magnet | shield | turtle | decoy, in a big bubble (or bare for the timer icons). */
export function drawPower(ctx, kind, x, y, s, t, bubble = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (bubble) {
    ctx.fillStyle = 'rgba(225,250,255,0.5)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 44 + Math.sin(t * 5) * 2, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (kind === 'magnet') {
    ctx.lineWidth = 13; ctx.strokeStyle = '#ff4f5e';
    ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(-16, -2); ctx.arc(0, -2, 16, Math.PI, 0); ctx.lineTo(16, 20); ctx.stroke();
    ctx.fillStyle = '#eef3f7'; ctx.fillRect(-23, 13, 14, 10); ctx.fillRect(9, 13, 14, 10);
  } else if (kind === 'shield') {
    ctx.fillStyle = '#4fb3e8'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(14, -16, 24, -16); ctx.quadraticCurveTo(24, 14, 0, 28); ctx.quadraticCurveTo(-24, 14, -24, -16); ctx.quadraticCurveTo(-14, -16, 0, -26); ctx.fill();
    ctx.fillStyle = '#c9ecff'; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 18); ctx.quadraticCurveTo(-16, 8, -16, -9); ctx.fill();
  } else if (kind === 'decoy') drawDecoy(ctx, 0, 0, 0.62, t);
  else drawTurtle(ctx, 0, 2, 0.3, t);
  ctx.restore();
}

/** The wind-up toy fish that keeps the shark busy. */
export function drawDecoy(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 12) * 0.12);
  ctx.fillStyle = '#d8503f'; poly(ctx, [[-28, 0], [-54, -24 + Math.sin(t * 20) * 6], [-54, 24 + Math.sin(t * 20) * 6]]);
  fillEll(ctx, '#ff7a5c', 0, 0, 38, 24); ctx.fillStyle = '#ffe26b'; ctx.fillRect(-8, -23, 9, 46);
  circle(ctx, '#ffffff', 19, -5, 9); circle(ctx, '#1f2a3a', 21, -5, 4);
  ctx.save(); ctx.translate(-2, -30); ctx.scale(Math.cos(t * 9), 1); ctx.strokeStyle = '#c9d5de'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -6); ctx.stroke(); ctx.beginPath(); ctx.arc(-10, -13, 9, 0, TAU); ctx.moveTo(19, -13); ctx.arc(10, -13, 9, 0, TAU); ctx.stroke(); ctx.restore();
  ctx.restore();
}

/** Pictures for the route cards. */
export function drawRouteCard(ctx, id, x, y, w) {
  const deep = id === 'deep', g = ctx.createLinearGradient(0, y - 130, 0, y + 130);
  g.addColorStop(0, deep ? '#2f5aa8' : '#7fe3f0'); g.addColorStop(1, deep ? '#141a4a' : '#2f9fc4');
  ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - 130, w, 260);
  ctx.fillStyle = deep ? '#3b4468' : '#5c6b82'; ctx.beginPath(); ctx.moveTo(x - 120, y + 132); ctx.quadraticCurveTo(x - 90, y - 80, x + 20, y - 86); ctx.quadraticCurveTo(x + 130, y - 70, x + 150, y + 132); ctx.fill();
  circle(ctx, deep ? '#b48cff' : '#ffe9a8', x + 14, y + 50, 62); circle(ctx, deep ? '#5b3f9a' : '#e0a94f', x + 14, y + 62, 40);
  for (let i = 0; i < (deep ? 2 : 1); i++) { ctx.fillStyle = '#6f8ba3'; const fx = x - w * 0.3 + i * w * 0.56, fy = y - 88 + i * 18; poly(ctx, [[fx - 34, fy + 30], [fx + 4, fy - 24], [fx + 20, fy + 30]]); }
}

/** A sea turtle facing right, about 230 wide at scale 1. */
export function drawTurtle(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const f = Math.sin(t * 9) * 0.4;
  fillEll(ctx, '#4f9e5b', -62, 32, 34, 14, 0.7 - f * 0.6);
  fillEll(ctx, '#6cc077', 104, -4, 32, 25);
  eye(ctx, 114, -10, 9, 0);
  ctx.strokeStyle = '#2f6f3c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(114, 2, 10, 0.4, 1.7); ctx.stroke();
  ctx.fillStyle = '#8a6234';
  ctx.beginPath(); ctx.moveTo(-94, 20); ctx.quadraticCurveTo(-70, -62, 6, -62); ctx.quadraticCurveTo(76, -58, 90, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b98a4e';
  for (const [px, py, r] of [[-46, -14, 19], [0, -28, 22], [46, -12, 19]]) { ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(px + Math.cos(i * TAU / 6) * r, py + Math.sin(i * TAU / 6) * r); ctx.closePath(); ctx.fill(); }
  fillEll(ctx, '#e7d9a4', -2, 22, 90, 13);
  fillEll(ctx, '#6cc077', 44, 40, 48, 15, 1 + f);
  ctx.restore();
}

/** Sky above the surface for the sea leap (drawn above y = 0). */
export function drawSky(ctx, W, scroll, t) {
  const g = ctx.createLinearGradient(0, -WORLD_H, 0, 0);
  g.addColorStop(0, '#4fb4f0'); g.addColorStop(1, '#d9f5ff');
  ctx.fillStyle = g;
  ctx.fillRect(-2, -WORLD_H, W + 4, WORLD_H + 2);
  circle(ctx, '#fff3b0', W * 0.8, -640, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = Math.floor((scroll * 0.12 - 300) / 520); i * 520 - scroll * 0.12 < W + 300; i++) {
    const x = i * 520 - scroll * 0.12, y = -500 - hash(i) * 190;
    for (const [dx, dy, r] of [[-60, 6, 34], [-14, -14, 48], [44, 4, 36]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, TAU); ctx.fill(); }
  }
}

/** The rolling surface line, drawn over the top of the water. */
export function drawSurface(ctx, W, scroll, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.moveTo(-5, 12);
  for (let x = -5; x <= W + 25; x += 25) ctx.lineTo(x, Math.sin((x + scroll) * 0.012 + t * 2) * 9 - 5);
  for (let x = W + 25; x >= -5; x -= 25) ctx.lineTo(x, Math.sin((x + scroll) * 0.012 + t * 2) * 9 + 6);
  ctx.closePath(); ctx.fill();
}

/** A little fishing boat floating at y = 0. */
export function drawBoat(ctx, x, t) {
  ctx.save();
  ctx.translate(x, Math.sin(t * 2) * 6);
  ctx.rotate(Math.sin(t * 1.6) * 0.03);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-10, -50); ctx.lineTo(-10, -215); ctx.stroke();
  ctx.fillStyle = '#ffffff'; poly(ctx, [[2, -210], [2, -72], [112, -72]]);
  ctx.fillStyle = '#ff6b6b'; poly(ctx, [[-22, -200], [-22, -72], [-88, -72]]);
  ctx.fillStyle = '#d8503f'; poly(ctx, [[-172, -56], [172, -56], [118, 34], [-128, 34]]);
  ctx.fillStyle = '#fff3e0'; ctx.fillRect(-168, -56, 336, 14);
  // a surprised fisherman
  circle(ctx, '#ffd2a8', 124, -92, 23); fillEll(ctx, '#ffc83d', 124, -108, 32, 9); fillEll(ctx, '#ffc83d', 124, -114, 19, 13);
  circle(ctx, '#1f2a3a', 116, -92, 3.5); circle(ctx, '#1f2a3a', 132, -92, 3.5); circle(ctx, '#7a2e3e', 124, -81, 5);
  ctx.restore();
}

/** The safe cave; x is its mouth. Draw the back half, then the fish, then the front half. */
export function drawCave(ctx, x, W, t, front, name = 'Safe cave') {
  ctx.save();
  if (!front) {
    ctx.fillStyle = '#5c6b82';
    ctx.beginPath(); ctx.moveTo(x - 90, WORLD_H); ctx.quadraticCurveTo(x - 60, 130, x + 250, 90); ctx.lineTo(W + 700, 20); ctx.lineTo(W + 700, WORLD_H); ctx.fill();
    const g = ctx.createRadialGradient(x + 240, 510, 30, x + 240, 510, 330);
    g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#3b3550');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x + 240, 510, 250, 235, 0, 0, TAU); ctx.fill();
    // cosy inside: a lamp and a welcome sign
    circle(ctx, '#fff6cf', x + 300, 370, 18 + Math.sin(t * 4) * 2);
    ctx.fillStyle = '#a9743f'; ctx.fillRect(x + 90, 185, 300, 70);
    ctx.fillStyle = '#fff6e0'; ctx.font = '900 44px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(name, x + 240, 235);
  } else {
    ctx.fillStyle = '#4a586e';
    ctx.beginPath(); ctx.moveTo(x + 330, WORLD_H); ctx.quadraticCurveTo(x + 330, 640, x + 440, 510); ctx.quadraticCurveTo(x + 500, 330, x + 460, 140); ctx.lineTo(W + 700, 60); ctx.lineTo(W + 700, WORLD_H); ctx.fill();
    ctx.fillStyle = '#6f7f97'; ctx.beginPath(); ctx.ellipse(x + 120, 800, 260, 60, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
