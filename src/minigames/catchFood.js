/**
 * Big Gulp: a free-roaming eat-and-grow game in an open sea. Drag to steer.
 * Eat snacks and smaller fish to grow, keep away from anything with a red
 * ring; the camera zooms out as the fish gets bigger. One bite from a bigger
 * fish ends the run, but the size reached always counts. A giant treat
 * turns up near the end for fish that have grown big enough. At four sizes
 * the fish picks one of three perks for the rest of the run, and now and then
 * something special passes by: a school of small fry, a whale or a current.
 * Speed swims faster, agility turns faster, stamina makes frenzies longer.
 *
 * Sizes are radii in "sea units"; the zoom keeps the player about the same
 * size on screen, so speeds and distances are all given in screen units and
 * divided by the zoom.
 */
import { Adventure } from './adventure.js';
import { rand, chance, pick, randInt } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { feed } from '../sim/fish.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawSea, drawSnack, drawSpecial, drawBoss, drawPerk } from '../render/gulpArt.js';
import { drawWhale } from '../render/towerArt.js';
import { drawTreasure } from '../sim/treasures.js';

export const SEAS = {
  bay: { name: 'Coral bay', level: 1, fish: ['cherry_guppy', 'sunny_dotfish', 'mint_molly', 'tiger_barb', 'sapphire_tang', 'pearlback_grouper'] },
  lake: { name: 'Picnic lake', level: 9, fish: ['pebble_goby', 'bubble_puff', 'stripe_dart', 'ember_wrasse', 'moon_disc', 'spotted_boxfish'] },
  ice: { name: 'Icy sea', level: 16, fish: ['lantern_tetra', 'glass_angel', 'moon_disc', 'zebra_glider', 'puffer_pom', 'hammer_pup'] },
  night: { name: 'Glowing night', level: 22, fish: ['neon_dartling', 'lantern_tetra', 'jelly_bell', 'crystal_finling', 'lantern_angler', 'speckled_moray'] },
  candy: { name: 'Candy wreck', level: 28, fish: ['cherry_guppy', 'fanfin_betta', 'paintbox_dragonet', 'flutterfin', 'thorny_lionet', 'giant_sunfloat'] },
};

/** Perks: one of three is offered each time the fish reaches one of PERK_AT. */
export const PERK_AT = [40, 65, 100, 140];
export const PERKS = {
  fins: { name: 'Quick fins', note: 'Swim 15% faster' },
  mouth: { name: 'Big mouth', note: 'Eat fish your own size' },
  magnet: { name: 'Snack magnet', note: 'Snacks drift to you' },
  shield: { name: 'Bubble shield', note: 'Survive one bite' },
  belly: { name: 'Hungry belly', note: 'Grow 25% more' },
  gold: { name: 'Gold tooth', note: 'Coins count double' },
  party: { name: 'Party fish', note: 'Frenzies start sooner' },
};
const EVENTS = { school: 'A school of small fry!', whale: 'A whale passes by!', current: 'A strong current!' };
const START = 20, HERO_R = 56;      // sea units at the start; radius on screen
const SAFE = 8;                     // seconds before anything dangerous turns up
const BOSS_AT = 62;
export const BOSS_SIZE = 80;
const SPECIAL = { chilli: ['Hot! Super fast!', 6], mint: ['Brrr! They freeze!', 5], balloon: ['Floating! Nobody can bite you', 6] };
const ART_R = 58;                   // half length of the fish art at scale 1

/** Can a fish of size `me` swallow something of size `r`? */
export const canEat = (me, r, mouth = 1) => r <= me * 0.92 * mouth;
/** Is something of size `r` dangerous to a fish of size `me`? In between they just bump. */
export const isDanger = (me, r) => r >= me * 1.12;
/** New size after eating something of size `r`. Growth is steady: the bigger the fish, the less one bite adds. */
export const grow = (me, r, k = 1) => Math.sqrt(me * me + r * r * 0.45 * k * (START / me));

