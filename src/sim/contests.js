/**
 * Fish contests: Beauty show, Speed race and Trick show. Each has four
 * tiers (Bronze → Champion). Enter an adult fish for a fee; it competes
 * against three rivals and first place wins a prize, a trophy decoration
 * and the next tier. One entry per contest every 30 minutes of real time.
 */
import { ownStats, boostFor } from '../data/stats.js';
import { rand, pick, randInt } from '../core/rng.js';
import { clamp } from '../core/util.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { addFun, addFriendship } from './happiness.js';
import { friendLevel } from '../data/traits.js';

const friendshipLevel = (f) => friendLevel(f.friendship || 0);
import { markSeen } from './dex.js';

export const CONTEST_COOLDOWN_MS = 30 * 60e3;
/** After a tier's trophy is won, winning it again pays less (stops endless farming). */
export const REPEAT_COINS = 0.45;
export const REPEAT_PEARLS_MAX = 3;

/** First prize for `tier` given whether its trophy is already owned. */
export function firstPrize(tier, repeat) {
  if (!repeat) return { coins: tier.prize.coins, pearls: tier.prize.pearls || 0 };
  return { coins: Math.round(tier.prize.coins * REPEAT_COINS), pearls: Math.min(REPEAT_PEARLS_MAX, Math.floor((tier.prize.pearls || 0) / 4)) };
}

const RARITY_PTS = { common: 0, uncommon: 6, rare: 12, legendary: 22, mythic: 32 };

export const CONTESTS = [
  {
    id: 'beauty', name: 'Beauty show', level: 6,
    blurb: 'The judges love big, colourful, shiny and happy fish.',
    score: (f) => {
      const sp = SPECIES_BY_ID[f.speciesId];
      return f.growth * 25 + sp.adultSize * 5 + (f.morph ? 8 : 0) + (f.shiny ? 18 : 0) + RARITY_PTS[sp.rarity] +
        (f.happiness ?? 60) * 0.25 + friendshipLevel(f) * 4;
    },
  },
  {
    id: 'speed', name: 'Speed race', level: 10,
    blurb: 'A dash across the reef. Fast, nimble fish, close friends and trained fish win.',
    score: (f) => {
      const st = ownStats(f);
      for (const id of Object.keys(st)) st[id] = Math.min(100, st[id] + boostFor(f, id)); // stat food counts too
      return st.speed * 0.4 + st.agility * 0.1 + st.stamina * 0.05 + friendshipLevel(f) * 5 + (f.tricks?.length || 0) * 3 + (f.happiness ?? 60) * 0.15 + f.growth * 10;
    },
  },
  {
    id: 'tricks', name: 'Trick show', level: 14,
    blurb: 'Show off learned tricks. Teach more in Splash Show.',
    needsTricks: true,
    score: (f) => (f.tricks?.length || 0) * 12 + friendshipLevel(f) * 5 + (f.happiness ?? 60) * 0.2,
  },
];
export const CONTEST_BY_ID = Object.fromEntries(CONTESTS.map((c) => [c.id, c]));

export const TIERS = [
  { id: 'bronze', name: 'Bronze', fee: { coins: 40 }, target: 35, prize: { coins: 195 }, trophy: 'trophyBronze', color: '#c9834a' },
  { id: 'silver', name: 'Silver', fee: { coins: 120 }, target: 55, prize: { coins: 520, pearls: 3 }, trophy: 'trophySilver', color: '#9aa6b4' },
  { id: 'gold', name: 'Gold', fee: { coins: 300 }, target: 75, prize: { coins: 1170, pearls: 6 }, trophy: 'trophyGold', color: '#e0a800' },
  { id: 'champion', name: 'Champion', fee: { coins: 600, pearls: 2 }, target: 92, prize: { coins: 2340, pearls: 12 }, trophy: 'trophyChampion', color: '#9a52e0' },
];

const RIVAL_NAMES = ['Bubbles', 'Captain Fin', 'Marina', 'Pip', 'Sir Splash', 'Coral', 'Zippy', 'Duchess', 'Noodle', 'Kelpie', 'Pebble', 'Squiggle', 'Blue', 'Twinkle', 'Mango', 'Ripple'];

export function contestRecord(st, id) {
  st.contests ||= {};
  return (st.contests[id] ||= { tier: 0, lastAt: 0, wins: 0, trophies: [] });
}

export function normalizeContests(src) {
  const out = {};
  if (!src || typeof src !== 'object') return out;
  for (const c of CONTESTS) {
    const r = src[c.id];
    if (!r || typeof r !== 'object') continue;
    out[c.id] = {
      tier: clamp(Math.floor(Number(r.tier) || 0), 0, TIERS.length - 1),
      lastAt: Math.max(0, Number(r.lastAt) || 0),
      wins: Math.max(0, Math.floor(Number(r.wins) || 0)),
      trophies: (Array.isArray(r.trophies) ? r.trophies : []).filter((t) => TIERS.some((x) => x.id === t)),
    };
  }
  return out;
}

