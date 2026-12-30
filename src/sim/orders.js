/**
 * Customer orders: three wishes are always waiting, plus one dream order that
 * takes several generations to breed. An order is a list of conditions a
 * grown, healthy fish has to meet. It pays a multiple of the fish's normal
 * price, by how rarely an ordinary fish would fit. No time limits.
 *
 * state.orders = { list, dream, points: { customer: n }, gifts: [customer], swapAt, dreamAt, done, mail }
 * order = { id, who, ask, want: [condition], mult, p } (the dream order: { …, dream: true, coins, pearls })
 * condition = { k: 'sp', v: species } | { k: 'sex', v } | { k: 'stat', v, n: at least }
 *   | { k: 'mark', v, c: colour, n: stripes } | { k: 'look', v: gene, d: 1 | -1 }
 */
import { SPECIES, SPECIES_BY_ID, isDemanding } from '../data/species.js';
import { CUSTOMERS, CUSTOMER_BY_ID, heartsOf } from '../data/customers.js';
import { earn, fishSaleValue } from '../data/economy.js';
import { ownStats, speciesStats, STAT_NAMES } from '../data/stats.js';
import { wildGenes, traits, stripeCount, showsLook, LOOKS, COUNT, MARKS, TINTS, hasGenes } from './genes.js';
import { markColour } from '../render/geneArt.js';
import { allFish, tankOfFish } from './tanks.js';
import { recordOf, fishOf, normalizeRecord } from './family.js';
import { bestBuddy } from './buddy.js';

export const ORDER_LEVEL = 5;
export const SWAP_MS = 5 * 60e3, DREAM_SWAP_MS = 24 * 3600e3;
const OPEN = 3, MAIL_KEPT = 30, MAIL_WAIT = [8 * 60e3, 30 * 60e3];
/** Looks that can be ordered (colour turns are too vague to ask for). */
const ASKED = ['size', 'eye', 'finSize', 'tailSize', 'shape', 'light'];

let count = 0;
const newId = () => `o${Date.now().toString(36)}${(count++).toString(36)}`;
const pickOne = (r, list) => list[Math.floor(r() * list.length)];

// ---------- conditions ----------

export function meets(c, f) {
  const sp = SPECIES_BY_ID[f.speciesId], T = traits(f);
  if (c.k === 'sp') return f.speciesId === c.v;
  if (c.k === 'sex') return f.sex === c.v;
  if (c.k === 'stat') return ownStats(f)[c.v] >= c.n;
  if (c.k === 'look') return showsLook(f.speciesId, c.v) && T[c.v] * c.d >= LOOKS[c.v][2];
  return T.mark === c.v && (!c.n || stripeCount(T) === c.n) && (!c.c || markColour(sp, f) === c.c);
}
const PARTS = { belly: 'belly', back: 'back', tail: 'rear' };
/** A condition in words, the same ones the fish panel uses. */
export function wantText(c) {
  if (c.k === 'sp') return SPECIES_BY_ID[c.v].name;
  if (c.k === 'sex') return c.v === 'm' ? 'Male' : 'Female';
  if (c.k === 'stat') return `${STAT_NAMES[c.v]} ${c.n} or more`;
  if (c.k === 'look') { const t = LOOKS[c.v][c.d > 0 ? 0 : 1]; return t[0].toUpperCase() + t.slice(1); }
  const t = c.v === 'stripes' ? [c.n ? COUNT[c.n] : '', c.c || '', 'stripes'].filter(Boolean).join(' ') : `${c.c || 'coloured'} ${PARTS[c.v]}`;
  return t[0].toUpperCase() + t.slice(1);
}

/** Why this fish can't be handed over at all, or null. */
export function notForSale(f, buddyId = null) {
  if (SPECIES_BY_ID[f.speciesId].noSell || !f.genes) return 'is family';
  if (f.starred) return 'is protected';
  if (f.id === buddyId) return 'is your best buddy';
  if (f.growth < 1) return 'is still growing';
  return f.illness || f.health < 70 ? 'is not well' : null;
}

