/**
 * Heredity. Every fish carries two copies of each gene, one from each parent,
 * and passes one of the two on at random. Number genes (stats, size, shape,
 * colours) show the average of the two copies; for markings one copy
 * dominates and the other stays hidden, so a grandparent's stripes can come
 * back. A copy varies a little each time, and now and then it mutates.
 *
 * fish.genes = { a: [...], b: [...], mut: [gene ids], from: { gene id: 0 | 1 | 2 } }
 *   a, b  the copies from the first and second parent, in GENES order
 *   mut   genes that clearly mutated in this fish
 *   from  whose copy shows most: 1 first parent, 2 second, 0 a mix of both
 * Plain functions without DOM, so they can be tested on their own.
 */
import { SPECIES_BY_ID } from '../data/species.js';

const LIMIT = 30;                         // the most a fish can differ from its species, in stat points
/** wild: spread of shop fish; max: limit of one copy; jitter: small change each generation; jump: size of a mutation. */
const num = (id, wild, max, jitter, jump) => ({ id, wild, max, jitter, jump });
export const GENES = [
  num('speed', 13, LIMIT, 1.5, [6, 15]), num('agility', 13, LIMIT, 1.5, [6, 15]), num('stamina', 13, LIMIT, 1.5, [6, 15]),
  num('size', 9, 16, 1, [4, 9]),          // percent bigger or smaller
  num('shape', 6, 11, 0.8, [3, 7]),       // percent longer (+) or rounder (−)
  num('hue', 16, 34, 1.5, [10, 22]),      // turn of the body colour, degrees
  num('fin', 26, 60, 2, [18, 40]),        // turn of the fin and pattern colour
  num('light', 7, 12, 0.8, [4, 8]),       // percent lighter or darker
  { id: 'mark', pick: 5 }, { id: 'tint', pick: 6 },
];
const AT = Object.fromEntries(GENES.map((g, i) => [g.id, i]));
export const STAT_GENES = ['speed', 'agility', 'stamina'];
/** Markings, from weakest to strongest: the stronger of the two copies shows. */
export const MARKS = ['none', 'freckles', 'patch', 'spots', 'stripes'];
export const MARK_NAMES = { freckles: 'freckles', patch: 'a back patch', spots: 'spots', stripes: 'stripes' };
export const TINTS = [['white', '#ffffff'], ['dark', '#2b3550'], ['golden', '#ffd23f'], ['coral', '#ff6f61'], ['sky-blue', '#5fd0ff'], ['violet', '#a06be8']];
const MARK_ODDS = [0.62, 0.74, 0.83, 0.92, 1];   // running totals for one wild copy
const MUTATION = 1 / 12;

const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const round1 = (v) => Math.round(v * 10) / 10;

