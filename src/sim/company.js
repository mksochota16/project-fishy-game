/**
 * Who can live with whom. Some fish hunt, some hurt their neighbours and some
 * need a quiet home (see `hunts`, `harms`, `friends`, `needs` and `wishes` in
 * data/species.js).
 *
 * The first part is pure functions, used by the warnings, the panels and
 * happiness. CompanySystem at the bottom does the hunting, shocking and
 * poisoning, only in the tank on screen.
 */
import { ENV, ENV_KEYS, ENV_LEVEL, envWords, envMissing, envFor, levelOf } from '../data/environment.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { fishSize, formatDuration } from './fish.js';
import { traits } from './genes.js';
import { tankCount, activeIndex, tankFull } from './tanks.js';
import { rand } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SWIM_TOP, SWIM_BOTTOM } from './behaviour.js';

const spOf = (f) => SPECIES_BY_ID[f.speciesId];
/** Colour variants and rare cousins drawn from the same fish count as one kind. */
export const kindOf = (f) => spOf(f).art;
const friendArts = new Map();
/** `other` is of the same kind as `f`, or one of its friend species. */
export function getsAlong(f, other) {
  const sp = spOf(f), art = kindOf(other);
  if (art === sp.art) return true;
  if (!friendArts.has(sp.id)) friendArts.set(sp.id, new Set((sp.friends || []).map((id) => SPECIES_BY_ID[id].art)));
  return friendArts.get(sp.id).has(art);
}
export const friendNames = (sp) => (sp.friends || []).map((id) => SPECIES_BY_ID[id].name);
/** Never eaten, whatever happens. */
export const isProtected = (f) => !!f.starred || !!spOf(f).secret;

const adultSizeOf = (f) => spOf(f).adultSize * (1 + traits(f).size / 100);
const packSize = (f, list) => list.reduce((n, o) => n + (o !== f && kindOf(o) === kindOf(f) ? 1 : 0), 1);

/** Can hunter `h` eat `prey`, given everyone in the tank? `grown`: judge the hunter as an adult. */
export function canEat(h, prey, list, grown = false) {
  const hunts = spOf(h).hunts;
  if (!hunts || h === prey || isProtected(prey) || getsAlong(h, prey)) return false;
  if (hunts.pack && packSize(h, list) >= hunts.pack) return true;
  return fishSize(prey) < (grown ? adultSizeOf(h) : fishSize(h)) * hunts.upTo;
}
/** Does `f` shock or poison `other`? */
export const canHurt = (f, other) => !!spOf(f).harms && f !== other && !spOf(other).secret && !getsAlong(f, other);

/** Why this home slowly kills the fish, or null. `state` only needs `fish` and `env`. */
export function wrongHome(f, state) {
  const needs = spOf(f).needs;
  if (!needs) return null;
  if (needs.maxFish && state.fish.length > needs.maxFish) return `Needs a quiet tank: at most ${needs.maxFish} fish, and there are ${state.fish.length}`;
  const miss = envMissing(envNeeds(spOf(f)), state.env);
  return miss ? `Needs ${envWords(miss)}` : null;
}
/** Extra time before a wrong home starts to harm: fish owned before they had needs (v33), and new babies. */
export const GRACE_LONG = 7200, GRACE_BABY = 600;
/** The same, but null while the fish still has extra time. */
export const ailing = (f, state) => (f.grace > 0 ? null : wrongHome(f, state));
/** Below ENV_LEVEL nobody can buy equipment, so a fish that needs special water keeps its extra time until then. */
export function holdGrace(f, state) {
  if (state.player.level < ENV_LEVEL && envMissing(envNeeds(spOf(f)), state.env)) f.grace = GRACE_LONG;
}
/** Species that need setting `key` to be `level`. */
export const fansOf = (key, level) => SPECIES.filter((sp) => envNeeds(sp)[key]?.includes(level));
const envNeedsOf = new Map();
/** The water settings a species can't live without: { temp: ['icy'] } … or {}. */
export function envNeeds(sp) {
  if (!envNeedsOf.has(sp.id)) envNeedsOf.set(sp.id, Object.fromEntries(Object.entries(sp.needs || {}).filter(([k]) => ENV[k])));
  return envNeedsOf.get(sp.id);
}

