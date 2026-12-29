/**
 * Short vibrations for things you would feel. Phones without support
 * (browsers on iPhones) simply do nothing.
 */
const GAP = 150;             // ms between two buzzes
const BUZZ = { tiny: 12, bump: 28, double: [40, 70, 60], long: 240 };

export const canVibrate = () => typeof navigator.vibrate === 'function';

export function hookUpHaptics(game, vibrate = canVibrate() ? (p) => navigator.vibrate(p) : null, clock = () => performance.now()) {
  let last = -Infinity;
  const buzz = (kind) => () => {
    if (!vibrate || game.state?.settings.vibrate === false) return;
    const now = clock();
    if (now - last < GAP && kind !== 'long') return;
    last = now;
    try { vibrate(BUZZ[kind]); } catch { /* not allowed right now */ }
  };
  const ev = game.events;
  ev.on('minigame:bonk', buzz('bump'));
  ev.on('minigame:miss', buzz('bump'));
  ev.on('fishing:bite', buzz('tiny'));
  ev.on('minigame:record', buzz('double'));
  ev.on('minigame:finished', (id, r) => { if (r?.stars === 3) buzz('double')(); });
  ev.on('fish:died', buzz('long'));
  ev.on('fish:eaten', buzz('long'));
}
