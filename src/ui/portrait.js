/**
 * Draw a fish portrait into a canvas (shop tiles, panels, collection).
 * `silhouette` draws a mystery shape for species not yet unlocked/discovered.
 * `sex` ('m' or 'f') shows what an adult male or female looks like, without a fish.
 */
import { FISH_ART, FISH_BOUNDS, paletteFor } from '../render/fishArt.js';
import { fishPalette, paintFish, portraitFit } from '../render/geneArt.js';
import { shownSex } from '../data/sexLooks.js';
import { drawTreasure } from '../sim/treasures.js';
import { DECOR_ART } from '../render/decorArt.js';
import { THEMES } from '../render/background.js';

const silCache = new Map();
function silhouette(pal, color) {
  const key = JSON.stringify(pal) + color;
  let out = silCache.get(key);
  if (!out) {
    out = {};
    for (const [k, v] of Object.entries(pal)) out[k] = typeof v === 'string' ? color : v;
    out.rainbow = false;
    out.shimmer = false;
    silCache.set(key, out);
  }
  return out;
}

export function drawPortrait(canvas, species, { variant = 'base', morph = 0, shiny = variant === 'shiny', silhouette: sil = false, t = 1.2, fill = 0.8, anim = false, fish = null, sex = shownSex(fish) } = {}) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  const art = FISH_ART[species.art];
  if (!art) return false;
  const b = FISH_BOUNDS[species.art] || { rx: 50, ry: 35 };
  const k = Math.min((w * fill) / (2 * b.rx), (h * fill) / (2 * b.ry));
  g.setTransform(k, 0, 0, k, w / 2, h / 2);
  if (fish || sex) { const fit = portraitFit(fish, species.art, w / 2 / k, h / 2 / k, sex); g.scale(fit.k, fit.k); g.translate(fit.dx, fit.dy); }
  let pal = fish ? fishPalette(species, fish).pal : paletteFor(species, morph, shiny);
  if (sil) pal = silhouette(pal, 'rgba(20,90,120,0.55)');
  if (anim) {
    const blink = (t % 4.2) > 4.05 ? 1 : 0;
    g.translate(0, Math.sin(t * 1.6) * 3);
    paintFish(g, species, pal, { tail: Math.sin(t * 5) * 0.28, fin: t * 4, phase: t * 7, blink, t, sad: 0, puff: 0 }, fish, 1, sex);
  } else paintFish(g, species, pal, { tail: 0.15, fin: 0.6, phase: 2, blink: 0, t, sad: 0 }, fish, 1, sex);
  return true;
}

export function drawTreasureIcon(canvas, kind) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  const k = canvas.width / 40;
  drawTreasure(g, kind, canvas.width / 2, canvas.height / 2 + 2 * k, k, 0.3, 0);
}

/** Decoration preview, scaled to fit. `silhouette` hides locked items. */
export function drawDecorIcon(canvas, type, { silhouette: sil = false, fill = 0.86 } = {}) {
  const art = DECOR_ART[type];
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (!art) return;
  const w = canvas.width, h = canvas.height;
  const k = Math.min((w * fill) / art.w, (h * fill) / art.h);
  g.setTransform(k, 0, 0, k, w / 2, h / 2 + (art.h * k) / 2);
  art.draw(g, 0.8, 3);
  if (sil) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = 'rgba(20,90,120,0.5)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }
}

/** Small tank preview in a theme's colours. */
export function drawThemeSwatch(canvas, themeId) {
  const th = THEMES[themeId] || THEMES.lagoon;
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const grad = g.createLinearGradient(0, 0, 0, h);
  for (const [o, c] of th.water) grad.addColorStop(o, c);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = th.bands;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.ellipse(w * (0.25 + i * 0.3), h * 0.12 + i * 6, w * 0.22, 5, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = th.sand;
  g.beginPath();
  g.moveTo(0, h * 0.8);
  g.quadraticCurveTo(w * 0.5, h * 0.74, w, h * 0.82);
  g.lineTo(w, h); g.lineTo(0, h); g.closePath();
  g.fill();
  g.fillStyle = th.sandLight;
  g.beginPath(); g.ellipse(w * 0.3, h * 0.9, w * 0.14, 4, 0, 0, Math.PI * 2); g.fill();
}

/** Food pack icon: a little jar filled with the food's colours. */
export function drawFoodIcon(canvas, colors) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.setTransform(w / 40, 0, 0, h / 40, 0, 0);
  g.clearRect(0, 0, 40, 40);
  g.fillStyle = '#d6f3fa';
  rr(g, 8, 9, 24, 27, 6); g.fill();
  g.fillStyle = colors[0];
  rr(g, 10, 18, 20, 16, 5); g.fill();
  for (let i = 0; i < 7; i++) {
    g.fillStyle = colors[i % colors.length];
    g.beginPath(); g.arc(13 + (i * 5) % 15, 21 + (i % 3) * 4, 2.4, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#ff9a3c';
  rr(g, 7, 5, 26, 7, 3); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillRect(11, 12, 3, 18);
}

/** Rounded rectangle path (ctx.roundRect is missing on older Safari). */
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
