/**
 * Bella's adventures: once a day, while her tank is on screen, she swims off
 * and comes back half a minute later with a parcel. What is in it is decided
 * and saved when she leaves, so closing the game on the way loses nothing.
 *
 * state.bellaTrips = { day: 'YYYY-MM-DD' of the last trip, parcel: null | { coins } | { pearls } | { food, n } | { medicine }, each with an optional
 *   souvenir; items: [souvenir ids], dry: trips since the last souvenir }
 */
import { rand, randInt, pick, chance } from '../core/rng.js';
import { dayKey } from './daily.js';
import { MEDICINE } from './illness.js';
import { PREMIUM_FOODS, STAT_FOODS, PREMIUM_BY_ID, STAT_FOOD_BY_ID } from '../data/upgrades.js';
import { SOUVENIRS, SOUVENIR_BY_ID } from '../data/souvenirs.js';
import { drawParcel, drawSouvenirIcon } from '../render/souvenirArt.js';
import { confirmDialog } from '../ui/dialogs.js';

export const SOUVENIR_CHANCE = 1 / 3;
export const MOST_DRY = 5;                                  // after so many trips without a souvenir the next one brings it
export const SET_PRIZE = { coins: 5000, pearls: 50 };
const WAIT = 40;                                            // seconds in her tank before she leaves
const GONE = 20;                                            // seconds off screen; with the way out and back about half a minute
const SPEED = 190;                                          // world units a second

const isBella = (f) => f.speciesId === 'bella';
export const tripsOf = (state) => (state.bellaTrips ||= { day: '', parcel: null, items: [], dry: 0 });
export const mayLeave = (state, today = dayKey()) => { const T = tripsOf(state); return !T.parcel && T.day !== today; };

/** Pack a parcel for today. */
export function packParcel(state, today = dayKey()) {
  const T = tripsOf(state), lvl = state.player.level, r = rand(0, 10);
  const foods = [...PREMIUM_FOODS, ...STAT_FOODS].filter((f) => f.level <= lvl);
  let p = { coins: Math.round((150 + 25 * lvl) * rand(0.9, 1.2) / 10) * 10 };
  if (r < 2) p = { pearls: randInt(3, 5) };
  else if (r < 5 && foods.length) p = { food: pick(foods).id, n: 2 };
  else if (r < 6) p = { medicine: MEDICINE.pack };
  const missing = SOUVENIRS.filter((s) => !T.items.includes(s.id));
  if (missing.length && (T.dry >= MOST_DRY || chance(SOUVENIR_CHANCE))) { p.souvenir = pick(missing).id; T.dry = 0; } else T.dry++;
  T.day = today; T.parcel = p;
  return p;
}

/** Unpack: everything goes to the player. Returns the parcel with `set: true` when it completed the collection, or null. */
export function openParcel(state) {
  const T = tripsOf(state), p = T.parcel, me = state.player;
  if (!p) return null;
  T.parcel = null;
  const coins = (n) => { me.coins += n; state.stats.earned += n; };
  if (p.coins) coins(p.coins);
  if (p.pearls) me.pearls += p.pearls;
  if (p.food) state.foods[p.food] = (state.foods[p.food] || 0) + p.n;
  if (p.medicine) state.medicine = (state.medicine || 0) + p.medicine;
  const fresh = p.souvenir && !T.items.includes(p.souvenir), set = fresh && T.items.length === SOUVENIRS.length - 1;
  if (fresh) T.items.push(p.souvenir);
  if (set) { coins(SET_PRIZE.coins); me.pearls += SET_PRIZE.pearls; }
  return { ...p, souvenir: fresh ? p.souvenir : undefined, set };
}

export function parcelText(p) {
  return p.coins ? `${p.coins.toLocaleString('en')} coins` : p.pearls ? `${p.pearls} pearls`
    : p.food ? `${p.n} portions of ${(PREMIUM_BY_ID[p.food] || STAT_FOOD_BY_ID[p.food]).name.toLowerCase()}` : `${p.medicine} doses of medicine`;
}

export function normalizeTrips(v) {
  const whole = (n, most) => (Number.isFinite(n) && n >= 1 ? Math.min(most, Math.floor(n)) : 0);
  const items = [...new Set(Array.isArray(v?.items) ? v.items : [])].filter((id) => SOUVENIR_BY_ID[id]), q = v?.parcel;
  let parcel = null;
  if (q && typeof q === 'object') {
    if (whole(q.coins, 5000)) parcel = { coins: whole(q.coins, 5000) };
    else if (whole(q.pearls, 10)) parcel = { pearls: whole(q.pearls, 10) };
    else if (PREMIUM_BY_ID[q.food] || STAT_FOOD_BY_ID[q.food]) parcel = { food: q.food, n: whole(q.n, 5) || 1 };
    else if (whole(q.medicine, 9)) parcel = { medicine: whole(q.medicine, 9) };
    if (parcel && SOUVENIR_BY_ID[q.souvenir] && !items.includes(q.souvenir)) parcel.souvenir = q.souvenir;
  }
  return { day: typeof v?.day === 'string' ? v.day.slice(0, 10) : '', parcel, items, dry: whole(v?.dry, MOST_DRY) };
}

