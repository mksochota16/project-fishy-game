/**
 * The Salty Snail: a diner in a sunken ship, one day of about 90 seconds at
 * a time. Tap ingredients to build a dish on the plate (some go over the
 * volcano grill first, where they can burn), then tap the guest who wants
 * it. Guests have habits: the crab is in a hurry, the turtle never is, the
 * pufferfish swells and blocks the next table, the octopus orders for all
 * eight arms. A soup pot joins the grill on day 9. Serving quickly without a
 * mistake builds a streak that raises the tips. Reach the day's target in tips to open the next day.
 * Speed grills faster, agility serves better tips, stamina keeps guests calm.
 */
import { Adventure, FONT } from './adventure.js';
import { rand, pick } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { FOOD, DISHES, GUESTS, DAY_SECONDS, visitorOf, dayTarget, menuOf, pantryOf, newOn, normalizeDay, themeOf, THEMES, isSoup, rawOf } from '../data/diner.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawDiner, drawTable, drawCounterTop, drawFood, drawDish, drawOrder, drawGuest, drawGrill, drawPot } from '../render/dinerArt.js';
import { ICONS } from '../ui/icons.js';

const SEATS = 4, GRILLS = 2;
const COOK = 4, BURN = 6;               // seconds to cook, then seconds until it burns
const SOUP = 6, BOWLS = 2;              // seconds to cook a soup, and bowls in one pot
const STREAK_TIME = 12, STREAK_MAX = 8;  // seconds between dishes, and the longest streak that still adds to tips
const SEAT_Y = 470, PLATE_Y = 664, ROW_Y = 782;
const REGULARS = ['sunny_dotfish', 'cherry_guppy', 'moon_disc', 'mint_molly', 'tiger_barb', 'sapphire_tang', 'zebra_glider'];

/** The dish this plate makes, or null. */
export function dishOf(plate) {
  const key = [...plate].sort().join();
  return Object.keys(DISHES).find((id) => [...DISHES[id].need].sort().join() === key) || null;
}
/** Can this plate still become one of the dishes on the menu? */
export const canAdd = (plate, food, menu) => menu.some((id) => { const left = [...DISHES[id].need]; return [...plate, food].every((f) => { const i = left.indexOf(f); if (i < 0) return false; left.splice(i, 1); return true; }); });

export class FeedingFrenzy extends Adventure {
  static id = 'frenzy';
  static title = 'The Salty Snail';
  static blurb = 'Run a diner in a sunken ship. Cook, combine and serve!';
  static howTo = 'Tap ingredients to put a dish together on the plate, then tap the guest who wants it. Patties and shrimps go on the grill first: tap them when they are done, before they burn! Soups cook in the pot and make two bowls. Tap the plate to empty it. Serve quickly without mistakes for a streak of bigger tips. Earn enough tips to open the next day.';
  static statHint = 'Speed grills faster, agility earns better tips, stamina keeps guests patient.';
  static duration = DAY_SECONDS;
  static unlockLevel = 9;
  static pay = 4;
  static formatScore(v) { return `${v} tips`; }

  begin() {
    this.setup();
    this.day = this.state.dinerDay = normalizeDay(this.state.dinerDay);
    this.target = dayTarget(this.day);
    this.menu0 = menuOf(this.day);
    this.pantry = pantryOf(this.day);
    this.phase = 'intro';
    this.seats = new Array(SEATS).fill(null);
    this.grill = new Array(GRILLS).fill(null);     // { food, t }
    this.pot = null;                               // { food, t, left }
    this.hasPot = this.pantry.some((id) => FOOD[id].pot);
    this.theme = themeOf(this.day);
    this.streak = 0; this.bestStreak = 0; this.streakT = 0;
    this.plate = [];
    this.nextIn = 0.5;
    const v = visitorOf(this.day);
    this.visits = this.theme === 'critic' ? [{ kind: 'critic', at: rand(14, 24) }, { kind: 'critic', at: rand(46, 58) }] : v ? [{ kind: v, at: rand(24, 40) }] : [];
    this.served = 0; this.lost = 0; this.octo = false;
    this.wx = this.worldW / 2; this.goal = { x: this.wx, y: 585 }; this.wy = 585; this.face = 1;
    this.hint = `Day ${this.day}: earn ${this.target} tips`;
  }

