/**
 * Kelp forest: a maze of swaying kelp. Lost babies hide in its far corners;
 * touch them and they follow you home. Kelp gates open and close with the
 * current, streams only go one way, and jellyfish scare the babies off.
 * Bring everyone home to grow the next maze.
 */
import { Adventure, FONT } from './adventure.js';
import { finishTrip, prizeLine } from './trip.js';
import { clamp, damp, TAU } from '../core/util.js';
import { statLerp } from '../data/stats.js';
import { WORLD_H } from '../render/background.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { drawAnimal } from '../render/coralArt.js';
import { drawJelly } from '../render/pondArt.js';
import { drawForest, drawKelpWall, drawGate, drawStream, drawNest } from '../render/kelpArt.js';
import { CELL, MAX_LEVEL, GATE_OPEN, GATE_SHUT, buildMaze, solvable, sizeOf, nightAfter, normalizeKelp, around, key } from '../data/kelp.js';
import { ICONS } from '../ui/icons.js';

const WALL = 64;                 // how close the middle of the fish gets to a kelp wall
const KIDS = [['turtle', 'turtle'], ['seahorse', 'seahorse'], ['octo', 'octopus'], ['parrot', 'parrot fish'], ['cuttle', 'cuttlefish'], ['dolphin', 'dolphin'], ['butterfly', 'butterfly fish']];

export class KelpMaze extends Adventure {
  static id = 'kelp';
  static title = 'Kelp forest';
  static blurb = 'Find the lost babies in a maze of kelp and lead them home before dusk.';
  static howTo = 'Drag to swim through the maze. Touch a lost baby and it follows you: lead everyone back to the nest. Kelp gates open and close, streams only go one way, and glowing jellyfish scare the babies away (dim ones are harmless). Arrows show where someone is calling. Each time you bring everyone home, the forest grows.';
  static unlockLevel = 14;
  static tab = 'trips';
  static statHint = 'Speed saves time, agility steers through the kelp.';

  begin() {
    this.setup();
    this.state.kelp = this.state.kelp || normalizeKelp(null);
    this.level = this.state.kelp.level;
    do this.maze = buildMaze(this.level); while (!solvable(this.maze));
    const M = this.maze, at = (i) => this.center(i), kids = [...KIDS].sort(() => Math.random() - 0.5);
    this.kids = M.babies.map((i, k) => ({ ...at(i), spot: at(i), art: kids[k % kids.length][0], name: kids[k % kids.length][1], mood: 'lost', ph: k * 1.7 }));
    this.loot = M.coins.map((i) => ({ ...at(i) }));
    this.jellies = M.jellies.map((i) => ({ ...at(i), cell: i, to: null, ph: i }));
    this.total = nightAfter(this.level); this.left = this.total; this.saved = 0;
    this.vmax = statLerp(this.stats.speed, 340, 440);
    Object.assign(this, at(M.home)); this.vx = 0; this.vy = 0; this.face = 1; this.inv = 0; this.touch = null; this.path = []; this.seen = new Set([M.home]); this.endT = 0;
    this.moveCam(1);
    this.popAt(this.x, this.y - 120, `Forest ${this.level}: ${this.kids.length} lost babies`, '#ffe680'); this.pops[0].t = 2.6;
  }
  center(i) { return { x: (i % this.maze.cols + 0.5) * CELL, y: (Math.floor(i / this.maze.cols) + 0.5) * CELL }; }
  cellAt(x, y) { const M = this.maze; return clamp(Math.floor(y / CELL), 0, M.rows - 1) * M.cols + clamp(Math.floor(x / CELL), 0, M.cols - 1); }
  starThresholds() { const n = this.kids?.length || 3; return [10, 10 * Math.ceil(n * 0.6), 10 * n + 8]; }

  down(w) { this.touch = w; }
  move(w) { if (this.touch) this.touch = w; }
  up() { this.touch = null; }

