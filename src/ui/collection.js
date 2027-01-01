/**
 * Goals: achievements with rewards to claim, and the Hall of fame. (Fish moved to the Fishdex.)
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { SPECIES, RARITY } from '../data/species.js';
import { visibleAchievements, achStatus, readyCount, ACHIEVEMENTS } from '../data/achievements.js';
import { drawPortrait } from './portrait.js';
import { priceHtml } from './shopTabs.js';
import { renderHall, hallKey } from './hall.js';
import { hallReady } from '../sim/hall.js';

export class CollectionPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'collection-panel', title: 'Goals', wide: true });
    this.tab = 'goals';
    this.liveMs = 1500;
    this.head.innerHTML = `
      <div class="seg tabs" role="tablist" aria-label="Goals">
        <button role="tab" data-tab="goals">Goals<i class="badge" hidden></i></button>
        <button role="tab" data-tab="hall">Hall of fame<i class="badge" hidden></i></button>
      </div>`;
    this.head.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.tab = b.dataset.tab; this.render(); }));
    game.hud.addNav('collection', 'Goals', ICONS.trophy, () => this.toggle(), 'decor');

    const sync = () => this.syncBadge();
    for (const ev of ['species:discovered', 'treasure:collected', 'fish:bred', 'egg:hatched', 'fish:grew', 'level:up',
      'decor:changed', 'theme:bought', 'fish:sold', 'item:sold', 'state:loaded', 'fish:ate', 'fish:perfect']) game.events.on(ev, sync);
    game.events.on('species:discovered', () => {
      if (this.game.state.discovered.length > 1) { this.game.flags.collectionNew = true; this.syncBadge(); }
    });
  }

  open(tab = null) {
    if (tab) this.tab = tab;
    super.open();
  }

  onOpen() {
    if (this.game.flags.collectionNew) { this.game.flags.collectionNew = false; this.syncBadge(); }
  }

  syncBadge() {
    const st = this.game.state;
    if (!st) return;
    const ready = readyCount(st), hall = hallReady(st);
    this.head.querySelector('[data-tab="hall"] .badge').hidden = hall === 0;
    this.game.hud.setBadge('collection', ready > 0 || hall > 0 || !!st.flags.collectionNew);
    const tb = this.head.querySelector('[data-tab="goals"] .badge');
    tb.hidden = ready === 0;
    if (ready > (this.lastReady || 0) && this.lastReady !== undefined) {
      this.game.toasts.show('Goal reached! Claim your reward in Goals.', { icon: 'star', tone: 'good', topic: 'goal' });
    }
    this.lastReady = ready;
  }

  render() {
    this.head.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === this.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    this.body.innerHTML = '';
    if (this.tab === 'hall') renderHall(this.body, this.game, () => { this.render(); this.syncBadge(); });
    else this.renderGoals();
    this.lastKey = this.key();
  }

  key() {
    const st = this.game.state;
    if (this.tab === 'hall') return hallKey(st);
    return JSON.stringify([this.tab, st.discovered.length, st.fish.length, st.player.level, st.shinies.length,
      this.tab === 'goals' ? ACHIEVEMENTS.map((a) => achStatus(st, a)[0] + a.progress(st)[0]).join() : '']);
  }

  refresh() {
    if (this.key() !== this.lastKey) this.render();
  }

  // ---------- goals ----------

  renderGoals() {
    const st = this.game.state;
    const list = visibleAchievements(st);
    const done = ACHIEVEMENTS.filter((a) => st.achievements[a.id]).length;
    const head = document.createElement('div');
    head.className = 'shop-bar';
    head.innerHTML = `<span class="sp-cap">${done} of ${ACHIEVEMENTS.length} goals completed</span>
      <div class="meter"><i style="width:${(done / ACHIEVEMENTS.length) * 100}%"></i></div>`;
    this.body.appendChild(head);

    const order = { ready: 0, open: 1, claimed: 2 };
    list.sort((a, b) => order[achStatus(st, a)] - order[achStatus(st, b)]);
    const ul = document.createElement('ul');
    ul.className = 'item-list goal-list';
    for (const a of list) {
      const status = achStatus(st, a);
      const [cur, target] = a.progress(st);
      const li = document.createElement('li');
      li.className = `item-row goal goal-${status}`;
      li.innerHTML = `<span class="item-icon icon-box goal-icon">${status === 'open' ? ICONS.star : ICONS.trophy}</span>
        <div class="item-info"><b></b><small></small>
          <div class="meter meter-small"><i style="width:${(cur / target) * 100}%"></i></div>
        </div>
        <div class="item-actions item-actions-col"></div>`;
      li.querySelector('b').textContent = a.name;
      li.querySelector('small').textContent = status === 'open' ? `${a.desc} (${cur.toLocaleString('en')}/${target.toLocaleString('en')})` : a.desc;
      const act = li.querySelector('.item-actions');
      if (status === 'ready') {
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary btn-buy';
        btn.innerHTML = `<span class="buy-word">Claim</span>${priceHtml(a.reward)}`;
        btn.addEventListener('click', () => this.claim(a));
        act.appendChild(btn);
      } else if (status === 'open') {
        act.innerHTML = `<span class="reward">${priceHtml(a.reward)}</span>`;
      } else {
        act.innerHTML = '<span class="buy-why done">Done</span>';
      }
      ul.appendChild(li);
    }
    this.body.appendChild(ul);
  }

  claim(a) {
    const g = this.game, st = g.state;
    if (achStatus(st, a) !== 'ready') return;
    st.achievements[a.id] = Date.now();
    st.player.coins += a.reward.coins || 0;
    st.player.pearls += a.reward.pearls || 0;
    const parts = [];
    if (a.reward.coins) parts.push(`${a.reward.coins} coins`);
    if (a.reward.pearls) parts.push(`${a.reward.pearls} pearls`);
    g.toasts.show(`${a.name}: you got ${parts.join(' and ')}!`, { icon: 'trophy', tone: 'good', kind: 'quiet' });
    g.xp(15);
    g.events.emit('achievement:claimed', a);
    g.events.emit('save:request');
    this.render();
    this.syncBadge();
  }
}
