/**
 * Game orchestrator: owns state and systems, runs the simulation step,
 * routes input, and connects simulation events to UI feedback.
 */
import { checkHall } from './sim/hall.js';
import { BellaTrips } from './sim/bellaTrips.js';
import { EnvArt } from './render/envArt.js';
import { CompanySystem, wrongHome, ailing, holdGrace } from './sim/company.js';
import { workAway, awayLines, AWAY_MIN_MS } from './sim/helpersAway.js';
import { WELCOME_MIN_MS, grewText } from './ui/welcomeBack.js';
import { Events } from './core/events.js';
import { rand } from './core/rng.js';
import { SAND_Y } from './render/background.js';
import { FISH_BOUNDS } from './render/fishArt.js';
import { SPECIES_BY_ID } from './data/species.js';
import { XP, TREASURES, fishCapacity, fishSaleValue } from './data/economy.js';
import { createMotion, updateMotion, separate } from './sim/behaviour.js';
import {
  createFish, speciesOf, fishSize, drawSize, youthOf, updateNeeds, feed, wantsFood, growAway, distress, HUNGRY_AT,
  STAGE_LABEL,
} from './sim/fish.js';
import { ROT_DIRT } from './sim/food.js';
import { FoodSystem } from './sim/food.js';
import { TreasureSystem, catchUpTreasures, resetTreasureTimers } from './sim/treasures.js';
import { addXp } from './sim/progression.js';
import { traits } from './sim/genes.js';
import { BreedingSystem } from './sim/breeding.js';
import { Tank } from './sim/tank.js';
import { WellbeingSystem } from './sim/wellbeing.js';
import { FOODS } from './sim/food.js';
import { NewsPanel } from './ui/news.js';
import { Toasts } from './ui/toasts.js';
import { FishPanel } from './ui/fishPanel.js';
import { Hud } from './ui/hud.js';
import { TopBar } from './ui/topbar.js';
import { ShopPanel } from './ui/shop.js';
import { InventoryPanel } from './ui/inventory.js';
import { DecorateMode } from './ui/decorate.js';
import { SpongeTool } from './sim/sponge.js';
import { addFoodSection } from './ui/foodBag.js';
import { CollectionPanel } from './ui/collection.js';
import { PlayPanel } from './ui/play.js';
import { MinigameManager } from './minigames/manager.js';
import { ALL_GAMES } from './minigames/index.js';
import { BuddySystem } from './sim/buddy.js';
import { TrickSystem } from './sim/tricks.js';
import { ToySystem } from './sim/toys.js';
import { FeedTricks } from './sim/feedTricks.js';
import { HelperSystem } from './sim/helpers.js';
import { DayNight } from './sim/daynight.js';
import { recordFish, recordBred, rebuildDex } from './sim/dex.js';
import { FishdexPanel } from './ui/fishdex.js';
import { DailySystem } from './sim/daily.js';
import { ContestSystem } from './sim/contests.js';
import { WaterLife } from './sim/waterLife.js';
import { VisitorSystem } from './sim/visitors.js';
import { Tips } from './ui/tips.js';
import { renderDaily, renderContests, dailyKey, contestsKey } from './ui/playTabs.js';
import { renderQuests, renderAlbum, questsKey, albumKey } from './ui/playExtras.js';
import { PhotoSystem } from './sim/photos.js';
import { QuestSystem } from './sim/quests.js';
import { Hospital } from './sim/illness.js';
import { allFish, swapTank, moveFishTo, activeName, activeIndex, tankOfFish, tankView, fishOfTank } from './sim/tanks.js';
import { syncFamily, checkRecords } from './sim/family.js';
import { OrderSystem } from './sim/orders.js';
import { renderOrders, ordersKey } from './ui/ordersTab.js';
import { FishManager } from './ui/fishManager.js';

const FOOD_SENSE_RADIUS = 520;   // world units a fish can notice food from
const TAP_SLOP = 12;             // css px of movement still counted as a tap

