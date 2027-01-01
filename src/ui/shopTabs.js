/**
 * Shop tabs other than fish: decorations (with storage), premium food packs,
 * the tank (capacity upgrades, themes) and helpers.
 */
import { homeBonus, dwellersIn } from '../sim/waterLife.js';
import { ENV, ENV_KEYS, GEAR, ENV_LEVEL, watersOf } from '../data/environment.js';
import { harmedBy, fansOf, nameList } from '../sim/company.js';
import { confirmDialog } from './dialogs.js';
import { ICONS } from './icons.js';
import { DECOR_ITEMS, DECOR_CATEGORIES, DECOR_BY_TYPE, decorRefund } from '../data/decor.js';
import { CAP_UPGRADES, THEMES_INFO, PREMIUM_FOODS, STAT_FOODS } from '../data/upgrades.js';
import { tankCount, activeIndex, activeName, tankUsed, tankFishCap } from '../sim/tanks.js';
import { FISH_CAP_STEPS } from '../data/economy.js';
import { HELPERS, HELPER_GROUPS, HELPER_BY_ID } from '../data/helpers.js';
import { drawHelperIcon } from '../render/helperArt.js';
import { MEDICINE } from '../sim/illness.js';
import { SPA, TREAT, LESSON, spaPrice, spaBlocked, spaDay } from '../data/care.js';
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
        if (coins) g.toasts.show(`Sold ${def.name.toLowerCase()} for ${coins} coins`, { icon: 'coin', tone: 'good', kind: 'quiet' });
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
            g.toasts.show(`${def.name} placed! Drag it where you like.`, { icon: 'star', tone: 'good', kind: 'quiet' });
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

