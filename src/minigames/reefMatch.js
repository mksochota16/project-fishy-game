/**
 * Reef match: a little match-3 puzzle. Swap two neighbouring treasures
 * (drag, or tap one then the other) to line up three or more of a kind.
 * Matches clear, the rest fall down and new ones drop in; chains score
 * extra. Your chosen fish watches from the side and cheers you on.
 */
import { Minigame } from './base.js';
import { rand, randInt } from '../core/rng.js';
import { damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { drawFishAt, drawPopText, drawSceneWater } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';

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

export class ReefMatch extends Minigame {
  static id = 'reef';
  static title = 'Reef match';
  static blurb = 'A relaxing puzzle: line up three treasures of a kind.';
  static howTo = 'Swap two neighbouring treasures by dragging one onto the other (or tap one, then the other). Line up three or more of the same kind to clear them. New ones fall in, and chains score extra!';
  static duration = 60;
  static unlockLevel = 1;
  static solo = true;
  static scene = true;

  begin() {
    this.fish = this.takeFish();
    this.grid = newBoard();
    this.offY = new Array(this.grid.length).fill(0);   // falling animation, in cells
    this.x0 = this.worldW / 2 - (COLS * CELL) / 2 + 150;
    this.y0 = WORLD_H / 2 - (ROWS * CELL) / 2 + 40;
    this.sel = -1;
    this.drag = null;
    this.busy = 0;         // seconds until the board settles
    this.chain = 0;
    this.pops = [];
    this.sparks = [];
    this.cheer = 0;
    this.hint = 'Make lines of three!';
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [30, 70, 120]; }

  cellAt(w) {
    const c = Math.floor((w.x - this.x0) / CELL), r = Math.floor((w.y - this.y0) / CELL);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1;
  }

  down(w) {
    if (this.busy > 0) return;
    const i = this.cellAt(w);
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
    const ca = a % COLS, cb = b % COLS;
    return (Math.abs(a - b) === 1 && Math.floor(a / COLS) === Math.floor(b / COLS)) || (Math.abs(a - b) === COLS && ca === cb);
  }

  trySwap(a, b) {
    const g = this.grid;
    [g[a], g[b]] = [g[b], g[a]];
    if (!findMatches(g).size) {
      [g[a], g[b]] = [g[b], g[a]];
      this.pops.push({ ...this.center(a), text: 'No match', t: 0.8, color: '#ffd0d0' });
      this.game.events.emit('minigame:miss');
      return;
    }
    this.chain = 0;
    this.resolve();
  }

  center(i) { return { x: this.x0 + (i % COLS) * CELL + CELL / 2, y: this.y0 + Math.floor(i / COLS) * CELL + CELL / 2 }; }

  /** Clear matches, score them, drop the rest; cascades continue in update(). */
  resolve() {
    const m = findMatches(this.grid);
    if (!m.size) {
      this.chain = 0;
      if (!hasMove(this.grid)) {
        this.grid = newBoard();
        this.offY.fill(-ROWS);
        this.pops.push({ x: this.x0 + (COLS * CELL) / 2, y: this.y0 - 30, text: 'Shuffle!', t: 1.2 });
      }
      return;
    }
    this.chain++;
    const pts = m.size * this.chain;
    this.score += pts;
    let sx = 0, sy = 0;
    for (const i of m) {
      const p = this.center(i);
      sx += p.x; sy += p.y;
      for (let k = 0; k < 4; k++) this.sparks.push({ x: p.x, y: p.y, vx: rand(-160, 160), vy: rand(-220, 60), t: 0.6 });
      this.grid[i] = -1;
    }
    this.pops.push({ x: sx / m.size, y: sy / m.size, text: this.chain > 1 ? `+${pts} chain ×${this.chain}` : `+${pts}`, t: 1 });
    this.game.events.emit('minigame:point');
    this.game.events.emit('reef:matched', m.size, this.chain);
    this.cheer = 1;
    const fell = collapse(this.grid);
    for (let i = 0; i < fell.length; i++) this.offY[i] = -fell[i];
    this.busy = 0.45;
  }

  update(dt) {
    if (!this.grid) return;
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt;
      if (s.t <= 0) this.sparks.splice(i, 1);
    }
    for (let i = 0; i < this.offY.length; i++) this.offY[i] = damp(this.offY[i], 0, 12, dt);
    this.cheer = Math.max(0, this.cheer - dt * 1.5);
    if (this.busy > 0) {
      this.busy -= dt;
      if (this.busy <= 0) this.resolve(); // cascade
    }
  }

  finish() {
    const st = this.state;
    st.stats.reefs = (st.stats.reefs || 0) + 1;
  }

  draw(ctx, t) {
    if (!this.grid) return;
    const W = this.worldW, H = WORLD_H;
    drawSceneWater(ctx, W, H, '#7fe0f0', '#2a9fc0');
    // coral frame around the board
    const bw = COLS * CELL, bh = ROWS * CELL;
    ctx.fillStyle = '#ffb38a';
    roundRect(ctx, this.x0 - 26, this.y0 - 26, bw + 52, bh + 52, 34);
    ctx.fill();
    ctx.fillStyle = '#ffe8d4';
    roundRect(ctx, this.x0 - 12, this.y0 - 12, bw + 24, bh + 24, 24);
    ctx.fill();
    for (let i = 0; i < this.grid.length; i++) {
      const c = i % COLS, r = Math.floor(i / COLS);
      ctx.fillStyle = (c + r) % 2 ? 'rgba(80,190,220,0.18)' : 'rgba(80,190,220,0.30)';
      ctx.fillRect(this.x0 + c * CELL, this.y0 + r * CELL, CELL, CELL);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(this.x0, this.y0, bw, bh); ctx.clip();
    for (let i = 0; i < this.grid.length; i++) {
      const v = this.grid[i];
      if (v < 0) continue;
      const p = this.center(i);
      const y = p.y + this.offY[i] * CELL;
      const selected = i === this.sel;
      if (selected) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(p.x, y, CELL * 0.44, 0, TAU); ctx.stroke();
      }
      drawTreasure(ctx, KINDS[v], p.x, y + (selected ? Math.sin(t * 8) * 3 : 0), 2.2, t);
    }
    ctx.restore();
    for (const s of this.sparks) {
      ctx.fillStyle = `rgba(255,246,190,${Math.min(1, s.t * 2)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, TAU); ctx.fill();
    }
    // the fish cheers from the side
    if (this.fish) {
      const fx = this.x0 - 230, fy = H / 2 + 40 - this.cheer * 60 + Math.sin(t * 2) * 8;
      drawFishAt(ctx, this.fish, fx, fy, 1.6, 1, t, { roll: -this.cheer * 0.6, tailSpeed: 9 + this.cheer * 10 });
      if (this.cheer > 0.3) drawPopText(ctx, fx, fy - 110, this.chain > 1 ? 'Wow!' : 'Yay!', this.cheer, '#ffe680');
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 40, p.text, Math.min(1, p.t * 2), p.color);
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