export class Game {
  constructor({ renderer, particles, timeScale = 1 }) {
    this.renderer = renderer;
    this.particles = particles;
    this.timeScale = timeScale;
    this.events = new Events();
    this.food = new FoodSystem();
    this.treasures = new TreasureSystem(this);
    this.state = null;
    this.dying = [];
    this.tool = null;
    this.selectedId = null;
    this.paused = false;
    this._decorSorted = null;
    this.panels = [];
    this.systems = [];       // extra per-frame systems (breeding, eggs, …) registered by later modules
    this.drawBehindFish = []; // extra draw hooks (eggs, …)
    this.drawAboveFish = [];  // extra draw hooks (hearts, …)
    this.drawAfterDecor = []; // decorate-mode highlights
    this.drawOnGlass = [];    // algae and other things on the front glass
    this.foodType = 'flakes';

    this.toasts = new Toasts({ busy: () => !!this.minigames?.busy, news: (text, opts) => this.news?.add(text, opts) });
    this.topbar = new TopBar(this);
    this.panel = this.registerPanel(new FishPanel(this));
    this.shop = this.registerPanel(new ShopPanel(this));
    this.inventory = this.registerPanel(new InventoryPanel(this));
    this.news = this.registerPanel(new NewsPanel(this));
    this.hud = new Hud(this);
    this.breeding = new BreedingSystem(this);
    this.tank = new Tank(this);
    this.wellbeing = new WellbeingSystem(this);
    // uneaten food rots on the sand and feeds the algae (the filter helps)
    this.food.onRot = (item) => {
      if (!this.state || item.auto) return;
      if (!this.minigames.active) this.state.cleanliness = Math.max(0, this.state.cleanliness - ROT_DIRT * this.wellbeing.filter);
      this.state.flags.rotted = (this.state.flags.rotted || 0) + 1;
      this.events.emit('food:rotted');
    };
    new HelperSystem(this); // sets this.helpers
    new Hospital(this);     // sets this.hospital
    this.decorate = new DecorateMode(this);
    addFoodSection(this);
    new SpongeTool(this); // sets this.sponge
    this.collection = this.registerPanel(new CollectionPanel(this));
    this.minigames = new MinigameManager(this);
    for (const G of ALL_GAMES) this.minigames.register(G);
    new BuddySystem(this);
    this.tricks = new TrickSystem(this);
    new ToySystem(this); // sets this.toys
    new FeedTricks(this); // sets this.feedTricks
    new DayNight(this); // sets this.daynight
    new CompanySystem(this); // sets this.company
    new EnvArt(this);
    this.play = this.registerPanel(new PlayPanel(this));
    this.fishdex = this.registerPanel(new FishdexPanel(this));
    new DailySystem(this); // sets this.daily
    new ContestSystem(this); // sets this.contests
    new WaterLife(this); // sets this.waterLife
    new VisitorSystem(this); // sets this.visitors
    new BellaTrips(this); // sets this.bellaTrips
    new Tips(this); // sets this.tips
    new PhotoSystem(this); // sets this.photos
    new QuestSystem(this); // sets this.quests
    new OrderSystem(this); // sets this.orders
    this.play.addTab('orders', 'Orders', (el) => renderOrders(el, this));
    this.play.addTab('quests', 'Quests', (el) => renderQuests(el, this));
    this.play.addTab('daily', 'Daily', (el) => renderDaily(el, this));
    this.play.addTab('contests', 'Contests', (el) => renderContests(el, this));
    this.play.addTab('album', 'Album', (el) => renderAlbum(el, this));
    this.play.extraKey = () => dailyKey(this.state) + contestsKey(this.state) + questsKey(this.state) + albumKey(this.state) + (this.play.tab === 'orders' ? ordersKey(this.state) : '');
    this.events.on('egg:hatched', (f) => { recordBred(this.state, f.speciesId); this.records(f, true); this.perfect(); });
    this.events.on('fish:bred', () => syncFamily(this.state));
    this.events.on('fish:grew', (f, stage) => { if (stage === 'adult') this.records(f, !!f.kin); });
    this.events.on('fish:bought', (f) => { this.records(f); this.perfect(); });
    this.manager = this.registerPanel(new FishManager(this));
    this.inputCapture = null; // a running minigame takes all taps
    this.onPanelClosed = () => { this.selectedId = null; };

    this.bindEvents();
    this.bindInput();
  }

  // ---------- panels ----------

  registerPanel(p) { this.panels.push(p); return p; }

  /** Close every side panel except those in `keep`. */
  closePanels(...keep) {
    for (const p of this.panels) if (!keep.includes(p) && p.isOpen) p.close();
  }

