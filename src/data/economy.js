/**
 * Economy & progression numbers (starting balance, tune freely).
 */
import { starPrice } from './stars.js';
import { SPECIES_BY_ID } from './species.js';

/** Treasure kinds fish can drop. `currency` ones go straight to the wallet. */
/** Everything that pays coins earns this much more than before v22 (prices unchanged). */
export const EARN = 1.3;
/** Everything games and trips pay, since v42. */
export const GAME_PAY = 0.85;
/** Round a coin payout after the EARN boost. */
export const earn = (coins) => Math.max(1, Math.round(coins * EARN));

export const TREASURES = {
  coin:       { name: 'Coin',        currency: 'coins' },
  pearl:      { name: 'Pearl',       currency: 'pearls', value: 1 },
  // items drop three times as often as before v3, each worth a third
  shell:      { name: 'Pretty shell', item: true, sell: 7, desc: 'A swirly pink seashell.' },
  glowstone:  { name: 'Glowstone',   item: true, sell: 13, desc: 'A pebble that glows softly from inside.' },
  gem:        { name: 'Sea gem',     item: true, sell: 23, desc: 'A sparkling blue gemstone.' },
  goldNugget: { name: 'Gold nugget', item: true, sell: 61, desc: 'Lucky gold left by a Golden Dotfish.' },
};

export const ITEM_ORDER = ['shell', 'glowstone', 'gem', 'goldNugget'];

/**
 * Income curve: what one adult earns per hour of play, before the happiness
 * bonus. Pricier fish earn more, and pay themselves back in about 1 hour
 * (cheapest) to about 4 hours (priciest). Rare bred fish use a stand-in price
 * and a bonus. Treasure kinds, intervals and pile sizes in species.js are set
 * to follow this curve (tests check it).
 */
export const INCOME_K = 1.25 * EARN;
export const INCOME_EXP = 0.805;
export const PEARL_WORTH = 200; // coins a pearl is worth when balancing pearl droppers
export function incomeTarget(species) {
  const price = species.price?.coins || (species.rarity === 'mythic' ? 2800 : 2000);
  const bonus = species.rarity === 'mythic' ? 2 : species.rarity === 'legendary' ? 1.5 : 1;
  return INCOME_K * Math.pow(price, INCOME_EXP) * bonus;
}

/** Coins in one coin drop from this species. */
export function coinValue(species) {
  return Math.max(1, Math.round(incomeTarget(species) * species.treasure.everyMin / 60));
}

/** Coin-equivalent income per hour for one adult (base rates). */
export function incomePerHour(species) {
  const { kind, everyMin, count = 1 } = species.treasure;
  const per = kind === 'pearl' ? PEARL_WORTH : kind === 'coin' ? coinValue(species) : TREASURES[kind].sell;
  return (per * count * 60) / everyMin;
}

/** Value of one treasure dropped by `species` of `kind`. */
export function treasureValue(species, kind) {
  if (kind === 'coin') return coinValue(species);
  if (kind === 'pearl') return 1;
  return TREASURES[kind]?.sell ?? 0;
}

// ---------- treasure caps ----------
export const TREASURE_CAP_PER_FISH = 8;   // per fish, times its pile size
export const TREASURE_CAP_TOTAL = 20;     // minimum for one tank (2 per fish slot above that)
/** Treasures that can wait on the sand at once: grows with the tank (2 per fish slot). */
export const treasureCapTotal = (state) => Math.max(TREASURE_CAP_TOTAL, 2 * fishCapacity(state));
export const treasureCapFish = (species) => TREASURE_CAP_PER_FISH * (species.treasure.count || 1);

// ---------- capacity ----------
/** Per tank. Up to 30 fish in one tank; buy more tanks for more. */
export const FISH_CAP_STEPS = [10, 14, 18, 24, 30];
export const DECOR_CAP_STEPS = [6, 9, 12, 16, 20];
export const fishCapacity = (state) => FISH_CAP_STEPS[Math.min(state.upgrades?.fishCap ?? 0, FISH_CAP_STEPS.length - 1)];
export const decorCapacity = (state) => DECOR_CAP_STEPS[Math.min(state.upgrades?.decorCap ?? 0, DECOR_CAP_STEPS.length - 1)];

// ---------- XP & levels ----------
export const MAX_LEVEL = 50;
/** The whole game is about 30 h of play. Raised in v24, when tanks got room for twice as many fish (each fish brings XP). */
export const XP_SCALE = 1.85;
/** XP needed to go from `level` to `level + 1`. */
export const xpToNext = (level) => Math.round(XP_SCALE * (12 * Math.pow(level, 1.3) + 20)
  * (level > 30 ? 1 + (level - 30) * 0.06 : 1)
  // early levels come fast from first-time rewards, so they need relatively more XP
  * (1 + 0.8 * Math.max(0, (45 - level) / 44)));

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
export const levelPearls = (level) => 3 + (level % 5 === 0 ? 5 : 0);

// ---------- selling fish ----------
/** What a fish sells for: depends on species, growth, health, rarity, variant and star value. */
export function fishSaleValue(f) {
  const sp = SPECIES_BY_ID[f.speciesId];
  const stage = 0.3 + 0.7 * f.growth;
  const health = 0.5 + 0.5 * (f.health / 100);
  let coins = sp.sellBase * stage * health;
  let pearls = 0;
  if (f.shiny) { coins *= 3; pearls += 2; }
  if (f.morph) coins *= 1.3;
  coins *= starPrice(f);
  if (sp.rarity === 'legendary') pearls += 5;
  if (sp.rarity === 'mythic') pearls += 12;
  return { coins: earn(coins), pearls };
}