/** Rows for foods sold in packs. */
function foodList(panel, foods) {
  const g = panel.game, st = g.state, tank = g.tank;
  const ul = document.createElement('ul');
  ul.className = 'item-list food-list';
  for (const pf of foods) {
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
  return ul;
}

export function renderFoodTab(panel) {
  const g = panel.game, st = g.state, tank = g.tank;
  const intro = section('Fish food', 'Basic flakes are always free. Premium foods come in packs. Choose them from the Food button while feeding. Love krill can also go to one fish: tap it, then Boost.');
  panel.body.appendChild(intro);
  intro.appendChild(foodList(panel, PREMIUM_FOODS));
  const special = section('Special foods', 'For one fish at a time: tap a fish, then Boost. A fish can have one boost at a time.');
  special.appendChild(foodList(panel, STAT_FOODS));
  panel.body.appendChild(special);

  // care: medicine
  const care = section('Fish care', 'Fish can fall ill if they go hungry for long or the tank gets dirty. One dose of medicine cures any illness.');
  const cl = document.createElement('ul');
  cl.className = 'item-list';
  const li = document.createElement('li');
  li.className = 'item-row';
  li.innerHTML = `<span class="item-icon icon-box med-icon">${ICONS.medicine}</span>
    <div class="item-info"><b></b><small class="desc"></small><small class="own"></small></div>
    <div class="item-actions item-actions-col"></div>`;
  li.querySelector('b').textContent = `${MEDICINE.name} (${MEDICINE.pack} doses)`;
  li.querySelector('.desc').textContent = MEDICINE.desc;
  const own = li.querySelector('.own');
  panel.refreshers.push(() => { own.textContent = `You have ${st.medicine || 0}`; });
  liveButton(panel, li.querySelector('.item-actions'), () => ({ price: MEDICINE.price, reason: tank.cannotAfford(MEDICINE.price, MEDICINE.level) }), () => g.hospital.buyMedicine());
  cl.appendChild(li);
  if (st.player.level >= SPA.level) {
    const spa = document.createElement('li');
    spa.className = 'item-row';
    spa.innerHTML = `<span class="item-icon icon-box med-icon">${ICONS.sparkle}</span>
      <div class="item-info"><b>Spa day</b><small class="desc">Every fish gets pampered: fun fills right up. Once every 22 minutes.</small></div>
      <div class="item-actions item-actions-col"></div>`;
    liveButton(panel, spa.querySelector('.item-actions'), () => ({ price: { coins: spaPrice(st) }, reason: spaBlocked(st) }), () => {
      if (spaDay(g)) g.toasts.show('Spa day! Your fish are having a wonderful time.', { icon: 'sparkle', tone: 'good', kind: 'quiet' });
    });
    cl.appendChild(spa);
  }
  care.appendChild(cl);
  if (st.player.level >= TREAT.level) {
    const tip = document.createElement('p');
    tip.className = 'note';
    tip.textContent = st.player.level >= LESSON.level
      ? 'Friendship treats and trick lessons are in each fish\'s panel: tap a fish to give one.'
      : 'Friendship treats are in each fish\'s panel: tap a fish to give one.';
    care.appendChild(tip);
  }
  panel.body.appendChild(care);
}


// ---------- tank ----------

/** Temperature, light, current and depth of the tank on screen. */
function envSection(panel, tanks) {
  const g = panel.game, st = g.state, locked = st.player.level < ENV_LEVEL;
  const sec = section(tanks > 1 ? `Water in ${activeName(st)}` : 'Water', locked ? `Unlocks at level ${ENV_LEVEL}: icy, dark, fast or deep tanks for very special fish.`
    : 'Some fish can only live in special water. Buy equipment for this tank once, then switch as often as you like. Ordinary fish are never harmed, but like normal water best.');
  if (locked) return sec;
  const ul = document.createElement('ul');
  ul.className = 'item-list';
  for (const key of ENV_KEYS) {
    const e = ENV[key], li = document.createElement('li');
    li.className = 'item-row env-row';
    li.innerHTML = `<div class="item-info"><b></b></div><div class="seg" role="radiogroup"></div><div class="env-gear"></div>`;
    li.querySelector('b').textContent = e.name;
    const seg = li.querySelector('.seg');
    seg.setAttribute('aria-label', e.name);
    for (const l of e.levels) {
      const b = document.createElement('button');
      b.textContent = l[0].toUpperCase() + l.slice(1);
      b.setAttribute('role', 'radio');
      b.addEventListener('click', async () => {
        const need = e.gear[l];
        if (need && !st.env.gear.includes(need)) { g.toasts.show(`Buy the ${GEAR[need].name.toLowerCase()} first.`, { icon: 'lock', ms: 2200, kind: 'answer' }); return; }
        const hurt = harmedBy(st, activeIndex(st), { ...st.env, [key]: l });
        if (hurt.length && !await confirmDialog({ title: `${e.words[l][0].toUpperCase()}${e.words[l].slice(1)}?`, body: `${nameList(hurt)} can't live in that and would slowly die.`, confirm: 'Change it anyway', tone: 'danger' })) return;
        g.tank.setEnv(key, l);
        panel.refresh();
      });
      seg.appendChild(b);
      panel.refreshers.push(() => {
        const on = st.env[key] === l;
        b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
        b.classList.toggle('env-off', !!e.gear[l] && !st.env.gear.includes(e.gear[l]));
      });
    }
    for (const id of new Set(Object.values(e.gear))) {
      const box = document.createElement('div');
      liveButton(panel, box, () => (st.env.gear.includes(id) ? { done: `${GEAR[id].name}: installed` } : { price: { coins: GEAR[id].price }, label: GEAR[id].name, reason: g.tank.cannotAfford({ coins: GEAR[id].price }, ENV_LEVEL) }), () => g.tank.buyGear(id));
      li.querySelector('.env-gear').appendChild(box);
    }
    // who each setting is for: fish you can buy or have met
    const known = (sp) => (sp.breedingOnly ? st.discovered.includes(sp.id) : st.player.level >= sp.unlockLevel);
    for (const l of e.levels) {
      const fans = fansOf(key, l), names = fans.filter(known).map((sp) => sp.name), more = fans.length - names.length;
      if (!fans.length) continue;
      const p = document.createElement('p');
      p.className = 'env-who';
      p.innerHTML = '<b></b> <span></span>';
      p.firstChild.textContent = `${l[0].toUpperCase()}${l.slice(1)}:`;
      p.lastChild.textContent = names.length ? `${names.join(', ')}${more ? ` and ${more} more to discover` : ''}` : `${more} fish to discover`;
      li.appendChild(p);
    }
    ul.appendChild(li);
  }
  // the happy-home bonus, and who moved onto the sand
  const li = document.createElement('li');
  li.className = 'item-row env-home';
  li.innerHTML = `<span class="item-icon icon-box">${ICONS.heart}</span><div class="item-info"><b></b><small></small></div>`;
  panel.refreshers.push(() => {
    const b = homeBonus(st), here = watersOf(st.env).filter((w) => dwellersIn(st, w.id)).map((w) => w.dweller.name.toLowerCase());
    li.classList.toggle('on', b.on);
    li.querySelector('b').textContent = b.on ? 'Happy home: 15% more treasure' : 'Happy home bonus: 15% more treasure';
    li.querySelector('small').textContent = [b.on ? 'Everyone here loves this water.' : !b.special ? 'Give this tank special water, with at least three fish who all need or like it.'
      : b.strangers.length ? `Not everyone feels at home here: ${nameList(b.strangers)}.` : `Room for ${b.missing} more fish who love this water.`, here.length ? `On the sand: ${here.join(', ')}.` : ''].filter(Boolean).join(' ');
  });
  ul.prepend(li);
  sec.appendChild(ul);
  return sec;
}

export function renderTankTab(panel) {
  const g = panel.game, st = g.state, tank = g.tank;

  // tanks you own, and the next one for sale
  const tk = section('Your tanks', 'Each tank has its own fish, decorations and theme. Tanks you are not looking at rest as if the game were closed: nobody gets hungry or grows there, but treasures still pile up for you.');
  const tl = document.createElement('ul');
  tl.className = 'item-list tank-list';
  const n = tankCount(st);
  for (let i = 0; i < n; i++) {
    const li = document.createElement('li');
    li.className = 'item-row';
    li.innerHTML = `<span class="item-icon icon-box">${ICONS.tank}</span>
      <div class="item-info"><b></b><small></small></div><div class="item-actions"></div>`;
    li.querySelector('b').textContent = st.tanks?.[i]?.name || `Tank ${i + 1}`;
    const small = li.querySelector('small');
    const act = li.querySelector('.item-actions');
    const btn = document.createElement('button');
    btn.className = 'btn btn-small';
    act.appendChild(btn);
    btn.addEventListener('click', () => { if (g.switchTank(i)) panel.close(); });
    panel.refreshers.push(() => {
      const here = i === activeIndex(st);
      small.textContent = `${tankUsed(st, i)}/${tankFishCap(st, i)} fish${here ? ', on screen' : ''}`;
      btn.textContent = here ? 'On screen' : 'Go there';
      btn.disabled = here;
    });
    tl.appendChild(li);
  }
  const offer = tank.nextTank();
  if (offer) {
    const li = document.createElement('li');
    li.className = 'item-row';
    li.innerHTML = `<span class="item-icon icon-box">${ICONS.tank}</span>
      <div class="item-info"><b>Buy a new tank</b><small></small></div><div class="item-actions item-actions-col"></div>`;
    li.querySelector('small').textContent = `Tank ${offer.index + 1}: room for ${FISH_CAP_STEPS[0]} fish to start, up to ${FISH_CAP_STEPS[FISH_CAP_STEPS.length - 1]}. Each new tank costs more than the last.`;
    liveButton(panel, li.querySelector('.item-actions'), () => {
      const o = tank.nextTank();
      if (!o) return { done: 'Bought' };
      return { price: o, label: 'Buy', reason: tank.cannotAfford(o) };
    }, () => { if (tank.buyTank()) panel.render(); });
    tl.appendChild(li);
  }
  tk.appendChild(tl);
  panel.body.appendChild(tk);

  const up = section(n > 1 ? `Upgrades for ${activeName(st)}` : 'Upgrades');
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
  up.appendChild(ul);
  panel.body.appendChild(up);
  panel.body.appendChild(envSection(panel, n));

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

// ---------- helpers ----------

function switchEl(text = 'On') {
  const el = document.createElement('label');
  el.className = 'switch';
  el.innerHTML = `<input type="checkbox"><span class="switch-ui"></span><span class="switch-text">${text}</span>`;
  return el;
}

export function renderHelpersTab(panel) {
  const g = panel.game, st = g.state, hs = g.helpers, tank = g.tank;
  const intro = document.createElement('p');
  intro.className = 'note helpers-intro';
  intro.textContent = tankCount(st) > 1 ? `You are buying for ${activeName(st)}. Helpers live in one tank and stay there. They also work while you are away. Switch any of them off whenever you like.`
    : 'Helpers take care of chores while you play. Each one lives in the tank you buy it for and also works while you are away. Switch any of them off whenever you like.';
  panel.body.appendChild(intro);
  for (const grp of HELPER_GROUPS) {
    const sec = section(grp.title, grp.note);
    const ul = document.createElement('ul');
    ul.className = 'item-list';
    for (const h of HELPERS.filter((x) => x.group === grp.id)) {
      const li = document.createElement('li');
      li.className = 'item-row helper-row';
      li.innerHTML = `<canvas class="item-icon helper-icon" width="96" height="96"></canvas>
        <div class="item-info"><b></b><small class="hr-desc"></small><small class="hr-tier"></small><div class="hr-opts"></div></div>
        <div class="item-actions item-actions-col"></div>`;
      drawHelperIcon(li.querySelector('canvas').getContext('2d'), h.id, 96, 96);
      li.querySelector('b').textContent = h.name;
      li.querySelector('.hr-desc').textContent = h.desc + (h.needs ? ` Needs the ${HELPER_BY_ID[h.needs].name.toLowerCase()}.` : '');
      const tierEl = li.querySelector('.hr-tier');
      const actions = li.querySelector('.item-actions');
      liveButton(panel, actions, () => {
        const next = hs.nextTier(h.id);
        if (!next) return { done: h.tiers.length > 1 ? 'Fully upgraded' : ' ' };
        const owned = hs.ownedTier(h.id);
        const why = tank.cannotAfford(next.price, next.level);
        return { price: next.price, label: owned ? 'Upgrade' : 'Buy', reason: why, locked: st.player.level < next.level };
      }, () => hs.buy(h.id));
      if (h.more) {
        liveButton(panel, actions, () => {
          if (!hs.ownedTier(h.id)) return { done: ' ' };
          const price = hs.nextSnail();
          return price ? { price, label: 'Add a snail', reason: tank.cannotAfford(price) } : { done: `All ${h.more.length + 1} snails` };
        }, () => hs.addSnail());
      }
      const sw = switchEl();
      const cb = sw.querySelector('input');
      cb.addEventListener('change', () => { hs.setOn(h.id, cb.checked); panel.refresh(); });
      actions.appendChild(sw);
      // options (checkboxes)
      const optsEl = li.querySelector('.hr-opts');
      const optEls = (h.options || []).map((o) => {
        const lab = document.createElement('label');
        lab.className = 'hr-opt';
        lab.innerHTML = '<input type="checkbox"><span></span>';
        lab.querySelector('span').textContent = o.label;
        const box = lab.querySelector('input');
        box.addEventListener('change', () => hs.setOpt(h.id, o.id, box.checked));
        optsEl.appendChild(lab);
        return { o, lab, box };
      });
      panel.refreshers.push(() => {
        const owned = hs.ownedTier(h.id);
        const next = hs.nextTier(h.id);
        const lockedLvl = !owned && st.player.level < h.tiers[0].level;
        li.classList.toggle('locked', lockedLvl);
        tierEl.textContent = lockedLvl ? `Unlocks at level ${h.tiers[0].level}`
          : owned ? `${h.tiers.length > 1 ? `Tier ${owned}: ` : ''}${h.tiers[owned - 1].effect}${next ? ` · Next: ${next.effect.toLowerCase()} (level ${next.level})` : ''}`
            : h.tiers[0].effect;
        if (h.id === 'feeder' && hs.feederStatus()) tierEl.textContent += ` · ${hs.feederStatus()}`;
        if (h.more && owned) tierEl.textContent = `${hs.snailCount()} of ${h.more.length + 1} snails · ${tierEl.textContent}`;
        sw.hidden = !owned;
        const rec = hs.rec(h.id);
        cb.checked = !!rec?.on;
        sw.querySelector('.switch-text').textContent = cb.checked ? 'On' : 'Off';
        optsEl.hidden = !owned;
        for (const { o, lab, box } of optEls) {
          lab.hidden = !!o.tier && owned < o.tier;
          box.checked = hs.opt(h.id, o.id);
        }
      });
      ul.appendChild(li);
    }
    sec.appendChild(ul);
    panel.body.appendChild(sec);
  }
}
