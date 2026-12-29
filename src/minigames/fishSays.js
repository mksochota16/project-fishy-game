/**
 * Fish says: four of your fish line up on coloured spots (shells stand in
 * if you have fewer than four). They light up in a sequence; repeat it by
 * tapping them. Each round adds one step. One mistake ends the game.
 */
import { Minigame } from './base.js';
import { randInt } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { drawPopText } from '../render/minigameArt.js';

/** Each spot has its own little move (see TrickSystem.animate). */
export const MOVES = ['hop', 'spin', 'puff', 'wave'];
const COLORS = ['#ff5d8f', '#ffc83d', '#5fd36a', '#4fb3e8'];

export class FishSays extends Minigame {
  static id = 'says';
  static title = 'Fish says';
  static blurb = 'Watch your fish light up in order, then repeat it.';
  static howTo = 'Four fish take their places on coloured spots. Each one has its own note and move. Watch and listen to which ones light up, then tap them in the same order. Every round adds one more. One wrong tap and the game is over.';
  static duration = 0;
  static unlockLevel = 5;

  begin() {
    const fish = [...this.state.fish].sort((a, b) => (b.growth - a.growth) || (b.friendship - a.friendship)).slice(0, 4);
    const W = this.worldW;
    this.pads = COLORS.map((color, i) => ({
      color, x: W * (0.2 + i * 0.2), y: i % 2 ? 430 : 360, fish: fish[i] || null, lit: 0,
    }));
    for (const p of this.pads) if (!p.fish) p.y = SAND_Y - 20;
    this.seq = [randInt(0, 3)];
    this.phase = 'show';
    this.idx = 0;
    this.timer = 1.2;
    this.lit = -1;
    this.pops = [];
    this.hint = 'Watch closely…';
  }

  participants() { return this.pads ? this.pads.map((p) => p.fish).filter(Boolean) : []; }
  starThresholds() { return [4, 7, 10]; }

  flash(i) {
    const p = this.pads[i];
    p.lit = 1;
    if (p.fish) {
      const m = p.fish.m;
      Object.assign(m, { pulse: 1, roll: 0, trickY: 0, trickSX: 1 });
      m.trick = { id: MOVES[i], t: 0, dur: 0.5, y0: m.y };
    }
    this.game.events.emit('minigame:note', i);
  }

  down(w) {
    if (this.phase !== 'input') return;
    let best = -1, bd = 110;
    this.pads.forEach((p, i) => { const d = Math.hypot(w.x - p.x, w.y - p.y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    this.flash(best);
    if (best !== this.seq[this.idx]) {
      this.phase = 'over';
      this.hint = 'Oops!';
      this.pops.push({ x: this.pads[best].x, y: this.pads[best].y - 80, text: 'Oops!', t: 1.2, color: '#ffb3b3' });
      this.game.events.emit('minigame:miss');
      this.timer = 1.2;
      return;
    }
    this.idx++;
    if (this.idx >= this.seq.length) {
      this.score = this.seq.length;
      this.pops.push({ x: this.worldW / 2, y: 220, text: `${this.seq.length} in a row!`, t: 1.1 });
      this.game.events.emit('minigame:point');
      this.seq.push(randInt(0, 3));
      this.phase = 'pause';
      this.timer = 0.9;
      this.hint = 'Nice! Watch again…';
    }
  }

  update(dt, t) {
    if (!this.pads) return;
    for (const p of this.pads) {
      if (p.fish && this.game.fishById(p.fish.id)) this.steer(p.fish, { x: p.x, y: p.y, speed: 1.6 });
      p.lit = Math.max(0, p.lit - dt * 2.2);
    }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    if (dt <= 0) return;
    this.timer -= dt;
    const step = Math.max(0.32, 0.7 - this.seq.length * 0.03);
    if (this.phase === 'pause' && this.timer <= 0) { this.phase = 'show'; this.idx = 0; this.timer = 0.3; }
    else if (this.phase === 'show' && this.timer <= 0) {
      if (this.idx < this.seq.length) { this.flash(this.seq[this.idx]); this.idx++; this.timer = step; }
      else { this.phase = 'input'; this.idx = 0; this.hint = 'Your turn!'; }
    } else if (this.phase === 'over' && this.timer <= 0) this.finished = true;
  }

  draw(ctx, t) {
    if (!this.pads) return;
    for (const p of this.pads) {
      ctx.save();
      ctx.translate(p.x, p.fish ? p.y + 70 : p.y);
      // coloured spot on the water / shell on the sand
      ctx.globalAlpha = 0.45 + p.lit * 0.55;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 60 + p.lit * 12, 14 + p.lit * 4, 0, 0, TAU); ctx.fill();
      ctx.restore();
      if (!p.fish) {
        // a scallop shell stands in for a missing fish
        ctx.save();
        ctx.translate(p.x, p.y - Math.sin(p.lit * Math.PI) * 22);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-34, -46, 0, -48); ctx.quadraticCurveTo(34, -46, 34, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4, -2); ctx.lineTo(i * 14, -42); ctx.stroke(); }
        ctx.restore();
      }
      if (p.lit > 0) {
        const fx = p.fish ? p.fish.m.x : p.x, fy = p.fish ? p.fish.m.y : p.y - 24;
        ctx.save();
        ctx.globalAlpha = p.lit;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(fx, fy, 64 + (1 - p.lit) * 24, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
  }
}
