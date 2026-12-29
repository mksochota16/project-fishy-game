/**
 * Fishing pond trip: a wild lagoon with a little jetty. Tap the water to
 * cast, wait for the bobber to dip, tap to hook, then tap while the marker
 * is in the green to reel in (three good taps; two misses and it gets away).
 * Catches: wild fish (keep one if your tank has room, or release it for a
 * few coins), junk, coins and treasure, and now and then a pearl, a
 * decoration or a golden (shiny) fish.
 */
import { Minigame } from './base.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { drawFishAt, drawPopText } from '../render/minigameArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { SPECIES, SPECIES_BY_ID, isDemanding } from '../data/species.js';
import { DECOR_ITEMS, DECOR_BY_TYPE } from '../data/decor.js';
import { TREASURES } from '../data/economy.js';
import { choiceDialog } from '../ui/dialogs.js';
import { drawPortrait } from '../ui/portrait.js';
import { tankFull, activeIndex } from '../sim/tanks.js';
import { ICONS } from '../ui/icons.js';

const SURFACE = 360;
const JETTY_X = 300;
const ROD_TIP = { x: 330, y: 180 };

/** What a bite can be. Weights sum to 1. */
export const CATCH_TABLE = [
  { kind: 'fish', w: 0.43 },
  { kind: 'junk', w: 0.30 },
  { kind: 'loot', w: 0.20 },
  { kind: 'rare', w: 0.045 },
  { kind: 'golden', w: 0.025 },
];

const JUNK = [
  { id: 'boot', name: 'An old boot' },
  { id: 'can', name: 'A rusty can' },
  { id: 'weed', name: 'A clump of weed' },
];

/** Wild fish that can bite: common and uncommon shop species near the player's level. */
export function catchPool(level) {
  return SPECIES.filter((s) => !s.breed && !isDemanding(s) && (s.rarity === 'common' || s.rarity === 'uncommon') && s.unlockLevel <= level + 2);
}

/** Roll one catch. `r` is a random number 0..1 for the table (tests pass their own). */
export function rollCatch(level, r = Math.random()) {
  let acc = 0;
  let kind = 'junk';
  for (const row of CATCH_TABLE) { acc += row.w; if (r < acc) { kind = row.kind; break; } }
  if (kind === 'fish' || kind === 'golden') {
    const sp = pick(catchPool(level));
    return { kind: 'fish', speciesId: sp.id, shiny: kind === 'golden', score: kind === 'golden' ? 30 : sp.rarity === 'uncommon' ? 9 : 6, weight: sp.adultSize || 1 };
  }
  if (kind === 'junk') return { kind: 'junk', junk: pick(JUNK), score: 1, weight: 0.6 };
  if (kind === 'loot') {
    if (chance(0.5)) { const n = Math.round(rand(7, 20)); return { kind: 'coins', n, score: n, weight: 0.7 }; }
    const item = level >= 8 && chance(0.3) ? 'gem' : chance(0.5) ? 'glowstone' : 'shell';
    return { kind: 'item', item, score: TREASURES[item].sell, weight: 0.7 };
  }
  // rare: a pearl, or a decoration you could already buy
  const decor = DECOR_ITEMS.filter((d) => d.level <= Math.max(2, level) && !d.price.pearls && d.category !== 'themed');
  if (chance(0.5) && decor.length) return { kind: 'decor', type: pick(decor).type, score: 15, weight: 1.1 };
  return { kind: 'pearl', score: 12, weight: 0.8 };
}

export class Fishing extends Minigame {
  static id = 'fishing';
  static title = 'Fishing pond';
  static blurb = 'Cast a line in a wild lagoon. Fish, treasure… or an old boot.';
  static howTo = 'Tap the water to cast. When the bobber dips, tap to hook it. Then tap while the marker is in the green zone to reel in: three good taps land the catch, two misses and it gets away. Wild fish can join your tank!';
  static duration = 60;
  static unlockLevel = 1;
  static tab = 'trips';
  static cannotStart() { return null; }

