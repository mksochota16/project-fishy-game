/**
 * Daily tasks: three gentle goals a day from a pool, refreshed at local
 * midnight. No streaks; skipping a day loses nothing. Progress comes from
 * game events.
 */
import { pick, randInt } from '../core/rng.js';
import { TREASURES } from '../data/economy.js';
import { SPECIES_BY_ID } from '../data/species.js';

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const adultPairs = (st) => {
  const seen = {};
  for (const f of st.fish) if (f.growth >= 1) (seen[f.speciesId] ||= new Set()).add(f.sex);
  return Object.values(seen).some((s) => s.size === 2);
};
const itemKinds = (st) => [...new Set(st.fish.filter((f) => f.growth >= 1).map((f) => SPECIES_BY_ID[f.speciesId].treasure.kind))]
  .filter((k) => k !== 'coin' && TREASURES[k]);

/** Task pool. `on` is the event; `amount(arg, ...eventArgs)` how much it counts (0 = no match). */
export const TASKS = [
  { kind: 'feed', level: 1, n: [10, 20], text: (n) => `Feed your fish ${n} times`, on: 'fish:ate' },
  { kind: 'collect', level: 1, n: [10, 25], text: (n) => `Collect ${n} treasures`, on: 'treasure:collected' },
  { kind: 'collectKind', level: 3, n: [3, 8], arg: (st) => (itemKinds(st).length ? pick(itemKinds(st)) : null),
    text: (n, arg) => `Collect ${n} ${TREASURES[arg].name.toLowerCase()}s`, on: 'treasure:collected', amount: (arg, t) => (t.kind === arg ? 1 : 0) },
  { kind: 'pet', level: 1, n: [3, 6], text: (n) => `Pet your fish ${n} times`, on: 'fish:petted' },
  { kind: 'game', level: 2, n: [1, 2], arg: (st, game) => pick([...game.minigames.games.values()].filter((G) => G.tab === 'games' && st.player.level >= G.unlockLevel)).id,
    text: (n, arg, game) => `Play ${game.minigames.games.get(arg)?.title || 'a game'} ${n === 1 ? 'once' : 'twice'}`,
    on: 'minigame:finished', amount: (arg, id) => (id === arg ? 1 : 0) },
  { kind: 'games', level: 2, n: [3, 4], text: (n) => `Play ${n} games`, on: 'minigame:finished' },
  { kind: 'tower', level: 12, n: [1, 1], text: () => 'Climb 30 m in Swim tower', on: 'minigame:finished', amount: (arg, id, r) => (id === 'tower' && r?.score >= 30 ? 1 : 0) },
  { kind: 'record', level: 5, n: [1, 1], text: () => 'Beat a personal best in any game', on: 'minigame:record' },
  { kind: 'stars', level: 3, n: [5, 8], text: (n) => `Earn ${n} stars in games`, on: 'minigame:finished', amount: (arg, id, r) => r?.stars || 0 },
  { kind: 'sell', level: 4, n: [5, 12], text: (n) => `Sell ${n} treasures from your bag`, on: 'item:sold', amount: (arg, kind, n) => n || 1 },
  { kind: 'decorate', level: 2, n: [1, 1], text: () => 'Move a decoration somewhere new', on: 'decor:moved' },
  { kind: 'tricks', level: 6, n: [3, 5], need: (st) => st.fish.some((f) => f.tricks?.length), text: (n) => `Watch your fish do ${n} tricks`, on: 'fish:trick' },
  { kind: 'breed', level: 5, n: [1, 1], need: adultPairs, text: () => 'Help a pair of fish lay eggs', on: 'fish:bred' },
  { kind: 'race', level: 1, n: [1, 2], text: (n) => `Race your fish ${n === 1 ? 'once' : 'twice'}`, on: 'race:finished' },
  { kind: 'fishing', level: 1, n: [3, 6], text: (n) => `Land ${n} catches at the Fishing pond`, on: 'fishing:caught' },
  { kind: 'photo', level: 1, n: [3, 5], text: (n) => `Take ${n} photos of your fish`, on: 'photo:snap' },
  { kind: 'reef', level: 1, n: [1, 1], text: () => 'Play a level of Reef Rescue', on: 'minigame:finished', amount: (arg, id) => (id === 'reef' ? 1 : 0) },
  { kind: 'trip', level: 1, n: [1, 1], text: () => 'Go on a trip (Play → Trips)', on: 'trip:done' },
  { kind: 'toy', level: 1, n: [2, 3], text: (n) => `Drop ${n} toys into the tank`, on: 'toy:dropped' },
  { kind: 'leap', level: 1, n: [3, 6], text: (n) => `Make fish leap for food ${n} times`, on: 'fish:leap' },
  { kind: 'order', level: 7, n: [1, 1], text: () => 'Fulfil a customer order (Play → Orders)', on: 'order:done' },
  { kind: 'contest', level: 6, n: [1, 1], text: () => 'Enter a fish contest', on: 'contest:entered' },
];
export const TASK_BY_KIND = Object.fromEntries(TASKS.map((t) => [t.kind, t]));
export const ALL_DONE_BONUS = { pearls: 2 };

