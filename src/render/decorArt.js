/**
 * Decoration & plant artwork. Every draw function renders with the origin at the
 * item's base (bottom-centre, sitting on the sand), growing upward (negative y).
 *
 * Animated items (sway: true) are drawn every frame with time `t`.
 * Static items are drawn once into a sprite cache by the renderer.
 *
 * Signature: draw(ctx, t, seed)
 */
import { TAU, smoothClosed, smoothOpen } from '../core/util.js';
import { makeRng } from '../core/rng.js';

// ---------- helpers ----------

function swayAt(t, phase, f, amp = 14) {
  return Math.sin(t * 1.05 + phase + f * 2.1) * amp * Math.pow(f, 1.4) + Math.sin(t * 0.45 + phase * 1.7) * amp * 0.45 * f;
}

/** Wavy, ruffled seaweed ribbon like the reference image. */
function ribbon(ctx, t, x0, h, w, color, phase, freq = 1) {
  const n = 18, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, y = -h * f;
    const wig = Math.sin(f * h / 16 * freq + phase) * w * 0.55 * (0.5 + 0.5 * f);
    const cx = x0 + swayAt(t, phase, f) + wig;
    const hw = w * 0.5 * (1 - 0.7 * Math.pow(f, 1.6)) + 0.8;
    L.push([cx - hw, y]);
    R.push([cx + hw, y]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  smoothOpen(ctx, L, true);
  smoothOpen(ctx, R.reverse());
  ctx.closePath();
  ctx.fill();
}

function stem(ctx, t, x0, h, phase, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push([x0 + swayAt(t, phase, f, 10) + Math.sin(f * 3 + phase) * 4, -h * f]);
  }
  return pts;
}

function blob(ctx, rng, w, h, k = 9) {
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = Math.PI + (i / (k - 1)) * Math.PI; // upper half-ish
    const r = rng.range(0.85, 1.08);
    pts.push([Math.cos(a) * w * 0.5 * r, Math.sin(a) * h * r]);
  }
  pts.push([w * 0.46, -h * 0.05], [w * 0.3, 0], [-w * 0.3, 0], [-w * 0.46, -h * 0.05]);
  return pts;
}

// ---------- animated plants ----------

const seaweed = (colors, heights) => (ctx, t, seed = 1) => {
  const rng = makeRng(seed);
  heights.forEach((h, i) => {
    const x = (i - (heights.length - 1) / 2) * 17 + rng.range(-3, 3);
    ribbon(ctx, t, x, h * rng.range(0.9, 1.1), rng.range(15, 20), colors[i % colors.length], seed * 0.37 + i * 1.3, rng.range(0.8, 1.2));
  });
};

function leafyStalk(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const stalks = [[-12, 270, '#6aa84f', '#8cc96a'], [12, 210, '#4f8f3e', '#76b85a'], [0, 160, '#7fbf5f', '#a1d97c']];
  for (const [x0, h, c1, c2] of stalks) {
    const ph = seed + x0 * 0.1;
    const pts = stem(ctx, t, x0, h * rng.range(0.9, 1.1), ph, 14);
    ctx.strokeStyle = c1;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    smoothOpen(ctx, pts, true);
    ctx.stroke();
    for (let i = 2; i < pts.length; i++) {
      const [px, py] = pts[i];
      const side = i % 2 ? 1 : -1;
      const s = 1 - (i / pts.length) * 0.5;
      ctx.fillStyle = i % 3 ? c1 : c2;
      ctx.beginPath();
      ctx.ellipse(px + side * 7 * s, py + 2, 9 * s, 4.2 * s, side * -0.6 + Math.sin(t * 1.3 + i) * 0.08, 0, TAU);
      ctx.fill();
    }
  }
}

