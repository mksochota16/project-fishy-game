/**
 * Coral garden: your own reef. It grows in real time and never dies.
 * state.coral = { at, spots: [null | { kind, g: 0..1, coins, care: brushed until (ms) }], known: [kind ids], animals: [ids] }
 */
export const SPOTS_START = 6, SPOTS_MAX = 14;
export const CARE_MS = 3 * 3600e3;          // one brushing lasts this long
export const CARE_BOOST = 1.5;              // growth and coins while brushed
export const COIN_HOURS = 6;                // a coral holds this many hours of coins
export const MAX_AWAY_H = 24 * 14;
/** Per tier 1 to 4: hours to grow, coins per hour, price to plant again. */
export const TIERS = [null, { hours: 0.5, rate: 2, price: 15 }, { hours: 3, rate: 3, price: 40 }, { hours: 9, rate: 4, price: 90 }, { hours: 20, rate: 6, price: 180 }];

const k = (id, name, shape, color, light, tier, recipe) => ({ id, name, shape, color, light, tier, recipe });
export const KINDS = [
  k('fire', 'Fire branch', 'branch', '#ef5b4c', '#ffb09a', 1),
  k('sun', 'Sun brain', 'brain', '#f4bf32', '#ffe795', 1),
  k('sky', 'Sky fan', 'fan', '#4a86e8', '#a9ccff', 1),
  k('snow', 'Snow tubes', 'tube', '#e9eff5', '#ffffff', 1),
  k('lime', 'Lime leaf', 'leaf', '#5dbb55', '#b5ec97', 1),
  k('mango', 'Mango branch', 'branch', '#ff9433', '#ffd48e', 2, ['fire', 'sun']),
  k('violet', 'Violet fan', 'fan', '#9459d6', '#d3b0ff', 2, ['fire', 'sky']),
  k('jade', 'Jade table', 'table', '#22a98c', '#8fe9cd', 2, ['sun', 'sky']),
  k('rose', 'Rose tubes', 'tube', '#f27fa5', '#ffd0e0', 2, ['fire', 'snow']),
  k('ice', 'Ice brain', 'brain', '#8fd3f2', '#e6faff', 2, ['sky', 'snow']),
  k('lemon', 'Lemon leaf', 'leaf', '#c9d838', '#f3f9a4', 2, ['sun', 'lime']),
  k('lagoon', 'Lagoon branch', 'branch', '#1fb5c9', '#9ff0f5', 2, ['sky', 'lime']),
  k('sunset', 'Sunset table', 'table', '#f0615c', '#ffc36b', 3, ['mango', 'violet']),
  k('candy', 'Candy fan', 'fan', '#ff8fc7', '#c8efff', 3, ['rose', 'ice']),
  k('mermaid', 'Mermaid leaf', 'leaf', '#17a58f', '#d9f58a', 3, ['lemon', 'lagoon']),
  k('peacock', 'Peacock brain', 'brain', '#2f62c4', '#5ff0c4', 3, ['jade', 'violet']),
  k('peach', 'Peach bells', 'bell', '#ffab84', '#ffe6cf', 3, ['mango', 'rose']),
  k('rainbow', 'Rainbow branch', 'branch', 'rainbow', '#ffffff', 4, ['sunset', 'mermaid']),
  k('star', 'Starlight fan', 'fan', '#4b3fae', '#fff2a8', 4, ['candy', 'peacock']),
  k('crown', 'Golden crown', 'bell', '#e9ab1d', '#fff3b0', 4, ['peach', 'sunset']),
];
export const KIND = Object.fromEntries(KINDS.map((x) => [x.id, x]));
export const mixOf = (a, b) => KINDS.find((x) => x.recipe && ((x.recipe[0] === a && x.recipe[1] === b) || (x.recipe[0] === b && x.recipe[1] === a))) || null;

const shape = (s, n) => (c) => c.filter((x) => x.shape === s).length >= n;
const variety = (n) => (c) => new Set(c.map((x) => x.id)).size >= n;
/** Wild animals and what they wait for (`c` = the kinds of all grown corals). They stay for good. */
export const ANIMALS = [
  { id: 'shrimp', name: 'Dancing shrimp', wish: '3 grown corals', check: (c) => c.length >= 3 },
  { id: 'crab', name: 'Hermit crab', wish: '2 brain corals', check: shape('brain', 2) },
  { id: 'seastar', name: 'Sea star', wish: '5 grown corals', check: (c) => c.length >= 5 },
  { id: 'slug', name: 'Frilly sea slug', wish: '2 leaf corals', check: shape('leaf', 2) },
  { id: 'seahorse', name: 'Seahorse', wish: '2 fan corals', check: shape('fan', 2) },
  { id: 'cuttle', name: 'Baby cuttlefish', wish: '2 tube corals', check: shape('tube', 2) },
  { id: 'butterfly', name: 'Butterfly fish', wish: '6 different corals', check: variety(6) },
  { id: 'parrot', name: 'Parrot fish', wish: '8 grown corals', check: (c) => c.length >= 8 },
  { id: 'octo', name: 'Tiny octopus', wish: 'a table and a bell coral', check: (c) => c.some((x) => x.shape === 'table') && c.some((x) => x.shape === 'bell') },
  { id: 'turtle', name: 'Sea turtle', wish: '10 different corals', check: variety(10) },
  { id: 'manta', name: 'Little manta', wish: 'a coral of the rarest kind', check: (c) => c.some((x) => x.tier === 4) },
  { id: 'dolphin', name: 'Dolphin', wish: 'all three rarest corals', check: (c) => ['rainbow', 'star', 'crown'].every((id) => c.some((x) => x.id === id)) },
];
const ANIMAL_BONUS = 0.05;

