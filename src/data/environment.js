/**
 * Every tank has its own water: temperature, light, current and depth.
 * Equipment is bought per tank; after that its settings switch freely.
 * state.env = { temp, light, current, depth, gear: [ids] } (one per tank).
 */
export const ENV_LEVEL = 15;

export const GEAR = {
  cooler:   { name: 'Cooler', price: 900 },
  heater:   { name: 'Heater', price: 900 },
  lamps:    { name: 'Light controls', price: 500 },
  pump:     { name: 'Current pump', price: 700 },
  pressure: { name: 'Pressure system', price: 1500 },
};

/** `base` is how every tank starts. `gear` says what each other level needs. `rough`: ordinary fish mind this a little. */
export const ENV = {
  temp: {
    name: 'Temperature', base: 'normal', levels: ['icy', 'cool', 'normal', 'warm'], gear: { icy: 'cooler', cool: 'cooler', warm: 'heater' }, rough: { icy: 'Cold water' },
    words: { icy: 'icy water', cool: 'cool water', normal: 'normal water', warm: 'warm water' },
  },
  light: {
    name: 'Light', base: 'normal', levels: ['dark', 'dim', 'normal', 'bright'], gear: { dark: 'lamps', dim: 'lamps', bright: 'lamps' }, rough: { dark: 'Too dark' },
    words: { dark: 'darkness', dim: 'dim light', normal: 'normal light', bright: 'bright light' },
  },
  current: {
    name: 'Current', base: 'gentle', levels: ['still', 'gentle', 'strong'], gear: { still: 'pump', strong: 'pump' }, rough: { strong: 'Strong current' },
    words: { still: 'still water', gentle: 'a gentle current', strong: 'a strong current' },
  },
  depth: {
    name: 'Depth', base: 'shallow', levels: ['shallow', 'deep'], gear: { deep: 'pressure' }, rough: { deep: 'Deep water' },
    words: { shallow: 'shallow water', deep: 'deep water' },
  },
};
export const ENV_KEYS = Object.keys(ENV);

/** The special kinds of water, and the tiny animals that move in when it suits them (sim/waterLife.js). */
export const WATERS = [
  { id: 'icy', key: 'temp', level: 'icy', dweller: { name: 'Ice shrimp', speed: 16, arrive: 'Ice shrimp have moved onto your sand!' } },
  { id: 'warm', key: 'temp', level: 'warm', dweller: { name: 'Hermit crabs', speed: 12, arrive: 'Hermit crabs have moved onto your sand!' } },
  { id: 'dark', key: 'light', level: 'dark', dweller: { name: 'Glow snails', speed: 5, arrive: 'Glow snails have moved onto your sand!' } },
  { id: 'bright', key: 'light', level: 'bright', dweller: { name: 'Sun slugs', speed: 6, arrive: 'Sun slugs have moved onto your sand!' } },
  { id: 'fast', key: 'current', level: 'strong', dweller: { name: 'Feather stars', speed: 0, arrive: 'Feather stars have settled on your sand!' } },
  { id: 'deep', key: 'depth', level: 'deep', dweller: { name: 'Tube worms', speed: 0, arrive: 'Tube worms have settled on your sand!' } },
];
export const watersOf = (env) => WATERS.filter((w) => env?.[w.key] === w.level);

export const defaultEnv = () => ({ temp: 'normal', light: 'normal', current: 'gentle', depth: 'shallow', gear: [] });
export const levelOf = (env, key) => env?.[key] || ENV[key].base;

/** A clean copy: unknown levels, and levels whose equipment is missing, go back to normal. */
export function normalizeEnv(raw) {
  const out = defaultEnv();
  if (!raw || typeof raw !== 'object') return out;
  out.gear = Object.keys(GEAR).filter((id) => Array.isArray(raw.gear) && raw.gear.includes(id));
  for (const k of ENV_KEYS) if (ENV[k].levels.includes(raw[k]) && (!ENV[k].gear[raw[k]] || out.gear.includes(ENV[k].gear[raw[k]]))) out[k] = raw[k];
  return out;
}

const orList = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}`);
/** "warm water and bright light" for { temp: ['warm'], light: ['bright'] }. */
export const envWords = (want) => Object.entries(want).map(([k, levels]) => orList(levels.map((l) => ENV[k].words[l]))).join(' and ');
/** The part of `want` this tank doesn't offer, or null when all is well. */
export function envMissing(want, env) {
  const miss = Object.entries(want || {}).filter(([k, levels]) => !levels.includes(levelOf(env, k)));
  return miss.length ? Object.fromEntries(miss) : null;
}

/** `env` changed so that `want` is met, with the equipment that has to be bought for it. */
export function envFor(want, env = defaultEnv()) {
  const out = { ...env, gear: [...env.gear] }, buy = [];
  for (const [k, levels] of Object.entries(want || {})) {
    if (levels.includes(out[k])) continue;
    const l = levels.find((x) => !ENV[k].gear[x] || out.gear.includes(ENV[k].gear[x])) || levels[0], g = ENV[k].gear[l];
    out[k] = l;
    if (g && !out.gear.includes(g)) { out.gear.push(g); buy.push(g); }
  }
  return { env: out, buy, price: buy.reduce((s, id) => s + GEAR[id].price, 0) };
}
