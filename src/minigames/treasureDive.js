/**
 * Abyss Expedition: one long dive through five zones. Deeper treasure is
 * worth more, but only what you carry back up counts. The lantern fades as
 * you go; glowing plankton tops it up. Side caves hide keys, and the keys
 * open chests with big treasure and relics. At the very bottom a kraken
 * sleeps on the best hoard, and fast swimming wakes it. One of the relics
 * opens the hatch beside it, down to the drowned moon. Every dive has a small
 * task, and full sets of relics give lasting bonuses. Before a dive the
 * dock sells permanent gear and shows the relics found so far.
 * Stamina makes the light last longer, speed swims faster, agility turns.
 */
import { Adventure, FONT } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { ZONES, ZONE_H, VALUES, GEAR, RELICS, TASKS, TASK_COINS, HATCH_RELIC, setOf, fullSets, hasBonus, normalizeAbyss, gearPrice, buyGear } from '../data/abyss.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawAbyssBack, drawAbyssWalls, drawLoot, drawChest, drawKey, drawRelic, drawKraken, drawGear, drawHatch } from '../render/abyssArt.js';
import { drawDecoy } from '../render/runnerArt.js';
import { ICONS } from '../ui/icons.js';

export const DEPTH = 5 * ZONE_H;       // the kraken's floor
const HATCH_HALF = 125, LURE_TIME = 7;
const SURFACE = 60;
const LOW = 0.25;

export class TreasureDive extends Adventure {
  static id = 'dive';
  static title = 'Abyss Expedition';
  static blurb = 'Dive through the zones for treasure, and get back before your lantern fades.';
  static howTo = 'Drag to swim. Deeper treasure is worth more, but only what you bring back to the surface counts. Your lantern fades: glowing plankton tops it up. Look for keys in the side caves, they open the chests. And do not wake the kraken: swim slowly near it! A toy fish lures the foes away for a while.';
  static statHint = 'Stamina keeps the lantern burning, speed swims faster, agility turns better.';
  static unlockLevel = 22;

  begin() {
    this.setup();
    this.save = this.state.abyss = normalizeAbyss(this.state.abyss);
    this.phase = 'dock';
    this.hint = 'Get ready to dive';
    this.value = 0;
    this.task = pick(TASKS);
    this.open = this.save.relics.includes(HATCH_RELIC);   // the way to the drowned moon
    this.zones = ZONES.slice(0, this.open ? 6 : 5);
    this.depth = this.zones.length * ZONE_H;
    this.build();
  }

  get gear() { return Object.fromEntries(Object.entries(GEAR).map(([id, g]) => [id, g.steps[this.save.gear[id]]])); }

