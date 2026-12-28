/**
 * Light chase: the tank goes dark and you carry a lantern. It floats a
 * little above your finger, so your thumb never hides it. Glowing plankton
 * drifts in; fish only notice plankton inside the lantern's light, so lead
 * them to it before it fades. Different fish eating in a row build a combo,
 * and each round has a small bonus goal.
 */
import { Minigame } from './base.js';
import { rand, chance, pick } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from '../sim/behaviour.js';

const LIFT = 115;          // lantern height above the finger (world units)
const LIGHT_R = 250;       // fish see plankton inside this radius
const GOAL_BONUS = 5;

const GOALS = [
  { id: 'feed3', text: 'Goal: feed 3 different fish', done: (g) => g.eaters.size >= 3 },
  { id: 'big', text: 'Goal: catch a big glowing cluster', done: (g) => g.bigs >= 1 },
  { id: 'combo', text: 'Goal: make a ×3 combo', done: (g) => g.bestCombo >= 3 },
  { id: 'ten', text: 'Goal: catch 10 plankton', done: (g) => g.eaten >= 10 },
];

export class LightChase extends Minigame {
  static id = 'chase';
  static title = 'Light chase';
  static blurb = 'Carry a lantern through the dark and lead your fish to glowing plankton.';
  static howTo = 'The tank goes dark. Drag anywhere: the lantern floats just above your finger. Fish only see plankton inside its light, so bring the light to the plankton before it fades. Big clusters are worth 3, and different fish eating in a row make a combo!';
  static duration = 40;

  begin() {
    this.orb = { x: this.worldW / 2, y: 360 };
    this.finger = null;
    this.plankton = [];
    this.bursts = [];
    this.spawnT = 0.4;
    this.lastEater = null;
    this.lastEatT = -9;
    this.combo = 0;
    this.bestCombo = 0;
    this.eaters = new Set();
    this.bigs = 0;
    this.eaten = 0;
    this.goal = pick(this.state.fish.length >= 3 ? GOALS : GOALS.filter((g) => g.id !== 'feed3'));
    this.goalDone = false;
    this.goalFlash = 0;
    this.dark = 0;
    this.idle = 0;
    // a few to start so there's something to do right away
    for (let i = 0; i < 3; i++) this.spawn(false);
  }

  starThresholds() {
    const n = clamp(this.state.fish.length, 1, 8);
    const k = clamp(0.65 + n * 0.1, 0.75, 1.25);
    return [10, 22, 36].map((v) => Math.round(v * k));
  }

  spawn(big = chance(0.12)) {
    const W = this.worldW;
    this.plankton.push({
      x: rand(90, W - 90), y: rand(SWIM_TOP + 70, SAND_Y - 70),
      vx: rand(-14, 14), vy: rand(-8, 8),
      big, life: big ? 7.5 : rand(6, 7.5), age: 0,
      ph: rand(0, TAU), dots: Array.from({ length: big ? 9 : 5 }, () => ({ a: rand(0, TAU), r: rand(3, big ? 22 : 13), s: rand(0.6, 1.4) })),
    });
  }

  // the lantern sits above the finger (and is kept inside the tank)
  place(w) {
    this.finger = w;
    this.orbTarget = { x: clamp(w.x, 40, this.worldW - 40), y: clamp(w.y - LIFT, SWIM_TOP + 10, SAND_Y - 50) };
  }
  down(w) { this.place(w); }
  move(w) { if (this.finger) this.place(w); }
  up() { this.finger = null; }

  update(dt, t) {
    this.dark = Math.min(1, this.dark + dt * 1.5);
    const o = this.orb;
    if (this.orbTarget) {
      o.x = damp(o.x, this.orbTarget.x, 12, dt);
      o.y = damp(o.y, this.orbTarget.y, 12, dt);
    }
    this.idle = this.finger ? 0 : this.idle + dt;
    this.goalFlash = Math.max(0, this.goalFlash - dt);

    // plankton drifts in, wanders and fades
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.plankton.length < 7) {
      this.spawnT = rand(0.9, 1.5);
      this.spawn();
    }
    for (let i = this.plankton.length - 1; i >= 0; i--) {
      const p = this.plankton[i];
      p.age += dt;
      p.x = clamp(p.x + p.vx * dt + Math.sin(t * 0.8 + p.ph) * 6 * dt, 40, this.worldW - 40);
      p.y = clamp(p.y + p.vy * dt + Math.cos(t * 0.7 + p.ph) * 5 * dt, SWIM_TOP + 30, SAND_Y - 40);
      if (p.age >= p.life) this.plankton.splice(i, 1);
    }

