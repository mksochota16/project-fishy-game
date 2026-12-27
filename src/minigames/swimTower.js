/**
 * Swim tower: a full-screen climber. The fish bounces off kelp leaves,
 * sponges (extra high), crumbling sand ledges (once only), drifting jellies
 * and bubbles (one push, then pop). Hold the left or right half of the
 * screen to steer; the sides wrap around. The water gets brighter as you
 * climb towards the surface. Falling off the bottom ends the run.
 * Speed sets bounce height; agility sets steering.
 */
import { Minigame } from './base.js';
import { rand, chance } from '../core/rng.js';
import { clamp, damp, mixHex, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { fishStats, statLerp } from '../data/stats.js';
import { drawPlatform, drawFishAt, drawPopText, drawSceneWater } from '../render/minigameArt.js';

export const PX_PER_M = 40;
const GRAVITY = 980;

export class SwimTower extends Minigame {
  static id = 'tower';
  static title = 'Swim tower';
  static blurb = 'Bounce from leaf to sponge up towards the surface. How high can you go?';
  static howTo = 'Your fish bounces up on its own. Hold the left or right side of the screen to steer; swimming off one side brings you back on the other. Sponges bounce extra high, sand ledges crumble after one bounce. Don\'t fall off the bottom!';
  static statHint = 'Speed bounces higher; agility steers better.';
  static duration = 0;
  static unlockLevel = 12;
  static solo = true;
  static scene = true;
  static formatScore(v) { return `${v} m`; }

  begin() {
    this.fish = this.takeFish();
    this.stats = this.fish ? fishStats(this.fish) : { speed: 50, agility: 50, stamina: 50 };
    const W = this.worldW;
    this.jump = statLerp(this.stats.speed, 760, 900);
    this.maxVx = statLerp(this.stats.agility, 250, 430);
    this.turn = statLerp(this.stats.agility, 3, 10);
    this.px = W / 2;
    this.py = -40;
    this.vx = 0;
    this.vy = -this.jump;
    this.camY = -WORLD_H + 120;
    this.best = 0;
    this.dir = 0;
    this.pops = [];
    this.platforms = [{ kind: 'floor', x: W / 2, y: 0, w: W * 2 }];
    this.topY = 0;
    this.nextMark = 10;
    this.motes = Array.from({ length: 26 }, () => ({ x: rand(0, W), y: rand(0, WORLD_H), r: rand(2, 6), s: rand(0.2, 0.6) }));
    this.fill();
    this.hint = this.fish ? `${this.fish.name} is climbing` : '';
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [20, 45, 80]; }

  /** Add platforms up to just above the camera. Gaps and tricky kinds grow with height. */
  fill() {
    const W = this.worldW;
    while (this.topY > this.camY - 300) {
      const h = -this.topY / PX_PER_M; // metres
      const k = Math.min(1, h / 150);
      const gap = rand(95, 150) + k * 80;
      this.topY -= gap;
      const extra = Math.random() < 0.55 - k * 0.3 && W > 1200;
      const r = Math.random();
      const kind = r < 0.1 + k * 0.05 ? 'sponge'
        : r < 0.25 + k * 0.2 ? 'ledge'
        : r < 0.35 + k * 0.25 ? 'jelly'
        : r < 0.42 + k * 0.25 ? 'bubble' : 'leaf';
      const w = kind === 'bubble' ? 70 : kind === 'sponge' ? 110 : rand(170, 230) - k * 50;
      // keep platforms within reach of the last one (the sides wrap, so measure both ways)
      const lastX = this.lastX ?? W / 2;
      const reach = Math.min(W * 0.45, 520);
      const x = ((lastX + rand(-reach, reach)) % W + W) % W;
      const p = { kind, x: clamp(x, 80, W - 80), y: this.topY, w };
      this.lastX = p.x;
      if (kind === 'jelly') { p.vx = (chance(0.5) ? 1 : -1) * rand(50, 90 + k * 60); }
      this.platforms.push(p);
      if (extra) this.platforms.push({ kind: 'leaf', x: clamp(((p.x + W / 2) % W), 80, W - 80), y: this.topY + rand(-30, 30), w: rand(160, 210) });
    }
    // forget platforms far below
    const bottom = this.camY + WORLD_H + 200;
    this.platforms = this.platforms.filter((p) => p.y < bottom && !p.gone);
  }

  down(w) { this.dir = w.x < this.worldW / 2 ? -1 : 1; }
  move(w) { if (this.dir) this.dir = w.x < this.worldW / 2 ? -1 : 1; }
  up() { this.dir = 0; }

  update(dt, t) {
    if (!this.fish || !this.game.fishById(this.fish.id)) { this.finished = true; return; }
    if (dt <= 0) return;
    const W = this.worldW;
    this.vx = damp(this.vx, this.dir * this.maxVx, this.turn, dt);
    this.px += this.vx * dt;
    if (this.px < -30) this.px += W + 60;
    if (this.px > W + 30) this.px -= W + 60;
    const prevY = this.py;
    this.vy += GRAVITY * dt;
    this.py += this.vy * dt;

    for (const p of this.platforms) {
      if (p.kind === 'jelly') {
        p.x += p.vx * dt;
        if (p.x < 60 || p.x > W - 60) { p.vx = -p.vx; p.x = clamp(p.x, 60, W - 60); }
      }
      if (p.squash) p.squash = Math.max(0, p.squash - dt * 4);
      if (p.crumbling) { p.crumble = Math.min(1, (p.crumble || 0) + dt * 2.5); if (p.crumble >= 1) p.gone = true; }
      // bounce when falling through the top of a platform
      if (this.vy > 0 && !p.crumbling && prevY <= p.y && this.py >= p.y && Math.abs(this.px - p.x) < p.w / 2 + 26) {
        this.py = p.y;
        let v = this.jump;
        if (p.kind === 'sponge') { v *= 1.55; p.squash = 1; this.pops.push({ x: p.x, y: p.y - 40, text: 'Boing!', t: 1 }); }
        if (p.kind === 'ledge') p.crumbling = true;
        if (p.kind === 'bubble') { p.gone = true; v *= 1.2; }
        this.vy = -v;
        this.game.events.emit('minigame:point');
      }
    }

    // camera follows upward only
    this.camY = Math.min(this.camY, this.py - WORLD_H * 0.45);
    const m = Math.max(0, Math.floor(-this.py / PX_PER_M));
    if (m > this.best) this.best = m;
    this.score = this.best;
    if (this.best >= this.nextMark) {
      this.pops.push({ x: W / 2, y: this.camY + 160, text: `${this.nextMark} m!`, t: 1.4, screen: true });
      this.nextMark += 10;
    }
    this.fill();
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    if (this.py > this.camY + WORLD_H + 80) this.finished = true;
  }

  draw(ctx, t) {
    if (!this.platforms) return;
    const W = this.worldW;
    // the water brightens as the fish nears the surface
    const k = clamp(-this.camY / (150 * PX_PER_M), 0, 1);
    drawSceneWater(ctx, W, WORLD_H, mixHex('#1b6f93', '#9ff0ff', k), mixHex('#0b3550', '#3fb6d8', k));
    // sunbeams get stronger higher up
    ctx.save();
    ctx.globalAlpha = 0.08 + 0.12 * k;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 397 + 120) % W);
      ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 70, -10); ctx.lineTo(x - 140 + Math.sin(t * 0.3 + i) * 30, WORLD_H); ctx.lineTo(x - 230 + Math.sin(t * 0.3 + i) * 30, WORLD_H); ctx.fill();
    }
    ctx.restore();
    // drifting motes (slow parallax)
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const d of this.motes) {
      const y = ((d.y - this.camY * d.s) % WORLD_H + WORLD_H) % WORLD_H;
      ctx.beginPath(); ctx.arc(d.x, y, d.r, 0, TAU); ctx.fill();
    }
    ctx.save();
    ctx.translate(0, -this.camY);
    // height markers every 10 m along the left edge
    const topM = Math.ceil(-(this.camY) / PX_PER_M / 10) * 10;
    ctx.font = '900 18px ui-rounded, "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (let mm = Math.max(10, topM - 30); mm <= topM + 10; mm += 10) {
      const y = -mm * PX_PER_M;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(`${mm} m`, 14, y - 8);
    }
    for (const p of this.platforms) {
      if (p.kind === 'floor') {
        ctx.fillStyle = '#e8cf95';
        ctx.fillRect(-10, p.y, W + 20, 400);
        continue;
      }
      drawPlatform(ctx, p, t);
    }
    if (this.fish) {
      const roll = clamp(this.vy / 1400, -0.6, 0.6) * -1;
      drawFishAt(ctx, this.fish, this.px, this.py - 34, 1.25, this.vx >= 0 ? 1 : -1, t, { roll: roll * 0.6, tailSpeed: this.vy < 0 ? 16 : 8 });
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2));
    ctx.restore();
    // steering hints at the bottom corners
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '900 40px ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = this.dir === -1 ? 0.9 : 0.45;
    ctx.fillText('‹', 60, WORLD_H - 40);
    ctx.globalAlpha = this.dir === 1 ? 0.9 : 0.45;
    ctx.fillText('›', W - 60, WORLD_H - 40);
    ctx.globalAlpha = 1;
  }
}
