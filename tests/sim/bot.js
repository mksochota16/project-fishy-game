/**
 * Economy simulator: plays the real game code headless with a simple bot on
 * a simulated clock (Date is replaced in economy-sim.html before this loads).
 *
 * Session model: play `min` minutes a day starting at 18:00, then jump to the
 * next day and run the normal time-away catch-up.
 */
import { GEAR, gearPrice, buyGear } from '../../src/data/abyss.js';
import { tankUsed, tankFishCap } from '../../src/sim/tanks.js';
import { Renderer } from '../../src/render/renderer.js';
import { Particles } from '../../src/render/particles.js';
import { Game } from '../../src/game.js';
import { newGameState } from '../../src/save/schema.js';
import { SPECIES, SPECIES_BY_ID, isDemanding } from '../../src/data/species.js';
import { DECOR_ITEMS } from '../../src/data/decor.js';
import { THEMES_INFO, CAP_UPGRADES } from '../../src/data/upgrades.js';
import { HELPERS } from '../../src/data/helpers.js';
import { ACHIEVEMENTS, achStatus } from '../../src/data/achievements.js';
import { TREASURES, fishSaleValue, MAX_LEVEL, incomePerHour, PEARL_WORTH } from '../../src/data/economy.js';
import { SPONGE_FUN } from '../../src/sim/sponge.js';
import { GAME_PAY } from '../../src/data/economy.js';
import { ALL_GAMES } from '../../src/minigames/index.js';
import { recordPearl } from '../../src/minigames/manager.js';
import { dayKey } from '../../src/sim/daily.js';
import { giveLesson, giveTreat, spaDay, lessonPrice, treatPrice } from '../../src/data/care.js';
import { feed } from '../../src/sim/fish.js';
import { candidates, payFor } from '../../src/sim/orders.js';
import { starValue } from '../../src/data/stars.js';
import * as Hall from '../../src/sim/hall.js';
import { canPair } from '../../src/sim/breeding.js';
import { addFun, addFriendship } from '../../src/sim/happiness.js';
import { CONTESTS, TIERS, contestRecord, cannotEnter, cooldownLeft } from '../../src/sim/contests.js';
import { COMPLETION, completionPct } from '../../src/sim/dex.js';

const SIM = window.__SIM;
const HELPER_ORDER = ['feeder', 'snail', 'crab', 'filter', 'bubbler', 'incubator', 'octopus', 'shrimp', 'starfish', 'lamp', 'nurse', 'timer', 'alarm'];

