/**
 * Reef Grand Prix: a side-view race on long tracks against three returning
 * rivals. Drag up and down to steer round obstacles, through bubble jets,
 * currents and narrow shortcuts. Tap when the start light or a boost ring
 * glows green for a burst of speed. Item bubbles give ink, bubble traps,
 * speed shrimps, shields, homing jellies, whirlpools and coin magnets, for
 * the rivals too. Race a single track (with a ghost of your best time, and
 * bronze, silver and gold times to beat) or one of two cups.
 * Speed sets cruising speed, agility steering, stamina recovers from bumps.
 */
import { fine } from './joystick.js';
import { Adventure, FONT } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { TRACKS, RIVALS, TOP, BOTTOM, LENGTH, CUPS, CUP_POINTS, TIMES, timeMedal, itemPool, GHOST_STEP, buildTrack, normalizeGp, ghostAt } from '../data/raceTracks.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawPlace, drawObstacle } from '../render/runnerArt.js';
import { drawBoostRing, drawJet, drawCurrent, drawTunnel, drawItem, drawChequer, drawInkSplats, drawCup, drawMedal } from '../render/raceArt.js';
import { drawWhirl } from '../render/rushArt.js';
import { drawTreasure } from '../sim/treasures.js';

const PLACE_SCORE = [30, 20, 10, 3];
const NTH = ['1st', '2nd', '3rd', '4th'];
const COUNT = 3;                       // countdown seconds
const WINDOW = 190;                    // how close to a ring a tap still counts
const AIR = 0.95;                      // seconds over the wall after a jet
const ROCK = { reef: ['#c98a6a', '#e0a884'], wreck: ['#6a5a48', '#84725c'], kelp: ['#5a6a48', '#73855c'], vents: ['#4a3038', '#6a4448'], ice: ['#8fc3e0', '#d6f1ff'], night: ['#3a3470', '#6a5fc0'], city: ['#8d8672', '#b5ad95'], storm: ['#4c5a66', '#6d7f8c'] };
const MEDAL_COLOR = ['#ffc93d', '#c9d5de', '#d9905a'], MEDAL_NAME = ['Gold', 'Silver', 'Bronze'];
const ITEM_TEXT = { shrimp: 'Speed shrimp!', shield: 'Shield up!', trap: 'Trap set!', ink: 'Ink cloud!', jelly: 'Go, jelly!', whirl: 'Whirlpool ahead!', magnet: 'Coin magnet!' };

/** Cruise speed (world units/s) for a speed stat. */
export const cruiseSpeed = (speedStat) => statLerp(speedStat, 560, 660);

const REACH = 340;           // how far ahead the joystick steers: this sets the climbing speed

export class FishRace extends Adventure {
  static id = 'race';
  static title = 'Reef Grand Prix';
  static blurb = 'Race named rivals on long reef tracks with shortcuts and tricks!';
  static joystick = true;
  static howTo = 'Steer up and down with the joystick under your left thumb. Your right thumb taps: when the start light turns green, and again in the boost rings, for a burst of speed. Bubble jets throw you over walls and narrow tunnels are quicker. Pick up item bubbles and tap the big button to use them.';
  static statHint = 'Speed cruises faster, agility steers quicker, stamina shakes off bumps.';
  static unlockLevel = 1;

  begin() {
    this.setup();
    this.saved = this.state.gp = normalizeGp(this.state.gp);
    this.phase = 'menu';               // menu → count → race → over → (cup: table → count …)
    this.cup = null;
    const lvl = this.state.player.level;
    const items = Object.entries(TRACKS).map(([id, T]) => ({
      id, name: T.name, locked: lvl < T.level,
      note: lvl < T.level ? `Level ${T.level}` : this.saved.best[id] ? `Best ${this.saved.best[id].toFixed(1)} s` : 'Not raced yet',
      art: (ctx, x, y, w) => { ctx.save(); ctx.translate(x - w / 2, y - 130); ctx.scale(0.3, 0.3); drawPlace(ctx, T.place, w / 0.3, 300, 0); ctx.restore(); drawObstacle(ctx, T.solid[0], x, y + 10, 0); const m = timeMedal(id, this.saved.best[id]); if (m >= 0) drawMedal(ctx, x + w / 2 - 46, y - 82, MEDAL_COLOR[m]); },
    }));
    const cups = Object.entries(CUPS).map(([id, c]) => ({ id, name: c.name, locked: lvl < c.level, note: lvl < c.level ? `Level ${c.level}` : `3 races · ${this.saved[c.key]} won`, art: (ctx, x, y, w) => { ctx.fillStyle = id === 'cup' ? '#3a4f9a' : '#5b2f86'; ctx.fillRect(x - w / 2, y - 130, w, 260); drawCup(ctx, x, y, 1.5, id === 'cup' ? '#ffc93d' : '#8ff0ff'); } }));
    items.splice(4, 0, cups[0]); items.push(cups[1]);
    this.rivals = [...RIVALS].sort(() => Math.random() - 0.5).slice(0, 3);
    if (items.filter((i) => !i.locked).length > 1) { this.openMenu('Choose a race', items); this.hint = 'Pick a track'; } else this.startRace('coast');
  }

