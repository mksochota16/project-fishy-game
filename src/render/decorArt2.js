/**
 * Decorations added in 2.0: themed sets (arctic, volcanic, sunken city,
 * candy reef), a few extras, and contest trophies. Same conventions as
 * decorArt.js: origin at the base centre, growing upward.
 */
import { TAU, smoothClosed } from '../core/util.js';
import { makeRng } from '../core/rng.js';

const circle = (ctx, c, x, y, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const poly = (ctx, c, pts) => {
  ctx.fillStyle = c; ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fill();
};
const mound = (ctx, c, w, h = 9, x = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, 2, w, h, 0, Math.PI, TAU); ctx.fill(); };

// ---------- arctic ----------

function snowRock(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const W = rng.range(84, 100), H = rng.range(42, 52);
  const pts = [[-W / 2, 0], [-W * 0.46, -H * 0.5], [-W * 0.25, -H * 0.95], [W * 0.05, -H], [W * 0.32, -H * 0.82], [W / 2, -H * 0.35], [W * 0.48, 0]];
  ctx.beginPath(); smoothClosed(ctx, pts); ctx.fillStyle = '#7f93ad'; ctx.fill();
  ctx.save(); ctx.beginPath(); smoothClosed(ctx, pts); ctx.clip();
  ctx.fillStyle = '#687c97'; ctx.beginPath(); ctx.ellipse(W * 0.2, -H * 0.1, W * 0.5, H * 0.45, 0, 0, TAU); ctx.fill();
  // snow cap
  ctx.fillStyle = '#f4fbff';
  ctx.beginPath();
  ctx.moveTo(-W * 0.6, -H * 0.55);
  for (let i = 0; i <= 8; i++) { const x = -W * 0.6 + (i / 8) * W * 1.2; ctx.lineTo(x, -H * (0.62 + (i % 2 ? -0.08 : 0.04))); }
  ctx.lineTo(W * 0.6, -H * 1.2); ctx.lineTo(-W * 0.6, -H * 1.2); ctx.closePath(); ctx.fill();
  ctx.restore();
  circle(ctx, 'rgba(255,255,255,0.7)', -W * 0.18, -H * 0.86, 5);
}

function iceCrystals(ctx, t, seed = 1) {
  const glow = 0.5 + 0.5 * Math.sin(t * 1.4 + seed);
  const shards = [[-26, 70, -0.25, 15], [0, 98, 0.02, 19], [24, 62, 0.3, 14], [-44, 40, -0.5, 11], [42, 36, 0.55, 10]];
  for (const [x, h, a, w] of shards) {
    ctx.save(); ctx.translate(x, 0); ctx.rotate(a);
    poly(ctx, '#9fd8f2', [[-w / 2, 0], [-w / 2, -h * 0.78], [0, -h], [w / 2, -h * 0.78], [w / 2, 0]]);
    poly(ctx, '#d8f4ff', [[-w / 2, 0], [-w / 2, -h * 0.78], [0, -h], [0, 0]]);
    poly(ctx, `rgba(255,255,255,${0.35 + glow * 0.4})`, [[-w * 0.3, -h * 0.2], [-w * 0.3, -h * 0.7], [-w * 0.1, -h * 0.8], [-w * 0.1, -h * 0.25]]);
    ctx.restore();
  }
  mound(ctx, '#e8f6fc', 56, 8);
}

