/**
 * Static backdrop (water gradient, soft depth blobs, distant silhouettes, sand),
 * rendered once per resize into an offscreen canvas, plus animated light bands
 * near the surface drawn every frame.
 */
import { makeRng } from '../core/rng.js';
import { TAU, smoothOpen } from '../core/util.js';

export const WORLD_H = 900;
export const SAND_Y = 790;

export const THEMES = {
  lagoon: {
    water: [[0, '#8ae8f5'], [0.14, '#6fdcef'], [0.45, '#4ac8e4'], [0.74, '#33b3d8'], [0.88, '#2aa6cf']],
    deep: 'rgba(16,120,180,1)', deepAlpha: 0.07,
    light: 'rgba(255,255,255,1)', lightAlpha: 0.07,
    horizon: 'rgba(20,115,165,1)', horizonAlpha: 0.17,
    sand: '#efcd92', sandLight: '#f7deae', sandDark: '#dcb677', crack: '#d2a965',
    bands: 'rgba(200,250,255,0.16)',
  },
  reef: {
    water: [[0, '#9cf0ec'], [0.14, '#7fe3e3'], [0.45, '#5fd0d8'], [0.74, '#4dbccf'], [0.88, '#43aec6']],
    deep: 'rgba(230,110,140,1)', deepAlpha: 0.08,
    light: 'rgba(255,240,240,1)', lightAlpha: 0.08,
    horizon: 'rgba(200,90,130,1)', horizonAlpha: 0.14,
    sand: '#f4d3a0', sandLight: '#fbe4bd', sandDark: '#e2bb85', crack: '#d6ae76',
    bands: 'rgba(255,240,240,0.17)',
  },
  sunset: {
    water: [[0, '#ffd3a8'], [0.12, '#f9b8a8'], [0.4, '#d99ab8'], [0.7, '#9a8bc6'], [0.88, '#7d7fbf']],
    deep: 'rgba(110,70,150,1)', deepAlpha: 0.09,
    light: 'rgba(255,230,200,1)', lightAlpha: 0.1,
    horizon: 'rgba(90,60,130,1)', horizonAlpha: 0.18,
    sand: '#e9c08f', sandLight: '#f4d6ab', sandDark: '#cf9f6e', crack: '#c08d5c',
    bands: 'rgba(255,225,190,0.2)',
  },
  twilight: {
    water: [[0, '#3f6fb3'], [0.14, '#33599e'], [0.45, '#27447f'], [0.74, '#1e3466'], [0.88, '#1a2d5a']],
    deep: 'rgba(10,15,45,1)', deepAlpha: 0.16,
    light: 'rgba(150,180,255,1)', lightAlpha: 0.08,
    horizon: 'rgba(8,14,40,1)', horizonAlpha: 0.3,
    sand: '#b9a487', sandLight: '#cbb898', sandDark: '#9c8a70', crack: '#8c7a62',
    bands: 'rgba(160,190,255,0.12)',
  },
};

/** Union-of-shapes helper: draw opaque into a temp canvas, then composite with alpha. */
function softLayer(w, h, scale, color, alpha, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = color;
  paint(g);
  return { canvas: c, alpha };
}

