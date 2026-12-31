/**
 * Breeding (player-initiated):
 *  1. An adult that is healthy (≥80) and well fed (hunger <50) and rested shows a heart.
 *  2. The player taps "Find a partner" in its info panel, then taps a ready fish of
 *     the same species and the opposite sex.
 *  3. The pair swims together, hearts float up, and eggs are laid on the sand.
 *  4. Eggs develop with PLAY time and hatch into babies (if there is room).
 * Cooldowns use REAL time, so pairs are rested again after a break.
 *
 * Offspring: usually the parents' species; small chance of a rare shiny
 * colour variant; looks and stats are inherited from both (genes.js); certain pairs can hatch a breeding-only legendary.
 */
import { nextGen, relative } from './family.js';
import { babyEaters, nameList } from './company.js';
import { UNHAPPY, VERY_HAPPY } from './happiness.js';
import { rand, randInt, chance } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { BOOST_GIFT } from '../data/upgrades.js';
import { fishCapacity } from '../data/economy.js';
import { paletteFor } from '../render/fishArt.js';
import { speciesStats, STAT_NAMES, boostGift } from '../data/stats.js';
import { newId, formatDuration } from './fish.js';
import { inherit, hasGenes, babyRange, birthNote, STAT_GENES } from './genes.js';
import { matchingRecipes, isHybridPair, RARE_CHANCE } from './rareRules.js';
import { activeIndex, defaultTankName } from './tanks.js';
import { wrongHome, GRACE_BABY } from './company.js';
import { choiceDialog } from '../ui/dialogs.js';

export const BREED_MIN_HEALTH = 80;
export const BREED_MAX_HUNGER = 50;
export const SHINY_CHANCE = 0.05;
export const SHINY_CHANCE_SHINY_PARENT = 0.25; // one parent is shiny
export const SHINY_CHANCE_BOTH = 0.5;
/** Love krill, for each parent that ate it: how often an egg also gets a better stat, and the better odds of rare babies. */
export const KRILL_STAT_CHANCE = 0.5;
export const KRILL_RARE = 0.1;
/** Which parents (0, 1) have love krill at work. */
export const krillParents = (a, b, now = Date.now()) => [a, b].flatMap((f, i) => ((f.loveUntil || 0) > now ? [i] : []));

export const XP_BREED = 15;
export const XP_HATCH = 5;
export const XP_LEGENDARY = 50;

/** Both parents very happy: +1 egg and better odds of shiny and rare babies. */
export const veryHappyPair = (a, b) => (a.happiness ?? 60) >= VERY_HAPPY && (b.happiness ?? 60) >= VERY_HAPPY;

/** Fold a name for the secret recipe: lowercase, no spaces, ł → l. */
const foldName = (n) => String(n || '').toLowerCase().replace(/\s+/g, '').replace(/ł/g, 'l');
/** A male named Paweł and a female named Ewa always add a Bella egg. */
export function bellaPair(a, b) {
  const [m, f] = a.sex === 'm' ? [a, b] : [b, a];
  return m.sex === 'm' && f.sex === 'f' && foldName(m.name) === 'pawel' && foldName(f.name) === 'ewa';
}

export function breedStatus(f, now = Date.now()) {
  if (SPECIES_BY_ID[f.speciesId]?.noBreed) return { ready: false, reason: `${f.name} doesn't lay eggs` };
  if (f.m?.goalBy === 'court') return { ready: false, reason: 'Busy courting' };
  if (f.growth < 1) return { ready: false, reason: 'Needs to grow up first' };
  if (f.m?.badHome) return { ready: false, reason: 'This tank makes it ill: find it a better home' };
  if (f.health < BREED_MIN_HEALTH) return { ready: false, reason: 'Needs to be healthy' };
  if (f.hunger >= BREED_MAX_HUNGER) return { ready: false, reason: 'Too hungry: feed first' };
  if ((f.happiness ?? 60) < UNHAPPY) return { ready: false, reason: 'Too unhappy: play with them first' };
  const rest = (f.breedReadyAt || 0) - now;
  if (rest > 0) return { ready: false, reason: `Resting for ${formatDuration(rest / 1000)}`, restMs: rest };
  return { ready: true, reason: 'Ready to breed' };
}

