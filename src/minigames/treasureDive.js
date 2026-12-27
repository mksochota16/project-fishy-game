/**
 * Treasure dive: a full-screen trench. Drag to swim down, pick up treasures
 * (deeper ones are worth more) and bring them back to the surface to bank
 * them before the air runs out. Carried treasure slows the fish. Anglerfish
 * and morays lurk below; a bump drops half of what you carry. If the air
 * runs out the fish floats up and loses its haul. Stamina sets the air,
 * speed the swimming.
 */
import { Minigame } from './base.js';
import { rand, chance } from '../core/rng.js';
import { clamp, damp, TAU, mixHex } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { fishStats, statLerp } from '../data/stats.js';
import { drawFishAt, drawPopText, drawSceneWater } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';

const DEPTH = 3200;          // trench floor (world units below the surface)
const SURFACE = 80;          // above this you are breathing and bank treasure
const VALUES = { shell: 5, glowstone: 10, gem: 20, goldNugget: 40 };
const MAX_CARRY = 6;

export class TreasureDive extends Minigame {
  static id = 'dive';
  static title = 'Treasure dive';
  static blurb = 'Dive into a dark trench for treasure. Mind your air!';
  static howTo = 'Drag to swim. Pick up treasures (deeper ones are worth more) and bring them back up to the surface to bank them. Watch the air bar: if it runs out, your fish floats up and drops what it carries. Anglerfish and morays knock treasure loose.';
  static statHint = 'Stamina gives more air; speed swims faster.';
  static duration = 75;
  static unlockLevel = 22;
  static solo = true;
  static scene = true;

  begin() {
    this.fish = this.takeFish();
    this.stats = this.fish ? fishStats(this.fish) : { speed: 50, agility: 50, stamina: 50 };
    const W = this.worldW;
    this.airMax = statLerp(this.stats.stamina, 14, 30);
    this.air = this.airMax;
    this.vmax = statLerp(this.stats.speed, 260, 430);
    this.x = W / 2;
    this.y = SURFACE - 30;
    this.vx = 0; this.vy = 0;
    this.target = null;
    this.camY = -200;
    this.carry = [];
    this.banked = 0;
    this.inv = 0;
    this.rescue = false;
    this.face = 1;
    this.pops = [];
    // trench walls: a wobbly inset per 100 units of depth
    this.walls = Array.from({ length: DEPTH / 100 + 12 }, (_, i) => ({ l: 40 + rand(0, 90) + Math.min(160, i * 4), r: 40 + rand(0, 90) + Math.min(160, i * 4) }));
    this.items = [];
    for (let y = 260; y < DEPTH - 40; y += rand(70, 120)) {
      const d = y / DEPTH;
      const kind = d > 0.75 && chance(0.4) ? 'goldNugget' : d > 0.45 && chance(0.5) ? 'gem' : d > 0.2 && chance(0.6) ? 'glowstone' : 'shell';
      const [l, r] = this.wallAt(y);
      this.items.push({ kind, x: rand(l + 40, W - r - 40), y, ph: rand(0, TAU) });
    }
    this.anglers = [];
    for (let y = 900; y < DEPTH; y += rand(380, 560)) this.anglers.push({ y, x: rand(200, W - 200), vx: (chance(0.5) ? 1 : -1) * rand(60, 110), ph: rand(0, TAU) });
    this.morays = [];
    for (let y = 1500; y < DEPTH; y += rand(420, 600)) this.morays.push({ y, side: chance(0.5) ? -1 : 1, out: 0, timer: rand(1, 3) });
    this.hint = this.fish ? `${this.fish.name} is diving` : '';
  }

  wallAt(y) {
    const i = clamp(y / 100, 0, this.walls.length - 1.001);
    const a = this.walls[Math.floor(i)], b = this.walls[Math.ceil(i)], k = i - Math.floor(i);
    return [a.l + (b.l - a.l) * k, a.r + (b.r - a.r) * k];
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [50, 130, 230]; }

  /** Screen point → world point (the scene scrolls vertically). */
  toWorld(w) { return { x: w.x, y: w.y + this.camY }; }
  down(w) { this.target = this.toWorld(w); this.touch = w; }
  move(w) { if (this.target) { this.touch = w; } }
  up() { this.target = null; this.touch = null; }

