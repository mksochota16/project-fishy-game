/**
 * Save format: one JSON document describing the whole aquarium.
 * Transient things (fish motion, food particles) are never saved.
 *
 * Bump SAVE_VERSION when the shape changes and add a step in migrate.js.
 */
import { normalizeNews } from '../sim/news.js';
import { normalizeStick } from '../data/controls.js';
import { defaultEnv, normalizeEnv, WATERS } from '../data/environment.js';
import { normalizeGenes } from '../sim/genes.js';
import { normalizeMedals } from '../data/medals.js';
import { normalizeDay } from '../data/diner.js';
import { normalizeGp } from '../data/raceTracks.js';
import { normalizeLoot } from '../data/loot.js';
import { normalizeGrotto } from '../data/grotto.js';
import { normalizeKelp } from '../data/kelp.js';
import { normalizeCoral } from '../data/coral.js';
import { normalizeWreck } from '../data/wreck.js';
import { normalizePond } from '../data/pond.js';
import { normalizeAbyss } from '../data/abyss.js';
import { normalizeReef } from '../data/reefLevels.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { DECOR_ART } from '../render/decorArt.js';
import { createFish, newId } from '../sim/fish.js';
import { clamp } from '../core/util.js';
import { TREASURES } from '../data/economy.js';
import { HELPER_BY_ID } from '../data/helpers.js';
import { rebuildDex } from '../sim/dex.js';
import { normalizeDaily } from '../sim/daily.js';
import { normalizeContests } from '../sim/contests.js';
import { normalizeMissions } from '../minigames/runner.js';
import { THEME_BY_ID, PREMIUM_BY_ID, STAT_FOOD_BY_ID, BOOST_MIN } from '../data/upgrades.js';
import { SAND_Y } from '../render/background.js';
import { PERSONALITIES, LIKE_FOODS } from '../data/traits.js';
import { defaultTankName } from '../sim/tanks.js';
import { GRACE_LONG } from '../sim/company.js';
import { normalizeOrders } from '../sim/orders.js';
import { normalizeTrips } from '../sim/bellaTrips.js';
import { normalizeHall, checkHall } from '../sim/hall.js';
import { normalizeFamily, normalizeRecords, syncFamily } from '../sim/family.js';

export const SAVE_FORMAT = 'fishy-lagoon-save';
export const SAVE_VERSION = 3;

const FISH_FIELDS = ['id', 'speciesId', 'name', 'sex', 'morph', 'shiny', 'growth', 'ageSec', 'hunger', 'health',
  'appetite', 'wobble', 'wobbleTarget', 'wobbleTimer', 'warnedHungry', 'warnedStarving',
  'nextTreasureAt', 'breedReadyAt', 'parents', 'boostUntil', 'loveUntil', 'growUntil', 'statBoost',
  'personality', 'likes', 'happiness', 'fun', 'friendship', 'illness', 'tricks', 'starred', 'treats', 'bests', 'plays', 'origin', 'genes', 'kin', 'grace', 'gen'];

