/**
 * Shop species 5–12. Same conventions as fishArt.js: facing right, centred,
 * ~100 units long at scale 1, flat fills, big eyes.
 * anim.phase is the raw swim phase (used for body waves).
 */
import { TAU } from '../core/util.js';
import { ell, fillEll, circle, eye, smile, clipped, growTail, growFin, finSize, standing, shadeHere } from './fishKit.js';

/** Animated rainbow gradient for legendary fins. */
function rainbow(ctx, t, x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, `hsl(${(t * 50 + i * 62) % 360}, 90%, 66%)`);
  return g;
}

export const PALETTES2 = {
  ribbonEel: {
    base:  { body: '#8e5bd6', belly: '#c9a8f5', fin: '#b58cf0', spot: '#ffd75e', mouth: '#5a2f9e' },
    shiny: { body: '#2fb38a', belly: '#a8f0d4', fin: '#6fe0b8', spot: '#ff7bb0', mouth: '#1d6e55' },
  },
  moonDisc: {
    base:  { body: '#b7b0e8', top: '#9a92d6', mark: '#f4f1ff', fin: '#8a80cc', mouth: '#6a5fb0' },
    shiny: { body: '#ffd0a8', top: '#ffb27a', mark: '#fff6ea', fin: '#ff8f6b', mouth: '#b85a3a' },
  },
  lanternTetra: {
    base:  { body: '#3cc6c0', back: '#2a8f9e', belly: '#bff5ee', stripe: '#8ffcff', fin: '#5fd8d2', glow: '#eaff7a', glowCore: '#fbffd0' },
    shiny: { body: '#ff8fc8', back: '#d65a9e', belly: '#ffe0f0', stripe: '#fff1a8', fin: '#ffb0dc', glow: '#9ffcff', glowCore: '#eaffff' },
  },
  fanfinBetta: {
    base:    { body: '#d63fa8', belly: '#f08fd0', fin: '#ff6fd0', ray: '#b42c8c' },
    shiny:   { body: '#3b5bdb', belly: '#93a8ff', fin: '#6f8cff', ray: '#2a3fa8' },
    rainbow: { body: '#ffffff', belly: '#f0f4ff', fin: '#ffffff', ray: 'rgba(255,255,255,0.55)', rainbow: true },
  },
  spottedBoxfish: {
    base:  { body: '#ffd23f', belly: '#fff0a6', spot: '#2b2f3a', fin: '#ffb12e', lip: '#ff8a5c' },
    shiny: { body: '#7be0ff', belly: '#dcf8ff', spot: '#1c3f8f', fin: '#4fb8f0', lip: '#ff8a5c' },
  },
  zebraGlider: {
    base:  { body: '#f6f7f9', belly: '#e3e7ee', stripe: '#262a33', sail: '#f6f7f9', fin: '#ffcf3f' },
    shiny: { body: '#fff3c4', belly: '#ffe79a', stripe: '#7a3aa8', sail: '#fff3c4', fin: '#ff6f91' },
  },
  pearlbackGrouper: {
    base:  { body: '#3f7fd6', belly: '#a2cbf6', top: '#2f66b8', pearl: '#eaf5ff', fin: '#2f62b0', lip: '#2a58a0' },
    shiny: { body: '#d65a5a', belly: '#f6b2a2', top: '#b84040', pearl: '#fff4d6', fin: '#a83a3a', lip: '#8f2f2f' },
    crowned: { body: '#2a8f7a', belly: '#a8ecd8', top: '#1f6a5a', pearl: '#ffe680', fin: '#c89a2a', lip: '#1a5a4a', shimmer: true },
  },
  starlightRay: {
    base:  { body: '#2c3f8f', top: '#3d55b5', wingUnder: '#1d2b66', tail: '#2c3f8f', mouth: '#b8c4ff' },
    shiny: { body: '#7a2c8f', top: '#a03db5', wingUnder: '#4f1d66', tail: '#7a2c8f', mouth: '#ffc4f5' },
  },
  crystalFinling: {
    base:  { body: 'rgba(220,250,255,0.45)', fin: 'rgba(220,250,255,0.35)', edge: 'rgba(255,255,255,0.9)', bone: 'rgba(120,200,230,0.6)', heart: '#ff9ec2' },
    shiny: { body: 'rgba(255,225,245,0.5)', fin: 'rgba(255,225,245,0.4)', edge: 'rgba(255,255,255,0.95)', bone: 'rgba(230,140,200,0.6)', heart: '#8fe8ff' },
    prism: { body: 'rgba(240,250,255,0.4)', fin: 'rgba(255,240,255,0.35)', edge: 'rgba(255,255,255,0.95)', bone: 'rgba(200,170,255,0.6)', heart: '#ffe066', prism: true },
  },
  leafyDrifter: {
    base:  { body: '#cfcf5a', ring: '#a9a93e', leaf: '#7fb84a', leaf2: '#a6d65a', fin: '#e8f0a0' },
    shiny: { body: '#ff9f5a', ring: '#d6763a', leaf: '#ff6f6f', leaf2: '#ffb36b', fin: '#ffe0b0' },
  },
};

