/** The Salty Snail: ingredients, dishes, guests and what is new each day. */
export const FOOD = {
  kelp: { name: 'Kelp' }, apple: { name: 'Sea apple' }, juice: { name: 'Juice' }, bun: { name: 'Bun' },
  patty: { name: 'Patty', grill: true }, shrimp: { name: 'Shrimp', grill: true },
  carrot: { name: 'Carrot', pot: true }, mush: { name: 'Mushroom', pot: true },
};
/** need: what must be on the plate ("+" = grilled, "~" = from the soup pot). day: first day on the menu. */
export const DISHES = {
  salad: { name: 'Kelp salad', need: ['kelp', 'apple'], tip: 6, day: 1 },
  juice: { name: 'Bubble juice', need: ['juice'], tip: 4, day: 1 },
  burger: { name: 'Reef burger', need: ['bun', 'patty+'], tip: 9, day: 2 },
  roll: { name: 'Shrimp roll', need: ['bun', 'shrimp+'], tip: 9, day: 3 },
  deluxe: { name: 'Deluxe burger', need: ['bun', 'patty+', 'kelp'], tip: 13, day: 5 },
  feast: { name: 'Shrimp salad', need: ['kelp', 'apple', 'shrimp+'], tip: 13, day: 7 },
  soup: { name: 'Carrot soup', need: ['carrot~'], tip: 8, day: 9 },
  sandwich: { name: 'Kelp sandwich', need: ['bun', 'kelp'], tip: 7, day: 10 },
  chowder: { name: 'Mushroom soup', need: ['mush~', 'bun'], tip: 11, day: 11 },
  fizz: { name: 'Apple fizz', need: ['apple', 'juice'], tip: 7, day: 12 },
  stew: { name: 'Shrimp stew', need: ['carrot~', 'shrimp+'], tip: 15, day: 13 },
  platter: { name: "Captain's platter", need: ['patty+', 'shrimp+', 'apple'], tip: 19, day: 15 },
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
  pony: { name: 'Takeaway seahorse', wait: 26, tip: 1.5, orders: 2, day: 9, often: 2, note: 'Always wants the same dish twice' },
  angler: { name: 'Sleepy angler', wait: 34, tip: 1.6, orders: 1, day: 10, often: 2, note: 'Tap to wake it up and hear the order' },
  clam: { name: 'Shy clam', wait: 40, tip: 1.7, orders: 1, day: 12, often: 2, note: 'Snaps shut now and then: serve while it is open' },
  royal: { name: 'Queen of the rays', wait: 48, tip: 2.4, orders: 3, day: 14, often: 0, note: 'Three dishes, a royal tip' },
};
/** One special visitor per day, once they have arrived. */
export function visitorOf(day) {
  const list = ['critic', 'party', 'shark', 'royal'].filter((id) => GUESTS[id].day <= day);
  return list.length ? list[(day - 4) % list.length] : null;
}
export const dayTarget = (day) => 60 + Math.min(day - 1, 9) * 10 + Math.min(Math.max(0, day - 10), 10) * 3;
export const DAY_SECONDS = 90;
/** At most this many dishes on one day's menu, once there are plenty to choose from. */
const MENU_SIZE = 7;
/** Theme days, once every regular dish has been on the menu. */
export const THEMES = {
  soup: { name: 'Soup day', note: 'Soups earn half as much again', tip: 1 },
  rush: { name: 'Rush hour', note: 'Guests pour in, and everybody tips more', tip: 1.2 },
  critic: { name: "Critics' day", note: 'Two food critics are in town', tip: 1 },
};
export const themeOf = (day) => (day < 9 ? null : [null, 'soup', null, 'rush'][day % 4] || (day % 4 === 0 ? 'critic' : null));
export const isSoup = (id) => DISHES[id].need.some((f) => f.endsWith('~'));
export function menuOf(day) {
  const all = Object.keys(DISHES).filter((id) => DISHES[id].day <= day);
  if (all.length <= MENU_SIZE) return all;
  // always: the two basics, whatever is new, and soups on soup day; the rest takes turns
  const keep = new Set(['salad', 'juice', ...all.filter((id) => DISHES[id].day >= day - 1), ...(themeOf(day) === 'soup' ? all.filter(isSoup) : [])]);
  for (let i = 0; keep.size < MENU_SIZE; i++) keep.add(all[(day * 5 + i * 3 + Math.floor(i / all.length)) % all.length]);
  return all.filter((id) => keep.has(id));
}
/** What a prepared ingredient is made from: "+" = grilled, "~" = cooked in the pot. */
export const rawOf = (f) => f.replace(/[+~]/, '');
export const pantryOf = (day) => Object.keys(FOOD).filter((id) => menuOf(day).some((d) => DISHES[d].need.some((n) => rawOf(n) === id)));
export const newOn = (day) => [
  ...Object.keys(DISHES).filter((id) => DISHES[id].day === day).map((id) => ({ dish: id, name: DISHES[id].name })),
  ...Object.keys(GUESTS).filter((id) => GUESTS[id].day === day && GUESTS[id].name).map((id) => ({ guest: id, name: GUESTS[id].name, note: GUESTS[id].note })),
];
export const normalizeDay = (v) => { const n = Math.floor(Number(v)); return n >= 1 && n <= 9999 ? n : 1; };
