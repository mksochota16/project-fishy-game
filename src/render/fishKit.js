/**
 * Shared drawing helpers for fish artwork (flat cartoon style).
 */
import { TAU } from '../core/util.js';


export function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}
export function fillEll(ctx, color, x, y, rx, ry, rot = 0) {
  ctx.fillStyle = color;
  ell(ctx, x, y, rx, ry, rot);
  ctx.fill();
}
export function circle(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/**
 * Big cartoon eye: white sclera, dark pupil looking forward, glint.
 * `sad` (0..1) lowers a droopy eyelid in `lid` colour for unwell fish.
 */
let eyeScale = 1;
/** Young fish get bigger eyes: set before drawing a fish, reset to 1 after. */
export function setEyeScale(k) { eyeScale = k; }
export const eyeScaleNow = () => eyeScale;

export function eye(ctx, x, y, r, blink = 0, sad = 0, lid = '#888') {
  r *= eyeScale;
  const open = 1 - blink * 0.92;
  fillEll(ctx, '#ffffff', x, y, r, r * open);
  if (open > 0.35) {
    ctx.save();
    ell(ctx, x, y, r, r * open);
    ctx.clip();
    const look = sad > 0.3 ? 0.4 : 0.05; // sad fish look down
    circle(ctx, '#1f2a3a', x + r * 0.28, y + r * look, r * 0.58);
    circle(ctx, '#ffffff', x + r * 0.12, y + r * (look - 0.27), r * 0.2);
    if (sad > 0.05) {
      // droopy lid: lower at the back of the eye, higher at the front
      ctx.fillStyle = lid;
      const drop = sad * r * 0.9;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.2, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y - r + drop * 0.55);
      ctx.lineTo(x - r * 1.2, y - r + drop * 1.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.strokeStyle = '#1f2a3a';
    ctx.lineWidth = r * 0.22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y);
    ctx.quadraticCurveTo(x, y + r * 0.35, x + r * 0.8, y);
    ctx.stroke();
  }
}

export function smile(ctx, x, y, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - w * 0.15);
  ctx.quadraticCurveTo(x, y + w * 0.35, x + w * 0.3, y - w * 0.25);
  ctx.stroke();
}

// ---------- a fish's own looks (set by geneArt.js, neutral for everything else) ----------

let finK = 1, tailK = 1, shading = null;
/** Fin and tail size (1 = normal) and `shade(ctx)`, which paints the soft body shading. */
export function setLook(fin = 1, tail = 1, shade = null) { finK = fin; tailK = tail; shading = shade; }
/** Call at the joint of a tail or side fin, before drawing it: it grows from there. */
export const growTail = (ctx) => { if (tailK !== 1) ctx.scale(tailK, tailK); };
export const growFin = (ctx) => { if (finK !== 1) ctx.scale(finK, finK); };
export const finSize = () => finK;
/** Draw a back or belly fin that stands on the height `y`, taller or shorter. */
export function standing(ctx, y, fn) {
  if (finK === 1) { fn(); return; }
  ctx.save(); ctx.translate(0, y); ctx.scale(1, finK); ctx.translate(0, -y);
  fn();
  ctx.restore();
}
/** Paint the shading once, inside the current clip. */
export function shadeHere(ctx) {
  if (!shading) return;
  const fn = shading; shading = null;
  ctx.save(); fn(ctx); ctx.restore();
}

/**
 * Run `fn` clipped to the current body path builder. The first such shape of a
 * fish is its body and gets the shading, under the species' own pattern; pass
 * `isBody` false for a shape that comes before the body.
 */
export function clipped(ctx, bodyPath, fn, isBody = true) {
  ctx.save();
  bodyPath();
  ctx.clip();
  if (isBody) shadeHere(ctx);
  fn();
  ctx.restore();
}
