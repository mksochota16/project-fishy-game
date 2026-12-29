/**
 * Joystick options in Settings, with a small pool to try them in right away.
 */
import { STICK_OPTIONS, normalizeStick } from '../data/controls.js';
import { Joystick } from '../minigames/joystick.js';
import { drawFishAt } from '../render/minigameArt.js';
import { clamp } from '../core/util.js';

const SPEED = 420;           // world units a second

export class StickSettings {
  constructor(game, el, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.joy = new Joystick();
    this.fish = { x: 0, y: 0, face: 1 };
    this.frame = 0;
    for (const [key, o] of Object.entries(STICK_OPTIONS)) {
      const row = document.createElement('div');
      row.className = 'stick-row';
      row.innerHTML = `<span>${o.name}</span><div class="stick-choices" role="radiogroup" aria-label="Joystick: ${o.name}"></div>`;
      for (const id of o.order || Object.keys(o.choices)) {
        const b = document.createElement('button');
        b.textContent = o.choices[id];
        b.setAttribute('role', 'radio');
        b.dataset.key = key; b.dataset.value = id;
        b.addEventListener('click', () => this.choose(key, id));
        row.lastChild.append(b);
      }
      el.append(row);
    }
    this.buttons = [...el.querySelectorAll('button')];
    const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.k, y: (e.clientY - r.top) / this.k }; };
    canvas.addEventListener('pointerdown', (e) => {
      if (this.joy.held) return;
      this.joy.down(at(e), e.pointerId);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    });
    canvas.addEventListener('pointermove', (e) => { if (this.joy.id === e.pointerId) this.joy.move(at(e)); });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (this.joy.id === e.pointerId) this.joy.up(); });
  }

  get options() { return this.game.state.settings.stick; }

  choose(key, id) {
    this.game.state.settings.stick = normalizeStick({ ...this.options, [key]: id });
    this.game.events.emit('settings:changed');
    this.game.events.emit('save:request');
    this.sync();
  }

  sync() {
    for (const b of this.buttons) b.setAttribute('aria-checked', String(this.options?.[b.dataset.key] === b.dataset.value));
    this.joy.up();
    this.joy.setup(this.options, this.k);
  }

  /** As large as in the games: the pool is drawn at the tank's scale. */
  open() {
    this.k = this.game.renderer.cssScale || 0.45;
    const r = this.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = r.width || 250, h = r.height || 170;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.scale = this.k * dpr;
    this.W = this.joy.W = w / this.k; this.H = this.joy.H = h / this.k;
    this.fish.x = this.W / 2; this.fish.y = this.H * 0.3;
    this.sync();
    cancelAnimationFrame(this.frame);
    let last = 0;
    const loop = (ms) => { this.draw(last ? Math.min(0.05, (ms - last) / 1000) : 0, ms / 1000); last = ms; this.frame = requestAnimationFrame(loop); };
    this.frame = requestAnimationFrame(loop);
  }

  close() { cancelAnimationFrame(this.frame); this.frame = 0; this.joy.up(); }

  draw(dt, t) {
    const f = this.fish, j = this.joy, ctx = this.canvas.getContext('2d');
    f.x = clamp(f.x + j.x * SPEED * dt, 50, this.W - 50);
    f.y = clamp(f.y + j.y * SPEED * dt, 40, this.H - 40);
    if (Math.abs(j.x) > 0.1) f.face = Math.sign(j.x);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.scale(this.scale, this.scale);
    drawFishAt(ctx, 'sunny_dotfish', f.x, f.y, 1.1, f.face, t);
    j.draw(ctx);
  }
}