  /** Keep body classes in sync so toasts stay centred over the visible water. */
  syncPanels() {
    const open = this.panels.filter((p) => p.isOpen && !p.folded);
    document.body.classList.toggle('panel-open', open.length > 0);
    document.body.classList.toggle('panel-wide-open', open.some((p) => p.wide));
  }

  // ---------- state helpers ----------

  fishById(id) { return this.state.fish.find((f) => f.id === id); }

  /** Replace the whole game state (new game, load, import, restore). */
  loadState(state, { fresh = false } = {}) {
    this.closePanels();
    this.toasts.clear();
    this.state = state;
    this.food.items.length = 0;
    this.dying.length = 0;
    this.selectedId = null;
    for (const f of state.fish) f.m = createMotion(this.renderer.worldW, drawSize(f));
    rebuildDex(state);
    if (fresh) { resetTreasureTimers(state); for (const t of state.tanks || []) t.leftAt = Date.now(); }
    for (const f of allFish(state)) checkRecords(state, f);
    this.invalidateDecor();
    this.events.emit('state:loaded', state);
  }

  get flags() { return this.state.flags; }

  /** Why the tank can't be changed right now, or null. */
  cannotSwitchTank() {
    if (this.minigames?.active) return 'Finish the game first';
    if (this.decorate?.active) return 'Finish decorating first';
    if (this.breeding?.courtships?.length) return 'Wait for the courtship to finish';
    return null;
  }

  /** Put tank `i` on screen. The tank you leave pauses until you come back. */
  switchTank(i, { keep = null } = {}) {
    const why = this.cannotSwitchTank();
    if (why) { this.toasts.show(why, { icon: 'warn', tone: 'warn', kind: 'answer' }); return false; }
    const now = Date.now(), leftAt = this.state.tanks?.[i]?.leftAt || now;
    if (!swapTank(this.state, i, now)) return false;
    const st = this.state;
    this.closePanels(keep);
    this.toasts.clear();
    this.food.items.length = 0;
    this.dying.length = 0;
    this.selectedId = null;
    for (const f of st.fish) if (!f.m) f.m = createMotion(this.renderer.worldW, drawSize(f));
    this.invalidateDecor();
    this.events.emit('state:loaded', st);
    // treasures kept dropping while you were looking at another tank, and its helpers kept working
    const r = workAway(this, Math.max(0, now - leftAt), now), found = r.treasures;
    if (now - leftAt >= WELCOME_MIN_MS) this.tellAway(r, `${activeName(st)}: `);
    this.events.emit('tank:switched', i);
    this.toasts.show(found ? `${activeName(st)}: ${found} new treasure${found === 1 ? '' : 's'} on the sand` : activeName(st), { icon: 'tank', kind: 'quiet' });
    this.events.emit('save:request');
    return true;
  }

  /** A fish in a stored tank is about to leave: what it dropped there in the meantime stays on that sand. */
  settle(f) {
    const i = tankOfFish(this.state, f);
    if (i >= 0 && i !== activeIndex(this.state)) catchUpTreasures(tankView(this.state, i), Date.now(), { only: f }); // the others wait for their crab
  }

  /** Move a fish from the tank it is in to tank `i`. */
  moveFish(f, i, { quiet = false } = {}) {
    this.settle(f);
    const err = moveFishTo(this.state, f, i);
    if (err) { this.toasts.show(err, { icon: 'warn', tone: 'warn', kind: 'answer' }); return false; }
    if (i === activeIndex(this.state)) f.m = createMotion(this.renderer.worldW, drawSize(f));
    if (this.selectedId === f.id) this.panel.close();
    this.selectedId = null;
    if (!quiet) this.toasts.show(`${f.name} moved to ${this.state.tanks[i].name}`, { icon: 'tank', tone: 'good', kind: 'quiet' });
    this.events.emit('fish:moved', f, i);
    this.events.emit('save:request');
    return true;
  }

  /**
   * Real time that passed while the game was closed. Only wall-clock systems
   * advance offline (treasures, breeding cooldowns), and young fish grow a part
   * of what they have left; hunger, health and eggs stay paused by design. Returns a summary for the welcome-back message.
   */
  applyTimeAway(ms) {
    this.awayMs = ms;
    const helped = workAway(this, ms);
    const summary = { ms, treasures: helped.treasures, helped, ...this.growWhileAway(ms) };
    this.events.emit('time:away', summary);
    return summary;
  }

