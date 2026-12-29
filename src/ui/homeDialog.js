/** Asks before a fish joins a tank where something would go wrong. */
import { alertDialog, choiceDialog } from './dialogs.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { joinRisks, wrongHome, nameList, betterTank, friendNames, envNeeds, refit } from '../sim/company.js';
import { ENV_LEVEL, envFor, envWords, envMissing } from '../data/environment.js';
import { activeIndex, activeName, nextTankOffer } from '../sim/tanks.js';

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
  const fit = refit(st, who, i), want = envNeeds(sp), tank = nextTankOffer(st).coins, whole = tank + envFor(want).price;
  if (fit && st.player.coins >= cost + fit.price) choices.push({ label: `Give ${i === activeIndex(st) ? 'this tank' : st.tanks[i].name} ${envWords(envMissing(want, i === activeIndex(st) ? st.env : st.tanks[i].env))}${fit.price ? ` (${money(fit.price)})` : ''}`, value: 'refit', tone: other >= 0 ? 'ghost' : 'primary' });
  if (st.player.coins >= cost + whole) choices.push({ label: `${whole > tank ? 'Buy a new tank with the right equipment' : 'Buy a new tank for it'} (${money(whole)})`, value: 'new', tone: other >= 0 || fit ? 'ghost' : 'primary' });
  choices.push({ label: i === activeIndex(st) ? 'Put it here anyway' : `Put it in ${st.tanks[i].name} anyway`, value: i, tone: 'danger' }, { label: 'Cancel', value: null });
  return choiceDialog({ title: `Is this a good home for ${who.name || `the ${sp.name}`}?`, body, choices });
}

/** Do what was chosen in askHome. Returns the tank index, or -1 when it can't be paid. */
function settle(game, who, i, to) {
  const st = game.state, want = envNeeds(SPECIES_BY_ID[who.speciesId]);
  if (to === 'refit') { const plan = refit(st, who, i); return plan && game.tank.applyEnv(plan, i) ? i : -1; }
  if (to !== 'new') return to;
  const plan = envFor(want);
  if (game.tank.cannotAfford({ coins: nextTankOffer(st).coins + plan.price }) || !game.tank.buyTank()) return -1;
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

/** Fish that only just got strict needs (v33) and live in the wrong tank: ["Kiki (Zebra Glider) in Tank 1: needs a strong current"]. */
export function homeNewsLines(st) {
  const groups = new Map();
  st.tanks.forEach((t, i) => {
    const tank = i === activeIndex(st) ? st : t;
    for (const f of tank.fish || []) {
      const why = f.grace > 0 && wrongHome(f, tank);
      if (!why) continue;
      const key = `${i}|${f.speciesId}`;
      if (!groups.has(key)) groups.set(key, { tank: t.name, sp: SPECIES_BY_ID[f.speciesId], why, fish: [] });
      groups.get(key).fish.push(f);
    }
  });
  return [...groups.values()].map((g) => `${nameList(g.fish)} (${g.sp.name}) in ${g.tank}: ${g.why[0].toLowerCase()}${g.why.slice(1)}`);
}

/** Shown once after the update that gave every tank its own helpers. */
export function tellHelpersNews(game) {
  const st = game.state;
  if (!st?.flags.helpersNews) return null;
  delete st.flags.helpersNews;
  game.events.emit('save:request');
  return alertDialog('Helpers have a home', `Every helper now lives in one tank. Yours stay in ${activeName(st)}, with all their upgrades. You can buy helpers for your other tanks in the Shop.`, 'Got it');
}

/** Shown once after the update that made eight older species strict. */
export function tellHomeNews(game) {
  const st = game.state;
  if (!st?.flags.needsNews) return null;
  delete st.flags.needsNews;
  game.events.emit('save:request');
  const lines = homeNewsLines(st);
  if (!lines.length) return null;
  const body = document.createElement('div'), add = (tag, text, to = body) => { const el = document.createElement(tag); el.textContent = text; to.appendChild(el); return el; };
  add('p', 'Some fish can now only live in the right tank:');
  const ul = add('ul', ''); ul.className = 'home-news';
  lines.forEach((l) => add('li', l, ul));
  add('p', st.player.level < ENV_LEVEL ? `Fish that need special water are safe until you reach level ${ENV_LEVEL}, when you can buy the equipment for it.`
    : 'They have 2 hours of play before it harms them. Time only counts while you look at their tank. You can move them, or buy equipment for a tank in the Shop under Tank.');
  return choiceDialog({ title: 'These fish need a new home', body, choices: [{ label: 'Got it', value: true, tone: 'primary' }] });
}
