/**
 * Feeding frenzy: fish pop up thought bubbles asking for one kind of food.
 * Tap the food in the tray, then tap the fish. The wrong food, or a bubble
 * that runs out, costs a heart (three hearts). Requests come faster over time.
 */
import { Minigame } from './base.js';
import { rand, pick } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { feed } from '../sim/fish.js';
import { FOODS } from '../sim/food.js';
import { drawPopText, drawHearts } from '../render/minigameArt.js';

const MENU = ['flakes', 'shrimp', 'krill', 'golden'];

function drawFood(ctx, id, x, y, s) {
  const f = FOODS[id];
  const c = f?.colors || ['#e8833a', '#f2b14a', '#d8602f'];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'flakes' || id === 'golden') {
    ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-2, -12); ctx.lineTo(8, -6); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(12, -4); ctx.lineTo(14, 8); ctx.lineTo(2, 12); ctx.closePath(); ctx.fill();
    if (id === 'golden') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -6, 2.5, 0, TAU); ctx.fill(); }
  } else if (id === 'shrimp') {
    ctx.strokeStyle = c[0]; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 9, -0.4, Math.PI + 0.6); ctx.stroke();
    ctx.fillStyle = '#1f2a3a'; ctx.beginPath(); ctx.arc(8, -4, 2, 0, TAU); ctx.fill();
  } else {
    for (let i = 0; i < 3; i++) { ctx.fillStyle = c[i % c.length]; ctx.beginPath(); ctx.ellipse(-9 + i * 9, (i % 2) * 5 - 2, 6, 4, 0.5, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

export class FeedingFrenzy extends Minigame {
  static id = 'frenzy';
  static title = 'Feeding frenzy';
  static blurb = 'Hungry fish want different foods. Serve them fast!';
  static howTo = 'Fish show a bubble with the food they want. Tap that food in the tray, then tap the fish. The wrong food or a bubble that runs out costs a heart. You have three.';
  static duration = 60;
  static unlockLevel = 9;

  static cannotStart(game) { return game.state.fish.length >= 2 ? null : 'You need at least two fish for a feeding frenzy.'; }

  begin() {
    this.hearts = 3;
    this.sel = null;
    this.reqs = [];
    this.spawn = 0.6;
    this.pops = [];
    this.served = new Set();
    this.hint = 'Tap a food, then a fish';
  }

  participants() { return this.state.fish.filter((f) => this.served?.has(f.id)); }
  starThresholds() { return [12, 24, 36]; }

  trayPos(i) { return { x: this.worldW / 2 + (i - 1.5) * 120, y: SAND_Y + 52 }; }

  down(w) {
    for (let i = 0; i < MENU.length; i++) {
      const p = this.trayPos(i);
      if (Math.hypot(w.x - p.x, w.y - p.y) < 56) { this.sel = MENU[i]; this.game.events.emit('minigame:tick'); return; }
    }
    if (!this.sel) return;
    let best = null, bd = 85;
    for (const r of this.reqs) {
      const d = Math.hypot(w.x - r.fish.m.x, w.y - r.fish.m.y);
      if (d < bd) { bd = d; best = r; }
    }
    if (!best) return;
    const f = best.fish;
    if (best.food === this.sel) {
      this.score++;
      this.served.add(f.id);
      feed(f, 3);
      f.m.pulse = 1;
      this.pops.push({ x: f.m.x, y: f.m.y - 50, text: 'Yum!', t: 0.9 });
      this.game.events.emit('minigame:point');
    } else {
      this.lose(f, 'Yuck!');
    }
    this.reqs.splice(this.reqs.indexOf(best), 1);
  }

  lose(f, text) {
    this.hearts--;
    this.pops.push({ x: f.m.x, y: f.m.y - 50, text, t: 1, color: '#ffb3b3' });
    this.game.events.emit('minigame:miss');
    if (this.hearts <= 0) this.finished = true;
  }

  update(dt, t) {
    if (!this.reqs) return;
    // requesting fish hover in place so they are easy to tap
    for (const r of this.reqs) if (this.game.fishById(r.fish.id)) this.steer(r.fish, { x: r.x, y: r.y, speed: 1 });
    if (dt <= 0) return;
    const ramp = Math.min(1, this.time / 50);
    this.spawn -= dt;
    const maxReq = Math.min(this.state.fish.length, 2 + Math.floor(ramp * 4));
    if (this.spawn <= 0 && this.reqs.length < maxReq) {
      const free = this.state.fish.filter((f) => !this.reqs.some((r) => r.fish === f));
      if (free.length) {
        const f = pick(free);
        const life = 6 - ramp * 2.8;
        this.reqs.push({ fish: f, food: pick(MENU), life, max: life, x: Math.max(80, Math.min(this.worldW - 80, f.m.x)), y: Math.max(200, Math.min(SAND_Y - 120, f.m.y)) });
      }
      this.spawn = rand(0.9, 1.6) * (1 - ramp * 0.5);
    }
    for (let i = this.reqs.length - 1; i >= 0; i--) {
      const r = this.reqs[i];
      r.life -= dt;
      if (!this.game.fishById(r.fish.id)) { this.reqs.splice(i, 1); continue; }
      if (r.life <= 0) { this.reqs.splice(i, 1); this.lose(r.fish, 'Too slow!'); if (this.finished) return; }
    }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
  }

  release() {
    super.release();
  }

  draw(ctx, t) {
    if (!this.reqs) return;
    for (const r of this.reqs) {
      const m = r.fish.m;
      const bx = m.x + 50, by = m.y - 86;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(bx, by, 40, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x + 18, m.y - 38, 9, 0, TAU); ctx.fill();
      // countdown ring
      const k = r.life / r.max;
      ctx.strokeStyle = k < 0.35 ? '#ff6b6b' : '#5fd36a';
      ctx.lineWidth = 5;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(bx, by, 40, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
      ctx.restore();
      drawFood(ctx, r.food, bx, by, 1.9);
    }
    // the food tray
    for (let i = 0; i < MENU.length; i++) {
      const p = this.trayPos(i);
      const on = this.sel === MENU[i];
      ctx.save();
      ctx.fillStyle = on ? '#fff6c2' : 'rgba(255,255,255,0.85)';
      ctx.strokeStyle = on ? '#ff9a3c' : 'rgba(0,80,110,0.25)';
      ctx.lineWidth = on ? 6 : 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 44 + (on ? 4 : 0), 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawFood(ctx, MENU[i], p.x, p.y, 1.6);
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
    drawHearts(ctx, 50, 215, this.hearts, 3);
  }
}
