/** Artwork for Splash Show: the stadium, its crowd, the pool and the hoops. */
import { TAU } from '../core/util.js';
import { circle, fillEll, eye } from './fishKit.js';
import { WORLD_H } from './background.js';

const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const CROWD = ['#ff8a7a', '#ffc65c', '#7fd6a0', '#6fb7f2', '#c39bf0', '#ff9ccb', '#f2efe4'];

/** Sky, stands and spectators. `cheer` is 0..1; `wave` > 0 makes everybody jump. */
export function drawStadium(ctx, W, line, cheer, wave, t) {
  const g = ctx.createLinearGradient(0, 0, 0, line);
  g.addColorStop(0, '#4fb6ee'); g.addColorStop(1, '#ffe9bd');
  ctx.fillStyle = g; ctx.fillRect(-2, -2, W + 4, line + 4);
  // the stands: three rows, highest at the back
  for (let r = 0; r < 3; r++) {
    const y = line - 262 + r * 84;
    ctx.fillStyle = ['#8a6fb8', '#7a5fa8', '#6a5098'][r];
    ctx.beginPath(); ctx.moveTo(0, y - 6); ctx.quadraticCurveTo(W / 2, y + 40, W, y - 6); ctx.lineTo(W, line); ctx.lineTo(0, line); ctx.fill();
    const n = Math.floor(W / 78);
    for (let i = 0; i < n; i++) {
      const id = r * 100 + i, k = (i + 0.5) / n, x = k * W + (hash(id) - 0.5) * 22;
      const sag = 46 * 2 * k * (1 - k);
      const hop = Math.abs(Math.sin(t * (3 + cheer * 6) + hash(id, 2) * 6)) * (3 + cheer * 16 + wave * 26);
      const cy = y - 18 + sag - hop, c = CROWD[Math.floor(hash(id, 1) * CROWD.length)];
      if (cheer > 0.45 && hash(id, 3) > 0.5) {
        // fins up
        ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 16, cy); ctx.lineTo(x - 28, cy - 22); ctx.moveTo(x + 16, cy); ctx.lineTo(x + 28, cy - 22); ctx.stroke();
      }
      fillEll(ctx, c, x, cy + 6, 22, 25);
      circle(ctx, '#ffffff', x - 7, cy, 5.5); circle(ctx, '#ffffff', x + 7, cy, 5.5);
      circle(ctx, '#26303d', x - 6, cy + 1, 2.8); circle(ctx, '#26303d', x + 8, cy + 1, 2.8);
      ctx.strokeStyle = '#26303d'; ctx.lineWidth = 2.5; ctx.beginPath();
      if (cheer > 0.3) ctx.arc(x, cy + 8, 5, 0.1, Math.PI - 0.1); else { ctx.moveTo(x - 4, cy + 11); ctx.lineTo(x + 4, cy + 11); }
      ctx.stroke();
    }
  }
  // bunting
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  for (let s = 0; s < 3; s++) {
    const x0 = s * W / 3, w = W / 3;
    ctx.beginPath(); ctx.moveTo(x0, 6); ctx.quadraticCurveTo(x0 + w / 2, 90, x0 + w, 6); ctx.stroke();
    for (let i = 1; i < 9; i++) {
      const k = i / 9, x = x0 + w * k, y = 6 + 168 * k * (1 - k);
      ctx.fillStyle = CROWD[(i + s * 2) % 5]; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + Math.sin(t * 3 + i) * 4, y + 30); ctx.fill();
    }
  }
}

/** The pool from its surface down, seen through the glass. Drawn over the back of the stands. */
export function drawPool(ctx, W, line, t) {
  const g = ctx.createLinearGradient(0, line, 0, WORLD_H);
  g.addColorStop(0, '#57d0ea'); g.addColorStop(1, '#1679a8');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-5, WORLD_H + 5);
  for (let x = -5; x <= W + 24; x += 24) ctx.lineTo(x, line + Math.sin(x * 0.013 + t * 2.2) * 6);
  ctx.lineTo(W + 24, WORLD_H + 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 7; ctx.beginPath();
  for (let x = -5; x <= W + 24; x += 24) ctx.lineTo(x, line + Math.sin(x * 0.013 + t * 2.2) * 6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 5; i++) { const x = W * (i + 0.4) / 5; ctx.beginPath(); ctx.moveTo(x, line + 8); ctx.lineTo(x + 70, line + 8); ctx.lineTo(x - 30, WORLD_H); ctx.lineTo(x - 130, WORLD_H); ctx.fill(); }
  ctx.fillStyle = '#e8d3a0'; ctx.fillRect(-2, WORLD_H - 26, W + 4, 30);
}

