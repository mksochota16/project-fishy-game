/**
 * Tank toys: free playthings dropped in from the Toys button. Fish play with
 * them on their own for about 45 seconds, which cheers them up.
 * - Ball: floats about; fish nudge it around.
 * - Mirror: stands on the sand; fish come to admire themselves (hearts!).
 * - Bubble wand: a stream of bubbles from the sand that fish swim through.
 * Each toy rests for 2 minutes after use.
 */
import { rand, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from './behaviour.js';
import { addFun, addFriendship } from './happiness.js';

export const TOYS = [
  { id: 'ball', name: 'Ball', desc: 'Fish nudge it around' },
  { id: 'mirror', name: 'Mirror', desc: 'Fish admire themselves' },
  { id: 'wand', name: 'Bubble wand', desc: 'Fish swim through bubbles' },
];
export const TOY_LIFE = 45;
export const TOY_REST_MS = 2 * 60e3;

const TOY_ICONS = {
  ball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ff5d7a"/><path d="M3.5 10q8.5 4 17 0" stroke="#fff" stroke-width="2.4" fill="none"/><path d="M12 3q-3 9 0 18" stroke="#ffd23f" stroke-width="2.4" fill="none"/></svg>',
  mirror: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="10" rx="7" ry="8" fill="#c98a3a"/><ellipse cx="12" cy="10" rx="5" ry="6" fill="#bfeaf5"/><path d="M9 7l3-2" stroke="#fff" stroke-width="1.5"/><rect x="10.5" y="17" width="3" height="5" fill="#c98a3a"/></svg>',
  wand: '<svg viewBox="0 0 24 24"><path d="M5 21l9-9" stroke="#b07ae8" stroke-width="2.5" stroke-linecap="round"/><circle cx="16" cy="8" r="4.5" fill="none" stroke="#b07ae8" stroke-width="2"/><circle cx="20" cy="4" r="1.6" fill="#bfeaf5"/><circle cx="13" cy="3" r="1.2" fill="#bfeaf5"/></svg>',
};

export class ToySystem {
  constructor(game) {
    this.game = game;
    this.toys = [];
    this.hearts = [];
    this.restUntil = {};
    game.toys = this;
    game.systems.push(this);
    game.drawBehindFish.push((ctx, t) => this.drawBehind(ctx, t));
    game.drawAboveFish.push((ctx, t) => this.drawAbove(ctx, t));
    game.events.on('state:loaded', () => this.clear());
    game.events.on('minigame:started', () => this.clear());
    this.buildUi();
  }

  buildUi() {
    const hud = this.game.hud;
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = 'toys';
    btn.setAttribute('aria-label', 'Toys');
    btn.innerHTML = `<span class="tool-icon">${TOY_ICONS.ball}</span><span class="tool-label">Toys</span>`;
    hud.tools.appendChild(btn);
    this.picker = document.createElement('div');
    this.picker.className = 'food-picker toy-picker';
    this.picker.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(this.picker);
    btn.addEventListener('click', () => {
      const show = !this.picker.classList.contains('show');
      if (show) this.game.setTool(null);
      this.showPicker(show);
    });
    this.btn = btn;
    this.game.events.on('tool:changed', () => { if (this.game.tool) this.showPicker(false); });
  }

  showPicker(show) {
    this.picker.classList.toggle('show', show);
    this.btn.classList.toggle('active', show);
    if (!show) return;
    this.picker.innerHTML = '';
    for (const toy of TOYS) {
      const b = document.createElement('button');
      const left = this.restLeft(toy.id);
      b.className = 'fp-opt toy-opt';
      b.disabled = left > 0;
      b.innerHTML = `<i class="toy-ico">${TOY_ICONS[toy.id]}</i><span></span><b></b>`;
      b.querySelector('span').textContent = toy.name;
      b.querySelector('b').textContent = left > 0 ? `${Math.ceil(left / 1000)}s` : 'Free';
      b.addEventListener('click', () => { this.drop(toy.id); this.showPicker(false); });
      this.picker.appendChild(b);
    }
  }

  restLeft(id) { return Math.max(0, (this.restUntil[id] || 0) - Date.now()); }

  clear() {
    for (const f of this.game.state?.fish || []) if (f.m?.goalBy === 'toy') { f.m.goal = null; f.m.goalBy = null; }
    this.toys = [];
  }

  /** Drop a toy into the tank. Returns the toy, or null if it is resting. */
  drop(id, x = null) {
    if (this.restLeft(id) > 0 || this.toys.some((t) => t.id === id)) return null;
    const W = this.game.renderer.worldW;
    x ??= rand(W * 0.25, W * 0.75);
    const toy = { id, x, y: id === 'ball' ? SWIM_TOP + 20 : SAND_Y - 6, vx: 0, vy: id === 'ball' ? 60 : 0, t: 0, life: TOY_LIFE, ph: rand(0, TAU), next: 0, users: new Set() };
    this.toys.push(toy);
    this.restUntil[id] = Date.now() + TOY_REST_MS;
    const st = this.game.state;
    st.stats.toys = (st.stats.toys || 0) + 1;
    this.game.events.emit('toy:dropped', id);
    this.game.toasts.show(`${TOYS.find((t) => t.id === id).name} in the tank! Watch your fish play.`, { icon: 'smile', kind: 'quiet' });
    return toy;
  }

  freeFish() {
    return this.game.state.fish.filter((f) => f.m && !f.m.goal && !f.m.foodId && !f.m.trick && f.health >= 40);
  }

  update(dt) {
    const st = this.game.state;
    if (!st) return;
    for (let i = this.hearts.length - 1; i >= 0; i--) { const h = this.hearts[i]; h.t -= dt; h.y -= 40 * dt; if (h.t <= 0) this.hearts.splice(i, 1); }
    if (!this.toys.length) return;
    const W = this.game.renderer.worldW;
    for (let i = this.toys.length - 1; i >= 0; i--) {
      const toy = this.toys[i];
      toy.t += dt;
      if (toy.t >= toy.life) {
        for (const f of st.fish) if (f.m?.goalBy === 'toy' && f.m.toyId === toy) { f.m.goal = null; f.m.goalBy = null; }
        this.toys.splice(i, 1);
        continue;
      }
      // invite a few fish over now and then
      toy.next -= dt;
      if (toy.next <= 0) {
        toy.next = rand(1.5, 3);
        const players = st.fish.filter((f) => f.m?.toyId === toy && f.m.goalBy === 'toy').length;
        if (players < 3) {
          const free = this.freeFish();
          if (free.length) { const f = pick(free); f.m.goalBy = 'toy'; f.m.toyId = toy; f.m.toyUntil = toy.t + rand(6, 12); }
        }
      }
      if (toy.id === 'ball') this.ballPhysics(toy, dt, W);
      if (toy.id === 'wand' && Math.random() < dt * 14) this.game.particles.spawnBubble(toy.x + rand(-14, 14), toy.y - 30, rand(3, 8));
      for (const f of st.fish) {
        const m = f.m;
        if (!m || m.toyId !== toy || m.goalBy !== 'toy') continue;
        if (m.foodId || toy.t > m.toyUntil) { m.goal = null; m.goalBy = null; m.toyId = null; continue; }
        this.steer(f, toy, dt);
      }
    }
  }

  ballPhysics(b, dt, W) {
    // a floaty ball: drifts toward mid-water, slows down, bounces off the glass
    b.vy += (380 - b.y) * 0.6 * dt;
    b.vx = damp(b.vx, 0, 0.6, dt);
    b.vy = damp(b.vy, 0, 0.8, dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < 60 || b.x > W - 60) { b.vx = -b.vx * 0.8; b.x = clamp(b.x, 60, W - 60); }
    if (b.y < SWIM_TOP + 20 || b.y > SAND_Y - 40) { b.vy = -b.vy * 0.7; b.y = clamp(b.y, SWIM_TOP + 20, SAND_Y - 40); }
  }

  steer(f, toy, dt) {
    const m = f.m;
    const near = (x, y, r) => Math.hypot(m.x - x, m.y - y) < r;
    if (toy.id === 'ball') {
      // swim at the ball from the side that pushes it toward the middle
      const side = toy.x > this.game.renderer.worldW / 2 ? 1 : -1;
      m.goal = { x: toy.x + side * 40, y: toy.y, speed: 1.3 };
      if (near(toy.x, toy.y, 50 + 30 * m.size)) {
        const dx = toy.x - m.x, dy = toy.y - m.y, d = Math.hypot(dx, dy) || 1;
        toy.vx += (dx / d) * 220; toy.vy += (dy / d) * 160;
        this.played(f, toy, 3);
        m.goal = null; m.goalBy = null; m.toyId = null; // a nudge, then off it goes
      }
    } else if (toy.id === 'mirror') {
      const side = m.x < toy.x ? -1 : 1;
      m.goal = { x: toy.x + side * (70 + 20 * m.size), y: toy.y - 90, speed: 1 };
      if (near(m.goal.x, m.goal.y, 40)) {
        m.goal.speed = 0.15;
        m.facing = -side;
        if ((m.toyFun = (m.toyFun || 0) - dt) <= 0) {
          m.toyFun = 2.5;
          this.played(f, toy, 3);
          this.hearts.push({ x: m.x + side * 10, y: m.y - 40 * m.size, t: 1.4 });
        }
      }
    } else if (toy.id === 'wand') {
      // swim up and down through the bubble column
      const up = Math.sin(toy.t * 0.8 + (m.bobPhase || 0)) > 0;
      m.goal = { x: toy.x + Math.sin(toy.t * 2 + (m.bobPhase || 0)) * 30, y: up ? SWIM_TOP + 60 : SAND_Y - 120, speed: 1.2 };
      if (near(toy.x, m.y, 50) && (m.toyFun = (m.toyFun || 0) - dt) <= 0) { m.toyFun = 2; this.played(f, toy, 2); }
    }
  }

  played(f, toy, fun) {
    addFun(f, fun, this.game.events);
    addFriendship(f, 0.5, this.game.events);
    if (!toy.users.has(f.id)) { toy.users.add(f.id); this.game.events.emit('toy:played', f, toy.id); }
  }

  drawBehind(ctx, t) {
    for (const toy of this.toys) {
      const fade = Math.min(1, (toy.life - toy.t) / 2, toy.t * 3);
      ctx.save();
      ctx.globalAlpha = fade;
      if (toy.id === 'mirror') drawMirror(ctx, toy.x, toy.y, t);
      if (toy.id === 'wand') drawWandBase(ctx, toy.x, toy.y);
      ctx.restore();
    }
  }

  drawAbove(ctx, t) {
    for (const toy of this.toys) {
      if (toy.id !== 'ball') continue;
      const fade = Math.min(1, (toy.life - toy.t) / 2, toy.t * 3);
      ctx.save();
      ctx.globalAlpha = fade;
      drawBall(ctx, toy.x, toy.y, t + toy.ph, toy.vx);
      ctx.restore();
    }
    for (const h of this.hearts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, h.t);
      ctx.translate(h.x, h.y);
      ctx.scale(1.4, 1.4);
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath();
      ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -2, -6, -12, 0, -5); ctx.bezierCurveTo(6, -12, 12, -2, 0, 6);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawBall(ctx, x, y, t, vx) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * vx * 0.004 + t * 0.3);
  ctx.fillStyle = '#ff5d7a';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.clip();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-32, -6, 64, 12);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-6, -32, 12, 64);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-10, -12, 9, 6, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawMirror(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#9c653c';
  ctx.fillRect(-8, -60, 16, 60);
  ctx.fillRect(-36, -8, 72, 10);
  ctx.fillStyle = '#c98a3a';
  ctx.beginPath(); ctx.ellipse(0, -130, 52, 74, 0, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(-40, -190, 40, -70);
  g.addColorStop(0, '#e6fbff'); g.addColorStop(0.5, '#a8def0'); g.addColorStop(1, '#e6fbff');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, -130, 40, 62, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
  const k = (Math.sin(t * 1.5) + 1) / 2;
  ctx.beginPath(); ctx.moveTo(-20 + k * 10, -160); ctx.lineTo(-4 + k * 10, -176); ctx.stroke();
  ctx.restore();
}

function drawWandBase(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#b07ae8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(0, -40); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(4, -54, 16, 0, TAU); ctx.stroke();
  ctx.restore();
}

export { TOY_ICONS };
