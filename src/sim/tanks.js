/**
 * Multiple aquariums. The tank on screen keeps its data where it always
 * lived (state.fish, state.decor, state.eggs, state.treasures, state.theme,
 * state.cleanliness, state.helpers, state.upgrades.fishCap/decorCap), so every system keeps
 * working on "the tank". The other tanks wait in state.tanks[i] exactly as if
 * the game were closed: hunger, health, growth and eggs pause, while the
 * real-time things (treasures, up to the away cap, and breeding rest) keep
 * going. Coming back to a tank catches up its treasures.
 *
 * state.tanks has one record per tank, in order. The active tank's record
 * only holds { id, name } because its contents are live on the state.
 */
import { defaultEnv } from '../data/environment.js';
import { FISH_CAP_STEPS, DECOR_CAP_STEPS } from '../data/economy.js';

/** Contents that belong to one tank. */
export const TANK_KEYS = ['fish', 'decor', 'eggs', 'treasures', 'theme', 'cleanliness', 'env', 'dwell', 'helpers'];

/**
 * Price of the next tank when you own `owned`: 1,000 coins for the 2nd, 1.5 times more each up to the 5th,
 * double each for the 6th to 8th, then 1.1 times more each. Any level can buy one, and there is no limit on how many you own.
 */
export const tankPrice = (owned) => Math.round(1000 * 1.5 ** Math.min(owned - 1, 3) * 2 ** Math.min(Math.max(0, owned - 4), 3) * 1.1 ** Math.max(0, owned - 7) / 50) * 50;

export const defaultTankName = (i) => `Tank ${i + 1}`;

export function emptyTank(i, id = `t${i + 1}`) {
  return {
    id, name: defaultTankName(i),
    fish: [], decor: [], eggs: [], treasures: [],
    theme: 'lagoon', cleanliness: 100, env: defaultEnv(), dwell: {}, helpers: {},
    upgrades: { fishCap: 0, decorCap: 0 },
    leftAt: Date.now(),
  };
}

export const tankCount = (state) => (Array.isArray(state.tanks) && state.tanks.length) || 1;
export const activeIndex = (state) => state.activeTank || 0;
export const activeName = (state) => state.tanks?.[activeIndex(state)]?.name || defaultTankName(activeIndex(state));

/** Every fish the player owns, in all tanks (on-screen tank first). */
export function allFish(state) {
  const out = [...state.fish];
  const a = activeIndex(state);
  (state.tanks || []).forEach((t, i) => { if (i !== a && Array.isArray(t.fish)) out.push(...t.fish); });
  return out;
}

/** The kinds of helpers at work in any tank. */
export const allHelpers = (state) => new Set([state.helpers, ...(state.tanks || []).map((t, i) => (i === activeIndex(state) ? null : t.helpers))]
  .flatMap((h) => Object.entries(h || {}).filter(([, r]) => r.tier > 0).map(([id]) => id)));

/** Fish capacity of tank i (the active one reads the live upgrades). */
export function tankFishCap(state, i) {
  const step = i === activeIndex(state) ? state.upgrades?.fishCap ?? 0 : state.tanks?.[i]?.upgrades?.fishCap ?? 0;
  return FISH_CAP_STEPS[Math.min(step, FISH_CAP_STEPS.length - 1)];
}

/** Fish (plus eggs, which will hatch into it) in tank i. */
export function tankUsed(state, i) {
  if (i === activeIndex(state)) return state.fish.length;
  return state.tanks?.[i]?.fish?.length || 0;
}

export const tankFull = (state, i) => tankUsed(state, i) >= tankFishCap(state, i);

/** The next tank for sale. */
export const nextTankOffer = (state) => ({ index: tankCount(state), coins: tankPrice(tankCount(state)) });

/** Move the on-screen contents into record `rec` (used when leaving a tank). */
function stash(state, rec, now) {
  for (const k of TANK_KEYS) rec[k] = state[k];
  rec.upgrades = { fishCap: state.upgrades.fishCap || 0, decorCap: state.upgrades.decorCap || 0 };
  rec.leftAt = now;
}

/** Put record `rec` on screen. */
function unstash(state, rec) {
  for (const k of TANK_KEYS) state[k] = rec[k];
  state.env ||= defaultEnv();
  state.dwell ||= {};
  state.helpers ||= {};
  state.upgrades.fishCap = rec.upgrades?.fishCap || 0;
  state.upgrades.decorCap = rec.upgrades?.decorCap || 0;
}

/**
 * Swap tank `i` onto the screen. Pure data: the game reloads its views after.
 * Returns false when there is nothing to do.
 */
export function swapTank(state, i, now = Date.now()) {
  const a = activeIndex(state);
  if (i === a || !state.tanks?.[i]) return false;
  const cur = state.tanks[a];
  const next = state.tanks[i];
  stash(state, cur, now);
  unstash(state, next);
  state.tanks[i] = { id: next.id, name: next.name };
  state.activeTank = i;
  return true;
}

/** Add a new empty tank (does not charge; the caller does). Returns its index. */
export function addTank(state, now = Date.now()) {
  if (!Array.isArray(state.tanks) || !state.tanks.length) state.tanks = [{ id: 't1', name: defaultTankName(0) }];
  const i = state.tanks.length;
  const used = new Set(state.tanks.map((t) => t.id));
  let id = `t${i + 1}`, k = i + 1;
  while (used.has(id)) id = `t${++k}`;
  const t = emptyTank(i, id);
  t.leftAt = now;
  // a couple of plants so a new tank isn't bare sand
  const stamp = now.toString(36);
  t.decor = [
    { id: `d${stamp}a`, type: 'kelpTall', x: 0.18, d: 0.35, seed: 3, flip: false },
    { id: `d${stamp}b`, type: 'seaFan', x: 0.8, d: 0.55, seed: 7, flip: true },
  ];
  state.tanks.push(t);
  return i;
}