  starThresholds() { return [10, 20, 30]; }
  scoreText() {
    if (this.cup && this.phase !== 'race') return `${this.cup.points[0]} pts`;
    return this.racers ? NTH[this.rank(this.me) - 1] : '…';
  }

  choose(id) {
    const C = CUPS[id];
    if (!C) { this.startRace(id); return; }
    const lvl = this.state.player.level, open = C.tracks.filter((k) => lvl >= TRACKS[k].level).sort(() => Math.random() - 0.5);
    while (open.length < 3) open.push(pick(open));
    this.cup = { id, C, tracks: open.slice(0, 3), n: 0, points: [0, 0, 0, 0] };
    this.startRace(this.cup.tracks[0]);
  }

  startRace(id) {
    const lvl = this.state.player.level;
    this.track = id; this.T = TRACKS[id];
    this.map = buildTrack(id);
    this.rtime = 0; this.phase = 'count'; this.count = 0;
    this.traps = []; this.jellies = []; this.magnet = 0; this.splat = 0; this.tapped = false;
    this.ghost = this.cup ? null : this.saved.ghosts[id];
    this.rec = [];
    this.finishers = 0; this.overT = 0;
    // rivals get quicker with the player's level; the first races are gentle
    const skill = clamp((lvl - 1) / 28, 0, 1);
    const mk = (o) => ({ x: 0, y: 470, ty: 470, vx: 0, boost: 0, stumble: 0, air: 0, trapped: 0, slow: 0, shield: 0, item: null, useIn: 0, place: 0, seen: new Set(), mood: rand(0, 9), ...o });
    const ys = [260, 400, 540, 680].sort(() => Math.random() - 0.5);
    this.racers = [
      mk({ me: true, name: this.fish.name, base: cruiseSpeed(this.stats.speed), turn: statLerp(this.stats.agility, 4.5, 8) * (this.T.slip || 1), tough: statLerp(this.stats.stamina, 0.8, 0.45) }),
      ...this.rivals.map((r) => mk({ rival: r, name: r.name, base: cruiseSpeed(26 + this.stats.speed * 0.5) * (0.88 + 0.15 * skill) * r.push * (this.cup?.C.push || 1), turn: 5.5, tough: 0.65, care: r.care - 0.13 * (1 - skill) })),
    ];
    this.racers.forEach((r, i) => { r.y = r.ty = ys[i]; });
    this.hint = `${this.T.name}: tap on the ${this.joy?.right ? 'left' : 'right'} when it turns green!`;
  }

  get me() { return this.racers[0]; }
  rank(r) { return r.place || 1 + this.racers.filter((o) => o !== r && (o.place || o.x > r.x)).length; }
  get green() { return this.phase === 'count' && this.count > COUNT - 0.28; }

  // ---------- input ----------