/** What an order pays for this fish. */
export function payFor(o, f) {
  const v = fishSaleValue(f);
  return o.dream ? { coins: Math.max(o.coins, v.coins * 2), pearls: o.pearls + v.pearls } : { coins: Math.round(v.coins * o.mult), pearls: v.pearls };
}
export const orderXp = (o) => (o.dream ? 250 : Math.round(8 + 8 * o.mult));
const pointsFor = (o) => (o.dream ? 5 : o.p > 0.06 ? 1 : o.p > 0.02 ? 2 : 3);

/** Your fish for an order: { fits: [fish, best paid first], near: [{ f, n }] } where n of the conditions are met. */
export function candidates(state, o) {
  const buddy = bestBuddy(state)?.id, fits = [], near = [];
  for (const f of allFish(state)) {
    if (notForSale(f, buddy)) continue;
    const n = o.want.filter((c) => meets(c, f)).length;
    if (n === o.want.length) fits.push(f); else if (n) near.push({ f, n });
  }
  fits.sort((a, b) => payFor(o, b).coins - payFor(o, a).coins);
  const sp = o.want.find((c) => c.k === 'sp');
  near.sort((a, b) => (sp ? (b.f.speciesId === sp.v) - (a.f.speciesId === sp.v) : 0) || b.n - a.n || fishSaleValue(b.f).coins - fishSaleValue(a.f).coins);
  return { fits, near: near.slice(0, 3) };
}

// ---------- making orders ----------

/** Species an order may be about: what the shop sells you, and what you own as a pair. */
export function orderSpecies(state) {
  const mine = allFish(state), pair = (id) => ['m', 'f'].every((s) => mine.some((f) => f.speciesId === id && f.sex === s));
  return SPECIES.filter((sp) => hasGenes(sp.id) && !sp.secret && ((!sp.breedingOnly && !isDemanding(sp) && sp.unlockLevel <= state.player.level) || pair(sp.id)));
}

const wild = (r, sp) => ({ speciesId: sp.id, sex: r() < 0.5 ? 'm' : 'f', genes: wildGenes(r), growth: 1, health: 100, morph: 0, shiny: false });

/** Everything a customer could ask for so that this fish fits: [{ c, w }] with weights from their taste. */
function wishesOf(f, taste) {
  const T = traits(f), S = ownStats(f), base = speciesStats(SPECIES_BY_ID[f.speciesId]), out = [], add = (c, key, w = 1) => out.push({ c, w: w * (1 + (taste[key] || 0)) });
  for (const id of Object.keys(STAT_NAMES)) if (S[id] >= base[id] + 3) add({ k: 'stat', v: id, n: S[id] }, `stat:${id}`);
  if (T.mark !== 'none') {
    const c = markColour(SPECIES_BY_ID[f.speciesId], f), key = `mark:${T.mark}`;
    add({ k: 'mark', v: T.mark, c }, key);
    if (T.mark === 'stripes') { add({ k: 'mark', v: 'stripes', n: stripeCount(T) }, key, 0.7); add({ k: 'mark', v: 'stripes', c, n: stripeCount(T) }, key, 0.4); add({ k: 'mark', v: 'stripes' }, key, 0.3); }
  }
  // (never the opposite of what they love: Pip doesn't want small eyes)
  const against = (id) => { const s = T[id] > 0 ? '-' : '+', o = T[id] > 0 ? '+' : '-'; return (taste[`look:${id}${s}`] || 0) > (taste[`look:${id}${o}`] || 0); };
  for (const id of ASKED) if (Math.abs(T[id]) >= LOOKS[id][2] && showsLook(f.speciesId, id) && !against(id)) add({ k: 'look', v: id, d: Math.sign(T[id]) }, `look:${id}${T[id] > 0 ? '+' : '-'}`);
  add({ k: 'sex', v: f.sex }, 'sex', 0.5);
  return out;
}
function weighted(r, list) {
  let x = r() * list.reduce((s, e) => s + e.w, 0);
  for (const e of list) if ((x -= e.w) <= 0) return e;
  return list[list.length - 1];
}

/** How rare a fitting ordinary fish is for a customer with this many hearts. */
const TARGET = [0.15, 0.1, 0.06, 0.036, 0.022, 0.013];
export const multFor = (p) => Math.round(10 * Math.max(2, Math.min(5, 2 + 3 * Math.log(p / 0.2) / Math.log(0.005 / 0.2)))) / 10;

