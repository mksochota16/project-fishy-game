/**
 * Shell memory at the pirate market: Captain Inkbeard hides a pearl under a
 * shell, shuffles, and you tap the right one. He learns new tricks as the
 * rounds go on (ink puffs, two pearls, swapped hats, fake shuffles). After a
 * right guess you keep the points or play double: win the next round and
 * they double, miss and they are gone. Points only, never coins. Two wrong
 * guesses end the game. Every fifth round is a duel with a twist of its own,
 * and each duel you win puts a new trophy on the shelf.
 */
import { Adventure, FONT } from './adventure.js';
import { rand, randInt, chance, pick } from '../core/rng.js';
import { TAU, clamp, damp } from '../core/util.js';
import { LOOT, normalizeLoot } from '../data/loot.js';
import { ICONS } from '../ui/icons.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawMarket, drawCounter, drawInkbeard, drawShellCup, drawShellHat, drawPearlBall, drawBubbleText, drawTray, drawLoot } from '../render/marketArt.js';

export const MAX_ROUNDS = 15;
const DARK_TIME = 1;
/** Rounds 5, 10 and 15 are duels: each has a trick seen nowhere else. */
export const DUELS = { 5: 'rush', 10: 'three', 15: 'hop' };
const MAX_DOUBLES = 3;
const BASE_Y = 640;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/** What each round looks like. New tricks arrive one at a time. */
export function roundPlan(round) {
  const duel = DUELS[round] || null;
  return {
    duel,
    shells: round < 3 ? 3 : round < 7 ? 4 : 5,
    pearls: { 4: 2, 7: 2, 9: 3, 12: 3, 13: 2 }[round] || 1,
    ink: round >= 3 && duel !== 'hop',   // you have to see the pearl hop
    hats: round >= 6,
    fake: round >= 7,
    dark: round >= 8 && !duel,
    moves: round >= 11 && !duel,
    swaps: Math.min(15, 3 + Math.round(round * 1.5)),
    dur: clamp(0.62 - round * 0.036, 0.27, 0.62),
    news: {
      3: 'Ink puffs hide my hands!', 4: 'Two pearls. Find both!', 5: 'A duel! I get faster and faster!', 6: 'Now the hats swap too…', 7: 'Beware of my fake moves!',
      8: 'Who blew out the lights?', 9: 'Three pearls! Find them all!', 10: 'A duel! Three shells at a time!', 11: 'High waves! Hold on to the table!', 15: 'The last duel! My pearl can hop!',
    }[round] || null,
  };
}
export const roundPoints = (round) => 10 + 2 * (round - 1) + (DUELS[round] ? 10 : 0);

export class ShellMemory extends Adventure {
  static id = 'memory';
  static title = 'Pirate market';
  static blurb = 'Outsmart Captain Inkbeard: follow the pearl under the shells.';
  static howTo = 'Captain Inkbeard hides a pearl under a shell. Keep your eye on the shell while he shuffles, then tap it. His hats and ink are only there to trick you! After a right guess, keep your points or play double. Every fifth round is a duel: win it for a trophy. Two wrong guesses and the game is over.';
  static unlockLevel = 3;
  static pay = 3;

  begin() {
    this.setup();
    this.round = 0; this.misses = 0;
    this.won = 0; this.duelsWon = 0; this.trophies = [];
    this.state.loot = normalizeLoot(this.state.loot);
    this.shift = 0; this.dark = 0;
    this.pot = 0; this.doubles = 0;
    this.mood = 'sly'; this.say = null;
    this.puff = null;
    this.newRound();
  }

  starThresholds() { return [40, 100, 220]; }

  slotX(i, n) {
    const W = this.worldW, span = Math.min(W * 0.72, 230 * (n - 1));
    return W / 2 - span / 2 + (n > 1 ? (span * i) / (n - 1) : 0);
  }

  newRound() {
    this.round++;
    const p = this.plan = roundPlan(this.round), n = p.shells;
    this.shells = Array.from({ length: n }, (_, i) => ({ x: this.slotX(i, n), lift: 0, arc: 0, pearl: false, hat: i, hx: 0, hy: 0 }));
    while (this.shells.filter((s) => s.pearl).length < p.pearls) pick(this.shells).pearl = true;
    this.phase = 'show';            // show → hide → shuffle → pick → reveal → choose
    this.pt = 0;
    this.left = p.swaps;
    this.act = null;
    this.found = 0;
    this.puff = null;
    this.dark = 0; this.darkAt = p.dark ? randInt(2, p.swaps - 2) : -1;   // the lights go out once
    this.hops = 0;
    this.mood = 'sly';
    this.say = p.news || (this.round === 1 ? 'Ahoy! Watch the pearl!' : pick(['Watch closely!', 'You will never get this one.', 'My arms are faster!', 'Ready, little fish?']));
    this.hint = `${p.duel ? 'Duel! ' : ''}Round ${this.round} of ${MAX_ROUNDS}: watch the pearl${p.pearls > 1 ? 's' : ''}!`;
  }

