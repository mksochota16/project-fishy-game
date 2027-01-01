/** Bella's souvenirs and her parcel, drawn around 0,0 in a box of about 40 × 40. */
const TAU = Math.PI * 2;
const dot = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); g.fill(); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); };
const arc = (g, c, w, x, y, r, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const star = (g, c, x, y, r) => poly(g, c, ...Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.48 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }).flat());

const ART = {
  ball(g) { dot(g, '#d4ea4a', 0, 0, 15); arc(g, '#fff', 2.4, -17, 0, 13, -0.85, 0.85); arc(g, '#fff', 2.4, 17, 0, 13, Math.PI - 0.85, Math.PI + 0.85); },
  cap(g) { dot(g, '#fff', 0, -5, 16, 9); box(g, '#2f5fa8', -13, -1, 26, 7); dot(g, '#1f3f73', 0, 7, 13, 3.5); dot(g, '#ffd23f', 0, 2, 3); },
  bone(g) { line(g, '#e3cda0', 7, -9, 6, 9, -6); for (const [x, y] of [[-13, 4], [-9, 11], [13, -4], [9, -11]]) dot(g, '#e3cda0', x, y, 5); line(g, '#b99d68', 1.5, -4, 4, 2, 0); },
  moon(g) { box(g, '#fff', -17, -12, 34, 24); box(g, '#27375f', -15, -10, 30, 20); dot(g, '#f6e9b4', 0, 9, 14, 8); box(g, '#27375f', -15, 10, 30, 0.1); dot(g, '#ddcb8a', -4, 6, 2.2, 1.4); dot(g, '#ddcb8a', 5, 7, 1.6, 1); dot(g, '#4fb3e8', 8, -4, 3.4); for (const [x, y] of [[-10, -6], [-3, -3], [1, -8]]) dot(g, '#fff', x, y, 0.9); box(g, '#fff', -17, 10, 34, 8); },
  bottle(g) { g.save(); g.rotate(0.5); box(g, '#8fd6c4', -7, -6, 14, 21); dot(g, '#8fd6c4', 0, -6, 7, 5); box(g, '#8fd6c4', -3, -15, 6, 8); box(g, '#b57a45', -3.4, -19, 6.8, 5); box(g, '#fff6dd', -4, -2, 8, 13); line(g, '#b89a62', 1, -2, 2, 2, 2); line(g, '#b89a62', 1, -2, 5, 2, 5); g.restore(); },
  medal(g) { poly(g, '#e2513f', -9, -18, -2, -18, 3, -3, -4, -1); poly(g, '#4f8fe0', 9, -18, 2, -18, -3, -3, 4, -1); dot(g, '#e0a312', 0, 7, 11); dot(g, '#ffd23f', 0, 7, 9); star(g, '#fff6c8', 0, 7, 6); },
  kite(g) { poly(g, '#ff7a59', 0, -18, 12, -4, 0, 10, -12, -4); poly(g, '#ffd23f', 0, -18, 12, -4, 0, -4); poly(g, '#4fb3e8', -12, -4, 0, -4, 0, 10); line(g, '#8a6a4a', 1.4, 0, 10, 4, 14, -2, 17, 3, 20); dot(g, '#e8557f', 3, 14, 2); dot(g, '#62c96b', -1, 17, 2); },
  globe(g) { dot(g, '#bfe9f7', 0, -3, 14); dot(g, '#fff', 0, 6, 11, 4); poly(g, '#4d9a5a', 0, -12, 6, 5, -6, 5); for (const [x, y] of [[-8, -4], [7, -8], [9, 0], [-5, -10], [-9, 2]]) dot(g, '#fff', x, y, 1.3); poly(g, '#a2643c', -11, 9, 11, 9, 14, 17, -14, 17); },
  duck(g) { dot(g, '#ffd23f', -1, 7, 15, 9); poly(g, '#ffd23f', -14, 6, -18, -3, -6, 2); dot(g, '#ffd23f', 6, -6, 8.5); poly(g, '#ff8a3c', 13, -7, 20, -4, 13, -2); dot(g, '#26323b', 8, -8, 1.7); dot(g, '#f2b70a', -3, 7, 7, 4); },
  shades(g) { line(g, '#26323b', 3, -16, -5, 16, -5); dot(g, '#26323b', -8.5, 0, 8, 7); dot(g, '#26323b', 8.5, 0, 8, 7); line(g, '#7fc4e8', 2, -12, 1, -8, -3); line(g, '#7fc4e8', 2, 5, 1, 9, -3); },
  teapot(g) { arc(g, '#3f8f8a', 3.5, -13, 3, 6, 1.4, 4.8); poly(g, '#3f8f8a', 9, 6, 20, -7, 16, -8, 9, -1); dot(g, '#4fb0a9', 0, 4, 13, 11); dot(g, '#3f8f8a', 0, -6, 8, 2.6); dot(g, '#ffd23f', 0, -10, 2.6); dot(g, '#fff', 0, 5, 3.4); dot(g, '#ffd23f', 0, 5, 1.5); },
  star(g) { dot(g, 'rgba(255,240,160,0.4)', 0, 0, 19); star(g, '#ffc928', 0, 0, 16); star(g, '#fff0a8', 0, 0, 8); },
};
export const SOUVENIR_ART_IDS = Object.keys(ART);

export function drawSouvenir(g, id, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k); ART[id]?.(g); g.restore();
}

export function drawParcel(g, x, y, k = 1, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k);
  box(g, '#c98d54', -15, -9, 30, 22); box(g, '#dda66c', -15, -9, 30, 6);
  box(g, '#e8557f', -3, -9, 6, 22); dot(g, '#e8557f', -5, -12, 6, 4); dot(g, '#e8557f', 5, -12, 6, 4); dot(g, '#c93c68', 0, -11, 2.6);
  g.restore();
}

/** One souvenir in a canvas of its own. */
export function drawSouvenirIcon(canvas, id) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  drawSouvenir(g, id, canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) / 44);
}
