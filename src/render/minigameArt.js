/**
 * Artwork for the action minigames (flat cartoon style, drawn in code):
 * a friendly-looking shark, platforms for the swim tower, obstacles for
 * the current rush and the trench, plus helpers to draw any fish at a spot.
 * Everything faces right; pass a negative face to mirror.
 */
import { TAU } from '../core/util.js';
import { fillEll, circle, eye, setEyeScale } from './fishKit.js';
import { FISH_ART, youngPalette } from './fishArt.js';
import { fishPalette, paintFish } from './geneArt.js';
import { youthOf } from '../sim/fish.js';
import { SPECIES_BY_ID } from '../data/species.js';

/** Draw a fish (state object or species id) centred at x, y. */
export function drawFishAt(ctx, fishOrId, x, y, scale, face, t, opts = {}) {
  const f = typeof fishOrId === 'string' ? null : fishOrId;
  const sp = SPECIES_BY_ID[f ? f.speciesId : fishOrId];
  const art = sp && FISH_ART[sp.art];
  if (!art) return;
  const youth = youthOf(f);
  const look = fishPalette(sp, f, opts.morph);
  let pal = look.pal;
  if (youth > 0) pal = youngPalette(pal, look.key, 0.15 + 0.3 * youth);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(x, y);
  ctx.rotate((opts.roll || 0) * Math.sign(face || 1));
  const turn = Math.min(1, Math.abs(face || 1));
  ctx.scale(Math.sign(face || 1) * (0.55 + 0.45 * turn) * scale, (1 - 0.06 * (1 - turn)) * scale);
  setEyeScale(1 + 0.45 * youth);
  paintFish(ctx, sp, pal, { tail: Math.sin(t * (opts.tailSpeed || 9)) * 0.32, fin: t * 5, phase: t * 9, blink: (t % 3.7) > 3.6 ? 1 : 0, t, sad: 0, puff: opts.puff || 0, happy: opts.happy ?? true }, f, 1 - 0.5 * youth);
  setEyeScale(1);
  ctx.restore();
}

/**
 * A big, goofy shark. `open` 0..1 opens the mouth; `dash` adds speed lines.
 * About 220 × 110 world units at scale 1.
 */
export function drawShark(ctx, x, y, scale, face, t, { open = 0, dash = 0, dizzy = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.sign(face || 1) * scale, scale);
  const tail = Math.sin(t * (dash ? 16 : 7)) * 0.25;
  if (dash > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * dash})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-150 - i * 18, -20 + i * 22); ctx.lineTo(-210 - i * 18, -20 + i * 22); ctx.stroke(); }
  }
  // tail
  ctx.save();
  ctx.translate(-92, 0);
  ctx.rotate(tail);
  ctx.fillStyle = '#5f86a8';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-44, -52); ctx.quadraticCurveTo(-30, 0, -44, 46); ctx.closePath(); ctx.fill();
  ctx.restore();
  // dorsal fin
  ctx.fillStyle = '#5f86a8';
  ctx.beginPath(); ctx.moveTo(-26, -40); ctx.quadraticCurveTo(-6, -92, 14, -96); ctx.quadraticCurveTo(10, -62, 30, -40); ctx.closePath(); ctx.fill();
  // body
  ctx.fillStyle = '#7aa3c4';
  ctx.beginPath();
  ctx.moveTo(-100, 0);
  ctx.bezierCurveTo(-70, -52, 60, -60, 108, -14);
  ctx.quadraticCurveTo(122, 0, 108, 14);
  ctx.bezierCurveTo(60, 56, -70, 46, -100, 0);
  ctx.fill();
  // pale belly
  ctx.fillStyle = '#e8f2f7';
  ctx.beginPath();
  ctx.moveTo(-80, 10);
  ctx.bezierCurveTo(-30, 46, 70, 44, 106, 12);
  ctx.quadraticCurveTo(40, 24, -80, 10);
  ctx.fill();
  // pectoral fin
  fillEll(ctx, '#5f86a8', 6, 30, 26, 10, 0.6 + Math.sin(t * 4) * 0.15);
  // gills
  ctx.strokeStyle = '#5f86a8';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(40 - i * 9, -14); ctx.quadraticCurveTo(34 - i * 9, 0, 40 - i * 9, 14); ctx.stroke(); }
  // mouth: a goofy grin with soft, rounded teeth
  const mo = 6 + open * 22;
  ctx.fillStyle = '#7a2e3e';
  ctx.beginPath();
  ctx.moveTo(62, 12);
  ctx.quadraticCurveTo(88, 12 + mo, 112, 6);
  ctx.quadraticCurveTo(90, 10, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const tx = 70 + i * 8;
    ctx.beginPath(); ctx.moveTo(tx, 11); ctx.lineTo(tx + 3.5, 11 + 5 + open * 3); ctx.lineTo(tx + 7, 10); ctx.fill();
  }
  // eye (spirals when dizzy)
  if (dizzy > 0) {
    circle(ctx, '#ffffff', 74, -18, 11);
    ctx.strokeStyle = '#1f2a3a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let k = 0; k < 24; k++) { const a = k * 0.55 + t * 8, r = k * 0.4; k ? ctx.lineTo(74 + Math.cos(a) * r, -18 + Math.sin(a) * r) : ctx.moveTo(74, -18); }
    ctx.stroke();
  } else {
    eye(ctx, 74, -18, 11, (t % 4) > 3.88 ? 1 : 0);
    // eyebrow: determined
    ctx.strokeStyle = '#3e6080';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(62, -34); ctx.lineTo(86, -28 - open * 4); ctx.stroke();
  }
  ctx.restore();
}