  down(w) {
    if (this.menu) { const id = this.menuTap(w); if (id) this.choose(id); return; }
    if (this.phase === 'table') { if (this.overT > 0.8) this.nextRace(); return; }
    if (this.phase === 'count') {
      if (this.tapped) return;
      this.tapped = true;
      if (this.green) this.starter = true; else { this.early = true; this.popAt(this.worldW * 0.3, this.me.y - 90, 'Too early!', '#ffb3b3'); this.emit('minigame:bonk'); }
      return;
    }
    if (this.phase !== 'race') return;
    if (this.onButton(w)) { this.useItem(this.me); return; }
    // a tap while in a ring boosts
    const ring = this.map.rings.find((o) => !o.boosted && Math.abs(o.x - this.me.x) < WINDOW && Math.abs(o.y - this.me.y) < 105);
    if (ring) {
      ring.boosted = true; this.me.seen.add(ring);
      this.me.boost = Math.max(this.me.boost, 1.35);
      this.popAt(this.worldW * 0.3, this.me.y - 90, 'Zoom!', '#d6ffbf');
      this.emit('minigame:point');
    }
  }
  get steering() { return !this.menu && (this.phase === 'count' || this.phase === 'race'); }
  /** The joystick sets where the fish heads for, up to REACH away. */
  steer1() { this.me.ty = clamp(this.me.y + fine(this.joy.y) * REACH, TOP, BOTTOM); }
  get button() { return { x: this.sideX(this.worldW - 150), y: 740 }; }
  onButton(w) { const b = this.button; return !!this.me?.item && Math.hypot(w.x - b.x, w.y - b.y) < 105; }

  // ---------- racing ----------

  update(dt, t) {
    if (this.gone()) return;
    if (dt <= 0) return;
    this.fade(dt);
    if (this.menu) return;
    if (this.phase === 'table') { this.overT += dt; return; }
    if (this.phase === 'count') {
      const before = Math.floor(this.count);
      this.count += dt;
      if (Math.floor(this.count) !== before && this.count < COUNT) this.emit('minigame:tick');
      this.steer1();
      this.me.y = damp(this.me.y, this.me.ty, this.me.turn, dt);
      if (this.count < COUNT + 0.12) return;
      this.phase = 'race';
      this.emit('minigame:splash');
      if (this.starter) { this.me.boost = 1.6; this.popAt(this.worldW * 0.3, this.me.y - 90, 'Rocket start!', '#ffe680'); }
      if (this.early) this.me.stumble = 0.5;
      this.starter = this.early = false;
      for (const r of this.racers) if (!r.me && chance(0.3)) r.boost = 0.8;
      this.hint = 'Joystick up and down to steer';
      return;
    }
    this.rtime += dt;
    this.splat = Math.max(0, this.splat - dt);
    this.steer1();
    for (const r of this.racers) this.drive(r, dt);
    for (const tr of this.traps) tr.t += dt;
    this.traps = this.traps.filter((q) => !q.gone && q.t < 20);
    this.updateJellies(dt);
    this.magnet = Math.max(0, this.magnet - dt);
    if (this.magnet > 0) for (const o of this.map.coins) { const dx = this.me.x - o.x, dy = this.me.y - o.y; if (!o.gone && Math.hypot(dx, dy) < 420) { o.x += dx * Math.min(1, 7 * dt); o.y += dy * Math.min(1, 7 * dt); } }
    if (!this.me.place) while (this.rec.length / 2 * GHOST_STEP <= this.rtime) this.rec.push(Math.round(this.me.x / 10), Math.round(this.me.y / 10));
    if (this.me.place || this.rtime > 150) { this.overT += dt; if (this.overT > 2.2) this.raceOver(); }
    else if (this.rtime > 5) this.hint = this.me.item ? 'Tap the button to use your item' : this.T.name;
  }

  drive(r, dt) {
    for (const k of ['boost', 'stumble', 'slow', 'shield', 'trapped']) r[k] = Math.max(0, r[k] - dt);
    if (!r.me && !r.place) this.think(r, dt);
    // rivals far behind try harder, far ahead they relax a little
    const band = r.me ? 1 : 1 + clamp((this.me.x - r.x) / 9000, -0.09, 0.09);
    let k = band * (r.boost > 0 ? 1.55 : 1) * (r.stumble > 0 ? 0.35 : 1) * (r.slow > 0 ? 0.78 : 1) * (r.air > 0 ? 1.25 : 1);
    if (r.trapped > 0) k = 0.15;
    if (r.air <= 0) for (const c of this.map.currents) if (r.x > c.x && r.x < c.x + c.w && Math.abs(r.y - c.y) < c.h / 2) k *= c.k;
    r.vx = damp(r.vx, r.base * k * (r.place ? 0.5 : 1), r.stumble > 0 ? 9 : 3.5, dt);
    const px = r.x;
    r.x += r.vx * dt;
    r.y = damp(r.y, r.trapped > 0 ? r.y : r.ty, r.turn, dt);
    if (r.air > 0) { r.air = Math.max(0, r.air - dt); }
    else { this.tunnelWalls(r); if (!r.place) this.touch(r, px); }
    if (!r.place && r.x >= LENGTH) {
      r.place = ++this.finishers;
      r.time = this.rtime;
      if (r.me) { this.popAt(this.worldW * 0.4, 330, `${NTH[r.place - 1]} place!`, r.place === 1 ? '#ffe680' : '#ffffff'); this.pops[this.pops.length - 1].t = 2.2; this.emit(r.place === 1 ? 'minigame:splash' : 'minigame:point'); this.hint = `${this.rtime.toFixed(1)} s`; }
    }
  }

