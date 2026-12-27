/**
 * Fish information panel: opens when a fish is tapped. Live-updates while open.
 */
import { ICONS } from './icons.js';
import { RARITY } from '../data/species.js';
import { FISH_ART, paletteFor } from '../render/fishArt.js';
import {
  speciesOf, stageOf, STAGE_LABEL, secondsToNextStage, formatDuration, sizeCm,
  hungerLabel, moodOf, BABY_END,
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
        <canvas class="fp-portrait" width="168" height="112"></canvas>
        <div class="fp-title">
          <div class="fp-name-row">
            <span class="fp-name"></span>
            <button class="icon-btn fp-rename" aria-label="Rename">${ICONS.pencil}</button>
          </div>
          <div class="fp-sub"><span class="fp-sex"></span><span class="fp-species"></span></div>
          <span class="chip fp-rarity"></span>
        </div>
      </div>
      <div class="fp-rows">
        <div class="fp-row"><span>Age</span><b class="fp-age"></b></div>
        <div class="fp-row"><span>Stage</span><b class="fp-stage"></b></div>
        <div class="fp-row"><span>Size</span><b class="fp-size"></b></div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.sprout} Growth</span><em class="fp-growth-note"></em></div>
          <div class="bar"><i class="fp-growth bar-fill growth"></i></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.hunger} Hunger</span><em class="fp-hunger-note"></em></div>
          <div class="bar"><i class="fp-hunger bar-fill"></i></div>
        </div>
        <div class="fp-bar-row">
          <div class="fp-bar-label"><span>${ICONS.heart} Health</span><em class="fp-health-note"></em></div>
          <div class="bar"><i class="fp-health bar-fill health"></i></div>
        </div>
        <div class="fp-row"><span>Mood</span><b class="fp-mood"></b></div>
      </div>`;
    document.body.appendChild(this.el);
    this.$ = (sel) => this.el.querySelector(sel);

    this.$('.panel-close').addEventListener('click', () => this.close());
    this.$('.fp-rename').addEventListener('click', () => this.rename());
    // taps on the panel must not reach the aquarium
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.timer = null;
  }

  open(fish) {
    this.fish = fish;
    this.lastStage = null;
    this.el.classList.add('open');
    document.body.classList.add('panel-open');
    this.refresh();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.refresh(), 500);
  }

  close() {
    if (this.el.classList.contains('open')) document.body.classList.remove('panel-open');
    this.el.classList.remove('open');
    clearInterval(this.timer);
    this.fish = null;
    this.game.onPanelClosed?.();
  }

  get isOpen() { return !!this.fish; }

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
    art(g, paletteFor(sp, f.variant), { tail: 0.15, fin: 0.5, blink: 0, t: 0, sad: 0 });
  }

  refresh() {
    const f = this.fish;
    if (!f) return;
    if (!this.game.fishById(f.id)) { this.close(); return; }
    const sp = speciesOf(f);
    const stage = stageOf(f);
    if (stage !== this.lastStage) { this.drawPortrait(); this.lastStage = stage; }

    if (this.$('.fp-name')) this.$('.fp-name').textContent = f.name;
    this.$('.fp-species').textContent = sp.name;
    this.$('.fp-sex').innerHTML = f.sex === 'm' ? ICONS.male : ICONS.female;
    this.$('.fp-sex').title = f.sex === 'm' ? 'Male' : 'Female';
    const r = RARITY[sp.rarity];
    const rar = this.$('.fp-rarity');
    rar.textContent = f.variant === 'shiny' ? `${r.label} · Shiny` : r.label;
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
    }
    this.$('.fp-growth-note').textContent = gNote;

    const h = this.$('.fp-hunger');
    h.style.width = `${Math.round(f.hunger)}%`;
    h.dataset.level = f.hunger >= 100 ? 'bad' : f.hunger >= 60 ? 'warn' : 'ok';
    this.$('.fp-hunger-note').textContent = hungerLabel(f.hunger);

    this.$('.fp-health').style.width = `${Math.round(f.health)}%`;
    this.$('.fp-health').dataset.level = f.health < 30 ? 'bad' : f.health < 70 ? 'warn' : 'ok';
    this.$('.fp-health-note').textContent = `${Math.round(f.health)}%`;
    this.$('.fp-mood').textContent = moodOf(f);
  }
}
