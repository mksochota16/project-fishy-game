/**
 * "My fish": every fish in every tank on one page, with sorting, filters, and
 * moving or selling several at once. Other pages: the best couples to breed
 * (the breeding helper) and the record holders.
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { confirmDialog, choiceDialog } from './dialogs.js';
import { drawPortrait } from './portrait.js';
import { priceHtml } from './shopTabs.js';
import { openFamilyTree } from './familyTree.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { fishSaleValue } from '../data/economy.js';
import { ownStats, STAT_NAMES } from '../data/stats.js';
import { traits, MARK_NAMES } from '../sim/genes.js';
import { allFish, activeIndex, tankCount, tankFishCap, tankUsed, tankView, tankOfFish } from '../sim/tanks.js';
import { fishSize, sizeCm, formatDuration, stageOf, STAGE_LABEL, HUNGRY_AT } from '../sim/fish.js';
import { breedStatus, shortReason } from '../sim/breeding.js';
import { wrongHome, groupRisks } from '../sim/company.js';
import { starValue, starsHtml } from '../data/stars.js';
import { bestBuddy } from '../sim/buddy.js';
import { GOALS, pairSpecies, bestPairs } from '../sim/matchmaker.js';
import { RECORDS, fishOf } from '../sim/family.js';

const stat = (id) => ({ label: STAT_NAMES[id], key: (x) => -x.stats[id], show: (x) => `${STAT_NAMES[id]} ${x.stats[id]}` });
/** Ways to sort. `show` is the line on the card. */
export const SORTS = {
  tank: { label: 'Tank', key: (x) => x.tank, show: null },
  name: { label: 'Name', key: (x) => x.f.name.toLowerCase(), show: null },
  species: { label: 'Species', key: (x) => x.sp.name, show: null },
  stars: { label: 'Star value', key: (x) => -(x.iv?.pct ?? -1), show: null },
  speed: stat('speed'), agility: stat('agility'), stamina: stat('stamina'),
  size: { label: 'Size', key: (x) => -fishSize(x.f), show: (x) => `${sizeCm(x.f)} cm` },
  age: { label: 'Age', key: (x) => -x.f.ageSec, show: (x) => `Age ${formatDuration(x.f.ageSec)}` },
  price: { label: 'Price', key: (x) => -(x.value.coins + x.value.pearls * 400), show: null },
  friend: { label: 'Friendship', key: (x) => -x.f.friendship, show: null },
};
/** What can be shown. */
export const SHOWS = {
  all: ['All fish', () => true],
  help: ['Needs help', (x) => x.help],
  adult: ['Adults', (x) => x.f.growth >= 1],
  young: ['Young ones', (x) => x.f.growth < 1],
  m: ['Males', (x) => x.f.sex === 'm'],
  f: ['Females', (x) => x.f.sex === 'f'],
  ready: ['Ready to breed', (x) => x.ready],
  star: ['Protected', (x) => x.f.starred],
  ...Object.fromEntries(['0 stars', '1 star', '2 stars', '3 stars', 'Perfect'].map((name, n) => [`iv${n}`, [name, (x) => x.iv?.stars === n]])),
  shiny: ['Shiny', (x) => x.f.shiny],
  ...Object.fromEntries(Object.entries(MARK_NAMES).map(([id, name]) => [`mark-${id}`, [`With ${name}`, (x) => traits(x.f).mark === id]])),
};

/** Why a fish can't be sold together with others, or null. */
export function bulkLocked(f, buddyId = null) {
  if (SPECIES_BY_ID[f.speciesId].noSell) return 'is family';
  if (f.starred) return 'is protected';
  return f.id === buddyId ? 'is your best buddy' : null;
}

/** Everything the list needs to know about each fish. */
export function fishRows(st) {
  const buddy = bestBuddy(st)?.id, rows = [];
  for (let i = 0; i < tankCount(st); i++) {
    const tank = tankView(st, i);
    for (const f of tank.fish) {
      const wrong = wrongHome(f, tank), ill = !!f.illness, hungry = f.hunger >= HUNGRY_AT, weak = f.health < 70;
      rows.push({ f, tank: i, sp: SPECIES_BY_ID[f.speciesId], stats: ownStats(f), iv: starValue(f), value: fishSaleValue(f), wrong, ill, hungry, weak,
        help: !!wrong || ill || hungry || weak, ready: breedStatus(f).ready, locked: bulkLocked(f, buddy) });
    }
  }
  return rows;
}

