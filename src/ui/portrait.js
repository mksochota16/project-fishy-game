/**
 * Draw a fish portrait into a canvas (shop tiles, panels, collection).
 * `silhouette` draws a mystery shape for species not yet unlocked/discovered.
 */
import { FISH_ART, FISH_BOUNDS, paletteFor } from '../render/fishArt.js';
import { drawTreasure } from '../sim/treasures.js';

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

export function drawPortrait(canvas, species, { variant = 'base', silhouette: sil = false, t = 1.2, fill = 0.8 } = {}) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  const art = FISH_ART[species.art];
  if (!art) return false;
  const b = FISH_BOUNDS[species.art] || { rx: 50, ry: 35 };
  const k = Math.min((w * fill) / (2 * b.rx), (h * fill) / (2 * b.ry));
  g.setTransform(k, 0, 0, k, w / 2, h / 2);
  let pal = paletteFor(species, variant);
  if (sil) pal = silhouette(pal, 'rgba(20,90,120,0.55)');
  art(g, pal, { tail: 0.15, fin: 0.6, phase: 2, blink: 0, t, sad: 0 });
  return true;
}

export function drawTreasureIcon(canvas, kind) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  const k = canvas.width / 40;
  drawTreasure(g, kind, canvas.width / 2, canvas.height / 2 + 2 * k, k, 0.3, 0);
}