/** A repeatable random source from a text, so old fish always get the same genes. */
export function seeded(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Bella has fixed looks and no genes. */
export const hasGenes = (speciesId) => !SPECIES_BY_ID[speciesId]?.noBreed;

function wildCopy(r, k) {
  return GENES.map((g) => {
    if (g.id === 'mark') { const v = r(); return MARK_ODDS.findIndex((o) => v <= o); }
    if (g.pick) return Math.floor(r() * g.pick);
    return round1((r() + r() - 1) * g.wild * k);
  });
}
/** Genes of a shop or wild fish. `k` narrows the spread (fish from old saves stay close to what they were). */
export const wildGenes = (r = Math.random, k = 1) => ({ a: wildCopy(r, k), b: wildCopy(r, k), mut: [], from: {} });

/** One copy of every gene from a parent, with small changes and rare mutations. */
function passOn(parent, r, mut) {
  const G = parent.genes || wildGenes(seeded(parent.id), 0.6);
  return GENES.map((g, i) => {
    let v = (r() < 0.5 ? G.a : G.b)[i];
    const jump = r() < MUTATION;
    if (g.pick) {
      if (jump) { const n = Math.floor(r() * g.pick); if (n !== v) { v = n; mut.add(g.id); } }
      return v;
    }
    v += (r() * 2 - 1) * g.jitter;
    if (jump) { v += (r() < 0.5 ? -1 : 1) * (g.jump[0] + r() * (g.jump[1] - g.jump[0])); mut.add(g.id); }
    return round1(clamp(v, g.max));
  });
}

/** A baby's genes. `p` and `q` are the parents. */
export function inherit(p, q, r = Math.random) {
  const mut = new Set(), a = passOn(p, r, mut), b = passOn(q, r, mut), out = { a, b, mut: [], from: {} };
  const me = traits({ genes: out }), P = traits(p), Q = traits(q);
  for (const g of GENES) {
    if (g.id === 'mark') { out.from.mark = a[AT.mark] === b[AT.mark] ? 0 : a[AT.mark] > b[AT.mark] ? 1 : 2; continue; }
    if (g.id === 'tint') continue;
    const dp = Math.abs(me[g.id] - P[g.id]), dq = Math.abs(me[g.id] - Q[g.id]), apart = Math.abs(P[g.id] - Q[g.id]);
    out.from[g.id] = apart < g.wild * 0.25 || Math.abs(dp - dq) < apart * 0.3 ? 0 : dp < dq ? 1 : 2;
  }
  // a mutation only counts when it can be seen
  out.mut = [...mut].filter((id) => (id === 'mark' ? me.mark !== 'none' && me.mark !== P.mark && me.mark !== Q.mark : id === 'tint' ? me.mark !== 'none' && me.tint !== P.tint && me.tint !== Q.tint : me[id] > Math.max(P[id], Q[id]) + 0.5 || me[id] < Math.min(P[id], Q[id]) - 0.5));
  return out;
}

const NEUTRAL = Object.freeze({ speed: 0, agility: 0, stamina: 0, size: 0, shape: 0, hue: 0, fin: 0, light: 0, mark: 'none', tint: 0 });
const cache = new WeakMap();
/** What the genes show. Fish without genes (rivals, Bella) are plain members of their species. */
export function traits(f) {
  const G = f?.genes;
  if (!G) return NEUTRAL;
  let out = cache.get(G);
  if (out) return out;
  out = {};
  for (const [i, g] of GENES.entries()) if (!g.pick) out[g.id] = Math.round((G.a[i] + G.b[i]) / 2);
  const top = G.a[AT.mark] >= G.b[AT.mark] ? G.a : G.b;
  out.mark = MARKS[top[AT.mark]]; out.tint = top[AT.tint];
  cache.set(G, out);
  return out;
}

/** Likely range of a stat difference for a baby of these two (the middle 80%). */
export function babyRange(p, q, id) {
  const i = AT[id], P = p.genes || NEUTRAL_COPY, Q = q.genes || NEUTRAL_COPY, all = [];
  for (const x of [P.a[i], P.b[i]]) for (const y of [Q.a[i], Q.b[i]]) all.push((x + y) / 2);
  return [Math.round(Math.max(-LIMIT, Math.min(...all) - 1.5)), Math.round(Math.min(LIMIT, Math.max(...all) + 1.5))];
}
const NEUTRAL_COPY = { a: GENES.map(() => 0), b: GENES.map(() => 0) };

/** Check saved genes; anything damaged or missing is worked out from the fish's id. */
export function normalizeGenes(v, speciesId, id) {
  if (!hasGenes(speciesId)) return null;
  const copy = (c) => (Array.isArray(c) && c.length === GENES.length && c.every((n, i) => Number.isFinite(n) && (!GENES[i].pick || (Number.isInteger(n) && n >= 0 && n < GENES[i].pick)))
    ? c.map((n, i) => (GENES[i].pick ? n : clamp(n, GENES[i].max))) : null);
  const a = copy(v?.a), b = copy(v?.b);
  if (!a || !b) return wildGenes(seeded(id), 0.6);
  const ids = GENES.map((g) => g.id), from = {};
  for (const k of ids) if ([0, 1, 2].includes(v.from?.[k])) from[k] = v.from[k];
  return { a, b, mut: Array.isArray(v.mut) ? ids.filter((k) => v.mut.includes(k)) : [], from };
}

const LOOKS = {
  size: ['extra big', 'extra small', 6], shape: ['slim', 'round', 4], light: ['bright', 'deep-coloured', 4],
};
/** Short descriptions of what makes this fish special: [{ id, text, from, mut }]. */
export function features(f) {
  const T = traits(f), out = [], G = f?.genes;
  const add = (id, text) => out.push({ id, text, from: G.from?.[id], mut: G.mut.includes(id) || (id === 'mark' && G.mut.includes('tint')) });
  if (!G) return out;
  if (T.mark !== 'none') add('mark', `${TINTS[T.tint][0]} ${MARK_NAMES[T.mark].replace('a ', '')}`);
  for (const [id, [hi, lo, min]] of Object.entries(LOOKS)) if (Math.abs(T[id]) >= min) add(id, T[id] > 0 ? hi : lo);
  if (Math.abs(T.hue) >= 9) add('hue', 'unusual body colour');
  if (Math.abs(T.fin) >= 16) add('fin', 'unusual fin colour');
  return out;
}

/** One sentence for the hatching message, or ''. */
export function birthNote(f, p, q) {
  if (!f.genes || !p || !q) return '';
  const T = traits(f), P = traits(p), Q = traits(q), said = [];
  if (T.mark !== 'none') {
    const like = [[P, p], [Q, q]].find(([X]) => X.mark === T.mark);
    said.push(like ? `has ${like[1].name}'s ${MARK_NAMES[T.mark].replace('a ', '')}` : `has ${MARK_NAMES[T.mark]}, unlike either parent`);
  }
  const words = { speed: ['faster', 'slower'], agility: ['nimbler', 'less nimble'], stamina: ['tougher', 'more delicate'] };
  const best = STAT_GENES.map((id) => ({ id, up: T[id] - Math.max(P[id], Q[id]), down: Math.min(P[id], Q[id]) - T[id] })).sort((x, y) => Math.max(y.up, y.down) - Math.max(x.up, x.down))[0];
  if (Math.max(best.up, best.down) >= 2) said.push(`is ${words[best.id][best.up >= best.down ? 0 : 1]} than both parents`);
  return said.length ? `${f.name} ${said.join(' and ')}!` : '';
}
