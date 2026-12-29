/**
 * What a tank's water looks like: frost and ice, a golden shimmer, falling sea
 * snow, streaks in a strong current, and darkness (used by sim/daynight.js).
 * Big soft shapes are drawn once into small pictures and stretched, so they cost little.
 */
import { SAND_Y, WORLD_H } from './background.js';
import { makeRng } from '../core/rng.js';
import { TAU } from '../core/util.js';

const pictures = new Map();
/** A picture made once: `paint(ctx, w, h)`. */
export function picture(key, w, h, paint) {
  let c = pictures.get(key);
  if (c) return c;
  if (pictures.size > 60) pictures.clear();
  c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  pictures.set(key, c);
  return c;
}
const wash = (key, stops) => picture(key, 4, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  for (const [at, c] of stops) gr.addColorStop(at, c);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

/** How dark (0..1) and how bright a light setting is. */
export const TANK_DARK = { dark: 0.74, dim: 0.36, normal: 0, bright: 0 };

const rng = makeRng(77).next;
const SNOW = Array.from({ length: 46 }, () => ({ x: rng(), y: rng(), v: 12 + rng() * 16, r: 1.4 + rng() * 2.4, ph: rng() * TAU }));
const STREAKS = Array.from({ length: 16 }, () => ({ x: rng(), y: 90 + rng() * 620, len: 90 + rng() * 190, v: 210 + rng() * 170, a: 0.1 + rng() * 0.16 }));
const FLOES = Array.from({ length: 6 }, (_, i) => ({ x: (i + rng() * 0.6) / 6, w: 90 + rng() * 120, v: 4 + rng() * 5, ph: rng() * TAU }));

/** Colour the empty background picture for this tank's water. Done once per change, not per frame. */
export function tintBackdrop(ctx, env, w, h) {
  const tint = (key, stops) => ctx.drawImage(wash(key, stops), 0, 0, w, h);
  if (env.depth === 'deep') tint('deep', [[0, 'rgba(10,40,110,0.42)'], [0.45, 'rgba(8,24,80,0.6)'], [1, 'rgba(4,10,48,0.62)']]);
  if (env.temp === 'icy') tint('icy', [[0, 'rgba(235,250,255,0.5)'], [0.5, 'rgba(170,220,250,0.26)'], [1, 'rgba(225,242,255,0.4)']]);
  else if (env.temp === 'cool') tint('cool', [[0, 'rgba(190,230,255,0.24)'], [1, 'rgba(150,205,245,0.18)']]);
  else if (env.temp === 'warm') tint('warm', [[0, 'rgba(255,236,150,0.62)'], [0.3, 'rgba(150,245,205,0.42)'], [0.8, 'rgba(60,222,196,0.4)'], [0.88, 'rgba(255,196,100,0.34)'], [1, 'rgba(255,186,90,0.38)']]);
}
export const tintKey = (env) => (env ? `${env.temp}|${env.depth}` : 'normal|shallow');

/** A soft round light, drawn from a small ready-made picture. `rgb` like '255,200,90'. */
export function drawGlow(ctx, x, y, r, rgb, alpha) {
  const pic = picture(`glow${rgb}`, 96, 96, (g) => { const gr = g.createRadialGradient(48, 48, 2, 48, 48, 48); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); });
  ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(pic, x - r, y - r, r * 2, r * 2);
}

export class EnvArt {
  constructor(game) {
    this.game = game;
    game.drawAboveFish.unshift((ctx, t) => this.drawFront(ctx, t));
    game.drawOnGlass.push((ctx) => this.drawGlass(ctx));
  }

  get env() { return this.game.state?.env; }