/**
 * A new order. Every wish is copied from a real, randomly made fish, so it can
 * always be fulfilled; `p` is the share of ordinary fish that would fit.
 */
export function makeOrder(state, who, r = Math.random) {
  const pool = orderSpecies(state), me = CUSTOMER_BY_ID[who], hearts = heartsOf(state.orders?.points?.[who]), target = TARGET[hearts];
  // a certain species (more often a newer one), or any fish at all
  const by = [...pool].sort((a, b) => a.unlockLevel - b.unlockLevel), one = r() < 0.65 ? by[Math.floor(by.length * Math.sqrt(r()))] : null;
  const sample = Array.from({ length: 300 }, () => wild(r, one || pickOne(r, pool)));
  let best = null;
  for (let k = 0; k < 24; k++) {
    let wishes = wishesOf(sample[k], me.taste);
    const want = one ? [{ k: 'sp', v: one.id }] : [], n = one ? 1 + (r() < 0.3 + hearts * 0.14) : 2 + (r() < hearts * 0.14);
    for (let i = 0; i < n && wishes.length; i++) {
      const { c } = weighted(r, wishes);
      want.push(c); wishes = wishes.filter((w) => w.c.k !== c.k || (c.k === 'look' && w.c.v !== c.v));
    }
    if (!want.some((c) => c.k !== 'sp' && c.k !== 'sex')) continue;
    const p = sample.filter((f) => want.every((c) => meets(c, f))).length / sample.length;
    const off = Math.abs(Math.log(p / target));
    if (!best || off < best.off) best = { want, p, off };
  }
  return best && { id: newId(), who, ask: Math.floor(r() * me.ask.length), want: best.want, p: best.p, mult: multFor(best.p) };
}

export const DREAM_STAT = 18;            // points above the species: about six careful generations
/** The dream order: a strong stat and a coloured marking on one species. */
export function makeDream(state, who, r = Math.random) {
  const pool = orderSpecies(state).sort((a, b) => a.sellBase - b.sellBase), me = CUSTOMER_BY_ID[who];
  for (let k = 0; k < 40; k++) {
    const sp = pool[Math.floor(pool.length * (0.4 + 0.6 * r()))], base = speciesStats(sp), stats = Object.keys(STAT_NAMES).filter((id) => base[id] + DREAM_STAT <= 98);
    // a marking and colour that turn up now and then, so nobody hunts for one in a thousand
    const looks = Array.from({ length: 150 }, () => wild(r, sp)).filter((x) => traits(x).mark !== 'none'), look = (x) => traits(x).mark + markColour(sp, x);
    const f = looks.find((x) => looks.filter((y) => look(y) === look(x)).length >= 6);
    if (!stats.length || !f) continue;
    const id = stats.find((s) => me.taste[`stat:${s}`]) || pickOne(r, stats), T = traits(f);
    return { id: newId(), who, dream: true, ask: Math.floor(r() * me.ask.length), p: 0, mult: 10, want: [{ k: 'sp', v: sp.id }, { k: 'stat', v: id, n: base[id] + DREAM_STAT }, { k: 'mark', v: T.mark, c: markColour(sp, f) }],
      coins: Math.max(1500, earn(sp.sellBase * 10)), pearls: 15 };
  }
  return null;
}

// ---------- the board ----------

export const emptyOrders = () => ({ list: [], dream: null, points: {}, gifts: [], swapAt: 0, dreamAt: 0, done: 0, mail: [] });

/** Fill empty places on the board. Each customer has one order at a time. */
export function fillBoard(state, r = Math.random, not = null) {
  if (state.player.level < ORDER_LEVEL) return false;
  const B = (state.orders ||= emptyOrders());
  let made = false;
  const someone = () => { const busy = [...B.list.map((o) => o.who), B.dream?.who, not], free = CUSTOMERS.filter((c) => !busy.includes(c.id)); return pickOne(r, free).id; };
  while (B.list.length < OPEN) { const o = makeOrder(state, someone(), r); if (!o) break; B.list.push(o); made = true; }
  if (!B.dream && state.player.level >= ORDER_LEVEL + 3 && (B.dream = makeDream(state, someone(), r))) made = true;
  return made;
}

export const letterDue = (m, now = Date.now()) => m.at <= now;

