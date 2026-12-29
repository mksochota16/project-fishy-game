/** Artwork for Swim tower above the sea floor: harbour, sky and space platforms, boosters and troublemakers. */
import { TAU, clamp, mixHex } from '../core/util.js';
import { WORLD_H } from './background.js';
import { circle, fillEll, eye } from './fishKit.js';
import { drawPlatform } from './minigameArt.js';

const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const smile = (ctx, x, y, r, color = '#1f2a3a') => { ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, 0.3, Math.PI - 0.3); ctx.stroke(); };

/** p.y is the top surface the fish lands on; w is the width. */
const PLATFORM = {
  plank(ctx, w) {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-w / 2 + 20, 0, 14, 60); ctx.fillRect(w / 2 - 34, 0, 14, 60);
    ctx.fillStyle = '#b98250'; ctx.fillRect(-w / 2, 0, w, 22);
    ctx.fillStyle = '#96683c'; for (let x = -w / 2 + 40; x < w / 2 - 6; x += 44) ctx.fillRect(x, 0, 4, 22);
  },
  boat(ctx, w) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-w * 0.18, -2, w * 0.36, 30);
    ctx.fillStyle = '#4fb3e8'; ctx.fillRect(-w * 0.12, 6, w * 0.08, 14); ctx.fillRect(w * 0.04, 6, w * 0.08, 14);
    ctx.fillStyle = '#d8503f'; ctx.beginPath(); ctx.moveTo(-w / 2, 22); ctx.lineTo(w / 2, 22); ctx.lineTo(w * 0.36, 74); ctx.lineTo(-w * 0.38, 74); ctx.fill();
    ctx.fillStyle = '#fff3e0'; ctx.fillRect(-w / 2, 20, w, 9);
  },
  ball(ctx, w, t, p) {
    const r = w * 0.42, sq = p.squash || 0;
    ctx.translate(0, r); ctx.scale(1 + sq * 0.2, 1 - sq * 0.3);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ff6b6b', '#ffffff', '#ffd34d', '#ffffff', '#4fb3e8', '#ffffff'][i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * TAU / 6 + 0.3, (i + 1) * TAU / 6 + 0.3); ctx.fill(); }
    circle(ctx, '#ffffff', 0, 0, r * 0.2);
  },
  crate(ctx, w) {
    ctx.fillStyle = '#8a5a30'; ctx.fillRect(-w / 2, 0, w, 46);
    ctx.fillStyle = '#c99a5e'; for (let i = 0; i < 3; i++) ctx.fillRect(-w / 2 + 5, 5 + i * 13, w - 10, 9);
    ctx.strokeStyle = '#5d3a1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(4, 22); ctx.lineTo(-8, 46); ctx.stroke();
  },
  gull(ctx, w, t, p) {
    const f = Math.sin(t * 7 + p.x) * 16;
    if (p.vx < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#c9d5de';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, 12); ctx.quadraticCurveTo(s * w * 0.3, -18 - f, s * w * 0.55, 4 - f); ctx.quadraticCurveTo(s * w * 0.3, 10, s * 14, 26); ctx.fill(); }
    fillEll(ctx, '#ffffff', 0, 18, 46, 20); circle(ctx, '#ffffff', 44, 6, 17); eye(ctx, 49, 3, 6, 0);
    ctx.fillStyle = '#ffa63d'; ctx.beginPath(); ctx.moveTo(58, 3); ctx.lineTo(80, 9); ctx.lineTo(58, 14); ctx.fill();
  },
  cloud(ctx, w) {
    ctx.fillStyle = '#dcecf8'; for (const [k, r] of [[-0.34, 26], [-0.1, 32], [0.16, 30], [0.36, 24]]) { ctx.beginPath(); ctx.arc(w * k, 30, r, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; for (const [k, r] of [[-0.32, 26], [-0.08, 30], [0.16, 28], [0.34, 24]]) { ctx.beginPath(); ctx.arc(w * k, 22, r, 0, TAU); ctx.fill(); }
    ctx.fillRect(-w * 0.34, 18, w * 0.68, 26);
  },
  wisp(ctx, w) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.setLineDash([34, 22]);
    ctx.beginPath(); ctx.moveTo(-w / 2 + 8, 8); ctx.lineTo(w / 2 - 8, 8); ctx.stroke(); ctx.setLineDash([]);
  },
  balloon(ctx, w, t, p) {
    const sq = p.squash || 0;
    ctx.scale(1 + sq * 0.12, 1 - sq * 0.2);
    ctx.fillStyle = '#ff8a5c'; ctx.beginPath(); ctx.moveTo(-26, 120); ctx.quadraticCurveTo(-w * 0.62, 50, -w * 0.4, 16); ctx.quadraticCurveTo(0, -20, w * 0.4, 16); ctx.quadraticCurveTo(w * 0.62, 50, 26, 120); ctx.fill();
    ctx.fillStyle = '#ffe0a3'; ctx.beginPath(); ctx.moveTo(-10, 120); ctx.quadraticCurveTo(-w * 0.24, 40, -w * 0.12, 4); ctx.lineTo(w * 0.12, 4); ctx.quadraticCurveTo(w * 0.24, 40, 10, 120); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-22, 120); ctx.lineTo(-16, 146); ctx.moveTo(22, 120); ctx.lineTo(16, 146); ctx.stroke();
    ctx.fillStyle = '#a9743f'; ctx.fillRect(-20, 144, 40, 26);
  },
  moonrock(ctx, w) {
    ctx.fillStyle = '#8f93ab'; ctx.beginPath(); ctx.moveTo(-w / 2, 4); ctx.lineTo(w / 2, 4); ctx.quadraticCurveTo(w * 0.36, 58, 0, 64); ctx.quadraticCurveTo(-w * 0.38, 52, -w / 2, 4); ctx.fill();
    fillEll(ctx, '#c3c7da', 0, 6, w / 2, 11);
    fillEll(ctx, '#a3a7bf', -w * 0.2, 6, 20, 4); fillEll(ctx, '#a3a7bf', w * 0.18, 8, 14, 3); fillEll(ctx, '#777b94', 6, 36, 15, 9);
  },
  dust(ctx, w, t) {
    for (let i = 0; i < 9; i++) circle(ctx, i % 2 ? '#d9b8ff' : '#a98be0', -w / 2 + 12 + i * (w - 24) / 8, 10 + Math.sin(t * 2 + i) * 4, 12 + (i % 3) * 3);
  },
  satellite(ctx, w, t) {
    ctx.fillStyle = '#3a63c4'; ctx.fillRect(-w / 2, 6, w * 0.32, 38); ctx.fillRect(w * 0.18, 6, w * 0.32, 38);
    ctx.strokeStyle = '#9fc0ff'; ctx.lineWidth = 3; for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const x = s * (w * 0.18 + i * w * 0.08); ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 44); ctx.stroke(); }
    ctx.fillStyle = '#e8edf2'; ctx.fillRect(-w * 0.16, 0, w * 0.32, 52); circle(ctx, Math.sin(t * 6) > 0 ? '#ff5d5d' : '#7a2e3e', 0, 26, 8);
  },
  starling(ctx, w, t, p) {
    const r = w * 0.46, sq = p.squash || 0;
    ctx.translate(0, r * 0.9); ctx.scale(1 + sq * 0.2, 1 - sq * 0.3);
    ctx.fillStyle = '#ffe26b'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffe26b'; ctx.lineWidth = 16;
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = (i % 2 ? 0.52 : 0.9) * r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke();
    // asleep until you bounce on it
    if (sq > 0) { eye(ctx, -12, -4, 8, 0); eye(ctx, 14, -4, 8, 0); } else { smile(ctx, -12, -8, 7); smile(ctx, 14, -8, 7); }
    smile(ctx, 1, 8, 8);
  },
  crater(ctx, w) {
    ctx.fillStyle = '#c9c6b4'; ctx.beginPath(); ctx.moveTo(-w / 2, 6); ctx.lineTo(w / 2, 6); ctx.quadraticCurveTo(w * 0.4, 50, 0, 56); ctx.quadraticCurveTo(-w * 0.4, 50, -w / 2, 6); ctx.fill();
    fillEll(ctx, '#f1efe0', 0, 6, w / 2, 11); fillEll(ctx, '#d3cfbb', w * 0.2, 6, 24, 5); fillEll(ctx, '#d3cfbb', -w * 0.22, 8, 16, 4);
    // a little flag
    ctx.strokeStyle = '#9aa0b5'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w * 0.38, 4); ctx.lineTo(-w * 0.38, -44); ctx.stroke(); ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); ctx.moveTo(-w * 0.38, -44); ctx.lineTo(-w * 0.38 + 30, -34); ctx.lineTo(-w * 0.38, -24); ctx.fill();
  },
  lander(ctx, w, t, p) {
    const sq = p.squash || 0;
    ctx.strokeStyle = '#9fb0c4'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 22, 44 - sq * 14); ctx.lineTo(k * 54, 78); ctx.lineTo(k * 66, 78); ctx.stroke(); }
    ctx.scale(1, 1 - sq * 0.25); ctx.fillStyle = '#ffd87a'; ctx.beginPath(); ctx.moveTo(-w * 0.42, 6); ctx.lineTo(w * 0.42, 6); ctx.lineTo(w * 0.3, 54); ctx.lineTo(-w * 0.3, 54); ctx.fill();
    ctx.fillStyle = '#fff2c4'; ctx.fillRect(-w * 0.44, 0, w * 0.88, 10); circle(ctx, '#4fb3e8', 0, 30, 13); circle(ctx, '#d6f3ff', -4, 26, 5);
  },
  planet(ctx, w, t, p) {
    const c = ['#ff8fb0', '#7fd6c4', '#ffb45c', '#9b8cff'][Math.abs(Math.round(p.y / 37)) % 4], r = w * 0.3;
    circle(ctx, c, 0, r + 4, r); fillEll(ctx, 'rgba(255,255,255,0.28)', -r * 0.3, r * 0.6, r * 0.42, r * 0.2, -0.4); fillEll(ctx, 'rgba(30,10,60,0.16)', r * 0.1, r * 1.5, r * 0.7, r * 0.22);
    ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 11; ctx.beginPath(); ctx.ellipse(0, 8, w / 2, 11, 0, 0, TAU); ctx.stroke();
    eye(ctx, -r * 0.28, r + 2, 9, 0); eye(ctx, r * 0.32, r + 2, 9, 0); smile(ctx, 2, r + 14, 8);
  },
  sun(ctx, w, t, p) {
    const r = w * 0.36, sq = p.squash || 0;
    ctx.translate(0, r); ctx.scale(1 + sq * 0.2, 1 - sq * 0.3); ctx.save(); ctx.rotate(t * 0.6);
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24, q = i % 2 ? r * 0.95 : r * 1.35; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fill(); ctx.restore();
    circle(ctx, '#ffe26b', 0, 0, r); eye(ctx, -13, -4, 9, 0); eye(ctx, 15, -4, 9, 0); smile(ctx, 1, 8, 11);
  },
  comet(ctx, w, t) {
    for (let i = 0; i < 8; i++) { const k = i / 7; circle(ctx, `rgba(${150 + k * 90},${220 + k * 30},255,${0.25 + k * 0.7})`, -w / 2 + 14 + k * (w - 40), 11 + Math.sin(t * 4 + i) * 3, 7 + k * 11); }
  },
  alien(ctx, w, t, p) {
    if (p.vx < 0) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(190,240,255,0.55)'; ctx.beginPath(); ctx.arc(0, 26, 34, Math.PI, 0); ctx.fill();
    circle(ctx, '#8fe07a', 0, 20, 19); circle(ctx, '#ffffff', 4, 15, 9); circle(ctx, '#1f2a3a', 7, 16, 5); smile(ctx, 5, 26, 6);
    fillEll(ctx, '#8f7ae0', 0, 32, w / 2, 17); fillEll(ctx, '#c3b5ff', 0, 28, w * 0.42, 9); for (let i = 0; i < 5; i++) circle(ctx, (Math.floor(t * 5) + i) % 5 ? '#ffe26b' : '#ffffff', (i - 2) * w * 0.17, 36, 6);
    ctx.fillStyle = '#c3b5ff'; ctx.fillRect(-w * 0.4, 0, w * 0.8, 7);
  },
};