  /** Lay out the trench: walls, caves, treasure, creatures. */
  build() {
    const W = this.worldW, base = Math.min(300, W * 0.15);
    this.walls = Array.from({ length: this.depth / 100 + 14 }, () => ({ l: base * rand(0.55, 1.1), r: base * rand(0.55, 1.1) }));
    this.items = []; this.foes = []; this.chests = []; this.plankton = [];
    const cave = (y, side) => {
      const i = Math.round(y / 100);
      for (let k = -1; k <= 2; k++) { this.walls[i + k][side < 0 ? 'l' : 'r'] = 26; this.walls[i + k].cave = true; }
      for (const k of [-2, 3]) this.walls[i + k][side < 0 ? 'l' : 'r'] = base * 1.45;
      return { x: side < 0 ? 105 : W - 105, y: i * 100 + 70 };
    };
    this.zones.forEach((zone, z) => {
      const y0 = z * ZONE_H;
      // a cave on each side: one with a key, one with a chest (never a chest in the first zone)
      const side = pick([-1, 1]);
      if (z !== 4) this.items.push({ kind: 'key', ...cave(y0 + rand(500, 640), side) });
      if (z > 0) this.chests.push({ ...cave(y0 + rand(980, 1120), -side), zone: z, open: false });
      for (let y = y0 + (z ? 120 : 420); y < y0 + ZONE_H - (this.open && z === 4 ? 130 : 40); y += rand(105, 165)) {
        const [l, r] = this.wallAt(y);
        this.items.push({ kind: pick(zone.loot), x: rand(l + 90, W - r - 90), y, ph: rand(0, TAU) });
      }
      for (let y = y0 + 330; y < y0 + ZONE_H; y += rand(330, 470)) { const [l, r] = this.wallAt(y); this.plankton.push({ x: rand(l + 90, W - r - 90), y, ph: rand(0, TAU) }); }
      const gap = 520 - z * 55;
      for (let y = y0 + (z === 5 ? 420 : z ? 260 : 800); y < y0 + ZONE_H - (z === 4 ? 620 : z === 5 ? 160 : 100); y += rand(gap, gap + 160)) this.foes.push({ kind: chance(0.72) ? zone.foe : pick(ZONES.slice(0, z + 1)).foe, x: rand(400, W - 400), y, y0: y, side: pick([-1, 1]), vx: pick([-1, 1]) * rand(60, 100 + z * 12), out: 0, timer: rand(1, 3), ph: rand(0, TAU) });
    });
    // sometimes a relic floats free in the deeper zones
    const missing = this.missing(4);
    if (this.open && this.missing(5).length && chance(0.6)) this.items.push({ kind: 'relic', relic: pick(this.missing(5)).id, x: W / 2 + rand(-200, 200), y: 5.6 * ZONE_H, ph: 0 });
    if (missing.length && chance(0.4)) { const y = rand(2, 4.4) * ZONE_H; const [l, r] = this.wallAt(y); this.items.push({ kind: 'relic', relic: pick(missing).id, x: rand(l + 100, W - r - 100), y, ph: 0 }); }
    // the hoard under the kraken's arms
    for (let i = 0; i < 6; i++) this.items.push({ kind: i === 3 ? 'crown' : 'goldNugget', x: W / 2 + (i - 2.5) * 130, y: DEPTH - 60 - (i % 2) * 26, ph: i });
    this.kraken = { x: W / 2, wake: 0, awake: 0 };
  }

  /** Relics that can still be found in zone z: the moon set only turns up in the drowned moon. */
  missing(z) { return RELICS.filter((r) => !this.save.relics.includes(r.id) && !(this.relics || []).includes(r.id) && (setOf(r.id) === 3) === (z === 5)); }
  get hatchX() { return this.worldW * 0.3; }

  startDive() {
    const W = this.worldW;
    this.phase = 'dive';
    this.lightMax = statLerp(this.stats.stamina, 50, 72) * this.gear.lantern * (hasBonus(this.save.relics, 'light') ? 1.1 : 1);
    this.light = this.lightMax;
    this.vmax = statLerp(this.stats.speed, 330, 430) * this.gear.fins * (hasBonus(this.save.relics, 'speed') ? 1.08 : 1);
    this.room = this.gear.bag + (hasBonus(this.save.relics, 'bag') ? 1 : 0);
    this.decoys = this.gear.decoy; this.lure = null;
    this.bumps = 0; this.lights = 0;
    this.x = W / 2; this.y = 20; this.vx = 0; this.vy = 0; this.face = 1;
    this.touch = null; this.camY = -260;
    this.bag = []; this.keys = 0; this.relics = [];
    this.inv = 0; this.deepest = 0; this.rescue = 0; this.home = 0; this.zone = -1;
    this.hint = 'Drag to swim down';
  }

  wallAt(y) {
    const i = clamp(y / 100, 0, this.walls.length - 1.001), a = this.walls[Math.floor(i)], b = this.walls[Math.floor(i) + 1], k = i - Math.floor(i);
    return [a.l + (b.l - a.l) * k, a.r + (b.r - a.r) * k];
  }

  starThresholds() { return [80, 200, 380]; }
  /** A third of the treasure's worth is paid out as real coins. */
  coinBonus() { return Math.round((this.score || 0) / 3) + (this.taskDone ? TASK_COINS : 0); }

  // ---------- dock ----------

  gearRect(i) { const W = this.worldW, w = Math.min(330, (W - 90) / 4 - 24); return { x: W / 2 + (i - 1.5) * (w + 24) - w / 2, y: 236, w, h: 316 }; }

