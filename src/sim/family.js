/**
 * Family records. Fish only know the ids of their parents, so a short record of
 * every ancestor within five generations of a living fish (or egg) is kept in
 * state.family, once per ancestor. Records nobody needs any more are dropped.
 *
 * state.family  = { fishId: { s, n, x, m, h, a, b, u, o, p, k, g } }  see recordOf
 * state.records = { speed: { v, f: record, at }, … }                   see RECORDS
 */
import { SPECIES_BY_ID } from '../data/species.js';
import { ownStats, STAT_NAMES } from '../data/stats.js';
import { GENES, normalizeGenes } from './genes.js';
import { allFish, activeIndex, tankCount } from './tanks.js';
import { sizeCm } from './fish.js';

export const GENERATIONS = 5;
const MOST = 2500;                        // records kept at the very most, nearest relatives first

/** A small copy of a fish. `o`: whose copy of each gene shows, one digit per gene, '-' when unknown. */
export function recordOf(f) {
  const G = f.genes, r = { s: f.speciesId, n: f.name, x: f.sex, g: f.gen || 0 };
  if (f.morph) r.m = f.morph;
  if (f.shiny) r.h = 1;
  if (G) {
    r.a = G.a; r.b = G.b;
    if (G.mut.length) r.u = G.mut;
    if (Object.keys(G.from).length) r.o = GENES.map((g) => G.from[g.id] ?? '-').join('');
  }
  if (f.parents?.length === 2) r.p = f.parents;
  if (f.kin) r.k = f.kin;
  return r;
}

/** The record as something that can be drawn and measured like a grown fish. */
export function fishOf(r, id) {
  const from = {};
  if (r.o) GENES.forEach((g, i) => { if (r.o[i] >= '0') from[g.id] = Number(r.o[i]); });
  return {
    id, speciesId: r.s, name: r.n, sex: r.x, morph: r.m || 0, shiny: !!r.h, growth: 1, gen: r.g || 0,
    genes: r.a ? { a: r.a, b: r.b, mut: r.u || [], from } : null, parents: r.p || null, kin: r.k || null,
  };
}

const allEggs = (state) => [...(state.eggs || []), ...(state.tanks || []).flatMap((t) => t.eggs || [])];
const liveMap = (state) => new Map(allFish(state).map((f) => [f.id, f]));

/**
 * Bring the records up to date. Call before a fish leaves for good (so its
 * children remember it) and after eggs are laid.
 */
export function syncFamily(state) {
  const old = state.family || {}, live = liveMap(state), keep = {};
  let count = 0, wave = [...live.values(), ...allEggs(state)].flatMap((f) => f.parents || []);
  for (let depth = 1; depth <= GENERATIONS && wave.length; depth++) {
    const next = [];
    for (const id of wave) {
      if (keep[id] || count >= MOST) continue;
      const f = live.get(id), r = f ? recordOf(f) : old[id];
      if (!r) continue;
      keep[id] = r; count++;
      if (r.p) next.push(...r.p);
    }
    wave = next;
  }
  state.family = keep;
}

/** A relative by id: { fish, alive, tank }, or null when nothing is known. */
export function relative(state, id) {
  const a = activeIndex(state);
  for (let i = 0; i < tankCount(state); i++) {
    const f = (i === a ? state.fish : state.tanks[i].fish || []).find((x) => x.id === id);
    if (f) return { fish: f, alive: true, tank: i };
  }
  const r = state.family?.[id];
  return r ? { fish: fishOf(r, id), alive: false, tank: -1 } : null;
}

/**
 * The ancestors of a fish: { id, fish, alive, tank, name, parents: [node, node] | null }.
 * A parent only known by name has fish: null.
 */
export function treeOf(state, id, depth = GENERATIONS) {
  const live = liveMap(state);
  const node = (nid, name, left) => {
    const f = live.get(nid), r = state.family?.[nid], fish = f || (r ? fishOf(r, nid) : null);
    const n = { id: nid, fish, alive: !!f, name: fish?.name || name || 'Unknown', parents: null };
    if (fish && left > 0 && (fish.parents?.length === 2 || fish.kin)) n.parents = [0, 1].map((k) => node(fish.parents?.[k], fish.kin?.[k], left - 1));
    return n;
  };
  return node(id, '', depth);
}