/** A flying saucer: `on` shows its beam lifting something below. */
export function drawUfo(ctx, x, y, s, t, on) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 5); ctx.scale(s, s);
  ctx.fillStyle = `rgba(170,255,200,${on ? 0.45 : 0.2})`; ctx.beginPath(); ctx.moveTo(-22, 12); ctx.lineTo(22, 12); ctx.lineTo(on ? 70 : 44, on ? 190 : 80); ctx.lineTo(on ? -70 : -44, on ? 190 : 80); ctx.fill();
  ctx.fillStyle = 'rgba(200,245,255,0.85)'; ctx.beginPath(); ctx.arc(0, -4, 27, Math.PI, 0); ctx.fill(); circle(ctx, '#8fe07a', 0, -10, 12); circle(ctx, '#1f2a3a', -4, -12, 3); circle(ctx, '#1f2a3a', 5, -12, 3);
  fillEll(ctx, '#7f8cff', 0, 4, 58, 16); fillEll(ctx, '#c9d0ff', 0, 0, 46, 9); for (let i = 0; i < 5; i++) circle(ctx, (Math.floor(t * 6) + i) % 2 ? '#ffe26b' : '#ff7aa8', (i - 2) * 21, 8, 5);
  ctx.restore();
}

export function drawAsteroid(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y + 16); ctx.rotate(a * 0.8);
  ctx.fillStyle = '#8a6f63'; ctx.beginPath(); for (let i = 0; i < 11; i++) { const q = i * TAU / 11, r = 56 + ((i * 7) % 5) * 5; ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } ctx.fill();
  circle(ctx, '#a78a7a', -10, -12, 36); circle(ctx, '#75594e', 20, 16, 13); circle(ctx, '#75594e', -28, 14, 9); circle(ctx, '#75594e', 10, -30, 8);
  ctx.restore();
}

