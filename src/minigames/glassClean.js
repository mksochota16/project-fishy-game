/**
 * Glass cleaning: wipe the algae off the front glass with your finger
 * (scratch-off). Curious fish come to watch. The score is the percentage
 * cleaned; at the end the tank's cleanliness goes up to match.
 */
import { Minigame } from './base.js';
import { rand } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { visibleAlgae } from '../render/algae.js';

const WIPE_R = 62;

export class GlassClean extends Minigame {
  static id = 'glass';
  static title = 'Glass cleaning';
  static blurb = 'Wipe the algae off the glass while your fish watch.';
  static howTo = 'Rub the glass with your finger to wipe away the green algae. Clean it all before time runs out for three stars. Your fish love watching!';
  static duration = 45;

  static cannotStart(game) {
    if (!game.state.fish.length) return 'You need at least one fish to play.';
    if (!visibleAlgae(game.state.cleanliness ?? 100)) return 'The glass is already sparkling clean. Come back when it turns green.';
    return null;
  }

  begin() {
    this.wb = this.game.wellbeing;
    this.wb.wiping = true;
    this.wb.algae.update(this.state.cleanliness, this.worldW, true);
    this.start = Math.max(0.01, this.wb.algae.coverage());
    this.progress = 0;
    this.last = null;
    this.finger = null;
    this.squeaks = [];
    this.measureT = 0;
    this.startClean = this.state.cleanliness;
  }

  starThresholds() { return [50, 80, 97]; }
  scoreText() { return `${this.score}%`; }

  down(w) { this.finger = w; this.last = w; this.wipeAt(w); }
  move(w) {
    if (!this.finger) return;
    // interpolate so fast swipes leave no gaps
    const d = Math.hypot(w.x - this.last.x, w.y - this.last.y);
    const steps = Math.ceil(d / (WIPE_R * 0.5));
    for (let i = 1; i <= steps; i++) {
      this.wipeAt({ x: this.last.x + (w.x - this.last.x) * (i / steps), y: this.last.y + (w.y - this.last.y) * (i / steps) });
    }
    this.last = w;
    this.finger = w;
  }
  up() { this.finger = null; }

  wipeAt(p) {
    this.wb.algae.wipe(p.x, p.y, WIPE_R);
    if (Math.random() < 0.3) this.squeaks.push({ x: p.x + rand(-20, 20), y: p.y + rand(-20, 20), t: 0 });
  }

  update(dt) {
    if (dt <= 0) return;
    this.measureT -= dt;
    if (this.measureT <= 0) {
      this.measureT = 0.35;
      const cov = this.wb.algae.coverage();
      this.progress = clamp(1 - cov / this.start, 0, 1);
      this.score = Math.round(this.progress * 100);
      if (this.progress >= 0.985) { this.score = 100; this.finished = true; }
    }
    // fish gather near the finger to watch
    const fx = this.finger ? this.finger.x : this.worldW / 2;
    const fy = this.finger ? this.finger.y : 420;
    let i = 0;
    for (const f of this.state.fish) {
      if (f.m.goalBy && f.m.goalBy !== 'game') continue;
      const a = (i++ / Math.max(1, this.state.fish.length)) * TAU + this.time * 0.4;
      this.steer(f, { x: fx + Math.cos(a) * 140, y: clamp(fy + Math.sin(a) * 70, 140, SAND_Y - 60), speed: 0.8 });
    }
    for (let k = this.squeaks.length - 1; k >= 0; k--) {
      this.squeaks[k].t += dt;
      if (this.squeaks[k].t > 0.6) this.squeaks.splice(k, 1);
    }
    this.hint = this.progress > 0.85 && this.progress < 0.985 ? 'Almost there: find the last spots!' : '';
  }

  finish() {
    const st = this.state;
    // the remaining algae decides the new cleanliness (never makes it dirtier)
    st.cleanliness = this.progress >= 0.985 ? 100 : clamp(this.startClean + (100 - this.startClean) * this.progress, this.startClean, 100);
    this.wb.wiping = false;
    this.wb.algae.update(st.cleanliness, this.worldW, true);
    st.stats.cleaned = (st.stats.cleaned || 0) + 1;
  }

  release() {
    super.release();
    if (this.wb) {
      this.wb.wiping = false;
      this.wb.algae.update(this.state.cleanliness, this.worldW, true);
    }
  }

  draw(ctx) {
    for (const s of this.squeaks) {
      const k = s.t / 0.6;
      ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, r = (i % 2 ? 3 : 9) * (1 + k);
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (this.finger) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.finger.x, this.finger.y, WIPE_R, 0, TAU); ctx.stroke();
    }
  }
}
