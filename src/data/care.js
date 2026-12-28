/**
 * Care & training: repeatable things to spend coins on once the tank is
 * built up. Lessons and treats also raise contest scores (tricks and
 * friendship), so surplus coins feed back into play.
 */
import { canLearn, learnNext } from '../sim/tricks.js';
import { addFriendship, addFun } from '../sim/happiness.js';
import { friendLevel } from './traits.js';

export const LESSON = { level: 16, base: 300, step: 250 };      // trick lesson: base + step × tricks known
export const TREAT = { level: 12, base: 150, step: 90, points: 150 }; // friendship treat: base + step × treats given
export const SPA = { level: 10, perFish: 40, min: 200, cooldownMs: 15 * 60e3 };

export const lessonPrice = (f) => LESSON.base + LESSON.step * (f.tricks?.length || 0);
export const treatPrice = (f) => TREAT.base + TREAT.step * (f.treats || 0);
export const spaPrice = (state) => Math.max(SPA.min, SPA.perFish * state.fish.length);

export function lessonBlocked(state, f) {
  if (state.player.level < LESSON.level) return `Lessons from level ${LESSON.level}`;
  if (friendLevel(f.friendship || 0) < 3) return 'Needs friendship 3';
  if (!canLearn(f)) return 'No free trick slot: build more friendship';
  if (state.player.coins < lessonPrice(f)) return 'Not enough coins';
  return null;
}

export function treatBlocked(state, f) {
  if (state.player.level < TREAT.level) return `Treats from level ${TREAT.level}`;
  if (friendLevel(f.friendship || 0) >= 5) return 'Already a best friend';
  if (state.player.coins < treatPrice(f)) return 'Not enough coins';
  return null;
}

export function spaBlocked(state, now = Date.now()) {
  if (state.player.level < SPA.level) return `Spa days from level ${SPA.level}`;
  const left = (state.spaAt || 0) + SPA.cooldownMs - now;
  if (left > 0) return `Next spa day in ${Math.ceil(left / 60000)} min`;
  if (!state.fish.length) return 'No fish to pamper';
  if (state.player.coins < spaPrice(state)) return 'Not enough coins';
  return null;
}

/** Each returns true when it went through. */
export function giveLesson(game, f) {
  const st = game.state;
  if (lessonBlocked(st, f)) return false;
  st.player.coins -= lessonPrice(f);
  const t = learnNext(f);
  st.stats.tricks = (st.stats.tricks || 0) + 1;
  game.events.emit('trick:learned', f, t);
  game.events.emit('care:used', 'lesson');
  game.events.emit('save:request');
  return true;
}

export function giveTreat(game, f) {
  const st = game.state;
  if (treatBlocked(st, f)) return false;
  st.player.coins -= treatPrice(f);
  f.treats = (f.treats || 0) + 1;
  addFriendship(f, TREAT.points, game.events);
  addFun(f, 15, game.events);
  game.events.emit('care:used', 'treat');
  game.events.emit('save:request');
  return true;
}

export function spaDay(game) {
  const st = game.state;
  if (spaBlocked(st)) return false;
  st.player.coins -= spaPrice(st);
  st.spaAt = Date.now();
  for (const f of st.fish) addFun(f, 100, game.events);
  game.events.emit('care:used', 'spa');
  game.events.emit('save:request');
  return true;
}
