/**
 * Runs happiness, fun, friendship and tank cleanliness every frame (play time),
 * and turns moods into behaviour: happy fish flip and sparkle, unhappy fish
 * sulk near decorations. Also draws the algae on the glass.
 */
import { clearOf } from './behaviour.js';
import { rand, chance, pick } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';

export const BELLA_PET_COINS = 100;
import { AlgaeLayer } from '../render/algae.js';
import { HIDING_DECOR, TRICK_LEVEL } from '../data/traits.js';
import {
  tankContext, updateHappiness, updateCleanliness, addFun, addFriendship, UNHAPPY, VERY_HAPPY,
} from './happiness.js';

export const PET_COOLDOWN = 90; // seconds between pets of the same fish
/** Seconds until this fish can be petted again, by you or the starfish. */
export function petWait(f) {
  const ago = (Date.now() - (f.m?.petAt || 0)) / 1000;
  return ago < 0 ? 0 : Math.max(0, PET_COOLDOWN - ago); // below 0: the clock was moved back
}

export class WellbeingSystem {
  constructor(game) {
    this.game = game;
    this.ctx = null;
    this.ctxTimer = 0;
    this.sparkles = [];
    this.algae = new AlgaeLayer();
    this.filter = 1;          // machines (filter) lower this
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => this.drawSparkles(ctx, t));
    game.drawOnGlass.push((ctx) => this.drawAlgae(ctx));