  tunnelWalls(r) {
    for (const u of this.map.tunnels) {
      if (r.x < u.x - 20 || r.x > u.x + u.w + 20) continue;
      if (r.y > u.y0 - 40 && r.y < u.y1 + 40) {
        const up = r.y < (u.y0 + u.y1) / 2;
        if (r.x < u.x + 40 && !r.seen.has(u)) this.hit(r);
        r.seen.add(u);
        r.y = up ? u.y0 - 40 : u.y1 + 40;
      }
    }
  }

  /** Everything a racer can run into between px and now. */
  touch(r, px) {
    const M = this.map, near = (o, rx, ry) => o.x > px - rx && o.x < r.x + rx && Math.abs(o.y - r.y) < ry;
    for (const o of M.solids) if (near(o, 34, 66) && !r.seen.has(o)) { r.seen.add(o); this.hit(r); }
    for (const o of M.ramps) if (near(o, 30, 84) && !r.seen.has(o)) { r.seen.add(o); r.air = AIR; if (r.me) { this.emit('minigame:splash'); this.popAt(this.worldW * 0.3, r.y - 120, 'Wheee!', '#ffffff'); } }
    for (const o of M.rings) if (near(o, 20, 92) && !r.seen.has(o)) { r.seen.add(o); r.boost = Math.max(r.boost, r.me ? 0.45 : chance(r.care) ? 0.95 : 0.4); if (r.me) this.emit('minigame:tick'); }
    for (const o of M.bubbles) if (near(o, 40, 82) && !r.seen.has(o)) { r.seen.add(o); if (!r.item) this.giveItem(r); }
    if (r.me) for (const o of M.coins) if (!o.gone && near(o, 40, 74)) { o.gone = true; this.addCoins(1); this.emit('minigame:point'); }
    for (const q of this.traps) if (q.by !== r && !q.gone && near(q, 40, q.whirl ? 105 : 72)) { q.gone = !q.whirl; if (q.whirl && r.seen.has(q)) continue; r.seen.add(q); if (r.shield > 0) r.shield = 0; else if (q.whirl) { r.slow = Math.max(r.slow, 1.8); r.stumble = Math.max(r.stumble, 0.35); if (r.me) { this.popAt(this.worldW * 0.3, r.y - 90, 'Whoa, dizzy!', '#ffb3b3'); this.emit('minigame:bonk'); } } else { r.trapped = 1.2; if (r.me) { this.popAt(this.worldW * 0.3, r.y - 90, 'Bubble trap!', '#ffb3b3'); this.emit('minigame:bonk'); } } }
  }

  hit(r) {
    if (r.boost > 1.2 && r.shrimp) return;           // a speed shrimp smashes straight through
    if (r.shield > 0) { r.shield = 0; if (r.me) this.popAt(this.worldW * 0.3, r.y - 90, 'Shield saved you!', '#c9fff0'); return; }
    r.stumble = r.tough; r.boost = 0;
    if (r.me) { this.emit('minigame:bonk'); this.burst(this.worldW * 0.3 + 40, r.y, '#ffffff', 10); }
  }

