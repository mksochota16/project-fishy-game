/**
 * Shell memory: a fish hides a pearl under one of the shells, the shells
 * shuffle, and you tap the one with the pearl. Every round adds speed and,
 * from round 3, more shells. Two wrong guesses end the game.
 */
import { Minigame } from './base.js';
import { rand, randInt, pick } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';

const MAX_ROUNDS = 8;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export class ShellMemory extends Minigame {
  static id = 'memory';
  static title = 'Shell memory';
  static blurb = 'Watch where a fish hides the pearl, then find it.';
  static howTo = 'A fish hides a pearl under a shell. Keep your eye on it while the shells shuffle, then tap the right one. Two wrong guesses and the game is over.';
  static duration = 0;
  static unlockLevel = 3;

  begin() {
    this.round = 0;
    this.misses = 0;
    this.newRound();
  }

  starThresholds() { return [2, 4, 7]; }
  scoreText() { return `${this.score}`; }

  slotX(i, n) {
    const W = this.worldW, span = Math.min(W * 0.7, 160 * (n - 1));
    return W / 2 - span / 2 + (n > 1 ? (span * i) / (n - 1) : 0);
  }

  newRound() {
    this.round++;
    const n = this.round < 3 ? 3 : this.round < 6 ? 4 : 5;
    this.shells = Array.from({ length: n }, (_, i) => ({ slot: i, x: this.slotX(i, n), lift: 0, from: i, to: i }));
    this.pearl = randInt(0, n - 1);
    this.phase = 'show';    // show -> hide -> shuffle -> pick -> reveal
    this.pt = 0;
    this.swaps = 2 + this.round * 2;
    this.swapDur = clamp(0.62 - this.round * 0.05, 0.24, 0.62);
    this.swap = null;
    this.picked = null;
    this.hider = pick(this.state.fish);
    this.hint = `Round ${this.round}: watch the pearl!`;
  }

  y() { return SAND_Y - 40; }

  update(dt) {
    if (dt <= 0) return;
    this.pt += dt;
    const hider = this.hider && this.game.fishById(this.hider.id) ? this.hider : null;
    const pearlShell = this.shells.find((s) => s.slot === this.pearl) || this.shells[0];
    if (this.phase === 'show') {
      // shells lift, the hider swims over to the pearl's shell
      for (const s of this.shells) s.lift = Math.min(1, s.lift + dt * 3);
      if (hider) this.steer(hider, { x: pearlShell.x, y: this.y() - 90, speed: 1.8 });
      if (this.pt > 1.6) { this.phase = 'hide'; this.pt = 0; }
    } else if (this.phase === 'hide') {
      for (const s of this.shells) s.lift = Math.max(0, s.lift - dt * 3);
      if (this.pt > 0.5) { this.phase = 'shuffle'; this.pt = 0; this.release(); this.hint = 'Shuffling…'; }
    } else if (this.phase === 'shuffle') {
      if (!this.swap) {
        if (this.swaps <= 0) { this.phase = 'pick'; this.hint = 'Where is the pearl? Tap a shell.'; return; }
        const a = randInt(0, this.shells.length - 1);
        let b = randInt(0, this.shells.length - 2);
        if (b >= a) b++;
        this.swap = { a: this.shells[a], b: this.shells[b], t: 0, ax: this.shells[a].x, bx: this.shells[b].x };
        this.swaps--;
      }
      const sw = this.swap;
      sw.t += dt / this.swapDur;
      const k = ease(Math.min(1, sw.t));
      sw.a.x = sw.ax + (sw.bx - sw.ax) * k;
      sw.b.x = sw.bx + (sw.ax - sw.bx) * k;
      sw.a.arc = Math.sin(k * Math.PI) * 30;
      sw.b.arc = -Math.sin(k * Math.PI) * 30;
      if (sw.t >= 1) { sw.a.arc = 0; sw.b.arc = 0; this.swap = null; }
    } else if (this.phase === 'reveal') {
      for (const s of this.shells) if (s === this.picked || s.slot === this.pearl) s.lift = Math.min(1, s.lift + dt * 3);
      if (this.pt > 1.4) {
        if (this.misses >= 2 || this.round >= MAX_ROUNDS) { this.finished = true; return; }
        this.newRound();
      }
    }
  }

  down(w) {
    if (this.phase !== 'pick') return;
    const s = this.shells.find((sh) => Math.abs(sh.x - w.x) < 60 && Math.abs(this.y() - 20 - w.y) < 70);
    if (!s) return;
    this.picked = s;
    this.phase = 'reveal';
    this.pt = 0;
    if (s.slot === this.pearl) {
      this.score++;
      this.hint = this.round >= MAX_ROUNDS ? 'You found them all!' : 'Found it!';
      this.game.events.emit('minigame:point');
    } else {
      this.misses++;
      this.hint = this.misses >= 2 ? 'Oh no, not there! Game over.' : 'Not there! One more miss ends the game.';
    }
  }

  draw(ctx) {
    if (!this.shells) return;
    const y0 = this.y();
    for (const s of this.shells) {
      const y = y0 - (s.arc || 0);
      // pearl underneath (visible while the shell is lifted)
      if (s.slot === this.pearl && s.lift > 0.05) {
        const g = ctx.createRadialGradient(s.x - 4, y - 6, 2, s.x, y - 2, 14);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6dcff');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(s.x, y - 2, 12, 0, TAU); ctx.fill();
      }
      ctx.save();
      ctx.translate(s.x, y - s.lift * 60);
      ctx.rotate(-s.lift * 0.25);
      const picked = this.phase === 'reveal' && s === this.picked;
      ctx.fillStyle = picked && s.slot !== this.pearl ? '#ff9fae' : '#ffb3c7';
      ctx.beginPath();
      ctx.moveTo(-48, 6);
      ctx.quadraticCurveTo(-46, -46, 0, -52);
      ctx.quadraticCurveTo(46, -46, 48, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e07a98';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 4, 4); ctx.quadraticCurveTo(i * 12, -20, i * 9, -48); ctx.stroke();
      }
      ctx.fillStyle = '#f59ab3';
      ctx.fillRect(-48, 2, 96, 8);
      ctx.restore();
    }
  }
}
