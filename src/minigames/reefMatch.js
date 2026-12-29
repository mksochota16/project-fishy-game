/**
 * Reef Rescue: match-3 levels on a map. Every level brings a faded patch of
 * reef back to life: collect treasures, clear seaweed, break ice and bring
 * baby turtles down to the sand before the moves run out. Four in a row
 * makes a swordfish (clears a line), an L or T a pufferfish (bursts an
 * area), five a rainbow pearl (clears one kind). Matches also charge the
 * power of the fish you brought along.
 *
 * Board values: kind (0-4) + 10 × special (1 row, 2 column, 3 puffer),
 * + 100 while frozen in ice. 5 is a rainbow pearl, 6 a baby turtle.
 */
import { Adventure, FONT } from './adventure.js';
import { randInt, pick } from '../core/rng.js';
import { damp, clamp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { REEF_LEVELS, REEF_PLACES, normalizeReef, reefOpen } from '../data/reefLevels.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { drawReefScene, drawPiece, drawWeed, drawIce, drawPatch, drawLock, drawInk } from '../render/reefArt.js';
import { ICONS } from '../ui/icons.js';

export const COLS = 7;
export const ROWS = 6;
const KINDS = ['shell', 'glowstone', 'gem', 'pearl', 'coin'];
const CELL = 104;

/** Indices of every piece in a horizontal or vertical run of 3+. */
export function findMatches(grid, cols = COLS, rows = ROWS) {
  const out = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols;) {
      const v = grid[r * cols + c];
      let e = c + 1;
      while (e < cols && grid[r * cols + e] === v && v >= 0) e++;
      if (v >= 0 && e - c >= 3) for (let k = c; k < e; k++) out.add(r * cols + k);
      c = e;
    }
  }
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows;) {
      const v = grid[r * cols + c];
      let e = r + 1;
      while (e < rows && grid[e * cols + c] === v && v >= 0) e++;
      if (v >= 0 && e - r >= 3) for (let k = r; k < e; k++) out.add(k * cols + c);
      r = e;
    }
  }
  return out;
}

/**
 * Drop pieces into the gaps (-1) and refill from the top. Returns, per
 * index, how many rows the piece now there fell (for the animation).
 */
export function collapse(grid, next = () => randInt(0, KINDS.length - 1), cols = COLS, rows = ROWS) {
  const fell = new Array(grid.length).fill(0);
  for (let c = 0; c < cols; c++) {
    let write = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      const v = grid[r * cols + c];
      if (v < 0) continue;
      grid[write * cols + c] = v;
      fell[write * cols + c] = write - r;
      write--;
    }
    const gap = write + 1; // new pieces drop in from above the board
    for (let r = write; r >= 0; r--) {
      grid[r * cols + c] = next();
      fell[r * cols + c] = gap;
    }
  }
  return fell;
}

/** True if some swap of neighbours would make a match. */
export function hasMove(grid, cols = COLS, rows = ROWS) {
  for (let i = 0; i < grid.length; i++) {
    const c = i % cols;
    for (const j of [c < cols - 1 ? i + 1 : -1, i + cols < rows * cols ? i + cols : -1]) {
      if (j < 0) continue;
      [grid[i], grid[j]] = [grid[j], grid[i]];
      const ok = findMatches(grid, cols, rows).size > 0;
      [grid[i], grid[j]] = [grid[j], grid[i]];
      if (ok) return true;
    }
  }
  return false;
}

/** A fresh board with no matches already on it and at least one move. */
export function newBoard(cols = COLS, rows = ROWS) {
  for (;;) {
    const g = [];
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      let v;
      do v = randInt(0, KINDS.length - 1);
      while ((c >= 2 && g[i - 1] === v && g[i - 2] === v) || (r >= 2 && g[i - cols] === v && g[i - 2 * cols] === v));
      g.push(v);
    }
    if (hasMove(g, cols, rows)) return g;
  }
}

export const RAINBOW = 5, TURTLE = 6, CHEST = 7, INK = 8;
const solid = (v) => v === TURTLE || v === CHEST || v === INK;   // never swapped, never part of a match
const MAX_INK = 12, PER_PAGE = 20;
const POWER_NEED = 30;
const special = (v) => Math.floor((v % 100) / 10);
const frozen = (v) => v >= 100;
const loose = (v) => v >= 0 && v < KINDS.length;          // an ordinary piece

/** The board as findMatches sees it: pearls, turtles, chests and ink never match anything. */
export const baseGrid = (grid) => grid.map((v, i) => (v < 0 ? -1 : v === RAINBOW || solid(v) ? 1000 + i : v % 10));

