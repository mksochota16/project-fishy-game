/**
 * Levels of Reef Rescue. Kinds: 0 shell, 1 glowstone, 2 gem, 3 pearl, 4 coin.
 * collect: pieces to gather per kind; weed / ice: patterns of covered cells
 * ("#" one layer, "2" two layers); turtles: babies to bring to the bottom row;
 * chests: opened by a match beside them; ink: spreads unless some is cleared.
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
  pair: ['.......', '.......', '.#...#.', '.......', '.......', '.......'],
  corners: ['.......', '.#...#.', '.......', '.......', '.#...#.', '.......'],
  row: ['.......', '.......', '.......', '.#.#.#.', '.......', '.......'],
  blob: ['.......', '.......', '...#...', '..###..', '.......', '.......'],
  lots: ['.......', '.#####.', '.......', '.#####.', '.......', '.#####.'],
};

export const REEF_LEVELS = [
  // Sunny shallows
  { moves: 16, collect: { 0: 14 } },
  { moves: 18, collect: { 1: 14, 3: 14 } },
  { moves: 14, weed: W.middle },
  { moves: 20, turtles: 1, collect: { 2: 12 } },
  { moves: 14, ice: W.few, collect: { 0: 12 } },
  // Kelp gardens
  { moves: 17, weed: W.floor },
  { moves: 22, turtles: 2 },
  { moves: 20, collect: { 0: 18, 1: 18, 2: 18 } },
  { moves: 20, weed: W.sides },
  { moves: 21, ice: W.bars, turtles: 1 },
  // Frosty ledge
  { moves: 21, ice: W.lots },
  { moves: 20, weed: W.checks },
  { moves: 27, turtles: 3 },
  { moves: 16, ice: W.few, weed: W.middle },
  { moves: 19, weed: W.ring },
  // Old temple
  { moves: 24, collect: { 3: 26, 4: 26 } },
  { moves: 21, weed: W.thick },
  { moves: 28, ice: W.bars, turtles: 2, collect: { 2: 14 } },
  { moves: 25, weed: W.floor, ice: W.few, turtles: 1 },
  { moves: 30, weed: W.thick, ice: W.few, turtles: 2 },
  // Sunken wharf: locked chests
  { moves: 11, chests: W.pair },
  { moves: 20, chests: W.corners, collect: { 1: 16 } },
  { moves: 17, chests: W.row, weed: W.floor },
  { moves: 23, chests: W.pair, turtles: 2 },
  { moves: 16, chests: W.corners, ice: W.few },
  // Ink hollow: ink that spreads
  { moves: 11, ink: W.blob },
  { moves: 20, ink: W.pair, collect: { 0: 18 } },
  { moves: 16, ink: W.corners, weed: W.middle },
  { moves: 24, ink: W.pair, turtles: 2 },
  { moves: 19, ink: W.blob, chests: W.corners },
  // Coral castle
  { moves: 20, weed: W.checks, chests: W.pair },
  { moves: 26, ice: W.lots, collect: { 2: 18, 3: 18 } },
  { moves: 24, weed: W.ring, ink: W.blob },
  { moves: 27, turtles: 3, chests: W.pair },
  { moves: 26, weed: W.sides, ice: W.few, chests: W.pair },
  // Moon garden
  { moves: 24, collect: { 0: 20, 1: 20, 2: 20, 4: 20 } },
  { moves: 22, weed: W.thick, ink: W.pair },
  { moves: 29, ice: W.bars, turtles: 2, chests: W.corners },
  { moves: 23, weed: W.checks, ink: W.corners, chests: W.pair },
  { moves: 32, weed: W.thick, ice: W.few, turtles: 2, ink: W.blob },
];
export const REEF_PLACES = ['Sunny shallows', 'Kelp gardens', 'Frosty ledge', 'Old temple', 'Sunken wharf', 'Ink hollow', 'Coral castle', 'Moon garden'];

/** Best stars per level (0 = not won yet), repaired when missing or damaged. */
export function normalizeReef(v) {
  return REEF_LEVELS.map((_, i) => { const s = Array.isArray(v) ? Math.floor(Number(v[i])) : 0; return s >= 1 && s <= 3 ? s : 0; });
}
/** A level is open when the one before it is won. */
export const reefOpen = (stars, i) => i === 0 || stars[i - 1] > 0;