/** Things to know before selling a group. */
export function saleNotes(st, group) {
  const out = [], count = (list, word) => `${list.length === 1 ? list[0].name : `${list.length} of them`} ${list.length === 1 ? 'is' : 'are'} ${word}.`;
  const rare = (r) => group.filter((f) => SPECIES_BY_ID[f.speciesId].rarity === r), shiny = group.filter((f) => f.shiny);
  if (shiny.length) out.push(count(shiny, 'shiny'));
  for (const r of ['legendary', 'mythic']) if (rare(r).length) out.push(count(rare(r), r));
  const all = allFish(st), left = all.filter((f) => !group.includes(f));
  if (!left.length) out.push('These are all your fish. Your tanks will be empty.');
  const gone = [], last = [];
  for (const id of new Set(group.map((f) => f.speciesId))) {
    const name = SPECIES_BY_ID[id].name, mine = left.filter((f) => f.speciesId === id);
    if (!mine.length) gone.push(name);
    else for (const [s, word] of [['m', 'male'], ['f', 'female']]) if (group.some((f) => f.speciesId === id && f.sex === s) && !mine.some((f) => f.sex === s)) last.push(`${word} ${name}`);
  }
  if (gone.length && left.length) out.push(`You would have no ${gone.join(', ')} left.`);
  if (last.length) out.push(`You would have no ${last.join(', ')} left to breed with.`);
  return out;
}

const option = (v, text, on) => { const o = document.createElement('option'); o.value = v; o.textContent = text; o.selected = on; return o; };