export function canPair(a, b, now = Date.now()) {
  if (a === b) return 'That is the same fish';
  if (a.speciesId !== b.speciesId && !isHybridPair(a, b)) return `${b.name} isn't interested. Partners must be the same species.`;
  if (a.sex === b.sex) return `Both are ${a.sex === 'm' ? 'male' : 'female'}`;
  const sb = breedStatus(b, now);
  if (!sb.ready) return `${b.name}: ${sb.reason.toLowerCase()}`;
  return null;
}

export function readyPartners(state, f, now = Date.now()) {
  return state.fish.filter((o) => !canPair(f, o, now));
}

/** Same species (or a hybrid match) and the opposite sex: could pair once ready. */
export const suitablePartner = (f, o) => o !== f && o.sex !== f.sex && (o.speciesId === f.speciesId || isHybridPair(f, o));

/**
 * Who could partner with `f`: `ready` now in this tank, `waiting` in this
 * tank but not ready yet (with the reason), and `elsewhere` in other tanks.
 */
export function partnerReport(state, f, now = Date.now()) {
  const ready = [], waiting = [], elsewhere = [];
  for (const o of state.fish) {
    if (!suitablePartner(f, o)) continue;
    const s = breedStatus(o, now);
    if (s.ready) ready.push(o); else waiting.push({ fish: o, reason: s.reason });
  }
  const act = activeIndex(state);
  (state.tanks || []).forEach((t, i) => {
    if (i === act || !Array.isArray(t.fish)) return;
    for (const o of t.fish) if (suitablePartner(f, o)) elsewhere.push({ fish: o, tank: t.name || defaultTankName(i) });
  });
  return { ready, waiting, elsewhere };
}

/** Short tag for a partner that isn't ready ("resting 12m", "hungry"…). */
export function shortReason(reason) {
  if (reason.startsWith('Resting for')) return 'resting ' + reason.slice(12);
  if (reason.startsWith('Needs to grow')) return 'growing';
  if (reason.startsWith('Too hungry')) return 'hungry';
  if (reason.startsWith('Too unhappy')) return 'unhappy';
  if (reason.startsWith('Needs to be healthy')) return 'unwell';
  return reason.toLowerCase();
}

/**
 * Decide what hatches from one egg. Pure apart from randomness.
 * A rare fish needs its recipe's parents and conditions (checked now), then
 * a roll: 15% legendary, 5% mythic, ×1.5 for a very happy pair, plus krill boost.
 * Hybrid pairs that don't roll a rare fish hatch as one of the parents' species.
 */
export function rollOffspring(state, a, b, now = Date.now(), boost = 0) {
  const happyBoost = veryHappyPair(a, b) ? 1.5 : 1;
  let speciesId = a.speciesId === b.speciesId || chance(0.5) ? a.speciesId : b.speciesId;
  let special = false;
  for (const r of matchingRecipes(state, a, b, now)) {
    if (!r.met) continue;
    const base = RARE_CHANCE[r.species.rarity] ?? 0.15;
    const extra = r.species.rarity === 'mythic' ? boost / 3 : boost;
    if (chance((base + extra) * happyBoost)) { speciesId = r.species.id; special = true; break; }
  }
  const gifts = [boostGift(a, now), boostGift(b, now)];
  const eaters = krillParents(a, b, now), krill = hasGenes(speciesId) && chance(KRILL_STAT_CHANCE * eaters.length);
  if (krill) { const ate = eaters[randInt(0, eaters.length - 1)], id = STAT_GENES[randInt(0, STAT_GENES.length - 1)]; gifts[ate] = { ...gifts[ate], [id]: (gifts[ate]?.[id] || 0) + BOOST_GIFT }; }
  const pShiny = (a.shiny && b.shiny ? SHINY_CHANCE_BOTH : a.shiny || b.shiny ? SHINY_CHANCE_SHINY_PARENT : SHINY_CHANCE) * happyBoost + boost * 0.5;
  return { speciesId, morph: inheritMorph(a, b, speciesId), shiny: chance(pShiny), special, krill, genes: hasGenes(speciesId) ? inherit(a, b, Math.random, gifts) : null };
}

export const MORPH_MUTATION = 0.1;

/** A baby takes a parent's colour morph (45% each) or mutates to a random one (10%). Rare fish keep fixed colours. */
export function inheritMorph(a, b, speciesId) {
  if (SPECIES_BY_ID[speciesId]?.breedingOnly) return 0;
  const from = [a, b].filter((p) => p.speciesId === speciesId).map((p) => p.morph || 0);
  if (!from.length) return 0;
  if (chance(MORPH_MUTATION)) return randInt(0, 2);
  return from[randInt(0, from.length - 1)];
}

