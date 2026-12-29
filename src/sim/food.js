/**
 * Food particles: dropped by the player, sink through the water with a gentle
 * wobble, settle on the sand, and slowly dissolve if nobody eats them.
 */
import { rand } from '../core/rng.js';
import { damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';

import { PREMIUM_FOODS } from '../data/upgrades.js';

export const FOODS = {
  flakes: { id: 'flakes', name: 'Basic Flakes', nutrition: 14, colors: ['#e8833a', '#f2b14a', '#d8602f'], sink: 32, shape: 'flake' },
};
for (const pf of PREMIUM_FOODS) {
  FOODS[pf.id] = { id: pf.id, name: pf.name, nutrition: pf.nutrition, colors: pf.colors, sink: 40, shape: pf.id === 'golden' ? 'flake' : 'pellet', premium: pf };
}

const MAX_FOOD = 90;
const LIFE_ON_SAND = 25;
/** Cleanliness lost when one piece of food rots on the sand uneaten (before the filter). */
export const ROT_DIRT = 0.6;

let nextFoodId = 1;

export class FoodSystem {
  constructor() { this.items = []; }

  /** Drop a small pinch of food at world position (x, y). Returns number dropped. */
  /** `auto`: dropped by a helper, so it never counts as overfeeding when it rots. */
  /** `glide`: x to drift to along the surface before sinking (from the auto-feeder). */
  drop(x, y, type = 'flakes', count = 3, auto = false, glide = null) {
    const def = FOODS[type];
    let n = 0;
    for (let i = 0; i < count && this.items.length < MAX_FOOD; i++) {
      this.items.push({
        id: nextFoodId++,
        type,
        x: x + rand(-22, 22),
        y: y + rand(-8, 8),
        vx: rand(-14, 14),
        vy: rand(-6, 10),
        rot: rand(0, Math.PI * 2),
        vr: rand(-2, 2),
        ph: rand(0, Math.PI * 2),
        r: rand(6, 8.5),
        color: def.colors[i % def.colors.length],
        shape: def.shape,
        glow: def.id === 'golden',
        nutrition: def.nutrition,
        sink: def.sink * rand(0.85, 1.15),
        restY: SAND_Y - 2 + rand(0, 16),
        landed: false,
        auto,
        glide: glide === null ? null : glide + rand(-50, 50),
        life: LIFE_ON_SAND,
        age: 0,
      });
      n++;
    }
    return n;
  }

  remove(item) {
    const i = this.items.indexOf(item);
    if (i >= 0) this.items.splice(i, 1);
  }

  update(dt, t) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const f = this.items[i];
      f.age += dt;
      if (f.glide !== null) {
        f.x = damp(f.x, f.glide, 2.4, dt); f.y += 9 * dt; f.rot += f.vr * dt;
        if (Math.abs(f.x - f.glide) < 40) f.glide = null;
      } else if (!f.landed) {
        f.vy = damp(f.vy, f.sink, 1.5, dt);
        f.vx = damp(f.vx, Math.sin(t * 1.8 + f.ph) * 10, 1.2, dt);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rot += f.vr * dt;
        if (f.y >= f.restY) { f.y = f.restY; f.landed = true; }
      } else {
        f.life -= dt;
        if (f.life <= 0) { this.items.splice(i, 1); this.onRot?.(f); }
      }
    }
  }

  draw(ctx) {
    for (const f of this.items) {
      const a = f.landed ? Math.min(1, f.life / 4) : Math.min(1, f.age * 6);
      if (a < 1) ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      if (f.glow) {
        ctx.fillStyle = 'rgba(255,240,150,0.35)';
        ctx.beginPath(); ctx.arc(0, 0, f.r * 1.9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = f.color;
      if (f.shape === 'pellet') {
        ctx.beginPath();
        ctx.ellipse(0, 0, f.r * 0.95, f.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(-f.r * 0.3, -f.r * 0.25, f.r * 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (a < 1) ctx.globalAlpha = 1;
        continue;
      }
      ctx.beginPath();
      // irregular little flake
      ctx.moveTo(-f.r, -f.r * 0.4);
      ctx.lineTo(f.r * 0.2, -f.r * 0.8);
      ctx.lineTo(f.r, -f.r * 0.1);
      ctx.lineTo(f.r * 0.4, f.r * 0.7);
      ctx.lineTo(-f.r * 0.7, f.r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-f.r * 0.4, -f.r * 0.4, f.r * 0.5, f.r * 0.3);
      ctx.restore();
      if (a < 1) ctx.globalAlpha = 1;
    }
  }
}