function grassTuft(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const bx = (i - blades / 2) * 5 + rng.range(-2, 2);
    const h = rng.range(70, 130);
    const lean = rng.range(-22, 22);
    const ph = seed + i * 0.9;
    const tipX = bx + lean + swayAt(t, ph, 1, 9);
    const midX = bx + lean * 0.4 + swayAt(t, ph, 0.5, 9);
    ctx.fillStyle = i % 2 ? '#74c94b' : '#57ad3b';
    ctx.beginPath();
    ctx.moveTo(bx - 4, 0);
    ctx.quadraticCurveTo(midX - 3, -h * 0.55, tipX, -h);
    ctx.quadraticCurveTo(midX + 3, -h * 0.5, bx + 4, 0);
    ctx.closePath();
    ctx.fill();
  }
}

function anemone(ctx, t, seed = 1) {
  const W = 74, H = 46;
  const tentacles = (n, len, color, tip, back) => {
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const ang = -Math.PI + 0.25 + f * (Math.PI - 0.5);
      const bx = Math.cos(ang) * W * 0.42, by = -H + Math.sin(ang) * 8 + (back ? -2 : 4);
      const sway = Math.sin(t * 1.4 + i * 0.7 + seed) * 0.18;
      const a2 = ang + sway;
      const L = len * (0.8 + 0.25 * Math.sin(i * 2.3 + seed));
      const ex = bx + Math.cos(a2) * L, ey = by + Math.sin(a2) * L * 1.15 - 6;
      const mx = bx + Math.cos(ang) * L * 0.5 + Math.sin(t + i) * 3, my = by + Math.sin(ang) * L * 0.6 - 8;
      ctx.strokeStyle = color;
      ctx.lineWidth = back ? 7 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      circle(ctx, tip, ex, ey, back ? 3.2 : 3.8);
    }
  };
  tentacles(11, 40, '#e0558a', '#ff8fb6', true);
  // barrel body
  ctx.fillStyle = '#c8325b';
  ctx.beginPath();
  ctx.moveTo(-W * 0.36, 0);
  ctx.quadraticCurveTo(-W * 0.56, -H * 0.5, -W * 0.44, -H);
  ctx.quadraticCurveTo(0, -H - 10, W * 0.44, -H);
  ctx.quadraticCurveTo(W * 0.56, -H * 0.5, W * 0.36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc4a72';
  ctx.beginPath();
  ctx.ellipse(-W * 0.12, -H * 0.55, W * 0.2, H * 0.32, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,20,60,0.35)';
  ctx.lineWidth = 2;
  for (const k of [-0.25, 0, 0.25]) {
    ctx.beginPath();
    ctx.moveTo(W * k, -4);
    ctx.quadraticCurveTo(W * k * 1.3, -H * 0.5, W * k * 1.1, -H + 4);
    ctx.stroke();
  }
  tentacles(9, 30, '#f2739f', '#ffb3cd', false);
}

/** Dark red twiggy fan plant. Structure is seeded; branches sway with depth. */
function redTwig(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const branch = (x, y, ang, len, w, depth) => {
    const sway = Math.sin(t * 1.1 + seed + depth * 0.8) * 0.05 * depth;
    const a = ang + sway;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (depth < 4) {
      const k = depth < 2 ? 2 : rng.int(1, 2);
      for (let i = 0; i < k; i++) {
        branch(ex, ey, a + rng.range(-0.6, 0.6), len * rng.range(0.6, 0.8), w * 0.7, depth + 1);
      }
    }
  };
  ctx.strokeStyle = '#a32f3c';
  ctx.lineCap = 'round';
  branch(0, 0, -Math.PI / 2 - 0.25, 42, 6, 0);
  branch(4, 0, -Math.PI / 2 + 0.3, 36, 5, 1);
}

// ---------- static decorations ----------

