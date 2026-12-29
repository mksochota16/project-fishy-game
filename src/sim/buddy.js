/**
 * Best buddy: the fish that has played the most minigames (at least
 * BUDDY_MIN) wears a little ribbon and gets +25% friendship from games.
 */
import { TAU } from '../core/util.js';
import { allFish } from './tanks.js';

export const BUDDY_MIN = 10;
export const BUDDY_FRIEND_BONUS = 1.25;

/** The best buddy in `state`, or null. Ties go to the closer friend. */
export function bestBuddy(state) {
  let best = null;
  for (const f of allFish(state)) {
    if ((f.plays || 0) < BUDDY_MIN) continue;
    if (!best || f.plays > best.plays || (f.plays === best.plays && (f.friendship || 0) > (best.friendship || 0))) best = f;
  }
  return best;
}

export class BuddySystem {
  constructor(game) {
    this.game = game;
    game.buddy = this;
    game.drawAboveFish.push((ctx, t) => this.draw(ctx, t));
    game.events.on('minigame:finished', () => this.check());
  }

  id() { return this.game.state ? bestBuddy(this.game.state)?.id || null : null; }

  /** Announce a new best buddy once. */
  check() {
    const st = this.game.state;
    const b = bestBuddy(st);
    if (!b || st.flags.buddyId === b.id) return;
    const first = !st.flags.buddyId;
    st.flags.buddyId = b.id;
    this.game.toasts.show(first ? `${b.name} is your best buddy now! They get a ribbon and extra friendship from games.` : `${b.name} is your new best buddy!`, { icon: 'heart', tone: 'good', ms: 5000 });
    this.game.events.emit('buddy:changed', b);
  }

  draw(ctx, t) {
    const st = this.game.state;
    if (!st || this.game.minigames?.active?.constructor.scene) return;
    const b = bestBuddy(st);
    // a buddy resting in another tank keeps its last position, so check that it is here
    if (!b?.m || !st.fish.includes(b)) return;
    const m = b.m;
    const y = m.y - 46 * m.size - 14 + Math.sin(t * 2) * 2;
    ctx.save();
    ctx.translate(m.x, y);
    // a small rosette ribbon
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(-8, 14); ctx.lineTo(-3, 11); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, 2); ctx.lineTo(8, 14); ctx.lineTo(3, 11); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.fillStyle = i % 2 ? '#ff8fb0' : '#ff5d8f';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 3.6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
