/**
 * Levels of Reef Rescue. Kinds: 0 shell, 1 glowstone, 2 gem, 3 pearl, 4 coin.
 * collect: pieces to gather per kind; weed / ice: patterns of covered cells
 * ("#" one layer, "2" two layers); turtles: babies to bring to the bottom row.
 */
const W = {
  middle: ['.......', '..###..', '..###..', '..###..', '..###..', '.......'],
  floor: ['.......', '.......', '.......', '.......', '#######', '#######'],
  sides: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##'],
  checks: ['#.#.#.#', '.#.#.#.', '#.#.#.#', '.#.#.#.', '#.#.#.#', '.#.#.#.'],
  ring: ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],
  thick: ['.......', '.22222.', '.2###2.', '.2###2.', '.22222.', '.......'],
  few: ['.......', '.#...#.', '...#...', '...#...', '.#...#.', '.......'],
  bars: ['.......', '#.#.#.#', '.......', '.......', '#.#.#.#', '.......'],
  lots: ['.......', '.#####.', '.......', '.#####.', '.......', '.#####.'],
};

export const REEF_LEVELS = [
  // Sunny shallows
  { moves: 16, collect: { 0: 14 } },
  { moves: 18, collect: { 1: 14, 3: 14 } },
  { moves: 14, weed: W.middle },
  { moves: 22, turtles: 1, collect: { 2: 12 } },
  { moves: 14, ice: W.few, collect: { 0: 12 } },
  // Kelp gardens
  { moves: 17, weed: W.floor },
  { moves: 27, turtles: 2 },
  { moves: 20, collect: { 0: 18, 1: 18, 2: 18 } },
  { moves: 20, weed: W.sides },
  { moves: 24, ice: W.bars, turtles: 1 },
  // Frosty ledge
  { moves: 21, ice: W.lots },
  { moves: 20, weed: W.checks },
  { moves: 30, turtles: 3 },
  { moves: 16, ice: W.few, weed: W.middle },
  { moves: 19, weed: W.ring },
  // Old temple
  { moves: 24, collect: { 3: 26, 4: 26 } },
  { moves: 21, weed: W.thick },
  { moves: 30, ice: W.bars, turtles: 2, collect: { 2: 14 } },
  { moves: 25, weed: W.floor, ice: W.few, turtles: 1 },
  { moves: 33, weed: W.thick, ice: W.few, turtles: 2 },
];
export const REEF_PLACES = ['Sunny shallows', 'Kelp gardens', 'Frosty ledge', 'Old temple'];

/** Best stars per level (0 = not won yet), repaired when missing or damaged. */
export function normalizeReef(v) {
  return REEF_LEVELS.map((_, i) => { const s = Array.isArray(v) ? Math.floor(Number(v[i])) : 0; return s >= 1 && s <= 3 ? s : 0; });
}
/** A level is open when the one before it is won. */
export const reefOpen = (stars, i) => i === 0 || stars[i - 1] > 0;
