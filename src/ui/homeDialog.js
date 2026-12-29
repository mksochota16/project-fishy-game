/** Asks before a fish joins a tank where something would go wrong. */
import { choiceDialog } from './dialogs.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { joinRisks, betterTank, friendNames } from '../sim/company.js';
import { activeIndex, TANK_PRICE } from '../sim/tanks.js';

/**
 * Where should `who` go? Resolves with a tank index, 'new' for a new tank, or
 * null to cancel. Asks nothing and returns `i` when tank `i` is fine.
 * `cost`: coins that will be spent on the fish itself.
 */
export async function askHome(game, who, i, cost = 0) {
  const st = game.state, risks = joinRisks(st, who, i), sp = SPECIES_BY_ID[who.speciesId];
  if (!risks.length) return i;
  const body = document.createElement('div');
  const p = (text, cls) => { const el = document.createElement('p'); el.textContent = text; el.className = cls; body.appendChild(el); };
  risks.forEach((r) => p(r, 'note note-warn'));
  if (sp.friends) p(`Gets along with its own kind, ${friendNames(sp).join(', ')}.`, 'note');
  const choices = [], other = betterTank(st, who, i);
  if (other >= 0) choices.push({ label: `Put it in ${st.tanks[other].name}`, value: other, tone: 'primary' });
  if (st.player.coins >= cost + TANK_PRICE.coins) choices.push({ label: `Buy a new tank for it (${TANK_PRICE.coins.toLocaleString('en')} coins)`, value: 'new', tone: other >= 0 ? 'ghost' : 'primary' });
  choices.push({ label: i === activeIndex(st) ? 'Put it here anyway' : `Put it in ${st.tanks[i].name} anyway`, value: i, tone: 'danger' }, { label: 'Cancel', value: null });
  return choiceDialog({ title: `Is this a good home for ${who.name || `the ${sp.name}`}?`, body, choices });
}

/** Buy a fish, after asking where it should live when that matters. */
export async function buyWithCare(game, speciesId, sex) {
  const st = game.state, here = activeIndex(st), cost = SPECIES_BY_ID[speciesId].price.coins || 0;
  const to = await askHome(game, { speciesId, growth: 0 }, here, cost);
  if (to === null || game.state !== st) return null;
  let i = to;
  if (to === 'new') {
    if (game.cannotBuy(SPECIES_BY_ID[speciesId]) || !game.tank.buyTank()) return null;
    i = st.tanks.length - 1;
  }
  const f = game.buyFish(speciesId, sex);
  if (f && i !== here) game.moveFish(f, i);
  return f;
}

/** Move a fish to tank `i`, after asking when that is risky. */
export async function moveWithCare(game, f, i) {
  const st = game.state;
  const to = await askHome(game, f, i);
  if (to === null || game.state !== st || !game.fishById(f.id)) return false;
  if (to === 'new' && !game.tank.buyTank()) return false;
  game.moveFish(f, to === 'new' ? st.tanks.length - 1 : to);
  return true;
}
