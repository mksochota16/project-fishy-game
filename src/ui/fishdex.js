/**
 * Fishdex: a numbered catalogue of all 50 fish. Undiscovered fish are
 * silhouettes; tapping a card opens its entry page with an animated
 * portrait, facts, records, colour variants, and (for rare fish) recipe
 * hints that reveal step by step.
 */
import { homeLabel, friendNames } from '../sim/company.js';
import { speciesStats, statBarsHtml } from '../data/stats.js';
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { tripsOf, SET_PRIZE } from '../sim/bellaTrips.js';
import { SOUVENIRS } from '../data/souvenirs.js';
import { drawSouvenirIcon } from '../render/souvenirArt.js';
import { inHall } from '../sim/hall.js';
import { allFish } from '../sim/tanks.js';
import { RARITY, SPECIES_BY_ID, SECRET_SPECIES } from '../data/species.js';
import { TEMPER, PERSONALITIES } from '../data/traits.js';
import { TREASURES } from '../data/economy.js';
import { drawPortrait } from './portrait.js';
import { sexNames } from '../data/sexLooks.js';
import { priceHtml } from './shopTabs.js';
import { formatDuration } from '../sim/fish.js';
import { morphName } from '../render/fishArt.js';
import { conditionList, parentsText, recipeText } from '../sim/rareRules.js';
import {
  DEX_ORDER, dexNumber, entry, variantsOf, COMPLETION, BADGE_REWARD, discoveredCount, completionPct,
  badgeReady, hintStage, nextHintPrice, updateBiggest,
} from '../sim/dex.js';

const speedLabel = (s) => (s < 30 ? 'Very slow' : s < 45 ? 'Slow' : s < 60 ? 'Steady' : s < 75 ? 'Quick' : 'Speedy');
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'owned', label: 'In tank' },
  { id: 'missing', label: 'Missing' },
  { id: 'rare', label: 'Rare' },
];