    const ev = game.events;
    const curious = () => { if (game.state) game.state.curiousUntil = Date.now() + 30 * 60e3; };
    ev.on('decor:changed', curious);
    ev.on('theme:bought', curious);
    ev.on('state:loaded', () => { this.ctx = null; this.algae.count = -1; });
    ev.on('fish:unhappy', (f) => game.toasts.show(`${f.name} is feeling down. Feed, play, clean or decorate to cheer them up.`, { icon: 'sad', topic: 'sad', fish: f }));
    ev.on('fish:friendship', (f, lvl, name) => {
      const extra = lvl === TRICK_LEVEL ? ' They can now learn tricks.' : lvl === 5 ? ' Best friends drop extra-valuable treasures.' : '';
      game.toasts.show(`${f.name} is now your ${name.toLowerCase()}!${extra}`, { icon: 'heart', tone: 'good', topic: 'friend', fish: f });
      ev.emit('save:request');
    });
    ev.on('fish:ate', (f, food) => {
      // a liked treat, or any treat for a greedy fish, is fun
      if (food.type === 'flakes') return;
      const liked = (f.likes || []).some((l) => l.kind === 'food' && l.id === food.type);
      if (liked || f.personality === 'greedy') addFun(f, liked ? 12 : 6, ev);
    });
  }

  get state() { return this.game.state; }

  /** Tap "Pet" in the info panel: a little fun and friendship, with a cooldown. `by`: a helper did it, not you. */
  pet(f, { by = null } = {}) {
    if (petWait(f) > 0) {
      if (!by) this.game.toasts.show(`${f.name} just had a cuddle. Try again in a moment.`, { icon: 'heart', ms: 2200, kind: 'answer' });
      return false;
    }
    f.m.petAt = Date.now();
    f.m.pulse = 1;
    for (let i = 0; i < 5; i++) this.game.breeding?.spawnHeart(f.m.x + rand(-20, 20), f.m.y - 20 * f.m.size);
    this.cuddle(f, by);
    if (f.speciesId === 'bella') this.woof(f);
    return true;
  }

  /** What every pet does for a fish, seen or not. */
  cuddle(f, by = null) {
    addFun(f, 8, this.game.events);
    addFriendship(f, 3, this.game.events);
    this.state.stats.petted = (this.state.stats.petted || 0) + 1;
    this.game.events.emit('fish:petted', f, by);
  }

  /** Bella's coins for one pet. */
  payBella() {
    this.state.player.coins += BELLA_PET_COINS;
    this.state.stats.earned = (this.state.stats.earned || 0) + BELLA_PET_COINS;
    return BELLA_PET_COINS;
  }

  /** Bella loves a pet: a woof and exactly 100 coins, every time. */
  woof(f) {
    this.payBella();
    this.game.treasures?.floaters.push({ text: `+${BELLA_PET_COINS}`, x: f.m.x, y: f.m.y - 40 * (f.m.size || 1), t: 0, kind: 'coin' });
    this.game.toasts.show(`Woof! ${f.name} gives you ${BELLA_PET_COINS} coins`, { icon: 'coin', tone: 'good', kind: 'quiet' });
    this.game.events.emit('bella:woof', f);
    this.game.events.emit('save:request');
  }

  update(dt, simDt, t) {
    const st = this.state;
    this.ctxTimer -= dt;
    if (!this.ctx || this.ctxTimer <= 0) {
      this.ctxTimer = 1;
      this.ctx = tankContext(st);
      this.ctx.comfortBonus = this.game.helpers?.comfortBonus?.() || 0;
      this.checkAlgaeWarning();
    }
    for (const f of st.fish) updateHappiness(f, simDt, this.ctx, this.game.events);
    if (!this.wiping && !this.game.minigames?.active) updateCleanliness(st, simDt, this.filter); // nothing gets dirty during a game
    this.behave(dt, t);

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.t += dt;
      s.y -= 10 * dt;
      if (s.t > s.life) this.sparkles.splice(i, 1);
    }
  }

  checkAlgaeWarning() {
    // each tank warns once, and again after it has been clean
    const st = this.state, c = st.cleanliness, id = st.tanks?.[st.activeTank || 0]?.id || 't1';
    if (typeof st.flags.algaeWarned !== 'object' || !st.flags.algaeWarned) st.flags.algaeWarned = {};
    const warned = st.flags.algaeWarned;
    if (c < 50 && !warned[id]) {
      warned[id] = true;
      this.game.toasts.show('The glass is turning green. Take the sponge from your Bag and rub it off!', { icon: 'brush', topic: 'algae' });
    } else if (c > 75) delete warned[id];
  }

  /** Happy flips and sparkles; unhappy fish sulk by a decoration. */
  behave(dt, t) {
    const game = this.game, st = this.state;
    for (const f of st.fish) {
      const m = f.m;
      const h = f.happiness;
      // flips (a full roll), animated through m.roll
      if (m.flipT !== undefined) {
        m.flipT += dt / 0.9;
        const k = Math.min(1, m.flipT);
        m.roll = (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) * TAU * m.facing;
        if (m.flipT >= 1) { m.flipT = undefined; m.roll = 0; }
      } else if (h >= VERY_HAPPY && !m.trick && !m.foodId && !m.goal && f.growth > 0.15 && chance(dt / 45)) {
        m.flipT = 0;
        for (let i = 0; i < 3; i++) this.spawnSparkle(m.x + rand(-30, 30), m.y + rand(-20, 20));
      }
      if (h >= 85 && chance(dt * 0.25)) this.spawnSparkle(m.x + rand(-35, 35) * m.size, m.y + rand(-25, 15) * m.size);

      // sulking: drift slowly to a decoration and hide there for a while
      if (h < UNHAPPY && !m.foodId && (!m.goal || m.goalBy === 'sulk')) {
        m.sulkT = (m.sulkT ?? rand(2, 6)) - dt;
        if (m.sulkT <= 0) {
          if (m.goalBy === 'sulk') {
            m.goal = null; m.goalBy = null;
            m.sulkT = rand(4, 8);
          } else {
            const spot = this.hideSpot();
            if (spot) {
              m.goal = { x: spot.x, y: spot.y, speed: 0.45 };
              m.goalBy = 'sulk';
            }
            m.sulkT = rand(7, 12);
          }
        }
      } else if (m.goalBy === 'sulk') {
        m.goal = null; m.goalBy = null; m.sulkT = undefined;
      }
    }
  }

  hideSpot() {
    const decor = this.state.decor;
    if (!decor.length) return null;
    const hiding = decor.filter((d) => HIDING_DECOR.has(d.type));
    const d = pick(hiding.length ? hiding : decor);
    const b = this.game.renderer.decorBox(d);
    const p = { x: b.cx + rand(-0.35, 0.35) * b.w, y: clamp(b.by - b.h * rand(0.3, 0.7), 200, SAND_Y - 50) };
    return clearOf(this.game.uiZones?.list, p.x, p.y, 34, this.game.renderer.worldW) || p;
  }

  spawnSparkle(x, y) {
    this.sparkles.push({ x, y, t: 0, life: rand(0.6, 1.1), s: rand(4, 8) });
  }

  drawSparkles(ctx) {
    for (const s of this.sparkles) {
      const k = s.t / s.life;
      const r = s.s * Math.sin(k * Math.PI);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(k * 2);
      ctx.fillStyle = `rgba(255,250,200,${0.9 * (1 - k * 0.5)})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, rr = i % 2 ? r * 0.35 : r;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawAlgae(ctx) {
    if (!this.state || this.game.minigames?.active) return; // the glass belongs to the tank, not to the games
    if (!this.wiping) this.algae.update(this.state.cleanliness, this.game.renderer.worldW, false, this.game.helpers?.activeSnails());
    this.algae.draw(ctx);
  }
}