/** How many different ancestors of a tree are known, and how far back it goes. */
export function treeFacts(tree) {
  const seen = new Set();
  let deep = 0;
  (function walk(n, d) { deep = Math.max(deep, d); for (const p of n.parents || []) { if (p.fish) seen.add(p.id); walk(p, d + 1); } })(tree, 0);
  return { known: seen.size, deep };
}

export const childrenOf = (state, id) => allFish(state).filter((f) => f.parents?.includes(id));

/** The generation of a baby of these two: shop and wild fish are generation 0. */
export const nextGen = (p, q) => 1 + Math.max(p?.gen || 0, q?.gen || 0);

// ---------- records ----------

export const RECORDS = [
  ...Object.entries(STAT_NAMES).map(([id, name]) => ({ id, name: { speed: 'Fastest', agility: 'Nimblest', stamina: 'Toughest' }[id], of: (f) => ownStats(f)[id], text: (v) => `${name} ${v}` })),
  { id: 'big', name: 'Biggest', grown: true, of: (f) => Number(sizeCm(f)), text: (v) => `${v} cm` },
  { id: 'small', name: 'Smallest', grown: true, low: true, of: (f) => Number(sizeCm(f)), text: (v) => `${v} cm` },
  { id: 'line', name: 'Longest family line', min: 1, of: (f) => f.gen || 0, text: (v) => `${v} generation${v === 1 ? '' : 's'}` },
];

/** Compare a fish with the record holders. Returns the records it broke (an empty list right after the first fish). */
export function checkRecords(state, f, now = Date.now()) {
  const broke = [];
  if (SPECIES_BY_ID[f.speciesId]?.secret) return broke;
  state.records ||= {};
  for (const R of RECORDS) {
    if (R.grown && f.growth < 1) continue;
    const v = R.of(f), old = state.records[R.id];
    if (v < (R.min || 0) || (old && (R.low ? v >= old.v : v <= old.v))) continue;
    if (old && old.id !== f.id) broke.push(R);
    state.records[R.id] = { v, id: f.id, f: recordOf(f), at: now };
  }
  return broke;
}

// ---------- saves ----------

const isId = (v) => typeof v === 'string' && v.length < 40;
export function normalizeRecord(r, id) {
  if (!r || typeof r !== 'object' || !SPECIES_BY_ID[r.s]) return null;
  const name = (v) => String(v).slice(0, 16);
  const out = { s: r.s, n: name(r.n ?? 'Unknown'), x: r.x === 'f' ? 'f' : 'm', g: Number.isInteger(r.g) && r.g > 0 ? Math.min(9999, r.g) : 0 };
  if (r.m === 1 || r.m === 2) out.m = r.m;
  if (r.h) out.h = 1;
  const G = normalizeGenes({ a: r.a, b: r.b, mut: r.u }, r.s, id);
  if (G) { out.a = G.a; out.b = G.b; if (G.mut.length) out.u = G.mut; }
  if (typeof r.o === 'string' && /^[-012]{1,40}$/.test(r.o)) out.o = r.o;
  if (Array.isArray(r.p) && r.p.length === 2 && r.p.every(isId)) out.p = r.p;
  if (Array.isArray(r.k) && r.k.length === 2) out.k = r.k.map(name);
  return out;
}

export function normalizeFamily(src) {
  const out = {};
  if (src && typeof src === 'object') for (const [id, r] of Object.entries(src)) { const n = isId(id) && normalizeRecord(r, id); if (n) out[id] = n; }
  return out;
}

export function normalizeRecords(src) {
  const out = {};
  if (src && typeof src === 'object') for (const R of RECORDS) {
    const e = src[R.id], f = e && normalizeRecord(e.f, String(e.id));
    if (f && Number.isFinite(e.v)) out[R.id] = { v: e.v, id: String(e.id).slice(0, 40), f, at: Number.isFinite(e.at) ? e.at : 0 };
  }
  return out;
}