function iceArch(ctx, t, seed = 1) {
  ctx.fillStyle = '#a9dcf1';
  ctx.beginPath();
  ctx.moveTo(-95, 0); ctx.lineTo(-90, -70); ctx.quadraticCurveTo(-70, -128, 0, -132); ctx.quadraticCurveTo(70, -128, 92, -70);
  ctx.lineTo(96, 0); ctx.lineTo(52, 0); ctx.lineTo(50, -50); ctx.quadraticCurveTo(0, -94, -50, -50); ctx.lineTo(-54, 0); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d6f2fd';
  ctx.beginPath();
  ctx.moveTo(-90, -70); ctx.quadraticCurveTo(-70, -128, 0, -132); ctx.quadraticCurveTo(-40, -118, -62, -82); ctx.lineTo(-70, 0); ctx.lineTo(-95, 0); ctx.closePath();
  ctx.fill();
  // icicles
  ctx.fillStyle = '#c6ecfb';
  for (const [x, l] of [[-34, 14], [-12, 20], [10, 16], [30, 12]]) {
    const y = -88 + Math.abs(x) * 0.5;
    poly(ctx, '#c6ecfb', [[x - 5, y], [x + 5, y], [x, y + l]]);
  }
  // snow top
  ctx.fillStyle = '#f7fcff';
  ctx.beginPath(); ctx.ellipse(0, -126, 64, 9, 0, 0, TAU); ctx.fill();
  mound(ctx, '#e8f6fc', 40, 8, -75); mound(ctx, '#e8f6fc', 40, 8, 75);
}

// ---------- volcanic ----------

function lavaRocks(ctx, t, seed = 1) {
  const glow = 0.55 + 0.45 * Math.sin(t * 1.8 + seed * 1.3);
  const rocks = [[-30, 34, 22], [6, 44, 28], [38, 26, 18]];
  for (const [x, w, h] of rocks) {
    ctx.fillStyle = '#3f3340';
    ctx.beginPath(); ctx.moveTo(x - w / 2, 0); ctx.lineTo(x - w * 0.4, -h * 0.8); ctx.lineTo(x - w * 0.05, -h * 1.1); ctx.lineTo(x + w * 0.4, -h * 0.85); ctx.lineTo(x + w / 2, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,${110 + glow * 60},40,${0.6 + glow * 0.4})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - w * 0.3, -h * 0.15); ctx.lineTo(x - w * 0.05, -h * 0.5); ctx.lineTo(x + w * 0.1, -h * 0.35); ctx.lineTo(x + w * 0.25, -h * 0.8); ctx.stroke();
  }
  ctx.fillStyle = `rgba(255,150,60,${glow * 0.5})`;
  ctx.beginPath(); ctx.ellipse(4, 0, 56, 6, 0, 0, TAU); ctx.fill();
}

function vent(ctx, t, seed = 1) {
  ctx.fillStyle = '#4b3f4f';
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-20, -60); ctx.lineTo(-16, -100); ctx.lineTo(-12, -118); ctx.lineTo(12, -118); ctx.lineTo(16, -96); ctx.lineTo(22, -56); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f5163';
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-20, -60); ctx.lineTo(-16, -100); ctx.lineTo(-12, -118); ctx.lineTo(-2, -118); ctx.lineTo(-6, -60); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
  // knobbly growths
  for (const [x, y, r] of [[22, -40, 9], [-24, -30, 8], [18, -80, 7], [-16, -76, 6]]) circle(ctx, '#56495b', x, y, r);
  // glowing mouth and warm shimmer
  const g = 0.6 + 0.4 * Math.sin(t * 3 + seed);
  ctx.fillStyle = `rgba(255,${130 + g * 60},60,${0.7 + 0.3 * g})`;
  ctx.beginPath(); ctx.ellipse(0, -118, 12, 4, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3 + seed * 0.1) % 1;
    ctx.fillStyle = `rgba(255,220,200,${(1 - k) * 0.35})`;
    ctx.beginPath(); ctx.ellipse(Math.sin(k * 6 + i) * 6, -122 - k * 70, 8 + k * 16, 6 + k * 10, 0, 0, TAU); ctx.fill();
  }
}

function basaltColumns(ctx, t, seed = 1) {
  const cols = [[-42, 22, 70], [-20, 24, 104], [4, 22, 86], [26, 24, 120], [48, 20, 60]];
  for (const [x, w, h] of cols) {
    poly(ctx, '#4a4658', [[x - w / 2, 0], [x - w / 2, -h], [x - w * 0.2, -h - 6], [x + w / 2, -h - 2], [x + w / 2, 0]]);
    poly(ctx, '#5d596d', [[x - w / 2, 0], [x - w / 2, -h], [x - w * 0.2, -h - 6], [x - w * 0.1, -h + 4], [x - w * 0.1, 0]]);
    poly(ctx, '#77728a', [[x - w / 2, -h], [x - w * 0.2, -h - 6], [x + w / 2, -h - 2], [x + w * 0.1, -h + 3]]);
  }
  ctx.fillStyle = '#6ab45a';
  for (const [x, y] of [[-20, -104], [26, -120]]) { ctx.beginPath(); ctx.ellipse(x, y, 9, 3, 0, 0, TAU); ctx.fill(); }
}