function ribbonEel(ctx, p, a) {
  const ph = a.phase || 0;
  const N = 24, head = 56, tail = -80;
  const top = [], bot = [], frill = [], spine = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const x = head + (tail - head) * f;
    const amp = 2 + 12 * f;
    const y = Math.sin(ph * 0.8 - f * 5.2) * amp;
    const th = 12 * (1 - 0.8 * Math.pow(f, 1.3)) + 1;
    spine.push([x, y, th]);
    top.push([x, y - th]);
    bot.push([x, y + th * 0.9]);
    if (f > 0.12) frill.push([x, y - th - 6 * (1 - f * 0.7) * finSize()]);
  }
  // dorsal frill
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(frill[0][0], spine[3][1] - spine[3][2] + 2);
  for (const [x, y] of frill) ctx.lineTo(x, y);
  for (let i = spine.length - 1; i >= 3; i--) ctx.lineTo(spine[i][0], spine[i][1] - spine[i][2] + 2);
  ctx.closePath();
  ctx.fill();
  // body
  ctx.fillStyle = p.body;
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (const [x, y] of top) ctx.lineTo(x, y);
  for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fill();
  // belly band
  ctx.fillStyle = p.belly;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const [x, y, th] = spine[i];
    i ? ctx.lineTo(x, y + th * 0.2) : ctx.moveTo(x, y + th * 0.2);
  }
  for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fill();
  // rounded head
  const [hx, hy] = spine[0];
  fillEll(ctx, p.body, hx - 2, hy, 14, 12.5);
  fillEll(ctx, p.belly, hx, hy + 6, 11, 5);
  clipped(ctx, () => {
    ctx.beginPath();
    top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    ctx.moveTo(hx + 12, hy); ctx.ellipse(hx - 2, hy, 14, 12.5, 0, 0, TAU, true);
  }, () => {});
  for (const i of [5, 9, 13, 17, 20]) circle(ctx, p.spot, spine[i][0], spine[i][1] - spine[i][2] * 0.4, 2.6 - i * 0.06);
  eye(ctx, hx + 2, hy - 4, 7.5, a.blink, a.sad, p.body);
  smile(ctx, hx + 11, hy + 4, 6, p.mouth);
}

