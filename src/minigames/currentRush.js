/**
 * Current rush: an endless jet ride with one finger. Hold to rise on a jet
 * of bubbles, let go to sink. The current speeds up all the time and carries
 * the fish through one place after another, past electric eels, mines and
 * torpedo swordfish. Coins come in patterns. Bubbles hold rides (submarine,
 * manta ray, seahorse) that each swim differently and soak up one bump.
 * Speed sets the jet's strength, agility how fast it turns, stamina hearts.
 */
import { Adventure } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { statLerp } from '../data/stats.js';
import { heartsFor, PLACES } from './sharkEscape.js';
import { drawFishAt, drawHearts, drawWarn } from '../render/minigameArt.js';
import { drawPlace, FLOOR_Y } from '../render/runnerArt.js';
import { drawEelGate, drawMine, drawSwordfish, drawSub, drawFlag } from '../render/rushArt.js';
import { drawTreasure } from '../sim/treasures.js';

const TOP = 150, FLOOR = FLOOR_Y - 50;
const PX_PER_M = 90;
const PLACE_M = 250;
const RIDE_TIME = 15;
const RIDE_NAME = { sub: 'Submarine!', manta: 'Manta ray!', horse: 'Seahorse!' };

/** Coin pictures: every "o" is a coin. */
const PATTERNS = [
  ['.oo.oo.', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'],
  ['....o..', '....oo.', 'ooooooo', 'ooooooo', '....oo.', '....o..'],
  ['o..ooo..', 'oooooooo', 'oooooo.o', 'oooooooo', 'o..ooo..'],
  ['oooooooo', 'oooooooo'],
  ['o.......', '.o....o.', '..o..o.o', '...oo...'],
];

/**
 * One electric eel gate at track position `at`. There is always a free
 * passage of at least 260 units above or below it.
 */
export function makeGate(at) {
  const kind = pick(['flat', 'tall', 'slant']);
  const len = kind === 'flat' ? rand(300, 460) : rand(210, 290);
  const a = kind === 'flat' ? 0 : kind === 'tall' ? Math.PI / 2 : pick([1, -1]) * 0.8;
  const h = Math.abs(Math.sin(a)) * len / 2, w = Math.abs(Math.cos(a)) * len / 2;
  const y = kind === 'flat' ? rand(TOP + 40, FLOOR - 40) : chance(0.5) ? rand(TOP + h, TOP + h + 30) : rand(FLOOR - h - 30, FLOOR - h);
  const s = Math.sign(Math.sin(a)) || 1;
  return { kind: 'eel', at: at + w, x1: -w, y1: y - h * s, x2: w, y2: y + h * s, half: w };
}

/** Distance from point p to the segment a–b. */
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - dx * k, py - ay - dy * k);
}

export class CurrentRush extends Adventure {
  static id = 'rush';
  static title = 'Current rush';
  static blurb = 'Ride a jet of bubbles through the wild current. How far can you go?';
  static howTo = 'Hold anywhere to rise on a jet of bubbles, let go to sink. Dodge the electric eels and mines, and move away when a "!" shows a swordfish coming. Bubbles hold rides that soak up a bump. You keep the coins you pick up.';
  static statHint = 'Speed makes a stronger jet, agility turns faster, stamina gives extra hearts.';
  static unlockLevel = 18;
  static formatScore(v) { return `${v} m`; }

  begin() {
    this.setup();
    this.hearts = this.maxHearts = heartsFor(this.stats.stamina) + 1;
    this.pos = 0;
    this.y = 420; this.vy = 0;
    this.hold = false;
    this.inv = 0;
    this.ride = null;             // { kind, t, shot }
    this.things = []; this.items = []; this.shots = [];
    this.sword = null;            // { state: 'warn' | 'go', t, x, y }
    this.nextAt = 1500;
    this.nextRide = rand(6000, 9000);
    this.nextSword = rand(13000, 17000);
    this.over = 0;
    this.record = this.bestBefore;
    this.passed = false;
    this.order = Object.keys(PLACES).sort(() => Math.random() - 0.5);
    this.fill();
  }

  starThresholds() { return [250, 500, 900]; }
  get metres() { return Math.floor(this.pos / PX_PER_M); }
  get fx() { return this.worldW * 0.27; }
  get speed() { return 500 + 380 * Math.min(1, this.pos / (900 * PX_PER_M)); }
  screenX(at) { return at - this.pos + this.fx; }

