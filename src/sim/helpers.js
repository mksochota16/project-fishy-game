/**
 * Helper system: creatures, machines and gadgets bought in Shop → Helpers.
 * Everything here acts in the tank on screen; helpersAway.js works out what they
 * did in a tank nobody watched.
 *
 * Helpers belong to one tank: state.helpers is that of the tank on screen.
 * state.helpers[id] = { tier: 1|2, on: bool, opts: { … } } (the snail also has count: 1–3)
 */
import { HELPERS, HELPER_BY_ID } from '../data/helpers.js';
import { rand, pick } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SWIM_TOP } from './behaviour.js';
import { formatDuration } from './fish.js';
import { addFun } from './happiness.js';
import { activeName } from './tanks.js';
import { breedStatus, readyPartners } from './breeding.js';
import { fishCapacity } from '../data/economy.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { PREMIUM_BY_ID } from '../data/upgrades.js';
import { drawCrab, drawSnail, drawShrimp, drawStarfish, drawOctopus, drawNurse, drawFilter, drawFeeder, drawDiver, drawWarmGlow, drawLampGlow } from '../render/helperArt.js';
import { petWait } from './wellbeing.js';
import { drawTreasure } from './treasures.js';

const SNAIL_SHELLS = [{}, { shell2: '#ff9ec7', shell: '#c2477f' }, { shell2: '#8fe3d0', shell: '#2f8f8a' }];
const XP_HELPER = 10;
/** Auto-feeder: feeds from this hunger on (fish above 50 are too hungry to breed), pieces per check, seconds between treats. */
export const FEED_FROM = 35;
const FEED_MOST = 24, TREAT_EVERY = 120, FLAKE = 14, FEEDER_Y = 112;

export class HelperSystem {
  constructor(game) {
    this.game = game;
    game.helpers = this;
    game.systems.push(this);
    game.drawBehindFish.unshift((ctx, t) => this.drawBehind(ctx, t)); // under the eggs
    game.drawAboveFish.push((ctx, t) => this.drawAbove(ctx, t));
    game.drawOnGlass.push((ctx, t) => this.drawGlass(ctx, t));
    this.feederTimer = 3;
    this.feeder = { x: null, shake: 0, jobs: [], fedAt: 0, treatT: 0 };
    this.crab = { x: 300, dir: 1, walk: 0, target: null, pause: 0, blink: 0 };
    this.snails = [[500, 300], [900, 500], [250, 600]].map(([x, y]) => ({ x, y, ang: 0, goal: null }));
    this.shrimp = { x: 200, y: 600, vx: 0, target: null, stay: 0, timer: 5, flick: 0, facing: 1 };
    this.star = { x: 420, y: 560, target: null, stay: 0, timer: 5, stroke: 0, facing: 1 };
    this.octo = { timer: 20, wave: 0, blink: 0 };
    this.nurse = { x: 160, y: 200, target: null, timer: 6, facing: 1 };
    this.bubbler = { timer: 60, puff: 0 };
    this.rings = [];
    this.sparkles = [];
    game.events.on('state:loaded', () => this.settleIn());
    game.events.on('treasure:collected', (t, quiet) => { if (!quiet) this.onCollected(t); });
  }

  get state() { return this.game.state; }

  /** Another tank is on screen: its own helpers start fresh, nothing carries over. */
  settleIn() {
    const w = this.game.renderer?.worldW || 1600;
    this.feederTimer = 3;
    Object.assign(this.feeder, { x: null, shake: 0, jobs: [], fedAt: 0, treatT: 0 });
    Object.assign(this.crab, { x: rand(200, w - 200), target: null, pause: 0, wander: null });
    for (const s of this.snails) this.placeSnail(s);
    Object.assign(this.shrimp, { target: null, stay: 0, timer: 5 });
    Object.assign(this.star, { target: null, stay: 0, timer: 5, stroke: 0 });
    this.octo.timer = 20;
    Object.assign(this.nurse, { target: null, timer: 6 });
    this.bubbler.timer = 60;
    this.rings.length = 0; this.sparkles.length = 0;
  }