export function rollTasks(st, game) {
  const lvl = st.player.level;
  const pool = TASKS.filter((t) => lvl >= t.level && (!t.need || t.need(st)));
  const out = [];
  while (out.length < 3 && pool.length) {
    const def = pool.splice(randInt(0, pool.length - 1), 1)[0];
    const arg = def.arg ? def.arg(st, game) : null;
    if (def.arg && !arg) continue;
    const n = randInt(def.n[0], def.n[1]);
    const size = def.n[1] > def.n[0] ? 0.8 + 0.4 * ((n - def.n[0]) / (def.n[1] - def.n[0])) : 1;
    out.push({ kind: def.kind, arg, n, have: 0, claimed: false,
      coins: Math.round((30 + lvl * 10) * 1.3 * size / 5) * 5, pearls: 0, xp: 15 + lvl * 2 });
  }
  // one task a day also gives pearls
  if (out.length) out[randInt(0, out.length - 1)].pearls = 1 + Math.floor(lvl / 15);
  return { day: dayKey(), tasks: out, bonus: false };
}

export function normalizeDaily(src) {
  if (!src || typeof src !== 'object' || typeof src.day !== 'string' || !Array.isArray(src.tasks)) return null;
  const tasks = src.tasks.filter((t) => t && TASK_BY_KIND[t.kind]).slice(0, 3).map((t) => ({
    kind: t.kind, arg: typeof t.arg === 'string' ? t.arg : null,
    n: Math.max(1, Math.floor(Number(t.n) || 1)), have: Math.max(0, Math.floor(Number(t.have) || 0)),
    claimed: !!t.claimed, coins: Math.max(0, Math.floor(Number(t.coins) || 0)),
    pearls: Math.max(0, Math.floor(Number(t.pearls) || 0)), xp: Math.max(0, Math.floor(Number(t.xp) || 0)),
  }));
  return { day: src.day, tasks, bonus: !!src.bonus };
}

export const taskText = (t, game) => TASK_BY_KIND[t.kind].text(t.n, t.arg, game);
export const taskDone = (t) => t.have >= t.n;

export class DailySystem {
  constructor(game) {
    this.game = game;
    game.daily = this;
    game.systems.push(this);
    this.checkT = 0;
    for (const kind of new Set(TASKS.map((t) => t.on))) {
      game.events.on(kind, (...args) => this.progress(kind, args));
    }
    game.events.on('state:loaded', () => { this.checkT = 0; this.ensure(false); });
  }

  get state() { return this.game.state; }

  /** Roll new tasks if the day has changed. */
  ensure(announce = true) {
    const st = this.state;
    if (!st) return;
    if (st.daily && st.daily.day === dayKey()) return;
    st.daily = rollTasks(st, this.game);
    if (announce && st.daily.tasks.length && !this.game.tutorial?.active) {
      this.game.toasts.show('New daily tasks are ready in Play.', { icon: 'star', topic: 'dailyNew' });
    }
    this.syncBadge();
    this.game.events.emit('save:request');
  }

  progress(eventName, args) {
    const d = this.state?.daily;
    if (!d || d.day !== dayKey()) return;
    let changed = false;
    for (const t of d.tasks) {
      const def = TASK_BY_KIND[t.kind];
      if (def.on !== eventName || t.claimed || taskDone(t)) continue;
      const add = def.amount ? def.amount(t.arg, ...args) : 1;
      if (!add) continue;
      t.have = Math.min(t.n, t.have + add);
      changed = true;
      if (taskDone(t)) {
        this.game.toasts.show(`Daily task done: ${taskText(t, this.game)}. Claim it in Play.`, { icon: 'star', tone: 'good', topic: 'daily', ref: t.kind });
        this.game.events.emit('daily:done', t);
      }
    }
    if (changed) this.syncBadge();
  }

  claim(i) {
    const st = this.state, t = st.daily?.tasks[i];
    if (!t || t.claimed || !taskDone(t)) return false;
    t.claimed = true;
    st.player.coins += t.coins;
    st.stats.earned += t.coins;
    st.player.pearls += t.pearls;
    st.stats.tasks = (st.stats.tasks || 0) + 1;
    this.game.xp(t.xp);
    if (!st.daily.bonus && st.daily.tasks.every((x) => x.claimed)) {
      st.daily.bonus = true;
      st.player.pearls += ALL_DONE_BONUS.pearls;
      this.game.toasts.show(`All of today's tasks done! Bonus: ${ALL_DONE_BONUS.pearls} pearls.`, { icon: 'pearl', tone: 'good', go: 'play:daily' });
    }
    this.game.events.emit('daily:claimed', t);
    this.game.events.emit('save:request');
    this.syncBadge();
    return true;
  }

  claimable() { return (this.state?.daily?.tasks || []).some((t) => taskDone(t) && !t.claimed); }

  syncBadge() {
    const on = this.claimable();
    this.game.play?.setTabBadge('daily', on);
    this.game.hud.setBadge('play', on || !!this.game.quests?.claimable());
  }

  update(dt) {
    this.checkT -= dt;
    if (this.checkT > 0) return;
    this.checkT = 10;
    this.ensure(true);
  }
}
