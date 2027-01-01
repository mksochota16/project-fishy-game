/**
 * Fish stats for action minigames and the speed contest, each 0–100:
 * - speed:   how fast the fish swims (the species' own speed)
 * - agility: how sharply it turns; small, nimble fish are best
 * - stamina: how many knocks it can take and how long its air lasts;
 *            big and rare fish are best
 * Each fish also has its own inherited plus or minus (sim/genes.js).
 * Derived from species data, with optional per-species `agility` /
 * `stamina` overrides. On game day a happy, friendly fish gets up to +10%.
 */
import { friendLevel } from './traits.js';
import { SPECIES_BY_ID } from './species.js';
import { traits } from '../sim/genes.js';
import { STAT_FOOD_BY_ID, STAT_BOOST, BOOST_GIFT } from './upgrades.js';

const SWIM_AGILITY = { upright: -18, jelly: -22, eel: 6, glide: 4, bottom: -2, cave: -6 };
const RARITY_STAMINA = { common: 0, uncommon: 5, rare: 10, legendary: 18, mythic: 25 };
const clamp100 = (v) => Math.max(10, Math.min(100, Math.round(v)));

export const STAT_NAMES = { speed: 'Speed', agility: 'Agility', stamina: 'Stamina' };

export function speciesStats(sp) {
  if (sp.perfect) return { speed: 100, agility: 100, stamina: 100 };
  const size = sp.adultSize || 1;
  return {
    speed: clamp100(sp.speed),
    agility: clamp100(sp.agility ?? (112 - size * 45 + (SWIM_AGILITY[sp.swim] || 0) + (sp.speed - 50) * 0.25)),
    stamina: clamp100(sp.stamina ?? (25 + size * 35 + (RARITY_STAMINA[sp.rarity] || 0) + (50 - sp.speed) * 0.15)),
  };
}

/** How much the fish's mood and friendship lift its stats today (1.0–1.1). */
export function formBonus(f) {
  const happy = Math.max(0, Math.min(1, ((f.happiness ?? 60) - 50) / 50));
  return 1 + 0.05 * happy + 0.01 * friendLevel(f.friendship || 0);
}

/** The stat food at work in this fish: { food, stat, left (ms) }, or null. */
export function boostOf(f, now = Date.now()) {
  const food = STAT_FOOD_BY_ID[f?.statBoost?.id], left = (f?.statBoost?.until || 0) - now;
  return food && left > 0 ? { food, stat: food.stat, left } : null;
}
/** How much `stat` is lifted by food right now. */
export const boostFor = (f, stat, now) => (boostOf(f, now)?.stat === stat ? STAT_BOOST : 0);
/** How long Love krill still works in this fish, in ms (0: not at all). */
export const loveLeft = (f, now = Date.now()) => Math.max(0, (f?.loveUntil || 0) - now);
/** Can it be given Love krill by hand? Only grown fish that lay eggs, and not while it still works. */
export const takesKrill = (f, now) => f.growth >= 1 && !SPECIES_BY_ID[f.speciesId]?.noBreed && !loveLeft(f, now);
/** What the food adds to the gene copy this parent passes on: { speed: 10 }, or null. */
export const boostGift = (f, now) => { const b = boostOf(f, now); return b && { [b.stat]: BOOST_GIFT }; };

/** Species stats plus what this fish inherited. */
export function ownStats(f) {
  const base = speciesStats(SPECIES_BY_ID[f.speciesId]), T = traits(f);
  return { speed: clamp100(base.speed + T.speed), agility: clamp100(base.agility + T.agility), stamina: clamp100(base.stamina + T.stamina) };
}

/** Stats a fish plays with right now: babies are a bit weaker, happy friends a bit stronger, and stat food comes on top. */
export function fishStats(f) {
  const base = ownStats(f);
  if (SPECIES_BY_ID[f.speciesId].perfect) return base; // whatever her age or mood
  const k = formBonus(f) * (0.7 + 0.3 * Math.min(1, f.growth ?? 1));
  return Object.fromEntries(Object.keys(STAT_NAMES).map((id) => [id, clamp100(base[id] * k + boostFor(f, id))]));
}

/** Map a stat (0–100) onto a range. */
export const statLerp = (v, lo, hi) => lo + (hi - lo) * (v / 100);

/** Small HTML bars for the stats (fish picker, Fishdex, fish panel). */
export function statBarsHtml(stats, { compact = false, diff = null, boosted = null } = {}) {
  return `<div class="stat-bars${compact ? ' compact' : ''}">${Object.keys(STAT_NAMES).map((k) =>
    `<div class="stat-bar stat-${k}${boosted === k ? ' boosted' : ''}"><span>${STAT_NAMES[k]}${diff && diff[k] ? ` <small class="${diff[k] > 0 ? 'up' : 'down'}">${diff[k] > 0 ? '+' : '−'}${Math.abs(diff[k])}</small>` : ''}</span><i><b style="width:${stats[k]}%"></b></i>${compact ? '' : `<em>${stats[k]}</em>`}</div>`).join('')}</div>`;
}