export class CatchFood extends Adventure {
  static id = 'catch';
  static title = 'Big Gulp';
  static blurb = 'Start tiny, eat smaller things and grow huge!';
  static howTo = 'Drag to steer. Eat snacks and smaller fish to grow. Fish with a red ring are bigger than you: one bite and the run is over! At some sizes you can pick a perk. Eat fast to start a gulp frenzy, and be big enough for the giant treat at the end.';
  static statHint = 'Speed swims faster, agility turns faster, stamina makes frenzies longer.';
  static duration = 90;
  static unlockLevel = 4;
  static formatScore(v) { return `${v} cm`; }

  begin() {
    this.setup();
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.face = 1;
    this.size = START; this.z = HERO_R / START;
    this.touch = null;
    this.fishes = []; this.snacks = []; this.boss = null; this.bossMsg = 0;
    this.eatTimes = []; this.frenzy = 0; this.power = null;
    this.eaten = 0; this.over = 0; this.chomp = 0;
    this.sea = 'bay';
    this.perks = []; this.choosing = 0; this.safeT = 0; this.bubble = false;
    this.events = Object.keys(EVENTS).sort(() => Math.random() - 0.5).slice(0, 2); this.event = null; this.whale = null;
    const lvl = this.state.player.level;
    const items = Object.entries(SEAS).map(([id, s]) => ({ id, name: s.name, locked: lvl < s.level, note: lvl < s.level ? `Level ${s.level}` : 'Tap to dive in', art: (ctx, x, y, w) => { ctx.save(); ctx.translate(x - w / 2, y - 130); ctx.scale(0.3, 0.3); drawSea(ctx, id, w / 0.3, 0, 0, 1, 0); ctx.restore(); drawBoss(ctx, id, x, y + 6, 80, 0); } }));
    if (items.filter((i) => !i.locked).length > 1) { this.openMenu('Where shall we eat?', items); this.hint = 'Choose a sea'; } else this.startRun();
  }

  startRun() {
    this.hint = 'Drag to steer. Eat the little things!';
    for (let i = 0; i < 26; i++) this.addSnack(rand(-900, 900), rand(-450, 450));
    for (let i = 0; i < 6; i++) this.addFish(rand(0.4, 0.75), true);
  }

  starThresholds() { return [60, 125, 210]; }
  has(p) { return this.perks.includes(p); }
  edible(r) { return canEat(this.size, r, this.has('mouth') ? 1.12 : 1); }

  down(w) {
    if (this.menu) {
      if (this.choosing && this.choosing < 0.45) return;   // a finger that was steering must not pick by accident
      const id = this.menuTap(w);
      if (!id) return;
      if (this.choosing) this.takePerk(id); else { this.sea = id; this.startRun(); }
      return;
    }
    this.touch = w;
  }
  move(w) { if (this.touch) this.touch = w; }
  up() { this.touch = null; }

  /** Half the view, in screen units, plus a margin. */
  edge(m = 160) { return { w: this.worldW / 2 + m, h: WORLD_H / 2 + m }; }

  addSnack(sx, sy, kind = null) {
    const k = kind || (chance(0.2) ? 'coin' : 'crumb');
    this.snacks.push({ kind: k, x: this.x + sx / this.z, y: this.y + sy / this.z, r: (k === 'crumb' ? rand(13, 21) : k === 'coin' ? 22 : 30) / this.z, n: randInt(0, 99) });
  }

  /** A fish `k` times the player's size, just outside the view. */
  addFish(k, anywhere = false) {
    const e = this.edge(130 + k * HERO_R), side = chance(0.6);
    let sx = side ? pick([-1, 1]) * e.w : rand(-e.w, e.w), sy = side ? rand(-e.h, e.h) : pick([-1, 1]) * e.h;
    if (anywhere) { sx = pick([-1, 1]) * rand(300, 850); sy = rand(-400, 400); }
    const list = SEAS[this.sea].fish;
    const sp = list[clamp(Math.floor((Math.log2(k) + 1.6) * 1.9 + rand(-0.6, 0.6)), 0, list.length - 1)];
    const dir = sx > 0 ? -1 : 1;
    this.fishes.push({ sp, r: this.size * k, x: this.x + sx / this.z, y: this.y + sy / this.z, vx: dir * rand(90, 170), vy: rand(-30, 30), t: rand(0, 9), turn: rand(2, 5) });
  }