// ---------- sunken city ----------

function brokenColumn(ctx, t, seed = 1) {
  ctx.fillStyle = '#d9d2c3';
  ctx.fillRect(-26, -12, 52, 12);
  ctx.fillRect(-20, -112, 40, 100);
  ctx.fillStyle = '#c4bba8';
  for (const x of [-12, 0, 12]) ctx.fillRect(x - 2, -108, 4, 96);
  // broken top
  poly(ctx, '#d9d2c3', [[-20, -112], [-10, -122], [0, -114], [8, -128], [20, -116], [20, -112]]);
  // fallen piece
  ctx.save(); ctx.translate(48, -12); ctx.rotate(1.35);
  ctx.fillStyle = '#d0c8b8'; ctx.fillRect(-12, -18, 24, 36);
  ctx.fillStyle = '#bdb4a2'; ctx.fillRect(-4, -18, 4, 36);
  ctx.restore();
  ctx.fillStyle = '#6ab45a';
  for (const [x, y, r] of [[-18, -60, 7], [16, -30, 6], [-10, -96, 5]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.fill(); }
}

function statueHead(ctx, t, seed = 1) {
  ctx.save(); ctx.rotate(-0.12);
  ctx.fillStyle = '#b8c3b4';
  ctx.beginPath(); ctx.ellipse(0, -60, 44, 58, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9fab9b';
  ctx.beginPath(); ctx.ellipse(16, -54, 26, 50, 0, 0, TAU); ctx.fill();
  // brows, eyes, nose, mouth
  ctx.strokeStyle = '#7c8879'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-26, -78); ctx.quadraticCurveTo(-14, -86, -4, -78); ctx.moveTo(8, -78); ctx.quadraticCurveTo(20, -86, 30, -78); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, -66); ctx.quadraticCurveTo(-14, -60, -6, -66); ctx.moveTo(10, -66); ctx.quadraticCurveTo(20, -60, 28, -66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -64); ctx.lineTo(-2, -42); ctx.lineTo(6, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -26); ctx.quadraticCurveTo(2, -22, 14, -26); ctx.stroke();
  // curls of hair
  for (let i = 0; i < 7; i++) circle(ctx, '#a9b5a5', -36 + i * 12, -112 + Math.abs(i - 3) * 5, 10);
  // moss and a crack
  ctx.fillStyle = '#6ab45a';
  ctx.beginPath(); ctx.ellipse(-30, -104, 14, 6, -0.3, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#7c8879'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(30, -100); ctx.lineTo(22, -86); ctx.lineTo(28, -76); ctx.stroke();
  ctx.restore();
  mound(ctx, '#e8c486', 52, 10);
}

function ruinArch(ctx, t, seed = 1) {
  ctx.fillStyle = '#d4ccbb';
  ctx.fillRect(-90, -100, 30, 100);
  ctx.fillRect(60, -64, 30, 64);
  ctx.beginPath(); ctx.moveTo(-96, -100); ctx.lineTo(-30, -100); ctx.lineTo(-30, -118); ctx.lineTo(-96, -118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0b7a4';
  ctx.fillRect(-84, -96, 4, 96); ctx.fillRect(-70, -96, 4, 96); ctx.fillRect(66, -60, 4, 60); ctx.fillRect(80, -60, 4, 60);
  // the arch's broken stones
  for (const [x, y, a] of [[-46, -127, -0.08], [-64, -145, 0.12], [40, -12, 0.9], [14, -8, -0.2]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#d4ccbb'; ctx.fillRect(-14, -9, 28, 18);
    ctx.fillStyle = '#c0b7a4'; ctx.fillRect(-14, 5, 28, 4);
    ctx.restore();
  }
  ctx.fillStyle = '#6ab45a';
  for (const [x, y] of [[-75, -118], [75, -64], [-64, -155]]) { ctx.beginPath(); ctx.ellipse(x, y, 12, 4, 0, 0, TAU); ctx.fill(); }
}

function amphora(ctx, t, seed = 1) {
  ctx.save(); ctx.rotate(seed % 2 ? 0.08 : -0.1);
  ctx.fillStyle = '#c8754a';
  ctx.beginPath();
  ctx.moveTo(-10, -76); ctx.lineTo(10, -76); ctx.lineTo(9, -66);
  ctx.quadraticCurveTo(34, -54, 28, -26); ctx.quadraticCurveTo(22, -6, 6, 0); ctx.lineTo(-6, 0);
  ctx.quadraticCurveTo(-22, -6, -28, -26); ctx.quadraticCurveTo(-34, -54, -9, -66); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c8754a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-9, -70); ctx.quadraticCurveTo(-26, -72, -20, -54); ctx.moveTo(9, -70); ctx.quadraticCurveTo(26, -72, 20, -54); ctx.stroke();
  ctx.fillStyle = '#a95c37';
  ctx.beginPath(); ctx.ellipse(10, -32, 12, 26, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3d2a22';
  ctx.fillRect(-24, -44, 48, 5); ctx.fillRect(-25, -30, 50, 3);
  ctx.fillStyle = '#f0b48a';
  ctx.beginPath(); ctx.ellipse(-14, -50, 4, 10, 0.3, 0, TAU); ctx.fill();
  ctx.restore();
  mound(ctx, '#e8c486', 30, 7);
}

// ---------- candy reef ----------

function candyCoral(ctx, t, seed = 1) {
  const cols = ['#ff7eb6', '#ffd166', '#7bdff2'];
  const branches = [[-28, -0.5, 60], [-8, -0.15, 86], [14, 0.2, 74], [32, 0.55, 54]];
  branches.forEach(([x, a, l], i) => {
    ctx.save(); ctx.translate(x * 0.3, 0); ctx.rotate(a);
    ctx.strokeStyle = cols[i % 3]; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -l); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    for (let y = -8; y > -l; y -= 14) { ctx.beginPath(); ctx.moveTo(-5, y); ctx.lineTo(5, y - 6); ctx.stroke(); }
    circle(ctx, '#fff4fa', 0, -l, 8);
    circle(ctx, cols[(i + 1) % 3], 0, -l, 5);
    ctx.restore();
  });
}

function lollipopKelp(ctx, t, seed = 1) {
  const items = [[-24, 120, '#ff6f91', '#ffe0ea'], [6, 170, '#7bdff2', '#e3fbff'], [30, 96, '#b388ff', '#f1e8ff']];
  items.forEach(([x, h, c, c2], i) => {
    const sway = Math.sin(t * 1.1 + seed + i) * 10;
    ctx.strokeStyle = '#fff6ee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + sway * 0.3, -h * 0.5, x + sway, -h); ctx.stroke();
    const cx = x + sway, cy = -h - 16;
    circle(ctx, c, cx, cy, 20);
    ctx.strokeStyle = c2; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let k = 0; k < 40; k++) { const a = k * 0.42 + t * 0.6, r = k * 0.45; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  });
}

function gumdrops(ctx, t, seed = 1) {
  const drops = [[-30, 22, '#ff6f91'], [-2, 28, '#ffd166'], [26, 20, '#7ed957'], [10, 16, '#b388ff'], [-18, 14, '#7bdff2']];
  for (const [x, r, c] of drops) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x - r, 0); ctx.quadraticCurveTo(x - r, -r * 1.5, x, -r * 1.5); ctx.quadraticCurveTo(x + r, -r * 1.5, x + r, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let k = 0; k < 4; k++) circle(ctx, 'rgba(255,255,255,0.6)', x - r * 0.5 + k * r * 0.3, -r * (0.5 + (k % 2) * 0.4), 1.6);
    ctx.beginPath(); ctx.ellipse(x - r * 0.35, -r * 1.05, r * 0.18, r * 0.3, -0.4, 0, TAU); ctx.fill();
  }
}