export class BellaTrips {
  constructor(game) {
    this.game = game;
    game.bellaTrips = this;
    this.trip = null;     // { f, phase: 'out' | 'gone' | 'back', dir, x, home, t }
    this.here = 0;        // how long she has been on screen
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => this.draw(ctx, t));
    game.events.on('tap:down', (w) => this.tap(w));
    game.events.on('state:loaded', () => { this.trip = null; this.here = 0; }); // the parcel is already packed
  }

  get state() { return this.game.state; }
  bella() { return this.state.fish.find((f) => isBella(f) && f.m); }

  busy(f) {
    const g = this.game;
    return !!(g.minigames?.active || g.tutorial?.active || g.decorate?.active || g.breeding?.pairing || g.panel?.fish === f || f.illness || f.health < 50 || f.m.trick
      || (f.m.goalBy && !['sleep', 'sulk', 'trip'].includes(f.m.goalBy)) || document.querySelector('.overlay'));
  }

  update(dt) {
    if (this.trip) { this.step(this.trip, dt); return; }
    const f = this.bella();
    if (!f || !mayLeave(this.state)) { this.here = 0; return; }
    this.here += dt;
    if (this.here >= WAIT && !this.busy(f)) this.leave(f);
  }

  leave(f) {
    const W = this.game.renderer.worldW, dir = f.m.x > W / 2 ? 1 : -1;
    packParcel(this.state);
    this.trip = { f, phase: 'out', dir, x: f.m.x, home: W * (dir > 0 ? 0.7 : 0.3), t: 0 };
    this.here = 0;
    this.game.toasts.show(`${f.name} is off on an adventure! Back in a moment.`, { icon: 'heart', kind: 'answer' });
    this.game.events.emit('save:request');
  }

  step(T, dt) {
    const W = this.game.renderer.worldW, { f, dir } = T, m = f.m, edge = dir > 0 ? W + 160 : -160;
    // gone to another tank, or a game wants her: she is simply back, with the parcel
    if (!m || !this.state.fish.includes(f) || this.game.minigames?.active) { this.end(); return; }
    T.t += dt;
    let face = dir;
    if (T.phase === 'out') { T.x += dir * SPEED * dt; if ((T.x - edge) * dir >= 0) { T.phase = 'gone'; T.t = 0; } }
    else if (T.phase === 'gone') { T.x = edge; if (T.t >= GONE) T.phase = 'back'; }
    else {
      T.x -= dir * SPEED * dt; face = -dir;
      if ((T.x - T.home) * dir <= 0) {
        m.x = T.home; this.end();
        this.game.toasts.show(`${f.name} is back with a parcel! Tap it to open it.`, { icon: 'heart', tone: 'good', fish: f });
        this.game.events.emit('bella:woof', f);
        return;
      }
    }
    m.x = T.x; m.vx = face * SPEED; m.facing = face; m.face = face; m.foodId = 0;
    m.goal = { x: T.x + face * 60, y: m.y, speed: 1.5 }; m.goalBy = 'trip';
  }

  end() {
    const m = this.trip?.f.m, W = this.game.renderer.worldW;
    if (m) { m.x = Math.min(W - 80, Math.max(80, m.x)); if (m.goalBy === 'trip') { m.goal = null; m.goalBy = null; } }
    this.trip = null;
  }

  /** Where the parcel is, or null. It shows on the way home and then waits above her. */
  spot() {
    if (!tripsOf(this.state).parcel || (this.trip && this.trip.phase !== 'back') || this.game.minigames?.active) return null;
    const f = this.bella();
    return f ? { f, x: f.m.x, y: Math.max(60, f.m.y - 62 * Math.max(0.6, f.m.size)) } : null;
  }

  draw(ctx, t) {
    const p = this.spot();
    if (!p) return;
    const y = p.y + Math.sin(t * 2.4) * 4;
    ctx.fillStyle = `rgba(255,240,170,${0.3 + 0.12 * Math.sin(t * 4)})`;
    ctx.beginPath(); ctx.arc(p.x, y, 36, 0, Math.PI * 2); ctx.fill();
    drawParcel(ctx, p.x, y, 1.25, Math.sin(t * 3) * 0.08);
  }

  tap(w) {
    const p = !this.trip && !this.game.breeding?.pairing && this.spot();
    if (!p || Math.hypot(w.x - p.x, w.y - p.y) > 52) return false;
    this.open(p.f);
    return true;
  }

  open(f) {
    const g = this.game, p = openParcel(this.state);
    if (!p) return;
    g.events.emit('save:request');
    g.events.emit('visitor:chest');
    const body = document.createElement('div'), line = (text, cls = '') => { const el = document.createElement('p'); el.textContent = text; el.className = cls; body.appendChild(el); };
    line(`Inside: ${parcelText(p)}.`);
    if (p.souvenir) {
      const s = SOUVENIR_BY_ID[p.souvenir], n = tripsOf(this.state).items.length, box = document.createElement('div');
      box.className = 'souvenir-new';
      box.innerHTML = '<canvas width="132" height="132"></canvas><div><b></b><small></small></div>';
      box.querySelector('b').textContent = `A souvenir: ${s.name}`; box.querySelector('small').textContent = s.desc;
      drawSouvenirIcon(box.querySelector('canvas'), s.id);
      body.appendChild(box);
      line(p.set ? `That completes the collection! You get ${SET_PRIZE.coins.toLocaleString('en')} coins and ${SET_PRIZE.pearls} pearls.` : `${n} of ${SOUVENIRS.length} found. They are on Bella's page in the Fishdex.`, 'note');
    }
    return confirmDialog({ title: `${f.name} brought you a present!`, body, confirm: p.set ? 'Hooray!' : 'Good girl!', cancel: null });
  }
}
