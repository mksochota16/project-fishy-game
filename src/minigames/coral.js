/**
 * Coral garden: a reef of your own that stays and grows while you are away.
 * Brush corals so they grow faster, collect their coins, combine two grown
 * ones into a new kind, and see which wild animals move in. No timer.
 */
import { Adventure, FONT } from './adventure.js';
import { finishTrip, prizeLine } from './trip.js';
import { GAME_PAY } from '../data/economy.js';
import { clamp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { drawReefBack, drawCoral, drawAnimal, drawSeedSpot } from '../render/coralArt.js';
import { KINDS, KIND, TIERS, ANIMALS, SPOTS_MAX, CARE_MS, newReef, growReef, needsCare, minutesLeft, arrivals, plant, combine } from '../data/coral.js';
import { ICONS } from '../ui/icons.js';

const timeText = (m) => (m >= 90 ? `${Math.round(m / 60)} hours` : m >= 60 ? '1 hour' : `${Math.max(1, m)} min`);

export class CoralGarden extends Adventure {
  static id = 'coral';
  static title = 'Coral garden';
  static blurb = 'Your own reef: brush your corals, combine them into new kinds and see which animals move in.';
  static howTo = 'This reef is yours and keeps growing while you are away. Rub green corals clean so they grow faster, and tap the coins they make. Tap a grown coral to combine it with another one: some pairs make a new kind! Animals move in when they like what they see. Nothing here can die, so take your time.';
  static unlockLevel = 6;
  static tab = 'trips';
  static solo = false;
  static showCoins = true;
  static pay = 0.5;
  static stopLabel = 'Go home';
  static cannotStart() { return null; }

  begin() {
    this.coins = 0; this.pops = []; this.bits = [];
    this.reef = this.state.coral = this.state.coral || newReef(this.now());
    this.sel = -1; this.pair = false; this.panel = null; this.plantAt = -1; this.dig = false; this.newKinds = []; this.arrived = []; this.collected = 0; this.rub = {}; this.touch = null; this.wiggle = {}; this.tickIn = 0;
    this.tick();
  }
  now() { return Date.now(); }
  participants() { return []; }
  starThresholds() { return [6, 16, 30]; }

  tick() {
    growReef(this.reef, this.now());
    for (const a of arrivals(this.reef)) {
      this.arrived.push(a); this.score += 15; const paid = this.give(40);
      this.popAt(this.worldW / 2, 300, `${a.name} moved in! +${paid}`, '#ffe680'); this.pops[this.pops.length - 1].t = 2.6;
      this.emit('minigame:point');
    }
    this.setHint();
  }
  /** Pay n reef coins at GAME_PAY (fractions wait for the next coins). Returns what was paid. */
  give(n) {
    const all = (this.cents || 0) + n * GAME_PAY, paid = Math.floor(all + 1e-6); this.cents = all - paid;
    this.state.player.coins += paid; this.state.stats.earned += paid; this.collected += paid;
    return paid;
  }
  setHint() {
    const R = this.reef, now = this.now(), dirty = R.spots.filter((s) => needsCare(s, now)).length;
    this.hint = this.pair ? 'Tap a second grown coral' : dirty ? `${dirty} coral${dirty > 1 ? 's want' : ' wants'} a brush: rub ${dirty > 1 ? 'them' : 'it'} clean` : R.spots.includes(null) ? 'Tap a free spot to plant' : 'All happy! Come back later';
  }

  // ---------- places ----------
  get s() { return clamp(this.worldW / 1700, 0.72, 1.12); }
  spot(i) { const back = i % 2 === 0, k = [3, 2, 4, 1, 5, 0, 6][Math.floor(i / 2)]; // the middle fills first
     return { x: this.worldW * (0.5 + (k - 3) * 0.133 + (back ? -0.02 : 0.035)), y: back ? 530 + Math.sin(k * 1.7) * 14 : 752 + Math.sin(k * 2.1) * 10 }; }
  spotAt(w) { let best = -1, bd = 105; this.reef.spots.forEach((_, i) => { const p = this.spot(i), d = Math.hypot((w.x - p.x) * 1.1, w.y - (p.y - 55)); if (d < bd) { bd = d; best = i; } }); return best; }
  get bookButton() { return { x: 24, y: 800, w: 330, h: 84 }; }
  get animalButton() { return { x: this.worldW - 354, y: 800, w: 330, h: 84 }; }
  get actions() { const W = this.worldW; return this.sel < 0 ? [] : [{ id: 'mix', text: 'Combine', x: W / 2 - 250, y: 800, w: 240, h: 84, c: '#ff9a3c' }, { id: 'dig', text: this.dig ? 'Really dig up?' : 'Dig up', x: W / 2 + 10, y: 800, w: 240, h: 84, c: this.dig ? '#e8504f' : '#7d93a3' }]; }
  cell(i, n, per) { const W = this.worldW, w = (W - 130) / per, rows = Math.ceil(n / per), h = 650 / rows; return { x: 65 + (i % per) * w, y: 210 + Math.floor(i / per) * h, w: w - 10, h: h - 10 }; }

  // ---------- touch ----------
  down(w) {
    const hit = (r) => w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h;
    if (this.panel) {
      if (this.panel === 'book') { const i = KINDS.findIndex((_, k) => hit(this.cell(k, KINDS.length, 7))); if (i >= 0) { this.choose(KINDS[i]); return; } }
      this.panel = null; this.plantAt = -1; this.emit('minigame:pop'); return;
    }
    const act = this.actions.find(hit);
    if (act) { this.act(act.id); return; }
    if (hit(this.bookButton)) { this.panel = 'book'; this.sel = -1; this.pair = false; this.emit('minigame:pop'); return; }
    if (hit(this.animalButton)) { this.panel = 'animals'; this.sel = -1; this.pair = false; this.emit('minigame:pop'); return; }
    const i = this.spotAt(w), s = this.reef.spots[i], now = this.now();
    if (i < 0) { this.sel = -1; this.pair = false; this.dig = false; this.setHint(); return; }
    this.wiggle[i] = 1;
    if (this.pair) { this.mix(this.sel, i); return; }
    if (!s) { this.plantAt = i; this.panel = 'book'; this.emit('minigame:pop'); return; }
    if (s.coins >= 1) this.collect(i);
    if (needsCare(s, now)) { this.touch = w; this.brush(i, 0.34); return; }
    this.dig = false; this.sel = this.sel === i ? -1 : i;
    this.emit('minigame:pop');
  }
  move(w) {
    if (!this.touch) return;
    const d = Math.hypot(w.x - this.touch.x, w.y - this.touch.y); this.touch = w;
    const i = this.spotAt(w), s = this.reef.spots[i];
    if (s && s.coins >= 1) this.collect(i);
    if (needsCare(s, this.now())) this.brush(i, Math.min(0.2, d / 420));
  }
  up() { this.touch = null; }

  brush(i, n) {
    const p = this.spot(i), s = this.reef.spots[i];
    this.rub[i] = (this.rub[i] || 0) + n;
    if (Math.random() < 0.6) this.burst(p.x, p.y - 60, '#ffffff', 2);
    if (this.rub[i] < 1) return;
    this.rub[i] = 0; s.care = this.now() + CARE_MS; this.score += 3;
    this.popAt(p.x, p.y - 150, s.g < 1 ? 'Clean! Growing faster' : 'Clean! More coins', '#d6ffbf'); this.burst(p.x, p.y - 60, '#dff8ff', 12); this.emit('minigame:point'); this.setHint();
  }
  collect(i) {
    const s = this.reef.spots[i], n = Math.floor(s.coins), p = this.spot(i);
    s.coins -= n; const paid = this.give(n); this.score += 2;
    this.popAt(p.x, p.y - 120, `+${paid}`, '#ffe680'); this.burst(p.x, p.y - 80, '#ffd23f', 7); this.emit('minigame:tick');
  }
  act(id) {
    if (id === 'mix') {
      if (this.reef.spots[this.sel].g < 1) { const p = this.spot(this.sel); this.popAt(p.x, p.y - 150, 'It has to grow first', '#ffffff'); this.emit('minigame:bonk'); return; }
      this.pair = !this.pair; this.dig = false; this.setHint(); this.emit('minigame:pop');
    } else if (!this.dig) { this.dig = true; this.emit('minigame:pop'); } else {
      if (this.reef.spots[this.sel].coins >= 1) this.collect(this.sel);
      this.reef.spots[this.sel] = null; this.sel = -1; this.dig = false; this.pair = false; this.setHint(); this.emit('minigame:splash'); this.emit('save:request');
    }
  }
  mix(i, j) {
    if (i === j) { this.pair = false; this.setHint(); return; }
    const r = combine(this.reef, i, j), p = this.spot(j);
    this.pair = false; this.sel = -1;
    if (r.error) { this.popAt(p.x, p.y - 150, r.error, '#ffd0d0'); this.emit('minigame:bonk'); this.setHint(); return; }
    const q = this.spot(r.at);
    this.score += r.isNew ? 12 : 2;
    this.popAt(q.x, q.y - 150, r.isNew ? `New: ${r.kind.name}!` : r.kind.name, '#ffe680'); this.pops[this.pops.length - 1].t = 2.2;
    this.burst(p.x, p.y - 60, KIND[this.reef.spots[j].kind].light, 14); this.burst(q.x, q.y - 40, r.kind.light, 18);
    if (r.isNew) { this.newKinds.push(r.kind); this.give(20 * r.kind.tier); if (this.reef.known.length === KINDS.length) { this.state.player.pearls += 5; this.allKinds = true; } }
    this.emit('minigame:point'); this.emit('save:request'); this.setHint();
  }
  choose(K) {
    if (!this.reef.known.includes(K.id)) { this.emit('minigame:bonk'); return; }
    const i = this.plantAt >= 0 ? this.plantAt : this.reef.spots.indexOf(null), price = TIERS[K.tier].price;
    const say = (t) => { this.popAt(this.worldW / 2, 190, t, '#ffd0d0'); this.emit('minigame:bonk'); };
    if (i < 0) { say('No free spot: dig up a coral first'); return; }
    if (this.state.player.coins < price) { say('Not enough coins'); return; }
    if (!plant(this.reef, i, K.id)) return;
    this.state.player.coins -= price; this.score += 1; this.panel = null; this.plantAt = -1;
    const p = this.spot(i); this.burst(p.x, p.y - 20, '#e8cf95', 14); this.popAt(p.x, p.y - 120, K.name, '#ffffff'); this.emit('minigame:splash'); this.emit('save:request'); this.setHint();
  }

  update(dt) {
    this.fade(dt);
    for (const i of Object.keys(this.wiggle)) this.wiggle[i] = Math.max(0, this.wiggle[i] - dt * 2);
    if (dt > 0 && (this.tickIn -= dt) <= 0) { this.tickIn = 1; this.tick(); }
  }
  finish() { finishTrip(this, this.reef.spots.filter((s) => s && s.g >= 1).length); }
  extraRewards() {
    const R = this.reef, out = [];
    if (this.collected) out.push(`${ICONS.coin} ${this.collected} coins from the reef`);
    for (const x of this.newKinds) out.push(`${ICONS.star} New coral: ${x.name}`);
    for (const a of this.arrived) out.push(`${ICONS.heart} ${a.name} moved in`);
    if (this.allKinds) out.push(`${ICONS.pearl || ICONS.star} All 20 corals: +5 pearls`);
    const next = R.spots.filter((s) => s && s.g < 1).map((s) => minutesLeft(s, this.now()));
    if (next.length) out.push(`${ICONS.star} The next coral is grown in ${timeText(Math.min(...next))}`);
    return [...out, ...prizeLine(this)];
  }

  // ---------- drawing ----------
  draw(ctx, t) {
    const W = this.worldW, R = this.reef, now = this.now(), k = this.s;
    drawReefBack(ctx, W, t);
    for (const id of R.animals) if (SWIMMERS.includes(id)) this.drawSwimmer(ctx, id, t);
    for (const row of [0, 1]) {
      for (let i = row; i < SPOTS_MAX; i += 2) {
        const p = this.spot(i), s = R.spots[i];
        if (i >= R.spots.length) continue;
        drawSeedSpot(ctx, p.x, p.y, k, !s, t + i);
        if (!s) continue;
        const w = this.wiggle[i] || 0, K = KIND[s.kind], size = k * (0.28 + 0.72 * s.g), dirty = needsCare(s, now);
        if (this.sel === i) { ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(p.x, p.y, 92 * k, 26 * k, 0, 0, TAU); ctx.stroke(); }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t * 22) * 0.05 * w); ctx.scale(size, size); drawCoral(ctx, K, t + i, dirty ? 1 - Math.min(1, this.rub[i] || 0) : 0); ctx.restore();
        if (s.g < 1) { ctx.fillStyle = 'rgba(6,40,60,0.55)'; ctx.fillRect(p.x - 46, p.y + 18, 92, 13); ctx.fillStyle = '#9be36b'; ctx.fillRect(p.x - 44, p.y + 20, 88 * s.g, 9); }
        else if (s.coins >= 1) { const y = p.y - 158 * k + Math.sin(t * 3 + i) * 6; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(p.x, y, 22, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d99a12'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#7a4a00'; ctx.textAlign = 'center'; ctx.font = `900 23px ${FONT}`; ctx.fillText(Math.floor(s.coins), p.x, y + 8); }
      }
      if (!row) for (const id of R.animals) if (!SWIMMERS.includes(id)) this.drawWalker(ctx, id, t);
    }
    if (this.sel >= 0 && R.spots[this.sel]) { const s = R.spots[this.sel], K = KIND[s.kind], p = this.spot(this.sel); ctx.textAlign = 'center'; ctx.font = `900 32px ${FONT}`; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(6,40,60,0.7)'; const text = s.g < 1 ? `${K.name}, grown in ${timeText(minutesLeft(s, now))}` : K.name, x = clamp(p.x, 260, W - 260); ctx.strokeText(text, x, p.y - 190 * k); ctx.fillStyle = '#fff'; ctx.fillText(text, x, p.y - 190 * k); }
    this.drawBits(ctx);
    const button = (q, c, text) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, 28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `900 34px ${FONT}`; ctx.fillText(text, q.x + q.w / 2, q.y + 54, q.w - 24); };
    button(this.bookButton, '#3f8fd0', `Corals ${R.known.length}/${KINDS.length}`); button(this.animalButton, '#2f9e8f', `Animals ${R.animals.length}/${ANIMALS.length}`);
    for (const a of this.actions) button(a, a.c, a.id === 'mix' && this.pair ? 'Cancel' : a.text);
    if (this.panel) this.drawPanel(ctx, W, t);
    for (const p of this.pops) this.drawPop(ctx, p, 1.5);
  }
  drawSwimmer(ctx, id, t) {
    const i = SWIMMERS.indexOf(id), W = this.worldW, v = 34 + i * 7, span = W + 400, u = (t * v + i * 530) % (span * 2), right = u < span, x = right ? u - 200 : span * 2 - u - 200, y = 250 + (i * 67) % 210 + Math.sin(t * 0.8 + i) * 24;
    ctx.save(); ctx.translate(x, y); ctx.scale(right ? 1.15 : -1.15, 1.15); drawAnimal(ctx, id, t + i); ctx.restore();
  }
  drawWalker(ctx, id, t) {
    const i = ANIMALS.findIndex((a) => a.id === id), W = this.worldW, x = W * (0.08 + (i * 0.171) % 0.84) + Math.sin(t * 0.25 + i * 2) * 60, face = Math.cos(t * 0.25 + i * 2) >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(x, 632 + (i % 3) * 12); ctx.scale(face, 1); drawAnimal(ctx, id, t + i); ctx.restore();
  }
  drawPanel(ctx, W, t) {
    const R = this.reef, book = this.panel === 'book';
    ctx.fillStyle = 'rgba(6,30,50,0.6)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4); ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.roundRect(36, 140, W - 72, 744, 30); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#123a52'; ctx.font = `900 38px ${FONT}`; ctx.fillText(book ? (this.plantAt >= 0 ? 'What would you like to plant?' : 'Your corals') : 'Animals of the reef', W / 2, 190);
    (book ? KINDS : ANIMALS).forEach((K, i) => {
      const q = book ? this.cell(i, KINDS.length, 7) : this.cell(i, ANIMALS.length, 6), cx = q.x + q.w / 2, have = book ? R.known.includes(K.id) : R.animals.includes(K.id);
      ctx.fillStyle = have ? '#d9f3f8' : '#e3e9ee'; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, 16); ctx.fill();
      ctx.save(); ctx.translate(cx, q.y + (book ? q.h - 84 : q.h * 0.42)); const k = book ? Math.min(0.72, q.w / 230) : 1.25; ctx.scale(k, k);
      if (have) book ? drawCoral(ctx, K, t + i, 0) : drawAnimal(ctx, K.id, t + i); else { ctx.fillStyle = '#a5b8c4'; ctx.font = `900 80px ${FONT}`; ctx.fillText('?', 0, book ? -36 : 26); }
      ctx.restore();
      const text = (s, y, c, f) => { ctx.fillStyle = c; ctx.font = `${f}px ${FONT}`; ctx.fillText(s, cx, y, q.w - 14); };
      if (book) {
        text(have ? K.name : 'Not found yet', q.y + q.h - 46, '#123a52', '900 25');
        const [a, b] = K.recipe || [], ka = a && R.known.includes(a), kb = b && R.known.includes(b);
        have ? text(`${TIERS[K.tier].price} coins`, q.y + q.h - 16, this.state.player.coins >= TIERS[K.tier].price ? '#c4661a' : '#8fa1ad', '800 24') : text(ka ? `${KIND[a].name} + ?` : kb ? `${KIND[b].name} + ?` : '? + ?', q.y + q.h - 16, '#5a7485', '800 23');
      } else { text(have ? K.name : 'Still shy', q.y + q.h - 62, '#123a52', '900 27'); text(have ? 'Lives here' : `Wants ${K.wish}`, q.y + q.h - 24, '#4a6b80', '800 23'); }
    });
  }
}
const SWIMMERS = ['seahorse', 'cuttle', 'butterfly', 'parrot', 'turtle', 'manta', 'dolphin'];
