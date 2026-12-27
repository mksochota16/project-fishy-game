/**
 * Rare (breeding-only) fish recipes. Each breeding-only species has a
 * declarative `breed` rule in species.js:
 *
 *   breed: {
 *     parents: ['ember_wrasse'],                 // same-species pair
 *     // or hybrid: ['puffer_pom', 'spotted_boxfish'] (a cross-species pair)
 *     when: { theme, decor: [...], decorCount, clean, level, onlySpecies,
 *             night, dawn, noon, months: [...], weekend, moon: 'new'|'full',
 *             bothFriend, bothHappy, bothShiny, treat },
 *   }
 *
 * Conditions are checked when eggs are laid. Legendary fish then hatch with
 * a 15% chance per egg, mythic with 5% (better when the parents are very happy
 * or ate krill).
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { isNewMoon, isFullMoon } from '../core/moon.js';
import { friendLevel } from '../data/traits.js';

export const RARE_CHANCE = { legendary: 0.15, mythic: 0.05 };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const THEME_NAMES = { twilight: 'Twilight Deep', volcanic: 'Volcanic Vents', arctic: 'Arctic Shelf', sunken: 'Sunken City', candy: 'Candy Reef', reef: 'Coral Reef', sunset: 'Sunset Shallows', lagoon: 'Sunny Lagoon' };
const DECOR_NAMES = { volcano: 'bubbling volcano', clam: 'giant clam', chest: 'treasure chest', shipwreck: 'shipwreck' };

const hour = (d) => d.getHours();
const isNight = (d) => hour(d) >= 22 || hour(d) < 5;
const isDawn = (d) => hour(d) >= 5 && hour(d) < 7;
const isNoon = (d) => hour(d) >= 11 && hour(d) < 14;

/** Each check: (ctx, value) => bool. ctx = { state, a, b, date, now }. */
const CHECKS = {
  theme: ({ state }, v) => state.theme === v,
  decor: ({ state }, v) => v.every((type) => state.decor.some((d) => d.type === type)),
  decorCount: ({ state }, v) => state.decor.length >= v,
  clean: ({ state }, v) => (state.cleanliness ?? 100) >= v,
  level: ({ state }, v) => state.player.level >= v,
  onlySpecies: ({ state, a }) => state.fish.every((f) => f.speciesId === a.speciesId),
  night: ({ date }) => isNight(date),
  dawn: ({ date }) => isDawn(date),
  noon: ({ date }) => isNoon(date),
  months: ({ date }, v) => v.includes(date.getMonth() + 1),
  weekend: ({ date }) => date.getDay() === 0 || date.getDay() === 6,
  moon: ({ date }, v) => (v === 'new' ? isNewMoon(date) : isFullMoon(date)),
  bothFriend: ({ a, b }, v) => friendLevel(a.friendship || 0) >= v && friendLevel(b.friendship || 0) >= v,
  bothHappy: ({ a, b }, v) => (a.happiness ?? 0) >= v && (b.happiness ?? 0) >= v,
  bothShiny: ({ a, b }) => !!a.shiny && !!b.shiny,
  treat: ({ a, b, now }) => (a.boostUntil || 0) > now || (b.boostUntil || 0) > now,
};

/** Plain-words description of one condition. */
export function describeCondition(key, v) {
  switch (key) {
    case 'theme': return `in the ${THEME_NAMES[v] || v} theme`;
    case 'decor': return `with ${v.map((t) => `a ${DECOR_NAMES[t] || t}`).join(' and ')} in the tank`;
    case 'decorCount': return `with ${v} or more decorations`;
    case 'clean': return `in a sparkling clean tank (${v}%+)`;
    case 'level': return `once you reach level ${v}`;
    case 'onlySpecies': return 'with no other kinds of fish in the tank';
    case 'night': return 'laid at night (10 pm – 5 am)';
    case 'dawn': return 'laid at dawn (5 – 7 am)';
    case 'noon': return 'laid around midday (11 am – 2 pm)';
    case 'months': return `in ${v.map((m) => MONTHS[m - 1]).join(', ').replace(/, ([^,]*)$/, ' or $1')}`;
    case 'weekend': return 'on a weekend';
    case 'moon': return v === 'new' ? 'during a new moon' : 'during a full moon';
    case 'bothFriend': return v >= 5 ? 'both parents are best friends with you' : `both parents at friendship ${v} or more`;
    case 'bothHappy': return `both parents ${v}%+ happy`;
    case 'bothShiny': return 'both parents shiny';
    case 'treat': return 'a parent recently ate a premium treat';
    default: return key;
  }
}

export const conditionList = (rule) => Object.entries(rule?.when || {}).map(([k, v]) => ({ key: k, value: v, text: describeCondition(k, v) }));

/** Which parents a rule needs, in words: "Ember Wrasse parents" / "a Puffer Pom and a Spotted Boxfish". */
export function parentsText(rule) {
  if (rule.hybrid) return `a ${SPECIES_BY_ID[rule.hybrid[0]].name} paired with a ${SPECIES_BY_ID[rule.hybrid[1]].name}`;
  return `${SPECIES_BY_ID[rule.parents[0]].name} parents`;
}

/** Full recipe sentence. */
export function recipeText(sp) {
  const r = sp.breed;
  if (!r) return '';
  const conds = conditionList(r).map((c) => c.text);
  return `Hatches from ${parentsText(r)}${conds.length ? ', ' + conds.join(', ') : ''}.`;
}

/** Does a pair match a rule's parents? */
export function pairMatches(rule, a, b) {
  if (rule.hybrid) {
    const [x, y] = rule.hybrid;
    return (a.speciesId === x && b.speciesId === y) || (a.speciesId === y && b.speciesId === x);
  }
  return a.speciesId === rule.parents[0] && b.speciesId === rule.parents[0];
}

/** Rules (species) a pair could produce, with whether each one's conditions are met right now. */
export function matchingRecipes(state, a, b, now = Date.now()) {
  const date = new Date(now);
  const ctx = { state, a, b, date, now };
  const out = [];
  for (const sp of SPECIES) {
    if (!sp.breed || !pairMatches(sp.breed, a, b)) continue;
    const failed = conditionList(sp.breed).filter((c) => !CHECKS[c.key]?.(ctx, c.value));
    out.push({ species: sp, met: failed.length === 0, failed });
  }
  return out;
}

/** Can these two different species pair at all (a known hybrid)? */
export function isHybridPair(a, b) {
  return SPECIES.some((sp) => sp.breed?.hybrid && pairMatches(sp.breed, a, b));
}