function moonDisc(ctx, p, a) {
  ctx.save();
  ctx.translate(-30, 0);
  ctx.rotate(a.tail * 0.8); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-10, -10, -22, -18);
  ctx.quadraticCurveTo(-15, 0, -22, 18);
  ctx.quadraticCurveTo(-10, 10, 4, 0);
  ctx.fill();
  ctx.restore();

  const f = Math.sin(a.fin) * 2.5;
  ctx.fillStyle = p.fin;
  standing(ctx, -30, () => {
  ctx.beginPath();
  ctx.moveTo(12, -36);
  ctx.quadraticCurveTo(-8, -64 + f, -40, -54 + f);
  ctx.quadraticCurveTo(-30, -36, -24, -22);
  ctx.closePath();
  ctx.fill();
  });
  standing(ctx, 30, () => {
  ctx.beginPath();
  ctx.moveTo(12, 36);
  ctx.quadraticCurveTo(-8, 64 - f, -40, 54 - f);
  ctx.quadraticCurveTo(-30, 36, -24, 22);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => ell(ctx, 0, 0, 34, 42);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.top, 0, -42, 42, 15);
    // crescent marking
    circle(ctx, p.mark, -6, 4, 19);
    circle(ctx, p.body, 1, -1, 17.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    for (const x of [-20, -8, 4]) {
      ctx.beginPath();
      ctx.moveTo(x, -40);
      ctx.quadraticCurveTo(x + 6, 0, x, 40);
      ctx.stroke();
    }
  });
  ctx.save();
  ctx.translate(4, 10);
  ctx.rotate(0.5 + Math.sin(a.fin * 1.3) * 0.3); growFin(ctx);
  fillEll(ctx, p.fin, -7, 0, 9, 4.5);
  ctx.restore();
  eye(ctx, 15, -12, 10, a.blink, a.sad, p.body);
  smile(ctx, 29, 6, 7, p.mouth);
}

