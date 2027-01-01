/**
 * Feeding tricks: with the food tool, hold your finger still above a fish
 * and it leaps up to snap the food from your fingers. Leaps in quick
 * succession build a combo that pays a few coins (10 combos a day).
 */
import { rand } from '../core/rng.js';
import { feed } from './fish.js';
import { addFun } from './happiness.js';
import { dayKey } from './daily.js';

export const HOLD_MS = 600;           // hold still this long for a leap
export const LEAP_GAP_MS = 900;       // between leaps while holding
export const CHAIN_MS = 4000;         // leaps closer than this build a combo
export const COMBO_PAY = { 3: 4, 5: 8, 8: 13 };
export const COMBOS_PER_DAY = 10;

/** The fish that would leap for food held at (x, y), or null. */
export function leapCandidate(fish, x, y) {
  let best = null, bd = Infinity;
  for (const f of fish) {
    const m = f.m;
    if (!m || m.trick || m.goalBy === 'court' || m.goalBy === 'trip' || f.health < 40) continue;
    const dx = Math.abs(m.x - x), dy = m.y - y;
    if (dx > 170 || dy < 40 || dy > 460) continue;
    const d = dx * 1.5 + dy;
    if (d < bd) { best = f; bd = d; }
  }
  return best;
}

export class FeedTricks {
  constructor(game) {
    this.game = game;
    this.chain = 0;
    this.lastLeap = 0;
    game.feedTricks = this;
    game.systems.push(this);
    game.events.on('tool:changed', (tool) => {
      const flags = game.state?.flags;
      if (tool === 'feed' && flags && flags.feedHint && !flags.leapTip) {
        flags.leapTip = true;
        setTimeout(() => game.toasts.show('Trick: hold your finger still just above a fish and it will leap up for the food!', { icon: 'food' }), 2500);
      }
    });
  }

  update() {
    const game = this.game, h = game.feedHold;
    if (!h || game.tool !== 'feed' || !game.state) return;
    const now = performance.now();
    if (now - h.at < HOLD_MS || now - (h.lastLeap || 0) < LEAP_GAP_MS) return;
    const f = leapCandidate(game.state.fish, h.x, h.y);
    if (!f) return;
    h.lastLeap = now;
    this.leap(f, h, now);
  }

  leap(f, h, now) {
    const game = this.game, st = game.state, m = f.m;
    m.facing = h.x >= m.x ? 1 : -1;
    m.trick = { id: 'leap', t: 0, dur: 0.95, y0: m.y, h: Math.max(30, m.y - h.y - 10) };
    if (f.hunger > 5) feed(f, 6);
    addFun(f, 3, game.events);
    for (let i = 0; i < 5; i++) game.particles.spawnBubble(h.x + rand(-20, 20), h.y + rand(-10, 10), rand(2, 5), i * 0.05);
    st.stats.leaps = (st.stats.leaps || 0) + 1;
    game.events.emit('fish:leap', f);
    this.chain = now - this.lastLeap < CHAIN_MS ? this.chain + 1 : 1;
    this.lastLeap = now;
    const pay = COMBO_PAY[this.chain];
    if (!pay) return;
    const today = dayKey();
    if (st.flags.leapDay !== today) { st.flags.leapDay = today; st.flags.leapCombos = 0; }
    game.events.emit('leap:combo', this.chain);
    if (st.flags.leapCombos >= COMBOS_PER_DAY) { game.toasts.show(`Combo ×${this.chain}!`, { icon: 'star', kind: 'quiet' }); return; }
    st.flags.leapCombos++;
    st.player.coins += pay;
    st.stats.earned += pay;
    game.toasts.show(`Leap combo ×${this.chain}! +${pay} coins`, { icon: 'coin', tone: 'good', kind: 'quiet' });
  }
}
