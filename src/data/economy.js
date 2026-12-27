/**
 * Economy & progression numbers (starting balance, tune freely).
 */
import { SPECIES_BY_ID } from './species.js';

/** Treasure kinds fish can drop. `currency` ones go straight to the wallet. */
export const TREASURES = {
  coin:       { name: 'Coin',        currency: 'coins' },
  pearl:      { name: 'Pearl',       currency: 'pearls', value: 1 },
  shell:      { name: 'Pretty shell', item: true, sell: 14, desc: 'A swirly pink seashell.' },
  glowstone:  { name: 'Glowstone',   item: true, sell: 30, desc: 'A pebble that glows softly from inside.' },
  gem:        { name: 'Sea gem',     item: true, sell: 55, desc: 'A sparkling blue gemstone.' },
  goldNugget: { name: 'Gold nugget', item: true, sell: 140, desc: 'Lucky gold left by a Golden Dotfish.' },
};

export const ITEM_ORDER = ['shell', 'glowstone', 'gem', 'goldNugget'];

/** Coins in one coin drop from this species. */
export function coinValue(species) {
  return Math.max(3, Math.round(species.sellBase / 7));
}

/** Value of one treasure dropped by `species` of `kind`. */
export function treasureValue(species, kind) {
  if (kind === 'coin') return coinValue(species);
  if (kind === 'pearl') return 1;
  return TREASURES[kind]?.sell ?? 0;
}

// ---------- treasure caps ----------
export const TREASURE_CAP_PER_FISH = 8;
export const TREASURE_CAP_TOTAL = 40;

// ---------- capacity ----------
export const FISH_CAP_STEPS = [6, 8, 10, 12, 15, 18, 22, 26, 30, 35, 40];
export const DECOR_CAP_STEPS = [6, 9, 12, 16, 20, 25, 30, 35, 40, 45];
export const fishCapacity = (state) => FISH_CAP_STEPS[Math.min(state.upgrades?.fishCap ?? 0, FISH_CAP_STEPS.length - 1)];
export const decorCapacity = (state) => DECOR_CAP_STEPS[Math.min(state.upgrades?.decorCap ?? 0, DECOR_CAP_STEPS.length - 1)];

// ---------- XP & levels ----------
export const MAX_LEVEL = 50;
/** XP needed to go from `level` to `level + 1`. */
export const xpToNext = (level) => Math.round((12 * Math.pow(level, 1.3) + 20) * (level > 30 ? 1 + (level - 30) * 0.06 : 1));

export const XP = {
  eat: 1,              // per flake eaten
  collectCoin: 2,
  collectItem: 4,
  collectPearl: 6,
  discover: 30,        // first fish of a species
  sellFish: 5,
  adult: 10,           // a fish grows up
  buy: (species) => Math.round(8 + (species.price?.coins || 0) / 8),
};

/** Pearls awarded on reaching `level`. */
export const levelPearls = (level) => 2 + (level % 5 === 0 ? 5 : 0);

// ---------- selling fish ----------
/** What a fish sells for: depends on species, growth, health, rarity and variant. */
export function fishSaleValue(f) {
  const sp = SPECIES_BY_ID[f.speciesId];
  const stage = 0.3 + 0.7 * f.growth;
  const health = 0.5 + 0.5 * (f.health / 100);
  let coins = sp.sellBase * stage * health;
  let pearls = 0;
  if (f.shiny) { coins *= 3; pearls += 2; }
  if (f.morph) coins *= 1.3;
  if (sp.rarity === 'legendary') pearls += 5;
  if (sp.rarity === 'mythic') pearls += 12;
  return { coins: Math.max(1, Math.round(coins)), pearls };
}