  down(w) {
    if (this.phase === 'dock') {
      const W = this.worldW;
      if (Math.abs(w.x - W / 2) < 240 && w.y > 730) { this.emit('minigame:splash'); this.startDive(); return; }
      Object.keys(GEAR).forEach((id, i) => {
        const r = this.gearRect(i);
        if (w.x < r.x || w.x > r.x + r.w || w.y < r.y || w.y > r.y + r.h || gearPrice(this.state, id) === null) return;
        if (buyGear(this.state, id)) { this.save = this.state.abyss; this.emit('minigame:pop'); this.emit('save:request'); this.popAt(r.x + r.w / 2, r.y + 60, 'Upgraded!', '#d6ffbf'); }
        else { this.emit('minigame:bonk'); this.popAt(r.x + r.w / 2, r.y + 60, 'Not enough coins', '#ffb3b3'); }
      });
      return;
    }
    const b = this.button;
    if (this.decoys > 0 && !this.lure && !this.rescue && !this.home && Math.hypot(w.x - b.x, w.y - b.y) < 100) {
      this.decoys--; this.lure = { x: this.x, y: this.y, t: LURE_TIME };
      this.popAt(this.x, this.y - 100, 'Look over there!', '#ffe680');
      this.emit('minigame:pop');
      return;
    }
    this.touch = w;
  }
  get button() { return { x: this.worldW - 210, y: 750 }; }
  move(w) { if (this.touch) this.touch = w; }
  up() { this.touch = null; }

  // ---------- diving ----------

