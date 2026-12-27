/**
 * Top-left status bar: level badge with XP ring, coins and pearls.
 * Numbers count up smoothly and bump when they change.
 */
import { ICONS, moodFace } from './icons.js';
import { tankHappiness, moodWord } from '../sim/happiness.js';
import { levelProgress } from '../sim/progression.js';
import { xpToNext, MAX_LEVEL } from '../data/economy.js';

export class TopBar {
  constructor(game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.className = 'topbar';
    this.el.innerHTML = `
      <div class="tb-level" title="Level">
        <svg viewBox="0 0 44 44" class="tb-ring" aria-hidden="true">
          <circle cx="22" cy="22" r="19" class="ring-bg"/>
          <circle cx="22" cy="22" r="19" class="ring-fg"/>
        </svg>
        <b class="tb-lvl">1</b>
      </div>
      <div class="tb-pill tb-coins" title="Coins"><span class="tb-icon">${ICONS.coin}</span><b>0</b></div>
      <div class="tb-pill tb-pearls" title="Pearls"><span class="tb-icon">${ICONS.pearl}</span><b>0</b></div>
      <button class="tb-pill tb-mood" title="Tank mood"><span class="tb-icon"></span><b>–</b></button>`;
    document.body.appendChild(this.el);
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.querySelector('.tb-level').addEventListener('click', () => this.showLevelInfo());
    this.el.querySelector('.tb-mood').addEventListener('click', () => this.showMoodInfo());
    this.lastMood = null;
    this.shown = { coins: null, pearls: null };
    this.ring = this.el.querySelector('.ring-fg');
    this.circ = 2 * Math.PI * 19;
    this.ring.style.strokeDasharray = `${this.circ}`;
    this.tick = this.tick.bind(this);
    setInterval(this.tick, 60);
  }

  showLevelInfo() {
    const p = this.game.state?.player;
    if (!p) return;
    const msg = p.level >= MAX_LEVEL ? `Level ${p.level}: the highest level!`
      : `Level ${p.level}: ${p.xp} / ${xpToNext(p.level)} XP to level ${p.level + 1}`;
    this.game.toasts.show(msg, { icon: 'star' });
  }

  showMoodInfo() {
    const st = this.game.state;
    if (!st) return;
    const h = tankHappiness(st);
    const clean = Math.round(st.cleanliness ?? 100);
    const mood = h === null ? 'Your tank is empty.' : `Your fish are ${moodWord(h).toLowerCase()} on average (${Math.round(h)}%).`;
    const glass = clean >= 80 ? 'The glass is sparkling clean.' : clean >= 50 ? `The glass is ${clean}% clean.` : `The glass is getting green (${clean}% clean).`;
    this.game.toasts.show(`${mood} ${glass} Tap a fish to see what makes it happy.`, { icon: 'smile', ms: 5500 });
  }

  /** World-space point of the counter a treasure kind flies to. */
  targetFor(kind) {
    const el = this.el.querySelector(kind === 'pearl' ? '.tb-pearls' : kind === 'coin' ? '.tb-coins' : '.tb-level');
    const target = kind === 'coin' || kind === 'pearl' ? el : (document.querySelector('[data-nav="bag"]') || el);
    const r = target.getBoundingClientRect();
    return this.game.renderer.toWorld(r.left + r.width / 2, r.top + r.height / 2);
  }

  tick() {
    const st = this.game.state;
    if (!st) return;
    const p = st.player;
    this.el.querySelector('.tb-lvl').textContent = p.level;
    this.ring.style.strokeDashoffset = `${this.circ * (1 - levelProgress(st))}`;
    const h = tankHappiness(st);
    const mood = h === null ? null : Math.round(h);
    if (mood !== this.lastMood) {
      this.lastMood = mood;
      const pill = this.el.querySelector('.tb-mood');
      pill.querySelector('.tb-icon').innerHTML = moodFace(mood ?? 50);
      pill.querySelector('b').textContent = mood === null ? '–' : `${mood}%`;
    }
    this.el.querySelector('.tb-mood').classList.toggle('dirty', (st.cleanliness ?? 100) < 60);
    for (const key of ['coins', 'pearls']) {
      const target = p[key];
      let v = this.shown[key];
      if (v === null) v = target;
      if (v !== target) {
        const step = Math.max(1, Math.ceil(Math.abs(target - v) / 6));
        v = v < target ? Math.min(target, v + step) : Math.max(target, v - step);
        const pill = this.el.querySelector(`.tb-${key}`);
        pill.classList.remove('bump');
        void pill.offsetWidth;
        pill.classList.add('bump');
      }
      this.shown[key] = v;
      this.el.querySelector(`.tb-${key} b`).textContent = v.toLocaleString();
    }
  }
}
