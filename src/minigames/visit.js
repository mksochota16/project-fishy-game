/**
 * Trips to themed spots (shipwreck, coral garden, kelp forest, moon grotto):
 * a hidden-object hunt. Find the five things on the list, tucked among the
 * scenery, before time runs out. Sparkles that pop up are worth a few coins.
 * A three-star first clear of a spot gives its themed decoration.
 * One trip per spot every 20 minutes.
 */
import { Minigame } from './base.js';
import { rand } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { WORLD_H, SAND_Y } from '../render/background.js';
import { DECOR_ART } from '../render/decorArt.js';
import { DECOR_BY_TYPE } from '../data/decor.js';
import { drawPopText, drawSceneWater } from '../render/minigameArt.js';
import { ICONS } from '../ui/icons.js';

export const VISIT_COOLDOWN = 20 * 60e3;

export const SPOTS = [
  { id: 'wreck', title: 'Shipwreck', level: 1, prize: 'anchor', water: ['#4fb8d8', '#145a7a'],
    blurb: 'Explore an old sunken ship and hunt for lost things.',
    props: [['shipwreck', 0.55, 1.5], ['chest', 0.22, 1.2], ['rock', 0.08, 1.4], ['seaweedGreen', 0.34, 1.2], ['anchor', 0.85, 1.2], ['pebbles', 0.7, 1.3]] },
  { id: 'coral', title: 'Coral garden', level: 6, prize: 'seaFan', water: ['#6fe0f0', '#1d8fb8'],
    blurb: 'A bright garden of corals full of hiding spots.',
    props: [['brainCoral', 0.12, 1.3], ['seaFan', 0.3, 1.2], ['branchCoral', 0.46, 1.3], ['anemone', 0.62, 1.3], ['tubeCoral', 0.78, 1.3], ['lettuceCoral', 0.92, 1.2]] },
  { id: 'kelp', title: 'Kelp forest', level: 14, prize: 'mossBall', water: ['#5fc7a8', '#0f5a52'],
    blurb: 'Tall swaying kelp hides all sorts of treasures.',
    props: [['kelpTall', 0.1, 1.2], ['kelpTall', 0.32, 1.3], ['leafyStalk', 0.48, 1.3], ['mossBall', 0.6, 1.3], ['kelpTall', 0.76, 1.2], ['seaweedOlive', 0.92, 1.3]] },
  { id: 'grotto', title: 'Moon grotto', level: 26, prize: 'crystals', water: ['#4a5fb0', '#120f3a'],
    blurb: 'A glowing cave under the moonlight. What sparkles in the dark?',
    props: [['cave', 0.2, 1.4], ['crystals', 0.42, 1.4], ['archRock', 0.62, 1.3], ['clam', 0.8, 1.3], ['crystals', 0.94, 1.1]] },
];

