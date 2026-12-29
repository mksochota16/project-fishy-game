/**
 * Shipwreck: the rooms, a random but always solvable floor plan, and the
 * captain's diary. state.wreck = { pages: number of diary pages found }
 */
export const COLS = 4, ROWS = 3, RW = 1100, RH = 620;
export const LOCKS = [null, { name: 'red', color: '#e8504f' }, { name: 'blue', color: '#3f8fe0' }, { name: 'golden', color: '#f2b92e' }];
export const ROOM_KINDS = ['Galley', 'Crew bunks', 'Map room', 'Cannon deck', 'Cargo hold', 'Music room', 'Sail loft', 'Sick bay', 'Workshop', 'Library'];

export const DIARY = [
  ['Day 1', 'We set sail in the Merry Marigold with eleven sailors, one cat and far too much cheese.'],
  ['Day 9', 'A small orange fish follows our ship. The cook throws it crumbs. I pretend not to see it.'],
  ['Day 16', 'The fish does tricks now! It jumps through my old barrel ring. The whole crew claps.'],
  ['Day 23', 'I have named the fish Button. The cat is jealous, and sulks in the cannon.'],
  ['Day 31', 'Fog everywhere. Button swam ahead and led us safely between the rocks. Clever thing!'],
  ['Day 40', 'We found the treasure island. There was gold, but also a crying baby octopus, all alone.'],
  ['Day 41', 'I left half the gold behind to make room for a water tub. The octopus likes my hat.'],
  ['Day 52', 'A great storm. The ship is leaking, but Button has called all the turtles to help us.'],
  ['Day 53', 'Everybody is safe on the beach, even the cat. The Marigold sank slowly, like going to sleep.'],
  ['Day 60', 'The octopus stayed to guard our ship. If you meet it, be kind: it is only waiting for its friends. The treasure is yours.'],
];
export const DIARY_PEARLS = 5;
export const normalizeWreck = (v) => { const n = Math.floor(Number(v?.pages)); return { pages: n > 0 ? Math.min(DIARY.length, n) : 0 }; };

export const cellOf = (i) => [i % COLS, Math.floor(i / COLS)];
export const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export function neighbours(i) {
  const [c, r] = cellOf(i), out = [];
  if (c > 0) out.push(i - 1); if (c < COLS - 1) out.push(i + 1); if (r > 0) out.push(i - COLS); if (r < ROWS - 1) out.push(i + COLS);
  return out;
}
/** Where the door between two neighbouring rooms is. */
export function doorPoint(a, b) {
  const [c, r] = cellOf(Math.min(a, b));
  return Math.abs(a - b) === 1 ? { x: (c + 1) * RW, y: (r + 0.5) * RH, vertical: true } : { x: (c + 0.5) * RW, y: (r + 1) * RH, vertical: false };
}

/**
 * Rooms are added one by one and get a stage 0 to 3. A door into a later stage
 * is locked with that stage's key, and that key lies in the stage before it, so
 * the plan can always be finished.
 */
export function buildWreck(r = Math.random) {
  const n = COLS * ROWS, one = (l) => l[Math.floor(r() * l.length)], start = Math.floor(r() * COLS);
  const order = [start], stage = { [start]: 0 }, edges = {};
  while (order.length < n) {
    const choices = order.flatMap((a) => neighbours(a).filter((b) => stage[b] === undefined).map((b) => [a, b]));
    const [a, b] = one(choices);
    stage[b] = Math.floor(order.length / 3); order.push(b);
    edges[edgeKey(a, b)] = { a, b, kind: stage[a] === stage[b] ? (r() < 0.45 ? 'crate' : 'open') : 'lock', lock: Math.max(stage[a], stage[b]), push: 0 };
  }
  for (let a = 0; a < n; a++) for (const b of neighbours(a)) if (a < b && !edges[edgeKey(a, b)] && stage[a] === stage[b] && r() < 0.5) edges[edgeKey(a, b)] = { a, b, kind: 'open', lock: 0, push: 0 };
  const kinds = [...ROOM_KINDS].sort(() => r() - 0.5), last = order[n - 1];
  const rooms = Array.from({ length: n }, (_, i) => ({ i, stage: stage[i], kind: i === start ? 'Main deck' : i === last ? "Captain's cabin" : kinds.pop(), seed: r() }));
  const floor = (i, side) => { const [c, q] = cellOf(i); return { x: c * RW + (side ? 730 + r() * 200 : 170 + r() * 200), y: (q + 1) * RH - 74 }; };
  const chests = [], coins = [], jars = [], keys = [];
  for (const i of order) {
    const side = r() < 0.5, [c, q] = cellOf(i);
    if (i !== start) chests.push({ room: i, ...floor(i, side), open: 0, done: false, big: i === last, coins: i === last ? 25 : 3 + Math.floor(r() * 4) });
    if (r() < 0.45 && i !== last) jars.push({ room: i, ...floor(i, !side) });
    const cx = c * RW + 230 + r() * 560, cy = q * RH + 170 + r() * 120;
    for (let k = 0; k < 3; k++) coins.push({ room: i, x: cx + k * 70, y: cy + (k % 2) * 34 });
  }
  if (!jars.length) jars.push({ room: start, ...floor(start, true) });
  for (let s = 1; s <= 3; s++) { const i = one(order.filter((x) => stage[x] === s - 1 && x !== start)), [c, q] = cellOf(i); keys.push({ lock: s, room: i, x: c * RW + (r() < 0.5 ? 220 : 880), y: q * RH + 330 }); }
  chests[Math.floor(r() * (chests.length - 1))].page = true; chests.find((x) => x.big).page = true;
  if (r() < 0.3) one(chests.filter((x) => !x.big && !x.page)).pearl = true;
  return { start, last, rooms, edges, chests, coins, jars, keys, octo: one(order.filter((i) => stage[i] === 1)) };
}
