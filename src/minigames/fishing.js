/**
 * Fishing pond: a deep-line fishing trip with five casts.
 *  1. Tap where to cast. The hook sinks; hold and drag to steer it past the
 *     fish you don't want. At the end of the line it comes up again.
 *  2. A bite: hold to reel, let go while the fish pulls. A line that is too
 *     tight snaps, one that hangs loose lets the fish slip off.
 * Better rods reach deeper water with other fish. The catch book keeps the
 * biggest of every kind. Wild fish can move into your tank.
 */
import { Adventure, FONT } from './adventure.js';
import { rand, pick } from '../core/rng.js';
import { clamp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { drawPondWater, drawShore, drawHook, drawJunk, drawJelly, drawTension } from '../render/pondArt.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { DECOR_ITEMS, DECOR_BY_TYPE } from '../data/decor.js';
import { TREASURES } from '../data/economy.js';
import { LAYERS, LAYER_H, RODS, CASTS, POND_FISH, layerOf, pondPool, rollSize, cmOf, scoreOf, releaseCoins, normalizePond, noteCatch, nextRod, buyRod, metres, layerAt } from '../data/pond.js';
import { choiceDialog } from '../ui/dialogs.js';
import { drawPortrait } from '../ui/portrait.js';
import { tankFull, activeIndex } from '../sim/tanks.js';
import { ICONS } from '../ui/icons.js';

const JUNK = [{ id: 'boot', name: 'An old boot' }, { id: 'can', name: 'A rusty can' }, { id: 'weed', name: 'A clump of weed' }];
const TOP = 330;                 // the water surface on screen while the camera is up
const WAIT = 2;                  // seconds at the end of the line
export const FIGHTS = { calm: { every: [1.1, 2], long: [0.6, 1] }, jumpy: { every: [0.6, 1.2], long: [0.35, 0.6] }, strong: { every: [1.3, 2.2], long: [1.1, 1.7] } };

/** Things and fish between the surface and the end of the line. */
export function stockPond(rod, level, W, r = Math.random) {
  const out = [], between = (a, b) => a + r() * (b - a), one = (list) => list[Math.floor(r() * list.length)];
  for (let L = 0; L <= rod; L++) {
    const pool = pondPool(L, level);
    for (let i = 0; i < 7; i++) {
      const sp = one(pool), size = rollSize(r), dir = r() < 0.5 ? 1 : -1;
      out.push({ kind: 'fish', speciesId: sp.id, layer: L, size, cm: cmOf(sp, size), shiny: r() < 0.02, morph: Math.floor(r() * 3), x: between(90, W - 90), y: Math.max(110, (L + (i + 0.35 + r() * 0.5) / 7) * LAYER_H), vx: dir * between(45, 90 + L * 18), ph: r() * TAU, r: 26 + 16 * Math.min(1.8, sp.adultSize * size) });
    }
    const things = [['junk', 1], ['junk', L < 2 ? 0.6 : 0.3], ['coins', 0.8], ['item', 0.45], ['pearl', 0.05 + L * 0.02], ['decor', 0.035], ['jelly', L ? 0.9 : 0], ['jelly', L > 1 ? 0.7 : 0]];
    for (const [kind, p] of things) if (r() < p) out.push({ kind, layer: L, x: between(110, W - 110), y: (L + between(0.2, 0.95)) * LAYER_H, vx: kind === 'jelly' ? between(-26, 26) : between(-12, 12), ph: r() * TAU, r: 34, junk: one(JUNK), n: Math.round(between(9, 20) * (1 + L * 0.5)), item: L > 1 ? one(['gem', 'glowstone']) : one(['shell', 'glowstone']) });
  }
  return out;
}

export class Fishing extends Adventure {
  static id = 'fishing';
  static title = 'Fishing pond';
  static blurb = 'Steer your hook past the small ones, down to the big ones. Better rods reach deeper water.';
  static howTo = 'Tap the water to cast, then hold and drag to steer the hook. When a fish bites, hold to reel it in, and let go while it pulls: a line that is too tight snaps! Five casts. Wild fish can join your tank.';
  static unlockLevel = 1;
  static solo = false;
  static showCoins = true;
  static pay = 2;
  static tab = 'trips';
  static cannotStart() { return null; }

  begin() {
    this.state.pond = this.state.pond || normalizePond(null);
    this.coins = 0; this.pops = []; this.bits = [];
    this.casts = CASTS; this.cam = 0; this.caught = []; this.haul = []; this.things = [];
    this.book = false; this.touch = null; this.records = 0;
    this.phase = 'dock';                  // dock | aim | sink | wait | rise | fight | landed
    this.hook = { x: this.worldW * 0.5, y: 0 };
    this.hint = '';
  }
  get rod() { return RODS[this.state.pond.rod]; }
  get reach() { return (this.state.pond.rod + 1) * LAYER_H; }
  participants() { return []; }
  starThresholds() { const p = LAYERS[this.state.pond?.rod || 0].points; return [1.6, 3.2, 4.7].map((k) => Math.round(k * p)); }

  // ---------- the jetty ----------
  rodRect(i) { const W = this.worldW, w = Math.min(300, (W - 90) / 4 - 22); return { x: W / 2 + (i - 1.5) * (w + 22) - w / 2, y: 250, w, h: 300 }; }
  get castButton() { return { x: this.worldW / 2 + 20, y: 610, w: 330, h: 110 }; }
  get bookButton() { return { x: this.worldW / 2 - 350, y: 610, w: 330, h: 110 }; }
  onDock(w) {
    const hit = (r) => w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h;
    if (this.book) { this.book = false; this.emit('minigame:pop'); return; }
    if (hit(this.bookButton)) { this.book = true; this.emit('minigame:pop'); return; }
    if (hit(this.castButton)) { this.phase = 'aim'; this.hint = 'Tap the water to cast'; this.emit('minigame:pop'); return; }
    const n = nextRod(this.state);
    if (n && hit(this.rodRect(n.index))) {
      if (buyRod(this.state)) { this.emit('helper:bought'); this.game.events.emit('save:request'); } else this.emit('minigame:bonk');
    }
  }

  // ---------- fishing ----------
  down(w) {
    if (this.phase === 'dock') { this.onDock(w); return; }
    this.touch = { x: w.x };
    if (this.phase === 'aim') {
      this.casts--;
      this.hook = { x: clamp(w.x, 60, this.worldW - 60), y: 0 };
      this.things = stockPond(this.state.pond.rod, this.state.player.level, this.worldW);
      this.phase = 'sink'; this.hint = 'Hold and drag to steer the hook'; this.empty = false;
      this.emit('minigame:splash');
      this.touch = null;
    }
  }
  move(w) { if (this.touch) this.touch.x = w.x; }
  up() { this.touch = null; }

  touches(o) { return Math.hypot(o.x - this.hook.x, o.y - this.hook.y) < o.r + 14; }
  steerHook(dt, vmax) {
    if (this.touch) this.hook.x += clamp((this.touch.x - this.hook.x) * 7, -vmax, vmax) * dt;
    this.hook.x = clamp(this.hook.x, 40, this.worldW - 40);
  }

  bite(o) {
    this.things.splice(this.things.indexOf(o), 1);
    if (o.kind === 'jelly') {
      this.emit('minigame:bonk'); this.popAt(o.x, o.y - 40, 'Zap!', '#ffd0ff'); this.burst(o.x, o.y, '#e6b3ff', 14);
      this.zapped = 0.9;
      return;
    }
    if (o.kind !== 'fish') { this.carry = o; this.phase = 'rise'; this.fast = true; this.hint = ''; this.emit('minigame:point'); this.popAt(o.x, o.y - 40, 'Got something!'); return; }
    const sp = SPECIES_BY_ID[o.speciesId], style = o.size > 1.2 || sp.adultSize > 1.25 ? 'strong' : sp.speed >= 65 ? 'jumpy' : 'calm';
    this.fight = { o, style, tension: 0.35, pull: 0, warn: 0, next: rand(0.5, 1), slack: 0, power: clamp(0.75 + 0.35 * sp.adultSize * o.size, 0.8, 1.5) };
    this.phase = 'fight'; this.touch = null;
    this.hint = '';
    this.emit('minigame:tick'); this.emit('fishing:bite'); this.popAt(o.x, o.y - 50, 'A bite!', '#ffe680');
  }

  stepFight(dt) {
    const F = this.fight, R = this.rod, S = FIGHTS[F.style], hold = !!this.touch;
    if (F.pull > 0) { F.pull -= dt; if (F.pull <= 0) F.next = rand(...S.every); }
    else if (F.warn > 0) { F.warn -= dt; if (F.warn <= 0) F.pull = rand(...S.long) * (0.4 + 0.6 * Math.max(0, 1 - (F.t || 0) / 16)); }
    else if ((F.next -= dt) <= 0) { F.warn = 0.38; this.emit('minigame:tick'); }
    const pulling = F.pull > 0, fresh = Math.max(0, 1 - (F.t = (F.t || 0) + dt) / 16); // a fish tires
    F.tension += (hold ? (pulling ? 1.0 : 0.15) * F.power / R.line : pulling ? -0.12 : -0.42) * dt;
    this.hook.y += (hold ? (pulling ? -R.reel * 0.15 : -R.reel / Math.sqrt(F.power)) : R.reel * fresh * (pulling ? 0.45 * F.power : 0.15)) * dt;
    this.hook.y = clamp(this.hook.y, 0, this.reach + 60);
    this.hook.x = clamp(this.hook.x + Math.sin(this.time * (pulling ? 9 : 3)) * (pulling ? 170 : 50) * dt, 60, this.worldW - 60);
    F.slack = F.tension <= 0 ? F.slack + dt : 0;
    F.tension = Math.max(0, F.tension);
    if (F.tension >= 1) this.lose('The line snapped!'); else if (F.slack > 1.8) this.lose('It slipped off!');
    else if (this.hook.y <= 0) this.land(F.o);
  }
  lose(text) {
    this.emit('minigame:miss'); this.popAt(this.hook.x, this.hook.y - 60, text, '#ffd0d0');
    this.burst(this.hook.x, this.hook.y, '#d8f4ff', 12);
    this.fight = null; this.phase = 'rise'; this.fast = true; this.empty = true; this.hint = '';
  }

  /** A catch reaches the surface: it counts right away, so stopping early keeps it. */
  land(o) {
    const st = this.state;
    let text = '', sub = '', pts = 1;
    this.fight = null; this.carry = null;
    if (o.kind === 'fish') {
      const sp = SPECIES_BY_ID[o.speciesId], first = !st.pond.book[o.speciesId], record = noteCatch(st, o.speciesId, o.cm);
      pts = scoreOf(o.layer, o.size, o.shiny); this.caught.push(o);
      text = `${o.shiny ? 'Golden ' : ''}${sp.name}, ${o.cm} cm`; sub = first ? 'New in your catch book!' : record ? 'Your biggest one yet!' : o.size > 1.25 ? 'What a giant!' : '';
      if (record) { this.records++; pts += 5; }
    } else if (o.kind === 'junk') { this.addCoins(1); text = o.junk.name; sub = '+1 coin'; }
    else if (o.kind === 'coins') { this.addCoins(o.n); pts = Math.round(o.n / 3); text = `A pouch of ${o.n} coins`; }
    else if (o.kind === 'item') { st.inventory[o.item] = (st.inventory[o.item] || 0) + 1; pts = Math.round(LAYERS[o.layer].points * 0.7); text = TREASURES[o.item].name; sub = 'In your bag'; this.haul.push(`${ICONS.bag || ICONS.star} ${text} (in your bag)`); }
    else if (o.kind === 'pearl') { st.player.pearls++; pts = LAYERS[o.layer].points; text = 'A pearl!'; this.haul.push(`${ICONS.pearl || ICONS.star} A pearl`); }
    else {
      const type = pick(DECOR_ITEMS.filter((d) => !d.trophy && d.level <= Math.max(2, st.player.level) && !d.price.pearls && !['themed', 'water'].includes(d.category))).type;
      st.decorStore[type] = (st.decorStore[type] || 0) + 1; pts = LAYERS[o.layer].points; text = DECOR_BY_TYPE[type].name; sub = 'In Decorate, under Stored'; this.haul.push(`${ICONS.star} ${text} (in Decorate → Stored)`);
    }
    this.score += pts;
    this.landed = { o, text, sub, pts, t: 0 };
    this.phase = 'landed'; this.hook.y = 0; this.hint = '';
    this.emit('minigame:point'); this.emit('minigame:splash');
    this.game.events.emit('fishing:caught', o);
  }

  nextCast() {
    this.landed = null; this.carry = null; this.things = []; this.touch = null;
    if (this.casts <= 0) { this.finished = true; return; }
    this.phase = 'aim'; this.hint = 'Tap the water to cast';
  }

  update(dt, t) {
    this.fade(dt);
    const W = this.worldW, H = this.hook, R = this.rod;
    for (const o of this.things) {
      o.x += o.vx * dt * (1 + 0.25 * Math.sin(this.time * 1.3 + o.ph));
      if (o.kind === 'jelly') o.y += Math.sin(this.time * 1.1 + o.ph) * 18 * dt;
      if (o.x < 60 || o.x > W - 60) { o.vx = -o.vx; o.x = clamp(o.x, 60, W - 60); }
    }
    this.zapped = Math.max(0, (this.zapped || 0) - dt);
    if (this.phase === 'sink') {
      if (!this.zapped) { this.steerHook(dt, 460); H.y += R.sink * dt; }
      if (H.y >= this.reach) { H.y = this.reach; this.phase = 'wait'; this.waitT = WAIT; this.hint = 'End of the line!'; }
    } else if (this.phase === 'wait') { this.steerHook(dt, 460); if ((this.waitT -= dt) <= 0) { this.phase = 'rise'; this.fast = false; this.hint = 'Coming up. Last chance for a bite!'; } }
    else if (this.phase === 'rise') {
      if (!this.zapped) { this.steerHook(dt, 460); H.y -= (this.fast ? 1500 : R.sink * 1.25) * dt; }
      if (H.y <= 0) { H.y = 0; if (this.carry) this.land(this.carry); else { this.popAt(H.x, 0, this.empty ? 'Better luck next time' : 'Nothing this time', '#d8f4ff'); this.nextCast(); } }
    } else if (this.phase === 'fight') this.stepFight(dt);
    else if (this.phase === 'landed') { this.landed.t += dt; if (this.landed.t > 1.9) this.nextCast(); }
    if (dt > 0 && !this.zapped && !this.carry && !this.empty && ['sink', 'wait', 'rise'].includes(this.phase)) { const o = this.things.find((q) => this.touches(q)); if (o) this.bite(o); }
    const want = ['sink', 'wait', 'rise', 'fight'].includes(this.phase) ? Math.max(0, H.y - (this.phase === 'fight' ? 230 : this.phase === 'rise' ? 300 : 30)) : 0;
    this.cam += (want - this.cam) * Math.min(1, dt * (this.fast && this.phase === 'rise' ? 14 : 7));
  }

  extraRewards() {
    const lines = [...super.extraRewards(), ...this.haul];
    if (this.caught.length) { const b = this.caught.reduce((a, o) => (o.cm > a.cm ? o : a)); lines.push(`${ICONS.heart} ${this.caught.length} wild fish, the biggest ${b.cm} cm`); }
    if (this.records) lines.push(`${ICONS.star} ${this.records} new size record${this.records > 1 ? 's' : ''}`);
    return lines;
  }

  /** Keep or release each fish that was caught. */
  async settle() {
    const game = this.game, st = this.state;
    for (const c of this.caught) {
      const sp = SPECIES_BY_ID[c.speciesId], full = tankFull(st, activeIndex(st)), n = releaseCoins(c.layer);
      const young = sp.unlockLevel > st.player.level + 3;
      const body = document.createElement('div');
      body.className = 'catch-card';
      body.innerHTML = '<canvas width="240" height="160"></canvas><p></p>';
      drawPortrait(body.querySelector('canvas'), sp, { shiny: c.shiny, morph: c.morph });
      body.querySelector('p').textContent = `A ${c.shiny ? 'golden ' : ''}${sp.name}, ${c.cm} cm. ${young ? `It is too wild for your lagoon until level ${sp.unlockLevel - 3}` : full ? 'This tank is full' : 'Keep it in your tank'}, ${young || full ? 'so let it swim free' : 'or let it swim free'} for ${n} coins${young || full ? '.' : '?'}`;
      const free = { label: `Release (+${n})`, value: 'release', ...(young || full ? { tone: 'primary' } : {}) };
      const choice = await choiceDialog({ title: c.shiny ? 'A golden catch!' : 'A wild fish!', body, choices: young || full ? [free] : [free, { label: 'Keep', value: 'keep', tone: 'primary' }], dismiss: 'release' });
      if (choice === 'keep' && !tankFull(st, activeIndex(st))) {
        const f = game.spawn(c.speciesId, { growth: rand(0.35, 0.8), shiny: c.shiny, hunger: 30, morph: c.morph });
        f.origin = 'caught';
        st.stats.caught = (st.stats.caught || 0) + 1;
        if (c.shiny) st.stats.shiny = (st.stats.shiny || 0) + 1;
        game.events.emit('fish:caught', f);
        game.toasts.show(`${f.name} the ${sp.name} joined your tank!`, { icon: 'heart', tone: 'good', now: true });
      } else { st.player.coins += n; st.stats.earned += n; }
    }
  }

  // ---------- drawing ----------
  draw(ctx, t) {
    const W = this.worldW, off = TOP - this.cam, H = this.hook, busy = ['sink', 'wait', 'rise', 'fight'].includes(this.phase);
    drawPondWater(ctx, W, this.cam - TOP, this.reach, t);
    ctx.save(); ctx.translate(0, off);
    const tip = drawShore(ctx, W, this.cam, t, { bend: this.fight ? this.fight.tension : 0, casts: this.casts });
    for (const o of this.things) if (o.y > this.cam - TOP - 120 && o.y < this.cam + WORLD_H - TOP + 120) this.drawThing(ctx, o, t);
    if (busy) {
      const tight = this.fight ? this.fight.tension : 0.2;
      ctx.strokeStyle = tight > 0.75 ? '#ffb3a6' : 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + H.x) / 2 + (1 - tight) * 40, H.y * 0.4, H.x, H.y - 18); ctx.stroke();
      if (this.fight) this.drawThing(ctx, { ...this.fight.o, x: H.x, y: H.y + 20, onHook: true }, t); else if (this.carry) this.drawThing(ctx, { ...this.carry, x: H.x, y: H.y + 24 }, t);
      if (!this.fight) drawHook(ctx, H.x, H.y, t, this.zapped > 0);
    }
    if (this.landed) {
      const q = Math.min(1, this.landed.t / 0.5), y = -Math.sin(q * Math.PI * 0.75) * 170;
      this.drawThing(ctx, { ...this.landed.o, x: W * 0.55, y, onHook: false, big: true }, t);
    }
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.5);
    ctx.restore();
    if (this.landed && this.landed.t > 0.25) {
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(6,40,60,0.72)'; ctx.fillRect(W * 0.55 - 330, 400, 660, this.landed.sub ? 150 : 104);
      ctx.fillStyle = '#fff'; ctx.font = `900 42px ${FONT}`; ctx.fillText(`${this.landed.text}  +${this.landed.pts}`, W * 0.55, 465, 630);
      ctx.fillStyle = '#ffe680'; ctx.font = `800 32px ${FONT}`; ctx.fillText(this.landed.sub, W * 0.55, 520, 630);
    }
    if (busy) this.drawDepth(ctx, W);
    if (this.fight) drawTension(ctx, W, this.fight, t);
    if (this.phase === 'aim') { ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `900 40px ${FONT}`; ctx.fillText(`${this.casts} cast${this.casts === 1 ? '' : 's'} left`, W / 2, 620); }
    if (this.phase === 'dock') this.book ? this.drawBook(ctx, W, t) : this.drawDock(ctx, W, t);
  }

  drawThing(ctx, o, t) {
    if (o.kind === 'fish') {
      const k = 0.62 + 0.5 * o.size;
      drawFishAt(ctx, { speciesId: o.speciesId, shiny: o.shiny, morph: o.morph, growth: 1 }, o.x, o.y, o.big ? 1.5 : k, o.onHook ? 1 : Math.sign(o.vx) || 1, t + o.ph, { roll: o.onHook ? -1.2 : 0 });
    } else if (o.kind === 'jelly') drawJelly(ctx, o.x, o.y, t + o.ph);
    else if (o.kind === 'junk') drawJunk(ctx, o.junk.id, o.x, o.y);
    else if (o.kind === 'decor') { drawTreasure(ctx, 'goldNugget', o.x, o.y, 2, t); }
    else drawTreasure(ctx, o.kind === 'coins' ? 'coin' : o.kind === 'pearl' ? 'pearl' : o.item, o.x, o.y, 2, t);
  }

  drawDepth(ctx, W) {
    const x = W - 46, y0 = 150, h = 560, k = this.hook.y / this.reach;
    ctx.fillStyle = 'rgba(6,40,60,0.45)'; ctx.fillRect(x - 12, y0, 24, h); ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 1; i <= this.state.pond.rod; i++) ctx.fillRect(x - 12, y0 + h * i / (this.state.pond.rod + 1) - 2, 24, 4);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y0 + h * k, 17, 0, TAU); ctx.fill();
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = `900 34px ${FONT}`; ctx.fillText(`${metres(this.hook.y)} m`, x - 28, y0 + h * k + 12);
    ctx.font = `800 26px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(LAYERS[layerAt(this.hook.y)].name, x + 20, y0 + h + 42);
  }

  drawDock(ctx, W) {
    const st = this.state, n = nextRod(st);
    ctx.fillStyle = 'rgba(6,30,50,0.55)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4); ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = `900 50px ${FONT}`; ctx.fillText('Your fishing rods', W / 2, 205);
    RODS.forEach((r, i) => {
      const q = this.rodRect(i), cx = q.x + q.w / 2, have = i <= st.pond.rod, mine = i === st.pond.rod, next = n?.index === i;
      ctx.fillStyle = mine ? '#dff5d8' : have || next ? '#fff' : '#a9b9c6'; ctx.fillRect(q.x, q.y, q.w, q.h);
      ctx.save(); ctx.translate(cx, q.y + 92); ctx.rotate(-0.6); ctx.lineCap = 'round'; ctx.strokeStyle = ['#d9b45a', '#4f9a5c', '#3f7fd0', '#7a4fd0'][i]; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-84, 0); ctx.lineTo(-20, 0); ctx.stroke(); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(50, -2, 96, 12); ctx.stroke(); ctx.fillStyle = '#4a5568'; ctx.beginPath(); ctx.arc(-34, 13, 13, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#123a52'; ctx.font = `900 34px ${FONT}`; ctx.fillText(r.name, cx, q.y + 196, q.w - 16);
      ctx.fillStyle = '#4a6b80'; ctx.font = `800 27px ${FONT}`; ctx.fillText(`Down to ${LAYERS[i].to} m`, cx, q.y + 232, q.w - 16);
      ctx.fillStyle = next && st.player.coins >= r.price && st.player.level >= r.level ? '#c4661a' : mine ? '#2e8b3a' : '#4a6b80'; ctx.font = `900 29px ${FONT}`;
      ctx.fillText(mine ? 'In your hand' : have ? 'Yours' : st.player.level < r.level ? `Level ${r.level}` : next ? `Buy: ${r.price.toLocaleString('en')} coins` : `${r.price.toLocaleString('en')} coins`, cx, q.y + 274, q.w - 16);
    });
    const button = (q, c, text) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, 34); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 40px ${FONT}`; ctx.fillText(text, q.x + q.w / 2, q.y + 69, q.w - 30); };
    button(this.bookButton, '#3f8fd0', `Catch book  ${Object.keys(st.pond.book).length}/${POND_FISH.length}`); button(this.castButton, '#ff9a3c', 'Go fishing!');
  }

  drawBook(ctx, W, t) {
    ctx.fillStyle = '#fff8e6'; ctx.fillRect(40, 110, W - 80, 770); ctx.textAlign = 'center'; ctx.fillStyle = '#123a52'; ctx.font = `900 42px ${FONT}`; ctx.fillText('Catch book', W / 2, 164);
    const per = Math.ceil(POND_FISH.length / 4), cw = (W - 110) / per;
    POND_FISH.forEach((sp, i) => {
      const L = layerOf(sp.id), row = POND_FISH.filter((s) => layerOf(s.id) === L), k = row.indexOf(sp), x = 55 + cw * (k + 0.5), y = 186 + L * 170, b = this.state.pond.book[sp.id];
      ctx.fillStyle = ['#e2f7fb', '#dcf2e4', '#d6e6f8', '#dcdcf4'][L]; ctx.fillRect(x - cw / 2 + 4, y, cw - 8, 160);
      if (b) { drawFishAt(ctx, { speciesId: sp.id, morph: 0, growth: 1 }, x, y + 56, Math.min(0.75, 0.75 / sp.adultSize), 1, t); ctx.fillStyle = '#123a52'; ctx.font = `800 21px ${FONT}`; ctx.fillText(sp.name, x, y + 122, cw - 16); ctx.fillStyle = '#4a6b80'; ctx.fillText(`${b.best} cm, caught ${b.n}`, x, y + 148, cw - 16); } else { ctx.fillStyle = '#8fa9b8'; ctx.font = `900 60px ${FONT}`; ctx.fillText('?', x, y + 78); ctx.font = `800 21px ${FONT}`; ctx.fillText(`${LAYERS[L].from} to ${LAYERS[L].to} m`, x, y + 130, cw - 16); }
    });
  }
}
