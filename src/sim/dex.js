/**
 * Fishdex records: per species when it was first found, how many you ever
 * owned and bred, the biggest one, which colour variants you've seen, and
 * how much of a rare fish's recipe has been revealed.
 *
 * state.dex[speciesId] = { first, owned, bred, big, v: ['0','0s','1',…], hint }
 * state.dexRewards = { claimed: [25, 50, …], badges: [speciesId, …] }
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { sizeCm } from './fish.js';
import { conditionList } from './rareRules.js';
import { allFish } from './tanks.js';

const byLevel = (a, b) => a.unlockLevel - b.unlockLevel || SPECIES.indexOf(a) - SPECIES.indexOf(b);
/** Dex numbering: shop fish in unlock order, then breeding-only fish, then the fish with special homes (added later, so older numbers stay). */
export const DEX_ORDER = [
  ...SPECIES.filter((s) => !s.breedingOnly && !s.picky).sort(byLevel),
  ...SPECIES.filter((s) => s.breedingOnly),
  ...SPECIES.filter((s) => s.picky && !s.since).sort(byLevel),
  ...SPECIES.filter((s) => s.since).sort(byLevel),
];
export const DEX_NO = Object.fromEntries(DEX_ORDER.map((s, i) => [s.id, i + 1]));
export const dexNumber = (id) => (DEX_NO[id] ? `#${String(DEX_NO[id]).padStart(3, '0')}` : '???'); // secret species have no number

export const variantKey = (morph, shiny) => `${morph || 0}${shiny ? 's' : ''}`;
/** All colour variants a species can have: 3 morphs × shiny for shop fish, shiny only for rare fish. */
export const variantsOf = (sp) => (sp.breedingOnly ? ['0', '0s'] : ['0', '0s', '1', '1s', '2', '2s']);

export const COMPLETION = [
  { pct: 25, reward: { coins: 500, pearls: 5 } },
  { pct: 50, reward: { coins: 1500, pearls: 15 } },
  { pct: 75, reward: { coins: 4000, pearls: 30 } },
  { pct: 100, reward: { coins: 10000, pearls: 80 } },
];
export const BADGE_REWARD = { pearls: 3 };

/** Pearls to reveal the next hint stage of a rare fish (stage 1 = parents, 2 = a clue, 3 = full recipe). */
export const HINT_PRICE = { 1: 3, 2: 6, 3: { legendary: 12, mythic: 25 } };

export function entry(state, id) {
  state.dex ||= {};
  return (state.dex[id] ||= { first: 0, owned: 0, bred: 0, big: 0, v: [], hint: 0 });
}

/** Record a fish joining the tank (bought, hatched or gifted). */
export function recordFish(state, f, now = Date.now()) {
  const e = entry(state, f.speciesId);
  if (!e.first) e.first = now;
  e.owned++;
  const k = variantKey(f.morph, f.shiny);
  if (!e.v.includes(k)) e.v.push(k);
  e.big = Math.max(e.big, Number(sizeCm(f)));
}

export function recordBred(state, speciesId) { entry(state, speciesId).bred++; }

/** Keep the biggest-size records up to date. */
export function updateBiggest(state) {
  for (const f of state.fish) {
    const e = entry(state, f.speciesId);
    const cm = Number(sizeCm(f));
    if (cm > e.big) e.big = cm;
  }
}

export function markSeen(state, id) {
  state.seen ||= [];
  if (!state.seen.includes(id) && !state.discovered.includes(id)) state.seen.push(id);
}

export const discoveredCount = (state) => SPECIES.filter((s) => state.discovered.includes(s.id)).length;
export const completionPct = (state) => Math.floor((discoveredCount(state) / SPECIES.length) * 100);

export function badgeReady(state, sp) {
  const e = state.dex?.[sp.id];
  return !!e && variantsOf(sp).every((k) => e.v.includes(k));
}

/**
 * How much of a rare fish's recipe the player knows (0–3). Stage 1 (the
 * parents) is free once you've owned a grown-up parent species; the others
 * can be bought with pearls.
 */
export function hintStage(state, sp) {
  if (!sp.breedingOnly) return 3;
  if (state.discovered.includes(sp.id)) return 3;
  const e = state.dex?.[sp.id];
  let stage = e?.hint || 0;
  const parents = sp.breed.hybrid || sp.breed.parents;
  if (stage < 1 && parents.some((p) => (state.dex?.[p]?.owned || 0) > 0)) stage = 1;
  const conds = conditionList(sp.breed);
  if (stage === 2 && conds.length <= 1) stage = 3; // one clue is already the whole recipe
  if (stage >= 1 && conds.length === 0) stage = 3;
  return stage;
}

export function nextHintPrice(state, sp) {
  const s = hintStage(state, sp);
  if (s >= 3) return null;
  const p = HINT_PRICE[s + 1];
  return typeof p === 'number' ? p : p[sp.rarity] || 12;
}

/**
 * Make sure records cover what's in the tank (saves from before the Fishdex,
 * and the starter fish). Safe to call any time.
 */
export function rebuildDex(state) {
  state.dex ||= {};
  for (const id of state.discovered) entry(state, id);
  const every = allFish(state);
  for (const f of every) {
    const e = entry(state, f.speciesId);
    e.owned = Math.max(e.owned, every.filter((x) => x.speciesId === f.speciesId).length);
    const k = variantKey(f.morph, f.shiny);
    if (!e.v.includes(k)) e.v.push(k);
  }
  for (const id of state.shinies || []) {
    const e = entry(state, id);
    if (!e.v.includes('0s')) e.v.push('0s');
  }
  updateBiggest(state);
}

export { SPECIES_BY_ID };
