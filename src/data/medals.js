/**
 * Medals: three one-time goals for each big game. Checked when a game ends;
 * check(g, state) sees the finished game. Saved as state.medals = [ids].
 */
export const MEDAL_COINS = 100;            // for each medal
export const MEDAL_SET_PEARLS = 2;         // for all three of one game
const m = (game, n, text, check) => ({ id: `${game}${n}`, game, text, check });
const stars = (st, n) => (st.reefStars || []).filter((x) => x >= n).length;

export const MEDALS = [
  m('reef', 1, 'Rescue 10 patches of reef', (g, st) => stars(st, 1) >= 10),
  m('reef', 2, 'Three stars on 15 levels', (g, st) => stars(st, 3) >= 15),
  m('reef', 3, 'Rescue all 40 patches', (g, st) => stars(st, 1) >= 40),
  m('tower', 1, 'Reach space', (g) => g.best >= 130),
  m('tower', 2, 'Squash 5 crabs in one climb', (g) => g.squashed >= 5),
  m('tower', 3, 'Reach the Galaxy', (g) => g.best >= 300),
  m('shark', 1, 'Reach the safe cave', (g) => !!g.reached),
  m('shark', 2, 'Reach a cave without a bump', (g) => !!g.reached && g.bumps === 0),
  m('shark', 3, 'Reach the deep cave', (g) => !!g.reached && g.route === 'deep'),
  m('rush', 1, 'Beat a boss', (g) => g.bossesBeaten >= 1),
  m('rush', 2, 'Swim 1,500 m', (g) => g.score >= 1500),
  m('rush', 3, 'Beat three bosses in one run', (g) => g.bossesBeaten >= 3),
  m('catch', 1, 'Grow to 150 cm', (g) => g.score >= 150),
  m('catch', 2, 'Eat a giant treat', (g) => !!g.bossDone),
  m('catch', 3, 'Collect four perks in one run', (g) => g.perks?.length >= 4),
  m('race', 1, 'Win a race', (g) => !!g.wonRace),
  m('race', 2, 'Win a cup', (g, st) => (st.gp?.cups || 0) + (st.gp?.cups2 || 0) > 0),
  m('race', 3, 'Gold times on four tracks', (g) => g.goldTimes?.() >= 4),
  m('dive', 1, 'Bring up treasure worth 380', (g) => g.score >= 380),
  m('dive', 2, 'Find 12 relics', (g, st) => (st.abyss?.relics || []).length >= 12),
  m('dive', 3, 'Visit the drowned moon', (g) => !!g.sawMoon),
  m('wreck', 1, 'Open the captain\'s chest', (g) => !!g.plan?.chests.some((c) => c.big && c.done)),
  m('wreck', 2, 'Open every chest in one visit', (g) => g.opened > 0 && g.opened === g.total),
  m('wreck', 3, 'Find the whole diary', (g, st) => (st.wreck?.pages || 0) >= 10),
  m('coral', 1, 'Discover 10 kinds of coral', (g, st) => (st.coral?.known || []).length >= 10),
  m('coral', 2, 'Welcome 8 wild animals', (g, st) => (st.coral?.animals || []).length >= 8),
  m('coral', 3, 'Discover all 20 corals', (g, st) => (st.coral?.known || []).length >= 20),
  m('kelp', 1, 'Bring everyone home', (g) => !!g.won),
  m('kelp', 2, 'Lead four babies at once', (g) => g.longest >= 4),
  m('kelp', 3, 'Clear the deepest forest', (g) => !!g.won && g.level === 12),
  m('grotto', 1, 'Finish 8 levels', (g, st) => (st.grotto?.stars || []).filter((s) => s > 0).length >= 8),
  m('grotto', 2, 'Three stars on 12 levels', (g, st) => (st.grotto?.stars || []).filter((s) => s > 2).length >= 12),
  m('grotto', 3, 'Wake the whole grotto', (g, st) => (st.grotto?.stars || []).filter((s) => s > 0).length >= 20),
  m('frenzy', 1, 'Open on day 5', (g, st) => st.dinerDay >= 5),
  m('frenzy', 2, 'Serve 10 in a row', (g) => g.bestStreak >= 10),
  m('frenzy', 3, 'Open on day 15', (g, st) => st.dinerDay >= 15),
  m('hoops', 1, 'Finish a show programme', (g) => !!g.programmeDone),
  m('hoops', 2, 'Get an encore', (g) => !!g.hadEncore),
  m('hoops', 3, 'Score 2,000 in one show', (g) => g.score >= 2000),
  m('memory', 1, 'Win a duel', (g) => g.duelsWon >= 1),
  m('memory', 2, 'Win all 15 rounds', (g) => g.won >= 15),
  m('memory', 3, 'Fill the trophy shelf', (g, st) => (st.loot || []).length >= 6),
];
export const medalsOf = (game) => MEDALS.filter((x) => x.game === game);
export const normalizeMedals = (v) => (Array.isArray(v) ? MEDALS.map((x) => x.id).filter((id) => v.includes(id)) : []);

/** Medals just earned by a finished game. Pays them and returns { list, coins, pearls }. */
export function awardMedals(state, g) {
  const id = g.constructor.id, have = state.medals ||= [];
  const list = medalsOf(id).filter((x) => !have.includes(x.id) && x.check(g, state));
  if (!list.length) return { list, coins: 0, pearls: 0 };
  have.push(...list.map((x) => x.id));
  const pearls = medalsOf(id).every((x) => have.includes(x.id)) ? MEDAL_SET_PEARLS : 0, coins = list.length * MEDAL_COINS;
  state.player.coins += coins; state.player.pearls += pearls;
  state.stats.earned = (state.stats.earned || 0) + coins;
  return { list, coins, pearls };
}
