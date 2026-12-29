/**
 * Splash Show: a water stadium with a cheering crowd. Drag the fish down,
 * then let go or flick up: the deeper the dive, the higher the leap. Swipe
 * in the air for tricks, thread the hoops and be done with the trick before
 * landing, or it is a belly flop. The crowd loves variety and gets bored of
 * repeats. Two stars teach the fish its next trick, if its friendship is
 * high enough (level 3+) and it has a free trick slot.
 * Every show has a programme of three requests, props float in one by one, and
 * a full cheer meter starts an encore: ten seconds of double points.
 * Speed leaps higher, agility does tricks faster, stamina keeps the crowd warm.
 */
import { fine } from './joystick.js';
import { Adventure } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp, fishStats } from '../data/stats.js';
import { canLearn, learnNext, trickSlots } from '../sim/tricks.js';
import { friendLevel, TRICK_LEVEL } from '../data/traits.js';
import { SwipeReader } from './runner.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawStadium, drawPool, drawHoop, drawCheer, drawBall, drawTrampoline, drawTarget, drawProgramme } from '../render/showArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { ICONS } from '../ui/icons.js';

const LINE = 560;                 // water surface
const BOTTOM = WORLD_H - 70;
const GRAVITY = 1050;

/** Moves in the air. Each swipe does the trick the fish knows for it, else a plain flip. */
export const SHOW_MOVES = {
  flip: { name: 'Flip', pts: 8, dur: 0.5 },
  roll: { name: 'Barrel roll', pts: 14, dur: 0.6 },
  spin: { name: 'Twirl', pts: 14, dur: 0.6 },
  loop: { name: 'Loop-the-loop', pts: 20, dur: 0.8 },
  wave: { name: 'Fin wave', pts: 12, dur: 0.5 },
  dance: { name: 'Wiggle dance', pts: 24, dur: 0.95 },
  jump: { name: 'Splash jump', pts: 16, dur: 0 },
};
const SWIPE_MOVE = { right: 'roll', left: 'spin', up: 'loop', down: 'wave', tap: 'dance' };
const HOOP = {
  ring: { r: 98, pts: 12 }, move: { r: 98, pts: 18 }, fire: { r: 104, pts: 26 }, gold: { r: 62, pts: 34 },
};

const ENCORE = 10;                // seconds of double points
/** What the crowd can ask for: one easy wish, one hoop and one prop per show. */
export const REQUESTS = {
  mix: 'A hoop and a trick in one leap', two: 'Two tricks in one leap', clean: 'Four good leaps in a row',
  fire: 'Leap through fire', gold: 'Thread a golden hoop',
  ball: 'Bump the beach ball twice', boing: 'Bounce on the trampoline', target: 'Land in the target',
};
const WISHES = [['mix', 'two', 'clean'], ['fire', 'gold'], ['ball', 'boing', 'target']];

/** Which move a swipe performs for a fish with these tricks. */
export const moveFor = (swipe, tricks = []) => (tricks.includes(SWIPE_MOVE[swipe]) ? SWIPE_MOVE[swipe] : 'flip');

const REACH = 220;             // sideways speed under the joystick

export class HoopTraining extends Adventure {
  static id = 'hoops';
  static title = 'Splash Show';
  static blurb = 'Leap, twirl and thread hoops for a cheering crowd. Best friends learn tricks!';
  static joystick = true;
  static howTo = 'Pull the joystick under your left thumb down to dive, move it sideways to aim, then let go to leap: deeper means higher. Swipe in the air to do tricks and fly through the hoops, but finish the trick before you land. The crowd loves variety! Grant its three wishes, and fill the cheer meter for an encore with double points. Two stars teach a trick to fish at friendship level 3 or higher.';
  static statHint = 'Speed leaps higher, agility does tricks faster, stamina keeps the crowd excited.';
  static duration = 75;
  static unlockLevel = 2;

  /** The fish to perform: the one open in the info panel, else the best friend in the tank. */
  static pickTrainee(game) {
    const sel = game.selectedId && game.fishById(game.selectedId);
    if (sel) return sel;
    return [...game.state.fish].sort((a, b) => (b.friendship - a.friendship) || (b.growth - a.growth))[0] || null;
  }

