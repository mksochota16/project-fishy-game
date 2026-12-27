/**
 * Player XP and levels. Emits 'player:xp' and 'level:up'.
 */
import { MAX_LEVEL, xpToNext, levelPearls } from '../data/economy.js';
import { SPECIES } from '../data/species.js';
import { DECOR_ITEMS } from '../data/decor.js';
import { PREMIUM_FOODS, THEMES_INFO, CAP_UPGRADES } from '../data/upgrades.js';
import { TANK_PRICES } from './tanks.js';
import { HELPERS } from '../data/helpers.js';

/** Content unlocked exactly at `level` (filled out further as features land). */
export function unlocksAt(level) {
  const other = [
    ...DECOR_ITEMS.filter((d) => d.level === level).map((d) => ({ kind: 'decor', name: d.name })),
    ...PREMIUM_FOODS.filter((f) => f.level === level).map((f) => ({ kind: 'food', name: f.name })),
    ...THEMES_INFO.filter((t) => t.price && t.level === level).map((t) => ({ kind: 'theme', name: `${t.name} theme` })),
  ];
  for (const h of HELPERS) {
    h.tiers.forEach((t, i) => { if (t.level === level) other.push({ kind: 'helper', name: i ? `${h.name} upgrade` : h.name }); });
  }
  TANK_PRICES.forEach((t, i) => { if (t && t.level === level) other.push({ kind: 'upgrade', name: `Tank ${i + 1}` }); });
  for (const u of Object.values(CAP_UPGRADES)) {
    const i = u.prices.findIndex((p) => p.level === level);
    if (i >= 0) other.push({ kind: 'upgrade', name: `${u.name} (${u.steps[i + 1]} ${u.unit})` });
  }
  return {
    species: SPECIES.filter((s) => !s.breedingOnly && s.unlockLevel === level),
    other,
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