  // ---------- ownership ----------

  rec(id) { return this.state.helpers?.[id] || null; }
  ownedTier(id) { return this.rec(id)?.tier || 0; }
  /** Active tier: 0 when not owned or switched off. */
  tier(id) {
    const r = this.rec(id);
    if (!r || !r.on) return 0;
    const need = HELPER_BY_ID[id]?.needs;
    if (need && !this.tier(need)) return 0;
    return r.tier;
  }
  tierDef(id) { const k = this.tier(id); return k ? HELPER_BY_ID[id].tiers[k - 1] : null; }
  opt(id, key) {
    const r = this.rec(id), def = HELPER_BY_ID[id].options?.find((o) => o.id === key);
    return r?.opts?.[key] ?? !!def?.def;
  }

  /** The next tier to buy, or null when maxed. */
  nextTier(id) {
    const h = HELPER_BY_ID[id];
    return h.tiers[this.ownedTier(id)] || null;
  }

  buy(id) {
    const h = HELPER_BY_ID[id], next = this.nextTier(id), tank = this.game.tank;
    if (!next) return false;
    const why = tank.cannotAfford(next.price, next.level);
    if (why) return tank.fail(why);
    tank.pay(next.price);
    const st = this.state;
    const r = st.helpers[id] || (st.helpers[id] = { tier: 0, on: true, opts: {} });
    r.tier++;
    r.on = true;
    this.game.xp(XP_HELPER);
    const first = r.tier === 1;
    this.game.toasts.show(first ? `${h.name} joined ${activeName(st)}! ${h.desc}` : `${h.name} upgraded: ${next.effect.toLowerCase()}.`, { icon: 'star', tone: 'good', kind: 'quiet' });
    if (id === 'snail' && first) this.placeSnail(this.snails[0]);
    this.game.events.emit('helper:bought', id, r.tier);
    this.game.events.emit('upgrade:bought', id);
    this.game.events.emit('save:request');
    return true;
  }

  setOn(id, on) {
    const r = this.rec(id);
    if (!r) return;
    r.on = !!on;
    this.game.events.emit('save:request');
  }

  setOpt(id, key, val) {
    const r = this.rec(id);
    if (!r) return;
    r.opts = { ...r.opts, [key]: !!val };
    this.game.events.emit('save:request');
  }

  // ---------- effects read by other systems ----------

  filterFactor() { return this.tierDef('filter')?.filter || 1; }
  comfortBonus() { return this.tierDef('lamp')?.comfort || 0; }
  eggSpeed() { return this.tierDef('incubator')?.speed || 1; }

  // ---------- simulation ----------

