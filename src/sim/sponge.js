/**
 * The sponge: taken from the Bag, it rubs algae off the front glass. Every
 * green patch rubbed away makes the tank a little cleaner at once and cheers
 * up the fish, who come over to watch. No timer, no coins; clean glass gives
 * nothing. `game.setTool('sponge')` takes it out, any other tool puts it away.
 */
import { rand } from '../core/rng.js';
import { TAU, clamp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';
import { visibleAlgae, ALGAE_BLOBS } from '../render/algae.js';
import { addFun } from './happiness.js';

export const SPONGE_R = 66;
/** Fun for every fish when a completely green tank is scrubbed clean (as much as a two-star game). */
export const SPONGE_FUN = 36;
const LAST = 2;               // the last few specks go by themselves

export class SpongeTool {
  constructor(game) {
    this.game = game;
    game.sponge = this;
    this.active = false;
    this.foam = [];
    game.systems.push(this);
    game.drawOnGlass.push((ctx, t) => this.draw(ctx, t));
    game.events.on('tool:changed', (tool) => (tool === 'sponge' ? this.begin() : this.end()));
    game.events.on('panel:opened', () => this.putAway());
    game.events.on('state:loaded', () => this.putAway());
    this.buildUi();
  }

  get state() { return this.game.state; }
  get algae() { return this.game.wellbeing.algae; }

  buildUi() {
    this.bar = document.createElement('div');
    this.bar.className = 'decor-bar sponge-bar';
    this.bar.innerHTML = `<span class="db-text">Rub the green spots away. Your fish love watching!</span>
      <span class="db-count"></span><button class="btn btn-primary btn-small db-done">Done</button>`;
    this.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.bar.querySelector('.db-done').addEventListener('click', () => this.putAway());
    document.body.appendChild(this.bar);
    const bag = this.game.inventory;
    bag?.extraSections.unshift(() => this.bagRow());
    if (bag) {
      const refresh = bag.refresh.bind(bag);
      bag.refresh = () => { if (this.shownClean !== this.isClean()) bag.render(); else refresh(); };
    }
  }

  isClean() { return !visibleAlgae(this.state.cleanliness ?? 100); }

  /** The first row of the Bag. */
  bagRow() {
    const clean = this.shownClean = this.isClean(), sec = document.createElement('section');
    sec.className = 'set-section';
    sec.innerHTML = `<h3>Tools</h3><ul class="item-list"><li class="item-row"><canvas width="80" height="80" class="item-icon"></canvas>
      <div class="item-info"><b>Sponge</b><small></small></div><div class="item-actions"><button class="btn btn-small sponge-use">Use</button></div></li></ul>`;
    const g = sec.querySelector('canvas').getContext('2d');
    g.translate(40, 42); g.scale(0.52, 0.52); drawSponge(g);
    sec.querySelector('small').textContent = clean ? 'The glass is sparkling clean.' : 'Rub the algae off the glass. Your fish love it!';
    const b = sec.querySelector('.sponge-use');
    b.disabled = clean;
    b.addEventListener('click', () => { this.game.inventory.close(); this.game.setTool('sponge'); });
    return sec;
  }

  begin() {
    if (this.active || !this.state) return;
    this.active = true;
    this.watchers = this.state.fish;
    this.at = { x: this.game.renderer.worldW / 2, y: 430 }; this.rubbing = false; this.foam = [];
    this.game.wellbeing.wiping = true;
    this.algae.update(this.state.cleanliness, this.game.renderer.worldW, true);
    this.algae.startScrub();
    this.game.inputCapture = this;
    document.body.classList.add('sponging');
    this.bar.classList.add('show');
    this.sync();
    if (!this.algae.alive.length) this.sparkle();
  }

  putAway() { if (this.active) this.game.setTool(null); }

  end() {
    if (!this.active) return;
    this.active = false;
    for (const f of this.watchers) if (f.m?.goalBy === 'sponge') { f.m.goal = null; f.m.goalBy = null; }
    this.game.wellbeing.wiping = false;
    this.algae.count = -1; // draw the patches that are left afresh
    if (this.game.inputCapture === this) this.game.inputCapture = null;
    document.body.classList.remove('sponging');
    this.bar.classList.remove('show');
    this.game.events.emit('save:request');
  }

  sync() { this.bar.querySelector('.db-count').textContent = `${Math.floor(this.state.cleanliness)}% clean`; }

  // ---------- input (game.inputCapture) ----------
  down(w) { this.rubbing = true; this.at = w; this.rub(w); }
  move(w) {
    if (!this.rubbing) return;
    // small steps, so quick strokes leave no gaps
    const a = this.at, n = Math.max(1, Math.ceil(Math.hypot(w.x - a.x, w.y - a.y) / (SPONGE_R * 0.5)));
    for (let i = 1; i <= n && this.active; i++) this.rub({ x: a.x + (w.x - a.x) * i / n, y: a.y + (w.y - a.y) * i / n });
    this.at = w;
  }
  up() { this.rubbing = false; }

  rub(p) {
    if (!this.active) return;
    const st = this.state, gone = this.algae.scrub(p.x, p.y, SPONGE_R);
    if (Math.random() < 0.45) this.foam.push({ x: p.x + rand(-46, 46), y: p.y + rand(-34, 34), r: rand(6, 17), t: 0 });
    this.game.events.emit('glass:rub');
    if (!gone) return;
    const left = this.algae.alive.length, done = left <= LAST;
    st.cleanliness = done ? 100 : Math.max(st.cleanliness, this.algae.cleanlinessLeft());
    const fun = (gone + (done ? left : 0)) / ALGAE_BLOBS * SPONGE_FUN;
    for (const f of st.fish) addFun(f, fun, this.game.events);
    this.sync();
    if (done) this.sparkle();
  }

  /** The last patch is gone. */
  sparkle() {
    const st = this.state;
    st.stats.cleaned = (st.stats.cleaned || 0) + 1;
    this.game.toasts.show('Sparkling clean! Your fish are delighted.', { icon: 'star', tone: 'good', kind: 'quiet' });
    this.game.events.emit('glass:clean');
    this.putAway();
  }

  update(dt) {
    for (let i = this.foam.length - 1; i >= 0; i--) { const b = this.foam[i]; b.t += dt; b.y += 24 * dt; if (b.t > 0.9) this.foam.splice(i, 1); }
    if (!this.active) return;
    // fish gather around the sponge
    const list = this.state.fish, p = this.at;
    this.turn = (this.turn || 0) + dt * 0.4;
    list.forEach((f, i) => {
      if (!f.m || f.m.asleep || (f.m.goalBy && f.m.goalBy !== 'sponge')) return;
      const a = (i / Math.max(1, list.length)) * TAU + this.turn, far = 170 + (i % 3) * 60;
      f.m.goal = { x: clamp(p.x + Math.cos(a) * far * 1.3, 60, this.game.renderer.worldW - 60), y: clamp(p.y + Math.sin(a) * far * 0.6, 140, SAND_Y - 60), speed: 0.8 };
      f.m.goalBy = 'sponge';
    });
  }

  draw(ctx, t) {
    for (const b of this.foam) {
      ctx.globalAlpha = 0.85 * (1 - b.t / 0.9);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + b.t * 0.5), 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(150,215,240,0.7)'; ctx.beginPath(); ctx.arc(b.x + b.r * 0.25, b.y + b.r * 0.25, b.r * 0.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!this.active) return;
    ctx.save();
    ctx.translate(this.at.x, this.at.y + (this.rubbing ? 0 : Math.sin(t * 3) * 8));
    ctx.rotate(this.rubbing ? Math.sin(t * 16) * 0.06 : -0.1);
    drawSponge(ctx);
    ctx.restore();
  }
}

/** A yellow sponge, about 130 × 90, centred. */
export function drawSponge(ctx) {
  const box = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  ctx.fillStyle = '#4fae63'; box(-65, 8, 130, 38, 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; box(-65, -44, 130, 66, 18); ctx.fill();
  ctx.fillStyle = '#ffe680'; box(-55, -38, 110, 18, 9); ctx.fill();
  ctx.fillStyle = '#e0a91c';
  for (const [x, y, r] of [[-40, -4, 7], [-14, 8, 5], [8, -8, 8], [34, 4, 6], [48, -18, 4], [-52, 12, 4], [-20, -16, 4]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, TAU); ctx.fill(); }
}