  /** Homing jellies chase the racer just ahead of whoever sent them. */
  updateJellies(dt) {
    for (const j of this.jellies) {
      const o = j.to;
      j.t += dt;
      j.x += (j.by.base + 620) * dt;
      j.y = damp(j.y, o.y, 4, dt);
      if (o.place || j.t > 5) { j.gone = true; continue; }
      if (j.x < o.x - 40) continue;
      j.gone = true;
      if (o.air > 0 && Math.abs(j.y - o.y) > 60) continue;
      if (o.shield > 0) { o.shield = 0; if (o.me) this.popAt(this.worldW * 0.3, o.y - 90, 'Shield saved you!', '#c9fff0'); continue; }
      o.trapped = 0.9;
      if (o.me) { this.popAt(this.worldW * 0.3, o.y - 90, `${j.by.name}'s jelly!`, '#ffb3b3'); this.emit('minigame:bonk'); }
    }
    this.jellies = this.jellies.filter((j) => !j.gone);
  }

  /** Racers at the back get the stronger items. */
  giveItem(r) {
    const last = this.rank(r) >= 3;
    r.item = pick(itemPool(this.state.player.level, last, r.me));
    r.useIn = r.me ? 0 : rand(1, 7) / (0.4 + r.rival.tricky);
    if (r.me) this.emit('minigame:point');
  }

  useItem(r) {
    const k = r.item;
    if (!k || r.trapped > 0 || r.place) return;
    r.item = null;
    if (k === 'shrimp') { r.boost = 2.1; r.shrimp = true; } else r.shrimp = false;
    if (k === 'shield') r.shield = 9;
    if (k === 'trap') this.traps.push({ x: r.x - 130, y: r.y, by: r, t: 0 });
    if (k === 'whirl') this.traps.push({ x: r.x + 900, y: r.y, by: r, t: 0, whirl: true });
    if (k === 'magnet') this.magnet = 7;
    if (k === 'jelly') {
      const to = this.racers.filter((o) => o !== r && !o.place && o.x > r.x).sort((a, b) => a.x - b.x)[0];
      if (to) this.jellies.push({ x: r.x + 60, y: r.y, by: r, to, t: 0 }); else r.shield = 6;   // nobody ahead: it guards the sender instead
    }
    if (k === 'ink') for (const o of this.racers) if (o !== r && o.x > r.x && !o.place) {
      if (o.shield > 0) { o.shield = 0; continue; }
      o.slow = 2.6;
      if (o.me) { this.splat = 2.8; this.popAt(this.worldW * 0.3, o.y - 100, `${r.name} threw ink!`, '#d9c8ff'); this.emit('minigame:splash'); }
    }
    if (r.me) { this.emit('minigame:pop'); this.popAt(this.worldW * 0.3, r.y - 100, ITEM_TEXT[k], '#ffe680'); }
  }

  /** Steering for rivals: look ahead, avoid what they notice, go for the good things. */
  think(r, dt) {
    if (r.item && (r.useIn -= dt) <= 0) this.useItem(r);
    r.lookIn = (r.lookIn || 0) - dt;
    if (r.lookIn > 0) return;
    r.lookIn = 0.16;
    r.ty = this.bestLine(r, r.care);
  }

  /** The best height to swim at for the next stretch; `care` 1 notices everything. */
  bestLine(r, care) {
    const M = this.map, far = 780;
    // the same racer always overlooks the same obstacles
    const notice = (o) => care >= 1 || (Math.sin(o.x * 12.9 + r.mood * 78.2) * 43758.5 % 1 + 1) % 1 < care;
    let best = { v: -1e9, y: r.y };
    for (let y = TOP; y <= BOTTOM; y += 40) {
      let v = -Math.abs(y - r.y) * 0.012 - Math.abs(y - 470) * 0.002;
      const see = (list, w, reach, f) => { for (const o of list) { const d = o.x - r.x; if (d > -20 && d < far && Math.abs(o.y - y) < reach && !r.seen.has(o)) v += f ? f(o, d) : w * (1.3 - d / far); } };
      see(M.solids, 0, 108, (o, d) => (notice(o) ? -(16 - Math.abs(o.y - y) * 0.06) * (1.5 - d / far) : 0));
      see(this.traps.filter((q) => q.by !== r), -9, 95);
      see(M.ramps, 14, 60); see(M.rings, 6, 60);
      if (!r.item) see(M.bubbles, 5, 60);
      if (r.me) see(M.coins, 1.2, 60);
      for (const c of M.currents) if (r.x + 350 > c.x && r.x < c.x + c.w - 150 && Math.abs(y - c.y) < c.h / 2) v += c.k > 1 ? 5 : -5;
      for (const u of M.tunnels) if (u.x - r.x < 620 && r.x < u.x + u.w) {
        if (y > u.y0 - 45 && y < u.y1 + 45) v -= 40;
        // once inside, stay on this side of the rock
        if (r.x > u.x - 60 && (y < u.y0) !== (r.y < (u.y0 + u.y1) / 2)) v -= 60;
      }
      if (v > best.v) best = { v, y };
    }
    return best.y;
  }