/** Horizontal and vertical runs of three or more: [{ cells, dir, kind }]. */
export function findRuns(base, cols = COLS, rows = ROWS) {
  const out = [];
  const scan = (n, len, at, dir) => {
    for (let a = 0; a < n; a++) for (let b = 0; b < len;) {
      const v = base[at(a, b)];
      let e = b + 1;
      while (e < len && base[at(a, e)] === v) e++;
      if (v >= 0 && e - b >= 3) out.push({ kind: v, dir, cells: Array.from({ length: e - b }, (_, k) => at(a, b + k)) });
      b = e;
    }
  };
  scan(rows, cols, (r, c) => r * cols + c, 'h');
  scan(cols, rows, (c, r) => r * cols + c, 'v');
  return out;
}

/** Special pieces earned by these runs: Map(cell → value). `hot` cells (just swapped) are preferred. */
export function earned(runs, hot = []) {
  const out = new Map(), used = new Set();
  const spot = (cells) => cells.find((c) => hot.includes(c)) ?? cells[Math.floor(cells.length / 2)];
  for (const r of runs) if (r.cells.length >= 5) { out.set(spot(r.cells), RAINBOW); used.add(r); }
  for (const h of runs) for (const v of runs) {
    if (h.dir !== 'h' || v.dir !== 'v' || used.has(h) || used.has(v)) continue;
    const x = h.cells.find((c) => v.cells.includes(c));
    if (x !== undefined) { out.set(x, h.kind + 30); used.add(h); used.add(v); }
  }
  for (const r of runs) if (r.cells.length === 4 && !used.has(r)) out.set(spot(r.cells), r.kind + (r.dir === 'h' ? 10 : 20));
  return out;
}

/** Can a and b trade places at all, and would it do something? */
export function goodSwap(grid, a, b) {
  const va = grid[a], vb = grid[b];
  if (frozen(va) || frozen(vb) || va < 0 || vb < 0) return false;
  if ([va, vb].some((v) => v === CHEST || v === INK)) return false;
  if ((va === RAINBOW && vb !== TURTLE) || (vb === RAINBOW && va !== TURTLE)) return true;
  // a baby turtle may always swim straight down
  if (Math.abs(a - b) === COLS && grid[Math.min(a, b)] === TURTLE && grid[Math.max(a, b)] !== TURTLE) return true;
  if (special(va) && special(vb)) return true;
  const g = baseGrid(grid);
  [g[a], g[b]] = [g[b], g[a]];
  return findMatches(g).size > 0;
}
export function goodMoves(grid) {
  const out = [];
  for (let i = 0; i < grid.length; i++) {
    if (i % COLS < COLS - 1 && goodSwap(grid, i, i + 1)) out.push([i, i + 1]);
    if (i + COLS < grid.length && goodSwap(grid, i, i + COLS)) out.push([i, i + COLS]);
  }
  return out;
}

/** What the fish you bring can do. */
export function fishPower(fish, stats) {
  const rarity = SPECIES_BY_ID[fish?.speciesId]?.rarity;
  if (rarity && rarity !== 'common' && rarity !== 'uncommon') return { id: 'magic', name: 'Lucky shuffle', aim: false };
  return stats.speed >= stats.stamina ? { id: 'dash', name: 'Row dash', aim: true } : { id: 'smash', name: 'Big smash', aim: true };
}

export class ReefMatch extends Adventure {
  static id = 'reef';
  static title = 'Reef Rescue';
  static blurb = 'Puzzle levels that bring a faded reef back to life.';
  static howTo = 'Swap two neighbouring treasures to line up three or more. Reach the goals before your moves run out! Four in a row, five in a row and corners make special pieces, and swapping two special pieces makes a huge blast. A baby turtle can always be swapped straight down. Match beside a chest to open it, and beside ink before it spreads. Tap your fish when its power is charged.';
  static statHint = 'Fast fish clear a row, sturdy fish smash an area, rare fish shuffle luckily.';
  static unlockLevel = 1;

  begin() {
    this.setup();
    this.power = fishPower(this.fish, this.stats);
    this.saved = this.state.reefStars = normalizeReef(this.state.reefStars);
    this.phase = 'map';             // map → play → won / lost
    const next = this.saved.findIndex((s) => !s);
    this.page = next < 0 ? 0 : Math.floor(next / PER_PAGE);
    this.hint = 'Choose a patch of reef';
    this.x0 = this.worldW / 2 - (COLS * CELL) / 2 + 170;
    this.y0 = WORLD_H / 2 - (ROWS * CELL) / 2 + 40;
    this.level = -1;
  }