  starThresholds() { const t = this.target || 60; return [t, Math.round(t * 1.3), Math.round(t * 1.65)]; }

  // ---------- layout ----------

  seatX(i) { return this.worldW * (0.14 + i * 0.24); }
  /** The pot needs room, so the ingredients move closer together. */
  get gap() { return this.hasPot ? 0.075 : 0.105; }
  foodX(i) { return this.worldW * (this.hasPot ? 0.05 + i * 0.075 : 0.07 + i * 0.105); }
  grillX(i) { return this.worldW * (this.hasPot ? 0.785 + i * 0.115 : 0.755 + i * 0.12); }
  get potX() { return this.worldW * 0.665; }
  /** Seat i can't be reached while the pufferfish next to it is swollen. */
  blocked(i) { return this.seats.some((g, k) => g?.kind === 'puffer' && g.swell > 0.6 && k + (k === SEATS - 1 ? -1 : 1) === i); }

  // ---------- input ----------

  down(w) {
    if (this.phase === 'intro') { this.phase = 'open'; this.emit('minigame:pop'); this.hint = 'Tap ingredients, then the guest'; return; }
    if (w.y < 590) {
      const i = this.seats.findIndex((g, k) => g && Math.abs(w.x - this.seatX(k)) < this.worldW * 0.115);
      if (i >= 0) this.serve(i);
      return;
    }
    const near = (x, y, rx, ry) => Math.abs(w.x - x) < rx && Math.abs(w.y - y) < ry;
    if (near(this.worldW / 2, PLATE_Y - 10, 150, 62)) { if (this.plate.length) { this.plate = []; this.emit('minigame:tick'); } return; }
    for (let i = 0; i < GRILLS; i++) if (near(this.grillX(i), ROW_Y - 20, this.worldW * 0.06, 100)) { this.takeGrill(i); return; }
    if (this.hasPot && near(this.potX, ROW_Y - 20, this.worldW * 0.05, 100)) { this.takePot(); return; }
    const k = this.pantry.findIndex((_, i) => near(this.foodX(i), ROW_Y, this.worldW * this.gap / 2, 95));
    if (k >= 0) this.takeFood(this.pantry[k], k);
  }

  goTo(x, y = 585) { this.goal = { x, y }; }

  takeFood(id, k) {
    this.goTo(this.foodX(k));
    if (FOOD[id].grill) {
      const i = this.grill.indexOf(null);
      if (i < 0) { this.no(this.foodX(k), 'Grill is full'); return; }
      this.grill[i] = { food: id, t: 0 };
      this.emit('minigame:tick');
      return;
    }
    if (FOOD[id].pot) {
      // a finished soup nobody wants can be replaced; one that is cooking can't
      if (this.pot && (this.pot.t < SOUP || this.pot.food === id)) { this.no(this.foodX(k), 'The pot is full'); return; }
      this.pot = { food: id, t: 0, left: BOWLS };
      this.emit('minigame:tick');
      return;
    }
    this.add(id, this.foodX(k));
  }
  takePot() {
    const p = this.pot, x = this.potX;
    this.goTo(x);
    if (!p) { this.no(x, 'The pot is empty'); return; }
    if (p.t < SOUP) { this.no(x, 'Not done yet'); return; }
    if (this.add(`${p.food}~`, x) && --p.left <= 0) this.pot = null;
  }
  takeGrill(i) {
    const g = this.grill[i], x = this.grillX(i);
    if (!g) return;
    this.goTo(x);
    if (g.t < COOK) { this.no(x, 'Not done yet'); return; }
    if (g.t >= COOK + BURN) { this.grill[i] = null; this.emit('minigame:tick'); this.popAt(x, ROW_Y - 110, 'Thrown away', '#d5dde2'); return; }
    if (this.add(`${g.food}+`, x)) this.grill[i] = null;
  }
  add(food, x) {
    if (!canAdd(this.plate, food, this.menu0)) { this.no(x, this.plate.length ? 'Does not go together' : 'Not on the menu'); return false; }
    this.plate.push(food);
    this.emit('minigame:tick');
    if (dishOf(this.plate)) this.emit('minigame:pop');
    return true;
  }
  no(x, text) { this.popAt(x, ROW_Y - 110, text, '#ffd0d0'); this.emit('minigame:bonk'); }