  begin() {
    this.phase = 'idle';      // idle | flying | wait | bite | reel | landed
    this.bob = null;          // { x, y, t } bobber
    this.timer = 0;
    this.pops = [];
    this.haul = [];           // reward lines
    this.fishes = [];         // caught fish waiting for keep / release
    this.shadows = Array.from({ length: 6 }, () => ({ x: rand(450, this.worldW - 80), y: rand(470, 760), vx: rand(25, 60) * (chance(0.5) ? 1 : -1), s: rand(0.6, 1.3) }));
    this.ripples = [];
    this.hint = 'Tap the water to cast';
  }

  participants() { return []; }
  starThresholds() { return [8, 20, 36]; }

  down(w) {
    const W = this.worldW;
    if (this.phase === 'idle' && w.y > SURFACE - 40) {
      this.phase = 'flying';
      this.bob = { x0: ROD_TIP.x, y0: ROD_TIP.y, x: ROD_TIP.x, y: ROD_TIP.y, tx: clamp(w.x, JETTY_X + 140, W - 80), t: 0 };
      this.hint = 'Wait for a bite…';
      this.game.events.emit('minigame:tick');
      return;
    }
    if (this.phase === 'wait') {
      this.pop(this.bob.x, SURFACE - 50, 'Too early!', '#ffd0d0');
      this.reelBack('Wait for the bobber to dip');
      return;
    }
    if (this.phase === 'bite') {
      const c = this.catch;
      const hard = clamp(c.weight, 0.5, 1.6);
      this.reel = { p: 0, phase: rand(0, TAU), speed: 2.4 + hard * 1.1, zone: rand(0.3, 0.7), width: clamp(0.24 - hard * 0.05, 0.13, 0.22), hits: 0, misses: 0, flash: 0 };
      this.phase = 'reel';
      this.hint = 'Tap when the marker is in the green!';
      return;
    }
    if (this.phase === 'reel') {
      const r = this.reel;
      if (Math.abs(r.p - r.zone) <= r.width / 2) {
        r.hits++;
        r.flash = 0.25;
        this.game.events.emit('minigame:point');
        if (r.hits >= 3) { this.land(); return; }
        r.zone = rand(0.2, 0.8);
        r.speed *= 1.08;
      } else {
        r.misses++;
        r.flash = -0.25;
        this.game.events.emit('minigame:miss');
        if (r.misses >= 2) {
          this.pop(this.bob.x, SURFACE - 50, 'It got away!', '#ffd0d0');
          this.reelBack('Tap the water to cast');
        }
      }
    }
  }

  reelBack(hint) {
    this.phase = 'idle';
    this.bob = null;
    this.reel = null;
    this.hint = hint;
  }

  pop(x, y, text, color) { this.pops.push({ x, y, text, t: 1.4, color }); }

  /** A catch is landed: pay out right away, so stopping early keeps it. */
  land() {
    const c = this.catch, st = this.state, game = this.game;
    this.score += c.score;
    let text = '';
    switch (c.kind) {
      case 'fish': {
        const sp = SPECIES_BY_ID[c.speciesId];
        this.fishes.push(c);
        text = c.shiny ? `A golden ${sp.name}!` : `A wild ${sp.name}!`;
        break;
      }
      case 'junk':
        st.player.coins += 1; st.stats.earned += 1;
        text = `${c.junk.name} (+1)`;
        this.haul.push(`${ICONS.coin} ${c.junk.name}: 1 coin`);
        break;
      case 'coins':
        st.player.coins += c.n; st.stats.earned += c.n;
        text = `+${c.n} coins`;
        this.haul.push(`${ICONS.coin} A pouch of ${c.n} coins`);
        break;
      case 'item':
        st.inventory[c.item] = (st.inventory[c.item] || 0) + 1;
        text = TREASURES[c.item].name;
        this.haul.push(`${ICONS.bag || ICONS.star} ${TREASURES[c.item].name} (in your bag)`);
        break;
      case 'pearl':
        st.player.pearls += 1;
        text = 'A pearl!';
        this.haul.push(`${ICONS.pearl || ICONS.star} A pearl`);
        break;
      case 'decor':
        st.decorStore[c.type] = (st.decorStore[c.type] || 0) + 1;
        text = DECOR_BY_TYPE[c.type].name;
        this.haul.push(`${ICONS.star} ${DECOR_BY_TYPE[c.type].name} (in Decorate → Stored)`);
        break;
      default: break;
    }
    this.landed = { c, t: 0, x: this.bob.x };
    this.pop(this.bob.x, SURFACE - 70, text, c.kind === 'fish' && c.shiny ? '#ffe680' : undefined);
    this.phase = 'landed';
    this.timer = 1.3;
    this.reel = null;
    game.events.emit('fishing:caught', c);
    this.hint = '';
  }

