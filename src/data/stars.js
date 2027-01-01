/**
 * Star value: how good a fish's inherited speed, agility and stamina are,
 * compared with the worst (0%) and best (100%) possible for its species.
 * Graded like in Pokémon GO: 0 to 3 stars, and 4 only for a perfect fish.
 * Worked out from the genes, so nothing is saved.
 */
import { traits, STAT_GENES, STAT_LIMIT } from '../sim/genes.js';
import { SPECIES_BY_ID } from './species.js';
import { ICONS } from '../ui/icons.js';

/** From which percentage on a fish has 1, 2, 3 and 4 stars. */
export const STAR_STEPS = [50, 66, 82, 100];
/** What a fish with 0 to 4 stars sells for, times the normal price. */
export const STAR_PRICE = [1, 1, 1.25, 1.6, 3];

/** { pct, stars, parts: { speed, agility, stamina } } with parts from 0 to 15, or null for fish without genes. Bella has none either, but is always perfect. */
export function starValue(f) {
  if (SPECIES_BY_ID[f?.speciesId]?.perfect) return { pct: 100, stars: 4, parts: Object.fromEntries(STAT_GENES.map((id) => [id, 15])) };
  if (!f?.genes) return null;
  const T = traits(f), n = STAT_GENES.length;
  const sum = STAT_GENES.reduce((s, id) => s + T[id] + STAT_LIMIT, 0);
  const pct = Math.floor((sum / (2 * STAT_LIMIT * n)) * 100 + 1e-9); // rounded down: 100% is always perfect
  return {
    pct, stars: STAR_STEPS.filter((s) => pct >= s).length,
    parts: Object.fromEntries(STAT_GENES.map((id) => [id, Math.floor(((T[id] + STAT_LIMIT) * 15) / (2 * STAT_LIMIT) + 1e-9)])),
  };
}

export const starPrice = (f) => STAR_PRICE[starValue(f)?.stars ?? 0];

/** Four little stars and the percentage. */
export function starsHtml(v) {
  return `<span class="iv${v.stars === 4 ? ' iv-perfect' : ''}"><span class="iv-stars">${[1, 2, 3, 4].map((i) => `<i class="${i <= v.stars ? 'on' : ''}">${ICONS.star}</i>`).join('')}</span><b>${v.pct}%</b></span>`;
}

/** One or two sentences about the star value. */
export function appraisal(v) {
  if (v.stars === 4) return 'Perfect! Its speed, agility and stamina could not be better.';
  const top = Math.max(...Object.values(v.parts)), best = STAT_GENES.filter((id) => v.parts[id] === top);
  const side = best.length === 3 ? 'It is equally good at everything.'
    : `Its ${best.join(' and ')} ${best.length > 1 ? 'are' : 'is'} ${top === 15 ? 'as good as it gets' : best.length > 1 ? 'its best sides' : 'its best side'}.`;
  return `${['It has a lot of room to improve.', 'A decent fish.', 'Great! A good parent for strong babies.', 'Amazing! Only a few fish are this good.'][v.stars]} ${side}`;
}