  /** Young fish in every tank grow a little while nobody plays. Returns how many grew, and how many became juveniles. */
  growWhileAway(ms) {
    const st = this.state, out = { grew: 0, juveniles: 0 };
    for (let i = 0; i < Math.max(1, st.tanks?.length || 0); i++) {
      const view = tankView(st, i);
      for (const f of view.fish || []) {
        const r = growAway(f, ms, f.growth < 1 && !!ailing(f, view));
        if (r) out.grew++;
        if (r === 'juvenile') out.juveniles++;
      }
    }
    return out;
  }

  /** The page is visible again after `ms` in the background (locked phone, another app). */
  cameBack(ms) {
    if (!this.state) return;
    const r = this.growWhileAway(ms), helped = ms >= AWAY_MIN_MS ? workAway(this, ms) : null;
    if (ms < WELCOME_MIN_MS) return;
    if (r.grew) this.toasts.show(grewText(r), { icon: 'sprout', tone: 'good' });
    this.tellAway(helped);
  }

  /** One message in the bell about what the helpers did meanwhile. */
  tellAway(r, where = '') {
    const text = awayLines(r, { brief: true }).map((l) => l.text).join(' ');
    if (text) this.toasts.show(where + text, { icon: 'star', tone: 'good' });
  }

  invalidateDecor() { this._decorSorted = null; }

  decorSorted() {
    if (!this._decorSorted) this._decorSorted = [...this.state.decor].sort((a, b) => a.d - b.d);
    return this._decorSorted;
  }

  addFish(fish) {
    fish.m = createMotion(this.renderer.worldW, drawSize(fish));
    this.state.fish.push(fish);
    this.state.stats.maxFish = Math.max(this.state.stats.maxFish || 0, this.state.fish.length);
    recordFish(this.state, fish);
    if (!this.state.discovered.includes(fish.speciesId)) {
      this.state.discovered.push(fish.speciesId);
      this.state.seen = (this.state.seen || []).filter((id) => id !== fish.speciesId);
      this.events.emit('species:discovered', fish.speciesId);
    }
    this.events.emit('save:request');
    return fish;
  }

  spawn(speciesId, opts = {}) {
    const taken = new Set(this.state.fish.map((f) => f.name));
    return this.addFish(createFish(speciesId, { ...opts, takenNames: taken }));
  }

  setTool(tool) {
    this.tool = tool;
    this.hud.syncTool(tool);
    if (tool === 'feed' && !this.flags.feedHint) {
      this.flags.feedHint = true;
      this.toasts.show('Tap the water to sprinkle food. Hold and drag to sprinkle more!', { icon: 'food', kind: 'answer' });
    }
    this.events.emit('tool:changed', tool);
  }

  xp(amount) { addXp(this.state, amount, this.events); }

  /** Compare a fish with the record holders; `tell` announces a new record. */
  records(f, tell = false) {
    const broke = checkRecords(this.state, f).filter((R) => R.id !== 'line');
    if (tell && broke.length) this.toasts.show(`New record! ${f.name} is your ${broke.map((R) => R.name.toLowerCase()).join(' and ')} fish ever.`, { icon: 'trophy', tone: 'good', fish: f });
  }

  /** Statues for perfect fish of new species. */
  perfect() {
    for (const f of checkHall(this.state)) {
      this.toasts.show(`Perfect! ${f.name} gets a gold statue in the Hall of fame. ${SPECIES_BY_ID[f.speciesId].secret ? '' : 'Your prize is waiting in Goals.'}`.trim(), { icon: 'trophy', tone: 'good', fish: f });
      this.events.emit('fish:perfect', f);
    }
  }

  // ---------- economy actions ----------

  fishCapacity() { return fishCapacity(this.state); }

  /** Check whether a species can be bought right now. Returns null or a reason. */
  cannotBuy(sp) {
    const p = this.state.player;
    if (sp.breedingOnly) return 'Only from breeding';
    if (p.level < sp.unlockLevel) return `Unlocks at level ${sp.unlockLevel}`;
    if (this.state.fish.length >= this.fishCapacity()) return 'This tank is full';
    if (p.coins < (sp.price.coins || 0)) return 'Not enough coins';
    if (p.pearls < (sp.price.pearls || 0)) return 'Not enough pearls';
    return null;
  }

