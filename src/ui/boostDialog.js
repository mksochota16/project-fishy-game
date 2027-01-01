/**
 * "Boost" on the fish panel: give this fish a stat food or Love krill from the bag.
 */
import { PREMIUM_BY_ID, STAT_FOODS, STAT_BOOST, BOOST_MIN, BOOST_GIFT } from '../data/upgrades.js';
import { boostOf, loveLeft, takesKrill, STAT_NAMES } from '../data/stats.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { choiceDialog, confirmDialog } from './dialogs.js';

const min = (ms) => `${Math.ceil(ms / 60000)} min`, minutes = (b) => min(b.left);

/** Resolves true when the fish ate something. */
export async function openBoost(game, f) {
  const st = game.state, running = boostOf(f), owned = STAT_FOODS.filter((x) => st.foods[x.id] > 0);
  const give = owned.filter((x) => x !== running?.food), breeds = !SPECIES_BY_ID[f.speciesId].noBreed;
  const krill = st.foods.krill || 0, love = loveLeft(f), giveKrill = krill > 0 && takesKrill(f), onlyKrill = krill > 0 && !owned.length;
  const body = document.createElement('div');
  const p = (text) => { const el = document.createElement('p'); el.textContent = text; body.appendChild(el); };
  if (running) p(`${STAT_NAMES[running.stat]} +${STAT_BOOST} is running for another ${minutes(running)}.${give.length ? ' Another food replaces it.' : ''}`);
  if ((!running && !onlyKrill) || give.length) p(`${f.name} gets +${STAT_BOOST} in one stat for ${BOOST_MIN} minutes.`);
  if (breeds && (running || !onlyKrill)) p(`Babies from eggs laid in that time are born with +${BOOST_GIFT / 2} in it. If both parents ate the same food: +${BOOST_GIFT}.`);
  if (love) p(`Love krill is working for another ${min(love)}.`);
  else if (giveKrill) p(`Love krill: for ${PREMIUM_BY_ID.krill.effectMin} minutes, rare and stronger babies are more likely. Best if both parents eat it.${onlyKrill ? '' : ' It works together with a boost.'}`);
  else if (krill && breeds) p(`${f.name} is too young for love krill.`);
  if (!owned.length && !krill) p('You have no special foods. They are in the Shop under Food.');
  const v = await choiceDialog({
    title: `Boost ${f.name}`, body,
    choices: [
      { label: 'Cancel', value: null },
      { label: 'Shop', value: 'shop', tone: give.length || giveKrill ? 'ghost' : 'primary' },
      ...give.map((x) => ({ label: `${STAT_NAMES[x.stat]} (${st.foods[x.id]})`, value: x.id, tone: 'primary' })),
      ...(giveKrill ? [{ label: `Love krill (${krill})`, value: 'krill', tone: 'primary' }] : []),
    ],
  });
  if (v === 'shop') { game.shop.open('food'); return false; }
  if (!v || !game.fishById(f.id)) return false;
  if (v === 'krill') return !!game.tank.giveKrill(f);
  const now = boostOf(f), food = STAT_FOODS.find((x) => x.id === v);
  if (now && now.food !== food && !await confirmDialog({
    title: 'Replace the boost?',
    body: `${f.name} loses ${STAT_NAMES[now.stat]} +${STAT_BOOST} (${minutes(now)} left) and gets ${STAT_NAMES[food.stat]} +${STAT_BOOST}.`,
    confirm: 'Replace',
  })) return false;
  if (!game.fishById(f.id)) return false;
  return !!game.tank.giveStatFood(f, v);
}