  begin() {
    const star = this.mgr.trainee || HoopTraining.pickTrainee(this.game);
    this.setup();
    this.fish = star;
    if (star) this.stats = fishStats(star);
    this.x = this.worldW / 2; this.y = 700;
    this.vx = 0; this.vy = 0;
    this.face = 1;
    this.air = false;
    this.swipe = new SwipeReader();
    this.trick = null;               // { id, t, dur, dir }
    this.leap = null;                // what happened in this leap
    this.cheer = 20;
    this.recent = [];                // the last things the crowd saw
    this.streak = 0;                 // clean leaps in a row
    this.flop = 0;
    this.wave = 0;
    this.hoops = []; this.gifts = [];
    this.hoopT = 0;
    this.learned = null;
    this.leaps = 0;
    this.programme = WISHES.map((w) => ({ id: pick(w), done: false }));
    this.programmeDone = false;
    this.encore = 0; this.hadEncore = false;
    this.ball = null; this.bumps = 0;
    this.tramp = null; this.trampAt = 22;
    this.ring = null;
    for (let i = 0; i < 2; i++) this.addHoop();
    this.hint = 'Pull the joystick down, then let go to leap';
  }

  starThresholds() { return [150, 350, 1200]; }
  /** Points multiplier from the cheer meter: 1, 1.5, 2, 2.5. */
  get mult() { return (1 + Math.min(3, Math.floor(this.cheer / 25)) * 0.5) * (this.encore > 0 ? 2 : 1); }
  wants(id) { return this.programme.some((r) => r.id === id && !r.done); }

  /** The crowd's wish came true. */
  grant(id) {
    const r = this.programme.find((q) => q.id === id && !q.done);
    if (!r) return;
    r.done = true;
    this.score += 30;
    this.cheer = Math.min(100, this.cheer + 12);
    this.addCoins(3);
    this.popAt(this.worldW / 2, 250, 'Wish granted! +30', '#ffb3f0');
    this.emit('minigame:pop');
    if (this.programme.some((q) => !q.done)) return;
    this.programmeDone = true;
    this.addCoins(5);
    this.wave = 2;
    this.popAt(this.worldW / 2, 320, 'Programme complete!', '#ffe680');
  }
  get power() { return statLerp(this.stats.speed, 0.93, 1.05); }

  addHoop() {
    const k = clamp(this.time / 50, 0, 1), W = this.worldW;
    // a wish for a special hoop is always possible
    const wish = this.time > 6 && ['fire', 'gold'].find((q) => this.wants(q) && !this.hoops.some((h) => h.kind === q));
    const kind = wish || (chance(0.14) ? 'gold' : chance(0.12 + k * 0.2) ? 'fire' : chance(0.12 + k * 0.3) ? 'move' : 'ring');
    let x = W / 2;
    for (let i = 0; i < 12; i++) { x = rand(W * 0.14, W * 0.86); if (this.hoops.every((h) => Math.abs(h.x - x) > 280)) break; }
    this.hoops.push({ kind, x, x0: x, y: rand(235, 420), r: HOOP[kind].r, ph: rand(0, TAU), pop: 0 });
  }

  down(w) {
    this.swipe.down(w);
    this.pressed = { moved: false };
  }
  move(w) {
    const s = this.swipe.move(w);
    if (s && this.air) { if (this.pressed) this.pressed.moved = true; this.doTrick(s); }
  }
  up() {
    this.swipe.up();
    if (this.air && this.pressed && !this.pressed.moved) this.doTrick('tap');
    this.pressed = null;
  }
  // in the air every finger does tricks
  get steering() { return !this.air; }
  stickUp() { if (this.y > LINE + 60) this.launch(); }

  /** Leap out of the water; the depth of the dive sets the height. */
  launch() {
    if (this.air || this.flop > 0) return;
    const depth = clamp((this.y - LINE) / (BOTTOM - LINE), 0, 1);
    this.vy = -(620 + 480 * depth) * this.power;
    this.vx = clamp(this.vx * 0.45, -260, 260);
    this.rising = true;              // still under water, on its way up
    this.air = true;
    this.leap = { pts: 0, names: [], bad: false, tricks: 0, hoops: 0, boings: 0 };
  }

