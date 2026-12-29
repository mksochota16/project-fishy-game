/**
 * Moon grotto: 20 hand-made light puzzles, drawn here in their solved state.
 * . empty   # rock   > < ^ v moonbeam   / \ mirror to turn
 * Y X splitting crystal to turn (like / and \, but half the light goes on)
 * R G U colour crystals (red, green, blue)   1 2 pairs of moon pools (the beam goes on from the other)
 * o sleeper who likes any light   r g u sleepers who need red, green or blue
 * `keep`: pieces (in reading order) that already stand right at the start.
 * state.grotto = { stars: [0..3 × 20] }
 */
export const COLS = 11, ROWS = 6;
const L = (name, rows, keep = []) => ({ name, rows, keep });
export const LEVELS = [
  L('First light', ['...........', '.>...\\.....', '...........', '...........', '.....o.....', '...........']),
  L('Round the corner', ['...........', '.>....\\....', '...........', '...........', '.o..../....', '...........']),
  L('The long way', ['.>..o....\\.', '...........', '...........', './..o..../.', '...........', '.o.........']),
  L('Up and over', ['.../..o.\\..', '.>./..#....', '...........', '...#.\\.....', '........o..', '...........'], [0]),
  L('Half and half', ['...........', '.>..X...o..', '...........', '...........', '.o../......', '...........']),
  L('Three sleepers', ['.>...X...\\.', '...........', '.o...Y.....', '.........o.', '...........', '..o../.....'], [1]),
  L('Moon pools', ['.>..1......', '......./...', '...........', '..1..\\.....', '...........', '.o.../..\\..']),
  L('Red and blue', ['.>..R....\\v', '...........', '....\\......', '.r......./.', '...........', '.u....U.../'], [1]),
  L('Two colours', ['.>.X...R..\\', '...........', '...U.../..r', '...........', '...\\....u..', '...........'], [3]),
  L('Zigzag', ['.>..\\.../.o', '...........', '......#....', '....X.../..', '...........', '.o../......'], [1, 3]),
  L('From below', ['./....\\..o.', '...........', '..#...Y../.', '...\\.......', '.o.........', '......\\...<'], [2, 4]),
  L('Green tunnel', ['.>.1.......', '.........\\.', '.1..G.o\\...', '....#......', '.......\\.2.', '.2...g.....']),
  L('Crossing beams', ['..v.....v..', '....o.o....', '.#.......#.', '..\\.../.../', '....\\.../..', '...........'], [1]),
  L('Three colours', ['...../.R.r.', '...........', '>.X..Y...\\.', '...........', '..\\U..u....', '.....g.G./.'], [0, 3]),
  L('Seven turns', ['v..\\.......', '.....o.o.\\.', '.#./..\\....', '...........', '....#.\\../.', '\\../.......'], [1, 4]),
  L('Through the wall', ['.../..1....', '.....o.....', '.#.....#...', '>..Y....\\..', '...........', '..1../..\\.o'], [2]),
  L('Moon lantern', ['.u...v.....', '.....X.R.\\.', '...........', '.\\.U.Y...r.', '...#.......', '.g.G./.o./.'], [1, 4]),
  L('Two pools', ['..o..../..<', '..\\......1.', '.../.o#X..2', '...........', '2../..#....', '.....1./...'], [2]),
  L('Crystal hall', ['..........o', '/..u.U.\\...', '......g.G\\.', '../.X../...', 'o...\\.R.r./', '>.Y....../.'], [1, 4, 7]),
  L('Heart of the moon', ['v.../..1...', '..r...\\u.U\\', '\\.X./...g\\.', '......r.1./', '......R..G.', '..\\.o./..\\<'], [0, 3, 6]),
];
const DIRS = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };
const TINT = { R: 'r', G: 'g', U: 'u' };

/** A level ready to play: cells, turnable pieces and sleepers. turn[i] false = as drawn in the solution. */
export function loadLevel(i) {
  const { rows, keep } = LEVELS[i], at = (x, y) => rows[y]?.[x], pieces = [], sleepers = [], beams = [], pools = {};
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if ('/\\XY'.includes(c)) pieces.push({ x, y, split: 'XY'.includes(c), slash: c === '/' || c === 'Y' });
    else if ('orgu'.includes(c)) sleepers.push({ x, y, want: c });
    else if (DIRS[c]) beams.push({ x, y, dx: DIRS[c][0], dy: DIRS[c][1] });
    else if ('12'.includes(c)) (pools[c] ||= []).push({ x, y });
  }));
  return { at, pieces, sleepers, beams, pools, start: pieces.map((_, k) => !keep.includes(k)) };
}
/** Follow the light. turned[k]: piece k stands the other way than in the solution. → { rays, lit: Set of sleeper numbers } */
export function shine(lv, turned) {
  const rays = [], lit = new Set(), seen = new Set(), todo = lv.beams.map((b) => ({ ...b, tint: 'w' }));
  while (todo.length) {
    let { x, y, dx, dy, tint } = todo.pop(), from = { x, y };
    const stop = (px, py) => rays.push({ x0: from.x, y0: from.y, x1: px, y1: py, tint });
    for (;;) {
      const id = `${x},${y},${dx},${dy},${tint}`; if (seen.has(id)) { stop(x, y); break; } seen.add(id);
      x += dx; y += dy;
      const c = lv.at(x, y);
      if (c === undefined) { stop(x - dx * 0.4, y - dy * 0.4); break; }
      if (c === '#' || DIRS[c]) { stop(x - dx * 0.35, y - dy * 0.35); break; }
      if (TINT[c]) { stop(x, y); from = { x, y }; tint = TINT[c]; continue; }
      if (c === '1' || c === '2') { stop(x, y); const o = lv.pools[c].find((p) => p.x !== x || p.y !== y); x = o.x; y = o.y; from = { x, y }; continue; }
      const s = lv.sleepers.findIndex((q) => q.x === x && q.y === y); if (s >= 0) { if (lv.sleepers[s].want === 'o' || lv.sleepers[s].want === tint) lit.add(s); continue; }
      const k = lv.pieces.findIndex((q) => q.x === x && q.y === y); if (k < 0) continue;
      const slash = lv.pieces[k].slash !== turned[k], nx = slash ? -dy : dy, ny = slash ? -dx : dx;
      stop(x, y); if (lv.pieces[k].split) todo.push({ x, y, dx, dy, tint });
      from = { x, y }; dx = nx; dy = ny;
    }
  }
  return { rays, lit };
}
/** Every way to wake them all, as bit patterns of turned pieces. */
export function solutions(lv) {
  const n = lv.pieces.length, out = [];
  for (let b = 0; b < 1 << n; b++) if (shine(lv, lv.pieces.map((_, k) => !!(b >> k & 1))).lit.size === lv.sleepers.length) out.push(b);
  return out;
}
export const bitsOf = (turned) => turned.reduce((a, t, k) => a | (t ? 1 << k : 0), 0);
const count = (b) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
/** Pieces to turn for the nearest solution. */
export function nearest(turned, sols) { const now = bitsOf(turned); let best = null; for (const s of sols) if (best === null || count(s ^ now) < count(best)) best = s ^ now; return turned.map((_, k) => k).filter((k) => best >> k & 1); }
export const starsFor = (taps, par) => (taps <= par + 1 ? 3 : taps <= par * 2 + 3 ? 2 : 1);
export const normalizeGrotto = (v) => ({ stars: LEVELS.map((_, i) => { const n = Math.floor(Number(v?.stars?.[i])); return n > 0 ? Math.min(3, n) : 0; }) });
