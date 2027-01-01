/**
 * Heredity. Every fish carries two copies of each gene, one from each parent,
 * and passes one of the two on at random. Number genes (stats, size, shape,
 * colours) show the average of the two copies; for body shading one copy
 * dominates and the other stays hidden, so a grandparent's soft stripes can
 * come back. A copy varies a little each time, and now and then it mutates.
 *
 * fish.genes = { a: [...], b: [...], mut: [gene ids], from: { gene id: 0 | 1 | 2 } }
 *   a, b  the copies from the first and second parent, in GENES order
 *   mut   genes that clearly mutated in this fish
 *   from  whose copy shows most: 1 first parent, 2 second, 0 a mix of both
 * Plain functions without DOM, so they can be tested on their own.
 */
import { SPECIES_BY_ID } from '../data/species.js';

export const STAT_LIMIT = 30;
const LIMIT = STAT_LIMIT;                         // the most a fish can differ from its species, in stat points
/**
 * wild: spread of shop fish; max: limit of one copy; jitter: small change each
 * generation; jump: size of a mutation; show: the most a look can differ once
 * drawn. Averages of two copies land close to the middle, so looks are
 * stretched on the way to `show` (see traits) and ordinary fish still differ.
 */
const num = (id, wild, max, jitter, jump, show = 0) => ({ id, wild, max, jitter, jump, show });
/** Babies' stats vary a lot, so choosing the best parents gets to 85-90% star value in 4 to 5 generations. */
const STAT_JITTER = 14;
export const GENES = [
  num('speed', 13, LIMIT, STAT_JITTER, [6, 15]), num('agility', 13, LIMIT, STAT_JITTER, [6, 15]), num('stamina', 13, LIMIT, STAT_JITTER, [6, 15]),
  num('size', 9, 16, 1, [4, 9], 22),      // percent bigger or smaller
  num('shape', 6, 11, 0.8, [3, 7], 16),   // percent longer (+) or rounder (−)
  num('hue', 10, 16, 1.1, [5, 11], 30),   // turn of the body colour, degrees
  num('fin', 15, 28, 1.4, [9, 18], 70),   // turn of the fin and pattern colour
  num('light', 6, 10, 0.7, [3, 7], 13),   // percent lighter or darker
  { id: 'mark', pick: 5 }, { id: 'tint', pick: 10 },
  // newer genes only go at the end: fish from older versions get them from their id
  num('eye', 9, 15, 0.9, [4, 9], 25),     // percent bigger or smaller
  num('finSize', 14, 25, 1.4, [7, 15], 45),
  num('tailSize', 14, 25, 1.4, [7, 15], 45),
  num('belly', 16, 28, 1.4, [9, 18], 50), // turn of the belly colour, degrees
  // the marking, all from -10 to 10: number and width of stripes, how much of the body it covers, how strong it is
  num('many', 8, 10, 0.7, [3, 8], 10), num('width', 8, 10, 0.7, [3, 8], 10), num('reach', 8, 10, 0.7, [3, 8], 10), num('bold', 8, 10, 0.7, [3, 8], 10),
];
const OLD_LENGTHS = [10, 14];             // how many genes fish had in versions 25 and 26
const STRETCH = 2.6;
const AT = Object.fromEntries(GENES.map((g, i) => [g.id, i]));
export const STAT_GENES = ['speed', 'agility', 'stamina'];
/** Body markings, from weakest to strongest: the stronger of the two copies shows. Never dots or blotches: they read as a rash. */
export const MARKS = ['none', 'belly', 'back', 'tail', 'stripes'];
export const MARK_NAMES = { belly: 'belly colour', back: 'back colour', tail: 'two-tone body', stripes: 'stripes' };
/** Colours of markings. The first two are made from the fish's own colour (geneArt.js: markTint). */
export const TINTS = [['light', null], ['deep', null], ['cream', '#fff0c8'], ['gold', '#ffc928'], ['orange', '#ff8a2a'], ['pink', '#ff7db8'], ['turquoise', '#27d3c5'], ['blue', '#3d78ff'], ['violet', '#9b62f2'], ['dark', '#27325a']];
const MARK_ODDS = [0.5, 0.6, 0.7, 0.8, 1];   // running totals for one wild copy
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

/** Stat food adds to the copy a parent passes on, never past the limit. */
function addGift(copy, gift) {
  for (const [id, v] of Object.entries(gift || {})) copy[AT[id]] = round1(clamp(copy[AT[id]] + v, LIMIT));
  return copy;
}