  serve(i) {
    const g = this.seats[i], x = this.seatX(i);
    if (g.leaving) return;
    this.goTo(x, 560);
    if (this.blocked(i)) { this.popAt(x, 420, 'Blocked by the pufferfish!', '#ffd0d0'); this.emit('minigame:bonk'); return; }
    if (g.kind === 'angler' && !g.awake) { g.awake = true; this.popAt(x, 420, 'Huh? Oh! Yes!', '#d6ffbf'); this.emit('minigame:pop'); return; }
    if (this.shut(g)) { this.popAt(x, 420, 'Peekaboo! Wait a moment', '#ffd0d0'); this.emit('minigame:tick'); return; }
    const dish = dishOf(this.plate), k = dish ? g.orders.indexOf(dish) : -1;
    if (k < 0) { if (dish) this.streak = 0; this.popAt(x, 420, dish ? 'I did not order that' : 'Nothing on the plate', '#ffd0d0'); if (!dish && this.plate.length) this.pops[this.pops.length - 1].text = 'Not finished yet'; this.emit('minigame:bonk'); return; }
    g.orders.splice(k, 1);
    this.plate = [];
    const G = GUESTS[g.kind], mood = this.mood(g);
    // happy guests tip more; the critic only pays triple when served quickly
    const mult = (g.kind === 'critic' && mood < 0.5 ? 0.7 : G.tip) * (0.6 + 0.6 * mood) * statLerp(this.stats.agility, 0.95, 1.15)
      * (this.theme ? THEMES[this.theme].tip : 1) * (this.theme === 'soup' && isSoup(dish) ? 1.5 : 1) * (1 + Math.min(STREAK_MAX, this.streak) * 0.03);
    this.streak++; this.streakT = STREAK_TIME; this.bestStreak = Math.max(this.bestStreak, this.streak);
    if (this.streak === 5 || this.streak === 10) this.popAt(this.worldW / 2, 262, `${this.streak} in a row!`, '#ffb3f0');
    const tip = Math.max(1, Math.round(DISHES[dish].tip * mult));
    this.score += tip;
    this.served++;
    this.popAt(x, 390, `+${tip}`, '#ffe680');
    this.burst(x, 480, '#ffd23f', 6, { left: 160, right: 160 });
    this.emit('minigame:point');
    if (g.kind === 'octopus' || g.kind === 'party') g.t = Math.max(0, g.t - 6);
    if (g.orders.length) return;
    g.leaving = 0.001; g.happy = true;
    this.popAt(x, 330, g.kind === 'critic' ? (mood >= 0.5 ? 'Magnificent!' : 'Too slow…') : g.kind === 'party' ? 'Hooray!' : pick(['Yum!', 'Thank you!', 'Delicious!']), '#d6ffbf');
  }

  // ---------- the day ----------

  /** The shy clam is shut for two seconds out of every seven. */
  shut(g) { return g.kind === 'clam' && g.t % 7 > 5; }

  mood(g) { return g.wait === Infinity ? 1 : clamp(1 - g.t / g.wait, 0, 1); }