  starThresholds() { return [1, 2, 3]; }
  stars() { return this.earnedStars || 0; }

  // ---------- map ----------

  nodePos(i) {
    i %= PER_PAGE;
    const per = 10, row = Math.floor(i / per), k = row % 2 ? per - 1 - (i % per) : i % per, W = this.worldW;
    return { x: 110 + k * (W - 220) / (per - 1), y: 380 + row * 290 + Math.sin(k * 1.3 + row) * 50 };
  }

  hasPage(d) { return this.page + d >= 0 && (this.page + d) * PER_PAGE < REEF_LEVELS.length; }
  arrowPos(d) { return { x: this.worldW / 2 + d * Math.min(560, this.worldW * 0.4), y: 208 }; }

  startLevel(i) {
    const L = REEF_LEVELS[i];
    this.level = i;
    this.phase = 'play';
    this.moves = this.maxMoves = L.moves;
    this.grid = newBoard();
    const cells = (rows) => (rows || []).join('').split('').map((c) => (c === '.' ? 0 : c === '#' ? 1 : Number(c)));
    this.weed = cells(L.weed); while (this.weed.length < COLS * ROWS) this.weed.push(0);
    cells(L.ice).forEach((n, k) => { if (n) this.grid[k] += 100; });
    // babies start at the top, spread out
    for (let k = 0; k < (L.turtles || 0); k++) this.grid[Math.round((k + 0.5) * COLS / L.turtles - 0.5)] = TURTLE;
    this.goals = [];
    for (const [k, n] of Object.entries(L.collect || {})) this.goals.push({ id: 'collect', kind: Number(k), need: n, have: 0 });
    cells(L.chests).forEach((n, k) => { if (n) this.grid[k] = CHEST; });
    cells(L.ink).forEach((n, k) => { if (n) this.grid[k] = INK; });
    for (const [id, v] of [['chest', CHEST], ['ink', INK]]) { const n = this.grid.filter((q) => q === v).length; if (n) this.goals.push({ id, need: n, have: 0 }); }
    this.inkHit = true;
    if (L.weed) this.goals.push({ id: 'weed', need: this.weed.reduce((a, b) => a + b, 0), have: 0 });
    if (L.ice) this.goals.push({ id: 'ice', need: this.grid.filter(frozen).length, have: 0 });
    if (L.turtles) this.goals.push({ id: 'turtle', need: L.turtles, have: 0 });
    this.offY = new Array(this.grid.length).fill(0);
    this.sel = -1; this.drag = null; this.hot = [];
    this.busy = 0; this.chain = 0;
    this.charge = 0; this.aiming = false;
    this.cheer = 0; this.endT = 0; this.beams = [];
    if (!goodMoves(this.grid).length) this.shuffle();
    this.hint = `Level ${i + 1}: ${REEF_PLACES[Math.floor(i / 5)]}`;
  }

  goal(id, kind) { return this.goals.find((g) => g.id === id && (kind === undefined || g.kind === kind)); }
  count(id, kind) { const g = this.goal(id, kind); if (g && g.have < g.need) g.have++; }
  get progress() { return this.goals.reduce((a, g) => a + g.have / g.need, 0) / this.goals.length; }

  // ---------- input ----------

  cellAt(w) {
    const c = Math.floor((w.x - this.x0) / CELL), r = Math.floor((w.y - this.y0) / CELL);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1;
  }
  get fishPos() { return { x: Math.max(150, this.x0 / 2 - 10), y: 690 }; }

  down(w) {
    if (this.phase === 'map') {
      for (const d of [-1, 1]) { const a = this.arrowPos(d); if (this.hasPage(d) && Math.hypot(w.x - a.x, w.y - a.y) < 80) { this.page += d; this.emit('minigame:tick'); return; } }
      const i = REEF_LEVELS.findIndex((_, k) => { if (Math.floor(k / PER_PAGE) !== this.page) return false; const p = this.nodePos(k); return Math.hypot(w.x - p.x, w.y - p.y) < 85; });
      if (i < 0) return;
      if (!reefOpen(this.saved, i)) { this.emit('minigame:bonk'); return; }
      this.emit('minigame:pop');
      this.startLevel(i);
      return;
    }
    if (this.phase !== 'play' || this.busy > 0) return;
    const f = this.fishPos;
    if (Math.hypot(w.x - f.x, w.y - f.y) < 130) { this.usePower(); return; }
    const i = this.cellAt(w);
    if (this.aiming) { this.aiming = false; if (i >= 0) this.firePower(i); return; }
    if (i < 0) { this.sel = -1; return; }
    if (this.sel >= 0 && this.adjacent(this.sel, i)) { this.trySwap(this.sel, i); this.sel = -1; return; }
    this.sel = i;
    this.drag = { i, x: w.x, y: w.y };
  }

