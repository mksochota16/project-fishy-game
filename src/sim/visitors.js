/**
 * Visitors and events: every 6–12 minutes of play something drops by.
 *  - a drifting treasure chest     - a wild school passing through
 *  - a golden bubble storm         - a lost baby asking to stay
 *  - a travelling merchant with special goods
 *  - in special water: northern lights, a whale… (sim/waterLife.js)
 * Never while a panel, dialog, game or the tutorial is open. Visitors
 * leave on their own; nothing is lost by ignoring them.
 */
import { babyEaters, nameList } from './company.js';
import { rand, randInt, pick, chance } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SPECIES, SPECIES_BY_ID, isDemanding } from '../data/species.js';
import { DECOR_ITEMS } from '../data/decor.js';
import { createMotion } from './behaviour.js';
import { createFish, fishSize, drawSize, newId } from './fish.js';
import { giftTreasure, drawTreasure } from './treasures.js';
import { markSeen } from './dex.js';
import { confirmDialog } from '../ui/dialogs.js';
import { priceHtml } from '../ui/shopTabs.js';
import { MEDICINE } from './illness.js';
import { isWaterEvent, startWaterEvent, stepWaterEvent, tapWaterEvent, drawWaterBack, drawWaterFront } from './waterLife.js';
import { watersOf } from '../data/environment.js';
import { canLearn, learnNext } from './tricks.js';

export const POTION_PRICE = { pearls: 3 };
const EVENTS = [
  { id: 'chest', w: 3, level: 1 },
  { id: 'school', w: 3, level: 3 },
  { id: 'storm', w: 2, level: 4 },
  { id: 'baby', w: 2, level: 2 },
  { id: 'merchant', w: 2, level: 5 },
];

