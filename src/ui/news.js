/**
 * The bell next to the settings wheel: a list of what happened, instead of
 * pop-ups. Tapping a line leads to the fish or the place it is about.
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';
import { confirmDialog } from './dialogs.js';
import { addNews, sweepNews, unreadNews, newsText, newsTarget } from '../sim/news.js';
import { tankCount, tankOfFish, activeIndex } from '../sim/tanks.js';

const ago = (ms) => {
  const m = Math.floor((Date.now() - ms) / 60e3);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 2880 ? 'yesterday' : `${Math.floor(m / 1440)} days ago`;
};

export class NewsPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'news-panel', title: 'News' });
    this.liveMs = 1000;
    this.wait = 0;
    this.fresh = new Set(); // unread when the list was opened
    this.key = '';
    this.head.innerHTML = '<button class="btn btn-small btn-ghost news-clear">Clear all</button>';
    this.head.firstChild.addEventListener('click', () => { this.state.news = []; this.sync(); this.render(); game.events.emit('save:request'); });

    this.button = document.createElement('button');
    this.button.className = 'corner-btn news-btn';
    this.button.innerHTML = `${ICONS.bell}<i class="news-count" hidden></i>`;
    this.button.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.button.addEventListener('click', () => this.toggle());
    document.body.appendChild(this.button);

    game.events.on('state:loaded', () => { this.fresh.clear(); this.key = ''; this.wait = 0; });
    game.systems.push(this);
  }

  get state() { return this.game.state; }

  add(text, opts) {
    if (!this.state) return null;
    const m = addNews(this.state, text, opts);
    if (this.isOpen) { this.fresh.add(m.id); m.read = true; this.refresh(); }
    this.sync();
    return m;
  }

  update(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 1;
    sweepNews(this.state, this.game);
    this.sync();
  }

  /** The number on the bell; red when a fish is in danger. */
  sync() {
    const un = unreadNews(this.state), n = un.length, c = this.button.querySelector('.news-count');
    c.hidden = !n;
    c.textContent = n > 9 ? '9+' : String(n);
    c.classList.toggle('danger', un.some((m) => m.danger));
    this.button.setAttribute('aria-label', n ? `News, ${n} unread` : 'News');
  }

  onOpen() { this.body.scrollTop = 0; }

  render() {
    sweepNews(this.state, this.game);
    for (const m of unreadNews(this.state)) { this.fresh.add(m.id); m.read = true; }
    this.sync();
    this.key = this.lineKey();
    this.head.firstChild.hidden = !this.state.news?.length;
    this.body.replaceChildren(...(this.state.news || []).map((m) => this.line(m)));
    if (!this.state.news?.length) {
      const p = document.createElement('p');
      p.className = 'note news-none';
      p.textContent = 'Nothing new. Everything that happens in your tanks is listed here.';
      this.body.append(p);
    }
  }

  onClose() { this.fresh.clear(); this.game.events.emit('save:request'); }

  lineKey() { return (this.state.news || []).map((m) => `${m.id}:${m.at}:${m.parts.length}:${ago(m.at)}:${!!newsTarget(this.state, m)}`).join('|'); }

  /** Rebuild only when something changed, so a tap never hits a line that is being replaced. */
  refresh() { if (this.lineKey() !== this.key) { const y = this.body.scrollTop; this.render(); this.body.scrollTop = y; } }

  line(m) {
    const st = this.state, to = newsTarget(st, m), b = document.createElement(to ? 'button' : 'div');
    b.className = `news-line news-${m.danger ? 'danger' : m.tone}${this.fresh.has(m.id) ? ' fresh' : ''}`;
    b.innerHTML = `<span class="news-icon">${ICONS[m.icon] || ICONS.star}</span><span class="news-words"><b></b><small></small></span>${to ? '<span class="news-go" aria-hidden="true">›</span>' : ''}`;
    b.querySelector('b').textContent = newsText(m);
    const tank = tankCount(st) > 1 && st.tanks.find((t) => t.id === m.tank)?.name;
    b.querySelector('small').textContent = [tank, ago(m.at)].filter(Boolean).join(' · ');
    if (to) b.addEventListener('click', () => this.follow(to));
    return b;
  }

  async follow(to) {
    const g = this.game, st = this.state;
    if (to.place) {
      const [panel, tab] = to.place.split(':');
      if (panel === 'decorate') { this.close(); g.decorate.enter(); return; }
      const p = { shop: g.shop, play: g.play, goals: g.collection, fishdex: g.fishdex, fish: g.manager, bag: g.inventory }[panel];
      if (panel === 'goals') p?.open('goals'); else p?.open(tab || undefined);
      return;
    }
    const i = tankOfFish(st, to.fish);
    if (i < 0) { this.render(); return; }
    if (i !== activeIndex(st)) {
      const name = st.tanks[i].name;
      if (!await confirmDialog({ title: `Go to ${name}?`, body: `${to.fish.name} lives in ${name}.`, confirm: 'Go there', cancel: 'Stay here' })) return;
      if (!g.switchTank(i)) return;
    }
    const f = g.fishById(to.fish.id);
    if (f) g.select(f);
  }
}
