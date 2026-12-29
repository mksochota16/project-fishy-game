/**
 * Bubble pop: on every beat a fish blows a bubble. Tap bubbles to pop them;
 * popping right on the beat is "Perfect" and keeps the combo going.
 * Bubbles that escape to the surface break the combo.
 */
import { Minigame } from './base.js';
import { rand, pick, chance } from '../core/rng.js';
import { TAU } from '../core/util.js';

const PERFECT = 0.12; // share of a beat, either side of it

/** Is a tap `beatT` seconds into a beat of `beatLen` seconds right on the beat? */
export const isPerfect = (beatT, beatLen) => Math.min(beatT, beatLen - beatT) <= PERFECT * beatLen;

export class BubblePop extends Minigame {
  static id = 'bubbles';
  static title = 'Bubble pop';
  static blurb = 'Your fish blow bubbles to a beat. Pop them in time!';
  static howTo = 'On every drum beat a fish blows a bubble. Tap bubbles to pop them. Pop right on the beat for a Perfect, and golden bubbles are worth extra. Don\'t let them reach the surface!';
  static duration = 35;
  static ownBeat = true;

  begin() {
    this.bubbles = [];
    this.pops = [];
    this.beatT = 0;
    this.beatLen = 0.8;
    this.beats = 0;
    this.combo = 0;
    this.flash = null;
  }

  starThresholds() { return [18, 38, 65]; }

  update(dt, t) {
    if (dt <= 0) return;
    // the beat speeds up over the round
    this.beatLen = 0.8 - 0.3 * Math.min(1, this.time / 30);
    this.beatT += dt;
    if (this.beatT >= this.beatLen) {
      this.beatT -= this.beatLen;
      this.beats++;
      this.game.events.emit('minigame:beat', this.beats);
      this.blow();
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t += dt;
      b.y -= b.vy * dt;
      b.x = b.x0 + Math.sin(b.t * 2.4 + b.ph) * 14;
      if (b.y < 30) {
        this.bubbles.splice(i, 1);
        if (this.combo >= 3) this.flash = { text: 'Combo lost', t: 0, x: b.x, y: 70 };
        this.combo = 0;
      }
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      this.pops[i].t += dt;
      if (this.pops[i].t > 0.7) this.pops.splice(i, 1);
    }
    if (this.flash) { this.flash.t += dt; if (this.flash.t > 0.9) this.flash = null; }
    this.hint = this.combo >= 3 ? `Combo ×${this.combo}` : '';
  }

  blow() {
    const fish = this.state.fish;
    if (!fish.length) return;
    const f = pick(fish);
    const m = f.m;
    m.pulse = 1;
    const golden = chance(0.08);
    this.bubbles.push({
      x0: m.x + m.facing * 34 * m.size, x: m.x, y: m.y - 6,
      r: golden ? 36 : rand(30, 38), vy: rand(80, 115) * (1 + this.time / 60),
      t: 0, ph: rand(0, TAU), golden,
    });
  }

  down(w) {
    let best = null, bestD = Infinity;
    for (const b of this.bubbles) {
      const d = Math.hypot(b.x - w.x, b.y - w.y);
      if (d < b.r + 22 && d < bestD) { best = b; bestD = d; }
    }
    if (!best) return;
    this.bubbles.splice(this.bubbles.indexOf(best), 1);
    const perfect = isPerfect(this.beatT, this.beatLen);
    this.combo++;
    const pts = (best.golden ? 3 : 1) + (perfect ? 1 : 0) + Math.min(2, Math.floor(this.combo / 8));
    this.score += pts;
    this.pops.push({ x: best.x, y: best.y, r: best.r, t: 0, text: perfect ? 'Perfect!' : `+${pts}`, golden: best.golden });
    this.game.events.emit('minigame:pop');
  }

  draw(ctx, t) {
    if (!this.bubbles) return;
    // beat pulse ring at the top centre
    const k = this.beatT / this.beatLen;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(this.worldW / 2, 120, 18 + 40 * k, 0, TAU); ctx.stroke();

    for (const b of this.bubbles) {
      ctx.fillStyle = b.golden ? 'rgba(255,214,90,0.35)' : 'rgba(220,250,255,0.25)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = b.golden ? 'rgba(255,196,40,0.95)' : 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.22, b.r * 0.13, -0.6, 0, TAU); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.font = '900 26px ui-rounded, "Nunito", system-ui, sans-serif';
    for (const p of this.pops) {
      const k2 = p.t / 0.7;
      ctx.strokeStyle = `rgba(255,255,255,${1 - k2})`;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const r1 = p.r * (0.6 + k2), r2 = p.r * (0.9 + k2 * 1.4);
        ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); ctx.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2); ctx.stroke();
      }
      ctx.fillStyle = p.golden ? `rgba(255,190,40,${1 - k2})` : `rgba(255,255,255,${1 - k2})`;
      ctx.fillText(p.text, p.x, p.y - 20 - 30 * k2);
    }
    if (this.flash) {
      ctx.fillStyle = `rgba(255,120,120,${1 - this.flash.t / 0.9})`;
      ctx.fillText(this.flash.text, this.flash.x, this.flash.y);
    }
  }
}