export class FishManager extends SidePanel {
  constructor(game) {
    super(game, { className: 'manager-panel', title: 'My fish', wide: true });
    this.liveMs = 2000;
    this.page = 'fish'; this.sort = 'tank'; this.show = 'all'; this.tank = 'all'; this.species = 'all';
    this.pairOf = null; this.goal = 'stars'; // the breeding helper
    this.mode = null;                  // null | 'move' | 'sell'
    this.ticked = new Set();
    this.head.innerHTML = `<div class="seg" role="tablist" aria-label="My fish">
      <button role="tab" data-page="fish">Fish</button><button role="tab" data-page="pairs">Best pairs</button><button role="tab" data-page="records">Records</button></div>`;
    this.head.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { this.page = b.dataset.page; this.setMode(null); }));
    this.foot = document.createElement('div');
    this.foot.className = 'fm-foot';
    this.el.appendChild(this.foot);
    game.hud.addNav('fish', 'My fish', ICONS.fishes, () => (this.view === 'full' ? this.toggle() : this.unfold()), 'collection');
    // the list, the list beside the fish panel, or folded away behind a tab
    this.view = 'full';
    this.away = null;                  // how to come back after a game
    this.foldBtn = this.edgeButton('fm-fold', '›', 'Hide the list to see the tank', () => this.fold());
    this.tab = this.edgeButton('fm-tab', '‹ My fish', 'Back to My fish', () => this.unfold());
    this.el.querySelector('.panel-close').addEventListener('click', () => game.panel?.close());
    game.events?.on('minigame:ended', () => setTimeout(() => this.comeBack(), 0));
    this.eye = 'IntersectionObserver' in window ? new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) { this.eye.unobserve(e.target); e.target.paint(); }
    }, { root: this.el, rootMargin: '200px' }) : null;
  }

  edgeButton(cls, text, label, fn) {
    const b = document.createElement('button');
    b.className = cls; b.textContent = text; b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', fn);
    document.body.appendChild(b);
    return b;
  }

  open() { this.mode = null; this.ticked.clear(); this.away = null; this.setView('full'); super.open(); }
  close() { super.close(); this.setView('full'); }
  onClose() { this.eye?.disconnect(); this.body.innerHTML = ''; }

  get folded() { return this.view === 'folded'; }

  /** 'full', 'beside' (next to the fish panel) or 'folded' (only a tab at the edge). */
  setView(v) {
    clearTimeout(this.aside);
    this.view = v;
    const open = this.isOpen;
    this.el.classList.toggle('beside', open && v === 'beside');
    this.el.classList.toggle('folded', open && v === 'folded');
    this.el.inert = open && v === 'folded';
    this.foldBtn.classList.toggle('show', open && v === 'beside');
    this.tab.classList.toggle('show', open && v === 'folded');
    this.tab.classList.toggle('by-fish', this.fishShown);
    this.game.syncPanels();
  }

  get fishShown() { return !!this.game.panel?.isOpen; }

  /** Fold the list away to see the tank. */
  fold() { if (this.isOpen && this.view !== 'folded') this.setView('folded'); }

  unfold() {
    if (!this.isOpen) { this.open(); return; }
    this.game.breeding?.cancelPairing();
    this.setView(this.fishShown ? 'beside' : 'full');
    this.refresh();
  }

  /** Make room for a short while. */
  stepAside(ms) {
    if (!this.isOpen || this.view !== 'beside') return;
    this.fold();
    this.aside = setTimeout(() => { if (this.folded && this.fishShown) this.unfold(); }, ms);
  }

  /** The fish panel was closed: back to the whole list, unless the player is choosing a partner. */
  fishClosed() {
    if (!this.isOpen || this.view === 'full') return;
    if (this.game.breeding?.pairing) { this.tab.classList.remove('by-fish'); return; }
    this.setView('full');
    this.markChosen();
    this.refresh();
  }

  /** Before a game: remember the list, its place and the fish next to it. */
  leave() {
    this.away = this.isOpen ? { top: this.el.scrollTop, fish: this.view === 'full' ? null : this.game.panel?.fish?.id } : null;
  }

  /** After the game: everything as it was. */
  comeBack() {
    const a = this.away, g = this.game;
    if (!a || g.minigames?.running || this.isOpen) return;
    this.away = null;
    if (g.panels.some((p) => p.isOpen)) return;
    this.open();
    this.el.scrollTop = a.top;
    const f = a.fish && g.fishById(a.fish);
    if (f) { this.setView('beside'); g.select(f); }
  }

  /** Highlight the fish whose panel is open. */
  markChosen() {
    const id = this.game.panel?.fish?.id;
    this.body.querySelectorAll('.fm-card').forEach((b) => b.classList.toggle('chosen', b.dataset.fish === id));
  }

  setMode(m) {
    if (m && this.view !== 'full') this.game.panel.close(); // picking several needs the whole list
    this.mode = m; this.ticked.clear(); this.render(); }

  rows() {
    const all = fishRows(this.game.state);
    if (this.tank !== 'all' && !this.game.state.tanks[this.tank]) this.tank = 'all';
    if (this.species !== 'all' && !all.some((x) => x.f.speciesId === this.species)) this.species = 'all';
    const S = SORTS[this.sort], cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    const list = all.filter((x) => (this.tank === 'all' || x.tank === Number(this.tank)) && (this.species === 'all' || x.f.speciesId === this.species) && SHOWS[this.show][1](x))
      .sort((a, b) => cmp(S.key(a), S.key(b)) || cmp(a.sp.name, b.sp.name) || cmp(a.f.name, b.f.name));
    return { all, list };
  }

  /** Changes when something on the page would look different. */
  keyOf(list) {
    return JSON.stringify(list.map((x) => [x.f.id, x.f.name, x.tank, x.help, x.ready, x.locked, stageOf(x.f), x.value.coins >> 4]));
  }

  refresh() {
    if (this.page === 'records' || this.el.contains(document.activeElement?.closest?.('select') || null)) return;
    if (this.page === 'pairs') { if (this.pairsKey() !== this.key) this.render(); return; }
    const { list } = this.rows();
    if (this.keyOf(list) !== this.key) this.render();
  }

  render() {
    this.head.querySelectorAll('[data-page]').forEach((b) => { const on = b.dataset.page === this.page; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const top = this.el.scrollTop;
    this.eye?.disconnect();
    this.body.innerHTML = '';
    if (this.page === 'records') this.renderRecords(); else if (this.page === 'pairs') this.renderPairs(); else this.renderFish();
    this.renderFoot();
    this.markChosen();
    this.el.scrollTop = top;
  }

  picker(label, value, options, set) {
    const s = document.createElement('select');
    s.className = 'fm-select'; s.setAttribute('aria-label', label);
    s.append(...options.map(([v, text]) => option(v, text, String(v) === String(value))));
    s.addEventListener('change', () => { set(s.value); s.blur(); this.el.scrollTop = 0; this.render(); });
    return s;
  }

  renderFish() {
    const st = this.game.state, { all, list } = this.rows();
    this.key = this.keyOf(list);
    const ids = new Set(list.map((x) => x.f.id));
    for (const id of this.ticked) if (!ids.has(id)) this.ticked.delete(id);
    const bar = document.createElement('div');
    bar.className = 'fm-bar';
    const kinds = [...new Set(all.map((x) => x.f.speciesId))].map((id) => [id, `${SPECIES_BY_ID[id].name} (${all.filter((x) => x.f.speciesId === id).length})`]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
    bar.append(
      this.picker('Sort', this.sort, Object.entries(SORTS).map(([id, s]) => [id, `Sort: ${s.label}`]), (v) => { this.sort = v; }),
      this.picker('Show', this.show, Object.entries(SHOWS).map(([id, [text, ok]]) => [id, `${text} (${all.filter(ok).length})`]), (v) => { this.show = v; }),
      this.picker('Species', this.species, [['all', 'All species'], ...kinds], (v) => { this.species = v; }));
    if (tankCount(st) > 1) bar.append(this.picker('Tank', this.tank, [['all', 'All tanks'], ...st.tanks.map((t, i) => [i, `${t.name} (${tankUsed(st, i)}/${tankFishCap(st, i)})`])], (v) => { this.tank = v; }));
    this.body.appendChild(bar);
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'note'; p.textContent = all.length ? 'No fish match this choice.' : 'You have no fish yet. The shop has some!';
      this.body.appendChild(p);
      return;
    }
    const grid = document.createElement('div');
    grid.className = `fm-grid${this.mode ? ' picking' : ''}`;
    for (const x of list) grid.appendChild(this.card(x, tankCount(st) > 1));
    this.body.appendChild(grid);
  }

  card(x, manyTanks) {
    const { f, sp } = x, b = document.createElement('button'), locked = this.mode === 'sell' && x.locked;
    b.className = `fm-card${locked ? ' locked' : ''}`;
    b.dataset.fish = f.id;
    b.innerHTML = `<canvas width="132" height="88"></canvas><div class="fm-text"><b class="fm-name"><span></span><i class="fm-sex">${f.sex === 'm' ? ICONS.male : ICONS.female}</i></b>
      <small class="fm-sp"></small><small class="fm-where"></small>
      <span class="fm-nums"><i class="n-speed">${x.stats.speed}</i><i class="n-agility">${x.stats.agility}</i><i class="n-stamina">${x.stats.stamina}</i></span>${x.iv ? starsHtml(x.iv) : ''}</div>
      <span class="fm-signs"></span><span class="fm-price">${sp.noSell ? '' : priceHtml(x.value)}</span>${this.mode ? `<i class="fm-tick">${locked ? ICONS.lock : ''}</i>` : ''}`;
    b.querySelector('.fm-name span').textContent = f.name;
    b.querySelector('.fm-sp').textContent = sp.name;
    const show = SORTS[this.sort].show?.(x);
    b.querySelector('.fm-where').textContent = show || [manyTanks ? this.game.state.tanks[x.tank].name : '', stageOf(f) === 'adult' ? '' : STAGE_LABEL[stageOf(f)]].filter(Boolean).join(' · ') || 'Adult';
    const signs = [[x.wrong, 'warn', x.wrong], [x.ill, 'medicine', 'Ill'], [x.hungry, 'food', 'Hungry'], [x.weak && !x.ill && !x.wrong, 'sad', 'Unwell'], [x.ready && !x.help, 'heart', 'Ready to breed'], [f.shiny, 'sparkle', 'Shiny'], [f.starred, 'lock', 'Protected']].filter((s) => s[0]).slice(0, 3);
    b.querySelector('.fm-signs').innerHTML = signs.map(([, icon]) => `<i class="s-${icon}">${ICONS[icon]}</i>`).join('');
    b.setAttribute('aria-label', [f.name, sp.name, ...signs.map((s) => s[2])].join(', '));
    const tick = () => { b.classList.toggle('on', this.ticked.has(f.id)); if (this.mode) b.setAttribute('aria-pressed', String(this.ticked.has(f.id))); };
    tick();
    b.addEventListener('click', () => {
      if (!this.mode) { this.goTo(f); return; }
      if (locked) { this.game.toasts.show(`${f.name} ${x.locked} and can't be sold here.`, { icon: 'lock', ms: 2200, kind: 'answer' }); return; }
      if (!this.ticked.delete(f.id)) this.ticked.add(f.id);
      tick(); this.renderFoot();
    });
    const c = b.querySelector('canvas');
    c.paint = () => drawPortrait(c, sp, { morph: f.morph || 0, shiny: f.shiny, fish: f });
    if (this.eye) this.eye.observe(c); else c.paint();
    return b;
  }

  /** Show a fish in its own tank, with the list beside it. */
  goTo(f) {
    const g = this.game, i = tankOfFish(g.state, f);
    if (i < 0) { this.render(); return; }
    const top = this.el.scrollTop;
    if (i !== activeIndex(g.state) && !g.switchTank(i, { keep: this })) return;
    this.setView('beside');
    g.select(f);
    // one column instead of two: keep the tapped fish in sight
    const card = this.body.querySelector('.fm-card.chosen');
    this.el.scrollTop = top; card?.scrollIntoView({ block: 'nearest' });
  }

  chosen() { return allFish(this.game.state).filter((f) => this.ticked.has(f.id)); }

  renderFoot() {
    const foot = this.foot, n = this.ticked.size, st = this.game.state;
    foot.hidden = this.page !== 'fish' || !st.fish.length && !allFish(st).length;
    foot.innerHTML = '';
    const text = document.createElement('span');
    const btn = (label, tone, fn, off = false) => { const b = document.createElement('button'); b.className = `btn btn-small btn-${tone}`; b.innerHTML = label; b.disabled = off; b.addEventListener('click', fn); foot.appendChild(b); };
    text.className = 'fm-sum';
    foot.appendChild(text);
    if (!this.mode) {
      text.textContent = `${allFish(st).length} fish`;
      if (tankCount(st) > 1) btn('Move several', 'ghost', () => this.setMode('move'));
      btn('Sell several', 'ghost', () => this.setMode('sell'));
      return;
    }
    const sell = this.mode === 'sell', group = this.chosen();
    if (!n) text.textContent = sell ? 'Tap the fish to sell' : 'Tap the fish to move';
    else text.innerHTML = `${n} fish${sell ? ` · ${priceHtml(total(group))}` : ''}`;
    btn('All shown', 'ghost', () => { for (const x of this.rows().list) if (!sell || !x.locked) this.ticked.add(x.f.id); this.render(); });
    btn('Cancel', 'ghost', () => this.setMode(null));
    btn(sell ? 'Sell' : 'Move', sell ? 'danger' : 'primary', () => (sell ? this.sellMany() : this.moveMany()), !n);
  }

  async sellMany() {
    const g = this.game, st = g.state, buddy = bestBuddy(st)?.id, group = this.chosen().filter((f) => !bulkLocked(f, buddy));
    if (!group.length) return;
    const v = total(group), body = document.createElement('div'), strip = document.createElement('div');
    strip.className = 'fm-strip';
    for (const f of group.slice(0, 24)) {
      const c = document.createElement('canvas'); c.width = 96; c.height = 64; c.title = f.name;
      drawPortrait(c, SPECIES_BY_ID[f.speciesId], { morph: f.morph || 0, shiny: f.shiny, fish: f }); strip.appendChild(c);
    }
    if (group.length > 24) strip.insertAdjacentHTML('beforeend', `<b>+${group.length - 24}</b>`);
    body.appendChild(strip);
    body.insertAdjacentHTML('beforeend', `<p class="fm-total">You get ${priceHtml(v)}</p>`);
    for (const t of saleNotes(st, group)) { const p = document.createElement('p'); p.className = 'note note-warn'; p.textContent = t; body.appendChild(p); }
    const ok = await confirmDialog({ title: group.length === 1 ? `Sell ${group[0].name}?` : `Sell these ${group.length} fish?`, body, confirm: 'Sell', tone: 'danger' });
    if (!ok || g.state !== st) return;
    // the tanks kept running while the question was open
    const now = bestBuddy(st)?.id, still = group.filter((f) => tankOfFish(st, f) >= 0 && !bulkLocked(f, now)), got = total(still);
    for (const f of still) g.sellFish(f, { quiet: true });
    g.toasts.show(`Sold ${still.length} fish for ${got.coins.toLocaleString('en')} coins${got.pearls ? ` and ${got.pearls} pearls` : ''}`, { icon: 'coin', tone: 'good', kind: 'quiet' });
    this.setMode(null);
  }

  async moveMany() {
    const g = this.game, st = g.state, group = this.chosen(), choices = [];
    st.tanks.forEach((t, i) => {
      const coming = group.filter((f) => tankOfFish(st, f) !== i).length, room = tankFishCap(st, i) - tankUsed(st, i);
      if (coming) choices.push({ label: `${t.name} (${tankUsed(st, i)}/${tankFishCap(st, i)})`, value: room >= coming ? i : `full${i}`, tone: room >= coming ? 'primary' : 'ghost' });
    });
    choices.push({ label: 'Cancel', value: null });
    const to = await choiceDialog({ title: `Move ${group.length === 1 ? group[0].name : `${group.length} fish`}`, body: 'Pick a tank. The paler ones have too little room.', choices });
    if (to === null || g.state !== st) return;
    if (typeof to === 'string') { g.toasts.show(`${st.tanks[Number(to.slice(4))].name} has too little room for all of them.`, { icon: 'warn', tone: 'warn', kind: 'answer' }); return; }
    const risks = groupRisks(st, group, to);
    if (risks.length) {
      const body = document.createElement('div');
      for (const r of risks) { const p = document.createElement('p'); p.className = 'note note-warn'; p.textContent = r; body.appendChild(p); }
      if (!await confirmDialog({ title: `Is ${st.tanks[to].name} a good home for them?`, body, confirm: 'Move them anyway', tone: 'danger' }) || g.state !== st) return;
    }
    let n = 0;
    for (const f of group) if (tankOfFish(st, f) >= 0 && tankOfFish(st, f) !== to && g.moveFish(f, to, { quiet: true })) n++;
    if (n) g.toasts.show(`${n} fish moved to ${st.tanks[to].name}`, { icon: 'tank', tone: 'good', kind: 'quiet' });
    this.setMode(null);
  }

  /** What the breeding helper shows now. */
  pairs() {
    const st = this.game.state, species = pairSpecies(st);
    if (!species.some((s) => s.id === this.pairOf)) this.pairOf = species[0]?.id || null;
    const list = this.pairOf ? bestPairs(st, this.pairOf, this.goal) : [];
    return { species, list };
  }

  /** What is in the way of breeding now, in a few words, or ''. */
  notReady(f) { const s = breedStatus(f); return s.ready ? '' : shortReason(s.reason); }

  pairsKey({ species, list } = this.pairs()) {
    const st = this.game.state;
    return JSON.stringify([species, this.goal, list.map((p) => [p.a, p.b].map((f) => [f.id, f.name, tankOfFish(st, f), this.notReady(f)]).concat([p.stats, p.stars]))]);
  }

  renderPairs() {
    const st = this.game.state, P = this.pairs(), { species, list } = P, note = (text, cls = 'note') => { const p = document.createElement('p'); p.className = cls; p.textContent = text; this.body.appendChild(p); return p; };
    this.key = this.pairsKey(P);
    if (!species.length) { note('You need a grown male and female of the same species. They can live in different tanks.'); return; }
    const bar = document.createElement('div');
    bar.className = 'fm-bar';
    bar.append(
      this.picker('Species', this.pairOf, species.map((s) => [s.id, `${SPECIES_BY_ID[s.id].name}${s.statue ? '' : ' (no statue yet)'}`]), (v) => { this.pairOf = v; }),
      this.picker('Breed for', this.goal, Object.entries(GOALS).map(([id, text]) => [id, `Breed for: ${text.toLowerCase()}`]), (v) => { this.goal = v; }));
    this.body.appendChild(bar);
    for (const p of list) this.body.appendChild(this.pairCard(p));
    note('The numbers show what most of their babies will be like. Running stat boosts count, Love krill doesn\'t. Tap a fish to go to it, then press Partner.');
  }

  pairCard(p) {
    const st = this.game.state, el = document.createElement('div'), many = tankCount(st) > 1, apart = tankOfFish(st, p.a) !== tankOfFish(st, p.b);
    el.className = 'fm-pair';
    const side = (f) => {
      const b = document.createElement('button'), why = this.notReady(f), sp = SPECIES_BY_ID[f.speciesId];
      b.className = 'fm-card'; b.dataset.fish = f.id;
      b.innerHTML = `<canvas width="132" height="88"></canvas><div class="fm-text"><b class="fm-name"><span></span><i class="fm-sex">${f.sex === 'm' ? ICONS.male : ICONS.female}</i></b><small class="fm-where"></small>${starsHtml(starValue(f))}</div>`;
      b.querySelector('.fm-name span').textContent = f.name;
      b.querySelector('.fm-where').textContent = [many ? st.tanks[tankOfFish(st, f)].name : '', why || 'ready'].filter(Boolean).join(' · ');
      b.addEventListener('click', () => this.goTo(f));
      drawPortrait(b.querySelector('canvas'), sp, { morph: f.morph || 0, shiny: f.shiny, fish: f });
      return b;
    };
    const two = document.createElement('div'), heart = document.createElement('i'), kids = document.createElement('div'), chance = p.stars.perfect * 100;
    two.className = 'fm-two'; heart.className = 'fm-heart'; heart.innerHTML = ICONS.heart; kids.className = 'fm-kids';
    two.append(side(p.a), heart, side(p.b));
    kids.innerHTML = `<b>Babies</b><span class="fm-nums">${Object.entries(p.stats).map(([id, [lo, hi]]) => `<i class="n-${id}">${STAT_NAMES[id]} ${lo}–${hi}</i>`).join('')}</span><span class="fm-kidstars">${ICONS.star} ${p.stars.low}–${p.stars.high}%</span>`;
    if (chance > 0) kids.insertAdjacentHTML('beforeend', `<span class="fm-perfect">Perfect: ${chance >= 1 ? Math.round(chance) : 'under 1'}%</span>`);
    el.append(two, kids);
    if (apart) { const s = document.createElement('small'); s.className = 'fm-apart'; s.textContent = 'They live in different tanks: move one of them first.'; el.appendChild(s); }
    return el;
  }

  renderRecords() {
    const st = this.game.state, grid = document.createElement('div');
    grid.className = 'fm-records';
    for (const R of RECORDS) {
      const e = st.records?.[R.id], el = document.createElement('div');
      el.className = `fm-record${e ? '' : ' empty'}`;
      el.innerHTML = '<canvas width="150" height="100"></canvas><div><small></small><b></b><span></span><em></em></div>';
      el.querySelector('small').textContent = R.name;
      if (e) {
        const f = fishOf(e.f, e.id), sp = SPECIES_BY_ID[f.speciesId], here = allFish(st).find((x) => x.id === e.id);
        el.querySelector('b').textContent = here?.name || f.name;
        el.querySelector('span').textContent = `${sp.name} · ${R.text(e.v)}`;
        el.querySelector('em').textContent = here ? `Lives in ${st.tanks[tankOfFish(st, here)].name}` : 'Has left your tanks';
        drawPortrait(el.querySelector('canvas'), sp, { morph: f.morph, shiny: f.shiny, fish: here || f });
        if (here) { el.role = 'button'; el.tabIndex = 0; el.addEventListener('click', () => openFamilyTree(this.game, here.id)); }
      } else el.querySelector('span').textContent = R.id === 'line' ? 'Breed two fish to start a family' : 'Nobody yet';
      grid.appendChild(el);
    }
    this.body.appendChild(grid);
    const p = document.createElement('p');
    p.className = 'note'; p.textContent = 'Records stay here even when the fish has moved on. Counting started with version 34.';
    this.body.appendChild(p);
  }
}

const total = (group) => group.reduce((s, f) => { const v = fishSaleValue(f); return { coins: s.coins + v.coins, pearls: s.pearls + v.pearls }; }, { coins: 0, pearls: 0 });