  /** The next thing the captain does: a swap, a fake swap, a hat swap or an ink puff. */
  nextAct() {
    const p = this.plan, [a, b, c] = [...this.shells].sort(() => Math.random() - 0.5);
    const r = Math.random();
    let kind = 'swap';
    if (p.duel === 'hop' && this.hops < 3 && this.left <= p.swaps - 4 * (this.hops + 1)) {
      this.hops++;
      const from = this.shells.find((s) => s.pearl), to = pick(this.shells.filter((s) => !s.pearl));
      this.act = { kind: 'hop', a: from, b: to, t: 0, dur: 1.15 };
      this.emit('minigame:pop');
      return;
    }
    if (p.duel === 'three' && r < 0.45) {
      this.left--;
      this.act = { kind: 'three', a, b, c, ax: a.x, bx: b.x, cx: c.x, t: 0, dur: p.dur * 1.7 };
      this.emit('minigame:tick');
      return;
    }
    if (this.left === this.darkAt) { this.dark = DARK_TIME; this.darkAt = -1; this.emit('minigame:splash'); }
    if (p.fake && r < 0.2) kind = 'fake'; else if (p.hats && r < 0.38) kind = 'hats'; else this.left--;
    // the first duel starts slowly and ends very fast
    const pace = p.duel === 'rush' ? 1.35 - 0.75 * (1 - this.left / p.swaps) : 1;
    this.act = { kind, a, b, ax: a.x, bx: b.x, t: 0, dur: p.dur * pace * (kind === 'hats' ? 0.9 : 1) * (0.75 + 0.25 * Math.min(2.4, Math.abs(a.x - b.x) / 230)) };
    // ink hides the middle of a swap for a moment, never the whole of it
    if (p.ink && kind === 'swap' && !this.puff && this.dark <= 0 && chance(0.22)) { this.puff = { x: (a.x + b.x) / 2, t: 0 }; this.emit('minigame:splash'); }
    else this.emit('minigame:tick');
  }