/** A baby's genes. `p` and `q` are the parents; `gifts`: what stat food adds to the copy from each, [{ speed: 10 }, null]. */
export function inherit(p, q, r = Math.random, gifts = []) {
  const mut = new Set(), a = addGift(passOn(p, r, mut), gifts[0]), b = addGift(passOn(q, r, mut), gifts[1]), out = { a, b, mut: [], from: {} };
  const me = traits({ genes: out }), P = traits(p), Q = traits(q);
  for (const g of GENES) {
    if (g.id === 'mark') { out.from.mark = a[AT.mark] === b[AT.mark] ? 0 : a[AT.mark] > b[AT.mark] ? 1 : 2; continue; }
    if (g.id === 'tint') continue;
    const dp = Math.abs(me[g.id] - P[g.id]), dq = Math.abs(me[g.id] - Q[g.id]), apart = Math.abs(P[g.id] - Q[g.id]);
    out.from[g.id] = apart < g.wild * 0.25 || Math.abs(dp - dq) < apart * 0.3 ? 0 : dp < dq ? 1 : 2;
  }
  // a mutation only counts when it can be seen
  out.mut = GENES.map((g) => g.id).filter((id) => mut.has(id) && (id === 'mark' ? me.mark !== 'none' && me.mark !== P.mark && me.mark !== Q.mark : id !== 'tint' && (me[id] > Math.max(P[id], Q[id]) + 0.5 || me[id] < Math.min(P[id], Q[id]) - 0.5)));
  return out;
}

const NEUTRAL = Object.freeze({ speed: 0, agility: 0, stamina: 0, size: 0, shape: 0, hue: 0, fin: 0, light: 0, mark: 'none', tint: 0, eye: 0, finSize: 0, tailSize: 0, belly: 0, many: 0, width: 0, reach: 0, bold: 0 });
const cache = new WeakMap();
/** What the genes show. Fish without genes (rivals, Bella) are plain members of their species. */
export function traits(f) {
  const G = f?.genes;
  if (!G) return NEUTRAL;
  let out = cache.get(G);
  if (out) return out;
  out = {};
  for (const [i, g] of GENES.entries()) {
    if (g.pick) continue;
    const v = (G.a[i] + G.b[i]) / 2;
    out[g.id] = Math.round(g.show ? g.show * Math.tanh((STRETCH * v) / g.max) : v);
  }
  const top = G.a[AT.mark] >= G.b[AT.mark] ? G.a : G.b;
  out.mark = MARKS[top[AT.mark]]; out.tint = top[AT.tint];
  cache.set(G, out);
  return out;
}

/** Equally likely values of the stat copy a parent passes on: either of its two, changed a little, plus stat food. The limit holds for each copy. */
export function copyValues(p, id, gift = null, steps = 8) {
  const i = AT[id], G = p.genes || NEUTRAL_COPY, out = [];
  for (const v of [G.a[i], G.b[i]]) for (let k = 0; k < steps; k++) out.push(clamp(clamp(v + ((2 * k + 1) / steps - 1) * STAT_JITTER, LIMIT) + (gift?.[id] || 0), LIMIT));
  return out;
}

/** Equally likely stat differences for a baby of these two: the average of a copy from each. */
export function babyValues(p, q, id, gifts = [], steps = 8) {
  const B = copyValues(q, id, gifts[1], steps);
  return copyValues(p, id, gifts[0], steps).flatMap((x) => B.map((y) => (x + y) / 2));
}

/** Likely range of a stat difference for a baby of these two (the middle 80%). */
export function babyRange(p, q, id, gifts = []) {
  const all = babyValues(p, q, id, gifts).sort((x, y) => x - y);
  return [Math.round(all[Math.floor(all.length * 0.1)]), Math.round(all[Math.ceil(all.length * 0.9) - 1])];
}
const NEUTRAL_COPY = { a: GENES.map(() => 0), b: GENES.map(() => 0) };

/** Check saved genes; anything damaged or missing is worked out from the fish's id. */
export function normalizeGenes(v, speciesId, id) {
  if (!hasGenes(speciesId)) return null;
  const whole = (c) => Array.isArray(c) && (c.length === GENES.length || OLD_LENGTHS.includes(c.length))
    && c.every((n, i) => Number.isFinite(n) && (!GENES[i].pick || (Number.isInteger(n) && n >= 0 && n < GENES[i].pick)));
  const late = wildGenes(seeded(id), 0.6);
  if (!whole(v?.a) || !whole(v?.b)) return late;
  // copies from older versions are shorter: the newer genes come from the id
  const copy = (c, spare) => GENES.map((g, i) => (i >= c.length ? spare[i] : g.pick ? c[i] : clamp(c[i], g.max)));
  const a = copy(v.a, late.a), b = copy(v.b, late.b);
  const ids = GENES.map((g) => g.id), from = {};
  for (const k of ids) if ([0, 1, 2].includes(v.from?.[k])) from[k] = v.from[k];
  return { a, b, mut: Array.isArray(v.mut) ? ids.filter((k) => v.mut.includes(k)) : [], from };
}