  doTrick(swipe) {
    if (!this.air || this.rising || this.trick || !this.leap || this.leap.bad) return;
    const id = moveFor(swipe, this.fish.tricks);
    const dur = SHOW_MOVES[id].dur * statLerp(this.stats.agility, 1.1, 0.8);
    this.trick = { id, t: 0, dur, dir: swipe === 'left' ? -1 : 1 };
    this.emit('minigame:tick');
  }

  /** The crowd sees something: new things excite it, repeats bore it. */
  perform(key, pts, x, y) {
    const seen = this.recent.slice(-4).filter((k) => k === key).length;
    const worth = Math.round(pts * [1, 0.6, 0.35, 0.2, 0.2][seen]);
    this.cheer = clamp(this.cheer + (seen === 0 ? 9 : seen === 1 ? 2 : -5), 0, 100);
    this.recent.push(key);
    if (this.recent.length > 8) this.recent.shift();
    this.leap.pts += worth;
    if (seen >= 2) this.popAt(x, y - 70, 'Seen it…', '#c9d5de');
    return worth;
  }

  update(dt, t) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    this.flop = Math.max(0, this.flop - dt);
    this.wave = Math.max(0, this.wave - dt);
    if (this.encore > 0) {
      this.encore -= dt;
      this.wave = Math.max(this.wave, 0.5);
      if (this.encore <= 0) { this.encore = 0; this.cheer = 45; }
    } else {
      if (this.cheer >= 100) {
        this.encore = ENCORE; this.hadEncore = true;
        this.popAt(this.worldW / 2, 390, 'Encore! Double points!', '#ffe680');
        this.emit('minigame:pop');
      }
      this.cheer = Math.max(0, this.cheer - dt * statLerp(this.stats.stamina, 2.2, 1.1));
    }
    this.updateProps(dt, t);
    this.updateHoops(dt, t);
    this.updateGifts(dt, t);
    if (this.air) this.fly(dt); else this.swim(dt, t);
    this.x = clamp(this.x, 60, this.worldW - 60);
    if (this.leaps > 0) this.hint = this.encore > 0 ? 'Encore! Double points!' : this.air ? 'Swipe for a trick!' : this.cheer >= 75 ? 'The crowd goes wild!' : 'Dive deep and leap';
  }

  swim(dt, t) {
    const k = this.flop > 0 ? 1.5 : 7;
    const held = this.joy.held && this.flop <= 0;
    // sideways: a spot up to REACH away; down: how deep to dive (full depth is easy to reach, also while aiming)
    const gx = held ? clamp(this.x + fine(this.joy.x) * REACH, 60, this.worldW - 60) : this.x;
    const gy = held ? LINE + 40 + (BOTTOM - LINE - 40) * clamp(this.joy.y * 1.35, 0, 1) : 680 + Math.sin(t * 2) * 10;
    const px = this.x;
    this.x = damp(this.x, gx, k, dt);
    this.y = damp(this.y, gy, held ? k : 2.5, dt);
    this.vx = (this.x - px) / dt;
    this.vy = 0;
    if (Math.abs(this.vx) > 40) this.face = Math.sign(this.vx);
  }

  fly(dt) {
    const py = this.y;
    if (this.rising) {
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      if (this.y > LINE) return;
      this.rising = false;
      this.emit('minigame:splash');
      this.burst(this.x, LINE, '#e8fbff', 12, { left: 260, right: 260 });
      if (this.fish.tricks?.includes('jump')) { const n = this.perform('jump', SHOW_MOVES.jump.pts, this.x, LINE); this.leap.names.push(`${SHOW_MOVES.jump.name} +${n}`); }
      return;
    }
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    if (this.trick) {
      this.trick.t += dt;
      if (this.trick.t >= this.trick.dur) {
        const m = SHOW_MOVES[this.trick.id];
        const n = this.perform(this.trick.id, m.pts, this.x, this.y);
        this.popAt(this.x, this.y - 60, `${m.name} +${n}`, '#ffffff');
        this.emit('minigame:point');
        this.leap.tricks++;
        this.trick = null;
      }
    }
    for (const h of this.hoops) {
      if (h.pop > 0 || (py - h.y) * (this.y - h.y) > 0) continue;
      const off = Math.abs(this.x - h.x);
      if (off > h.r + 26) continue;
      if (off < h.r * 0.8) {
        h.pop = 0.001;
        const n = this.perform(`hoop-${h.kind}`, HOOP[h.kind].pts, h.x, h.y);
        this.cheer = Math.min(100, this.cheer + 5);
        this.leap.hoops++;
        this.grant(h.kind);
        this.popAt(h.x, h.y - 40, `${h.kind === 'gold' ? 'Bullseye!' : h.kind === 'fire' ? 'Hot stuff!' : 'Hoop!'} +${n}`, '#ffe680');
        this.emit('minigame:point');
      } else if (h.kind === 'fire') {
        // singed on the rim: no harm done, but the crowd gasps
        h.pop = 0.001;
        this.cheer = Math.max(0, this.cheer - 12);
        this.popAt(h.x, h.y - 40, 'Hot hot hot!', '#ffb08a');
        this.emit('minigame:bonk');
      }
    }
    const tr = this.tramp;
    if (tr && this.vy > 0 && this.y >= LINE - 30 && Math.abs(this.x - tr.x) < 95 && this.leap.boings < 2) {
      // a trick in progress simply carries on through the bounce
      this.leap.boings++; tr.uses--; tr.dip = 1;
      this.y = LINE - 31;
      this.vy = -880 * this.power;
      const n = this.perform('boing', 12, this.x, this.y);
      this.popAt(this.x, this.y - 60, `Boing! +${n}`, '#bfe9ff');
      this.emit('minigame:pop');
      this.grant('boing');
      return;
    }
    if (this.y >= LINE && this.vy > 0) this.land();
  }

  land() {
    this.air = false;
    this.leaps++;
    this.y = LINE + 10;
    if (!this.trick && this.ring && Math.abs(this.x - this.ring.x) < 78) {
      this.popAt(this.x, LINE - 150, `On target! +${this.perform('target', 14, this.x, LINE)}`, '#ffe680');
      this.grant('target');
      this.placeRing();
    }
    const l = this.leap;
    this.leap = null;
    if (this.trick) {
      this.trick = null;
      this.flop = 1.1;
      this.streak = 0;
      this.cheer = Math.max(0, this.cheer - 22);
      this.popAt(this.x, LINE - 60, 'Belly flop!', '#ffb3b3');
      this.burst(this.x, LINE, '#ffffff', 26, { left: 420, right: 420 });
      this.emit('minigame:bonk');
      return;
    }
    this.emit('minigame:splash');
    this.burst(this.x, LINE, '#e8fbff', 14, { left: 300, right: 300 });
    if (!l || l.pts <= 0) { this.streak = 0; return; }
    this.streak = Math.min(5, this.streak + 1);
    if (l.tricks >= 2) this.grant('two');
    if (l.tricks && l.hoops) this.grant('mix');
    if (this.streak >= 4) this.grant('clean');
    const pts = Math.round(l.pts * this.mult * (1 + 0.1 * (this.streak - 1)));
    this.score += pts;
    this.popAt(this.x, LINE - 90, `${pts >= 90 ? 'Amazing!' : pts >= 45 ? 'Great!' : 'Nice!'} ${pts}`, '#d6ffbf');
    if (pts >= 45) this.wave = 1.2;
    // happy crowds throw coins into the pool
    const n = Math.min(4, Math.floor(pts / 40));
    for (let i = 0; i < n; i++) this.gifts.push({ x: clamp(this.x + rand(-330, 330), 60, this.worldW - 60), y: rand(330, 420), vx: rand(-40, 40), vy: rand(-300, -120), t: 9 });
  }

  // ---------- props ----------

  /** The target keeps to the half of the pool without the trampoline. */
  placeRing() {
    const side = this.tramp ? 1 - this.tramp.side : chance(0.5) ? 1 : 0;
    this.ring = { side, x0: this.worldW * (side ? 0.72 : 0.28), x: 0, ph: rand(0, TAU) };
    this.ring.x = this.ring.x0;
  }

  updateProps(dt, t) {
    const W = this.worldW;
    if (!this.ball && this.time > 10) this.ball = { x: W * rand(0.35, 0.65), y: -60, vx: 0, vy: 0, cool: 0, spin: 0 };
    if (!this.ring && this.time > 15) this.placeRing();
    if (this.ring) this.ring.x = this.ring.x0 + Math.sin(t * 0.7 + this.ring.ph) * W * 0.07;
    if (!this.tramp && this.time > this.trampAt) {
      const side = this.ring ? 1 - this.ring.side : 0;
      this.tramp = { side, x: W * (side ? rand(0.68, 0.8) : rand(0.2, 0.32)), uses: 4, t: 18, dip: 0 };
    }
    if (this.tramp) {
      this.tramp.t -= dt;
      this.tramp.dip = Math.max(0, this.tramp.dip - dt * 3);
      if ((this.tramp.t <= 0 || this.tramp.uses <= 0) && this.tramp.dip <= 0) { this.tramp = null; this.trampAt = this.time + 8; }
    }
    const b = this.ball;
    if (!b) return;
    b.cool -= dt;
    b.vy += 700 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.spin += b.vx * dt * 0.02;
    if (b.y > LINE - 34) { b.y = LINE - 34; b.vy = b.vy > 160 ? -b.vy * 0.4 : 0; b.vx = damp(b.vx, 0, 2, dt); }
    if (b.x < 80 || b.x > W - 80) { b.x = clamp(b.x, 80, W - 80); b.vx = -b.vx * 0.7; }
    if (this.air && !this.rising && this.leap && b.cool <= 0 && Math.hypot(b.x - this.x, b.y - this.y) < 96) {
      b.cool = 0.5;
      b.vy = -rand(560, 680); b.vx = clamp((b.x - this.x) * 3, -200, 200);
      const n = this.perform('ball', 10, b.x, b.y);
      this.popAt(b.x, b.y - 50, `Bump! +${n}`, '#ffd9a8');
      this.emit('minigame:pop');
      if (++this.bumps >= 2) this.grant('ball');
    }
  }

  updateHoops(dt, t) {
    for (const h of this.hoops) {
      if (h.kind === 'move') h.x = clamp(h.x0 + Math.sin(t * 1.1 + h.ph) * 150, 110, this.worldW - 110);
      if (h.pop > 0) h.pop += dt * 2.5;
    }
    this.hoops = this.hoops.filter((h) => h.pop < 1);
    this.hoopT -= dt;
    if (this.hoops.length < (this.time > 25 ? 4 : 3) && this.hoopT <= 0) { this.addHoop(); this.hoopT = 0.8; }
  }

  updateGifts(dt, t) {
    for (const c of this.gifts) {
      c.t -= dt;
      if (c.y < LINE + 20) { c.vy += 800 * dt; c.y += c.vy * dt; c.x += c.vx * dt; }
      else c.y = Math.min(BOTTOM, c.y + 45 * dt);
      if (!this.rising && Math.hypot(c.x - this.x, c.y - this.y) < 82) { c.t = 0; this.addCoins(1); this.emit('minigame:point'); }
    }
    this.gifts = this.gifts.filter((c) => c.t > 0);
  }

  finish() {
    if (!this.fish || this.stars() < 2) return;
    const t = learnNext(this.fish);
    if (!t) return;
    this.learned = t;
    this.game.toasts.show(`${this.fish.name} learned a new trick: ${t.name}!`, { icon: 'star', tone: 'good', ms: 5000, now: true });
    this.state.stats.tricks = (this.state.stats.tricks || 0) + 1;
    this.game.events.emit('trick:learned', this.fish, t);
    setTimeout(() => this.game.tricks?.perform(this.fish, t.id), 600);
  }

  extraRewards() {
    const out = super.extraRewards(), f = this.fish;
    if (!f) return out;
    const wishes = this.programme.filter((r) => r.done).length;
    if (wishes) out.push(`${ICONS.star} ${this.programmeDone ? 'Programme complete' : `${wishes} of 3 wishes granted`}`);
    if (this.learned) out.push(`${ICONS.star} New trick: ${this.learned.name}`);
    else if (friendLevel(f.friendship) < TRICK_LEVEL) out.push(`Tricks can be learned from friendship level ${TRICK_LEVEL}`);
    else if (canLearn(f)) out.push('Earn two stars to learn a trick');
    return out;
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.hoops) return;
    const W = this.worldW;
    drawStadium(ctx, W, LINE, this.cheer / 100, Math.min(1, this.wave), t);
    drawProgramme(ctx, 40, 196, this.programme.map((r) => ({ text: REQUESTS[r.id], done: r.done })));
    drawCheer(ctx, W / 2 - 220, 168, 400, this.encore > 0 ? this.encore / ENCORE : this.cheer / 100, this.mult, t);
    const hoop = (h, front) => {
      ctx.save();
      ctx.globalAlpha = 1 - h.pop;
      if (h.pop > 0) { ctx.translate(h.x, h.y); ctx.scale(1 + h.pop * 0.5, 1 + h.pop * 0.5); ctx.translate(-h.x, -h.y); }
      drawHoop(ctx, h, front, t);
      ctx.restore();
    };
    for (const h of this.hoops) hoop(h, false);
    const wet = !this.air || this.rising;
    if (!wet) this.drawHero(ctx, t);
    for (const h of this.hoops) hoop(h, true);
    for (const c of this.gifts) if (c.y < LINE + 20) drawTreasure(ctx, 'coin', c.x, c.y, 1.5, t);
    if (this.ball) drawBall(ctx, this.ball.x, this.ball.y, this.ball.spin);
    drawPool(ctx, W, LINE, t);
    if (this.ring) drawTarget(ctx, this.ring.x, LINE + 4, t);
    if (this.tramp) drawTrampoline(ctx, this.tramp.x, LINE - 4, this.tramp.dip, Math.min(1, this.tramp.t), t);
    for (const c of this.gifts) if (c.y >= LINE + 20) { ctx.globalAlpha = Math.min(1, c.t); drawTreasure(ctx, 'coin', c.x, c.y, 1.5, t); }
    ctx.globalAlpha = 1;
    if (wet) {
      this.drawHero(ctx, t);
      if (this.joy.held && this.y > LINE + 60) {
        // where a leap from this depth would reach
        const depth = clamp((this.y - LINE) / (BOTTOM - LINE), 0, 1), v = (620 + 480 * depth) * this.power;
        const top = Math.max(60, LINE - (v * v) / (2 * GRAVITY));
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 6; ctx.setLineDash([4, 20]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(this.x, this.y - 60); ctx.lineTo(this.x, top); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(this.x - 24, top + 24); ctx.lineTo(this.x, top); ctx.lineTo(this.x + 24, top + 24); ctx.stroke();
      }
    }
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.6);
  }

  drawHero(ctx, t) {
    const k = this.trick ? this.trick.t / this.trick.dur : 0, id = this.trick?.id;
    let roll = 0, face = this.face, x = this.x, y = this.y, sx = 1;
    if (this.air) roll = this.rising ? -1.35 : clamp(this.vy / 620, -1, 1) * 1.25;   // nose up, then nose down
    if (this.flop > 0) roll = Math.sin(t * 12) * 0.3 * this.flop;
    if (id === 'flip' || id === 'roll') roll += this.trick.dir * k * TAU;
    if (id === 'loop') { roll -= k * TAU; x += Math.sin(k * TAU) * 60; y -= (1 - Math.cos(k * TAU)) * 35; }
    if (id === 'spin') { sx = Math.cos(k * TAU * 2); if (sx < 0) face = -face; sx = Math.max(0.15, Math.abs(sx)); }
    if (id === 'wave') roll += Math.sin(k * TAU * 2) * 0.5;
    if (id === 'dance') { roll += Math.sin(k * TAU * 3) * 0.6; x += Math.sin(k * TAU * 3) * 24; }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, 1);
    drawFishAt(ctx, this.hero, 0, 0, 1.35, face, t, { roll, tailSpeed: this.air ? 18 : 9 });
    ctx.restore();
  }
}

export { trickSlots };
