/**
 * Tank actions: decorations (buy, place, store, flip, sell), capacity upgrades,
 * themes, the auto-feeder and premium food packs. Also runs the auto-feeder.
 */
import { rand } from '../core/rng.js';
import { DECOR_BY_TYPE, decorRefund, XP_DECOR } from '../data/decor.js';
import { decorCapacity } from '../data/economy.js';
import { CAP_UPGRADES, AUTO_FEEDER, THEME_BY_ID, PREMIUM_BY_ID } from '../data/upgrades.js';
import { HUNGRY_AT } from './fish.js';
import { newId } from './fish.js';

export const XP_UPGRADE = 20;
export const XP_THEME = 25;

export class Tank {
  constructor(game) {
    this.game = game;
    this.feederTimer = 10;
    game.systems.push(this);
    game.events.on('state:loaded', (st) => game.renderer.setTheme(st.theme));
  }

  get state() { return this.game.state; }

  /** null if affordable and unlocked, otherwise a short reason. */
  cannotAfford(price, level = 1) {
    const p = this.state.player;
    if (p.level < level) return `Unlocks at level ${level}`;
    if (p.coins < (price?.coins || 0)) return 'Not enough coins';
    if (p.pearls < (price?.pearls || 0)) return 'Not enough pearls';
    return null;
  }

  pay(price) {
    const p = this.state.player;
    p.coins -= price?.coins || 0;
    p.pearls -= price?.pearls || 0;
  }

  fail(reason) {
    this.game.toasts.show(reason, { icon: 'warn', tone: 'warn' });
    return false;
  }

  changed() {
    this.game.invalidateDecor();
    this.game.events.emit('decor:changed');
    this.game.events.emit('save:request');
  }

  // ---------- decorations ----------

  decorCapacity() { return decorCapacity(this.state); }
  decorFull() { return this.state.decor.length >= this.decorCapacity(); }
  storedCount() { return Object.values(this.state.decorStore).reduce((a, b) => a + b, 0); }

  /** Find a spot on the seabed with the most room around it. */
  freeSpot() {
    const xs = this.state.decor.map((d) => d.x);
    let best = 0.5, bestGap = -1;
    for (let i = 0; i < 24; i++) {
      const x = rand(0.08, 0.92);
      const gap = xs.length ? Math.min(...xs.map((o) => Math.abs(o - x))) : 1;
      if (gap > bestGap) { best = x; bestGap = gap; }
    }
    return best;
  }

  placeNew(type, at = null) {
    const item = {
      id: newId(),
      type,
      x: at?.x ?? this.freeSpot(),
      d: at?.d ?? rand(0.2, 0.8),
      seed: Math.floor(rand(1, 999)),
      flip: Math.random() < 0.5,
    };
    this.state.decor.push(item);
    this.changed();
    return item;
  }

  buyDecor(type) {
    const def = DECOR_BY_TYPE[type];
    const why = this.cannotAfford(def.price, def.level);
    if (why) return this.fail(why);
    this.pay(def.price);
    this.game.xp(XP_DECOR);
    let item = null;
    if (this.decorFull()) {
      this.state.decorStore[type] = (this.state.decorStore[type] || 0) + 1;
      this.game.toasts.show(`${def.name} went into storage: your tank has no free decoration space.`, { icon: 'chest', ms: 5000 });
      this.game.events.emit('save:request');
    } else {
      item = this.placeNew(type);
    }
    this.game.events.emit('decor:bought', type, item);
    return item || true;
  }

  placeFromStore(type) {
    if (!this.state.decorStore[type]) return null;
    if (this.decorFull()) return this.fail('No free decoration space. Store something first, or upgrade.');
    this.state.decorStore[type]--;
    if (!this.state.decorStore[type]) delete this.state.decorStore[type];
    return this.placeNew(type);
  }

  storeDecor(item) {
    const i = this.state.decor.indexOf(item);
    if (i < 0) return;
    this.state.decor.splice(i, 1);
    this.state.decorStore[item.type] = (this.state.decorStore[item.type] || 0) + 1;
    this.changed();
  }

  sellStored(type) {
    if (!this.state.decorStore[type]) return 0;
    this.state.decorStore[type]--;
    if (!this.state.decorStore[type]) delete this.state.decorStore[type];
    const coins = decorRefund(type);
    this.state.player.coins += coins;
    this.state.stats.earned += coins;
    this.game.events.emit('save:request');
    return coins;
  }

  flipDecor(item) {
    item.flip = !item.flip;
    this.changed();
  }

  // ---------- upgrades ----------