  gateOpen(e, ahead = 0) { return (this.time + ahead + e.shift) % (GATE_OPEN + GATE_SHUT) < GATE_OPEN; }
  /** Is the way from cell a to its neighbour b open right now? */
  passable(a, b) { const e = this.maze.edges[key(a, b)]; return !!e && (e.kind === 'gate' ? this.gateOpen(e) : e.kind !== 'stream' || e.from === a); }
  /** null when the fish fits at (x, y), else { off, side } for sliding towards an opening. */
  blocked(x, y) {
    const M = this.maze;
    if (x < WALL || y < WALL || x > M.cols * CELL - WALL || y > M.rows * CELL - WALL) return {};
    const i = this.cellAt(x, y), lx = x % CELL, ly = y % CELL, sx = lx < WALL ? -1 : lx > CELL - WALL ? 1 : 0, sy = ly < WALL ? -1 : ly > CELL - WALL ? 1 : 0;
    if (!sx && !sy) return null;
    if (sx && sy) return { corner: true, lx: lx - CELL / 2, ly: ly - CELL / 2, sx, sy, i };
    const j = i + (sx || sy * M.cols), e = M.edges[key(i, j)];
    if (!e) return {};
    // in a stream the far half always lets you through, so nobody gets stuck in it
    if (e.kind === 'stream' && e.from !== i) return this.inStream === e ? null : {};
    return this.passable(i, j) ? null : {};
  }
  step(dx, dy, dt) {
    const i = this.cellAt(this.x, this.y), c = this.center(i);
    if (this.blocked(this.x, this.y)) { this.x = damp(this.x, c.x, 9, dt); this.y = damp(this.y, c.y, 9, dt); return; } // a gate closed on us
    for (const [ax, ay] of [[dx, 0], [0, dy]]) {
      if (!ax && !ay) continue;
      const b = this.blocked(this.x + ax, this.y + ay);
      if (!b) { this.x += ax; this.y += ay; continue; }
      if (ax) this.vx *= 0.6; else this.vy *= 0.6;
      if (!b.corner) continue;
      const v = 300 * dt; // round the corner
      if (ax) { const s = -Math.sign(b.ly) * v; if (!this.blocked(this.x, this.y + s)) this.y += s; } else { const s = -Math.sign(b.lx) * v; if (!this.blocked(this.x + s, this.y)) this.x += s; }
    }
  }

