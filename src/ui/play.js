/**
 * Play panel: minigames (and, in later sections, daily tasks and contests).
 * Other modules add tabs with addTab(id, label, render).
 */
import { SidePanel } from './sidePanel.js';
import { ICONS } from './icons.js';

export class PlayPanel extends SidePanel {
  constructor(game) {
    super(game, { className: 'play-panel', title: 'Play', wide: true });
    this.tabs = [{ id: 'games', label: 'Games', render: (el) => this.renderGames(el) },
      { id: 'trips', label: 'Trips', render: (el) => this.renderGames(el, 'trips') }];
    this.tab = 'games';
    this.liveMs = 2000;
    game.hud.addNav('play', 'Play', ICONS.play, () => this.toggle(), 'collection');
    this.renderTabs();
  }

  addTab(id, label, render) {
    this.tabs.push({ id, label, render });
    this.renderTabs();
  }

  renderTabs() {
    this.head.innerHTML = `<div class="seg tabs" role="tablist" aria-label="Play sections">${
      this.tabs.map((t) => `<button role="tab" data-tab="${t.id}">${t.label}<i class="badge" hidden></i></button>`).join('')}</div>`;
    this.head.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.tab = b.dataset.tab; this.render(); }));
  }

  open(tab = null) {
    if (tab) this.tab = tab;
    super.open();
  }

  setTabBadge(id, on) {
    const b = this.head.querySelector(`[data-tab="${id}"] .badge`);
    if (b) b.hidden = !on;
  }

  render() {
    this.head.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === this.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    this.body.innerHTML = '';
    const tab = this.tabs.find((t) => t.id === this.tab) || this.tabs[0];
    tab.render(this.body);
    this.lastKey = this.key();
  }

  key() {
    const st = this.game.state;
    return JSON.stringify([this.tab, st.player.level, Math.round(st.cleanliness), st.fish.length,
      Object.values(st.games || {}).map((g) => g.lastAt).join(), this.tab === 'trips' ? Math.floor(Date.now() / 30000) : 0, this.extraKey?.() || '']);
  }

  refresh() { if (this.key() !== this.lastKey) this.render(); }

  renderGames(el, tab = 'games') {
    const game = this.game, st = game.state, mgr = game.minigames;
    const intro = document.createElement('p');
    intro.className = 'play-intro';
    intro.textContent = tab === 'trips'
      ? 'Little trips away from the tank: go fishing, or explore a spot and hunt for hidden things. Each trip needs a short rest before you go again.'
      : 'Games cheer your fish up and build friendship. In some, you pick one fish to play with, and its speed, agility and stamina matter.';
    el.appendChild(intro);
    const grid = document.createElement('div');
    grid.className = 'game-grid';
    for (const Cls of mgr.games.values()) {
      if (Cls.tab !== tab) continue;
      const card = document.createElement('div');
      card.className = 'game-card';
      const why = mgr.whyNot(Cls);
      const rec = st.games?.[Cls.id];
      card.innerHTML = `
        <div class="gc-icon">${GAME_ICONS[Cls.id] || ICONS.play}</div>
        <div class="gc-text">
          <b class="gc-title"></b>
          <span class="gc-blurb"></span>
          <span class="gc-meta"></span>
        </div>
        <button class="btn btn-primary gc-play">Play</button>`;
      card.querySelector('.gc-title').textContent = Cls.title;
      card.querySelector('.gc-blurb').textContent = why || Cls.blurb;
      const meta = [];
      if (rec?.best) meta.push(`Best: ${Cls.id === 'glass' ? rec.best + '%' : rec.best}`);
      if (mgr.tired(Cls.id)) meta.push('Played recently: half rewards');
      card.querySelector('.gc-meta').textContent = meta.join(' · ');
      const btn = card.querySelector('.gc-play');
      btn.disabled = !!why;
      if (why) card.classList.add('gc-off');
      btn.addEventListener('click', () => mgr.start(Cls.id));
      grid.appendChild(card);
    }
    el.appendChild(grid);
  }
}

