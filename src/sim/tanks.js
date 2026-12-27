/**
 * Multiple aquariums. The tank on screen keeps its data where it always
 * lived (state.fish, state.decor, state.eggs, state.treasures, state.theme,
 * state.cleanliness, state.upgrades.fishCap/decorCap), so every system keeps
 * working on "the tank". The other tanks wait in state.tanks[i] and are
 * paused: when one comes back on screen its real-time timers are moved on
 * by the time it was away, so nothing happened there meanwhile.
 *
 * state.tanks has one record per tank, in order. The active tank's record
 * only holds { id, name } because its contents are live on the state.
 */
import { FISH_CAP_STEPS, DECOR_CAP_STEPS } from '../data/economy.js';

export const MAX_TANKS = 4;
/** Contents that belong to one tank. */
export const TANK_KEYS = ['fish', 'decor', 'eggs', 'treasures', 'theme', 'cleanliness'];
/** Per-fish real-time timers that pause with their tank. */
const FISH_TIMERS = ['nextTreasureAt', 'breedReadyAt', 'boostUntil', 'loveUntil', 'growUntil'];

/** Price and level of each extra tank (index = tank number - 1). */
export const TANK_PRICES = [
  null,
  { coins: 2500, pearls: 8, level: 8 },
  { coins: 9000, pearls: 25, level: 20 },
  { coins: 24000, pearls: 60, level: 35 },
];

export const defaultTankName = (i) => `Tank ${i + 1}`;

export function emptyTank(i, id = `t${i + 1}`) {
  return {
    id, name: defaultTankName(i),
    fish: [], decor: [], eggs: [], treasures: [],
    theme: 'lagoon', cleanliness: 100,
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

/** Next tank for sale, or null when all are owned. */
export function nextTankOffer(state) {
  const n = tankCount(state);
  if (n >= MAX_TANKS) return null;
  return { index: n, ...TANK_PRICES[n] };
}

/** Move a tank's paused real-time timers forward by `ms`. */
export function shiftTankTimers(tank, ms) {
  if (!(ms > 0)) return;
  const left = tank.leftAt || 0;
  for (const f of tank.fish || []) {
    for (const k of FISH_TIMERS) if ((f[k] || 0) > left) f[k] += ms;
    if (f.illness && f.illness.since > 0) f.illness.since += ms;
  }
}

/** Move the on-screen contents into record `rec` (used when leaving a tank). */
function stash(state, rec, now) {
  for (const k of TANK_KEYS) rec[k] = state[k];
  rec.upgrades = { fishCap: state.upgrades.fishCap || 0, decorCap: state.upgrades.decorCap || 0 };
  rec.leftAt = now;
}

/** Put record `rec` on screen. */
function unstash(state, rec, now) {
  shiftTankTimers(rec, now - (rec.leftAt || now));
  for (const k of TANK_KEYS) state[k] = rec[k];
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
  unstash(state, next, now);
  state.tanks[i] = { id: next.id, name: next.name };
  state.activeTank = i;
  return true;
}

/** Add a new empty tank (does not charge; the caller does). Returns its index. */
export function addTank(state, now = Date.now()) {
  if (!Array.isArray(state.tanks) || !state.tanks.length) state.tanks = [{ id: 't1', name: defaultTankName(0) }];
  const i = state.tanks.length;
  if (i >= MAX_TANKS) return -1;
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

/**
 * Move fish `f` from the on-screen tank to tank `i`. The fish keeps all its
 * stats. Returns an error message, or null on success.
 */
export function moveFishTo(state, f, i, now = Date.now()) {
  const a = activeIndex(state);
  if (i === a) return 'It is already in this tank.';
  const target = state.tanks?.[i];
  if (!target) return 'That tank does not exist.';
  if (tankFull(state, i)) return `${target.name} is full.`;
  const k = state.fish.indexOf(f);
  if (k < 0) return 'That fish is not in this tank.';
  state.fish.splice(k, 1);
  // its timers pause from now on, like the rest of that tank
  const ms = now - (target.leftAt || now);
  if (ms > 0) for (const key of FISH_TIMERS) if ((f[key] || 0) > now) f[key] -= ms;
  delete f.m;
  target.fish.push(f);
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
  const count = Math.min(MAX_TANKS, Math.ceil(need / maxPer));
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
