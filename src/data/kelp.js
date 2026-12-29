/**
 * Kelp forest: random mazes that grow with every success.
 * state.kelp = { level: 1..12 }
 */
export const MAX_LEVEL = 12, CELL = 220;
export const GATE_OPEN = 3.4, GATE_SHUT = 2.6;
export const normalizeKelp = (v) => { const n = Math.floor(Number(v?.level)); return { level: n >= 1 ? Math.min(MAX_LEVEL, n) : 1 }; };
export const sizeOf = (level) => ({ cols: 6 + Math.ceil(level * 0.6), rows: 4 + Math.ceil(level * 0.4), babies: 3 + Math.floor((level - 1) / 3), jellies: level < 3 ? 0 : 1 + Math.floor((level - 3) / 4) });
export const nightAfter = (level) => 75 + level * 13;       // seconds until dusk

export const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export function around(m, i) {
  const c = i % m.cols, r = Math.floor(i / m.cols), out = [];
  if (c > 0) out.push(i - 1); if (c < m.cols - 1) out.push(i + 1); if (r > 0) out.push(i - m.cols); if (r < m.rows - 1) out.push(i + m.cols);
  return out;
}
/** Can you ever swim from a to b? (Gates open again; streams go one way.) */
export const allows = (m, a, b) => { const e = m.edges[key(a, b)]; return !!e && (e.kind !== 'stream' || e.from === a); };
/** Steps from `a` to every cell. */
export function distances(m, a) {
  const d = { [a]: 0 }, q = [a];
  while (q.length) { const i = q.shift(); for (const j of around(m, i)) if (d[j] === undefined && allows(m, i, j)) { d[j] = d[i] + 1; q.push(j); } }
  return d;
}

/**
 * A maze with one way to everywhere, plus some extra openings. One-way streams
 * are only ever extra openings and gates always open again, so nothing can be
 * cut off. solvable() still checks every maze.
 */
export function buildMaze(level, r = Math.random) {
  const { cols, rows, babies, jellies } = sizeOf(level), n = cols * rows, m = { cols, rows, edges: {}, level }, pick = (l) => l[Math.floor(r() * l.length)];
  const home = Math.floor(rows / 2) * cols + Math.floor(cols / 2), seen = new Set([home]), stack = [home];
  while (stack.length) {
    const i = stack[stack.length - 1], free = around(m, i).filter((j) => !seen.has(j));
    if (!free.length) { stack.pop(); continue; }
    const j = pick(free); seen.add(j); stack.push(j); m.edges[key(i, j)] = { a: i, b: j, kind: 'open' };
  }
  const tree = Object.values(m.edges).filter((e) => e.a !== home && e.b !== home).sort(() => r() - 0.5);
  tree.slice(0, 1 + Math.floor(level * 0.7)).forEach((e, k) => { e.kind = 'gate'; e.shift = (k % 2) * (GATE_OPEN + GATE_SHUT) / 2; });
  const shut = []; for (let i = 0; i < n; i++) for (const j of around(m, i)) if (i < j && !m.edges[key(i, j)]) shut.push([i, j]);
  shut.sort(() => r() - 0.5).slice(0, Math.round(n * 0.13)).forEach(([a, b], k) => { const flip = r() < 0.5; m.edges[key(a, b)] = { a, b, kind: k % 2 ? 'stream' : 'open', from: flip ? a : b }; });
  // babies hide far from home and from each other
  const d = distances(m, home), far = Object.keys(d).map(Number).filter((i) => i !== home).sort((a, b) => d[b] - d[a]), spots = [];
  for (const i of far) if (spots.length < babies && spots.every((s) => Math.abs(s % cols - i % cols) + Math.abs(Math.floor(s / cols) - Math.floor(i / cols)) > 2)) spots.push(i);
  for (const i of far) if (spots.length < babies && !spots.includes(i)) spots.push(i);
  const rest = far.filter((i) => !spots.includes(i)).sort(() => r() - 0.5);
  return Object.assign(m, { home, babies: spots, coins: rest.slice(0, 6 + level), jellies: rest.filter((i) => d[i] > 3 && !around(m, i).some((b) => spots.includes(b) && m.edges[key(i, b)])).slice(0, jellies) });
}
export function solvable(m) {
  const out = distances(m, m.home);
  return [...m.babies, ...m.coins].every((i) => out[i] !== undefined && distances(m, i)[m.home] !== undefined);
}
