/**
 * Fish information panel: opens when a fish is tapped. Live-updates while open.
 * The head and the action buttons stay put; only the information in between scrolls.
 */
import { LESSON, TREAT, lessonPrice, treatPrice, lessonBlocked, treatBlocked, giveLesson, giveTreat } from '../data/care.js';
import { priceHtml } from './shopTabs.js';
import { fishStats, statBarsHtml, boostOf, loveLeft, takesKrill, STAT_NAMES } from '../data/stats.js';
import { traits, features, STAT_GENES } from '../sim/genes.js';
import { fishPalette, paintFish, portraitFit, markColour } from '../render/geneArt.js';
import { ICONS, moodFace } from './icons.js';
import { DECOR_BY_TYPE } from '../data/decor.js';
import { FOODS } from '../sim/food.js';
import { STAT_FOODS, STAT_BOOST } from '../data/upgrades.js';
import { openBoost } from './boostDialog.js';
import { petWait } from '../sim/wellbeing.js';
import { PERSONALITIES, friendLevel, friendProgress, FRIEND_NAMES } from '../data/traits.js';
import { happinessParts, moodWord } from '../sim/happiness.js';
import { TRICK_BY_ID, trickSlots, canLearn } from '../sim/tricks.js';
import { ILLNESSES } from '../sim/illness.js';
import { TRICK_LEVEL } from '../data/traits.js';
import { RARITY } from '../data/species.js';
import { starValue, starsHtml, appraisal } from '../data/stars.js';
import { fishSaleValue, TREASURES } from '../data/economy.js';
import { canProduce } from '../sim/treasures.js';
import { homeLines } from '../sim/company.js';
import { moveWithCare } from './homeDialog.js';
import { openFamilyTree } from './familyTree.js';
import { confirmDialog, detailsList, choiceDialog } from './dialogs.js';
import { breedStatus, partnerReport } from '../sim/breeding.js';
import { tankCount, activeIndex, tankUsed, tankFishCap } from '../sim/tanks.js';
import { FISH_ART, morphName } from '../render/fishArt.js';
import {
  speciesOf, stageOf, STAGE_LABEL, secondsToNextStage, formatDuration, sizeCm,
  hungerLabel, BABY_END,
} from '../sim/fish.js';

export class FishPanel {
  constructor(game) {
    this.game = game;
    this.fish = null;
    this.el = document.createElement('aside');
    this.el.className = 'panel fish-panel';
    this.el.innerHTML = `
      <button class="icon-btn panel-close" aria-label="Close">${ICONS.close}</button>
      <div class="fp-head">
        <div class="fp-name-row">
          <span class="fp-name"></span>
          <button class="icon-btn fp-rename" aria-label="Rename">${ICONS.pencil}</button>
          <button class="icon-btn fp-lock" aria-label="Protect this fish" aria-pressed="false">${ICONS.unlock}</button>
        </div>
        <div class="fp-sub"><span class="fp-sex"></span><span class="fp-species"></span><span class="chip fp-rarity"></span></div>
        <div class="fp-top">
          <canvas class="fp-portrait" width="168" height="112"></canvas>
          <div class="fp-side"><button class="fp-iv" aria-label="Star value"></button><div class="fp-stats"></div></div>
        </div>
      </div>
      <div class="fp-rows">
        <div class="fp-ill" hidden>
          <div class="fp-ill-text"><b class="fp-ill-name"></b><small class="fp-ill-why"></small></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.hunger} Hunger</span><em class="fp-hunger-note"></em></div>
          <div class="bar"><i class="fp-hunger bar-fill"></i></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.heart} Health</span><em class="fp-health-note"></em></div>
          <div class="bar"><i class="fp-health bar-fill health"></i></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span><i class="fp-face"></i> Happiness</span><em class="fp-happy-note"></em></div>
          <div class="bar"><i class="fp-happy bar-fill"></i></div>
          <div class="fp-why"></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.sprout} Growth</span><em class="fp-growth-note"></em></div>
          <div class="bar"><i class="fp-growth bar-fill growth"></i></div>
        </div>
        <div class="fp-row fp-friend-row"><span>Friendship</span><b class="fp-friend"></b></div>
        <div class="fp-row"><span>Tricks</span><b class="fp-tricks"></b></div>
        <div class="fp-row"><span>Personality</span><b class="fp-pers"></b></div>
        <div class="fp-row"><span>Likes</span><b class="fp-likes"></b></div>
        <div class="fp-genes"></div>
        <div class="fp-extra"></div>
        <div class="fp-row fp-treasure-row"><span>Treasure</span><b class="fp-treasure"></b></div>
        <div class="fp-row"><span>Age</span><b class="fp-age"></b></div>
        <div class="fp-row"><span>Stage</span><b class="fp-stage"></b></div>
        <div class="fp-row"><span>Size</span><b class="fp-size"></b></div>
        <div class="fp-home" hidden><span>Home</span><div></div></div>
      </div>
      <div class="fp-actions">
        ${['pet', 'pair', 'hoops', 'show', 'treat', 'lesson', 'gift', 'boost', 'tree', 'move', 'sell'].map((id) => `<button class="fp-act fp-${id}"></button>`).join('')}
      </div>`;
    document.body.appendChild(this.el);
    this.$ = (sel) => this.el.querySelector(sel);

    this.$('.panel-close').addEventListener('click', () => this.close());
    this.$('.fp-rename').addEventListener('click', () => this.rename());
    this.$('.fp-sell').addEventListener('click', () => this.sell());
    this.$('.fp-tree').addEventListener('click', () => { if (this.fish) openFamilyTree(this.game, this.fish.id); });
    this.$('.fp-move').addEventListener('click', () => this.move());
    this.$('.fp-pet').addEventListener('click', () => { if (this.fish) { this.game.wellbeing.pet(this.fish); this.refresh(); } });
    this.$('.fp-treat').addEventListener('click', () => { if (this.fish) this.game.hospital.treat(this.fish); this.update?.(); });
    this.$('.fp-iv').addEventListener('click', () => this.appraise());
    this.$('.fp-lock').addEventListener('click', () => {
      const f = this.fish;
      if (!f) return;
      f.starred = !f.starred;
      this.game.toasts.show(f.starred ? `${f.name} is protected: it can't be sold together with others, eaten or given to a customer.` : `${f.name} is no longer protected.`, { icon: 'lock', kind: 'answer', ms: 3200 });
      this.game.events.emit('save:request');
      this.refreshMood(f);
    });
    this.$('.fp-pair').addEventListener('click', () => { if (this.fish) this.game.breeding.startPairing(this.fish); });
    this.$('.fp-hoops').addEventListener('click', () => {
      const f = this.fish;
      if (!f) return;
      if (this.game.state.player.level < 2) { this.game.toasts.show('Splash Show unlocks at level 2.', { icon: 'play', kind: 'answer' }); return; }
      this.game.minigames.trainee = f;
      this.game.minigames.start('hoops');
    });
    this.$('.fp-lesson').addEventListener('click', () => {
      const f = this.fish;
      if (!f) return;
      const why = lessonBlocked(this.game.state, f);
      if (why) { this.game.toasts.show(why, { icon: 'warn', ms: 2500, kind: 'answer' }); return; }
      const n = f.tricks.length;
      if (giveLesson(this.game, f)) this.game.toasts.show(`${f.name} learned a new trick: ${TRICK_BY_ID[f.tricks[n]]?.name || 'trick'}!`, { icon: 'sparkle', tone: 'good', fish: f });
      this.refreshMood(f);
    });
    this.$('.fp-gift').addEventListener('click', () => {
      const f = this.fish;
      if (!f) return;
      const why = treatBlocked(this.game.state, f);
      if (why) { this.game.toasts.show(why, { icon: 'warn', ms: 2500, kind: 'answer' }); return; }
      if (giveTreat(this.game, f)) this.game.toasts.show(`${f.name} loved the treat!`, { icon: 'heart', tone: 'good', kind: 'quiet' });
      this.refreshMood(f);
    });
    this.$('.fp-boost').addEventListener('click', async () => { if (this.fish && await openBoost(this.game, this.fish)) this.refresh(); });
    this.$('.fp-show').addEventListener('click', () => {
      const f = this.fish;
      if (!f) return;
      if (!f.tricks?.length) this.game.toasts.show(`${f.name} doesn't know a trick yet. Tap Train to teach one (from friendship ${TRICK_LEVEL}).`, { icon: 'sparkle', ms: 3200, kind: 'answer' });
      else if (this.game.tricks.showOff(f)) this.game.manager?.stepAside(5000); // see the show
      else this.game.toasts.show(`${f.name} needs a short rest between tricks.`, { icon: 'sparkle', ms: 2200, kind: 'answer' });
    });
    this.$('.fp-pers').addEventListener('click', () => {
      const p = PERSONALITIES[this.fish?.personality];
      if (p) this.game.toasts.show(`${p.label}: ${p.desc}`, { icon: 'smile', ms: 4500, kind: 'answer' });
    });
    this.extraRows = []; // other modules (breeding) add rows: (fish, container) => void
    // taps on the panel must not reach the aquarium
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.timer = null;
  }

  open(fish) {
    this.fish = fish;
    this.lastStage = null;
    this.statKey = null;
    this.$('.fp-rows').scrollTop = 0;
    this.el.classList.add('open');
    this.game.syncPanels();
    this.refresh();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.refresh(), 500);
  }

  close() {
    const wasOpen = this.el.classList.contains('open');
    this.el.classList.remove('open');
    clearInterval(this.timer);
    this.fish = null;
    this.game.onPanelClosed?.();
    if (wasOpen) { this.game.manager?.fishClosed(); this.game.syncPanels(); }
  }

  get isOpen() { return !!this.fish; }

  async move() {
    const f = this.fish;
    if (!f) return;
    const st = this.game.state;
    const choices = [];
    for (let i = 0; i < tankCount(st); i++) {
      if (i === activeIndex(st)) continue;
      const used = tankUsed(st, i), cap = tankFishCap(st, i);
      choices.push({ label: `${st.tanks[i].name} (${used}/${cap})`, value: used < cap ? i : `full${i}`, tone: used < cap ? 'primary' : 'ghost' });
    }
    choices.push({ label: 'Cancel', value: null });
    const v = await choiceDialog({ title: `Move ${f.name}`, body: 'Pick a tank. Fish keep everything: friendship, tricks and records.', choices });
    if (typeof v === 'string') this.game.toasts.show(`${st.tanks[Number(v.slice(4))].name} is full.`, { icon: 'warn', tone: 'warn', kind: 'answer' });
    else if (typeof v === 'number' && this.game.fishById(f.id)) moveWithCare(this.game, f, v);
  }

  async sell() {
    const f = this.fish;
    if (!f) return;
    const v = fishSaleValue(f);
    const sp = speciesOf(f);
    const notes = [];
    if (this.game.state.fish.length === 1) notes.push({ text: 'This is your last fish. Your lagoon will be empty until you buy another.', tone: 'warn' });
    if (f.shiny) notes.push({ text: 'This is a rare shiny fish!', tone: 'warn' });
    if (f.growth < 1) notes.push({ text: 'Fish are worth more once they are fully grown.' });
    const ok = await confirmDialog({
      title: `Sell ${f.name}?`,
      body: detailsList([
        ['Species', sp.name],
        ['Stage', STAGE_LABEL[stageOf(f)]],
        ['You get', `${v.coins} coins${v.pearls ? ` + ${v.pearls} pearls` : ''}`],
      ], notes),
      confirm: `Sell ${f.name}`,
      tone: 'danger',
    });
    if (ok && this.game.fishById(f.id)) this.game.sellFish(f);
  }

  /** The star value in detail: three bars from 0 to 15. */
  appraise() {
    const f = this.fish, v = starValue(f);
    if (!v) return;
    const body = document.createElement('div');
    body.className = 'appraisal';
    body.innerHTML = `${starsHtml(v)}<div class="stat-bars">${Object.entries(v.parts).map(([id, n]) =>
      `<div class="stat-bar stat-${id}"><span>${STAT_NAMES[id]}</span><i class="${n === 15 ? 'full' : ''}"><b style="width:${(n / 15) * 100}%"></b></i><em>${n}</em></div>`).join('')}</div>
      ${speciesOf(f).perfect ? '<p>Bella is always perfect. Nobody does it better!</p>' : `<p>${appraisal(v)}</p><p class="note">Compared with other fish of its species. It was born with this and passes it on to its babies.</p>`}`;
    choiceDialog({ title: `${f.name}'s star value`, body, choices: [{ label: 'Close', value: null }] });
  }

  rename() {
    const f = this.fish;
    if (!f) return;
    const nameEl = this.$('.fp-name');
    const input = document.createElement('input');
    input.className = 'fp-name-input';
    input.maxLength = 16;
    input.value = f.name;
    nameEl.replaceWith(input);
    input.focus();
    input.select();
    const done = () => {
      const v = input.value.trim().slice(0, 16);
      if (v) { f.name = v; this.game.events.emit('fish:renamed', f); }
      input.replaceWith(nameEl);
      this.refresh();
    };
    input.addEventListener('blur', done, { once: true });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  }

  drawPortrait() {
    const f = this.fish;
    const c = this.$('.fp-portrait');
    const g = c.getContext('2d');
    const sp = speciesOf(f);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const art = FISH_ART[sp.art];
    if (!art) return;
    // portrait shows the fish at a readable size, scaled a little by its stage
    const k = 1.25 * (0.75 + 0.25 * Math.min(1, f.growth / BABY_END));
    g.setTransform(k, 0, 0, k, c.width / 2 + 4, c.height / 2);
    const fit = portraitFit(f, sp.art, c.width / 2 / k, c.height / 2 / k); g.scale(fit.k, fit.k); g.translate(fit.dx, fit.dy);
    paintFish(g, sp, fishPalette(sp, f).pal, { tail: 0.15, fin: 0.5, blink: 0, t: 0, sad: 0 }, f);
  }

  /** What this fish inherited, from whom, and what mutated. */
  renderGenes(f) {
    const el = this.$('.fp-genes'), kin = f.kin, G = f.genes;
    el.innerHTML = '';
    if (!G) return;
    const who = (from) => (!kin || from === undefined ? '' : from === 0 ? 'both parents' : `from ${kin[from - 1]}`);
    const line = (text, from, mut) => {
      const row = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small');
      b.textContent = text; s.textContent = mut ? 'new: a mutation!' : who(from);
      row.className = `gene${mut ? ' gene-mut' : ''}`; row.append(b, s); el.append(row);
    };
    const title = document.createElement('span');
    title.className = 'gene-title';
    title.textContent = kin ? `Child of ${kin[0]} and ${kin[1]}` : 'One of a kind';
    el.append(title);
    for (const x of features(f, markColour(speciesOf(f), f))) line(x.text[0].toUpperCase() + x.text.slice(1), x.from, x.mut);
    const T = traits(f);
    if (kin) for (const id of STAT_GENES) if (Math.abs(T[id]) >= 3 || G.mut.includes(id)) line(`${STAT_NAMES[id]} ${T[id] >= 0 ? '+' : '−'}${Math.abs(T[id])}`, G.from[id], G.mut.includes(id));
  }

  refreshMood(f) {
    const h = Math.round(f.happiness);
    this.$('.fp-face').innerHTML = moodFace(h);
    const bar = this.$('.fp-happy');
    bar.style.width = `${h}%`;
    bar.dataset.level = h >= 70 ? 'ok' : h >= 35 ? 'warn' : 'bad';
    this.$('.fp-happy-note').textContent = `${moodWord(h)} · ${h}%`;
    // the biggest reasons, good and bad
    const ctx = this.game.wellbeing.ctx;
    const why = this.$('.fp-why');
    if (ctx) {
      const parts = happinessParts(f, ctx).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 4);
      const html = parts.map((q) => `<span class="why ${q.value > 0 ? 'up' : 'down'}">${q.label} ${q.value > 0 ? '+' : '−'}${Math.abs(q.value)}</span>`).join('');
      if (why.innerHTML !== html) why.innerHTML = html;
    }
    const home = homeLines(f, this.game.state), homeEl = this.$('.fp-home'), homeHtml = home.map(() => '<b></b>').join('');
    homeEl.hidden = !home.length;
    homeEl.classList.toggle('trouble', home.some((l) => l.tone !== 'good')); // a warning goes to the top
    const hk = JSON.stringify(home);
    if (homeEl.dataset.key !== hk) {
      homeEl.dataset.key = hk;
      homeEl.lastElementChild.innerHTML = homeHtml;
      home.forEach((l, i) => { const b = homeEl.lastElementChild.children[i]; b.textContent = l.text; b.className = `home-${l.tone}`; });
    }
    const p = PERSONALITIES[f.personality];
    this.$('.fp-pers').textContent = p ? p.label : '—';
    this.$('.fp-likes').textContent = (f.likes || []).map((l) =>
      l.kind === 'decor' ? (DECOR_BY_TYPE[l.id]?.name || l.id) : (FOODS[l.id]?.name || l.id)).join(', ') || '—';
    const lvl = friendLevel(f.friendship);
    const hearts = Array.from({ length: 5 }, (_, i) => `<i class="fh ${i < lvl ? 'on' : ''}">${ICONS.heart}</i>`).join('');
    this.$('.fp-friend').innerHTML = `<span class="fh-row" title="${FRIEND_NAMES[lvl - 1]}">${hearts}</span>` +
      (lvl < 5 ? `<span class="fh-next"><i style="width:${Math.round(friendProgress(f.friendship) * 100)}%"></i></span>` : '');
    if (this.game.buddy?.id() === f.id) this.$('.fp-friend').insertAdjacentHTML('beforeend', '<span class="chip fp-buddy">Best buddy</span>');
    const iv = starValue(f), ivEl = this.$('.fp-iv'), ivHtml = iv ? starsHtml(iv) : '';
    ivEl.hidden = !iv;
    if (ivEl.dataset.html !== ivHtml) { ivEl.dataset.html = ivHtml; ivEl.innerHTML = ivHtml; }
    const stats = fishStats(f);
    const boost = boostOf(f);
    const sk = JSON.stringify([stats, boost?.stat]);
    if (this.statKey !== sk) { this.statKey = sk; this.$('.fp-stats').innerHTML = statBarsHtml(stats, { diff: traits(f), boosted: boost?.stat }); this.renderGenes(f); }
    const ill = f.illness ? ILLNESSES[f.illness.id] : null;
    const illEl = this.$('.fp-ill');
    illEl.hidden = !ill;
    if (ill) {
      this.$('.fp-ill-name').textContent = `${ill.name}: ${ill.symptom.toLowerCase()}`;
      this.$('.fp-ill-why').textContent = `${ill.cause} Medicine: ${this.game.state.medicine || 0} left.`;
    }
    const lock = this.$('.fp-lock');
    if (lock.classList.toggle('on', !!f.starred) !== this.lockOn) { this.lockOn = !!f.starred; lock.innerHTML = this.lockOn ? ICONS.lock : ICONS.unlock; }
    lock.title = f.starred ? 'Protected' : 'Not protected';
    lock.setAttribute('aria-pressed', String(!!f.starred));
    const slots = trickSlots(f);
    const known = (f.tricks || []).map((id) => TRICK_BY_ID[id]?.name).filter(Boolean);
    this.$('.fp-tricks').textContent = slots === 0 ? `From friendship ${TRICK_LEVEL}` : known.length ? `${known.join(', ')} (${known.length}/${slots})` : `None yet (0/${slots})`;
    this.refreshActions(f);
  }

  /** Fill one action button. `dim`: can't be used now, a tap says why. */
  act(id, { icon, label, sub = '', dim = false, hidden = false, badge = 0 }) {
    const b = this.$(`.fp-${id}`);
    b.hidden = hidden;
    b.classList.toggle('dim', dim);
    const html = `${icon}<span>${label}</span>${sub && `<small>${sub}</small>`}${badge ? `<i class="fp-badge">${badge}</i>` : ''}`;
    if (b.dataset.html !== html) { b.dataset.html = html; b.innerHTML = html; }
  }

  refreshActions(f) {
    const st = this.game.state, lvl = st.player.level, sick = !!f.illness;
    const cd = petWait(f), boost = boostOf(f), love = loveLeft(f), krill = takesKrill(f) ? st.foods.krill || 0 : 0;
    const portions = (boost ? 0 : STAT_FOODS.reduce((n, x) => n + (st.foods[x.id] || 0), 0)) + krill; // what it can take now
    const mins = (ms) => `${Math.ceil(ms / 60000)}m`;
    this.act('pet', { icon: ICONS.heart, label: cd > 0 ? `${Math.ceil(cd)}s` : 'Pet', dim: cd > 0 });
    const n = breedStatus(f).ready ? partnerReport(st, f).ready.length : 0;
    this.act('pair', { icon: ICONS.partner, label: 'Partner', dim: !n, badge: n });
    this.act('hoops', { icon: ICONS.play, label: 'Train', dim: lvl < 2 });
    // a sick fish needs medicine more than applause
    this.act('show', { icon: ICONS.sparkle, label: 'Show off', dim: !f.tricks?.length, hidden: sick });
    this.act('treat', { icon: ICONS.medicine, label: 'Medicine', dim: !st.medicine, hidden: !sick });
    this.act('lesson', { icon: ICONS.lesson, label: 'Lesson', sub: priceHtml({ coins: lessonPrice(f) }), dim: !!lessonBlocked(st, f), hidden: lvl < LESSON.level });
    this.act('gift', { icon: ICONS.gift, label: 'Treat', sub: priceHtml({ coins: treatPrice(f) }), dim: !!treatBlocked(st, f), hidden: lvl < TREAT.level });
    this.act('boost', {
      icon: ICONS.boost, label: boost ? STAT_NAMES[boost.stat] : love ? 'Love' : 'Boost', sub: boost ? `+${STAT_BOOST} · ${mins(boost.left)}` : love ? mins(love) : '',
      dim: !boost && !love && !portions, badge: portions, hidden: !!speciesOf(f).perfect || (lvl < STAT_FOODS[0].level && !boost && !love && !portions),
    });
    this.$('.fp-boost').classList.toggle('on', !!(boost || love));
    this.act('tree', { icon: ICONS.tree, label: 'Family', hidden: !f.genes });
    this.act('move', { icon: ICONS.tank, label: 'Move', hidden: tankCount(st) < 2 });
    this.act('sell', { icon: ICONS.sell, label: 'Sell', sub: priceHtml(fishSaleValue(f)), hidden: !!speciesOf(f).noSell });
  }

  refresh() {
    const f = this.fish;
    if (!f) return;
    if (!this.game.fishById(f.id)) { this.close(); return; }
    const sp = speciesOf(f);
    const stage = stageOf(f);
    if (stage !== this.lastStage) { this.drawPortrait(); this.lastStage = stage; }

    if (this.$('.fp-name')) this.$('.fp-name').textContent = f.name;
    this.$('.fp-species').textContent = (f.morph && !sp.breedingOnly ? `${morphName(sp, f.morph)} ` : '') + sp.name + (f.origin === 'caught' ? ', caught at the pond' : '');
    this.$('.fp-sex').innerHTML = f.sex === 'm' ? ICONS.male : ICONS.female;
    this.$('.fp-sex').title = f.sex === 'm' ? 'Male' : 'Female';
    const r = RARITY[sp.rarity];
    const rar = this.$('.fp-rarity');
    rar.textContent = f.shiny ? `${r.label} · Shiny` : r.label;
    rar.style.background = r.color;

    this.$('.fp-age').textContent = formatDuration(f.ageSec);
    this.$('.fp-stage').textContent = STAGE_LABEL[stage];
    this.$('.fp-size').textContent = `${sizeCm(f)} cm`;

    this.$('.fp-growth').style.width = `${Math.round(f.growth * 100)}%`;
    const next = secondsToNextStage(f);
    let gNote = 'Fully grown';
    if (next !== null) {
      gNote = `${stage === 'baby' ? 'Juvenile' : 'Adult'} in ${formatDuration(next)}`;
      if (f.health < 50) gNote = 'Paused (unwell)';
      if (f.m?.badHome) gNote = 'Paused (wrong home)';
    }
    this.$('.fp-growth-note').textContent = gNote;

    const h = this.$('.fp-hunger');
    h.style.width = `${Math.round(f.hunger)}%`;
    h.dataset.level = f.hunger >= 100 ? 'bad' : f.hunger >= 60 ? 'warn' : 'ok';
    this.$('.fp-hunger-note').textContent = hungerLabel(f.hunger);

    this.$('.fp-health').style.width = `${Math.round(f.health)}%`;
    this.$('.fp-health').dataset.level = f.health < 30 ? 'bad' : f.health < 70 ? 'warn' : 'ok';
    this.$('.fp-health-note').textContent = `${Math.round(f.health)}%`;
    this.refreshMood(f);

    // treasure production
    const tr = TREASURES[sp.treasure.kind];
    let tText;
    if (f.growth < 1) tText = `${tr.name}s when grown`;
    else if (f.m?.badHome) tText = 'Paused: wrong home';
    else if (!canProduce(f)) tText = 'Paused until healthy';
    else {
      const ms = Math.max(0, (f.nextTreasureAt || 0) - Date.now());
      tText = ms < 1000 ? 'Any moment now' : `${tr.name} in ${formatDuration(ms / 1000)}`;
    }
    this.$('.fp-treasure').textContent = tText;

    const extra = this.$('.fp-extra');
    for (const fn of this.extraRows) fn(f, extra);
  }
}