  update(dt, simDt, t) {
    if (dt <= 0) return;
    const game = this.game;
    if (game.wellbeing) game.wellbeing.filter = this.filterFactor();
    const busy = !!game.minigames?.active; // creatures stay out of the way during games
    this.updateFeeder(dt);
    if (this.tier('crab') && !busy) this.updateCrab(dt, t);
    if (this.tier('snail') && !game.wellbeing?.wiping) this.updateSnails(dt, simDt);
    if (this.tier('shrimp') && !busy) this.updateShrimp(dt, t);
    if (this.tier('starfish') && !busy) this.updateStarfish(dt, t);
    if (this.tier('octopus') && !busy) this.updateOctopus(dt);
    if (this.tier('nurse') && !busy) this.updateNurse(dt);
    if (this.tier('bubbler')) this.updateBubbler(dt);
    if (this.tier('alarm')) this.updateAlarm();
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      r.y -= 60 * dt;
      if (r.t > 3) this.rings.splice(i, 1);
    }
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.t += dt;
      s.y -= 20 * dt;
      if (s.t > 1) this.sparkles.splice(i, 1);
    }
  }

  /** Where the feeder hangs when it is not sliding: left of the filter, clear of the buttons. */
  feederHome() { return this.game.renderer.worldW - 480; }

  updateFeeder(dt) {
    const def = this.tierDef('feeder'), fd = this.feeder;
    if (!def) { fd.jobs = []; return; }
    const home = this.feederHome(), job = fd.jobs[0];
    fd.x ??= home;
    fd.shake = Math.max(0, fd.shake - dt);
    fd.treatT = Math.max(0, fd.treatT - dt);
    // with the smart timer it slides to each hungry fish in turn
    const to = job && job.slide ? job.x : home;
    fd.x += clamp(to - fd.x, -900 * dt, 900 * dt);
    if (job && Math.abs(to - fd.x) < 5) { fd.jobs.shift(); this.dropFrom(job); }
    this.feederTimer -= dt;
    if (this.feederTimer > 0) return;
    this.feederTimer = def.every;
    this.planFeeding();
  }

  /** Decide who gets food now: the hungriest first, as much as they need. */
  planFeeding() {
    const game = this.game, st = this.state, fd = this.feeder, w = game.renderer.worldW;
    const hungry = st.fish.filter((f) => f.hunger >= FEED_FROM).sort((a, b) => b.hunger - a.hunger);
    if (!hungry.length) return;
    // food still sinking counts as given; what lies on the sand doesn't
    let left = FEED_MOST - (game.food.items || []).filter((p) => !p.landed).length;
    const slide = this.tier('timer') > 0;
    let treat = null;
    if (this.tier('feeder') >= 2 && this.opt('feeder', 'premium') && fd.treatT <= 0) {
      const have = Object.keys(st.foods || {}).filter((k) => st.foods[k] > 0 && PREMIUM_BY_ID[k]);
      if (have.length && game.tank.usePortion(have[0])) { treat = have[0]; fd.treatT = TREAT_EVERY; }
    }
    fd.jobs = [];
    for (const f of hungry) {
      if (left <= 0) break;
      const n = Math.min(left, treat ? 2 : Math.ceil((f.hunger - 8) / FLAKE)), x = clamp(f.m?.x ?? w / 2, 60, w - 60);
      left -= n;
      fd.jobs.push({ x, n, slide, type: treat && fd.jobs.length < 3 ? treat : 'flakes' });
    }
    if (!fd.jobs.length) return;
    fd.fedAt = Date.now();
    if (!slide) { for (const j of fd.jobs) this.dropFrom(j); fd.jobs = []; }
    game.events.emit('autofeeder:fed', hungry.length);
  }

  dropFrom(job) {
    const fd = this.feeder;
    fd.shake = 0.8;
    this.game.food.drop(fd.x ?? this.feederHome(), FEEDER_Y, job.type, job.n, true, job.slide ? null : job.x);
  }

  /** What the shop card says about the feeder right now, or ''. */
  feederStatus() {
    if (!this.tier('feeder')) return '';
    const worst = Math.max(0, ...this.state.fish.map((f) => f.hunger)), ago = (Date.now() - this.feeder.fedAt) / 1000;
    if (worst < FEED_FROM) return 'Everyone is full';
    return this.feeder.fedAt ? (ago < 60 ? 'Fed just now' : `Last fed ${formatDuration(ago)} ago`) : 'About to feed';
  }

  updateCrab(dt, t) {
    const c = this.crab, st = this.state, w = this.game.renderer.worldW;
    const speed = this.tierDef('crab').speed;
    c.blink = Math.max(0, c.blink - dt * 6);
    if (Math.random() < dt / 3) c.blink = 1;
    if (c.pause > 0) { c.pause -= dt; return; }
    if (c.target && !st.treasures.includes(c.target)) c.target = null;
    if (!c.target) {
      let best = null, bd = Infinity;
      for (const tr of st.treasures) {
        if (!tr.landed) continue;
        const d = Math.abs(tr.xf * w - c.x);
        if (d < bd) { bd = d; best = tr; }
      }
      c.target = best;
    }
    const tx = c.target ? c.target.xf * w : (c.wander ??= rand(100, w - 100));
    const dx = tx - c.x;
    if (Math.abs(dx) < 6) {
      if (c.target) {
        this.game.collectTreasure(c.target);
        c.target = null;
        c.pause = 0.5;
        this.state.stats.crabbed = (this.state.stats.crabbed || 0) + 1;
      } else {
        c.wander = null;
        c.pause = rand(1.5, 4);
      }
      return;
    }
    c.dir = Math.sign(dx);
    const v = (c.target ? speed : speed * 0.4) * dt;
    c.x += c.dir * Math.min(Math.abs(dx), v);
    c.walk += dt * (c.target ? 1.2 : 0.6);
  }

  /** How many snails the player has (0 when none). */
  snailCount() { const r = this.rec('snail'); return r ? clamp(r.count || 1, 1, this.snails.length) : 0; }
  /** The snails at work now. */
  activeSnails() { return this.tier('snail') ? this.snails.slice(0, this.snailCount()) : []; }
  /** Price of one more snail, or null. */
  nextSnail() { const n = this.snailCount(); return (n && HELPER_BY_ID.snail.more[n - 1]) || null; }

  addSnail() {
    const price = this.nextSnail(), tank = this.game.tank;
    if (!price) return false;
    const why = tank.cannotAfford(price);
    if (why) return tank.fail(why);
    tank.pay(price);
    const r = this.rec('snail');
    r.count = this.snailCount() + 1;
    r.on = true;
    this.game.xp(XP_HELPER);
    this.placeSnail(this.snails[r.count - 1]);
    this.game.toasts.show(`Another snail joined! You now have ${r.count} snails cleaning the glass.`, { icon: 'star', tone: 'good', kind: 'quiet' });
    this.game.events.emit('upgrade:bought', 'snail');
    this.game.events.emit('save:request');
    return true;
  }

  placeSnail(s) { s.x = rand(200, (this.game.renderer?.worldW || 1600) - 200); s.y = rand(200, 600); s.goal = null; }

  updateSnails(dt, simDt) {
    const st = this.state, clean = st.cleanliness ?? 100, snails = this.activeSnails(), def = this.tierDef('snail');
    if (clean < 100) st.cleanliness = Math.min(100, clean + def.clean * snails.length * (simDt / 60));
    const patches = this.game.wellbeing?.algae?.alive || [];
    for (const s of snails) {
      if (!patches.includes(s.goal)) {
        // the nearest patch no other snail is heading for; none left: rest
        const free = patches.filter((b) => !snails.some((o) => o !== s && o.goal === b)), far = (b) => Math.hypot(b.x - s.x, b.y - s.y);
        s.goal = free.length ? free.reduce((p, q) => (far(q) < far(p) ? q : p)) : null;
      }
      if (!s.goal) continue;
      const dx = s.goal.x - s.x, dy = s.goal.y - s.y, d = Math.hypot(dx, dy), step = Math.min(d, (60 + def.clean * 4) * dt);
      if (d < 4) continue;
      s.x += (dx / d) * step;
      s.y += (dy / d) * step;
      s.ang = Math.atan2(dy, dx);
    }
  }

  updateShrimp(dt, t) {
    const sh = this.shrimp, st = this.state, def = this.tierDef('shrimp'), w = this.game.renderer.worldW;
    sh.flick = Math.max(0, sh.flick - dt * 3);
    if (sh.target && !this.game.fishById(sh.target.id)) sh.target = null;
    if (!sh.target) {
      sh.timer -= dt;
      if (sh.timer <= 0) {
        sh.timer = def.every;
        const bored = st.fish.filter((f) => (f.fun ?? 50) < def.upTo && !f.m.goalBy).sort((a, b) => a.fun - b.fun)[0];
        if (bored) { sh.target = bored; sh.stay = 0; }
      }
      // idle near the bottom left, among the plants
      this.swimShrimp(w * 0.2 + Math.sin(t * 0.3) * 80, SAND_Y - 90 + Math.sin(t * 0.8) * 20, 50, dt);
      return;
    }
    const f = sh.target, m = f.m;
    const hx = m.x - m.facing * 20 * m.size + 40, hy = m.y - 30 * m.size;
    const d = this.swimShrimp(hx, hy, 170, dt);
    if (d < 40) {
      sh.stay += dt;
      if (Math.random() < dt * 5) this.sparkles.push({ x: m.x + rand(-30, 30), y: m.y + rand(-20, 20), t: 0 });
      if (sh.stay > 2.5) {
        const room = def.upTo - (f.fun ?? 50);
        if (room > 0) addFun(f, Math.min(8, room), this.game.events);
        f.m.pulse = 1;
        sh.target = null;
      }
    } else if (sh.stay === 0 && Math.random() < dt * 0.05) sh.target = null; // gave up chasing
  }

  /** The starfish may pet this fish: it is free, its last pet is long enough ago, and you aren't looking at it to pet it yourself. */
  canCuddle(f) {
    return petWait(f) <= 0 && this.game.panel?.fish !== f && !['court', 'hunt', 'flee', 'trip'].includes(f.m.goalBy);
  }

  updateStarfish(dt, t) {
    const s = this.star, st = this.state;
    s.timer -= dt;
    if (s.target && (!this.game.fishById(s.target.id) || !this.canCuddle(s.target))) { s.target = null; s.stay = 0; }
    if (!s.target && s.timer <= 0) {
      s.target = st.fish.filter((f) => this.canCuddle(f)).sort((a, b) => (a.friendship || 0) - (b.friendship || 0))[0] || null;
      s.stay = 0;
      s.timer = s.target ? this.tierDef('starfish').every : 2; // nobody to pet: look again soon
    }
    s.stroke = damp(s.stroke, s.stay > 0 ? 1 : 0, 6, dt);
    if (!s.target) {
      // idle in the open water on the right
      this.glide(s, this.game.renderer.worldW * 0.72 + Math.sin(t * 0.25) * 90, SAND_Y - 130 + Math.sin(t * 0.7) * 22, 60, dt);
      return;
    }
    const f = s.target, m = f.m;
    const d = this.glide(s, m.x - m.facing * 12 * m.size, m.y - 34 * m.size - 26, 260, dt);
    if (d > 45 && !s.stay) return;
    s.stay += dt;
    s.facing = m.facing;
    if (s.stay < 1.8) return;
    this.game.wellbeing.pet(f, { by: 'starfish' });
    s.target = null;
    s.stay = 0;
  }

  /** Move a floating helper towards a place; returns how far it was. */
  glide(o, tx, ty, speed, dt) {
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (d > 2) {
      const step = Math.min(d, speed * dt);
      o.x += (dx / d) * step;
      o.y += (dy / d) * step;
      if (Math.abs(dx) > 6) o.facing = Math.sign(dx);
    }
    return d;
  }

  swimShrimp(tx, ty, speed, dt) {
    const sh = this.shrimp;
    const dx = tx - sh.x, dy = ty - sh.y, d = Math.hypot(dx, dy);
    if (d > 2) {
      const step = Math.min(d, speed * dt);
      sh.x += (dx / d) * step;
      sh.y += (dy / d) * step;
      if (Math.abs(dx) > 4) sh.facing = Math.sign(dx);
      if (d > 30 && Math.random() < dt * 3) sh.flick = 1;
    }
    return d;
  }

  updateOctopus(dt) {
    const o = this.octo, game = this.game, st = this.state;
    o.wave = Math.max(0, o.wave - dt * 0.8);
    o.blink = Math.max(0, o.blink - dt * 6);
    if (Math.random() < dt / 4) o.blink = 1;
    o.timer -= dt;
    if (o.timer > 0) return;
    o.timer = this.tierDef('octopus').every;
    const br = game.breeding;
    if (br.pairing || br.courtships.length) return;
    const c = this.findCouple();
    if (!c) return;
    o.wave = 1;
    br.beginCourtship(c.a, c.b);
    game.toasts.show(`The octopus introduced ${c.a.name} and ${c.b.name}.`, { icon: 'heart', topic: 'love' });
    st.stats.matched = (st.stats.matched || 0) + 1;
  }

  /** A couple the octopus may bring together, following its options: { a, b } or null. `ok`: an extra condition for both. */
  findCouple(ok = () => true) {
    const st = this.state, starred = this.opt('octopus', 'starred'), room = this.opt('octopus', 'room');
    if (fishCapacity(st) - st.fish.length - st.eggs.length < (room ? 3 : 1)) return null; // "keep 2 spaces free"
    const may = (f) => (!starred || f.starred) && ok(f);
    for (const a of st.fish) {
      if (!may(a) || !breedStatus(a).ready) continue;
      const partners = readyPartners(st, a).filter(may);
      if (partners.length) return { a, b: pick(partners) };
    }
    return null;
  }

  updateNurse(dt) {
    const n = this.nurse, game = this.game, st = this.state, w = game.renderer.worldW;
    const hosp = game.hospital;
    if (n.target && !game.fishById(n.target.id)) n.target = null;
    if (!n.target) {
      n.timer -= dt;
      if (n.timer <= 0) {
        n.timer = 8;
        if (hosp && hosp.medicineFor) n.target = st.fish.find((f) => f.illness && hosp.medicineFor(f)) || null;
      }
      this.moveNurse(w * 0.12, 260 + Math.sin(performance.now() / 1500) * 30, 40, dt);
      return;
    }
    const f = n.target;
    const d = this.moveNurse(f.m.x - f.m.facing * 10, f.m.y - 70, 120, dt);
    if (d < 20) {
      for (let k = 0; k < 6; k++) this.sparkles.push({ x: f.m.x + rand(-30, 30), y: f.m.y + rand(-20, 20), t: 0, plus: true });
      hosp?.treat?.(f, { by: 'nurse' });
      n.target = null;
    }
  }

  moveNurse(tx, ty, speed, dt) {
    return this.glide(this.nurse, tx, ty, speed, dt);
  }

  updateBubbler(dt) {
    const b = this.bubbler, def = this.tierDef('bubbler'), game = this.game, st = this.state;
    b.puff = Math.max(0, b.puff - dt * 1.5);
    b.timer -= dt;
    if (b.timer > 0) return;
    b.timer = def.every;
    b.puff = 1;
    const x = this.diverX(), y = SAND_Y - 40;
    for (let i = 0; i < 3 + this.tier('bubbler'); i++) this.rings.push({ x: x + rand(-6, 6), y: y - i * 40, t: -i * 0.35, r: rand(16, 26) });
    for (let k = 0; k < 14; k++) game.particles.spawnBubble(x + rand(-10, 10), y, rand(2, 6), k * 0.05);
    for (const f of st.fish) if ((f.fun ?? 50) < 85) addFun(f, def.fun, game.events);
    game.events.emit('helper:bubbles');
  }

  updateAlarm() {
    const st = this.state, speed = this.eggSpeed();
    for (const e of st.eggs) {
      if (e.alarmed || e.progress >= 1) continue;
      const left = ((1 - e.progress) * e.hatchMin * 60) / speed;
      if (left <= 25) {
        e.alarmed = true;
        const sp = SPECIES_BY_ID[e.parentSpecies];
        this.game.toasts.show(`Egg alarm: a ${sp?.name || 'baby fish'} egg is about to hatch!`, { icon: 'sprout', topic: 'eggSoon' });
        this.game.events.emit('helper:alarm');
      }
    }
  }

  onCollected(t) {
    if (!this.tier('sorter') || !this.opt('sorter', t.kind)) return;
    const coins = this.game.sellItem(t.kind, 1);
    if (coins) this.game.treasures.floaters.push({ text: `+${coins}`, x: t.xf * this.game.renderer.worldW, y: t.y - 50, t: 0, kind: 'coin' });
  }

  diverX() { return this.game.renderer.worldW * 0.66; }
  octoX() { return this.game.renderer.worldW * 0.3; }

  // ---------- drawing ----------

  drawBehind(ctx, t) {
    const game = this.game, w = game.renderer.worldW;
    const inc = this.tier('incubator');
    if (inc) for (const e of this.state.eggs) drawWarmGlow(ctx, e.xf * w, e.y, t, inc);
    if (this.tier('filter')) {
      ctx.save(); ctx.translate(w - 270, 26); ctx.scale(1.2, 1.2); drawFilter(ctx, t); ctx.restore();
    }
    if (this.tier('feeder')) {
      ctx.save(); ctx.translate(this.feeder.x ?? this.feederHome(), 0); drawFeeder(ctx, t, { shake: this.feeder.shake, slides: this.tier('timer') > 0, w, x: this.feeder.x ?? this.feederHome() }); ctx.restore();
    }
    if (this.tier('bubbler')) {
      ctx.save(); ctx.translate(this.diverX(), SAND_Y + 2); ctx.scale(1.3, 1.3); drawDiver(ctx, t, { puff: this.bubbler.puff }); ctx.restore();
    }
    if (this.tier('octopus')) {
      ctx.save(); ctx.translate(this.octoX(), SAND_Y + 4); ctx.scale(1.4, 1.4); drawOctopus(ctx, t, this.octo); ctx.restore();
    }
    if (this.tier('crab')) {
      const c = this.crab;
      const carry = c.target && Math.abs(c.target.xf * w - c.x) < 30 ? (g, x, y) => drawTreasure(g, c.target.kind, x, y, 0.6, t) : null;
      ctx.save(); ctx.translate(c.x, SAND_Y + 22); ctx.scale(c.dir * 1.3, 1.3); drawCrab(ctx, t, { walk: c.walk, blink: c.blink, carry }); ctx.restore();
    }
  }

  drawAbove(ctx, t) {
    const w = this.game.renderer.worldW;
    if (this.tier('shrimp')) {
      const sh = this.shrimp;
      ctx.save(); ctx.translate(sh.x, sh.y); ctx.scale(sh.facing * 1.15, 1.15); drawShrimp(ctx, t, { flick: sh.flick }); ctx.restore();
    }
    if (this.tier('starfish')) {
      const s = this.star;
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.facing * 1.15, 1.15); drawStarfish(ctx, t, { stroke: s.stroke }); ctx.restore();
    }
    if (this.tier('nurse')) {
      const n = this.nurse;
      ctx.save(); ctx.translate(n.x, n.y + Math.sin(t * 1.3) * 5); ctx.scale(n.facing * 1.3, 1.3); drawNurse(ctx, t); ctx.restore();
    }
    for (const r of this.rings) {
      if (r.t < 0) continue;
      const k = r.t / 3;
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(r.x + Math.sin(r.t * 2) * 10, r.y, r.r * (1 + k * 1.5), r.r * 0.45 * (1 + k * 1.5), 0, 0, TAU); ctx.stroke();
    }
    for (const s of this.sparkles) {
      const a = 1 - s.t;
      if (s.plus) {
        ctx.fillStyle = `rgba(255,90,120,${a})`;
        ctx.fillRect(s.x - 5, s.y - 1.5, 10, 3); ctx.fillRect(s.x - 1.5, s.y - 5, 3, 10);
      } else {
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU, rr = i % 2 ? 2 : 6; ctx.lineTo(s.x + Math.cos(ang) * rr, s.y + Math.sin(ang) * rr); }
        ctx.closePath(); ctx.fill();
      }
    }
    const lamp = this.tier('lamp');
    if (lamp) drawLampGlow(ctx, w, t, lamp);
  }

  drawGlass(ctx, t) {
    this.activeSnails().forEach((s, i) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      const left = Math.cos(s.ang) < 0;
      ctx.scale(left ? -1.3 : 1.3, 1.3);
      ctx.rotate(left ? Math.PI - s.ang : s.ang);
      drawSnail(ctx, t + i * 1.7, SNAIL_SHELLS[i]);
      ctx.restore();
    });
  }
}

export { HELPERS };