  buyFish(speciesId, sex = null) {
    const sp = SPECIES_BY_ID[speciesId];
    const reason = this.cannotBuy(sp);
    if (reason) { this.toasts.show(reason, { icon: 'warn', tone: 'warn', kind: 'answer' }); return null; }
    const p = this.state.player;
    p.coins -= sp.price.coins || 0;
    p.pearls -= sp.price.pearls || 0;
    const f = this.spawn(speciesId, { growth: 0, hunger: 20, sex: sex || undefined });
    // splash in from the surface
    const m = f.m;
    m.x = rand(0.25, 0.75) * this.renderer.worldW;
    m.y = -30;
    m.vy = 160;
    m.ty = rand(250, 500);
    m.tx = m.x + rand(-120, 120);
    for (let i = 0; i < 10; i++) this.particles.spawnBubble(m.x + rand(-30, 30), 40 + rand(0, 50), rand(3, 9), i * 0.05);
    this.state.stats.bought++;
    this.xp(XP.buy(sp));
    this.events.emit('fish:bought', f);
    this.events.emit('save:request');
    return f;
  }

  /** A fish leaves its tank for good. Returns false when it isn't there. */
  takeAway(f) {
    const tank = tankOfFish(this.state, f);
    if (tank < 0) return false;
    const list = fishOfTank(this.state, tank);
    this.settle(f);
    syncFamily(this.state);
    list.splice(list.indexOf(f), 1);
    if (this.selectedId === f.id) this.panel.close();
    if (f.m) for (let k = 0; k < 8; k++) this.particles.spawnBubble(f.m.x + rand(-20, 20), f.m.y + rand(-10, 10), rand(3, 7), k * 0.04);
    return true;
  }

  /** Sell a fish from any tank. */
  sellFish(f, { quiet = false } = {}) {
    const v = fishSaleValue(f);
    if (SPECIES_BY_ID[f.speciesId]?.noSell || !this.takeAway(f)) return;
    this.state.player.coins += v.coins;
    this.state.player.pearls += v.pearls;
    this.state.stats.sold++;
    this.state.stats.earned += v.coins;
    this.xp(XP.sellFish);
    const extra = v.pearls ? ` and ${v.pearls} pearls` : '';
    if (!quiet) this.toasts.show(`Sold ${f.name} for ${v.coins} coins${extra}`, { icon: 'coin', tone: 'good', kind: 'quiet' });
    this.events.emit('fish:sold', f, v);
    this.events.emit('save:request');
  }

  sellItem(kind, count, quiet = false) {
    const have = this.state.inventory[kind] || 0;
    const n = Math.min(have, count);
    if (n <= 0) return 0;
    const coins = n * TREASURES[kind].sell;
    this.state.inventory[kind] = have - n;
    if (!this.state.inventory[kind]) delete this.state.inventory[kind];
    this.state.player.coins += coins;
    this.state.stats.earned += coins;
    this.events.emit('item:sold', kind, n, coins, quiet);
    this.events.emit('save:request');
    return coins;
  }

  collectTreasure(t) {
    this.treasures.collect(t, this.topbar.targetFor(t.kind));
  }

  collectAll() {
    const list = this.state.treasures.filter((t) => t.landed);
    list.forEach((t, i) => setTimeout(() => this.collectTreasure(t), i * 60));
  }

  // ---------- events → feedback ----------