export class VisitorSystem {
  constructor(game) {
    this.game = game;
    game.visitors = this;
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => this.draw(ctx, t));
    game.drawBehindFish.unshift((ctx, t) => { if (isWaterEvent(this.active?.id)) drawWaterBack(ctx, this.active, t); });
    game.drawOnGlass.push((ctx, t) => { if (isWaterEvent(this.active?.id)) drawWaterFront(ctx, this.active, t, this.game); });
    game.events.on('state:loaded', () => { if (isWaterEvent(this.active?.id)) this.finish(); }); // another tank, other water
    this.timer = rand(6, 12) * 60;
    this.active = null;
    game.events.on('tap:down', (w) => this.tap(w));
  }

  get state() { return this.game.state; }

  busy() {
    const g = this.game;
    return g.panels.some((p) => p.isOpen) || g.minigames?.active || g.tutorial?.active || g.decorate?.active ||
      document.querySelector('.overlay') || g.settingsPanel?.isOpen;
  }

  update(dt, simDt, t) {
    if (this.active) { this.step(this.active, dt, t); return; }
    this.timer -= simDt;
    if (this.timer > 0 || this.busy()) return;
    const lvl = this.state.player.level;
    const pool = [...EVENTS.filter((e) => lvl >= e.level), ...watersOf(this.state.env).map((w) => ({ id: w.id, w: 5 }))];
    let r = rand(0, pool.reduce((s, e) => s + e.w, 0));
    const ev = pool.find((e) => (r -= e.w) <= 0) || pool[0];
    this.start(ev.id);
  }

  finish() {
    this.active = null;
    this.timer = rand(6, 12) * 60;
  }

  start(id) {
    const W = this.game.renderer.worldW, st = this.state, lvl = st.player.level;
    const g = this.game;
    st.stats.visitors = (st.stats.visitors || 0) + 1;
    if (isWaterEvent(id)) this.active = startWaterEvent(id, g);
    else if (id === 'chest') {
      this.active = { id, x: rand(W * 0.2, W * 0.8), y: -60, vy: 0, t: 0, landed: false, open: 0 };
      g.toasts.show('A treasure chest is drifting down! Tap it when it lands.', { icon: 'chest', topic: 'visitor' });
    } else if (id === 'school') {
      const pool = SPECIES.filter((s) => !s.breedingOnly && !isDemanding(s) && s.adultSize <= 1.1 && s.unlockLevel <= lvl + 8 && !['bottom', 'cave', 'upright', 'jelly'].includes(s.swim));
      const sp = pick(pool);
      const dir = chance(0.5) ? 1 : -1;
      const n = randInt(6, 9), y0 = rand(220, 480);
      const fish = [];
      for (let i = 0; i < n; i++) {
        const f = { speciesId: sp.id, species: sp, growth: 0.8, health: 100, morph: randInt(0, 2), shiny: false };
        f.m = createMotion(W, drawSize(f));
        Object.assign(f.m, { x: dir > 0 ? -80 - i * 45 - rand(0, 40) : W + 80 + i * 45 + rand(0, 40), y: y0 + rand(-70, 70), facing: dir, face: dir });
        f.vx = dir * rand(95, 120);
        fish.push(f);
      }
      markSeen(st, sp.id);
      this.active = { id, sp, fish, t: 0 };
      g.toasts.show(`A wild school of ${sp.name}s is passing by! Tap them for coins.`, { icon: 'coin', topic: 'visitor' });
    } else if (id === 'storm') {
      this.active = { id, t: 0, dur: 25, bubbles: [] };
      g.toasts.show('Bubble storm! Pop the golden bubbles.', { icon: 'sparkle', topic: 'visitor' });
    } else if (id === 'baby') {
      const pool = SPECIES.filter((s) => !s.breedingOnly && !isDemanding(s) && s.unlockLevel <= lvl && s.rarity !== 'rare');
      const f = createFish(pick(pool).id, { growth: 0.06, takenNames: new Set(st.fish.map((x) => x.name)) });
      f.m = createMotion(W, drawSize(f));
      Object.assign(f.m, { x: -40, y: rand(300, 500), facing: 1, face: 1 });
      this.active = { id, fish: f, t: 0, tx: rand(W * 0.3, W * 0.7) };
      g.toasts.show(`A lost baby ${SPECIES_BY_ID[f.speciesId].name} swam in. Tap it!`, { icon: 'heart', topic: 'visitor' });
    } else if (id === 'merchant') {
      this.active = { id, x: W + 120, y: rand(330, 420), t: 0, tx: rand(W * 0.35, W * 0.65), offers: this.makeOffers(), leaving: false };
      g.toasts.show('A travelling merchant is visiting! Tap them to see their goods.', { icon: 'shop', topic: 'visitor' });
    }
    g.events.emit('visitor:arrived', id);
  }

  makeOffers() {
    const st = this.state, lvl = st.player.level;
    const decor = DECOR_ITEMS.filter((d) => !d.trophy && d.level > lvl && d.level <= lvl + 8);
    const offers = [];
    if (decor.length) {
      const d = pick(decor);
      offers.push({ kind: 'decor', type: d.type, name: `${d.name} (early!)`, desc: `Normally from level ${d.level}.`,
        price: { coins: Math.round(d.price.coins * 1.25), pearls: d.price.pearls || 0 } });
    }
    offers.push({ kind: 'egg', name: 'Mystery egg', desc: 'Who knows what will hatch? Maybe a fish you have never seen.', price: { coins: 120 + lvl * 25 } });
    offers.push({ kind: 'potion', name: 'Colour potion', desc: 'The next eggs your fish lay all hatch in a new colour.', price: POTION_PRICE });
    offers.push({ kind: 'medicine', name: `Medicine ×${MEDICINE.pack}`, desc: 'A little cheaper than in the shop.', price: { coins: Math.round(MEDICINE.price.coins * 0.8) } });
    if (lvl >= 25) {
      if (st.fish.some(canLearn)) offers.push({ kind: 'scroll', name: 'Trick scroll', desc: 'Your friendliest fish with room to learn picks up a new trick.', price: { pearls: 6 } });
      offers.push({ kind: 'golden', name: 'Golden egg', desc: 'Always hatches a shiny fish.', price: { pearls: 15 } });
    }
    return offers;
  }

  step(a, dt, t) {
    const W = this.game.renderer.worldW;
    if (isWaterEvent(a.id)) { if (stepWaterEvent(a, dt, this.game)) this.finish(); return; }
    a.t += dt;
    if (a.id === 'chest') {
      if (!a.landed) {
        a.y += 55 * dt;
        const p = a.spot ||= this.game.treasures.wideSpot(a.x, 75, SAND_Y + 18); // never under the buttons
        a.up = p.up;
        a.x = p.x + Math.sin(a.t * 0.8) * 25 * Math.min(1, Math.max(0, p.y - a.y) / 200);
        if (a.y >= p.y) { a.y = p.y; a.landed = true; a.landT = a.t; }
      }
      if (a.opened) { a.open = Math.min(1, a.open + dt * 2); if (a.t - a.opened > 2.5) this.finish(); }
      else if (a.landed && a.t - a.landT > 90) this.finish();
    } else if (a.id === 'school') {
      for (const f of a.fish) {
        const m = f.m;
        if (f.scared) { m.y -= 160 * dt; f.vx *= 1.02; }
        m.x += f.vx * dt;
        m.y += Math.sin(a.t * 1.4 + m.bobPhase) * 14 * dt;
        m.tailPhase += dt * (f.scared ? 18 : 9);
        m.finPhase += dt * 5;
        m.blink = Math.max(0, m.blink - dt * 6);
      }
      if (a.fish.every((f) => f.m.x < -150 || f.m.x > W + 150 || f.m.y < -60)) this.finish();
    } else if (a.id === 'storm') {
      if (a.t < a.dur && chance(dt * 3.2)) a.bubbles.push({ x: rand(40, W - 40), y: SAND_Y + 10, r: rand(20, 30), vy: rand(-80, -55), ph: rand(0, TAU), pearl: chance(0.08) });
      for (let i = a.bubbles.length - 1; i >= 0; i--) {
        const b = a.bubbles[i];
        b.y += b.vy * dt;
        b.x += Math.sin(a.t * 2 + b.ph) * 18 * dt;
        if (b.pop !== undefined) { b.pop += dt; if (b.pop > 0.3) a.bubbles.splice(i, 1); }
        else if (b.y < -30) a.bubbles.splice(i, 1);
      }
      if (a.t >= a.dur && !a.bubbles.length) this.finish();
    } else if (a.id === 'baby') {
      const m = a.fish.m;
      const leaving = a.t > 60;
      const tx = leaving ? W + 100 : a.tx + Math.sin(a.t * 0.5) * 80;
      const dx = tx - m.x;
      m.x += clamp(dx, -70, 70) * dt;
      m.y += Math.sin(a.t * 1.2) * 12 * dt;
      m.facing = m.face = dx >= 0 ? 1 : -1;
      m.tailPhase += dt * 10; m.finPhase += dt * 6;
      if (leaving && m.x > W + 60) this.finish();
    } else if (a.id === 'merchant') {
      if (a.t > 75) a.leaving = true;
      const tx = a.leaving ? -160 : a.tx + Math.sin(a.t * 0.4) * 30;
      const dx = tx - a.x;
      a.x += clamp(dx * 1.2, -80, 80) * dt;
      a.face = dx < -2 ? -1 : 1;
      if (a.leaving && a.x < -120) this.finish();
    }
  }

  tap(w) {
    const a = this.active;
    if (!a) return false;
    const g = this.game, st = this.state;
    if (isWaterEvent(a.id)) return tapWaterEvent(a, w, g);
    if (a.id === 'chest' && a.landed && !a.opened && Math.hypot(w.x - a.x, w.y - (a.y - 45)) < 95) {
      a.opened = a.t;
      const lvl = st.player.level, W = g.renderer.worldW;
      const gifts = [['coin', 20 + lvl * 8], ['coin', 10 + lvl * 4], ['coin', 10 + lvl * 4]];
      if (chance(0.45)) gifts.push(['pearl', 1 + (chance(0.25) ? 1 : 0)]);
      if (chance(0.5)) gifts.push([lvl >= 20 && chance(0.4) ? 'gem' : lvl >= 8 && chance(0.5) ? 'glowstone' : 'shell', 1]);
      gifts.forEach(([kind, value], i) => giftTreasure(st, kind, value, clamp((a.x + (i - gifts.length / 2) * 34) / W, 0.03, 0.97), a.y - 60));
      g.events.emit('visitor:chest');
      g.events.emit('save:request');
      return true;
    }
    if (a.id === 'school') {
      for (const f of a.fish) {
        if (f.scared) continue;
        if (Math.hypot(w.x - f.m.x, w.y - f.m.y) < 45 * f.m.size + 18) {
          f.scared = true;
          const coins = Math.round((4 + st.player.level * 0.8) * 1.3);
          st.player.coins += coins; st.stats.earned += coins;
          g.treasures.floaters.push({ text: `+${coins}`, x: f.m.x, y: f.m.y - 20, t: 0, kind: 'coin' });
          g.events.emit('minigame:point');
          return true;
        }
      }
      return false;
    }
    if (a.id === 'storm') {
      for (const b of a.bubbles) {
        if (b.pop === undefined && Math.hypot(w.x - b.x, w.y - b.y) < b.r + 16) {
          b.pop = 0;
          if (b.pearl) { st.player.pearls += 1; g.treasures.floaters.push({ text: '+1', x: b.x, y: b.y - 16, t: 0, kind: 'pearl' }); }
          else { const c = Math.round((2 + Math.floor(st.player.level / 10)) * 1.3); st.player.coins += c; st.stats.earned += c; g.treasures.floaters.push({ text: `+${c}`, x: b.x, y: b.y - 16, t: 0, kind: 'coin' }); }
          g.events.emit('minigame:pop');
          return true;
        }
      }
      return false;
    }
    if (a.id === 'baby' && !a.asked && Math.hypot(w.x - a.fish.m.x, w.y - a.fish.m.y) < 75) {
      a.asked = true;
      this.askBaby(a);
      return true;
    }
    if (a.id === 'merchant' && !a.leaving && Math.hypot(w.x - a.x, w.y - (a.y - 20)) < 120) {
      this.openMerchant(a);
      return true;
    }
    return false;
  }

  async askBaby(a) {
    const g = this.game, f = a.fish, sp = SPECIES_BY_ID[f.speciesId];
    const full = g.state.fish.length >= g.fishCapacity();
    const eaters = babyEaters(g.state, f);
    const ok = await confirmDialog({
      title: `A lost baby ${sp.name}`,
      body: full ? 'It would love to stay, but your tank is full. Make room and maybe another lost baby will come by.' : `It looks up at you hopefully. Let ${f.name} stay in your tank for free?${eaters.length ? ` Careful: ${nameList(eaters)} will eat it!` : ''}`,
      confirm: full ? 'OK' : 'Let it stay', cancel: full ? null : 'Not now',
    });
    if (this.active !== a) return;
    if (ok && !full && g.state.fish.length < g.fishCapacity()) {
      const { x, y } = f.m;
      delete f.m;
      const nf = g.addFish(f);
      nf.m.x = x; nf.m.y = y;
      g.toasts.show(`${f.name} joined your tank!`, { icon: 'heart', tone: 'good', kind: 'quiet' });
      g.events.emit('visitor:baby', nf);
      g.events.emit('save:request');
      this.finish();
    } else {
      a.t = Math.max(a.t, 60); // swims off
    }
  }

  openMerchant(a) {
    const g = this.game, st = this.state;
    const body = document.createElement('div');
    body.className = 'merchant';
    body.innerHTML = '<p class="note">Special goods, only while I\'m here!</p><ul class="item-list merchant-list"></ul>';
    const ul = body.querySelector('ul');
    const afford = (p) => st.player.coins >= (p.coins || 0) && st.player.pearls >= (p.pearls || 0);
    const rows = [];
    for (const o of a.offers) {
      const li = document.createElement('li');
      li.className = 'item-row';
      li.innerHTML = `<div class="ir-text"><b></b><small></small></div><button class="btn btn-primary btn-small"></button>`;
      li.querySelector('b').textContent = o.name;
      li.querySelector('small').textContent = o.desc;
      const btn = li.querySelector('button');
      const sync = () => {
        if (o.sold) { btn.disabled = true; btn.textContent = 'Bought'; return; }
        btn.innerHTML = `${priceHtml(o.price)} Buy`;
        btn.disabled = !afford(o.price);
      };
      btn.addEventListener('click', () => {
        if (o.sold || !afford(o.price)) return;
        if (o.kind === 'egg' && st.eggs.length >= 24) { g.toasts.show('There are too many eggs already.', { icon: 'warn', kind: 'answer' }); return; }
        st.player.coins -= o.price.coins || 0;
        st.player.pearls -= o.price.pearls || 0;
        o.sold = true;
        this.deliver(o);
        rows.forEach((r) => r());
        g.events.emit('merchant:bought', o.kind);
        g.events.emit('save:request');
      });
      rows.push(sync);
      sync();
      ul.appendChild(li);
    }
    confirmDialog({ title: 'Travelling merchant', body, confirm: 'Goodbye', cancel: null });
  }

  deliver(o) {
    const g = this.game, st = this.state;
    if (o.kind === 'decor') {
      st.decorStore[o.type] = (st.decorStore[o.type] || 0) + 1;
      g.toasts.show('Stored with your decorations. Place it from Decorate.', { icon: 'star', tone: 'good', go: 'decorate' });
    } else if (o.kind === 'medicine') {
      st.medicine += MEDICINE.pack;
    } else if (o.kind === 'potion') {
      st.colorPotion = (st.colorPotion || 0) + 1;
      g.toasts.show('Colour potion ready: the next eggs laid will hatch in a new colour.', { icon: 'sparkle', tone: 'good' });
    } else if (o.kind === 'scroll') {
      const f = [...st.fish].filter(canLearn).sort((a, b) => (b.friendship || 0) - (a.friendship || 0))[0];
      const t = f && learnNext(f);
      if (t) {
        st.stats.tricks = (st.stats.tricks || 0) + 1;
        g.events.emit('trick:learned', f, t);
        g.toasts.show(`${f.name} learned ${t.name}!`, { icon: 'sparkle', tone: 'good', fish: f });
      }
    } else if (o.kind === 'egg' || o.kind === 'golden') {
      const lvl = st.player.level;
      const pool = SPECIES.filter((s) => !s.breedingOnly && !isDemanding(s) && s.unlockLevel <= lvl + (o.kind === 'golden' ? 0 : 10));
      const sp = pick(pool);
      st.eggs.push({ id: newId(), speciesId: sp.id, morph: randInt(0, 2), shiny: o.kind === 'golden' || chance(0.1), special: o.kind === 'golden', parentSpecies: sp.id, parents: [],
        xf: rand(0.15, 0.85), y: SAND_Y + rand(10, 34), progress: 0, hatchMin: sp.hatchMin });
      g.toasts.show(o.kind === 'golden' ? 'The golden egg is resting on the sand. It glimmers!' : 'The mystery egg is resting on the sand.', { icon: 'sprout', tone: 'good', kind: 'quiet' });
    }
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    const a = this.active;
    if (!a) return;
    const R = this.game.renderer;
    if (a.id === 'chest') drawChest(ctx, a, t);
    else if (a.id === 'school') for (const f of a.fish) R.drawFish(ctx, f, t);
    else if (a.id === 'storm') {
      for (const b of a.bubbles) {
        const k = b.pop !== undefined ? 1 + b.pop * 3 : 1;
        ctx.globalAlpha = b.pop !== undefined ? Math.max(0, 1 - b.pop / 0.3) : 1;
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, b.x, b.y, b.r * k);
        g.addColorStop(0, 'rgba(255,255,230,0.95)');
        g.addColorStop(0.6, b.pearl ? 'rgba(230,220,255,0.6)' : 'rgba(255,214,90,0.55)');
        g.addColorStop(1, b.pearl ? 'rgba(200,180,255,0.25)' : 'rgba(255,190,40,0.2)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * k, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
        ctx.stroke();
        if (b.pearl && b.pop === undefined) drawTreasure(ctx, 'pearl', b.x, b.y + 4, 0.6, t);
      }
      ctx.globalAlpha = 1;
    } else if (a.id === 'baby') {
      R.drawFish(ctx, a.fish, t);
      if (!a.asked) drawBubbleLabel(ctx, a.fish.m.x, a.fish.m.y - 50, '?', t);
    } else if (a.id === 'merchant') {
      drawMerchant(ctx, a.x, a.y + Math.sin(t * 1.5) * 6, a.face, t);
      if (!a.leaving) drawBubbleLabel(ctx, a.x + 16, a.y - 150, 'Shop', t);
    }
  }
}

