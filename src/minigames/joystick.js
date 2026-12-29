/**
 * On-screen joystick for games that steer a fish. It appears where the
 * thumb lands, and follows the thumb when it slides too far. Games switch it
 * on with `static joystick = true` and read `this.joy.x / .y`: the direction
 * times the strength, so always inside a circle of radius 1.
 * The manager sends it the first touch on its half of the screen. Settings can put
 * it on the right, fix it in the corner, and change its size and sensitivity.
 */
import { TAU, clamp } from '../core/util.js';
import { normalizeStick } from '../data/controls.js';

/** Gentle near the middle, full at the edge: for steering that needs a fine touch. */
export const fine = (v) => Math.sign(v) * Math.abs(v) ** 1.5;
export const unfine = (v) => Math.sign(v) * Math.min(1, Math.abs(v)) ** (1 / 1.5);

const DEAD = 0.1;            // a thumb at rest is never perfectly still

const SIZE = { small: 0.8, medium: 1, large: 1.25 };
const FEEL = { gentle: 1.25, normal: 1, quick: 0.7 }; // thumb travel for full strength, in rings

export class Joystick {
  constructor(r = 110) {
    this.r = r;              // the ring, in world units
    this.travel = r;         // thumb travel for full strength
    this.opts = normalizeStick();
    this.W = 1600; this.H = 900; // the screen it is on
    this.id = null;          // pointer that holds it
    this.base = null;        // centre while it is held
    this.used = false;
    this.x = 0; this.y = 0;
  }

  /** Held, or steered by an autopilot. */
  get held() { return this.id !== null; }

  /** Use the player's options, on a screen with `cssScale` css pixels per world unit. */
  setup(opts, cssScale) {
    this.opts = normalizeStick(opts);
    this.r = stickRadius(cssScale) * SIZE[this.opts.size];
    this.travel = this.r * FEEL[this.opts.feel];
    return this;
  }

  get right() { return this.opts.side === 'right'; }
  get fixed() { return this.opts.place === 'corner'; }

  /** Is this touch for the joystick? On its half, and near it when it stays in the corner. */
  owns(w) {
    if (this.right ? w.x < this.W / 2 : w.x >= this.W / 2) return false;
    const b = this.rest;
    return !this.fixed || Math.hypot(w.x - b.x, w.y - b.y) < this.r * 2.2;
  }

  down(w, id = 0) {
    this.id = id; this.x = 0; this.y = 0; this.used = true;
    this.base = this.fixed ? this.rest : { x: w.x, y: w.y };
    if (this.fixed) this.move(w);
  }

  move(w) {
    if (!this.base) return;
    const b = this.base;
    let dx = w.x - b.x, dy = w.y - b.y;
    const d = Math.hypot(dx, dy);
    const r = this.travel;
    if (d > r && this.fixed) { dx *= r / d; dy *= r / d; }
    else if (d > r) { const k = 1 - r / d; b.x += dx * k; b.y += dy * k; dx -= dx * k; dy -= dy * k; }
    this.set(dx / r, dy / r);
  }

  /** Set the raw thumb position (-1..1 each way), with a small dead zone in the middle. */
  set(x, y) {
    const d = Math.hypot(x, y);
    if (d < DEAD) { this.x = 0; this.y = 0; return; }
    const k = Math.min(1, (d - DEAD) / (1 - DEAD)) / d;
    this.x = x * k; this.y = y * k;
  }

  up() { this.id = null; this.base = null; this.x = 0; this.y = 0; }

  /** Autopilots: head for a point (dx, dy) away, at full strength from `full` on. */
  aim(dx, dy, full = 200) {
    const d = Math.hypot(dx, dy), k = d > 14 ? Math.min(1, d / full) / d : 0;
    this.id ??= 'pilot'; this.used = true;
    this.x = dx * k; this.y = dy * k;
  }

  /** Where the faint one waits: the bottom corner on its side. */
  get rest() { const x = this.r + 70; return { x: this.right ? this.W - x : x, y: this.H - this.r - 60 }; }

  draw(ctx) {
    const b = this.base || this.rest, on = this.held, r = this.r;
    ctx.save();
    ctx.globalAlpha = on ? 0.62 : this.used ? 0.28 : 0.5;
    ctx.fillStyle = 'rgba(8,40,66,0.45)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(i * TAU / 4);
      ctx.beginPath(); ctx.moveTo(r * 0.86, 0); ctx.lineTo(r * 0.68, -r * 0.13); ctx.lineTo(r * 0.68, r * 0.13); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = on ? 0.9 : ctx.globalAlpha;
    ctx.beginPath(); ctx.arc(b.x + this.x * r * 0.62, b.y + this.y * r * 0.62, r * 0.42, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/** Thumb travel in world units: about 9 mm on any screen (`cssScale` = css pixels per world unit). */
export const stickRadius = (cssScale) => clamp(54 / (cssScale || 0.45), 60, 135);
