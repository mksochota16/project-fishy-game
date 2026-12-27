/**
 * Runs minigames: intro card, 3-2-1 countdown, HUD (score, time, stop),
 * input capture, results card and rewards (fun, friendship, coins, XP).
 * Playing the same game again within 10 minutes gives half rewards.
 */
import { confirmDialog, choiceDialog } from '../ui/dialogs.js';
import { ICONS } from '../ui/icons.js';
import { addFun, addFriendship } from '../sim/happiness.js';

const REPEAT_WINDOW = 10 * 60e3;
const COINS = [4, 12, 24, 40];
const XP = [3, 8, 14, 20];

export class MinigameManager {
  constructor(game) {
    this.game = game;
    this.games = new Map();   // id -> class
    this.active = null;       // running Minigame instance
    this.phase = 'idle';      // idle | intro | countdown | play | results
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => this.active?.draw(ctx, t));
    game.minigames = this;

    this.hud = document.createElement('div');
    this.hud.className = 'mg-hud';
    this.hud.innerHTML = `
      <div class="mg-title"></div>
      <div class="mg-score"><span class="tb-icon">${ICONS.star}</span><b>0</b></div>
      <div class="mg-time"><i></i></div>
      <button class="btn btn-small mg-stop">Stop</button>
      <div class="mg-hint"></div>`;
    this.hud.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hud.querySelector('.mg-stop').addEventListener('click', () => this.stop());
    document.body.appendChild(this.hud);
    this.countEl = document.createElement('div');
    this.countEl.className = 'mg-count';
    document.body.appendChild(this.countEl);

