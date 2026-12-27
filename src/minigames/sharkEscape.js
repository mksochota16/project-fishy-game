/**
 * Shark escape: drag to steer one fish around the tank while a goofy shark
 * hunts it. The shark flashes a "!" before each dash. Bubbles give a speed
 * burst, coins add points, pufferfish get in the way, and from 25 s a
 * second shark joins. Speed and agility set how the fish moves; stamina
 * sets how many bumps it can take.
 */
import { Minigame } from './base.js';
import { rand, chance } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from '../sim/behaviour.js';
import { fishStats, statLerp } from '../data/stats.js';
import { drawShark, drawWarn, drawFishAt, drawPopText, drawHearts } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { SPECIES_BY_ID } from '../data/species.js';

const SHARK_SCALE = 1.7;  // tank fish are drawn at 2×, the shark must still look scary

export function heartsFor(stamina) { return stamina >= 70 ? 3 : stamina >= 35 ? 2 : 1; }

export class SharkEscape extends Minigame {
  static id = 'shark';
  static title = 'Shark escape';
  static blurb = 'A hungry shark is on the prowl. Dodge it as long as you can!';
  static howTo = 'Drag your finger and your fish follows. When the shark shows a red "!", it is about to dash: get out of the way! Grab bubbles for a speed burst and coins for points. Survive 60 seconds.';
  static statHint = 'Speed and agility help you dodge; stamina gives extra hearts.';
  static duration = 60;
  static unlockLevel = 8;
  static solo = true;

  begin() {
    this.fish = this.takeFish();
    const s = this.fish ? fishStats(this.fish) : { speed: 50, agility: 50, stamina: 50 };
    this.stats = s;
    this.hearts = this.maxHearts = heartsFor(s.stamina);
    this.inv = 0;
    this.boost = 0;
    this.coins = 0;
    this.target = null;
    this.aim = this.fish ? { x: this.fish.m.x, y: this.fish.m.y } : { x: 300, y: 400 };
    const W = this.worldW;
    const fx = this.aim.x;
    this.sharks = [this.makeShark(fx < W / 2 ? W + 160 : -160)];
    this.puffers = [];
    this.pickups = [];
    this.pops = [];
    this.spawnPick = 1.5;
    this.spawnPuff = 15;
    this.secondShark = false;
    this.survived = 0;
    this.hint = this.fish ? `${this.fish.name} · ${this.maxHearts} heart${this.maxHearts > 1 ? 's' : ''}` : '';
  }

  makeShark(x) {
    return { x, y: rand(SWIM_TOP + 120, SAND_Y - 160), vx: 0, vy: 0, face: x > 0 ? -1 : 1, state: 'cruise', timer: rand(2.2, 3.2), dir: { x: 1, y: 0 }, dizzy: 0 };
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [25, 45, 65]; }

  down(w) { this.target = w; }
  move(w) { if (this.target) this.target = w; }
  up() { this.target = null; }

  /** Where the shark's mouth is. */
  mouth(sh) { return { x: sh.x + sh.face * 78 * SHARK_SCALE, y: sh.y + 6 * SHARK_SCALE }; }

