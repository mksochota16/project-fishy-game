/**
 * Game orchestrator: owns state and systems, runs the simulation step,
 * routes input, and connects simulation events to UI feedback.
 */
import { Events } from './core/events.js';
import { rand } from './core/rng.js';
import { SAND_Y } from './render/background.js';
import { FISH_BOUNDS } from './render/fishArt.js';
import { createMotion, updateMotion, separate } from './sim/behaviour.js';
import {
  createFish, speciesOf, fishSize, updateNeeds, feed, wantsFood, distress, HUNGRY_AT,
  STAGE_LABEL,
} from './sim/fish.js';
import { FoodSystem } from './sim/food.js';
import { Toasts } from './ui/toasts.js';
import { FishPanel } from './ui/fishPanel.js';
import { Hud } from './ui/hud.js';

const FOOD_SENSE_RADIUS = 520;   // world units a fish can notice food from
const TAP_SLOP = 12;             // css px of movement still counted as a tap

export class Game {
  constructor({ renderer, particles, timeScale = 1 }) {
    this.renderer = renderer;
    this.particles = particles;
    this.timeScale = timeScale;
    this.events = new Events();
    this.food = new FoodSystem();
    this.state = null;
    this.dying = [];
    this.tool = null;
    this.selectedId = null;
    this.pendingHungry = [];
    this.paused = false;
    this._decorSorted = null;

    this.toasts = new Toasts();
    this.panel = new FishPanel(this);
    this.hud = new Hud(this);
    this.onPanelClosed = () => { this.selectedId = null; };

    this.bindEvents();
    this.bindInput();
  }

  // ---------- state helpers ----------

  fishById(id) { return this.state.fish.find((f) => f.id === id); }

  /** Replace the whole game state (new game, load, import, restore). */
  loadState(state) {
    this.panel.close();
    this.state = state;
    this.food.items.length = 0;
    this.dying.length = 0;
    this.selectedId = null;
    for (const f of state.fish) f.m = createMotion(this.renderer.worldW, fishSize(f));
    this.invalidateDecor();
  }

  get flags() { return this.state.flags; }

  /**
   * Real time that passed while the game was closed. Only wall-clock systems
   * advance offline (treasures in milestone 4, breeding cooldowns in milestone 5);
   * hunger, health, growth and eggs stay paused by design.
   */
  applyTimeAway(ms) {
    this.awayMs = ms;
  }

  invalidateDecor() { this._decorSorted = null; }

  decorSorted() {
    if (!this._decorSorted) this._decorSorted = [...this.state.decor].sort((a, b) => a.d - b.d);
    return this._decorSorted;
  }

  addFish(fish) {
    fish.m = createMotion(this.renderer.worldW, fishSize(fish));
    this.state.fish.push(fish);
    if (!this.state.discovered.includes(fish.speciesId)) this.state.discovered.push(fish.speciesId);
    this.events.emit('save:request');
    return fish;
  }

  spawn(speciesId, opts = {}) {
    const taken = new Set(this.state.fish.map((f) => f.name));
    return this.addFish(createFish(speciesId, { ...opts, takenNames: taken }));
  }

  setTool(tool) {
    this.tool = tool;
    this.hud.syncTool(tool);
    if (tool === 'feed' && !this.flags.feedHint) {
      this.flags.feedHint = true;
      this.toasts.show('Tap the water to sprinkle food. Hold and drag to sprinkle more!', { icon: 'food' });
    }
  }

  // ---------- events → feedback ----------

  bindEvents() {
    const ev = this.events;
    // batch hunger warnings so several fish getting hungry together make one toast
    ev.on('fish:hungry', (f) => {
      this.pendingHungry.push(f.name);
      if (this.pendingHungry.length === 1) {
        setTimeout(() => {
          const names = this.pendingHungry;
          this.pendingHungry = [];
          const msg = names.length === 1 ? `${names[0]} is getting hungry`
            : names.length === 2 ? `${names[0]} and ${names[1]} are getting hungry`
            : `${names.length} fish are getting hungry`;
          this.toasts.show(msg, { icon: 'hunger' });
        }, 1500);
      }
    });
    ev.on('fish:starving', (f) => this.toasts.show(`${f.name} is starving! Please feed them soon.`, { icon: 'warn', tone: 'warn', ms: 5000 }));
    ev.on('fish:grew', (f, stage) => {
      const msg = stage === 'adult' ? `${f.name} is all grown up!` : `${f.name} grew into a ${STAGE_LABEL[stage].toLowerCase()}!`;
      this.toasts.show(msg, { icon: 'sprout', tone: 'good' });
    });
    ev.on('fish:died', (f) => this.killFish(f));
    ev.on('fish:renamed', () => ev.emit('save:request'));
    ev.on('fish:grew', () => ev.emit('save:request'));
  }

  killFish(f) {
    const i = this.state.fish.indexOf(f);
    if (i < 0) return;
    this.state.fish.splice(i, 1);
    this.dying.push({ fish: f, t: 0 });
    if (this.selectedId === f.id) this.panel.close();
    this.toasts.show(`${f.name} passed away after going hungry too long.`, { icon: 'sad', tone: 'sad', ms: 6000 });
    this.events.emit('save:request');
  }