  update(dt, t) {
    if (!this.fish || !this.game.fishById(this.fish.id)) { this.finished = true; return; }
    if (dt <= 0) return;
    const W = this.worldW;
    if (this.touch) this.target = this.toWorld(this.touch);
    const slow = 1 - this.carry.length * 0.07;
    const vmax = this.vmax * slow;
    let tx = 0, ty = 0;
    if (this.rescue) { ty = -vmax * 1.3; }
    else if (this.target) {
      const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy);
      if (d > 8) { tx = (dx / d) * vmax * Math.min(1, d / 120); ty = (dy / d) * vmax * Math.min(1, d / 120); }
    } else ty = -25; // drift up gently
    this.vx = damp(this.vx, tx, 5, dt);
    this.vy = damp(this.vy, ty, 5, dt);
    this.x += this.vx * dt;
    this.y = clamp(this.y + this.vy * dt, SURFACE - 60, DEPTH - 30);
    const [l, r] = this.wallAt(this.y);
    this.x = clamp(this.x, l + 30, W - r - 30);
    if (Math.abs(this.vx) > 10) this.face = Math.sign(this.vx);
    this.inv = Math.max(0, this.inv - dt);

    // air and banking
    if (this.y < SURFACE) {
      this.air = Math.min(this.airMax, this.air + dt * 12);
      this.rescue = false;
      if (this.carry.length) {
        const v = this.carry.reduce((a, k) => a + VALUES[k], 0);
        this.banked += v;
        this.score = this.banked;
        this.pops.push({ x: this.x, y: this.y - 40, text: `Banked +${v}`, t: 1.3 });
        this.carry = [];
        this.game.events.emit('minigame:point');
      }
    } else {
      this.air -= dt;
      if (this.air <= 0 && !this.rescue) {
        this.air = 0;
        this.rescue = true;
        if (this.carry.length) this.pops.push({ x: this.x, y: this.y - 40, text: 'Out of air!', t: 1.3, color: '#ffb3b3' });
        this.carry = [];
        this.game.events.emit('minigame:miss');
      }
    }