export function newReef(now) {
  const spots = Array(SPOTS_START).fill(null);
  ['fire', 'sun', 'sky'].forEach((kind, i) => { spots[i * 2] = { kind, g: 1, coins: 4, care: 0 }; });
  return { at: now, spots, known: KINDS.filter((x) => x.tier === 1).map((x) => x.id), animals: [] };
}
export function normalizeCoral(v, now = Date.now()) {
  if (!v || !Array.isArray(v.spots)) return null;
  const num = (x, lo, hi) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo);
  const known = KINDS.filter((x) => x.tier === 1 || (Array.isArray(v.known) && v.known.includes(x.id))).map((x) => x.id);
  const r = { at: num(v.at, 0, now) || now, known, animals: ANIMALS.map((a) => a.id).filter((id) => Array.isArray(v.animals) && v.animals.includes(id)), spots: [] };
  for (let i = 0; i < spotsFor(known.length); i++) { const s = v.spots[i]; r.spots.push(s && KIND[s.kind] ? { kind: s.kind, g: num(s.g, 0, 1), coins: num(s.coins, 0, 500), care: num(s.care, 0, now + CARE_MS) } : null); }
  return r;
}
/** Every second new kind opens another spot. */
export function spotsFor(known) { return Math.min(SPOTS_MAX, SPOTS_START + Math.floor(Math.max(0, known - 5) / 2) + (known >= KINDS.length ? 1 : 0)); }
export const incomeBonus = (reef) => 1 + ANIMAL_BONUS * reef.animals.length;
export const coinCap = (reef, s) => TIERS[KIND[s.kind].tier].rate * COIN_HOURS * incomeBonus(reef);

/** Let the reef grow up to `now`, also after weeks away. A clock moved back changes nothing. */
export function growReef(reef, now) {
  if (now <= reef.at) { reef.at = now; return; }
  const from = Math.max(reef.at, now - MAX_AWAY_H * 3600e3);
  for (const s of reef.spots) {
    if (!s) continue;
    const T = TIERS[KIND[s.kind].tier], cared = Math.max(0, Math.min(now, s.care) - from) / 3600e3, all = (now - from) / 3600e3;
    let work = all + cared * (CARE_BOOST - 1);
    const need = (1 - s.g) * T.hours;
    if (need > 0) { s.g = work >= need ? 1 : s.g + work / T.hours; work = Math.max(0, work - need); }
    s.coins = Math.max(s.coins, Math.min(coinCap(reef, s), s.coins + work * T.rate * incomeBonus(reef)));
  }
  reef.at = now;
}
export const needsCare = (s, now) => !!s && s.care <= now;
export const minutesLeft = (s, now) => Math.ceil((1 - s.g) * TIERS[KIND[s.kind].tier].hours * 60 / (s.care > now ? CARE_BOOST : 1));
export const grownKinds = (reef) => reef.spots.filter((s) => s && s.g >= 1).map((s) => KIND[s.kind]);
/** Animals whose wish has just come true move in. */
export function arrivals(reef) {
  const c = grownKinds(reef), list = ANIMALS.filter((a) => !reef.animals.includes(a.id) && a.check(c));
  for (const a of list) reef.animals.push(a.id);
  return list;
}
export function plant(reef, i, kind) {
  if (reef.spots[i] !== null || !KIND[kind]) return false;
  reef.spots[i] = { kind, g: 0, coins: 0, care: 0 };
  return true;
}
/** Combine two grown corals into a seed. → { kind, isNew } or { error }. */
export function combine(reef, i, j) {
  const a = reef.spots[i], b = reef.spots[j];
  if (!a || !b || i === j || a.g < 1 || b.g < 1) return { error: 'Both corals must be fully grown' };
  const m = mixOf(a.kind, b.kind);
  if (!m) return { error: a.kind === b.kind ? 'Try two different corals' : 'These two don\'t mix' };
  const isNew = !reef.known.includes(m.id);
  const free = () => reef.spots.indexOf(null);
  if (free() < 0 && !(isNew && spotsFor(reef.known.length + 1) > reef.spots.length)) return { error: 'Dig up a coral first to make room' };
  if (isNew) { reef.known.push(m.id); while (reef.spots.length < spotsFor(reef.known.length)) reef.spots.push(null); }
  const at = free();
  plant(reef, at, m.id);
  return { kind: m, isNew, at };
}