  drawFront(ctx, t) {
    const e = this.env, W = this.game.renderer.worldW;
    if (!e || this.game.minigames?.active?.constructor.scene) return;
    ctx.save();
    if (e.depth === 'deep') {
      // sea snow
      const drift = e.current === 'strong' ? -60 : 0;
      ctx.fillStyle = 'rgba(220,232,255,0.6)'; ctx.beginPath();
      for (const s of SNOW) {
        const x = (((s.x * W + Math.sin(t * 0.5 + s.ph) * 22 + drift * t) % W) + W) % W, y = (s.y * SAND_Y + t * s.v) % SAND_Y;
        ctx.moveTo(x + s.r, y); ctx.arc(x, y, s.r, 0, TAU);
      }
      ctx.fill();
    }
    if (e.temp === 'warm') {
      // slow golden bands of heat
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,226,150,0.09)'; ctx.lineWidth = 58;
      for (let i = 0; i < 5; i++) { const x = W * (0.12 + i * 0.19); ctx.beginPath(); for (let y = SAND_Y; y >= 130; y -= 66) { const xx = x + Math.sin(y * 0.012 + t * 1.3 + i * 2) * 20; y === SAND_Y ? ctx.moveTo(xx, y) : ctx.lineTo(xx, y); } ctx.stroke(); }
    }
    if (e.current === 'strong') {
      ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
      for (const s of STREAKS) { const span = W + s.len * 2, x = W + s.len - ((s.x * span + t * s.v) % span); ctx.strokeStyle = `rgba(255,255,255,${s.a.toFixed(2)})`; ctx.beginPath(); ctx.moveTo(x, s.y); ctx.quadraticCurveTo(x + s.len / 2, s.y + Math.sin(t * 2 + s.x * 9) * 8, x + s.len, s.y); ctx.stroke(); }
    }
    if (e.temp === 'icy') {
      for (const f of FLOES) {
        const span = W + 300, x = (f.x * span + t * f.v) % span - 150, y = 6 + Math.sin(t * 0.8 + f.ph) * 4, w = f.w;
        ctx.fillStyle = '#a9d8ef'; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.3, y + 34); ctx.lineTo(x + w * 0.05, y + 24); ctx.lineTo(x + w * 0.32, y + 40); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f4fcff'; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.36, y + 15); ctx.lineTo(x + w * 0.38, y + 15); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w / 2, -20); ctx.lineTo(x - w / 2, -20); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Frost grows from the corners of the glass. */
  drawGlass(ctx) {
    if (this.env?.temp !== 'icy') return;
    const W = this.game.renderer.worldW, frost = picture('frost', 320, 320, (g) => {
      const r = makeRng(5).next;
      const gr = g.createRadialGradient(0, 0, 30, 0, 0, 310); gr.addColorStop(0, 'rgba(245,252,255,0.8)'); gr.addColorStop(0.5, 'rgba(235,248,255,0.3)'); gr.addColorStop(1, 'rgba(235,248,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 320, 320); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineCap = 'round';
      const branch = (x, y, q, len, w) => { if (len < 7) return; const x1 = x + Math.cos(q) * len, y1 = y + Math.sin(q) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); branch(x1, y1, q + (r() - 0.5) * 0.3, len * 0.78, w * 0.8); for (const s of [-1, 1]) branch(x1, y1, q + s * (0.7 + r() * 0.3), len * 0.42, w * 0.6); };
      for (let i = 0; i < 6; i++) branch(0, 0, 0.12 + i * 0.27, 44 + r() * 26, 3);
    });
    const s = 260;
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, WORLD_H, 1, -1], [W, WORLD_H, -1, -1]]) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.drawImage(frost, 0, 0, s, s); ctx.restore(); }
  }
}

/** Darkness of the tank itself, or the extra brightness, on top of the time of day. */
export function tankLight(env, clock) {
  const l = env?.light || 'normal';
  if (l === 'bright') return { dark: clock.dark * 0.25, warm: clock.warm * 0.5, bright: 1 };
  return { dark: Math.max(clock.dark, TANK_DARK[l]), warm: clock.warm * (l === 'normal' ? 1 : 0.3), bright: 0 };
}
/** Sunlight in a bright tank. */
export function drawBright(ctx, W) {
  ctx.save();
  ctx.drawImage(wash('bright', [[0, 'rgba(255,248,200,0.34)'], [0.4, 'rgba(255,244,190,0.14)'], [1, 'rgba(255,244,190,0.05)']]), 0, 0, W, WORLD_H);
  ctx.fillStyle = 'rgba(255,250,210,0.13)';
  for (let i = 0; i < 4; i++) { const x = W * (0.1 + i * 0.25); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x - 60, SAND_Y); ctx.lineTo(x - 220, SAND_Y); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