export class OrderSystem {
  constructor(game) {
    this.game = game; game.orders = this; game.systems.push(this);
    this.t = 0; this.told = null;
    for (const e of ['state:loaded', 'level:up']) game.events.on(e, () => { this.told = null; if (fillBoard(this.state) && e === 'level:up' && this.state.player.level === ORDER_LEVEL) game.toasts.show('Customers are asking for special fish! See Play → Orders.', { icon: 'heart', tone: 'good', go: 'play:orders' }); this.badge(); });
    for (const e of ['fish:grew', 'fish:moved', 'fish:sold', 'fish:cured']) game.events.on(e, () => { this.t = Math.max(this.t, 9); });
  }
  get state() { return this.game.state; }
  get board() { return this.state.orders; }

  update(dt) {
    this.t += dt;
    if (this.t > 10) { this.t = 0; fillBoard(this.state); this.badge(); }
  }

  unread() { return (this.board?.mail || []).filter((m) => !m.read && letterDue(m)); }
  /** Orders you could hand over right now. */
  ready() { const B = this.board; return B ? [...B.list, B.dream].filter((o) => o && candidates(this.state, o).fits.length) : []; }

  badge() {
    if (!this.board) return;
    const letters = this.unread().length, ready = this.ready();
    this.on = letters > 0 || ready.length > 0;
    this.game.play?.setTabBadge('orders', this.on);
    this.game.quests?.syncBadge();
    if (letters && letters > (this.letters || 0)) this.game.toasts.show(`A letter from ${CUSTOMER_BY_ID[this.unread().at(-1).who].name}! See Play → Orders.`, { icon: 'heart', topic: 'letter' });
    this.letters = letters;
    // tell once when a dream order can be fulfilled
    const d = this.board.dream;
    if (d && ready.includes(d) && this.told !== d.id) { this.told = d.id; this.game.toasts.show('You have bred a dream fish! Someone is waiting for it in Play → Orders.', { icon: 'star', tone: 'good', topic: 'dream' }); }
  }

  swapLeft(now = Date.now()) { return Math.max(0, Math.min(SWAP_MS, (this.board.swapAt || 0) - now)); }
  dreamLeft(now = Date.now()) { return Math.max(0, Math.min(DREAM_SWAP_MS, (this.board.dreamAt || 0) - now)); }
  /** Another dream order, once a day. */
  swapDream() {
    const B = this.board, old = B.dream;
    if (!old || this.dreamLeft() > 0) return false;
    B.dream = null;
    fillBoard(this.state, Math.random, old.who);
    B.dream ||= old;
    B.dreamAt = Date.now() + DREAM_SWAP_MS;
    this.game.events.emit('save:request');
    this.badge();
    return true;
  }
  swap(id) {
    const B = this.board, i = B.list.findIndex((o) => o.id === id);
    if (i < 0 || this.swapLeft() > 0) return false;
    const [old] = B.list.splice(i, 1);
    fillBoard(this.state, Math.random, old.who);
    B.list.splice(i, 0, B.list.pop());            // the new one takes the same place
    B.swapAt = Date.now() + SWAP_MS;
    this.game.events.emit('save:request');
    this.badge();
    return true;
  }

  /** Hand a fish over. Returns { pay, xp, hearts, gift } or null. */
  deliver(id, f) {
    const g = this.game, st = this.state, B = this.board, o = [...B.list, B.dream].find((x) => x?.id === id);
    if (!o || tankOfFish(st, f) < 0 || notForSale(f, bestBuddy(st)?.id) || !o.want.every((c) => meets(c, f))) return null;
    const pay = payFor(o, f), xp = orderXp(o), who = CUSTOMER_BY_ID[o.who], before = heartsOf(B.points[o.who]);
    if (!g.takeAway(f)) return null;
    st.player.coins += pay.coins; st.player.pearls += pay.pearls;
    st.stats.earned += pay.coins; st.stats.orders = (st.stats.orders || 0) + 1;
    B.done++; B.points[o.who] = (B.points[o.who] || 0) + pointsFor(o);
    const hearts = heartsOf(B.points[o.who]);
    let gift = null;
    if (hearts >= 5 && !B.gifts.includes(o.who)) { gift = who.gift; B.gifts.push(o.who); st.decorStore[gift] = (st.decorStore[gift] || 0) + 1; }
    B.mail.push({ id: o.id, who: o.who, f: recordOf(f), at: Date.now() + MAIL_WAIT[0] + Math.random() * (MAIL_WAIT[1] - MAIL_WAIT[0]), text: Math.floor(Math.random() * who.thanks.length), read: false });
    B.mail.splice(0, Math.max(0, B.mail.length - MAIL_KEPT));
    const i = B.list.indexOf(o);
    if (i >= 0) { B.list.splice(i, 1); fillBoard(st, Math.random, o.who); B.list.splice(i, 0, B.list.pop()); } else { B.dream = null; fillBoard(st, Math.random, o.who); }
    g.xp(xp);
    g.events.emit('order:done', o, f, pay);
    g.events.emit('save:request');
    this.badge();
    return { pay, xp, hearts, more: hearts > before, gift, who };
  }
}

