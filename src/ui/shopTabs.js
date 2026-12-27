/**
 * Shop tabs other than fish: decorations (with storage), premium food packs,
 * and the tank (capacity upgrades, auto-feeder, themes).
 */
import { ICONS } from './icons.js';
import { DECOR_ITEMS, DECOR_CATEGORIES, DECOR_BY_TYPE, decorRefund } from '../data/decor.js';
import { CAP_UPGRADES, AUTO_FEEDER, THEMES_INFO, PREMIUM_FOODS } from '../data/upgrades.js';
import { drawDecorIcon, drawThemeSwatch, drawFoodIcon } from './portrait.js';

export function priceHtml(price) {
  if (!price) return '';
  return (price.coins ? `<span class="price">${ICONS.coin}<b>${price.coins}</b></span>` : '') +
    (price.pearls ? `<span class="price">${ICONS.pearl}<b>${price.pearls}</b></span>` : '');
}

/**
 * A buy button that keeps itself in sync with what the player can afford.
 * `state()` returns { label, price, reason, done }.
 */
function liveButton(panel, container, state, onClick) {
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary btn-buy';
  const why = document.createElement('small');
  why.className = 'buy-why';
  container.append(btn, why);
  btn.addEventListener('click', () => { onClick(); panel.refresh(); });
  let lastKey = '';
  const sync = () => {
    const s = state();
    const key = JSON.stringify(s);
    if (key === lastKey) return;
    lastKey = key;
    if (s.done) {
      btn.hidden = true;
      why.textContent = s.done;
      why.className = 'buy-why done';
      return;
    }
    btn.hidden = false;
    why.className = 'buy-why';
    btn.innerHTML = `${priceHtml(s.price)}<span class="buy-word">${s.label || 'Buy'}</span>`;
    btn.disabled = !!s.reason;
    why.textContent = s.reason && !s.locked ? s.reason : '';
  };
  panel.refreshers.push(sync);
  return btn;
}

function section(title, note = '') {
  const sec = document.createElement('section');
  sec.className = 'shop-section';
  const h = document.createElement('h3');
  h.textContent = title;
  sec.appendChild(h);
  if (note) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = note;
    sec.appendChild(p);
  }
  return sec;
}

// ---------- decor ----------