/** One half of a flat hoop, so the fish can pass between the back and the front. */
export function drawHoop(ctx, h, front, t) {
  const a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI, ry = h.r * 0.3;
  if (!front) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(h.x - h.r, h.y); ctx.lineTo(h.x - h.r * 0.3, -5); ctx.moveTo(h.x + h.r, h.y); ctx.lineTo(h.x + h.r * 0.3, -5); ctx.stroke();
  }
  if (h.kind === 'fire') {
    for (let i = 0; i <= 9; i++) {
      const a = a0 + (i / 9) * Math.PI, x = h.x + Math.cos(a) * h.r, y = h.y + Math.sin(a) * ry;
      const s = 24 + Math.sin(t * 13 + i * 2.1) * 8;
      ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.moveTo(x - 14, y + 6); ctx.quadraticCurveTo(x - 12, y - s * 0.6, x + 3, y - s * 1.5); ctx.quadraticCurveTo(x + 14, y - s * 0.5, x + 14, y + 6); ctx.fill();
      ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.moveTo(x - 7, y + 5); ctx.quadraticCurveTo(x - 5, y - s * 0.3, x + 1, y - s * 0.8); ctx.quadraticCurveTo(x + 8, y - s * 0.2, x + 7, y + 5); ctx.fill();
    }
  }
  const [c, hi] = { ring: ['#ff5d8f', '#ffc0d4'], move: ['#4f9df0', '#cfe6ff'], fire: ['#c8452e', '#ffb37a'], gold: ['#ffc229', '#fff3b8'] }[h.kind];
  ctx.strokeStyle = c; ctx.lineWidth = h.kind === 'gold' ? 13 : 17;
  ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, ry, 0, a0, a1); ctx.stroke();
  ctx.strokeStyle = hi; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(h.x, h.y - 3, h.r, ry, 0, a0 + 0.3, a1 - 0.3); ctx.stroke();
}

/** The cheer meter, a big smiling clapometer bar at the top. */
export function drawCheer(ctx, x, y, w, k, mult, t) {
  ctx.fillStyle = 'rgba(24,30,66,0.72)'; ctx.fillRect(x - 8, y - 8, w + 16, 44);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#6fd1ff'); g.addColorStop(0.5, '#ffe06b'); g.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y, w, 28);
  ctx.fillStyle = g; ctx.fillRect(x, y, w * k, 28);
  ctx.fillStyle = 'rgba(24,30,66,0.7)'; for (let i = 1; i < 4; i++) ctx.fillRect(x + w * i / 4 - 2, y, 4, 28);
  circle(ctx, '#ffe06b', x - 6, y + 14, 30 + (k > 0.9 ? Math.sin(t * 14) * 3 : 0));
  eye(ctx, x - 16, y + 7, 6, 0); eye(ctx, x + 5, y + 7, 6, 0);
  ctx.strokeStyle = '#6b4a12'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x - 6, y + 14 + (k > 0.3 ? 2 : 14), 10, k > 0.3 ? 0.2 : Math.PI + 0.4, k > 0.3 ? Math.PI - 0.2 : TAU - 0.4); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.font = '900 36px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.fillText(`×${mult}`, x + w + 20, y + 28);
}

export function drawBall(ctx, x, y, spin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ff5d6c', '#ffffff', '#ffd23f', '#ffffff', '#4f9df0', '#ffffff'][i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 44, i * TAU / 6, (i + 1) * TAU / 6); ctx.fill(); }
  circle(ctx, '#ffffff', 0, 0, 9);
  ctx.restore();
  circle(ctx, 'rgba(255,255,255,0.45)', x - 15, y - 17, 10);
}

/** A floating trampoline; dip 0..1 is how far the last bounce pushed it in. */
export function drawTrampoline(ctx, x, y, dip, alpha, t) {
  ctx.save(); ctx.globalAlpha = Math.max(0, alpha); ctx.translate(x, y + Math.sin(t * 2.2) * 4);
  fillEll(ctx, '#e2574c', 0, 10, 108, 30); fillEll(ctx, '#ffffff', 0, 5, 104, 26); fillEll(ctx, '#ff8a5c', 0, 2, 100, 24);
  fillEll(ctx, '#2c3f66', 0, 2 + dip * 8, 80, 17); fillEll(ctx, '#46639c', 0, 5 + dip * 12, 58, 10);
  ctx.restore();
}

export function drawTarget(ctx, x, y, t) {
  const p = 1 + Math.sin(t * 4) * 0.04;
  for (const [r, c] of [[80, '#ffffff'], [62, '#ff5d6c'], [42, '#ffffff'], [22, '#ff5d6c']]) fillEll(ctx, c, x, y, r * p, r * 0.26 * p);
}

/** The crowd's three wishes, ticked off as they come true. */
export function drawProgramme(ctx, x, y, list) {
  ctx.fillStyle = 'rgba(24,30,66,0.72)'; ctx.fillRect(x, y, 372, 122);
  ctx.textAlign = 'left'; ctx.font = '800 22px ui-rounded, "Nunito", system-ui, sans-serif';
  list.forEach((r, i) => {
    const cy = y + 25 + i * 36;
    circle(ctx, r.done ? '#7fe07a' : 'rgba(255,255,255,0.28)', x + 22, cy, 11);
    if (r.done) { ctx.strokeStyle = '#17442a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 16, cy); ctx.lineTo(x + 21, cy + 5); ctx.lineTo(x + 28, cy - 5); ctx.stroke(); }
    ctx.fillStyle = r.done ? '#b9f5b0' : '#ffffff'; ctx.fillText(r.text, x + 42, cy + 8, 320);
  });
}