  update(dt, t) {
    if (this.gone()) return;
    if (this.menu) { if (this.choosing) { this.choosing += dt; this.time = this.pausedAt; } else this.time = 0; return; }
    if (dt <= 0) return;
    this.safeT = Math.max(0, this.safeT - dt);
    this.fade(dt);
    if (this.over > 0) { this.over += dt; if (this.over > 2) this.finished = true; return; }
    this.chomp = Math.max(0, this.chomp - dt);
    this.frenzy = Math.max(0, this.frenzy - dt);
    this.bossMsg = Math.max(0, this.bossMsg - dt);
    if (this.power) { this.power.t -= dt; if (this.power.t <= 0) this.power = null; }
    this.swim(dt);
    this.z = damp(this.z, HERO_R / this.size, 2.5, dt);
    this.spawn(dt);
    this.moveFishes(dt);
    if (this.over) return;
    this.eatSnacks(dt);
    this.updateBoss();
    this.updateEvents(dt);
    if (this.perks.length < PERK_AT.length && this.size >= PERK_AT[this.perks.length]) this.offerPerks();
    this.score = Math.round(this.size);
    if (this.time > 6) this.hint = this.frenzy > 0 ? 'Gulp frenzy!' : this.boss ? `Giant treat! ${this.size >= BOSS_SIZE ? 'Eat it!' : `Grow to ${BOSS_SIZE} cm first`}` : this.time > SAFE ? 'Keep away from red rings' : 'Eat the little things!';
  }

  swim(dt) {
    let ax = 0, ay = 0;
    if (this.touch) {
      const dx = this.touch.x - this.worldW / 2, dy = this.touch.y - WORLD_H / 2, d = Math.hypot(dx, dy);
      if (d > 20) { const k = Math.min(1, d / 220); ax = dx / d * k; ay = dy / d * k; }
    }
    const v = statLerp(this.stats.speed, 390, 480) * (this.has('fins') ? 1.15 : 1) * (this.power?.kind === 'chilli' ? 1.5 : 1);
    const turn = statLerp(this.stats.agility, 4, 8);
    this.vx = damp(this.vx, ax * v, turn, dt); this.vy = damp(this.vy, ay * v, turn, dt);
    this.x += this.vx / this.z * dt; this.y += this.vy / this.z * dt;
    if (this.event?.kind === 'current') this.x += this.event.dir * 130 / this.z * dt;
    if (Math.abs(this.vx) > 30) this.face = Math.sign(this.vx);
  }

  spawn() {
    const e = this.edge(), far = (o, m) => Math.abs(o.x - this.x) * this.z > e.w + m || Math.abs(o.y - this.y) * this.z > e.h + m;
    this.snacks = this.snacks.filter((s) => !s.gone && !far(s, 160));
    this.fishes = this.fishes.filter((f) => !f.gone && !far(f, 420) && f.r * this.z > 9);
    while (this.snacks.length < 30) {
      // new snacks appear just outside the view, mostly where the player is heading
      const side = chance(0.6), sx = side ? (chance(0.7) ? Math.sign(this.vx) || 1 : pick([-1, 1])) * rand(e.w - 80, e.w + 120) : rand(-e.w, e.w);
      const sy = side ? rand(-e.h, e.h) : (chance(0.7) ? Math.sign(this.vy) || 1 : pick([-1, 1])) * rand(e.h - 80, e.h + 120);
      this.addSnack(sx, sy, chance(0.022) ? pick(Object.keys(SPECIAL)) : null);
    }
    const big = this.fishes.filter((f) => isDanger(this.size, f.r)).length;
    const hard = clamp((this.time - SAFE) / 60, 0, 1);
    if (this.fishes.length - big < 9) this.addFish(rand(0.35, 0.88));
    if (this.time > SAFE && big < 2 + hard * 3) this.addFish(chance(0.25) ? rand(1.9, 2.6) : rand(1.2, 1.7));
  }