  move(w) {
    const d = this.drag;
    if (!d || this.busy > 0) return;
    const dx = w.x - d.x, dy = w.y - d.y;
    if (Math.hypot(dx, dy) < CELL * 0.4) return;
    const c = d.i % COLS, r = Math.floor(d.i / COLS);
    let j = -1;
    if (Math.abs(dx) > Math.abs(dy)) j = dx > 0 ? (c < COLS - 1 ? d.i + 1 : -1) : (c > 0 ? d.i - 1 : -1);
    else j = dy > 0 ? (r < ROWS - 1 ? d.i + COLS : -1) : (r > 0 ? d.i - COLS : -1);
    this.drag = null;
    if (j >= 0) { this.trySwap(d.i, j); this.sel = -1; }
  }

  up() { this.drag = null; }

  adjacent(a, b) {
    return (Math.abs(a - b) === 1 && Math.floor(a / COLS) === Math.floor(b / COLS)) || Math.abs(a - b) === COLS;
  }

  trySwap(a, b) {
    const g = this.grid;
    if (this.phase !== 'play' || this.busy > 0) return;
    if (!goodSwap(g, a, b)) {
      const p = this.center(a);
      this.popAt(p.x, p.y, frozen(g[a]) || frozen(g[b]) ? 'Frozen!' : 'No match', '#ffd0d0');
      this.emit('minigame:miss');
      return;
    }
    this.moves--;
    this.chain = 0;
    this.inkHit = !this.goal('ink');   // ink spreads after a move that clears none of it
    const va = g[a], vb = g[b];
    [g[a], g[b]] = [vb, va];
    this.hot = [a, b];
    if (va === RAINBOW || vb === RAINBOW) {
      // the pearl clears the kind it was swapped with (two pearls clear everything)
      const other = va === RAINBOW ? vb : va, set = new Set([va === RAINBOW ? b : a]);
      g.forEach((v, i) => { if (v >= 0 && v !== TURTLE && (other === RAINBOW || (!solid(v) && v !== RAINBOW && v % 10 === other % 10))) set.add(i); });
      // swapped with a special piece: every piece of that kind becomes one too
      if (special(other)) { for (const i of set) if (loose(g[i])) g[i] += special(other) * 10; this.popAt(this.x0 + COLS * CELL / 2, this.y0 + 90, 'Wow!', '#ffe680'); }
      g[va === RAINBOW ? b : a] = 0;   // spent: it must not go off a second time
      this.clear(set);
    } else if (special(va) && special(vb)) this.combine(a, b, special(va), special(vb));
    else this.resolve();
  }

  /** Two special pieces swapped: one big blast where they meet. */
  combine(a, b, s, z) {
    const g = this.grid, r = Math.floor(b / COLS), c = b % COLS, set = new Set([a, b]), balls = (s === 3) + (z === 3);
    const wide = balls === 1 ? 1 : 0;             // a line and a pufferfish: three lines each way
    for (let k = 0; k < g.length; k++) {
      const dr = Math.abs(Math.floor(k / COLS) - r), dc = Math.abs((k % COLS) - c);
      if (balls === 2 ? dr + dc <= 4 : dr <= wide || dc <= wide) set.add(k);
    }
    g[a] = g[b] = g[b] % 10;                     // spent: the blast already covers them
    if (balls === 2) this.beams.push({ dir: 'o', i: b, t: 0.6 }); else this.beams.push({ dir: 'h', i: b, t: 0.5 }, { dir: 'v', i: b, t: 0.5 });
    this.popAt(this.center(b).x, this.center(b).y - 60, balls === 2 ? 'Mega blast!' : wide ? 'Triple cross!' : 'Cross blast!', '#ffe680');
    this.clear(set);
  }

  center(i) { return { x: this.x0 + (i % COLS) * CELL + CELL / 2, y: this.y0 + Math.floor(i / COLS) * CELL + CELL / 2 }; }

  // ---------- powers ----------