function lanternTetra(ctx, p, a) {
  ctx.save();
  ctx.translate(-26, 0);
  ctx.rotate(a.tail); growTail(ctx);
  ctx.globalAlpha *= 0.85;
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(-17, -12);
  ctx.quadraticCurveTo(-10, 0, -17, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // lantern glow
  const pulse = 0.55 + 0.45 * Math.sin(a.t * 3 + (a.phase || 0) * 0.1);
  const g = ctx.createRadialGradient(-22, 0, 1, -22, 0, 18);
  g.addColorStop(0, p.glow);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha *= 0.55 * pulse;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(-22, 0, 18, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.fin;
  standing(ctx, -10, () => {
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.quadraticCurveTo(-8, -22 + Math.sin(a.fin) * 1.5, -16, -18);
  ctx.quadraticCurveTo(-12, -12, -12, -9);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(34, 1);
    ctx.quadraticCurveTo(26, -14, 0, -13);
    ctx.quadraticCurveTo(-22, -12, -28, 0);
    ctx.quadraticCurveTo(-22, 11, 0, 12);
    ctx.quadraticCurveTo(26, 13, 34, 1);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.back, 0, -13, 40, 6);
    fillEll(ctx, p.belly, 4, 11, 34, 5);
    ctx.fillStyle = p.stripe;
    ctx.beginPath();
    ctx.moveTo(-24, -1); ctx.lineTo(26, -4); ctx.lineTo(26, 0); ctx.lineTo(-24, 3);
    ctx.closePath();
    ctx.fill();
  });
  circle(ctx, p.glowCore, -22, -1, 3.6 + pulse);
  eye(ctx, 20, -3, 6.5, a.blink, a.sad, p.body);
}

function fanfinBetta(ctx, p, a) {
  const w = Math.sin(a.fin * 0.7);
  const finFill = p.rainbow ? rainbow(ctx, a.t, -70, 20) : p.fin;

  ctx.save();
  ctx.translate(-20, 0);
  ctx.rotate(a.tail * 0.6); growTail(ctx);
  ctx.fillStyle = finFill;
  ctx.beginPath();
  ctx.moveTo(4, -6);
  ctx.bezierCurveTo(-20, -34, -54, -44 + w * 6, -62, -12 + w * 4);
  ctx.quadraticCurveTo(-68, 6 + w * 5, -58, 24 + w * 6);
  ctx.bezierCurveTo(-50, 44 + w * 4, -18, 30, 4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.ray;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (const k of [-0.7, -0.35, 0, 0.35, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(-4, k * 6);
    ctx.quadraticCurveTo(-30, k * 30 + w * 3, -56, k * 40 + w * 5);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = finFill;
  standing(ctx, -11, () => {
  ctx.beginPath();
  ctx.moveTo(14, -12);
  ctx.bezierCurveTo(4, -40, -26, -50 + w * 4, -42, -34 + w * 3);
  ctx.quadraticCurveTo(-26, -22, -14, -12);
  ctx.closePath();
  ctx.fill();
  });
  standing(ctx, 11, () => {
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.bezierCurveTo(2, 40, -24, 56 - w * 4, -42, 40 - w * 3);
  ctx.quadraticCurveTo(-26, 24, -14, 12);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => ell(ctx, 4, 0, 30, 14);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 8, 10, 26, 6);
    if (p.rainbow) { ctx.fillStyle = rainbow(ctx, a.t + 2, -26, 34); ctx.globalAlpha *= 0.35; ctx.fillRect(-30, -16, 70, 32); }
  });
  ctx.save();
  ctx.translate(14, 6);
  ctx.rotate(0.6 + Math.sin(a.fin * 1.4) * 0.3); growFin(ctx);
  fillEll(ctx, finFill, -6, 0, 8, 3.5);
  ctx.restore();
  eye(ctx, 22, -3, 7.5, a.blink, a.sad, p.body);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function spottedBoxfish(ctx, p, a) {
  ctx.save();
  ctx.translate(-34, 0);
  ctx.rotate(a.tail * 0.8); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-8, -14, -16, -12);
  ctx.quadraticCurveTo(-12, 0, -16, 12);
  ctx.quadraticCurveTo(-8, 14, 4, 0);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.fin;
  standing(ctx, -22, () => {
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-14, -34 + Math.sin(a.fin * 2) * 2, -22, -22);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => roundRect(ctx, -34, -24, 70, 46, 17);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    ctx.fillStyle = p.belly;
    ctx.fillRect(-40, 8, 80, 20);
    const spots = [[-22, -12], [-8, -16], [6, -14], [-26, 2], [-12, -2], [2, 0], [-18, 14], [-4, 14], [10, 12], [18, 0]];
    for (const [x, y] of spots) circle(ctx, p.spot, x, y, 3.4);
    fillEll(ctx, 'rgba(255,255,255,0.3)', -10, -20, 20, 4);
  });
  // paddling pectoral fin
  ctx.save();
  ctx.translate(8, 6);
  ctx.rotate(0.3 + Math.sin(a.fin * 3) * 0.5); growFin(ctx);
  fillEll(ctx, p.fin, -6, 0, 8, 4);
  ctx.restore();
  eye(ctx, 18, -8, 9.5, a.blink, a.sad, p.body);
  circle(ctx, p.lip, 36, 5, 4.2);
  circle(ctx, '#7a2f1c', 38, 5, 1.6);
}

function zebraGlider(ctx, p, a) {
  ctx.save();
  ctx.translate(-40, 0);
  ctx.rotate(a.tail * 0.9); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-10, -12, -20, -18);
  ctx.quadraticCurveTo(-14, 0, -20, 18);
  ctx.quadraticCurveTo(-10, 12, 4, 0);
  ctx.fill();
  ctx.restore();

  // tall sail fin with stripes
  const f = Math.sin(a.fin) * 2;
  const sail = () => {
    ctx.beginPath();
    ctx.moveTo(18, -20);
    ctx.quadraticCurveTo(4, -72 + f, -28, -64 + f);
    ctx.quadraticCurveTo(-32, -40, -32, -18);
    ctx.closePath();
  };
  standing(ctx, -19, () => {
  sail();
  ctx.fillStyle = p.sail;
  ctx.fill();
  clipped(ctx, sail, () => {
    ctx.fillStyle = p.stripe;
    for (const x of [-22, -8, 6]) ctx.fillRect(x, -80, 6, 70);
  }, false);
  });
  ctx.fillStyle = p.fin;
  standing(ctx, 21, () => {
  ctx.beginPath();
  ctx.moveTo(6, 22);
  ctx.quadraticCurveTo(-8, 40 - f, -24, 34);
  ctx.quadraticCurveTo(-20, 26, -18, 20);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => ell(ctx, 0, 0, 44, 24);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.belly, 4, 18, 44, 9);
    ctx.fillStyle = p.stripe;
    for (const x of [-32, -18, -4, 10]) {
      ctx.beginPath();
      ctx.moveTo(x, -26);
      ctx.quadraticCurveTo(x + 7, 0, x, 26);
      ctx.lineTo(x + 6, 26);
      ctx.quadraticCurveTo(x + 13, 0, x + 6, -26);
      ctx.closePath();
      ctx.fill();
    }
    // eye band
    ctx.fillRect(22, -26, 9, 52);
  });
  eye(ctx, 27, -5, 8, a.blink, a.sad, p.stripe);
}

