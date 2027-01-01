/**
 * Premium food portions shown at the top of the Bag.
 */
import { PREMIUM_FOODS, STAT_FOODS } from '../data/upgrades.js';
import { drawFoodIcon } from './portrait.js';

export function addFoodSection(game) {
  const bag = game.inventory;
  bag.extraSections.push(() => {
    const st = game.state;
    const owned = [...PREMIUM_FOODS, ...STAT_FOODS].filter((f) => st.foods[f.id] > 0);
    const sec = document.createElement('section');
    sec.className = 'set-section';
    sec.innerHTML = '<h3>Food</h3>';
    const ul = document.createElement('ul');
    ul.className = 'item-list';
    const flakes = document.createElement('li');
    flakes.className = 'item-row';
    flakes.innerHTML = '<canvas width="80" height="80" class="item-icon"></canvas><div class="item-info"><b>Basic flakes</b><small>Free and unlimited</small></div>';
    drawFoodIcon(flakes.querySelector('canvas'), ['#e8833a', '#f2b14a', '#d8602f']);
    ul.appendChild(flakes);
    for (const pf of owned) {
      const li = document.createElement('li');
      li.className = 'item-row';
      li.innerHTML = `<canvas width="80" height="80" class="item-icon"></canvas>
        <div class="item-info"><b></b><small></small></div>
        <div class="item-actions"><button class="btn btn-small">Use</button></div>`;
      drawFoodIcon(li.querySelector('canvas'), pf.colors);
      li.querySelector('b').textContent = `${pf.name} ×${st.foods[pf.id]}`;
      li.querySelector('small').textContent = pf.desc;
      li.querySelector('button').addEventListener('click', () => {
        bag.close();
        if (pf.stat) { game.toasts.show('Tap a fish, then Boost', { icon: 'food', ms: 3000, kind: 'answer' }); return; }
        game.setTool('feed');
        game.setFoodType(pf.id);
        game.toasts.show(`Tap the water to drop ${pf.name.toLowerCase()}${pf.id === 'krill' ? ', or tap a fish, then Boost' : ''}`, { icon: 'food', ms: 2500, kind: 'answer' });
      });
      ul.appendChild(li);
    }
    sec.appendChild(ul);
    if (!owned.length) {
      const p = document.createElement('p');
      p.className = 'note';
      p.textContent = 'Premium foods give special boosts. Find them in the Shop under Food.';
      sec.appendChild(p);
    }
    return sec;
  });
  // keep the bag fresh when portions change
  const origRefresh = bag.refresh.bind(bag);
  bag.refresh = () => {
    const key = JSON.stringify(game.state.foods);
    if (key !== bag.lastFoodKey) { bag.lastFoodKey = key; bag.render(); return; }
    origRefresh();
  };
}