/** A few words for shop cards and the Fishdex, or ''. */
export function homeLabel(sp) {
  if (sp.hunts) return sp.hunts.upTo < 1 ? 'Eats small fish' : sp.hunts.pack ? `Eats smaller fish, or any size in a group of ${sp.hunts.pack}` : 'Eats smaller fish';
  if (sp.harms) return sp.harms.kind === 'shock' ? 'Shocks its tankmates' : 'Poisons fish that come close';
  if (sp.needs?.maxFish) return `Needs a tank with at most ${sp.needs.maxFish} fish`;
  if (sp.needs) return `Needs ${envWords(envNeeds(sp))}`;
  if (sp.wishes === 'alone') return 'Wants to live alone (then gives double treasure)';
  return { noRivals: 'Dislikes others of its kind', fewNeighbours: 'Prefers few neighbours', calm: 'Likes calm company, no very fast fish', partner: 'Wants at least one of its kind' }[sp.wishes] || '';
}

const FAST = 80, FEW = 8, MANY = 14;
/** Tank facts the wishes need. */
export function companyFacts(fish) {
  const kinds = {};
  let fast = false;
  for (const f of fish) { kinds[kindOf(f)] = (kinds[kindOf(f)] || 0) + 1; if (spOf(f).speed >= FAST) fast = true; }
  return { kinds, fast };
}
/** Happiness from company: a list of { label, value }. `ctx` comes from tankContext. */
export function wishParts(f, ctx) {
  const sp = spOf(f), n = ctx.company?.kinds[sp.art] || 1;
  if (f.grace > 0 && (envMissing(envNeeds(sp), ctx.env) || ctx.fishCount > sp.needs?.maxFish)) return companyParts(sp, ctx, n);
  if (sp.needs?.maxFish && ctx.fishCount > sp.needs.maxFish) return [{ label: 'Far too busy here', value: -25 }];
  if (envMissing(envNeeds(sp), ctx.env)) return [{ label: 'Wrong water', value: -60 }];
  return [...waterParts(sp, ctx.env), ...companyParts(sp, ctx, n)];
}
/** What a fish thinks of this tank's water. Settings it needs or likes are never rough for it. */
export function waterParts(sp, env) {
  const out = [], needs = envNeeds(sp), likes = sp.likesEnv || {};
  if (sp.likesEnv && !envMissing(likes, env)) out.push({ label: `Loves ${envWords(Object.fromEntries(Object.keys(likes).map((k) => [k, [levelOf(env, k)]])))}`, value: 6 });
  for (const k of ENV_KEYS) {
    const l = levelOf(env, k), label = ENV[k].rough[l];
    if (label && !needs[k]?.includes(l) && !likes[k]?.includes(l) && !(l === 'dark' && sp.nocturnal)) out.push({ label, value: -6 });
  }
  return out;
}
function companyParts(sp, ctx, n) {
  switch (sp.wishes) {
    case 'alone': return [ctx.fishCount > 1 ? { label: 'Wants a tank to itself', value: -20 } : { label: 'Has the tank to itself', value: 8 }];
    case 'noRivals': return n > 1 ? [{ label: 'Dislikes others of its kind', value: -8 }] : [];
    case 'fewNeighbours': return ctx.fishCount <= FEW ? [{ label: 'Few neighbours', value: 8 }] : ctx.fishCount > MANY ? [{ label: 'Too many neighbours', value: -8 }] : [];
    case 'calm': return [ctx.company?.fast ? { label: 'Neighbours are too fast', value: -8 } : { label: 'Calm company', value: 4 }];
    case 'partner': return [n > 1 ? { label: 'Has company of its kind', value: 8 } : { label: 'Misses its own kind', value: -8 }];
    default: return [];
  }
}
/** Alone and loving it: twice the treasure. */
export const doubleTreasure = (f, state) => spOf(f).wishes === 'alone' && state.fish.length === 1;