function drawBubbleLabel(ctx, x, y, text, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3) * 3);
  ctx.scale(1.6, 1.6);
  ctx.font = '900 18px ui-rounded, "Nunito", system-ui, sans-serif';
  const w = Math.max(30, ctx.measureText(text).width + 22);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 12, -16); ctx.lineTo(w / 2 - 12, -16); ctx.quadraticCurveTo(w / 2, -16, w / 2, -4);
  ctx.lineTo(w / 2, 4); ctx.quadraticCurveTo(w / 2, 16, w / 2 - 12, 16); ctx.lineTo(6, 16); ctx.lineTo(0, 24); ctx.lineTo(-6, 16);
  ctx.lineTo(-w / 2 + 12, 16); ctx.quadraticCurveTo(-w / 2, 16, -w / 2, 4); ctx.lineTo(-w / 2, -4); ctx.quadraticCurveTo(-w / 2, -16, -w / 2 + 12, -16);
  ctx.fill();
  ctx.fillStyle = '#0e6f8c';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawChest(ctx, a, t) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(1.5, 1.5);
  if (!a.landed || a.up) {
    // a cluster of bubbles carrying it down
    for (const [x, y, r] of [[-18, -78, 12], [4, -88, 15], [22, -74, 11]]) {
      ctx.fillStyle = 'rgba(230,250,255,0.55)';
      ctx.beginPath(); ctx.arc(x, y + Math.sin(t * 3 + x) * 2, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.rotate(Math.sin(a.t * 1.5) * 0.08);
  }
  const open = a.open || 0;
  ctx.fillStyle = '#9a5a26'; ctx.fillRect(-34, -34, 68, 34);
  ctx.fillStyle = '#7a431a'; for (const x of [-34, -4, 28]) ctx.fillRect(x, -34, 6, 34);
  if (open > 0) {
    ctx.fillStyle = `rgba(255,220,90,${open})`;
    ctx.beginPath(); ctx.ellipse(0, -36, 30, 7, 0, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(-34, -34); ctx.rotate(-open * 1.1);
  ctx.fillStyle = '#b86b2e';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.quadraticCurveTo(34, -30, 68, -8); ctx.lineTo(68, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(29, -5, 10, 9);
  ctx.restore();
  if (a.landed && !a.opened) {
    const s = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(255,240,150,${0.4 + s * 0.5})`;
    for (const [x, y] of [[-40, -46], [38, -52], [0, -60]]) {
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 2, y - 2); ctx.lineTo(x + 7, y); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x, y + 7); ctx.lineTo(x - 2, y + 2); ctx.lineTo(x - 7, y); ctx.lineTo(x - 2, y - 2); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

/** A round, friendly merchant fish with a hat and a stuffed satchel. */
function drawMerchant(ctx, x, y, face, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * 1.7, 1.7);
  const tail = Math.sin(t * 5) * 0.25;
  // tail
  ctx.save(); ctx.translate(-48, 0); ctx.rotate(tail);
  ctx.fillStyle = '#3f8fd0';
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-28, -24); ctx.quadraticCurveTo(-20, 0, -28, 24); ctx.closePath(); ctx.fill();
  ctx.restore();
  // body
  ctx.fillStyle = '#5fb0ea';
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 42, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d9f0ff';
  ctx.beginPath(); ctx.ellipse(6, 16, 38, 22, 0, 0, TAU); ctx.fill();
  // satchel with strap
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(10, 30); ctx.stroke();
  ctx.fillStyle = '#b8742a';
  ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(4, 14); ctx.lineTo(2, 44); ctx.lineTo(-32, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a5f22'; ctx.fillRect(-34, 14, 38, 9);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-18, 20, 7, 7);
  // goods peeking out
  ctx.fillStyle = '#ff7eb6'; ctx.beginPath(); ctx.arc(-24, 12, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7bdff2'; ctx.beginPath(); ctx.arc(-12, 10, 5, 0, TAU); ctx.fill();
  // fin
  ctx.fillStyle = '#3f8fd0';
  ctx.beginPath(); ctx.ellipse(-6, 4, 14, 8, -0.5 + Math.sin(t * 4) * 0.2, 0, TAU); ctx.fill();
  // eye and smile
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(28, -10, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1d2b3a'; ctx.beginPath(); ctx.arc(31, -9, 6.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(33, -12, 2.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d2b3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(36, 8, 9, 0.2, 1.4); ctx.stroke();
  // moustache
  ctx.fillStyle = '#5a3a1e';
  ctx.beginPath(); ctx.ellipse(44, 4, 9, 4, 0.4, 0, TAU); ctx.ellipse(38, 6, 8, 3.5, -0.3, 0, TAU); ctx.fill();
  // top hat
  ctx.save(); ctx.translate(10, -40); ctx.rotate(-0.15);
  ctx.fillStyle = '#3b3550'; ctx.fillRect(-26, -4, 52, 8); ctx.fillRect(-16, -38, 32, 36);
  ctx.fillStyle = '#e8504f'; ctx.fillRect(-16, -12, 32, 7);
  ctx.restore();
  ctx.restore();
}