/** Reset cooldowns that point implausibly far into the future (clock moved back). */
export function fixCooldowns(state, now = Date.now()) {
  for (const f of state.fish) {
    const cd = SPECIES_BY_ID[f.speciesId].cooldownH * 3600e3;
    if ((f.breedReadyAt || 0) - now > cd * 1.5) f.breedReadyAt = now + cd;
  }
}

/** Likely stats of the babies of two fish: { speed: [low, high], … }. Mixed pairs use the average of both species; stat food the parents ate counts. */
export function babyForecast(a, b, now = Date.now()) {
  const gifts = [boostGift(a, now), boostGift(b, now)];
  const A = speciesStats(SPECIES_BY_ID[a.speciesId]), B = speciesStats(SPECIES_BY_ID[b.speciesId]);
  return Object.fromEntries(STAT_GENES.map((id) => { const mid = (A[id] + B[id]) / 2; return [id, babyRange(a, b, id, gifts).map((d) => Math.max(10, Math.min(100, Math.round(mid + d))))]; }));
}

/** What the parents' stat food gives every baby, in words: "+5 speed and +5 agility", or ''. */
export function giftText(a, b, now = Date.now()) {
  const sum = {};
  for (const g of [boostGift(a, now), boostGift(b, now)]) for (const [id, v] of Object.entries(g || {})) sum[id] = (sum[id] || 0) + v / 2;
  return Object.entries(sum).map(([id, v]) => `+${v} ${id}`).join(' and ');
}

export class BreedingSystem {
  constructor(game) {
    this.game = game;
    this.pairing = null;    // { fishId }
    this.courtships = [];   // { a, b, t, meet }
    this.hearts = [];       // floating heart particles
    this.hatchCheck = 0;

    game.systems.push(this);
    game.drawBehindFish.push((ctx, t) => this.drawEggs(ctx, t));
    game.drawAboveFish.push((ctx, t) => this.drawHearts(ctx, t));

    this.banner = document.createElement('div');
    this.banner.className = 'pair-banner';
    this.banner.innerHTML = '<span class="pb-text"></span><button class="btn btn-small">Cancel</button>';
    this.banner.querySelector('button').addEventListener('click', () => this.cancelPairing());
    this.banner.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(this.banner);

    game.events.on('fish:tapped', (f) => this.onFishTapped(f));
    game.events.on('tap:down', (w) => this.onTapDown(w));
    game.events.on('state:loaded', (st) => { this.courtships = []; this.cancelPairing(); fixCooldowns(st); });
    game.events.on('time:away', (s) => {
      const now = Date.now();
      const rested = game.state.fish.filter((f) => f.breedReadyAt && f.breedReadyAt <= now && f.breedReadyAt > now - s.ms).length;
      s.rested = rested;
      if (rested > 0 && s.ms > 60000) {
        setTimeout(() => !s.summarized && game.toasts.show(`${rested} fish ${rested === 1 ? 'is' : 'are'} rested and ready to breed again.`, { icon: 'heart', tone: 'good', topic: 'rested' }), 1200);
      }
    });
    game.panel.extraRows.push((f, el) => this.panelRow(f, el));
  }

  // ---------- pairing ----------

  startPairing(f) {
    const st = breedStatus(f);
    if (!st.ready) { this.game.toasts.show(`${f.name}: ${st.reason.toLowerCase()}`, { icon: 'heart', kind: 'answer' }); return; }
    const rep = partnerReport(this.game.state, f);
    const partners = rep.ready;
    if (!partners.length) { this.noPartnerDialog(f, rep); return; }
    this.pairing = { fishId: f.id };
    this.game.manager?.fold(); // the tank is needed now
    this.game.closePanels(this.game.manager);
    this.game.setTool(null);
    this.banner.querySelector('.pb-text').textContent = `Choose a partner for ${f.name}: tap a glowing fish (${partners.length} ready). The numbers show what their babies may be like.`;
    const eaters = babyEaters(this.game.state, f);
    if (eaters.length) this.banner.querySelector('.pb-text').textContent += ` Careful: ${nameList(eaters)} will eat the babies!`;
    this.banner.classList.add('show');
    this.game.events.emit('breed:choosing', f);
  }

  cancelPairing() {
    this.pairing = null;
    this.banner.classList.remove('show');
    for (const f of this.game.state?.fish || []) if (f.m) f.m.dim = false;
  }

