/**
 * Catch the food: steer a fish left and right (drag anywhere) to catch
 * falling treats. Golden treats are worth 3; pebbles knock the fish dizzy
 * for a moment and cost a point. Treats really feed the fish a little.
 */
import { Minigame } from './base.js';
import { rand, chance } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { feed } from '../sim/fish.js';
import { HoopTraining } from './hoops.js';

export class CatchFood extends Minigame {
  static id = 'catch';
  static title = 'Catch the food';
  static blurb = 'Steer a fish to catch falling treats. Dodge the pebbles!';
  static howTo = 'Drag left and right to steer the fish. Catch treats (golden ones are worth 3) and dodge grey pebbles, which make the fish dizzy.';
  static duration = 40;
  static unlockLevel = 4;
  static solo = true;
  static statHint = 'Faster fish keep up better.';

  begin() {
    this.fish = this.mgr.trainee || HoopTraining.pickTrainee(this.game);
    this.mgr.trainee = null;
    this.items = [];
    this.spawnT = 0;
    this.px = this.fish ? this.fish.m.x : this.worldW / 2;
    this.targetX = this.px;
    this.dizzy = 0;
    this.texts = [];
    this.hint = this.fish ? `Steering ${this.fish.name}` : '';
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [12, 24, 36]; }

  laneY() { return SAND_Y - 120; }

  down(w) { this.targetX = w.x; }
  move(w) { this.targetX = w.x; }

  update(dt, t) {
    const f = this.fish;
    if (!f || !this.game.fishById(f.id)) { this.finished = true; return; }
    const m = f.m;
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.px = damp(this.px, clamp(this.targetX, 60, this.worldW - 60), this.dizzy > 0 ? 1.5 : 10, dt);
    this.steer(f, { x: this.px, y: this.laneY() + Math.sin(t * 3) * 6, speed: 3.2 });
    if (this.dizzy > 0) m.roll = Math.sin(t * 14) * 0.4; else if (!m.trick && m.flipT === undefined) m.roll = 0;
    if (dt <= 0) return;

    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const ramp = Math.min(1, this.time / 35);
      this.spawnT = rand(0.55, 0.9) * (1 - ramp * 0.45);
      const kind = chance(0.2 + ramp * 0.12) ? 'pebble' : chance(0.1) ? 'golden' : 'treat';
      this.items.push({ x: rand(60, this.worldW - 60), y: -20, vy: rand(150, 210) * (1 + ramp * 0.6), kind, spin: rand(0, TAU) });
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.vy * dt;
      it.spin += dt * 3;
      const near = Math.abs(it.x - m.x) < 34 + 26 * m.size && Math.abs(it.y - m.y) < 26 + 18 * m.size;
      if (near) {
        this.items.splice(i, 1);
        if (it.kind === 'pebble') {
          this.score = Math.max(0, this.score - 1);
          this.dizzy = 1;
          this.texts.push({ x: it.x, y: it.y, t: 0, text: 'Bonk!', bad: true });
          this.game.events.emit('minigame:bonk');
        } else {
          const pts = it.kind === 'golden' ? 3 : 1;
          this.score += pts;
          feed(f, 2);
          m.pulse = 1;
          this.texts.push({ x: it.x, y: it.y, t: 0, text: `+${pts}` });
          this.game.events.emit('minigame:point');
        }
      } else if (it.y > SAND_Y + 10) this.items.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].t += dt;
      if (this.texts[i].t > 0.8) this.texts.splice(i, 1);
    }
  }

  release() {
    if (this.fish) this.fish.m.roll = 0;
    super.release();
  }

  draw(ctx) {
    if (!this.items) return;
    for (const it of this.items) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.spin);
      if (it.kind === 'pebble') {
        ctx.fillStyle = '#8c97a8';
        ctx.beginPath(); ctx.ellipse(0, 0, 13, 10, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#a9b3c2';
        ctx.beginPath(); ctx.ellipse(-3, -3, 5, 3, 0, 0, TAU); ctx.fill();
      } else {
        const gold = it.kind === 'golden';
        if (gold) {
          ctx.fillStyle = 'rgba(255,220,90,0.35)';
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = gold ? '#ffc83d' : '#ff9a3c';
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = gold ? '#fff3b0' : '#ffd08a';
        ctx.beginPath(); ctx.ellipse(-3, -2, 4, 2.5, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = '900 24px ui-rounded, "Nunito", system-ui, sans-serif';
    for (const tx of this.texts) {
      ctx.fillStyle = tx.bad ? `rgba(255,110,110,${1 - tx.t / 0.8})` : `rgba(255,255,255,${1 - tx.t / 0.8})`;
      ctx.fillText(tx.text, tx.x, tx.y - 20 - tx.t * 40);
    }
  }
}