    // pick up treasure
    if (!this.rescue && this.carry.length < MAX_CARRY) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (Math.hypot(it.x - this.x, it.y - this.y) < 60) {
          this.items.splice(i, 1);
          this.carry.push(it.kind);
          this.pops.push({ x: it.x, y: it.y - 24, text: `+${VALUES[it.kind]}`, t: 0.9 });
          this.game.events.emit('minigame:point');
          if (this.carry.length >= MAX_CARRY) this.pops.push({ x: this.x, y: this.y - 60, text: 'Full! Swim up', t: 1.3 });
          break;
        }
      }
    }

    // hazards
    for (const a of this.anglers) {
      a.x += a.vx * dt;
      const [al, ar] = this.wallAt(a.y);
      if (a.x < al + 60 || a.x > W - ar - 60) { a.vx = -a.vx; a.x = clamp(a.x, al + 60, W - ar - 60); }
      if (Math.hypot(a.x - this.x, a.y + Math.sin(t + a.ph) * 30 - this.y) < 56) this.bump();
    }
    for (const m of this.morays) {
      m.timer -= dt;
      if (m.timer <= 0) { m.lunge = !m.lunge; m.timer = m.lunge ? 1.2 : rand(1.5, 3); }
      m.out = damp(m.out, m.lunge ? 1 : 0, 6, dt);
      const [ml, mr] = this.wallAt(m.y);
      const hx = m.side < 0 ? ml + m.out * 170 : W - mr - m.out * 170;
      if (m.out > 0.4 && Math.hypot(hx - this.x, m.y - this.y) < 50) this.bump();
    }

    this.camY = damp(this.camY, clamp(this.y - WORLD_H * 0.42, -200, DEPTH - WORLD_H + 60), 6, dt);
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
  }

  bump() {
    if (this.inv > 0 || this.rescue) return;
    this.inv = 1.5;
    const lost = Math.ceil(this.carry.length / 2);
    this.carry.splice(this.carry.length - lost, lost);
    this.pops.push({ x: this.x, y: this.y - 40, text: lost ? `Dropped ${lost}!` : 'Eek!', t: 1.1, color: '#ffb3b3' });
    this.game.events.emit('minigame:miss');
  }

  /** Banked value plus a small bonus for what is still on the way up, for the end screen. */
  finish() { this.score = this.banked; }

  draw(ctx, t) {
    if (!this.walls) return;
    const W = this.worldW;
    const k = clamp(this.camY / DEPTH, 0, 1);
    drawSceneWater(ctx, W, WORLD_H, mixHex('#4fd0e8', '#0b2d4a', k), mixHex('#1a8fb5', '#03101f', Math.min(1, k + 0.2)));
    ctx.save();
    ctx.translate(0, -this.camY);
    // surface glitter and sky
    if (this.camY < 200) {
      ctx.fillStyle = '#bff3ff';
      ctx.fillRect(-2, -400, W + 4, 400);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 18; i++) { const x = (i * 97 + t * 30) % (W + 40) - 20; ctx.fillRect(x, -4 + Math.sin(t * 2 + i) * 3, 26, 4); }
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, SURFACE); ctx.lineTo(W, SURFACE); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '900 16px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('Bank treasure here', W - 24, SURFACE - 10);
    }
    // trench walls
    const y0 = Math.max(0, Math.floor(this.camY / 100) - 1), y1 = Math.min(this.walls.length - 1, y0 + 12);
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#20384a';
      ctx.beginPath();
      ctx.moveTo(side < 0 ? -10 : W + 10, y0 * 100);
      for (let i = y0; i <= y1; i++) { const w = side < 0 ? this.walls[i].l : this.walls[i].r; ctx.lineTo(side < 0 ? w : W - w, i * 100); }
      ctx.lineTo(side < 0 ? -10 : W + 10, y1 * 100);
      ctx.fill();
    }
    ctx.fillStyle = '#1a2c3a';
    ctx.fillRect(-10, DEPTH, W + 20, 400);
    for (const it of this.items) {
      if (it.y < this.camY - 60 || it.y > this.camY + WORLD_H + 60) continue;
      drawTreasure(ctx, it.kind, it.x, it.y + Math.sin(t * 2 + it.ph) * 3, 1.6, t);
    }
    for (const m of this.morays) {
      if (m.y < this.camY - 100 || m.y > this.camY + WORLD_H + 100) continue;
      const [ml, mr] = this.wallAt(m.y);
      const hx = m.side < 0 ? ml - 60 + m.out * 170 : W - mr + 60 - m.out * 170;
      ctx.fillStyle = '#0d1a24';
      ctx.beginPath(); ctx.ellipse(m.side < 0 ? ml : W - mr, m.y, 34, 28, 0, 0, TAU); ctx.fill();
      drawFishAt(ctx, 'speckled_moray', hx, m.y, 1.1, -m.side, t);
    }
    for (const a of this.anglers) {
      if (a.y < this.camY - 100 || a.y > this.camY + WORLD_H + 100) continue;
      drawFishAt(ctx, 'lantern_angler', a.x, a.y + Math.sin(t + a.ph) * 30, 1.1, Math.sign(a.vx), t);
    }
    // the player's fish, with its carried haul trailing behind
    if (this.fish) {
      this.carry.forEach((kind, i) => drawTreasure(ctx, kind, this.x - this.face * (60 + i * 28), this.y + 24 + Math.sin(t * 5 + i) * 3, 0.9, t));
      const blink = this.inv > 0 && Math.floor(t * 12) % 2 === 0;
      drawFishAt(ctx, this.fish, this.x, this.y, 1.2, this.face, t, { roll: clamp(this.vy / 900, -0.5, 0.5) * this.face, alpha: blink ? 0.35 : 1, tailSpeed: 12 });
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
    ctx.restore();
    // darkness grows with depth; the fish carries a little light
    const dark = clamp((this.y - 600) / 2000, 0, 0.85);
    if (dark > 0) {
      const sx = this.x, sy = this.y - this.camY;
      const g = ctx.createRadialGradient(sx, sy, 60, sx, sy, 380);
      g.addColorStop(0, 'rgba(2,10,24,0)');
      g.addColorStop(1, `rgba(2,10,24,${dark})`);
      ctx.fillStyle = g;
      ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    }
    // air bar and haul (below the top bar)
    const bw = 330, bx = 50, by = 250;
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(bx, by - 14, bw, 26);
    ctx.fillStyle = this.air / this.airMax < 0.3 ? '#ff6b6b' : '#7fe0ff';
    ctx.fillRect(bx, by - 14, bw * (this.air / this.airMax), 26);
    ctx.fillStyle = '#fff';
    ctx.font = '900 30px ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Air', bx, by - 24);
    ctx.fillText(`Carrying ${this.carry.length}/${MAX_CARRY}`, bx, by + 50);
    ctx.fillText(`Depth ${Math.max(0, Math.round(this.y / 40))} m`, bx, by + 88);
  }
}
