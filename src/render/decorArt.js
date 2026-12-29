/**
 * Decoration & plant artwork. Every draw function renders with the origin at the
 * item's base (bottom-centre, sitting on the sand), growing upward (negative y).
 *
 * Animated items (sway: true) are drawn every frame with time `t`.
 * Static items are drawn once into a sprite cache by the renderer.
 *
 * Signature: draw(ctx, t, seed)
 */
import { GIFT_ART } from './giftArt.js';
import { DECOR_ART3 } from './decorArt3.js';
import { TAU, smoothClosed, smoothOpen } from '../core/util.js';
import { makeRng } from '../core/rng.js';
import { DECOR_ART2 } from './decorArt2.js';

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


// ---------- milestone 6 decorations ----------

function kelpTall(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  for (const [x0, h, c] of [[-14, 380, '#5d8f3a'], [10, 330, '#7aa64b'], [0, 270, '#4f7d30']]) {
    const ph = seed + x0;
    const pts = [];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      pts.push([x0 + swayAt(t, ph, f, 18) + Math.sin(f * 4 + ph) * 6, -h * f]);
    }
    ctx.strokeStyle = c;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    smoothOpen(ctx, pts, true);
    ctx.stroke();
    for (let i = 3; i < pts.length; i += 2) {
      const [px, py] = pts[i];
      const side = i % 4 === 1 ? 1 : -1;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(px + side * 13, py + 4, 16, 6, side * -0.5 + Math.sin(t + i) * 0.1, 0, TAU);
      ctx.fill();
      if (i % 6 === 3) circle(ctx, '#e8c04a', px + side * 3, py + 2, 5);
    }
    rng.next();
  }
}

function seaFan(ctx, t, seed = 1) {
  const rng = makeRng(seed);
  const sway = Math.sin(t * 0.9 + seed) * 0.05;
  ctx.save();
  ctx.rotate(sway);
  ctx.strokeStyle = '#8f4fc9';
  ctx.lineCap = 'round';
  const branch = (x, y, ang, len, w, depth) => {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    if (depth < 5) {
      branch(ex, ey, ang - rng.range(0.2, 0.45), len * 0.78, w * 0.75, depth + 1);
      branch(ex, ey, ang + rng.range(0.2, 0.45), len * 0.78, w * 0.75, depth + 1);
    }
  };
  branch(0, 0, -Math.PI / 2, 30, 7, 0);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#b57ee8';
  ctx.beginPath();
  ctx.ellipse(0, -95, 70, 70, 0, Math.PI, TAU);
  ctx.fill();
  ctx.restore();
}

function starfish(ctx, t, seed = 1) {
  ctx.save();
  ctx.translate(0, -10);
  ctx.scale(1, 0.55);
  ctx.rotate(seed * 0.3);
  ctx.fillStyle = '#f2853a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 13 : 34;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb066';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * TAU;
    for (const r of [10, 17, 24]) circle(ctx, '#ffc98a', Math.cos(a) * r, Math.sin(a) * r, 2.6);
  }
  circle(ctx, '#ffb066', 0, 0, 6);
  ctx.restore();
}

