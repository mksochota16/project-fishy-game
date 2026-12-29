/**
 * Reef Grand Prix: tracks, rivals and items. A track is built from a fixed
 * seed, so it is the same every time: it can be learned, and best-time
 * ghosts always fit. x runs along the track, y is the height on screen.
 */
import { clamp } from '../core/util.js';

export const TOP = 210, BOTTOM = 730;
export const LENGTH = 41000;

export const TRACKS = {
  coast: { name: 'Coral Coast', level: 1, place: 'reef', solid: ['coral', 'rock'], seed: 11, mix: { gate: 2, scatter: 4, ring: 4, ramp: 2, current: 3, tunnel: 1 } },
  rally: { name: 'Wreck Rally', level: 6, place: 'wreck', solid: ['anchor', 'net', 'crate'], seed: 27, mix: { gate: 3, scatter: 4, ring: 3, ramp: 3, current: 1, tunnel: 3 } },
  slalom: { name: 'Kelp Slalom', level: 12, place: 'kelp', solid: ['log', 'tangle', 'rock'], seed: 35, mix: { gate: 7, scatter: 2, ring: 3, ramp: 1, current: 2, tunnel: 1 } },
  dash: { name: 'Volcano Dash', level: 18, place: 'vents', solid: ['spire', 'steam', 'crust'], seed: 48, mix: { gate: 3, scatter: 4, ring: 3, ramp: 3, current: 4, tunnel: 2 } },
  ice: { name: 'Glacier Glide', level: 22, place: 'ice', solid: ['berg', 'icicle', 'iceblock'], seed: 10, slip: 0.86, mix: { gate: 3, scatter: 3, ring: 4, ramp: 2, current: 4, tunnel: 2 } },
  night: { name: 'Neon Nights', level: 26, place: 'night', solid: ['lamp', 'taxi', 'neon'], seed: 9, mix: { gate: 3, scatter: 6, ring: 5, ramp: 3, current: 1, tunnel: 2 } },
  temple: { name: 'Temple Turns', level: 30, place: 'city', solid: ['column', 'statue', 'vase'], seed: 79, mix: { gate: 7, scatter: 2, ring: 2, ramp: 2, current: 1, tunnel: 4 } },
  storm: { name: 'Storm Surge', level: 34, place: 'storm', solid: ['log', 'crate', 'rock'], seed: 9, mix: { gate: 3, scatter: 5, ring: 3, ramp: 4, current: 6, tunnel: 1 } },
};
/** Seconds for gold, silver and bronze on each track. */
export const TIMES = { coast: [51, 54, 59], rally: [55, 59, 63], slalom: [56, 60, 64], dash: [56, 60, 64], ice: [56, 60, 64], night: [55, 59, 63], temple: [57, 61, 65], storm: [57, 61, 65] };
/** 0 = gold, 1 = silver, 2 = bronze, -1 = none yet. */
export const timeMedal = (id, secs) => (secs > 0 ? TIMES[id].findIndex((s) => secs <= s) : -1);
/** The two cups: which tracks they draw from, bonus coins by place and how much quicker the rivals are. */
export const CUPS = {
  cup: { name: 'Lagoon Cup', level: 10, tracks: ['coast', 'rally', 'slalom', 'dash'], bonus: [300, 180, 90, 40], push: 1, key: 'cups' },
  cup2: { name: 'Ocean Cup', level: 30, tracks: ['ice', 'night', 'temple', 'storm'], bonus: [420, 250, 120, 50], push: 1.02, key: 'cups2' },
};
const NEW_ITEMS_LEVEL = 12;
/** What an item bubble can hold; racers at the back get the stronger ones. */
export function itemPool(level, last, me) {
  const pool = last ? ['shrimp', 'ink', 'shrimp', 'shield'] : ['trap', 'shield', 'trap', 'ink'];
  if (level >= NEW_ITEMS_LEVEL) { pool.push(...(last ? ['jelly', 'jelly'] : ['whirl'])); if (me) pool.push('magnet'); }
  return pool;
}
export const CUP_POINTS = [10, 7, 4, 2];

/** Returning racers. care: how well they avoid things; tricky: how soon they use items; push: extra speed. */
export const RIVALS = [
  { id: 'zip', name: 'Zip', species: 'stripe_dart', care: 0.8, tricky: 0.5, push: 1.02 },
  { id: 'granny', name: 'Granny Pearl', species: 'pearlback_grouper', care: 0.98, tricky: 0.2, push: 0.985 },
  { id: 'inky', name: 'Sneaky Moe', species: 'speckled_moray', care: 0.88, tricky: 1, push: 0.99 },
  { id: 'pom', name: 'Big Pom', species: 'puffer_pom', care: 0.84, tricky: 0.7, push: 1 },
  { id: 'duke', name: 'Duke Tang', species: 'sapphire_tang', care: 0.93, tricky: 0.4, push: 1.01 },
  { id: 'frost', name: 'Frosty', species: 'snowdrift_angel', care: 0.95, tricky: 0.3, push: 0.995 },
  { id: 'neon', name: 'Miss Neon', species: 'neon_dartling', care: 0.82, tricky: 0.8, push: 1.015 },
  { id: 'hammer', name: 'Captain Hammer', species: 'hammer_pup', care: 0.9, tricky: 0.6, push: 1 },
];