export function renderBackdrop(pxW, pxH, worldW, theme = THEMES.lagoon, seed = 7) {
  const c = document.createElement('canvas');
  c.width = pxW; c.height = pxH;
  const g = c.getContext('2d');
  const s = pxH / WORLD_H;
  const rng = makeRng(seed);

  // water gradient
  const grad = g.createLinearGradient(0, 0, 0, pxH);
  for (const [o, col] of theme.water) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, pxW, pxH);

  // soft darker "cloud" shapes in the mid/deep water
  const deep = softLayer(pxW, pxH, s, theme.deep, theme.deepAlpha, (ctx) => {
    const n = Math.ceil(worldW / 420);
    for (let i = 0; i < n; i++) {
      const cx = (i + rng.range(0.1, 0.9)) * (worldW / n);
      const cy = rng.range(330, 560);
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.ellipse(cx + rng.range(-150, 150), cy + rng.range(-40, 40), rng.range(80, 170), rng.range(40, 80), 0, 0, TAU);
        ctx.fill();
      }
    }
  });
  g.globalAlpha = deep.alpha;
  g.drawImage(deep.canvas, 0, 0);

  // lighter soft shapes in the upper water
  const light = softLayer(pxW, pxH, s, theme.light, theme.lightAlpha, (ctx) => {
    const n = Math.ceil(worldW / 500);
    for (let i = 0; i < n; i++) {
      const cx = (i + rng.range(0.1, 0.9)) * (worldW / n);
      const cy = rng.range(150, 300);
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.ellipse(cx + rng.range(-160, 160), cy + rng.range(-30, 30), rng.range(90, 200), rng.range(30, 60), 0, 0, TAU);
        ctx.fill();
      }
    }
  });
  g.globalAlpha = light.alpha;
  g.drawImage(light.canvas, 0, 0);

  // distant seabed silhouettes (gives depth behind the decorations)
  const horizon = softLayer(pxW, pxH, s, theme.horizon, theme.horizonAlpha, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, SAND_Y);
    for (let x = 0; x <= worldW + 40; x += 40) ctx.lineTo(x, 700 + Math.sin(x * 0.006 + 1) * 14 + Math.sin(x * 0.017) * 8);
    ctx.lineTo(worldW, SAND_Y + 20);
    ctx.lineTo(0, SAND_Y + 20);
    ctx.closePath();
    ctx.fill();
    // faint distant weeds
    const n = Math.floor(worldW / 55);
    for (let i = 0; i < n; i++) {
      const x = i * 55 + rng.range(-20, 20), h = rng.range(60, 150);
      ctx.beginPath();
      ctx.moveTo(x - 5, 720);
      ctx.quadraticCurveTo(x + rng.range(-20, 20), 720 - h * 0.6, x + rng.range(-12, 12), 720 - h);
      ctx.quadraticCurveTo(x + 4, 720 - h * 0.5, x + 5, 720);
      ctx.fill();
    }
  });
  g.globalAlpha = horizon.alpha;
  g.drawImage(horizon.canvas, 0, 0);
  g.globalAlpha = 1;

  // sand
  g.setTransform(s, 0, 0, s, 0, 0);
  const top = [];
  for (let x = -20; x <= worldW + 40; x += 30) top.push([x, SAND_Y + Math.sin(x * 0.01) * 5 + Math.sin(x * 0.033 + 2) * 3]);
  g.fillStyle = theme.sandDark;
  g.beginPath();
  smoothOpen(g, top.map(([x, y]) => [x, y - 4]), true);
  g.lineTo(worldW + 40, WORLD_H); g.lineTo(-20, WORLD_H); g.closePath();
  g.fill();
  g.fillStyle = theme.sand;
  g.beginPath();
  smoothOpen(g, top, true);
  g.lineTo(worldW + 40, WORLD_H); g.lineTo(-20, WORLD_H); g.closePath();
  g.fill();

  // light patches
  g.fillStyle = theme.sandLight;
  for (let i = 0; i < worldW / 90; i++) {
    g.beginPath();
    g.ellipse(rng.range(0, worldW), rng.range(SAND_Y + 25, WORLD_H - 10), rng.range(40, 110), rng.range(5, 12), 0, 0, TAU);
    g.fill();
  }
  // darker patches
  g.fillStyle = theme.sandDark;
  g.globalAlpha = 0.5;
  for (let i = 0; i < worldW / 160; i++) {
    g.beginPath();
    g.ellipse(rng.range(0, worldW), rng.range(SAND_Y + 30, WORLD_H - 5), rng.range(30, 80), rng.range(4, 9), 0, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  // cracks
  g.strokeStyle = theme.crack;
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (let i = 0; i < worldW / 140; i++) {
    let x = rng.range(0, worldW), y = rng.range(SAND_Y + 30, WORLD_H - 10);
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      x += rng.range(15, 40); y += rng.range(-6, 6);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // tiny green sea-star sprigs on the sand
  for (let i = 0; i < worldW / 170; i++) {
    const x = rng.range(20, worldW - 20), y = rng.range(SAND_Y + 25, WORLD_H - 12), r = rng.range(8, 13);
    g.fillStyle = rng.chance(0.5) ? '#4e9a48' : '#6ab45a';
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * TAU, rr = k % 2 ? r * 0.38 : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.75;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
    g.fill();
  }
  // small pebbles
  for (let i = 0; i < worldW / 60; i++) {
    g.fillStyle = rng.chance(0.5) ? '#d9bb86' : '#c9a774';
    g.beginPath();
    g.ellipse(rng.range(0, worldW), rng.range(SAND_Y + 15, WORLD_H - 4), rng.range(2, 4), rng.range(1.5, 2.5), 0, 0, TAU);
    g.fill();
  }

  return c;
}

/** Gentle wavy light bands drifting near the surface. Drawn in world space. */
export function drawLightBands(ctx, t, worldW, theme = THEMES.lagoon) {
  ctx.fillStyle = theme.bands;
  const bands = [
    [28, 16, 0.004, 9, 0.12],
    [70, 12, 0.0055, 12, -0.09],
    [118, 10, 0.0035, 14, 0.07],
    [175, 8, 0.005, 10, -0.05],
  ];
  for (const [y0, th, k, amp, drift] of bands) {
    ctx.beginPath();
    const off = t * drift * 60;
    for (let x = -40; x <= worldW + 40; x += 40) {
      const y = y0 + Math.sin(x * k + off * 0.05 + y0) * amp + Math.sin(x * k * 2.3 - t * 0.4) * amp * 0.35;
      x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = worldW + 40; x >= -40; x -= 40) {
      const y = y0 + th * (0.6 + 0.4 * Math.sin(x * 0.01 + t * 0.3)) + Math.sin(x * k + off * 0.05 + y0) * amp + Math.sin(x * k * 2.3 - t * 0.4) * amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
}
