/**
 * Happiness (0–100 per fish), fun, friendship and tank cleanliness.
 * Like hunger, all of this only changes while the game is open (play time).
 *
 * Happiness drifts toward a target built from care, play, comfort and
 * social parts (see `happinessParts`). Effects are read by treasures,
 * breeding and behaviour through the helpers at the bottom.
 */
import { SPECIES_BY_ID } from '../data/species.js';
import { DECOR_BY_TYPE } from '../data/decor.js';
import { fishCapacity, decorCapacity } from '../data/economy.js';
import { HIDING_DECOR, PERSONALITIES, friendLevel, FRIEND_NAMES } from '../data/traits.js';
import { HUNGRY_AT } from './fish.js';
import { companyFacts, wishParts } from './company.js';
import { clamp, approach } from '../core/util.js';

export const HAPPY = 70;        // treasures faster, playful behaviour
export const VERY_HAPPY = 80;   // breeding bonus
export const UNHAPPY = 35;      // no breeding, slower treasures, sulking

const RISE_PER_SEC = 1.5 / 60;  // happiness moves ~1.5 pts per play-minute up…
const FALL_PER_SEC = 1 / 60;    // …and ~1 pt per minute down
const FUN_DRAIN = 100 / (2 * 3600); // fun 100 -> 0 in ~2 h of play
const FRIEND_PER_SEC = 0.6 / 60;    // friendship points while happy (60+)

/** Cleanliness 100 -> 0 in ~3 h of play for a tank of ~6 fish. */
const DIRT_PER_SEC = 100 / (3 * 3600);

/** Tank-wide facts used by every fish's happiness, computed about once a second. */
export function tankContext(state, now = Date.now()) {
  const types = new Set(state.decor.map((d) => d.type));
  const counts = {};
  for (const f of state.fish) counts[f.speciesId] = (counts[f.speciesId] || 0) + 1;
  return {
    fishCount: state.fish.length,
    fishCap: fishCapacity(state),
    decorCount: state.decor.length,
    decorCap: decorCapacity(state),
    types,
    hiding: [...types].some((t) => HIDING_DECOR.has(t)),
    counts,
    company: companyFacts(state.fish),
    env: state.env,
    cleanliness: state.cleanliness ?? 100,
    curious: (state.curiousUntil || 0) > now,
    comfortBonus: state.comfortBonus || 0,   // gadgets (mood lamp) add to this
    now,
  };
}

/** The pieces that make up a fish's happiness target, for the info panel. */
export function happinessParts(f, ctx) {
  const parts = [];
  const add = (label, value) => { if (Math.round(value) !== 0) parts.push({ label, value: Math.round(value) }); };
  const p = f.personality;
  const greedy = p === 'greedy' ? 1.5 : 1;

  // care
  if (f.hunger >= 100 || f.health < 30) add(f.hunger >= 100 ? 'Starving' : 'Very weak', -30 * greedy);
  else if (f.hunger >= HUNGRY_AT) add('Hungry', -10 * greedy);
  else if (f.health < 70) add('Feeling unwell', -10);
  else if (f.hunger < 35 && f.health >= 90) add('Well fed & healthy', 10);
  if (f.illness) add('Ill', -20);

  // play
  add('Fun', (f.fun / 100) * 25);

  // comfort
  const decorK = Math.min(1, ctx.decorCount / Math.max(4, ctx.decorCap * 0.6));
  add('Decorations', decorK * 8);
  const lovedDecor = (f.likes || []).find((l) => l.kind === 'decor' && ctx.types.has(l.id));
  if (lovedDecor) add(`Loves the ${DECOR_BY_TYPE[lovedDecor.id]?.name.toLowerCase() || 'decoration'}`, 6);
  if (ctx.fishCount / ctx.fishCap > 0.85) add('Crowded tank', -10 * (p === 'shy' ? 2 : 1));
  if (ctx.cleanliness < 80) add('Algae on the glass', -((80 - ctx.cleanliness) / 80) * 20);
  if (ctx.comfortBonus) add('Mood lamp', ctx.comfortBonus);

  // social & personality
  const sp = SPECIES_BY_ID[f.speciesId];
  if (sp.school) {
    const n = ctx.counts[f.speciesId] || 1;
    if (n >= 3) add('With its school', 10);
    else if (n === 1) add('Lonely without its school', -10);
  }
  for (const w of wishParts(f, ctx)) add(w.label, w.value);
  if (p === 'social') add('Enjoys the company', Math.min(10, ctx.fishCount - 1));
  if (p === 'shy') add(ctx.hiding ? 'Has a hiding spot' : 'Nowhere to hide', ctx.hiding ? 8 : -4);
  if (p === 'curious' && ctx.curious) add('Exploring something new', 8);
  return parts;
}

