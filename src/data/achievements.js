/**
 * Achievements: long-term goals with coin/pearl rewards, claimed from the
 * Collection. `progress(state)` returns [current, target].
 */
import { SPECIES } from './species.js';
import { THEMES_INFO } from './upgrades.js';

const ownedThemes = (s) => s.themesOwned.length;
const stat = (k) => (s) => s.stats[k] || 0;

const tiers = (id, name, desc, get, targets, rewards) => targets.map((target, i) => ({
  id: `${id}_${i + 1}`,
  group: id,
  name: Array.isArray(name) ? name[i] : name,
  desc: desc.replace('{n} times', target === 1 ? 'for the first time' : '{n} times').replace('{n}', target.toLocaleString('en')),
  progress: (s) => [Math.min(get(s), target), target],
  reward: rewards[i],
}));

export const ACHIEVEMENTS = [
  ...tiers('feed', ['Snack time', 'Generous feeder', 'Master chef'], 'Your fish eat {n} pieces of food',
    stat('fed'), [25, 300, 2000], [{ coins: 30 }, { coins: 150 }, { coins: 500, pearls: 5 }]),
  ...tiers('grow', ['All grown up', 'Proud parent', 'Fish whisperer'], 'Raise {n} fish to adulthood',
    stat('grown'), [1, 10, 40], [{ coins: 40 }, { coins: 200, pearls: 2 }, { coins: 600, pearls: 8 }]),
  ...tiers('collect', ['Beachcomber', 'Treasure hunter', 'Sunken riches'], 'Collect {n} treasures',
    stat('collected'), [20, 250, 1500], [{ coins: 40 }, { coins: 250 }, { coins: 800, pearls: 6 }]),
  ...tiers('breed', ['First love', 'Matchmaker', 'Family tree'], 'Breed fish {n} times',
    stat('bred'), [1, 10, 40], [{ coins: 60, pearls: 1 }, { coins: 250, pearls: 3 }, { coins: 700, pearls: 10 }]),
  ...tiers('species', ['Curious', 'Naturalist', 'Marine biologist', 'Living encyclopedia'], 'Discover {n} species',
    (s) => s.discovered.length, [4, 10, 20, 30], [{ coins: 80 }, { coins: 250, pearls: 3 }, { coins: 900, pearls: 8 }, { coins: 2500, pearls: 25 }]),
  ...tiers('shiny', ['Something sparkly', 'Shiny collector'], 'Hatch {n} rare shiny fish',
    stat('shiny'), [1, 5], [{ pearls: 5 }, { coins: 500, pearls: 12 }]),
  ...tiers('legend', ['Legend of the lagoon', 'Myth maker'], 'Hatch {n} legendary fish',
    stat('legendary'), [1, 4], [{ coins: 500, pearls: 10 }, { coins: 1500, pearls: 25 }]),
  ...tiers('decor', ['Cosy corner', 'Interior designer', 'Underwater palace'], 'Have {n} decorations in your tank',
    (s) => s.decor.length, [5, 12, 25], [{ coins: 50 }, { coins: 300, pearls: 3 }, { coins: 900, pearls: 10 }]),
  ...tiers('crowd', ['Company', 'Busy lagoon', 'Full house'], 'Have {n} fish in your tank at once',
    stat('maxFish'), [3, 10, 20], [{ coins: 40 }, { coins: 300, pearls: 3 }, { coins: 900, pearls: 10 }]),
  ...tiers('earn', ['Pocket money', 'Savings', 'Fortune'], 'Earn {n} coins from selling and treasures',
    stat('earned'), [500, 5000, 40000], [{ pearls: 2 }, { pearls: 5 }, { pearls: 15 }]),
  ...tiers('level', ['Getting started', 'Seasoned keeper', 'Lagoon legend'], 'Reach level {n}',
    (s) => s.player.level, [10, 20, 30], [{ coins: 300 }, { coins: 1000, pearls: 5 }, { coins: 3000, pearls: 30 }]),
  {
    id: 'themes_all', group: 'themes', name: 'Every colour of the sea', desc: `Own all ${THEMES_INFO.length} tank themes`,
    progress: (s) => [ownedThemes(s), THEMES_INFO.length], reward: { coins: 800, pearls: 10 },
  },
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
export const TOTAL_SPECIES = SPECIES.length;

/** Achievement status: 'claimed', 'ready' (reached, reward waiting) or 'open'. */
export function achStatus(state, a) {
  if (state.achievements[a.id]) return 'claimed';
  const [cur, target] = a.progress(state);
  return cur >= target ? 'ready' : 'open';
}

/**
 * Only show the next unclaimed tier of each group (plus claimed ones),
 * so the list stays short and always has a clear next goal.
 */
export function visibleAchievements(state) {
  const seenOpen = new Set();
  return ACHIEVEMENTS.filter((a) => {
    const st = achStatus(state, a);
    if (st === 'claimed') return true;
    if (seenOpen.has(a.group)) return false;
    seenOpen.add(a.group);
    return true;
  });
}

export const readyCount = (state) => ACHIEVEMENTS.filter((a) => achStatus(state, a) === 'ready').length;