export function runSim({ min = 40, days = 120, dt = 0.5, log = () => {}, smart = true, hallOn = true } = {}) {
  const hall = hallOn && Hall;
  const canvas = document.createElement('canvas');
  canvas.width = 844; canvas.height = 390;
  const game = new Game({ renderer: new Renderer(canvas), particles: new Particles(), timeScale: 1 });
  game.toasts.show = () => {};
  const st = newGameState();
  game.loadState(st, { fresh: true });
  // the bot answers no dialogs; visitors just come and go

  const R = {
    levels: [{ level: 1, h: 0, day: 0, coins: st.player.coins, pearls: st.player.pearls }],
    buys: [], pearlWait: 0, maxPearlWait: 0, coinWait: 0, maxCoinWait: 0,
    games: 0, contests: 0, wins: 0, sold: 0, care: 0, recordPearls: 0, orders: 0, orderCoins: 0, orderExtra: 0, dreams: 0, statues: 0, hallCoins: 0, hallPearls: 0,
  };
  let play = 0; // play seconds
  let t = 0;
  let lastLevel = 1;
  let nextGameAt = 15 * 60;
  const start = new Date(2027, 0, 4, 18, 0, 0).getTime(); // a Monday evening
  SIM.now = start;

  const buy = (what, ok) => { if (ok) { R.buys.push({ h: +(play / 3600).toFixed(2), day: dayN, what }); log(`buy ${what} day ${dayN}`); } return ok; };
  const afford = (p) => st.player.coins >= (p.coins || 0) && st.player.pearls >= (p.pearls || 0);
  let dayN = 0;

  let reefDays = 0;
  function careTick() {
    for (const f of st.fish) {
      if (f.hunger > 40) {
        let n = 0;
        while (f.hunger > 8 && n++ < 8) { feed(f, 14); st.stats.fed++; game.events.emit('fish:ate', f, { type: 'flakes', nutrition: 14 }); }
      }
    }
    for (const tr of st.treasures.filter((x) => x.landed)) game.treasures.collect(tr, { x: 0, y: 0 });
    const items = Object.values(st.inventory).reduce((a, b) => a + b, 0);
    if (items > 20) for (const k of Object.keys(st.inventory)) game.sellItem(k, st.inventory[k]);
  }

  /** The next thing a player would want, in order. Returns { label, price, level, act } or null. */
  function wants() {
    const lvl = st.player.level;
    const out = [];
    const cap = game.fishCapacity();
    const undiscovered = SPECIES.filter((s) => !s.breedingOnly && !isDemanding(s) && s.unlockLevel <= lvl && !st.discovered.includes(s.id))
      .sort((a, b) => a.price.coins - b.price.coins);
    if (undiscovered.length && st.fish.length < cap) {
      const sp = undiscovered[0];
      out.push({ label: `fish ${sp.id}`, price: sp.price, act: () => game.buyFish(sp.id) });
    }
    const capNext = game.tank.nextCap('fishCap');
    if (capNext && st.fish.length >= cap - 1 && lvl >= capNext.level) out.push({ label: `fishCap ${cap}`, price: capNext, act: () => game.tank.buyCap('fishCap') });
    // tank maxed out: buy the next tank and move in (the old one pauses)
    const tankNext = game.tank.nextTank();
    // (only once every tank it owns is full: there is no limit on tanks any more)
    const allFull = Array.from({ length: tankNext.index }, (_, i) => tankUsed(st, i) >= tankFishCap(st, i) - 1).every(Boolean);
    if (!capNext && allFull) {
      out.push({ label: `tank ${tankNext.index + 1}`, price: tankNext, act: () => game.tank.buyTank() });
    }
    for (const id of HELPER_ORDER) {
      const h = game.helpers.nextTier?.(id);
      if (h && lvl >= h.level) { out.push({ label: `helper ${id}`, price: h.price, act: () => game.helpers.buy(id) }); break; }
    }
    const snail = game.helpers.nextSnail();
    if (snail) out.push({ label: 'another snail', price: snail, rich: 1.5, act: () => game.helpers.addSnail() });
    // upgrade the tank with the priciest unlocked species we can, in pairs
    const best = SPECIES.filter((s) => !s.breedingOnly && !isDemanding(s) && s.unlockLevel <= lvl).sort((a, b) => b.price.coins - a.price.coins)[0];
    const bestCount = st.fish.filter((f) => f.speciesId === best.id).length;
    if (bestCount < 2 && st.fish.length < cap) out.push({ label: `fish ${best.id}`, price: best.price, act: () => game.buyFish(best.id, bestCount ? (st.fish.find((f) => f.speciesId === best.id).sex === 'm' ? 'f' : 'm') : 'm') });
    // gear for Abyss Expedition: a treat for rich players
    if (lvl >= 22) for (const id of Object.keys(GEAR)) { const p = gearPrice(st, id); if (p !== null) { out.push({ label: `gear ${id}`, price: { coins: p }, rich: 2, act: () => buyGear(st, id) }); break; } }
    const theme = THEMES_INFO.find((th) => th.price && lvl >= th.level && !st.themesOwned.includes(th.id));
    if (theme) out.push({ label: `theme ${theme.id}`, price: theme.price, rich: 2, act: () => game.tank.buyTheme(theme.id) });
    const dcap = game.tank.nextCap('decorCap');
    if (dcap && game.tank.decorFull() && lvl >= dcap.level) out.push({ label: 'decorCap', price: dcap, rich: 1.5, act: () => game.tank.buyCap('decorCap') });
    if (!game.tank.decorFull()) {
      const d = DECOR_ITEMS.filter((x) => !x.trophy && lvl >= x.level && !st.decor.some((p) => p.type === x.type)).sort((a, b) => a.level - b.level)[0];
      if (d) out.push({ label: `decor ${d.type}`, price: d.price, rich: 2, act: () => game.tank.buyDecor(d.type) });
    }
    return out;
  }

  function shopTick(dtMin) {
    const list = wants();
    let blockedP = false, blockedC = false, bought = 0;
    for (const w of list) {
      const rich = w.rich || 1;
      const ok = st.player.coins >= (w.price.coins || 0) * rich && st.player.pearls >= (w.price.pearls || 0);
      if (ok) { if (bought < 2 && buy(w.label, !!w.act())) bought++; }
      else if (!w.rich && !blockedP && !blockedC) {
        if (st.player.coins >= (w.price.coins || 0)) blockedP = w.label; else blockedC = w.label;
      }
    }
    // surplus: pamper and train (only when nothing on the list is waiting for coins)
    if (!blockedC && st.player.coins > 6000) {
      if (spaDay(game)) R.care++;
      for (const f of st.fish) {
        if (st.player.coins < 5000) break;
        if (st.player.coins > lessonPrice(f) * 4 && giveLesson(game, f)) R.care++;
        else if (st.player.coins > treatPrice(f) * 6 && giveTreat(game, f)) R.care++;
      }
    }
    if (blockedP) {
      R.pearlWait += dtMin;
      if (R.pearlWait > R.maxPearlWait) { R.maxPearlWait = R.pearlWait; R.pearlWaitFor = `${blockedP} at level ${st.player.level}`; }
    } else R.pearlWait = 0;
    if (blockedC && !bought) {
      R.coinWait += dtMin;
      if (R.coinWait > R.maxCoinWait) { R.maxCoinWait = R.coinWait; R.coinWaitFor = `${blockedC} at level ${st.player.level}`; }
    } else R.coinWait = 0;
  }

  /** Not the last male or female of its kind (the game warns players about that). */
  const spare = (f) => st.fish.filter((o) => o.speciesId === f.speciesId && o.sex === f.sex).length > 1;

  const starsOf = (f) => starValue(f)?.pct ?? 0;
  function socialTick() {
    const cap = game.fishCapacity();
    // a courtship should never last for long
    R.courting = game.breeding.courtships?.length ? (R.courting || 0) + 1 : 0;
    if (R.courting > (R.maxCourting || 0)) { R.maxCourting = R.courting; R.courtingWhy = JSON.stringify(game.breeding.courtships.map((c) => ({ ...c, a: undefined, b: undefined }))).slice(0, 300); }
    // breed one ready couple at a time if there's room for babies
    if (st.fish.length + st.eggs.length < cap - 2 && !game.breeding.courtships?.length) {
      if (smart) { // a player after perfect fish: the best couple of all that are ready
        let best = null;
        for (const a of st.fish) for (const b of st.fish) if (a.sex === 'm' && !canPair(a, b)) { const v = starsOf(a) + starsOf(b); if (!best || v > best.v) best = { a, b, v }; }
        if (best) game.breeding.beginCourtship(best.a, best.b);
      } else outer: for (const a of st.fish) for (const b of st.fish) {
        if (a.sex === 'm' && !canPair(a, b)) { game.breeding.beginCourtship(a, b); break outer; }
      }
    }
    // customers: hand over a fitting fish, but keep a pair of each species
    for (const o of [...(st.orders?.list || []), st.orders?.dream]) {
      if (!o) continue;
      const f = candidates(st, o).fits.find((x) => st.fish.includes(x) && spare(x));
      if (!f) continue;
      const pay = payFor(o, f), plain = fishSaleValue(f);
      if (game.orders.deliver(o.id, f)) { R.orders++; R.orderCoins += pay.coins; R.orderExtra += pay.coins - plain.coins; if (o.dream) R.dreams++; }
    }
    if (st.orders?.list.length && !game.orders.swapLeft()) { const o = st.orders.list.find((x) => x.want[0].k === 'sp' && !st.fish.some((f) => f.speciesId === x.want[0].v)); if (o) game.orders.swap(o.id); }
    // keep the tank from overflowing: sell the cheapest fish (keep a pair of each species)
    while (st.fish.length > cap) {
      const sorted = [...st.fish].sort((a, b) => (smart ? starsOf(a) - starsOf(b) : 0) || fishSaleValue(a).coins - fishSaleValue(b).coins);
      const f = sorted.find((x) => spare(x) && st.fish.filter((y) => y.speciesId === x.speciesId).length > 2) || sorted[0];
      game.sellFish(f); R.sold++;
    }
    // sell surplus adults of cheap species once we have 3+ of them
    for (const sp of SPECIES) {
      const mine = st.fish.filter((f) => f.speciesId === sp.id && f.growth >= 1 && !sp.breedingOnly);
      if (mine.length > 3 && st.fish.length > cap - 3) { const f = [...mine].reverse().find(spare); if (f) { game.sellFish(f); R.sold++; } }
    }
    if (hall) {
      hall.checkHall(st);
      for (const id of Object.keys(st.hall.s)) { const p = hall.claimStatue(st, id); if (p) { R.statues++; R.hallCoins += p.coins; R.hallPearls += p.pearls; } }
      for (let n = 1; n <= hall.HALL_BIG; n++) { const p = hall.claimBig(st, n); if (p) { R.hallCoins += p.coins; R.hallPearls += p.pearls; } }
    }
    for (const a of ACHIEVEMENTS) if (achStatus(st, a) === 'ready') game.collection.claim(a);
    (st.daily?.tasks || []).forEach((tk, i) => game.daily.claim(i));
    for (const c of COMPLETION) if (completionPct(st) >= c.pct && !st.dexRewards.claimed.includes(c.pct)) game.fishdex.claimCompletion(c);
    for (const c of CONTESTS) {
      if (st.player.level < c.level || cooldownLeft(st, c.id) > 0) continue;
      const tier = TIERS[contestRecord(st, c.id).tier];
      const cands = st.fish.filter((f) => !cannotEnter(st, c, f)).sort((a, b) => c.score(b) - c.score(a));
      if (cands[0] && c.score(cands[0]) >= tier.target * 0.95 && afford(tier.fee)) {
        const res = game.contests.enter(c.id, cands[0]);
        if (res) { R.contests++; if (res.place === 1) R.wins++; }
      }
    }
  }

  function playGame() {
    // a 2-star game (the manager's reward rules); solo games cheer one fish, the rest every fish
    const open = ALL_GAMES.filter((G) => st.player.level >= G.unlockLevel && !G.cannotStart(game));
    if (!open.length) return; // e.g. visiting a new, empty tank
    // green glass: the sponge first
    if (st.cleanliness < 55) { const fun = SPONGE_FUN * (92 - st.cleanliness) / 92; for (const f of st.fish) addFun(f, fun, game.events); st.cleanliness = 100; st.stats.cleaned++; }
    const G = open[R.games % open.length];
    // long adventures pay 3× plus about 60 coins picked up; both sometimes halved as repeats
    const stars = 2, coins = Math.round((G.pay > 1 ? 24 * G.pay + 45 : 24) * GAME_PAY), xp = 14;
    const players = G.solo ? [st.fish[R.games % st.fish.length]] : st.fish;
    for (const f of players) { addFun(f, 12 + 12 * stars, game.events); addFriendship(f, 4 + 6 * stars, game.events); f.plays = (f.plays || 0) + 1; }
    st.player.coins += coins; st.stats.earned += coins; st.stats.games++;
    game.xp(xp);
    // records get rarer the more a game is played
    const rec = game.minigames.record(G.id);
    rec.plays++;
    const isRecord = Math.random() < 2 / (rec.plays + 1);
    const pearl = recordPearl(rec, isRecord, stars, dayKey());
    st.player.pearls += pearl;
    R.recordPearls += pearl;
    game.events.emit('minigame:finished', G.id, { score: 50, stars, coins });
    if (isRecord) game.events.emit('minigame:record', G.id, { score: 50 });
    R.games++;
  }

  for (dayN = 0; dayN < days; dayN++) {
    // coral garden: two visits a day; a full reef takes about a week (measured with the reef's own autopilot)
    if (st.player.level >= 6) { reefDays++; const n = Math.round((100 + 1000 * Math.min(1, reefDays / 7)) * GAME_PAY); st.player.coins += n; st.stats.earned += n; }
    const dayStart = start + dayN * 86400e3;
    if (dayN > 0) { SIM.now = dayStart; game.applyTimeAway(86400e3 - min * 60e3); }
    let s = 0, careT = 0, shopT = 0, tankT = 0;
    while (s < min * 60) {
      s += dt; play += dt; t += dt;
      SIM.now = dayStart + s * 1000;
      game.update(dt, t);
      careT += dt; shopT += dt;
      if (careT >= 3) { careT = 0; careTick(); }
      if (shopT >= 60) { shopT = 0; shopTick(1); socialTick(); }
      if (play >= nextGameAt) { nextGameAt += 15 * 60; playGame(); }
      // visit each tank in turn, ~8 minutes at a time (the others rest)
      tankT += dt;
      const nT = st.tanks?.length || 1;
      if (nT > 1 && tankT >= 8 * 60 && !game.breeding.courtships?.length) {
        tankT = 0;
        log(`switch to ${(st.activeTank + 1) % nT} day ${dayN} lvl ${st.player.level}`);
        game.switchTank((st.activeTank + 1) % nT);
        log('switched');
        R.visits = (R.visits || 0) + 1;
      }
      if (st.player.level > lastLevel) {
        lastLevel = st.player.level;
        R.levels.push({ level: lastLevel, h: +(play / 3600).toFixed(2), day: dayN + 1, coins: st.player.coins, pearls: st.player.pearls, fish: st.fish.length, earned: st.stats.earned, tanks: st.tanks?.length || 1 });
        log(`level ${lastLevel} at ${(play / 3600).toFixed(1)} h (day ${dayN + 1})`);
      }
    }
    if (st.player.level >= MAX_LEVEL) break;
  }
  R.final = { h: +(play / 3600).toFixed(1), days: dayN + 1, level: st.player.level, coins: st.player.coins, pearls: st.player.pearls,
    fish: st.fish.length, discovered: st.discovered.length, themes: st.themesOwned.length, helpers: Object.values(st.helpers).filter((h) => h.tier > 0).length,
    decor: st.decor.length, caps: { ...st.upgrades }, tanks: st.tanks?.length || 1, care: R.care, coinsEarned: st.stats.earned, recordPearls: R.recordPearls, orders: R.orders, orderCoins: R.orderCoins, orderExtra: R.orderExtra, dreams: R.dreams, bred: st.stats.bred, maxCourting: R.maxCourting, why: R.courtingWhy };
  return R;
}

/** Per-species income at base rates (one adult, per hour of play, before the happiness bonus). */
export function incomeTable() {
  return SPECIES.filter((s) => !s.breedingOnly).sort((a, b) => a.price.coins - b.price.coins).map((sp) => {
    const kind = sp.treasure.kind;
    const worth = incomePerHour(sp); // pearls counted at PEARL_WORTH coins
    return { id: sp.id, price: sp.price.coins, pearlsPrice: sp.price.pearls || 0, kind: `${kind}${sp.treasure.count > 1 ? ' x' + sp.treasure.count : ''}`, every: sp.treasure.everyMin,
      coinsH: kind === 'pearl' ? '' : Math.round(worth), pearlsH: kind === 'pearl' ? +(worth / PEARL_WORTH).toFixed(2) : '',
      payback: +(sp.price.coins / worth).toFixed(2), growthH: +(sp.growthMin / 60).toFixed(1) };
  });
}
export { TREASURES };
