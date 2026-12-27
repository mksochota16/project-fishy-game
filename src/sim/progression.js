/**
 * Player XP and levels. Emits 'player:xp' and 'level:up'.
 */
import { MAX_LEVEL, xpToNext, levelPearls } from '../data/economy.js';
import { SPECIES } from '../data/species.js';

/** Content unlocked exactly at `level` (filled out further as features land). */
export function unlocksAt(level) {
  return {
    species: SPECIES.filter((s) => !s.breedingOnly && s.unlockLevel === level),
  };
}

export function addXp(state, amount, events) {
  if (!amount || amount <= 0) return;
  const p = state.player;
  if (p.level >= MAX_LEVEL) { p.xp = 0; return; }
  p.xp += amount;
  events?.emit('player:xp', amount);
  while (p.level < MAX_LEVEL && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    const pearls = levelPearls(p.level);
    p.pearls += pearls;
    events?.emit('level:up', p.level, { pearls, ...unlocksAt(p.level) });
  }
  if (p.level >= MAX_LEVEL) p.xp = 0;
}

export function levelProgress(state) {
  const p = state.player;
  if (p.level >= MAX_LEVEL) return 1;
  return Math.min(1, p.xp / xpToNext(p.level));
}
