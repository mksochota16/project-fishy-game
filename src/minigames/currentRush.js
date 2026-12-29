/**
 * Current rush: an endless jet ride with one finger. Hold to rise on a jet
 * of bubbles, let go to sink. The current speeds up all the time and carries
 * the fish through one place after another, past electric eels, mines and
 * torpedo swordfish. Coins come in patterns. Bubbles hold rides (submarine,
 * manta ray, seahorse, dolphin, armoured turtle) that each swim differently
 * and soak up a bump. Every 750 m a boss blocks the way: dodge its attacks
 * and it leaves a shower of coins.
 * Speed sets the jet's strength, agility how fast it turns, stamina hearts.
 */
import { Adventure } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { statLerp } from '../data/stats.js';
import { heartsFor, PLACES } from './sharkEscape.js';
import { drawFishAt, drawHearts, drawWarn } from '../render/minigameArt.js';
import { drawPlace, FLOOR_Y } from '../render/runnerArt.js';
import { drawEelGate, drawMine, drawSwordfish, drawSub, drawFlag, drawWhirl, drawSquid, drawPirateSub, drawTentacle, drawTorpedo, drawBossShot, drawDolphin, drawTank } from '../render/rushArt.js';
import { drawTreasure } from '../sim/treasures.js';

const TOP = 150, FLOOR = FLOOR_Y - 50;
const PX_PER_M = 90;
const PLACE_M = 250;
const RIDE_TIME = 15;
const BOSS_M = 750;
const BOSS = { squid: 'giant squid', pirate: 'pirate submarine' };
export const BANDS = [TOP + 98, (TOP + FLOOR) / 2, FLOOR - 98];   // the three heights a boss can sweep
const BAND_HIT = 88, WARN_TIME = 1.4;
const RIDE_NAME = { sub: 'Submarine!', manta: 'Manta ray!', horse: 'Seahorse!', dolphin: 'Dolphin!', turtle: 'Armoured turtle!' };
const ARMOUR = 3;                        // bumps the armoured turtle takes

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

