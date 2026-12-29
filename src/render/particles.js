/**
 * Ambient particles: rising bubble columns and drifting motes.
 */
import { rand, randInt } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { SAND_Y } from './background.js';

export class Particles {
  constructor() {
    this.bubbles = [];
    this.motes = [];
    this.emitters = [];
    this.sprites = new Map();
    this.pxScale = 1;
  }

  /** Called on resize / scene change. `sources` are world x positions where bubble columns rise. */
  setup(worldW, sources, pxScale) {
    this.worldW = worldW;
    this.pxScale = pxScale;
    this.sprites.clear();
    this.emitters = sources.map((s) => ({ x: s.x, y: s.y ?? SAND_Y - 20, timer: rand(0.5, 6) }));
    if (this.motes.length === 0) {
      const n = Math.round(worldW / 40);
      for (let i = 0; i < n; i++) {
        this.motes.push({ x: rand(0, worldW), y: rand(20, SAND_Y), r: rand(1.2, 2.8), a: rand(0.12, 0.35), ph: rand(0, TAU), sp: rand(3, 9) });
      }
    }
    // pre-warm so bubbles are already rising when the tank first appears
    if (this.bubbles.length === 0) {
      for (const e of this.emitters) e.timer = rand(0, 12);
      for (let i = 0; i < 160; i++) this.update(0.1, i * 0.1);
    }
  }

  spawnBubble(x, y, r, delay = 0) {
    this.bubbles.push({ x, y, r, x0: x, delay, ph: rand(0, TAU), wob: rand(3, 8), vy: -(26 + r * 3.2) * rand(0.9, 1.15) });
  }

  update(dt, t) {
    for (const e of this.emitters) {
      e.timer -= dt;
      if (e.timer <= 0) {
        e.timer = rand(4, 9);
        const n = randInt(5, 11);
        for (let i = 0; i < n; i++) {
          this.spawnBubble(e.x + rand(-14, 14), e.y, rand(3.5, 12), i * rand(0.22, 0.4));
        }
      }
    }
    if (Math.random() < dt * 0.6) this.spawnBubble(rand(0, this.worldW), SAND_Y - 5, rand(2.5, 6));

    const bs = this.bubbles;
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i];
      if (b.delay > 0) { b.delay -= dt; continue; }
      b.y += b.vy * dt;
      if (this.flow) b.x0 += this.flow * dt;
      b.x = b.x0 + Math.sin(t * 2.2 + b.ph) * b.wob * (1 - b.y / SAND_Y * 0.3);
      if (b.y < -20) bs.splice(i, 1);
    }
    for (const m of this.motes) {
      m.x += (Math.sin(t * 0.3 + m.ph) * m.sp + (this.flow || 0) * 1.6) * dt;
      m.y += Math.cos(t * 0.23 + m.ph) * m.sp * 0.6 * dt - 1.5 * dt;
      if (m.y < 10) m.y = SAND_Y - 10;
      if (m.x < 0) m.x += this.worldW; else if (m.x > this.worldW) m.x -= this.worldW;
    }
  }

  bubbleSprite(r) {
    const key = Math.round(r * 2);
    let s = this.sprites.get(key);
    if (s) return s;
    const rr = key / 2;
    const px = Math.ceil((rr + 2) * 2 * this.pxScale);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.scale(this.pxScale, this.pxScale);
    const cx = rr + 2;
    g.fillStyle = 'rgba(215,250,255,0.35)';
    g.beginPath(); g.arc(cx, cx, rr, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = Math.max(1, rr * 0.16);
    g.beginPath(); g.arc(cx, cx, rr - g.lineWidth / 2, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.ellipse(cx - rr * 0.38, cx - rr * 0.38, rr * 0.28, rr * 0.18, -0.7, 0, TAU); g.fill();
    s = { canvas: c, size: (rr + 2) * 2 };
    this.sprites.set(key, s);
    return s;
  }

  drawMotes(ctx) {
    ctx.fillStyle = '#ffffff';
    for (const m of this.motes) {
      ctx.globalAlpha = m.a;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawBubbles(ctx) {
    for (const b of this.bubbles) {
      if (b.delay > 0) continue;
      const s = this.bubbleSprite(b.r);
      const fade = b.y < 60 ? Math.max(0, b.y / 60) : 1;
      if (fade < 1) ctx.globalAlpha = fade;
      ctx.drawImage(s.canvas, b.x - s.size / 2, b.y - s.size / 2, s.size, s.size);
      if (fade < 1) ctx.globalAlpha = 1;
    }
  }
}