  moveFishes(dt) {
    const frozen = this.power?.kind === 'mint';
    for (const f of this.fishes) {
      const dx = (this.x - f.x) * this.z, dy = (this.y - f.y) * this.z, d = Math.hypot(dx, dy) || 1;
      const rs = f.r * this.z, danger = isDanger(this.size, f.r), food = this.edible(f.r);
      if (!frozen) {
        f.t += dt;
        let gx = f.vx, gy = f.vy, v = 130;
        const floating = this.power?.kind === 'balloon' || this.safeT > 0;
        f.chase = danger && !floating && this.time > SAFE && d < 300 + rs * 1.2;
        if (f.chase) { gx = dx; gy = dy; v = 255; }
        else if (food && d < 230) { gx = -dx; gy = -dy; v = 235; }
        else if ((f.turn -= dt) < 0) { f.turn = rand(2, 5); const a = rand(-0.5, 0.5); f.wx = Math.cos(a) * Math.sign(f.vx || 1) * (chance(0.2) ? -1 : 1); f.wy = Math.sin(a); }
        if (!f.chase && !(food && d < 230) && f.wx) { gx = f.wx; gy = f.wy; }
        const l = Math.hypot(gx, gy) || 1;
        f.vx = damp(f.vx, gx / l * v, 2.2, dt); f.vy = damp(f.vy, gy / l * v, 2.2, dt);
        f.x += f.vx / this.z * dt; f.y += f.vy / this.z * dt;
      }
      const hit = d < HERO_R * 0.75 + rs * 0.75;
      if (!hit) continue;
      if (food) {
        f.gone = true;
        this.gulp(f.r);
        this.popAt(this.worldW / 2, WORLD_H / 2 - 80, 'Gulp!', '#d6ffbf');
        // the swallowed fish pops back out in a bubble, unharmed
        this.pops.push({ x: this.worldW / 2 - this.face * 60, y: WORLD_H / 2, text: '', t: 1.3, bubble: f.sp, s: Math.max(0.25, rs / ART_R * 0.6), vx: -this.face * 170, vy: -330 });
      } else if (danger && this.power?.kind !== 'balloon' && this.safeT <= 0 && !frozen) { if (this.bubble) { this.popShield(f, dx, dy, d); continue; } this.swallowed(f); return; }
      else if (!danger) { this.vx -= dx / d * -420; this.vy -= dy / d * -420; f.vx = -dx / d * 260; f.vy = -dy / d * 260; }
    }
  }

  /** Eat something of size r: grow, and start a frenzy when it goes fast. */
  gulp(r, pow = 1) {
    this.size = grow(this.size, r, pow * (this.frenzy > 0 ? 2 : 1) * (this.has('belly') ? 1.25 : 1));
    this.eaten++;
    this.chomp = 0.18;
    this.emit('minigame:point');
    this.eatTimes.push(this.time);
    this.eatTimes = this.eatTimes.filter((s) => this.time - s < 4);
    if (this.eatTimes.length >= this.frenzyAt && this.frenzy <= 0) {
      this.frenzy = statLerp(this.stats.stamina, 4, 7);
      this.eatTimes = [];
      this.popAt(this.worldW / 2, 250, 'GULP FRENZY!', '#ffe680');
      this.emit('minigame:splash');
    }
  }

  eatSnacks(dt) {
    const pull = this.frenzy > 0 ? 330 : this.has('magnet') ? 240 : 0;
    for (const s of this.snacks) {
      const dx = (this.x - s.x) * this.z, dy = (this.y - s.y) * this.z, d = Math.hypot(dx, dy) || 1;
      if (d < pull) { s.x += dx / d * 620 / this.z * dt; s.y += dy / d * 620 / this.z * dt; }
      if (d > HERO_R + 18) continue;
      s.gone = true;
      if (s.kind === 'crumb') { this.gulp(this.size * 0.34); continue; }
      if (s.kind === 'coin') { this.addCoins(this.has('gold') ? 2 : 1); this.emit('minigame:point'); continue; }
      const [text, secs] = SPECIAL[s.kind];
      this.power = { kind: s.kind, t: secs, max: secs };
      this.popAt(this.worldW / 2, 300, text, '#ffe680');
      this.emit('minigame:pop');
    }
  }

  // ---------- perks and events ----------

