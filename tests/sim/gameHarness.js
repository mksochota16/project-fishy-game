/** Runs a minigame without the rest of the app, driven by its autopilot. */
import { newGameState } from '../../src/save/schema.js';
import { createFish } from '../../src/sim/fish.js';
import { PILOTS } from '../../src/dev/pilots.js';

/** World width: 1948 on an 844 × 390 phone; ?w=1200 is a 4:3 tablet. */
export const W = Number(new URLSearchParams(location.search).get('w')) || 1948;
/** ?side=right plays with the joystick on the right. */
const side = new URLSearchParams(location.search).get('side');
let clock = 0;
export const now = () => clock;

export function start(Cls, species = 'stripe_dart', setup = null) {
  const st = newGameState();
  st.player.level = 30;
  st.fish = [createFish(species, { growth: 1 })];
  st.fish[0].genes = null; // a plain member of its species, so runs can be compared
  setup?.(st);
  const log = {};
  const game = {
    state: st, selectedId: null, renderer: { worldW: W }, toasts: { show() {} },
    events: { emit: (n) => { log[n] = (log[n] || 0) + 1; }, on() {} },
    fishById: (id) => st.fish.find((f) => f.id === id), xp() {},
  };
  const g = new Cls({ game, trainee: st.fish[0] });
  g.log = log;
  if (side && g.joy) { g.joy.setup({ side }, 0.433); g.joy.W = W; }
  g.begin();
  g.update(0, clock);
  return g;
}

/** Advance until `until(g)` is true, the game ends, or `max` seconds pass. */
export function step(g, until = null, max = 200, pilot = PILOTS[g.constructor.id]) {
  const dur = g.constructor.duration;
  for (let s = 0; s < max && !g.finished && !until?.(g); s += 1 / 30) {
    if (dur && g.time >= dur) break;
    clock += 1 / 30; g.time += 1 / 30;
    pilot?.(g);
    g.update(1 / 30, clock);
  }
  return g;
}

/** Play `n` whole runs per species and report averages. */
export function trials(Cls, species, n, extra = () => ({}), setup = null) {
  return species.map((sp) => {
    const sum = {}; const stars = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const g = step(start(Cls, sp, setup), null, 400);
      g.finish();
      stars[g.stars()]++;
      const row = { score: g.score, secs: g.time, coins: g.coinBonus(), ...extra(g) };
      for (const k of Object.keys(row)) sum[k] = (sum[k] || 0) + row[k] / n;
    }
    return `${sp}: ${Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}, stars 0-3: ${stars.join('/')}`;
  });
}