export function renderDecorTab(panel) {
  const g = panel.game, st = g.state, tank = g.tank;

  const bar = document.createElement('div');
  bar.className = 'shop-bar';
  bar.innerHTML = `<span class="sp-cap"></span><button class="btn btn-small go-decorate">${ICONS.brush}<span>Arrange tank</span></button>`;
  bar.querySelector('.go-decorate').addEventListener('click', () => { panel.close(); g.decorate.enter(); });
  panel.body.appendChild(bar);
  panel.refreshers.push(() => {
    bar.querySelector('.sp-cap').textContent = `${st.decor.length}/${tank.decorCapacity()} decorations`;
  });

  // storage first: things you already own
  const stored = Object.entries(st.decorStore).filter(([, n]) => n > 0);
  if (stored.length) {
    const sec = section('In storage', 'Decorations you own but have not placed. Place them in the tank or sell them back for half price.');
    const ul = document.createElement('ul');
    ul.className = 'item-list';
    for (const [type, n] of stored) {
      const def = DECOR_BY_TYPE[type];
      const li = document.createElement('li');
      li.className = 'item-row';
      li.innerHTML = `<canvas width="80" height="80" class="item-icon"></canvas>
        <div class="item-info"><b></b><small></small></div>
        <div class="item-actions"><button class="btn btn-small sell">Sell</button><button class="btn btn-primary btn-small place">Place</button></div>`;
      drawDecorIcon(li.querySelector('canvas'), type);
      li.querySelector('b').textContent = `${def.name} ×${n}`;
      li.querySelector('small').textContent = `Sells for ${decorRefund(type)} coins`;
      li.querySelector('.place').addEventListener('click', () => {
        const item = tank.placeFromStore(type);
        if (item) {
          panel.close();
          g.decorate.enter();
          g.decorate.select(item);
        }
      });
      li.querySelector('.sell').addEventListener('click', () => {
        const coins = tank.sellStored(type);
        if (coins) g.toasts.show(`Sold ${def.name.toLowerCase()} for ${coins} coins`, { icon: 'coin', tone: 'good', ms: 2000 });
        panel.render();
      });
      ul.appendChild(li);
    }
    sec.appendChild(ul);
    panel.body.appendChild(sec);
  }

  for (const cat of DECOR_CATEGORIES) {
    const sec = section(cat.label);
    const grid = document.createElement('div');
    grid.className = 'tile-grid tile-grid-small';
    for (const def of DECOR_ITEMS.filter((d) => d.category === cat.id)) {
      const locked = st.player.level < def.level;
      const tile = document.createElement('article');
      tile.className = `tile tile-small${locked ? ' locked' : ''}`;
      tile.innerHTML = `<div class="tile-art"><canvas width="200" height="150"></canvas></div>
        <div class="tile-main"><h3></h3><p class="tile-desc"></p><div class="tile-buy"></div></div>`;
      tile.querySelector('h3').textContent = locked ? '???' : def.name;
      tile.querySelector('.tile-desc').textContent = locked ? '' : def.desc;
      drawDecorIcon(tile.querySelector('canvas'), def.type, { silhouette: locked });
      const buy = tile.querySelector('.tile-buy');
      if (locked) {
        buy.innerHTML = `<span class="lock-note">${ICONS.lock} Level ${def.level}</span>`;
      } else {
        liveButton(panel, buy, () => ({ price: def.price, reason: tank.cannotAfford(def.price, def.level) }), () => {
          const res = tank.buyDecor(def.type);
          if (res && res !== true) {
            g.toasts.show(`${def.name} placed! Drag it where you like.`, { icon: 'star', tone: 'good' });
            panel.close();
            g.decorate.enter();
            g.decorate.select(res);
          } else if (res === true) {
            panel.render();
          }
        });
      }
      grid.appendChild(tile);
    }
    sec.appendChild(grid);
    panel.body.appendChild(sec);
  }
}

// ---------- food ----------

export function renderFoodTab(panel) {
  const g = panel.game, st = g.state, tank = g.tank;
  const intro = section('Fish food', 'Basic flakes are always free. Premium foods come in packs. Choose them from the Food button while feeding.');
  panel.body.appendChild(intro);
  const ul = document.createElement('ul');
  ul.className = 'item-list food-list';
  for (const pf of PREMIUM_FOODS) {
    const locked = st.player.level < pf.level;
    const li = document.createElement('li');
    li.className = `item-row item-row-tall${locked ? ' locked' : ''}`;
    li.innerHTML = `<canvas width="80" height="80" class="item-icon"></canvas>
      <div class="item-info"><b></b><small class="desc"></small><small class="own"></small></div>
      <div class="item-actions item-actions-col"></div>`;
    drawFoodIcon(li.querySelector('canvas'), locked ? ['#9cc7d4', '#b6d8e2', '#8ab9c8'] : pf.colors);
    li.querySelector('b').textContent = locked ? 'Mystery food' : `${pf.name} (pack of ${pf.pack})`;
    li.querySelector('.desc').textContent = locked ? '' : pf.desc;
    const own = li.querySelector('.own');
    const actions = li.querySelector('.item-actions');
    if (locked) {
      actions.innerHTML = `<span class="lock-note">${ICONS.lock} Level ${pf.level}</span>`;
    } else {
      panel.refreshers.push(() => { own.textContent = `You have ${st.foods[pf.id] || 0}`; });
      liveButton(panel, actions, () => ({ price: pf.price, reason: tank.cannotAfford(pf.price, pf.level) }), () => tank.buyFoodPack(pf.id));
    }
    ul.appendChild(li);
  }
  intro.appendChild(ul);
}

// ---------- tank ----------

