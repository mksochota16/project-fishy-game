/**
 * Save migrations: upgrade older save versions step by step to SAVE_VERSION.
 * Each step takes a save of version N and returns version N+1.
 */
import { SAVE_VERSION } from './schema.js';

const STEPS = {
  // 1: (data) => ({ ...data, version: 2, newField: defaultValue }),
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
