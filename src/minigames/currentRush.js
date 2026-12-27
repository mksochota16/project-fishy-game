/**
 * Current rush: a full-screen side-scroller. The current carries the fish
 * through a reef; drag up and down to dodge rocks, jellyfish and nets and to
 * grab coins and pearls. The current speeds up over time. Speed sets how fast
 * the fish moves up and down, agility how quickly it reacts, stamina how many
 * bumps it can take.
 */
import { Minigame } from './base.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { fishStats, statLerp } from '../data/stats.js';
import { heartsFor } from './sharkEscape.js';
import { drawRock, drawNet, drawFishAt, drawPopText, drawHearts, drawSceneWater } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';

const TOP = 150, FLOOR = WORLD_H - 90;

export class CurrentRush extends Minigame {
  static id = 'rush';
  static title = 'Current rush';
  static blurb = 'Ride a fast reef current. Dodge rocks, jellies and nets!';
  static howTo = 'The current carries your fish along. Drag up and down to steer around rocks, jellyfish and nets, and grab coins and pearls on the way. The current gets faster the further you go.';
  static statHint = 'Speed and agility steer; stamina gives extra hearts.';
  static duration = 60;
  static unlockLevel = 18;
  static solo = true;
  static scene = true;

  begin() {
    this.fish = this.takeFish();
    this.stats = this.fish ? fishStats(this.fish) : { speed: 50, agility: 50, stamina: 50 };
    this.hearts = this.maxHearts = heartsFor(this.stats.stamina);
    this.vmax = statLerp(this.stats.speed, 380, 720);
    this.turn = statLerp(this.stats.agility, 3, 10);
    this.y = (TOP + FLOOR) / 2;
    this.vy = 0;
    this.targetY = this.y;
    this.dist = 0;
    this.picks = 0;
    this.inv = 0;
    this.obstacles = [];
    this.items = [];
    this.pops = [];
    this.spawnO = 1.2;
    this.spawnI = 0.6;
    this.streaks = Array.from({ length: 22 }, () => ({ x: rand(0, 2000), y: rand(TOP, FLOOR), l: rand(40, 120), s: rand(0.8, 1.4) }));
    this.hills = Array.from({ length: 8 }, (_, i) => ({ x: i * 320, h: rand(80, 190), c: chance(0.5) }));
    this.hint = this.fish ? `${this.fish.name} rides the current` : '';
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [90, 180, 280]; }

  get speed() { return 330 + Math.min(1, this.time / 55) * 330; }
  get fx() { return this.worldW * 0.24; }

  down(w) { this.targetY = w.y; }
  move(w) { this.targetY = w.y; }

