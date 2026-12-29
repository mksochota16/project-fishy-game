/**
 * Shared pieces for the scrolling adventure games: swipe reading, building a
 * fair three-lane track, and run missions (small goals that carry over from
 * run to run).
 */
import { rand, randInt, pick, chance } from '../core/rng.js';
import { dayKey } from '../sim/daily.js';

// ---------- swipes ----------

const SWIPE = 55;        // world units before a drag counts as a swipe
const SWIPE_AGAIN = 170; // keep dragging this much further for another one

/** Turns down/move/up into 'up' | 'down' | 'left' | 'right'. Fires while the finger still moves. */
export class SwipeReader {
  down(w) { this.from = w; this.need = SWIPE; }
  up() { this.from = null; }
  move(w) {
    if (!this.from) return null;
    const dx = w.x - this.from.x, dy = w.y - this.from.y;
    if (Math.hypot(dx, dy) < this.need) return null;
    this.from = w;
    this.need = SWIPE_AGAIN;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
}

// ---------- track ----------

export const LANES = 3;

/**
 * One row of obstacles. `prev` is the row before it (or null), `hard` 0..1.
 * The row's `path` lane is always free or breakable and never more than one
 * lane from the previous path, so every track can be swum without a bump.
 * place: { solid: [kinds], breakable: kind, mover?: kind }. `walls` false leaves out full walls.
 */
export function makeRow(place, prev, hard, walls = true) {
  const from = prev ? prev.path : 1;
  const path = Math.max(0, Math.min(LANES - 1, from + randInt(-1, 1)));
  const others = [0, 1, 2].filter((l) => l !== path);
  const blocks = [];
  const add = (lane, kind, extra) => blocks.push({ lane, kind, breakable: kind === place.breakable, ...extra });
  // a wall you have to dash through: never two in a row, and the game leaves extra room before it
  const wall = walls && !!prev && !prev.wall && chance(0.12 + hard * 0.1);
  if (wall) {
    add(path, place.breakable);
    for (const l of others) add(l, pick(place.solid));
  } else if (place.mover && path !== 1 && chance(0.25)) {
    // drifts between the two lanes that are not the path
    add(others[0], place.mover, { to: others[1] });
  } else {
    const n = chance(0.3 + hard * 0.45) ? 2 : 1;
    for (const l of n === 2 ? others : [pick(others)]) add(l, chance(0.3) ? place.breakable : pick(place.solid));
  }
  return { path, wall, blocks };
}

/** What a lane holds in a row: null (free), 'break' or 'solid'. */
export function laneState(row, lane) {
  const b = row.blocks.find((x) => x.lane === lane || x.to === lane);
  return !b ? null : b.breakable ? 'break' : 'solid';
}

// ---------- missions ----------

export const MISSION_REWARD = { coins: 20, xp: 10 };
export const MISSIONS_PER_DAY = 3;
const SHOWN = 3;

/** `of` reads the count from a run's counters; `best` missions need it all in a single run. */
export const MISSIONS = [
  { id: 'smash', n: [8, 15], text: (n) => `Dash through ${n} things`, of: (r) => r.smashed },
  { id: 'clams', n: [4, 6], text: (n) => `Dash through ${n} clams`, of: (r) => r.clams },
  { id: 'coins', n: [100, 200], text: (n) => `Pick up ${n} coins`, of: (r) => r.coins },
  { id: 'swim', n: [600, 1200], text: (n) => `Swim ${n} m in all`, of: (r) => r.metres },
  { id: 'clean', n: [150, 250], best: true, text: (n) => `Swim ${n} m without a bump`, of: (r) => r.cleanest },
  { id: 'flips', n: [2, 3], text: (n) => `Flip in the air ${n} times`, of: (r) => r.flips },
  { id: 'dodge', n: [3, 5], text: (n) => `Dodge ${n} shark lunges`, of: (r) => r.dodged },
  { id: 'power', n: [3, 5], text: (n) => `Grab ${n} power-ups`, of: (r) => r.powers },
  { id: 'turtle', n: [2, 2], text: (n) => `Ride a turtle ${n} times`, of: (r) => r.turtles },
  { id: 'shield', n: [1, 2], text: (n) => `Grab ${n === 1 ? 'a shield' : `${n} shields`}`, of: (r) => r.shields },
  { id: 'pulled', n: [15, 30], text: (n) => `Pull in ${n} coins with a magnet`, of: (r) => r.pulled },
  { id: 'leaps', n: [2, 4], text: (n) => `Leap over the waves ${n} times`, of: (r) => r.leaps },
  { id: 'walls', n: [3, 6], text: (n) => `Dash through ${n} full walls`, of: (r) => r.walls },
  { id: 'places', n: [4, 8], text: (n) => `Swim through ${n} places`, of: (r) => r.places },
  { id: 'decoy', n: [1, 2], text: (n) => (n === 1 ? 'Fool the shark with a wind-up fish' : `Fool the shark ${n} times`), of: (r) => r.decoys },
  { id: 'home', n: [1, 2], text: (n) => (n === 1 ? 'Reach the safe cave' : `Reach the safe cave ${n} times`), of: (r) => r.home },
];
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
export const missionText = (m) => MISSION_BY_ID[m.id].text(m.n);

export const newRunCounters = () => ({ smashed: 0, clams: 0, coins: 0, metres: 0, cleanest: 0, flips: 0, dodged: 0, powers: 0, turtles: 0, home: 0, shields: 0, pulled: 0, leaps: 0, walls: 0, places: 0, decoys: 0 });

function rollMission(taken) {
  const def = pick(MISSIONS.filter((m) => !taken.includes(m.id)));
  const step = def.n[1] >= 100 ? 50 : 1;
  return { id: def.id, n: Math.round(rand(def.n[0], def.n[1]) / step) * step, have: 0 };
}

/** The missions on show (rolled when missing) with today's paid count. Mutates `st`. */
export function ensureMissions(st, today = dayKey()) {
  st.missions ||= { list: [], day: today, paid: 0 };
  const ms = st.missions;
  if (ms.day !== today) { ms.day = today; ms.paid = 0; }
  while (ms.list.length < SHOWN) ms.list.push(rollMission(ms.list.map((m) => m.id)));
  return ms;
}

/** How far a mission is, counting the run in progress. */
export function missionHave(m, run) {
  const def = MISSION_BY_ID[m.id], v = Math.floor(def.of(run));
  return Math.min(m.n, def.best ? Math.max(m.have, v) : m.have + v);
}

/**
 * Book a finished run. Returns the missions it completed; each pays
 * MISSION_REWARD. After three in a day, missions wait for tomorrow.
 */
export function bookRun(st, run, today = dayKey()) {
  const ms = ensureMissions(st, today);
  const done = [];
  for (let i = 0; i < ms.list.length; i++) {
    if (ms.paid >= MISSIONS_PER_DAY) break;
    const m = ms.list[i];
    m.have = missionHave(m, run);
    if (m.have < m.n) { if (MISSION_BY_ID[m.id].best) m.have = 0; continue; }
    done.push(m);
    ms.paid++;
    ms.list[i] = rollMission(ms.list.map((x) => x.id));
  }
  return done;
}

/** Repair missions from a save; anything odd is dropped and rolled again. */
export function normalizeMissions(src) {
  if (!src || typeof src !== 'object' || !Array.isArray(src.list)) return null;
  const int = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0);
  const seen = new Set();
  const list = [];
  for (const m of src.list) {
    if (!m || !MISSIONS.some((d) => d.id === m.id) || seen.has(m.id) || !(m.n > 0) || list.length >= SHOWN) continue;
    seen.add(m.id);
    const n = Math.max(1, int(m.n, 5000));
    list.push({ id: m.id, n, have: int(m.have, n) });
  }
  return { list, day: typeof src.day === 'string' ? src.day.slice(0, 10) : '', paid: int(src.paid, MISSIONS_PER_DAY) };
}
