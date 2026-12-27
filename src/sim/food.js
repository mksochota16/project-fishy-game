/**
 * Food particles: dropped by the player, sink through the water with a gentle
 * wobble, settle on the sand, and slowly dissolve if nobody eats them.
 */
import { rand } from '../core/rng.js';
import { damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';

export const FOODS = {
  flakes: { id: 'flakes', name: 'Basic Flakes', nutrition: 14, colors: ['#e8833a', '#f2b14a', '#d8602f'], sink: 32 },
};

const MAX_FOOD = 90;
const LIFE_ON_SAND = 25;

let nextFoodId = 1;

export class FoodSystem {
  constructor() { this.items = []; }

  /** Drop a small pinch of food at world position (x, y). Returns number dropped. */
  drop(x, y, type = 'flakes', count = 3) {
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
        nutrition: def.nutrition,
        sink: def.sink * rand(0.85, 1.15),
        restY: SAND_Y - 2 + rand(0, 16),
        landed: false,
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
      if (!f.landed) {
        f.vy = damp(f.vy, f.sink, 1.5, dt);
        f.vx = damp(f.vx, Math.sin(t * 1.8 + f.ph) * 10, 1.2, dt);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rot += f.vr * dt;
        if (f.y >= f.restY) { f.y = f.restY; f.landed = true; }
      } else {
        f.life -= dt;
        if (f.life <= 0) this.items.splice(i, 1);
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
      ctx.fillStyle = f.color;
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