/** A rounded rock (current rush). `r` ≈ radius. */
export function drawRock(ctx, x, y, r, seed = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, k = 0.82 + 0.18 * Math.sin(seed * 7.3 + i * 2.1);
    const px = Math.cos(a) * r * k, py = Math.sin(a) * r * k * 0.85;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  fillEll(ctx, '#95a3ae', -r * 0.25, -r * 0.3, r * 0.45, r * 0.25, -0.3);
  fillEll(ctx, '#6aa35a', r * 0.1, -r * 0.72, r * 0.35, r * 0.12);
  ctx.restore();
}

/** A fishing net hanging from above (current rush). */
export function drawNet(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.translate(x, y);
  const sway = Math.sin(t * 1.5) * 6;
  ctx.strokeStyle = 'rgba(240,230,200,0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    const px = -w / 2 + (w * i) / 6;
    ctx.beginPath(); ctx.moveTo(px, -h / 2); ctx.quadraticCurveTo(px + sway, 0, px + sway * 0.6, h / 2); ctx.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const py = -h / 2 + (h * j) / 6, s = sway * (j / 6);
    ctx.beginPath(); ctx.moveTo(-w / 2 + s, py); ctx.lineTo(w / 2 + s, py); ctx.stroke();
  }
  ctx.fillStyle = '#e0a24a';
  for (let i = 0; i <= 3; i++) circle(ctx, '#e0a24a', -w / 2 + (w * i) / 3 + sway * 0.6, h / 2, 6);
  ctx.restore();
}

/** Swim-tower platforms. kind: leaf | sponge | ledge | jelly | bubble. */
export function drawPlatform(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const w = p.w;
  switch (p.kind) {
    case 'leaf': {
      ctx.strokeStyle = '#3f8f4a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 120); ctx.stroke();
      ctx.fillStyle = '#5fbf5a';
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, -22, w / 2, 0); ctx.quadraticCurveTo(0, 14, -w / 2, 0); ctx.fill();
      ctx.strokeStyle = '#3f8f4a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 8, 0); ctx.lineTo(w / 2 - 8, -2); ctx.stroke();
      break;
    }
    case 'sponge': {
      const sq = p.squash || 0;
      ctx.scale(1 + sq * 0.15, 1 - sq * 0.3);
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.moveTo(-w / 2, 10); ctx.quadraticCurveTo(-w / 2, -16, 0, -16); ctx.quadraticCurveTo(w / 2, -16, w / 2, 10); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 4; i++) circle(ctx, '#e0a92a', -w / 3 + (i * w) / 4.5, -4 + (i % 2) * 6, 4);
      ctx.fillStyle = '#e0a92a'; ctx.font = '900 13px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center';
      break;
    }
    case 'ledge': {
      const c = p.crumble || 0;
      ctx.globalAlpha = 1 - c * 0.7;
      ctx.fillStyle = '#e8cf95';
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2 - 10, 14); ctx.lineTo(-w / 2 + 10, 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a96a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-w / 6, 1); ctx.lineTo(-w / 10, 13); ctx.moveTo(w / 5, 1); ctx.lineTo(w / 6 + 4, 13); ctx.stroke();
      if (c > 0) for (let i = 0; i < 4; i++) circle(ctx, '#e8cf95', -w / 3 + i * w / 4.5, 18 + c * 40 + i * 5, 3);
      break;
    }
    case 'jelly': {
      const b = Math.sin(t * 3 + p.x) * 3;
      ctx.fillStyle = 'rgba(255,170,220,0.9)';
      ctx.beginPath(); ctx.moveTo(-w / 2, 4); ctx.quadraticCurveTo(-w / 2, -24 + b, 0, -24 + b); ctx.quadraticCurveTo(w / 2, -24 + b, w / 2, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,140,200,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const px = -w / 3 + (i * w) / 4.5;
        ctx.beginPath(); ctx.moveTo(px, 4); ctx.quadraticCurveTo(px + Math.sin(t * 4 + i) * 6, 18, px, 30); ctx.stroke();
      }
      circle(ctx, '#ffffff', -w / 6, -12 + b, 3);
      break;
    }
    case 'bubble': {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(220,245,255,0.35)';
      ctx.beginPath(); ctx.arc(0, -w / 2.6, w / 2.6, 0, TAU); ctx.fill(); ctx.stroke();
      circle(ctx, '#ffffff', -w / 7, -w / 2, w / 14);
      break;
    }
  }
  ctx.restore();
}

/** A warning "!" bubble. */
export function drawWarn(ctx, x, y, t) {
  const s = 1 + Math.sin(t * 14) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  circle(ctx, '#ff5d5d', 0, 0, 16);
  ctx.fillStyle = '#fff';
  ctx.font = '900 22px ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 1);
  ctx.restore();
}

/** Floating "+3" style text. */
export function drawPopText(ctx, x, y, text, alpha, color = '#fff6c2') {
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = '900 22px ui-rounded, "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,60,90,0.6)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Hearts row for hits left (screen-space, top-left of the play area). */
export function drawHearts(ctx, x, y, left, total) {
  for (let i = 0; i < total; i++) {
    ctx.save();
    ctx.translate(x + i * 52, y);
    ctx.scale(1.9, 1.9);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.fillStyle = i < left ? '#ff5d8f' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-14, -4, -8, -16, 0, -8);
    ctx.bezierCurveTo(8, -16, 14, -4, 0, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/** Vertical water gradient for scene games. */
export function drawSceneWater(ctx, W, H, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(-2, -2, W + 4, H + 4);
}
