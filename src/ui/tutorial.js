/**
 * Guided first-time tutorial with a friendly guide (Pip). Each step waits
 * for the player to actually do the thing; every step can be skipped.
 * Covers: select a fish, inspect it, feed it, open the shop, buy a fish,
 * collect a treasure, play a first minigame, peek at the Fishdex, and use
 * decorate mode.
 */
import { giftTreasure } from '../sim/treasures.js';
import { SPECIES } from '../data/species.js';

const PIP = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 32 2 22v20z" fill="#ff9a3c"/>
  <ellipse cx="34" cy="32" rx="24" ry="20" fill="#ffb547"/>
  <path d="M28 13c4-8 12-8 16-4-6 0-10 2-12 6z" fill="#ff9a3c"/>
  <ellipse cx="34" cy="40" rx="17" ry="9" fill="#ffe2a8"/>
  <circle cx="43" cy="27" r="8" fill="#fff"/><circle cx="45" cy="27" r="4.4" fill="#1f2a3a"/><circle cx="46.6" cy="25.4" r="1.5" fill="#fff"/>
  <path d="M45 38q4 3 8-1" stroke="#c2581a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <circle cx="26" cy="24" r="3" fill="#ff8a3c" opacity=".7"/><circle cx="21" cy="33" r="2.2" fill="#ff8a3c" opacity=".7"/>
  <ellipse cx="51" cy="35" rx="3" ry="1.8" fill="#ff9aa2" opacity=".8"/>
</svg>`;

export class Tutorial {
  constructor(game) {
    this.game = game;
    this.i = -1;
    this.off = [];
    this.el = document.createElement('div');
    this.el.className = 'tutorial';
    this.el.setAttribute('role', 'status');
    this.el.setAttribute('aria-live', 'polite');
    this.el.innerHTML = `
      <div class="tut-pip">${PIP}</div>
      <div class="tut-bubble">
        <p class="tut-text"></p>
        <div class="tut-actions">
          <span class="tut-step"></span>
          <button class="btn btn-ghost btn-small tut-skip">Skip tutorial</button>
          <button class="btn btn-primary btn-small tut-next"></button>
        </div>
      </div>`;
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.querySelector('.tut-skip').addEventListener('click', () => this.finish(true));
    this.el.querySelector('.tut-next').addEventListener('click', () => this.next());
    document.body.appendChild(this.el);
    game.drawAboveFish.push((ctx, t) => this.drawRing(ctx, t));

    const g = game;
    const firstFish = () => g.state.fish[0];
    this.steps = [
      {
        text: () => `Hi, I'm Pip! Welcome to your lagoon. This is ${firstFish()?.name || 'your fish'}. Tap them to say hello.`,
        ring: firstFish,
        until: 'fish:selected',
      },
      {
        text: () => 'This card shows how your fish is doing: hunger, health, happiness and how close they are to growing up. Fish only get hungry while you play, so short breaks are fine.',
        button: 'Got it',
      },
      {
        text: () => 'Let’s have a snack! Tap the Food button, then tap the water to sprinkle flakes.',
        glow: () => g.hud.feedBtn,
        enter: () => g.closePanels(),
        until: 'fish:ate',
      },
      {
        text: () => 'Yum! Fish are happier with friends. Open the Shop.',
        glow: () => navBtn('shop'),
        enter: () => g.setTool(null),
        until: 'panel:opened',
        check: (p) => p === g.shop,
      },
      {
        text: () => 'Buy a fish with the Buy button. Tip: pick the opposite of your first fish with ♂ / ♀ so they can have babies later!',
        enter: () => { if (!g.shop.isOpen) g.shop.open('fish'); else g.shop.showTab('fish'); },
        until: 'fish:bought',
      },
      {
        text: () => 'Grown-up fish drop coins and treasures on the sand. Here is a welcome gift: tap it to collect!',
        enter: () => {
          g.closePanels();
          this.gift = giftTreasure(g.state, 'coin', 25, 0.5, 120);
        },
        ringTreasure: true,
        until: 'treasure:collected',
      },
      {
        text: () => 'Fish love to play! Open Play and try a game. Games make fish happier and build your friendship with them.',
        glow: () => navBtn('play'),
        enter: () => g.closePanels(),
        until: 'minigame:finished',
      },
      {
        text: () => `Every fish you meet goes in the Fishdex. There are ${SPECIES.length} to find, and some hatch only under special conditions. Open it to have a look.`,
        glow: () => navBtn('fishdex'),
        enter: () => g.closePanels(),
        until: 'panel:opened',
        check: (p) => p === g.fishdex,
      },
      {
        text: () => 'Now make the tank yours. Tap Decorate, then drag a plant to a new spot.',
        glow: () => navBtn('decor'),
        enter: () => g.closePanels(),
        until: 'decor:moved',
      },
      {
        text: () => `Lovely! Tap Done when you are happy. Keep your fish fed and happy, play with them, breed them and try to discover all ${SPECIES.length} species. Have fun!`,
        button: 'Let’s go!',
        last: true,
      },
    ];
    const navBtn = (id) => document.querySelector(`.nav [data-nav="${id}"]`);
  }

  get active() { return this.i >= 0; }

  start() {
    if (!this.game.state) return;
    this.game.closePanels();
    this.i = -1;
    document.body.classList.add('tutorial-on');
    this.el.classList.add('show');
    this.next();
  }

  next() {
    this.cleanupStep();
    this.i++;
    if (this.i >= this.steps.length) { this.finish(false); return; }
    const s = this.steps[this.i];
    s.enter?.();
    this.el.querySelector('.tut-text').textContent = s.text();
    this.el.querySelector('.tut-step').textContent = `${this.i + 1} / ${this.steps.length}`;
    const nextBtn = this.el.querySelector('.tut-next');
    nextBtn.hidden = !s.button;
    nextBtn.textContent = s.button || '';
    this.el.querySelector('.tut-skip').hidden = !!s.last;
    this.glowEl = s.glow?.() || null;
    this.glowEl?.classList.add('tut-glow');
    if (s.until) {
      const handler = (...args) => {
        if (s.check && !s.check(...args)) return;
        setTimeout(() => { if (this.steps[this.i] === s) this.next(); }, 450);
      };
      this.off.push(this.game.events.on(s.until, handler));
    }
    this.game.sound?.play('tick');
    this.game.events.emit('tutorial:step', this.i);
  }

  cleanupStep() {
    this.glowEl?.classList.remove('tut-glow');
    this.glowEl = null;
    for (const f of this.off) f();
    this.off = [];
  }

  finish(skipped) {
    this.cleanupStep();
    this.i = -1;
    this.el.classList.remove('show');
    document.body.classList.remove('tutorial-on');
    const st = this.game.state;
    if (st) {
      st.flags.tutorialDone = true;
      this.game.events.emit('save:request');
    }
    if (skipped) this.game.toasts.show('Tutorial skipped. You can replay it any time from Settings.', { icon: 'star' });
    this.game.events.emit('tutorial:done', skipped);
  }

  drawRing(ctx, t) {
    if (!this.active) return;
    const s = this.steps[this.i];
    let x, y, r;
    if (s.ring) {
      const f = s.ring();
      if (!f) return;
      x = f.m.x; y = f.m.y; r = 40 + 40 * f.m.size;
    } else if (s.ringTreasure && this.gift && this.game.state.treasures.includes(this.gift)) {
      x = this.gift.xf * this.game.renderer.worldW; y = this.gift.y - 10; r = 46;
    } else return;
    const k = (t * 1.2) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, r * (0.8 + k * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,154,60,0.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -t * 25;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