  usePower() {
    if (this.charge < POWER_NEED) { this.popAt(this.fishPos.x, this.fishPos.y - 130, 'Not charged yet', '#ffd0d0'); return; }
    if (this.power.aim) { this.aiming = !this.aiming; this.hint = this.aiming ? 'Tap the board to use it' : ''; return; }
    this.firePower(-1);
  }
  firePower(i) {
    this.charge = 0;
    this.emit('minigame:splash');
    this.cheer = 1;
    this.popAt(this.fishPos.x, this.fishPos.y - 130, `${this.power.name}!`, '#ffe680');
    if (this.power.id === 'magic') {
      // a lucky shuffle: the board is mixed, and two special pieces turn up
      this.shuffle();
      const free = this.grid.map((v, k) => (loose(v) ? k : -1)).filter((k) => k >= 0).sort(() => Math.random() - 0.5);
      if (free.length > 1) { this.grid[free[0]] = RAINBOW; this.grid[free[1]] += 30; }
      return;
    }
    const set = new Set(), r = Math.floor(i / COLS), c = i % COLS;
    for (let k = 0; k < this.grid.length; k++) {
      const kr = Math.floor(k / COLS), kc = k % COLS;
      if (this.power.id === 'dash' ? kr === r : Math.abs(kr - r) <= 1 && Math.abs(kc - c) <= 1) set.add(k);
    }
    if (this.power.id === 'dash') this.beams.push({ dir: 'h', i, t: 0.4 });
    this.clear(set);
  }

  // ---------- board ----------

  /** Mix the loose pieces until there is a move and nothing matches yet. */
  shuffle() {
    const at = this.grid.map((v, i) => (loose(v) ? i : -1)).filter((i) => i >= 0);
    for (let n = 0; n < 400; n++) {
      const vals = at.map(() => randInt(0, KINDS.length - 1));
      at.forEach((i, k) => { this.grid[i] = vals[k]; });
      if (!findMatches(baseGrid(this.grid)).size && goodMoves(this.grid).length) break;
    }
    // too much ink or too many chests to play on: some of the ink dries up
    if (!goodMoves(this.grid).length && this.grid.includes(INK)) { const i = this.grid.indexOf(INK); this.grid[i] = 0; this.count('ink'); if (this.shuffles++ < 60) { this.shuffle(); return; } }
    this.offY?.fill(-1.5);
    this.popAt(this.x0 + (COLS * CELL) / 2, this.y0 + 60, 'Shuffle!', '#ffffff');
  }

  /** Free babies that reached the sand, then clear matches; cascades continue in update(). */
  resolve() {
    const g = this.grid;
    const home = [];
    for (let c = 0; c < COLS; c++) { const i = (ROWS - 1) * COLS + c; if (g[i] === TURTLE) home.push(i); }
    if (home.length) {
      for (const i of home) { g[i] = -1; this.count('turtle'); const p = this.center(i); this.popAt(p.x, p.y - 30, 'Free!', '#d6ffbf'); this.burst(p.x, p.y, '#9fe86f', 10, { left: 200, right: 200 }); }
      this.emit('minigame:point');
      this.drop();
      return;
    }
    const runs = findRuns(baseGrid(g));
    if (runs.length) {
      const set = new Set(runs.flatMap((r) => r.cells));
      this.clear(set, earned(runs, this.hot));
      return;
    }
    this.settle0();
  }

  /** The board is quiet: did that win or lose the level? */
  settle0() {
    this.chain = 0; this.hot = [];
    if (this.goals.every((q) => q.have >= q.need)) { this.win(); return; }
    if (this.moves <= 0) { this.phase = 'lost'; this.endT = 0; this.hint = 'So close! Try again.'; this.emit('minigame:bonk'); return; }
    this.spreadInk();
    if (!goodMoves(this.grid).length) { this.shuffles = 0; this.shuffle(); }
  }

  /** After a move that cleared no ink, one blob takes over a neighbour. */
  spreadInk() {
    if (this.inkHit) return;
    this.inkHit = true;
    const g = this.grid, blobs = g.map((v, i) => (v === INK ? i : -1)).filter((i) => i >= 0);
    if (!blobs.length || blobs.length >= MAX_INK) return;
    const next = blobs.flatMap((i) => this.beside(i)).filter((i) => loose(g[i]));
    if (!next.length) return;
    const i = next[randInt(0, next.length - 1)], p = this.center(i);
    g[i] = INK;
    this.goal('ink').need++;
    this.popAt(p.x, p.y, 'The ink spreads!', '#e3c8ff');
    this.emit('minigame:bonk');
  }
  beside(i) { return [i - COLS, i + COLS, i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1].filter((k) => k >= 0 && k < this.grid.length); }