/** Small things to find. Each draws centred at 0,0, about 60 units across. */
const THINGS = {
  key: { name: 'key', draw(ctx) { ctx.strokeStyle = '#e8b43a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-16, 0, 11, 0, TAU); ctx.moveTo(-5, 0); ctx.lineTo(24, 0); ctx.moveTo(14, 0); ctx.lineTo(14, 10); ctx.moveTo(22, 0); ctx.lineTo(22, 8); ctx.stroke(); } },
  bottle: { name: 'bottle', draw(ctx) { ctx.fillStyle = 'rgba(120,220,170,0.9)'; ctx.fillRect(-12, -10, 24, 34); ctx.fillRect(-5, -26, 10, 18); ctx.fillStyle = '#9c653c'; ctx.fillRect(-6, -32, 12, 8); ctx.fillStyle = '#fff8e0'; ctx.fillRect(-7, -2, 14, 16); } },
  ring: { name: 'ring', draw(ctx) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 4, 15, 0, TAU); ctx.stroke(); ctx.fillStyle = '#7fe0ff'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(9, -11); ctx.lineTo(0, -4); ctx.lineTo(-9, -11); ctx.fill(); } },
  bell: { name: 'bell', draw(ctx) { ctx.fillStyle = '#e8b43a'; ctx.beginPath(); ctx.moveTo(-20, 16); ctx.quadraticCurveTo(-18, -22, 0, -22); ctx.quadraticCurveTo(18, -22, 20, 16); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#9c6a12'; ctx.beginPath(); ctx.arc(0, 20, 6, 0, TAU); ctx.fill(); } },
  cup: { name: 'teacup', draw(ctx) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-20, -10); ctx.lineTo(18, -10); ctx.quadraticCurveTo(16, 16, 0, 16); ctx.quadraticCurveTo(-18, 16, -20, -10); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(22, 0, 8, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#ff8fb0'; ctx.fillRect(-14, -4, 26, 4); } },
  compass: { name: 'compass', draw(ctx) { ctx.fillStyle = '#c98a3a'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.fillStyle = '#e04848'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.fill(); ctx.fillStyle = '#3a4a5a'; ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.fill(); } },
  spoon: { name: 'spoon', draw(ctx) { ctx.fillStyle = '#c8d4dc'; ctx.beginPath(); ctx.ellipse(-14, 0, 12, 8, 0, 0, TAU); ctx.fill(); ctx.fillRect(-4, -3, 30, 6); } },
  coinbag: { name: 'coin pouch', draw(ctx) { ctx.fillStyle = '#b07a4a'; ctx.beginPath(); ctx.ellipse(0, 6, 20, 17, 0, 0, TAU); ctx.fill(); ctx.fillRect(-7, -16, 14, 10); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 6, 7, 0, TAU); ctx.fill(); } },
  glasses: { name: 'glasses', draw(ctx) { ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-13, 0, 11, 0, TAU); ctx.moveTo(24, 0); ctx.arc(13, 0, 11, 0, TAU); ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.stroke(); } },
  duck: { name: 'toy duck', draw(ctx) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, 8, 22, 13, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(10, -10, 11, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(19, -10); ctx.lineTo(29, -7); ctx.lineTo(19, -4); ctx.fill(); ctx.fillStyle = '#1f2a3a'; ctx.beginPath(); ctx.arc(13, -13, 2.2, 0, TAU); ctx.fill(); } },
  dice: { name: 'dice', draw(ctx) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-16, -16, 32, 32); ctx.fillStyle = '#e04848'; for (const [x, y] of [[-8, -8], [0, 0], [8, 8]]) { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill(); } } },
  boat: { name: 'paper boat', draw(ctx) { ctx.fillStyle = '#f4f7fb'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.lineTo(14, 14); ctx.lineTo(-14, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(2, -24); ctx.lineTo(14, 0); ctx.fill(); } },
};

const TARGETS = 5;
const DECOYS = 4;

export class Visit extends Minigame {
  static tab = 'trips';
  static cooldownMs = VISIT_COOLDOWN;
  static duration = 60;
  static howTo = 'Find the five things on the list at the bottom: they are tucked among the scenery. Tap a thing to pick it up. Tap the sparkles that pop up for bonus coins. Find everything quickly for extra points!';
  static cannotStart() { return null; }

  get spot() { return this.constructor.spot; }