  seat() {
    const free = this.seats.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0);
    if (!free.length) return false;
    let kind;
    if (this.visits.length && this.time > this.visits[0].at) kind = this.visits.shift().kind;
    else {
      const pool = Object.entries(GUESTS).filter(([id, G]) => G.day <= this.day && G.often && !(id === 'octopus' && (this.octo || this.time > 45)) && !(['puffer', 'octopus'].includes(id) && this.seats.some((g) => g?.kind === id)));
      kind = pick(pool.flatMap(([id, G]) => Array(G.often).fill(id)));
      if (kind === 'octopus') this.octo = true;
    }
    const G = GUESTS[kind], easy = this.menu0.filter((d) => DISHES[d].need.length <= 2);
    const dish = () => (kind === 'shark' ? 'salad' : kind === 'octopus' ? pick(['salad', 'juice', 'juice', pick(easy)]) : pick(this.menu0));
    const i = pick(free), twice = dish();
    this.seats[i] = { kind, t: 0, in: 0, wait: G.wait * statLerp(this.stats.stamina, 0.95, 1.25) * (1 - Math.min(0.25, this.day * 0.015)), orders: Array.from({ length: G.orders }, kind === 'pony' ? () => twice : dish), sp: pick(REGULARS), sp3: [0, 1, 2].map(() => pick(REGULARS)), swell: 0, leaving: 0 };
    if (G.name && !['crab', 'turtle', 'pony', 'angler', 'clam'].includes(kind)) { this.popAt(this.seatX(i), 330, `${G.name}!`, '#ffffff'); this.pops[this.pops.length - 1].t = 1.8; }
    if (kind === 'party') this.burst(this.seatX(i), 380, '#ff9ccb', 16, { left: 260, right: 260 });
    this.emit('minigame:pop');
    return true;
  }

  update(dt, t) {
    if (this.gone()) return;
    if (this.phase === 'intro') { this.time = 0; return; }
    if (dt <= 0) return;
    this.fade(dt);
    const px = this.wx;
    this.wx = damp(this.wx, this.goal.x, 9, dt); this.wy = damp(this.wy, this.goal.y, 9, dt);
    if (Math.abs(this.wx - px) > 1) this.face = Math.sign(this.wx - px);
    this.nextIn -= dt;
    // guests stop arriving shortly before closing time
    if (this.nextIn <= 0 && this.time < DAY_SECONDS - 9) this.nextIn = this.seat() ? Math.max(3.2, 6.2 - this.day * 0.25) * (this.theme === 'rush' ? 0.72 : 1) * rand(0.8, 1.2) : 0.6;
    if (this.seats.every((g) => !g) && this.nextIn > 1) this.nextIn = 1;
    const v = statLerp(this.stats.speed, 0.85, 1.35);
    for (const g of this.grill) if (g) {
      const was = g.t;
      g.t += dt * (g.t < COOK ? v : 1);          // a quick cook grills faster, but it never burns sooner
      if (was < COOK && g.t >= COOK) this.emit('minigame:point');
      if (was < COOK + BURN && g.t >= COOK + BURN) { this.emit('minigame:bonk'); this.popAt(this.grillX(this.grill.indexOf(g)), ROW_Y - 110, 'Burnt!', '#ffb3b3'); }
    }
    if (this.pot && this.pot.t < SOUP) { this.pot.t += dt * v; if (this.pot.t >= SOUP) this.emit('minigame:point'); }
    if (this.streak && (this.streakT -= dt) <= 0) this.streak = 0;
    const scared = this.seats.some((g) => g?.kind === 'shark' && !g.leaving);
    this.seats.forEach((g, i) => {
      if (!g) return;
      if (g.leaving) { g.leaving += dt; if (g.leaving > 0.9) this.seats[i] = null; return; }
      g.in = Math.min(1, g.in + dt * 2.5);
      g.t += dt * (scared && g.kind !== 'shark' ? 1.25 : 1);
      if (g.kind === 'puffer') g.swell = clamp((g.t - 7) / 6, 0, 1);
      if (g.t < g.wait) return;
      g.leaving = 0.001; g.happy = false; this.lost++; this.streak = 0;
      this.popAt(this.seatX(i), 330, 'I am leaving!', '#ffb3b3');
      this.emit('minigame:bonk');
    });
    if (this.score >= this.target && !this.reached) { this.reached = true; this.popAt(this.worldW / 2, 250, 'Target reached!', '#ffe680'); this.emit('minigame:splash'); }
    if (this.time > 14) this.hint = scared ? 'A shark! He only wants salad' : `Day ${this.day}: ${Math.min(this.score, this.target)} of ${this.target} tips`;
  }

  finish() {
    if (this.score >= this.target) { this.state.dinerDay = this.day + 1; this.passed = true; }
    this.emit('save:request');
  }

  extraRewards() {
    const next = this.passed ? newOn(this.day + 1).map((n) => n.name) : [];
    return [
      this.passed ? `${ICONS.star} Day ${this.day} done! ${next.length ? `Tomorrow: ${next.join(', ')}` : `Day ${this.day + 1} is next`}` : `Day ${this.day} needs ${this.target} tips. Try again!`,
      `${this.served} dishes served${this.bestStreak >= 3 ? `, ${this.bestStreak} in a row` : ''}`,
    ];
  }

  // ---------- drawing ----------

  draw(ctx, t) {
    if (!this.seats) return;
    const W = this.worldW;
    drawDiner(ctx, W, t);
    this.seats.forEach((g, i) => {
      const x = this.seatX(i);
      if (g) {
        const k = g.leaving ? 1 - g.leaving / 0.9 : g.in, hop = g.leaving && g.happy ? Math.abs(Math.sin(g.leaving * 12)) * 34 : 0;
        ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1);
        drawGuest(ctx, g, x, SEAT_Y + (1 - k) * 90 - hop, g.leaving ? (g.happy ? 1 : 0) : this.mood(g), t, this.shut(g) ? 1 : g.swell);
        ctx.restore();
      }
      drawTable(ctx, x, 535);
      if (g && this.blocked(i)) { ctx.fillStyle = 'rgba(255,240,220,0.9)'; ctx.font = `900 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('blocked', x, 545); }
    });
    this.seats.forEach((g, i) => { if (g && !g.leaving && g.in > 0.7) if (g.kind === 'angler' && !g.awake) this.drawZzz(ctx, this.seatX(i), 300, t); else drawOrder(ctx, this.seatX(i), g.orders.length > 4 ? 284 : 300, g.orders, g.wait === Infinity ? null : this.mood(g), t); });
    drawFishAt(ctx, this.hero, this.wx, this.wy + Math.sin(t * 3) * 5, 1.15, this.face, t, { roll: 0 });
    if (this.plate.length) this.drawPlate(ctx, this.wx + this.face * 64, this.wy - 26, 0.7);
    drawCounterTop(ctx, W, 690);
    // the plate on the counter shows what you have so far
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(W / 2, PLATE_Y + 22, 120, 24, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d5e4ec'; ctx.beginPath(); ctx.ellipse(W / 2, PLATE_Y + 20, 92, 15, 0, 0, TAU); ctx.fill();
    if (this.plate.length) this.drawPlate(ctx, W / 2, PLATE_Y - 6, 1.15);
    this.pantry.forEach((id, i) => {
      const x = this.foodX(i), r = Math.min(66, W * this.gap * 0.42);
      ctx.fillStyle = '#1f5f6c'; ctx.beginPath(); ctx.arc(x, ROW_Y + 6, r, 0, TAU); ctx.fill(); ctx.fillStyle = FOOD[id].grill ? '#ffd9b8' : FOOD[id].pot ? '#d5efc4' : '#fff6df'; ctx.beginPath(); ctx.arc(x, ROW_Y, r, 0, TAU); ctx.fill();
      drawFood(ctx, id, x, ROW_Y - 4, r / 48, t);
      ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.min(26, W * 0.015)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(FOOD[id].name, x, ROW_Y + r + 26, W * this.gap - 6);
    });
    if (this.pantry.some((id) => FOOD[id].grill)) {
      drawGrill(ctx, (this.grillX(0) + this.grillX(1)) / 2, ROW_Y, W * (this.hasPot ? 0.22 : 0.25), t);
      this.grill.forEach((g, i) => {
        if (!g) return;
        const x = this.grillX(i), burnt = g.t >= COOK + BURN, done = g.t >= COOK, k = done ? (g.t - COOK) / BURN : g.t / COOK, pulse = done && !burnt ? 1 + Math.sin(t * 9) * 0.06 : 1;
        drawFood(ctx, burnt ? 'coal' : done ? `${g.food}+` : g.food, x, ROW_Y - 22, 1.5 * pulse, t);
        if (burnt) return;
        ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x, ROW_Y - 18, 62, 0, TAU); ctx.stroke();
        ctx.strokeStyle = done ? (k > 0.6 ? '#ff4a3a' : '#5cff7a') : '#ffd23f'; ctx.beginPath(); ctx.arc(x, ROW_Y - 18, 62, -Math.PI / 2, -Math.PI / 2 + TAU * (done ? 1 - k : k)); ctx.stroke();
      });
    }
    if (this.hasPot) drawPot(ctx, this.potX, ROW_Y, Math.min(62, W * 0.034), this.pot && { food: this.pot.food, k: Math.min(1, this.pot.t / SOUP), left: this.pot.left }, t);
    if (this.streak >= 2) {
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(30,14,6,0.6)'; ctx.fillRect(40, 604, 250, 50); ctx.fillStyle = '#ffb3f0'; ctx.fillRect(40, 648, 250 * clamp(this.streakT / STREAK_TIME, 0, 1), 6);
      ctx.fillStyle = '#ffffff'; ctx.font = `900 28px ${FONT}`; ctx.fillText(`${this.streak} in a row  +${Math.min(STREAK_MAX, this.streak) * 3}%`, 54, 638);
    }
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.6);
    if (this.phase === 'intro') this.drawIntro(ctx, t);
  }

  drawZzz(ctx, x, y, t) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, 84, 56, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6f86a0'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { ctx.font = `900 ${30 + i * 9}px ${FONT}`; ctx.fillText('Z', x - 34 + i * 32, y + 16 - i * 7 + Math.sin(t * 3 + i) * 4); }
  }

  drawPlate(ctx, x, y, s) {
    const d = dishOf(this.plate);
    if (d) { drawDish(ctx, d, x, y - 6, s); return; }
    this.plate.forEach((f, i) => drawFood(ctx, f, x + (i - (this.plate.length - 1) / 2) * 52 * s, y, s * 0.95));
  }

  drawIntro(ctx, t) {
    const W = this.worldW, T = THEMES[this.theme], news = [...(T ? [{ name: T.name, note: T.note, theme: this.theme }] : []), ...newOn(this.day)], v = visitorOf(this.day), h = 330 + Math.max(1, news.length) * 92, x = W / 2, y0 = Math.max(180, 520 - h / 2);
    ctx.fillStyle = 'rgba(30,14,6,0.6)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    ctx.fillStyle = '#fff6df'; ctx.fillRect(x - 430, y0, 860, h); ctx.strokeStyle = '#c98a2b'; ctx.lineWidth = 10; ctx.strokeRect(x - 430, y0, 860, h);
    ctx.textAlign = 'center'; ctx.fillStyle = '#6b3a1c'; ctx.font = `900 56px ${FONT}`; ctx.fillText(`The Salty Snail · Day ${this.day}`, x, y0 + 74);
    ctx.font = `800 34px ${FONT}`; ctx.fillStyle = '#8a5a34'; ctx.fillText(`Earn ${this.target} tips today`, x, y0 + 126);
    news.forEach((n, i) => {
      const y = y0 + 196 + i * 92;
      if (n.dish) drawDish(ctx, n.dish, x - 340, y - 8, 0.95); else if (n.theme) drawFood(ctx, { soup: 'carrot~', rush: 'juice', critic: 'patty+' }[n.theme], x - 340, y - 8, 1.1, t); else { ctx.save(); ctx.translate(x - 340, y - 8); ctx.scale(0.42, 0.42); drawGuest(ctx, { kind: n.guest, sp3: REGULARS }, 0, 0, 1, t, 0.5); ctx.restore(); }
      ctx.textAlign = 'left'; ctx.fillStyle = '#6b3a1c'; ctx.font = `900 34px ${FONT}`; ctx.fillText(n.dish ? `New dish: ${n.name}` : n.name, x - 262, y - 4);
      ctx.font = `800 25px ${FONT}`; ctx.fillStyle = '#8a5a34'; ctx.fillText(n.dish ? DISHES[n.dish].need.map((f) => (f.endsWith('+') ? 'grilled ' : f.endsWith('~') ? 'pot of ' : '') + FOOD[rawOf(f)].name.toLowerCase()).join(' + ') : n.note, x - 262, y + 30);
    });
    ctx.textAlign = 'center';
    if (!news.length) { ctx.font = `800 32px ${FONT}`; ctx.fillText(v ? `Someone special may visit: ${GUESTS[v].name}` : 'A busy day ahead!', x, y0 + 200); }
    ctx.fillStyle = '#2f9e5f'; ctx.fillRect(x - 200, y0 + h - 108, 400, 80); ctx.fillStyle = '#ffffff'; ctx.font = `900 44px ${FONT}`; ctx.fillText('Open up!', x, y0 + h - 54);
  }
}