function rng(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Everything on a track: { solids, rings, bubbles, coins, ramps, currents, tunnels }. */
export function buildTrack(id) {
  const T = TRACKS[id], r = rng(T.seed), R = (a, b) => a + (b - a) * r(), one = (list) => list[Math.floor(r() * list.length)];
  const out = { solids: [], rings: [], bubbles: [], coins: [], ramps: [], currents: [], tunnels: [] };
  const bag = Object.entries(T.mix).flatMap(([k, n]) => Array(n).fill(k));
  const solid = (x, y) => out.solids.push({ x, y, kind: one(T.solid), n: out.solids.length });
  let x = 1700, gap = 470, last = '', n = 0;
  while (x < LENGTH - 2300) {
    n++;
    if (n % 5 === 3) { for (const y of [290, 470, 650]) out.bubbles.push({ x, y }); x += 520; continue; }
    let kind = one(bag);
    if (kind === last && (kind === 'tunnel' || kind === 'ramp')) kind = 'scatter';
    last = kind;
    if (kind === 'gate') {
      // a wall with one opening, never far from the last one
      gap = clamp(gap + R(-300, 300), 320, 620);
      for (let y = TOP + 20; y <= BOTTOM; y += 100) if (Math.abs(y - gap) > 135) solid(x, y);
      for (let i = 0; i < 3; i++) out.coins.push({ x: x + (i - 1) * 70, y: gap });
      x += 640;
    } else if (kind === 'scatter') {
      for (let i = 0; i < 3; i++) { solid(x, R(TOP + 20, BOTTOM - 20)); x += R(230, 330); }
      x += 240;
    } else if (kind === 'ring') {
      const y = R(300, 640); out.rings.push({ x, y });
      if (r() < 0.45) { out.rings.push({ x: x + 620, y: clamp(y + R(-220, 220), 280, 660) }); x += 620; }
      x += 420;
    } else if (kind === 'ramp') {
      // a bubble jet that throws racers over a full wall; the wall is thinner at the far edge
      const y = R(330, 610); out.ramps.push({ x, y });
      const open = y > 470 ? TOP + 30 : BOTTOM - 30;
      for (let q = TOP + 20; q <= BOTTOM; q += 100) if (Math.abs(q - open) > 90) solid(x + 520, q);
      x += 1050;
    } else if (kind === 'current') {
      const y = R(300, 640); out.currents.push({ x, y, w: 900, h: 190, k: 1.32 });
      if ((T.place === 'vents' || T.place === 'storm') && r() < 0.6) out.currents.push({ x, y: y > 470 ? 290 : 660, w: 900, h: 170, k: 0.7 });
      for (let i = 0; i < 6; i++) out.coins.push({ x: x + 100 + i * 130, y: y + Math.sin(i) * 40 });
      x += 1000;
    } else {
      // a rock wall splits the track: wide and slow on one side, a narrow quick tunnel on the other
      const up = r() < 0.5, w = 1500, y0 = up ? TOP + 150 : BOTTOM - 240, y1 = y0 + 90;
      out.tunnels.push({ x, w, y0, y1, up });
      out.currents.push({ x: x + 60, y: up ? (TOP + y0) / 2 - 20 : (BOTTOM + y1) / 2 + 20, w: w - 60, h: 150, k: 1.3 });
      for (const q of [0.35, 0.75]) solid(x + w * q, up ? R(y1 + 90, BOTTOM - 20) : R(TOP + 20, y0 - 90));
      for (let i = 0; i < 7; i++) out.coins.push({ x: x + 180 + i * 180, y: up ? TOP + 60 : BOTTOM - 60 });
      x += w + 420;
    }
    if (r() < 0.35) { const y = R(290, 650); for (let i = 0; i < 5; i++) out.coins.push({ x: x - 200 + i * 75, y: y + Math.sin(i * 1.1) * 60 }); }
  }
  return out;
}

const STEP = 0.5;                 // seconds between ghost points
export const GHOST_STEP = STEP;

/** Best times, ghosts and cups; damaged parts are dropped. A ghost is a flat list [x/10, y/10, …]. */
export function normalizeGp(v) {
  const best = {}, ghosts = {};
  for (const id of Object.keys(TRACKS)) {
    const s = Number(v?.best?.[id]);
    if (!(s > 15 && s < 300)) continue;
    best[id] = Math.round(s * 100) / 100;
    const g = v?.ghosts?.[id];
    if (Array.isArray(g) && g.length % 2 === 0 && g.length <= 1200 && g.every((n) => Number.isFinite(n))) ghosts[id] = g.map(Math.round);
  }
  const count = (n) => { const c = Math.floor(Number(n)); return c > 0 ? c : 0; };
  return { best, ghosts, cups: count(v?.cups), cups2: count(v?.cups2) };
}

/** Where the ghost is after `t` seconds, or null when it has finished. */
export function ghostAt(g, t) {
  const i = Math.floor(t / STEP), k = t / STEP - i;
  if (!g || i * 2 + 3 >= g.length) return null;
  return { x: (g[i * 2] + (g[i * 2 + 2] - g[i * 2]) * k) * 10, y: (g[i * 2 + 1] + (g[i * 2 + 3] - g[i * 2 + 1]) * k) * 10 };
}
