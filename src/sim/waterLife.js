/**
 * Life in special water: tiny animals that move onto the sand, an event for
 * every kind of water, and the happy-home bonus. Data for the kinds of water
 * is in data/environment.js (WATERS).
 *
 * state.dwell = { waterId: seconds of play this tank has had that water } (one per tank).
 */
import { WATERS, watersOf } from '../data/environment.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { envNeeds, wrongHome, waterParts } from './company.js';
import { rand, chance } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { createMotion } from './behaviour.js';
import { drawSize } from './fish.js';
import { freeX } from './treasures.js';
import { drawDweller, drawAurora, drawHeat, drawRainbow, drawWhale, drawMote } from '../render/waterArt.js';

// ---------- happy home ----------

export const HAPPY_HOME_FISH = 3, HAPPY_HOME_BONUS = 0.15;

/** This fish needs or likes one of the tank's special waters, and minds none of them. */
export function atHome(f, state) {
  const sp = SPECIES_BY_ID[f.speciesId], needs = envNeeds(sp), likes = sp.likesEnv || {};
  return !wrongHome(f, state) && watersOf(state.env).some((w) => needs[w.key]?.includes(w.level) || likes[w.key]?.includes(w.level)) && !waterParts(sp, state.env).some((p) => p.value < 0);
}
/** { on, special, strangers: [fish that don't belong], missing: fish still needed } for the tank in `state`. */
export function homeBonus(state) {
  const fish = state.fish.filter((f) => !SPECIES_BY_ID[f.speciesId].secret), special = watersOf(state.env).length > 0;
  if (!special) return { on: false, special, strangers: [], missing: 0 };
  const strangers = fish.filter((f) => !atHome(f, state)), missing = Math.max(0, HAPPY_HOME_FISH - fish.length);
  return { on: !strangers.length && !missing, special, strangers, missing };
}
/** Time between treasures is this much shorter in a happy home. */
export const homeFactor = (state) => (homeBonus(state).on ? 1 / (1 + HAPPY_HOME_BONUS) : 1);

// ---------- bottom dwellers ----------

/** After this many seconds in the right water there is one more. */
export const DWELL_AT = [240, 420, 660, 960];
const DWELL_MAX = 1200, ROAM = 0.035;
export const dwellersIn = (state, id) => (watersOf(state.env).some((w) => w.id === id) ? DWELL_AT.filter((s) => (state.dwell?.[id] || 0) >= s).length : 0);

export class WaterLife {
  constructor(game) {
    this.game = game; game.waterLife = this;
    game.systems.push(this);
    game.drawBehindFish.push((ctx, t) => this.draw(ctx, t));
    game.events.on('tap:down', (w) => this.tap(w));
    game.events.on('state:loaded', () => this.reset());
    game.events.on('view:resized', () => { this.placed = false; });
    this.reset();
  }
  get state() { return this.game.state; }
  /** Homes on open sand, not under the buttons; everyone stays near home. */
  place() {
    const W = this.game.renderer.worldW, spans = this.game.treasures?.blockedSpans() || [];
    this.placed = true;
    for (const d of this.list) { d.home = freeX(d.x0 * W, spans, W) / W; d.x = clamp(d.x, d.home - ROAM, d.home + ROAM); }
  }
  /** Everyone who already lives here is simply there. */
  reset() {
    this.placed = false;
    this.list = WATERS.flatMap((w, k) => DWELL_AT.map((_, i) => ({ w, i, x0: 0.1 + ((i * 0.27 + k * 0.13) % 0.82), x: 0.5, y: SAND_Y + 14 + ((i * 17 + k * 11) % 36), show: 0, hop: 0, dir: i % 2 ? 1 : -1, ph: i * 1.7 + k })));
    if (this.state) for (const d of this.list) d.show = d.i < dwellersIn(this.state, d.w.id) ? 1 : 0;
  }