  get frenzyAt() { return this.has('party') ? 7 : 10; }
  offerPerks() {
    const items = Object.keys(PERKS).filter((p) => !this.has(p)).sort(() => Math.random() - 0.5).slice(0, 3);
    this.choosing = 0.001; this.pausedAt = this.time; this.touch = null;
    this.openMenu(`${PERK_AT[this.perks.length]} cm! Pick a perk`, items.map((id) => ({ id, ...PERKS[id], art: (ctx, x, y, w) => drawPerk(ctx, id, x, y, w) })));
    this.emit('minigame:splash');
  }
  takePerk(id) {
    this.perks.push(id);
    this.choosing = 0;
    this.safeT = 1.5;                  // time to find the way again
    if (id === 'shield') this.bubble = true;
    this.popAt(this.worldW / 2, 300, `${PERKS[id].name}!`, '#d6ffbf');
  }
  popShield(f, dx, dy, d) {
    this.bubble = false; this.safeT = 2;
    f.vx = -dx / d * 500; f.vy = -dy / d * 500;
    this.vx = dx / d * 420; this.vy = dy / d * 420;
    this.popAt(this.worldW / 2, WORLD_H / 2 - 100, 'Shield popped!', '#bfefff');
    this.burst(this.worldW / 2, WORLD_H / 2, '#dff6ff', 16, { left: 350, right: 350 });
    this.emit('minigame:bonk');
  }

  updateEvents(dt) {
    const n = this.eventsDone || 0;
    if (!this.event && n < this.events.length && this.time > 22 + n * 21) this.startEvent(this.events[n]);
    const e = this.event;
    if (!e) return;
    e.t += dt;
    if (e.kind === 'current' && (e.drop -= dt) <= 0) { e.drop = 0.22; this.addSnack(-e.dir * rand(300, 900), rand(-420, 420), chance(0.12) ? 'coin' : 'crumb'); }
    if (e.kind === 'whale') {
      // harmless, but it takes up a lot of room and drops snacks and coins as it goes
      const w = this.whale, z = this.z;
      w.x += w.dir * 210 / z * dt;
      const dx = (this.x - w.x) * z, dy = (this.y - w.y) * z;
      if (Math.abs(dx) < 330 && Math.abs(dy) < 150) this.vy = damp(this.vy, (Math.sign(dy) || 1) * 420, 8, dt);
      if ((e.drop -= dt) <= 0) { e.drop = 0.16; this.snacks.push({ kind: chance(0.18) ? 'coin' : 'crumb', x: w.x - w.dir * 330 / z, y: w.y + rand(-110, 110) / z, r: rand(16, 22) / z, n: randInt(0, 99) }); }
    }
    if (e.t > e.secs) { this.event = null; this.whale = null; this.eventsDone = n + 1; }
  }
  startEvent(kind) {
    const dir = pick([-1, 1]), e = this.edge();
    this.event = { kind, t: 0, dir, drop: 0, secs: kind === 'school' ? 3 : kind === 'whale' ? 14 : 8 };
    this.popAt(this.worldW / 2, 270, EVENTS[kind], '#ffe680');
    this.emit('minigame:splash');
    if (kind === 'whale') this.whale = { x: this.x - dir * (e.w + 260) / this.z, y: this.y + rand(-180, 180) / this.z, dir };
    if (kind === 'school') {
      const sp = SEAS[this.sea].fish[0], y0 = rand(-250, 250);
      for (let i = 0; i < 14; i++) this.fishes.push({ sp, r: this.size * rand(0.3, 0.42), x: this.x + (-dir * (e.w - 40) - dir * (i % 5) * 80) / this.z, y: this.y + (y0 + (i % 3 - 1) * 70 + rand(-20, 20)) / this.z, vx: dir * 170, vy: 0, wx: dir, wy: 0, t: rand(0, 9), turn: 9 });
    }
  }

