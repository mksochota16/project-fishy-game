/**
 * Base class for the slide-in panels on the right (shop, bag, decorations, …).
 * Only one panel is open at a time; the aquarium stays visible on the left.
 */
import { ICONS } from './icons.js';

export class SidePanel {
  constructor(game, { className = '', title = '', wide = false } = {}) {
    this.game = game;
    this.wide = wide;
    this.el = document.createElement('aside');
    this.el.className = `panel ${wide ? 'panel-wide' : ''} ${className}`;
    this.el.innerHTML = `
      <header class="sp-head">
        <h2 class="panel-title"></h2>
        <div class="sp-extra"></div>
        <button class="icon-btn panel-close" aria-label="Close">${ICONS.close}</button>
      </header>
      <div class="sp-body"></div>`;
    this.el.querySelector('.panel-title').textContent = title;
    this.head = this.el.querySelector('.sp-extra');
    this.body = this.el.querySelector('.sp-body');
    this.el.querySelector('.panel-close').addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(this.el);
    this.timer = null;
  }

  get isOpen() { return this.el.classList.contains('open'); }

  open() {
    this.game.closePanels(this);
    this.el.classList.add('open');
    this.render();
    clearInterval(this.timer);
    if (this.liveMs) this.timer = setInterval(() => this.isOpen && this.refresh(), this.liveMs);
    this.game.syncPanels();
    this.onOpen?.();
    this.game.events.emit('panel:opened', this);
  }

  close() {
    if (!this.isOpen) return;
    this.el.classList.remove('open');
    clearInterval(this.timer);
    this.game.syncPanels();
    this.onClose?.();
    this.game.events.emit('panel:closed', this);
  }

  toggle() { this.isOpen ? this.close() : this.open(); }

  /** Build the panel content (override). */
  render() {}

  /** Light update while open (override); defaults to a full render. */
  refresh() { this.render(); }
}