  begin() {
    const W = this.worldW;
    const ids = Object.keys(THINGS).sort(() => Math.random() - 0.5);
    const placed = [];
    const spotFor = () => {
      for (let k = 0; k < 60; k++) {
        const p = { x: rand(140, W - 140), y: rand(420, SAND_Y - 12) };
        if (placed.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 150)) return p;
      }
      return { x: rand(140, W - 140), y: rand(420, SAND_Y - 12) };
    };
    this.things = ids.slice(0, TARGETS + DECOYS).map((id, i) => {
      const p = spotFor();
      placed.push(p);
      return { id, x: p.x, y: p.y, rot: rand(-0.9, 0.9), s: rand(0.6, 0.82), target: i < TARGETS, found: false, t: 0 };
    });
    this.sparkles = [];
    this.sparkleIn = rand(2, 4);
    this.sparkleCoins = 0;
    this.found = 0;
    this.pops = [];
    this.front = this.spot.props.slice(0, 3).map((p, i) => ({ x: (0.15 + i * 0.33) * W + rand(-60, 60), seed: i + 3 }));
    this.prize = null;
    this.updateHint();
  }

  participants() { return []; }
  starThresholds() { return [20, 40, 58]; }

  updateHint() {
    const left = this.things.filter((t) => t.target && !t.found).map((t) => THINGS[t.id].name);
    this.hint = left.length ? `Find: ${left.join(', ')}` : 'All found!';
  }

  down(w) {
    for (const s of this.sparkles) {
      if (Math.hypot(s.x - w.x, s.y - w.y) < 60) {
        s.t = 0;
        this.score += 2;
        this.sparkleCoins += 4;
        this.pops.push({ x: s.x, y: s.y - 30, text: '+4 coins', t: 0.9 });
        this.game.events.emit('minigame:point');
        return;
      }
    }
    let best = null, bd = 70;
    for (const th of this.things) {
      if (th.found) continue;
      const d = Math.hypot(th.x - w.x, th.y - w.y);
      if (d < bd) { best = th; bd = d; }
    }
    if (best && best.target) {
      best.found = true;
      this.found++;
      this.score += 10;
      this.pops.push({ x: best.x, y: best.y - 40, text: `Found the ${THINGS[best.id].name}!`, t: 1.2 });
      this.game.events.emit('minigame:point');
      if (this.found >= TARGETS) {
        const bonus = Math.max(0, Math.round((this.constructor.duration - this.time) / 4));
        this.score += bonus;
        if (bonus) this.pops.push({ x: this.worldW / 2, y: 300, text: `Speedy! +${bonus}`, t: 1.6, color: '#ffe680' });
        this.finished = true;
      }
      this.updateHint();
    } else if (best) {
      this.pops.push({ x: best.x, y: best.y - 40, text: 'Not on the list', t: 0.9, color: '#ffd0d0' });
    }
  }

  update(dt) {
    if (!this.things) return;
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    for (let i = this.sparkles.length - 1; i >= 0; i--) { this.sparkles[i].t -= dt; if (this.sparkles[i].t <= 0) this.sparkles.splice(i, 1); }
    if (dt <= 0) return;
    this.sparkleIn -= dt;
    if (this.sparkleIn <= 0) {
      this.sparkleIn = rand(2.5, 5);
      this.sparkles.push({ x: rand(120, this.worldW - 120), y: rand(300, SAND_Y - 40), t: 2.6 });
    }
  }

  finish() {
    const st = this.state, id = this.constructor.id;
    if (this.sparkleCoins) { st.player.coins += this.sparkleCoins; st.stats.earned += this.sparkleCoins; }
    st.stats.trips = (st.stats.trips || 0) + 1;
    st.flags.visitPrize ||= {};
    if (this.stars() === 3 && !st.flags.visitPrize[id]) {
      st.flags.visitPrize[id] = true;
      const type = this.spot.prize;
      st.decorStore[type] = (st.decorStore[type] || 0) + 1;
      this.prize = type;
    }
    this.game.events.emit('trip:done', id, this.found);
  }

  extraRewards() {
    const out = [`${ICONS.star} Found ${this.found} of ${TARGETS}`];
    if (this.sparkleCoins) out.push(`${ICONS.coin} ${this.sparkleCoins} coins from sparkles`);
    if (this.prize) out.push(`${ICONS.star} First perfect visit: a ${DECOR_BY_TYPE[this.prize].name}! (Decorate → Stored)`);
    else if (!this.state.flags.visitPrize?.[this.constructor.id]) out.push(`Get three stars here to win a ${DECOR_BY_TYPE[this.spot.prize].name}.`);
    return out;
  }

  draw(ctx, t) {
    if (!this.things) return;
    const W = this.worldW, H = WORLD_H, spot = this.spot;
    drawSceneWater(ctx, W, H, spot.water[0], spot.water[1]);
    // light rays
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 5; i++) { const x = (i * 330 + t * 10) % (W + 300) - 150; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 120, 0); ctx.lineTo(x + 260, H); ctx.lineTo(x + 60, H); ctx.fill(); }
    // sand
    ctx.fillStyle = spot.id === 'grotto' ? '#5a5478' : '#e8cf95';
    ctx.beginPath(); ctx.moveTo(-2, SAND_Y); ctx.quadraticCurveTo(W / 2, SAND_Y - 40, W + 2, SAND_Y); ctx.lineTo(W + 2, H + 2); ctx.lineTo(-2, H + 2); ctx.fill();
    // scenery behind
    for (const [type, xf, s] of spot.props) drawProp(ctx, type, xf * W, SAND_Y + 10, s, t, 7);
    // the things (found ones float away)
    for (const th of this.things) {
      if (th.found) { th.t += 1 / 60; if (th.t > 1) continue; }
      ctx.save();
      ctx.globalAlpha = th.found ? 1 - th.t : 0.82;
      ctx.translate(th.x, th.y - (th.found ? th.t * 80 : 0));
      ctx.rotate(th.rot);
      ctx.scale(th.s, th.s);
      THINGS[th.id].draw(ctx);
      ctx.restore();
    }
    // a few fronds in front, to tuck things behind
    for (const f of this.front) drawProp(ctx, spot.id === 'grotto' ? 'grassTuft' : 'seaweedOlive', f.x, SAND_Y + 30, 1.1, t, f.seed, 0.75);
    if (spot.id === 'grotto') {
      // moonlight glow
      const g = ctx.createRadialGradient(W * 0.75, 0, 40, W * 0.75, 0, 700);
      g.addColorStop(0, 'rgba(220,230,255,0.25)');
      g.addColorStop(1, 'rgba(220,230,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    for (const s of this.sparkles) {
      const a = Math.min(1, s.t * 2), r = 16 + Math.sin(t * 10) * 4;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(t * 2); ctx.globalAlpha = a;
      ctx.fillStyle = '#fff6c2';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const ang = (i * Math.PI) / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      ctx.fill(); ctx.restore();
    }
    // the list strip
    const targets = this.things.filter((th) => th.target);
    const sw = 170, sx = W / 2 - (targets.length * sw) / 2, sy = H - 62;
    ctx.fillStyle = 'rgba(10,40,60,0.55)';
    ctx.fillRect(sx - 14, sy - 40, targets.length * sw + 28, 92);
    targets.forEach((th, i) => {
      const x = sx + i * sw + sw / 2;
      ctx.save(); ctx.translate(x, sy - 6); ctx.scale(0.6, 0.6); ctx.globalAlpha = th.found ? 0.35 : 1; THINGS[th.id].draw(ctx); ctx.restore();
      drawPopText(ctx, x, sy + 38, THINGS[th.id].name, th.found ? 0.4 : 1, th.found ? '#b6ff9e' : '#ffffff');
      if (th.found) { ctx.strokeStyle = '#b6ff9e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 50, sy + 30); ctx.lineTo(x + 50, sy + 30); ctx.stroke(); }
    });
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
  }
}

function drawProp(ctx, type, x, y, s, t, seed, alpha = 1) {
  const art = DECOR_ART[type];
  if (!art) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  art.draw(ctx, t, seed);
  ctx.restore();
}

/** One Minigame class per spot, so each has its own record and cooldown. */
export const VISIT_GAMES = SPOTS.map((spot) => class extends Visit {
  static id = spot.id;
  static title = spot.title;
  static blurb = spot.blurb;
  static unlockLevel = spot.level;
  static spot = spot;
});
