/** Abyss Expedition: zones, treasure, permanent gear and relics (saved in state.abyss). */
export const ZONE_H = 1500;
export const ZONES = [
  { id: 'reef', name: 'Sunny reef', loot: ['shell', 'shell', 'glowstone'], foe: 'jelly' },
  { id: 'galleon', name: 'Sunken galleon', loot: ['shell', 'glowstone', 'coins'], foe: 'moray' },
  { id: 'crystal', name: 'Crystal caves', loot: ['glowstone', 'gem', 'gem'], foe: 'puffer' },
  { id: 'temple', name: 'Lost temple', loot: ['gem', 'coins', 'idol'], foe: 'moray' },
  { id: 'abyss', name: 'The abyss', loot: ['gem', 'idol', 'goldNugget'], foe: 'angler' },
];
export const VALUES = { shell: 5, glowstone: 10, coins: 16, gem: 24, idol: 36, goldNugget: 50, crown: 120 };

export const GEAR = {
  lantern: { name: 'Lantern', what: 'light', steps: [1, 1.25, 1.5, 1.8], fmt: (v) => `${Math.round(v * 100)}% light` },
  bag: { name: 'Bag', what: 'room', steps: [6, 8, 11, 14], fmt: (v) => `Holds ${v}` },
  fins: { name: 'Fins', what: 'speed', steps: [1, 1.12, 1.24, 1.36], fmt: (v) => `${Math.round(v * 100)}% speed` },
};
export const GEAR_PRICES = [800, 2500, 7000];

export const RELICS = [
  ['conch', 'Singing conch'], ['compass', 'Drowned compass'], ['mask', 'Laughing mask'], ['goblet', 'Mermaid goblet'],
  ['anchor', 'Tiny anchor'], ['skull', 'Crystal skull'], ['clock', 'Stopped clock'], ['trident', 'Toy trident'],
  ['harp', 'Seaweed harp'], ['egg', 'Dragon egg'], ['key', 'Key to nowhere'], ['star', 'Fallen star'],
].map(([id, name]) => ({ id, name }));

export function normalizeAbyss(v) {
  const gear = {};
  for (const id of Object.keys(GEAR)) { const n = Math.floor(Number(v?.gear?.[id])); gear[id] = n >= 0 && n <= GEAR_PRICES.length ? n : 0; }
  const have = Array.isArray(v?.relics) ? v.relics : [];
  return { gear, relics: RELICS.map((r) => r.id).filter((id) => have.includes(id)) };
}

/** Price of the next step, or null at the top. */
export const gearPrice = (state, id) => GEAR_PRICES[state.abyss?.gear?.[id] ?? 0] ?? null;

/** Buy the next step of a piece of gear. */
export function buyGear(state, id) {
  state.abyss = normalizeAbyss(state.abyss);
  const price = gearPrice(state, id);
  if (price === null || state.player.coins < price) return false;
  state.player.coins -= price;
  state.abyss.gear[id]++;
  return true;
}