/** Small illustrations for the game cards. */
const GAME_ICONS = {
  chase: `<svg viewBox="0 0 48 48"><defs><radialGradient id="gcg"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffe680"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs><circle cx="30" cy="18" r="14" fill="url(#gcg)"/><path d="M6 32q8-8 16 0q-8 8-16 0z" fill="#ff9a3c"/><path d="M6 32l-4-4v8z" fill="#ff7a2a"/><circle cx="18" cy="31" r="1.6" fill="#1d2a3a"/></svg>`,
  bubbles: `<svg viewBox="0 0 48 48"><circle cx="16" cy="30" r="9" fill="#dff6ff" stroke="#fff" stroke-width="2.5"/><circle cx="31" cy="17" r="7" fill="#fff1c2" stroke="#ffc83d" stroke-width="2.5"/><circle cx="36" cy="34" r="5" fill="#dff6ff" stroke="#fff" stroke-width="2"/><circle cx="13" cy="27" r="2" fill="#fff"/></svg>`,
  glass: `<svg viewBox="0 0 48 48"><rect x="5" y="7" width="38" height="34" rx="6" fill="#bfeaf5"/><circle cx="13" cy="33" r="7" fill="#8fbf5f" opacity=".8"/><circle cx="35" cy="14" r="6" fill="#8fbf5f" opacity=".8"/><path d="M14 14l18 18" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="28" y="28" width="12" height="7" rx="2" transform="rotate(45 34 31)" fill="#ff9a3c"/></svg>`,
  hoops: `<svg viewBox="0 0 48 48"><ellipse cx="16" cy="24" rx="6" ry="12" fill="none" stroke="#ff5d8f" stroke-width="4"/><ellipse cx="34" cy="20" rx="5" ry="10" fill="none" stroke="#ffc83d" stroke-width="4"/><path d="M4 34q6-5 12 0q-6 5-12 0z" fill="#4fb3e8"/></svg>`,
  memory: `<svg viewBox="0 0 48 48"><path d="M6 34q8-16 16 0z" fill="#ffb3c7"/><path d="M26 34q8-16 16 0z" fill="#ffb3c7"/><circle cx="34" cy="38" r="4" fill="#fff6e0" stroke="#e8d3a8" stroke-width="1.5"/><path d="M10 34h8M30 34h8" stroke="#e07a98" stroke-width="2"/></svg>`,
  shark: `<svg viewBox="0 0 48 48"><path d="M4 26q10-14 30-10q8 2 11 8q-3 6-11 8q-20 4-30-6z" fill="#7aa3c4"/><path d="M18 17l6-10l4 10z" fill="#5f86a8"/><path d="M4 26l-3-9v18z" fill="#5f86a8"/><path d="M30 29q6 3 13-3" stroke="#7a2e3e" stroke-width="2.5" fill="none"/><circle cx="36" cy="21" r="2.6" fill="#fff"/><circle cx="36.6" cy="21" r="1.4" fill="#1f2a3a"/><path d="M8 40q4-3 8 0q-4 3-8 0z" fill="#ff9a3c"/></svg>`,
  tower: `<svg viewBox="0 0 48 48"><path d="M8 40q8-5 16 0q-8 4-16 0z" fill="#5fbf5a"/><path d="M24 28q8-5 16 0q-8 4-16 0z" fill="#ffd34d"/><path d="M10 16q8-5 16 0q-8 4-16 0z" fill="#e8cf95"/><path d="M30 12q4-4 8 0q-4 4-8 0z" fill="#ff9a3c"/><path d="M30 12l-3-3v6z" fill="#ff7a2a"/><path d="M34 18v6M31 21l3 3l3-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  rush: `<svg viewBox="0 0 48 48"><path d="M4 12h14M10 20h12M2 30h10M8 38h14" stroke="#bfefff" stroke-width="3" stroke-linecap="round"/><path d="M18 24q8-7 16 0q-8 7-16 0z" fill="#ff9a3c"/><path d="M18 24l-5-4v8z" fill="#ff7a2a"/><circle cx="29" cy="23" r="1.6" fill="#1f2a3a"/><circle cx="42" cy="34" r="6" fill="#7d8a96"/></svg>`,
  dive: `<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="8" fill="#0f3550"/><path d="M4 10h40" stroke="#bff3ff" stroke-width="3"/><path d="M18 22q6-5 12 0q-6 5-12 0z" fill="#ffc83d"/><path d="M24 28v6M21 31l3 3l3-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 40l4-5l4 5z" fill="#4fd3c4"/><circle cx="32" cy="38" r="3" fill="#ffd34d"/></svg>`,
  says: `<svg viewBox="0 0 48 48"><circle cx="14" cy="14" r="8" fill="#ff5d8f"/><circle cx="34" cy="14" r="8" fill="#ffc83d" opacity=".55"/><circle cx="14" cy="34" r="8" fill="#5fd36a" opacity=".55"/><circle cx="34" cy="34" r="8" fill="#4fb3e8" opacity=".55"/><circle cx="14" cy="14" r="11" fill="none" stroke="#ff5d8f" stroke-width="2"/></svg>`,
  frenzy: `<svg viewBox="0 0 48 48"><circle cx="31" cy="15" r="11" fill="#fff"/><circle cx="20" cy="27" r="3" fill="#fff"/><path d="M26 14l6-5l5 4l-6 5z" fill="#e8833a"/><path d="M6 38q8-7 16 0q-8 7-16 0z" fill="#7bd567"/><path d="M6 38l-4-4v8z" fill="#4fb04f"/><circle cx="17" cy="37" r="1.6" fill="#1f2a3a"/></svg>`,
  race: `<svg viewBox="0 0 48 48"><path d="M4 14h40M4 34h40" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/><path d="M10 24q8-7 16 0q-8 7-16 0z" fill="#ff9a3c"/><path d="M10 24l-5-4v8z" fill="#ff7a2a"/><circle cx="21" cy="23" r="1.6" fill="#1f2a3a"/><rect x="38" y="6" width="4" height="36" fill="#1f2a3a"/><rect x="38" y="6" width="4" height="6" fill="#fff"/><rect x="38" y="18" width="4" height="6" fill="#fff"/><rect x="38" y="30" width="4" height="6" fill="#fff"/><circle cx="24" cy="24" r="16" fill="none" stroke="#6dff7a" stroke-width="2.5"/></svg>`,
  reef: `<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="8" fill="#ffe8d4"/><circle cx="14" cy="14" r="6" fill="#ffb3c7"/><circle cx="24" cy="14" r="6" fill="#ffb3c7"/><circle cx="34" cy="14" r="6" fill="#ffb3c7"/><circle cx="14" cy="26" r="6" fill="#7fd6ff"/><circle cx="24" cy="26" r="6" fill="#ffd23f"/><circle cx="34" cy="26" r="6" fill="#7fd6ff"/><circle cx="14" cy="37" r="6" fill="#ffd23f"/><circle cx="24" cy="37" r="6" fill="#7fd6ff"/><circle cx="34" cy="37" r="6" fill="#ffd23f"/></svg>`,
  fishing: `<svg viewBox="0 0 48 48"><rect x="0" y="0" width="48" height="22" fill="#bff0ff"/><rect x="0" y="22" width="48" height="26" fill="#3cc3d6"/><path d="M6 6l20 14" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/><path d="M26 20q6 4 8 10" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="34" cy="28" r="4" fill="#ff5d5d"/><path d="M8 38q6-5 12 0q-6 5-12 0z" fill="rgba(8,50,70,.35)"/></svg>`,
  wreck: `<svg viewBox="0 0 48 48"><rect x="0" y="0" width="48" height="48" rx="8" fill="#2f8db0"/><path d="M6 34l6 8h24l6-8z" fill="#8a5a35"/><path d="M22 34V12" stroke="#6b4a2a" stroke-width="3"/><path d="M23 14l12 4l-12 10z" fill="#f4ead0"/><rect x="0" y="42" width="48" height="6" fill="#e8cf95"/></svg>`,
  coral: `<svg viewBox="0 0 48 48"><rect x="0" y="0" width="48" height="48" rx="8" fill="#5fd0e8"/><path d="M12 44V28M12 32l-6-8M12 30l6-10" stroke="#ff7a8a" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="38" r="8" fill="#ffb38a"/><path d="M38 44V22M38 30l6-6" stroke="#b07ae8" stroke-width="4" stroke-linecap="round"/></svg>`,
  kelp: `<svg viewBox="0 0 48 48"><rect x="0" y="0" width="48" height="48" rx="8" fill="#2f8f7a"/><path d="M10 46q-6-14 2-26t0-18M24 46q6-16-2-28t2-16M38 46q-4-12 2-22t-2-20" stroke="#7bd567" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  grotto: `<svg viewBox="0 0 48 48"><rect x="0" y="0" width="48" height="48" rx="8" fill="#1f2266"/><circle cx="36" cy="10" r="6" fill="#fff8d0"/><path d="M4 46q4-26 20-28q16 2 20 28z" fill="#3a3a6a"/><path d="M18 46l4-12l4 12z" fill="#9ee7ff"/><path d="M26 46l3-8l3 8z" fill="#c8a8ff"/></svg>`,
  catch: `<svg viewBox="0 0 48 48"><circle cx="14" cy="10" r="3" fill="#ff9a3c"/><circle cx="26" cy="18" r="3" fill="#ffc83d"/><circle cx="36" cy="8" r="3" fill="#ff9a3c"/><path d="M12 36q10-9 20 0q-10 9-20 0z" fill="#7bd567"/><path d="M12 36l-5-5v10z" fill="#4fb04f"/><circle cx="27" cy="34" r="2" fill="#1d2a3a"/></svg>`,
};
