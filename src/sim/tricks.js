/**
 * Tricks: learned in Splash Show by fish with friendship level 3+.
 * Happy fish with tricks perform them on their own now and then, and the
 * info panel has a "Show off" button. Tricks also count in contests.
 */
import { rand, pick } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { friendLevel, TRICK_LEVEL } from '../data/traits.js';
import { addFun } from './happiness.js';

export const TRICKS = [
  { id: 'roll', name: 'Barrel roll', dur: 1.0 },
  { id: 'spin', name: 'Twirl', dur: 1.2 },
  { id: 'loop', name: 'Loop-the-loop', dur: 1.8 },
  { id: 'wave', name: 'Fin wave', dur: 1.6 },
  { id: 'jump', name: 'Splash jump', dur: 2.0 },
  { id: 'dance', name: 'Wiggle dance', dur: 2.2 },
];
export const TRICK_BY_ID = Object.fromEntries(TRICKS.map((t) => [t.id, t]));

/** How many tricks a fish can know at its friendship level. */
export function trickSlots(f) {
  const lvl = friendLevel(f.friendship || 0);
  return lvl < TRICK_LEVEL ? 0 : lvl === 3 ? 2 : lvl === 4 ? 4 : 6;
}

export const canLearn = (f) => (f.tricks || []).length < trickSlots(f);

/** Teach the next trick in order. Returns the trick, or null. */
export function learnNext(f) {
  if (!canLearn(f)) return null;
  const t = TRICKS.find((k) => !f.tricks.includes(k.id));
  if (!t) return null;
  f.tricks.push(t.id);
  return t;
}

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export class TrickSystem {
  constructor(game) {
    this.game = game;
    game.systems.push(this);
  }

  /** Start a trick on a fish (no-op if it's busy). */
  perform(f, id = null) {
    const m = f.m;
    if (m.trick || m.flipT !== undefined || !f.tricks?.length) return false;
    const t = TRICK_BY_ID[id || pick(f.tricks)];
    if (!t) return false;
    m.trick = { id: t.id, t: 0, dur: t.dur, y0: m.y };
    this.game.events.emit('fish:trick', f, t);
    return true;
  }

  /** Info panel button: show off a trick for a little fun. */
  showOff(f) {
    if (!f.tricks?.length) return false;
    const now = performance.now() / 1000;
    if (f.m.showAt && now - f.m.showAt < 20) return false;
    if (!this.perform(f)) return false;
    f.m.showAt = now;
    addFun(f, 4, this.game.events);
    return true;
  }

  update(dt) {
    const st = this.game.state;
    for (const f of st.fish) {
      const m = f.m;
      if (m.trick) { this.animate(f, dt); continue; }
      // happy, friendly fish show off by themselves now and then
      if (f.tricks?.length && f.happiness >= 70 && !m.goal && !m.foodId) {
        m.trickIn = (m.trickIn ?? rand(40, 90)) - dt;
        if (m.trickIn <= 0) { m.trickIn = rand(60, 140); this.perform(f); }
      }
    }
  }

  animate(f, dt) {
    const m = f.m, tr = m.trick;
    tr.t += dt;
    const k = Math.min(1, tr.t / tr.dur);
    m.trickY = 0;
    m.trickSX = 1;
    switch (tr.id) {
      case 'roll': m.roll = ease(k) * TAU * m.facing; break;
      case 'spin': m.roll = ease(k) * TAU * 2 * m.facing; break;
      case 'loop': {
        const a = ease(k) * TAU;
        m.roll = -a * m.facing;
        m.trickY = -Math.sin(a / 2) * 70;
        break;
      }
      case 'wave': m.roll = Math.sin(k * TAU * 3) * 0.5 * (1 - k * 0.3); break;
      case 'jump': {
        // dart up to the surface, a splash, then back down
        const up = Math.sin(k * Math.PI);
        m.trickY = -Math.max(0, tr.y0 - 40) * up;
        m.roll = -0.7 * m.facing * Math.cos(k * Math.PI);
        if (k > 0.45 && !tr.splashed) {
          tr.splashed = true;
          for (let i = 0; i < 10; i++) this.game.particles.spawnBubble(m.x + rand(-40, 40), 50 + rand(0, 30), rand(3, 8), i * 0.03);
        }
        break;
      }
      case 'leap': {
        // feeding trick: a quick jump up to the finger and back down
        const up = Math.sin(k * Math.PI);
        m.trickY = -tr.h * up;
        m.roll = -0.8 * m.facing * Math.cos(k * Math.PI);
        break;
      }
      // quick moves in Fish says
      case 'hop': m.trickY = -Math.sin(k * Math.PI) * 60; break;
      case 'puff': m.puff = Math.sin(k * Math.PI); m.trickSX = 1 + Math.sin(k * Math.PI) * 0.35; m.trickY = -Math.sin(k * Math.PI) * 14; break;
      case 'dance': m.trickY = Math.sin(k * TAU * 4) * 14; m.trickSX = 1 + Math.sin(k * TAU * 8) * 0.12; m.roll = Math.sin(k * TAU * 4) * 0.25; break;
      default: break;
    }
    if (k >= 1) { m.trick = null; m.roll = 0; m.trickY = 0; m.trickSX = 1; }
  }
}
