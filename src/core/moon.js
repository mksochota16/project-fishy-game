/**
 * Moon phase from the date alone (no network): days since a known new moon
 * divided by the synodic month. Accurate to well under a day, which is all
 * the game needs.
 */
const SYNODIC = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // 6 Jan 2000, 18:14 UTC

/** 0 = new moon, 0.5 = full moon, back to 1 = new. */
export function moonPhase(date = new Date()) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400e3;
  const p = (days / SYNODIC) % 1;
  return p < 0 ? p + 1 : p;
}

// about ±1.5 days around the exact moment counts
const WINDOW = 1.5 / SYNODIC;
export const isNewMoon = (date = new Date()) => { const p = moonPhase(date); return p < WINDOW || p > 1 - WINDOW; };
export const isFullMoon = (date = new Date()) => Math.abs(moonPhase(date) - 0.5) < WINDOW;

export function moonName(date = new Date()) {
  if (isNewMoon(date)) return 'New moon';
  if (isFullMoon(date)) return 'Full moon';
  const p = moonPhase(date);
  if (p < 0.22) return 'Waxing crescent';
  if (p < 0.28) return 'First quarter';
  if (p < 0.5) return 'Waxing gibbous';
  if (p < 0.72) return 'Waning gibbous';
  if (p < 0.78) return 'Last quarter';
  return 'Waning crescent';
}

/** Days until the next new (target 0) or full (target 0.5) moon. */
export function daysUntil(target, date = new Date()) {
  const p = moonPhase(date);
  let d = target - p;
  if (d < 0) d += 1;
  return d * SYNODIC;
}