/** A letter ready to show: { who, name, text, fish }. */
export function letterOf(m) {
  const who = CUSTOMER_BY_ID[m.who], fish = fishOf(m.f, m.id);
  return { who, fish, text: who.thanks[m.text % who.thanks.length].replaceAll('{name}', fish.name) };
}

// ---------- saves ----------

const OK = {
  sp: (c) => !!SPECIES_BY_ID[c.v] && !SPECIES_BY_ID[c.v].secret,
  sex: (c) => c.v === 'm' || c.v === 'f',
  stat: (c) => !!STAT_NAMES[c.v] && Number.isFinite(c.n) && c.n <= 100,
  mark: (c) => MARKS.indexOf(c.v) > 0 && (c.c === undefined || TINTS.some((t) => t[0] === c.c)) && (c.n === undefined || (c.v === 'stripes' && c.n >= 2 && c.n <= 8)),
  look: (c) => ASKED.includes(c.v) && (c.d === 1 || c.d === -1),
};
function normalizeOrder(o, dream) {
  if (!o || !CUSTOMER_BY_ID[o.who] || typeof o.id !== 'string' || !Array.isArray(o.want) || !o.want.length || o.want.length > 4 || !o.want.every((c) => c && OK[c.k]?.(c))) return null;
  const n = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const out = { id: o.id.slice(0, 24), who: o.who, ask: Math.floor(n(o.ask, 0, 9, 0)), want: o.want.map(({ k, v, c, n: m, d }) => ({ k, v, ...(c !== undefined && { c }), ...(m !== undefined && { n: m }), ...(d !== undefined && { d }) })), p: n(o.p, 0, 1, 0.1), mult: n(o.mult, 2, 10, 2) };
  return dream ? { ...out, dream: true, coins: Math.round(n(o.coins, 0, 50000, 1500)), pearls: Math.round(n(o.pearls, 0, 50, 15)) } : { ...out, mult: Math.min(5, out.mult) };
}
export function normalizeOrders(src) {
  const out = emptyOrders();
  if (!src || typeof src !== 'object') return out;
  out.list = (Array.isArray(src.list) ? src.list : []).map((o) => normalizeOrder(o)).filter(Boolean).slice(0, OPEN);
  out.dream = normalizeOrder(src.dream, true);
  for (const c of CUSTOMERS) { const v = src.points?.[c.id]; if (Number.isInteger(v) && v > 0) out.points[c.id] = Math.min(9999, v); }
  out.gifts = CUSTOMERS.map((c) => c.id).filter((id) => Array.isArray(src.gifts) && src.gifts.includes(id));
  out.swapAt = Number.isFinite(src.swapAt) ? src.swapAt : 0;
  out.dreamAt = Number.isFinite(src.dreamAt) ? src.dreamAt : 0;
  out.done = Number.isInteger(src.done) && src.done > 0 ? src.done : 0;
  out.mail = (Array.isArray(src.mail) ? src.mail : []).slice(-MAIL_KEPT).map((m) => {
    const f = m && CUSTOMER_BY_ID[m.who] && normalizeRecord(m.f, String(m.id));
    return f ? { id: String(m.id).slice(0, 24), who: m.who, f, at: Number.isFinite(m.at) ? m.at : 0, text: Number.isInteger(m.text) && m.text >= 0 ? m.text : 0, read: !!m.read } : null;
  }).filter(Boolean);
  return out;
}