/** What can be told about a look: words for more and for less, and from how much on it is worth saying. */
export const LOOKS = {
  size: ['extra big', 'extra small', 10], eye: ['big eyes', 'small eyes', 10],
  finSize: ['long fins', 'short fins', 18], tailSize: ['big tail', 'small tail', 18],
  shape: ['slim', 'round', 7], light: ['bright', 'deep-coloured', 6],
  hue: ['unusual body colour', 'unusual body colour', 13], fin: ['unusual fin colour', 'unusual fin colour', 28],
  belly: ['unusual belly colour', 'unusual belly colour', 22],
};
const MOST = 5;                           // the panel names only the clearest looks
/** Looks that a body shape can't show (by art name). */
const HIDDEN = {
  finSize: ['jellyBell', 'starlightRay', 'velvetManta'],
  tailSize: ['jellyBell', 'starlightRay', 'velvetManta', 'ribbonEel', 'speckledMoray', 'curlySeahorse', 'leafyDrifter', 'giantSunfloat'],
  belly: ['moonDisc', 'starlightRay', 'leafyDrifter', 'crystalFinling', 'jellyBell', 'glassAngel', 'paddleTurtle', 'thornyLionet', 'paintboxDragonet'],
};
export const showsLook = (speciesId, id) => !HIDDEN[id]?.includes(SPECIES_BY_ID[speciesId]?.art);
export const COUNT = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** Number of stripes, 2 to 8. */
export const stripeCount = (T) => Math.max(2, Math.min(8, Math.round(5 + T.many * 0.3)));
/** The marking in words; `colour` is the colour that shows on this fish (geneArt.js: markColour). */
export function markText(T, colour = '') {
  const c = colour ? `${colour} ` : '';
  if (T.mark === 'stripes') return `${COUNT[stripeCount(T)]} ${T.width > 3 ? 'broad ' : T.width < -3 ? 'thin ' : ''}${c}stripes`;
  return colour ? `${c}${{ belly: 'belly', back: 'back', tail: 'rear' }[T.mark]}` : MARK_NAMES[T.mark];
}
/** Short descriptions of what makes this fish special: [{ id, text, from, mut }]. */
export function features(f, colour = '') {
  const G = f?.genes, T = traits(f);
  if (!G) return [];
  const all = Object.entries(LOOKS)
    .filter(([id, [,, min]]) => Math.abs(T[id]) >= min && showsLook(f.speciesId, id))
    .map(([id, [hi, lo, min]]) => ({ id, text: T[id] > 0 ? hi : lo, k: Math.abs(T[id]) / min + (G.mut.includes(id) ? 9 : 0) }))
    .sort((x, y) => y.k - x.k);
  if (T.mark !== 'none') all.unshift({ id: 'mark', text: markText(T, colour) });
  return all.slice(0, MOST).map(({ id, text }) => ({ id, text, from: G.from?.[id], mut: G.mut.includes(id) }));
}

/** One sentence for the hatching message, or ''. */
export function birthNote(f, p, q) {
  if (!f.genes || !p || !q) return '';
  const T = traits(f), P = traits(p), Q = traits(q), said = [];
  if (T.mark !== 'none') {
    const like = [[P, p], [Q, q]].find(([X]) => X.mark === T.mark), own = T.mark === 'stripes' ? markText(T) : `a ${MARK_NAMES[T.mark]}`;
    said.push(like ? `has ${like[1].name}'s ${MARK_NAMES[T.mark]}` : `has ${own}, unlike either parent`);
  } else {
    const parts = { eye: ['bigger eyes', 'smaller eyes'], finSize: ['longer fins', 'shorter fins'], tailSize: ['a bigger tail', 'a smaller tail'] };
    const id = Object.keys(parts).find((k) => f.genes.mut.includes(k) && showsLook(f.speciesId, k));
    if (id) said.push(`has ${parts[id][T[id] > P[id] ? 0 : 1]} than both parents`);
  }
  const words = { speed: ['faster', 'slower'], agility: ['nimbler', 'less nimble'], stamina: ['tougher', 'more delicate'] };
  const best = STAT_GENES.map((id) => ({ id, up: T[id] - Math.max(P[id], Q[id]), down: Math.min(P[id], Q[id]) - T[id] })).sort((x, y) => Math.max(y.up, y.down) - Math.max(x.up, x.down))[0];
  if (Math.max(best.up, best.down) >= 2) said.push(`is ${words[best.id][best.up >= best.down ? 0 : 1]} than both parents`);
  return said.length ? `${f.name} ${said.join(' and ')}!` : '';
}