  bindEvents() {
    const ev = this.events;
    ev.on('fish:hungry', (f) => this.toasts.show(`${f.name} is getting hungry`, { icon: 'hunger', topic: 'hungry', fish: f }));
    ev.on('fish:starving', (f) => this.toasts.show(`${f.name} is starving! Please feed them soon.`, { icon: 'warn', tone: 'warn', ms: 5000, kind: 'danger', topic: 'starving', fish: f }));
    ev.on('fish:grew', (f, stage) => {
      const msg = stage === 'adult' ? `${f.name} is all grown up!` : `${f.name} grew into a ${STAGE_LABEL[stage].toLowerCase()}!`;
      this.toasts.show(msg, { icon: 'sprout', tone: 'good', topic: 'grown', fish: f });
      if (stage === 'adult') { this.xp(XP.adult); this.state.stats.grown++; }
      if (f.m) f.m.pulse = 1;
      ev.emit('save:request');
    });
    ev.on('fish:died', (f, cause) => this.killFish(f, cause));
    ev.on('fish:renamed', () => ev.emit('save:request'));
    ev.on('fish:ate', () => this.xp(XP.eat));
    ev.on('species:discovered', (id) => {
      this.xp(XP.discover);
      if (this.state.discovered.length > 1) this.toasts.show(`New species discovered: ${SPECIES_BY_ID[id].name}!`, { icon: 'star', tone: 'good', topic: 'species' });
    });
    ev.on('treasure:collected', (t, quiet) => {
      if (!quiet) this.xp(t.kind === 'coin' ? XP.collectCoin : t.kind === 'pearl' ? XP.collectPearl : XP.collectItem);
      ev.emit('save:request');
    });
    ev.on('level:up', (level, info) => {
      this.toasts.show(`Level ${level}! You earned ${info.pearls} pearls.`, { icon: 'star', tone: 'good' });
      const names = [...info.species.map((s) => s.name), ...info.other.map((o) => o.name)];
      if (names.length) {
        const list = names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ');
        this.toasts.show(`New in the shop: ${list}`, { icon: 'shop', tone: 'good', topic: 'shop' });
        this.flags.shopNew = true;
        this.hud.syncBadges();
      }
      ev.emit('save:request');
    });
    ev.on('time:away', (s) => {
      if (s.treasures > 0 && s.ms > 60000) {
        setTimeout(() => !s.summarized && this.toasts.show(
          `While you were away your fish left ${s.treasures} treasure${s.treasures === 1 ? '' : 's'} on the sand.`,
          { icon: 'chest', tone: 'good' }), 600);
      }
    });
  }

  /**
   * Notice when a fish suffers in this tank (at once, at 60% and at 30% health), or when
   * its extra time runs out (30 and 10 minutes). Messages are collected in `news`,
   * so fish with the same trouble share one.
   */
  warnHome(f, bad, news) {
    const m = f.m, waiting = bad && f.grace > 0;
    m.badHome = waiting ? null : bad;
    if (!bad) { m.homeWarn = m.graceWarn = 0; return; }
    let how, danger; // it could be lost soon
    if (waiting) {
      const step = f.grace > 1800 ? 0 : f.grace > 600 ? 1 : 2;
      if (step <= (m.graceWarn || 0)) return;
      m.graceWarn = step;
      danger = step === 2;
      how = `needs another home within ${Math.ceil(f.grace / 60)} minutes`;
    } else {
      const step = f.health < 30 ? 3 : f.health < 60 ? 2 : 1;
      if (step <= (m.homeWarn || 0)) return;
      m.homeWarn = step;
      danger = step > 1;
      how = ['', 'is not well in this tank', 'is getting weak in this tank', 'will die soon in this tank'][step];
    }
    const key = `${how}|${bad}`;
    if (!news.has(key)) news.set(key, { how, bad, danger, fish: [] });
    news.get(key).fish.push(f);
  }

  tellHome(news) {
    for (const { how, bad, fish, danger } of news.values()) {
      for (const f of fish) this.toasts.show(`${f.name} ${how}. ${bad}.`, { icon: 'warn', tone: 'warn', kind: danger ? 'danger' : 'news', topic: 'home', fish: f });
    }
  }

  /** Take a fish out of the tank on screen. */
  removeFish(f) {
    const i = this.state.fish.indexOf(f);
    if (i < 0) return false;
    syncFamily(this.state);
    this.state.fish.splice(i, 1);
    if (this.selectedId === f.id) this.panel.close();
    return true;
  }

  killFish(f, cause = 'hunger') {
    if (!this.removeFish(f)) return;
    this.dying.push({ fish: f, t: 0 });
    this.toasts.show(cause === 'home' ? `${f.name} passed away. This tank was the wrong home for a ${SPECIES_BY_ID[f.speciesId].name}.` : `${f.name} passed away after going hungry too long.`, { icon: 'sad', tone: 'sad', ms: 6000, kind: 'danger' });
    this.events.emit('save:request');
  }

  // ---------- input ----------

