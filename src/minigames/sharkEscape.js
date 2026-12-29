/**
 * Shark escape: a side-view chase through the open sea. The fish swims in
 * three lanes with the shark snapping behind it: swipe up or down to change
 * lane, right to dash through anything with a golden ring, left to brake.
 * A run crosses three random places, with a leap over the waves between
 * them, and ends at a safe cave after 600 m. Reaching it opens the deep route:
 * five places, a second shark and a cave at 1,000 m. Bumps cost a heart and let the
 * shark catch up; clean swimming pulls ahead again.
 * Speed pulls away faster, agility changes lanes faster, stamina gives hearts.
 */
import { Adventure } from './adventure.js';
import { rand, pick, chance } from '../core/rng.js';
import { clamp, damp, lerp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { drawShark, drawWarn, drawFishAt, drawHearts } from '../render/minigameArt.js';
import { drawPlace, drawObstacle, drawPower, drawTurtle, drawSky, drawSurface, drawBoat, drawCave, drawDecoy, drawRouteCard } from '../render/runnerArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { ICONS } from '../ui/icons.js';
import { SwipeReader, makeRow, ensureMissions, missionHave, missionText, bookRun, newRunCounters, MISSION_REWARD } from './runner.js';

export function heartsFor(stamina) { return stamina >= 70 ? 3 : stamina >= 35 ? 2 : 1; }

export const PLACES = {
  reef:  { name: 'Coral reef',     solid: ['coral', 'rock'],     breakable: 'clam',   mover: 'jelly' },
  wreck: { name: 'Shipwreck',      solid: ['anchor', 'net'],     breakable: 'crate' },
  kelp:  { name: 'Kelp forest',    solid: ['log', 'rock'],       breakable: 'tangle', mover: 'jelly' },
  vents: { name: 'Volcano vents',  solid: ['spire', 'steam'],    breakable: 'crust' },
  city:  { name: 'Sunken city',    solid: ['column', 'statue'],  breakable: 'vase',   mover: 'jelly' },
  ice:   { name: 'Icy sea',        solid: ['berg', 'icicle'],    breakable: 'iceblock', mover: 'jelly' },
  night: { name: 'Night city',     solid: ['lamp', 'taxi'],      breakable: 'neon',   mover: 'jelly' },
};

export const PX_PER_M = 90;
export const PLACE_M = 200;               // metres per place
export const CAVE_M = PLACE_M * 3;
/** The two routes: how many places, metres for 1, 2 and 3 stars, and coins for reaching the cave. */
export const ROUTES = {
  home: { name: 'Safe cave', places: 3, stars: [200, 400, 600], bonus: 0 },
  deep: { name: 'Deep cave', places: 5, stars: [250, 550, 1000], bonus: 50 },
};
const TWO_SHARKS_M = 300;                 // the second shark joins here on the deep route
const LANE_Y = [330, 500, 670];
const LEAP_PX = 1900;                     // length of the jump over the waves
const LUNGE_PX = 2300;                    // clear water for a shark lunge
const LEAP_CAM = 620;                     // how far the camera rises
const POWER_TIME = { magnet: 8, turtle: 5, decoy: 8 };
const POWER_TEXT = { magnet: 'Coin magnet!', turtle: 'Turtle ride!', decoy: 'Go get it, shark!' };
const DASH_TIME = 0.45, DASH_WAIT = 1;
const FLIP_COINS = 3;
// full walls: extra clear water before one, where its arrow shows, where the dash is
// ready again whatever came before, and how close a running dash carries on until it is through
const WALL_ROOM = 0.5, WALL_SIGN = 1000, WALL_READY = 700, WALL_HOLD = 500;

export class SharkEscape extends Adventure {
  static id = 'shark';
  static title = 'Shark escape';
  static blurb = 'Race through the open sea with a shark on your tail. Can you reach the safe cave?';
  static howTo = 'Swipe up or down to change lanes. Swipe right to dash through things with a golden ring, and left to brake. When all three lanes are blocked, follow the "Dash!" arrow: your dash is always ready there. When a red "!" shows, the shark is about to lunge along that lane: get out! A wind-up fish keeps the shark busy for a while. Reach the cave at 600 m to open the deep route. You keep the coins you pick up.';
  static statHint = 'Speed pulls away from the shark, agility changes lanes faster, stamina gives extra hearts.';
  static unlockLevel = 8;

  begin() {
    this.setup();
    this.route = 'home';
    this.reached = false;
    if ((this.state.medals || []).includes('shark1')) {
      this.openMenu('Which way?', Object.entries(ROUTES).map(([id, r]) => ({ id, name: r.name, note: `${r.places * PLACE_M} m${id === 'deep' ? ', two sharks!' : ''}`, art: (ctx, x, y, w) => drawRouteCard(ctx, id, x, y, w) })));
    } else this.startRun();
  }

  startRun() {
    const n = ROUTES[this.route].places;
    this.bumps = 0;
    this.wasOpen = (this.state.medals || []).includes('shark1');
    this.shark2 = { y: LANE_Y[1], in: 0 };   // in: 0 = out of sight, 1 = joined the chase
    // a long run: one heart more than the short games give
    this.hearts = this.maxHearts = heartsFor(this.stats.stamina) + 1;
    this.swipe = new SwipeReader();
    this.pos = 0;                 // px travelled
    this.lane = 1;
    this.y = LANE_Y[1];
    this.gap = 0.7;               // 0 = the shark has you, 1 = far behind
    this.sharkY = this.y;
    this.inv = 0; this.dash = 0; this.dashWait = 0; this.brake = 0;
    this.shield = false;
    this.power = { magnet: 0, turtle: 0, decoy: 0 };
    this.run = newRunCounters();
    this.cleanFrom = 0;
    this.lunge = null;
    this.leap = null;
    this.home = 0;                // seconds since reaching the cave
    this.caught = 0;
    this.rows = []; this.items = [];
    this.missions = ensureMissions(this.state).list.map((m) => ({ ...m, told: false }));
    this.done = [];
    this.places = Object.keys(PLACES).sort(() => Math.random() - 0.5).slice(0, n);
    const P = PLACE_M * PX_PER_M;
    // stretches without obstacles, where something special happens
    this.zones = [{ kind: 'lunge', at: P * 0.55, len: LUNGE_PX }];
    for (let i = 1; i < n; i++) {
      this.zones.push({ kind: 'leap', at: P * i, len: LEAP_PX });
      this.zones.push({ kind: 'lunge', at: P * (i + rand(0.35, 0.45)), len: LUNGE_PX });
      this.zones.push({ kind: 'lunge', at: P * (i + rand(0.66, 0.73)), len: LUNGE_PX });
    }
    this.zones.push({ kind: 'cave', at: P * n - 700, len: 1e9 });
    this.nextAt = 1300;
    this.nextPower = rand(3500, 5000);
    this.prevRow = null;
    this.fill();
  }

  /** Metres to the cave on this route. */
  get goal() { return ROUTES[this.route || 'home'].places * PLACE_M; }
  get deep() { return this.route === 'deep'; }
  starThresholds() { return ROUTES[this.route || 'home'].stars; }
  /** Stars are for distance only, so coins can't stand in for reaching the cave. */
  stars() {
    return this.starThresholds().filter((m) => this.metres >= m).length;
  }

  get fx() { return this.worldW * 0.36; }
  get metres() { return Math.min(this.goal, Math.floor((this.pos || 0) / PX_PER_M)); }
  get safe() { return this.power.turtle > 0 || !!this.leap || this.home > 0; }
  screenX(at) { return at - this.pos + this.fx; }

  /** Lay the track a screen or so ahead. */
  fill() {
    while (this.nextAt < this.pos + this.worldW + 500) {
      let at = this.nextAt;
      const zone = this.zones.find((z) => at > z.at - 260 && at < z.at + z.len);
      if (zone) {
        this.nextAt = zone.at + zone.len + (zone.kind === 'leap' ? 750 : 60); // a leap needs time to look around after landing
        this.prevRow = null;
        continue;
      }
      const hard = clamp(at / (CAVE_M * PX_PER_M), 0, 1);
      const place = this.places[Math.min(this.places.length - 1, Math.floor(at / (PLACE_M * PX_PER_M)))];
      const step = 660 - 160 * hard, late = at + step * WALL_ROOM;
      // no wall where the extra room would push it into a special stretch
      const row = makeRow(PLACES[place], this.prevRow, hard, !this.zones.some((z) => late > z.at - 260 && late < z.at + z.len));
      if (row.wall) at = late;
      row.at = at;
      row.blocks.forEach((b) => { b.ph = rand(0, TAU); });
      this.rows.push(row);
      // a trail of coins, or now and then a power-up, leads through to the next gap
      if (at > this.nextPower) {
        this.items.push({ kind: pick(['magnet', 'shield', 'turtle', 'decoy']), at: at + step / 2, y: LANE_Y[row.path] });
        this.nextPower = at + rand(6500, 9000);
      } else if (chance(0.62)) {
        for (let i = 0; i < 4; i++) this.items.push({ kind: 'coin', at: at + step * 0.26 + i * 72, y: LANE_Y[row.path] });
      }
      this.prevRow = row;
      this.nextAt = at + step;
    }
  }

  /** The full wall coming up within `px`, or undefined. It counts until the fish is all the way through. */
  wallAhead(px) {
    return this.rows.find((r) => r.wall && !r.blocks.some((b) => b.breakable && b.gone) && r.at - this.pos > -90 && r.at - this.pos < px);
  }

  // ---------- controls ----------

  down(w) {
    if (this.menu) { const id = this.menuTap(w); if (id) { this.route = id; this.startRun(); } return; }
    this.swipe.down(w);
  }
  move(w) { if (this.menu) return; const dir = this.swipe.move(w); if (dir) this.act(dir); }
  up() { this.swipe?.up(); }

  act(dir) {
    if (this.home > 0 || this.caught > 0) return;
    if (this.leap) {
      if (!this.leap.flip) {
        this.leap.flip = 0.001;
        this.run.flips++;
        this.addCoins(FLIP_COINS);
        this.pop('Flip!', '#ffe680');
        this.emit('minigame:point');
      }
      return;
    }
    if (dir === 'up') this.lane = Math.max(0, this.lane - 1);
    else if (dir === 'down') this.lane = Math.min(2, this.lane + 1);
    else if (dir === 'right') {
      if (this.dashWait > 0) return;
      this.dash = DASH_TIME; this.dashWait = DASH_WAIT; this.brake = 0;
      this.emit('minigame:pop');
    } else if (this.dash <= 0) this.brake = 0.6;
  }

  pop(text, color) { this.popAt(this.fx, this.y - 80, text, color); }
  addCoins(n) { super.addCoins(n); this.run.coins += n; if (this.power.magnet > 0) this.run.pulled += n; }

  // ---------- the run ----------

  update(dt, t) {
    if (this.gone() || dt <= 0) return;
    if (this.menu) { this.time = 0; return; }
    this.fade(dt);
    if (this.caught > 0) {
      this.caught += dt;
      if (this.caught > 1.3) this.finished = true;
      return;
    }
    if (this.home > 0) { this.goHome(dt); return; }

    const hard = clamp(this.pos / (CAVE_M * PX_PER_M), 0, 1);
    let v = 540 + 120 * hard + 60 * clamp((this.pos / PX_PER_M - CAVE_M) / 400, 0, 1);
    if (this.leap) v = 700;
    else if (this.power.turtle > 0) v *= 1.45;
    else if (this.dash > 0) v *= 1.5;
    else if (this.brake > 0) v *= 0.5;
    this.pos += v * dt;

    this.inv = Math.max(0, this.inv - dt);
    if (this.dash <= dt && this.dash > 0 && this.wallAhead(WALL_HOLD)) this.dash = dt * 1.01;
    this.dash = Math.max(0, this.dash - dt);
    this.dashWait = this.dash <= 0 && this.wallAhead(WALL_READY) ? 0 : Math.max(0, this.dashWait - dt);
    if (!this.leap) for (const k of Object.keys(this.power)) this.power[k] = Math.max(0, this.power[k] - dt);
    this.gap = Math.min(1, this.gap + (statLerp(this.stats.speed, 0.015, 0.05) + (this.power.decoy > 0 ? 0.3 : 0)) * dt);
    if (this.brake > 0) { this.brake -= dt; this.gap -= 0.16 * dt; }
    if (!this.leap) this.y = damp(this.y, LANE_Y[this.lane], statLerp(this.stats.agility, 8, 17), dt);
    this.sharkY = damp(this.sharkY, this.lunge ? LANE_Y[this.lunge.lane] : this.y, this.lunge ? 9 : 2.2, dt);

    const s2 = this.shark2;
    s2.in = clamp(s2.in + (this.deep && this.metres >= TWO_SHARKS_M ? 0.7 : -1) * dt, 0, 1);
    s2.y = damp(s2.y, this.lunge?.lanes[1] !== undefined ? LANE_Y[this.lunge.lanes[1]] : LANE_Y[1] + Math.sin(t * 0.9) * 150, this.lunge ? 9 : 2, dt);

    this.startZones();
    if (this.leap) this.updateLeap(dt);
    if (this.lunge) this.updateLunge(dt);
    this.updateRows(t);
    this.updateItems(dt);
    this.fill();
    if (this.caught > 0) return;

    const m = this.metres;
    this.run.metres = m;
    this.run.cleanest = Math.max(this.run.cleanest, (this.pos - this.cleanFrom) / PX_PER_M);
    this.score = m + this.coins;
    const place = PLACES[this.places[Math.min(this.places.length - 1, Math.floor(m / PLACE_M))]].name;
    this.run.places = Math.min(this.places.length, 1 + Math.floor(m / PLACE_M));
    this.hint = m < 12 ? 'Swipe up or down to change lanes' : `${place} · ${this.goal - m} m to the cave`;
    if (this.run.walls < 2 && !this.leap && this.wallAhead(WALL_SIGN)) this.hint = 'All lanes blocked: swipe right to dash through the golden ring!';
    this.checkMissions();
    if (this.pos >= this.goal * PX_PER_M) {
      this.home = 0.001;
      this.reached = true;
      if (ROUTES[this.route].bonus) { this.addCoins(ROUTES[this.route].bonus); this.pop(`+${ROUTES[this.route].bonus} coins`, '#ffe680'); }
      this.lunge = null;
      this.run.home = 1;
      this.checkMissions();
      this.hint = 'Safe at last!';
      this.emit('minigame:point');
    }
  }

  startZones() {
    const z = this.zones[0];
    if (!z || this.pos < z.at || z.kind === 'cave') return;
    this.zones.shift();
    if (z.kind === 'leap') {
      this.leap = { from: this.pos, y0: this.y, k: 0, flip: 0 };
      this.dash = this.brake = 0;
      this.lunge = null;
      this.run.leaps++;
      this.boats = [z.at + LEAP_PX * 0.5, z.at + LEAP_PX * 0.5 + rand(620, 760)];
      for (let i = 0; i < 9; i++) this.items.push({ kind: 'coin', air: true, at: this.pos + LEAP_PX * (0.24 + i * 0.065), y: this.leapY(0.24 + i * 0.065, this.y) });
      this.emit('minigame:splash');
    } else if (this.power.turtle <= 0.8 && this.power.decoy <= 0.8) {
      // two sharks take two lanes, but a lane next to the fish always stays free
      const lanes = [this.lane];
      if (this.shark2.in >= 1) lanes.push(this.lane === 1 ? pick([0, 2]) : 2 - this.lane);
      this.lunge = { lane: this.lane, lanes, t: 0, state: 'warn', hit: false };
      this.emit('minigame:bonk');
    }
  }

  /** Height along the jump: from the lane, up over the boats, and back to the middle lane. */
  leapY(k, y0) { return lerp(y0, LANE_Y[1], k) - Math.sin(k * Math.PI) * 860; }
  /** The camera follows the jump, so the sky comes into view. */
  get camY() { return this.leap ? -Math.sin(clamp(this.leap.k, 0, 1) * Math.PI) * LEAP_CAM : 0; }

  updateLeap(dt) {
    const l = this.leap;
    l.k = (this.pos - l.from) / LEAP_PX;
    if (l.flip > 0) l.flip = Math.min(1, l.flip + dt * 1.8);
    if (l.k >= 1) {
      this.leap = null;
      this.lane = 1;
      this.y = LANE_Y[1];
      this.gap = Math.min(1, this.gap + 0.15);
      this.emit('minigame:splash');
      this.burst(this.fx, this.y - 60, '#ffffff', 14);
      return;
    }
    this.y = this.leapY(l.k, l.y0);
  }

  updateLunge(dt) {
    const l = this.lunge;
    l.t += dt;
    if (l.state === 'warn' && l.t > 1.1) { l.state = 'dash'; l.t = 0; }
    if (l.state === 'dash') {
      const k = Math.min(1, l.t / 0.9);
      if (!l.hit && k > 0.25 && k < 0.75 && l.lanes.some((q) => Math.abs(this.y - LANE_Y[q]) < 80)) { l.hit = true; this.bump('Chomp!'); }
      if (k >= 1) {
        if (!l.hit) { this.run.dodged++; this.gap = Math.min(1, this.gap + 0.12); this.pop('Dodged!', '#bfefff'); }
        this.lunge = null;
      }
    }
  }

  /** Current y of an obstacle; drifting ones slide between two lanes. */
  blockY(b, t) {
    if (b.to === undefined) return LANE_Y[b.lane];
    return lerp(LANE_Y[b.lane], LANE_Y[b.to], 0.5 + 0.5 * Math.sin(t * 1.8 + b.ph));
  }

  updateRows(t) {
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const r = this.rows[i], x = this.screenX(r.at);
      if (x < -200) { this.rows.splice(i, 1); continue; }
      if (Math.abs(x - this.fx) > 88 || this.leap) continue;
      for (const b of r.blocks) {
        if (b.gone || Math.abs(this.blockY(b, t) - this.y) > 82) continue;
        if (this.power.turtle > 0 || (b.breakable && this.dash > 0)) { if (r.wall && b.breakable && !b.gone) this.run.walls++; this.smash(b, x, t); }
        else if (this.inv <= 0) { this.bump('Bonk!'); if (b.breakable) this.smash(b, x, t, false); }
      }
    }
  }

  smash(b, x, t, counts = true) {
    b.gone = true;
    this.burst(x, this.blockY(b, t), b.breakable ? '#ffe28a' : '#d5e2ea', 12);
    if (!counts) return;
    this.run.smashed++;
    if (b.kind === 'clam') this.run.clams++;
    this.emit('minigame:pop');
  }

  updateItems(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], x = this.screenX(it.at);
      if (x < -60) { this.items.splice(i, 1); continue; }
      const dx = this.fx - x, dy = this.y - it.y, d = Math.hypot(dx, dy);
      if (it.kind === 'coin' && this.power.magnet > 0 && d < 480) {
        const pull = Math.min(1, 9 * dt);
        it.at += dx * pull; it.y += dy * pull;
      }
      if (d > (it.kind === 'coin' ? 78 : 92)) continue;
      this.items.splice(i, 1);
      if (it.kind === 'coin') { this.addCoins(1); this.emit('minigame:point'); continue; }
      this.run.powers++;
      if (it.kind === 'shield') { this.shield = true; this.run.shields++; this.pop('Shield!', '#bfefff'); }
      else {
        this.power[it.kind] = POWER_TIME[it.kind];
        if (it.kind === 'turtle') this.run.turtles++;
        if (it.kind === 'decoy') { this.run.decoys++; this.lunge = null; }
        this.pop(POWER_TEXT[it.kind], '#d6ffbf');
      }
      this.emit('minigame:point');
    }
  }

  bump(text) {
    if (this.inv > 0 || this.safe) return;
    this.inv = 1.5;
    this.cleanFrom = this.pos;
    this.emit('minigame:bonk');
    if (this.shield) { this.shield = false; this.pop('Shield popped!', '#bfefff'); return; }
    this.hearts--;
    this.bumps++;
    this.gap = Math.max(0.05, this.gap - 0.35);
    this.pop(text, '#ffb3b3');
    if (this.hearts <= 0) {
      this.caught = 0.001;
      this.lunge = null;
      this.hint = 'The shark got you… and spat you out. Yuck!';
    }
  }

  /** The last few metres: into the cave, while the shark bonks its nose on the rock. */
  goHome(dt) {
    this.home += dt;
    this.y = damp(this.y, 510, 5, dt);
    this.gap = damp(this.gap, 0.35, 2, dt);
    this.sharkY = damp(this.sharkY, 510, 4, dt);
    if (this.home > 2.6) this.finished = true;
  }

  checkMissions() {
    for (const m of this.missions) {
      if (m.told || this.state.missions.paid + this.done.length >= 3 || missionHave(m, this.run) < m.n) continue;
      m.told = true;
      this.done.push(m);
      this.pops.push({ x: this.worldW / 2, y: 250, text: `Mission done: ${missionText(m)}`, t: 2.2, color: '#ffe680', big: true });
      this.emit('minigame:point');
    }
  }

  finish() {
    if (!this.run) return;
    const st = this.state;
    this.done = bookRun(st, this.run);
    for (let i = 0; i < this.done.length; i++) {
      st.player.coins += MISSION_REWARD.coins;
      st.stats.earned += MISSION_REWARD.coins;
      this.game.xp(MISSION_REWARD.xp);
    }
  }

  extraRewards() {
    const out = super.extraRewards();
    if (this.reached && !(this.wasOpen ?? true)) out.push(`${ICONS.star} The deep route is open!`);
    for (const m of this.done) out.push(`${ICONS.star} ${missionText(m)}: +${MISSION_REWARD.coins} coins`);
    return out;
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (this.menu) { drawPlace(ctx, 'reef', this.worldW, t * 60, t); this.drawMenu(ctx); return; }
    if (!this.rows) return;
    const W = this.worldW, fx = this.fx, cam = this.camY;
    ctx.save();
    ctx.translate(0, -cam);
    const P = PLACE_M * PX_PER_M;
    // the next place takes over at the top of the leap, while the lanes are out of view
    const at = this.leap ? this.pos + (this.leap.k > 0.5 ? P / 2 : -P / 2) : this.pos;
    drawPlace(ctx, this.places[clamp(Math.floor(at / P), 0, this.places.length - 1)], W, this.pos, t);
    if (this.leap) {
      drawSky(ctx, W, this.pos, t);
      for (const b of this.boats) { const x = this.screenX(b); if (x > -250 && x < W + 250) drawBoat(ctx, x, t); }
      drawSurface(ctx, W, this.pos, t);
    } else this.drawLanes(ctx, W, t);

    const caveX = this.screenX(this.goal * PX_PER_M) + 60;
    const cave = caveX < W + 200;
    if (cave) drawCave(ctx, caveX, W, t, false, ROUTES[this.route].name);
    for (const r of this.rows) {
      const x = this.screenX(r.at);
      if (x < W + 150) for (const b of r.blocks) if (!b.gone) drawObstacle(ctx, b.kind, x, this.blockY(b, t), t + b.ph, b.breakable);
    }
    if (!this.leap && !this.home) this.drawWallSign(ctx, t);
    for (const it of this.items) {
      const x = this.screenX(it.at);
      if (x > W + 60) continue;
      const y = it.y + Math.sin(t * 4 + it.at * 0.01) * 5;
      if (it.kind === 'coin') drawTreasure(ctx, 'coin', x, y, 1.7, t); else drawPower(ctx, it.kind, x, y, 1.15, t);
    }
    if (!cave || this.home === 0) this.drawChaser(ctx, t, fx);
    this.drawHero(ctx, t, fx);
    if (cave) {
      drawCave(ctx, caveX, W, t, true);
      if (this.home > 0) this.drawChaser(ctx, t, fx);
    }
    this.drawBits(ctx);
    for (const p of this.pops) if (!p.big) this.drawPop(ctx, p);
    ctx.restore();
    for (const p of this.pops) if (p.big) this.drawPop(ctx, p);
    this.drawInfo(ctx, W, t);
  }

  drawLanes(ctx, W, t) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 5;
    ctx.setLineDash([46, 60]);
    ctx.lineDashOffset = this.pos % 106;
    for (const y of [415, 585]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.setLineDash([]);
    if (this.lunge) {
      ctx.fillStyle = `rgba(255,70,70,${0.2 + Math.sin(t * 16) * 0.08})`;
      for (const q of this.lunge.lanes) ctx.fillRect(0, LANE_Y[q] - 82, W, 164);
    }
  }

  /** A glowing arrow in the lane where a full wall can be broken. */
  drawWallSign(ctx, t) {
    const r = this.wallAhead(WALL_SIGN);
    if (!r) return;
    const y = LANE_Y[r.path], x = this.screenX(r.at) - 190, near = clamp((WALL_SIGN - (r.at - this.pos)) / 200, 0, 1);
    ctx.save();
    ctx.globalAlpha *= near * clamp((r.at - this.pos - 150) / 120, 0, 1);
    ctx.fillStyle = `rgba(255,214,74,${0.26 + Math.sin(t * 9) * 0.08})`;
    ctx.fillRect(x - 330, y - 78, 440, 156);
    ctx.translate(x + Math.sin(t * 9) * 8, y);
    ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-150, -34); ctx.lineTo(30, -34); ctx.lineTo(30, -62); ctx.lineTo(92, 0); ctx.lineTo(30, 62); ctx.lineTo(30, 34); ctx.lineTo(-150, 34); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.fillStyle = '#5a3600'; ctx.font = '800 46px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Dash!', -48, 2);
    ctx.restore();
  }

  drawChaser(ctx, t, fx) {
    if (this.leap) return; // the shark waits below the waves
    const x0 = fx - 270 - this.gap * 430;
    let x = x0, open = 0.25 + Math.sin(t * 7) * 0.2, dash = 0, dizzy = 0;
    const l = this.lunge;
    if (l?.state === 'warn') { open = 1; x = x0 + 40 + Math.sin(t * 40) * 5; }
    if (l?.state === 'dash') { const k = Math.min(1, l.t / 0.9); x = lerp(x0, fx + 330, Math.sin(k * Math.PI)); open = 0.8; dash = 1; }
    if (this.caught > 0) { x = Math.min(fx - 90, x0 + this.caught * 900); open = this.caught < 0.4 ? 1 : 0; }
    if (this.home > 0.9) { x = fx - 235; dizzy = 1; }
    if (this.power.decoy > 0 && !this.home) {
      // both sharks are busy with the wind-up fish
      x = x0 - 60; open = 0.5 + Math.sin(t * 16) * 0.5;
      drawDecoy(ctx, x + 215 + Math.sin(t * 5) * 26, this.sharkY + Math.sin(t * 7) * 24, 1.15, t);
    }
    const s2 = this.shark2.in;
    if (s2 > 0) {
      const far = x0 - 150 - (1 - s2) * 700, two = l?.lanes[1] !== undefined;
      const x2 = two && l.state === 'dash' ? lerp(far, fx + 330, Math.sin(Math.min(1, l.t / 0.9) * Math.PI)) : far + (two ? 60 + Math.sin(t * 37) * 5 : 0);
      drawShark(ctx, x2, this.shark2.y, 1.45, 1, t + 0.6, { open: two ? 1 : 0.2 + Math.sin(t * 6) * 0.2, dash: two && l.state === 'dash' ? 1 : 0, dizzy });
    }
    drawShark(ctx, x, this.sharkY, 1.75, 1, t, { open, dash, dizzy });
    if (l?.state === 'warn') for (const q of l.lanes) { ctx.save(); ctx.translate(fx - 150, LANE_Y[q]); ctx.scale(2.6, 2.6); drawWarn(ctx, 0, 0, t); ctx.restore(); }
  }

  drawHero(ctx, t, fx) {
    if (this.caught > 0.35) return; // gulp
    const f = this.hero;
    const x = fx + (this.home > 0 ? Math.min(1, this.home / 1.2) * 300 : 0);
    if (this.dash > 0 || this.power.turtle > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 90 - i * 22, this.y - 32 + i * 32); ctx.lineTo(x - 190 - i * 22, this.y - 32 + i * 32); ctx.stroke(); }
    }
    let roll = clamp((LANE_Y[this.lane] - this.y) / 260, -0.5, 0.5), y = this.y;
    if (this.leap) roll = -Math.cos(this.leap.k * Math.PI) * 0.9 + (this.leap.flip < 1 ? this.leap.flip : 0) * -TAU;
    if (this.power.turtle > 0 && !this.leap) { drawTurtle(ctx, x, y + 40, 0.95, t); y -= 42; }
    const blink = this.inv > 0 && Math.floor(t * 12) % 2 === 0;
    drawFishAt(ctx, f, x, y, 1.35, 1, t, { roll, alpha: blink ? 0.35 : 1, tailSpeed: this.brake > 0 ? 5 : 15 });
    if (this.shield) {
      ctx.strokeStyle = 'rgba(200,240,255,0.95)'; ctx.fillStyle = 'rgba(160,225,255,0.22)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, this.y, 96 + Math.sin(t * 5) * 3, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }

  drawInfo(ctx, W, t) {
    drawHearts(ctx, 60, 215, this.hearts, this.maxHearts);
    // power-ups that are running, with the time left as a ring
    let ix = 74;
    for (const k of ['magnet', 'turtle', 'decoy']) {
      if (this.power[k] <= 0) continue;
      ctx.fillStyle = 'rgba(8,40,62,0.6)';
      ctx.beginPath(); ctx.arc(ix, 290, 38, 0, TAU); ctx.fill();
      drawPower(ctx, k, ix, 290, 0.8, t, false);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(ix, 290, 38, -Math.PI / 2, -Math.PI / 2 + TAU * (this.power[k] / POWER_TIME[k])); ctx.stroke();
      ix += 100;
    }
    // the route: its places, then the cave
    const bw = Math.min(900, W * 0.5), bx = W / 2 - bw / 2, by = 862, k = clamp(this.pos / (this.goal * PX_PER_M), 0, 1), n = this.places.length;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10,40,60,0.45)'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw * k, by); ctx.stroke();
    for (let i = 1; i <= n; i++) { ctx.fillStyle = k >= i / n ? '#ffd34d' : '#ffffff'; ctx.beginPath(); ctx.arc(bx + (bw * i) / n, by, 13, 0, TAU); ctx.fill(); }
    if (this.fish) drawFishAt(ctx, this.fish, bx + bw * k, by - 4, 0.5, 1, t);
    // the missions, for the first few seconds
    const a = clamp(6 - this.time, 0, 1);
    if (a > 0 && this.missions.length) {
      const left = this.state.missions.paid < 3;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(8,40,62,0.72)';
      ctx.fillRect(W - 610, 180, 560, left ? 236 : 90);
      ctx.fillStyle = '#ffe680'; ctx.textAlign = 'left'; ctx.font = '900 34px ui-rounded, "Nunito", system-ui, sans-serif';
      ctx.fillText(left ? 'Missions' : 'Missions done for today!', W - 580, 232);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 29px ui-rounded, "Nunito", system-ui, sans-serif';
      if (left) this.missions.forEach((m, i) => ctx.fillText(`${missionText(m)}${m.have ? ` (${m.have}/${m.n})` : ''}`, W - 580, 284 + i * 48, 500));
      ctx.globalAlpha = 1;
    }
  }
}
