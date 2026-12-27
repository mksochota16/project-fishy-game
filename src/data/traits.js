/**
 * Fish personalities, likes and friendship levels.
 * Each fish gets one personality (weighted by its species' temperament) and
 * one or two likes: a decoration type, sometimes also a premium food.
 */
import { DECOR_ITEMS } from './decor.js';
import { pick, chance } from '../core/rng.js';

export const PERSONALITIES = {
  playful: { label: 'Playful', desc: 'Loves games. Gets bored quickly, but games cheer them up a lot.' },
  shy:     { label: 'Shy',     desc: 'Feels safe near caves, plants and rocks. Dislikes a crowded tank.' },
  greedy:  { label: 'Greedy',  desc: 'Lives for food. Hunger upsets them more; treats make them giddy.' },
  lazy:    { label: 'Lazy',    desc: 'Easy-going. Rarely gets bored.' },
  social:  { label: 'Social',  desc: 'The more friends in the tank, the happier.' },
  curious: { label: 'Curious', desc: 'Delighted by new decorations and tank themes.' },
};
export const PERSONALITY_IDS = Object.keys(PERSONALITIES);

/** Species temperament: personalities that are 3x more likely. */
export const TEMPER = {
  sunny_dotfish: ['greedy', 'playful'],
  bubble_puff: ['shy', 'lazy'],
  stripe_dart: ['playful', 'curious'],
  cherry_guppy: ['social', 'playful'],
  ribbon_eel: ['shy', 'curious'],
  moon_disc: ['lazy', 'shy'],
  lantern_tetra: ['social', 'playful'],
  fanfin_betta: ['curious', 'greedy'],
  spotted_boxfish: ['lazy', 'greedy'],
  zebra_glider: ['playful', 'social'],
  pearlback_grouper: ['lazy', 'greedy'],
  leafy_drifter: ['shy', 'lazy'],
  golden_dotfish: ['greedy', 'curious'],
  starlight_ray: ['curious', 'lazy'],
  rainbow_fanfin: ['playful', 'curious'],
  crystal_finling: ['social', 'shy'],
  pebble_goby: ['lazy', 'curious'],
  mint_molly: ['greedy', 'social'],
  ember_wrasse: ['playful', 'curious'],
  tiger_barb: ['playful', 'social'],
  puffer_pom: ['shy', 'greedy'],
  curly_seahorse: ['shy', 'social'],
  glass_angel: ['shy', 'curious'],
  jelly_bell: ['lazy', 'shy'],
  flutterfin: ['curious', 'social'],
  paddle_turtle: ['lazy', 'curious'],
  sapphire_tang: ['playful', 'social'],
  thorny_lionet: ['greedy', 'curious'],
  lantern_angler: ['greedy', 'lazy'],
  speckled_moray: ['shy', 'greedy'],
  paintbox_dragonet: ['shy', 'curious'],
  hammer_pup: ['curious', 'playful'],
  giant_sunfloat: ['lazy', 'social'],
  velvet_manta: ['curious', 'lazy'],
};

/** Decorations that count as a hiding spot for shy fish. */
export const HIDING_DECOR = new Set(['cave', 'archRock', 'shipwreck', 'castle', 'kelpTall', 'seaweedGreen',
  'seaweedOlive', 'seaweedRust', 'leafyStalk', 'rock', 'conch', 'brainCoral', 'seaFan']);

export const LIKE_FOODS = ['shrimp', 'krill', 'golden'];

export function randomPersonality(speciesId) {
  const fav = TEMPER[speciesId] || [];
  const bag = [];
  for (const id of PERSONALITY_IDS) for (let i = 0; i < (fav.includes(id) ? 3 : 1); i++) bag.push(id);
  return pick(bag);
}

/** 1–2 likes: a decoration (an early one, so it's reachable) and sometimes a food or a later decoration. */
export function randomLikes() {
  const early = DECOR_ITEMS.filter((d) => d.level <= 8 && !d.trophy);
  const any = DECOR_ITEMS.filter((d) => !d.trophy);
  const likes = [{ kind: 'decor', id: pick(early).type }];
  if (chance(0.5)) likes.push({ kind: 'food', id: pick(LIKE_FOODS) });
  else if (chance(0.5)) {
    const d = pick(any).type;
    if (d !== likes[0].id) likes.push({ kind: 'decor', id: d });
  }
  return likes;
}

// ---------- friendship ----------
/** Points needed to reach friendship level 1..5. */
export const FRIEND_LEVELS = [0, 60, 180, 400, 800];
export const FRIEND_NAMES = ['New friend', 'Buddy', 'Pal', 'Close friend', 'Best friend'];
export const TRICK_LEVEL = 3;

export function friendLevel(points) {
  let lvl = 1;
  for (let i = 0; i < FRIEND_LEVELS.length; i++) if (points >= FRIEND_LEVELS[i]) lvl = i + 1;
  return lvl;
}

/** 0..1 progress toward the next friendship level (1 at max). */
export function friendProgress(points) {
  const lvl = friendLevel(points);
  if (lvl >= FRIEND_LEVELS.length) return 1;
  const a = FRIEND_LEVELS[lvl - 1], b = FRIEND_LEVELS[lvl];
  return (points - a) / (b - a);
}
