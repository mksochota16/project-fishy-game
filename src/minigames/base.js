import { Joystick } from './joystick.js';

/**
 * Base class for minigames. A minigame runs on the live tank: the simulation
 * keeps going, fish can be steered through `m.goal` (marked goalBy 'game'),
 * and the game gets world-space pointer input and a draw pass above the fish.
 *
 * Subclasses set the static fields and override begin/update/draw/down/move/up.
 */
export class Minigame {
  static id = 'base';
  static title = 'Minigame';
  static blurb = '';          // one line for the Play panel
  static howTo = '';          // shown on the intro card
  static duration = 40;       // seconds (0 = no time limit)
  static unlockLevel = 1;
  static solo = false;        // played with one fish, chosen in the fish picker
  static scene = false;       // draws its own full-screen scene over the tank
  static statHint = '';       // which stats matter, shown in the picker
  static pay = 1;             // star coins multiplier: the long adventures pay about 3×
  static joystick = false;    // steered with the on-screen joystick (this.joy)
  static ownBeat = false;     // plays its own beat, so the background melody pauses
  static tab = 'games';       // Play panel tab: 'games' or 'trips'
  static cooldownMs = 0;      // trips: wait this long between visits
  /** Format a score for display (override for metres etc.). */
  static formatScore(v) { return String(v); }

  constructor(manager) {
    this.mgr = manager;
    this.game = manager.game;
    this.score = 0;
    this.time = 0;
    this.finished = false;
    this.hint = '';
    this.joy = this.constructor.joystick ? new Joystick() : null;
  }

  get state() { return this.game.state; }
  get worldW() { return this.game.renderer.worldW; }

  /** The fish chosen for a solo game (picker, fish panel, or the best friend in the tank). */
  takeFish() {
    const game = this.game;
    const f = this.mgr.trainee || (game.selectedId && game.fishById(game.selectedId))
      || [...game.state.fish].sort((a, b) => (b.growth - a.growth) || (b.friendship - a.friendship))[0] || null;
    this.mgr.trainee = null;
    return f;
  }

  /** Fish taking part (they get the fun and friendship). */
  participants() { return this.state.fish.slice(); }

  /** null if the game can start now, else a short reason. */
  static cannotStart(game) { return game.state.fish.length ? null : 'You need at least one fish to play.'; }

  /** Score thresholds for 1, 2 and 3 stars (override; may depend on the tank). */
  starThresholds() { return [10, 20, 30]; }

  stars() {
    const t = this.starThresholds();
    return this.score >= t[2] ? 3 : this.score >= t[1] ? 2 : this.score >= t[0] ? 1 : 0;
  }

  /** Text for the score box (override for percentages etc.). */
  scoreText() { return this.constructor.formatScore(this.score); }

  begin() {}
  update(dt, t) {}
  draw(ctx, t) {}
  down(w) {}
  move(w) {}
  up(w) {}

  /** Buttons for the other thumb: mirrored when the joystick is on the right. */
  sideX(x) { return this.joy?.right ? this.worldW - x : x; }

  /** False while taps should reach the game everywhere (menus, choices). */
  get steering() { return !this.menu; }
  /** The thumb let go of the joystick. */
  stickUp() {}

  /** Called once when the game ends (before rewards). */
  finish() {}

  /** Real coins picked up on the way, paid on top of the star coins. */
  coinBonus() { return 0; }

  /** Extra reward lines (HTML) for the results card, e.g. what was caught. */
  extraRewards() { return []; }

  /** Async step after play, before the results card (e.g. keep or release a catch). */
  async settle() {}

  steer(f, goal) {
    f.m.goal = goal;
    f.m.goalBy = 'game';
  }

  release() {
    for (const f of this.state.fish) if (f.m.goalBy === 'game') { f.m.goal = null; f.m.goalBy = null; }
  }
}