export function renderTankTab(panel) {
  const g = panel.game, st = g.state, tank = g.tank;

  const up = section('Upgrades');
  const ul = document.createElement('ul');
  ul.className = 'item-list';
  for (const key of Object.keys(CAP_UPGRADES)) {
    const u = CAP_UPGRADES[key];
    const li = document.createElement('li');
    li.className = 'item-row';
    li.innerHTML = `<span class="item-icon icon-box">${key === 'fishCap' ? ICONS.tank : ICONS.brush}</span>
      <div class="item-info"><b></b><small></small></div><div class="item-actions item-actions-col"></div>`;
    li.querySelector('b').textContent = u.name;
    const small = li.querySelector('small');
    panel.refreshers.push(() => {
      const next = tank.nextCap(key);
      small.textContent = next ? `${next.from} → ${next.to} ${u.unit}` : `Maximum: ${u.steps[u.steps.length - 1]} ${u.unit}`;
    });
    liveButton(panel, li.querySelector('.item-actions'), () => {
      const next = tank.nextCap(key);
      if (!next) return { done: 'Fully upgraded' };
      return { price: next, label: 'Upgrade', reason: tank.cannotAfford(next, next.level) };
    }, () => tank.buyCap(key));
    ul.appendChild(li);
  }
  // auto-feeder
  const af = document.createElement('li');
  af.className = 'item-row';
  af.innerHTML = `<span class="item-icon icon-box">${ICONS.food}</span>
    <div class="item-info"><b>${AUTO_FEEDER.name}</b><small></small></div><div class="item-actions item-actions-col"></div>`;
  af.querySelector('small').textContent = AUTO_FEEDER.desc;
  const afActions = af.querySelector('.item-actions');
  liveButton(panel, afActions, () => {
    if (st.upgrades.autoFeeder) return { done: ' ' };
    return { price: AUTO_FEEDER.price, reason: tank.cannotAfford(AUTO_FEEDER.price, AUTO_FEEDER.level) };
  }, () => tank.buyAutoFeeder());
  const toggle = document.createElement('label');
  toggle.className = 'switch';
  toggle.innerHTML = '<input type="checkbox"><span class="switch-ui"></span><span class="switch-text">On</span>';
  const cb = toggle.querySelector('input');
  cb.addEventListener('change', () => tank.setAutoFeed(cb.checked));
  afActions.appendChild(toggle);
  panel.refreshers.push(() => {
    toggle.hidden = !st.upgrades.autoFeeder;
    cb.checked = !!st.settings.autoFeed;
    toggle.querySelector('.switch-text').textContent = cb.checked ? 'On' : 'Off';
  });
  ul.appendChild(af);
  up.appendChild(ul);
  panel.body.appendChild(up);

  // themes
  const th = section('Tank themes', 'Change the colour of the water and sand. Themes you own can be switched any time.');
  const grid = document.createElement('div');
  grid.className = 'tile-grid tile-grid-small';
  for (const t of THEMES_INFO) {
    const locked = st.player.level < t.level;
    const tile = document.createElement('article');
    tile.className = `tile tile-small theme-tile${locked ? ' locked' : ''}`;
    tile.innerHTML = `<div class="tile-art"><canvas width="200" height="120"></canvas></div>
      <div class="tile-main"><h3></h3><p class="tile-desc"></p><div class="tile-buy"></div></div>`;
    tile.querySelector('h3').textContent = t.name;
    tile.querySelector('.tile-desc').textContent = t.desc;
    drawThemeSwatch(tile.querySelector('canvas'), t.id);
    const buy = tile.querySelector('.tile-buy');
    if (locked) {
      buy.innerHTML = `<span class="lock-note">${ICONS.lock} Level ${t.level}</span>`;
    } else {
      const use = document.createElement('button');
      use.className = 'btn btn-small use-theme';
      use.addEventListener('click', () => { tank.useTheme(t.id); panel.refresh(); });
      buy.appendChild(use);
      liveButton(panel, buy, () => {
        if (st.themesOwned.includes(t.id)) return { done: ' ' };
        return { price: t.price, reason: tank.cannotAfford(t.price, t.level) };
      }, () => tank.buyTheme(t.id));
      panel.refreshers.push(() => {
        const owned = st.themesOwned.includes(t.id);
        const current = st.theme === t.id;
        use.hidden = !owned;
        use.disabled = current;
        use.textContent = current ? 'In use' : 'Use';
        tile.classList.toggle('current', current);
      });
    }
    grid.appendChild(tile);
  }
  th.appendChild(grid);
  panel.body.appendChild(th);
}