  /** Explain why nobody can pair with `f` right now, and what to do. */
  noPartnerDialog(f, rep) {
    const sp = SPECIES_BY_ID[f.speciesId];
    const want = `${f.sex === 'm' ? 'female' : 'male'} ${sp.name}`;
    const body = document.createElement('div');
    body.className = 'no-partner';
    const p = (text, cls = '') => { const el = document.createElement('p'); el.textContent = text; if (cls) el.className = cls; body.appendChild(el); return el; };
    p(`${f.name} needs a ${want} that is grown up, healthy, fed, happy and rested.`);
    if (rep.waiting.length) {
      p('In this tank, not ready yet:', 'np-head');
      const ul = document.createElement('ul');
      for (const w of rep.waiting) { const li = document.createElement('li'); li.textContent = `${w.fish.name}: ${w.reason.toLowerCase()}`; ul.appendChild(li); }
      body.appendChild(ul);
    }
    if (rep.elsewhere.length) {
      p('In your other tanks:', 'np-head');
      const ul = document.createElement('ul');
      for (const w of rep.elsewhere) { const li = document.createElement('li'); li.textContent = `${w.fish.name} is in ${w.tank}`; ul.appendChild(li); }
      body.appendChild(ul);
      p('Bring one here with “Move” on its card.', 'note');
    }
    if (!rep.waiting.length && !rep.elsewhere.length) p(`You don't have a ${want} yet. Buy one in the Shop, or hatch one from eggs.`, 'note');
    else if (rep.waiting.length) p('Feed, play with and wait for them, then try again.', 'note');
    choiceDialog({ title: 'No partner ready', body, choices: [{ label: 'OK', value: true, tone: 'primary' }], dismiss: true });
  }

  onFishTapped(f) {
    if (!this.pairing) return false;
    const a = this.game.fishById(this.pairing.fishId);
    if (!a) { this.cancelPairing(); return false; }
    if (f === a) { this.game.toasts.show(`Tap a partner for ${a.name}, or press Cancel`, { icon: 'heart', kind: 'answer' }); return true; }
    const why = canPair(a, f);
    if (why) { this.game.toasts.show(why, { icon: 'heart', kind: 'answer' }); return true; }
    this.cancelPairing();
    this.beginCourtship(a, f);
    return true;
  }

  onTapDown(w) {
    // tapping an egg shows how long it has left
    const e = this.hitEgg(w.x, w.y);
    if (!e) return false;
    const sp = SPECIES_BY_ID[e.parentSpecies];
    const left = (1 - e.progress) * e.hatchMin * 60;
    const msg = e.progress >= 1
      ? `This egg is ready to hatch, but the tank is full. Make room for the baby!`
      : `${e.special ? 'A glimmering egg: something rare is inside! ' : `${sp.name} egg: `}Hatches in about ${formatDuration(left / (this.game.helpers?.eggSpeed() || 1))} of play`;
    this.game.toasts.show(msg, { icon: 'sprout', kind: 'answer' });
    return true;
  }

  beginCourtship(a, b) {
    const meet = {
      x: (a.m.x + b.m.x) / 2,
      y: Math.min(SAND_Y - 120, Math.max(220, (a.m.y + b.m.y) / 2)),
    };
    // phases: approach (swim together) -> dance (circle, hearts) -> nest (glide to the sand) -> eggs
    this.courtships.push({ a, b, t: 0, meet, phase: 'approach', pt: 0, spin: 0 });
    a.m.goalBy = 'court'; b.m.goalBy = 'court';
    this.game.events.emit('breed:courting', a, b);
    this.game.toasts.show(`${a.name} is swimming over to meet ${b.name}…`, { icon: 'heart', tone: 'good', kind: 'quiet' });
  }