  capStep(key) { return this.state.upgrades[key] || 0; }

  nextCap(key) {
    const u = CAP_UPGRADES[key];
    const step = this.capStep(key);
    if (step >= u.prices.length) return null;
    return { ...u.prices[step], from: u.steps[step], to: u.steps[step + 1] };
  }

  buyCap(key) {
    const next = this.nextCap(key);
    if (!next) return false;
    const why = this.cannotAfford(next, next.level);
    if (why) return this.fail(why);
    this.pay(next);
    this.state.upgrades[key] = this.capStep(key) + 1;
    this.game.xp(XP_UPGRADE);
    this.game.toasts.show(`Upgraded! Room for ${next.to} ${CAP_UPGRADES[key].unit} now.`, { icon: 'star', tone: 'good' });
    this.game.events.emit('upgrade:bought', key);
    this.game.events.emit('save:request');
    return true;
  }

  buyAutoFeeder() {
    if (this.state.upgrades.autoFeeder) return false;
    const why = this.cannotAfford(AUTO_FEEDER.price, AUTO_FEEDER.level);
    if (why) return this.fail(why);
    this.pay(AUTO_FEEDER.price);
    this.state.upgrades.autoFeeder = true;
    this.state.settings.autoFeed = true;
    this.game.xp(XP_UPGRADE);
    this.game.toasts.show('Auto-feeder installed! It sprinkles flakes when your fish get hungry.', { icon: 'food', tone: 'good', ms: 5000 });
    this.game.events.emit('upgrade:bought', 'autoFeeder');
    this.game.events.emit('save:request');
    return true;
  }

  setAutoFeed(on) {
    this.state.settings.autoFeed = !!on;
    this.game.events.emit('save:request');
  }

  // ---------- themes ----------

  buyTheme(id) {
    const th = THEME_BY_ID[id];
    if (!th || this.state.themesOwned.includes(id)) return false;
    const why = this.cannotAfford(th.price, th.level);
    if (why) return this.fail(why);
    this.pay(th.price);
    this.state.themesOwned.push(id);
    this.game.xp(XP_THEME);
    this.game.events.emit('theme:bought', id);
    this.useTheme(id);
    return true;
  }

  useTheme(id) {
    if (!this.state.themesOwned.includes(id)) return;
    this.state.theme = id;
    this.game.renderer.setTheme(id);
    this.game.toasts.show(`Theme changed to ${THEME_BY_ID[id].name}`, { icon: 'star', ms: 2200 });
    this.game.events.emit('save:request');
  }

  // ---------- premium food ----------

  buyFoodPack(id) {
    const pf = PREMIUM_BY_ID[id];
    const why = this.cannotAfford(pf.price, pf.level);
    if (why) return this.fail(why);
    this.pay(pf.price);
    this.state.foods[id] = (this.state.foods[id] || 0) + pf.pack;
    this.game.toasts.show(`Bought ${pf.pack} portions of ${pf.name.toLowerCase()}. Pick them from the Food button.`, { icon: 'food', tone: 'good', ms: 4500 });
    this.game.events.emit('food:bought', id);
    this.game.events.emit('save:request');
    return true;
  }

  /** Use one portion of premium food. Returns false when none are left. */
  usePortion(id) {
    const have = this.state.foods[id] || 0;
    if (have <= 0) return false;
    this.state.foods[id] = have - 1;
    if (!this.state.foods[id]) delete this.state.foods[id];
    this.game.events.emit('save:request');
    return true;
  }

  /** Apply a premium food's effect to the fish that ate it. */
  applyFoodEffect(fish, type) {
    const pf = PREMIUM_BY_ID[type];
    if (!pf) return;
    fish[pf.effect] = Math.max(fish[pf.effect] || 0, Date.now()) + pf.effectMin * 60000;
  }

  // ---------- auto-feeder ----------

  update(dt) {
    const st = this.state;
    if (!st.upgrades.autoFeeder || !st.settings.autoFeed) return;
    this.feederTimer -= dt;
    if (this.feederTimer > 0) return;
    this.feederTimer = AUTO_FEEDER.checkEverySec;
    const hungry = st.fish.filter((f) => f.hunger >= HUNGRY_AT - 10);
    if (!hungry.length || this.game.food.items.length > 10) return;
    const w = this.game.renderer.worldW;
    const n = Math.min(4, Math.ceil(hungry.length / 2) + 1);
    for (let i = 0; i < n; i++) this.game.food.drop(w * (0.15 + Math.random() * 0.7), 40, 'flakes', 3);
    this.game.events.emit('autofeeder:fed', hungry.length);
  }
}