/** A brand-new aquarium: one baby fish, a nearly empty tank, some coins. */
export function newGameState(now = Date.now()) {
  const starter = createFish('sunny_dotfish', { growth: 0.05, hunger: 25 });
  return {
    createdAt: now,
    savedAt: now,
    playSeconds: 0,
    player: { coins: 150, pearls: 5, xp: 0, level: 1 },
    fish: [starter],
    decor: [
      { id: newId(), type: 'grassTuft', x: 0.22, d: 0.4, seed: 8, flip: false },
      { id: newId(), type: 'seaweedGreen', x: 0.78, d: 0.15, seed: 14, flip: false },
    ],
    eggs: [],
    treasures: [],
    theme: 'lagoon',
    env: defaultEnv(),
    dwell: {},
    inventory: {},
    discovered: ['sunny_dotfish'],
    cleanliness: 100,
    tanks: [{ id: 't1', name: 'Tank 1' }],
    activeTank: 0,
    curiousUntil: 0,
    upgrades: { fishCap: 0, decorCap: 0, autoFeeder: false },
    themesOwned: ['lagoon'],
    decorStore: {},
    foods: {},
    achievements: {},
    stats: { fed: 0, bought: 0, bred: 0, collected: 0, sold: 0, earned: 0, grown: 0, hatched: 0, shiny: 0, legendary: 0, maxFish: 1, games: 0, cleaned: 0, petted: 0, tricks: 0, crabbed: 0, matched: 0, treated: 0, mythic: 0, contests: 0, wins: 0, tasks: 0, visitors: 0, hybrid: 0, caught: 0, races: 0, raceWins: 0, snaps: 0, reefs: 0, trips: 0, toys: 0, leaps: 0, eaten: 0, orders: 0 },
    games: {},
    helpers: {},
    medicine: 0,
    dex: {},
    dexRewards: { claimed: [], badges: [] },
    seen: [],
    daily: null,
    album: {},
    quests: { done: [], claimed: [], have: {}, sheet: false },
    missions: null,
    reefStars: null,
    abyss: null,
    pond: null,
    wreck: null,
    news: [],
    newsId: 0,
    coral: null,
    kelp: null,
    grotto: null,
    loot: [],
    gp: null,
    dinerDay: 1,
    medals: [],
    contests: {},
    family: {},
    records: {},
    hall: { s: {}, big: 0 },
    bellaTrips: { day: '', parcel: null, items: [], dry: 0 },
    orders: null,
    colorPotion: 0,
    spaAt: 0,
    shinies: [],
    flags: { needs33: 1, helpers42: 1 },
    settings: { sound: true, music: true, autoFeed: true, alwaysDay: false, vibrate: true, stick: normalizeStick() },
    meta: { lastExportAt: null, backupNagAt: 0, installNagAt: 0 },
  };
}

function stripFish(f) {
  const o = {};
  for (const k of FISH_FIELDS) o[k] = f[k];
  return o;
}

/** Strip transient fields and wrap state for storage. */
export function serialize(state, now = Date.now()) {
  const data = {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    ...state,
    savedAt: now,
    fish: state.fish.map(stripFish),
    tanks: (state.tanks || []).map((t) => (Array.isArray(t.fish) ? { ...t, fish: t.fish.map(stripFish) } : { id: t.id, name: t.name })),
  };
  data.checksum = checksum(data);
  return data;
}

/** FNV-1a hash over the save without its checksum field: detects truncation/damage. */
export function checksum(data) {
  const { checksum: _omit, ...rest } = data;
  const str = JSON.stringify(rest);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Keep only { key: positive integer } entries whose key passes `ok`. */
function countMap(obj, ok) {
  if (!obj || typeof obj !== 'object') return {};
  return Object.fromEntries(Object.entries(obj)
    .filter(([k, v]) => ok(k) && Number.isFinite(v) && v > 0)
    .map(([k, v]) => [k, Math.min(9999, Math.floor(v))]));
}

const num = (v, def, lo = -Infinity, hi = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def);

/**
 * Validate and repair an (already migrated) save object into a usable state.
 * Throws on anything that isn't recognisably a Fishy Lagoon save.
 * Returns { state, warnings }.
 */
/** The parents' names, kept even after a parent has left the lagoon. */
const normalizeKin = (v) => (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'string') ? v.map((n) => n.slice(0, 16)) : null);

function normalizeDex(src) {
  const out = {};
  if (!src || typeof src !== 'object') return out;
  for (const [id, e] of Object.entries(src)) {
    if (!SPECIES_BY_ID[id] || !e || typeof e !== 'object') continue;
    out[id] = {
      first: num(e.first, 0, 0),
      owned: Math.floor(num(e.owned, 0, 0, 1e6)),
      bred: Math.floor(num(e.bred, 0, 0, 1e6)),
      big: num(e.big, 0, 0, 999),
      v: (Array.isArray(e.v) ? e.v : []).filter((k) => /^[012]s?$/.test(k)),
      hint: Math.floor(num(e.hint, 0, 0, 3)),
    };
  }
  return out;
}