export class FishdexPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'fishdex-panel', title: 'Fishdex', wide: true });
    this.filter = 'all';
    this.view = null; // species id of the open entry
    this.liveMs = 1500;
    game.hud.addNav('fishdex', 'Fishdex', ICONS.book, () => this.toggle(), 'collection');
    game.events.on('species:discovered', () => this.syncBadge());
    game.events.on('state:loaded', () => this.syncBadge());
  }

  open(id = null) {
    this.view = id && SPECIES_BY_ID[id] ? id : null;
    super.open();
  }

  onClose() { this.stopAnim(); }

  syncBadge() {
    const st = this.game.state;
    if (!st) return;
    const pct = completionPct(st);
    const claimable = COMPLETION.some((c) => pct >= c.pct && !st.dexRewards.claimed.includes(c.pct)) ||
      DEX_ORDER.some((sp) => badgeReady(st, sp) && !st.dexRewards.badges.includes(sp.id));
    this.game.hud.setBadge('fishdex', claimable);
  }

  key() {
    const st = this.game.state;
    return JSON.stringify([this.view, this.filter, st.discovered.length, (st.seen || []).length, allFish(st).length, st.player.pearls,
      st.dexRewards.claimed.length, st.dexRewards.badges.length, Object.keys(st.hall?.s || {}).length, this.view ? JSON.stringify(st.dex[this.view] || {}) : '']);
  }

  refresh() { if (this.key() !== this.lastKey) this.render(); }

  render() {
    this.stopAnim();
    updateBiggest(this.game.state);
    this.body.innerHTML = '';
    this.head.innerHTML = '';
    if (this.view) this.renderEntry(SPECIES_BY_ID[this.view]);
    else this.renderGrid();
    this.lastKey = this.key();
    this.syncBadge();
  }

  status(sp) {
    const st = this.game.state;
    if (st.discovered.includes(sp.id)) return 'found';
    if ((st.seen || []).includes(sp.id)) return 'seen';
    return 'unknown';
  }

  // ---------- grid ----------

  renderGrid() {
    const st = this.game.state;
    const found = discoveredCount(st), total = DEX_ORDER.length, pct = completionPct(st);
    this.head.innerHTML = `<div class="seg tabs" role="tablist" aria-label="Fishdex filter">${
      FILTERS.map((f) => `<button role="tab" data-f="${f.id}" class="${f.id === this.filter ? 'on' : ''}" aria-selected="${f.id === this.filter}">${f.label}</button>`).join('')}</div>`;
    this.head.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { this.filter = b.dataset.f; this.render(); }));

    const bar = document.createElement('div');
    bar.className = 'dex-progress';
    bar.innerHTML = `<div class="dex-count"><b>${found}</b> of ${total} discovered</div>
      <div class="dex-meter"><i style="width:${(found / total) * 100}%"></i>${COMPLETION.map((c) => `<span class="dex-tick" style="left:${c.pct}%"></span>`).join('')}</div>
      <div class="dex-rewards"></div>`;
    const rw = bar.querySelector('.dex-rewards');
    for (const c of COMPLETION) {
      const claimed = st.dexRewards.claimed.includes(c.pct);
      const ready = pct >= c.pct && !claimed;
      const b = document.createElement('button');
      b.className = `dex-reward${claimed ? ' claimed' : ready ? ' ready' : ''}`;
      b.disabled = !ready;
      b.innerHTML = `<span class="dr-pct">${c.pct}%</span>${claimed ? `<span class="dr-done">✓</span>` : priceHtml(c.reward)}`;
      b.setAttribute('aria-label', `${c.pct}% reward${claimed ? ' (claimed)' : ready ? ' (ready to claim)' : ''}`);
      b.addEventListener('click', () => this.claimCompletion(c));
      rw.appendChild(b);
    }
    this.body.appendChild(bar);

    const grid = document.createElement('div');
    grid.className = 'dex-grid';
    // secret species appear at the end, only once discovered
    const secrets = SECRET_SPECIES.filter((sp) => st.discovered.includes(sp.id));
    const list = [...DEX_ORDER, ...secrets].filter((sp) => {
      if (this.filter === 'owned') return allFish(st).some((f) => f.speciesId === sp.id);
      if (this.filter === 'missing') return !st.discovered.includes(sp.id);
      if (this.filter === 'rare') return sp.breedingOnly;
      return true;
    });
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'note';
      p.textContent = this.filter === 'missing' ? 'You have found every fish. Amazing!' : 'Nothing here yet.';
      grid.appendChild(p);
    }
    for (const sp of list) {
      const s = this.status(sp);
      const owned = allFish(st).filter((f) => f.speciesId === sp.id).length;
      const card = document.createElement('button');
      card.className = `dex-card dex-${s} r-${sp.rarity}${inHall(st, sp.id) ? ' dex-perfect' : ''}`;
      const named = s !== 'unknown' || !sp.breedingOnly;
      card.innerHTML = `<span class="dc-no">${dexNumber(sp.id)}</span>
        <canvas width="150" height="96"></canvas>
        <span class="dc-name"></span>
        <span class="dc-meta"></span>`;
      card.querySelector('.dc-name').textContent = named ? sp.name : '???';
      card.setAttribute('aria-label', `${dexNumber(sp.id)} ${named ? sp.name : 'unknown fish'}`);
      const meta = card.querySelector('.dc-meta');
      const e = st.dex[sp.id];
      const bits = [];
      if (owned) bits.push(`<span class="dc-own">${ICONS.tank}${owned}</span>`);
      if (e?.v?.some((k) => k.endsWith('s'))) bits.push(`<span class="dc-shiny" title="Shiny found">${ICONS.sparkle}</span>`);
      if (st.dexRewards.badges.includes(sp.id)) bits.push(`<span class="dc-badge" title="All colours found">${ICONS.trophy}</span>`);
      else if (badgeReady(st, sp)) bits.push('<span class="dc-ready">Badge!</span>');
      meta.innerHTML = bits.join('') || `<span class="dc-dot" style="background:${RARITY[sp.rarity].color}"></span>`;
      drawPortrait(card.querySelector('canvas'), sp, { silhouette: s === 'unknown' });
      card.addEventListener('click', () => { this.view = sp.id; this.render(); this.body.scrollTop = 0; });
      grid.appendChild(card);
    }
    this.body.appendChild(grid);
  }

  claimCompletion(c) {
    const st = this.game.state;
    if (completionPct(st) < c.pct || st.dexRewards.claimed.includes(c.pct)) return;
    st.dexRewards.claimed.push(c.pct);
    this.pay(c.reward);
    this.game.toasts.show(`Fishdex ${c.pct}% reward claimed!`, { icon: 'trophy', tone: 'good', kind: 'quiet' });
    this.game.events.emit('dex:reward', c.pct);
    this.game.events.emit('save:request');
    this.render();
  }

  pay(reward) {
    const p = this.game.state.player;
    p.coins += reward.coins || 0;
    p.pearls += reward.pearls || 0;
    if (reward.coins) this.game.state.stats.earned += reward.coins;
  }

  /** What Bella has brought home. */
  souvenirs() {
    const have = tripsOf(this.game.state).items, sec = document.createElement('section');
    sec.className = 'de-sec de-souvenirs';
    sec.innerHTML = `<h4>Souvenirs (${have.length} of ${SOUVENIRS.length})</h4><p class="note"></p><div class="souvenir-grid"></div>`;
    sec.querySelector('.note').innerHTML = `Once a day Bella goes on an adventure and brings a present, and sometimes a souvenir. ${have.length < SOUVENIRS.length ? `The whole set brings ${priceHtml(SET_PRIZE)}.` : 'You have them all!'}`;
    for (const s of SOUVENIRS) {
      const el = document.createElement('div'), got = have.includes(s.id);
      el.className = `souvenir${got ? '' : ' missing'}`;
      el.innerHTML = '<canvas width="96" height="96"></canvas><b></b><small></small>';
      el.querySelector('b').textContent = got ? s.name : '?'; el.querySelector('small').textContent = got ? s.desc : '';
      if (got) drawSouvenirIcon(el.querySelector('canvas'), s.id); else el.querySelector('canvas').remove();
      sec.querySelector('.souvenir-grid').appendChild(el);
    }
    return sec;
  }

  // ---------- entry ----------

  renderEntry(sp) {
    const st = this.game.state;
    const s = this.status(sp);
    const known = s !== 'unknown';
    const e = st.dex[sp.id] || entry(st, sp.id);
    const r = RARITY[sp.rarity];
    const idx = DEX_ORDER.indexOf(sp);
    this.head.innerHTML = `<div class="dex-nav">
        <button class="btn btn-ghost btn-small dex-back">‹ All fish</button>
        <span class="dex-no-big">${dexNumber(sp.id)}</span>
        <button class="icon-btn dex-prev" aria-label="Previous fish">‹</button>
        <button class="icon-btn dex-next" aria-label="Next fish">›</button>
      </div>`;
    this.head.querySelector('.dex-back').addEventListener('click', () => { this.view = null; this.render(); });
    const go = (d) => { this.view = DEX_ORDER[(idx + d + DEX_ORDER.length) % DEX_ORDER.length].id; this.render(); };
    this.head.querySelector('.dex-prev').addEventListener('click', () => go(-1));
    this.head.querySelector('.dex-next').addEventListener('click', () => go(1));

    const wrap = document.createElement('div');
    wrap.className = 'dex-entry';
    wrap.innerHTML = `
      <div class="de-top">
        <div class="de-art"><canvas width="320" height="210"></canvas></div>
        <div class="de-intro">
          <h3 class="de-name"></h3>
          <span class="chip de-rarity"></span>
          <p class="de-desc"></p>
        </div>
      </div>
      <section class="de-sec de-sexes"><h4>Male and female</h4><div class="de-pair"></div></section>
      <section class="de-sec de-how"><h4>How to get it</h4><div class="de-how-body"></div></section>
      <section class="de-sec de-facts"><h4>Facts</h4><dl class="de-dl"></dl></section>
      <section class="de-sec de-stats"><h4>Game stats</h4></section>
      <section class="de-sec de-records"><h4>Your records</h4><dl class="de-dl"></dl></section>
      <section class="de-sec de-vars"><h4>Colours found</h4><div class="de-var-grid"></div><div class="de-badge-row"></div></section>`;
    wrap.querySelector('.de-name').textContent = known || !sp.breedingOnly ? sp.name : '???';
    const chip = wrap.querySelector('.de-rarity');
    chip.textContent = r.label;
    chip.style.background = r.color;
    wrap.querySelector('.de-desc').textContent = known ? sp.desc : sp.breedingOnly ? 'A rare fish nobody in your lagoon has seen yet. The clues below tell you how to breed it.' : 'You haven\'t met this fish yet.';

    // what a grown male and female look like
    const names = known && sexNames(sp);
    if (!names) wrap.querySelector('.de-sexes').remove();
    else for (const s of ['m', 'f']) {
      const cell = document.createElement('div');
      cell.innerHTML = `<canvas width="280" height="180"></canvas><p><i>${s === 'm' ? ICONS.male : ICONS.female}</i><span><b>${s === 'm' ? 'Male' : 'Female'}:</b> ${names[s]}</span></p>`;
      drawPortrait(cell.querySelector('canvas'), sp, { sex: s });
      wrap.querySelector('.de-pair').appendChild(cell);
    }

    // how to get it
    const how = wrap.querySelector('.de-how-body');
    if (sp.secret) {
      how.innerHTML = '<p>A secret. Some names are very special…</p>';
    } else if (!sp.breedingOnly) {
      how.innerHTML = st.player.level >= sp.unlockLevel
        ? `<p>Sold in the shop for ${priceHtml(sp.price)}.</p>`
        : `<p>Arrives in the shop at level ${sp.unlockLevel}.</p>`;
    } else this.renderHints(how, sp);

    if (sp.secret && known) wrap.querySelector('.de-how').after(this.souvenirs());

    // facts
    const facts = wrap.querySelector('.de-facts .de-dl');
    const temper = (TEMPER[sp.id] || []).map((id) => PERSONALITIES[id]?.label || id).join(', ');
    const tr = TREASURES[sp.treasure.kind];
    const rows = known || !sp.breedingOnly ? [
      ['Adult size', `about ${(sp.adultSize * 12).toFixed(0)} cm`],
      ['Swimming', speedLabel(sp.speed)],
      ['Grows up in', `${formatDuration(sp.growthMin * 60)} of play`],
      ['Eggs', sp.noBreed ? 'None (she is a dog)' : sp.eggs[0] === sp.eggs[1] ? `${sp.eggs[0]}` : `${sp.eggs[0]}–${sp.eggs[1]}`],
      ['Often', temper || 'Easy-going'],
      ['Leaves', `${(sp.treasure.count || 1) > 1 ? `${sp.treasure.count} ` : ''}${tr.name.toLowerCase()}s, about every ${sp.treasure.everyMin} min`],
    ] : [];
    if (rows.length && sp.school) rows.push(['Likes company', 'Happiest with 3 or more of its kind']);
    if (rows.length && sp.nocturnal) rows.push(['Night fish', 'Glows and stays awake at night']);
    if (rows.length && homeLabel(sp)) rows.push(['Home', homeLabel(sp)]);
    if (rows.length && sp.friends) rows.push(['Gets along with', `its own kind, ${friendNames(sp).join(', ')}`]);
    if (!rows.length) facts.outerHTML = '<p class="note">Hatch this fish to learn more about it.</p>';
    else facts.innerHTML = rows.map(() => '<div><dt></dt><dd></dd></div>').join('');
    facts.querySelectorAll('div').forEach((d, i) => { d.querySelector('dt').textContent = rows[i][0]; d.querySelector('dd').textContent = rows[i][1]; });

    // stats for action minigames
    const statSec = wrap.querySelector('.de-stats');
    if (known || !sp.breedingOnly) statSec.insertAdjacentHTML('beforeend', `${statBarsHtml(speciesStats(sp))}<p class="note">Speed, agility and stamina change how this fish does in action games and the speed race.</p>`);
    else statSec.remove();

    // records
    const rec = wrap.querySelector('.de-records .de-dl');
    const owned = allFish(st).filter((f) => f.speciesId === sp.id).length;
    const rrows = [
      ['In your tank', String(owned)],
      ['Owned so far', String(e.owned || 0)],
      ['Bred', String(e.bred || 0)],
      ['Biggest', e.big ? `${e.big.toFixed(1)} cm` : '–'],
      ['First found', e.first ? new Date(e.first).toLocaleDateString() : known ? 'Before the Fishdex' : '–'],
    ];
    rec.innerHTML = rrows.map(() => '<div><dt></dt><dd></dd></div>').join('');
    rec.querySelectorAll('div').forEach((d, i) => { d.querySelector('dt').textContent = rrows[i][0]; d.querySelector('dd').textContent = rrows[i][1]; });

    // variants
    const vg = wrap.querySelector('.de-var-grid');
    for (const k of variantsOf(sp)) {
      const morph = Number(k[0]), shiny = k.endsWith('s');
      const have = e.v.includes(k);
      const cell = document.createElement('div');
      cell.className = `de-var${have ? ' have' : ''}`;
      cell.innerHTML = '<canvas width="96" height="64"></canvas><span></span>';
      drawPortrait(cell.querySelector('canvas'), sp, { morph, shiny, silhouette: !have });
      cell.querySelector('span').textContent = have ? `${sp.breedingOnly ? '' : morphName(sp, morph)}${shiny ? (sp.breedingOnly ? 'Shiny' : ' shiny') : ''}` || 'Classic' : '?';
      vg.appendChild(cell);
    }
    const br = wrap.querySelector('.de-badge-row');
    const got = st.dexRewards.badges.includes(sp.id);
    if (got) br.innerHTML = `<span class="de-badge-got">${ICONS.trophy} Colour badge earned</span>`;
    else if (badgeReady(st, sp)) {
      const b = document.createElement('button');
      b.className = 'btn btn-primary btn-small';
      b.innerHTML = `Claim colour badge ${priceHtml(BADGE_REWARD)}`;
      b.addEventListener('click', () => {
        st.dexRewards.badges.push(sp.id);
        this.pay(BADGE_REWARD);
        this.game.toasts.show(`Colour badge for ${sp.name}!`, { icon: 'trophy', tone: 'good', kind: 'quiet' });
        this.game.events.emit('dex:badge', sp.id);
        this.game.events.emit('save:request');
        this.render();
      });
      br.appendChild(b);
    } else br.innerHTML = `<small class="note">Find all ${variantsOf(sp).length} colours for a badge${sp.breedingOnly ? '' : '. New colours appear when babies hatch'}.</small>`;

    this.body.appendChild(wrap);
    this.startAnim(wrap.querySelector('.de-art canvas'), sp, !known);
  }

  renderHints(el, sp) {
    const st = this.game.state;
    const stage = hintStage(st, sp);
    const conds = conditionList(sp.breed);
    const lines = [];
    if (stage >= 3) lines.push(`<p>${recipeText(sp)}</p>`);
    else {
      lines.push(`<p><b>Parents:</b> ${stage >= 1 ? parentsText(sp.breed) : '???'}</p>`);
      if (conds.length) lines.push(`<p><b>Conditions:</b> ${stage >= 2 ? `${conds[0].text}, and ${conds.length - 1} more` : `${conds.length} secret condition${conds.length === 1 ? '' : 's'}`}</p>`);
    }
    const chanceTxt = sp.rarity === 'mythic' ? '5%' : '15%';
    lines.push(`<p class="note">When everything matches, each egg has a ${chanceTxt} chance to hold one, better if the parents are very happy. Eggs with a rare fish inside glimmer.</p>`);
    el.innerHTML = lines.join('');
    const price = nextHintPrice(st, sp);
    if (price !== null && !st.discovered.includes(sp.id)) {
      const what = stage === 0 ? 'Reveal the parents' : stage === 1 ? 'Reveal a clue' : 'Reveal the full recipe';
      const b = document.createElement('button');
      b.className = 'btn btn-ghost btn-small de-hint-btn';
      b.innerHTML = `${what} ${priceHtml({ pearls: price })}`;
      b.disabled = st.player.pearls < price;
      b.addEventListener('click', () => {
        if (st.player.pearls < price) return;
        st.player.pearls -= price;
        const e = entry(st, sp.id);
        e.hint = Math.max(e.hint || 0, stage) + 1;
        this.game.events.emit('dex:hint', sp.id, e.hint);
        this.game.events.emit('save:request');
        this.render();
      });
      el.appendChild(b);
      if (stage === 0) {
        const n = document.createElement('small');
        n.className = 'note';
        n.textContent = 'Tip: the parents are revealed for free once you own one of them.';
        el.appendChild(n);
      }
    }
  }

  startAnim(canvas, sp, sil) {
    const t0 = performance.now();
    const tick = (now) => {
      if (!canvas.isConnected) return;
      drawPortrait(canvas, sp, { silhouette: sil, t: (now - t0) / 1000, fill: 0.78, anim: true });
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stopAnim() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
}
