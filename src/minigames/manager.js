/**
 * Runs minigames: intro card (play starts right away), HUD (score, time, stop),
 * input capture, results card and rewards (fun, friendship, coins, XP).
 * Playing the same game again within 5 minutes gives half rewards.
 */
import { awardMedals, MEDAL_COINS } from '../data/medals.js';
import { confirmDialog, choiceDialog } from '../ui/dialogs.js';
import { ICONS } from '../ui/icons.js';
import { addFun, addFriendship } from '../sim/happiness.js';
import { pickFish } from '../ui/fishPicker.js';
import { dayKey } from '../sim/daily.js';
import { BUDDY_FRIEND_BONUS } from '../sim/buddy.js';
import { sided } from '../data/controls.js';
import { GAME_PAY } from '../data/economy.js';

const REPEAT_WINDOW = 5 * 60e3;

/** A new all-time record with at least one star pays a pearl, once a day per game. Mutates `rec`. */
export function recordPearl(rec, isRecord, stars, today) {
  if (!isRecord || stars < 1 || rec.pearlDay === today) return 0;
  rec.pearlDay = today;
  return 1;
}
const COINS = [5, 16, 31, 52]; // ×1.3 since v22
const XP = [3, 8, 14, 20];

/** Coins for a finished game: star coins × the game's pay, plus coins picked up; `k` is 0.5 for a quick replay. All of it at GAME_PAY. */
export const payout = (Cls, stars, bonus = 0, k = 1) => Math.round((COINS[stars] * (Cls.pay || 1) + bonus) * GAME_PAY * k);

export class MinigameManager {
  constructor(game) {
    this.game = game;
    this.games = new Map();   // id -> class
    this.active = null;       // running Minigame instance
    this.showing = false;     // its results are on screen
    this.phase = 'idle';      // idle | intro | play | results
    game.systems.push(this);
    game.drawAboveFish.push((ctx, t) => { if (!this.active?.constructor.scene) this.active?.draw(ctx, t); });
    game.minigames = this;

    this.hud = document.createElement('div');
    this.hud.className = 'mg-hud';
    this.hud.innerHTML = `
      <div class="mg-title"></div>
      <div class="mg-score"><span class="tb-icon">${ICONS.star}</span><b>0</b></div>
      <div class="mg-coins"><span class="tb-icon">${ICONS.coin}</span><b></b></div>
      <div class="mg-time"><i></i></div>
      <button class="btn btn-small mg-stop">Stop</button>
      <div class="mg-hint"></div>`;
    this.hud.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hud.querySelector('.mg-stop').addEventListener('click', () => this.stop());
    document.body.appendChild(this.hud);

    game.events.on('state:loaded', () => this.abort());
  }

  register(cls) { this.games.set(cls.id, cls); }

  get running() { return this.phase !== 'idle'; }

  /** From the first moment of a game until its results card is closed. */
  get busy() { return !!this.active || this.showing; }

  /** A full-screen game hides the tank. */
  get hidesTank() { return !!this.active?.constructor.scene; }

  /** A game's explanation, for the side the joystick is on. */
  howTo(Cls) { return Cls.joystick ? sided(Cls.howTo, this.game.state.settings.stick?.side) : Cls.howTo; }

  record(id) {
    const st = this.game.state;
    st.games ||= {};
    return (st.games[id] ||= { best: 0, plays: 0, lastAt: 0 });
  }

  /** True if this game was played recently (half rewards). Trips have their own cooldown instead. */
  tired(id) {
    if (this.games.get(id)?.cooldownMs) return false;
    return Date.now() - (this.game.state.games?.[id]?.lastAt || 0) < REPEAT_WINDOW;
  }

  /** Milliseconds until a trip can be taken again (0 = now). */
  cooldownLeft(id) {
    const Cls = this.games.get(id);
    if (!Cls?.cooldownMs) return 0;
    return Math.max(0, (this.game.state.games?.[id]?.lastAt || 0) + Cls.cooldownMs - Date.now());
  }

  /** Why a game can't start right now (level, cooldown, its own rule), or null. */
  whyNot(Cls) {
    const st = this.game.state;
    if (st.player.level < Cls.unlockLevel) return `Unlocks at level ${Cls.unlockLevel}`;
    const left = this.cooldownLeft(Cls.id);
    if (left > 0) return `Back in ${Math.ceil(left / 60000)} min`;
    return Cls.cannotStart(this.game);
  }

