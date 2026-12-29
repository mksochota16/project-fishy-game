/**
 * Autopilots for the big minigames: they play a game step by step so its
 * scoring, fairness and look can be checked without a phone. Used by
 * `?minigame=id:seconds&mgDemo=1` and by tests/games-gallery.html; never
 * loaded in normal play.
 */
import { unfine } from '../minigames/joystick.js';
import { nearest as nearestTurns } from '../data/grotto.js';
import { around as kelpAround, allows as kelpAllows } from '../data/kelp.js';
import { KINDS as CORALS } from '../data/coral.js';
import { neighbours as wreckNeighbours, doorPoint as wreckDoor } from '../data/wreck.js';
import { BANDS } from '../minigames/currentRush.js';
import { DISHES } from '../data/diner.js';
import { dishOf } from '../minigames/feedingFrenzy.js';
import { goodMoves, findRuns, baseGrid } from '../minigames/reefMatch.js';
/** The way through the wreck: first step from room a to room b through doors that can be passed. */
function wreckStep(g, a, b) {
  const from = { [a]: a }, queue = [a];
  while (queue.length) { const i = queue.shift(); if (i === b) break; for (const j of wreckNeighbours(i)) { const e = g.edge(i, j); if (from[j] === undefined && e && (e.kind !== 'lock' || g.keys.includes(e.lock))) { from[j] = i; queue.push(j); } } }
  if (from[b] === undefined) return null;
  let j = b, n = 0; while (from[j] !== a && j !== a) { j = from[j]; n++; }
  return { room: j, far: n };
}
export const PILOTS = {
  grotto(g) {
    if (g.won || g.time < (g.pilotNext || 0)) return; g.pilotNext = g.time + 0.5;
    if (!g.lv) { const i = g.pilotLevel ?? Math.max(0, g.save.stars.findIndex((s) => !s)); g.down(g.node(i)); return; }
    const k = nearestTurns(g.turned, g.sols)[0], q = g.lv.pieces[k]; g.down(g.at(q.x, q.y));
  },
  kelp(g) {
    if (g.endT) return;
    const M = g.maze, here = g.cellAt(g.x, g.y), lost = g.kids.filter((k) => k.mood === 'lost').map((k) => g.cellAt(k.spot.x, k.spot.y));
    const from = { [here]: here }, q = [here], goals = new Set(lost.length ? lost : [M.home]); let end = null;
    while (q.length && end === null) { const i = q.shift(); if (goals.has(i)) { end = i; break; } for (const j of kelpAround(M, i)) if (from[j] === undefined && kelpAllows(M, i, j)) { from[j] = i; q.push(j); } }
    let to = end; while (to !== null && from[to] !== here && to !== here) to = from[to];
    const c = g.center(here), n = g.center(to), up = n.x === c.x, off = up ? g.x - c.x : g.y - c.y;
    let p = n; if (to !== here && (!g.passable(here, to) || Math.abs(off) > 30)) p = c;
    if (g.jellies.some((j) => Math.hypot(j.x - n.x, j.y - n.y) < 190 && (g.glows(j) || g.glows(j, 0.7))) && g.kids.some((k) => k.mood === 'follow')) p = c;
    g.joy.aim(p.x - g.x, p.y - g.y, 130);
  },
  /** One tap per call: brush, collect, combine something new, then plant what is missing for it. */
  coral(g) {
    const tap = (p) => { g.down({ x: p.x, y: p.y }); g.up(); }, R = g.reef, at = (i) => { const p = g.spot(i); return { x: p.x, y: p.y - 55 }; }, mid = (q) => ({ x: q.x + q.w / 2, y: q.y + q.h / 2 }), now = g.now();
    if (g.panel === 'book') {
      const fresh = CORALS.filter((K) => K.recipe && !R.known.includes(K.id) && K.recipe.every((k) => R.known.includes(k)))[0], here = new Set(R.spots.filter(Boolean).map((s) => s.kind));
      const want = fresh?.recipe.find((k) => !here.has(k)) || [...R.known].reverse().find((k) => !here.has(k)) || R.known[0], i = CORALS.findIndex((K) => K.id === want);
      const coins = g.state.player.coins; tap(mid(g.cell(i, CORALS.length, 7))); if (g.panel && g.state.player.coins === coins) { tap({ x: 5, y: 5 }); g.pilotWait = g.time + 5; } return;
    }
    if (g.panel) { tap({ x: 5, y: 5 }); return; }
    const todo = R.spots.findIndex((s) => s && (s.care <= now || s.coins >= 1)); if (todo >= 0) { tap(at(todo)); return; }
    const grown = (k) => R.spots.findIndex((s) => s && s.kind === k && s.g >= 1), pair = CORALS.find((K) => K.recipe && !R.known.includes(K.id) && K.recipe.every((k) => grown(k) >= 0));
    if (pair) {
      const [a, b] = pair.recipe.map(grown);
      if (!R.spots.includes(null) && g.sel < 0 && !g.pilotFull) { g.pilotFull = R.spots.findIndex((s, i) => i !== a && i !== b); }
      if (g.pilotFull !== undefined && g.pilotFull !== null) { if (g.sel !== g.pilotFull) { tap(at(g.pilotFull)); return; } tap(mid(g.actions[1])); if (!R.spots[g.pilotFull]) g.pilotFull = null; return; }
      if (g.pair) { tap(at(b)); return; } if (g.sel !== a) { tap(at(a)); return; } tap(mid(g.actions[0])); return;
    }
    if (!(g.pilotWait > g.time)) {
      const free = R.spots.indexOf(null); if (free >= 0) { tap(at(free)); return; }
      const next = CORALS.find((K) => K.recipe && !R.known.includes(K.id) && K.recipe.every((k) => R.known.includes(k))), here = R.spots.map((s) => s.kind), miss = next?.recipe.find((k) => !here.includes(k));
      if (miss) { const i = R.spots.findIndex((s) => !next.recipe.includes(s.kind)); if (g.sel !== i) { tap(at(i)); return; } tap(mid(g.actions[1])); return; }
    }
    g.idle = true;
  },
  wreck(g) {
    if (g.phase === 'menu') { const r = g.goButton; g.down({ x: r.x + 20, y: r.y + 20 }); g.up(); return; }
    if (g.phase !== 'swim') return;
    const here = g.roomAt(g.x, g.y), P = g.plan;
    const targets = [...P.keys.filter((k) => !k.got).map((k) => [k, 0]), ...P.chests.filter((c) => !c.done).map((c) => [{ ...c, y: c.y - 30 }, 0.3]), ...P.coins.filter((c) => !c.got && g.seen[c.room]).map((c) => [c, 0.2])];
    let best = null;
    for (const [q, extra] of targets) { const s = wreckStep(g, here, q.room); if (!s) continue; const v = s.far * 2 + (q.room === here ? 0 : 1) + extra + Math.hypot(q.x - g.x, q.y - g.y) / 1500; if (!best || v < best.v) best = { v, q, s }; }
    if (!best) return;
    let to = best.q;
    if (best.q.room !== here) { const d = wreckDoor(here, best.s.room), side = d.vertical ? { x: Math.sign(d.x - g.x) * 190, y: 0 } : { x: 0, y: Math.sign(d.y - g.y) * 190 }, off = d.vertical ? Math.abs(g.y - d.y) : Math.abs(g.x - d.x); to = off > 50 ? { x: d.x - side.x, y: d.y - side.y } : { x: d.x + side.x, y: d.y + side.y }; }
    g.joy.aim(to.x - g.x, to.y - g.y, 220);
  },
  fishing(g) {
    if (g.phase === 'dock') { const r = g.castButton; g.down({ x: r.x + 40, y: r.y + 40 }); g.up(); return; }
    if (g.phase === 'aim') { g.down({ x: g.worldW * (0.3 + Math.random() * 0.4), y: 600 }); g.up(); return; }
    if (g.phase === 'fight') { const F = g.fight, hold = F.pull <= 0 && F.warn <= 0.2 && F.tension < 0.72; hold ? g.down({ x: g.hook.x, y: 500 }) : g.up(); return; }
    if (!['sink', 'wait', 'rise'].includes(g.phase) || g.carry) { g.up(); return; }
    // aim for a good fish in the deepest water, and stay clear of everything else
    const H = g.hook, dir = g.phase === 'rise' ? -1 : 1, deep = g.state.pond.rod, v = g.rod.sink * (g.phase === 'rise' ? 1.25 : 1);
    const worth = (o) => (o.kind === 'fish' && o.layer >= deep ? 3 + o.size * 2 + o.layer : ['pearl', 'decor', 'item', 'coins'].includes(o.kind) && o.layer >= deep ? 3 : g.phase === 'rise' && o.kind === 'fish' ? 1 : -4);
    let best = { v: -1e9, x: H.x };
    for (let x = 60; x < g.worldW - 40; x += 60) {
      let s = -Math.abs(x - H.x) * 0.002;
      for (const o of g.things) { const dy = (o.y - H.y) * dir; if (dy < -30 || dy > 520) continue; const T = Math.max(0, dy) / v, ox = o.x + o.vx * T, hx = H.x + Math.max(-460 * T, Math.min(460 * T, x - H.x)); if (Math.abs(ox - hx) < o.r + 24) s += worth(o) * (1.4 - dy / 520); }
      if (s > best.v) best = { v: s, x };
    }
    g.touch ? g.move({ x: best.x, y: 500 }) : g.down({ x: best.x, y: 500 });
  },
  shark(g) {
    if (g.menu) { const r = g.cardRect(g.pilotPick || 0); g.down({ x: r.x + 40, y: r.y + 40 }); return; }
    // follow the free path of the next row, dash through walls, and leave a lane the shark aims at
    const row = g.rows.filter((r) => g.screenX(r.at) > g.fx - 95).sort((u, v) => u.at - v.at)[0];
    const near = row && g.screenX(row.at) - g.fx;
    let lane = row && near < 900 ? row.path : g.lane;
    if (g.lunge?.lanes.includes(lane)) { const free = [0, 1, 2].filter((l) => !g.lunge.lanes.includes(l)).sort((a, b) => Math.abs(a - g.lane) - Math.abs(b - g.lane)); lane = free[0]; }
    if (g.leap ? g.leap.k > 0.4 && !g.leap.flip : lane !== g.lane) g.act(lane < g.lane ? 'up' : 'down');
    else if (row?.wall && near < 230) g.act('right');
  },
  rush(g) {
    // try holding and letting go: simulate both a moment ahead and take the safer one
    const danger = (x, y, s) => {
      let d = 0;
      const b = g.boss;
      if (b) {
        for (const k of b.bands) if (Math.abs(BANDS[k] - y) < 112 && (b.strike > 0 || s > b.warn - 0.5)) d += 60;
        for (const q of b.balls) if (Math.hypot(q.x + q.vx * s - g.fx, q.y + q.vy * s - y) < 96) d += 100;
      }
      for (const o of g.things) if (g.touches(o, x, y, 74, g.time)) d += 100;
      if (g.sword && (g.sword.state === 'warn' || g.sword.x > g.fx - 150) && Math.abs(g.sword.y - y) < 110) d += 60;
      return d;
    };
    const cost = (hold) => {
      let y = g.y, vy = g.vy, c = 0;
      for (let k = 1; k <= 22; k++) {
        const want = hold(k) ? -520 : 500;
        vy += (want - vy) * 0.26; y = Math.max(150, Math.min(740, y + vy * 0.05));
        c += danger(g.fx + g.speed * 0.05 * k, y, 0.05 * k) / (1 + k * 0.04);
      }
      const near = g.items.filter((i) => g.screenX(i.at) > g.fx && g.screenX(i.at) < g.fx + 700)[0];
      return c + Math.abs(y - (near ? near.y : 445)) * 0.01;
    };
    const plans = [[() => true, 1], [() => false, 0], [(k) => k < 7, 1], [(k) => k >= 7, 0], [(k) => k < 14, 1], [(k) => k >= 14, 0], [(k) => k % 2 === 0, g.hold ? 0 : 1]];
    const best = plans.map(([p, now]) => [cost(p), now]).sort((a, b) => a[0] - b[0])[0];
    if (g.ride?.kind === 'horse') { if (best[1] && g.vy > 60) g.down(); return; }
    if (best[1]) { if (!g.hold) g.down(); } else g.up();
  },
  tower(g) {
    // rising: aim for the highest platform this jump reaches; falling: the easiest one below
    const W = g.worldW;
    const G = 980 * (g.place.gravity || 1), apex = g.py - (g.vy < 0 ? (g.vy * g.vy) / (2 * G) : 0) + 40;
    const away = (p) => { let d = p.x - g.px; if (d > W / 2) d -= W + 60; else if (d < -W / 2) d += W + 60; return d; };
    const cands = g.platforms.filter((p) => p.type !== 'floor' && !p.crumbling && !p.away && p.y > apex && p.y > g.camY + 20 && (g.vy < 0 ? p.y < g.py + 200 : p.y > g.py));
    const fallT = (p) => { const v = g.vy, h = p.y - g.py; return (-v + Math.sqrt(Math.max(0, v * v + 2 * G * h))) / G; };
    const ok = cands.filter((p) => Math.abs(away(p)) < g.maxVx * fallT(p) * 0.85 + p.w * 0.4);
    const tgt = (ok.length ? ok : cands).sort((a, b) => (b.help ? 1 : 0) - (a.help ? 1 : 0) || a.y - b.y)[0];
    const dx = tgt ? away(tgt) : 0;
    if (tgt && Math.abs(dx) > tgt.w * 0.2) g.down({ x: dx > 0 ? W - 10 : 10, y: 500 }); else g.up();
  },
  hoops(g) {
    // dive under a hoop (or towards a coin), leap, and do tricks only while there is time
    if (g.air) {
      if (g.rising || g.trick) return;
      const left = (-g.vy + Math.sqrt(Math.max(0, g.vy * g.vy + 2 * 1050 * (560 - g.y)))) / 1050;
      if (left > 1) { g.pilotN = (g.pilotN || 0) + 1; g.doTrick(['right', 'up', 'left', 'tap', 'down'][g.pilotN % 5]); }
      return;
    }
    if (g.flop > 0) return;
    // joystick towards (x, depth y), and let go when close enough
    const hop = (x, y, near) => {
      g.joy.held || g.joy.down({ x: 0, y: 0 }, 'pilot');
      g.joy.x = unfine((x - g.x) / 220); g.joy.y = Math.max(0, Math.min(0.75, (y - 600) / 320));
      if (Math.abs(g.x - x) < near && g.y > 815) { g.joy.up(); g.stickUp(); }
    };
    const gift = g.gifts.filter((c) => c.y > 580 && c.t > 1).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0];
    // go for an open wish when its prop is out
    const prop = g.wants('target') && g.ring ? g.ring.x : g.wants('boing') && g.tramp ? g.tramp.x : g.wants('ball') && g.ball && g.ball.y > 400 ? g.ball.x : null;
    if (prop !== null) { hop(prop, 830, 25); return; }
    if (gift && Math.abs(gift.x - g.x) < 400) { hop(gift.x, gift.y, 0); return; }
    const h = g.hoops.filter((q) => q.pop === 0).sort((a, b) => g.wants(b.kind) - g.wants(a.kind) || g.recent.lastIndexOf('hoop-' + a.kind) - g.recent.lastIndexOf('hoop-' + b.kind) || Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0];
    if (!h) return;
    hop(h.x, 830, 14);
  },
  catch(g) {
    if (g.menu) { const r = g.cardRect(0); g.down({ x: r.x + 50, y: r.y + 50 }); return; }
    // head for food, pushed away from everything dangerous nearby
    let gx = 0, gy = 0, best = null;
    const rel = (o) => [(o.x - g.x) * g.z, (o.y - g.y) * g.z];
    for (const o of [...g.snacks, ...g.fishes.filter((f) => g.edible(f.r)), ...(g.boss && g.size >= 80 ? [{ ...g.boss, r: 9e3 }] : [])]) {
      const [x, y] = rel(o), d = Math.hypot(x, y) / (o.r > 8e3 ? 6 : o.sp ? 1.5 : 1);
      if (!best || d < best.d) best = { d, x, y };
    }
    if (best) { const d = Math.hypot(best.x, best.y) || 1; gx = best.x / d; gy = best.y / d; }
    for (const f of g.fishes) if (f.r >= g.size * 1.12) {
      const [x, y] = rel(f), d = Math.hypot(x, y), gap = d - f.r * g.z;
      if (gap < 260) { const w = (260 - gap) / 80; gx -= x / d * w; gy -= y / d * w; }
    }
    g.joy.aim(gx * 1e3, gy * 1e3);
  },
  memory(g) {
    // a careful player: right nine times out of ten, and keeps the points
    if (g.phase === 'choose') g.down({ x: g.worldW / 2 - 260, y: 790 });
    if (g.phase !== 'pick') return;
    const want = Math.random() < 0.9, s = g.shells.find((h) => !h.picked && h.pearl === want) || g.shells.find((h) => !h.picked);
    g.down({ x: s.x + g.shift, y: 590 });
  },
  reef(g) {
    if (g.phase === 'map') { const i = g.saved.findIndex((x) => !x); g.page = Math.floor(Math.max(0, i) / 20); g.down(g.nodePos(Math.max(0, i))); return; }
    if (g.phase !== 'play' || g.busy > 0) return;
    if (g.charge >= 30) { g.usePower(); if (g.aiming) { g.aiming = false; const w = g.weed.map((n, i) => [n + (g.grid[i] >= 100 ? 1 : 0), i]).sort((a, b) => b[0] - a[0])[0]; g.firePower(w[1]); } return; }
    // one move ahead, favouring what the goals still need
    const need = (id, k) => { const q = g.goal(id, k); return q && q.have < q.need; };
    let best = null;
    for (const [a, b] of goodMoves(g.grid)) {
      const c = [...g.grid]; [c[a], c[b]] = [c[b], c[a]];
      let v = c[a] === 5 || c[b] === 5 ? 9 : 0;
      if (c[a] % 100 > 9 && c[b] % 100 > 9) v += 12;
      if (b - a === 7 && g.grid[a] === 6) v += 5;
      for (const r of findRuns(baseGrid(c))) for (const i of r.cells) v += 1 + (r.cells.length - 3) + (need('collect', r.kind) ? 2 : 0) + (g.weed[i] ? 3 : 0) + g.beside(i).filter((k) => g.grid[k] === 7 || g.grid[k] === 8).length * 4 + (c[i] >= 100 ? 3 : 0) + (g.grid.some((q, k) => q === 6 && k % 7 === i % 7 && k < i) ? 5 : 0);
      if (!best || v > best.v) best = { v, a, b };
    }
    if (best) g.trySwap(best.a, best.b);
  },
  dive(g) {
    if (g.phase === 'dock') { g.down({ x: g.worldW / 2, y: 800 }); return; }
    if (g.rescue || g.home) return;
    const back = g.y / (g.vmax * 0.8) + 9, up = g.light < back || (g.bag.length >= g.room && g.y > 5200);
    if (g.decoys > 0 && !g.lure && g.foes.some((f) => f.kind !== 'moray' && Math.hypot(f.x - g.x, f.y - g.y) < 170)) { g.down({ ...g.button }); return; }
    let gx = g.worldW / 2, gy = -200;
    if (!up) {
      // nearest useful thing that is not far above
      const val = (i) => (i.kind === 'key' || i.kind === 'relic' ? 60 : { shell: 5, glowstone: 10, coins: 16, gem: 24, idol: 36, goldNugget: 50, moonpearl: 75, crown: 120 }[i.kind]);
      const low = g.bag.length >= g.room ? Math.min(...g.bag.map((k) => val({ kind: k }))) : 0;
      const c = [...g.items.filter((i) => !i.gone && val(i) > low), ...g.chests.filter((q) => !q.open && g.keys), ...g.plankton.filter((q) => !q.gone && g.light < g.lightMax - 8)]
        .filter((i) => i.y > g.y - 260 && i.y < 6700).sort((a, b) => Math.hypot(a.x - g.x, (a.y - g.y) * 0.8) - Math.hypot(b.x - g.x, (b.y - g.y) * 0.8))[0];
      if (c) { gx = c.x; gy = c.y; } else gy = -200;
    }
    let dx = gx - g.x, dy = gy - g.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    for (const f of g.foes) { const q = Math.hypot(f.x - g.x, f.y - g.y); if (f.kind !== 'moray' && q < 220) { dx -= (f.x - g.x) / q * 1.3 * (1 - q / 220) * 2; dy -= (f.y - g.y) / q * (1 - q / 220) * 1.5; } }
    g.joy.aim(dx * 300, dy * 300, 260);
  },
  race(g) {
    if (g.menu) { const r = g.cardRect(g.pilotPick || 0); g.down({ x: r.x + 40, y: r.y + 40 }); return; }
    if (g.phase === 'table') { g.down({ x: 0, y: 0 }); return; }
    if (g.phase === 'count') { if (g.green && !g.tapped) g.down({ x: g.worldW * 0.7, y: 300 }); return; }
    if (g.phase !== 'race') return;
    const me = g.me;
    if (me.item) g.useItem(me);
    if (g.map.rings.some((o) => !o.boosted && o.x - me.x < 60 && o.x - me.x > -60 && Math.abs(o.y - me.y) < 95)) g.down({ x: g.worldW * 0.7, y: 300 });
    g.pilotN = (g.pilotN || 0) + 1;
    if (g.pilotN % 5 === 0) g.pilotY = g.bestLine(me, g.pilotCare || 0.93);
    if (g.pilotY !== undefined) { g.joy.id ??= 'pilot'; g.joy.y = unfine((g.pilotY - me.y) / 340); }
  },
  frenzy(g) {
    if (g.phase === 'intro') { g.down({ x: 0, y: 0 }); return; }
    // one tap every `pilotPace` steps, for the guest who is closest to leaving
    g.pilotN = (g.pilotN || 0) + 1;
    if (g.pilotN % (g.pilotPace || 20)) return;
    const W = g.worldW, tapFood = (id) => g.down({ x: g.foodX(g.pantry.indexOf(id)), y: 800 }), tapGrill = (i) => g.down({ x: g.grillX(i), y: 790 });
    const nap = g.seats.findIndex((s) => s?.kind === 'angler' && !s.awake && !s.leaving); if (nap >= 0 && !g.blocked(nap)) { g.down({ x: g.seatX(nap), y: 470 }); return; }
    const burnt = g.grill.findIndex((q) => q && q.t >= 10); if (burnt >= 0) { tapGrill(burnt); return; }
    const guests = g.seats.map((s, i) => ({ s, i })).filter(({ s, i }) => s && !s.leaving && !g.blocked(i) && !g.shut(s)).sort((a, b) => (a.s.wait - a.s.t) - (b.s.wait - b.s.t));
    const made = dishOf(g.plate);
    if (made) { const to = guests.find(({ s }) => s.orders.includes(made)); if (to) { g.down({ x: g.seatX(to.i), y: 470 }); return; } }
    const orders = guests.flatMap(({ s }) => s.orders);
    // start grilling whatever will be needed soon
    for (const f of ['patty', 'shrimp']) if (g.grill.includes(null) && orders.filter((d) => DISHES[d].need.includes(`${f}+`)).length > g.grill.filter((q) => q?.food === f).length + g.plate.filter((q) => q === `${f}+`).length) { tapFood(f); return; }
    const wants = (f) => orders.some((d) => DISHES[d].need.includes(f));
    if (g.hasPot && (!g.pot || (g.pot.t >= 6 && !wants(`${g.pot.food}~`)))) for (const f of ['carrot', 'mush']) if (wants(`${f}~`) && g.pantry.includes(f)) { tapFood(f); return; }
    for (const d of orders) {
      const left = [...DISHES[d].need]; if (!g.plate.every((f) => { const k = left.indexOf(f); if (k < 0) return false; left.splice(k, 1); return true; })) continue;
      for (const f of left) { if (f.endsWith('~')) { if (g.pot && g.pot.t >= 6 && `${g.pot.food}~` === f) { g.down({ x: g.potX, y: 790 }); return; } continue; } if (!f.endsWith('+')) { tapFood(f); return; } const k = g.grill.findIndex((q) => q && `${q.food}+` === f && q.t >= 4); if (k >= 0) { tapGrill(k); return; } }
      if (g.plate.length) return;
    }
    if (g.plate.length) g.down({ x: W / 2, y: 655 });
  },
};
