/**
 * Bag: collected treasures that can be sold for coins.
 * (Food packs join the bag when premium foods arrive.)
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { TREASURES, ITEM_ORDER } from '../data/economy.js';
import { drawTreasureIcon } from './portrait.js';

export class InventoryPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'bag-panel', title: 'Bag' });
    this.liveMs = 1000;
    this.extraSections = []; // other modules (food packs) can add sections: () => Node|null
  }

  render() {
    const st = this.game.state;
    this.body.innerHTML = '';
    for (const section of this.extraSections) {
      const node = section();
      if (node) this.body.appendChild(node);
    }
    const sec = document.createElement('section');
    sec.className = 'set-section';
    sec.innerHTML = '<h3>Treasures</h3>';
    const kinds = ITEM_ORDER.filter((k) => st.inventory[k] > 0);
    if (!kinds.length) {
      const p = document.createElement('p');
      p.className = 'note';
      p.textContent = 'Grown-up fish drop treasures on the sand. Tap them to collect, then sell them here for coins.';
      sec.appendChild(p);
    } else {
      const ul = document.createElement('ul');
      ul.className = 'item-list';
      let total = 0;
      for (const k of kinds) {
        const def = TREASURES[k];
        const n = st.inventory[k];
        total += n * def.sell;
        const li = document.createElement('li');
        li.className = 'item-row';
        li.innerHTML = `
          <canvas width="80" height="80" class="item-icon"></canvas>
          <div class="item-info"><b></b><small></small></div>
          <div class="item-actions">
            <button class="btn btn-small sell-one">Sell 1</button>
          </div>`;
        drawTreasureIcon(li.querySelector('canvas'), k);
        li.querySelector('b').textContent = `${def.name} ×${n}`;
        li.querySelector('small').textContent = `${def.sell} coins each`;
        li.querySelector('.sell-one').addEventListener('click', () => this.sell(k, 1));
        ul.appendChild(li);
      }
      sec.appendChild(ul);
      const all = document.createElement('button');
      all.className = 'btn btn-primary sell-all';
      all.innerHTML = `Sell everything for <span class="price">${ICONS.coin}<b>${total}</b></span>`;
      all.addEventListener('click', () => {
        let coins = 0;
        for (const k of kinds) coins += this.game.sellItem(k, st.inventory[k] || 0);
        this.game.toasts.show(`Sold your treasures for ${coins} coins`, { icon: 'coin', tone: 'good', kind: 'quiet' });
        this.render();
      });
      sec.appendChild(all);
    }
    this.body.appendChild(sec);
    this.lastKey = JSON.stringify(st.inventory);
  }

  sell(kind, n) {
    const coins = this.game.sellItem(kind, n);
    if (coins) this.game.toasts.show(`Sold for ${coins} coins`, { icon: 'coin', tone: 'good', kind: 'quiet' });
    this.render();
  }

  refresh() {
    if (JSON.stringify(this.game.state.inventory) !== this.lastKey) this.render();
  }
}