  // ---------- input ----------

  bindInput() {
    const canvas = this.renderer.canvas;
    let down = null;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture?.(e.pointerId);
      const w = this.renderer.toWorld(e.clientX, e.clientY);
      down = { x: e.clientX, y: e.clientY, moved: false, lastDrop: w, lastTime: performance.now() };
      if (this.tool === 'feed') this.dropFood(w.x, w.y);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_SLOP) down.moved = true;
      if (this.tool === 'feed') {
        const w = this.renderer.toWorld(e.clientX, e.clientY);
        const now = performance.now();
        if (Math.hypot(w.x - down.lastDrop.x, w.y - down.lastDrop.y) > 45 || now - down.lastTime > 220) {
          this.dropFood(w.x, w.y, 2);
          down.lastDrop = w;
          down.lastTime = now;
        }
      }
    });
    const up = (e) => {
      if (!down) return;
      const wasTap = !down.moved;
      down = null;
      if (this.tool === 'feed' || !wasTap) return;
      const w = this.renderer.toWorld(e.clientX, e.clientY);
      const hit = this.hitFish(w.x, w.y);
      if (hit) this.select(hit);
      else if (this.panel.isOpen) this.panel.close();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => { down = null; });
  }

  dropFood(x, y, count = 3) {
    if (y > SAND_Y - 10) y = SAND_Y - 10;
    this.food.drop(x, y, 'flakes', count);
  }

  hitFish(x, y) {
    let best = null, bestD = Infinity;
    for (const f of this.state.fish) {
      const m = f.m;
      const b = FISH_BOUNDS[speciesOf(f).art] || { rx: 50, ry: 35 };
      const s = m.size * 0.9;
      const rx = Math.max(b.rx * s, 55), ry = Math.max(b.ry * s, 50);
      const dx = (x - m.x) / rx, dy = (y - m.y) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1 && d < bestD) { best = f; bestD = d; }
    }
    return best;
  }

  select(f) {
    this.settingsPanel?.close();
    this.selectedId = f.id;
    this.panel.open(f);
    this.events.emit('fish:selected', f);
  }

  // ---------- simulation step ----------

  update(dt, t) {
    if (!this.state || this.paused) return;
    const simDt = dt * this.timeScale;
    this.state.playSeconds += dt;
    const worldW = this.renderer.worldW;
    const foods = this.food.items;

    for (const f of [...this.state.fish]) {
      updateNeeds(f, simDt, this.events);
    }

    for (const f of this.state.fish) {
      const m = f.m;
      m.size = fishSize(f);
      const sp = speciesOf(f);
      const dis = distress(f);
      const energy = (1 - dis * 0.6) * (f.hunger >= HUNGRY_AT ? 0.92 : 1);

      // --- food seeking ---
      let target = m.foodId ? foods.find((p) => p.id === m.foodId) : null;
      if (!wantsFood(f)) target = null;
      m.scan -= dt;
      if (wantsFood(f) && m.scan <= 0) {
        m.scan = rand(0.25, 0.6); // reaction time: fish don't all notice at once
        let best = null, bestD = FOOD_SENSE_RADIUS * FOOD_SENSE_RADIUS;
        for (const p of foods) {
          const d = (p.x - m.x) ** 2 + (p.y - m.y) ** 2;
          if (d < bestD) { best = p; bestD = d; }
        }
        // keep current target unless something is much closer
        if (best && (!target || bestD < ((target.x - m.x) ** 2 + (target.y - m.y) ** 2) * 0.5)) target = best;
      }
      m.foodId = target ? target.id : 0;

      let override = null;
      if (target) {
        const lead = target.landed ? 0 : target.vy * 0.25;
        const urgency = 1.5 + Math.min(1, f.hunger / 100) * 0.7;
        override = { x: target.x - m.facing * 6 * m.size, y: target.y + lead, speed: urgency };

        // eat when the mouth (front of the fish) reaches the food
        const mouthX = m.x + m.facing * 38 * m.size * 0.9;
        const dMouth = Math.hypot(target.x - mouthX, target.y - m.y);
        const dBody = Math.hypot(target.x - m.x, target.y - m.y);
        if (dMouth < 14 + 12 * m.size || dBody < 18 * m.size) {
          this.food.remove(target);
          feed(f, target.nutrition);
          this.state.stats.fed++;
          m.foodId = 0;
          m.pause = rand(0.3, 0.55);
          m.pulse = 1;
          this.particles.spawnBubble(mouthX, m.y - 4, rand(2, 3.5));
          this.events.emit('fish:ate', f);
          override = null;
        }
      }

      updateMotion(m, sp, dt, { worldW, t, energy, override });
    }
    separate(this.state.fish, dt);

    this.food.update(dt, t);
    this.particles.update(dt, t);

    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i];
      d.t += dt;
      d.fish.m.y -= 14 * dt;
      if (d.t > 4) this.dying.splice(i, 1);
    }
  }

  /** Scene description consumed by the renderer. */
  sceneView() {
    return {
      particles: this.particles,
      decorSorted: this.state ? this.decorSorted() : [],
      fish: this.state ? this.state.fish : [],
      dying: this.dying,
      food: this.food,
      selectedId: this.selectedId,
    };
  }
}