/** Helpers bought in the shop; an old auto-feeder upgrade becomes the feeder helper. */
function normalizeHelpers(data) {
  const out = {};
  const src = data.helpers && typeof data.helpers === 'object' ? data.helpers : {};
  for (const [id, r] of Object.entries(src)) {
    const h = HELPER_BY_ID[id];
    if (!h || !r || typeof r !== 'object') continue;
    const tier = Math.floor(num(r.tier, 0, 0, h.tiers.length));
    if (!tier) continue;
    const opts = {};
    for (const o of h.options || []) if (r.opts && typeof r.opts[o.id] === 'boolean') opts[o.id] = r.opts[o.id];
    out[id] = { tier, on: r.on !== false, opts };
    if (h.more) out[id].count = Math.floor(num(r.count, 1, 1, 1 + h.more.length));
  }
  if (data.upgrades?.autoFeeder && !out.feeder) out.feeder = { tier: 1, on: data.settings?.autoFeed !== false, opts: {} };
  return out;
}

/**
 * Validate one tank's contents (the on-screen tank on the save root, or a
 * stored tank record). Unknown species and decorations are dropped.
 */
function normalizeTank(data, warnings) {
  const fish = [];
  for (const f of Array.isArray(data.fish) ? data.fish : []) {
    if (!f || !SPECIES_BY_ID[f.speciesId]) { warnings.push('Skipped a fish of an unknown species.'); continue; }
    const d = createFish(f.speciesId);
    fish.push({
      ...d,
      id: typeof f.id === 'string' ? f.id : d.id,
      name: typeof f.name === 'string' && f.name.trim() ? f.name.slice(0, 16) : d.name,
      sex: f.sex === 'm' || f.sex === 'f' ? f.sex : d.sex,
      morph: Math.floor(num(f.morph, 0, 0, 2)),
      shiny: !!f.shiny,
      growth: num(f.growth, 0, 0, 1),
      ageSec: num(f.ageSec, 0, 0),
      hunger: num(f.hunger, 20, 0, 100),
      health: num(f.health, 100, 0, 100),
      appetite: num(f.appetite, d.appetite, 0.8, 1.2),
      wobble: num(f.wobble, 1, 0.9, 1.1),
      wobbleTarget: num(f.wobbleTarget, 1, 0.9, 1.1),
      wobbleTimer: num(f.wobbleTimer, d.wobbleTimer, 0),
      warnedHungry: !!f.warnedHungry,
      warnedStarving: !!f.warnedStarving,
      nextTreasureAt: num(f.nextTreasureAt, 0, 0),
      breedReadyAt: num(f.breedReadyAt, 0, 0),
      parents: Array.isArray(f.parents) ? f.parents.slice(0, 2) : null,
      genes: normalizeGenes(f.genes, f.speciesId, typeof f.id === 'string' ? f.id : d.id),
      kin: normalizeKin(f.kin),
      gen: Math.floor(num(f.gen, f.kin ? 1 : 0, 0, 9999)),
      boostUntil: num(f.boostUntil, 0, 0),
      loveUntil: num(f.loveUntil, 0, 0),
      growUntil: num(f.growUntil, 0, 0),
      statBoost: STAT_FOOD_BY_ID[f.statBoost?.id] ? { id: f.statBoost.id, until: num(f.statBoost.until, 0, 0, Date.now() + BOOST_MIN * 60e3) } : null,
      grace: num(f.grace, 0, 0, GRACE_LONG),
      personality: PERSONALITIES[f.personality] ? f.personality : d.personality,
      likes: Array.isArray(f.likes)
        ? f.likes.filter((l) => l && ((l.kind === 'decor' && DECOR_ART[l.id]) || (l.kind === 'food' && LIKE_FOODS.includes(l.id)))).slice(0, 2)
        : d.likes,
      happiness: num(f.happiness, 60, 0, 100),
      fun: num(f.fun, 50, 0, 100),
      friendship: num(f.friendship, 0, 0, 5000),
      illness: f.illness && ['finrot', 'spots', 'hiccups'].includes(f.illness.id) ? { id: f.illness.id, since: num(f.illness.since, 0, 0) } : null,
      tricks: Array.isArray(f.tricks) ? f.tricks.filter((t) => typeof t === 'string').slice(0, 8) : [],
      starred: !!f.starred,
      origin: f.origin === 'caught' ? 'caught' : undefined,
      treats: Math.floor(num(f.treats, 0, 0, 999)),
      plays: Math.floor(num(f.plays, 0, 0, 1e6)),
      bests: Object.fromEntries(Object.entries(f.bests && typeof f.bests === 'object' ? f.bests : {})
        .filter(([k]) => /^[a-z]{2,12}$/.test(k)).map(([k, v]) => [k, Math.floor(num(v, 0, 0, 1e6))])),
    });
  }
  // a dead (health 0) fish should not be restored
  const alive = fish.filter((f) => f.health > 0);

  const decor = (Array.isArray(data.decor) ? data.decor : [])
    .filter((d) => d && DECOR_ART[d.type])
    .map((d) => ({
      id: typeof d.id === 'string' ? d.id : newId(),
      type: d.type,
      x: num(d.x, 0.5, 0, 1),
      d: num(d.d, 0.5, 0, 1),
      seed: num(d.seed, 1),
      flip: !!d.flip,
    }));
  const eggs = (Array.isArray(data.eggs) ? data.eggs : [])
      .filter((e) => e && SPECIES_BY_ID[e.speciesId] && SPECIES_BY_ID[e.parentSpecies])
      .slice(0, 40)
      .map((e) => ({
        id: typeof e.id === 'string' ? e.id : newId(),
        speciesId: e.speciesId,
        morph: Math.floor(num(e.morph, 0, 0, 2)),
        shiny: !!e.shiny,
        special: !!e.special,
        parentSpecies: e.parentSpecies,
        parents: Array.isArray(e.parents) ? e.parents.slice(0, 2) : [],
        genes: normalizeGenes(e.genes, e.speciesId, typeof e.id === 'string' ? e.id : 'egg'),
        kin: normalizeKin(e.kin),
        gen: Math.floor(num(e.gen, 1, 0, 9999)),
        xf: num(e.xf, 0.5, 0, 1),
        y: num(e.y, SAND_Y + 20, SAND_Y, 900),
        progress: num(e.progress, 0, 0, 1),
        hatchMin: num(e.hatchMin, SPECIES_BY_ID[e.speciesId].hatchMin, 1, 600),
      }));
  const treasures = (Array.isArray(data.treasures) ? data.treasures : [])
      .filter((t) => t && TREASURES[t.kind])
      .slice(0, 120)
      .map((t) => ({
        id: typeof t.id === 'string' ? t.id : newId(),
        kind: t.kind,
        value: Math.max(1, Math.floor(num(t.value, 1, 1, 100000))),
        fishId: typeof t.fishId === 'string' ? t.fishId : null,
        xf: num(t.xf, 0.5, 0, 1),
        y: num(t.y, SAND_Y + 20, -50, 900),
        restY: num(t.restY, SAND_Y + 20, SAND_Y, 900),
        landed: !!t.landed,
      }));
  return {
    fish: alive, decor, eggs, treasures,
    theme: THEME_BY_ID[data.theme] ? data.theme : 'lagoon',
    cleanliness: num(data.cleanliness, 100, 0, 100),
    env: normalizeEnv(data.env),
    dwell: normalizeDwell(data.dwell),
    helpers: normalizeHelpers(data),
    upgrades: {
      fishCap: Math.floor(num(data.upgrades?.fishCap, 0, 0, 20)),
      decorCap: Math.floor(num(data.upgrades?.decorCap, 0, 0, 20)),
    },
  };
}

