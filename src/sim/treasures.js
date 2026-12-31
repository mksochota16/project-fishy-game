/**
 * Treasures: adult, healthy fish periodically drop coins or items on a REAL-TIME
 * (wall clock) schedule, so production also continues while the game is closed.
 * Dropped treasures sink to the sand and wait to be tapped.
 *
 * Persisted per treasure: { id, kind, value, fishId, xf (x as fraction of width), y, restY, landed }
 * Persisted per fish: nextTreasureAt (ms timestamp).
 */
import { rand } from '../core/rng.js';
import { TAU, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { treasureValue, treasureCapTotal, treasureCapFish } from '../data/economy.js';
import { newId } from './fish.js';
import { doubleTreasure, ailing } from './company.js';
import { homeFactor } from './waterLife.js';
import { treasureIntervalFactor, treasureUpgradeChance } from './happiness.js';
import { friendLevel } from '../data/traits.js';

/** A happy fish sometimes drops the next, rarer kind of treasure. */
const UPGRADE = { coin: 'shell', shell: 'glowstone', glowstone: 'gem', gem: 'goldNugget' };

const intervalMs = (sp, f, home = 1) => sp.treasure.everyMin * 60000 * (f ? treasureIntervalFactor(f) : 1) * home;

export function canProduce(f, state = null) {
  return !(state && ailing(f, state)) && f.growth >= 1 && f.health >= 70 && f.hunger < 100 && f.illness?.id !== 'hiccups';
}

function restY() { return SAND_Y + rand(6, 46); }

function makeTreasure(f, sp, xf, y, landed) {
  const ry = restY();
  const best = friendLevel(f.friendship || 0) >= 5;
  let kind = sp.treasure.kind;
  if (UPGRADE[kind] && Math.random() < treasureUpgradeChance(f) + (best ? 0.05 : 0)) kind = UPGRADE[kind];
  let value = treasureValue(sp, kind);
  if (kind === 'coin' && best) value = Math.round(value * 1.25);
  if (kind === 'pearl' && best && Math.random() < 0.25) value = 2;
  return {
    id: newId(),
    kind,
    value,
    fishId: f.id,
    xf,
    y: landed ? ry : y,
    restY: ry,
    landed,
  };
}

/** A gift treasure that falls from (x, y) — used by the tutorial and rewards. */
export function giftTreasure(state, kind, value, xf, y = 40) {
  const ry = restY();
  const t = { id: newId(), kind, value, fishId: null, xf, y, restY: ry, landed: false, vy: 0 };
  state.treasures.push(t);
  return t;
}

const countFor = (state, fishId) => state.treasures.reduce((n, t) => n + (t.fishId === fishId ? 1 : 0), 0);

/**
 * Catch up on drops that happened while nobody watched this tank. Uses each
 * fish's saved nextTreasureAt, so the result depends only on real elapsed time.
 * `baskets`: how often a crab makes room when the sand is full, by giving half of
 * what lies there to `collect`. What fits on the sand stays for the player. `only`: just this fish. Returns the number of treasures dropped.
 */
export function catchUpTreasures(state, now = Date.now(), { baskets = 0, collect = null, only = null } = {}) {
  let added = 0, left = collect ? baskets : 0;
  const home = homeFactor(state), capT = treasureCapTotal(state), crew = [];
  for (const f of only ? [only] : state.fish) {
    const sp = SPECIES_BY_ID[f.speciesId], iv = intervalMs(sp, f, home);
    if (!f.nextTreasureAt || f.nextTreasureAt - now > iv * 2) f.nextTreasureAt = now + iv * rand(0.5, 1); // unset or clock went back
    if (!canProduce(f, state)) continue;
    const twice = doubleTreasure(f, state) ? 2 : 1;
    crew.push({ f, sp, iv, capF: treasureCapFish(sp) * twice, n: (sp.treasure.count || 1) * twice, mine: countFor(state, f.id) });
  }
  const sweep = () => { left--; collect(state.treasures.splice(0, Math.ceil(state.treasures.length / 2))); for (const c of crew) c.mine = countFor(state, c.f.id); };
  for (;;) {
    // the next drop in time, of a fish that may still drop
    const due = crew.filter((c) => c.f.nextTreasureAt <= now), ready = state.treasures.length < capT ? due.filter((c) => c.mine < c.capF) : [];
    if (!due.length) break;
    if (!ready.length) { if (left > 0 && state.treasures.length) { sweep(); continue; } break; }
    const c = ready.reduce((p, q) => (q.f.nextTreasureAt < p.f.nextTreasureAt ? q : p)), xf = rand(0.05, 0.95);
    for (let k = 0; k < c.n && state.treasures.length < capT; k++) {
      state.treasures.push(makeTreasure(c.f, c.sp, Math.min(0.97, Math.max(0.03, xf + (k - (c.n - 1) / 2) * 0.025)), 0, true));
      c.mine++;
      added++;
    }
    c.f.nextTreasureAt += c.iv * rand(0.85, 1.15);
  }
  for (const { f, iv } of crew) if (f.nextTreasureAt <= now) f.nextTreasureAt = now + iv * rand(0.3, 1); // caps reached: skip the rest
  return added;
}

/** Start every fish's treasure timer fresh (after import/restore: no free catch-up). */
export function resetTreasureTimers(state, now = Date.now()) {
  for (const f of state.fish) f.nextTreasureAt = now + intervalMs(SPECIES_BY_ID[f.speciesId], f) * rand(0.5, 1);
}

/**
 * Move x (world units) out of any covered span ([x0, x1] pairs), to the nearest
 * free sand, with a little spread so coins don't stack. Returns x unchanged if
 * it is free or nothing is free.
 */
export function freeX(x, spans, worldW, margin = 30) {
  const hit = spans.find(([a, b]) => x >= a && x <= b);
  if (!hit) return x;
  // free gaps between the covered spans
  const sorted = [...spans].sort((p, q) => p[0] - q[0]);
  const gaps = [];
  let from = margin;
  for (const [a, b] of sorted) { if (a - from > 40) gaps.push([from, a]); from = Math.max(from, b); }
  if (worldW - margin - from > 40) gaps.push([from, worldW - margin]);
  if (!gaps.length) return x;
  let best = null, bd = Infinity;
  for (const [a, b] of gaps) {
    const nx = Math.min(Math.max(x, a + 20), b - 20);
    if (Math.abs(nx - x) < bd) { bd = Math.abs(nx - x); best = [a, b, nx]; }
  }
  const [a, b, nx] = best;
  const spread = Math.min(70, (b - a) / 2 - 20);
  const toward = nx <= a + 20 ? 1 : -1; // spread into the gap, away from the button
  return Math.min(b - 20, Math.max(a + 20, nx + toward * Math.random() * spread));
}

export class TreasureSystem {
  constructor(game) {
    this.game = game;
    this.checkTimer = 0;
    this.flyers = [];     // collected treasures flying to the top bar
    this.floaters = [];   // "+4" texts
    game.events.on('view:resized', () => this.unhideAll());
    game.events.on('state:loaded', () => setTimeout(() => this.unhideAll(true), 0));
  }

  /** Buttons that cover the sand (measured by src/ui/uiZones.js). */
  zones() { return (this.game.uiZones?.rects || []).filter((r) => r.y1 > SAND_Y); }

  /** World x-ranges of sand covered by the bottom buttons. */
  blockedSpans() { return this.zones().map((r) => [r.x0 - 17, r.x1 + 17]); }

  /**
   * Where a treasure can rest without a button on top: { x, y, up }. On free
   * sand if there is room, otherwise in a bubble (`up`) just above the buttons.
   */
  restSpot(t) {
    const W = this.game.renderer.worldW, zones = this.zones(), x0 = t.xf * W;
    const open = (x, y, list, pad) => !list.some((r) => x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad);
    if (!zones.length) return { x: x0, y: t.restY, up: false };
    const sand = (x) => !zones.some((r) => x > r.x0 - 16 && x < r.x1 + 16);
    if (sand(x0) && x0 > 20 && x0 < W - 20) return { x: x0, y: t.restY, up: false };
    const others = this.state.treasures.filter((o) => o !== t).map((o) => ({ x: (o.toXf ?? o.xf) * W, y: o.toY ?? o.y }));
    const free = (x, y, gap) => others.every((o) => Math.hypot(o.x - x, o.y - y) >= gap);
    const near = (step, from) => { const out = []; for (let x = from; x <= W - from; x += step) out.push(x); return out.sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0)); };
    const depths = [t.restY, SAND_Y + 10, SAND_Y + 42];
    for (const x of near(16, 28)) if (sand(x)) for (const y of depths) if (free(x, y, 30)) return { x, y, up: false };
    const top = Math.min(...zones.map((r) => r.y0)) - 26, c = this.game.uiZones.collect, cover = c ? [...zones, c] : zones;
    for (let row = 0; row < 6; row++) for (const x of near(24, 36)) if (open(x, top - row * 50, cover, 20) && free(x, top - row * 50, 47)) return { x, y: top - row * 50, up: true };
    return { x: x0, y: top - 150, up: true };
  }

  /** Send a treasure to its resting place; `now`: put it there at once. */
  settle(t, now = false) {
    const W = this.game.renderer.worldW, p = this.restSpot(t);
    t.up = p.up; t.toXf = p.x / W; t.toY = p.y;
    if (now) { t.xf = t.toXf; t.y = t.toY; delete t.toXf; delete t.toY; }
  }

  /** Buttons come and go: treasures under one move out, and bubbles sink when sand gets free. */
  unhideAll(now = false) {
    const ui = this.game.uiZones;
    if (!ui || !this.state) return;
    if (now) ui.measure();
    if (ui.hidden) return;
    const W = this.game.renderer.worldW, all = ui.collect ? [...this.zones(), ui.collect] : this.zones();
    let full = false;
    for (const t of this.state.treasures) {
      if (!t.landed || t.toXf != null) continue;
      const x = t.xf * W, y = t.y;
      const up = t.up ?? y < SAND_Y - 5; // a bubble from a saved game
      const covered = x < 20 || x > W - 20 || all.some((r) => x > r.x0 - 14 && x < r.x1 + 14 && (up ? y > r.y0 - 14 && y < r.y1 + 14 : r.y1 > SAND_Y));
      if (covered) { this.settle(t, now); continue; }
      if (!up) continue;
      t.up = true;
      if (full) continue;
      if (this.restSpot(t).up) full = true; else this.settle(t, now); // no sand for one: none for the others
    }
  }

  /** A place on the ground for something wide: { x, y, up }, like restSpot. */
  wideSpot(x0, half, sandY) {
    const W = this.game.renderer.worldW, zones = this.zones(), xs = [];
    for (let x = half + 10; x <= W - half - 10; x += 20) xs.push(x);
    xs.push(x0); xs.sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0));
    const x = xs.find((v) => zones.every((r) => v + half < r.x0 || v - half > r.x1));
    if (x !== undefined) return { x, y: sandY, up: false };
    const c = this.game.uiZones.collect, side = xs.find((v) => !c || v + half < c.x0 || v - half > c.x1);
    return { x: side ?? x0, y: Math.min(...zones.map((r) => r.y0)) - 28, up: true };
  }

  get state() { return this.game.state; }

  /** Online production, checked about once per second. */
  update(dt) {
    const state = this.state;
    const worldW = this.game.renderer.worldW;
    this.checkTimer -= dt;
    if (this.checkTimer <= 0) {
      this.checkTimer = 1;
      this.unhideAll();
      const now = Date.now(), home = homeFactor(state);
      for (const f of state.fish) {
        const sp = SPECIES_BY_ID[f.speciesId];
        const iv = intervalMs(sp, f, home);
        if (!f.nextTreasureAt || f.nextTreasureAt - now > iv * 2) f.nextTreasureAt = now + iv * rand(0.5, 1);
        if (now < f.nextTreasureAt || !canProduce(f, state)) continue;
        const twice = doubleTreasure(f, state) ? 2 : 1;
        if (countFor(state, f.id) >= treasureCapFish(sp) * twice || state.treasures.length >= treasureCapTotal(state)) {
          f.nextTreasureAt = now + iv * 0.5;
          continue;
        }
        const n = (sp.treasure.count || 1) * twice;
        let t;
        for (let k = 0; k < n; k++) {
          t = makeTreasure(f, sp, (f.m.x + (k - (n - 1) / 2) * 22) / worldW, f.m.y - k * 6, false);
          t.vy = -k * 25;
          state.treasures.push(t);
        }
        f.nextTreasureAt = now + iv * rand(0.85, 1.15) * ((f.boostUntil || 0) > now ? 0.5 : 1);
        f.m.pulse = 1;
        this.game.events.emit('treasure:dropped', t, f);
      }
    }

    for (const t of state.treasures) {
      if (t.landed) {
        if (t.toXf == null) continue;
        const k = Math.min(1, dt * 4);
        t.xf += (t.toXf - t.xf) * k; t.y += (t.toY - t.y) * k;
        if (Math.abs(t.toXf - t.xf) * worldW < 1 && Math.abs(t.toY - t.y) < 1) { t.xf = t.toXf; t.y = t.toY; delete t.toXf; delete t.toY; }
        continue;
      }
      t.vy = damp(t.vy || 0, 55, 1.4, dt);
      t.y += t.vy * dt;
      // drift sideways while sinking, to a place the buttons don't cover
      if (t.toXf == null) this.settle(t);
      t.xf += (t.toXf - t.xf) * Math.min(1, dt * 2.5);
      if (t.y >= t.toY) { t.landed = true; this.game.events.emit('treasure:landed', t); }
    }

    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt / 0.7;
      if (f.t >= 1) this.flyers.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      f.y -= 30 * dt;
      if (f.t > 1.2) this.floaters.splice(i, 1);
    }
  }

  hit(x, y) {
    const worldW = this.game.renderer.worldW;
    let best = null, bd = Infinity;
    for (const t of this.state.treasures) {
      const reach = t.up ? 38 : 52; // bubbles float among the fish
      const dx = t.xf * worldW - x, dy = t.y - 12 - y;
      const d = dx * dx + dy * dy;
      if (d < bd && d < reach * reach) { bd = d; best = t; }
    }
    return best;
  }

  /** Collect one treasure: wallet/inventory, XP, fly-to-HUD animation. */
  collect(t, target) {
    const state = this.state;
    const i = state.treasures.indexOf(t);
    if (i < 0) return;
    state.treasures.splice(i, 1);
    const worldW = this.game.renderer.worldW;
    const x = t.xf * worldW;
    this.flyers.push({ kind: t.kind, x0: x, y0: t.y, x1: target.x, y1: target.y, t: 0 });
    const label = this.book(t);
    this.floaters.push({ text: label, x, y: t.y - 24, t: 0, kind: t.kind });
  }

  /** Put a treasure in the wallet or the bag; returns its label. `quiet`: nobody watched, so no sound. */
  book(t, quiet = false) {
    const state = this.state;
    let label;
    if (t.kind === 'coin') { state.player.coins += t.value; state.stats.earned += t.value; label = `+${t.value}`; }
    else if (t.kind === 'pearl') { state.player.pearls += t.value; label = `+${t.value}`; }
    else { state.inventory[t.kind] = (state.inventory[t.kind] || 0) + 1; label = '+1'; }
    state.stats.collected++;
    this.game.events.emit('treasure:collected', t, quiet);
    return label;
  }

  draw(ctx, time) {
    const worldW = this.game.renderer.worldW;
    for (const t of this.state.treasures) {
      const x = t.xf * worldW;
      const bob = t.landed ? 0 : Math.sin(time * 4 + t.xf * 20) * 0.2;
      if (!t.up || !t.landed) { drawTreasure(ctx, t.kind, x, t.y - 10, 1.3, time + t.xf * 10, bob); continue; }
      const y = t.y - 10 + Math.sin(time * 1.6 + t.xf * 30) * 2.5;
      ctx.fillStyle = 'rgba(225,248,255,0.38)';
      ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.fill();
      drawTreasure(ctx, t.kind, x, y - 1, 1.12, time + t.xf * 10, 0, false);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 19, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    }
  }

  /** Collected items flying to the top bar, and "+N" labels: drawn above everything. */
  drawOverlay(ctx, time) {
    for (const f of this.flyers) {
      const e = f.t * f.t * (3 - 2 * f.t);
      const x = f.x0 + (f.x1 - f.x0) * e;
      const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 120;
      ctx.globalAlpha = 1 - Math.max(0, f.t - 0.8) * 5;
      drawTreasure(ctx, f.kind, x, y, 1.3 - e * 0.5, time, 0);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center';
    ctx.font = '900 26px ui-rounded, "Nunito", system-ui, sans-serif';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, (1.2 - f.t) * 3);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(14,111,140,0.6)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.kind === 'pearl' ? '#ffffff' : f.kind === 'coin' ? '#ffd84a' : '#ffffff';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- treasure artwork ----------

function sparkle(ctx, x, y, r, t) {
  const k = Math.max(0, Math.sin(t * 2.2));
  if (k < 0.6) return;
  const s = r * (k - 0.6) * 2.5;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.25, y - s * 0.25); ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.25, y + s * 0.25); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.25, y + s * 0.25);
  ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.25, y - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