export function nameList(fish, max = 3) {
  const names = fish.map((f) => f.name);
  if (names.length <= 1) return names[0] || '';
  if (names.length <= max) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${names.slice(0, max).join(', ')} and ${names.length - max} more`;
}

/** The "Home" line of the fish panel: [{ text, tone: 'good' | 'warn' | 'bad' }]. */
export function homeLines(f, state) {
  const list = state.fish, sp = spOf(f), out = [], others = list.filter((o) => o !== f);
  const add = (text, tone) => out.push({ text, tone });
  const wrong = wrongHome(f, state);
  if (wrong && f.grace > 0) add(state.player?.level < ENV_LEVEL && envMissing(envNeeds(sp), state.env) ? `${wrong} from level ${ENV_LEVEL}` : `${wrong}. ${formatDuration(f.grace)} of play left`, 'warn');
  else if (wrong) add(wrong, 'bad'); else if (sp.needs) add('This tank suits it', 'good');
  if (sp.hunts) {
    const now = others.filter((o) => canEat(f, o, list)), later = others.filter((o) => canEat(f, o, list, true));
    if (now.length) add(`Hunts ${nameList(now)}`, 'bad');
    else if (later.length) add(`Will eat ${nameList(later)} once it has grown`, 'warn');
    else if (others.some((o) => !getsAlong(f, o))) add('Nobody here it would eat', 'good');
  }
  if (sp.harms) {
    const hurt = others.filter((o) => canHurt(f, o));
    if (hurt.length) add(`${sp.harms.kind === 'shock' ? 'Shocks' : 'Poisons'} ${nameList(hurt)}`, 'bad');
  }
  if ((sp.hunts || sp.harms) && others.every((o) => getsAlong(f, o))) add(others.length ? 'Among friends' : 'Has the tank to itself', 'good');
  const hunters = others.filter((o) => canEat(o, f, list));
  if (hunters.length) add(`In danger from ${nameList(hunters)}`, 'bad');
  const harmers = others.filter((o) => canHurt(o, f));
  if (harmers.length) add(`Gets hurt by ${nameList(harmers)}`, 'warn');
  return out;
}

// ---------- warnings before a fish joins a tank ----------

const envIn = (state, i) => (i === activeIndex(state) ? state.env : state.tanks?.[i]?.env);
const fishIn = (state, i) => (i === activeIndex(state) ? state.fish : state.tanks?.[i]?.fish || []);

/**
 * What would go wrong if `who` (a fish, or { speciesId, growth: 0 } for one you
 * are about to buy) joined tank `i`: a list of sentences, empty when all is well.
 */
export function joinRisks(state, who, i) {
  const list = fishIn(state, i).filter((f) => f !== who), all = [...list, who], sp = spOf(who), out = [];
  const name = who.name || `The ${sp.name}`;
  const victims = list.filter((o) => canEat(who, o, all, true));
  if (victims.length) out.push(`${name} will eat ${nameList(victims)}${who.growth < 1 ? ', at the latest once it has grown' : ''}.`);
  const hunters = list.filter((o) => canEat(o, who, all, true));
  if (hunters.length) out.push(`${nameList(hunters)} will eat ${who.name || 'it'}.`);
  // a third piranha makes the others braver
  const braver = list.filter((o) => spOf(o).hunts?.pack && kindOf(o) === sp.art);
  const more = braver.length ? list.filter((o) => !victims.includes(o) && braver.some((b) => canEat(b, o, all, true) && !canEat(b, o, list, true))) : [];
  if (more.length) out.push(`Together they will also eat ${nameList(more)}.`);
  const hurt = list.filter((o) => canHurt(who, o));
  if (hurt.length) out.push(`${name} will ${sp.harms.kind === 'shock' ? 'shock' : 'poison'} ${nameList(hurt)}. That hurts, but never kills.`);
  const harmers = list.filter((o) => canHurt(o, who));
  if (harmers.length) out.push(`${nameList(harmers)} will hurt ${who.name || 'it'}, but never kill.`);
  const env = envIn(state, i), miss = envMissing(envNeeds(sp), env);
  if (sp.needs?.maxFish && all.length > sp.needs.maxFish) out.push(`${name} needs a quiet tank with at most ${sp.needs.maxFish} fish, and would slowly die here.`);
  if (miss) out.push(`${name} needs ${envWords(miss)}, and would slowly die here.`);
  const upset = list.filter((o) => wrongHome(o, { fish: all, env }) && !wrongHome(o, { fish: list, env }));
  if (upset.length) out.push(`It would get too busy for ${nameList(upset)}, who would slowly die.`);
  if (sp.wishes === 'alone' && list.length) out.push(`${name} wants a tank to itself. It will be unhappy here, but in no danger.`);
  if (list.length === 1 && spOf(list[0]).wishes === 'alone') out.push(`${list[0].name} loves having this tank to itself, and would stop giving double treasure.`);
  return out;
}

/** The same for a whole group moving to tank `i` together: one sentence per problem. */
export function groupRisks(state, group, i) {
  const list = fishIn(state, i).filter((f) => !group.includes(f)), all = [...list, ...group], env = envIn(state, i), out = [];
  const together = (a, b) => group.includes(a) || group.includes(b), kinds = (fish) => [...new Set(fish.map((f) => f.speciesId))].map((id) => fish.filter((f) => f.speciesId === id));
  for (const [hs, does, end] of [[all.filter((f) => spOf(f).hunts), 'eat', '.'], [all.filter((f) => spOf(f).harms), 'hurt', ', but never kill them.']]) {
    for (const same of kinds(hs)) {
      const prey = all.filter((o) => same.some((h) => together(h, o) && (does === 'eat' ? canEat(h, o, all, true) : canHurt(h, o))));
      if (prey.length) out.push(`${nameList(same)} will ${does} ${nameList(prey)}${end}`);
    }
  }
  const lost = all.filter((f) => wrongHome(f, { fish: all, env }) && (group.includes(f) || !wrongHome(f, { fish: list, env })));
  for (const same of kinds(lost)) out.push(`${nameList(same)} would slowly die there. ${wrongHome(same[0], { fish: all, env })}.`);
  const alone = all.filter((f) => spOf(f).wishes === 'alone' && all.length > 1);
  if (alone.length) out.push(`${nameList(alone)} would rather live alone, but would be in no danger.`);
  return out;
}

/** The best other tank with room where nothing goes wrong, or -1. */
export function betterTank(state, who, not = activeIndex(state)) {
  let best = -1, bestScore = -Infinity;
  for (let i = 0; i < tankCount(state); i++) {
    if (i === not || tankFull(state, i) || fishIn(state, i).includes(who) || joinRisks(state, who, i).length) continue;
    const list = fishIn(state, i), score = (list.some((f) => kindOf(f) === kindOf(who)) ? 1000 : 0) - list.length;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  return best;
}

/** Fish in tank `i` that would start to die if its water became `env`. */
export const harmedBy = (state, i, env) => fishIn(state, i).filter((f) => wrongHome(f, { fish: fishIn(state, i), env }) && !wrongHome(f, { fish: fishIn(state, i), env: envIn(state, i) }));

/**
 * What it takes to make tank `i` right for `who`: { env, buy, price }, or null
 * when the water isn't the (only) problem or someone living there needs it as it is.
 */
export function refit(state, who, i) {
  const want = envNeeds(spOf(who)), env = envIn(state, i);
  if (!env || !envMissing(want, env)) return null;
  const plan = envFor(want, env);
  if (harmedBy(state, i, plan.env).length) return null;
  const stub = { ...state, activeTank: 0, env: plan.env, fish: fishIn(state, i) };
  return joinRisks(stub, who, 0).length ? null : plan;
}

/** Hunters in this tank that would eat babies of `f`. */
export function babyEaters(state, f) {
  const baby = { speciesId: f.speciesId, growth: 0 };
  return state.fish.filter((h) => canEat(h, baby, state.fish, true));
}

// ---------- hunting, shocks and poison ----------

export const PEACE_SEC = 20;      // after opening the game or switching tanks
const FIRST_HUNT = [4, 6], NEXT_HUNT = [17, 23];
export const HURT_FLOOR = 30;     // shocks and poison stop here
const hurt = (f, amount) => { if (f.health > HURT_FLOOR) f.health = Math.max(HURT_FLOOR, f.health - amount); };

export class CompanySystem {
  constructor(game) {
    this.game = game;
    game.company = this;
    this.zaps = [];
    this.reset();
    game.systems.push(this);
    game.events.on('state:loaded', () => this.reset());
    game.drawAboveFish.push((ctx, t) => this.draw(ctx, t));
    game.drawBehindFish.push((ctx, t) => this.drawPoison(ctx, t));
  }

  reset() { this.peace = PEACE_SEC; this.zaps = []; this.poisonT = 0; }

  /** Nobody hunts while the player can't act. */
  get blocked() {
    const g = this.game;
    return !!(g.minigames?.running || g.decorate?.active || document.querySelector('.overlay'));
  }

  stopHunt(h) {
    const m = h.m, prey = this.game.fishById(m.huntId);
    if (prey?.m?.goalBy === 'flee') { prey.m.goal = null; prey.m.goalBy = null; }
    if (m.goalBy === 'hunt') { m.goal = null; m.goalBy = null; }
    m.huntId = null; m.gape = 0;
  }

  update(dt) {
    const st = this.game.state;
    for (let i = this.zaps.length - 1; i >= 0; i--) if ((this.zaps[i].t += dt) > 0.5) this.zaps.splice(i, 1);
    const dangerous = st.fish.filter((f) => f.m && (spOf(f).hunts || spOf(f).harms));
    if (!dangerous.length) return;
    if (this.blocked) { for (const f of dangerous) if (f.m.huntId) this.stopHunt(f); return; }
    if (this.peace > 0) { this.peace -= dt; return; }
    this.poisonT -= dt;
    const poison = this.poisonT <= 0;
    if (poison) this.poisonT = 1;
    for (const f of dangerous) {
      if (!st.fish.includes(f)) continue; // eaten a moment ago
      const sp = spOf(f);
      if (sp.hunts) this.hunt(f, dt);
      if (sp.harms?.kind === 'shock') this.shock(f, sp.harms, dt);
      if (sp.harms?.kind === 'poison' && poison) for (const o of st.fish) if (canHurt(f, o) && this.near(f, o, sp.harms.reach)) { hurt(o, sp.harms.damage); o.m.pulse = Math.max(o.m.pulse, 0.4); }
    }
  }

  near(a, b, r) { return Math.hypot(a.m.x - b.m.x, a.m.y - b.m.y) < r; }

  hunt(h, dt) {
    const st = this.game.state, m = h.m;
    if (m.huntId) {
      const prey = this.game.fishById(m.huntId);
      if (!prey?.m || m.goalBy !== 'hunt' || prey.m.goalBy === 'court' || !canEat(h, prey, st.fish)) { this.stopHunt(h); return; }
      this.chase(h, prey, dt);
      return;
    }
    if (m.goalBy === 'court') return;
    const taken = new Set(st.fish.map((f) => f.m?.huntId).filter(Boolean));
    const food = st.fish.filter((o) => o.m && o.m.goalBy !== 'court' && !taken.has(o.id) && canEat(h, o, st.fish));
    if (!food.length) { if (!(m.huntT > FIRST_HUNT[0])) m.huntT = rand(...FIRST_HUNT); return; }
    m.huntT = (m.huntT ?? rand(...FIRST_HUNT)) - dt;
    if (m.huntT > 0) return;
    const prey = food.reduce((a, b) => (Math.hypot(b.m.x - m.x, b.m.y - m.y) < Math.hypot(a.m.x - m.x, a.m.y - m.y) ? b : a));
    m.huntId = prey.id; m.chaseT = 0; m.goalBy = 'hunt'; m.trick = null; m.foodId = 0;
    this.chase(h, prey, 0);
  }

  chase(h, prey, dt) {
    const m = h.m, p = prey.m, W = this.game.renderer.worldW;
    m.chaseT += dt;
    // the hunter gets faster and faster, so a chase never lasts long
    m.goal = { x: p.x, y: p.y, speed: (2.2 + m.chaseT * 0.9) * Math.max(1, 60 / spOf(h).speed) };
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    m.gape = clamp(1.3 - d / 220, 0, 1);
    if (!p.goal || p.goalBy === 'flee' || p.goalBy === 'sleep' || p.goalBy === 'sulk') {
      const away = Math.atan2(p.y - m.y, p.x - m.x);
      p.goalBy = 'flee';
      p.goal = { x: clamp(p.x + Math.cos(away) * 240, 90, W - 90), y: clamp(p.y + Math.sin(away) * 160, SWIM_TOP + 20, SWIM_BOTTOM - 10), speed: 1.7 };
    }
    if (d < 34 * m.size + 14 * p.size || m.chaseT > 12) this.eat(h, prey);
  }

  eat(h, prey) {
    const g = this.game, p = prey.m, st = g.state;
    this.stopHunt(h);
    h.m.huntT = rand(...NEXT_HUNT);
    h.m.pulse = 1; h.m.pause = 0.5;
    h.hunger = Math.max(0, h.hunger - 45);
    for (let i = 0; i < 14; i++) g.particles.spawnBubble(p.x + rand(-28, 28), p.y + rand(-18, 18), rand(3, 9), i * 0.03);
    g.removeFish(prey);
    st.stats.eaten = (st.stats.eaten || 0) + 1;
    g.toasts.show(`${h.name} the ${spOf(h).name} ate ${prey.name}!${st.stats.eaten === 1 ? ' Move one of them to another tank, or star a fish to protect it.' : ''}`, { icon: 'sad', tone: 'sad', ms: 6000, kind: 'danger' });
    g.events.emit('fish:eaten', prey, h);
    g.events.emit('save:request');
  }

  shock(f, harms, dt) {
    const m = f.m;
    const hit = this.game.state.fish.filter((o) => o.m && canHurt(f, o) && this.near(f, o, harms.reach));
    m.zapT = (m.zapT ?? rand(3, harms.every)) - dt;
    if (m.zapT > 0 || !hit.length) return;
    m.zapT = harms.every * rand(0.8, 1.2);
    for (const o of hit) { hurt(o, harms.damage); o.m.pulse = 1; this.zaps.push({ a: f, b: o, t: 0, seed: rand(0, 9) }); }
    this.game.events.emit('fish:shocked', f, hit);
  }

  draw(ctx) {
    for (const z of this.zaps) {
      if (!z.a.m || !z.b.m) continue;
      const { x: x0, y: y0 } = z.a.m, { x: x1, y: y1 } = z.b.m, n = 7, k = 1 - z.t / 0.5;
      ctx.save();
      ctx.globalAlpha = k; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let i = 1; i <= n; i++) {
        const j = i === n ? 0 : Math.sin(z.seed * 7 + i * 5.3 + Math.floor(z.t * 14) * 2.7) * 20;
        ctx.lineTo(x0 + (x1 - x0) * i / n + j * 0.4, y0 + (y1 - y0) * i / n + j);
      }
      ctx.strokeStyle = 'rgba(255,240,140,0.55)'; ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
  }

  /** A faint green haze shows how far a stinger's poison reaches. */
  drawPoison(ctx, t) {
    for (const f of this.game.state?.fish || []) {
      const h = spOf(f).harms;
      if (h?.kind !== 'poison' || !f.m || !this.game.state.fish.some((o) => canHurt(f, o))) continue;
      const r = h.reach * (0.96 + 0.04 * Math.sin(t * 1.5));
      ctx.save(); ctx.translate(f.m.x, f.m.y); ctx.scale(r, r);
      if (!this.haze) { this.haze = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1); this.haze.addColorStop(0, 'rgba(150,220,90,0.26)'); this.haze.addColorStop(1, 'rgba(150,220,90,0)'); }
      ctx.fillStyle = this.haze; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}