function candyCane(ctx, t, seed = 1) {
  ctx.save(); ctx.rotate(0.12);
  ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -110); ctx.arc(-22, -110, 22, 0, Math.PI, true); ctx.lineTo(-44, -96); };
  ctx.strokeStyle = '#fff6f4'; ctx.lineWidth = 16; path(); ctx.stroke();
  ctx.strokeStyle = '#ff4f6d'; ctx.lineWidth = 16; ctx.setLineDash([10, 12]); ctx.lineDashOffset = 0; path(); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-4, -106); ctx.stroke();
  ctx.restore();
  mound(ctx, '#ffe0ea', 26, 7);
}

// ---------- extras ----------

function seaGlass(ctx, t, seed = 1) {
  const bits = [[-26, -6, 10, 7, '#7ed6c3', 0.3], [-8, -8, 12, 8, '#9fc7f5', -0.2], [12, -6, 9, 6, '#c6e88d', 0.5], [28, -5, 8, 5, '#f4b6c2', 0], [2, -16, 9, 6, '#b7e4f7', 0.2], [-16, -17, 8, 5, '#d9c7f2', -0.4]];
  for (const [x, y, rx, ry, c, a] of bits) {
    ctx.fillStyle = c; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    circle(ctx, 'rgba(255,255,255,0.7)', x - rx * 0.35, y - ry * 0.3, 2);
  }
}