  update(dt) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    this.pt += dt;
    this.dark = Math.max(0, this.dark - dt);
    this.shift = this.plan.moves && this.phase === 'shuffle' ? damp(this.shift, Math.sin(this.pt * 1.5) * 95, 4, dt) : damp(this.shift, 0, 7, dt);
    if (this.puff) { this.puff.t += dt; if (this.puff.t > 0.75) this.puff = null; }
    if (this.phase === 'show') {
      for (const s of this.shells) s.lift = Math.min(1, s.lift + dt * 3);
      if (this.pt > (this.plan.news ? 2.4 : 1.7)) { this.phase = 'hide'; this.pt = 0; }
    } else if (this.phase === 'hide') {
      for (const s of this.shells) s.lift = Math.max(0, s.lift - dt * 3.5);
      if (this.pt > 0.5) { this.phase = 'shuffle'; this.say = null; this.hint = 'Shuffling…'; }
    } else if (this.phase === 'shuffle') this.shuffle(dt);
    else if (this.phase === 'reveal') {
      for (const s of this.shells) if (s.picked || (this.pt > 0.5 && s.pearl)) s.lift = Math.min(1, s.lift + dt * 4);
      if (this.pt > 1.7) this.afterReveal();
    } else if (this.phase === 'pick') for (const s of this.shells) if (s.picked) s.lift = Math.min(1, s.lift + dt * 4);
  }

  shuffle(dt) {
    if (!this.act) {
      if (this.left <= 0) { this.phase = 'pick'; this.say = pick(['Well? Where is it?', 'Choose wisely!', 'Tap a shell, if you dare!']); this.dark = 0; this.hint = this.plan.pearls > 1 ? `Find ${this.plan.pearls > 2 ? 'all three' : 'both'} pearls` : 'Tap the shell with the pearl'; return; }
      this.nextAct();
    }
    const c = this.act;
    c.t += dt / c.dur;
    const k = ease(Math.min(1, c.t)), up = Math.sin(k * Math.PI);
    if (c.kind === 'hop') { c.a.lift = c.b.lift = Math.min(1, Math.sin(Math.min(1, c.t) * Math.PI) * 1.6) * 0.8; }
    else if (c.kind === 'three') {
      c.a.x = c.ax + (c.bx - c.ax) * k; c.b.x = c.bx + (c.cx - c.bx) * k; c.c.x = c.cx + (c.ax - c.cx) * k;
      c.a.arc = up * 60; c.b.arc = 0; c.c.arc = -up * 44;
    } else if (c.kind === 'hats') {
      for (const [s, to] of [[c.a, c.b], [c.b, c.a]]) { s.hx = (to.x - s.x) * k; s.hy = -up * (s === c.a ? 90 : 45); }
    } else {
      // a fake goes a third of the way and comes back
      const q = c.kind === 'fake' ? up * 0.36 : k, h = c.kind === 'fake' ? up * 0.6 : up;
      c.a.x = c.ax + (c.bx - c.ax) * q; c.b.x = c.bx + (c.ax - c.bx) * q;
      c.a.arc = h * 44; c.b.arc = -h * 44;
    }
    if (c.t < 1) return;
    c.a.arc = c.b.arc = 0;
    if (c.c) c.c.arc = 0;
    if (c.kind === 'hop') { c.a.lift = c.b.lift = 0; c.a.pearl = false; c.b.pearl = true; }
    if (c.kind === 'hats') { [c.a.hat, c.b.hat] = [c.b.hat, c.a.hat]; for (const s of [c.a, c.b]) s.hx = s.hy = 0; }
    this.act = null;
  }

  down(w) {
    if (this.phase === 'choose') {
      if (Math.abs(w.y - 790) > 80) return;
      const W = this.worldW;
      if (Math.abs(w.x - (W / 2 - 260)) < 235) this.keep(); else if (Math.abs(w.x - (W / 2 + 260)) < 235) this.double();
      return;
    }
    if (this.phase !== 'pick') return;
    const s = this.shells.find((h) => !h.picked && Math.abs(h.x + this.shift - w.x) < 100 && Math.abs(BASE_Y - 50 - w.y) < 130);
    if (!s) return;
    s.picked = true;
    if (s.pearl) {
      this.found++;
      this.emit('minigame:point');
      this.popAt(s.x, BASE_Y - 160, 'Found it!', '#d6ffbf');
      if (this.found < this.plan.pearls) { this.hint = this.plan.pearls - this.found > 1 ? 'Two more pearls to find' : 'One more pearl to find'; return; }
      this.pot = this.pot * 2 + roundPoints(this.round);
      this.won++;
      if (this.plan.duel) this.winDuel();
      this.mood = 'angry';
      this.say = pick(['Barnacles!', 'Impossible!', 'Beginner\'s luck!', 'Arrr! Again!']);
    } else {
      this.misses++;
      this.emit('minigame:bonk');
      this.lost = this.pot;
      this.pot = 0;
      this.mood = 'happy';
      this.say = this.misses >= 2 ? 'Har har! Come back soon!' : 'Har har! Not there!';
      if (this.lost) this.popAt(s.x, BASE_Y - 160, `${this.lost} points gone`, '#ffb3b3');
      this.hint = this.misses >= 2 ? 'Game over' : 'One more miss ends the game';
    }
    this.phase = 'reveal';
    this.pt = 0;
  }

  /** A duel won: the captain hands over a trophy the shelf doesn't have yet. */
  winDuel() {
    this.duelsWon++;
    const next = LOOT.find((l) => !this.state.loot.includes(l.id));
    if (!next) return;
    this.state.loot.push(next.id);
    this.trophies.push(next);
    this.popAt(this.worldW / 2, 230, `Trophy: ${next.name}!`, '#ffe680');
    this.emit('save:request');
  }
  extraRewards() {
    return [...super.extraRewards(), ...this.trophies.map((l) => `${ICONS.star} Trophy for the shelf: ${l.name}`)];
  }

  afterReveal() {
    if (this.misses >= 2) { this.finished = true; return; }
    if (this.pot > 0) {
      if (this.round >= MAX_ROUNDS || this.doubles >= MAX_DOUBLES) { this.keep(); return; }
      this.phase = 'choose'; this.mood = 'sly'; this.say = 'Keep it… or play double?'; this.hint = 'Your choice!';
      return;
    }
    this.doubles = 0;
    this.advance();
  }
  keep() {
    this.score += this.pot;
    this.popAt(this.worldW / 2, 300, `+${this.pot} points!`, '#ffe680');
    this.emit('minigame:pop');
    this.pot = 0; this.doubles = 0;
    this.advance();
  }
  double() { this.doubles++; this.emit('minigame:splash'); this.advance(); }
  advance() { if (this.round >= MAX_ROUNDS) this.finished = true; else this.newRound(); }

  draw(ctx, t) {
    if (!this.shells) return;
    const W = this.worldW;
    drawMarket(ctx, W, t);
    const arms = this.act ? [this.act.a, this.act.b].sort((a, b) => a.x - b.x).map((s) => ({ x: s.x + this.shift, y: BASE_Y - 96 - s.arc })) : [];
    drawInkbeard(ctx, W / 2, 400, this.mood, t, arms);
    drawCounter(ctx, W);
    // the trophy shelf on the front of the counter
    const gap = Math.min(150, (W - 520) / 6);
    ctx.fillStyle = '#3f2413'; ctx.fillRect(W / 2 - gap * 3.1, 846, gap * 6.2, 14);
    LOOT.forEach((l, i) => drawLoot(ctx, l.id, W / 2 + (i - 2.5) * gap, 800, this.state.loot.includes(l.id), t));
    // the player's fish watches from the side, happy or dazed
    const won = this.mood === 'angry', lost = this.mood === 'happy';
    drawFishAt(ctx, this.hero, 210, 500 - (won ? Math.abs(Math.sin(t * 8)) * 40 : Math.sin(t * 2) * 8), 1.5, 1, t, { roll: lost ? Math.sin(t * 6) * 0.25 : 0, happy: !lost });
    ctx.save(); ctx.translate(this.shift, 0);
    if (this.plan.moves) drawTray(ctx, this.slotX(0, this.shells.length) - 105, this.slotX(this.shells.length - 1, this.shells.length) + 105, BASE_Y + 14, this.shift);
    const hop = this.act?.kind === 'hop' ? this.act : null;
    for (const s of [...this.shells].sort((a, b) => b.arc - a.arc)) {
      const y = BASE_Y - s.arc, up = s.lift * 105, tilt = -s.lift * 0.25;
      if (s.pearl && s.lift > 0.05 && !hop) drawPearlBall(ctx, s.x, y - 8);
      drawShellCup(ctx, s.x, y - up, tilt, s.picked && !s.pearl);
      drawShellHat(ctx, s.hat, s.x + s.hx, y - up + s.hy, tilt);
    }
    if (hop) { const k = clamp((hop.t - 0.25) / 0.5, 0, 1); drawPearlBall(ctx, hop.a.x + (hop.b.x - hop.a.x) * k, BASE_Y - 8 - Math.sin(k * Math.PI) * 210); }
    if (this.puff) {
      const k = this.puff.t / 0.75;
      ctx.fillStyle = `rgba(24,20,50,${0.92 * (1 - k * k)})`;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(this.puff.x + Math.cos(i * 2.4) * (20 + 90 * k), BASE_Y - 50 + Math.sin(i * 2.4) * (20 + 55 * k), 50 + 24 * k, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    if (this.dark > 0) {
      // nearly black, but the shells can still just be made out
      const k = Math.min(1, (DARK_TIME - this.dark) * 6, this.dark * 5);
      ctx.fillStyle = `rgba(6,6,22,${0.84 * k})`; ctx.fillRect(-2, -2, W + 4, 904);
    }
    if (this.say) drawBubbleText(ctx, W / 2 + 190, 300, this.say, W);
    for (const p of this.pops) this.drawPop(ctx, p, 1.8);
    // two hearts: how many wrong guesses are left
    ctx.textAlign = 'left'; ctx.font = `900 30px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`Tries left: ${2 - this.misses}`, 60, 230);
    if (this.pot > 0) { ctx.fillStyle = '#ffe680'; ctx.fillText(`At stake: ${this.pot}`, 60, 272); }
    if (this.phase === 'choose') {
      const btn = (x, c, a, b) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 230, 728, 460, 136); ctx.fillStyle = c; ctx.fillRect(x - 230, 718, 460, 136);
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; ctx.fillText(a, x, 778); ctx.font = `800 29px ${FONT}`; ctx.fillText(b, x, 826);
      };
      btn(W / 2 - 260, '#3a9d5d', `Keep ${this.pot}`, 'Safe in your pocket');
      btn(W / 2 + 260, '#d8593f', 'Play double', `Win: ${this.pot * 2 + roundPoints(this.round + 1)}, miss: 0`);
    }
  }
}
