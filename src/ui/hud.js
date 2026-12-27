/**
 * On-screen buttons: tools (bottom-left), navigation (bottom-right),
 * and the "Collect all" pill that appears when many treasures wait on the sand.
 */
import { ICONS } from './icons.js';
import { PREMIUM_FOODS } from '../data/upgrades.js';

export class Hud {
  constructor(game) {
    this.game = game;

    this.tools = document.createElement('div');
    this.tools.className = 'tools';
    this.tools.innerHTML = `
      <button class="tool-btn" data-tool="feed" aria-pressed="false" aria-label="Food">
        <span class="tool-icon">${ICONS.food}</span>
        <span class="tool-label">Food</span>
      </button>`;
    document.body.appendChild(this.tools);
    this.tools.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.feedBtn = this.tools.querySelector('[data-tool="feed"]');
    this.feedBtn.addEventListener('click', () => game.setTool(game.tool === 'feed' ? null : 'feed'));

    // premium food picker: appears above the Food button while feeding, if you own any
    this.picker = document.createElement('div');
    this.picker.className = 'food-picker';
    this.picker.setAttribute('role', 'radiogroup');
    this.picker.setAttribute('aria-label', 'Choose food');
    this.picker.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(this.picker);
    game.events.on('food:type', () => this.syncPicker());
    game.events.on('food:bought', () => this.syncPicker());
    game.events.on('tool:changed', () => this.syncPicker());

    this.nav = document.createElement('nav');
    this.nav.className = 'nav';
    this.nav.setAttribute('aria-label', 'Menus');
    document.body.appendChild(this.nav);
    this.nav.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.addNav('shop', 'Shop', ICONS.shop, () => game.shop.toggle());
    this.addNav('bag', 'Bag', ICONS.bag, () => game.inventory.toggle());

    this.collect = document.createElement('button');
    this.collect.className = 'collect-all';
    this.collect.innerHTML = `<span class="tb-icon">${ICONS.chest}</span><span class="ca-text"></span>`;
    this.collect.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.collect.addEventListener('click', () => game.collectAll());
    document.body.appendChild(this.collect);
    setInterval(() => this.syncCollect(), 400);
  }

  /** Add a navigation button; later milestones add decorate, collection, … */
  addNav(id, label, icon, onClick, before = null) {
    const b = document.createElement('button');
    b.className = 'tool-btn nav-btn';
    b.dataset.nav = id;
    b.setAttribute('aria-label', label);
    b.innerHTML = `<span class="tool-icon">${icon}</span><span class="tool-label">${label}</span><i class="badge" hidden></i>`;
    b.addEventListener('click', onClick);
    const ref = before ? this.nav.querySelector(`[data-nav="${before}"]`) : null;
    this.nav.insertBefore(b, ref);
    return b;
  }

  syncTool(tool) {
    const on = tool === 'feed';
    this.feedBtn.classList.toggle('active', on);
    this.feedBtn.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('feeding', on);
  }

  syncPicker() {
    const g = this.game;
    const foods = g.state?.foods || {};
    const owned = PREMIUM_FOODS.filter((f) => foods[f.id] > 0);
    const show = g.tool === 'feed' && (owned.length > 0 || g.foodType !== 'flakes');
    this.picker.classList.toggle('show', show);
    if (!show) return;
    const opts = [{ id: 'flakes', name: 'Flakes', colors: ['#e8833a', '#f2b14a'], n: '∞' },
      ...owned.map((f) => ({ id: f.id, name: f.name.split(' ')[0], colors: f.colors, n: foods[f.id] }))];
    this.picker.innerHTML = '';
    for (const o of opts) {
      const b = document.createElement('button');
      const on = g.foodType === o.id;
      b.className = `fp-opt${on ? ' on' : ''}`;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(on));
      b.innerHTML = `<i style="background:linear-gradient(135deg, ${o.colors[0]}, ${o.colors[1]})"></i><span></span><b></b>`;
      b.querySelector('span').textContent = o.name;
      b.querySelector('b').textContent = o.n;
      b.addEventListener('click', () => g.setFoodType(o.id));
      this.picker.appendChild(b);
    }
  }

  setBadge(id, on) {
    const b = this.nav.querySelector(`[data-nav="${id}"] .badge`);
    if (b) b.hidden = !on;
  }

  syncBadges() {
    const f = this.game.state?.flags || {};
    this.setBadge('shop', !!f.shopNew);
    this.setBadge('decor', !!f.decorNew);
    this.setBadge('collection', !!f.collectionNew);
  }

  syncCollect() {
    const st = this.game.state;
    const n = st ? st.treasures.filter((t) => t.landed).length : 0;
    const show = n >= 5;
    this.collect.classList.toggle('show', show);
    if (show) this.collect.querySelector('.ca-text').textContent = `Collect all (${n})`;
  }
}