  updateBoss() {
    if (!this.boss && this.time > BOSS_AT && !this.bossDone) {
      this.boss = { x: this.x + 900 / this.z * (this.face || 1), y: this.y - 200 / this.z };
      this.popAt(this.worldW / 2, 250, 'A giant treat!', '#ffe680');
      this.emit('minigame:splash');
    }
    const b = this.boss;
    if (!b) return;
    const dx = (b.x - this.x) * this.z, dy = (b.y - this.y) * this.z, d = Math.hypot(dx, dy) || 1, r = BOSS_SIZE * this.z;
    if (d > HERO_R * 0.6 + r * 0.8) return;
    if (this.size >= BOSS_SIZE) {
      this.boss = null; this.bossDone = true;
      this.size *= 1.3;
      this.addCoins(25);
      this.chomp = 0.4;
      this.popAt(this.worldW / 2, 280, 'GIANT GULP! +25', '#ffe680');
      this.burst(this.worldW / 2, WORLD_H / 2, '#ffe0a8', 30, { left: 500, right: 500 });
      this.emit('minigame:splash');
    } else {
      this.vx = -dx / d * 420; this.vy = -dy / d * 420;
      if (this.bossMsg <= 0) { this.bossMsg = 1.5; this.popAt(this.worldW / 2, 280, 'Too big for you yet!', '#ffb3b3'); this.emit('minigame:bonk'); }
    }
  }

  swallowed(f) {
    this.over = 0.001;
    this.eater = f;
    f.face = Math.sign(this.x - f.x) || 1;
    this.emit('minigame:bonk');
    this.hint = 'Gulp! That one was bigger.';
  }

  finish() {
    if (this.fish) feed(this.fish, Math.min(40, this.eaten));
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.fishes) return;
    const W = this.worldW, z = this.z;
    const sx = (o) => W / 2 + (o.x - this.x) * z, sy = (o) => WORLD_H / 2 + (o.y - this.y) * z;
    drawSea(ctx, this.sea, W, this.x, this.y, Math.min(z, 1.5), t);
    if (this.menu && !this.choosing) { this.drawMenu(ctx); return; }
    if (this.event?.kind === 'current') this.drawCurrentLines(ctx, W, t);
    if (this.whale) { ctx.save(); ctx.translate(sx(this.whale), sy(this.whale)); ctx.scale(this.whale.dir * 2, 2); drawWhale(ctx, 0, -70, t, 0); ctx.restore(); }
    for (const s of this.snacks) {
      const x = sx(s), y = sy(s), r = s.r * z;
      if (s.kind === 'crumb') drawSnack(ctx, this.sea, s.n, x, y, r, t);
      else if (s.kind === 'coin') drawTreasure(ctx, 'coin', x, y, r / 14, t);
      else drawSpecial(ctx, s.kind, x, y, r, t);
    }
    if (this.boss) {
      const x = sx(this.boss), y = sy(this.boss);
      drawBoss(ctx, this.sea, x, y, BOSS_SIZE * z, t);
      if (x < 0 || x > W || y < 0 || y > WORLD_H) {
        const a = Math.atan2(y - WORLD_H / 2, x - W / 2), px = W / 2 + Math.cos(a) * 330, py = WORLD_H / 2 + Math.sin(a) * 330;
        ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = '#ffe680'; ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(-16, -34); ctx.lineTo(-4, 0); ctx.lineTo(-16, 34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    const frozen = this.power?.kind === 'mint';
    for (const f of [...this.fishes].sort((a, b) => a.r - b.r)) {
      const x = sx(f), y = sy(f), r = f.r * z;
      if (x < -r * 2 || x > W + r * 2 || y < -r * 2 || y > WORLD_H + r * 2) continue;
      if (f === this.eater && this.over > 0) continue;
      if (isDanger(this.size, f.r)) {
        ctx.strokeStyle = f.chase ? `rgba(255,60,60,${0.75 + Math.sin(t * 12) * 0.25})` : 'rgba(255,80,80,0.6)'; ctx.lineWidth = f.chase ? 10 : 7;
        ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, TAU); ctx.stroke();
        if (f.chase) { ctx.fillStyle = 'rgba(255,70,70,0.14)'; ctx.fill(); }
      }
      drawFishAt(ctx, f.sp, x, y, r / ART_R, f.vx >= 0 ? 1 : -1, frozen ? 0 : t + f.t, { roll: clamp(f.vy / 400, -0.5, 0.5), happy: !f.chase });
      if (frozen) circle2(ctx, x, y, r * 1.05);
    }
    this.drawHero(ctx, t);
    this.drawBits(ctx);
    for (const p of this.pops) {
      if (!p.bubble) { this.drawPop(ctx, p, 1.8); continue; }
      ctx.globalAlpha = Math.min(1, p.t * 2);
      drawFishAt(ctx, p.bubble, p.x, p.y, p.s, 1, t, { roll: t * 3 });
      ctx.fillStyle = 'rgba(225,250,255,0.35)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * ART_R + 14, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.drawMeters(ctx, t);
    if (this.menu) this.drawMenu(ctx);
  }

  drawCurrentLines(ctx, W, t) {
    const d = this.event.dir;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const x = (((i * 397 + d * t * 620) % (W + 400)) + W + 400) % (W + 400) - 200, y = 215 + (i * 173) % 640; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 80, y - 18, x + 160, y); ctx.stroke(); }
  }