  update(dt) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    if (this.endT > 0) { this.endT += dt; this.moveKids(dt); if (this.endT > 1.8) this.finished = true; return; }
    this.left -= dt; this.inv = Math.max(0, this.inv - dt);
    let ax = 0, ay = 0;
    if (this.touch) { const dx = this.touch.x + this.camX - this.x, dy = this.touch.y + this.camY - this.y, d = Math.hypot(dx, dy); if (d > 14) { const k = Math.min(1, d / 130); ax = dx / d * k; ay = dy / d * k; } }
    const turn = statLerp(this.stats.agility, 6, 10);
    this.vx = damp(this.vx, ax * this.vmax, turn, dt); this.vy = damp(this.vy, ay * this.vmax, turn, dt);
    this.ride(dt);
    this.step(this.vx * dt, this.vy * dt, dt);
    if (Math.abs(this.vx) > 25) this.face = Math.sign(this.vx);
    this.seen.add(this.cellAt(this.x, this.y));
    const last = this.path[0]; if (!last || Math.hypot(last.x - this.x, last.y - this.y) > 12) { this.path.unshift({ x: this.x, y: this.y }); if (this.path.length > 120) this.path.pop(); }
    this.moveCam(dt); this.meet(); this.moveKids(dt); this.moveJellies(dt);
    const lost = this.kids.filter((k) => k.mood === 'lost').length, with_ = this.kids.filter((k) => k.mood === 'follow').length;
    this.hint = `${this.saved} of ${this.kids.length} home${with_ ? `, ${with_} following you` : ''}. Dusk in ${Math.max(0, Math.ceil(this.left))} s`;
    if (!lost && with_ && !this.told) { this.told = true; this.popAt(this.x, this.y - 100, 'Everyone found: back to the nest!', '#ffe680'); this.pops[this.pops.length - 1].t = 2; }
    if (this.left <= 0) { this.endT = 0.01; this.popAt(this.x, this.y - 110, 'Dusk! The turtles take over the search', '#ffe680'); this.pops[this.pops.length - 1].t = 1.8; }
  }
  /** Streams carry you along. */
  ride() {
    const i = this.cellAt(this.x, this.y), lx = this.x % CELL, ly = this.y % CELL, M = this.maze; this.inStream = null;
    for (const j of around(M, i)) {
      const e = M.edges[key(i, j)]; if (e?.kind !== 'stream') continue;
      const dx = j === i + 1 ? 1 : j === i - 1 ? -1 : 0, dy = dx ? 0 : j > i ? 1 : -1, deep = dx ? (dx > 0 ? CELL - lx : lx) : dy > 0 ? CELL - ly : ly;
      if (deep > WALL) continue;
      this.inStream = e; const way = e.from === i ? 1 : -1;
      this.vx += dx * way * 90; this.vy += dy * way * 90;
      this.vx = clamp(this.vx, -560, 560); this.vy = clamp(this.vy, -560, 560);
    }
  }
  moveCam(dt) {
    const M = this.maze, w = M.cols * CELL, h = M.rows * CELL, W = this.worldW, lim = (p, size, view, a, b) => (size + a + b < view ? (size - view) / 2 : clamp(p - view / 2, -a, size - view + b));
    const tx = lim(this.x, w, W, 60, 60), ty = lim(this.y, h, WORLD_H, 170, 60);
    this.camX = dt >= 1 ? tx : damp(this.camX, tx, 7, dt); this.camY = dt >= 1 ? ty : damp(this.camY, ty, 7, dt);
  }

  meet() {
    const near = (o, d) => Math.hypot(o.x - this.x, o.y - this.y) < d, home = this.center(this.maze.home);
    for (const c of this.loot) if (!c.got && near(c, 80)) { c.got = true; this.addCoins(2); this.score++; this.emit('minigame:tick'); this.burst(c.x, c.y, '#ffd23f', 5); }
    for (const k of this.kids) if (k.mood === 'lost' && near(k, 95) && !(k.shy > this.time)) { k.mood = 'follow'; k.since = this.time; this.emit('minigame:point'); this.popAt(k.x, k.y - 70, `Hello, little ${k.name}!`, '#d6ffbf'); this.burst(k.x, k.y, '#d6ffbf', 10); }
    if (near(home, 100)) {
      const crew = this.kids.filter((k) => k.mood === 'follow');
      this.longest = Math.max(this.longest || 0, crew.length);
      for (const k of crew) { k.mood = 'home'; this.saved++; this.score += 10; this.addCoins(6); }
      if (crew.length) { this.emit('minigame:splash'); this.popAt(home.x, home.y - 110, crew.length > 1 ? `${crew.length} babies home!` : 'Home again!', '#ffe680'); this.burst(home.x, home.y, '#ffb0d0', 12 + crew.length * 5); }
      if (crew.length && this.saved === this.kids.length) {
        const bonus = 8 + Math.round(22 * Math.max(0, this.left) / this.total); this.score += bonus; this.endT = 0.01; this.won = true;
        this.popAt(home.x, home.y - 180, `Everyone is home! +${bonus}`, '#ffe680'); this.pops[this.pops.length - 1].t = 1.8;
        if (this.state.kelp.level < MAX_LEVEL) { this.state.kelp.level = Math.max(this.state.kelp.level, this.level + 1); this.grew = true; }
      }
    }
  }
  moveKids(dt) {
    const crew = this.kids.filter((k) => k.mood === 'follow').sort((a, b) => a.since - b.since), home = this.center(this.maze.home);
    crew.forEach((k, i) => { const p = this.path[Math.min(this.path.length - 1, (i + 1) * 6)] || this; k.dir = Math.sign(p.x - k.x) || k.dir; k.x = damp(k.x, p.x, 9, dt); k.y = damp(k.y, p.y, 9, dt); });
    this.kids.filter((k) => k.mood === 'home').forEach((k, i, l) => { const a = i / l.length * TAU + this.time * 0.6; k.x = damp(k.x, home.x + Math.cos(a) * 62, 5, dt); k.y = damp(k.y, home.y + Math.sin(a) * 40, 5, dt); });
    for (const k of this.kids) if (k.mood === 'lost') { k.x = damp(k.x, k.spot.x, 3, dt); k.y = damp(k.y, k.spot.y, 3, dt); }
  }
  /** Jellyfish light up and go dim in turns; a dim one is harmless. */
  glows(j, ahead = 0) { return (this.time + ahead + j.ph) % 4.7 < 2.3; } // never in step with the gates
  moveJellies(dt) {
    for (const j of this.jellies) {
      if (!j.to) { const next = around(this.maze, j.cell).filter((q) => q !== this.maze.home && !this.maze.babies.includes(q) && !around(this.maze, q).some((b) => this.maze.babies.includes(b) && this.maze.edges[key(q, b)]) && this.maze.edges[key(j.cell, q)]?.kind === 'open'), fresh = next.filter((q) => q !== j.was), list = fresh.length ? fresh : next; if (!list.length) continue; j.was = j.cell; j.cell = list[Math.floor(Math.random() * list.length)]; j.to = this.center(j.cell); }
      const dx = j.to.x - j.x, dy = j.to.y - j.y, d = Math.hypot(dx, dy), v = 75 * dt; if (d <= v) { j.x = j.to.x; j.y = j.to.y; j.to = null; } else { j.x += dx / d * v; j.y += dy / d * v; }
      if (this.inv > 0 || !this.glows(j) || Math.hypot(j.x - this.x, j.y - this.y) > 78) continue;
      this.inv = 2.5; this.bumps = (this.bumps || 0) + 1; this.emit('minigame:bonk'); this.burst(this.x, this.y, '#e6b3ff', 14);
      const k = this.kids.filter((q) => q.mood === 'follow').sort((a, b) => b.since - a.since)[0];
      if (k) { k.mood = 'lost'; k.shy = this.time + 1.5; k.spot = this.center(this.cellAt(k.x, k.y)); // it hides right there
        this.told = false; }
      this.popAt(this.x, this.y - 80, k ? `Zap! The ${k.name} hid again` : 'Zap!', '#ffd0ff');
    }
  }

  finish() { finishTrip(this, this.saved); }
  extraRewards() {
    const out = [...super.extraRewards(), `${ICONS.heart} ${this.saved} of ${this.kids.length} babies are home`];
    if (this.grew) out.push(`${ICONS.star} The forest grew: maze ${this.level + 1} of ${MAX_LEVEL} is next`);
    return [...out, ...prizeLine(this)];
  }

  // ---------- drawing ----------
  draw(ctx, t) {
    const W = this.worldW, M = this.maze, w = M.cols * CELL, h = M.rows * CELL, dusk = clamp(1 - this.left / this.total, 0, 1);
    drawForest(ctx, W, this.camX, this.camY, t);
    ctx.save(); ctx.translate(-this.camX, -this.camY);
    const on = (x, y, d = CELL) => x > this.camX - d && x < this.camX + W + d && y > this.camY - d && y < this.camY + WORLD_H + d;
    ctx.fillStyle = 'rgba(190,255,225,0.17)'; for (const i of this.seen) { const c = this.center(i); if (on(c.x, c.y)) ctx.fillRect(c.x - CELL / 2, c.y - CELL / 2, CELL, CELL); }
    drawNest(ctx, this.center(M.home), t);
    for (const e of Object.values(M.edges)) if (e.kind !== 'open') { const a = this.center(e.a), b = this.center(e.b), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, up = a.x !== b.x; if (!on(x, y)) continue; if (e.kind === 'stream') { const f = this.center(e.from); drawStream(ctx, x, y, Math.atan2(y - f.y, x - f.x), t); } else drawGate(ctx, x, y, up, this.gateOpen(e), this.gateOpen(e) !== this.gateOpen(e, 0.7), t); }
    for (const c of this.loot) if (!c.got && on(c.x, c.y)) drawTreasure(ctx, 'coin', c.x, c.y + Math.sin(t * 2 + c.x) * 5, 1.4, t);
    for (let r = 0; r <= M.rows; r++) for (let c = 0; c < M.cols; c++) { const i = r * M.cols + c, x = (c + 0.5) * CELL, y = r * CELL; if (on(x, y) && !(r && r < M.rows && M.edges[key(i - M.cols, i)])) drawKelpWall(ctx, x, y, false, i, t); }
    for (let r = 0; r < M.rows; r++) for (let c = 0; c <= M.cols; c++) { const i = r * M.cols + c, x = c * CELL, y = (r + 0.5) * CELL; if (on(x, y) && !(c && c < M.cols && M.edges[key(i - 1, i)])) drawKelpWall(ctx, x, y, true, i + 7, t); }
    for (const k of this.kids) if (on(k.x, k.y)) { ctx.save(); ctx.translate(k.x, k.y + (['octo'].includes(k.art) ? 22 : 0) + Math.sin(t * 3 + k.ph) * 5); const s = 0.74; ctx.scale(k.dir < 0 ? -s : s, s); drawAnimal(ctx, k.art, t + k.ph); ctx.restore(); if (k.mood === 'lost' && Math.sin(t * 2 + k.ph) > 0.2) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `900 28px ${FONT}`; ctx.fillText('peep!', k.x, k.y - 48); } }
    for (const j of this.jellies) if (on(j.x, j.y)) { const lit = this.glows(j); if (lit) { ctx.fillStyle = `rgba(255,180,255,${0.25 + Math.sin(t * 9) * 0.1})`; ctx.beginPath(); ctx.arc(j.x, j.y, 74, 0, TAU); ctx.fill(); } ctx.globalAlpha = lit ? 1 : this.glows(j, 0.6) ? 0.65 : 0.35; drawJelly(ctx, j.x, j.y, t + j.ph); ctx.globalAlpha = 1; }
    drawFishAt(ctx, this.hero, this.x, this.y, 0.85, this.face, t, { roll: clamp(this.vy / 900, -0.5, 0.5), alpha: this.inv > 0 && Math.sin(t * 24) > 0 ? 0.5 : 1 });
    this.drawBits(ctx); for (const p of this.pops) this.drawPop(ctx, p, 1.5);
    ctx.restore();
    if (dusk > 0.5) { ctx.fillStyle = `rgba(20,24,70,${(dusk - 0.5) * 0.75})`; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4); }
    // arrows to everyone who isn't on screen
    const fx = this.x - this.camX, fy = this.y - this.camY, crew = this.kids.some((k) => k.mood === 'follow');
    const arrow = (p, c, r) => { const x = p.x - this.camX, y = p.y - this.camY; if (x > 40 && x < W - 40 && y > 150 && y < WORLD_H - 40) return; const a = Math.atan2(y - fy, x - fx); ctx.save(); ctx.translate(fx + Math.cos(a) * r, fy + Math.sin(a) * r); ctx.rotate(a); ctx.fillStyle = c; ctx.strokeStyle = 'rgba(6,40,40,0.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -17); ctx.lineTo(-4, 0); ctx.lineTo(-12, 17); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); };
    for (const k of this.kids) if (k.mood === 'lost') arrow(k, '#ffe680', 112);
    if (crew) arrow(this.center(M.home), '#ff9ac2', 142);
  }
}
