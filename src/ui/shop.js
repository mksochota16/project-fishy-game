/**
 * Shop with tabs: Fish, Decor, Food and Tank (upgrades & themes).
 * Locked things show as silhouettes with the level that unlocks them,
 * so there is always something to look forward to.
 */
import { buyWithCare } from './homeDialog.js';
import { homeLabel, friendNames } from '../sim/company.js';
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { SPECIES, SPECIES_BY_ID, RARITY } from '../data/species.js';
import { TREASURES } from '../data/economy.js';
import { formatDuration } from '../sim/fish.js';
import { drawPortrait } from './portrait.js';
import { sexNames } from '../data/sexLooks.js';
import { renderDecorTab, renderFoodTab, renderTankTab, renderHelpersTab, priceHtml } from './shopTabs.js';

const speedLabel = (s) => (s < 35 ? 'Slow' : s < 55 ? 'Steady' : s < 75 ? 'Quick' : 'Speedy');
const plural = (name) => (name.endsWith('s') ? name : name.endsWith('y') ? name : `${name}s`);

const TABS = [
  { id: 'fish', label: 'Fish' },
  { id: 'decor', label: 'Decor' },
  { id: 'food', label: 'Food & care' },
  { id: 'tank', label: 'Tank' },
  { id: 'helpers', label: 'Helpers' },
];

