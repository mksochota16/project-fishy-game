/**
 * Fish data model and needs simulation (hunger, health, growth).
 * All rates use PLAY time: this only runs while the game is open.
 * Balance: docs/implementation-plan.md §4.
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { rand, pick } from '../core/rng.js';
import { clamp, approach } from '../core/util.js';
import { wildGenes, hasGenes, traits } from './genes.js';
import { randomPersonality, randomLikes } from '../data/traits.js';

export const HUNGRY_AT = 65;        // shows as hungry (~10 min after a full meal)
export const SEEKS_FOOD_ABOVE = 15; // below this a fish ignores food (full)
export const BABY_END = 0.3;        // growth fraction where baby -> juvenile

const BASE_HUNGER_RATE = 100 / (15 * 60);  // 0 -> 100 in ~15 min for an average fish
const STARVE_RATE = 100 / (90 * 60);       // health 100 -> 0 in ~1.5 h at full hunger
const BAD_HOME_RATE = 100 / (30 * 60);     // 100 -> 0 in 30 min of play in the wrong tank
const RECOVER_RATE = 100 / (20 * 60);      // full recovery in ~20 min once fed

const MIN_SIZE = Math.min(...SPECIES.map((s) => s.adultSize)) * 0.45;
const MAX_SIZE = Math.max(...SPECIES.map((s) => s.adultSize));

const NAMES = [
  'Bubbles', 'Pip', 'Coral', 'Finn', 'Sunny', 'Mango', 'Nibbles', 'Pebble', 'Squirt', 'Biscuit',
  'Marlo', 'Tango', 'Kiwi', 'Blip', 'Waffles', 'Splash', 'Ziggy', 'Honey', 'Noodle', 'Peach',
  'Dot', 'Ripple', 'Gus', 'Luna', 'Taffy', 'Wiggles', 'Olive', 'Pudding', 'Sprout', 'Jelly',
  'Momo', 'Fizz', 'Kelp', 'Shelly', 'Bean', 'Toffee', 'Puddle', 'Skipper', 'Gloop', 'Minnow',
];

let idCounter = 0;
export function newId() {
  idCounter = (idCounter + 1) % 1e6;
  return Date.now().toString(36) + '-' + idCounter.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
}

export function randomName(taken = new Set()) {
  const free = NAMES.filter((n) => !taken.has(n));
  return free.length ? pick(free) : pick(NAMES) + ' ' + Math.floor(rand(2, 99));
}

/** Persistent fish record (saved). Motion state lives separately on `fish.m`. */
export function createFish(speciesId, opts = {}) {
  return {
    id: newId(),
    speciesId,
    name: opts.name || randomName(opts.takenNames),
    sex: SPECIES_BY_ID[speciesId]?.onlySex || opts.sex || (Math.random() < 0.5 ? 'm' : 'f'),
    morph: opts.morph ?? 0,               // colour morph 0..2 (inherited)
    shiny: !!(opts.shiny || opts.variant === 'shiny'),
    growth: opts.growth ?? 0,
    ageSec: 0,
    hunger: opts.hunger ?? 20,
    health: opts.health ?? 100,
    appetite: rand(0.8, 1.2),       // fixed per fish: some are just hungrier
    wobble: 1, wobbleTarget: 1, wobbleTimer: rand(120, 300),
    warnedHungry: false,
    warnedStarving: false,
    nextTreasureAt: 0,
    breedReadyAt: 0,
    parents: opts.parents || null,
    genes: opts.genes || (hasGenes(speciesId) ? wildGenes() : null), // inherited looks and stats, see genes.js
    kin: opts.kin || null,                // the parents' names
    gen: opts.gen || 0,                   // how many generations were bred before it
    personality: opts.personality || randomPersonality(speciesId),
    likes: opts.likes || randomLikes(),
    happiness: opts.happiness ?? 60,
    fun: opts.fun ?? 50,
    friendship: 0,                        // points; see data/traits.js friendLevel
    grace: 0,                             // seconds of play a wrong home does no harm yet
    illness: null,                        // { id, since } while ill
    tricks: [],
    bests: {},
    plays: 0,
    starred: false,
  };
}

export const speciesOf = (f) => SPECIES_BY_ID[f.speciesId];

/** Current body size multiplier (1 ≈ 100-unit long fish). */
export function fishSize(f) {
  return speciesOf(f).adultSize * (0.35 + 0.65 * f.growth) * (1 + traits(f).size / 100);
}

/** Fish are drawn (and swim, and are tapped) at twice their art size, so they read well on a phone. */
export const FISH_SCALE = 2;
/** Size used for drawing and motion in the tank. */
/** 1 for a newborn, 0 for an adult: drives the young look (big eyes, pastel colours, wobble). */
export const youthOf = (f) => (f && f.growth < 1 ? 1 - (f.growth || 0) : 0);

export const drawSize = (f) => fishSize(f) * FISH_SCALE;

/** Bigger fish get hungry and starve faster: ×0.75 (smallest) … ×1.25 (largest). */
export function sizeFactor(f) {
  // the species counts, not the fish's own size gene: looks don't change its needs
  const s = clamp((fishSize(f) / (1 + traits(f).size / 100) - MIN_SIZE) / (MAX_SIZE - MIN_SIZE), 0, 1);
  return 0.75 + 0.5 * s;
}

export function needRate(f) {
  return f.appetite * f.wobble * sizeFactor(f);
}

