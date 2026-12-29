/**
 * Fishing pond: rods, depths, fish and the catch book.
 * state.pond = { rod: 0..3, book: { speciesId: { n, best (cm) } } }
 */
import { GAME_PAY } from './economy.js';
import { SPECIES, isDemanding } from './species.js';

export const LAYER_H = 1000;             // height of one depth in world units
export const LAYERS = [
  { name: 'Sunny shallows', from: 0, to: 10, points: 8 },
  { name: 'Weedy slope', from: 10, to: 25, points: 14 },
  { name: 'Blue water', from: 25, to: 50, points: 22 },
  { name: 'Twilight', from: 50, to: 90, points: 32 },
];
export const RODS = [
  { name: 'Bamboo rod', price: 0, level: 1, sink: 170, reel: 150, line: 1 },
  { name: 'River rod', price: 900, level: 6, sink: 270, reel: 270, line: 1.12 },
  { name: 'Sea rod', price: 3500, level: 14, sink: 360, reel: 370, line: 1.25 },
  { name: 'Deep rod', price: 10000, level: 26, sink: 440, reel: 460, line: 1.4 },
];
export const CASTS = 5;
export const layerAt = (y) => Math.max(0, Math.min(LAYERS.length - 1, Math.floor(y / LAYER_H)));
/** Metres shown for a depth in world units. */
export function metres(y) { const i = layerAt(y), L = LAYERS[i]; return Math.round(L.from + (L.to - L.from) * Math.max(0, Math.min(1, y / LAYER_H - i))); }

/** Every fish of the pond, from the shallows to the twilight: ordinary species only, never ones with special needs. */
export const POND_FISH = SPECIES.filter((s) => !s.breedingOnly && !s.breed && !s.secret && !isDemanding(s)).sort((a, b) => a.unlockLevel - b.unlockLevel || a.price.coins - b.price.coins);
export const layerOf = (id) => Math.min(LAYERS.length - 1, Math.floor(POND_FISH.findIndex((s) => s.id === id) * LAYERS.length / POND_FISH.length));
/** Who swims at a depth. Species far above your level stay away, but never leave a depth empty. */
export function pondPool(layer, level) {
  const mine = POND_FISH.filter((s) => layerOf(s.id) === layer), near = mine.filter((s) => s.unlockLevel <= level + 3);
  return near.length ? near : [mine[0]];
}

export const usualCm = (sp) => Math.round(sp.adultSize * 24);
/** Size compared with a usual fish of its kind: mostly 0.75 to 1.25, rarely up to 1.7. */
export const rollSize = (r = Math.random) => (r() < 0.07 ? 1.3 + r() * 0.4 : 0.72 + (r() + r()) * 0.27);
export const cmOf = (sp, size) => Math.max(1, Math.round(usualCm(sp) * size * 10) / 10);
export const scoreOf = (layer, size, shiny) => Math.round(LAYERS[layer].points * (0.4 + 0.6 * size) * (shiny ? 2.5 : 1));
export const releaseCoins = (layer) => Math.round((7 + layer * 6) * GAME_PAY);

export function normalizePond(v) {
  const rod = Math.floor(Number(v?.rod)), book = {};
  for (const s of POND_FISH) {
    const b = v?.book?.[s.id];
    if (b && Number.isInteger(b.n) && b.n > 0) book[s.id] = { n: Math.min(b.n, 99999), best: Number.isFinite(b.best) ? Math.max(0, Math.min(999, b.best)) : 0 };
  }
  return { rod: rod >= 0 && rod < RODS.length ? rod : 0, book };
}
/** Write a catch into the book. Returns true for a new record size. */
export function noteCatch(state, id, cm) {
  const P = (state.pond = state.pond || normalizePond(null)), b = (P.book[id] ||= { n: 0, best: 0 }), record = b.n > 0 && cm > b.best;
  b.n++; b.best = Math.max(b.best, cm);
  return record;
}
export const nextRod = (state) => { const i = (state.pond?.rod || 0) + 1; return RODS[i] ? { index: i, ...RODS[i] } : null; };
export function buyRod(state) {
  const r = nextRod(state);
  if (!r || state.player.level < r.level || state.player.coins < r.price) return false;
  state.pond = state.pond || normalizePond(null);
  state.player.coins -= r.price; state.pond.rod = r.index;
  return true;
}