    // fish: inside the light they go for the nearest lit plankton, else drift towards the light
    const lit = this.plankton.filter((p) => Math.hypot(p.x - o.x, p.y - o.y) < LIGHT_R);
    const taken = new Set();
    for (const f of this.state.fish) {
      if (f.m.goalBy && f.m.goalBy !== 'game') continue; // e.g. courting
      const m = f.m;
      const inLight = Math.hypot(m.x - o.x, m.y - o.y) < LIGHT_R + 60 * m.size;
      let target = null, best = Infinity;
      if (inLight) {
        for (const p of lit) {
          if (taken.has(p)) continue;
          const d = Math.hypot(p.x - m.x, p.y - m.y);
          if (d < best) { best = d; target = p; }
        }
      }
      if (target) {
        taken.add(target);
        this.steer(f, { x: target.x - m.facing * 20 * m.size, y: target.y, speed: 2 });
        if (dt > 0 && Math.hypot(target.x - (m.x + m.facing * 30 * m.size), target.y - m.y) < 24 + 16 * m.size) this.eat(f, target, t);
      } else {
        // curious, but slow in the dark
        const a = t * 0.7 + (f.id.charCodeAt(0) || 0);
        this.steer(f, { x: o.x + Math.cos(a) * 140, y: o.y + 60 + Math.sin(a) * 60, speed: inLight ? 1.1 : 0.7 });
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].t += dt;
      if (this.bursts[i].t > 0.7) this.bursts.splice(i, 1);
    }
    if (!this.goalDone && this.goal.done(this)) {
      this.goalDone = true;
      this.goalFlash = 2;
      this.score += GOAL_BONUS;
      this.bursts.push({ x: o.x, y: o.y, t: 0, text: `Goal! +${GOAL_BONUS}` });
      this.game.events.emit('minigame:point');
    }
    this.hint = this.idle > 2.5 ? 'Drag anywhere: the lantern floats above your finger'
      : this.goalFlash > 0 ? 'Goal done!'
      : this.combo >= 2 ? `Combo ×${this.combo}`
      : this.goalDone ? 'Lead the light to the glowing plankton' : this.goal.text;
  }

  eat(f, p, t) {
    const i = this.plankton.indexOf(p);
    if (i < 0) return;
    this.plankton.splice(i, 1);
    const fresh = this.lastEater !== f.id && t - this.lastEatT < 2.5;
    this.combo = fresh ? this.combo + 1 : 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const pts = (p.big ? 3 : 1) + (this.combo >= 3 ? 1 : 0);
    this.score += pts;
    this.eaten++;
    if (p.big) this.bigs++;
    this.eaters.add(f.id);
    this.lastEater = f.id;
    this.lastEatT = t;
    f.m.pulse = 1;
    this.bursts.push({ x: p.x, y: p.y, t: 0, text: `+${pts}`, big: p.big });
    this.game.events.emit('minigame:point');
  }

  draw(ctx, t) {
    const o = this.orb;
    if (!o) return;
    const W = this.worldW, H = 900;
    // darkness with a pool of light around the lantern
    const pulse = 1 + Math.sin(t * 3) * 0.03;
    const g = ctx.createRadialGradient(o.x, o.y, LIGHT_R * 0.35, o.x, o.y, LIGHT_R * 1.35 * pulse);
    g.addColorStop(0, 'rgba(6,22,48,0)');
    g.addColorStop(0.6, `rgba(6,22,48,${0.35 * this.dark})`);
    g.addColorStop(1, `rgba(6,22,48,${0.72 * this.dark})`);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // plankton glows through the dark (brighter inside the light)
    for (const p of this.plankton) {
      const fadeIn = Math.min(1, p.age * 2), fadeOut = Math.min(1, (p.life - p.age) / 1.5);
      const lit = Math.hypot(p.x - o.x, p.y - o.y) < LIGHT_R;
      const a = fadeIn * fadeOut * (lit ? 1 : 0.6);
      const col = p.big ? '255,150,230' : '140,255,220';
      const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.big ? 44 : 28);
      halo.addColorStop(0, `rgba(${col},${0.55 * a})`);
      halo.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.big ? 44 : 28, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
      for (const d of p.dots) {
        const aa = d.a + t * d.s;
        ctx.beginPath(); ctx.arc(p.x + Math.cos(aa) * d.r, p.y + Math.sin(aa) * d.r * 0.8, p.big ? 3.2 : 2.4, 0, TAU); ctx.fill();
      }
      if (fadeOut < 1) { // about to fade: a shrinking ring shows the time left
        ctx.strokeStyle = `rgba(${col},${0.6 * fadeIn})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, (p.big ? 30 : 20) * fadeOut + 6, 0, TAU); ctx.stroke();
      }
    }

    // a soft guide line from the finger to the lantern
    if (this.finger) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,240,180,0.5)';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 9]);
      ctx.beginPath(); ctx.moveTo(this.finger.x, this.finger.y - 30); ctx.lineTo(o.x, o.y + 22); ctx.stroke();
      ctx.restore();
    }
    // the lantern
    const r = 40 * pulse;
    const lg = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, r);
    lg.addColorStop(0, 'rgba(255,255,240,1)');
    lg.addColorStop(0.3, 'rgba(255,238,150,0.95)');
    lg.addColorStop(1, 'rgba(255,215,90,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,190,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); ctx.arc(o.x, o.y, LIGHT_R, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);

    for (const b of this.bursts) {
      const k = b.t / 0.7;
      ctx.strokeStyle = b.big ? `rgba(255,170,235,${1 - k})` : `rgba(170,255,225,${1 - k})`;
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(b.x, b.y, 16 + 46 * k, 0, TAU); ctx.stroke();
      if (b.text) {
        ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
        ctx.font = '900 26px ui-rounded, "Nunito", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.text, b.x, b.y - 26 - 30 * k);
      }
    }
  }
}
