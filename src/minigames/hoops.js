/**
 * Hoop training: guide one fish through a course of hoops by dragging.
 * Clearing the whole course teaches the fish its next trick, if its
 * friendship is high enough (level 3+) and it has a free trick slot.
 */
import { Minigame } from './base.js';
import { rand } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from '../sim/behaviour.js';
import { canLearn, learnNext, trickSlots } from '../sim/tricks.js';
import { friendLevel, TRICK_LEVEL } from '../data/traits.js';

const HOOPS = 6;

export class HoopTraining extends Minigame {
  static id = 'hoops';
  static title = 'Hoop training';
  static blurb = 'Guide a fish through hoops. Best friends learn tricks!';
  static howTo = 'Drag your finger and the fish follows. Swim through all the hoops in order before time runs out. Fish at friendship level 3 or higher learn a new trick when they clear the course.';
  static duration = 45;
  static unlockLevel = 2;
  static solo = true;

  /** The fish to train: the one open in the info panel, else the best friend in the tank. */
  static pickTrainee(game) {
    const sel = game.selectedId && game.fishById(game.selectedId);
    if (sel) return sel;
    return [...game.state.fish].sort((a, b) => (b.friendship - a.friendship) || (b.growth - a.growth))[0] || null;
  }

  begin() {
    this.fish = this.mgr.trainee || HoopTraining.pickTrainee(this.game);
    this.mgr.trainee = null;
    this.target = null;
    this.next = 0;
    this.cleared = false;
    this.learned = null;
    this.rings = [];
    const W = this.worldW;
    let x = W * 0.15;
    let dir = 1;
    for (let i = 0; i < HOOPS; i++) {
      x += dir * rand(W * 0.14, W * 0.22);
      if (x > W * 0.88 || x < W * 0.12) { dir = -dir; x = clamp(x, W * 0.12, W * 0.88); }
      this.rings.push({ x, y: rand(SWIM_TOP + 130, SAND_Y - 140), r: 92, done: false, pop: 0 });
    }
    const f = this.fish;
    const can = f && friendLevel(f.friendship) >= TRICK_LEVEL;
    this.hint = !f ? '' : !can ? `Training ${f.name} (tricks from friendship level ${TRICK_LEVEL})` : canLearn(f) ? `Training ${f.name}: clear the course to learn a trick` : `${f.name} knows all the tricks they can for now`;
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [30, 60, 85]; }

  down(w) { this.target = w; }
  move(w) { if (this.target) this.target = w; }
  up() { this.target = null; }

  update(dt, t) {
    const f = this.fish;
    if (!f || !this.game.fishById(f.id)) { this.finished = true; return; }
    const m = f.m;
    const goal = this.target || { x: m.x + m.facing * 40, y: m.y };
    this.steer(f, { x: goal.x, y: clamp(goal.y, SWIM_TOP, SAND_Y - 40), speed: 2.2 });
    for (const r of this.rings) r.pop = Math.max(0, r.pop - dt * 2);
    if (dt <= 0 || this.cleared) return;
    const ring = this.rings[this.next];
    if (ring && Math.hypot(m.x - ring.x, m.y - ring.y) < ring.r * 0.75) {
      ring.done = true;
      ring.pop = 1;
      this.next++;
      this.score += 10;
      this.game.events.emit('minigame:point');
      if (this.next >= HOOPS) {
        this.cleared = true;
        this.score += Math.max(0, Math.round(HoopTraining.duration - this.time));
        this.finished = true;
      }
    }
  }

  finish() {
    if (!this.cleared || !this.fish) return;
    const t = learnNext(this.fish);
    if (t) {
      this.learned = t;
      this.game.toasts.show(`${this.fish.name} learned a new trick: ${t.name}!`, { icon: 'star', tone: 'good', ms: 5000 });
      this.state.stats.tricks = (this.state.stats.tricks || 0) + 1;
      this.game.events.emit('trick:learned', this.fish, t);
      setTimeout(() => this.game.tricks?.perform(this.fish, t.id), 600);
    }
  }

  draw(ctx, t) {
    if (!this.rings) return;
    this.rings.forEach((r, i) => {
      const isNext = i === this.next;
      const s = 1 + r.pop * 0.4 + (isNext ? Math.sin(t * 5) * 0.05 : 0);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.scale(0.55 * s, s);
      ctx.lineWidth = 15;
      ctx.strokeStyle = r.done ? `rgba(255,255,255,${0.35 * r.pop})` : isNext ? '#ff5d8f' : 'rgba(255,200,60,0.75)';
      if (!r.done || r.pop > 0) { ctx.beginPath(); ctx.arc(0, 0, r.r, 0, TAU); ctx.stroke(); }
      if (!r.done) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(0, 0, r.r - 6, -2.4, -1.2); ctx.stroke();
      }
      ctx.restore();
      if (!r.done) {
        ctx.fillStyle = isNext ? '#ff5d8f' : 'rgba(255,255,255,0.8)';
        ctx.font = '900 24px ui-rounded, "Nunito", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), r.x, r.y - r.r - 10);
      }
    });
    // a soft marker under the trainee
    const f = this.fish;
    if (f && !this.cleared) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(f.m.x, f.m.y, 30 * f.m.size + 12, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

export { trickSlots };