  bindInput() {
    const canvas = this.renderer.canvas;
    let down = null;
    const playing = new Set(); // fingers that belong to a running minigame
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.state) return;
      try { canvas.setPointerCapture?.(e.pointerId); } catch { /* synthetic or already-released pointer */ }
      const w = this.renderer.toWorld(e.clientX, e.clientY);
      if (this.inputCapture) { playing.add(e.pointerId); this.inputCapture.down(w, e); return; }
      down = { x: e.clientX, y: e.clientY, moved: false, lastDrop: w, lastTime: performance.now(), handled: false };
      // treasures always win: tapping one collects it, even with the food tool active
      const t = this.treasures.hit(w.x, w.y);
      if (t) { this.collectTreasure(t); down.handled = true; return; }
      if (this.events.handle('tap:down', w, e)) { down.handled = true; return; }
      if (this.tool === 'feed') { this.dropFood(w.x, w.y); this.feedHold = { x: w.x, y: w.y, at: performance.now() }; }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (playing.has(e.pointerId)) { this.inputCapture?.move(this.renderer.toWorld(e.clientX, e.clientY), e); return; }
      if (!down || down.handled) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_SLOP) { down.moved = true; this.feedHold = null; }
      if (this.tool === 'feed' && this.foodType === 'flakes') {
        const w = this.renderer.toWorld(e.clientX, e.clientY);
        const now = performance.now();
        if (Math.hypot(w.x - down.lastDrop.x, w.y - down.lastDrop.y) > 45 || now - down.lastTime > 220) {
          this.dropFood(w.x, w.y, 2);
          down.lastDrop = w;
          down.lastTime = now;
        }
      }
    });
    const up = (e) => {
      if (playing.delete(e.pointerId)) { this.inputCapture?.up(this.renderer.toWorld(e.clientX, e.clientY), e); return; }
      this.feedHold = null;
      if (!down) return;
      const wasTap = !down.moved && !down.handled;
      down = null;
      if (this.tool === 'feed' || !wasTap) return;
      const w = this.renderer.toWorld(e.clientX, e.clientY);
      const hit = this.hitFish(w.x, w.y);
      if (hit && this.events.handle('fish:tapped', hit)) return; // e.g. choosing a breeding partner
      if (hit) this.select(hit);
      else if (!this.breeding?.pairing) this.closePanels();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', (e) => {
      if (playing.delete(e.pointerId)) { this.inputCapture?.up(null, e); return; }
      this.feedHold = null; down = null;
    });
  }

  setFoodType(type) {
    this.foodType = FOODS[type] ? type : 'flakes';
    this.events.emit('food:type', this.foodType);
  }

  dropFood(x, y, count = 3) {
    if (y > SAND_Y - 10) y = SAND_Y - 10;
    let type = this.foodType;
    if (type !== 'flakes' && !this.tank.usePortion(type)) {
      this.toasts.show(`You are out of ${FOODS[type].name.toLowerCase()}. Back to basic flakes.`, { icon: 'food', kind: 'answer' });
      this.setFoodType('flakes');
      type = 'flakes';
    }
    if (this.food.drop(x, y, type, count)) this.events.emit('food:dropped', type);
    if (type !== 'flakes') this.events.emit('food:type', type); // refresh portion counts
  }

  hitFish(x, y) {
    let best = null, bestD = Infinity;
    for (const f of this.state.fish) {
      const m = f.m;
      const b = FISH_BOUNDS[speciesOf(f).art] || { rx: 50, ry: 35 };
      const s = m.size * 0.9;
      const rx = Math.max(b.rx * s, 55), ry = Math.max(b.ry * s, 50);
      const dx = (x - m.x) / rx, dy = (y - m.y) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1 && d < bestD) { best = f; bestD = d; }
    }
    return best;
  }

  select(f) {
    const list = this.manager?.isOpen && this.manager.view !== 'full' ? this.manager : null; // "My fish" stays next to the fish panel
    this.closePanels(this.panel, list);
    this.selectedId = f.id;
    if (speciesOf(f).puffs) f.m.puffT = 2.2; // puffers puff up when poked
    this.panel.open(f);
    list?.markChosen();
    this.events.emit('fish:selected', f);
  }

  // ---------- simulation step ----------

  /** A full-screen game hides the fish: hunger, illness and a wrong home wait until it is over. */
  get careHidden() { return !!this.minigames?.hidesTank; }

  update(dt, t) {
    if (!this.state || this.paused) return;
    const simDt = dt * this.timeScale;
    this.state.playSeconds += dt;
    const worldW = this.renderer.worldW;
    const foods = this.food.items;

    const news = new Map();
    for (const f of [...this.state.fish]) {
      const bad = wrongHome(f, this.state);
      if (bad) holdGrace(f, this.state);
      updateNeeds(f, simDt, this.events, !!bad, this.careHidden);
      if (f.m) this.warnHome(f, bad, news);
    }
    if (news.size) this.tellHome(news);

    for (const f of this.state.fish) {
      const m = f.m;
      m.size = drawSize(f);
      const sp = speciesOf(f);
      const dis = distress(f);
      const energy = (1 - dis * 0.6) * (f.hunger >= HUNGRY_AT ? 0.92 : 1);

      // --- food seeking ---
      const courting = m.goalBy === 'court' || m.goalBy === 'hunt' || m.goalBy === 'flee' || m.goalBy === 'trip'; // no time to eat
      let target = m.foodId ? foods.find((p) => p.id === m.foodId) : null;
      if (!wantsFood(f) || courting) target = null;
      m.scan -= dt;
      if (wantsFood(f) && !courting && m.scan <= 0) {
        m.scan = rand(0.25, 0.6); // reaction time: fish don't all notice at once
        let best = null, bestD = FOOD_SENSE_RADIUS * FOOD_SENSE_RADIUS;
        for (const p of foods) {
          const d = (p.x - m.x) ** 2 + (p.y - m.y) ** 2;
          if (d < bestD) { best = p; bestD = d; }
        }
        // keep current target unless something is much closer
        if (best && (!target || bestD < ((target.x - m.x) ** 2 + (target.y - m.y) ** 2) * 0.5)) target = best;
      }
      m.foodId = target ? target.id : 0;

      let override = m.goal || null; // other systems (e.g. courtship) can set a goal
      if (target) {
        const lead = target.landed ? 0 : target.vy * 0.25;
        const urgency = 1.5 + Math.min(1, f.hunger / 100) * 0.7;
        override = { x: target.x - m.facing * 6 * m.size, y: target.y + lead, speed: urgency };

        // eat when the mouth (front of the fish) reaches the food
        const mouthX = m.x + m.facing * 38 * m.size * 0.9;
        const dMouth = Math.hypot(target.x - mouthX, target.y - m.y);
        const dBody = Math.hypot(target.x - m.x, target.y - m.y);
        if (dMouth < 14 + 12 * m.size || dBody < 18 * m.size) {
          this.food.remove(target);
          feed(f, target.nutrition);
          if (target.type !== 'flakes') this.tank.applyFoodEffect(f, target.type);
          this.state.stats.fed++;
          m.foodId = 0;
          m.pause = rand(0.3, 0.55);
          m.pulse = 1;
          this.particles.spawnBubble(mouthX, m.y - 4, rand(2, 3.5));
          this.events.emit('fish:ate', f, target);
          override = null;
        }
      }

      updateMotion(m, sp, dt, { worldW, t, energy, override, youth: youthOf(f), flow: this.state.env?.current === 'strong' ? -24 : 0, vigour: 1 + traits(f).speed / 100, zones: this.uiZones?.list });
    }
    separate(this.state.fish, dt);

    this.food.update(dt, t);
    this.treasures.update(dt);
    for (const s of this.systems) s.update(dt, simDt, t);
    this.particles.flow = this.state.env?.current === 'strong' ? -48 : 0;
    this.particles.update(dt, t);

    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i];
      d.t += dt;
      d.fish.m.y -= 14 * dt;
      if (d.t > 4) this.dying.splice(i, 1);
    }
  }

  /** Scene description consumed by the renderer. */
  sceneView() {
    return {
      game: this.state ? this : null, // hooks (helpers, visitors, night…) draw only once a save is loaded
      particles: this.particles,
      decorSorted: this.state ? this.decorSorted() : [],
      fish: this.state ? this.state.fish : [],
      dying: this.dying,
      food: this.food,
      treasures: this.state ? this.treasures : null,
      selectedId: this.selectedId,
    };
  }
}