function pearlbackGrouper(ctx, p, a) {
  ctx.save();
  ctx.translate(-44, 0);
  ctx.rotate(a.tail * 0.7); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.bezierCurveTo(-8, -22, -26, -26, -28, -10);
  ctx.quadraticCurveTo(-31, 0, -28, 10);
  ctx.bezierCurveTo(-26, 26, -8, 22, 4, 0);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.fin;
  standing(ctx, -22, () => {
  ctx.beginPath();
  ctx.moveTo(26, -26);
  ctx.bezierCurveTo(10, -42 + Math.sin(a.fin) * 2, -30, -40, -40, -18);
  ctx.lineTo(-24, -20);
  ctx.closePath();
  ctx.fill();
  });
  standing(ctx, 24, () => {
  ctx.beginPath();
  ctx.moveTo(-8, 26);
  ctx.quadraticCurveTo(-22, 38, -34, 20);
  ctx.closePath();
  ctx.fill();
  });

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(52, 4);
    ctx.bezierCurveTo(50, -26, 20, -32, -4, -30);
    ctx.bezierCurveTo(-34, -28, -46, -12, -46, 0);
    ctx.bezierCurveTo(-46, 14, -30, 28, -4, 28);
    ctx.bezierCurveTo(24, 30, 52, 26, 52, 4);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, body, () => {
    fillEll(ctx, p.top, 0, -32, 60, 12);
    fillEll(ctx, p.belly, 8, 24, 52, 12);
    const pearls = [[-28, -10], [-14, -18], [0, -20], [14, -18], [-20, 4], [-6, -4], [8, -6], [-34, 6]];
    for (const [x, y] of pearls) {
      circle(ctx, p.pearl, x, y, 4.6);
      circle(ctx, '#ffffff', x - 1.4, y - 1.6, 1.4);
    }
  });
  fillEll(ctx, p.lip, 49, 9, 7, 4);
  ctx.save();
  ctx.translate(10, 8);
  ctx.rotate(0.5 + Math.sin(a.fin * 1.2) * 0.25); growFin(ctx);
  fillEll(ctx, p.fin, -9, 0, 12, 6);
  ctx.restore();
  eye(ctx, 30, -10, 8.5, a.blink, a.sad, p.body);
}