export function happinessTarget(f, ctx) {
  return clamp(50 + happinessParts(f, ctx).reduce((s, q) => s + q.value, 0), 0, 100);
}

const funDrainFactor = (f) => (f.personality === 'playful' ? 1.5 : f.personality === 'lazy' ? 0.5 : 1);
/** Minigame/petting fun multiplier for this fish. */
export const funGainFactor = (f) => (f.personality === 'playful' ? 1.5 : 1);

/** Advance one fish's happiness, fun and friendship by `dt` play-seconds. */
export function updateHappiness(f, dt, ctx, events) {
  f.fun = Math.max(0, f.fun - FUN_DRAIN * funDrainFactor(f) * dt);
  const target = happinessTarget(f, ctx);
  const before = f.happiness;
  f.happiness = approach(f.happiness, target, (target > f.happiness ? RISE_PER_SEC : FALL_PER_SEC) * dt);
  if (f.happiness >= 60) addFriendship(f, FRIEND_PER_SEC * (f.happiness - 50) / 50 * dt, events);
  if (before >= UNHAPPY && f.happiness < UNHAPPY) events?.emit('fish:unhappy', f);
}

/** Add fun (0–100) from play; `amount` is before personality scaling. Also nudges happiness right away. */
export function addFun(f, amount, events) {
  const k = funGainFactor(f);
  f.fun = clamp(f.fun + amount * k, 0, 100);
  f.happiness = clamp(f.happiness + amount * k * 0.15, 0, 100);
  events?.emit('fish:fun', f);
}

export function addFriendship(f, points, events) {
  const before = friendLevel(f.friendship);
  f.friendship = Math.min(5000, f.friendship + points);
  const after = friendLevel(f.friendship);
  if (after > before) events?.emit('fish:friendship', f, after, FRIEND_NAMES[after - 1]);
}

/** Tank cleanliness drops with play time, faster with more fish. `filter` 1, 0.5, 0.25. */
export function updateCleanliness(state, dt, filter = 1) {
  const k = 0.6 + Math.min(state.fish.length, 15) * 0.07;
  state.cleanliness = Math.max(0, (state.cleanliness ?? 100) - DIRT_PER_SEC * k * filter * dt);
}

// ---------- effects ----------

/** Treasure interval multiplier from happiness. */
export function treasureIntervalFactor(f) {
  const h = f.happiness ?? 60;
  return h >= HAPPY ? 0.75 : h < UNHAPPY ? 1.5 : 1;
}

/** Chance that a drop is upgraded to the next, rarer treasure kind. */
export const treasureUpgradeChance = (f) => ((f.happiness ?? 60) >= HAPPY ? 0.1 : 0);

export function moodWord(h) {
  if (h >= 90) return 'Overjoyed';
  if (h >= VERY_HAPPY) return 'Very happy';
  if (h >= HAPPY) return 'Happy';
  if (h >= 50) return 'Content';
  if (h >= UNHAPPY) return 'A bit down';
  if (h >= 20) return 'Unhappy';
  return 'Miserable';
}

/** Average happiness of the tank (null when empty). */
export function tankHappiness(state) {
  if (!state.fish.length) return null;
  return state.fish.reduce((s, f) => s + (f.happiness ?? 60), 0) / state.fish.length;
}

export const personalityLabel = (id) => PERSONALITIES[id]?.label || '—';