export function stageOf(f) {
  if (f.growth >= 1) return 'adult';
  if (f.growth >= BABY_END) return 'juvenile';
  return 'baby';
}

export const STAGE_LABEL = { baby: 'Baby', juvenile: 'Juvenile', adult: 'Adult' };

/** Play-seconds until the next growth stage, or null for adults. */
export function secondsToNextStage(f) {
  const total = speciesOf(f).growthMin * 60;
  if (f.growth >= 1) return null;
  const target = f.growth < BABY_END ? BABY_END : 1;
  return (target - f.growth) * total;
}

/** 0 (fresh) … 1 (very weak). Drives paleness, slowness and sad eyes. */
export function distress(f) {
  return clamp((70 - f.health) / 70, 0, 1);
}

export function moodOf(f) {
  if (f.health < 30) return 'Very weak';
  if (f.health < 70) return 'Unwell';
  if (f.hunger >= 100) return 'Starving';
  if (f.hunger >= HUNGRY_AT) return 'Hungry';
  if (f.hunger < SEEKS_FOOD_ABOVE) return 'Full & happy';
  return 'Happy';
}

export function hungerLabel(h) {
  if (h >= 100) return 'Starving';
  if (h >= HUNGRY_AT) return 'Hungry';
  if (h >= 35) return 'Peckish';
  return 'Full';
}

/**
 * Advance one fish's needs by `dt` play-seconds.
 * `badHome`: it lives in a tank it can't stand (see company.js): it weakens and stops growing.
 * While `f.grace` (extra seconds) lasts, a wrong home does no harm yet.
 * `rest`: a full-screen game hides the tank. Nothing gets worse, but fish still age and grow.
 * Emits: 'fish:hungry', 'fish:starving', 'fish:grew', 'fish:died'.
 */
export function updateNeeds(f, dt, events, badHome = false, rest = false) {
  const sp = speciesOf(f);
  if (badHome && f.grace > 0) { if (!rest) f.grace = Math.max(0, f.grace - dt); badHome = false; }
  f.ageSec += dt;

  // slow random drift in appetite so fish never get hungry in lock-step
  f.wobbleTimer -= dt;
  if (f.wobbleTimer <= 0) {
    f.wobbleTarget = rand(0.9, 1.1);
    f.wobbleTimer = rand(180, 300);
  }
  f.wobble = approach(f.wobble, f.wobbleTarget, dt * 0.002);

  const k = needRate(f);
  if (!rest) f.hunger = Math.min(100, f.hunger + BASE_HUNGER_RATE * k * dt);

  if (rest) {
    // health waits too
  } else if (f.hunger >= 100) {
    f.health = Math.max(0, f.health - STARVE_RATE * k * dt);
  } else if (f.hunger < HUNGRY_AT && !badHome) {
    f.health = Math.min(100, f.health + RECOVER_RATE * dt);
  }

  if (badHome && !rest) f.health = Math.max(0, f.health - BAD_HOME_RATE * dt);

  // growth pauses while the fish is unwell
  if (f.growth < 1 && f.health >= 50 && !badHome) {
    const before = stageOf(f);
    const boost = (f.growUntil || 0) > Date.now() ? 1.5 : 1;
    f.growth = Math.min(1, f.growth + boost * dt / (sp.growthMin * 60));
    const after = stageOf(f);
    if (after !== before) events?.emit('fish:grew', f, after);
  }

  // gentle, one-time warnings (re-armed once the fish is fed)
  if (f.hunger >= HUNGRY_AT && !f.warnedHungry) {
    f.warnedHungry = true;
    events?.emit('fish:hungry', f);
  } else if (f.hunger < HUNGRY_AT - 20) {
    f.warnedHungry = false;
  }
  if (f.health < 40 && f.hunger >= HUNGRY_AT && !f.warnedStarving) {
    f.warnedStarving = true;
    events?.emit('fish:starving', f);
  } else if (f.health > 60) {
    f.warnedStarving = false;
  }

  if (f.health <= 0) events?.emit('fish:died', f, badHome && f.hunger < 100 ? 'home' : 'hunger');
}

/** Away this long, a young fish grows AWAY_SHARE of what it has left; longer gives no more. */
export const AWAY_FULL_MS = 4 * 3600e3;
export const AWAY_SHARE = 0.5;
/** Growth of one fish while the game was closed for `ms`: 'grew', 'juvenile' (it also reached that stage), or ''. Never makes an adult.
 * `badHome`: it lives in a tank it can't stand, and has no extra time left. */
export function growAway(f, ms, badHome = false) {
  if (!(ms > 0) || f.growth >= 1 || f.health < 50 || badHome) return '';
  const before = stageOf(f);
  f.growth = Math.min(0.999, f.growth + (1 - f.growth) * AWAY_SHARE * Math.min(1, ms / AWAY_FULL_MS));
  return stageOf(f) === before ? 'grew' : 'juvenile';
}

/** Apply a food item to a fish. */
export function feed(f, nutrition) {
  f.hunger = Math.max(0, f.hunger - nutrition);
}

export const wantsFood = (f) => f.hunger > SEEKS_FOOD_ABOVE;

/** Display size in cm (purely cosmetic). */
export const sizeCm = (f) => (fishSize(f) * 12).toFixed(1);

export function formatDuration(sec) {
  sec = Math.max(0, Math.round(sec));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), mm = m % 60;
  if (h < 24) return mm ? `${h}h ${mm}m` : `${h}h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d}d ${hh}h` : `${d}d`;
}
