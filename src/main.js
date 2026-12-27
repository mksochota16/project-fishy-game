/**
 * Fishy Lagoon — entry point.
 * Milestone 2: feeding, hunger & health, fish info panel.
 */
import { Clock } from './core/clock.js';
import { rand } from './core/rng.js';
import { Renderer } from './render/renderer.js';
import { Particles } from './render/particles.js';
import { SAND_Y } from './render/background.js';
import { SPECIES } from './data/species.js';
import { hasArt } from './render/fishArt.js';
import { Game } from './game.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('tank');
const renderer = new Renderer(canvas);
const clock = new Clock();
const particles = new Particles();
// ?speed=60 makes needs and growth run 60× faster (for testing)
const game = new Game({ renderer, particles, timeScale: Math.max(1, Number(params.get('speed')) || 1) });

// Showcase scene (the real new-game start comes with saving in milestone 3).
const decor = [
  { type: 'leafyStalk',   x: 0.03, d: 0.15, seed: 3 },
  { type: 'seaweedOlive', x: 0.10, d: 0.05, seed: 5 },
  { type: 'rock',         x: 0.08, d: 0.75, seed: 11 },
  { type: 'branchCoral',  x: 0.17, d: 0.25, seed: 4 },
  { type: 'brainCoral',   x: 0.14, d: 0.95, seed: 2 },
  { type: 'grassTuft',    x: 0.29, d: 0.30, seed: 8 },
  { type: 'rock',         x: 0.24, d: 0.70, seed: 21 },
  { type: 'lettuceCoral', x: 0.34, d: 0.55, seed: 6 },
  { type: 'seaweedRust',  x: 0.44, d: 0.10, seed: 9 },
  { type: 'sponges',      x: 0.42, d: 0.90, seed: 1 },
  { type: 'rock',         x: 0.51, d: 0.85, seed: 31 },
  { type: 'redTwig',      x: 0.52, d: 0.20, seed: 12 },
  { type: 'anemone',      x: 0.59, d: 0.45, seed: 7 },
  { type: 'redTwig',      x: 0.71, d: 0.15, seed: 19, flip: true },
  { type: 'pebbles',      x: 0.69, d: 0.80, seed: 1 },
  { type: 'rock',         x: 0.735, d: 0.35, seed: 41 },
  { type: 'seaweedGreen', x: 0.81, d: 0.12, seed: 14 },
  { type: 'tubeCoral',    x: 0.89, d: 0.60, seed: 1 },
  { type: 'rock',         x: 0.94, d: 0.40, seed: 51 },
  { type: 'grassTuft',    x: 0.985, d: 0.50, seed: 17 },
];
const decorSorted = [...decor].sort((a, b) => a.d - b.d);

const drawable = SPECIES.filter((s) => hasArt(s) && !s.breedingOnly).map((s) => s.id);
for (let i = 0; i < 8; i++) {
  game.spawn(drawable[i % drawable.length], {
    growth: i < 3 ? rand(0.05, 0.35) : rand(0.5, 1),
    hunger: rand(10, 75),
  });
}
// one neglected fish so the distress visuals can be seen and fixed by feeding
game.spawn('sunny_dotfish', { growth: 0.8, hunger: 100, health: 45 });

function setupParticles() {
  const sources = [0.17, 0.44, 0.59, 0.89, 0.06, 0.96].map((x) => ({ x: x * renderer.worldW + rand(-20, 20), y: SAND_Y - 30 }));
  particles.setup(renderer.worldW, sources, renderer.scale);
}
setupParticles();

window.addEventListener('resize', () => {
  const oldW = renderer.worldW;
  renderer.resize();
  const k = renderer.worldW / oldW;
  for (const f of game.state.fish) { f.m.x *= k; f.m.tx *= k; }
  for (const p of game.food.items) p.x *= k;
  setupParticles();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) clock.pause(); else clock.resume();
});

// optional FPS readout: add ?debug to the URL
let fpsEl = null, fpsAcc = 0, fpsN = 0;
if (params.has('debug')) {
  fpsEl = document.createElement('div');
  fpsEl.style.cssText = 'position:fixed;left:90px;bottom:8px;font:12px monospace;color:#fff;background:rgba(0,0,0,.3);padding:2px 6px;border-radius:6px;z-index:50';
  document.body.appendChild(fpsEl);
}

// ---- development hooks (used for headless screenshots) ----
// ?feedAt=x,y  drop food at world coords   ?sim=N  pre-simulate N seconds
// ?select=i    open the panel for fish i   ?debug  show errors on screen
if (params.has('debug')) {
  window.addEventListener('error', (e) => {
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:8px;top:8px;right:8px;z-index:999;background:#fff;color:#c00;font:12px monospace;padding:8px;white-space:pre-wrap';
    box.textContent = `${e.message}\n${e.filename}:${e.lineno}`;
    document.body.appendChild(box);
  });
}
if (params.has('feedAt')) {
  const [fx, fy] = params.get('feedAt').split(',').map(Number);
  game.dropFood(fx, fy, 6);
  game.dropFood(fx + 60, fy + 20, 6);
}
const preSim = Number(params.get('sim')) || 0;
for (let s = 0; s < preSim; s += 1 / 30) game.update(1 / 30, s);
clock.play = preSim;
if (params.has('select')) {
  const f = game.state.fish[Number(params.get('select'))];
  if (f) game.select(f);
}
if (params.has('tool')) game.setTool(params.get('tool'));

function frame(now) {
  const dt = clock.tick(now);
  const t = clock.play;
  game.update(dt, t);
  renderer.render(game.sceneView(decorSorted), t);

  if (fpsEl && dt > 0) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps`; fpsAcc = 0; fpsN = 0; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// handy for console tinkering during development
window.__lagoon = { game, renderer, clock };