export function drawTreasure(ctx, kind, x, y, scale = 1, t = 0, rot = 0, shadow = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  if (shadow) {
    ctx.fillStyle = 'rgba(120,80,30,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 14, 4, 0, 0, TAU);
    ctx.fill();
  }
  switch (kind) {
    case 'coin': {
      ctx.fillStyle = '#e8a412';
      ctx.beginPath(); ctx.ellipse(0, 1, 15, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(0, -1, 15, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe48a';
      ctx.beginPath(); ctx.ellipse(0, -1, 10.5, 10.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0b51e';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 3 : 7;
        ctx.lineTo(Math.cos(a) * r, -1 + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      sparkle(ctx, 8, -9, 7, t);
      break;
    }
    case 'pearl': {
      ctx.fillStyle = '#c9a5d8';
      ctx.beginPath(); ctx.ellipse(0, 6, 17, 7, 0, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(-4, -6, 1, 0, -2, 12);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f3ecff'); g.addColorStop(1, '#d8c8ef');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -2, 11, 0, TAU); ctx.fill();
      sparkle(ctx, 7, -10, 7, t);
      break;
    }
    case 'shell': {
      ctx.fillStyle = '#f27a9a';
      ctx.beginPath();
      ctx.moveTo(-15, 6);
      ctx.quadraticCurveTo(-16, -14, 0, -15);
      ctx.quadraticCurveTo(16, -14, 15, 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb3c6';
      for (const k of [-10, -4, 2, 8]) {
        ctx.beginPath();
        ctx.moveTo(0, 6); ctx.lineTo(k - 2, -12); ctx.lineTo(k + 2, -12);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#e0587e';
      ctx.fillRect(-5, 4, 10, 6);
      sparkle(ctx, 9, -11, 6, t);
      break;
    }
    case 'glowstone': {
      const pulse = 0.6 + 0.4 * Math.sin(t * 3);
      const g = ctx.createRadialGradient(0, -2, 1, 0, -2, 22);
      g.addColorStop(0, `rgba(190,255,230,${0.7 * pulse})`); g.addColorStop(1, 'rgba(190,255,230,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -2, 22, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4fd1b0';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b8fff0';
      ctx.beginPath(); ctx.ellipse(-3, -3, 5, 3.5, -0.4, 0, TAU); ctx.fill();
      break;
    }
    case 'gem': {
      ctx.fillStyle = '#2f9ee8';
      ctx.beginPath();
      ctx.moveTo(-13, -5); ctx.lineTo(-7, -13); ctx.lineTo(7, -13); ctx.lineTo(13, -5); ctx.lineTo(0, 11);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fd4ff';
      ctx.beginPath(); ctx.moveTo(-7, -13); ctx.lineTo(7, -13); ctx.lineTo(4, -5); ctx.lineTo(-4, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c7cc4';
      ctx.beginPath(); ctx.moveTo(4, -5); ctx.lineTo(13, -5); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill();
      sparkle(ctx, -6, -12, 8, t);
      break;
    }
    case 'goldNugget': {
      ctx.fillStyle = '#d99a0b';
      ctx.beginPath();
      ctx.moveTo(-14, 6); ctx.lineTo(-11, -6); ctx.lineTo(-2, -12); ctx.lineTo(9, -9); ctx.lineTo(14, 2); ctx.lineTo(6, 9); ctx.lineTo(-6, 9);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-2, -10); ctx.lineTo(7, -7); ctx.lineTo(2, 0); ctx.lineTo(-7, 1); ctx.closePath(); ctx.fill();
      sparkle(ctx, 8, -10, 8, t);
      sparkle(ctx, -9, 0, 6, t + 1.3);
      break;
    }
  }
  ctx.restore();
}
