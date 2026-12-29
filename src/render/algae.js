/**
 * Algae on the front glass. Grows in blotches (from the corners and the bottom
 * first) as tank cleanliness drops, and goes where the snails are. Drawn on a low-resolution offscreen canvas
 * so the glass-cleaning minigame can wipe it away with the finger.
 */
import { makeRng } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';

const RES = 1 / 3;     // offscreen resolution relative to world units
const BLOBS = 90;

/** How much of the glass is covered (0..1) at a cleanliness value. */
export const algaeLevel = (cleanliness) => clamp((92 - cleanliness) / 92, 0, 1);
/** Number of algae blobs drawn at a cleanliness value (0 = the glass looks clean). */
export const visibleAlgae = (cleanliness) => Math.round(algaeLevel(cleanliness) * 90);

export class AlgaeLayer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.count = -1;
    this.worldW = 0;
    this.blobs = [];
    this.alive = []; // the blotches on the glass now
  }

  layout(worldW) {
    if (worldW === this.worldW) return;
    this.worldW = worldW;
    this.canvas.width = Math.ceil(worldW * RES);
    this.canvas.height = Math.ceil(900 * RES);
    const rng = makeRng(4242);
    this.blobs = [];
    for (let i = 0; i < BLOBS; i++) {
      // early blobs hug the corners and the bottom edge, later ones fill in
      const k = i / BLOBS;
      let x, y;
      if (k < 0.35) {
        const corner = rng.int(0, 3);
        x = corner % 2 ? worldW - rng.range(0, 260) : rng.range(0, 260);
        y = corner < 2 ? 900 - rng.range(0, 300) : rng.range(0, 220);
      } else if (k < 0.6) {
        x = rng.range(0, worldW);
        y = 900 - rng.range(0, 240);
      } else {
        x = rng.range(0, worldW);
        y = rng.range(0, 900);
      }
      const circles = [];
      const n = rng.int(3, 7);
      for (let j = 0; j < n; j++) {
        circles.push({ x: x + rng.range(-60, 60), y: y + rng.range(-45, 45), r: rng.range(14, 52) });
      }
      this.blobs.push({ circles, shade: rng.range(0, 1), x: clamp(x, 50, worldW - 50), y: clamp(y, 60, 850) });
    }
    this.count = -1;
  }

  /**
   * Redraw for a cleanliness value (only when the visible amount changes).
   * With `eaters` ({x, y} of the snails) the blotch nearest to one of them goes first.
   */
  update(cleanliness, worldW, force = false, eaters = []) {
    this.layout(worldW);
    const count = Math.round(algaeLevel(cleanliness) * BLOBS);
    if (count === this.count && !force) return;
    // a big jump means another tank or a finished cleaning game: start from the usual order
    if (this.count < 0 || Math.abs(count - this.count) > 5) this.alive = this.blobs.slice(0, count);
    while (this.alive.length > count) {
      let at = this.alive.length - 1, best = Infinity;
      for (const e of eaters) this.alive.forEach((b, i) => { const d = Math.hypot(b.x - e.x, b.y - e.y); if (d < best) { best = d; at = i; } });
      this.alive.splice(at, 1);
    }
    while (this.alive.length < count) this.alive.push(this.blobs.find((b) => !this.alive.includes(b)));
    this.count = count;
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!count) return;
    g.setTransform(RES, 0, 0, RES, 0, 0);
    // soft overall film
    g.fillStyle = `rgba(110,160,70,${0.05 + 0.13 * (count / BLOBS)})`;
    g.fillRect(0, 0, worldW, 900);
    for (const b of this.alive) {
      const c1 = b.shade < 0.5 ? 'rgba(96,150,62,0.34)' : 'rgba(120,168,74,0.30)';
      g.fillStyle = c1;
      for (const c of b.circles) { g.beginPath(); g.arc(c.x, c.y, c.r, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(70,120,50,0.22)';
      for (const c of b.circles) { g.beginPath(); g.arc(c.x + c.r * 0.2, c.y + c.r * 0.15, c.r * 0.45, 0, TAU); g.fill(); }
    }
  }

  /** Wipe a circle of algae away (world coordinates). Returns nothing; read coverage() after. */
  wipe(x, y, r) {
    const g = this.ctx;
    g.save();
    g.setTransform(RES, 0, 0, RES, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.restore();
  }

  /** Fraction (0..1) of sample points that still show algae. */
  coverage() {
    const { width: w, height: h } = this.canvas;
    if (!w || !h) return 0;
    const data = this.ctx.getImageData(0, 0, w, h).data;
    let on = 0, total = 0;
    for (let y = 2; y < h; y += 6) {
      for (let x = 2; x < w; x += 6) {
        total++;
        if (data[(y * w + x) * 4 + 3] > 60) on++; // the thin film alone stays below this
      }
    }
    return total ? on / total : 0;
  }

  draw(ctx) {
    if (this.count <= 0 && !this.dirtyWipe) return;
    ctx.drawImage(this.canvas, 0, 0, this.worldW, 900);
  }
}