/** The fish of tank `i`, on screen or not. */
export const fishOfTank = (state, i) => (i === activeIndex(state) ? state.fish : state.tanks?.[i]?.fish || []);

/** Which tank a fish lives in, or -1. */
export function tankOfFish(state, f) {
  for (let i = 0; i < tankCount(state); i++) if (fishOfTank(state, i).includes(f)) return i;
  return -1;
}

/** A stored tank seen as if it were on screen. Its lists are the real ones. */
export const tankView = (state, i) => (i === activeIndex(state) ? state : { ...state, ...Object.fromEntries(TANK_KEYS.map((k) => [k, state.tanks[i][k]])), upgrades: { ...state.upgrades, ...state.tanks[i].upgrades } });

/**
 * Move fish `f` from the tank it is in to tank `i`. The fish keeps all its
 * stats. Returns an error message, or null on success.
 */
export function moveFishTo(state, f, i) {
  const from = tankOfFish(state, f);
  if (from < 0) return 'That fish is not in this tank.';
  if (i === from) return 'It is already in this tank.';
  if (!state.tanks?.[i]) return 'That tank does not exist.';
  if (tankFull(state, i)) return `${state.tanks[i].name} is full.`;
  const list = fishOfTank(state, from);
  list.splice(list.indexOf(f), 1);
  delete f.m;
  fishOfTank(state, i).push(f);
  return null;
}

/** Rename tank i (trimmed, at most 14 characters). */
export function renameTank(state, i, name) {
  const t = state.tanks?.[i];
  if (!t) return;
  const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  t.name = clean || defaultTankName(i);
}

// ---------- old saves ----------

const smallestStep = (steps, need) => {
  for (let s = 0; s < steps.length; s++) if (steps[s] >= need) return s;
  return steps.length - 1;
};

/**
 * Split a single-tank save into tanks without losing anything: total room
 * is at least what the player had (or bought) before, fish of one species stay
 * together, and decorations go to the tanks that have room, the rest to storage.
 * `oldFishCap` / `oldDecorCap` are the capacities the save had before.
 */
export function splitIntoTanks(data, oldFishCap, oldDecorCap) {
  const fish = (data.fish || []).filter(Boolean);
  const maxPer = FISH_CAP_STEPS[FISH_CAP_STEPS.length - 1];
  const need = Math.max(oldFishCap, fish.length, 1);
  const count = Math.ceil(need / maxPer);
  // fish room per tank: spread the need evenly
  const caps = [];
  let left = need;
  for (let i = 0; i < count; i++) {
    const share = Math.ceil(left / (count - i));
    const step = smallestStep(FISH_CAP_STEPS, Math.min(share, maxPer));
    caps.push(step);
    left -= FISH_CAP_STEPS[step];
  }
  // decorations: keep at least the old room in total
  const decor = (data.decor || []).filter(Boolean);
  const maxDecor = DECOR_CAP_STEPS[DECOR_CAP_STEPS.length - 1];
  const decorCaps = [];
  let dLeft = Math.max(oldDecorCap, 1);
  for (let i = 0; i < count; i++) {
    const share = Math.ceil(dLeft / (count - i));
    const step = smallestStep(DECOR_CAP_STEPS, Math.min(share, maxDecor));
    decorCaps.push(step);
    dLeft = Math.max(0, dLeft - DECOR_CAP_STEPS[step]);
  }

  // keep each species together: biggest groups first, males and females mixed
  const groups = {};
  for (const f of fish) (groups[f.speciesId] ||= []).push(f);
  const order = Object.values(groups).sort((a, b) => b.length - a.length);
  const buckets = Array.from({ length: count }, () => []);
  const room = (i) => FISH_CAP_STEPS[caps[i]] - buckets[i].length;
  for (const g of order) {
    let i = buckets.findIndex((_, k) => room(k) >= g.length);
    if (i < 0) {
      // split the group across tanks, in pairs where possible
      for (const f of g) {
        let k = buckets.findIndex((_, j) => room(j) > 0);
        if (k < 0) k = count - 1; // over capacity: never drop a fish
        buckets[k].push(f);
      }
      continue;
    }
    buckets[i].push(...g);
  }
  // tank 1 is the old tank: it keeps the theme, eggs, treasures and algae
  const tanks = buckets.map((b, i) => ({
    id: `t${i + 1}`, name: defaultTankName(i),
    fish: b, decor: [], eggs: i === 0 ? data.eggs || [] : [], treasures: i === 0 ? data.treasures || [] : [],
    theme: i === 0 ? data.theme || 'lagoon' : 'lagoon',
    cleanliness: i === 0 ? data.cleanliness ?? 100 : 100,
    upgrades: { fishCap: caps[i], decorCap: decorCaps[i] },
    leftAt: data.savedAt || Date.now(),
  }));
  const store = { ...(data.decorStore || {}) };
  let ti = 0;
  for (const d of decor) {
    while (ti < count && tanks[ti].decor.length >= DECOR_CAP_STEPS[tanks[ti].upgrades.decorCap]) ti++;
    if (ti < count) tanks[ti].decor.push(d);
    else store[d.type] = (store[d.type] || 0) + 1;
  }
  return { tanks, decorStore: store };
}