  update(dt, simDt = dt) {
    const st = this.state, D = (st.dwell ||= {}), on = watersOf(st.env);
    for (const w of WATERS) {
      const s = D[w.id] || 0;
      if (on.includes(w)) {
        const before = dwellersIn(st, w.id);
        D[w.id] = Math.min(DWELL_MAX, s + simDt);
        if (!before && dwellersIn(st, w.id)) { this.game.toasts.show(`${w.dweller.arrive} They look after themselves.`, { icon: 'heart', tone: 'good', ms: 5000 }); this.game.events.emit('dweller:arrived', w.id); }
      } else if (s) { D[w.id] = s - simDt * 2; if (D[w.id] <= 0) delete D[w.id]; }
    }
    if (!this.placed) this.place();
    for (const d of this.list) {
      const here = d.i < dwellersIn(st, d.w.id);
      d.show = clamp(d.show + (here ? dt : -dt) / 1.6, 0, 1);
      d.hop = Math.max(0, d.hop - dt * 1.6);
      if (d.show && d.w.dweller.speed) { d.x += d.dir * d.w.dweller.speed * dt * (Math.sin(d.ph + d.x * 40) > -0.4 ? 1 : 0.1) / 1600; if (d.x < d.home - ROAM) d.dir = 1; if (d.x > d.home + ROAM) d.dir = -1; }
    }
  }

  tap(w) {
    if (this.game.minigames?.active || this.game.decorate?.active) return;
    const W = this.game.renderer.worldW, d = this.list.find((q) => q.show > 0.5 && Math.hypot(q.x * W - w.x, q.y - 16 - w.y) < 34);
    if (d) { d.hop = 1; this.game.events.emit('minigame:pop'); }
  }

  draw(ctx, t) {
    const W = this.game.renderer.worldW;
    for (const d of this.list) if (d.show > 0) drawDweller(ctx, d.w.id, d.x * W, d.y - Math.sin(d.hop * Math.PI) * 22, d.dir, t + d.ph, d.show);
  }
}

// ---------- events, one per kind of water ----------

const N = 12, LAST = 45;
const TEXT = {
  icy: 'Northern lights! Catch the falling sparks.', warm: 'A golden heat shimmer! Tap the sun drops.', dark: 'Glowing plankton is drifting through. Tap it!',
  bright: 'A rainbow in the water! Tap the coloured lights.', fast: 'A leaping contest! Tap the leapers for coins.', deep: 'A whale is passing by. Tap it to say hello!',
};
export const WATER_EVENTS = WATERS.map((w) => w.id);
export const isWaterEvent = (id) => WATER_EVENTS.includes(id);

export function startWaterEvent(id, game) {
  const W = game.renderer.worldW, a = { id, t: 0, items: [], made: 0, next: 1 };
  if (id === 'deep') Object.assign(a, { x: -420, y: rand(230, 330), sang: false });
  game.toasts.show(TEXT[id], { icon: 'sparkle', ms: 4500 });
  if (id === 'fast') { const sp = SPECIES_BY_ID.river_racer; a.make = () => { const f = { speciesId: sp.id, species: sp, growth: 1, health: 100, morph: Math.floor(rand(0, 3)), shiny: false }; f.m = createMotion(W, drawSize(f)); const x = rand(W * 0.35, W + 60); Object.assign(f.m, { x, y: SAND_Y - 60, facing: -1, face: -1 }); return { fish: f, x, y: SAND_Y - 60, vx: -rand(190, 260), vy: -rand(560, 680), r: 46 }; }; }
  else if (id !== 'deep') a.make = () => ({ x: rand(60, W - 60), y: id === 'warm' ? SAND_Y : id === 'dark' ? rand(150, 560) : 60, vx: id === 'dark' ? rand(-16, 16) : 0, vy: id === 'warm' ? -rand(36, 54) : id === 'dark' ? rand(-6, 6) : rand(40, 58), r: 22, ph: rand(0, TAU), hue: Math.floor(rand(0, 6)) });
  return a;
}

