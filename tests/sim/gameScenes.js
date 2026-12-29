/** What tests/games-gallery.html shows for each game. */
import { RELICS } from '../../src/data/abyss.js';
import { start, step, trials, W } from './gameHarness.js';
import { SharkEscape, PLACES, CAVE_M, PX_PER_M } from '../../src/minigames/sharkEscape.js';
import { CurrentRush } from '../../src/minigames/currentRush.js';
import { SwimTower } from '../../src/minigames/swimTower.js';
import { HoopTraining } from '../../src/minigames/hoops.js';
import { CatchFood } from '../../src/minigames/catchFood.js';
import { ShellMemory } from '../../src/minigames/shellMemory.js';
import { ReefMatch } from '../../src/minigames/reefMatch.js';
import { REEF_LEVELS } from '../../src/data/reefLevels.js';
import { TreasureDive, DEPTH } from '../../src/minigames/treasureDive.js';
import { FishRace } from '../../src/minigames/race.js';
import { TRACKS } from '../../src/data/raceTracks.js';
import { dayTarget } from '../../src/data/diner.js';
import { Wreck } from '../../src/minigames/wreck.js';
import { ROOM_KINDS } from '../../src/data/wreck.js';
import { CoralGarden } from '../../src/minigames/coral.js';
import { KINDS, ANIMALS } from '../../src/data/coral.js';
import { KelpMaze } from '../../src/minigames/kelp.js';
import { MoonGrotto } from '../../src/minigames/grotto.js';
import { LEVELS } from '../../src/data/grotto.js';
import { Fishing } from '../../src/minigames/fishing.js';
import { FeedingFrenzy } from '../../src/minigames/feedingFrenzy.js';

const TEAM = ['pearlback_grouper', 'sunny_dotfish', 'stripe_dart', 'lantern_tetra'];

