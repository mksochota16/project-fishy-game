/** Asks before a fish joins a tank where something would go wrong. */
import { choiceDialog } from './dialogs.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { joinRisks, betterTank, friendNames, envNeeds, refit } from '../sim/company.js';
import { envFor, envWords, envMissing } from '../data/environment.js';
import { activeIndex, TANK_PRICE } from '../sim/tanks.js';

const money = (n) => `${n.toLocaleString('en')} coins`;

/**
 * Where should `who` go? Resolves with a tank index, 'new' for a new tank (with
 * the equipment it needs), 'refit' to change tank `i` for it, or null to cancel. Asks nothing and returns `i` when tank `i` is fine.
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
  const fit = refit(st, who, i), want = envNeeds(sp), whole = TANK_PRICE.coins + envFor(want).price;
  if (fit && st.player.coins >= cost + fit.price) choices.push({ label: `Give ${i === activeIndex(st) ? 'this tank' : st.tanks[i].name} ${envWords(envMissing(want, i === activeIndex(st) ? st.env : st.tanks[i].env))}${fit.price ? ` (${money(fit.price)})` : ''}`, value: 'refit', tone: other >= 0 ? 'ghost' : 'primary' });
  if (st.player.coins >= cost + whole) choices.push({ label: `${whole > TANK_PRICE.coins ? 'Buy a new tank with the right equipment' : 'Buy a new tank for it'} (${money(whole)})`, value: 'new', tone: other >= 0 || fit ? 'ghost' : 'primary' });
  choices.push({ label: i === activeIndex(st) ? 'Put it here anyway' : `Put it in ${st.tanks[i].name} anyway`, value: i, tone: 'danger' }, { label: 'Cancel', value: null });
  return choiceDialog({ title: `Is this a good home for ${who.name || `the ${sp.name}`}?`, body, choices });
}

/** Do what was chosen in askHome. Returns the tank index, or -1 when it can't be paid. */
function settle(game, who, i, to) {
  const st = game.state, want = envNeeds(SPECIES_BY_ID[who.speciesId]);
  if (to === 'refit') { const plan = refit(st, who, i); return plan && game.tank.applyEnv(plan, i) ? i : -1; }
  if (to !== 'new') return to;
  const plan = envFor(want);
  if (game.tank.cannotAfford({ coins: TANK_PRICE.coins + plan.price }) || !game.tank.buyTank()) return -1;
  const n = st.tanks.length - 1;
  return game.tank.applyEnv(plan, n) ? n : -1;
}

/** Buy a fish, after asking where it should live when that matters. */
export async function buyWithCare(game, speciesId, sex) {
  const st = game.state, here = activeIndex(st), cost = SPECIES_BY_ID[speciesId].price.coins || 0;
  const to = await askHome(game, { speciesId, growth: 0 }, here, cost);
  if (to === null || game.state !== st) return null;
  if (game.cannotBuy(SPECIES_BY_ID[speciesId])) return null;
  const i = settle(game, { speciesId, growth: 0 }, here, to);
  if (i < 0) return null;
  const f = game.buyFish(speciesId, sex);
  if (f && i !== here) game.moveFish(f, i);
  return f;
}

/** Move a fish to tank `i`, after asking when that is risky. */
export async function moveWithCare(game, f, i) {
  const st = game.state;
  const to = await askHome(game, f, i);
  if (to === null || game.state !== st || !game.fishById(f.id)) return false;
  const n = settle(game, f, i, to);
  if (n < 0) return false;
  game.moveFish(f, n);
  return true;
}