  update(dt, t) {
    const f = this.fish;
    if (!f || !this.game.fishById(f.id)) { this.finished = true; return; }
    const m = f.m;
    const W = this.worldW;
    // the aim point chases the finger; agile fish turn more sharply
    if (this.target) {
      const rate = statLerp(this.stats.agility, 3, 11);
      this.aim.x = damp(this.aim.x, this.target.x, rate, dt);
      this.aim.y = damp(this.aim.y, this.target.y, rate, dt);
    }
    this.aim.x = clamp(this.aim.x, 50, W - 50);
    this.aim.y = clamp(this.aim.y, SWIM_TOP + 20, SAND_Y - 40);
    // a target speed in world units per second, whatever the species' cruising pace
    const px = statLerp(this.stats.speed, 190, 340) * (this.boost > 0 ? 1.5 : 1);
    const own = (SPECIES_BY_ID[f.speciesId].speed || 50) * (m.personal || 1);
    this.steer(f, { x: this.aim.x, y: this.aim.y, speed: px / own });
    if (this.inv > 0) m.roll = Math.sin(t * 20) * 0.25; else if (!m.trick) m.roll = 0;
    if (dt <= 0) return;

    this.inv = Math.max(0, this.inv - dt);
    this.boost = Math.max(0, this.boost - dt);
    this.survived += dt;
    this.score = Math.floor(this.survived) + this.coins;
    const ramp = Math.min(1, this.time / 50);

    if (!this.secondShark && this.time > 25) {
      this.secondShark = true;
      this.sharks.push(this.makeShark(m.x < W / 2 ? W + 160 : -160));
      this.pops.push({ x: W / 2, y: 150, text: 'Another shark!', t: 1.6, color: '#ffb3b3' });
    }

    for (const sh of this.sharks) this.updateShark(sh, dt, t, m, ramp);

    // pufferfish drift across from 15 s
    this.spawnPuff -= dt;
    if (this.time > 15 && this.spawnPuff <= 0) {
      this.spawnPuff = rand(4, 7) * (1 - ramp * 0.4);
      const fromLeft = chance(0.5);
      this.puffers.push({ x: fromLeft ? -60 : W + 60, y: rand(SWIM_TOP + 80, SAND_Y - 90), vx: (fromLeft ? 1 : -1) * rand(70, 110), ph: rand(0, TAU) });
    }
    for (let i = this.puffers.length - 1; i >= 0; i--) {
      const p = this.puffers[i];
      p.x += p.vx * dt;
      p.y += Math.sin(t * 1.5 + p.ph) * 20 * dt;
      if (p.x < -100 || p.x > W + 100) { this.puffers.splice(i, 1); continue; }
      if (Math.hypot(p.x - m.x, p.y - m.y) < 40 + 10 * m.size) this.hit();
    }

    // pickups: coins and boost bubbles
    this.spawnPick -= dt;
    if (this.spawnPick <= 0) {
      this.spawnPick = rand(1.8, 3);
      this.pickups.push({ kind: chance(0.3) ? 'bubble' : 'coin', x: rand(80, W - 80), y: rand(SWIM_TOP + 60, SAND_Y - 70), life: 7, ph: rand(0, TAU) });
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) { this.pickups.splice(i, 1); continue; }
      if (Math.hypot(p.x - m.x, p.y - m.y) < 36 + 14 * m.size) {
        this.pickups.splice(i, 1);
        if (p.kind === 'coin') { this.coins += 3; this.pops.push({ x: p.x, y: p.y - 20, text: '+3', t: 1 }); }
        else { this.boost = 2.5; this.pops.push({ x: p.x, y: p.y - 20, text: 'Zoom!', t: 1, color: '#bfefff' }); }
        this.game.events.emit('minigame:point');
      }
    }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
  }

  updateShark(sh, dt, t, m, ramp) {
    sh.dizzy = Math.max(0, sh.dizzy - dt);
    sh.timer -= dt;
    const cruise = 95 + ramp * 70;
    if (sh.state === 'cruise') {
      // drift towards the fish
      const dx = m.x - sh.x, dy = m.y - sh.y, d = Math.hypot(dx, dy) || 1;
      sh.vx = damp(sh.vx, (dx / d) * cruise, 2, dt);
      sh.vy = damp(sh.vy, (dy / d) * cruise * 0.7, 2, dt);
      if (sh.timer <= 0 && d < 700) {
        // the dash line is set when the warning shows, so moving off it dodges
        sh.state = 'warn';
        sh.timer = 0.8 - ramp * 0.2;
        sh.dir = { x: dx / d, y: dy / d };
        if (Math.abs(sh.dir.x) > 0.2) sh.face = Math.sign(sh.dir.x);
      }
    } else if (sh.state === 'warn') {
      sh.vx = damp(sh.vx, 0, 6, dt);
      sh.vy = damp(sh.vy, 0, 6, dt);
      if (sh.timer <= 0) { sh.state = 'dash'; sh.timer = 0.75; }
    } else if (sh.state === 'dash') {
      const v = 640 + ramp * 160;
      sh.vx = sh.dir.x * v;
      sh.vy = sh.dir.y * v;
      if (sh.timer <= 0) { sh.state = 'rest'; sh.timer = rand(0.8, 1.3) - ramp * 0.3; }
    } else if (sh.state === 'rest') {
      sh.vx = damp(sh.vx, 0, 3, dt);
      sh.vy = damp(sh.vy, 0, 3, dt);
      if (sh.timer <= 0) { sh.state = 'cruise'; sh.timer = rand(1.6, 2.6) - ramp * 0.6; }
    }
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.y = clamp(sh.y, SWIM_TOP + 70, SAND_Y - 110);
    if (Math.abs(sh.vx) > 20) sh.face = Math.sign(sh.vx);
    const mo = this.mouth(sh);
    if (sh.dizzy <= 0 && Math.hypot(mo.x - m.x, mo.y - m.y) < 44 + 10 * m.size) {
      if (this.hit()) { sh.state = 'rest'; sh.timer = 1.6; sh.dizzy = 1.2; sh.vx = -sh.face * 200; }
    }
  }

  hit() {
    if (this.inv > 0 || this.finished) return false;
    this.hearts--;
    this.inv = 1.6;
    this.game.events.emit('minigame:miss');
    const m = this.fish.m;
    this.pops.push({ x: m.x, y: m.y - 50, text: 'Ouch!', t: 1, color: '#ffb3b3' });
    if (this.hearts <= 0) this.finished = true;
    return true;
  }

  draw(ctx, t) {
    if (!this.sharks) return;
    for (const p of this.pickups) {
      const fade = Math.min(1, p.life);
      ctx.save();
      ctx.globalAlpha = fade;
      if (p.kind === 'coin') drawTreasure(ctx, 'coin', p.x, p.y + Math.sin(t * 3 + p.ph) * 4, 1.1, t);
      else {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(190,240,255,0.45)';
        ctx.beginPath(); ctx.arc(p.x, p.y + Math.sin(t * 3 + p.ph) * 4, 18, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - 6, p.y - 6, 4, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    for (const p of this.puffers) drawFishAt(ctx, 'puffer_pom', p.x, p.y, 1.4, Math.sign(p.vx), t, { puff: 1 });
    for (const sh of this.sharks) {
      drawShark(ctx, sh.x, sh.y, SHARK_SCALE, sh.face, t, { open: sh.state === 'warn' ? 1 : sh.state === 'dash' ? 0.7 : 0.1, dash: sh.state === 'dash' ? 1 : 0, dizzy: sh.dizzy });
      if (sh.state === 'warn') drawWarn(ctx, sh.x, sh.y - 80, t);
    }
    // boost trail and invulnerability ring around the player's fish
    const f = this.fish;
    if (f) {
      if (this.boost > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(f.m.x - f.m.facing * (30 + i * 16), f.m.y + Math.sin(t * 12 + i) * 6, 5 - i, 0, TAU); ctx.fill(); }
      }
      ctx.strokeStyle = this.inv > 0 ? 'rgba(255,120,120,0.7)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(f.m.x, f.m.y, 30 * f.m.size + 12, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
    drawHearts(ctx, 50, 215, this.hearts, this.maxHearts);
  }
}