/** A wall of jellyfish that drift together, with an opening of about 300 units. */
export function makeSwarm(at) {
  const gap = rand(TOP + 20, FLOOR - 320), ph = rand(0, TAU), out = [];
  for (let y = TOP + 10; y <= FLOOR - 10; y += 88) if (y < gap - 40 || y > gap + 300 + 40) out.push({ kind: 'jelly', at: at + Math.sin(y) * 30, y, r: 40, sway: 26, ph });
  return out;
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
  static howTo = 'Hold anywhere to rise on a jet of bubbles, let go to sink. Dodge the electric eels and mines, and move away when a "!" shows a swordfish coming. Bubbles hold rides that soak up a bump. Every 750 m a boss turns up: leave the red stripes before it strikes. You keep the coins you pick up.';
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
    this.boss = null;             // { kind, t, n, left, x, y, wait, bands, warn, strike, balls, hits, leaving }
    this.bossesBeaten = 0;
    this.nextBoss = BOSS_M * PX_PER_M;
    this.over = 0;
    this.record = this.bestBefore;
    this.passed = false;
    this.order = Object.keys(PLACES).sort(() => Math.random() - 0.5);
    this.fill();
  }

  starThresholds() { return [250, 500, 900]; }
  get metres() { return Math.floor(this.pos / PX_PER_M); }
  get fx() { return this.worldW * 0.27; }
  get speed() { return (500 + 380 * Math.min(1, this.pos / (900 * PX_PER_M))) * (this.ride?.kind === 'dolphin' ? 1.2 : 1); }
  screenX(at) { return at - this.pos + this.fx; }

  down() { this.hold = true; if (this.ride?.kind === 'horse' && !this.over) { this.vy = -620; this.emit('minigame:pop'); } }
  up() { this.hold = false; }

  /** Lay hazards and coins a screen ahead; hazards get closer together with distance. */
  fill() {
    // clear water for a boss
    while (this.nextAt < this.pos + this.worldW + 700 && !this.boss && this.nextAt < this.nextBoss - 200) {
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
      } else if (at > 300 * PX_PER_M && chance(0.26)) {
        if (chance(0.5)) { this.things.push(...makeSwarm(at + 60)); len = 160; }
        else { this.things.push({ kind: 'whirl', at: at + 80, y: rand(TOP + 130, FLOOR - 130), r: 52, sway: 0, ph: rand(0, TAU) }); len = 200; }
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
    this.updateBoss(dt);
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
    this.hint = this.boss ? `Dodge the ${BOSS[this.boss.kind]}!` : m < 25 ? 'Hold to rise, let go to sink' : this.ride ? RIDE_NAME[this.ride.kind].replace('!', '') : PLACES[this.placeAt(this.pos)].name;
  }

  placeAt(pos) { return this.order[Math.floor(pos / (PLACE_M * PX_PER_M)) % this.order.length]; }

  /** Up on the jet, down by itself; each ride has its own feel. */
  fly(dt) {
    const k = this.ride?.kind;
    if (k === 'horse') this.vy = Math.min(760, this.vy + 1500 * dt);
    else {
      const lift = statLerp(this.stats.speed, 470, 640) * (k === 'manta' ? 0.85 : k === 'turtle' ? 0.8 : k === 'dolphin' ? 1.15 : 1);
      const turn = k === 'manta' ? 2.6 : k === 'sub' || k === 'turtle' ? 4 : k === 'dolphin' ? 9 : statLerp(this.stats.agility, 4, 7.5);
      this.vy = damp(this.vy, this.hold ? -lift : lift * 0.95, turn, dt);
    }
    // whirlpools drag the fish towards their middle
    for (const o of this.things) if (o.kind === 'whirl') { const dx = this.screenX(o.at) - this.fx, dy = o.y - this.y, d = Math.hypot(dx, dy); if (d < 330) this.y += Math.sign(dy) * Math.min(Math.abs(dy), 150 * (1 - d / 330) * dt); }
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
      if (this.boss && !this.boss.leaving && x > this.boss.x - 130 && Math.abs(s.y - this.boss.y) < 170) {
        // bubbles tickle the boss: enough of them and it gives up sooner
        this.shots.splice(i, 1);
        this.burst(x, s.y, '#dff6ff', 6);
        if (++this.boss.hits % 6 === 0) { this.boss.left--; this.popAt(this.boss.x - 60, this.boss.y - 170, 'Hihi!', '#ffe680'); }
        continue;
      }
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

  // ---------- bosses ----------

  updateBoss(dt) {
    let b = this.boss;
    if (!b) {
      if (this.pos < this.nextBoss) return;
      const n = Math.round(this.nextBoss / (BOSS_M * PX_PER_M));
      b = this.boss = { kind: n % 2 ? 'squid' : 'pirate', n, left: 3 + Math.min(4, n), t: 0, x: this.worldW + 320, y: BANDS[1], wait: 1.8, bands: [], warn: 0, strike: 0, balls: [], hits: 0, leaving: false };
      this.popAt(this.worldW / 2, 330, `The ${BOSS[b.kind]}!`, '#ffb3b3', { t: 2 });
      this.emit('minigame:bonk');
    }
    b.t += dt;
    for (let i = b.balls.length - 1; i >= 0; i--) {
      const q = b.balls[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (Math.hypot(q.x - this.fx, q.y - this.y) < 62) { b.balls.splice(i, 1); this.burst(q.x, q.y, b.kind === 'squid' ? '#5a3a86' : '#3d4b58', 10); this.bump(); continue; }
      if (q.x < -80 || q.y < 60 || q.y > 860) b.balls.splice(i, 1);
    }
    if (b.leaving) {
      b.x += 520 * dt;
      if (b.x > this.worldW + 380) this.boss = null;
      return;
    }
    b.x = damp(b.x, this.worldW - 210, 2.4, dt);
    b.y = damp(b.y, clamp(this.y, BANDS[0] + 40, BANDS[2] - 40), 0.9, dt);
    if (b.warn > 0) {
      b.warn -= dt;
      if (b.warn <= 0) { b.strike = 0.6; this.emit('minigame:splash'); }
    } else if (b.strike > 0) {
      b.strike -= dt;
      if (b.strike < 0.5 && b.strike > 0.12 && b.bands.some((k) => Math.abs(this.y - BANDS[k]) < BAND_HIT)) this.bump();
      if (b.strike <= 0) { b.bands = []; this.bossTurn(); }
    } else if ((b.wait -= dt) <= 0) {
      if (b.left <= 0) { if (!b.balls.length) this.bossBeaten(); return; }
      if (chance(0.5)) this.bossSweep(); else { this.bossThrow(); this.bossTurn(); }
    }
  }
  bossTurn() { this.boss.left--; this.boss.wait = Math.max(0.8, 1.5 - this.boss.n * 0.1); }

  /** Sweeps one height, or two from the second boss on. The free one is never far from the fish. */
  bossSweep() {
    const b = this.boss, at = BANDS.reduce((m, y, i) => (Math.abs(y - this.y) < Math.abs(BANDS[m] - this.y) ? i : m), 0);
    b.bands = [at];
    if (b.n > 1 && chance(0.6)) b.bands.push(at === 1 ? pick([0, 2]) : 2 - at);
    b.warn = WARN_TIME;
    this.emit('minigame:tick');
  }
  /** Three slow shots in a fan around the fish, wide enough to swim between. */
  bossThrow() {
    const b = this.boss, x = b.x - 120, a = Math.atan2(this.y - b.y, this.fx - x);
    for (const k of [-1, 0, 1]) b.balls.push({ x, y: b.y, vx: Math.cos(a + k * 0.24) * 640, vy: Math.sin(a + k * 0.24) * 640 });
    this.emit('minigame:pop');
  }
  bossBeaten() {
    const b = this.boss;
    b.leaving = true;
    this.bossesBeaten++;
    this.nextBoss += BOSS_M * PX_PER_M;
    this.popAt(this.worldW / 2, 330, 'You made it!', '#d6ffbf', { t: 2 });
    this.emit('minigame:point');
    if (this.hearts < this.maxHearts) { this.hearts++; this.popAt(this.fx, this.y - 100, '+1 heart', '#ffb3c8'); }
    // the coin shower
    let at = this.pos + this.worldW * 0.75;
    for (let i = 0; i < 2 + Math.min(2, b.n); i++) {
      const p = PATTERNS[i % PATTERNS.length], y0 = rand(TOP + 40, FLOOR - 40 - p.length * 58);
      p.forEach((row, r) => [...row].forEach((c, k) => { if (c === 'o') this.items.push({ kind: 'coin', at: at + k * 58, y: y0 + r * 58 }); }));
      at += p[0].length * 58 + 160;
    }
    this.nextAt = at + 400;
    this.nextSword = Math.max(this.nextSword, at + 3000);
  }

  updateSword(dt) {
    const s = this.sword;
    if (!s) {
      if (this.pos > this.nextSword && !this.boss && this.pos < this.nextBoss - 2600) this.sword = { state: 'warn', t: 0, x: this.worldW + 200, y: this.y };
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
    if (o.r) return Math.hypot(ox - x, this.mineY(o, t) - y) < o.r + r;
    return segDist(x, y, ox + o.x1, o.y1, ox + o.x2, o.y2) < 20 + r;
  }
  mineY(o, t) { return o.kind === 'jelly' ? o.y + Math.sin(t * 1.7 + o.ph) * o.sway : o.sway ? clamp(o.y + Math.sin(t * 1.7 + o.ph) * o.sway, TOP + 20, FLOOR - 20) : o.y; }

  updateThings(t) {
    const r = this.ride ? 40 : 32;
    for (let i = this.things.length - 1; i >= 0; i--) {
      const o = this.things[i];
      if (this.screenX(o.at) < -350) { this.things.splice(i, 1); continue; }
      if (this.inv <= 0 && this.touches(o, this.fx, this.y, r, t)) {
        if (this.ride?.kind === 'turtle' && this.ride.armour > 1) { this.things.splice(i, 1); this.burst(this.fx + 60, this.y, '#d5e2ea', 12); }
        this.bump();
      }
    }
  }

  updateItems() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], x = this.screenX(it.at);
      if (x < -60) { this.items.splice(i, 1); continue; }
      if (Math.hypot(x - this.fx, it.y - this.y) > (it.kind === 'coin' ? 66 : 96)) continue;
      this.items.splice(i, 1);
      this.emit('minigame:point');
      if (it.kind === 'coin') { this.addCoins(this.ride?.kind === 'dolphin' ? 2 : 1); continue; }
      this.ride = { kind: it.ride, t: RIDE_TIME, shot: 0.3, armour: it.ride === 'turtle' ? ARMOUR : 1 };
      this.popAt(this.fx, this.y - 110, RIDE_NAME[it.ride], '#d6ffbf');
    }
  }

  bump() {
    if (this.inv > 0 || this.over > 0) return;
    this.inv = 1.6;
    this.emit('minigame:bonk');
    this.burst(this.fx, this.y, '#ffffff', 12);
    if (this.ride?.armour > 1) { this.ride.armour--; this.popAt(this.fx, this.y - 110, 'Clang!', '#d5e2ea'); return; }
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
      if (o.kind === 'jelly') drawFishAt(ctx, 'jelly_bell', x, this.mineY(o, t), 0.95, 1, t + o.at);
      else if (o.kind === 'whirl') drawWhirl(ctx, x, o.y, t + o.ph);
      else if (o.kind === 'mine') drawMine(ctx, x, this.mineY(o, t), o.r, t + o.ph);
      else drawEelGate(ctx, x + o.x1, o.y1, x + o.x2, o.y2, t);
    }
    if (this.boss) this.drawBossScene(ctx, W, t);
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

  drawBossScene(ctx, W, t) {
    const b = this.boss;
    for (const k of b.bands) {
      if (b.warn > 0) {
        ctx.fillStyle = `rgba(255,70,70,${0.2 + Math.sin(t * 16) * 0.08})`; ctx.fillRect(0, BANDS[k] - 88, W, 176);
        ctx.save(); ctx.translate(this.fx + 330, BANDS[k]); ctx.scale(2.6, 2.6); drawWarn(ctx, 0, 0, t); ctx.restore();
      } else if (b.strike > 0) {
        const reach = Math.sin(clamp(1 - b.strike / 0.6, 0, 1) * Math.PI) ** 0.5;
        if (b.kind === 'squid') drawTentacle(ctx, b.x, b.y, b.x - reach * (b.x + 60), BANDS[k], t); else drawTorpedo(ctx, b.x - (1 - b.strike / 0.6) * (b.x + 260), BANDS[k], t);
      }
    }
    (b.kind === 'squid' ? drawSquid : drawPirateSub)(ctx, b.x, b.y + Math.sin(b.t * 2) * 12, t, b.leaving);
    for (const q of b.balls) drawBossShot(ctx, b.kind, q.x, q.y, t);
  }

  drawRideBubble(ctx, ride, x, y, t) {
    ctx.fillStyle = 'rgba(225,250,255,0.5)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, 66 + Math.sin(t * 5) * 3, 0, TAU); ctx.fill(); ctx.stroke();
    if (ride === 'sub') { ctx.save(); ctx.translate(x, y + 6); ctx.scale(0.42, 0.42); drawSub(ctx, 0, 0, t, false); drawSub(ctx, 0, 0, t, true); ctx.restore(); }
    else if (ride === 'dolphin') drawDolphin(ctx, x, y, 0.5, 0, t);
    else if (ride === 'turtle') drawTank(ctx, x, y + 6, 0.48, t);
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
    if (k === 'dolphin') { drawDolphin(ctx, x, y + 26, 1.15, roll, t); drawFishAt(ctx, this.hero, x - 10, y - 34, 0.95, 1, t, { roll, alpha }); return; }
    if (k === 'turtle') { drawTank(ctx, x, y + 26, 1, t, this.ride.armour); drawFishAt(ctx, this.hero, x - 6, y - 52, 0.9, 1, t, { alpha }); return; }
    if (k === 'manta') { drawFishAt(ctx, 'velvet_manta', x, y + 32, 1.75, 1, t, { roll: roll * 0.7 }); drawFishAt(ctx, this.hero, x - 6, y - 40, 0.95, 1, t, { roll: roll * 0.7, alpha }); return; }
    if (k === 'horse') { drawFishAt(ctx, 'curly_seahorse', x, y + 24, 2, 1, t, { roll: roll * 0.4 }); drawFishAt(ctx, this.hero, x - 46, y - 24, 0.9, 1, t, { roll: roll * 0.4, alpha }); return; }
    drawFishAt(ctx, this.hero, x, y, 1.3, 1, t, { roll: this.over ? this.over * 6 : roll, alpha, tailSpeed: this.hold ? 18 : 9 });
  }
}