  update(dt, t) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    if (this.phase !== 'dive') return;
    if (this.home > 0) { this.home += dt; if (this.home > 1.8) this.finished = true; return; }
    this.inv = Math.max(0, this.inv - dt);
    if (this.lure && (this.lure.t -= dt) <= 0) this.lure = null;
    this.swim(dt);
    this.updateLight(dt);
    this.pickUp();
    this.updateFoes(dt, t);
    this.updateKraken(dt);
    this.camY = damp(this.camY, clamp(this.y - WORLD_H * 0.45, -260, this.depth - WORLD_H + 90), 6, dt);
    this.deepest = Math.max(this.deepest, this.y);
    const z = clamp(Math.floor(this.y / ZONE_H), 0, this.zones.length - 1);
    if (z === 5) this.sawMoon = true;
    if (z > this.zone) { this.zone = z; this.popAt(this.x, this.y - 130, ZONES[z].name, '#ffe680'); this.pops[this.pops.length - 1].t = 2; }
    this.value = Math.round((this.bag.reduce((a, k) => a + VALUES[k], 0) + (this.loose || 0)) * (hasBonus(this.save.relics, 'worth') ? 1.1 : 1)) + this.relics.length * 60;
    this.hint = this.rescue ? 'A turtle carries you home' : this.kraken.wake > 0.5 ? 'Shh… slow down!' : this.light / this.lightMax < LOW ? 'Your light is fading: swim up!' : this.bag.length >= this.room ? 'Bag full: swim up!' : ZONES[z].name;
    if (this.y < SURFACE && this.deepest > 500) this.surface();
  }

  swim(dt) {
    const W = this.worldW, vmax = this.vmax * (1 - 0.018 * this.bag.length);
    let ax = 0, ay = 0;
    if (this.rescue) { ax = clamp((W / 2 - this.x) / 200, -0.4, 0.4); ay = -1.9; }
    else if (this.touch) {
      const dx = this.touch.x - this.x, dy = this.touch.y + this.camY - this.y, d = Math.hypot(dx, dy);
      if (d > 14) { const k = Math.min(1, d / 260); ax = dx / d * k; ay = dy / d * k; }
    }
    const turn = statLerp(this.stats.agility, 3.5, 6.5);
    this.vx = damp(this.vx, ax * vmax, turn, dt); this.vy = damp(this.vy, ay * vmax, turn, dt);
    const y0 = this.y;
    this.x += this.vx * dt; this.y = clamp(this.y + this.vy * dt, 10, this.depth - 40);
    // the kraken's floor: only the open hatch leads through it
    if (this.open && !this.rescue) {
      const a = DEPTH - 40, b = DEPTH + 100, through = Math.abs(this.x - this.hatchX) < HATCH_HALF - 30;
      if (!through && this.y > a && this.y < b) {
        if (y0 > a && y0 < b) this.x = clamp(this.x, this.hatchX - HATCH_HALF + 31, this.hatchX + HATCH_HALF - 31);
        else { this.y = y0 <= a ? a : b; this.vy = 0; }
      }
    } else if (!this.open && Math.abs(this.x - this.hatchX) < 130 && this.y > DEPTH - 170 && !(this.hatchMsg > this.time)) {
      this.hatchMsg = this.time + 6;
      this.popAt(this.x, this.y - 90, 'A hatch… it needs a strange key', '#e3c6ff');
    }
    const [l, r] = this.wallAt(this.y);
    this.x = clamp(this.x, l + 42, W - r - 42);
    if (Math.abs(this.vx) > 25) this.face = Math.sign(this.vx);
  }

  updateLight(dt) {
    if (this.rescue) return;
    this.light -= dt;
    for (const p of this.plankton) if (!p.gone && Math.hypot(p.x - this.x, p.y - this.y) < 85) {
      p.gone = true;
      this.lights++;
      this.light = Math.min(this.lightMax, this.light + 6);
      this.popAt(p.x, p.y - 30, 'Light!', '#c9ffe9');
      this.emit('minigame:tick');
    }
    if (this.light > 0) return;
    // out of light: a kind turtle takes the fish home with a third of the treasure
    this.light = 0; this.rescue = 1;
    const keep = Math.ceil(this.bag.length / 3);
    this.bag = this.bag.sort((a, b) => VALUES[b] - VALUES[a]).slice(0, keep);
    this.loose = Math.round((this.loose || 0) / 3);
    this.popAt(this.x, this.y - 90, 'Out of light!', '#ffb3b3');
    this.emit('minigame:bonk');
  }

  pickUp() {
    if (this.rescue) return;
    for (const it of this.items) {
      if (it.gone || Math.hypot(it.x - this.x, it.y - this.y) > 78) continue;
      if (it.kind === 'key') { this.keys++; this.popAt(it.x, it.y - 40, 'A key!', '#ffe680'); }
      else if (it.kind === 'relic') this.gotRelic(it.relic, it.x, it.y);
      else {
        if (this.bag.length >= this.room) {
          // a full bag swaps its least valuable piece for something better
          const low = this.bag.reduce((a, k, i) => (VALUES[k] < VALUES[this.bag[a]] ? i : a), 0);
          if (VALUES[this.bag[low]] >= VALUES[it.kind]) continue;
          this.bag.splice(low, 1);
        }
        this.bag.push(it.kind);
        this.popAt(it.x, it.y - 30, `+${VALUES[it.kind]}`, '#ffe680');
      }
      it.gone = true;
      this.emit('minigame:point');
    }
    for (const c of this.chests) {
      if (c.open || Math.hypot(c.x - this.x, c.y - this.y) > 105) continue;
      if (!this.keys) { if (this.inv <= 0 && !(c.msg > this.time)) { c.msg = this.time + 2; this.popAt(c.x, c.y - 70, 'Locked!', '#ffd0d0'); } continue; }
      this.keys--; c.open = true;
      const v = 40 + c.zone * 25;
      this.loose = (this.loose || 0) + v;
      this.popAt(c.x, c.y - 90, `Chest! +${v}`, '#ffe680');
      this.burst(c.x, c.y - 20, '#ffd23f', 18, { left: 260, right: 260 });
      this.emit('minigame:splash');
      const missing = this.missing(c.zone);
      if (missing.length && chance(0.45)) this.gotRelic(pick(missing).id, c.x, c.y - 60);
    }
  }
  gotRelic(id, x, y) {
    if (this.relics.includes(id) || this.save.relics.includes(id)) return;
    this.relics.push(id);
    this.popAt(x, y - 80, `Relic: ${RELICS.find((r) => r.id === id).name}!`, '#e3c6ff');
  }

  updateFoes(dt, t) {
    const W = this.worldW;
    for (const f of this.foes) {
      if (Math.abs(f.y - this.y) > 1100) continue;
      const [l, r] = this.wallAt(f.y);
      // busy with the toy fish
      if (this.lure && Math.abs(f.y - this.lure.y) < 900) { if (f.kind !== 'moray') { f.x += clamp(this.lure.x - f.x, -160, 160) * dt; f.vx = Math.abs(f.vx) * (Math.sign(this.lure.x - f.x) || 1); } else f.out = damp(f.out, 0.4, 3, dt); continue; }
      let hx = f.x, hy = f.y, rad = 62;
      if (f.kind === 'jelly') { f.y = f.y0 + Math.sin(t * 0.8 + f.ph) * 150; hy = f.y; }
      else if (f.kind === 'moray') {
        f.timer -= dt;
        if (f.timer <= 0) { f.lunge = !f.lunge; f.timer = f.lunge ? 1.1 : rand(1.6, 3); }
        f.out = damp(f.out, f.lunge ? 1 : 0, 6, dt);
        hx = f.side < 0 ? l - 40 + f.out * 210 : W - r + 40 - f.out * 210;
        if (f.out < 0.3) continue;
      } else {
        f.x += f.vx * dt;
        if (f.x < l + 90 || f.x > W - r - 90) { f.vx = -f.vx; f.x = clamp(f.x, l + 90, W - r - 90); }
        hx = f.x;
        if (f.kind === 'puffer') { f.puff = clamp(Math.sin(t * 1.5 + f.ph) * 1.6, 0, 1); rad = 56 + f.puff * 44; }
        else { f.y = f.y0 + Math.sin(t + f.ph) * 40; hy = f.y; rad = 74; }
      }
      if (Math.hypot(hx - this.x, hy - this.y) < rad) this.bump();
    }
  }

  bump() {
    if (this.inv > 0 || this.rescue) return;
    this.inv = 1.6;
    this.bumps++;
    this.light = Math.max(0.5, this.light - 4);
    const lost = this.bag.pop();
    this.popAt(this.x, this.y - 80, lost ? 'Ouch! Dropped one' : 'Ouch!', '#ffb3b3');
    this.emit('minigame:bonk');
  }

  updateKraken(dt) {
    const k = this.kraken, near = this.y < DEPTH && Math.hypot(this.x - k.x, this.y - (DEPTH - 150)) < 720;   // it can't hear through its floor
    if (k.awake > 0) { k.awake -= dt; if (k.awake <= 0) k.wake = 0; return; }
    const v = Math.hypot(this.vx, this.vy) / this.vmax;
    k.wake = clamp(k.wake + (near && !this.rescue && v > 0.45 ? (v - 0.3) * (this.lure ? 0.3 : 0.85) : -0.3) * dt, 0, 1);
    if (k.wake < 1) return;
    // awake! It shakes half the bag loose and tosses the fish up
    k.awake = 3;
    this.bag.splice(Math.ceil(this.bag.length / 2));
    this.vy = -1500; this.inv = 2.5;
    this.popAt(this.x, this.y - 120, 'The kraken woke up!', '#ffb3b3');
    this.emit('minigame:bonk');
    this.burst(this.x, this.y, '#5a3a78', 24, { left: 400, right: 400 });
  }

  surface() {
    this.home = 0.001;
    this.score = this.value;
    this.taskDone = !this.rescue && this.task.check(this);
    const before = fullSets(this.save.relics);
    for (const id of this.relics) if (!this.save.relics.includes(id)) this.save.relics.push(id);
    this.newSets = fullSets(this.save.relics).filter((q) => !before.includes(q));
    this.hint = 'Home safe!';
    this.popAt(this.x, this.y - 120, this.score ? `Treasure worth ${this.score}!` : 'Home safe!', '#ffe680');
    this.emit('minigame:splash');
  }

  finish() { this.emit('save:request'); }

  extraRewards() {
    const out = [];
    const t = this.taskDone ? TASK_COINS : 0;
    if (this.coinBonus() - t) out.push(`${ICONS.coin} ${this.coinBonus() - t} of them for the treasure`);
    if (t) out.push(`${ICONS.star} Task done: ${this.task.text} (+${t} coins)`);
    for (const s of this.newSets || []) out.push(`${ICONS.star} ${s.name} complete: ${s.text} for good!`);
    if (this.home && (this.relics || []).includes(HATCH_RELIC)) out.push(`${ICONS.star} A hatch under the kraken is open now`);
    for (const id of this.relics || []) if (this.home) out.push(`${ICONS.star} New relic: ${RELICS.find((r) => r.id === id).name}`);
    if (this.deepest) out.push(`Deepest point: ${Math.round(this.deepest / 40)} m`);
    return out;
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.walls) return;
    if (this.phase === 'dock') { this.drawDock(ctx, t); return; }
    const W = this.worldW, cam = this.camY, seen = (y, m = 200) => y > cam - m && y < cam + WORLD_H + m;
    drawAbyssBack(ctx, W, Math.max(0, cam), t, this.zones.length);
    ctx.save(); ctx.translate(0, -cam);
    if (cam < 60) this.drawSurfaceLine(ctx, t);
    const k = this.kraken;
    if (seen(DEPTH, 700)) drawKraken(ctx, k.x, DEPTH - 20, k.wake, k.awake > 0, t);
    drawAbyssWalls(ctx, W, this.walls, cam, t);
    ctx.fillStyle = '#0b1322'; ctx.fillRect(-10, this.depth - 14, W + 20, 500);
    if (this.open && seen(DEPTH, 300)) { ctx.fillRect(-10, DEPTH - 14, this.hatchX - HATCH_HALF + 10, 90); ctx.fillRect(this.hatchX + HATCH_HALF, DEPTH - 14, W, 90); }
    if (seen(DEPTH, 300)) drawHatch(ctx, this.hatchX, DEPTH - 14, HATCH_HALF, this.open, t);
    for (const c of this.chests) if (seen(c.y)) drawChest(ctx, c.x, c.y, c.open, t);
    for (const it of this.items) {
      if (it.gone || !seen(it.y)) continue;
      const y = it.y + Math.sin(t * 2 + (it.ph || 0)) * 4;
      if (it.kind === 'key') drawKey(ctx, it.x, y, t); else if (it.kind === 'relic') { ctx.fillStyle = 'rgba(220,190,255,0.4)'; ctx.beginPath(); ctx.arc(it.x, y, 58 + Math.sin(t * 4) * 5, 0, TAU); ctx.fill(); drawRelic(ctx, it.relic, it.x, y, 1.2, t); }
      else drawLoot(ctx, it.kind, it.x, y, 1.8, t);
    }
    for (const f of this.foes) if (seen(f.y)) this.drawFoe(ctx, f, t);
    if (this.lure) drawDecoy(ctx, this.lure.x + Math.sin(t * 3) * 40, this.lure.y + Math.sin(t * 5) * 14, 1.1, t);
    const alpha = this.inv > 0 && Math.floor(t * 12) % 2 === 0 ? 0.35 : 1;
    if (this.rescue && !this.home) drawFishAt(ctx, 'paddle_turtle', this.x, this.y + 46, 2.1, this.face, t);
    drawFishAt(ctx, this.hero, this.x, this.y, 1.25, this.face, t, { roll: clamp(this.vy / 700, -0.7, 0.7), alpha, tailSpeed: 8 + Math.hypot(this.vx, this.vy) / 45 });
    // the lantern hangs in front of the fish
    const lx = this.x + this.face * 78, ly = this.y + 26; ctx.fillStyle = '#4a5a68'; ctx.fillRect(lx - 10, ly - 16, 20, 5); ctx.fillStyle = '#ffe58a'; ctx.fillRect(lx - 8, ly - 11, 16, 24);
    ctx.restore();
    this.drawDark(ctx, cam);
    ctx.save(); ctx.translate(0, -cam);
    // plankton shines through the dark
    for (const p of this.plankton) if (!p.gone && seen(p.y)) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + t * 0.6 + p.ph, r = i ? 26 + Math.sin(t * 2 + i) * 7 : 0; ctx.fillStyle = i ? 'rgba(150,255,220,0.9)' : 'rgba(150,255,220,0.25)'; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, i ? 7 : 46, 0, TAU); ctx.fill(); }
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.7);
    ctx.restore();
    this.drawPanel(ctx, t);
  }

  drawSurfaceLine(ctx, t) {
    const W = this.worldW;
    ctx.fillStyle = '#c8f2ff'; ctx.fillRect(-10, -420, W + 20, 420);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.beginPath(); for (let x = -10; x <= W + 24; x += 24) ctx.lineTo(x, Math.sin(x * 0.013 + t * 2) * 7); ctx.stroke();
    // the expedition boat
    ctx.save(); ctx.translate(W * 0.5, -6 + Math.sin(t * 1.6) * 5);
    ctx.fillStyle = '#d8593f'; ctx.beginPath(); ctx.moveTo(-190, -46); ctx.lineTo(200, -46); ctx.lineTo(140, 34); ctx.lineTo(-150, 34); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-80, -116, 150, 70); ctx.fillStyle = '#4fb3e8'; ctx.fillRect(-60, -98, 44, 30); ctx.fillRect(4, -98, 44, 30); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-190, -52, 390, 12); ctx.restore();
  }

  drawFoe(ctx, f, t) {
    const [l, r] = this.wallAt(f.y), W = this.worldW;
    if (f.kind === 'jelly') drawFishAt(ctx, 'jelly_bell', f.x, f.y, 1.5, 1, t);
    else if (f.kind === 'puffer') drawFishAt(ctx, 'puffer_pom', f.x, f.y, 1.15 + (f.puff || 0) * 0.5, Math.sign(f.vx), t, { puff: f.puff || 0 });
    else if (f.kind === 'angler') drawFishAt(ctx, 'lantern_angler', f.x, f.y, 1.5, Math.sign(f.vx), t);
    else {
      const wx = f.side < 0 ? l : W - r;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.beginPath(); ctx.ellipse(wx, f.y, 46, 40, 0, 0, TAU); ctx.fill();
      drawFishAt(ctx, 'speckled_moray', wx - f.side * (f.out * 210 - 100), f.y, 1.5, -f.side, t);
    }
  }

  /** Darkness from the second zone down; the lantern makes a hole in it that shrinks as it fades. */
  drawDark(ctx, cam) {
    const dark = clamp((this.y - ZONE_H * 0.7) / (ZONE_H * 2), 0, 0.93) * (1 - 0.35 * clamp((this.y - DEPTH) / 300, 0, 1));   // the moon gives some light of its own
    if (dark <= 0) return;
    const k = clamp(this.light / this.lightMax, 0, 1), R = 260 + 420 * Math.sqrt(k), x = this.x + this.face * 50, y = this.y - cam;
    const g = ctx.createRadialGradient(x, y, R * 0.3, x, y, R);
    g.addColorStop(0, 'rgba(2,8,20,0)'); g.addColorStop(1, `rgba(2,8,20,${dark})`);
    ctx.fillStyle = g; ctx.fillRect(-2, -2, this.worldW + 4, WORLD_H + 4);
  }

  drawPanel(ctx, t) {
    const k = clamp(this.light / this.lightMax, 0, 1), x = 60;
    ctx.fillStyle = 'rgba(4,20,40,0.55)'; ctx.fillRect(x - 20, 178, 350, 150);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = `900 28px ${FONT}`;
    ctx.fillText('Light', x, 212); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 90, 190, 210, 26);
    ctx.fillStyle = k < LOW ? (Math.sin(t * 10) > 0 ? '#ff6b6b' : '#ffb0a0') : '#ffe06b'; ctx.fillRect(x + 90, 190, 210 * k, 26);
    ctx.fillStyle = this.bag.length >= this.room ? '#ffb380' : '#ffffff'; ctx.fillText(`Bag ${this.bag.length}/${this.room}`, x, 258);
    ctx.fillStyle = '#ffe680'; ctx.fillText(`Worth ${this.value}`, x + 160, 258);
    ctx.fillStyle = '#ffffff'; ctx.fillText(`${Math.max(0, Math.round(this.y / 40))} m`, x, 306);
    for (let i = 0; i < this.keys; i++) drawKey(ctx, x + 150 + i * 46, 296, t, 0.6);
    this.relics.forEach((id, i) => drawRelic(ctx, id, x + 180 + (this.keys + i) * 46, 296, 0.6, t));
    ctx.fillStyle = this.task.check(this) ? '#9fe86f' : '#ffffff'; ctx.font = `800 23px ${FONT}`; ctx.fillText(this.task.text, x, 366, 420);
    if (this.decoys > 0 && !this.rescue) {
      const b = this.button;
      ctx.fillStyle = this.lure ? 'rgba(8,40,62,0.4)' : '#ff8a3c'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(b.x, b.y, 74, 0, TAU); ctx.fill(); ctx.stroke();
      drawDecoy(ctx, b.x, b.y, 0.85, t); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `900 30px ${FONT}`; ctx.fillText(`${this.decoys}`, b.x + 52, b.y + 62);
    }
    // depth bar on the right
    const X = this.worldW - 60;
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(X, 200, 12, 600);
    for (let i = 0; i <= this.zones.length; i++) ctx.fillRect(X - 8, 198 + 600 * i / this.zones.length, 28, 5);
    ctx.fillStyle = '#ffe06b'; ctx.beginPath(); ctx.arc(X + 6, 200 + 600 * clamp(this.y / this.depth, 0, 1), 15, 0, TAU); ctx.fill();
    if (this.kraken.wake > 0.05 && !this.kraken.awake) { const W = this.worldW; ctx.fillStyle = 'rgba(4,20,40,0.6)'; ctx.fillRect(W / 2 - 170, 190, 340, 40); ctx.fillStyle = '#ff6b8f'; ctx.fillRect(W / 2 - 160, 200, 320 * this.kraken.wake, 20); }
  }

  drawDock(ctx, t) {
    const W = this.worldW;
    drawAbyssBack(ctx, W, 500, t);
    ctx.fillStyle = 'rgba(4,20,40,0.35)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `900 46px ${FONT}`; ctx.fillText(`Expedition gear · ${this.state.player.coins.toLocaleString('en')} coins`, W / 2, 212);
    Object.entries(GEAR).forEach(([id, g], i) => {
      const r = this.gearRect(i), tier = this.save.gear[id], price = gearPrice(this.state, id), cx = r.x + r.w / 2, ok = price !== null && this.state.player.coins >= price;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = '#d6eef8'; ctx.fillRect(r.x + 10, r.y + 10, r.w - 20, 140);
      drawGear(ctx, id, cx, r.y + 78, tier, t);
      ctx.fillStyle = '#123a52'; ctx.font = `900 34px ${FONT}`; ctx.fillText(g.name, cx, r.y + 188);
      ctx.font = `800 25px ${FONT}`; ctx.fillStyle = '#4a6b80'; ctx.fillText(g.fmt(g.steps[tier]) + (price === null || !g.steps[tier] ? '' : ` → ${g.fmt(g.steps[tier + 1]).replace(/^Holds /, '').replace(/ (light|speed|per dive)$/, '')}`), cx, r.y + 224, r.w - 16);
      ctx.fillStyle = price === null ? '#3a9d5d' : ok ? '#ff9a2e' : '#a9b9c6'; ctx.fillRect(r.x + 24, r.y + 242, r.w - 48, 58);
      ctx.fillStyle = '#ffffff'; ctx.font = `900 29px ${FONT}`; ctx.fillText(price === null ? 'Best there is' : `${price.toLocaleString('en')} coins`, cx, r.y + 281);
    });
    const n = RELICS.length, sp = Math.min(130, (W - 160) / n), rs = Math.min(1, sp / 66);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(W / 2 - n * sp / 2 - 20, 676, n * sp + 40, 18);
    ctx.fillStyle = '#ffffff'; ctx.font = `800 27px ${FONT}`; ctx.fillText(`Relics found: ${this.save.relics.length} of ${n}${fullSets(this.save.relics).length ? ` · full sets: ${fullSets(this.save.relics).map((s) => s.text).join(', ')}` : ''}`, W / 2, 596, W - 80);
    ctx.fillStyle = '#ffe680'; ctx.font = `800 27px ${FONT}`; ctx.fillText(`Task: ${this.task.text} (+${TASK_COINS} coins)`, W / 2, 724, W - 80);
    RELICS.forEach((r, i) => drawRelic(ctx, r.id, W / 2 + (i - (n - 1) / 2) * sp, 643, rs, t, !this.save.relics.includes(r.id)));
    ctx.fillStyle = '#2f9e5f'; ctx.fillRect(W / 2 - 230, 738, 460, 106); ctx.fillStyle = '#ffffff'; ctx.font = `900 58px ${FONT}`; ctx.fillText('Dive!', W / 2, 811);
    drawFishAt(ctx, this.hero, W / 2 - 340, 790 + Math.sin(t * 2) * 8, 1.4, 1, t);
    for (const p of this.pops) this.drawPop(ctx, p, 1.5);
  }
}