/** Seconds of each kind of special water in a tank (sim/waterLife.js). */
const normalizeDwell = (src) => Object.fromEntries(WATERS.map((w) => [w.id, Math.floor(num(src?.[w.id], 0, 0, 1200))]).filter(([, s]) => s > 0));

/** Every fish in a normalized state, all tanks. */
const allFishOf = (state) => [...state.fish, ...state.tanks.flatMap((t) => t.fish || [])];

/**
 * Stored tanks: the record at activeTank only names the tank on screen; the
 * others are full tanks. A broken list falls back to a single tank.
 */
function normalizeTanks(data, state, warnings) {
  const list = Array.isArray(data.tanks) ? data.tanks.filter((t) => t && typeof t === 'object') : [];
  let active = Math.floor(num(data.activeTank, 0, 0));
  if (!list.length) { state.tanks = [{ id: 't1', name: defaultTankName(0) }]; state.activeTank = 0; return; }
  if (active >= list.length) { active = 0; warnings.push('The tank on screen was reset to tank 1.'); }
  const ids = new Set();
  state.tanks = list.map((t, i) => {
    let id = typeof t.id === 'string' && /^[a-z0-9]{1,8}$/.test(t.id) && !ids.has(t.id) ? t.id : `t${i + 1}`;
    while (ids.has(id)) id += 'x';
    ids.add(id);
    const name = typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 14) : defaultTankName(i);
    if (i === active) return { id, name };
    const n = normalizeTank(t, warnings);
    return { id, name, ...n, leftAt: num(t.leftAt, Date.now(), 0) };
  });
  state.activeTank = active;
}