  drawHero(ctx, t) {
    const W = this.worldW, x = W / 2, y = WORLD_H / 2, s = HERO_R / ART_R * (this.size * this.z / HERO_R);
    if (this.over > 0) {
      // swallowed, then spat out in a bubble
      const f = this.eater, r = f.r * this.z / ART_R, k = this.over;
      if (k > 0.8) {
        const q = k - 0.8;
        drawFishAt(ctx, this.hero, x + f.face * q * 420, y - q * 330, s, f.face, t, { roll: q * 5 });
        ctx.fillStyle = 'rgba(225,250,255,0.35)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + f.face * q * 420, y - q * 330, HERO_R + 22, 0, TAU); ctx.fill(); ctx.stroke();
      }
      drawFishAt(ctx, f.sp, x - f.face * f.r * this.z * 0.3, y, r * (1 + Math.sin(Math.min(1, k / 0.8) * Math.PI) * 0.12), f.face, t, { puff: k < 0.8 ? 0.5 : 0 });
      return;
    }
    if (this.frenzy > 0) { ctx.fillStyle = `rgba(255,220,90,${0.3 + Math.sin(t * 12) * 0.1})`; ctx.beginPath(); ctx.arc(x, y, 100 + Math.sin(t * 12) * 8, 0, TAU); ctx.fill(); }
    const roll = clamp(this.vy / 600, -0.6, 0.6), p = this.power?.kind;
    if (p === 'chilli') for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; ctx.fillStyle = `rgba(255,${120 + i * 15},50,${0.8 * (1 - q)})`; ctx.beginPath(); ctx.arc(x - this.face * (55 + q * 90), y + Math.sin(i * 9) * 18, 20 * (1 - q) + 5, 0, TAU); ctx.fill(); }
    drawFishAt(ctx, this.hero, x, y, s * (1 + this.chomp * 0.8), this.face, t, { roll, tailSpeed: 9 + Math.hypot(this.vx, this.vy) / 50, puff: p === 'balloon' ? 1 : 0 });
    if (this.bubble || this.safeT > 0) { ctx.strokeStyle = 'rgba(200,240,255,0.95)'; ctx.lineWidth = 6; ctx.globalAlpha = this.bubble || Math.sin(t * 14) > 0 ? 1 : 0.4; ctx.beginPath(); ctx.arc(x, y, 80 + Math.sin(t * 5) * 3, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    if (p === 'balloon') { ctx.strokeStyle = '#d9b3ff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 86 + Math.sin(t * 4) * 4, 0, TAU); ctx.stroke(); }
  }

  drawMeters(ctx, t) {
    const bar = (y, k, c) => { ctx.fillStyle = 'rgba(8,40,62,0.5)'; ctx.fillRect(60, y, 260, 20); ctx.fillStyle = c; ctx.fillRect(60, y, 260 * clamp(k, 0, 1), 20); };
    bar(210, this.frenzy > 0 ? this.frenzy / 7 : this.eatTimes.length / this.frenzyAt, '#ffd23f');
    this.perks.forEach((id, i) => { ctx.save(); ctx.translate(88 + i * 62, 320); ctx.scale(0.36, 0.36); drawPerk(ctx, id, 0, 0, 150); ctx.restore(); });
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.font = '900 24px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.fillText('Frenzy', 62, 200);
    if (this.power) { bar(244, this.power.t / this.power.max, { chilli: '#ff6b4a', mint: '#8ff0d2', balloon: '#c79bff' }[this.power.kind]); }
  }
}

function circle2(ctx, x, y, r) { ctx.fillStyle = 'rgba(200,240,255,0.55)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }
