/**
 * Tank upgrades, themes and premium foods.
 */
import { FISH_CAP_STEPS, DECOR_CAP_STEPS } from './economy.js';

/** Price of the next capacity step (index = current step). */
export const FISH_CAP_PRICES = [
  { coins: 120, level: 2 },
  { coins: 450, level: 5 },
  { coins: 1500, pearls: 6, level: 10 },
  { coins: 3500, pearls: 12, level: 15 },
];
export const DECOR_CAP_PRICES = [
  { coins: 80, level: 2 },
  { coins: 350, level: 4 },
  { coins: 1900, pearls: 4, level: 9 },
  { coins: 4200, pearls: 10, level: 14 },
];
/** Room upgrades in your 2nd, 3rd and 4th tank cost more (index = tank number - 1). */
export const TANK_UPGRADE_MULT = [1, 1.5, 2, 2.5];
/** Scale a price for tank `i`, rounded to tidy numbers. */
export function tankUpgradePrice(price, i) {
  const k = TANK_UPGRADE_MULT[Math.min(i, TANK_UPGRADE_MULT.length - 1)] || 1;
  const out = { ...price, coins: Math.round((price.coins * k) / 10) * 10 };
  if (price.pearls) out.pearls = Math.round(price.pearls * k);
  return out;
}

export const CAP_UPGRADES = {
  fishCap: { name: 'Bigger tank', unit: 'fish', steps: FISH_CAP_STEPS, prices: FISH_CAP_PRICES, desc: 'Room for more fish.' },
  decorCap: { name: 'More decoration space', unit: 'decorations', steps: DECOR_CAP_STEPS, prices: DECOR_CAP_PRICES, desc: 'Room for more decorations.' },
};

export const THEMES_INFO = [
  { id: 'lagoon', name: 'Sunny Lagoon', price: null, level: 1, desc: 'Bright turquoise water over golden sand.' },
  { id: 'reef', name: 'Coral Reef', price: { coins: 500 }, level: 6, desc: 'Warm, clear water with a rosy reef glow.' },
  { id: 'sunset', name: 'Sunset Shallows', price: { coins: 900, pearls: 8 }, level: 12, desc: 'Peach and pink light from an evening sky.' },
  { id: 'twilight', name: 'Twilight Deep', price: { coins: 1600, pearls: 15 }, level: 16, desc: 'Deep blue water at dusk. Some fish feel at home here…' },
  { id: 'arctic', name: 'Arctic Shelf', price: { coins: 2200, pearls: 18 }, level: 22, desc: 'Icy blue water beneath a frozen shelf.' },
  { id: 'volcanic', name: 'Volcanic Vents', price: { coins: 2600, pearls: 20 }, level: 25, desc: 'Warm, smoky water over black sand and glowing cracks.' },
  { id: 'sunken', name: 'Sunken City', price: { coins: 3200, pearls: 24 }, level: 34, desc: 'Jade water over the ruins of an ancient city.' },
  { id: 'candy', name: 'Candy Reef', price: { coins: 3800, pearls: 28 }, level: 39, desc: 'Pastel water over sugar-pink sand. Sweet!' },
];
export const THEME_BY_ID = Object.fromEntries(THEMES_INFO.map((t) => [t.id, t]));

/**
 * Premium foods. Each pinch uses one portion. Effects last `effectMin`
 * minutes of real time after a fish eats it.
 */
export const PREMIUM_FOODS = [
  {
    id: 'shrimp', name: 'Shrimp pellets', level: 3, pack: 5, price: { coins: 45 },
    effect: 'growUntil', effectMin: 5, nutrition: 30,
    desc: 'Very filling. Fish that eat them grow 50% faster for 5 minutes.',
    colors: ['#ff8a7a', '#ff6f61', '#ffb3a6'],
  },
  {
    id: 'krill', name: 'Love krill', level: 6, pack: 3, price: { coins: 60, pearls: 1 },
    effect: 'loveUntil', effectMin: 10, nutrition: 20,
    desc: 'For 10 minutes, eggs from these fish are more likely to be rare, half of them get +5 in a random stat, and the rest after breeding is halved. Works twice as well if both parents eat it. Drop it in the water, or tap a fish, then Boost.',
    colors: ['#ff7aa8', '#ff9ec2', '#e85d8f'],
  },
  {
    id: 'golden', name: 'Golden flakes', level: 10, pack: 3, price: { pearls: 4 },
    effect: 'boostUntil', effectMin: 10, nutrition: 20,
    desc: 'For 10 minutes, fish drop treasure twice as often. Rumoured to help rare babies hatch.',
    colors: ['#ffd23f', '#ffe680', '#f2b70a'],
  },
];
export const PREMIUM_BY_ID = Object.fromEntries(PREMIUM_FOODS.map((f) => [f.id, f]));

/**
 * Stat foods: given straight to one fish (fish panel → Boost), never dropped
 * in the water. For BOOST_MIN minutes of real time the fish has STAT_BOOST
 * more of one stat. Eggs laid in that time get BOOST_GIFT on the gene copy
 * from that parent, so half of it shows in the baby, for good.
 */
export const STAT_BOOST = 20;
export const BOOST_MIN = 10;
export const BOOST_GIFT = 10;
const statFood = (id, stat, name, level, colors) => ({
  id, stat, name, level, colors, pack: 2, price: { coins: 250, pearls: 3 },
  desc: `+${STAT_BOOST} ${stat} for ${BOOST_MIN} minutes. If the fish breeds in that time, its babies are born with +${BOOST_GIFT / 2} ${stat}.`,
});
export const STAT_FOODS = [
  statFood('plankton', 'speed', 'Swift plankton', 5, ['#4fb8ff', '#9adcff', '#2f8fe0']),
  statFood('nimbleAlgae', 'agility', 'Nimble algae', 7, ['#62c96b', '#a8e8a0', '#3c9f58']),
  statFood('mussels', 'stamina', 'Hearty mussels', 9, ['#8a6fd1', '#ffb35c', '#6a4fb0']),
];
export const STAT_FOOD_BY_ID = Object.fromEntries(STAT_FOODS.map((f) => [f.id, f]));