const pond = (rod, level = 30) => (st) => { st.pond = { rod, book: { stripe_dart: { n: 3, best: 21.4 }, moon_disc: { n: 1, best: 30 } } }; st.player.level = level; st.player.coins = 5000; };
export const SCENES = {
  grotto(show, log) {
    const st = (s) => { s.grotto = { stars: LEVELS.map((_, i) => (i < 9 ? 3 - i % 3 : 0)) }; };
    show('Levels', start(MoonGrotto, 'stripe_dart', st)); const line = [];
    LEVELS.forEach((l, i) => {
      const g = start(MoonGrotto, 'stripe_dart', (s) => { s.grotto = { stars: LEVELS.map(() => 1) }; }); g.play(i); line.push(`${i + 1}: ${g.lv.pieces.length}p par ${g.par} sol ${g.sols.length}${g.lit.size === g.lv.sleepers.length ? ' SOLVED AT START' : ''}`);
      if (i % 3 === 0) show(`${l.name}, start`, g); const h = start(MoonGrotto, 'stripe_dart', (s) => { s.grotto = { stars: LEVELS.map(() => 1) }; }); h.pilotLevel = i; step(h, (x) => x.won > 1.2); show(`${l.name}, solved`, h);
    });
    log(line.join(' | '));
  },
  kelp(show, log) {
    const lv = (n) => (st) => { st.kelp = { level: n }; };
    show('Forest 1', step(start(KelpMaze, 'stripe_dart', lv(1)), null, 2)); show('Forest 6', step(start(KelpMaze, 'stripe_dart', lv(6)), (x) => x.kids.some((k) => k.mood === 'follow'))); show('Forest 12', step(start(KelpMaze, 'moon_disc', lv(12)), (x) => x.kids.filter((k) => k.mood === 'follow').length > 2));
    show('Closed gate', step(start(KelpMaze, 'stripe_dart', lv(8)), (x) => Object.values(x.maze.edges).some((e) => { if (e.kind !== 'gate' || x.gateOpen(e)) return false; const a = x.center(e.a); return Math.hypot(a.x - x.x, a.y - x.y) < 160; }))); show('Everyone home', step(start(KelpMaze, 'stripe_dart', lv(3)), (x) => x.won && x.endT > 0.6)); show('Dusk', step(start(KelpMaze, 'stripe_dart', lv(12)), (x) => x.left < x.total * 0.25));
    for (const n of [1, 4, 8, 12]) log(`forest ${n}: ${trials(KelpMaze, TEAM.slice(1, 3), 60, (g) => ({ home: g.saved, bumps: g.bumps || 0, left: g.left }), lv(n)).join(' | ')}`);
  },
  coral(show, log) {
    show('First visit', start(CoralGarden)); const T = Date.now();
    const full = (from) => (st) => { st.coral = { at: T, known: KINDS.map((k) => k.id), animals: ANIMALS.map((a) => a.id), spots: Array.from({ length: 14 }, (_, i) => ({ kind: KINDS[(i + from) % 20].id, g: i % 5 === 4 ? 0.5 : 1, coins: i % 3 ? 0 : 12, care: i % 4 ? T + 9e6 : 0 })) }; };
    show('Full reef', start(CoralGarden, 'stripe_dart', full(0))); show('Rare reef', start(CoralGarden, 'stripe_dart', full(6)));
    { const g = start(CoralGarden, 'stripe_dart', full(6)); g.sel = 5; show('Selected', g); } { const g = start(CoralGarden, 'stripe_dart', full(0)); g.panel = 'book'; show('Book', g); } { const g = start(CoralGarden); g.panel = 'book'; g.plantAt = 1; show('Planting', g); }
    { const g = start(CoralGarden, 'stripe_dart', full(0)); g.panel = 'animals'; show('Animals', g); } { const g = start(CoralGarden); g.panel = 'animals'; show('Shy animals', g); }
    // four visits a day for four weeks
    let clock = Date.now(), st = null, line = '', coins = 0;
    for (let day = 1; day <= 28; day++) for (let v = 0; v < 4; v++) {
      clock += (v ? 4 : 12) * 3600e3; class Later extends CoralGarden { now() { return clock + this.time * 1000; } }
      const g = start(Later, 'stripe_dart', (s) => { s.coral = st; s.player.coins = 3000; if (st) st.at = Math.min(st.at, clock); }); step(g, (x) => x.idle, 240); st = g.reef; coins += g.collected;
      if ([1, 2, 3, 5, 7, 14, 28].includes(day) && v === 3) line += `day ${day}: ${st.known.length} kinds, ${st.animals.length} animals, ${coins} coins | `;
    }
    log(line);
  },
  wreck(show, log) {
    const pages = (st) => { st.wreck = { pages: 4 }; };
    show('Start', start(Wreck, 'stripe_dart', pages)); { const b = start(Wreck, 'stripe_dart', pages); b.page = 2; show('Diary', b); }
    for (const k of ['Main deck', ...ROOM_KINDS, "Captain's cabin"]) { const g = start(Wreck); g.phase = 'swim'; const r = g.plan.rooms.find((x) => x.kind === k) || Object.assign(g.plan.rooms.find((x) => ROOM_KINDS.includes(x.kind)), { kind: k }); g.x = (r.i % 4 + 0.5) * 1100; g.y = (Math.floor(r.i / 4) + 0.5) * 620; g.moveCam(1); step(g, null, 0.8, () => {}); show(k, g); }
    show('Chase', step(start(Wreck), (x) => x.octo.mood === 'chase' && x.octo.wake <= 0)); show('Ink', step(start(Wreck), (x) => x.ink > 1.5));
    for (const sp of TEAM) log(trials(Wreck, [sp], 25, (g) => ({ chests: g.opened, caught: g.caught || 0 }))[0]);
  },
  fishing(show, log) {
    show('Rods', start(Fishing, 'stripe_dart', pond(1))); { const b = start(Fishing, 'stripe_dart', pond(1)); b.book = true; show('Catch book', b); }
    show('Cast', step(start(Fishing, 'stripe_dart', pond(3)), (x) => x.phase === 'aim'));
    for (const [r, y] of [[0, 350], [1, 1500], [2, 2500], [3, 3700]]) { const g = step(start(Fishing, 'stripe_dart', pond(r)), (x) => x.phase === 'sink'); g.hook.y = y; g.cam = y - 30; g.things = g.things.filter((o) => Math.hypot(o.x - g.hook.x, o.y - y) > 220); step(g, null, 0.4, () => {}); show(`Sinking, rod ${r + 1}`, g); }
    show('Fight', step(start(Fishing, 'stripe_dart', pond(3)), (x) => x.fight && x.hook.y > 900)); show('Pulling', step(start(Fishing, 'stripe_dart', pond(2)), (x) => x.fight?.pull > 0.1)); show('Landed', step(start(Fishing, 'stripe_dart', pond(1)), (x) => x.landed?.t > 0.4));
    for (let r = 0; r < 4; r++) log(`rod ${r + 1}: ${trials(Fishing, ['stripe_dart'], 60, (g) => ({ fish: g.caught.length, left: g.casts, biggest: Math.max(0, ...g.caught.map((o) => o.size)), snaps: g.log['minigame:miss'] || 0 }), pond(r, [2, 8, 16, 30][r]))[0]}`);
  },
  shark(show, log) {
    for (const id of Object.keys(PLACES)) {
      const g = start(SharkEscape); g.places = [id, id, id]; g.rows = []; g.items = []; g.nextAt = 1300; g.prevRow = null; g.fill();
      g.hearts = g.maxHearts; step(g, (x) => x.metres >= 62); show(PLACES[id].name, g);
    }
    const p = start(SharkEscape, 'moon_disc'); step(p, (x) => x.metres >= 30); p.power.turtle = 4; p.power.magnet = 6; show('Turtle + magnet', p);
    const s = start(SharkEscape, 'bubble_puff'); step(s, (x) => x.metres >= 30); s.shield = true; s.dash = 0.3; s.time = 1; show('Shield, dash, missions', s);
    show('Full wall', step(start(SharkEscape), (x) => { const r = x.wallAhead(560); return r && r.at - x.pos > 480; }));
    show('Lunge warning', step(start(SharkEscape), (x) => x.lunge?.t > 0.6));
    show('Lunge', step(start(SharkEscape), (x) => x.lunge?.state === 'dash' && x.lunge.t > 0.4));
    show('Leap', step(start(SharkEscape), (x) => x.leap?.k > 0.4));
    show('Leap end', step(start(SharkEscape), (x) => x.leap?.k > 0.85));
    show('Cave ahead', step(start(SharkEscape), (x) => x.pos > CAVE_M * PX_PER_M - 700));
    show('Safe', step(start(SharkEscape), (x) => x.home > 1.5));
    const c = start(SharkEscape); step(c, (x) => x.metres >= 40); c.hearts = 1; c.inv = 0; c.shield = false; c.leap = null; c.power.turtle = 0; c.bump('Bonk!'); step(c, (x) => x.caught > 0.3); show('Caught', c);
    const deep = (st) => { st.medals = ['shark1']; }, dive = (sp) => { const g = start(SharkEscape, sp, deep); g.pilotPick = 1; return g; };
    show('Routes', start(SharkEscape, 'stripe_dart', deep));
    show('Two sharks', step(dive('stripe_dart'), (x) => x.lunge?.lanes?.length > 1 && x.lunge.t > 0.6)); show('Two lunges', step(dive('stripe_dart'), (x) => x.lunge?.lanes?.length > 1 && x.lunge.state === 'dash' && x.lunge.t > 0.4));
    { const d = start(SharkEscape); step(d, (x) => x.metres >= 30); d.power.decoy = 7; step(d, (x) => x.metres >= 36); show('Decoy', d); }
    show('Deep cave', step(dive('stripe_dart'), (x) => x.home > 1.5));
    for (const sp of TEAM) { let n = 0, got = 0, secs = 0, coins = 0; for (; n < 12; n++) { const g = step(dive(sp), null, 400); got += g.reached ? 1 : 0; secs += g.time; coins += g.coins; } log(`deep ${sp}: reached ${got}/${n}, ${(secs / n).toFixed(0)} s, ${(coins / n).toFixed(0)} coins`); }
    trials(SharkEscape, TEAM, 20, (g) => ({ bumps: g.maxHearts - g.hearts })).forEach(log);
  },

  rush(show, log) {
    show('Start', step(start(CurrentRush), (g) => g.metres > 40));
    for (const ride of ['sub', 'manta', 'horse', 'dolphin', 'turtle']) {
      const g = step(start(CurrentRush), (x) => x.metres > 60); g.hearts = 3; g.over = 0; g.inv = 0;
      g.ride = { kind: ride, t: 12, shot: 0, armour: 3 }; step(g, (x) => x.metres > 72); show(ride, g);
    }
    show('Swordfish warning', step(start(CurrentRush), (g) => g.sword?.t > 1));
    show('Swordfish', step(start(CurrentRush), (g) => g.sword?.state === 'go' && g.sword.x < 1500));
    show('Place change', step(start(CurrentRush), (g) => g.metres >= 245));
    const boss = (n, until) => { const g = start(CurrentRush, 'stripe_dart'); g.pos = (750 * n - 60) * 90; g.nextAt = g.pos + 1500; g.nextBoss = 750 * n * 90; g.things = []; g.items = []; g.hearts = 9; return step(g, until, 60); };
    show('Squid warning', boss(3, (g) => g.boss?.warn > 0.2 && g.boss.warn < 0.9)); show('Squid strike', boss(3, (g) => g.boss?.strike > 0 && g.boss.strike < 0.32 && g.boss.bands.length > 1)); show('Ink', boss(1, (g) => g.boss?.balls.length === 3 && g.boss.balls[0].x < 1200));
    show('Pirates', boss(2, (g) => g.boss?.strike > 0 && g.boss.strike < 0.3)); show('Cannon', boss(2, (g) => g.boss?.balls.length === 3 && g.boss.balls[0].x < 1200)); show('Coin shower', boss(1, (g) => g.bossesBeaten && g.pos > g.nextAt - 3000));
    for (const k of ['jelly', 'whirl']) show(k, (() => { const g = start(CurrentRush); g.pos = 310 * 90; g.nextAt = g.pos + 1500; g.things = []; return step(g, (x) => { x.hearts = 4; return x.things.some((o) => o.kind === k && x.screenX(o.at) < x.fx + 700 && x.screenX(o.at) > x.fx + 200); }, 60); })());
    show('Record flag', step(start(CurrentRush, 'moon_disc', (st) => { st.games.rush = { best: 100 }; }), (g) => g.metres >= 95));
    const o = step(start(CurrentRush), (g) => g.metres > 30); o.inv = 0; o.hearts = 1; o.ride = null; o.bump(); step(o, (g) => g.over > 0.4); show('Washed out', o);
    trials(CurrentRush, TEAM, 8, (g) => ({ bosses: g.bossesBeaten })).forEach(log);
  },

  tower(show, log) {
    // keep retrying until a run gets that high
    const reach = (m, until = (g) => g.best >= m) => { for (let i = 0; i < 60; i++) { const g = step(start(SwimTower, 'stripe_dart'), until, 400); if (!g.finished) return g; } return step(start(SwimTower), null, 5); };
    for (const m of [30, 90, 145, 206, 240, 304, 340]) show(`${m} m`, reach(m));
    show('Whale spout', reach(0, (g) => g.boost?.kind === 'spout' && g.vy < -1000));
    show('Rocket', reach(0, (g) => g.boost?.kind === 'rocket' && g.vy < -1000));
    show('UFO', reach(0, (g) => g.boost?.kind === 'ufo' && g.vy < -1000)); show('Black hole and asteroid', reach(0, (g) => g.best > 226 && g.holes.some((h) => h.y > g.camY + 150)));
    show('Glider', reach(0, (g) => g.glide > 3 && g.vy > 100));
    show('Storm', reach(0, (g) => g.storms.some((s) => s.y > g.camY + 200)));
    show('Wind + best line', (() => { const g = reach(0, (x) => x.wind.t > 1); g.record = g.best + 6; return g; })());
    trials(SwimTower, TEAM, 20).forEach(log);
  },

  hoops(show, log) {
    const all = (st) => { st.fish[0].tricks = ['roll', 'spin', 'loop', 'wave', 'jump', 'dance']; st.fish[0].friendship = 1000; };
    show('Dive', step(start(HoopTraining), (g) => g.y > 800));
    show('Leap', step(start(HoopTraining), (g) => g.air && !g.rising && g.vy > -500));
    show('Hoops', step(start(HoopTraining, 'moon_disc'), (g) => g.time > 32 && g.air && g.hoops.length > 3));
    show('Crowd', step(start(HoopTraining, 'stripe_dart', all), (g) => g.wave > 1 && g.cheer > 60));
    const f = step(start(HoopTraining), (g) => g.air && !g.rising && g.vy > 300); f.trick = { id: 'flip', t: 0, dur: 9, dir: 1 }; step(f, (g) => g.flop > 0 && g.flop < 0.95); show('Belly flop', f);
    const pr = step(start(HoopTraining, 'moon_disc'), (g) => g.time > 24 && g.tramp && g.ring && g.ball && g.air && !g.rising); show('Props', pr);
    const en = step(start(HoopTraining), (g) => g.time > 26 && g.air); en.cheer = 100; en.programme[0].done = true; step(en, (g) => g.encore > 0 && g.encore < 9.6); show('Encore', en);
    trials(HoopTraining, TEAM, 15, (g) => ({ leaps: g.leaps, wishes: g.programme.filter((r) => r.done).length, encore: g.hadEncore ? 1 : 0 })).forEach((l) => log('no tricks, ' + l));
    trials(HoopTraining, ['stripe_dart'], 15).forEach((l) => log(l));
  },

  catch(show, log) {
    show('Choose a sea', start(CatchFood));
    show('Perks', (() => { const g = start(CatchFood); g.menu = null; g.sea = 'night'; g.startRun(); g.time = 20; g.size = 41; g.z = 56 / 41; g.update(0.03, 1); g.pops = []; return g; })());
    const go = (sea, until, sp) => { for (let i = 0; i < 40; i++) { const g = start(CatchFood, sp); g.menu = null; g.sea = sea; g.startRun(); step(g, until); if (!g.finished && g.time < 90) return g; } return start(CatchFood); };
    show('Bay', go('bay', (g) => g.time > 14));
    show('Lake, frenzy', go('lake', (g) => g.time > 12 && g.frenzy > 2));
    show('Ice, bigger', go('ice', (g) => g.time > 35));
    show('Night', go('night', (g) => g.time > 18)); show('Candy', go('candy', (g) => g.time > 30));
    for (const e of ['school', 'whale', 'current']) { const g = go('candy', (x) => x.time > 9); g.event = null; g.startEvent(e); step(g, (x) => !x.event || x.event.t > (e === 'whale' ? 5 : 2.2)); show(e, g); }
    show('Boss: night', go('night', (g) => g.boss && Math.hypot(g.boss.x - g.x, g.boss.y - g.y) * g.z < 480)); show('Boss: candy', go('candy', (g) => g.boss && Math.hypot(g.boss.x - g.x, g.boss.y - g.y) * g.z < 480));
    for (const kind of ['chilli', 'mint', 'balloon']) { const g = go('bay', (x) => x.time > 20); g.power = { kind, t: 4, max: 6 }; step(g, (x) => x.power?.t < 3.5); show(kind, g); }
    show('Boss', go('lake', (g) => g.boss && Math.hypot(g.boss.x - g.x, g.boss.y - g.y) * g.z < 480));
    const o = go('ice', (g) => g.time > 20); o.swallowed(o.fishes.sort((a, b) => b.r - a.r)[0]); step(o, (g) => g.over > 1.1); show('Spat out', o);
    trials(CatchFood, TEAM, 12, (g) => ({ eaten: g.eaten, boss: g.bossDone ? 1 : 0 })).forEach(log);
  },

  memory(show, log) {
    const at = (round, until) => { const g = start(ShellMemory); g.round = round - 1; g.newRound(); return step(g, until); };
    show('Hide', at(1, (g) => g.pt > 1));
    show('Shuffle', at(2, (g) => g.act?.t > 0.5));
    show('Ink', at(3, (g) => g.puff?.t > 0.2));
    show('Two pearls', at(4, (g) => g.pt > 1));
    show('Hats swap', at(6, (g) => g.act?.kind === 'hats' && g.act.t > 0.4));
    show('Lights out', at(8, (g) => g.dark > 0.3 && g.dark < 0.6)); show('Three pearls', at(9, (g) => g.pt > 1)); show('Duel, three at a time', at(10, (g) => g.act?.kind === 'three' && g.act.t > 0.4)); show('High waves', at(12, (g) => Math.abs(g.shift) > 60));
    { const h = at(15, (g) => g.act?.kind === 'hop' && g.act.t > 0.45); h.state.loot = ['hat', 'scope', 'compass', 'anchor', 'bottle', 'skull']; show('Pearl hop, full shelf', h); }
    show('Found', at(1, (g) => g.phase === 'reveal' && g.pot > 0 && g.pt > 0.6));
    show('Choice', at(3, (g) => g.phase === 'choose'));
    const m = at(5, (g) => g.phase === 'pick'); m.down({ x: m.shells.find((s) => !s.pearl).x, y: 590 }); step(m, (g) => g.pt > 0.9); show('Missed', m);
    trials(ShellMemory, ['stripe_dart'], 40, (g) => ({ rounds: g.round, won: g.won, duels: g.duelsWon })).forEach(log);
  },

  reef(show, log) {
    const at = (i, until, sp) => { const g = start(ReefMatch, sp); g.startLevel(i); return until ? step(g, until) : g; };
    show('Map', start(ReefMatch, 'stripe_dart', (st) => { st.reefStars = [3, 2, 3, 1, 2, 3]; }));
    show('Level 1', at(0, (g) => g.moves < 12));
    const s = at(3); s.grid[24] = 12; s.grid[25] = 21; s.grid[17] = 33; s.grid[31] = 5; show('Special pieces', s);
    show('Seaweed', at(16)); show('Ice', at(10));
    show('Chests and weed', at(22, (g) => g.moves < 21)); show('Ink', at(29, (g) => g.moves < 20));
    { const g = start(ReefMatch, 'stripe_dart', (st) => { st.reefStars = Array(24).fill(2); }); show('Map 2', g); }
    { const g = at(21); g.grid[24] = 13; g.grid[25] = 33; g.trySwap(24, 25); step(g, (x) => x.time > 0.1); show('Triple cross', g); }
    show('Beam', at(8, (g) => g.beams.some((b) => b.dir !== 'o' && b.t > 0.25)));
    const a = at(5, (g) => g.moves < 15); a.charge = 30; a.usePower(); show('Aiming', a);
    for (let k = 0; k < 40; k++) { const g = at(0, (x) => x.phase === 'won' && x.endT > 1); if (g.phase === 'won') { show('Won', g); break; } }
    REEF_LEVELS.forEach((L, i) => {
      const n = 24, st = [0, 0, 0, 0]; let secs = 0, coins = 0;
      for (let k = 0; k < n; k++) { const g = step(at(i, null, TEAM[k % 4]), null, 400); st[g.stars()]++; secs += g.time / n; coins += g.coins / n; }
      log(`level ${i + 1}: stars 0-3 ${st.join('/')}, coins ${coins.toFixed(0)}`);
    });
  },

  dive(show, log) {
    show('Dock', start(TreasureDive, 'stripe_dart', (st) => { st.player.coins = 3000; st.abyss = { gear: { lantern: 2, bag: 3, fins: 0 }, relics: ['conch', 'mask', 'egg'] }; }));
    const at = (y, light = 1) => { const g = start(TreasureDive); g.startDive(); g.y = y; g.x = 974; g.camY = y - 405; g.light *= light; g.zone = 0; step(g, (x) => x.time > 1.5); return g; };
    show('Surface', step(start(TreasureDive), (g) => g.phase === 'dive' && g.y > 150));
    for (const [z, n] of [[0.55, 'Reef'], [1.5, 'Galleon'], [2.5, 'Crystal caves'], [3.5, 'Temple'], [4.4, 'Abyss']]) show(n, at(z * 1500));
    const c = at(1.5 * 1500); const ch = c.chests[0]; c.y = ch.y; c.camY = ch.y - 405; c.x = Math.abs(ch.x - 150); c.x = ch.x < 900 ? 330 : 1618; c.keys = 1; c.bag = ['gem', 'idol']; show('Chest', c);
    const k = at(7000); k.y = 7130; k.camY = DEPTH - 810; k.x = 620; k.pops = []; k.kraken.wake = 0.4; show('Kraken asleep', k); k.kraken.wake = 1; k.vx = 500; k.updateKraken(0.01); show('Kraken awake', k);
    const moon = (y, x = 974) => { const g = start(TreasureDive, 'stripe_dart', (st) => { st.abyss = { gear: { lantern: 3, bag: 3, fins: 3, decoy: 2 }, relics: ['key', 'conch'] }; }); g.startDive(); g.y = y; g.x = x; g.camY = y - 405; g.zone = 0; step(g, (q) => q.time > 1.2); return g; };
    show('Hatch open', moon(7260, 600)); show('Hatch shut', (() => { const g = at(7100); g.x = 600; g.y = 7340; g.camY = DEPTH - 810; g.pops = []; g.swim(0.01); return g; })()); show('Drowned moon', moon(8300)); show('Moon floor', moon(8900));
    { const l = moon(5000); l.lure = { x: l.x + 200, y: l.y, t: 5 }; step(l, (q) => q.time > 2.4); show('Decoy', l); }
    { const f = start(TreasureDive, 'stripe_dart', (st) => { st.player.coins = 9000; st.abyss = { gear: { lantern: 3, decoy: 2 }, relics: RELICS.slice(0, 16).map((r) => r.id) }; }); show('Dock, two sets', f); }
    show('Low light', at(4000, 0.15));
    for (const tier of [0, 1, 2, 3]) trials(TreasureDive, tier === 0 ? TEAM : ['stripe_dart'], 14, (g) => ({ deep: g.deepest / 40, chests: g.chests.filter((q) => q.open).length, relics: g.relics.length, task: g.taskDone ? 1 : 0, lost: g.rescue }), (st) => { st.abyss = { gear: { lantern: tier, bag: tier, fins: tier, decoy: tier } }; }).forEach((l) => log(`gear ${tier}: ${l}`));
  },

  race(show, log) {
    show('Menu', start(FishRace, 'stripe_dart', (st) => { st.player.level = 12; st.gp = { best: { coast: 51.2 }, cups: 2 }; }));
    const go = (id, until, setup) => { const g = start(FishRace, 'stripe_dart', setup); g.menu = null; g.choose(id); return step(g, until); };
    show('Start', go('coast', (g) => g.green));
    show('Menu 40', start(FishRace, 'stripe_dart', (st) => { st.player.level = 40; st.gp = { best: { coast: 51.2, ice: 58, night: 64 }, cups: 2 }; }));
    { const j = go('night', (g) => g.rtime > 9); j.racers[1].x = j.me.x - 200; j.racers[1].item = 'jelly'; j.useItem(j.racers[1]); j.me.item = 'whirl'; j.useItem(j.me); j.traps[j.traps.length - 1].x = j.me.x + 600; j.me.item = 'magnet'; step(j, (g) => g.rtime > 9.3); show('Jelly, whirlpool', j); }
    for (const id of Object.keys(TRACKS)) show(TRACKS[id].name, go(id, (g) => g.rtime > 14 + Math.random() * 14));
    show('Tunnel', go('rally', (g) => g.phase === 'race' && g.map.tunnels.some((u) => g.me.x > u.x + 300 && g.me.x < u.x + 900)));
    show('Jet', go('dash', (g) => g.phase === 'race' && g.me.air > 0.3 && g.me.air < 0.6));
    const k = go('slalom', (g) => g.rtime > 9); k.me.item = 'shrimp'; k.splat = 2; k.racers[1].trapped = 1; k.racers[1].x = k.me.x + 300; k.me.shield = 4; show('Ink, trap, shield, item', k);
    show('Finish', go('coast', (g) => g.me?.place && g.overT > 0.4));
    show('Cup table', go('cup', (g) => g.phase === 'table'));
    for (const id of Object.keys(TRACKS)) { const line = []; for (const sp of ['stripe_dart', 'sunny_dotfish', 'pearlback_grouper']) { let secs = 0, w = 0, c = 0, best = 99; for (let i = 0; i < 8; i++) { const g = start(FishRace, sp, (st) => { st.player.level = TRACKS[id].level; }); g.menu = null; g.pilotCare = 0.93; g.choose(id); step(g); secs += g.rtime / 8; best = Math.min(best, g.me.time); w += g.wonRace ? 1 : 0; c += g.coins / 8; } line.push(`${sp} ${secs.toFixed(1)} s (best ${best.toFixed(1)}), ${w}/8 won, ${c.toFixed(0)} coins`); } log(`${id}: ${line.join('; ')}`); }
    { let w = 0, c = 0; for (let i = 0; i < 8; i++) { const g = start(FishRace, 'stripe_dart', (st) => { st.player.level = 35; }); g.menu = null; g.pilotCare = 0.93; g.choose('cup2'); step(g, null, 500); w += g.cup.place === 1; c += g.coins / 8; } log(`Ocean Cup at level 35: ${w}/8 won, ${c.toFixed(0)} coins`); }
    for (const [lvl, care] of [[1, 0.8], [1, 0.95], [15, 0.8], [15, 0.95], [30, 0.8], [30, 0.95]]) for (const sp of lvl === 15 ? ['stripe_dart'] : ['stripe_dart', 'pearlback_grouper']) {
      const wins = [0, 0, 0, 0]; let secs = 0, coins = 0; const n = 16;
      for (let i = 0; i < n; i++) { const g = start(FishRace, sp, (st) => { st.player.level = lvl; }); g.pilotCare = care; g.pilotPick = lvl > 1 ? i % 3 : 0; step(g); wins[g.me.place - 1]++; secs += g.rtime / n; coins += g.coins / n; }
      log(`level ${lvl}, care ${care}, ${sp}: places ${wins.join('/')}, ${secs.toFixed(0)} s, ${coins.toFixed(0)} coins`);
    }
  },

  frenzy(show, log) {
    const at = (day, until) => { const g = start(FeedingFrenzy, 'stripe_dart', (st) => { st.dinerDay = day; }); return until ? step(g, until, 90) : g; };
    show('Day 1 card', at(1)); show('Day 5 card', at(5));
    show('Day 1', at(1, (g) => g.time > 20));
    show('Grill', at(3, (g) => g.time > 15 && g.grill.every(Boolean)));
    const all = at(8, (g) => g.time > 1); all.grill = [{ food: 'patty', t: 5 }, { food: 'shrimp', t: 12 }]; all.plate = ['bun'];
    const mk = (kind, t, orders, wait = 30) => ({ kind, t, in: 1, wait, orders, sp: 'moon_disc', sp3: ['cherry_guppy', 'sunny_dotfish', 'mint_molly'], swell: 1, leaving: 0 });
    all.seats = [mk('puffer', 12, ['burger']), mk('crab', 12, ['deluxe'], 17), mk('octopus', 20, ['salad', 'juice', 'juice', 'burger', 'salad', 'juice', 'roll'], 75), mk('turtle', 9, ['feast'], Infinity)]; all.pops = []; show('Regulars', all);
    all.seats = [mk('shark', 5, ['salad', 'salad']), mk('critic', 4, ['roll']), mk('party', 10, ['burger', 'juice', 'salad'], 45), mk('fish', 25, ['juice'])]; all.plate = ['kelp', 'apple']; show('Visitors', all);
    const late = at(15, (g) => g.time > 1); late.pantry = ['kelp', 'apple', 'juice', 'bun', 'patty', 'shrimp', 'carrot', 'mush']; late.pot = { food: 'carrot', t: 7, left: 2 }; late.grill = [{ food: 'patty', t: 5 }, null]; late.streak = 6; late.streakT = 7;
    late.seats = [mk('pony', 6, ['stew', 'stew']), mk('angler', 5, ['soup']), { ...mk('clam', 1.5, ['chowder'], 40), swell: 0 }, mk('royal', 10, ['platter', 'sandwich', 'fizz'], 48)]; late.pops = []; show('Late guests', late);
    late.seats[1].awake = true; late.seats[2].t = 5.5; late.pot.t = 2; late.plate = ['patty+', 'shrimp+', 'apple']; show('Awake, shut, cooking', late);
    for (const d of [9, 11, 12]) show(`Day ${d} card`, at(d)); show('Day 13', at(13, (g) => g.time > 30));
    for (const pace of [18, 28]) for (const day of [1, 3, 5, 8, 9, 10, 11, 12, 13, 15, 20, 24]) {
      const st = [0, 0, 0, 0]; let sc = 0, lost = 0, bs = 0; const n = 12;
      for (let i = 0; i < n; i++) { const g = at(day); g.pilotPace = pace; step(g); st[g.stars()]++; sc += g.score / n; lost += g.lost / n; bs += g.bestStreak / n; }
      log(`day ${day} (target ${dayTarget(day)}), a tap every ${(pace / 30).toFixed(1)} s: ${sc.toFixed(0)} tips, ${lost.toFixed(1)} left, streak ${bs.toFixed(0)}, stars 0-3 ${st.join('/')}`);
    }
  },
};
