/** Abyss Expedition: zones, treasure, permanent gear and relics (saved in state.abyss). */
export const ZONE_H = 1500;
export const ZONES = [
  { id: 'reef', name: 'Sunny reef', loot: ['shell', 'shell', 'glowstone'], foe: 'jelly' },
  { id: 'galleon', name: 'Sunken galleon', loot: ['shell', 'glowstone', 'coins'], foe: 'moray' },
  { id: 'crystal', name: 'Crystal caves', loot: ['glowstone', 'gem', 'gem'], foe: 'puffer' },
  { id: 'temple', name: 'Lost temple', loot: ['gem', 'coins', 'idol'], foe: 'moray' },
  { id: 'abyss', name: 'The abyss', loot: ['gem', 'idol', 'goldNugget'], foe: 'angler' },
  // under the kraken's floor; the hatch opens with the relic "Key to nowhere"
  { id: 'moon', name: 'The drowned moon', loot: ['idol', 'goldNugget', 'moonpearl'], foe: 'angler' },
];
export const HATCH_RELIC = 'key';
export const VALUES = { shell: 5, glowstone: 10, coins: 16, gem: 24, idol: 36, goldNugget: 50, moonpearl: 75, crown: 120 };

export const GEAR = {
  lantern: { name: 'Lantern', what: 'light', steps: [1, 1.25, 1.5, 1.8], fmt: (v) => `${Math.round(v * 100)}% light` },
  bag: { name: 'Bag', what: 'room', steps: [6, 8, 11, 14], fmt: (v) => `Holds ${v}` },
  fins: { name: 'Fins', what: 'speed', steps: [1, 1.12, 1.24, 1.36], fmt: (v) => `${Math.round(v * 100)}% speed` },
  decoy: { name: 'Toy fish', what: 'decoys', steps: [0, 1, 2, 3], fmt: (v) => (v ? `${v} per dive` : 'Lures foes away') },
};
export const GEAR_PRICES = [800, 2500, 7000];

export const RELICS = [
  ['conch', 'Singing conch'], ['compass', 'Drowned compass'], ['mask', 'Laughing mask'], ['goblet', 'Mermaid goblet'],
  ['anchor', 'Tiny anchor'], ['skull', 'Crystal skull'], ['clock', 'Stopped clock'], ['trident', 'Toy trident'],
  ['harp', 'Seaweed harp'], ['egg', 'Dragon egg'], ['key', 'Key to nowhere'], ['star', 'Fallen star'],
  ['bell', 'Ship\'s bell'], ['lamp', 'Wishing lamp'], ['mirror', 'Mirror of tides'], ['dice', 'Lucky dice'], ['flute', 'Bone flute'], ['shellphone', 'Shell phone'],
  ['moonstone', 'Moonstone'], ['comet', 'Comet in a jar'], ['rocket', 'Tin rocket'], ['owl', 'Silver owl'], ['hourglass', 'Endless hourglass'], ['crownlet', 'Crown of the moon'],
].map(([id, name]) => ({ id, name }));

/** Relics come in sets of six; a full set gives a small bonus for good. The last set is only found in the drowned moon. */
export const SETS = [
  { name: "Mermaid's set", bonus: 'light', text: '+10% light' },
  { name: "Dreamer's set", bonus: 'bag', text: '+1 bag space' },
  { name: "Sailor's set", bonus: 'speed', text: '+8% speed' },
  { name: 'Moon set', bonus: 'worth', text: '+10% treasure' },
];
export const setOf = (id) => Math.floor(RELICS.findIndex((r) => r.id === id) / 6);
export const fullSets = (relics) => SETS.filter((_, i) => RELICS.slice(i * 6, i * 6 + 6).every((r) => relics.includes(r.id)));
export const hasBonus = (relics, bonus) => fullSets(relics).some((s) => s.bonus === bonus);

/** One small task per dive. check(g) sees the finished dive. */
export const TASK_COINS = 40;
export const TASKS = [
  { id: 'chests', text: 'Open 2 chests', check: (g) => g.chests.filter((c) => c.open).length >= 2 },
  { id: 'temple', text: 'Reach the lost temple', check: (g) => g.deepest >= 3 * ZONE_H },
  { id: 'calm', text: 'Reach the crystal caves without a bump', check: (g) => g.deepest >= 2 * ZONE_H && g.bumps === 0 },
  { id: 'gems', text: 'Bring up 3 gems', check: (g) => g.bag.filter((k) => k === 'gem').length >= 3 },
  { id: 'lights', text: 'Catch 5 glowing plankton', check: (g) => g.lights >= 5 },
  { id: 'full', text: 'Come home with a full bag', check: (g) => g.bag.length >= g.room },
];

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