export function drawBlackHole(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) { ctx.strokeStyle = ['#7a4be0', '#c77dff', '#ff8fd0'][i % 3]; ctx.globalAlpha = 0.75 - i * 0.09; ctx.lineWidth = 13 - i; const r = 56 + i * 17, a = -t * (2.4 - i * 0.2) + i * 1.3; ctx.beginPath(); ctx.arc(0, 0, r, a, a + 2.1); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r, a + 3.14, a + 5); ctx.stroke(); }
  ctx.globalAlpha = 1; circle(ctx, '#120624', 0, 0, 48); ctx.strokeStyle = '#ffe9ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 49, 0, TAU); ctx.stroke();
  ctx.restore();
}

export function drawGlider(ctx, x, y, s, face, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 3); ctx.scale(face * s, s);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(0, 46); ctx.lineTo(30, 4); ctx.stroke();
  ['#ff7a5c', '#ffd34d', '#4fb3e8', '#7bd567'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(-84 + i * 42, 10); ctx.quadraticCurveTo(-63 + i * 42, -4, -42 + i * 42, 10); ctx.fill(); });
  ctx.restore();
}

export function drawTowerPlatform(ctx, p, t) {
  const art = PLATFORM[p.kind];
  if (!art) { drawPlatform(ctx, p, t); return; }
  ctx.save();
  ctx.translate(p.x, p.y + (p.crumble || 0) * 60);
  ctx.globalAlpha = 1 - (p.crumble || 0) * 0.8;
  art(ctx, p.w, t, p);
  ctx.restore();
}