  // ---------- after a race ----------

  raceOver() {
    // everybody still swimming is placed by distance
    for (const r of [...this.racers].sort((a, b) => b.x - a.x)) if (!r.place) r.place = ++this.finishers;
    const st = this.state, place = this.me.place;
    st.stats.races = (st.stats.races || 0) + 1;
    if (place === 1) st.stats.raceWins = (st.stats.raceWins || 0) + 1;
    this.emit('race:finished', place);
    if (place === 1) this.wonRace = true;
    this.timeMedal = timeMedal(this.track, this.me.time);
    if (this.me.time && !(this.saved.best[this.track] <= this.me.time)) {
      this.saved.best[this.track] = Math.round(this.me.time * 100) / 100;
      this.saved.ghosts[this.track] = this.rec.slice(0, 1200);
      this.record = !this.cup;
    }
    if (!this.cup) { this.score = PLACE_SCORE[place - 1]; this.finished = true; return; }
    this.racers.forEach((r, i) => { this.cup.points[i] += CUP_POINTS[r.place - 1]; });
    this.cup.n++;
    this.phase = 'table'; this.overT = 0;
    this.hint = this.cup.n < 3 ? 'Tap for the next race' : 'Tap to finish the cup';
  }

  nextRace() {
    const c = this.cup;
    if (c.n < 3) { this.startRace(c.tracks[c.n]); return; }
    const place = 1 + c.points.slice(1).filter((p) => p > c.points[0]).length;
    c.place = place;
    this.score = PLACE_SCORE[place - 1];
    this.addCoins(c.C.bonus[place - 1]);
    if (place === 1) this.saved[c.C.key]++;
    this.finished = true;
  }

  finish() { this.emit('save:request'); }
  /** Tracks with a gold time. */
  goldTimes() { return Object.keys(TRACKS).filter((id) => timeMedal(id, this.saved?.best[id]) === 0).length; }