/** Photo album: moment id -> { at, sp } (species of the fish in the photo). */
function normalizeAlbum(src) {
  const out = {};
  if (!src || typeof src !== 'object') return out;
  for (const [k, v] of Object.entries(src)) {
    if (!/^[a-z]{2,16}$/.test(k) || !v || typeof v !== 'object') continue;
    out[k] = { at: num(v.at, 0, 0), sp: SPECIES_BY_ID[v.sp] ? v.sp : null };
  }
  return out;
}

/** Starter quests: progress counts, finished ids, claimed ids. */
function normalizeQuests(src) {
  const ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && /^[a-z]{2,16}$/.test(x)) : []);
  const have = {};
  if (src?.have && typeof src.have === 'object') {
    for (const [k, v] of Object.entries(src.have)) if (/^[a-z]{2,16}$/.test(k)) have[k] = Math.floor(num(v, 0, 0, 1e6));
  }
  return { done: ids(src?.done), claimed: ids(src?.claimed), have, sheet: !!src?.sheet };
}

export function normalize(data) {
  if (!data || typeof data !== 'object') throw new Error('This file is not a Fishy Lagoon save.');
  if (data.format !== SAVE_FORMAT) throw new Error('This file is not a Fishy Lagoon save.');
  if (!Array.isArray(data.fish)) throw new Error('The save is missing its fish list.');
  const warnings = [];
  const base = newGameState();

  const live = normalizeTank(data, warnings);
  if (data.theme && !THEME_BY_ID[data.theme]) warnings.push('Unknown tank theme was reset.');

  const player = data.player || {};
  const news = normalizeNews(data.news);
  const state = {
    createdAt: num(data.createdAt, Date.now(), 0),
    savedAt: num(data.savedAt, Date.now(), 0),
    playSeconds: num(data.playSeconds, 0, 0),
    player: {
      coins: Math.floor(num(player.coins, base.player.coins, 0)),
      pearls: Math.floor(num(player.pearls, base.player.pearls, 0)),
      xp: Math.floor(num(player.xp, 0, 0)),
      level: Math.floor(num(player.level, 1, 1, 99)),
    },
    fish: live.fish,
    decor: live.decor,
    eggs: live.eggs,
    treasures: live.treasures,
    theme: live.theme,
    cleanliness: live.cleanliness,
    env: live.env,
    dwell: live.dwell,
    activeTank: 0,
    tanks: [],
    games: Object.fromEntries(Object.entries(data.games && typeof data.games === 'object' ? data.games : {})
      .filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && v && typeof v === 'object')
      .map(([k, v]) => [k, { best: Math.floor(num(v.best, 0, 0, 1e6)), plays: Math.floor(num(v.plays, 0, 0, 1e7)), lastAt: num(v.lastAt, 0, 0), pearlDay: typeof v.pearlDay === 'string' ? v.pearlDay.slice(0, 10) : '', stars: Math.floor(num(v.stars, 0, 0, 3)) }])),
    curiousUntil: num(data.curiousUntil, 0, 0),
    upgrades: {
      fishCap: live.upgrades.fishCap,
      decorCap: live.upgrades.decorCap,
      autoFeeder: !!data.upgrades?.autoFeeder,
    },
    helpers: live.helpers,
    medicine: Math.floor(num(data.medicine, 0, 0, 999)),
    dex: normalizeDex(data.dex),
    dexRewards: {
      claimed: (Array.isArray(data.dexRewards?.claimed) ? data.dexRewards.claimed : []).filter((p) => [25, 50, 75, 100].includes(p)),
      badges: (Array.isArray(data.dexRewards?.badges) ? data.dexRewards.badges : []).filter((id) => SPECIES_BY_ID[id]),
    },
    seen: (Array.isArray(data.seen) ? data.seen : []).filter((id) => SPECIES_BY_ID[id]),
    daily: normalizeDaily(data.daily),
    album: normalizeAlbum(data.album),
    quests: normalizeQuests(data.quests),
    missions: normalizeMissions(data.missions),
    reefStars: normalizeReef(data.reefStars),
    abyss: normalizeAbyss(data.abyss),
    pond: normalizePond(data.pond),
    wreck: normalizeWreck(data.wreck),
    news,
    newsId: news.length,
    coral: normalizeCoral(data.coral),
    kelp: normalizeKelp(data.kelp),
    grotto: normalizeGrotto(data.grotto),
    loot: normalizeLoot(data.loot),
    gp: normalizeGp(data.gp),
    dinerDay: normalizeDay(data.dinerDay),
    medals: normalizeMedals(data.medals),
    contests: normalizeContests(data.contests),
    family: normalizeFamily(data.family),
    orders: normalizeOrders(data.orders),
    records: normalizeRecords(data.records),
    hall: normalizeHall(data.hall),
    bellaTrips: normalizeTrips(data.bellaTrips),
    colorPotion: Math.floor(num(data.colorPotion, 0, 0, 99)),
    spaAt: num(data.spaAt, 0, 0),
    themesOwned: Array.from(new Set(['lagoon', ...(Array.isArray(data.themesOwned) ? data.themesOwned : [])]))
      .filter((id) => THEME_BY_ID[id]),
    decorStore: countMap(data.decorStore, (k) => !!DECOR_ART[k]),
    foods: countMap(data.foods, (k) => !!(PREMIUM_BY_ID[k] || STAT_FOOD_BY_ID[k])),
    achievements: data.achievements && typeof data.achievements === 'object' ? data.achievements : {},
    inventory: Object.fromEntries(Object.entries(data.inventory && typeof data.inventory === 'object' ? data.inventory : {})
      .filter(([k, v]) => TREASURES[k]?.item && Number.isFinite(v) && v > 0)
      .map(([k, v]) => [k, Math.floor(v)])),
    discovered: Array.isArray(data.discovered) ? data.discovered.filter((id) => SPECIES_BY_ID[id]) : [],
    stats: Object.fromEntries(Object.keys(base.stats).map((k) => [k, Math.floor(num(data.stats?.[k], base.stats[k], 0))])),
    shinies: Array.isArray(data.shinies) ? data.shinies.filter((id) => SPECIES_BY_ID[id]) : [],
    flags: data.flags && typeof data.flags === 'object' ? { ...data.flags } : {},
    settings: { ...base.settings, ...(data.settings || {}), vibrate: data.settings?.vibrate !== false, stick: normalizeStick(data.settings?.stick) },
    meta: { ...base.meta, ...(data.meta || {}) },
  };
  normalizeTanks(data, state, warnings);
  if (!state.flags.needs33) {
    // eight older species got strict needs in v33: whoever is already owned gets extra time, once
    state.flags.needs33 = 1;
    const old = allFishOf(state).filter((f) => SPECIES_BY_ID[f.speciesId].needs && !SPECIES_BY_ID[f.speciesId].picky);
    for (const f of old) f.grace = GRACE_LONG;
    if (old.length) state.flags.needsNews = true;
  }
  if (!state.flags.helpers42) {
    // before v42 helpers worked in every tank: they stay in the one on screen
    state.flags.helpers42 = 1;
    if (state.tanks.length > 1 && Object.keys(state.helpers).length) state.flags.helpersNews = true;
  }
  for (const f of allFishOf(state)) if (!state.discovered.includes(f.speciesId)) state.discovered.push(f.speciesId);
  checkHall(state); // perfect fish from before the Hall of fame, in any tank
  syncFamily(state);
  rebuildDex(state); // fills in records for saves from before the Fishdex
  return { state, warnings };
}

/** Short human summary used in import previews and backup lists. */
export function summarize(data) {
  return {
    level: data.player?.level ?? 1,
    coins: data.player?.coins ?? 0,
    pearls: data.player?.pearls ?? 0,
    fishCount: (Array.isArray(data.fish) ? data.fish.length : 0)
      + (Array.isArray(data.tanks) ? data.tanks.reduce((s, t) => s + (Array.isArray(t?.fish) ? t.fish.length : 0), 0) : 0),
    savedAt: data.savedAt ?? 0,
  };
}
