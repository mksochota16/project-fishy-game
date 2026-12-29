/**
 * Base for the big games outside the tank: a full-screen scene that pays
 * about three times the normal star coins plus the coins picked up on the
 * way, with shared floating texts and particle bursts.
 */
import { Minigame } from './base.js';
import { rand } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { GAME_PAY } from '../data/economy.js';
import { fishStats } from '../data/stats.js';
import { drawPopText } from '../render/minigameArt.js';
import { ICONS } from '../ui/icons.js';

export const FONT = 'ui-rounded, "Nunito", system-ui, sans-serif';

export class Adventure extends Minigame {
  static duration = 0;
  static solo = true;
  static scene = true;
  static pay = 3;

  /** Call first in begin(): picks the fish and resets the shared bits. */
  setup() {
    this.fish = this.takeFish();
    this.stats = this.fish ? fishStats(this.fish) : { speed: 50, agility: 50, stamina: 50 };
    this.coins = 0;
    this.pops = [];
    this.bits = [];
  }

  participants() { return this.fish ? [this.fish] : []; }
  coinBonus() { return this.coins || 0; }
  /** What n coins from the game are really worth on the results card. */
  paid(n) { return Math.round(n * GAME_PAY * (this.payK || 1)); }
  extraRewards() { return this.paid(this.coins) ? [`${ICONS.coin} ${this.paid(this.coins)} of the coins picked up on the way`] : []; }
  /** The fish to draw: babies are shown a little bigger so they stay readable. */
  get hero() { return { ...this.fish, growth: Math.max(0.6, this.fish.growth) }; }
  /** The best score so far, for the record flag. */
  get bestBefore() { return this.state.games?.[this.constructor.id]?.best || 0; }
  /** True when the fish is gone (sold elsewhere, state reloaded): the game just ends. */
  gone() {
    if (this.fish && this.game.fishById(this.fish.id)) return false;
    this.finished = true;
    return true;
  }

  emit(name, ...a) { this.game.events.emit(name, ...a); }
  addCoins(n) { this.coins += n; }
  popAt(x, y, text, color, extra) { this.pops.push({ x, y, text, t: 1.1, color, ...extra }); }
  burst(x, y, color, n, { left = 420, right = 160 } = {}) {
    for (let i = 0; i < n; i++) this.bits.push({ x, y, vx: rand(-left, right), vy: rand(-340, 160), r: rand(5, 14), t: rand(0.4, 0.8), color });
  }

  /** Age the floating texts and particles. */
  fade(dt) {
    for (const list of [this.pops, this.bits]) for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.t -= dt;
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
      if (p.t <= 0) list.splice(i, 1);
    }
  }

  /**
   * A row of cards to choose from (seas, tracks, …) before the run starts.
   * items: [{ id, name, note, locked, art(ctx, x, y) }]. While `this.menu`
   * is set the game should not run; menuTap() returns the chosen id or null.
   */
  openMenu(title, items) { this.menu = { title, items }; }
  cardRect(i) {
    const n = this.menu.items.length, W = this.worldW;
    if (n > 5) {
      // too many for one row: two rows of smaller cards
      const per = Math.ceil(n / 2), row = Math.floor(i / per), k = i % per, m = row ? n - per : per, w2 = Math.min(330, (W - 100) / per - 22);
      return { x: W / 2 - (m * (w2 + 22) - 22) / 2 + k * (w2 + 22), y: 232 + row * 330, w: w2, h: 312, small: true };
    }
    const w = Math.min(400, (W - 120) / n - 30), gap = 30;
    return { x: W / 2 - (n * (w + gap) - gap) / 2 + i * (w + gap), y: 250, w, h: 440 };
  }
  menuTap(w) {
    const i = this.menu.items.findIndex((it, k) => { const r = this.cardRect(k); return w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h; });
    const it = this.menu.items[i];
    if (!it) return null;
    if (it.locked) { this.emit('minigame:bonk'); return null; }
    this.emit('minigame:pop');
    this.menu = null;
    return it.id;
  }
  drawMenu(ctx) {
    const W = this.worldW;
    ctx.fillStyle = 'rgba(6,30,50,0.55)'; ctx.fillRect(-2, -2, W + 4, 904);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `900 58px ${FONT}`;
    ctx.fillText(this.menu.title, W / 2, 205);
    this.menu.items.forEach((it, i) => {
      const r = this.cardRect(i), cx = r.x + r.w / 2;
      ctx.fillStyle = it.locked ? '#a9b9c6' : '#ffffff'; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.save();
      const s = r.small ? 0.7 : 1;             // the art is drawn for a picture 260 high
      ctx.beginPath(); ctx.rect(r.x + 14, r.y + 14, r.w - 28, 260 * s); ctx.clip();
      if (it.locked) ctx.globalAlpha = 0.35;
      ctx.translate(cx, r.y + 14 + 130 * s); ctx.scale(s, s);
      it.art(ctx, 0, 0, (r.w - 28) / s);
      ctx.restore();
      ctx.fillStyle = '#123a52'; ctx.font = `900 ${Math.min(40, r.w * 0.115)}px ${FONT}`; ctx.fillText(it.name, cx, r.y + (r.small ? 238 : 335), r.w - 20);
      ctx.fillStyle = '#4a6b80'; ctx.font = `800 ${Math.min(30, r.w * 0.085)}px ${FONT}`; ctx.fillText(it.note || '', cx, r.y + (r.small ? 280 : 388), r.w - 20);
    });
  }

  drawBits(ctx) {
    for (const b of this.bits) { ctx.globalAlpha = Math.min(1, b.t * 2.5); ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  drawPop(ctx, p, s = 1.7) {
    ctx.save();
    ctx.translate(p.x, p.y - (1 - Math.min(1, p.t)) * 40);
    ctx.scale(s, s);
    drawPopText(ctx, 0, 0, p.text, Math.min(1, p.t * 2), p.color);
    ctx.restore();
  }
}
