/**
 * Achievements: long-term goals with coin/pearl rewards, claimed from the
 * Goals panel. `progress(state)` returns [current, target].
 */
import { SPECIES } from './species.js';
import { THEMES_INFO } from './upgrades.js';
import { HELPERS } from './helpers.js';
import { friendLevel } from './traits.js';
import { allFish, allHelpers } from '../sim/tanks.js';

const ownedThemes = (s) => s.themesOwned.length;
const stat = (k) => (s) => s.stats[k] || 0;
const best = (id) => (s) => s.games?.[id]?.best || 0;
/** Minigames in the Play panel (kept in step with game.js; a test checks it). */
export const GAME_COUNT = 13;
/** Trips (Play → Trips) don't count toward "every minigame". */
export const TRIP_IDS = ['fishing', 'wreck', 'coral', 'kelp', 'grotto'];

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
  ...tiers('species', ['Curious', 'Naturalist', 'Marine biologist', 'Living encyclopedia', 'Keeper of every fin'], 'Discover {n} species',
    (s) => s.discovered.length, [4, 10, 20, 35, 50], [{ coins: 80 }, { coins: 250, pearls: 3 }, { coins: 900, pearls: 8 }, { coins: 2500, pearls: 25 }, { coins: 8000, pearls: 60 }]),
  ...tiers('shiny', ['Something sparkly', 'Shiny collector'], 'Hatch {n} rare shiny fish',
    stat('shiny'), [1, 5], [{ pearls: 5 }, { coins: 500, pearls: 12 }]),
  ...tiers('legend', ['Legend of the lagoon', 'Myth maker'], 'Hatch {n} legendary fish',
    stat('legendary'), [1, 4], [{ coins: 500, pearls: 10 }, { coins: 1500, pearls: 25 }]),
  ...tiers('decor', ['Cosy corner', 'Interior designer', 'Underwater palace'], 'Have {n} decorations in your tank',
    (s) => s.decor.length, [5, 12, 25], [{ coins: 50 }, { coins: 300, pearls: 3 }, { coins: 900, pearls: 10 }]),
  ...tiers('crowd', ['Company', 'Busy lagoon', 'Full house'], 'Have {n} fish in your tank at once',
    stat('maxFish'), [3, 10, 20, 35], [{ coins: 40 }, { coins: 300, pearls: 3 }, { coins: 900, pearls: 10 }, { coins: 2500, pearls: 20 }]),
  ...tiers('earn', ['Pocket money', 'Savings', 'Fortune'], 'Earn {n} coins from selling and treasures',
    stat('earned'), [500, 5000, 40000], [{ pearls: 2 }, { pearls: 5 }, { pearls: 15 }]),
  ...tiers('level', ['Getting started', 'Seasoned keeper', 'Lagoon legend'], 'Reach level {n}',
    (s) => s.player.level, [10, 20, 30, 40, 50], [{ coins: 300 }, { coins: 1000, pearls: 5 }, { coins: 3000, pearls: 20 }, { coins: 5000, pearls: 30 }, { coins: 10000, pearls: 60 }]),
  ...tiers('mythic', ['Myth come true', 'Mythic menagerie'], 'Hatch {n} mythic fish',
    stat('mythic'), [1, 4], [{ coins: 2000, pearls: 25 }, { coins: 6000, pearls: 60 }]),
  ...tiers('hybrid', ['Mix and match', 'Hybrid hobbyist'], 'Hatch {n} hybrid fish',
    stat('hybrid'), [1, 4], [{ coins: 600, pearls: 8 }, { coins: 2000, pearls: 20 }]),
  ...tiers('games', ['Playtime', 'Game night', 'Arcade champion'], 'Play {n} games with your fish',
    stat('games'), [5, 50, 250], [{ coins: 60 }, { coins: 400, pearls: 4 }, { coins: 1500, pearls: 15 }]),
  ...tiers('tricks', ['Clever fish', 'Trick trainer', 'Circus of the sea'], 'Teach your fish {n} tricks',
    stat('tricks'), [1, 10, 30], [{ coins: 80, pearls: 1 }, { coins: 500, pearls: 5 }, { coins: 1500, pearls: 15 }]),
  ...tiers('friends', ['Best friends', 'Beloved by all'], 'Have {n} best-friend fish',
    (s) => allFish(s).filter((f) => friendLevel(f.friendship || 0) >= 5).length, [1, 6], [{ coins: 500, pearls: 5 }, { coins: 2500, pearls: 25 }]),
  ...tiers('contests', ['Showtime', 'Crowd favourite', 'Grand champion'], 'Win {n} contests',
    stat('wins'), [1, 10, 30], [{ coins: 150, pearls: 2 }, { coins: 800, pearls: 8 }, { coins: 3000, pearls: 30 }]),
  ...tiers('orders', ['Happy customer', 'Trusted breeder', 'Talk of the town'], 'Fulfil {n} customer orders',
    stat('orders'), [1, 15, 60], [{ coins: 150, pearls: 1 }, { coins: 900, pearls: 8 }, { coins: 3000, pearls: 25 }]),
  ...tiers('gifts', ['A true friend', 'Everyone\'s favourite'], 'Get a present from {n} regulars',
    (s) => s.orders?.gifts?.length || 0, [1, 8], [{ coins: 500, pearls: 5 }, { coins: 5000, pearls: 40 }]),
  ...tiers('trophies', ['Trophy shelf', 'Hall of fame'], 'Win {n} different contest trophies',
    (s) => Object.values(s.contests || {}).reduce((n, r) => n + (r.trophies?.length || 0), 0), [4, 12], [{ coins: 800, pearls: 8 }, { coins: 5000, pearls: 50 }]),
  ...tiers('helpers', ['A little help', 'Busy workshop', 'Fully automated'], 'Own {n} different helpers',
    (s) => allHelpers(s).size, [1, 5, HELPERS.length], [{ coins: 80 }, { coins: 600, pearls: 5 }, { coins: 3000, pearls: 30 }]),
  ...tiers('medic', ['Fish doctor', 'Head of the hospital'], 'Treat {n} sick fish',
    stat('treated'), [1, 10], [{ coins: 60 }, { coins: 500, pearls: 5 }]),
  ...tiers('daily', ['Daily routine', 'Dedicated keeper', 'Lagoon regular'], 'Finish {n} daily tasks',
    stat('tasks'), [10, 60, 300], [{ coins: 200, pearls: 2 }, { coins: 900, pearls: 10 }, { coins: 3000, pearls: 30 }]),
  ...tiers('visitors', ['Welcoming host', 'Popular spot'], 'Meet {n} visitors',
    stat('visitors'), [5, 40], [{ coins: 150, pearls: 2 }, { coins: 1000, pearls: 10 }]),
  ...tiers('shark', ['Shark dodger', 'Untouchable'], 'Score {n} in Shark escape',
    best('shark'), [300, 650], [{ coins: 200, pearls: 2 }, { coins: 800, pearls: 8 }]),
  ...tiers('tower', ['Up we go', 'Sky high'], 'Climb {n} m in Swim tower',
    best('tower'), [60, 130], [{ coins: 200, pearls: 2 }, { coins: 800, pearls: 8 }]),
  ...tiers('dive', ['Pearl diver', 'Deep diver'], 'Bank {n} worth of treasure in Abyss Expedition',
    best('dive'), [250, 600], [{ coins: 250, pearls: 2 }, { coins: 900, pearls: 8 }]),
  ...tiers('says', ['Good memory', 'Perfect memory'], 'Repeat a sequence of {n} in Fish says',
    best('says'), [6, 10], [{ coins: 150, pearls: 2 }, { coins: 700, pearls: 6 }]),
  ...tiers('buddy', ['Playmates', 'Best buddies'], 'Play {n} games with the same fish',
    (s) => Math.max(0, ...allFish(s).map((f) => f.plays || 0)), [10, 25], [{ coins: 150, pearls: 1 }, { coins: 600, pearls: 5 }]),
  {
    id: 'allstars', group: 'allstars', name: 'Arcade star', desc: 'Get 3 stars in every minigame',
    progress: (s) => [Object.entries(s.games || {}).filter(([id, g]) => g.stars >= 3 && !TRIP_IDS.includes(id) && id !== 'glass' /* gone since v42 */).length, GAME_COUNT], reward: { coins: 2000, pearls: 20 },
  },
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
