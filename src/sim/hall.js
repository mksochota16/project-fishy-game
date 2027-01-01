/**
 * Hall of fame: a gold statue for every species of which you have had a
 * perfect (100%) fish. The statue stays when the fish is gone. Each one
 * brings a prize, and every ten species a big one.
 *
 * state.hall = { s: { speciesId: { n: name, x: sex, at: ms, got: 0 | 1 } }, big: how many big prizes were claimed }
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { STAT_FOODS } from '../data/upgrades.js';
import { starValue } from '../data/stars.js';
import { allFish } from './tanks.js';

export const HALL_PRIZE = {
  common: { coins: 300, pearls: 3 }, uncommon: { coins: 500, pearls: 4 }, rare: { coins: 900, pearls: 6 },
  legendary: { coins: 2000, pearls: 12 }, mythic: { coins: 4000, pearls: 20 },
};
/** A big prize after every so many species. */
export const HALL_STEP = 10;
export const HALL_TOTAL = SPECIES.length;
export const HALL_BIG = Math.floor(HALL_TOTAL / HALL_STEP);
const FOODS = [...STAT_FOODS.map((f) => f.id), 'krill'];
/** The n-th big prize (1, 2, …). */
export const bigPrize = (n) => ({ coins: 2000 * n, pearls: 15 * n, foods: Object.fromEntries(FOODS.map((id) => [id, 2])) });

const secret = (id) => !!SPECIES_BY_ID[id]?.secret; // Bella: a statue, but no prize and not counted
export const hallOf = (state) => (state.hall ||= { s: {}, big: 0 });
export const hallCount = (state) => Object.keys(hallOf(state).s).filter((id) => !secret(id)).length;
export const inHall = (state, id) => !!state.hall?.s?.[id];

/** Put up statues for perfect fish of new species, in any tank. Returns those fish. */
export function checkHall(state, now = Date.now()) {
  const H = hallOf(state), fresh = [];
  for (const f of allFish(state)) {
    if (H.s[f.speciesId] || starValue(f)?.pct !== 100) continue;
    H.s[f.speciesId] = { n: f.name, x: f.sex, at: now, got: secret(f.speciesId) ? 1 : 0 };
    fresh.push(f);
  }
  return fresh;
}

export const statueReady = (state, id) => hallOf(state).s[id]?.got === 0;
export const bigReady = (state, n) => n === hallOf(state).big + 1 && hallCount(state) >= n * HALL_STEP;
/** How many prizes are waiting. */
export const hallReady = (state) => Object.keys(hallOf(state).s).filter((id) => statueReady(state, id)).length + Math.max(0, Math.floor(hallCount(state) / HALL_STEP) - hallOf(state).big);

function pay(state, prize) {
  state.player.coins += prize.coins; state.player.pearls += prize.pearls;
  state.stats.earned += prize.coins;
  for (const [id, n] of Object.entries(prize.foods || {})) state.foods[id] = (state.foods[id] || 0) + n;
  return prize;
}
/** Take the prize of one species, or the n-th big prize. Returns the prize, or null when there is none to take. */
export function claimStatue(state, id) {
  if (!statueReady(state, id)) return null;
  hallOf(state).s[id].got = 1;
  return pay(state, HALL_PRIZE[SPECIES_BY_ID[id].rarity]);
}
export function claimBig(state, n) {
  if (!bigReady(state, n)) return null;
  hallOf(state).big = n;
  return pay(state, bigPrize(n));
}

export function normalizeHall(v) {
  const out = { s: {}, big: 0 };
  if (v?.s && typeof v.s === 'object') for (const [id, r] of Object.entries(v.s)) {
    if (!SPECIES_BY_ID[id] || !r || typeof r !== 'object') continue;
    out.s[id] = { n: String(r.n ?? '').slice(0, 16), x: r.x === 'f' ? 'f' : 'm', at: Number.isFinite(r.at) && r.at > 0 ? r.at : 0, got: r.got || secret(id) ? 1 : 0 };
  }
  const big = Math.floor(Number(v?.big));
  out.big = big > 0 ? Math.min(big, HALL_BIG) : 0;
  return out;
}
