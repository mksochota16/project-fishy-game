/**
 * What the helpers did in a tank while nobody watched it: another tank was on
 * screen, the game was closed or the phone was locked. Worked out in one go
 * when the tank is shown again. Hunger, illness, algae and eggs wait during a
 * break, so helpers only deal with what was there when you left.
 */
import { FEED_FROM } from './helpers.js';
import { catchUpTreasures } from './treasures.js';
import { addFun } from './happiness.js';
import { PET_COOLDOWN } from './wellbeing.js';
import { ailing } from './company.js';
import { SAND_Y } from '../render/background.js';
import { TREASURES } from '../data/economy.js';

export const AWAY_MIN_MS = 60e3;     // shorter breaks: nothing happened
export const AWAY_WORK_MS = 3600e3;  // petting and playing stop after this long
export const BELLA_PETS = 10;        // pets Bella pays for in one break
const FED = 8;                       // hunger after the feeder's work

const lowest = (list, key) => list.reduce((p, q) => (q[key] < p[key] ? q : p));

/** Work out a break of `ms` for the tank on screen. Returns a report for awayLines(). */
export function workAway(game, ms, now = Date.now()) {
  const st = game.state, hs = ms >= AWAY_MIN_MS ? game.helpers : null;
  const out = { treasures: 0, crab: 0, coins: 0, pearls: 0, items: 0, sorted: 0, sortedCoins: 0, pets: 0, bella: 0, played: false, couple: null, cured: 0, cleaned: false, fed: 0 };
  if (!hs) { out.treasures = catchUpTreasures(st, now); return out; }
  const secs = Math.min(ms, AWAY_WORK_MS) / 1000;

  // first those who help fish that were unwell or hungry: only healthy fish drop treasure
  if (hs.tier('nurse')) for (const f of st.fish) if (f.illness && game.hospital?.medicineFor(f) && game.hospital.treat(f, { by: 'nurse' })) out.cured++;
  if (hs.tier('feeder')) for (const f of st.fish) if (f.hunger >= FEED_FROM) { f.hunger = FED; out.fed++; }
  const snails = hs.activeSnails().length;
  if (snails && st.cleanliness < 100) {
    st.cleanliness = Math.min(100, st.cleanliness + hs.tierDef('snail').clean * snails * (ms / 60e3));
    out.cleaned = true;
  }

  crabAway(game, hs, now, out);

  const shrimp = hs.tierDef('shrimp'), bubbler = hs.tierDef('bubbler');
  if (shrimp) for (let k = Math.floor(secs / shrimp.every); k > 0 && st.fish.length; k--) {
    const f = lowest(st.fish, 'fun'), room = shrimp.upTo - f.fun;
    if (room <= 0) break;
    addFun(f, Math.min(8, room), game.events);
    out.played = true;
  }
  if (bubbler) for (let k = Math.floor(secs / bubbler.every); k > 0; k--) for (const f of st.fish) if (f.fun < 85) { addFun(f, bubbler.fun, game.events); out.played = true; }

  const star = hs.tierDef('starfish');
  if (star) {
    const each = Math.floor(secs / PET_COOLDOWN), had = new Map();
    for (let k = Math.floor(secs / star.every); k > 0; k--) {
      const free = st.fish.filter((f) => (had.get(f) || 0) < each);
      if (!free.length) break;
      const f = lowest(free, 'friendship');
      had.set(f, (had.get(f) || 0) + 1);
      game.wellbeing.cuddle(f, 'starfish');
      out.pets++;
      if (f.speciesId === 'bella' && had.get(f) <= BELLA_PETS) out.bella += game.wellbeing.payBella();
    }
  }

  const octo = hs.tierDef('octopus');
  if (octo && ms >= octo.every * 1000 && !game.breeding.courtships.length) {
    const c = hs.findCouple((f) => !ailing(f, st));
    if (c) {
      game.breeding.layEggs({ ...c, meet: { x: (c.a.m.x + c.b.m.x) / 2, y: SAND_Y - 60 } });
      st.stats.matched = (st.stats.matched || 0) + 1;
      out.couple = [c.a.name, c.b.name];
    }
  }
  game.events.emit('save:request');
  return out;
}

/** Treasure of the break. When the sand is full the crab takes half of it, a few times by tier, for no XP. The sorter sells its share. */
function crabAway(game, hs, now, out) {
  const st = game.state, found = {};
  const dropped = catchUpTreasures(st, now, {
    baskets: hs.tierDef('crab')?.baskets || 0,
    collect: (list) => {
      for (const t of list) {
        game.treasures.book(t, true);
        out.crab++;
        if (t.kind === 'coin') out.coins += t.value;
        else if (t.kind === 'pearl') out.pearls += t.value;
        else { out.items++; found[t.kind] = (found[t.kind] || 0) + 1; }
      }
    },
  });
  out.treasures = Math.min(dropped, st.treasures.length);
  if (!out.crab) return;
  st.stats.crabbed = (st.stats.crabbed || 0) + out.crab;
  if (hs.tier('sorter')) for (const [kind, n] of Object.entries(found)) {
    if (!TREASURES[kind].item || !hs.opt('sorter', kind)) continue;
    out.sortedCoins += game.sellItem(kind, n, true);
    out.sorted += n;
  }
}

const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);

/** The report in sentences: [{ icon, text }]. `brief`: without what the bell already told by itself. */
export function awayLines(r, { brief = false } = {}) {
  const out = [], add = (icon, text) => out.push({ icon, text });
  if (r.crab) {
    const got = [r.coins && some(r.coins, 'coin'), r.pearls && some(r.pearls, 'pearl'), r.items && some(r.items, 'item')].filter(Boolean);
    add('chest', `The hermit crab collected ${some(r.crab, 'treasure')}: ${list(got)}.`);
  }
  if (r.sorted) add('coin', `The treasure sorter sold ${r.sorted} of them for ${some(r.sortedCoins, 'coin')}.`);
  if (r.pets) add('heart', `The starfish petted your fish ${some(r.pets, 'time')}.${r.bella ? ` Bella gave ${r.bella} coins.` : ''}`);
  if (r.played) add('smile', 'Your fish had fun with their toys and playmates.');
  if (r.couple && !brief) add('partner', `The octopus introduced ${r.couple[0]} and ${r.couple[1]}. Their eggs are on the sand.`);
  if (r.cured && !brief) add('medicine', `The seahorse nurse treated ${some(r.cured, 'sick fish', 'sick fish')}.`);
  if (r.fed) add('food', `The auto-feeder fed ${some(r.fed, 'hungry fish', 'hungry fish')}.`);
  if (r.cleaned) add('brush', 'The snails cleaned the glass.');
  return out;
}
