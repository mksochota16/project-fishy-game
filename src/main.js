/**
 * Fishy Lagoon — entry point.
 * Milestone 1: the living tank (scenery, ambient animation, natural swimming).
 */
import { Clock } from './core/clock.js';
import { rand, pick } from './core/rng.js';
import { Renderer } from './render/renderer.js';
import { Particles } from './render/particles.js';
import { SAND_Y } from './render/background.js';
import { SPECIES, SPECIES_BY_ID } from './data/species.js';
import { hasArt } from './render/fishArt.js';
import { createMotion, updateMotion, separate } from './sim/behaviour.js';

const canvas = document.getElementById('tank');
const renderer = new Renderer(canvas);
const clock = new Clock();
const particles = new Particles();

// Showcase scene for milestone 1 (the real new-game start comes with saving).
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

const scene = {
  particles,
  decorSorted: [...decor].sort((a, b) => a.d - b.d),
  fish: [],
};

function makeFish(speciesId, growth) {
  const species = SPECIES_BY_ID[speciesId];
  const size = species.adultSize * (0.35 + 0.65 * growth);
  return { species, growth, variant: 'base', m: createMotion(renderer.worldW, size) };
}

const drawable = SPECIES.filter((s) => hasArt(s) && !s.breedingOnly).map((s) => s.id);
for (let i = 0; i < 9; i++) {
  scene.fish.push(makeFish(drawable[i % drawable.length], i < 3 ? rand(0.1, 0.4) : rand(0.55, 1)));
}

function setupParticles() {
  const sources = [0.17, 0.44, 0.59, 0.89, 0.06, 0.96].map((x) => ({ x: x * renderer.worldW + rand(-20, 20), y: SAND_Y - 30 }));
  particles.setup(renderer.worldW, sources, renderer.scale);
}
setupParticles();

window.addEventListener('resize', () => {
  const oldW = renderer.worldW;
  renderer.resize();
  for (const f of scene.fish) {
    f.m.x *= renderer.worldW / oldW;
    f.m.tx *= renderer.worldW / oldW;
  }
  setupParticles();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) clock.pause(); else clock.resume();
});

// optional FPS readout: add ?debug to the URL
const debug = new URLSearchParams(location.search).has('debug');
let fpsEl = null, fpsAcc = 0, fpsN = 0;
if (debug) {
  fpsEl = document.createElement('div');
  fpsEl.style.cssText = 'position:fixed;left:8px;bottom:8px;font:12px monospace;color:#fff;background:rgba(0,0,0,.3);padding:2px 6px;border-radius:6px;z-index:50';
  document.body.appendChild(fpsEl);
}

function frame(now) {
  const dt = clock.tick(now);
  const t = clock.play;

  for (const f of scene.fish) updateMotion(f.m, f.species, dt, { worldW: renderer.worldW, t, energy: 1, override: null });
  separate(scene.fish, dt);
  particles.update(dt, t);

  renderer.render(scene, t);

  if (fpsEl && dt > 0) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps`; fpsAcc = 0; fpsN = 0; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// expose for console tinkering during development
window.__lagoon = { scene, renderer, clock, pick };