  down() { this.hold = true; if (this.ride?.kind === 'horse' && !this.over) { this.vy = -620; this.emit('minigame:pop'); } }
  up() { this.hold = false; }

  /** Lay hazards and coins a screen ahead; hazards get closer together with distance. */
  fill() {
    while (this.nextAt < this.pos + this.worldW + 700) {
      const at = this.nextAt, hard = Math.min(1, at / (900 * PX_PER_M));
      let len;
      if (at > this.nextRide) {
        this.items.push({ kind: 'ride', ride: pick(Object.keys(RIDE_NAME)), at: at + 100, y: rand(TOP + 120, FLOOR - 120) });
        this.nextRide = at + rand(11000, 16000);
        len = 300;
      } else if (chance(0.34 - hard * 0.1)) {
        const p = pick(PATTERNS), y0 = rand(TOP + 30, FLOOR - 30 - p.length * 58);
        p.forEach((row, r) => [...row].forEach((c, i) => { if (c === 'o') this.items.push({ kind: 'coin', at: at + i * 58, y: y0 + r * 58 }); }));
        len = p[0].length * 58 + 60;
      } else if (chance(0.62)) {
        const g = makeGate(at);
        this.things.push(g);
        len = g.half * 2;
      } else {
        const y = rand(TOP + 60, FLOOR - 60);
        this.things.push({ kind: 'mine', at, y, r: rand(42, 56), sway: hard > 0.25 && chance(0.5) ? rand(40, 90) : 0, ph: rand(0, TAU) });
        len = 60;
      }
      this.nextAt = at + len + 480 - 130 * hard + rand(0, 120);
    }
  }