  async start(id, { skipIntro = false } = {}) {
    const Cls = this.games.get(id);
    if (!Cls || this.running) return;
    const game = this.game;
    const why = this.whyNot(Cls);
    if (why) { game.toasts.show(why, { icon: 'warn', kind: 'answer' }); return; }
    this.phase = 'intro';
    this.showing = false;
    game.manager?.leave();
    game.closePanels();
    game.setTool(null);
    game.breeding?.cancelPairing();
    if (game.decorate?.active) game.decorate.exit();
    let ok = skipIntro;
    if (!ok && Cls.solo && !this.trainee && game.state.fish.length > 1) {
      // choosing the fish doubles as the intro card
      const f = await pickFish(game, Cls, { tiredNote: this.tired(id) });
      if (f) { this.trainee = f; ok = true; }
    } else if (!ok) {
      const body = document.createElement('div');
      body.className = 'mg-intro';
      body.innerHTML = `<p></p>${this.tired(id) ? '<p class="note">You played this a moment ago, so rewards are halved for a few minutes.</p>' : ''}`;
      body.querySelector('p').textContent = this.howTo(Cls);
      if (Cls.solo && this.trainee) body.insertAdjacentHTML('beforeend', `<p class="note">Playing with ${this.trainee.name.replace(/[<>&]/g, '')}.</p>`);
      ok = await confirmDialog({ title: Cls.title, body, confirm: 'Start', cancel: 'Not now' });
    }
    if (!ok) { this.phase = 'idle'; this.trainee = null; game.manager?.comeBack(); return; }
    this.active = new Cls(this);
    this.active.joy?.setup(game.state.settings.stick, game.renderer.cssScale);
    this.finger = null;
    document.body.classList.add('minigame');
    this.hud.querySelector('.mg-title').textContent = Cls.title;
    this.hud.querySelector('.mg-coins').hidden = !Cls.showCoins;
    this.hud.querySelector('.mg-stop').textContent = Cls.stopLabel || 'Stop';
    this.syncHud();
    this.hud.classList.add('show');
    game.inputCapture = this;
    this.active.begin();
    this.active.update(0, this.lastT || 0); // place things for the first frame
    this.phase = 'play';
    game.events.emit('minigame:started', id);
  }

  /** Player pressed Stop: finish now with the score so far. */
  stop() { if (this.phase === 'play') this.end(); }

  /** Cancel without rewards (state reload, etc.). */
  abort() {
    if (!this.active) { this.phase = 'idle'; return; }
    this.active.release();
    this.cleanup();
  }

  cleanup() {
    if (this.active) this.game.events.emit('minigame:ended', this.active.constructor.id);
    this.active = null;
    this.phase = 'idle';
    this.game.inputCapture = null;
    this.hud.classList.remove('show');
    document.body.classList.remove('minigame');
  }

  // ---------- input (game.inputCapture) ----------
  // Several fingers at once: the first on its half holds the joystick (in
  // games that have one), the latest of the others plays the game.
  down(w, e) {
    if (this.phase !== 'play') return true;
    const g = this.active, id = e?.pointerId ?? 0;
    if (g.joy) g.joy.W = g.worldW;
    if (g.joy && !g.joy.held && g.steering && g.joy.owns(w)) { g.joy.down(w, id); return true; }
    this.finger = id;
    g.down(w);
    return true;
  }
  move(w, e) {
    if (this.phase !== 'play') return;
    const g = this.active, id = e?.pointerId ?? 0;
    if (g.joy?.id === id) g.joy.move(w);
    else if (this.finger === id) g.move(w);
  }
  up(w, e) {
    if (this.phase !== 'play') return;
    const g = this.active, id = e?.pointerId ?? 0;
    if (g.joy?.id === id) { g.joy.up(); g.stickUp(); }
    else if (this.finger === id) { this.finger = null; g.up(w); }
  }
  /** The running full-screen game, with its joystick on top. */
  drawScene(ctx, t) {
    const g = this.active;
    g.draw(ctx, t);
    if (g.joy && g.steering) { g.joy.W = g.worldW; g.joy.draw(ctx); }
  }

