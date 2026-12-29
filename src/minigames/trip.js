/** What every trip does at the end: count it, tell the quests, and give the decoration for a first perfect visit. */
import { DECOR_BY_TYPE } from '../data/decor.js';
import { ICONS } from '../ui/icons.js';

export const TRIP_PRIZES = { wreck: 'anchor', coral: 'seaFan', kelp: 'mossBall', grotto: 'crystals' };

export function finishTrip(g, found) {
  const st = g.state, id = g.constructor.id, type = TRIP_PRIZES[id];
  st.stats.trips = (st.stats.trips || 0) + 1;
  st.flags.visitPrize ||= {};
  if (g.stars() === 3 && !g.tooEasy && !st.flags.visitPrize[id]) {
    st.flags.visitPrize[id] = true;
    st.decorStore[type] = (st.decorStore[type] || 0) + 1;
    g.prize = type;
  }
  g.emit('trip:done', id, found);
}
export function prizeLine(g) {
  const id = g.constructor.id;
  if (g.prize) return [`${ICONS.star} First perfect visit! You won: ${DECOR_BY_TYPE[g.prize].name} (Decorate → Stored)`];
  return g.state.flags.visitPrize?.[id] ? [] : [`Prize for three stars${g.constructor.prizeFrom || ''}: ${DECOR_BY_TYPE[TRIP_PRIZES[id]].name}`];
}
/** Break text into lines that fit. */
export function wrapText(ctx, text, width) {
  const out = []; let row = '';
  for (const word of text.split(' ')) { const next = row ? `${row} ${word}` : word; if (ctx.measureText(next).width > width && row) { out.push(row); row = word; } else row = next; }
  if (row) out.push(row);
  return out;
}