  update(dt, t) {
    const W = this.worldW;
    for (const s of this.shadows) {
      s.x += s.vx * dt;
      if (s.x < JETTY_X + 120 || s.x > W - 40) { s.vx = -s.vx; s.x = clamp(s.x, JETTY_X + 120, W - 40); }
    }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t -= dt; if (this.pops[i].t <= 0) this.pops.splice(i, 1); }
    for (let i = this.ripples.length - 1; i >= 0; i--) { this.ripples[i].t += dt; if (this.ripples[i].t > 1.2) this.ripples.splice(i, 1); }
    if (dt <= 0) return;
    const b = this.bob;
    switch (this.phase) {
      case 'flying': {
        b.t = Math.min(1, b.t + dt * 1.8);
        b.x = b.x0 + (b.tx - b.x0) * b.t;
        b.y = b.y0 + (SURFACE - b.y0) * b.t - Math.sin(b.t * Math.PI) * 160;
        if (b.t >= 1) {
          b.y = SURFACE;
          this.phase = 'wait';
          this.timer = rand(1.2, 3.6);
          this.ripples.push({ x: b.x, t: 0 });
        }
        break;
      }
      case 'wait':
        this.timer -= dt;
        b.y = SURFACE + Math.sin(t * 3) * 2;
        if (this.timer <= 0) {
          this.catch = rollCatch(this.state.player.level);
          this.phase = 'bite';
          this.timer = 1.25;
          this.hint = 'Bite! Tap now!';
          this.ripples.push({ x: b.x, t: 0 });
          this.game.events.emit('minigame:tick');
        }
        break;
      case 'bite':
        this.timer -= dt;
        b.y = SURFACE + 10 + Math.sin(t * 22) * 7;
        if (this.timer <= 0) { this.pop(b.x, SURFACE - 50, 'Too slow…', '#ffd0d0'); this.reelBack('Tap the water to cast'); }
        break;
      case 'reel': {
        const r = this.reel;
        r.phase += dt * r.speed;
        r.p = 0.5 + 0.5 * Math.sin(r.phase);
        r.flash = r.flash > 0 ? Math.max(0, r.flash - dt) : Math.min(0, r.flash + dt);
        b.y = SURFACE + 6 + Math.sin(t * 14) * 5;
        break;
      }
      case 'landed':
        this.landed.t += dt;
        this.timer -= dt;
        if (this.timer <= 0) { this.landed = null; this.reelBack('Tap the water to cast'); }
        break;
      default: break;
    }
  }

  extraRewards() {
    const lines = [...this.haul];
    if (this.fishes.length) lines.push(`${ICONS.heart} ${this.fishes.length} wild fish caught`);
    return lines;
  }

  /** Keep or release each fish that was caught. */
  async settle() {
    const game = this.game, st = this.state;
    for (const c of this.fishes) {
      const sp = SPECIES_BY_ID[c.speciesId];
      const full = tankFull(st, activeIndex(st));
      const body = document.createElement('div');
      body.className = 'catch-card';
      body.innerHTML = `<canvas width="240" height="160"></canvas><p></p>`;
      drawPortrait(body.querySelector('canvas'), sp, { shiny: c.shiny });
      body.querySelector('p').textContent = full
        ? `You caught a ${c.shiny ? 'golden ' : ''}${sp.name}, but this tank is full. Release it for 7 coins?`
        : `You caught a ${c.shiny ? 'golden ' : ''}${sp.name}! Keep it in your tank, or let it swim free for 7 coins?`;
      const choice = await choiceDialog({
        title: c.shiny ? 'A golden catch!' : 'A wild fish!',
        body,
        choices: full ? [{ label: 'Release (+7)', value: 'release', tone: 'primary' }]
          : [{ label: 'Release (+7)', value: 'release' }, { label: 'Keep', value: 'keep', tone: 'primary' }],
        dismiss: 'release',
      });
      if (choice === 'keep' && !tankFull(st, activeIndex(st))) {
        const f = game.spawn(c.speciesId, { growth: rand(0.35, 0.8), shiny: c.shiny, hunger: 30 });
        f.origin = 'caught';
        st.stats.caught = (st.stats.caught || 0) + 1;
        if (c.shiny) st.stats.shiny = (st.stats.shiny || 0) + 1;
        game.events.emit('fish:caught', f);
        game.toasts.show(`${f.name} the ${sp.name} joined your tank!`, { icon: 'heart', tone: 'good' });
      } else {
        st.player.coins += 7; st.stats.earned += 7;
      }
    }
  }

  draw(ctx, t) {
    const W = this.worldW, H = WORLD_H;
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
    sky.addColorStop(0, '#8fd6ff');
    sky.addColorStop(1, '#e6f8ff');
    ctx.fillStyle = sky;
    ctx.fillRect(-2, -2, W + 4, SURFACE + 2);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(W - 220, 120, 56, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 430 + t * 12) % (W + 300)) - 150, cy = 90 + (i % 2) * 70;
      ctx.beginPath(); ctx.ellipse(cx, cy, 70, 26, 0, 0, TAU); ctx.ellipse(cx + 50, cy - 14, 46, 24, 0, 0, TAU); ctx.ellipse(cx - 46, cy - 6, 40, 20, 0, 0, TAU); ctx.fill();
    }
    // far shore with palms
    ctx.fillStyle = '#7fc97a';
    ctx.beginPath(); ctx.moveTo(W * 0.45, SURFACE); ctx.quadraticCurveTo(W * 0.7, SURFACE - 70, W + 10, SURFACE - 40); ctx.lineTo(W + 10, SURFACE); ctx.fill();
    // water
    const water = ctx.createLinearGradient(0, SURFACE, 0, H);
    water.addColorStop(0, '#3cc3d6');
    water.addColorStop(1, '#126c8f');
    ctx.fillStyle = water;
    ctx.fillRect(-2, SURFACE, W + 4, H - SURFACE + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 16; i++) { const x = (i * 113 + t * 18) % (W + 40) - 20; ctx.fillRect(x, SURFACE + 4 + (i % 3) * 22 + Math.sin(t * 2 + i) * 3, 34, 3); }
    // sand and weed
    ctx.fillStyle = '#e8cf95';
    ctx.beginPath(); ctx.moveTo(-2, H - 70); ctx.quadraticCurveTo(W / 2, H - 110, W + 2, H - 60); ctx.lineTo(W + 2, H + 2); ctx.lineTo(-2, H + 2); ctx.fill();
    // fish shadows below
    for (const s of this.shadows) {
      ctx.fillStyle = 'rgba(8,50,70,0.28)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 46 * s.s, 18 * s.s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s.x - Math.sign(s.vx) * 40 * s.s, s.y); ctx.lineTo(s.x - Math.sign(s.vx) * 66 * s.s, s.y - 14 * s.s); ctx.lineTo(s.x - Math.sign(s.vx) * 66 * s.s, s.y + 14 * s.s); ctx.fill();
    }
    // jetty
    ctx.fillStyle = '#8a5a35';
    for (const px of [60, 170, 270]) ctx.fillRect(px, SURFACE - 70, 22, 260);
    ctx.fillStyle = '#b97c4b';
    ctx.fillRect(-10, SURFACE - 84, JETTY_X + 10, 30);
    ctx.fillStyle = '#9c653c';
    for (let x = 0; x < JETTY_X; x += 46) ctx.fillRect(x, SURFACE - 84, 3, 30);
    // bucket with the haul count
    ctx.fillStyle = '#5fb3e8';
    ctx.beginPath(); ctx.moveTo(70, SURFACE - 150); ctx.lineTo(150, SURFACE - 150); ctx.lineTo(140, SURFACE - 84); ctx.lineTo(80, SURFACE - 84); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 26px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(this.score), 110, SURFACE - 108);
    // rod
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(200, SURFACE - 86); ctx.lineTo(ROD_TIP.x, ROD_TIP.y); ctx.stroke();
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(222, SURFACE - 110, 10, 0, TAU); ctx.fill();
    // line and bobber
    const b = this.bob;
    if (b) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
      ctx.quadraticCurveTo((ROD_TIP.x + b.x) / 2, Math.max(ROD_TIP.y, b.y) + (this.phase === 'reel' ? 0 : 60), b.x, b.y); ctx.stroke();
      ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.arc(b.x, b.y - 6, 13, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y - 6, 13, 0, Math.PI); ctx.fill();
      if (this.phase === 'bite') drawPopText(ctx, b.x, b.y - 46, '!', 1, '#ffe680');
    }
    for (const r of this.ripples) {
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r.t / 1.2)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(r.x, SURFACE + 2, 20 + r.t * 70, 6 + r.t * 14, 0, 0, TAU); ctx.stroke();
    }
    // the catch leaping out of the water
    if (this.landed) {
      const { c, t: lt, x } = this.landed;
      const k = Math.min(1, lt / 0.6);
      const y = SURFACE - Math.sin(k * Math.PI * 0.9) * 150;
      if (c.kind === 'fish') drawFishAt(ctx, { speciesId: c.speciesId, shiny: c.shiny, morph: 0, growth: 1 }, x, y, 1.3, -1, t, { roll: -0.5 + k });
      else if (c.kind === 'item') drawTreasure(ctx, c.item, x, y, 1.8, t);
      else if (c.kind === 'coins') drawTreasure(ctx, 'coin', x, y, 1.8, t);
      else if (c.kind === 'pearl') drawTreasure(ctx, 'pearl', x, y, 1.8, t);
      else if (c.kind === 'decor') drawPopText(ctx, x, y, '★', 1, '#ffe680');
      else drawJunk(ctx, c.junk.id, x, y);
    }
    // reel meter
    const r = this.reel;
    if (r) {
      const bw = 640, bx = W / 2 - bw / 2, by = H - 150;
      ctx.fillStyle = 'rgba(10,40,60,0.55)';
      ctx.fillRect(bx - 10, by - 10, bw + 20, 60);
      ctx.fillStyle = r.flash < 0 ? '#ff8080' : '#ffffff55';
      ctx.fillRect(bx, by, bw, 40);
      ctx.fillStyle = r.flash > 0 ? '#b6ff9e' : '#5fd36a';
      ctx.fillRect(bx + (r.zone - r.width / 2) * bw, by, r.width * bw, 40);
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx + r.p * bw - 5, by - 12, 10, 64);
      ctx.font = '900 24px ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${'●'.repeat(r.hits)}${'○'.repeat(3 - r.hits)}   misses ${r.misses}/2`, W / 2, by + 86);
    }
    for (const p of this.pops) drawPopText(ctx, p.x, p.y - (1.4 - p.t) * 30, p.text, Math.min(1, p.t * 2), p.color);
  }
}

function drawJunk(ctx, id, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'boot') {
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(12, -34); ctx.lineTo(12, 4); ctx.lineTo(34, 8); ctx.quadraticCurveTo(40, 22, 30, 24); ctx.lineTo(-12, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-14, 20, 50, 6);
  } else if (id === 'can') {
    ctx.fillStyle = '#9aa8b0'; ctx.fillRect(-16, -24, 32, 48);
    ctx.fillStyle = '#c4513f'; ctx.fillRect(-16, -10, 32, 18);
    ctx.fillStyle = '#7d8a96'; ctx.fillRect(-16, -26, 32, 5);
  } else {
    ctx.strokeStyle = '#4f8a3c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6, 20); ctx.quadraticCurveTo(i * 16, -10, i * 10, -34); ctx.stroke(); }
  }
  ctx.restore();
}