function circle(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function branchCoral(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const finger = (x, y, ang, len, w, depth) => {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    const cx = x + Math.cos(ang + 0.25) * len * 0.5, cy = y + Math.sin(ang + 0.25) * len * 0.5;
    ctx.strokeStyle = '#f2a128';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
    ctx.strokeStyle = '#ffc95a';
    ctx.lineWidth = w * 0.35;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.2, y);
    ctx.quadraticCurveTo(cx - w * 0.2, cy, ex - w * 0.18, ey + 2);
    ctx.stroke();
    if (depth < 2) {
      finger(ex, ey, ang - rng.range(0.3, 0.55), len * 0.6, w * 0.8, depth + 1);
      finger(ex, ey, ang + rng.range(0.3, 0.55), len * 0.55, w * 0.8, depth + 1);
    }
  };
  ctx.lineCap = 'round';
  const base = [-1.15, -1.45, -1.75, -2.0, -1.3, -1.9];
  base.forEach((a, i) => finger((i - 2.5) * 6, 0, a + rng.range(-0.1, 0.1), rng.range(34, 46), 11, i % 2));
}

function brainCoral(ctx, t, seed = 1) {
  const W = 120, H = 62;
  const dome = () => {
    ctx.beginPath();
    ctx.moveTo(-W / 2, 0);
    ctx.bezierCurveTo(-W / 2, -H * 0.9, -W * 0.25, -H, 0, -H);
    ctx.bezierCurveTo(W * 0.25, -H, W / 2, -H * 0.9, W / 2, 0);
    ctx.closePath();
  };
  dome();
  ctx.fillStyle = '#9a58c8';
  ctx.fill();
  ctx.save();
  dome();
  ctx.clip();
  for (let row = 0; row < 6; row++) {
    for (let col = -7; col <= 7; col++) {
      const x = col * 15 + (row % 2) * 7.5, y = -H + 8 + row * 11;
      circle(ctx, '#b67bdd', x - 1, y - 1.5, 6);
      circle(ctx, '#7a3dab', x, y, 5);
    }
  }
  ctx.fillStyle = 'rgba(70,20,110,0.22)';
  ctx.fillRect(-W, -H * 0.3, W * 2, H);
  ctx.restore();
}

function lettuceCoral(ctx, t, seed = 1) {
  const W = 96, H = 58;
  ctx.fillStyle = '#4c9a3b';
  ctx.beginPath();
  ctx.moveTo(-W / 2, 0);
  ctx.bezierCurveTo(-W / 2, -H * 1.1, W / 2, -H * 1.1, W / 2, 0);
  ctx.closePath();
  ctx.fill();
  // scalloped rim
  ctx.fillStyle = '#7cc45a';
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    circle(ctx, '#7cc45a', Math.cos(a) * W * 0.47, -H * 0.05 + Math.sin(a) * H * 0.78, 8);
  }
  ctx.fillStyle = '#5bab45';
  ctx.beginPath();
  ctx.moveTo(-W * 0.36, 0);
  ctx.bezierCurveTo(-W * 0.36, -H * 0.8, W * 0.36, -H * 0.8, W * 0.36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3d8530';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + 0.3 + (i / 6) * (Math.PI - 0.6);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(Math.cos(a) * W * 0.2, -10 + Math.sin(a) * H * 0.3, Math.cos(a) * W * 0.34, Math.sin(a) * H * 0.62);
    ctx.stroke();
  }
}

