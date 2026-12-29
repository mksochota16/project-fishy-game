/**
 * Day and night, following the device clock: a warm glow at dawn and in the
 * evening, dark blue water at night. At night most fish doze near the
 * bottom (food or a game wakes them), while night fish glow. A setting
 * keeps it always day.
 */
import { clearOf } from './behaviour.js';
import { rand } from '../core/rng.js';
import { clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { HUNGRY_AT } from './fish.js';
import { DECOR_GLOW3 } from '../render/decorArt3.js';
import { tankLight, drawBright, drawGlow } from '../render/envArt.js';

const ramp = (h, a, b) => clamp((h - a) / (b - a), 0, 1);

/** Light at a given time: dark 0..0.6, warm 0..1 (dawn/evening tint). */
export function lightAt(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  let dark;
  if (h >= 7 && h < 18.5) dark = 0;
  else if (h >= 18.5 && h < 21.5) dark = ramp(h, 18.5, 21.5) * 0.6;
  else if (h >= 21.5 || h < 4.5) dark = 0.6;
  else dark = (1 - ramp(h, 4.5, 6.8)) * 0.6;
  const warm = Math.max(0, 1 - Math.abs(h - 19.6) / 1.6, 1 - Math.abs(h - 5.9) / 1.2);
  const phase = dark >= 0.45 ? 'night' : h < 12 && (dark > 0 || warm > 0.2) ? 'dawn' : warm > 0.2 || dark > 0 ? 'evening' : 'day';
  return { dark, warm, phase };
}

/** Fish that glow in the dark (night fish and naturally glowing ones). */
export const GLOWS = new Set(['lanternTetra', 'crystalFinling', 'lanternAngler', 'jellyBell', 'voltEel', 'ghostGlassfish', 'glimmerSquid', 'lavaSnapper', 'gulperGhost', 'veilStinger', 'thunderRay']);
export const glowsAtNight = (sp) => sp.nocturnal || GLOWS.has(sp.art);

const GLOW_COLOR = { veilStinger: '190,170,255', thunderRay: '255,235,120', lanternTetra: '220,255,140', crystalFinling: '190,245,255', lanternAngler: '255,245,150', jellyBell: '255,190,240', voltEel: '255,235,120', ghostGlassfish: '215,225,255', glimmerSquid: '150,255,230', lavaSnapper: '255,150,60', gulperGhost: '255,140,215' };

export class DayNight {
  constructor(game) {
    this.game = game;
    game.daynight = this;
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => this.drawZzz(ctx, t));
    this.light = { dark: 0, warm: 0, phase: 'day' };
    this.checkT = 0;
    this.zs = [];
    this.forcedHour = null; // sandbox/testing
  }

  now() {
    const d = new Date();
    if (this.forcedHour !== null) d.setHours(Math.floor(this.forcedHour), Math.round((this.forcedHour % 1) * 60), 0, 0);
    return d;
  }

  get isNight() { return this.light.phase === 'night'; }

  update(dt, simDt, t) {
    const game = this.game, st = game.state;
    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 1;
      this.light = st.settings.alwaysDay ? { dark: 0, warm: 0, phase: 'day' } : lightAt(this.now());
    }
    const sleepy = this.light.dark >= 0.4 && !game.minigames?.active;
    for (const f of st.fish) {
      const m = f.m, sp = SPECIES_BY_ID[f.speciesId];
      const canSleep = sleepy && !glowsAtNight(sp) && f.hunger < HUNGRY_AT && !m.foodId && !m.trick;
      if (canSleep && (!m.goal || m.goalBy === 'sleep')) {
        if (!m.asleep) { m.asleep = true; m.sleepX = clamp(m.x + rand(-120, 120), 80, game.renderer.worldW - 80); m.sleepY = rand(SAND_Y - 190, SAND_Y - 70);
          const c = clearOf(game.uiZones?.list, m.sleepX, m.sleepY, 30 + 24 * m.size, game.renderer.worldW); if (c) { m.sleepX = c.x; m.sleepY = c.y; } }
        m.goal = { x: m.sleepX + Math.sin(t * 0.2 + m.bobPhase) * 20, y: m.sleepY, speed: 0.22 };
        m.goalBy = 'sleep';
        if (Math.random() < dt / 3.5) this.zs.push({ x: m.x + m.facing * 20 * m.size, y: m.y - 30 * m.size, t: 0, s: rand(0.8, 1.2) });
      } else if (m.asleep) {
        m.asleep = false;
        if (m.goalBy === 'sleep') { m.goal = null; m.goalBy = null; }
      }
    }
    for (let i = this.zs.length - 1; i >= 0; i--) {
      const z = this.zs[i];
      z.t += dt;
      z.y -= 18 * dt;
      z.x += Math.sin(z.t * 2) * 8 * dt;
      if (z.t > 2.2) this.zs.splice(i, 1);
    }
  }

  drawZzz(ctx, t) {
    if (!this.zs.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    for (const z of this.zs) {
      const a = Math.min(1, z.t * 2) * (1 - z.t / 2.2);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.font = `900 ${Math.round(16 * z.s + z.t * 6)}px ui-rounded, "Nunito", system-ui, sans-serif`;
      ctx.fillText('z', z.x, z.y);
    }
    ctx.restore();
  }

  /** Tint the whole scene for the time of day (drawn over fish and decorations). */
  drawLighting(ctx, worldW, scene, t) {
    const { dark, warm, bright } = tankLight(this.game.state?.env, this.light);
    if (bright) drawBright(ctx, worldW);
    if (!dark && !warm) return;
    if (warm > 0) { ctx.fillStyle = `rgba(255,140,90,${warm * 0.16})`; ctx.fillRect(0, 0, worldW, 900); }
    if (dark > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, 900);
      g.addColorStop(0, `rgba(20,30,80,${dark * 0.75})`);
      g.addColorStop(1, `rgba(8,12,45,${dark})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, worldW, 900);
      // soft moonlight from above (not into a dark or deep tank)
      const moon = this.light.dark > 0 && this.game.state?.env?.light !== 'dark' && this.game.state?.env?.depth !== 'deep';
      const mg = moon && ctx.createRadialGradient(worldW * 0.7, -60, 20, worldW * 0.7, -60, 520);
      if (mg) {
        mg.addColorStop(0, `rgba(200,220,255,${dark * 0.35})`);
        mg.addColorStop(1, 'rgba(200,220,255,0)');
        ctx.fillStyle = mg;
        ctx.fillRect(0, 0, worldW, 600);
      }
      this.drawGlows(ctx, scene, t, dark);
    }
  }

  drawGlows(ctx, scene, t, dark) {
    ctx.save();
    for (const f of scene.fish) {
      const sp = SPECIES_BY_ID[f.speciesId];
      if (!glowsAtNight(sp)) continue;
      const m = f.m, r = 58 * m.size + 16;
      const c = GLOW_COLOR[sp.art] || '170,230,255';
      const a = dark * (0.5 + 0.12 * Math.sin(t * 2 + m.bobPhase));
      drawGlow(ctx, m.x, m.y, r, c, a);
    }
    const R = this.game.renderer;
    for (const d of scene.decorSorted) {
      const c = DECOR_GLOW[d.type];
      if (!c) continue;
      const pl = R.decorPlacement(d);
      const x = pl.x, y = pl.y - c[1] * pl.s / 0.9;
      drawGlow(ctx, x, y, c[2], c[0], dark * 0.6);
    }
    ctx.restore();
  }
}

/** Decorations that glow at night: [rgb, height of the glow above the base, radius]. */
export const DECOR_GLOW = {
  crystals: ['170,230,255', 50, 110],
  volcano: ['255,150,70', 80, 120],
  lavaRocks: ['255,120,50', 20, 90],
  vent: ['255,170,90', 110, 90],
  lighthouse: ['255,240,170', 150, 140],
  iceCrystals: ['200,240,255', 50, 90],
  castle: ['255,220,150', 120, 80],
  ...DECOR_GLOW3,
};