  update(dt, t) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    if (this.over > 0) {
      // washed out: the fish tumbles down, then the run ends
      this.over += dt;
      this.vy += 700 * dt;
      this.y = Math.min(FLOOR + 10, this.y + this.vy * dt);
      if (this.over > 1.4) this.finished = true;
      return;
    }
    this.pos += this.speed * dt;
    this.inv = Math.max(0, this.inv - dt);
    this.fly(dt);
    this.updateRide(dt);
    this.updateSword(dt);
    this.updateThings(t);
    this.updateItems();
    this.fill();
    const m = this.metres;
    this.score = m;
    if (this.record > 50 && !this.passed && m > this.record) {
      this.passed = true;
      this.popAt(this.fx + 200, 260, 'New best!', '#ffe680');
      this.emit('minigame:point');
    }
    this.hint = m < 25 ? 'Hold to rise, let go to sink' : this.ride ? RIDE_NAME[this.ride.kind].replace('!', '') : PLACES[this.placeAt(this.pos)].name;
  }

  placeAt(pos) { return this.order[Math.floor(pos / (PLACE_M * PX_PER_M)) % this.order.length]; }

  /** Up on the jet, down by itself; each ride has its own feel. */
  fly(dt) {
    const k = this.ride?.kind;
    if (k === 'horse') this.vy = Math.min(760, this.vy + 1500 * dt);
    else {
      const lift = statLerp(this.stats.speed, 470, 640) * (k === 'manta' ? 0.85 : 1);
      const turn = k === 'manta' ? 2.6 : k === 'sub' ? 4 : statLerp(this.stats.agility, 4, 7.5);
      this.vy = damp(this.vy, this.hold ? -lift : lift * 0.95, turn, dt);
    }
    this.y += this.vy * dt;
    if (this.y < TOP) { this.y = TOP; this.vy = Math.max(0, this.vy); }
    if (this.y > FLOOR) { this.y = FLOOR; this.vy = Math.min(0, this.vy); }
  }

  updateRide(dt) {
    const r = this.ride;
    if (r) {
      r.t -= dt;
      if (r.kind === 'sub') {
        r.shot -= dt;
        if (r.shot <= 0) { r.shot = 0.42; this.shots.push({ at: this.pos + 130, y: this.y + 18 }); }
      }
      if (r.t <= 0) { this.ride = null; this.inv = Math.max(this.inv, 1); }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.at += (this.speed + 900) * dt;
      const x = this.screenX(s.at);
      const hit = this.things.find((o) => this.touches(o, x, s.y, 34, 0));
      if (hit) {
        this.things.splice(this.things.indexOf(hit), 1);
        this.burst(x, s.y, '#dff6ff', 14);
        this.addCoins(2);
        this.popAt(x, s.y - 30, '+2', '#ffe680');
        this.emit('minigame:pop');
      }
      if (hit || x > this.worldW + 60) this.shots.splice(i, 1);
    }
  }

  updateSword(dt) {
    const s = this.sword;
    if (!s) {
      if (this.pos > this.nextSword) this.sword = { state: 'warn', t: 0, x: this.worldW + 200, y: this.y };
      return;
    }
    s.t += dt;
    if (s.state === 'warn') {
      // it takes aim, then commits half a second before it comes
      if (s.t < 0.9) s.y = damp(s.y, clamp(this.y, TOP, FLOOR), 6, dt);
      if (s.t > 1.5) { s.state = 'go'; this.emit('minigame:splash'); }
      return;
    }
    s.x -= 1500 * dt;
    if (Math.abs(s.x - this.fx) < 120 && Math.abs(s.y - this.y) < 58) this.bump();
    if (s.x < -300) { this.sword = null; this.nextSword = this.pos + rand(6500, 12000); }
  }

  /** Does hazard `o` touch a circle at screen x, y with radius r? */
  touches(o, x, y, r, t) {
    const ox = this.screenX(o.at);
    if (Math.abs(ox - x) > 420) return false;
    if (o.kind === 'mine') return Math.hypot(ox - x, this.mineY(o, t) - y) < o.r + r;
    return segDist(x, y, ox + o.x1, o.y1, ox + o.x2, o.y2) < 20 + r;
  }
  mineY(o, t) { return o.sway ? clamp(o.y + Math.sin(t * 1.7 + o.ph) * o.sway, TOP + 20, FLOOR - 20) : o.y; }

  updateThings(t) {
    const r = this.ride ? 40 : 32;
    for (let i = this.things.length - 1; i >= 0; i--) {
      const o = this.things[i];
      if (this.screenX(o.at) < -350) { this.things.splice(i, 1); continue; }
      if (this.inv <= 0 && this.touches(o, this.fx, this.y, r, t)) this.bump();
    }
  }

  updateItems() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], x = this.screenX(it.at);
      if (x < -60) { this.items.splice(i, 1); continue; }
      if (Math.hypot(x - this.fx, it.y - this.y) > (it.kind === 'coin' ? 66 : 96)) continue;
      this.items.splice(i, 1);
      this.emit('minigame:point');
      if (it.kind === 'coin') { this.addCoins(1); continue; }
      this.ride = { kind: it.ride, t: RIDE_TIME, shot: 0.3 };
      this.popAt(this.fx, this.y - 110, RIDE_NAME[it.ride], '#d6ffbf');
    }
  }

  bump() {
    if (this.inv > 0 || this.over > 0) return;
    this.inv = 1.6;
    this.emit('minigame:bonk');
    this.burst(this.fx, this.y, '#ffffff', 12);
    if (this.ride) { this.ride = null; this.popAt(this.fx, this.y - 100, 'Ride lost!', '#bfefff'); return; }
    this.hearts--;
    this.popAt(this.fx, this.y - 90, 'Zap!', '#ffb3b3');
    if (this.hearts <= 0) { this.over = 0.001; this.vy = -260; this.hint = 'What a ride!'; }
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.things) return;
    const W = this.worldW, fx = this.fx, P = PLACE_M * PX_PER_M;
    drawPlace(ctx, this.placeAt(this.pos), W, this.pos, t);
    // fade into the next place over the last stretch
    const into = this.pos % P, mix = clamp((into - (P - 900)) / 900, 0, 1);
    if (mix > 0) { ctx.globalAlpha = mix; drawPlace(ctx, this.placeAt(this.pos + P), W, this.pos, t); ctx.globalAlpha = 1; }
    if (this.record > 50) {
      const x = this.screenX(this.record * PX_PER_M);
      if (x > -260 && x < W + 60) drawFlag(ctx, x, FLOOR_Y, `${this.record} m`, t);
    }
    for (const it of this.items) {
      const x = this.screenX(it.at);
      if (x > W + 80) continue;
      if (it.kind === 'coin') drawTreasure(ctx, 'coin', x, it.y, 1.6, t);
      else this.drawRideBubble(ctx, it.ride, x, it.y + Math.sin(t * 3) * 10, t);
    }
    for (const o of this.things) {
      const x = this.screenX(o.at);
      if (x > W + 350) continue;
      if (o.kind === 'mine') drawMine(ctx, x, this.mineY(o, t), o.r, t + o.ph);
      else drawEelGate(ctx, x + o.x1, o.y1, x + o.x2, o.y2, t);
    }
    ctx.lineWidth = 4;
    for (const s of this.shots) { ctx.fillStyle = 'rgba(225,250,255,0.7)'; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.screenX(s.at), s.y, 25, 0, TAU); ctx.fill(); ctx.stroke(); }
    this.drawHero(ctx, fx, t);
    const s = this.sword;
    if (s?.state === 'go') drawSwordfish(ctx, s.x, s.y, t);
    if (s?.state === 'warn') {
      ctx.fillStyle = `rgba(255,70,70,${s.t > 0.9 ? 0.24 : 0.1})`;
      ctx.fillRect(0, s.y - 50, W, 100);
      ctx.save(); ctx.translate(W - 110, s.y); ctx.scale(2.8, 2.8); drawWarn(ctx, 0, 0, t); ctx.restore();
    }
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p);
    drawHearts(ctx, 60, 215, this.hearts, this.maxHearts);
    if (this.ride) {
      ctx.fillStyle = 'rgba(8,40,62,0.5)'; ctx.fillRect(50, 262, 240, 18);
      ctx.fillStyle = '#9fe86f'; ctx.fillRect(50, 262, 240 * clamp(this.ride.t / RIDE_TIME, 0, 1), 18);
    }
  }

  drawRideBubble(ctx, ride, x, y, t) {
    ctx.fillStyle = 'rgba(225,250,255,0.5)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, 66 + Math.sin(t * 5) * 3, 0, TAU); ctx.fill(); ctx.stroke();
    if (ride === 'sub') { ctx.save(); ctx.translate(x, y + 6); ctx.scale(0.42, 0.42); drawSub(ctx, 0, 0, t, false); drawSub(ctx, 0, 0, t, true); ctx.restore(); }
    else drawFishAt(ctx, ride === 'manta' ? 'velvet_manta' : 'curly_seahorse', x, y, ride === 'manta' ? 0.75 : 0.9, 1, t);
  }

  drawHero(ctx, x, t) {
    const y = this.y, roll = clamp(this.vy / 1100, -0.5, 0.5), k = this.ride?.kind;
    const alpha = this.inv > 0 && Math.floor(t * 12) % 2 === 0 ? 0.35 : 1;
    if (this.hold && !this.over && k !== 'horse') {
      // the bubble jet
      for (let i = 0; i < 9; i++) {
        const p = (t * 2.6 + i / 9) % 1;
        ctx.fillStyle = `rgba(235,252,255,${0.85 * (1 - p)})`;
        ctx.beginPath(); ctx.arc(x - 50 - p * 60 + Math.sin(i * 5) * 16, y + 34 + p * 170, 8 + p * 17, 0, TAU); ctx.fill();
      }
    }
    if (k === 'sub') {
      ctx.globalAlpha = alpha;
      drawSub(ctx, x, y, t, false);
      drawFishAt(ctx, this.hero, x + 26, y - 2, 0.62, 1, t);
      drawSub(ctx, x, y, t, true);
      ctx.globalAlpha = 1;
      return;
    }
    if (k === 'manta') { drawFishAt(ctx, 'velvet_manta', x, y + 32, 1.75, 1, t, { roll: roll * 0.7 }); drawFishAt(ctx, this.hero, x - 6, y - 40, 0.95, 1, t, { roll: roll * 0.7, alpha }); return; }
    if (k === 'horse') { drawFishAt(ctx, 'curly_seahorse', x, y + 24, 2, 1, t, { roll: roll * 0.4 }); drawFishAt(ctx, this.hero, x - 46, y - 24, 0.9, 1, t, { roll: roll * 0.4, alpha }); return; }
    drawFishAt(ctx, this.hero, x, y, 1.3, 1, t, { roll: this.over ? this.over * 6 : roll, alpha, tailSpeed: this.hold ? 18 : 9 });
  }
}
