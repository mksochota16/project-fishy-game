/**
 * Fish shop: a catalogue of species tiles. Locked species show as silhouettes
 * with the level that unlocks them, so there is always something to look forward to.
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { SPECIES, RARITY } from '../data/species.js';
import { TREASURES } from '../data/economy.js';
import { formatDuration } from '../sim/fish.js';
import { drawPortrait } from './portrait.js';

const speedLabel = (s) => (s < 35 ? 'Slow' : s < 55 ? 'Steady' : s < 75 ? 'Quick' : 'Speedy');
const plural = (name) => (name.endsWith('s') ? name : name.endsWith('y') ? name : `${name}s`);

export class ShopPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'shop-panel', title: 'Fish shop', wide: true });
    this.sex = null; // null = surprise
    this.liveMs = 800;
    this.head.innerHTML = `
      <span class="sp-cap"></span>
      <div class="seg" role="radiogroup" aria-label="Choose male or female">
        <button data-sex="" class="on" role="radio" aria-checked="true">Surprise</button>
        <button data-sex="m" role="radio" aria-checked="false" aria-label="Male">${ICONS.male}</button>
        <button data-sex="f" role="radio" aria-checked="false" aria-label="Female">${ICONS.female}</button>
      </div>`;
    this.head.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
      this.sex = b.dataset.sex || null;
      this.head.querySelectorAll('.seg button').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-checked', String(x === b));
      });
    }));
    this.tiles = new Map();
  }

  onOpen() {
    if (this.game.flags.shopNew) {
      this.game.flags.shopNew = false;
      this.game.hud.syncBadges();
    }
  }

  render() {
    const st = this.game.state;
    this.body.innerHTML = '';
    this.tiles.clear();
    const banner = document.createElement('p');
    banner.className = 'note note-warn shop-full';
    banner.textContent = 'Your tank is full. Sell a fish, or upgrade the tank to make room.';
    this.body.appendChild(banner);
    const grid = document.createElement('div');
    grid.className = 'tile-grid';
    for (const sp of SPECIES.filter((s) => !s.breedingOnly)) {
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
      for (const txt of rows) { const li = document.createElement('li'); li.textContent = txt; stats.appendChild(li); }
      drawPortrait(tile.querySelector('canvas'), sp, { silhouette: locked });
      grid.appendChild(tile);
      this.tiles.set(sp.id, tile);
    }
    this.body.appendChild(grid);
    this.refresh();
  }

  /** Update prices/buttons/capacity without rebuilding the tiles. */
  refresh() {
    const g = this.game, st = g.state;
    this.head.querySelector('.sp-cap').textContent = `${st.fish.length}/${g.fishCapacity()} fish`;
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
      btn.innerHTML = `<span class="price">${ICONS.coin}<b>${sp.price.coins}</b></span>` +
        (sp.price.pearls ? `<span class="price">${ICONS.pearl}<b>${sp.price.pearls}</b></span>` : '') +
        '<span class="buy-word">Buy</span>';
      btn.disabled = !!reason;
      if (reason) btn.title = reason;
      btn.addEventListener('click', () => {
        const f = g.buyFish(sp.id, this.sex);
        if (f) {
          this.close();
          g.toasts.show(`Welcome to the lagoon, ${f.name}!`, { icon: 'star', tone: 'good' });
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