  extraRewards() {
    const out = super.extraRewards();
    if (this.cup) out.unshift(`${NTH[(this.cup.place || 4) - 1]} place in the ${this.cup.C.name}: ${this.paid(this.cup.C.bonus[(this.cup.place || 4) - 1])} bonus coins`);
    else if (this.me?.time) out.unshift(`${this.T.name} in ${this.me.time.toFixed(1)} s${this.record ? ', your best time!' : ''}`);
    if (!this.cup && this.me?.time) { const m = this.timeMedal, next = m < 0 ? 2 : m - 1; out.splice(1, 0, (m >= 0 ? `${MEDAL_NAME[m]} time! ` : '') + (next >= 0 ? `${MEDAL_NAME[next]} needs ${TIMES[this.track][next]} s` : 'The best there is')); }
    return out;
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.saved) return;
    const W = this.worldW;
    if (this.menu) { drawPlace(ctx, 'reef', W, t * 60, t); this.drawMenu(ctx); return; }
    const me = this.me, X = W * 0.3, sx = (x) => x - me.x + X, seen = (x, m = 160) => x > -m && x < W + m, M = this.map;
    drawPlace(ctx, this.T.place, W, me.x, t);
    // edges of the track: ropes with floats
    for (const y of [TOP - 62, BOTTOM + 58]) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-5, y); ctx.lineTo(W + 5, y); ctx.stroke();
      for (let i = Math.floor((me.x - X) / 120); i * 120 < me.x - X + W + 120; i++) { ctx.fillStyle = i % 2 ? '#ff6b6b' : '#ffffff'; ctx.beginPath(); ctx.ellipse(sx(i * 120), y, 17, 10, 0, 0, TAU); ctx.fill(); }
    }
    for (const c of M.currents) if (sx(c.x) < W && sx(c.x + c.w) > 0) drawCurrent(ctx, sx(c.x), c, t);
    for (const u of M.tunnels) if (sx(u.x) < W + 50 && sx(u.x + u.w) > -50) drawTunnel(ctx, sx(u.x), u, ROCK[this.T.place]);
    for (const x of [90, LENGTH]) if (seen(sx(x))) drawChequer(ctx, sx(x), TOP - 60, BOTTOM + 60);
    for (const o of M.coins) if (!o.gone && seen(sx(o.x))) drawTreasure(ctx, 'coin', sx(o.x), o.y, 1.5, t);
    for (const o of M.rings) if (seen(sx(o.x))) drawBoostRing(ctx, sx(o.x), o.y, Math.abs(o.x - me.x) < WINDOW && Math.abs(o.y - me.y) < 105, o.boosted, t);
    for (const o of M.ramps) if (seen(sx(o.x))) drawJet(ctx, sx(o.x), o.y, t);
    for (const o of M.bubbles) if (seen(sx(o.x)) && !me.seen.has(o)) drawItem(ctx, '?', sx(o.x), o.y + Math.sin(t * 3 + o.y) * 6, 1, t);
    for (const o of M.solids) if (seen(sx(o.x))) drawObstacle(ctx, o.kind, sx(o.x), o.y, t);
    for (const q of this.traps) if (seen(sx(q.x))) if (q.whirl) drawWhirl(ctx, sx(q.x), q.y, t); else drawItem(ctx, 'trap', sx(q.x), q.y, 1.4, t, false);
    if (this.ghost && this.phase === 'race') { const g = ghostAt(this.ghost, this.rtime); if (g && seen(sx(g.x))) { drawFishAt(ctx, this.hero, sx(g.x), g.y, 1.15, 1, t, { alpha: 0.35 }); this.tag(ctx, 'Best', sx(g.x), g.y - 74, 'rgba(255,255,255,0.7)'); } }
    for (const r of [...this.racers].reverse()) if (seen(sx(r.x), 260)) this.drawRacer(ctx, r, sx(r.x), t);
    for (const j of this.jellies) if (seen(sx(j.x))) { drawFishAt(ctx, 'jelly_bell', sx(j.x), j.y, 0.75, 1, t, { roll: 1.2 }); }
    this.drawBits(ctx);
    if (this.splat > 0) drawInkSplats(ctx, W, this.splat);
    for (const p of this.pops) this.drawPop(ctx, p, 1.8);
    this.drawHud(ctx, t);
  }

  tag(ctx, text, x, y, color) { ctx.textAlign = 'center'; ctx.font = `900 27px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,40,60,0.55)'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }

  drawRacer(ctx, r, x, t) {
    const a = r.air > 0 ? Math.sin((1 - r.air / AIR) * Math.PI) : 0, y = r.y - a * 150 + (r.trapped > 0 ? Math.sin(t * 5) * 14 : 0);
    if (a > 0) { ctx.fillStyle = 'rgba(0,30,50,0.25)'; ctx.beginPath(); ctx.ellipse(x, r.y + 40, 60, 13, 0, 0, TAU); ctx.fill(); }
    if (r.boost > 0) for (let i = 0; i < 8; i++) { const p = (t * 3 + i / 8) % 1; ctx.fillStyle = r.shrimp ? `rgba(255,170,70,${0.85 * (1 - p)})` : `rgba(235,252,255,${0.85 * (1 - p)})`; ctx.beginPath(); ctx.arc(x - 62 - p * 130, y + Math.sin(i * 7) * 24, 17 * (1 - p) + 4, 0, TAU); ctx.fill(); }
    const roll = r.stumble > 0 ? Math.sin(t * 26) * 0.5 : a ? -0.25 + (1 - r.air / AIR) * 0.5 : clamp((r.ty - r.y) / 260, -0.45, 0.45);
    drawFishAt(ctx, r.me ? this.hero : r.rival.species, x, y, (r.me ? 1.25 : 1.15) * (1 + a * 0.12), 1, t + r.mood, { roll, tailSpeed: 8 + r.vx / 60 });
    if (r.trapped > 0 || r.shield > 0) { ctx.strokeStyle = r.trapped > 0 ? '#ff9fcb' : '#8ff0d2'; ctx.fillStyle = r.trapped > 0 ? 'rgba(255,160,205,0.3)' : 'rgba(140,240,210,0.2)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 84 + Math.sin(t * 6) * 3, 0, TAU); ctx.fill(); ctx.stroke(); }
    this.tag(ctx, r.me ? 'You' : r.name, x, y - 78, r.me ? '#ffe680' : '#ffffff');
  }

  drawHud(ctx, t) {
    const W = this.worldW;
    // progress line with everybody on it
    const x0 = W * 0.28, w = W * 0.44, y = 850;
    ctx.fillStyle = 'rgba(8,40,62,0.45)'; ctx.fillRect(x0 - 12, y - 9, w + 24, 18);
    for (const r of [...this.racers].reverse()) { const x = x0 + w * clamp(r.x / LENGTH, 0, 1); drawFishAt(ctx, r.me ? this.hero : r.rival.species, x, y, r.me ? 0.52 : 0.4, 1, t); }
    if (this.phase === 'race') {
      const n = this.rank(this.me);
      // clear of the joystick
      ctx.textAlign = 'left'; ctx.font = `900 72px ${FONT}`; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(10,40,60,0.6)'; ctx.strokeText(NTH[n - 1], x0 - 8, 822); ctx.fillStyle = n === 1 ? '#ffe06b' : '#ffffff'; ctx.fillText(NTH[n - 1], x0 - 8, 822);
      const b = this.button, it = this.me.item;
      ctx.fillStyle = it ? '#ff8a3c' : 'rgba(8,40,62,0.4)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(b.x, b.y, 86 + (it ? Math.sin(t * 7) * 5 : 0), 0, TAU); ctx.fill(); ctx.stroke();
      if (it) drawItem(ctx, it, b.x, b.y, 1.35, t);
    }
    if (this.phase === 'count') {
      const left = COUNT - this.count, go = this.green;
      const x = W * 0.3, y1 = this.me.y, rad = 90 + 130 * Math.max(0, left % 1);
      ctx.strokeStyle = go ? '#4dff6a' : 'rgba(255,255,255,0.85)'; ctx.lineWidth = go ? 16 : 8; ctx.beginPath(); ctx.arc(x, y1, go ? 90 : rad, 0, TAU); ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = `900 190px ${FONT}`; ctx.lineWidth = 20; ctx.strokeStyle = 'rgba(10,40,60,0.6)'; const s = go ? 'GO!' : String(Math.max(1, Math.ceil(left))); ctx.strokeText(s, W / 2, 500); ctx.fillStyle = go ? '#4dff6a' : '#ffffff'; ctx.fillText(s, W / 2, 500);
    }
    if (this.phase === 'table') this.drawTable(ctx, t);
  }

  drawTable(ctx, t) {
    const W = this.worldW, c = this.cup, x = W / 2;
    ctx.fillStyle = 'rgba(6,30,50,0.6)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 430, 210, 860, 560);
    ctx.textAlign = 'center'; ctx.fillStyle = '#123a52'; ctx.font = `900 48px ${FONT}`; ctx.fillText(c.n < 3 ? `After race ${c.n} of 3` : 'Final standings', x, 280);
    this.racers.map((r, i) => ({ r, p: c.points[i] })).sort((a, b) => b.p - a.p || (b.r.me ? 1 : 0) - (a.r.me ? 1 : 0)).forEach(({ r, p }, i) => {
      const y = 350 + i * 88;
      ctx.fillStyle = r.me ? '#fff1b8' : i % 2 ? '#eef6fa' : '#f8fcfe'; ctx.fillRect(x - 400, y - 36, 800, 80);
      ctx.fillStyle = '#123a52'; ctx.textAlign = 'left'; ctx.font = `900 38px ${FONT}`; ctx.fillText(NTH[i], x - 376, y + 18); ctx.fillText(r.me ? 'You' : r.name, x - 130, y + 18);
      drawFishAt(ctx, r.me ? this.hero : r.rival.species, x - 210, y + 4, 0.65, 1, t);
      ctx.textAlign = 'right'; ctx.fillText(`${p} pts`, x + 376, y + 18);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#4a6b80'; ctx.font = `800 32px ${FONT}`; ctx.fillText(c.n < 3 ? `Next: ${TRACKS[c.tracks[c.n]].name}. Tap to go on` : 'Tap to finish', x, 740);
  }
}
