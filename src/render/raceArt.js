/** Artwork for Reef Grand Prix: rings, jets, currents, tunnels, item icons and the finish. */
import { TAU } from '../core/util.js';
import { circle, fillEll, eye } from './fishKit.js';

/** A boost ring; `hot` = tap now. */
export function drawBoostRing(ctx, x, y, hot, used, t) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = used ? 0.25 : 1;
  ctx.strokeStyle = hot ? '#4dff6a' : '#ffffff'; ctx.lineWidth = hot ? 20 : 13; ctx.beginPath(); ctx.ellipse(0, 0, 40, 88, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = hot ? '#d8ffdf' : '#5fd0ff'; ctx.lineWidth = 6; ctx.setLineDash([26, 18]); ctx.lineDashOffset = -t * 90; ctx.beginPath(); ctx.ellipse(0, 0, 40, 88, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

/** A jet of bubbles that throws a racer up and over. */
export function drawJet(ctx, x, y, t) {
  ctx.fillStyle = '#5a6a7a'; ctx.beginPath(); ctx.moveTo(x - 62, y + 74); ctx.lineTo(x - 26, y + 34); ctx.lineTo(x + 26, y + 34); ctx.lineTo(x + 62, y + 74); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 30, y + 28, 60, 11);
  for (let i = 0; i < 12; i++) { const p = (t * 1.7 + i / 12) % 1; ctx.fillStyle = `rgba(235,252,255,${0.9 * (1 - p)})`; ctx.beginPath(); ctx.arc(x + Math.sin(i * 7) * (10 + p * 34) + p * 26, y + 26 - p * 150, 8 + p * 16, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) { const q = y - 6 - i * 30 - Math.sin(t * 6) * 5; ctx.beginPath(); ctx.moveTo(x - 24, q); ctx.lineTo(x, q - 22); ctx.lineTo(x + 24, q); ctx.stroke(); }
}

export function drawCurrent(ctx, x, c, t) {
  const back = c.k < 1, d = back ? -1 : 1;
  ctx.fillStyle = back ? 'rgba(255,110,80,0.22)' : 'rgba(190,250,255,0.26)'; ctx.beginPath(); ctx.ellipse(x + c.w / 2, c.y, c.w / 2, c.h / 2, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = back ? 'rgba(255,190,160,0.75)' : 'rgba(255,255,255,0.75)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    const p = ((i / 7 + d * t * 0.7) % 1 + 1) % 1, px = x + 60 + p * (c.w - 120), py = c.y + ((i % 3) - 1) * c.h * 0.24;
    ctx.globalAlpha = Math.sin(p * Math.PI); ctx.beginPath(); ctx.moveTo(px - 16 * d, py - 17); ctx.lineTo(px + 8 * d, py); ctx.lineTo(px - 16 * d, py + 17); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The rock wall that splits the track; the narrow side is the shortcut. */
export function drawTunnel(ctx, x, u, colors) {
  const h = u.y1 - u.y0;
  ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.moveTo(x - 20, u.y0 + h / 2);
  ctx.quadraticCurveTo(x + 20, u.y0 - 8, x + 120, u.y0); for (let i = 1; i < 8; i++) ctx.lineTo(x + 120 + (u.w - 240) * i / 8, u.y0 + (i % 2 ? 11 : -5)); ctx.lineTo(x + u.w - 120, u.y0); ctx.quadraticCurveTo(x + u.w - 20, u.y0 - 8, x + u.w + 20, u.y0 + h / 2);
  ctx.quadraticCurveTo(x + u.w - 20, u.y1 + 8, x + u.w - 120, u.y1); for (let i = 7; i > 0; i--) ctx.lineTo(x + 120 + (u.w - 240) * i / 8, u.y1 + (i % 2 ? -11 : 5)); ctx.lineTo(x + 120, u.y1); ctx.quadraticCurveTo(x + 20, u.y1 + 8, x - 20, u.y0 + h / 2); ctx.fill();
  for (let i = 0; i < 9; i++) fillEll(ctx, colors[1], x + 110 + i * (u.w - 220) / 8, u.y0 + h * (i % 2 ? 0.35 : 0.65), 44, 15);
}

export function drawItem(ctx, kind, x, y, s, t, bubble = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  if (bubble) { ctx.fillStyle = 'rgba(225,250,255,0.5)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 46 + Math.sin(t * 5 + x) * 2, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (kind === '?') { ctx.fillStyle = '#ff8a3c'; ctx.font = '900 62px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 22); }
  if (kind === 'ink') { ctx.fillStyle = '#2b2450'; for (const [a, b, r] of [[0, 0, 22], [-18, 9, 13], [18, 7, 14], [-6, -17, 13], [11, -13, 12]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, TAU); ctx.fill(); } circle(ctx, '#ffffff', -7, -3, 5); circle(ctx, '#ffffff', 8, -3, 5); }
  if (kind === 'trap') { ctx.strokeStyle = '#ff6fae'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,111,174,0.35)'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 16, 3.6, 4.7); ctx.stroke(); }
  if (kind === 'shrimp') { ctx.strokeStyle = '#ff7a4a'; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(-2, 2, 15, 0.8, 4.9); ctx.stroke(); circle(ctx, '#26303d', 6, -13, 4); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; for (const k of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(-30, k); ctx.lineTo(-42, k); ctx.stroke(); } }
  if (kind === 'jelly') { ctx.fillStyle = '#ff8fd0'; ctx.beginPath(); ctx.arc(0, -2, 22, Math.PI, 0); ctx.quadraticCurveTo(0, 8, -22, -2); ctx.fill(); ctx.strokeStyle = '#ff8fd0'; ctx.lineWidth = 5; for (const k of [-13, 0, 13]) { ctx.beginPath(); ctx.moveTo(k, 2); ctx.quadraticCurveTo(k + Math.sin(t * 8 + k) * 8, 14, k, 26); ctx.stroke(); } circle(ctx, '#26303d', -7, -10, 3); circle(ctx, '#26303d', 8, -10, 3); }
  if (kind === 'whirl') { ctx.strokeStyle = '#2f8fd0'; for (let i = 0; i < 3; i++) { ctx.lineWidth = 8 - i; ctx.beginPath(); ctx.arc(0, 0, 9 + i * 9, t * 5 + i, t * 5 + i + 4.2); ctx.stroke(); } }
  if (kind === 'magnet') { ctx.strokeStyle = '#ff4f5e'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(-16, -4); ctx.arc(0, -4, 16, Math.PI, 0); ctx.lineTo(16, 20); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-23, 14, 14, 10); ctx.fillRect(9, 14, 14, 10); }
  if (kind === 'shield') { ctx.fillStyle = '#4fc7a4'; ctx.beginPath(); ctx.moveTo(-25, 16); ctx.quadraticCurveTo(-25, -24, 0, -28); ctx.quadraticCurveTo(25, -24, 25, 16); ctx.quadraticCurveTo(0, 28, -25, 16); ctx.fill(); ctx.strokeStyle = '#c9fff0'; ctx.lineWidth = 5; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(k * 5, 14); ctx.lineTo(k * 14, -16); ctx.stroke(); } }
  ctx.restore();
}

export function drawChequer(ctx, x, top, bottom) {
  for (let y = top, k = 0; y < bottom; y += 40, k++) for (const c of [0, 1]) { ctx.fillStyle = (k + c) % 2 ? '#1f2a3a' : '#ffffff'; ctx.fillRect(x + c * 40, y, 40, 40); }
  for (const y of [top - 30]) { ctx.fillStyle = '#ff6b6b'; ctx.fillRect(x - 30, y, 140, 34); }
}

/** Ink on the screen after a rival's ink cloud; k fades 1..0. */
export function drawInkSplats(ctx, W, k) {
  ctx.fillStyle = `rgba(28,22,58,${0.82 * Math.min(1, k * 2)})`;
  for (const [a, b, r] of [[0.42, 0.4, 100], [0.58, 0.62, 120], [0.72, 0.36, 90], [0.5, 0.78, 80], [0.84, 0.66, 95]]) { for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(W * a + Math.cos(i * 1.05) * r * 0.6, 900 * b + Math.sin(i * 1.05) * r * 0.5, r * (0.4 + (i % 3) * 0.12), 0, TAU); ctx.fill(); } }
}

export function drawCup(ctx, x, y, s, color = '#ffc93d') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = color; ctx.lineWidth = 9;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 38, -22, 17, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-42, -54); ctx.lineTo(42, -54); ctx.quadraticCurveTo(38, 12, 9, 20); ctx.lineTo(9, 40); ctx.lineTo(30, 54); ctx.lineTo(-30, 54); ctx.lineTo(-9, 40); ctx.lineTo(-9, 20); ctx.quadraticCurveTo(-38, 12, -42, -54); ctx.fill();
  fillEll(ctx, 'rgba(255,255,255,0.5)', -18, -26, 7, 20, 0.1); ctx.restore();
}

/** A round medal with a ribbon, for the best time on a track card. */
export function drawMedal(ctx, x, y, color) {
  ctx.fillStyle = '#d8503f'; ctx.beginPath(); ctx.moveTo(x - 16, y - 40); ctx.lineTo(x + 16, y - 40); ctx.lineTo(x + 8, y - 8); ctx.lineTo(x - 8, y - 8); ctx.fill();
  circle(ctx, '#ffffff', x, y, 29); circle(ctx, color, x, y, 25); circle(ctx, 'rgba(255,255,255,0.45)', x - 7, y - 8, 8);
}