function leafyDrifter(ctx, p, a) {
  ctx.save();
  ctx.rotate(Math.sin(a.t * 0.8 + (a.phase || 0) * 0.05) * 0.06);
  ctx.scale(1.25, 1.15);
  const spine = [[8, -36], [3, -24], [-4, -10], [-6, 6], [-2, 20], [6, 31], [10, 41], [6, 49], [-1, 50], [-4, 45]];
  const widths = [11, 12.5, 13.5, 13.5, 11.5, 9, 6, 4, 3, 2];

  // leafy fronds on the back (behind the body)
  const leaf = (x, y, ang, len, color) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.sin(a.t * 1.6 + x + y) * 0.15); growFin(ctx);
    fillEll(ctx, color, -len / 2, 0, len / 2, len * 0.22);
    ctx.restore();
  };
  leaf(-8, -28, -2.5, 34, p.leaf);
  leaf(-10, -14, -2.85, 38, p.leaf2);
  leaf(-10, 2, 2.95, 36, p.leaf);
  leaf(-8, 16, 2.6, 32, p.leaf2);
  leaf(-2, 30, 2.3, 26, p.leaf);
  leaf(4, 40, 2.0, 20, p.leaf2);
  leaf(4, -50, -1.8, 26, p.leaf2);
  leaf(-2, -48, -2.3, 24, p.leaf);
  leaf(2, 14, 0.4, 22, p.leaf2);
  leaf(6, -6, 0.2, 20, p.leaf);

  // body tube
  const tube = () => {
    ctx.beginPath();
    for (let i = 0; i < spine.length; i++) ctx.lineTo(spine[i][0] + widths[i], spine[i][1]);
    for (let i = spine.length - 1; i >= 0; i--) ctx.lineTo(spine[i][0] - widths[i] * 0.6, spine[i][1]);
    ctx.closePath();
  };
  tube();
  ctx.fillStyle = p.body;
  ctx.fill();
  clipped(ctx, tube, () => {});
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    const [x, y] = spine[i];
    ctx.beginPath();
    ctx.moveTo(x - widths[i] * 0.5, y);
    ctx.lineTo(x + widths[i] * 0.9, y + 2);
    ctx.stroke();
  }
  // head + snout
  ctx.fillStyle = p.body;
  fillEll(ctx, p.body, 10, -42, 13, 10.5, -0.25);
  ctx.beginPath();
  ctx.moveTo(18, -48);
  ctx.lineTo(36, -45);
  ctx.quadraticCurveTo(39, -42, 36, -39);
  ctx.lineTo(18, -38);
  ctx.closePath();
  ctx.fill();
  // fluttering little back fin
  ctx.save();
  ctx.translate(-10, 2);
  ctx.rotate(Math.sin(a.fin * 4) * 0.35); growFin(ctx);
  fillEll(ctx, p.fin, -6, 0, 7, 3.5);
  ctx.restore();
  eye(ctx, 13, -44, 6, a.blink, a.sad, p.body);
  ctx.restore();
}

function starlightRay(ctx, p, a) {
  const flap = Math.sin((a.phase || 0) * 0.6) * 0.5;
  // long whip tail
  ctx.strokeStyle = p.tail;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-56, Math.sin(a.t * 2) * 6, -84, Math.sin(a.t * 2 + 1) * 10);
  ctx.stroke();
  // wings (top/bottom from the viewer's side): flap by scaling vertically
  const wing = (dir) => {
    ctx.save();
    ctx.scale(1, 1 + flap * dir * 0.35);
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.bezierCurveTo(22, -16 * dir, 4, -46 * dir, -8, -48 * dir);
    ctx.bezierCurveTo(-14, -30 * dir, -26, -10 * dir, -34, 0);
    ctx.closePath();
    ctx.restore();
  };
  const body = () => { wing(1); };
  ctx.fillStyle = p.wingUnder;
  wing(-1);
  ctx.fill();
  ctx.fillStyle = p.body;
  body();
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  shadeHere(ctx);
  fillEll(ctx, p.top, -2, -26, 36, 14);
  // constellation dots that twinkle
  const stars = [[-4, -30], [6, -18], [-14, -16], [12, -8], [-20, -6], [-6, -40], [2, -8]];
  stars.forEach(([x, y], i) => {
    const tw = 0.5 + 0.5 * Math.sin(a.t * 3 + i * 1.7);
    circle(ctx, `rgba(255,248,200,${0.45 + 0.55 * tw})`, x, y, 1.6 + tw * 1.3);
  });
  ctx.strokeStyle = 'rgba(255,248,200,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -40); ctx.lineTo(-4, -30); ctx.lineTo(6, -18); ctx.lineTo(12, -8);
  ctx.moveTo(-4, -30); ctx.lineTo(-14, -16); ctx.lineTo(-20, -6);
  ctx.stroke();
  ctx.restore();
  // head bump with eyes
  fillEll(ctx, p.body, 24, 2, 14, 9);
  eye(ctx, 26, -2, 6, a.blink, a.sad, p.body);
  smile(ctx, 33, 6, 5, p.mouth);
}

