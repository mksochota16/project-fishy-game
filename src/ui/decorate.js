/**
 * Decorate mode: drag decorations along the seabed (left/right, and up/down to
 * move them nearer or further back), tap one to flip it or put it in storage.
 * Fish keep swimming the whole time.
 */
import { ICONS } from './icons.js';
import { SAND_Y } from '../render/background.js';
import { DECOR_BY_TYPE } from '../data/decor.js';
import { clamp } from '../core/util.js';

const DRAG_SLOP = 6; // css px before a press turns into a drag

export class DecorateMode {
  constructor(game) {
    this.game = game;
    this.selected = null;
    this.drag = null;

    this.bar = document.createElement('div');
    this.bar.className = 'decor-bar';
    this.bar.innerHTML = `
      <span class="db-text">Drag decorations to move them. Tap one for more options.</span>
      <span class="db-count"></span>
      <button class="btn btn-small db-add">${ICONS.plus}<span>Add</span></button>
      <button class="btn btn-primary btn-small db-done">Done</button>`;
    this.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.bar.querySelector('.db-done').addEventListener('click', () => this.exit());
    this.bar.querySelector('.db-add').addEventListener('click', () => game.shop.open('decor'));
    document.body.appendChild(this.bar);

    this.actions = document.createElement('div');
    this.actions.className = 'decor-actions';
    this.actions.innerHTML = `
      <b class="da-name"></b>
      <button class="btn btn-small da-flip">${ICONS.flip}<span>Flip</span></button>
      <button class="btn btn-small da-store">${ICONS.chest}<span>Store</span></button>`;
    this.actions.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.actions.querySelector('.da-flip').addEventListener('click', () => {
      if (this.selected) this.game.tank.flipDecor(this.selected);
    });
    this.actions.querySelector('.da-store').addEventListener('click', () => {
      if (!this.selected) return;
      const name = DECOR_BY_TYPE[this.selected.type]?.name || 'Decoration';
      this.game.tank.storeDecor(this.selected);
      this.select(null);
      this.game.toasts.show(`${name} moved to storage. Place it again from Add.`, { icon: 'chest', kind: 'quiet' });
    });
    document.body.appendChild(this.actions);

    game.hud.addNav('decor', 'Decorate', ICONS.brush, () => this.toggle(), 'shop');
    game.drawAfterDecor.push((ctx, t) => this.drawHighlight(ctx, t));
    game.events.on('tap:down', (w, e) => this.onDown(w, e));
    game.events.on('tool:changed', (tool) => { if (tool !== 'decorate') this.hideUi(); });
    game.events.on('decor:changed', () => this.syncCount());
    game.events.on('state:loaded', () => this.select(null));

    this.onMove = (e) => this.move(e);
    this.onUp = (e) => this.up(e);
  }

  get active() { return this.game.tool === 'decorate'; }

  toggle() { this.active ? this.exit() : this.enter(); }

  enter() {
    const g = this.game;
    g.closePanels();
    g.setTool('decorate');
    document.body.classList.add('decorating');
    this.bar.classList.add('show');
    this.syncCount();
    if (g.flags.decorNew) { g.flags.decorNew = false; g.hud.syncBadges(); }
    if (!g.flags.decorHint) {
      g.flags.decorHint = true;
      g.toasts.show('Drag a decoration left or right. Drag up or down to move it further back or nearer.', { icon: 'star', ms: 6000, kind: 'answer' });
    }
    g.events.emit('decorate:entered');
  }

  exit() {
    if (this.active) this.game.setTool(null);
    this.hideUi();
    this.game.events.emit('save:request');
  }

  hideUi() {
    document.body.classList.remove('decorating');
    this.bar.classList.remove('show');
    this.select(null);
    this.endDrag();
  }

  syncCount() {
    const t = this.game.tank;
    if (!this.game.state) return;
    this.bar.querySelector('.db-count').textContent = `${this.game.state.decor.length}/${t.decorCapacity()}`;
  }

  select(item) {
    this.selected = item;
    this.actions.classList.toggle('show', !!item);
    if (item) {
      this.actions.querySelector('.da-name').textContent = DECOR_BY_TYPE[item.type]?.name || 'Decoration';
      this.placeActions();
    }
  }

  placeActions() {
    if (!this.selected) return;
    const r = this.game.renderer;
    const b = r.decorBox(this.selected);
    const k = r.cssScale;
    const w = this.actions.offsetWidth || 220;
    const x = clamp(b.cx * k - w / 2, 8, r.cssW - w - 8);
    const y = Math.max(60, b.y * k - 54);
    this.actions.style.transform = `translate(${x}px, ${y}px)`;
  }

  hit(x, y) {
    const r = this.game.renderer;
    const list = this.game.decorSorted();
    for (let i = list.length - 1; i >= 0; i--) {
      const b = r.decorBox(list[i]);
      // a little forgiveness around thin plants
      const padX = Math.max(0, 40 - b.w / 2);
      if (x >= b.x - padX && x <= b.x + b.w + padX && y >= b.y - 10 && y <= b.by + 14) return list[i];
    }
    return null;
  }

  onDown(w, e) {
    if (!this.active) return false;
    const item = this.hit(w.x, w.y);
    if (!item) { this.select(null); return true; }
    this.select(item);
    const r = this.game.renderer;
    const { x, y } = r.decorPlacement(item);
    this.drag = { item, sx: e.clientX, sy: e.clientY, dx: w.x - x, dy: w.y - y, moving: false };
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    return true;
  }

  move(e) {
    const d = this.drag;
    if (!d) return;
    if (!d.moving && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_SLOP) return;
    d.moving = true;
    document.body.classList.add('dragging-decor');
    const r = this.game.renderer;
    const w = r.toWorld(e.clientX, e.clientY);
    d.item.x = clamp((w.x - d.dx) / r.worldW, 0.02, 0.98);
    // vertical drag moves the item nearer (down) or further back (up)
    d.item.d = clamp((w.y - d.dy - SAND_Y - 10) / 72, 0, 1);
    this.game.invalidateDecor();
    this.placeActions();
  }

  up() {
    const moved = this.drag?.moving;
    this.endDrag();
    if (moved) {
      this.game.events.emit('decor:changed');
      this.game.events.emit('decor:moved');
      this.game.events.emit('save:request');
    }
  }

  endDrag() {
    this.drag = null;
    document.body.classList.remove('dragging-decor');
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }

  drawHighlight(ctx, t) {
    if (!this.active || !this.game.state) return;
    const r = this.game.renderer;
    // soft footprints for every item so you can see what is movable
    for (const item of this.game.state.decor) {
      const { x, y, s } = r.decorPlacement(item);
      const sel = item === this.selected;
      ctx.fillStyle = sel ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, Math.max(26, r.decorBox(item).w * 0.42), 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.selected) {
      const b = r.decorBox(this.selected);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -t * 30;
      const pad = 10;
      roundRect(ctx, b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, 18);
      ctx.stroke();
      ctx.restore();
      if (!this.drag) this.placeActions();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