  update(dt, simDt, t) {
    this.lastT = t;
    const g = this.active;
    if (!g) return;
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
    if (g.constructor.showCoins) {
      const b = this.hud.querySelector('.mg-coins b'), c = this.game.state.player.coins.toLocaleString('en');
      if (b.textContent !== c) b.textContent = c;
    }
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
    this.showing = true;
    g.finish();
    g.release();
    const game = this.game, st = game.state, id = g.constructor.id, Cls0 = g.constructor;
    const stars = g.stars();
    const k = g.payK = this.tired(id) ? 0.5 : 1;
    const rec = this.record(id);
    const best = g.score > rec.best;
    rec.best = Math.max(rec.best, g.score);
    rec.stars = Math.max(rec.stars || 0, stars);
    rec.plays++;
    rec.lastAt = Date.now();
    st.stats.games = (st.stats.games || 0) + 1;

    const fish = g.participants().filter((f) => game.fishById(f.id));
    const fun = (12 + 12 * stars) * k;
    const friend = (4 + 6 * stars) * k;
    const buddyId = game.buddy?.id();
    for (const f of fish) {
      addFun(f, fun, game.events);
      addFriendship(f, friend * (f.id === buddyId ? BUDDY_FRIEND_BONUS : 1), game.events);
      f.plays = (f.plays || 0) + 1;
    }
    // personal best for the one fish in a solo game
    const solo = Cls0.solo && fish.length === 1 ? fish[0] : null;
    let fishBest = false;
    if (solo && g.score > 0) {
      solo.bests ||= {};
      fishBest = g.score > (solo.bests[id] || 0);
      solo.bests[id] = Math.max(solo.bests[id] || 0, g.score);
    }
    // beating the all-time record pays a pearl, once a day per game
    const pearl = recordPearl(rec, best, stars, dayKey());
    st.player.pearls += pearl;
    if (best || fishBest) game.events.emit('minigame:record', id, { score: g.score, fish: solo });
    const coins = payout(Cls0, stars, g.coinBonus(), k);
    st.player.coins += coins;
    st.stats.earned += coins;
    game.xp(Math.round(XP[stars] * k));
    const medals = awardMedals(st, g);
    this.cleanup();
    await g.settle();
    game.events.emit('minigame:finished', id, { score: g.score, stars, coins });
    game.events.emit('save:request');

    const body = document.createElement('div');
    body.className = 'mg-results';
    body.innerHTML = `
      <div class="mg-stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}">${ICONS.star}</i>`).join('')}</div>
      <p class="mg-final">Score <b></b>${best && g.score > 0 ? ' <span class="chip mg-best">New record!</span>' : fishBest ? ' <span class="chip mg-best mg-fishbest"></span>' : ''}</p>
      <ul class="mg-rewards">
        ${fish.length ? `<li>${ICONS.smile} ${fish.length === 1 ? `${fish[0].name} had fun` : `${fish.length} fish had fun`} (+${Math.round(fun)} fun)</li>
        <li>${ICONS.heart} Friendship +${Math.round(friend)}</li>` : ''}
        <li>${ICONS.coin} ${coins} coins</li>
        ${pearl ? `<li>${ICONS.pearl || ICONS.star} 1 pearl for the new record</li>` : ''}
        ${medals.list.map((x) => `<li class="mg-medal">${ICONS.trophy} Medal: ${x.text} (+${MEDAL_COINS} coins)</li>`).join('')}
        ${medals.pearls ? `<li class="mg-medal">${ICONS.pearl || ICONS.star} All three medals: +${medals.pearls} pearls</li>` : ''}
        ${g.extraRewards().map((h) => `<li>${h}</li>`).join('')}
      </ul>${k < 1 ? '<p class="note">Rewards were halved because you played this recently.</p>' : ''}`;
    body.querySelector('.mg-final b').textContent = g.scoreText();
    const fb = body.querySelector('.mg-fishbest');
    if (fb) fb.textContent = `New best for ${solo.name}!`;
    const next = await choiceDialog({
      title: stars === 3 ? 'Amazing!' : stars ? 'Well played!' : 'Nice try!',
      body,
      choices: Cls0.cooldownMs ? [{ label: 'Done', value: 'done', tone: 'primary' }]
        : [{ label: 'Play again', value: 'again' }, { label: 'Done', value: 'done', tone: 'primary' }],
      dismiss: 'done',
    });
    this.showing = false;
    if (next === 'again') {
      if (solo && game.fishById(solo.id)) this.trainee = solo;
      this.start(id);
    }
  }
}