function crystalFinling(ctx, p, a) {
  const shimmer = 0.5 + 0.5 * Math.sin(a.t * 2.5);
  ctx.save();
  // inner glow
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  g.addColorStop(0, `rgba(200,250,255,${0.5 + 0.3 * shimmer})`);
  g.addColorStop(1, 'rgba(200,250,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(-32, 0);
  ctx.rotate(a.tail); growTail(ctx);
  ctx.fillStyle = p.fin;
  ctx.strokeStyle = p.edge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-10, -18, -26, -20);
  ctx.quadraticCurveTo(-18, 0, -26, 20);
  ctx.quadraticCurveTo(-10, 18, 4, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = p.fin;
  ctx.strokeStyle = p.edge;
  ctx.lineWidth = 1.5;
  standing(ctx, -17, () => {
  ctx.beginPath();
  ctx.moveTo(10, -18);
  ctx.quadraticCurveTo(-6, -40 + Math.sin(a.fin) * 2, -22, -30);
  ctx.quadraticCurveTo(-16, -20, -14, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  });

  const body = () => ell(ctx, 0, 0, 36, 20);
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  ctx.strokeStyle = p.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  clipped(ctx, body, () => {
    // visible little skeleton
    ctx.strokeStyle = p.bone;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(26, -2); ctx.lineTo(-34, 0);
    for (let x = -24; x <= 16; x += 8) { ctx.moveTo(x, -12); ctx.lineTo(x + 3, 0); ctx.lineTo(x, 12); }
    ctx.stroke();
    // diagonal glass shine
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.3 * shimmer})`;
    const sx = ((a.t * 30) % 110) - 55;
    ctx.beginPath();
    ctx.moveTo(sx - 4, -22); ctx.lineTo(sx + 8, -22); ctx.lineTo(sx - 8, 22); ctx.lineTo(sx - 20, 22);
    ctx.fill();
    if (p.prism) {
      ctx.globalAlpha *= 0.45;
      ctx.fillStyle = rainbow(ctx, a.t, -36, 36);
      ctx.fillRect(-40, -24, 80, 48);
      ctx.globalAlpha /= 0.45;
    }
    circle(ctx, p.heart, 2, 4, 4 + shimmer);
  });
  eye(ctx, 20, -5, 8, a.blink, a.sad, p.body);
  ctx.restore();
}

export const FISH_ART2 = {
  ribbonEel, moonDisc, lanternTetra, fanfinBetta, spottedBoxfish, zebraGlider, pearlbackGrouper, leafyDrifter,
  starlightRay, crystalFinling,
};

export const FISH_BOUNDS2 = {
  ribbonEel:        { rx: 74, ry: 22 },
  moonDisc:         { rx: 50, ry: 50 },
  lanternTetra:     { rx: 40, ry: 18 },
  fanfinBetta:      { rx: 62, ry: 40 },
  spottedBoxfish:   { rx: 46, ry: 30 },
  zebraGlider:      { rx: 54, ry: 34 },
  pearlbackGrouper: { rx: 58, ry: 34 },
  leafyDrifter:     { rx: 34, ry: 54 },
  starlightRay:     { rx: 60, ry: 46 },
  crystalFinling:   { rx: 50, ry: 30 },
};