/** A spring shell sitting on a platform at (x, y). */
export function drawSpring(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#8fa3b5'; ctx.lineWidth = 6; ctx.beginPath();
  for (let i = 0; i <= 6; i++) ctx.lineTo(i % 2 ? 16 : -16, -i * 5); ctx.stroke();
  ctx.translate(0, -34 + Math.sin(t * 6) * 3);
  ctx.fillStyle = '#ff7aa8'; ctx.beginPath(); ctx.moveTo(-38, 4); ctx.quadraticCurveTo(-34, -30, 0, -34); ctx.quadraticCurveTo(34, -30, 38, 4); ctx.fill();
  ctx.strokeStyle = '#ffd0df'; ctx.lineWidth = 4; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(k * 8, 2); ctx.lineTo(k * 18, -24); ctx.stroke(); }
  ctx.restore();
}

export function drawRocket(ctx, x, y, s, t, fire) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (fire) for (let i = 0; i < 9; i++) { const p = (t * 3 + i / 9) % 1; ctx.fillStyle = `rgba(230,250,255,${1 - p})`; ctx.beginPath(); ctx.arc(Math.sin(i * 7) * 16, 52 + p * 130, 9 + p * 15, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#d8503f'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 20, 10); ctx.lineTo(k * 46, 50); ctx.lineTo(k * 18, 40); ctx.fill(); }
  ctx.fillStyle = '#f4f7fa'; ctx.beginPath(); ctx.moveTo(0, -66); ctx.quadraticCurveTo(34, -20, 22, 44); ctx.lineTo(-22, 44); ctx.quadraticCurveTo(-34, -20, 0, -66); ctx.fill();
  ctx.fillStyle = '#d8503f'; ctx.beginPath(); ctx.moveTo(0, -66); ctx.quadraticCurveTo(16, -44, 20, -28); ctx.lineTo(-20, -28); ctx.quadraticCurveTo(-16, -44, 0, -66); ctx.fill();
  circle(ctx, '#4fb3e8', 0, 0, 12); circle(ctx, '#c9ecff', -3, -3, 5);
  ctx.restore();
}

/** A friendly whale; its spout points up from (x, y). */
export function drawWhale(ctx, x, y, t, spout) {
  ctx.save(); ctx.translate(x, y);
  if (spout > 0) { ctx.fillStyle = 'rgba(225,248,255,0.85)'; for (let i = 0; i < 14; i++) { const p = (t * 1.6 + i / 14) % 1; ctx.beginPath(); ctx.arc(Math.sin(i * 5) * (12 + p * 46), -10 - p * 330 * spout, 24 - p * 10, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = '#4a78b8';
  ctx.beginPath(); ctx.moveTo(-130, 60); ctx.quadraticCurveTo(-190, 30, -204, -14); ctx.quadraticCurveTo(-176, 0, -164, 12); ctx.quadraticCurveTo(-160, -14, -140, -24); ctx.quadraticCurveTo(-130, 30, -96, 40); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-150, 60); ctx.quadraticCurveTo(-60, -4, 60, 0); ctx.quadraticCurveTo(168, 6, 166, 76); ctx.quadraticCurveTo(150, 142, 20, 138); ctx.quadraticCurveTo(-100, 130, -150, 60); ctx.fill();
  ctx.fillStyle = '#dcebf7'; ctx.beginPath(); ctx.moveTo(-60, 116); ctx.quadraticCurveTo(60, 104, 164, 84); ctx.quadraticCurveTo(140, 144, 20, 138); ctx.quadraticCurveTo(-30, 134, -60, 116); ctx.fill();
  eye(ctx, 112, 54, 11, (t % 4) > 3.8 ? 1 : 0); smile(ctx, 130, 78, 13, '#2c4c7a'); fillEll(ctx, '#3f6aa6', 12, 104, 44, 15, 0.5);
  ctx.restore();
}

export function drawCrab(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y - 24);
  const s = Math.sin(t * 8) * 5;
  ctx.strokeStyle = '#c23f3f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const k of [-1, 1]) { for (const i of [0, 1]) { ctx.beginPath(); ctx.moveTo(k * 20, 6); ctx.lineTo(k * (38 + i * 6), 24 - i * 8); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(k * 28, -4); ctx.lineTo(k * 46, -22 + s * k); ctx.stroke(); circle(ctx, '#ff6b5c', k * 49, -30 + s * k, 13); }
  fillEll(ctx, '#ff6b5c', 0, 2, 36, 23); eye(ctx, -11, -14, 9, 0); eye(ctx, 12, -14, 9, 0);
  ctx.strokeStyle = '#7a2020'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, -30); ctx.lineTo(-6, -23); ctx.moveTo(25, -30); ctx.lineTo(7, -23); ctx.moveTo(-9, 11); ctx.quadraticCurveTo(0, 4, 9, 11); ctx.stroke();
  ctx.restore();
}

export function drawStormCloud(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  if (Math.sin(t * 5 + x) > 0.3) { ctx.fillStyle = '#ffe26b'; ctx.beginPath(); ctx.moveTo(6, 24); ctx.lineTo(-18, 66); ctx.lineTo(0, 62); ctx.lineTo(-10, 104); ctx.lineTo(28, 50); ctx.lineTo(10, 54); ctx.lineTo(24, 24); ctx.fill(); }
  ctx.fillStyle = '#55607a'; for (const [dx, dy, r] of [[-54, 10, 30], [-18, -12, 40], [28, -8, 36], [60, 12, 28]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.fill(); }
  ctx.fillRect(-56, 8, 116, 32);
  circle(ctx, '#ffffff', -14, 6, 8); circle(ctx, '#ffffff', 16, 6, 8); circle(ctx, '#1f2a3a', -12, 8, 4); circle(ctx, '#1f2a3a', 14, 8, 4);
  ctx.strokeStyle = '#2c3448'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(-6, 0); ctx.moveTo(28, -8); ctx.lineTo(8, 0); ctx.stroke();
  ctx.restore();
}

/** A collectable star worth several coins. */
export function drawBonusStar(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.2);
  circle(ctx, 'rgba(255,240,150,0.3)', 0, 0, 42 + Math.sin(t * 5) * 4);
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 13 : 28; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

const SKY = [[40, '#bfeaff', '#e8f9ff'], [80, '#5bb4f2', '#aee0ff'], [118, '#2c55ad', '#6f9be8'], [140, '#0c1238', '#24306f'], [200, '#0a0c2c', '#2a2f5c'], [290, '#0a0826', '#2a1c58'], [330, '#1c0a40', '#5a2378'], [600, '#120632', '#7a2a6e']];
function skyAt(m) {
  for (let i = 1; i < SKY.length; i++) if (m < SKY[i][0]) {
    const a = SKY[i - 1], b = SKY[i], k = clamp((m - a[0]) / (b[0] - a[0]), 0, 1);
    return [mixHex(a[1], b[1], k), mixHex(a[2], b[2], k)];
  }
  return SKY[SKY.length - 1].slice(1);
}

/** Backdrop for a camera whose top is at world y `cam`; `surface` is the world y of the waves. */
export function drawTowerBack(ctx, W, cam, surface, pxPerM, t) {
  const mid = -(cam + WORLD_H / 2) / pxPerM;
  const line = surface - cam; // screen y of the waves
  if (line > 0) {
    const [a, b] = skyAt(Math.max(40, mid));
    const g = ctx.createLinearGradient(0, 0, 0, WORLD_H); g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    const night = clamp((mid - 112) / 26, 0, 1);
    if (night > 0) {
      ctx.globalAlpha = night; ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 90; i++) { const y = ((hash(i, 1) * 1200 - cam * 0.06) % 1000 + 1000) % 1000 - 50; ctx.beginPath(); ctx.arc(hash(i) * W, y, 1.5 + hash(i, 2) * 3 * (0.7 + 0.3 * Math.sin(t * 3 + i)), 0, TAU); ctx.fill(); }
      // near the Moon its grey hills fill the bottom of the view, and the Earth hangs in the sky
      const moon = clamp((mid - 185) / 18, 0, 1) * clamp((312 - mid) / 18, 0, 1);
      if (moon > 0) {
        ctx.globalAlpha = moon; circle(ctx, '#4f9be0', W * 0.22, 330, 96); circle(ctx, '#7bd08a', W * 0.2, 305, 34); circle(ctx, '#7bd08a', W * 0.245, 362, 26); fillEll(ctx, 'rgba(255,255,255,0.75)', W * 0.22, 262, 52, 13);
        ctx.fillStyle = '#6f6d80'; ctx.beginPath(); ctx.moveTo(-5, WORLD_H + 5); for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, 760 + Math.sin(x * 0.006) * 50 + Math.sin(x * 0.017) * 22); ctx.lineTo(W + 5, WORLD_H + 5); ctx.fill();
        for (let i = 0; i < 6; i++) fillEll(ctx, '#5c5a6d', W * (i + 0.5) / 6, 850 + (i % 2) * 22, 54, 13);
      }
      // the Galaxy: a slow spiral of light
      const gal = clamp((mid - 292) / 24, 0, 1);
      if (gal > 0) {
        ctx.save(); ctx.translate(W * 0.52, 430); ctx.rotate(t * 0.03); ctx.scale(1, 0.62);
        for (let i = 0; i < 150; i++) { const arm = i % 3, k = i / 150, a = arm * TAU / 3 + k * 5.4, r = 60 + k * W * 0.46; ctx.globalAlpha = gal * (0.55 - k * 0.35); circle(ctx, ['#ffb8e8', '#b9a4ff', '#8fd6ff'][arm], Math.cos(a) * r + hash(i) * 50, Math.sin(a) * r + hash(i, 1) * 50, 10 + hash(i, 2) * 26); }
        ctx.globalAlpha = gal * 0.8; circle(ctx, '#fff0d8', 0, 0, 62); ctx.restore();
      }
      ctx.globalAlpha = night;
      const my = 200 - (cam + 6200) * 0.1;
      // the Moon in the sky, until the fish gets there
      ctx.globalAlpha = night * clamp((198 - mid) / 18, 0, 1);
      circle(ctx, '#e9e6d2', W * 0.8, my, 120); circle(ctx, '#d2cdb4', W * 0.77, my - 30, 25); circle(ctx, '#d2cdb4', W * 0.83, my + 36, 33);
      ctx.globalAlpha = night;
      const py = -300 - (cam + 6200) * 0.12;
      circle(ctx, '#e88f6b', W * 0.16, py, 80); ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 13; ctx.beginPath(); ctx.ellipse(W * 0.16, py, 140, 26, -0.3, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const day = clamp((118 - mid) / 20, 0, 1);
    if (day > 0) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 * day})`;
      for (let i = 0; i < 9; i++) { const y = ((hash(i, 7) * 1500 - cam * 0.35) % 1300 + 1300) % 1300 - 200, x = (hash(i, 8) * W + t * 9) % (W + 300) - 150; for (const [dx, dy, r] of [[-50, 8, 30], [0, -8, 42], [48, 6, 32]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, TAU); ctx.fill(); } }
      // the harbour, far away: a lighthouse and a few masts
      const base = line * 0.7 + WORLD_H * 0.3 + 40;
      if (base < WORLD_H + 900) {
        ctx.fillStyle = `rgba(70,130,170,${0.35 * day})`;
        ctx.beginPath(); ctx.moveTo(-10, base); ctx.quadraticCurveTo(W * 0.15, base - 150, W * 0.4, base - 30); ctx.quadraticCurveTo(W * 0.7, base - 170, W + 10, base - 60); ctx.lineTo(W + 10, base + 900); ctx.lineTo(-10, base + 900); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${0.75 * day})`; ctx.beginPath(); ctx.moveTo(W * 0.17, base - 90); ctx.lineTo(W * 0.18, base - 560); ctx.lineTo(W * 0.215, base - 560); ctx.lineTo(W * 0.225, base - 90); ctx.fill();
        ctx.fillStyle = `rgba(230,90,80,${0.75 * day})`; ctx.fillRect(W * 0.176, base - 440, W * 0.044, 80); ctx.fillRect(W * 0.172, base - 260, W * 0.052, 80); ctx.fillRect(W * 0.174, base - 620, W * 0.046, 60);
      }
    }
  }
  if (line < WORLD_H) {
    const k = clamp(-(cam + WORLD_H / 2) / -surface, 0, 1), top = Math.max(-2, line);
    const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    g.addColorStop(0, mixHex('#1b6f93', '#8fe6f7', k)); g.addColorStop(1, mixHex('#0b3550', '#2f9fc4', k));
    ctx.fillStyle = g; ctx.fillRect(-2, top, W + 4, WORLD_H - top + 4);
    if (line > -20) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 12; ctx.beginPath();
      for (let x = -10; x <= W + 20; x += 24) ctx.lineTo(x, line + Math.sin(x * 0.014 + t * 2) * 8); ctx.stroke();
    }
  }
}