export class ShopPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'shop-panel', title: 'Shop', wide: true });
    this.sex = null; // null = surprise
    this.tab = 'fish';
    this.liveMs = 800;
    this.refreshers = [];
    this.head.innerHTML = `
      <div class="seg tabs" role="tablist" aria-label="Shop sections">
        ${TABS.map((t) => `<button role="tab" data-tab="${t.id}">${t.label}</button>`).join('')}
      </div>`;
    this.head.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => this.showTab(b.dataset.tab)));
    this.tiles = new Map();
  }

  open(tab = null) {
    if (tab) this.tab = tab;
    super.open();
  }

  showTab(id) {
    this.tab = id;
    this.game.events.emit('shop:tab', id);
    this.render();
    this.body.scrollTop = 0;
  }

  onOpen() {
    if (this.game.flags.shopNew) {
      this.game.flags.shopNew = false;
      this.game.hud.syncBadges();
    }
  }

  render() {
    this.head.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === this.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    this.body.innerHTML = '';
    this.tiles.clear();
    this.refreshers = [];
    if (this.tab === 'fish') this.renderFish();
    else if (this.tab === 'decor') renderDecorTab(this);
    else if (this.tab === 'food') renderFoodTab(this);
    else if (this.tab === 'helpers') renderHelpersTab(this);
    else renderTankTab(this);
    this.refresh();
  }

  refresh() {
    if (this.tab === 'fish') this.refreshFish();
    for (const r of this.refreshers) r();
  }

  // ---------- fish tab ----------

  renderFish() {
    const st = this.game.state;
    const bar = document.createElement('div');
    bar.className = 'shop-bar';
    bar.innerHTML = `
      <span class="sp-cap"></span>
      <div class="seg" role="radiogroup" aria-label="Choose male or female">
        <button data-sex="" role="radio">Surprise</button>
        <button data-sex="m" role="radio" aria-label="Male">${ICONS.male}</button>
        <button data-sex="f" role="radio" aria-label="Female">${ICONS.female}</button>
      </div>`;
    const syncSex = () => bar.querySelectorAll('[data-sex]').forEach((x) => {
      const on = (x.dataset.sex || null) === this.sex;
      x.classList.toggle('on', on);
      x.setAttribute('aria-checked', String(on));
    });
    bar.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => { this.sex = b.dataset.sex || null; syncSex(); this.showSex(); }));
    syncSex();
    this.body.appendChild(bar);

    const banner = document.createElement('p');
    banner.className = 'note note-warn shop-full';
    banner.textContent = 'This tank is full. Sell a fish, move one to another tank, or make room in the Tank tab.';
    this.body.appendChild(banner);
    const grid = document.createElement('div');
    grid.className = 'tile-grid';
    let special = false;
    const forSale = SPECIES.filter((s) => !s.breedingOnly);
    for (const sp of [...forSale.filter((s) => !s.picky), ...forSale.filter((s) => s.picky).sort((a, b) => a.unlockLevel - b.unlockLevel)]) {
      if (sp.picky && !special) {
        special = true;
        const h = document.createElement('div');
        h.className = 'tile-section';
        h.innerHTML = '<h3>Fish with special homes</h3><p>Hunters, dangerous neighbours, loners, and fish for icy, dark, warm, fast or deep water. Think about their tank before you buy.</p>';
        grid.appendChild(h);
      }
      const locked = st.player.level < sp.unlockLevel;
      const tile = document.createElement('article');
      tile.className = `tile${locked ? ' locked' : ''}`;
      const r = RARITY[sp.rarity];
      tile.innerHTML = `
        <div class="tile-art"><canvas width="240" height="140"></canvas></div>
        <div class="tile-main">
          <div class="tile-head"><h3></h3><span class="chip"></span></div>
          <p class="tile-desc"></p>
          <ul class="tile-stats"></ul>
          <div class="tile-buy"></div>
        </div>`;
      tile.querySelector('h3').textContent = locked ? '???' : sp.name;
      const chip = tile.querySelector('.chip');
      chip.textContent = r.label;
      chip.style.background = r.color;
      tile.querySelector('.tile-desc').textContent = locked ? 'A mystery fish. Keep raising your fish to unlock it.' : sp.desc;
      const stats = tile.querySelector('.tile-stats');
      const rows = locked ? [] : [
        `Grows up in ${formatDuration(sp.growthMin * 60)}`,
        `${speedLabel(sp.speed)} swimmer`,
        `Drops ${plural(TREASURES[sp.treasure.kind].name.toLowerCase())}`,
      ];
      if (!locked && homeLabel(sp)) rows.push(homeLabel(sp));
      if (!locked && sp.friends) rows.push(`Gets along with: ${friendNames(sp).join(', ')}`);
      for (const txt of rows) { const li = document.createElement('li'); li.textContent = txt; stats.appendChild(li); }
      if (locked) drawPortrait(tile.querySelector('canvas'), sp, { silhouette: true });
      grid.appendChild(tile);
      this.tiles.set(sp.id, tile);
    }
    this.body.appendChild(grid);
    this.showSex();
  }

  /** Pictures of the chosen sex, with its feature in words. "Surprise" shows the plain fish. */
  showSex() {
    for (const [id, tile] of this.tiles) {
      if (tile.classList.contains('locked')) continue;
      const sp = SPECIES_BY_ID[id], stats = tile.querySelector('.tile-stats');
      drawPortrait(tile.querySelector('canvas'), sp, { sex: this.sex });
      stats.querySelector('.tile-sex')?.remove();
      if (!this.sex) continue;
      const li = document.createElement('li');
      li.className = 'tile-sex';
      li.textContent = `${this.sex === 'm' ? 'Male' : 'Female'}: ${sexNames(sp)[this.sex]}`;
      stats.prepend(li);
    }
  }

  /** Update prices/buttons/capacity without rebuilding the tiles. */
  refreshFish() {
    const g = this.game, st = g.state;
    const cap = this.body.querySelector('.sp-cap');
    if (!cap) return;
    cap.textContent = `${st.fish.length}/${g.fishCapacity()} fish`;
    this.body.querySelector('.shop-full').hidden = st.fish.length < g.fishCapacity();
    for (const sp of SPECIES.filter((s) => !s.breedingOnly)) {
      const tile = this.tiles.get(sp.id);
      if (!tile) continue;
      const locked = st.player.level < sp.unlockLevel;
      if (locked !== tile.classList.contains('locked')) { this.render(); return; }
      const buy = tile.querySelector('.tile-buy');
      const reason = g.cannotBuy(sp);
      const key = `${locked}|${reason}`;
      if (buy.dataset.key === key) continue;
      buy.dataset.key = key;
      buy.innerHTML = '';
      if (locked) {
        buy.innerHTML = `<span class="lock-note">${ICONS.lock} Unlocks at level ${sp.unlockLevel}</span>`;
        continue;
      }
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-buy';
      btn.innerHTML = `${priceHtml(sp.price)}<span class="buy-word">Buy</span>`;
      btn.disabled = !!reason;
      if (reason) btn.title = reason;
      btn.addEventListener('click', async () => {
        const f = await buyWithCare(g, sp.id, this.sex);
        if (f) {
          this.close();
          g.toasts.show(`Welcome to the lagoon, ${f.name}!`, { icon: 'star', tone: 'good', kind: 'quiet' });
          setTimeout(() => { if (g.fishById(f.id)) g.select(f); }, 700);
        }
      });
      buy.appendChild(btn);
      if (reason && reason !== 'Your tank is full') {
        const why = document.createElement('small');
        why.className = 'buy-why';
        why.textContent = reason;
        buy.appendChild(why);
      }
    }
  }
}
