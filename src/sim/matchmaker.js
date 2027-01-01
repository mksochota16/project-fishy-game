/**
 * Breeding helper: the couples whose babies would be best at something,
 * out of all tanks. Same odds as the forecast while choosing a partner.
 */
import { SPECIES_BY_ID } from '../data/species.js';
import { STAT_GENES, STAT_LIMIT, babyValues, copyValues } from './genes.js';
import { boostGift } from '../data/stats.js';
import { starValue } from '../data/stars.js';
import { babyForecast } from './breeding.js';
import { allFish } from './tanks.js';
import { inHall } from './hall.js';

/** What to breed for. */
export const GOALS = { stars: 'More stars', speed: 'Speed', agility: 'Agility', stamina: 'Stamina' };

const grown = (f) => f.growth >= 1 && !!f.genes && !SPECIES_BY_ID[f.speciesId].noBreed;
const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;

/** Species with a grown male and female: those without a gold statue first, then the ones closest to perfect. */
export function pairSpecies(state) {
  const by = {};
  for (const f of allFish(state)) if (grown(f)) { const e = (by[f.speciesId] ||= { id: f.speciesId, sex: new Set(), top: 0 }); e.sex.add(f.sex); e.top = Math.max(e.top, starValue(f).pct); }
  return Object.values(by).filter((e) => e.sex.size === 2).map((e) => ({ id: e.id, top: e.top, statue: inHall(state, e.id) }))
    .sort((a, b) => a.statue - b.statue || b.top - a.top || (SPECIES_BY_ID[a.id].name < SPECIES_BY_ID[b.id].name ? -1 : 1));
}

/** What a parent gives its average baby: [at the goal, in everything]. */
function gives(f, goal, now) {
  const gift = boostGift(f, now), m = Object.fromEntries(STAT_GENES.map((id) => [id, mean(copyValues(f, id, gift)) / 2])), all = m.speed + m.agility + m.stamina;
  return [goal === 'stars' ? all : m[goal], all];
}
/** How good the average baby of a couple is. */
export function pairScore(a, b, goal, now = Date.now()) {
  const A = gives(a, goal, now), B = gives(b, goal, now);
  return [A[0] + B[0], A[1] + B[1]];
}

/** Star value of the babies: { low, high } (the middle 80%, in %) and the chance of a perfect one (0 to 1). */
export function babyStars(a, b, now = Date.now()) {
  const gifts = [boostGift(a, now), boostGift(b, now)];
  let odds = new Map([[0, 1]]);
  for (const id of STAT_GENES) {
    const values = babyValues(a, b, id, gifts, 40), one = new Map(), next = new Map();
    for (const v of values) { const r = Math.round(v); one.set(r, (one.get(r) || 0) + 1 / values.length); }
    for (const [x, p] of odds) for (const [y, q] of one) next.set(x + y, (next.get(x + y) || 0) + p * q);
    odds = next;
  }
  const list = [...odds].sort((x, y) => x[0] - y[0]), most = STAT_LIMIT * STAT_GENES.length, pct = (v) => Math.floor(((v + most) / (2 * most)) * 100 + 1e-9);
  const at = (part) => { let p = 0; for (const [v, q] of list) { p += q; if (p >= part - 1e-9) return pct(v); } return 100; };
  return { low: at(0.1), high: at(0.9), perfect: odds.get(most) || 0 };
}

/** The best couples of a species: [{ a (male), b (female), stats, stars }], best first. */
export function bestPairs(state, speciesId, goal = 'stars', { count = 3, now = Date.now() } = {}) {
  // both parents count the same, so the best couples are among the best few of each sex
  const pick = (sex) => allFish(state).filter((f) => f.speciesId === speciesId && f.sex === sex && grown(f)).map((f) => [f, gives(f, goal, now)]).sort((x, y) => y[1][0] - x[1][0] || y[1][1] - x[1][1]).slice(0, count).map((x) => x[0]);
  const males = pick('m'), females = pick('f'), list = [];
  for (const a of males) for (const b of females) list.push({ a, b, score: pairScore(a, b, goal, now) });
  return list.sort((x, y) => y.score[0] - x.score[0] || y.score[1] - x.score[1]).slice(0, count)
    .map((p) => ({ ...p, stats: babyForecast(p.a, p.b, now), stars: babyStars(p.a, p.b, now) }));
}