/** Why `f` can't enter contest `c` right now (or null). */
export function cannotEnter(st, c, f) {
  if (f.growth < 1) return 'Only grown-up fish can enter';
  if (f.illness) return 'Is feeling ill';
  if (f.health < 70) return 'Needs to be healthy';
  if (c.needsTricks && !f.tricks?.length) return 'Knows no tricks yet';
  return null;
}

export function cooldownLeft(st, id, now = Date.now()) {
  const r = st.contests?.[id];
  return r ? Math.max(0, r.lastAt + CONTEST_COOLDOWN_MS - now) : 0;
}

/** Make three rivals for a tier. Higher tiers bring fancier fish. */
export function makeRivals(st, tierIdx) {
  const tier = TIERS[tierIdx];
  const lvl = st.player.level;
  const pool = SPECIES.filter((s) => !s.breedingOnly && s.unlockLevel <= lvl + 10 + tierIdx * 6);
  const rarePool = SPECIES.filter((s) => s.breedingOnly && (tierIdx >= 2 || s.rarity !== 'mythic'));
  const names = [...RIVAL_NAMES];
  return [0, 1, 2].map(() => {
    const sp = tierIdx >= 2 && Math.random() < 0.18 * tierIdx ? pick(rarePool) : pick(pool);
    const name = names.splice(randInt(0, names.length - 1), 1)[0];
    return { name, speciesId: sp.id, morph: randInt(0, 2) * (sp.breedingOnly ? 0 : 1), shiny: Math.random() < 0.05 + tierIdx * 0.05, score: tier.target * rand(0.82, 1.08) };
  });
}

/**
 * Run a contest (pure apart from Math.random): returns the placings.
 * The player's fish performs at 92–108% of its score on the day.
 */
export function runContest(st, c, f, tierIdx, rivals = makeRivals(st, tierIdx)) {
  const base = c.score(f);
  const perf = base * rand(0.92, 1.08);
  const all = [{ you: true, name: f.name, speciesId: f.speciesId, morph: f.morph || 0, shiny: !!f.shiny, genes: f.genes, score: perf }, ...rivals]
    .sort((a, b) => b.score - a.score);
  const place = all.findIndex((x) => x.you) + 1;
  return { base, perf, place, all };
}

export class ContestSystem {
  constructor(game) {
    this.game = game;
    game.contests = this;
  }

  get state() { return this.game.state; }

  unlocked(c) { return this.state.player.level >= c.level; }

  /** Pay, compete and hand out prizes. Returns the result for the show animation. */
  enter(contestId, fish) {
    const game = this.game, st = this.state, c = CONTEST_BY_ID[contestId];
    const rec = contestRecord(st, contestId);
    const tier = TIERS[rec.tier];
    if (!this.unlocked(c) || cooldownLeft(st, contestId) > 0 || cannotEnter(st, c, fish)) return null;
    if (st.player.coins < (tier.fee.coins || 0) || st.player.pearls < (tier.fee.pearls || 0)) return null;
    st.player.coins -= tier.fee.coins || 0;
    st.player.pearls -= tier.fee.pearls || 0;
    rec.lastAt = Date.now();
    const tierIdx = rec.tier;
    const res = runContest(st, c, fish, tierIdx);
    for (const r of res.all) if (!r.you) markSeen(st, r.speciesId);

    const prize = { coins: 0, pearls: 0, trophy: null, nextTier: null };
    if (res.place === 1) {
      const p1 = firstPrize(tier, rec.trophies.includes(tier.id));
      prize.coins = p1.coins;
      prize.pearls = p1.pearls;
      rec.wins++;
      st.stats.wins = (st.stats.wins || 0) + 1;
      if (!rec.trophies.includes(tier.id)) {
        rec.trophies.push(tier.id);
        prize.trophy = tier.trophy;
        st.decorStore[tier.trophy] = (st.decorStore[tier.trophy] || 0) + 1;
      }
      if (rec.tier < TIERS.length - 1) { rec.tier++; prize.nextTier = TIERS[rec.tier].name; }
    } else if (res.place === 2) {
      prize.coins = Math.round(firstPrize(tier, rec.trophies.includes(tier.id)).coins * 0.4);
    } else if (res.place === 3) {
      prize.coins = tier.fee.coins || 0;
    }
    st.player.coins += prize.coins;
    st.stats.earned += prize.coins;
    st.player.pearls += prize.pearls;
    st.stats.contests = (st.stats.contests || 0) + 1;
    // a day out is fun, win or lose
    addFun(fish, 25, game.events);
    addFriendship(fish, res.place === 1 ? 30 : 12, game.events);
    game.xp(res.place === 1 ? 40 + tierIdx * 30 : 15);
    game.events.emit('contest:entered', contestId, res.place, fish);
    game.events.emit('save:request');
    return { contest: c, tier, tierIdx, fish, prize, ...res };
  }
}