  layEggs(c) {
    const { a, b } = c;
    const game = this.game, st = game.state, now = Date.now();
    const sp = SPECIES_BY_ID[a.speciesId];
    const n = randInt(sp.eggs[0], sp.eggs[1]) + (veryHappyPair(a, b) ? 1 : 0);
    const boost = KRILL_RARE * krillParents(a, b, now).length;
    const worldW = game.renderer.worldW;
    const baseX = Math.min(worldW - 80, Math.max(80, c.meet.x));
    const potion = (st.colorPotion || 0) > 0;
    let stronger = 0; // eggs with a better stat from love krill
    for (let i = 0; i < n; i++) {
      const child = rollOffspring(st, a, b, now, boost);
      const csp = SPECIES_BY_ID[child.speciesId];
      if (child.krill) stronger++;
      if (potion && !csp.breedingOnly) {
        const parentMorphs = [a.morph || 0, b.morph || 0];
        const fresh = [0, 1, 2].filter((m) => !parentMorphs.includes(m));
        child.morph = fresh.length ? fresh[randInt(0, fresh.length - 1)] : randInt(0, 2);
      }
      st.eggs.push({
        id: newId(),
        speciesId: child.speciesId,
        morph: child.morph,
        shiny: child.shiny,
        special: !!child.special,
        parentSpecies: a.speciesId,
        parents: [a.id, b.id],
        genes: child.genes, kin: [a.name, b.name], gen: nextGen(a, b),
        xf: (baseX + (i - (n - 1) / 2) * 26 + rand(-6, 6)) / worldW,
        y: SAND_Y + rand(10, 34),
        progress: rand(0, 0.05),
        hatchMin: csp.hatchMin,
      });
    }
    if (bellaPair(a, b)) {
      // the secret: one glimmering egg that always hatches into Bella
      st.eggs.push({
        id: newId(), speciesId: 'bella', morph: 0, shiny: false, special: true,
        parentSpecies: a.speciesId, parents: [a.id, b.id], kin: [a.name, b.name], gen: nextGen(a, b),
        xf: Math.min(0.97, (baseX + ((n + 1) / 2) * 26) / worldW), y: SAND_Y + rand(10, 34),
        progress: 0, hatchMin: SPECIES_BY_ID.bella.hatchMin,
      });
    }
    for (const f of [a, b]) f.breedReadyAt = now + SPECIES_BY_ID[f.speciesId].cooldownH * 3600e3 * ((f.loveUntil || 0) > now ? 0.5 : 1);
    if (potion) {
      st.colorPotion--;
      game.toasts.show('The colour potion worked! These eggs will hatch in a new colour.', { icon: 'sparkle', tone: 'good' });
    }
    st.stats.bred++;
    game.xp(XP_BREED);
    const gift = giftText(a, b, now);
    game.toasts.show(`${a.name} and ${b.name} laid ${n} egg${n === 1 ? '' : 's'}!${gift && ` The special food gives every baby ${gift}.`}${stronger ? ` Love krill made ${stronger} of them stronger.` : ''}`, { icon: 'heart', tone: 'good', topic: 'eggs' });
    game.events.emit('fish:bred', a, b, n);
    game.events.emit('save:request');
  }

  // ---------- simulation ----------

