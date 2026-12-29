/** The Salty Snail: ingredients, dishes, guests and what is new each day. */
export const FOOD = {
  kelp: { name: 'Kelp' }, apple: { name: 'Sea apple' }, juice: { name: 'Juice' }, bun: { name: 'Bun' },
  patty: { name: 'Patty', grill: true }, shrimp: { name: 'Shrimp', grill: true },
};
/** need: what must be on the plate ("+" = grilled). day: first day on the menu. */
export const DISHES = {
  salad: { name: 'Kelp salad', need: ['kelp', 'apple'], tip: 6, day: 1 },
  juice: { name: 'Bubble juice', need: ['juice'], tip: 4, day: 1 },
  burger: { name: 'Reef burger', need: ['bun', 'patty+'], tip: 9, day: 2 },
  roll: { name: 'Shrimp roll', need: ['bun', 'shrimp+'], tip: 9, day: 3 },
  deluxe: { name: 'Deluxe burger', need: ['bun', 'patty+', 'kelp'], tip: 13, day: 5 },
  feast: { name: 'Shrimp salad', need: ['kelp', 'apple', 'shrimp+'], tip: 13, day: 7 },
};
/** wait: seconds of patience; tip: multiplier; orders: dishes in one visit. */
export const GUESTS = {
  fish: { wait: 30, tip: 1, orders: 1, day: 1, often: 5 },
  turtle: { name: 'Old turtle', wait: Infinity, tip: 0.8, orders: 1, day: 1, often: 2, note: 'Has all the time in the world' },
  crab: { name: 'Impatient crab', wait: 17, tip: 2, orders: 1, day: 2, often: 2, note: 'Hurry! Tips double' },
  puffer: { name: 'Pufferfish', wait: 30, tip: 1.2, orders: 1, day: 3, often: 2, note: 'Swells up while waiting and blocks the next table' },
  octopus: { name: 'Hungry octopus', wait: 75, tip: 1.1, orders: 8, day: 4, often: 1, note: 'One dish for every arm: eight orders' },
  party: { name: 'Birthday party', wait: 45, tip: 1.5, orders: 3, day: 5, often: 0, note: 'Three dishes, big smiles' },
  shark: { name: 'Salad shark', wait: 28, tip: 2.2, orders: 2, day: 6, often: 0, note: 'Only wants salad. Others get nervous' },
  critic: { name: 'Food critic', wait: 34, tip: 3, orders: 1, day: 4, often: 0, note: 'Tips triple, but only if served quickly' },
};
/** One special visitor per day, once they have arrived. */
export const visitorOf = (day) => (day < 4 ? null : ['critic', 'party', 'shark'].filter((id) => GUESTS[id].day <= day)[(day - 4) % Math.min(3, day - 3)]);
export const dayTarget = (day) => 60 + Math.min(day - 1, 9) * 10;
export const DAY_SECONDS = 90;
export const menuOf = (day) => Object.keys(DISHES).filter((id) => DISHES[id].day <= day);
export const pantryOf = (day) => Object.keys(FOOD).filter((id) => menuOf(day).some((d) => DISHES[d].need.some((n) => n.replace('+', '') === id)));
export const newOn = (day) => [
  ...Object.keys(DISHES).filter((id) => DISHES[id].day === day).map((id) => ({ dish: id, name: DISHES[id].name })),
  ...Object.keys(GUESTS).filter((id) => GUESTS[id].day === day && GUESTS[id].name).map((id) => ({ guest: id, name: GUESTS[id].name, note: GUESTS[id].note })),
];
export const normalizeDay = (v) => { const n = Math.floor(Number(v)); return n >= 1 && n <= 9999 ? n : 1; };
