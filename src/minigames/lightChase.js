/**
 * Light chase: drag a glowing orb around the tank and the fish chase it.
 * A fish that catches the light scores a point (if the light is moving),
 * and different fish catching it in a row build a combo.
 */
import { Minigame } from './base.js';
import { rand } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from '../sim/behaviour.js';

export class LightChase extends Minigame {
  static id = 'chase';
  static title = 'Light chase';
  static blurb = 'Lead a glowing light around and let your fish chase it.';
  static howTo = 'Drag your finger to lead the light. Fish score when they catch it, but only while it keeps moving. Different fish in a row make a combo!';
  static duration = 40;

  begin() {
    this.orb = { x: this.worldW / 2, y: 380, vx: 0, vy: 0 };
    this.target = null;
    this.trail = [];
    this.bursts = [];
    this.lastCatcher = null;
    this.lastCatchT = -9;
    this.combo = 0;
    this.still = 0;
    this.offsets = new Map();
    for (const f of this.state.fish) this.offsets.set(f.id, { a: rand(0, TAU), r: rand(10, 50), sp: rand(1.3, 1.9), cool: 0 });
  }

  starThresholds() {
    const n = clamp(this.state.fish.length, 1, 8);
    const k = clamp(n / 3, 0.6, 2);
    return [4, 10, 18].map((v) => Math.round(v * k));
  }

  down(w) { this.target = w; }
  move(w) { if (this.target) this.target = w; }
  up() { this.target = null; }

  update(dt, t) {
    const o = this.orb;
    // without a finger the light drifts on a lazy loop so fish still have something to chase
    const tx = this.target ? this.target.x : this.worldW / 2 + Math.cos(t * 0.6) * this.worldW * 0.3;
    const ty = this.target ? this.target.y : 380 + Math.sin(t * 0.9) * 150;
    const nx = damp(o.x, clamp(tx, 40, this.worldW - 40), 9, dt);
    const ny = damp(o.y, clamp(ty, SWIM_TOP + 10, SAND_Y - 30), 9, dt);
    if (dt > 0) { o.vx = (nx - o.x) / dt; o.vy = (ny - o.y) / dt; }
    o.x = nx; o.y = ny;
    const speed = Math.hypot(o.vx, o.vy);
    this.still = speed < 35 ? this.still + dt : 0;
    this.idle = this.target ? 0 : (this.idle || 0) + dt;
    this.hint = this.idle > 2 ? 'Drag your finger to lead the light' : this.still > 1.5 && this.target ? 'Keep it moving!' : this.combo >= 2 ? `Combo ×${this.combo}` : '';

    if (dt > 0) {
      this.trail.push({ x: o.x, y: o.y, a: 1 });
      if (this.trail.length > 18) this.trail.shift();
      for (const p of this.trail) p.a -= dt * 2.5;
    }

    for (const f of this.state.fish) {
      if (f.m.goalBy && f.m.goalBy !== 'game') continue; // e.g. courting
      const off = this.offsets.get(f.id) || { a: 0, r: 20, sp: 1.5, cool: 0 };
      off.cool -= dt;
      off.a += dt * 1.3;
      const r = off.cool > 0 ? 160 : off.r;     // just caught it: swim off for a moment
      this.steer(f, { x: o.x + Math.cos(off.a) * r, y: o.y + Math.sin(off.a) * r * 0.6, speed: off.sp });
      if (dt <= 0 || off.cool > 0) continue;
      const m = f.m;
      const mouthX = m.x + m.facing * 30 * m.size;
      if (Math.hypot(o.x - mouthX, o.y - m.y) < 26 + 22 * m.size) {
        off.cool = 1.6;
        if (speed < 35 || !this.target) continue; // only a light you're leading (and moving) counts
        const fresh = this.lastCatcher !== f.id && t - this.lastCatchT < 3;
        this.combo = fresh ? this.combo + 1 : 1;
        this.score += 1 + (this.combo >= 3 ? 1 : 0);
        this.lastCatcher = f.id;
        this.lastCatchT = t;
        m.pulse = 1;
        this.bursts.push({ x: o.x, y: o.y, t: 0 });
        this.game.events.emit('minigame:point');
      }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].t += dt;
      if (this.bursts[i].t > 0.6) this.bursts.splice(i, 1);
    }
  }

  draw(ctx, t) {
    const o = this.orb;
    if (!o) return;
    for (const p of this.trail) {
      if (p.a <= 0) continue;
      ctx.fillStyle = `rgba(255,248,190,${p.a * 0.25})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10 * p.a + 4, 0, TAU); ctx.fill();
    }
    const pulse = 1 + Math.sin(t * 8) * 0.08;
    const g = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, 46 * pulse);
    g.addColorStop(0, 'rgba(255,255,235,1)');
    g.addColorStop(0.25, 'rgba(255,240,150,0.9)');
    g.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(o.x, o.y, 46 * pulse, 0, TAU); ctx.fill();
    for (const b of this.bursts) {
      const k = b.t / 0.6;
      ctx.strokeStyle = `rgba(255,245,170,${1 - k})`;
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(b.x, b.y, 20 + 50 * k, 0, TAU); ctx.stroke();
    }
  }
}