    game.events.on('state:loaded', () => this.abort());
  }

  register(cls) { this.games.set(cls.id, cls); }

  get running() { return this.phase !== 'idle'; }

  record(id) {
    const st = this.game.state;
    st.games ||= {};
    return (st.games[id] ||= { best: 0, plays: 0, lastAt: 0 });
  }

  /** True if this game was played recently (half rewards). */
  tired(id) { return Date.now() - (this.game.state.games?.[id]?.lastAt || 0) < REPEAT_WINDOW; }

  async start(id, { skipIntro = false } = {}) {
    const Cls = this.games.get(id);
    if (!Cls || this.running) return;
    const game = this.game;
    const why = Cls.cannotStart(game);
    if (why) { game.toasts.show(why, { icon: 'warn' }); return; }
    this.phase = 'intro';
    game.closePanels();
    game.setTool(null);
    game.breeding?.cancelPairing();
    if (game.decorate?.active) game.decorate.exit();
    const body = document.createElement('div');
    body.className = 'mg-intro';
    body.innerHTML = `<p></p>${this.tired(id) ? '<p class="note">You played this a moment ago, so rewards are halved for a few minutes.</p>' : ''}`;
    body.querySelector('p').textContent = Cls.howTo;
    const ok = skipIntro || await confirmDialog({ title: Cls.title, body, confirm: 'Start', cancel: 'Not now' });
    if (!ok) { this.phase = 'idle'; return; }
    this.active = new Cls(this);
    document.body.classList.add('minigame');
    this.hud.querySelector('.mg-title').textContent = Cls.title;
    this.syncHud();
    this.hud.classList.add('show');
    game.inputCapture = this;
    this.phase = 'countdown';
    this.count = 3.2;
    this.active.begin();
    game.events.emit('minigame:started', id);
  }

  /** Player pressed Stop: finish now with the score so far. */
  stop() { if (this.phase === 'play' || this.phase === 'countdown') this.end(); }

  /** Cancel without rewards (state reload, etc.). */
  abort() {
    if (!this.active) { this.phase = 'idle'; return; }
    this.active.release();
    this.cleanup();
  }

  cleanup() {
    this.active = null;
    this.phase = 'idle';
    this.game.inputCapture = null;
    this.hud.classList.remove('show');
    this.countEl.classList.remove('show');
    document.body.classList.remove('minigame');
  }

  // ---------- input (game.inputCapture) ----------
  down(w) { if (this.phase === 'play') this.active.down(w); return true; }
  move(w) { if (this.phase === 'play') this.active.move(w); }
  up(w) { if (this.phase === 'play') this.active.up(w); }

  update(dt, simDt, t) {
    const g = this.active;
    if (!g) return;
    if (this.phase === 'countdown') {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const now = Math.ceil(this.count);
      if (now !== before && now > 0) this.game.events.emit('minigame:tick');
      this.countEl.textContent = this.count > 0.2 ? String(Math.max(1, now)) : 'Go!';
      this.countEl.classList.add('show');
      if (this.count <= -0.4) { this.countEl.classList.remove('show'); this.phase = 'play'; }
      g.update(0, t); // let the game position things before play starts
      return;
    }
    if (this.phase !== 'play') return;
    g.time += dt;
    g.update(dt, t);
    this.syncHud();
    const dur = g.constructor.duration;
    if (g.finished || (dur && g.time >= dur)) this.end();
  }

  syncHud() {
    const g = this.active;
    if (!g) return;
    this.hud.querySelector('.mg-score b').textContent = g.scoreText();
    const dur = g.constructor.duration;
    const bar = this.hud.querySelector('.mg-time');
    bar.hidden = !dur;
    if (dur) bar.querySelector('i').style.width = `${Math.max(0, 100 * (1 - g.time / dur))}%`;
    const hint = this.hud.querySelector('.mg-hint');
    if (hint.textContent !== g.hint) hint.textContent = g.hint;
    hint.hidden = !g.hint;
  }

  async end() {
    const g = this.active;
    if (!g || this.phase === 'results') return;
    this.phase = 'results';
    g.finish();
    g.release();
    const game = this.game, st = game.state, id = g.constructor.id;
    const stars = g.stars();
    const k = this.tired(id) ? 0.5 : 1;
    const rec = this.record(id);
    const best = g.score > rec.best;
    rec.best = Math.max(rec.best, g.score);
    rec.plays++;
    rec.lastAt = Date.now();
    st.stats.games = (st.stats.games || 0) + 1;

    const fish = g.participants().filter((f) => game.fishById(f.id));
    const fun = (12 + 12 * stars) * k;
    const friend = (4 + 6 * stars) * k;
    for (const f of fish) { addFun(f, fun, game.events); addFriendship(f, friend, game.events); }
    const coins = Math.round(COINS[stars] * k);
    st.player.coins += coins;
    st.stats.earned += coins;
    game.xp(Math.round(XP[stars] * k));
    game.events.emit('minigame:finished', id, { score: g.score, stars, coins });
    game.events.emit('save:request');

    const body = document.createElement('div');
    body.className = 'mg-results';
    body.innerHTML = `
      <div class="mg-stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}">${ICONS.star}</i>`).join('')}</div>
      <p class="mg-final">Score <b></b>${best && g.score > 0 ? ' <span class="chip mg-best">New best!</span>' : ''}</p>
      <ul class="mg-rewards">
        <li>${ICONS.smile} ${fish.length === 1 ? `${fish[0].name} had fun` : `${fish.length} fish had fun`} (+${Math.round(fun)} fun)</li>
        <li>${ICONS.heart} Friendship +${Math.round(friend)}</li>
        <li>${ICONS.coin} ${coins} coins</li>
      </ul>${k < 1 ? '<p class="note">Rewards were halved because you played this recently.</p>' : ''}`;
    body.querySelector('.mg-final b').textContent = g.scoreText();
    this.cleanup();
    const next = await choiceDialog({
      title: stars === 3 ? 'Amazing!' : stars ? 'Well played!' : 'Nice try!',
      body,
      choices: [{ label: 'Play again', value: 'again' }, { label: 'Done', value: 'done', tone: 'primary' }],
      dismiss: 'done',
    });
    if (next === 'again') this.start(id);
  }
}