/** Returns true when it is over. */
export function stepWaterEvent(a, dt, game) {
  const W = game.renderer.worldW;
  a.t += dt;
  if (a.id === 'deep') { a.x += (a.sang ? 78 : 58) * dt; return a.x > W + 460; }
  a.next -= dt;
  if (a.next <= 0 && a.made < N) { a.items.push(a.make()); a.made++; a.next = a.id === 'fast' ? rand(1.2, 2.2) : rand(0.8, 1.8); }
  for (let i = a.items.length - 1; i >= 0; i--) {
    const q = a.items[i];
    q.age = (q.age || 0) + dt;
    if (q.got !== undefined) q.got += dt;
    if (q.fish) { q.vy += 620 * dt; const m = q.fish.m; m.tailPhase += dt * 14; m.finPhase += dt * 6; m.tilt = 0; }
    q.x += (q.vx + (q.fish ? 0 : Math.sin(a.t * 1.3 + q.ph) * 14)) * dt; q.y += q.vy * dt;
    if (q.fish) { q.fish.m.x = q.x; q.fish.m.y = q.y; }
    if (q.got > 0.35 || q.y < 20 || q.y > SAND_Y + 40 || q.x < -90 || q.age > 24) a.items.splice(i, 1);
  }
  return a.t > 8 && a.made >= N && !a.items.length || a.t > LAST + 25;
}

export function tapWaterEvent(a, w, game) {
  const st = game.state, add = (text, x, y, kind) => game.treasures.floaters.push({ text, x, y, t: 0, kind });
  const coins = (n) => { st.player.coins += n; st.stats.earned += n; };
  if (a.id === 'deep') {
    if (a.sang || Math.abs(w.x - a.x) > 250 || Math.abs(w.y - a.y) > 95) return false;
    a.sang = true; a.sangT = a.t;
    const n = Math.round((40 + st.player.level * 5) * 1.3), pearl = chance(0.35);
    coins(n); add(`+${n}`, a.x + 120, a.y - 90, 'coin'); if (pearl) { st.player.pearls++; add('+1', a.x + 40, a.y - 110, 'pearl'); }
    [0, 2, 1].forEach((k, i) => setTimeout(() => game.events.emit('minigame:note', k), i * 320));
    game.events.emit('save:request');
    return true;
  }
  const q = a.items.find((i) => i.got === undefined && Math.hypot(i.x - w.x, i.y - w.y) < i.r + 18);
  if (!q) return false;
  q.got = 0;
  const n = Math.round((5 + st.player.level * 0.5) * 1.3); coins(n); add(`+${n}`, q.x, q.y - 22, 'coin');
  game.events.emit('minigame:point');
  return true;
}

/** Behind the fish: only the whale. */
export function drawWaterBack(ctx, a, t) { if (a.id === 'deep') drawWhale(ctx, a.x, a.y + Math.sin(a.t * 0.7) * 12, t, a.sang ? a.t - a.sangT : -1); }
/** Over everything, so lights glow in dark tanks too. */
export function drawWaterFront(ctx, a, t, game) {
  const W = game.renderer.worldW, k = clamp(a.t / 3, 0, 1) * clamp((a.made >= N && a.items.length < 3 ? a.items.length + 0.4 : 3) / 3, 0, 1);
  a.k = (a.k ?? 0) + (k - (a.k ?? 0)) * 0.05;
  if (a.id === 'icy') drawAurora(ctx, W, t, a.k); else if (a.id === 'warm') drawHeat(ctx, W, t, a.k); else if (a.id === 'bright') drawRainbow(ctx, W, a.k);
  for (const q of a.items) {
    if (q.fish) { ctx.save(); if (q.got !== undefined) ctx.globalAlpha = Math.max(0, 1 - q.got * 3); const an = Math.atan2(q.vy, -q.vx) * -0.7; ctx.translate(q.x, q.y); ctx.rotate(-an); ctx.translate(-q.x, -q.y); game.renderer.drawFish(ctx, q.fish, t); ctx.restore(); } else drawMote(ctx, a.id, q, t);
  }
}
