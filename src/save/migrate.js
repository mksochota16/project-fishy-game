/**
 * Save migrations: upgrade older save versions step by step to SAVE_VERSION.
 * Each step takes a save of version N and returns version N+1.
 */
import { SAVE_VERSION } from './schema.js';
import { splitIntoTanks } from '../sim/tanks.js';

// capacity steps of version-2 saves (one big tank)
const V2_FISH_CAP = [6, 8, 10, 12, 15, 18, 22, 26, 30, 35, 40];
const V2_DECOR_CAP = [6, 9, 12, 16, 20, 25, 30, 35, 40, 45];
const v2cap = (steps, k) => steps[Math.max(0, Math.min(Math.floor(Number(k) || 0), steps.length - 1))];

const STEPS = {
  // v2: colour variant split into an inherited morph plus a separate shiny flag;
  // new fields (happiness, personality, …) get defaults in normalize().
  1: (data) => ({
    ...data,
    version: 2,
    fish: (data.fish || []).map((f) => (f ? { ...f, morph: 0, shiny: f.variant === 'shiny' } : f)),
    eggs: (data.eggs || []).map((e) => (e ? { ...e, morph: 0, shiny: e.variant === 'shiny' } : e)),
  }),
  // v3: fish are drawn twice as big, so one tank holds fewer of them and the
  // player can own up to 4 tanks. An old tank becomes tank 1; if it held more
  // fish (or room) than one tank now fits, extra tanks are given for free and
  // each species stays together. Room for fish and decorations never shrinks.
  2: (data) => {
    const oldFish = v2cap(V2_FISH_CAP, data.upgrades?.fishCap);
    const oldDecor = v2cap(V2_DECOR_CAP, data.upgrades?.decorCap);
    const { tanks, decorStore } = splitIntoTanks(data, oldFish, oldDecor);
    const t0 = tanks[0];
    return {
      ...data,
      version: 3,
      fish: t0.fish, decor: t0.decor, eggs: t0.eggs, treasures: t0.treasures,
      theme: t0.theme, cleanliness: t0.cleanliness,
      upgrades: { ...(data.upgrades || {}), fishCap: t0.upgrades.fishCap, decorCap: t0.upgrades.decorCap },
      tanks: [{ id: t0.id, name: t0.name }, ...tanks.slice(1)],
      activeTank: 0,
      decorStore,
      // shells, glowstones, gems and nuggets now sell for a third: triple
      // the ones in the bag so their worth stays the same
      inventory: Object.fromEntries(Object.entries(data.inventory && typeof data.inventory === 'object' ? data.inventory : {})
        .map(([k, v]) => [k, Number.isFinite(v) ? Math.floor(v) * 3 : v])),
      flags: { ...(data.flags || {}), tanksGiven: tanks.length > 1 ? tanks.length : 0 },
    };
  },
};

export function migrate(data) {
  if (!data || typeof data !== 'object') throw new Error('This file is not a Fishy Lagoon save.');
  let v = Number(data.version);
  if (!Number.isInteger(v) || v < 1) throw new Error('The save has no valid version number.');
  if (v > SAVE_VERSION) {
    throw new Error('This save comes from a newer version of the game. Update the game, then try again.');
  }
  let out = data;
  while (v < SAVE_VERSION) {
    const step = STEPS[v];
    if (!step) throw new Error(`There is no upgrade path for save version ${v}.`);
    out = step(out);
    v = out.version;
  }
  return out;
}
