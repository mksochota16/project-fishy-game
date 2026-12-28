/**
 * Bella: a small, short-haired black Pekingese who somehow lives in the lagoon.
 * Drawn in the same flat cartoon style as the fish, facing right, paddling.
 * Looks follow bella-export/BELLA.md: broad round head almost as wide as her
 * body, flat brown muzzle around a black nose, a brown spot above each big
 * shiny eye, round black ears set wide, brown paws, a short upturned tail and,
 * when she is happy, a little pink tongue.
 */
import { fillEll, circle, eyeScaleNow } from './fishKit.js';

export const BELLA_PALETTES = {
  bella: {
    base: {
      fur: '#2b2330', hi: '#4a3c4e', brown: '#9a6236', brownDark: '#6e4224',
      eye: '#0a060a', glint: '#ffffff', tongue: '#e88a9a',
    },
  },
};

export const BELLA_BOUNDS = { bella: { rx: 52, ry: 40 } };

function leg(ctx, p, x, y, swing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.fillStyle = p.fur;
  ctx.beginPath();
  ctx.ellipse(0, 6, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  fillEll(ctx, p.brown, 0, 12, 6.5, 5);      // brown paw, with brown a little way up
  fillEll(ctx, p.brownDark, 0, 14.5, 5, 2.4);
  ctx.restore();
}

function ear(ctx, p, x, y, flap) {
  // soft, rounded ears that hang down at the sides of the head (not perky like a bear's)
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(flap);
  ctx.fillStyle = p.fur;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.quadraticCurveTo(-14, 6, -10, 20);
  ctx.quadraticCurveTo(-2, 26, 6, 18);
  ctx.quadraticCurveTo(8, 4, 4, -6);
  ctx.closePath();
  ctx.fill();
  fillEll(ctx, p.hi, -4, 8, 3, 8, 0.15);
  ctx.restore();
}

function dogEye(ctx, p, x, y, r, blink) {
  r *= eyeScaleNow();
  const open = 1 - blink * 0.9;
  if (open < 0.35) {
    ctx.strokeStyle = p.eye;
    ctx.lineWidth = r * 0.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x, y + r * 0.5, x + r, y);
    ctx.stroke();
    return;
  }
  fillEll(ctx, '#1a1219', x, y, r * 1.12, r * 1.12 * open); // soft rim so the eye reads on black fur
  fillEll(ctx, p.eye, x, y, r, r * open);
  circle(ctx, p.glint, x + r * 0.32, y - r * 0.32 * open, r * 0.34);
  circle(ctx, p.glint, x - r * 0.3, y + r * 0.3 * open, r * 0.14);
}

export function bella(ctx, p, a) {
  const paddle = a.phase || 0;
  const happy = !!a.happy;

  // short upturned tail, wagging (faster when happy)
  ctx.save();
  ctx.translate(-34, -6);
  ctx.rotate(-0.5 + Math.sin(a.t * (happy ? 14 : 6)) * 0.25);
  ctx.fillStyle = p.fur;
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.quadraticCurveTo(-16, -10, -6, -20);
  ctx.quadraticCurveTo(2, -12, 5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // legs behind the body (far side), paddling
  leg(ctx, p, -22, 14, Math.sin(paddle + 1.6) * 0.6);
  leg(ctx, p, 6, 14, Math.sin(paddle + 4.7) * 0.6);

  // small, low body
  fillEll(ctx, p.fur, -8, 6, 31, 20);
  fillEll(ctx, p.hi, -12, -4, 20, 7, -0.1);     // plum-grey sheen on the fur
  fillEll(ctx, p.fur, -8, 10, 28, 13);

  // legs on the near side
  leg(ctx, p, -28, 18, Math.sin(paddle) * 0.7);
  leg(ctx, p, 0, 18, Math.sin(paddle + 3.1) * 0.7);

  // ears set wide at the top corners of the head, flapping gently
  const flap = Math.sin(paddle * 0.5) * 0.18;
  ear(ctx, p, 2, -16, 0.35 + flap);

  // broad, round head: almost as wide as the body
  fillEll(ctx, p.fur, 24, -4, 26, 24);
  fillEll(ctx, p.hi, 18, -20, 14, 5, -0.15);
  ear(ctx, p, 47, -14, -0.35 - flap);

  // brown spots above the eyes
  fillEll(ctx, p.brown, 16, -15, 4.5, 3);
  fillEll(ctx, p.brown, 36, -15, 4.5, 3);

  // big, dark, wide-set eyes with a white glint
  dogEye(ctx, p, 16, -6, 6.2, a.blink || 0);
  dogEye(ctx, p, 36, -6, 6.2, a.blink || 0);

  // short flat brown muzzle around a black nose
  fillEll(ctx, p.brown, 27, 9, 13, 9);
  fillEll(ctx, p.brownDark, 27, 13, 9, 4);
  fillEll(ctx, p.eye, 27, 4, 5, 3.6);
  circle(ctx, 'rgba(255,255,255,0.5)', 25.5, 3, 1.2);

  // mouth, and the little pink tongue when she is happy
  ctx.strokeStyle = p.eye;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 12);
  ctx.quadraticCurveTo(27, 15, 32, 12);
  ctx.stroke();
  if (happy) {
    ctx.fillStyle = p.tongue;
    ctx.beginPath();
    ctx.moveTo(24.5, 13.5);
    ctx.quadraticCurveTo(24.5, 21 + Math.sin(a.t * 8) * 0.8, 27.5, 21 + Math.sin(a.t * 8) * 0.8);
    ctx.quadraticCurveTo(30.5, 21, 30.5, 13.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,60,80,0.6)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(27.5, 14.5);
    ctx.lineTo(27.5, 19);
    ctx.stroke();
  }

  // a sad dog looks down: droop the brows
  if ((a.sad || 0) > 0.3) {
    fillEll(ctx, p.fur, 16, -12, 7, 2.5, 0.3);
    fillEll(ctx, p.fur, 36, -12, 7, 2.5, -0.3);
  }
}

export const BELLA_ART = { bella };