function tubeCoral(ctx, t, seed = 1) {
  const tubes = [[-22, 58, 15], [-8, 82, 16], [7, 70, 15], [20, 50, 14], [-30, 38, 13], [30, 34, 12]];
  tubes.sort((a, b) => b[1] - a[1]);
  for (const [x, h, w] of tubes) {
    ctx.fillStyle = '#e35b7d';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 0);
    ctx.lineTo(x - w / 2 - 1, -h);
    ctx.lineTo(x + w / 2 + 1, -h);
    ctx.lineTo(x + w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f48aa4';
    ctx.fillRect(x - w / 2 + 2, -h, w * 0.25, h);
    ctx.strokeStyle = 'rgba(170,40,80,0.35)';
    ctx.lineWidth = 1.5;
    for (let y = -h + 12; y < -4; y += 10) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x + w / 2, y + 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#f07798';
    ctx.beginPath();
    ctx.ellipse(x, -h, w / 2 + 1.5, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#9c2a4a';
    ctx.beginPath();
    ctx.ellipse(x, -h, w / 2 - 2, 2.6, 0, 0, TAU);
    ctx.fill();
  }
}

function rock(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const W = rng.range(70, 90), H = rng.range(34, 44);
  const pts = blob(ctx, rng, W, H);
  smoothClosed(ctx, pts);
  ctx.fillStyle = '#a597d4';
  ctx.fill();
  ctx.save();
  smoothClosed(ctx, pts);
  ctx.clip();
  ctx.fillStyle = '#8d7cc2';
  ctx.beginPath();
  ctx.ellipse(W * 0.1, 0, W * 0.6, H * 0.45, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#c3b8e8';
  ctx.beginPath();
  ctx.ellipse(-W * 0.14, -H * 0.72, W * 0.26, H * 0.18, -0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function pebbles(ctx, t, seed = 1) {
  const stones = [[-28, -8, 14, 9], [-10, -10, 15, 10], [10, -9, 14, 9], [28, -7, 13, 8], [-18, -22, 13, 9], [2, -24, 14, 9], [20, -20, 12, 8]];
  stones.forEach(([x, y, rx, ry], i) => {
    ctx.fillStyle = i % 2 ? '#8fa3c9' : '#a3b6d8';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c8d6ee';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.25, y - ry * 0.35, rx * 0.45, ry * 0.3, -0.2, 0, TAU);
    ctx.fill();
  });
}

function sponges(ctx, t, seed = 1) {
  const cups = [[-16, 30, 14], [2, 40, 15], [18, 26, 13]];
  for (const [x, h, w] of cups) {
    ctx.fillStyle = '#e8963b';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.45, 0);
    ctx.lineTo(x - w * 0.55, -h);
    ctx.lineTo(x + w * 0.55, -h);
    ctx.lineTo(x + w * 0.45, 0);
    ctx.closePath();
    ctx.fill();
    circle(ctx, '#d27c2c', x - 2, -h * 0.55, 2);
    circle(ctx, '#d27c2c', x + 3, -h * 0.3, 1.6);
    ctx.fillStyle = '#f2ad55';
    ctx.beginPath();
    ctx.ellipse(x, -h, w * 0.6, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#a95a22';
    ctx.beginPath();
    ctx.ellipse(x, -h, w * 0.38, 2.6, 0, 0, TAU);
    ctx.fill();
  }
}

/** Decoration art registry: draw fn, animated flag, local bounding box (for sprites & hit tests). */
export const DECOR_ART = {
  seaweedRust:  { draw: seaweed(['#c4513f', '#8f9a4e', '#b0452f'], [230, 310, 180]), sway: true, w: 110, h: 340 },
  seaweedGreen: { draw: seaweed(['#4f8a3c', '#7aa64b', '#3f7a33'], [260, 200, 320]), sway: true, w: 110, h: 350 },
  seaweedOlive: { draw: seaweed(['#8f9a4e', '#6f8a3f'], [270, 210]), sway: true, w: 90, h: 300 },
  leafyStalk:   { draw: leafyStalk, sway: true, w: 90, h: 300 },
  grassTuft:    { draw: grassTuft, sway: true, w: 90, h: 120 },
  anemone:      { draw: anemone, sway: true, w: 130, h: 110 },
  redTwig:      { draw: redTwig, sway: true, w: 110, h: 130 },
  branchCoral:  { draw: branchCoral, sway: false, w: 140, h: 110 },
  brainCoral:   { draw: brainCoral, sway: false, w: 130, h: 70 },
  lettuceCoral: { draw: lettuceCoral, sway: false, w: 120, h: 80 },
  tubeCoral:    { draw: tubeCoral, sway: false, w: 90, h: 95 },
  rock:         { draw: rock, sway: false, w: 100, h: 52 },
  pebbles:      { draw: pebbles, sway: false, w: 90, h: 40 },
  sponges:      { draw: sponges, sway: false, w: 60, h: 50 },
};