  update(dt, simDt, t) {
    const game = this.game, st = game.state;

    for (let i = this.courtships.length - 1; i >= 0; i--) {
      const c = this.courtships[i];
      const alive = game.fishById(c.a.id) && game.fishById(c.b.id);
      if (!alive) { this.endCourtship(c); this.courtships.splice(i, 1); continue; }
      if (this.stepCourtship(c, dt)) { this.courtships.splice(i, 1); this.layEggs(c); }
    }

    // eggs develop with play time (faster with the egg warmer)
    const eggSpeed = game.helpers?.eggSpeed() || 1;
    for (const e of st.eggs) {
      if (e.progress < 1) e.progress = Math.min(1, e.progress + (simDt * eggSpeed) / (e.hatchMin * 60));
    }
    this.hatchCheck -= dt;
    if (this.hatchCheck <= 0) {
      this.hatchCheck = 0.5;
      const ready = st.eggs.filter((e) => e.progress >= 1);
      for (const e of ready) {
        if (st.fish.length >= fishCapacity(st)) {
          if (!e.warnedFull) {
            e.warnedFull = true;
            game.toasts.show('An egg is ready to hatch, but your tank is full. Sell a fish or upgrade the tank.', { icon: 'warn', tone: 'warn', topic: 'eggFull' });
          }
          continue;
        }
        this.hatch(e);
      }
    }

    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.t += dt;
      h.y -= 34 * dt;
      h.x += Math.sin(h.t * 3 + h.ph) * 12 * dt;
      if (h.t > 2) this.hearts.splice(i, 1);
    }
  }

  hatch(e) {
    const game = this.game, st = game.state;
    st.eggs.splice(st.eggs.indexOf(e), 1);
    const x = e.xf * game.renderer.worldW;
    const f = game.spawn(e.speciesId, { growth: 0, hunger: 25, morph: e.morph || 0, shiny: !!e.shiny, parents: e.parents, genes: e.genes, kin: e.kin, gen: e.gen });
    if (wrongHome(f, st)) f.grace = GRACE_BABY; // time to find it a better tank
    f.m.x = x;
    f.m.y = e.y - 30;
    f.m.ty = e.y - 200;
    for (let k = 0; k < 8; k++) game.particles.spawnBubble(x + rand(-12, 12), e.y - 10, rand(2, 5), k * 0.05);
    const sp = SPECIES_BY_ID[e.speciesId];
    const rare = sp.rarity === 'legendary' || sp.rarity === 'mythic';
    game.xp(sp.rarity === 'mythic' ? XP_LEGENDARY * 2 : rare ? XP_LEGENDARY : XP_HATCH);
    if (rare) {
      game.toasts.show(`${sp.rarity === 'mythic' ? 'Incredible! A MYTHIC' : 'Amazing! A legendary'} ${sp.name} hatched! Meet ${f.name}.`, { icon: 'star', tone: 'good', fish: f });
    } else if (e.shiny) {
      game.toasts.show(`A rare shiny ${sp.name} hatched! Meet ${f.name}.`, { icon: 'star', tone: 'good', fish: f });
    } else {
      game.toasts.show(`A baby ${sp.name} hatched! Meet ${f.name}.`, { icon: 'sprout', tone: 'good', topic: 'baby', fish: f });
    }
    const [p, q] = (e.parents || []).map((id) => relative(st, id)?.fish), note = birthNote(f, p, q);
    if (note) setTimeout(() => game.toasts.show(note, { icon: 'sparkle', tone: 'good', topic: 'special', fish: f }), 900);
    st.stats.hatched++;
    if (e.shiny) {
      st.stats.shiny++;
      if (!st.shinies.includes(e.speciesId)) st.shinies.push(e.speciesId);
    }
    if (rare) st.stats.legendary++;
    if (sp.rarity === 'mythic') st.stats.mythic = (st.stats.mythic || 0) + 1;
    if (sp.breed?.hybrid) st.stats.hybrid = (st.stats.hybrid || 0) + 1;
    game.events.emit('egg:hatched', f, e);
    game.events.emit('save:request');
  }

  /** Advance one courtship; returns true when it is time to lay the eggs. */
  stepCourtship(c, dt) {
    const { a, b } = c;
    c.t += dt; c.pt += dt;
    const side = a.m.x < b.m.x ? 1 : -1;
    const d = Math.hypot(a.m.x - b.m.x, a.m.y - b.m.y);
    const size = ((a.m.size || 1) + (b.m.size || 1)) / 2; // fish are drawn big: keep room between them
    const gap = 25 + 45 * size;
    a.m.goalBy = 'court'; b.m.goalBy = 'court';
    if (c.phase === 'approach') {
      // no eggs until they have really met; after a while they hurry
      const speed = c.t > 12 ? 1.8 : 1.2;
      a.m.goal = { x: c.meet.x - side * gap, y: c.meet.y, speed };
      b.m.goal = { x: c.meet.x + side * gap, y: c.meet.y, speed };
      if (d < gap * 2 + 70) {
        c.phase = 'dance'; c.pt = 0;
        this.game.toasts.show(`${a.name} and ${b.name} are in love!`, { icon: 'heart', tone: 'good', kind: 'quiet' });
      }
      return false;
    }
    if (c.phase === 'dance') {
      // circle each other slowly while hearts rise between them
      c.spin += dt * 0.8;
      const rx = gap * 1.35, ry = rx * 0.4;
      a.m.goal = { x: c.meet.x + Math.cos(c.spin) * rx, y: c.meet.y + Math.sin(c.spin) * ry, speed: 1.5 };
      b.m.goal = { x: c.meet.x - Math.cos(c.spin) * rx, y: c.meet.y - Math.sin(c.spin) * ry, speed: 1.5 };
      if (Math.random() < dt * 5) this.spawnHeart((a.m.x + b.m.x) / 2 + rand(-20, 20), (a.m.y + b.m.y) / 2 - 20, 1.6);
      if (c.pt > 8) { c.phase = 'nest'; c.pt = 0; c.nestY = SAND_Y - 60; }
      return false;
    }
    // nest: glide down together to just above the sand
    a.m.goal = { x: c.meet.x - side * gap, y: c.nestY, speed: 0.7 };
    b.m.goal = { x: c.meet.x + side * gap, y: c.nestY, speed: 0.7 };
    if (Math.random() < dt * 3) this.spawnHeart((a.m.x + b.m.x) / 2 + rand(-20, 20), (a.m.y + b.m.y) / 2 - 24);
    if (c.pt < 2.5) return false;
    c.meet = { x: (a.m.x + b.m.x) / 2, y: c.nestY };
    for (let k = 0; k < 8; k++) this.spawnHeart(c.meet.x + rand(-40, 40), c.meet.y + rand(-20, 10));
    for (let k = 0; k < 10; k++) this.game.particles?.spawnBubble(c.meet.x + rand(-40, 40), SAND_Y - rand(0, 20), rand(3, 7), k * 0.05);
    this.endCourtship(c);
    return true;
  }

  endCourtship(c) {
    for (const f of [c.a, c.b]) if (f.m?.goalBy === 'court') { f.m.goal = null; f.m.goalBy = null; }
  }

  spawnHeart(x, y, k = 1) {
    this.hearts.push({ x, y, t: 0, ph: rand(0, TAU), s: rand(0.7, 1.2) * k });
  }

  hitEgg(x, y) {
    const worldW = this.game.renderer.worldW;
    for (const e of this.game.state.eggs) {
      const dx = e.xf * worldW - x, dy = e.y - 12 - y;
      if (dx * dx + dy * dy < 36 * 36) return e;
    }
    return null;
  }

  // ---------- drawing ----------

  drawEggs(ctx, t) {
    if (!this.game.state) return;
    const worldW = this.game.renderer.worldW;
    for (const e of this.game.state.eggs) {
      const x = e.xf * worldW;
      const pal = paletteFor(SPECIES_BY_ID[e.parentSpecies], 'base') || {};
      const tint = pal.body && pal.body[0] === '#' ? pal.body : '#ffd0a0';
      const wob = e.progress > 0.8 ? Math.sin(t * 14 + e.xf * 40) * 0.12 * (e.progress - 0.8) * 5 : 0;
      ctx.save();
      ctx.translate(x, e.y - 14);
      ctx.rotate(wob);
      ctx.scale(1.45, 1.45);
      ctx.fillStyle = 'rgba(120,80,30,0.18)';
      ctx.beginPath(); ctx.ellipse(0, 10, 11, 3, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = tint;
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, TAU); ctx.fill();
      // little embryo appears as it develops
      if (e.progress > 0.35) {
        const k = Math.min(1, (e.progress - 0.35) / 0.4);
        ctx.fillStyle = tint;
        ctx.beginPath(); ctx.ellipse(0, 2, 5 * k, 4 * k, 0, 0, TAU); ctx.fill();
        if (k > 0.6) {
          ctx.fillStyle = '#1f2a3a';
          ctx.beginPath(); ctx.arc(2, 1, 1.4, 0, TAU); ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.ellipse(-4, -5, 3, 2, -0.6, 0, TAU); ctx.fill();
      if (e.special) {
        // a rare fish inside: the egg glimmers with rainbow sparkles
        ctx.strokeStyle = `hsla(${(t * 90) % 360}, 90%, 70%, 0.9)`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 11.5, 13.5, 0, 0, TAU); ctx.stroke();
        for (let k = 0; k < 3; k++) {
          const ph = t * 1.7 + k * 2.1 + e.xf * 30;
          const tw = Math.max(0, Math.sin(ph * 2));
          if (tw < 0.05) continue;
          const sx = Math.cos(ph) * 15, sy = Math.sin(ph * 1.3) * 16;
          ctx.fillStyle = `rgba(255,255,255,${tw})`;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU, rr = (i % 2 ? 1 : 4) * tw; ctx.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr); }
          ctx.closePath(); ctx.fill();
        }
      }
      // progress ring
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + TAU * e.progress); ctx.stroke();
      ctx.restore();
    }
  }

  drawHeart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-12, -2, -8, -12, 0, -6);
    ctx.bezierCurveTo(8, -12, 12, -2, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  drawHearts(ctx, t) {
    const game = this.game, now = Date.now();
    if (!game.state) return;
    const pairingFish = this.pairing ? game.fishById(this.pairing.fishId) : null;
    if (pairingFish) { this.drawChoosing(ctx, t, pairingFish, now); return; }
    // hearts over ready fish
    for (const f of game.state.fish) {
      if (!breedStatus(f, now).ready) continue;
      const eligible = pairingFish && !canPair(pairingFish, f, now);
      const m = f.m;
      const y = m.y - 46 * m.size - 14 + Math.sin(t * 3 + m.bobPhase) * 3;
      const s = eligible ? 1.3 + Math.sin(t * 6) * 0.15 : f === pairingFish ? 1.2 : 0.85;
      if (eligible || f === pairingFish) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(m.x, y, 16 * s, 0, TAU); ctx.fill();
      }
      this.drawHeart(ctx, m.x, y + 1, s, '#ff5d8f');
    }
    for (const h of this.hearts) {
      ctx.globalAlpha = Math.max(0, 1 - h.t / 2);
      this.drawHeart(ctx, h.x, h.y, h.s, '#ff7aa8');
    }
    ctx.globalAlpha = 1;
  }

  /** Choosing a partner: glow eligible fish, tag the not-ready ones, dim the rest. */
  drawChoosing(ctx, t, a, now) {
    for (const f of this.game.state.fish) {
      const m = f.m;
      const eligible = !canPair(a, f, now);
      const suitable = suitablePartner(a, f);
      m.dim = f !== a && !eligible && !suitable;
      if (m.dim) continue;
      const top = m.y - 46 * m.size - 14 + Math.sin(t * 3 + m.bobPhase) * 3;
      if (f === a) { this.drawHeart(ctx, m.x, top, 1.1, '#ff5d8f'); continue; }
      if (eligible) {
        const pulse = 1 + Math.sin(t * 5) * 0.08;
        const r = (60 + 34 * m.size) * pulse;
        const g = ctx.createRadialGradient(m.x, m.y, r * 0.5, m.x, m.y, r);
        g.addColorStop(0, 'rgba(255,93,143,0)');
        g.addColorStop(0.75, 'rgba(255,93,143,0.28)');
        g.addColorStop(1, 'rgba(255,93,143,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(m.x, m.y, r * 0.78, 0, TAU); ctx.stroke();
        const s = 1.4 + Math.sin(t * 6) * 0.15;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(m.x, top, 16 * s, 0, TAU); ctx.fill();
        this.drawHeart(ctx, m.x, top + 1, s, '#ff5d8f');
        tag(ctx, m.x, top - 40, 'Tap me!', '#ff5d8f', '#fff');
        // what their babies would probably be like
        const B = babyForecast(a, f);
        STAT_GENES.forEach((id, i) => tag(ctx, m.x, Math.min(640, m.y + 50 * m.size + 16) + i * 30, `${STAT_NAMES[id]} ${B[id][0]}–${B[id][1]}`, 'rgba(40,70,95,0.82)', '#fff'));
      } else {
        tag(ctx, m.x, top, shortReason(breedStatus(f, now).reason), 'rgba(60,80,95,0.78)', '#fff');
      }
    }
  }

  // ---------- info panel ----------

  panelRow(f, el) {
    let row = el.querySelector('.fp-breed');
    if (!row) {
      row = document.createElement('div');
      row.className = 'fp-breed';
      row.innerHTML = '<div class="fp-row"><span>Breeding</span><b class="fp-breed-status"></b></div><small class="fp-partners"></small>';
      el.appendChild(row);
    }
    const s = breedStatus(f);
    row.querySelector('.fp-breed-status').textContent = s.ready ? 'Ready!' : s.reason;
    const info = row.querySelector('.fp-partners');
    info.hidden = !s.ready;
    if (!s.ready) return;
    const rep = partnerReport(this.game.state, f);
    const n = rep.ready.length;
    const sp = SPECIES_BY_ID[f.speciesId];
    info.textContent = n ? ''
      : rep.waiting.length ? `No partner ready: ${rep.waiting[0].fish.name} is ${shortReason(rep.waiting[0].reason)}${rep.waiting.length > 1 ? ` (+${rep.waiting.length - 1} more)` : ''}`
        : rep.elsewhere.length ? `No partner here: ${rep.elsewhere[0].fish.name} is in ${rep.elsewhere[0].tank}`
          : `Needs a ${f.sex === 'm' ? 'female' : 'male'} ${sp.name}`;
    info.hidden = !!n;
  }
}

/** A small rounded label (world coordinates). */
function tag(ctx, x, y, text, bg, fg) {
  ctx.save();
  ctx.font = '900 20px ui-rounded, "Nunito", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 22, h = 30;
  ctx.fillStyle = bg;
  ctx.beginPath();
  const l = x - w / 2, tp = y - h / 2, r = h / 2;
  ctx.moveTo(l + r, tp); ctx.arcTo(l + w, tp, l + w, tp + h, r); ctx.arcTo(l + w, tp + h, l, tp + h, r); ctx.arcTo(l, tp + h, l, tp, r); ctx.arcTo(l, tp, l + w, tp, r);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}