function conch(ctx, t, seed = 1) {
  ctx.save();
  ctx.translate(0, -18);
  ctx.fillStyle = '#f6d7b0';
  ctx.beginPath();
  ctx.moveTo(-40, 14);
  ctx.quadraticCurveTo(-30, -26, 6, -24);
  ctx.quadraticCurveTo(34, -20, 40, 0);
  ctx.quadraticCurveTo(30, 18, -40, 14);
  ctx.fill();
  ctx.strokeStyle = '#d9a77a';
  ctx.lineWidth = 2.5;
  for (const k of [-20, -6, 8, 22]) {
    ctx.beginPath();
    ctx.moveTo(k, -22);
    ctx.quadraticCurveTo(k + 6, -4, k - 2, 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff9fb2';
  ctx.beginPath();
  ctx.ellipse(26, 2, 13, 10, -0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8708e';
  ctx.beginPath();
  ctx.ellipse(28, 3, 7, 5, -0.3, 0, TAU);
  ctx.fill();
  // spikes
  ctx.fillStyle = '#ecc394';
  for (const k of [-24, -10, 4]) {
    ctx.beginPath();
    ctx.moveTo(k - 4, -22); ctx.lineTo(k, -34); ctx.lineTo(k + 4, -22);
    ctx.fill();
  }
  ctx.restore();
}

/** Clam that opens every few seconds to show a pearl. Emits bubbles (see `bubbles`). */
function clam(ctx, t, seed = 1) {
  const cycle = (t * 0.25 + seed * 0.37) % 1;
  const open = cycle < 0.25 ? Math.sin(cycle / 0.25 * Math.PI) : 0;
  ctx.save();
  ctx.translate(0, -8);
  // bottom shell
  ctx.fillStyle = '#7b6fc9';
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.quadraticCurveTo(0, 26, 36, 0);
  ctx.closePath();
  ctx.fill();
  // pearl
  if (open > 0.05) {
    const g = ctx.createRadialGradient(-3, -8, 1, 0, -5, 10);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e2d6f5');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -5, 9, 0, TAU); ctx.fill();
  }
  // top shell hinged at the back
  ctx.save();
  ctx.translate(-36, 0);
  ctx.rotate(-open * 0.7);
  ctx.fillStyle = '#9a8ee0';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(36, -34, 72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7b6fc9';
  ctx.lineWidth = 2;
  for (const k of [16, 28, 40, 52]) {
    ctx.beginPath(); ctx.moveTo(36, -2); ctx.lineTo(k, -18 + Math.abs(k - 36) * 0.4); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function archRock(ctx, t, seed = 1) {
  ctx.fillStyle = '#9b8bcc';
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.bezierCurveTo(-96, -90, -40, -120, 0, -118);
  ctx.bezierCurveTo(44, -120, 96, -90, 90, 0);
  ctx.lineTo(48, 0);
  ctx.bezierCurveTo(50, -54, 24, -72, 0, -72);
  ctx.bezierCurveTo(-26, -72, -50, -54, -46, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8abe2';
  ctx.beginPath();
  ctx.ellipse(-30, -100, 34, 10, -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7f6fb6';
  ctx.beginPath();
  ctx.ellipse(70, -20, 18, 16, 0, 0, TAU);
  ctx.ellipse(-70, -16, 16, 14, 0, 0, TAU);
  ctx.fill();
  // a little moss
  ctx.fillStyle = '#6ab45a';
  for (const [x, y] of [[-10, -118], [20, -116], [-60, -86]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 12, 5, 0, 0, TAU); ctx.fill();
  }
}

function cave(ctx, t, seed = 1) {
  ctx.fillStyle = '#8f80c2';
  ctx.beginPath();
  ctx.moveTo(-80, 0);
  ctx.bezierCurveTo(-84, -70, -30, -96, 10, -92);
  ctx.bezierCurveTo(60, -88, 86, -50, 80, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a99bd6';
  ctx.beginPath();
  ctx.ellipse(-20, -78, 40, 12, -0.15, 0, TAU);
  ctx.fill();
  // doorway
  ctx.fillStyle = '#2c3a63';
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.bezierCurveTo(-28, -40, -6, -52, 8, -52);
  ctx.bezierCurveTo(24, -52, 36, -36, 34, 0);
  ctx.closePath();
  ctx.fill();
  // glowing eyes peeking out now and then
  const peek = Math.sin(t * 0.6 + seed) > 0.75;
  if (peek) {
    circle(ctx, '#fff6a8', 0, -28, 3.5);
    circle(ctx, '#fff6a8', 12, -28, 3.5);
  }
  ctx.fillStyle = '#6ab45a';
  ctx.beginPath(); ctx.ellipse(40, -70, 16, 6, 0.3, 0, TAU); ctx.fill();
}

/** Treasure chest whose lid opens periodically. Emits bubbles. */
function chest(ctx, t, seed = 1) {
  const cycle = (t * 0.2 + seed * 0.21) % 1;
  const open = cycle < 0.3 ? Math.sin(cycle / 0.3 * Math.PI) : 0;
  ctx.save();
  ctx.rotate(-0.06);
  ctx.fillStyle = '#9a5a26';
  ctx.fillRect(-42, -40, 84, 40);
  ctx.fillStyle = '#7a431a';
  for (const x of [-42, -4, 34]) ctx.fillRect(x, -40, 8, 40);
  // gold inside
  if (open > 0.05) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.ellipse(0, -40, 36, 8, 0, 0, TAU); ctx.fill();
    circle(ctx, '#fff0a0', -10, -44, 4);
    circle(ctx, '#fff0a0', 12, -42, 3);
  }
  // lid
  ctx.save();
  ctx.translate(-42, -40);
  ctx.rotate(-open * 0.9);
  ctx.fillStyle = '#b86b2e';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -10);
  ctx.quadraticCurveTo(42, -36, 84, -10);
  ctx.lineTo(84, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(36, -6, 12, 10);
  ctx.restore();
  ctx.restore();
}

function anchor(ctx, t, seed = 1) {
  ctx.save();
  ctx.rotate(0.35);
  ctx.strokeStyle = '#7d6a5e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -120); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-26, -100); ctx.lineTo(26, -100); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -40, 40, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, -132, 12, 0, TAU); ctx.stroke();
  // rust spots
  ctx.fillStyle = '#b36b3c';
  for (const [x, y] of [[0, -70], [-2, -110], [20, -20]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
  ctx.restore();
  // sand mound around the base
  ctx.fillStyle = '#e8c486';
  ctx.beginPath(); ctx.ellipse(10, 0, 46, 10, 0, Math.PI, TAU); ctx.fill();
}

function castle(ctx, t, seed = 1) {
  const sand = '#e9c88f', dark = '#d4ae70', light = '#f6dcaa';
  const tower = (x, w, h) => {
    ctx.fillStyle = sand;
    ctx.fillRect(x - w / 2, -h, w, h);
    ctx.fillStyle = light;
    ctx.fillRect(x - w / 2, -h, w * 0.25, h);
    ctx.fillStyle = sand;
    for (let k = 0; k < 3; k++) ctx.fillRect(x - w / 2 + k * (w / 3) + 1, -h - 10, w / 3 - 5, 10);
    ctx.fillStyle = '#5b4a3a';
    ctx.beginPath(); ctx.ellipse(x, -h * 0.6, 5, 8, 0, 0, TAU); ctx.fill();
  };
  tower(-50, 36, 110);
  tower(50, 36, 110);
  ctx.fillStyle = sand;
  ctx.fillRect(-40, -80, 80, 80);
  tower(0, 46, 150);
  // gate
  ctx.fillStyle = '#5b4a3a';
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-14, -26); ctx.arc(0, -26, 14, Math.PI, 0); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-40, -8, 80, 8);
  // flags
  const wave = Math.sin(t * 2 + seed) * 4;
  for (const [x, h, c] of [[0, 160, '#ff6a3d'], [-50, 120, '#3fb6d9'], [50, 120, '#ffd23f']]) {
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x, -h - 26); ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x, -h - 26); ctx.quadraticCurveTo(x + 10, -h - 22 + wave * 0.3, x + 18, -h - 20 + wave); ctx.lineTo(x, -h - 14); ctx.closePath(); ctx.fill();
  }
}

// ---------- late-game decorations ----------

function crystals(ctx, t, seed = 1) {
  const glow = 0.5 + 0.5 * Math.sin(t * 1.6 + seed);
  const g = ctx.createRadialGradient(0, -30, 4, 0, -30, 70);
  g.addColorStop(0, `rgba(190,240,255,${0.25 + glow * 0.25})`);
  g.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -30, 70, 0, TAU); ctx.fill();
  const shard = (x, h, w, ang, c1, c2) => {
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(ang);
    ctx.fillStyle = c1;
    ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.8, -h * 0.75); ctx.lineTo(0, -h); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.lineTo(w * 0.8, -h * 0.75); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  shard(-26, 50, 10, -0.35, '#8fd8f0', '#5fb8e0');
  shard(24, 58, 11, 0.3, '#b49cf0', '#8f74d8');
  shard(0, 86, 14, 0, '#a8ecff', '#6cc6ea');
  shard(-10, 40, 8, -0.1, '#c9b6ff', '#a08ae8');
  shard(12, 36, 8, 0.15, '#9fe6f5', '#6fcbe3');
  ctx.fillStyle = '#7f6fb6';
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 9, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.5 + glow * 0.5})`;
  ctx.beginPath(); ctx.arc(-3, -70, 3, 0, TAU); ctx.fill();
}

function mushroomCoral(ctx, t, seed = 1) {
  const caps = [[-30, 36, 26, '#ff9d5c'], [8, 62, 34, '#ffb36b'], [34, 28, 20, '#ff8a4c']];
  for (const [x, h, r, c] of caps) {
    const sway = Math.sin(t * 0.8 + x * 0.05 + seed) * 2;
    ctx.fillStyle = '#f5d9b5';
    ctx.beginPath(); ctx.moveTo(x - 5, 0); ctx.quadraticCurveTo(x - 4 + sway, -h * 0.5, x - 3 + sway, -h); ctx.lineTo(x + 3 + sway, -h); ctx.quadraticCurveTo(x + 4 + sway, -h * 0.5, x + 5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x + sway, -h, r, r * 0.45, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffe0b0';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(x + sway + k * r * 0.32, -h - r * 0.18 + Math.abs(k) * 2, 2.4, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(160,70,30,0.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + sway - r, -h); ctx.lineTo(x + sway + r, -h); ctx.stroke();
  }
}

function shipwreck(ctx, t, seed = 1) {
  ctx.save();
  ctx.rotate(-0.12);
  // hull
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(-120, -50); ctx.lineTo(110, -62); ctx.quadraticCurveTo(100, -10, 70, 4); ctx.lineTo(-96, 10); ctx.quadraticCurveTo(-118, -16, -120, -50);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d4425'; ctx.lineWidth = 3;
  for (const y of [-38, -22, -6]) { ctx.beginPath(); ctx.moveTo(-112, y); ctx.lineTo(96, y - 10); ctx.stroke(); }
  // hole
  ctx.fillStyle = '#2c3a63';
  ctx.beginPath(); ctx.ellipse(-30, -24, 18, 13, -0.1, 0, TAU); ctx.fill();
  // portholes
  ctx.fillStyle = '#5b3a20';
  for (const x of [20, 50]) { ctx.beginPath(); ctx.arc(x, -40, 7, 0, TAU); ctx.fill(); }
  // broken mast
  ctx.fillStyle = '#6d4425';
  ctx.beginPath(); ctx.moveTo(-6, -54); ctx.lineTo(4, -55); ctx.lineTo(8, -150); ctx.lineTo(-2, -136); ctx.closePath(); ctx.fill();
  // tattered sail
  const wave = Math.sin(t * 1.4 + seed) * 5;
  ctx.fillStyle = 'rgba(245,235,210,0.9)';
  ctx.beginPath(); ctx.moveTo(6, -140); ctx.quadraticCurveTo(40 + wave, -120, 50, -96); ctx.lineTo(34, -100); ctx.lineTo(28, -88); ctx.quadraticCurveTo(16, -100, 6, -96); ctx.closePath(); ctx.fill();
  // moss
  ctx.fillStyle = '#6ab45a';
  for (const [x, y] of [[-90, -48], [60, -60], [-40, -54]]) { ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#e8c486';
  ctx.beginPath(); ctx.ellipse(0, 4, 130, 14, 0, Math.PI, TAU); ctx.fill();
}

/** Little volcano that puffs bubbles (emits bubble columns). */
function volcano(ctx, t, seed = 1) {
  ctx.fillStyle = '#7d6a8f';
  ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(-18, -80); ctx.lineTo(18, -80); ctx.lineTo(70, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9584a8';
  ctx.beginPath(); ctx.moveTo(-18, -80); ctx.lineTo(18, -80); ctx.lineTo(6, -20); ctx.lineTo(-40, 0); ctx.lineTo(-70, 0); ctx.closePath(); ctx.fill();
  const glow = 0.6 + 0.4 * Math.sin(t * 2 + seed);
  ctx.fillStyle = `rgba(255,140,60,${glow})`;
  ctx.beginPath(); ctx.ellipse(0, -80, 18, 5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(255,160,70,${glow * 0.8})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -78); ctx.quadraticCurveTo(-14, -50, -26, -30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -78); ctx.quadraticCurveTo(14, -56, 22, -44); ctx.stroke();
}

function fishStatue(ctx, t, seed = 1) {
  const shine = (t * 0.4 + seed * 0.1) % 1;
  // plinth
  ctx.fillStyle = '#b8abe2';
  ctx.fillRect(-34, -30, 68, 30);
  ctx.fillStyle = '#9b8bcc';
  ctx.fillRect(-40, -36, 80, 8);
  // golden fish leaping
  ctx.save();
  ctx.translate(0, -84);
  ctx.rotate(-0.5);
  const gold = ctx.createLinearGradient(-40, -20, 40, 20);
  gold.addColorStop(0, '#f2b70a'); gold.addColorStop(0.5, '#ffe680'); gold.addColorStop(1, '#e0a000');
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 22, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-56, -20); ctx.lineTo(-50, 0); ctx.lineTo(-56, 20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, -20); ctx.quadraticCurveTo(6, -38, 18, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6c0';
  ctx.beginPath(); ctx.arc(18, -6, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a5200';
  ctx.beginPath(); ctx.arc(20, -6, 3.5, 0, TAU); ctx.fill();
  // moving glint
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  const gx = -40 + shine * 80;
  ctx.beginPath(); ctx.moveTo(gx - 4, -22); ctx.lineTo(gx + 4, -22); ctx.lineTo(gx - 6, 22); ctx.lineTo(gx - 14, 22); ctx.closePath(); ctx.fill();
  ctx.restore();
  // support
  ctx.fillStyle = '#e0a000';
  ctx.fillRect(-4, -64, 8, 30);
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
  kelpTall:     { draw: kelpTall, sway: true, w: 110, h: 400 },
  seaFan:       { draw: seaFan, sway: true, w: 150, h: 180 },
  starfish:     { draw: starfish, sway: false, w: 80, h: 34 },
  conch:        { draw: conch, sway: false, w: 90, h: 56 },
  clam:         { draw: clam, sway: true, w: 90, h: 50, bubbles: true },
  archRock:     { draw: archRock, sway: false, w: 190, h: 125 },
  cave:         { draw: cave, sway: true, w: 170, h: 100 },
  chest:        { draw: chest, sway: true, w: 100, h: 80, bubbles: true },
  anchor:       { draw: anchor, sway: false, w: 120, h: 150 },
  castle:       { draw: castle, sway: true, w: 150, h: 200, bubbles: true },
  crystals:     { draw: crystals, sway: true, w: 110, h: 100 },
  mushroomCoral:{ draw: mushroomCoral, sway: true, w: 110, h: 80 },
  shipwreck:    { draw: shipwreck, sway: true, w: 260, h: 170 },
  volcano:      { draw: volcano, sway: true, w: 150, h: 90, bubbles: true },
  fishStatue:   { draw: fishStatue, sway: true, w: 120, h: 140 },
};
Object.assign(DECOR_ART, DECOR_ART2, DECOR_ART3, GIFT_ART);