  update(dt, t) {
    if (!this.fish || !this.game.fishById(this.fish.id)) { this.finished = true; return; }
    if (dt <= 0) return;
    const W = this.worldW;
    const v = this.speed;
    this.dist += v * dt;
    // steer: velocity towards the finger, limited by speed, smoothed by agility
    const want = clamp((clamp(this.targetY, TOP, FLOOR) - this.y) * 6, -this.vmax, this.vmax);
    this.vy = damp(this.vy, want, this.turn, dt);
    this.y = clamp(this.y + this.vy * dt, TOP, FLOOR);
    this.inv = Math.max(0, this.inv - dt);

    const ramp = Math.min(1, this.time / 55);
    this.spawnO -= dt;
    if (this.spawnO <= 0) {
      this.spawnO = rand(0.9, 1.5) * (1 - ramp * 0.35);
      const kind = pick(['rock', 'rock', 'jelly', this.time > 12 ? 'net' : 'jelly']);
      const o = { kind, x: W + 120, ph: rand(0, TAU), seed: rand(1, 9) };
      if (kind === 'rock') { o.r = rand(50, 85); o.y = chance(0.5) ? FLOOR + 20 - o.r * 0.3 : rand(TOP + 60, FLOOR - 60); }
      if (kind === 'jelly') { o.y0 = rand(TOP + 40, FLOOR - 40); o.y = o.y0; }
      if (kind === 'net') { o.h = rand(220, 340); o.y = TOP - 60 + o.h / 2; o.w = 90; }
      this.obstacles.push(o);
    }
    this.spawnI -= dt;
    if (this.spawnI <= 0) {
      this.spawnI = rand(0.5, 0.9);
      const y0 = rand(TOP + 30, FLOOR - 30);
      const n = chance(0.25) ? 1 : 4;
      for (let i = 0; i < n; i++) this.items.push({ kind: n === 1 ? 'pearl' : 'coin', x: W + 60 + i * 60, y: y0 + Math.sin(i) * 20 });
    }
    const fx = this.fx, fy = this.y;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= v * dt;
      if (o.kind === 'jelly') o.y = o.y0 + Math.sin(t * 2 + o.ph) * 60;
      if (o.x < -200) { this.obstacles.splice(i, 1); continue; }
      let hit = false;
      if (o.kind === 'rock') hit = Math.hypot(o.x - fx, (o.y - fy) / 0.85) < o.r * 0.85 + 22;
      if (o.kind === 'jelly') hit = Math.hypot(o.x - fx, o.y - fy) < 50;
      if (o.kind === 'net') hit = Math.abs(o.x - fx) < o.w / 2 + 18 && fy < o.y + o.h / 2 && fy > o.y - o.h / 2;
      if (hit) this.hit();
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.x -= v * dt;
      if (it.x < -40) { this.items.splice(i, 1); continue; }
      if (Math.hypot(it.x - fx, it.y - fy) < 56) {
        this.items.splice(i, 1);
        const pts = it.kind === 'pearl' ? 5 : 1;
        this.picks += pts;
        this.pops.push({ x: it.x, y: it.y - 20, text: `+${pts}`, t: 0.9 });
        this.game.events.emit('minigame:point');
      }
    }
    for (const s of this.streaks) { s.x -= v * s.s * dt; if (s.x < -150) { s.x = W + rand(0, 300); s.y = rand(TOP, FLOOR); } }
    for (const h of this.hills) { h.x -= v * 0.3 * dt; if (h.x < -320) h.x += 320 * this.hills.length; }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; this.pops[i].x -= v * 0.5 * dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    this.score = Math.floor(this.dist / 150) + this.picks;
  }

  hit() {
    if (this.inv > 0) return;
    this.hearts--;
    this.inv = 1.4;
    this.game.events.emit('minigame:miss');
    this.pops.push({ x: this.fx, y: this.y - 50, text: 'Bonk!', t: 1, color: '#ffb3b3' });
    if (this.hearts <= 0) this.finished = true;
  }

  draw(ctx, t) {
    if (!this.obstacles) return;
    const W = this.worldW;
    drawSceneWater(ctx, W, WORLD_H, '#3cc3dd', '#127fa8');
    // distant reef hills (parallax)
    for (const h of this.hills) {
      ctx.fillStyle = h.c ? 'rgba(20,90,120,0.35)' : 'rgba(30,110,130,0.3)';
      ctx.beginPath(); ctx.moveTo(h.x - 40, FLOOR + 90); ctx.quadraticCurveTo(h.x + 140, FLOOR + 90 - h.h * 2, h.x + 340, FLOOR + 90); ctx.fill();
    }
    // current streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of this.streaks) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.l, s.y); ctx.stroke(); }
    // sand
    ctx.fillStyle = '#e8cf95';
    ctx.fillRect(-2, FLOOR + 40, W + 4, WORLD_H);
    ctx.fillStyle = '#d9bc7d';
    for (let i = 0; i < 12; i++) { const x = ((i * 173 - this.dist * 1.0) % (W + 200) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.ellipse(x, FLOOR + 60, 26, 6, 0, 0, TAU); ctx.fill(); }
    for (const it of this.items) drawTreasure(ctx, it.kind === 'pearl' ? 'pearl' : 'coin', it.x, it.y + Math.sin(t * 4 + it.x * 0.01) * 4, 1.4, t);
    for (const o of this.obstacles) {
      if (o.kind === 'rock') drawRock(ctx, o.x, o.y, o.r, o.seed);
      if (o.kind === 'jelly') drawFishAt(ctx, 'jelly_bell', o.x, o.y, 0.9, 1, t + o.ph);
      if (o.kind === 'net') drawNet(ctx, o.x, o.y, o.w, o.h, t);
    }
    if (this.fish) {
      const blink = this.inv > 0 && Math.floor(t * 12) % 2 === 0;
      drawFishAt(ctx, this.fish, this.fx, this.y, 1.2, 1, t, { roll: clamp(this.vy / 900, -0.45, 0.45), alpha: blink ? 0.35 : 1, tailSpeed: 14 });
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
    drawHearts(ctx, 50, 215, this.hearts, this.maxHearts);
  }
}
