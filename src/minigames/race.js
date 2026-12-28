/**
 * Fish race: your fish against three rivals, left to right across a reef
 * track. A ring shrinks around your fish to a beat; tap while it glows green
 * for a burst of speed. A tap off the beat makes your fish stumble. The
 * fish's speed stat sets how fast it cruises.
 */
import { Minigame } from './base.js';
import { rand, pick } from '../core/rng.js';
import { damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { fishStats, statLerp } from '../data/stats.js';
import { SPECIES } from '../data/species.js';
import { drawFishAt, drawPopText, drawSceneWater } from '../render/minigameArt.js';

const START_X = 130;
const LANES = [300, 440, 580, 720];
const ME = 2;                // the player's lane
const BEAT = 0.9;            // seconds per ring
const GREEN = 0.72;          // ring is green for the last part of each beat
const PLACE_SCORE = [30, 20, 10, 3];

/** Cruise speed (world units/s) for a speed stat. */
export const cruiseSpeed = (speedStat) => statLerp(speedStat, 62, 104);

export class FishRace extends Minigame {
  static id = 'race';
  static title = 'Fish race';
  static blurb = 'Race three rivals across the reef. Tap to the beat for bursts of speed!';
  static howTo = 'A ring shrinks around your fish. Tap when it glows green for a burst of speed; tapping off the beat makes your fish stumble. Faster fish cruise quicker, but good timing wins races.';
  static statHint = 'Speed sets how fast your fish cruises.';
  static duration = 32;
  static unlockLevel = 1;
  static solo = true;
  static scene = true;

  begin() {
    this.fish = this.takeFish();
    const W = this.worldW;
    this.finishX = W - 150;
    const stats = this.fish ? fishStats(this.fish) : { speed: 50 };
    const mine = cruiseSpeed(stats.speed);
    const level = this.state.player.level;
    const pool = SPECIES.filter((s) => !s.breed && s.unlockLevel <= Math.max(3, level + 4) && s.swim !== 'jelly');
    this.racers = LANES.map((y, i) => {
      const me = i === ME;
      return {
        me, y, x: START_X, v: 0,
        // rivals are ordinary reef fish: a fast fish of yours has the edge, a slow one needs good timing
        base: me ? mine : cruiseSpeed(rand(48, 66)) * rand(1.12, 1.3),
        boost: 0, stumble: 0, burstIn: rand(0.5, 2),
        species: me ? null : pick(pool).id,
        place: 0, ph: rand(0, TAU),
      };
    });
    this.beatT = 0;
    this.tappedBeat = -1;
    this.beatN = 0;
    this.places = 0;
    this.pops = [];
    this.done = 0;
    this.hint = this.fish ? `Go, ${this.fish.name}!` : '';
  }

  participants() { return this.fish ? [this.fish] : []; }
  starThresholds() { return [10, 20, 30]; }
  scoreText() { const p = this.racers?.[ME].place; return p ? ['1st', '2nd', '3rd', '4th'][p - 1] : '…'; }

  get me() { return this.racers[ME]; }
  get green() { return this.beatT / BEAT >= GREEN; }

  down() {
    const me = this.me;
    if (me.place) return;
    if (this.green && this.tappedBeat !== this.beatN) {
      this.tappedBeat = this.beatN;
      me.boost = 0.75;
      this.pops.push({ x: me.x, y: me.y - 60, text: 'Zoom!', t: 0.8 });
      this.game.events.emit('minigame:point');
    } else {
      me.stumble = 0.5;
      me.boost = 0;
      this.pops.push({ x: me.x, y: me.y - 60, text: 'Oops', t: 0.8, color: '#ffd0d0' });
      this.game.events.emit('minigame:miss');
    }
  }

  update(dt, t) {
    if (!this.racers) return;
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    if (dt <= 0) return;
    this.beatT += dt;
    if (this.beatT >= BEAT) { this.beatT -= BEAT; this.beatN++; }
    for (const r of this.racers) {
      if (!r.me && !r.place) {
        // rivals burst now and then on their own
        r.burstIn -= dt;
        if (r.burstIn <= 0) { r.boost = 0.6; r.burstIn = rand(1.2, 2.6); }
      }
      r.boost = Math.max(0, r.boost - dt);
      r.stumble = Math.max(0, r.stumble - dt);
      const target = r.place ? r.base * 0.4 : r.base * (r.boost > 0 ? 1.75 : 1) * (r.stumble > 0 ? 0.35 : 1);
      r.v = damp(r.v, target, 4, dt);
      r.x += r.v * dt;
      if (!r.place && r.x >= this.finishX) {
        r.place = ++this.places;
        if (r.me) {
          this.score = PLACE_SCORE[r.place - 1];
          this.pops.push({ x: r.x, y: r.y - 80, text: ['1st place!', '2nd place', '3rd place', '4th place'][r.place - 1], t: 2, color: r.place === 1 ? '#ffe680' : undefined });
          this.hint = '';
          this.game.events.emit(r.place === 1 ? 'minigame:point' : 'minigame:tick');
        }
      }
    }
    if (this.me.place) {
      this.done += dt;
      if (this.done > 1.6) this.finished = true;
    }
  }

  finish() {
    const st = this.state;
    if (!this.me.place) {
      // time ran out: place by distance
      const order = [...this.racers].sort((a, b) => b.x - a.x);
      this.me.place = Math.max(this.places + 1, order.indexOf(this.me) + 1);
      this.score = PLACE_SCORE[this.me.place - 1];
    }
    st.stats.races = (st.stats.races || 0) + 1;
    if (this.me.place === 1) st.stats.raceWins = (st.stats.raceWins || 0) + 1;
    this.game.events.emit('race:finished', this.me.place);
  }

  draw(ctx, t) {
    if (!this.racers) return;
    const W = this.worldW, H = WORLD_H;
    drawSceneWater(ctx, W, H, '#5fd6ea', '#1b8db0');
    // lane ropes with floats
    for (let i = 0; i <= LANES.length; i++) {
      const y = (i === 0 ? LANES[0] - 70 : i === LANES.length ? LANES[LANES.length - 1] + 70 : (LANES[i - 1] + LANES[i]) / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 40, y); ctx.stroke();
      for (let x = 60; x < W - 40; x += 70) {
        ctx.fillStyle = (x / 70) % 2 < 1 ? '#ff6b6b' : '#ffffff';
        ctx.beginPath(); ctx.ellipse(x, y, 12, 7, 0, 0, TAU); ctx.fill();
      }
    }
    // start and finish lines
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(START_X - 4, LANES[0] - 70, 8, LANES[3] - LANES[0] + 140);
    for (let y = LANES[0] - 70, k = 0; y < LANES[3] + 70; y += 20, k++) {
      ctx.fillStyle = k % 2 ? '#1f2a3a' : '#ffffff';
      ctx.fillRect(this.finishX, y, 14, 20);
      ctx.fillStyle = k % 2 ? '#ffffff' : '#1f2a3a';
      ctx.fillRect(this.finishX + 14, y, 14, 20);
    }
    // seabed
    ctx.fillStyle = '#e8cf95';
    ctx.fillRect(-2, H - 60, W + 4, 62);
    // racers
    for (const r of this.racers) {
      const bob = Math.sin(t * 3 + r.ph) * 6;
      if (r.me && !r.place) {
        // the beat ring
        const k = this.beatT / BEAT;
        const rad = 150 - 90 * k;
        ctx.strokeStyle = this.green ? '#6dff7a' : 'rgba(255,255,255,0.8)';
        ctx.lineWidth = this.green ? 9 : 5;
        ctx.beginPath(); ctx.arc(r.x, r.y + bob, rad, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(r.x, r.y + bob, 60, 0, TAU); ctx.stroke();
      }
      if (r.boost > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(r.x - 80 - i * 18, r.y + bob - 20 + i * 20); ctx.lineTo(r.x - 130 - i * 18, r.y + bob - 20 + i * 20); ctx.stroke(); }
      }
      const who = r.me ? this.fish : r.species;
      if (who) drawFishAt(ctx, r.me ? { ...this.fish, growth: Math.max(0.6, this.fish.growth) } : who, r.x, r.y + bob, r.me ? 1.25 : 1.1, 1, t, { tailSpeed: 10 + r.v / 12, roll: r.stumble > 0 ? Math.sin(t * 30) * 0.3 : 0 });
      if (r.place) drawPopText(ctx, r.x + 70, r.y - 40, ['1st', '2nd', '3rd', '4th'][r.place - 1], 1, r.place === 1 ? '#ffe680' : '#ffffff');
      if (r.me) drawPopText(ctx, START_X - 60, r.y + 8, 'You', 1, '#ffe680');
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
  }
}