  /** Clear cells, setting off any special pieces among them, and leave `gifts` behind. */
  clear(set, gifts = new Map()) {
    const g = this.grid, queue = [...set], fired = new Set();
    const add = (i) => { if (!set.has(i)) { set.add(i); queue.push(i); } };
    while (queue.length) {
      const i = queue.pop(), v = g[i], s = v === RAINBOW ? 4 : special(v);
      if (!s || fired.has(i) || frozen(v) || v === TURTLE || v < 0) continue;
      fired.add(i);
      const r = Math.floor(i / COLS), c = i % COLS;
      if (s === 1) { this.beams.push({ dir: 'h', i, t: 0.4 }); for (let k = 0; k < COLS; k++) add(r * COLS + k); }
      if (s === 2) { this.beams.push({ dir: 'v', i, t: 0.4 }); for (let k = 0; k < ROWS; k++) add(k * COLS + c); }
      if (s === 3) { this.beams.push({ dir: 'o', i, t: 0.4 }); for (let k = 0; k < g.length; k++) if (Math.abs(Math.floor(k / COLS) - r) + Math.abs((k % COLS) - c) <= 2) add(k); }
      if (s === 4) { const kind = randInt(0, KINDS.length - 1); g.forEach((q, k) => { if (!solid(q) && q !== RAINBOW && q >= 0 && q % 10 === kind) add(k); }); }
    }
    // chests and ink beside a cleared piece give way too
    for (const i of [...set]) if (g[i] >= 0 && !solid(g[i])) for (const k of this.beside(i)) if (g[k] === CHEST || g[k] === INK) set.add(k);
    this.chain++;
    let n = 0, sx = 0, sy = 0;
    for (const i of set) {
      const v = g[i], p = this.center(i);
      if (this.weed[i] > 0) { this.weed[i]--; this.count('weed'); }
      if (v < 0 || v === TURTLE) continue;
      if (v === CHEST) { g[i] = -1; this.count('chest'); this.addCoins(3); this.popAt(p.x, p.y - 20, 'Open! +3', '#ffe680'); this.burst(p.x, p.y, '#ffd23f', 10, { left: 220, right: 220 }); continue; }
      if (v === INK) { g[i] = -1; this.count('ink'); this.inkHit = true; this.burst(p.x, p.y, '#5a3a86', 6, { left: 180, right: 180 }); continue; }
      n++; sx += p.x; sy += p.y;
      this.burst(p.x, p.y, '#fff6be', 3, { left: 160, right: 160 });
      if (frozen(v)) { g[i] = v - 100; this.count('ice'); continue; }
      if (v !== RAINBOW) { this.count('collect', v % 10); if (v % 10 === 4) this.addCoins(1); }
      g[i] = gifts.has(i) ? gifts.get(i) : -1;
    }
    const pts = n * this.chain;
    this.score += pts;
    this.charge = Math.min(POWER_NEED, this.charge + n);
    if (n) this.popAt(sx / n, sy / n, this.chain > 1 ? `+${pts} chain ×${this.chain}` : `+${pts}`, '#ffffff');
    this.emit(fired.size ? 'minigame:splash' : 'minigame:point');
    this.emit('reef:matched', n, this.chain);
    this.cheer = 1;
    this.drop();
  }

  drop() {
    const fell = collapse(this.grid);
    for (let i = 0; i < fell.length; i++) this.offY[i] = -fell[i];
    this.busy = 0.42;
  }

  win() {
    this.phase = 'won';
    this.endT = 0;
    const left = this.moves / this.maxMoves;
    this.earnedStars = left >= 0.4 ? 3 : left >= 0.18 ? 2 : 1;
    this.addCoins(Math.min(12, this.moves));
    this.saved[this.level] = Math.max(this.saved[this.level], this.earnedStars);
    this.hint = 'The reef is alive again!';
    this.emit('minigame:splash');
  }

