/**
 * Photo snaps: the Camera tool photographs the fish you tap. If the fish is
 * doing something special (sleeping, leaping, playing with a toy, courting…)
 * the photo becomes a "moment" in the album. Each new moment pays a few
 * coins and XP; every full page of 8 moments pays a pearl.
 */
import { BABY_END, distress } from './fish.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { glowsAtNight } from './daynight.js';

/** Album moments, in album order. `test(f, ctx)` says if a fish shows it right now. */
export const MOMENTS = [
  { id: 'hello', name: 'Say cheese!', hint: 'Take your very first photo.', test: () => true },
  { id: 'baby', name: 'Tiny baby', hint: 'Photograph a baby fish.', test: (f) => f.growth < BABY_END },
  { id: 'dinner', name: 'Dinner time', hint: 'Snap a fish chasing food.', test: (f) => !!f.m.foodId },
  { id: 'leap', name: 'Big leap', hint: 'Catch a fish leaping for food from your fingers.', test: (f) => f.m.trick?.id === 'leap' },
  { id: 'trick', name: 'Show-off', hint: 'Photograph a fish doing a trick it learned.', test: (f) => !!f.m.trick && f.m.trick.id !== 'leap' },
  { id: 'ball', name: 'Ball game', hint: 'Snap a fish playing with the ball.', test: (f) => f.m.goalBy === 'toy' && f.m.toyId?.id === 'ball' },
  { id: 'mirror', name: 'Who is that?', hint: 'Catch a fish admiring itself in the mirror.', test: (f) => f.m.goalBy === 'toy' && f.m.toyId?.id === 'mirror' },
  { id: 'bubbles', name: 'Bubble bath', hint: 'Photograph a fish playing in the bubble wand stream.', test: (f) => f.m.goalBy === 'toy' && f.m.toyId?.id === 'wand' },
  { id: 'sleep', name: 'Sweet dreams', hint: 'Snap a fish dozing at night.', test: (f) => !!f.m.asleep },
  { id: 'glow', name: 'Night light', hint: 'Photograph a glowing fish at night.', test: (f, c) => c.night && glowsAtNight(SPECIES_BY_ID[f.speciesId]) },
  { id: 'love', name: 'Love is in the water', hint: 'Snap a pair while they are courting.', test: (f, c) => c.courting.has(f.id) },
  { id: 'party', name: 'Fish party', hint: 'Photograph a fish with four or more friends close by.', test: (f, c) => c.neighbours(f) >= 4 },
  { id: 'happy', name: 'Pure joy', hint: 'Snap a fish that is as happy as can be.', test: (f) => (f.happiness ?? 60) >= 90 },
  { id: 'grumpy', name: 'Grumpy face', hint: 'Catch a hungry or unhappy fish (then cheer it up!).', test: (f) => distress(f) > 0.25 || (f.happiness ?? 60) < 30 },
  { id: 'shiny', name: 'Shiny!', hint: 'Photograph a shiny fish.', test: (f) => !!f.shiny },
  { id: 'rare', name: 'Rare beauty', hint: 'Snap a legendary or mythic fish.', test: (f) => ['legendary', 'mythic'].includes(SPECIES_BY_ID[f.speciesId].rarity) },
];
export const MOMENT_BY_ID = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));
export const PAGE = 8;
export const MOMENT_COINS = 20;
export const MOMENT_XP = 5;

/** Moments a fish is showing right now. `ctx` gives night, courting ids and a neighbour count. */
export function momentsFor(f, ctx) {
  return MOMENTS.filter((m) => { try { return m.test(f, ctx); } catch { return false; } }).map((m) => m.id);
}

export class PhotoSystem {
  constructor(game) {
    this.game = game;
    this.flash = 0;
    game.photos = this;
    game.systems.push(this);
    game.drawOnGlass.push((ctx) => this.drawFlash(ctx));
    game.events.on('tap:down', (w) => (game.tool === 'camera' ? (this.snapAt(w), true) : false));
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = 'camera';
    btn.setAttribute('aria-label', 'Camera');
    btn.innerHTML = `<span class="tool-icon">${CAMERA_ICON}</span><span class="tool-label">Camera</span>`;
    btn.addEventListener('click', () => game.setTool(game.tool === 'camera' ? null : 'camera'));
    game.hud.tools.appendChild(btn);
    game.events.on('tool:changed', (tool) => {
      btn.classList.toggle('active', tool === 'camera');
      document.body.classList.toggle('camera', tool === 'camera');
      if (tool === 'camera') game.toasts.show('Tap a fish to take its photo. Catch it doing something special for the album!', { icon: 'star', ms: 3000, kind: 'answer' });
    });
  }

  context() {
    const game = this.game, fish = game.state.fish;
    const courting = new Set();
    for (const c of game.breeding?.courtships || []) { courting.add(c.a.id); courting.add(c.b.id); }
    return {
      night: !!game.daynight?.isNight,
      courting,
      neighbours: (f) => fish.filter((o) => o !== f && Math.hypot(o.m.x - f.m.x, o.m.y - f.m.y) < 260).length,
    };
  }

  snapAt(w) {
    const game = this.game;
    const f = game.hitFish(w.x, w.y);
    if (!f) { game.toasts.show('Tap a fish to take its photo.', { icon: 'star', ms: 1600, kind: 'answer' }); return null; }
    return this.snap(f);
  }

  /** Photograph a fish. Returns the new moment id, or null. */
  snap(f) {
    const game = this.game, st = game.state;
    this.flash = 1;
    game.events.emit('minigame:tick'); // shutter click
    st.stats.snaps = (st.stats.snaps || 0) + 1;
    game.events.emit('photo:snap', f);
    const now = momentsFor(f, this.context()).filter((id) => !st.album[id]);
    if (!now.length) {
      game.toasts.show(`Nice photo of ${f.name}! Catch a fish doing something new for the album.`, { icon: 'star', kind: 'quiet' });
      return null;
    }
    // prefer the moment that is hardest to catch (later in the album)
    const id = now[now.length - 1];
    st.album[id] = { at: Date.now(), sp: f.speciesId };
    st.player.coins += MOMENT_COINS;
    st.stats.earned += MOMENT_COINS;
    game.xp(MOMENT_XP);
    const n = Object.keys(st.album).length;
    let pearl = '';
    if (n % PAGE === 0) { st.player.pearls += 1; pearl = ' A full album page: +1 pearl!'; }
    game.toasts.show(`New moment: “${MOMENT_BY_ID[id].name}” +${MOMENT_COINS} coins.${pearl}`, { icon: 'star', tone: 'good', fish: f });
    game.events.emit('photo:moment', id, f);
    game.events.emit('save:request');
    return id;
  }

  update(dt) { this.flash = Math.max(0, this.flash - dt * 4); }

  drawFlash(ctx) {
    if (this.flash <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.7})`;
    ctx.fillRect(-10, -10, this.game.renderer.worldW + 20, 2000);
    ctx.restore();
  }
}

export const CAMERA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="19" height="13" rx="3" fill="#4fb3e8"/><path d="M8 7l1.6-2.5h4.8L16 7z" fill="#2f8db0"/><circle cx="12" cy="13.5" r="4.4" fill="#e6fbff"/><circle cx="12" cy="13.5" r="2.6" fill="#1f5a7a"/><circle cx="18" cy="9.6" r="1.1" fill="#ffd23f"/></svg>';
