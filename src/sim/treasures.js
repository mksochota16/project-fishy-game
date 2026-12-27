/**
 * Treasures: adult, healthy fish periodically drop coins or items on a REAL-TIME
 * (wall clock) schedule, so production also continues while the game is closed.
 * Dropped treasures sink to the sand and wait to be tapped.
 *
 * Persisted per treasure: { id, kind, value, fishId, xf (x as fraction of width), y, restY, landed }
 * Persisted per fish: nextTreasureAt (ms timestamp).
 */
import { rand } from '../core/rng.js';
import { TAU, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { treasureValue, treasureCapTotal, treasureCapFish } from '../data/economy.js';
import { newId } from './fish.js';
import { treasureIntervalFactor, treasureUpgradeChance } from './happiness.js';
import { friendLevel } from '../data/traits.js';

/** A happy fish sometimes drops the next, rarer kind of treasure. */
const UPGRADE = { coin: 'shell', shell: 'glowstone', glowstone: 'gem', gem: 'goldNugget' };

const intervalMs = (sp, f) => sp.treasure.everyMin * 60000 * (f ? treasureIntervalFactor(f) : 1);

export function canProduce(f) {
  return f.growth >= 1 && f.health >= 70 && f.hunger < 100 && f.illness?.id !== 'hiccups';
}

function restY() { return SAND_Y + rand(6, 46); }

function makeTreasure(f, sp, xf, y, landed) {
  const ry = restY();
  const best = friendLevel(f.friendship || 0) >= 5;
  let kind = sp.treasure.kind;
  if (UPGRADE[kind] && Math.random() < treasureUpgradeChance(f) + (best ? 0.05 : 0)) kind = UPGRADE[kind];
  let value = treasureValue(sp, kind);
  if (kind === 'coin' && best) value = Math.round(value * 1.25);
  if (kind === 'pearl' && best && Math.random() < 0.25) value = 2;
  return {
    id: newId(),
    kind,
    value,
    fishId: f.id,
    xf,
    y: landed ? ry : y,
    restY: ry,
    landed,
  };
}

/** A gift treasure that falls from (x, y) — used by the tutorial and rewards. */
export function giftTreasure(state, kind, value, xf, y = 40) {
  const ry = restY();
  const t = { id: newId(), kind, value, fishId: null, xf, y, restY: ry, landed: false, vy: 0 };
  state.treasures.push(t);
  return t;
}

const countFor = (state, fishId) => state.treasures.reduce((n, t) => n + (t.fishId === fishId ? 1 : 0), 0);

/**
 * Catch up on drops that happened while the game was closed. Uses each fish's
 * saved nextTreasureAt, so the result depends only on real elapsed time.
 * Returns the number of treasures added.
 */
export function catchUpTreasures(state, now = Date.now()) {
  let added = 0;
  for (const f of state.fish) {
    const sp = SPECIES_BY_ID[f.speciesId];
    const iv = intervalMs(sp, f);
    if (!f.nextTreasureAt || f.nextTreasureAt - now > iv * 2) f.nextTreasureAt = now + iv * rand(0.5, 1); // unset or clock went back
    if (!canProduce(f)) continue;
    let mine = countFor(state, f.id);
    const capF = treasureCapFish(sp), capT = treasureCapTotal(state), n = sp.treasure.count || 1;
    while (f.nextTreasureAt <= now && mine < capF && state.treasures.length < capT) {
      const xf = rand(0.05, 0.95);
      for (let k = 0; k < n && state.treasures.length < capT; k++) {
        state.treasures.push(makeTreasure(f, sp, Math.min(0.97, Math.max(0.03, xf + (k - (n - 1) / 2) * 0.025)), 0, true));
        mine++;
        added++;
      }
      f.nextTreasureAt += iv * rand(0.85, 1.15);
    }
    if (f.nextTreasureAt <= now) f.nextTreasureAt = now + iv * rand(0.3, 1); // caps reached: skip the rest
  }
  return added;
}

/** Start every fish's treasure timer fresh (after import/restore: no free catch-up). */
export function resetTreasureTimers(state, now = Date.now()) {
  for (const f of state.fish) f.nextTreasureAt = now + intervalMs(SPECIES_BY_ID[f.speciesId], f) * rand(0.5, 1);
}

export class TreasureSystem {
  constructor(game) {
    this.game = game;
    this.checkTimer = 0;
    this.flyers = [];     // collected treasures flying to the top bar
    this.floaters = [];   // "+4" texts
  }

  get state() { return this.game.state; }

  /** Online production, checked about once per second. */
  update(dt) {
    const state = this.state;
    const worldW = this.game.renderer.worldW;
    this.checkTimer -= dt;
    if (this.checkTimer <= 0) {
      this.checkTimer = 1;
      const now = Date.now();
      for (const f of state.fish) {
        const sp = SPECIES_BY_ID[f.speciesId];
        const iv = intervalMs(sp, f);
        if (!f.nextTreasureAt || f.nextTreasureAt - now > iv * 2) f.nextTreasureAt = now + iv * rand(0.5, 1);
        if (now < f.nextTreasureAt || !canProduce(f)) continue;
        if (countFor(state, f.id) >= treasureCapFish(sp) || state.treasures.length >= treasureCapTotal(state)) {
          f.nextTreasureAt = now + iv * 0.5;
          continue;
        }
        const n = sp.treasure.count || 1;
        let t;
        for (let k = 0; k < n; k++) {
          t = makeTreasure(f, sp, (f.m.x + (k - (n - 1) / 2) * 22) / worldW, f.m.y - k * 6, false);
          t.vy = -k * 25;
          state.treasures.push(t);
        }
        f.nextTreasureAt = now + iv * rand(0.85, 1.15) * ((f.boostUntil || 0) > now ? 0.5 : 1);
        f.m.pulse = 1;
        this.game.events.emit('treasure:dropped', t, f);
      }
    }

    for (const t of state.treasures) {
      if (t.landed) continue;
      t.vy = damp(t.vy || 0, 55, 1.4, dt);
      t.y += t.vy * dt;
      if (t.y >= t.restY) { t.y = t.restY; t.landed = true; this.game.events.emit('treasure:landed', t); }
    }

    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt / 0.7;
      if (f.t >= 1) this.flyers.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      f.y -= 30 * dt;
      if (f.t > 1.2) this.floaters.splice(i, 1);
    }
  }

  hit(x, y) {
    const worldW = this.game.renderer.worldW;
    let best = null, bd = 52 * 52;
    for (const t of this.state.treasures) {
      const dx = t.xf * worldW - x, dy = t.y - 12 - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  /** Collect one treasure: wallet/inventory, XP, fly-to-HUD animation. */
  collect(t, target) {
    const state = this.state;
    const i = state.treasures.indexOf(t);
    if (i < 0) return;
    state.treasures.splice(i, 1);
    const worldW = this.game.renderer.worldW;
    const x = t.xf * worldW;
    this.flyers.push({ kind: t.kind, x0: x, y0: t.y, x1: target.x, y1: target.y, t: 0 });
    let label;
    if (t.kind === 'coin') { state.player.coins += t.value; state.stats.earned += t.value; label = `+${t.value}`; }
    else if (t.kind === 'pearl') { state.player.pearls += t.value; label = `+${t.value}`; }
    else { state.inventory[t.kind] = (state.inventory[t.kind] || 0) + 1; label = '+1'; }
    this.floaters.push({ text: label, x, y: t.y - 24, t: 0, kind: t.kind });
    state.stats.collected++;
    this.game.events.emit('treasure:collected', t);
  }

  draw(ctx, time) {
    const worldW = this.game.renderer.worldW;
    for (const t of this.state.treasures) {
      const x = t.xf * worldW;
      const bob = t.landed ? 0 : Math.sin(time * 4 + t.xf * 20) * 0.2;
      drawTreasure(ctx, t.kind, x, t.y - 10, 1.3, time + t.xf * 10, bob);
    }
  }

  /** Collected items flying to the top bar, and "+N" labels: drawn above everything. */
  drawOverlay(ctx, time) {
    for (const f of this.flyers) {
      const e = f.t * f.t * (3 - 2 * f.t);
      const x = f.x0 + (f.x1 - f.x0) * e;
      const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 120;
      ctx.globalAlpha = 1 - Math.max(0, f.t - 0.8) * 5;
      drawTreasure(ctx, f.kind, x, y, 1.3 - e * 0.5, time, 0);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center';
    ctx.font = '900 26px ui-rounded, "Nunito", system-ui, sans-serif';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, (1.2 - f.t) * 3);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(14,111,140,0.6)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.kind === 'pearl' ? '#ffffff' : f.kind === 'coin' ? '#ffd84a' : '#ffffff';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- treasure artwork ----------

function sparkle(ctx, x, y, r, t) {
  const k = Math.max(0, Math.sin(t * 2.2));
  if (k < 0.6) return;
  const s = r * (k - 0.6) * 2.5;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.25, y - s * 0.25); ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.25, y + s * 0.25); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.25, y + s * 0.25);
  ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.25, y - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

export function drawTreasure(ctx, kind, x, y, scale = 1, t = 0, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  // soft shadow
  ctx.fillStyle = 'rgba(120,80,30,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 4, 0, 0, TAU);
  ctx.fill();
  switch (kind) {
    case 'coin': {
      ctx.fillStyle = '#e8a412';
      ctx.beginPath(); ctx.ellipse(0, 1, 15, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(0, -1, 15, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe48a';
      ctx.beginPath(); ctx.ellipse(0, -1, 10.5, 10.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0b51e';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 3 : 7;
        ctx.lineTo(Math.cos(a) * r, -1 + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      sparkle(ctx, 8, -9, 7, t);
      break;
    }
    case 'pearl': {
      ctx.fillStyle = '#c9a5d8';
      ctx.beginPath(); ctx.ellipse(0, 6, 17, 7, 0, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(-4, -6, 1, 0, -2, 12);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f3ecff'); g.addColorStop(1, '#d8c8ef');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -2, 11, 0, TAU); ctx.fill();
      sparkle(ctx, 7, -10, 7, t);
      break;
    }
    case 'shell': {
      ctx.fillStyle = '#f27a9a';
      ctx.beginPath();
      ctx.moveTo(-15, 6);
      ctx.quadraticCurveTo(-16, -14, 0, -15);
      ctx.quadraticCurveTo(16, -14, 15, 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb3c6';
      for (const k of [-10, -4, 2, 8]) {
        ctx.beginPath();
        ctx.moveTo(0, 6); ctx.lineTo(k - 2, -12); ctx.lineTo(k + 2, -12);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#e0587e';
      ctx.fillRect(-5, 4, 10, 6);
      sparkle(ctx, 9, -11, 6, t);
      break;
    }
    case 'glowstone': {
      const pulse = 0.6 + 0.4 * Math.sin(t * 3);
      const g = ctx.createRadialGradient(0, -2, 1, 0, -2, 22);
      g.addColorStop(0, `rgba(190,255,230,${0.7 * pulse})`); g.addColorStop(1, 'rgba(190,255,230,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -2, 22, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4fd1b0';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b8fff0';
      ctx.beginPath(); ctx.ellipse(-3, -3, 5, 3.5, -0.4, 0, TAU); ctx.fill();
      break;
    }
    case 'gem': {
      ctx.fillStyle = '#2f9ee8';
      ctx.beginPath();
      ctx.moveTo(-13, -5); ctx.lineTo(-7, -13); ctx.lineTo(7, -13); ctx.lineTo(13, -5); ctx.lineTo(0, 11);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fd4ff';
      ctx.beginPath(); ctx.moveTo(-7, -13); ctx.lineTo(7, -13); ctx.lineTo(4, -5); ctx.lineTo(-4, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c7cc4';
      ctx.beginPath(); ctx.moveTo(4, -5); ctx.lineTo(13, -5); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill();
      sparkle(ctx, -6, -12, 8, t);
      break;
    }
    case 'goldNugget': {
      ctx.fillStyle = '#d99a0b';
      ctx.beginPath();
      ctx.moveTo(-14, 6); ctx.lineTo(-11, -6); ctx.lineTo(-2, -12); ctx.lineTo(9, -9); ctx.lineTo(14, 2); ctx.lineTo(6, 9); ctx.lineTo(-6, 9);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-2, -10); ctx.lineTo(7, -7); ctx.lineTo(2, 0); ctx.lineTo(-7, 1); ctx.closePath(); ctx.fill();
      sparkle(ctx, 8, -10, 8, t);
      sparkle(ctx, -9, 0, 6, t + 1.3);
      break;
    }
  }
  ctx.restore();
}