  update(dt) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    if (this.phase === 'map') return;
    for (let i = 0; i < this.offY.length; i++) this.offY[i] = damp(this.offY[i], 0, 12, dt);
    this.beams = this.beams.filter((b) => (b.t -= dt) > 0);
    this.cheer = Math.max(0, this.cheer - dt * 1.5);
    if (this.phase === 'won' || this.phase === 'lost') { this.endT += dt; if (this.endT > (this.phase === 'won' ? 2.6 : 1.8)) this.finished = true; return; }
    if (this.busy > 0) { this.busy -= dt; if (this.busy <= 0) this.resolve(); }
  }

  finish() {
    if (this.level < 0) return;
    const st = this.state;
    st.stats.reefs = (st.stats.reefs || 0) + 1;
    this.emit('save:request');
  }

  extraRewards() {
    const out = super.extraRewards();
    if (this.phase === 'won') out.unshift(`${ICONS.star} Level ${this.level + 1} rescued with ${this.moves} moves left`);
    else if (this.level >= 0) out.unshift(`Level ${this.level + 1} is not rescued yet`);
    return out;
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.saved) return;
    if (this.phase === 'map') { this.drawMap(ctx, t); return; }
    const W = this.worldW, place = Math.floor(this.level / 5);
    const alive = this.phase === 'won' ? 1 : this.progress * 0.75;
    drawReefScene(ctx, W, place, alive, t);
    const bw = COLS * CELL, bh = ROWS * CELL;
    ctx.fillStyle = '#ffb38a'; roundRect(ctx, this.x0 - 26, this.y0 - 26, bw + 52, bh + 52, 34); ctx.fill();
    ctx.fillStyle = '#ffe8d4'; roundRect(ctx, this.x0 - 12, this.y0 - 12, bw + 24, bh + 24, 24); ctx.fill();
    for (let i = 0; i < this.grid.length; i++) {
      const c = i % COLS, r = Math.floor(i / COLS), x = this.x0 + c * CELL, y = this.y0 + r * CELL;
      ctx.fillStyle = (c + r) % 2 ? 'rgba(80,190,220,0.18)' : 'rgba(80,190,220,0.30)'; ctx.fillRect(x, y, CELL, CELL);
      if (this.weed[i]) drawWeed(ctx, x, y, CELL, this.weed[i], t + i);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(this.x0, this.y0, bw, bh); ctx.clip();
    for (let i = 0; i < this.grid.length; i++) {
      const v = this.grid[i];
      if (v < 0) continue;
      const p = this.center(i), y = p.y + this.offY[i] * CELL, sel = i === this.sel;
      if (sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, y, CELL * 0.44, 0, TAU); ctx.stroke(); }
      if (v === CHEST) drawLock(ctx, p.x, y, CELL);
      else if (v === INK) drawInk(ctx, p.x, y, CELL, t + i);
      else if (v === RAINBOW || v === TURTLE) drawPiece(ctx, v === TURTLE ? 'turtle' : 'rainbow', p.x, y, CELL, t);
      else {
        const s = special(v);
        if (s) drawPiece(ctx, ['', 'row', 'col', 'puffer'][s], p.x, y, CELL, t);
        drawTreasure(ctx, KINDS[v % 10], p.x, y + (sel ? Math.sin(t * 8) * 3 : 0), s ? 1.5 : 2.2, t);
      }
      if (frozen(v)) drawIce(ctx, p.x, y, CELL);
    }
    ctx.restore();
    for (const b of this.beams) {
      const p = this.center(b.i), k = b.t / 0.4;
      ctx.fillStyle = `rgba(255,250,200,${0.85 * k})`;
      if (b.dir === 'h') ctx.fillRect(this.x0, p.y - 34 * k, bw, 68 * k); else if (b.dir === 'v') ctx.fillRect(p.x - 34 * k, this.y0, 68 * k, bh);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, CELL * 2.4 * (1 - k * 0.6), 0, TAU); ctx.fill(); }
    }
    if (this.aiming) { ctx.strokeStyle = `rgba(255,90,140,${0.6 + Math.sin(t * 8) * 0.3})`; ctx.lineWidth = 12; roundRect(ctx, this.x0 - 18, this.y0 - 18, bw + 36, bh + 36, 28); ctx.stroke(); }
    this.drawSide(ctx, t);
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.5);
    if (this.phase !== 'play') {
      const k = clamp(this.endT * 3, 0, 1), won = this.phase === 'won', x = this.x0 + bw / 2, y = this.y0 + bh / 2;
      ctx.globalAlpha = k; ctx.fillStyle = 'rgba(255,255,255,0.94)'; roundRect(ctx, x - 310, y - 120, 620, 240, 40); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = won ? '#1f8a5b' : '#4a6b80'; ctx.font = `900 60px ${FONT}`; ctx.fillText(won ? 'Reef rescued!' : 'Out of moves', x, y - 26);
      ctx.fillStyle = '#ffb91f'; ctx.font = `900 84px ${FONT}`; if (won) ctx.fillText('★'.repeat(this.earnedStars) + '☆'.repeat(3 - this.earnedStars), x, y + 74); else { ctx.fillStyle = '#4a6b80'; ctx.font = `800 36px ${FONT}`; ctx.fillText('The reef will wait for you.', x, y + 50); }
      ctx.globalAlpha = 1;
    }
  }

  /** Left side: moves, goals and the fish with its power. */
  drawSide(ctx, t) {
    const cx = this.fishPos.x, w = Math.min(330, this.x0 - 60), x = cx - w / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; roundRect(ctx, x, 190, w, 120 + this.goals.length * 66, 28); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = this.moves <= 4 ? '#d8593f' : '#123a52'; ctx.font = `900 60px ${FONT}`; ctx.fillText(String(this.moves), cx, 252);
    ctx.font = `800 26px ${FONT}`; ctx.fillStyle = '#4a6b80'; ctx.fillText(this.moves === 1 ? 'move left' : 'moves left', cx, 284);
    this.goals.forEach((g, i) => {
      const y = 340 + i * 66, done = g.have >= g.need;
      if (g.id === 'collect') drawTreasure(ctx, KINDS[g.kind], x + 60, y, 1.5, t);
      else if (g.id === 'turtle') drawPiece(ctx, 'turtle', x + 60, y, 66, t);
      else if (g.id === 'chest') drawLock(ctx, x + 60, y, 62);
      else if (g.id === 'ink') drawInk(ctx, x + 60, y, 62, t);
      else if (g.id === 'weed') drawWeed(ctx, x + 32, y - 28, 56, 1, t); else { drawIce(ctx, x + 60, y, 60); }
      ctx.textAlign = 'left'; ctx.font = `900 36px ${FONT}`; ctx.fillStyle = done ? '#2f9e5f' : '#123a52';
      ctx.fillText(done ? '✓ done' : `${g.have} / ${g.need}`, x + 112, y + 13);
    });
    const f = this.fishPos, k = this.charge / POWER_NEED, full = k >= 1;
    ctx.fillStyle = 'rgba(8,60,90,0.35)'; ctx.beginPath(); ctx.arc(f.x, f.y, 104, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(f.x, f.y, 104, 0, TAU); ctx.stroke();
    ctx.strokeStyle = full ? `rgba(255,${200 + Math.sin(t * 8) * 40},80,1)` : '#ffd23f'; ctx.beginPath(); ctx.arc(f.x, f.y, 104, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
    drawFishAt(ctx, this.hero, f.x, f.y - this.cheer * 16, 1.15 * (full ? 1 + Math.sin(t * 8) * 0.05 : 1), 1, t, { roll: -this.cheer * 0.5, tailSpeed: 9 + this.cheer * 10 });
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `900 28px ${FONT}`; ctx.fillText(full ? `Tap: ${this.power.name}` : this.power.name, f.x, f.y + 150);
  }

  drawMap(ctx, t) {
    const W = this.worldW, won = this.saved.filter(Boolean).length, from = this.page * PER_PAGE;
    const all = REEF_LEVELS.map((_, i) => i).slice(from, from + PER_PAGE);
    drawReefScene(ctx, W, this.page * 4, all.filter((i) => this.saved[i]).length / all.length, t);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.min(54, W * 0.036)}px ${FONT}`; ctx.fillText(`Reef Rescue: ${won} of ${REEF_LEVELS.length} patches`, W / 2, 225);
    for (const d of [-1, 1]) if (this.hasPage(d)) {
      const a = this.arrowPos(d);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(a.x, a.y, 46, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1f7fa8'; ctx.beginPath(); ctx.moveTo(a.x + d * 22, a.y); ctx.lineTo(a.x - d * 12, a.y - 22); ctx.lineTo(a.x - d * 12, a.y + 22); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.setLineDash([2, 28]); ctx.beginPath();
    for (const i of all) { const p = this.nodePos(i); i > from ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.setLineDash([]);
    for (const i of all) {
      const p = this.nodePos(i), s = this.saved[i], open = reefOpen(this.saved, i), next = open && !s;
      drawPatch(ctx, p.x, p.y - 34, Math.floor(i / 5), s ? 1 : 0, i, t);
      ctx.fillStyle = s ? '#ff8a5c' : open ? '#ffffff' : '#8fa6b5'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(p.x, p.y, 46 + (next ? Math.sin(t * 5) * 5 : 0), 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = s ? '#ffffff' : open ? '#123a52' : '#dbe5ec'; ctx.font = `900 42px ${FONT}`; ctx.fillText(String(i + 1), p.x, p.y + 15);
      ctx.font = `900 34px ${FONT}`; ctx.fillStyle = '#ffd23f'; if (s) ctx.fillText('★'.repeat(s), p.x, p.y + 86);
    }
    const next = this.saved.findIndex((s) => !s), here = next < 0 ? REEF_LEVELS.length - 1 : next;
    if (Math.floor(here / PER_PAGE) === this.page) { const at = this.nodePos(here); drawFishAt(ctx, this.hero, at.x, at.y - 100 + Math.sin(t * 3) * 8, 0.9, 1, t); }
  }
}

/** Rounded rectangle path (Safari-safe: no ctx.roundRect). */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
