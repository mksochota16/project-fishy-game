/**
 * Moon grotto: turn mirrors and crystals to guide moonbeams through the cave
 * and wake all the sleeping glow creatures. 20 levels, no time limit; fewer
 * taps give more stars, and a hint appears after a while.
 */
import { Adventure, FONT } from './adventure.js';
import { finishTrip, prizeLine } from './trip.js';
import { TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { drawCave, drawBeams, drawPiece, drawSource, drawTint, drawPool, drawRockCell, drawSleeper } from '../render/grottoArt.js';
import { COLS, ROWS, LEVELS, loadLevel, shine, solutions, nearest, starsFor, normalizeGrotto } from '../data/grotto.js';
import { ICONS } from '../ui/icons.js';

const HINT_AFTER = 40;

export class MoonGrotto extends Adventure {
  static id = 'grotto';
  static title = 'Moon grotto';
  static blurb = 'Guide moonbeams with mirrors and crystals to wake the glow creatures.';
  static howTo = 'Tap a mirror to turn it and send the moonbeam another way. Light every sleeping creature to finish the level. Clear crystals split a beam in two, coloured ones tint it, and a beam that falls into a moon pool comes out of the other one. Take all the time you need; fewer taps give more stars.';
  static unlockLevel = 26;
  static tab = 'trips';
  static solo = false;
  static pay = 1;
  static prizeFrom = ' on level 5 or later';
  static cannotStart() { return null; }

  begin() {
    this.coins = 0; this.pops = []; this.bits = [];
    this.save = this.state.grotto = this.state.grotto || normalizeGrotto(null);
    this.lv = null; this.level = -1; this.won = 0;
    this.hint = 'Choose a level';
  }
  participants() { return []; }
  starThresholds() { return [20, 40, 60]; }
  get tooEasy() { return this.level < 4; }
  open(i) { return i === 0 || this.save.stars[i - 1] > 0 || this.save.stars[i] > 0; }

  // ---------- level map ----------
  node(i) { const W = this.worldW, per = 5, w = Math.min(330, (W - 80) / per); return { x: W / 2 + (i % per - (per - 1) / 2) * w, y: 290 + Math.floor(i / per) * 155, w: w - 18, h: 138 }; }
  play(i) {
    this.level = i; this.lv = loadLevel(i); this.turned = [...this.lv.start]; this.sols = solutions(this.lv); this.par = nearest(this.turned, this.sols).length;
    this.taps = 0; this.since = 0; this.spin = this.turned.map(() => 0); this.wake = this.lv.sleepers.map(() => 0); this.show = -1; this.hints = 0;
    this.light();
  }
  get cell() { return Math.min(107, (this.worldW - 40) / COLS); }
  at(x, y) { const c = this.cell; return { x: this.worldW / 2 + (x - (COLS - 1) / 2) * c, y: 156 + c / 2 + y * c }; }
  get buttons() { const W = this.worldW, y = 812, h = 76; return [{ id: 'map', text: 'Levels', x: W / 2 - 405, y, w: 250, h, c: '#5a6bb0' }, { id: 'reset', text: 'Start over', x: W / 2 - 125, y, w: 250, h, c: '#5a6bb0' }, { id: 'hint', text: this.since < HINT_AFTER ? `Hint in ${Math.ceil(HINT_AFTER - this.since)} s` : 'Hint', x: W / 2 + 155, y, w: 250, h, c: this.since < HINT_AFTER ? '#4a4f70' : '#ff9a3c' }]; }

  down(w) {
    const hit = (r) => w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h;
    if (this.won) return;
    if (!this.lv) {
      const i = LEVELS.findIndex((_, k) => { const n = this.node(k); return Math.abs(w.x - n.x) < n.w / 2 && Math.abs(w.y - n.y) < n.h / 2; });
      if (i < 0) return;
      if (this.open(i)) { this.play(i); this.emit('minigame:pop'); } else this.emit('minigame:bonk');
      return;
    }
    const b = this.buttons.find(hit);
    if (b) {
      if (b.id === 'map') { this.lv = null; this.hint = 'Choose a level'; } else if (b.id === 'reset') this.play(this.level);
      else if (this.since >= HINT_AFTER) { const todo = nearest(this.turned, this.sols); this.show = todo[0] ?? -1; this.hints++; this.since = HINT_AFTER - 12; } else { this.emit('minigame:bonk'); return; }
      this.emit('minigame:pop'); return;
    }
    const c = this.cell; let best = -1, bd = c * 0.75;
    this.lv.pieces.forEach((q, k) => { const p = this.at(q.x, q.y), d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; best = k; } });
    if (best < 0) return;
    this.turned[best] = !this.turned[best]; this.spin[best] = 1; this.taps++; if (this.show === best) this.show = -1;
    this.emit('minigame:tick'); this.light();
  }
  light() {
    const was = this.lit?.size && this.litLevel === this.level ? this.lit : new Set(); this.beam = shine(this.lv, this.turned); this.lit = this.beam.lit; this.litLevel = this.level;
    for (const s of this.lit) if (!was.has(s)) { const q = this.lv.sleepers[s], p = this.at(q.x, q.y); this.burst(p.x, p.y, '#fff2a8', 8); this.emit('minigame:point'); }
    if (this.lit.size === this.lv.sleepers.length && this.taps) this.win();
    this.setHint();
  }
  win() {
    const n = starsFor(this.taps, this.par), old = this.save.stars[this.level], i = this.level;
    this.won = 0.01; this.got = n; this.score = n * 20; this.addCoins(Math.max(0, n - old) * (15 + i * 3)); this.save.stars[i] = Math.max(old, n); this.fresh = old === 0;
    if (this.fresh && this.save.stars.every((s) => s > 0)) { this.state.player.pearls += 5; this.all = true; }
    this.popAt(this.worldW / 2, 420, 'Everyone is awake!', '#ffe680'); this.pops[this.pops.length - 1].t = 2;
  }
  setHint() { this.hint = this.lv ? `${this.level + 1}. ${LEVELS[this.level].name}: ${this.lit.size} of ${this.lv.sleepers.length} awake, ${this.taps} tap${this.taps === 1 ? '' : 's'} (best ${this.par})` : 'Choose a level'; }

  update(dt) {
    this.fade(dt);
    if (!this.lv || dt <= 0) return;
    this.since += dt;
    this.spin = this.spin.map((s) => Math.max(0, s - dt * 6)); this.wake = this.wake.map((s, k) => Math.max(0, Math.min(1, s + (this.lit.has(k) ? dt * 3 : -dt * 3))));
    if (this.won && (this.won += dt) > 2.2) this.finished = true;
  }
  finish() { finishTrip(this, this.won ? this.lv.sleepers.length : 0); }
  extraRewards() {
    const out = this.coins ? [`${ICONS.coin} ${this.paid(this.coins)} of the coins are for new stars`] : [];
    if (this.won) out.push(`${ICONS.star} ${LEVELS[this.level].name}: ${this.taps} tap${this.taps === 1 ? '' : 's'}, the fewest is ${this.par}`);
    if (this.fresh && this.level + 1 < LEVELS.length) out.push(`${ICONS.star} Level ${this.level + 2} is open`);
    if (this.all) out.push(`${ICONS.pearl || ICONS.star} The whole grotto is awake: +5 pearls`);
    return [...out, ...prizeLine(this)];
  }

  // ---------- drawing ----------
  draw(ctx, t) {
    const W = this.worldW; drawCave(ctx, W, t);
    if (!this.lv) { this.drawMap(ctx, t); for (const p of this.pops) this.drawPop(ctx, p); return; }
    const c = this.cell, lv = this.lv, a = this.at(0, 0);
    ctx.fillStyle = 'rgba(12,10,44,0.5)'; ctx.beginPath(); ctx.roundRect(a.x - c / 2 - 8, a.y - c / 2 - 6, c * COLS + 16, c * ROWS + 12, 26); ctx.fill();
    ctx.fillStyle = 'rgba(170,180,255,0.07)'; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const p = this.at(x, y); ctx.fillRect(p.x - c / 2 + 3, p.y - c / 2 + 3, c - 6, c - 6); }
    const put = (q, fn) => { const p = this.at(q.x, q.y); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(c / 107, c / 107); fn(); ctx.restore(); };
    for (const l of Object.values(lv.pools)) l.forEach((q) => put(q, () => drawPool(ctx, lv.at(q.x, q.y), t)));
    drawBeams(ctx, this.beam.rays, (x, y) => this.at(x, y), t);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const s = lv.at(x, y); if (s === '#') put({ x, y }, () => drawRockCell(ctx, x * 7 + y)); else if ('RGU'.includes(s)) put({ x, y }, () => drawTint(ctx, s, t)); }
    lv.beams.forEach((b) => put(b, () => drawSource(ctx, Math.atan2(b.dy, b.dx), t)));
    lv.sleepers.forEach((s, k) => put(s, () => drawSleeper(ctx, s.want, k + this.level, this.wake[k], t + k, !!this.won)));
    lv.pieces.forEach((q, k) => put(q, () => { if (this.show === k) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 48 + Math.sin(t * 6) * 4, 0, TAU); ctx.stroke(); } const slash = q.slash !== this.turned[k]; ctx.rotate((slash ? -1 : 1) * Math.PI / 4 - this.spin[k] * Math.PI / 2 * (slash ? -1 : 1)); drawPiece(ctx, q.split, t); }));
    this.drawBits(ctx);
    ctx.textAlign = 'center';
    if (!this.won) for (const b of this.buttons) { ctx.fillStyle = b.c; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 26); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 32px ${FONT}`; ctx.fillText(b.text, b.x + b.w / 2, b.y + 49, b.w - 20); }
    else for (let i = 0; i < 3; i++) star(ctx, W / 2 + (i - 1) * 110, 520, 46 * Math.min(1, Math.max(0, this.won * 3 - i)), i < this.got ? '#ffd23f' : 'rgba(255,255,255,0.25)');
    for (const p of this.pops) this.drawPop(ctx, p, 2);
  }
  drawMap(ctx, t) {
    ctx.textAlign = 'center';
    LEVELS.forEach((l, i) => {
      const n = this.node(i), open = this.open(i), s = this.save.stars[i];
      ctx.fillStyle = s ? '#4b5bb8' : open ? '#ff9a3c' : 'rgba(255,255,255,0.13)'; ctx.beginPath(); ctx.roundRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h, 24); ctx.fill();
      ctx.fillStyle = open ? '#fff' : 'rgba(255,255,255,0.5)'; ctx.font = `900 46px ${FONT}`; ctx.fillText(i + 1, n.x, n.y - 14); ctx.font = `800 25px ${FONT}`; ctx.fillText(open ? l.name : 'Locked', n.x, n.y + 20, n.w - 16);
      for (let k = 0; k < 3; k++) star(ctx, n.x + (k - 1) * 36, n.y + 46, 14, k < s ? '#ffd23f' : 'rgba(10,10,40,0.35)');
    });
  }
}
function star(ctx, x, y, r, c) { if (r <= 0) return; ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); }