function mossBall(ctx, t, seed = 1) {
  for (const [x, r] of [[-22, 18], [10, 24], [34, 14]]) {
    circle(ctx, '#3f8a3a', x, -r, r);
    ctx.fillStyle = '#58a84a';
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + x; circle(ctx, '#5fb24f', x + Math.cos(a) * r * 0.55, -r + Math.sin(a) * r * 0.55, r * 0.28); }
    circle(ctx, 'rgba(255,255,255,0.18)', x - r * 0.35, -r * 1.4, r * 0.3);
  }
}

function lighthouse(ctx, t, seed = 1) {
  // rocky base
  poly(ctx, '#8a7fa8', [[-50, 0], [-40, -22], [-14, -30], [18, -28], [44, -18], [52, 0]]);
  // tower with stripes
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-15, -140); ctx.lineTo(15, -140); ctx.lineTo(22, -26); ctx.closePath();
  ctx.fillStyle = '#fbf6ee'; ctx.fill(); ctx.clip();
  ctx.fillStyle = '#e8504f';
  for (const y of [-50, -94]) ctx.fillRect(-30, y, 60, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(4, -150, 30, 130);
  ctx.restore();
  // lamp room
  ctx.fillStyle = '#3d5568'; ctx.fillRect(-20, -146, 40, 7);
  const on = 0.55 + 0.45 * Math.sin(t * 2 + seed);
  ctx.fillStyle = `rgba(255,236,150,${0.7 + on * 0.3})`; ctx.fillRect(-13, -166, 26, 20);
  ctx.strokeStyle = '#3d5568'; ctx.lineWidth = 3; ctx.strokeRect(-13, -166, 26, 20);
  poly(ctx, '#e8504f', [[-18, -166], [0, -182], [18, -166]]);
  // a little turning beam
  const a = Math.sin(t * 0.9 + seed) * 0.6;
  ctx.save(); ctx.translate(0, -156); ctx.rotate(a);
  const g = ctx.createLinearGradient(0, 0, 120, 0);
  g.addColorStop(0, `rgba(255,240,170,${0.35 * on})`); g.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(120, -24); ctx.lineTo(120, 24); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- trophies (contest prizes) ----------

const TROPHY = {
  bronze: ['#c9834a', '#e7a774', '#a3612f'],
  silver: ['#b9c3cf', '#e5ebf2', '#8f9aa8'],
  gold: ['#f2b70a', '#ffe680', '#c99300'],
  champion: ['#b06cf0', '#e8c8ff', '#7d3cc0'],
};

const trophy = (kind) => (ctx, t, seed = 1) => {
  const [c, hi, dk] = TROPHY[kind];
  ctx.fillStyle = '#6d5a8c'; ctx.fillRect(-26, -16, 52, 16);
  ctx.fillStyle = '#85709f'; ctx.fillRect(-20, -26, 40, 10);
  ctx.fillStyle = dk; ctx.fillRect(-5, -50, 10, 24);
  // cup
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(-28, -96); ctx.lineTo(28, -96); ctx.quadraticCurveTo(26, -56, 0, -50); ctx.quadraticCurveTo(-26, -56, -28, -96); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-30, -80, 12, Math.PI * 0.4, Math.PI * 1.6); ctx.moveTo(30, -92); ctx.arc(30, -80, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
  ctx.fillStyle = hi; ctx.beginPath(); ctx.ellipse(-12, -82, 5, 12, 0.2, 0, TAU); ctx.fill();
  // little fish emblem
  ctx.fillStyle = dk;
  ctx.beginPath(); ctx.ellipse(4, -76, 9, 6, 0, 0, TAU); ctx.fill();
  poly(ctx, dk, [[-4, -76], [-11, -81], [-11, -71]]);
  if (kind === 'champion') {
    poly(ctx, '#ffd23f', [[-16, -98], [-10, -112], [-4, -100], [0, -116], [4, -100], [10, -112], [16, -98]]);
  }
  // glint
  const k = (t * 0.35 + seed * 0.2) % 1;
  if (k < 0.3) {
    const s = Math.sin((k / 0.3) * Math.PI);
    ctx.fillStyle = `rgba(255,255,255,${s * 0.9})`;
    ctx.save(); ctx.translate(16, -88); ctx.rotate(k * 3);
    poly(ctx, `rgba(255,255,255,${s * 0.9})`, [[0, -8], [2, -2], [8, 0], [2, 2], [0, 8], [-2, 2], [-8, 0], [-2, -2]]);
    ctx.restore();
  }
};

export const DECOR_ART2 = {
  snowRock:      { draw: snowRock, sway: false, w: 110, h: 64 },
  iceCrystals:   { draw: iceCrystals, sway: true, w: 120, h: 110 },
  iceArch:       { draw: iceArch, sway: false, w: 200, h: 145 },
  lavaRocks:     { draw: lavaRocks, sway: true, w: 120, h: 56 },
  vent:          { draw: vent, sway: true, w: 90, h: 200, bubbles: true },
  basaltColumns: { draw: basaltColumns, sway: false, w: 130, h: 135 },
  column:        { draw: brokenColumn, sway: false, w: 130, h: 135 },
  statueHead:    { draw: statueHead, sway: false, w: 120, h: 135 },
  ruinArch:      { draw: ruinArch, sway: false, w: 200, h: 160 },
  amphora:       { draw: amphora, sway: false, w: 80, h: 84 },
  candyCoral:    { draw: candyCoral, sway: false, w: 110, h: 100 },
  lollipopKelp:  { draw: lollipopKelp, sway: true, w: 110, h: 215 },
  gumdrops:      { draw: gumdrops, sway: false, w: 110, h: 46 },
  candyCane:     { draw: candyCane, sway: false, w: 90, h: 140 },
  seaGlass:      { draw: seaGlass, sway: false, w: 80, h: 30 },
  mossBall:      { draw: mossBall, sway: false, w: 100, h: 52 },
  lighthouse:    { draw: lighthouse, sway: true, w: 120, h: 190 },
  trophyBronze:  { draw: trophy('bronze'), sway: true, w: 90, h: 120 },
  trophySilver:  { draw: trophy('silver'), sway: true, w: 90, h: 120 },
  trophyGold:    { draw: trophy('gold'), sway: true, w: 90, h: 120 },
  trophyChampion:{ draw: trophy('champion'), sway: true, w: 90, h: 125 },
};
