/**
 * Fishy Lagoon: entry point.
 * Boot order: claim the tab → open storage → load (or start a new game)
 * → apply time away → start autosave → run the loop.
 */
import { packParcel } from './sim/bellaTrips.js';
import { SOUVENIRS } from './data/souvenirs.js';
import { tellHomeNews, tellHelpersNews } from './ui/homeDialog.js';
import { GEAR, normalizeEnv } from './data/environment.js';
import { inherit } from './sim/genes.js';
import { Clock } from './core/clock.js';
import { rand } from './core/rng.js';
import { Renderer } from './render/renderer.js';
import { Particles } from './render/particles.js';
import { SAND_Y } from './render/background.js';
import { DECOR_ART } from './render/decorArt.js';
import { Game } from './game.js';
import { SaveStore } from './save/storage.js';
import { SaveManager, elapsedSince } from './save/saveManager.js';
import { newGameState, normalize } from './save/schema.js';
import { parseImport } from './save/exportImport.js';
import { migrate } from './save/migrate.js';
import { SettingsPanel } from './ui/settings.js';
import { Sound } from './audio/sound.js';
import { hookUpSound } from './audio/hookup.js';
import { normalizeStick } from './data/controls.js';
import { hookUpHaptics } from './audio/haptics.js';
import { UiZones } from './ui/uiZones.js';
import { WelcomeBack } from './ui/welcomeBack.js';
import { alertDialog } from './ui/dialogs.js';
import { Tutorial } from './ui/tutorial.js';
import { Keeper, registerServiceWorker, justUpdated } from './ui/install.js';
import { giftTreasure } from './sim/treasures.js';

const params = new URLSearchParams(location.search);
// ?hold=N (with tools/devserver.py) delays the load event for headless screenshots
// ?notrans disables CSS transitions (headless screenshots don't run them)
if (params.has('notrans')) {
  const st = document.createElement('style');
  st.textContent = '*{transition:none!important;animation:none!important}';
  document.head.appendChild(st);
}
if (params.has('hold')) {
  const img = new Image();
  img.src = `/__delay?ms=${Number(params.get('hold')) || 1500}`;
  document.body.appendChild(img).style.display = 'none';
}
const canvas = document.getElementById('tank');
const renderer = new Renderer(canvas);
const clock = new Clock();
const particles = new Particles();
// ?speed=60 makes needs and growth run 60× faster (for testing)
const game = new Game({ renderer, particles, timeScale: Math.max(1, Number(params.get('speed')) || 1) });
if (params.has('debug')) window.__game = game;
const store = new SaveStore();
const saves = new SaveManager(game, store);
if (params.has('debug')) window.__saves = saves;
const sound = new Sound();
game.sound = sound;
game.welcomeBack = new WelcomeBack(game);
game.tutorial = new Tutorial(game);
game.keeper = new Keeper(game);

if (params.has('debug')) {
  const show = (text) => {
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:8px;top:8px;right:8px;z-index:999;background:#fff;color:#c00;font:12px monospace;padding:8px;white-space:pre-wrap';
    box.textContent = text;
    document.body.appendChild(box);
  };
  window.addEventListener('error', (e) => show(`${e.message}\n${e.filename}:${e.lineno}\n${e.error?.stack || ''}`));
  window.addEventListener('unhandledrejection', (e) => show(`Unhandled: ${e.reason?.message || e.reason}\n${e.reason?.stack || ''}`));
}

function setupParticles() {
  // bubble columns rise from a few fixed spots plus bubbling decorations (clam, chest, castle)
  const bubblers = game.state ? game.state.decor.filter((d) => DECOR_ART[d.type]?.bubbles) : [];
  const sources = [0.06, 0.5, 0.94].map((x) => ({ x: x * renderer.worldW + rand(-20, 20), y: SAND_Y - 30 }))
    .concat(bubblers.slice(0, 5).map((d) => {
      const b = renderer.decorBox(d);
      return { x: b.cx, y: b.y + b.h * 0.3 };
    }));
  particles.setup(renderer.worldW, sources, renderer.scale);
}

async function loadOrCreate() {
  // sandbox runs (?fresh) never read or write the real save, so they skip storage entirely
  if (params.has('fresh')) saves.readOnly = true;
  else {
    await saves.claimTab();
    await store.init();
  }
  let state = null;
  let isNew = false;
  const raw = saves.readOnly ? null : await store.load();
  if (raw) {
    try {
      state = normalize(migrate(raw)).state;
    } catch (e) {
      console.warn('Save could not be loaded, starting fresh', e);
      game.toasts.show('Your save could not be read, so a new aquarium was started. You can restore a backup in Settings.', { icon: 'warn', tone: 'warn', ms: 8000, kind: 'danger' });
    }
  }
  // sandbox: load a save file as if it were imported (?fresh&debug&load=tests/fixtures/x.json)
  if (params.has('debug') && params.has('load')) {
    const res = parseImport(await (await fetch(params.get('load'), { cache: 'no-store' })).text());
    if (res.ok) state = res.state; else console.warn('load failed', res.error);
  }
  if (!state) { state = newGameState(); isNew = true; }

  const away = elapsedSince(state.savedAt);
  game.loadState(state);
  game.applyTimeAway?.(away.ms);
  return { isNew, away };
}

async function boot() {
  const { isNew } = await loadOrCreate();
  setupParticles();
  game.events.on('decor:changed', setupParticles);
  game.events.on('state:loaded', setupParticles);
  saves.start();
  game.settingsPanel = game.registerPanel(new SettingsPanel(game, saves));
  hookUpSound(game, sound);
  hookUpHaptics(game);
  game.uiZones = new UiZones(game);
  saves.saveNow();
  // ask for protected storage on the first tap (Firefox shows a prompt for it)
  window.addEventListener('pointerdown', () => store.requestPersistence(), { once: true });

  // the guided tutorial greets new players (sandbox sessions only with ?tutorial)
  // and resumes if it was closed early (not finished or skipped) during the first minutes
  const tutPending = !game.state.flags.tutorialDone && game.state.playSeconds < 600 && !saves.readOnly;
  if (tutPending || params.has('tutorial')) {
    setTimeout(() => game.tutorial.start(), params.has('tutorial') ? 0 : 900);
  } else if (isNew) {
    const f = game.state.fish[0];
    game.toasts.show(`Welcome to your lagoon! Meet ${f.name}, your first fish. Tap them to say hello.`, { icon: 'star', fish: f });
  }

  devHooks();
  // old saves that were split into several tanks get a short explanation, once
  const given = game.state.flags.tanksGiven;
  if (given > 1) {
    game.state.flags.tanksGiven = 0;
    setTimeout(() => alertDialog('Your fish got bigger!',
      `Fish are now drawn twice as big, so they are easier to see. One tank holds fewer of them now, so your fish moved into ${given} tanks, free of charge. Nobody was left behind. Switch tanks with the arrows at the top of the screen.`,
      'Take a look'), 1500);
  }

  // also after importing or restoring an older save
  const homeNews = () => {
    if (game.state.flags.needsNews) setTimeout(() => tellHomeNews(game), 1500);
    if (game.state.flags.helpersNews) setTimeout(() => tellHelpersNews(game), 1600);
  };
  homeNews();
  game.events.on('state:loaded', homeNews);

  // after the save is loaded, so it never slows the first paint
  registerServiceWorker(params, {
    busy: () => game.minigames?.running || !!document.querySelector('.overlay'),
    save: () => saves.saveNow(),
  });
  if (justUpdated()) setTimeout(() => game.toasts.show('Updated to the latest version', { icon: 'star', tone: 'good' }), 800);
  if (params.has('swStatus')) {
    setTimeout(async () => {
      let state = 'no sw';
      try {
        const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 4000))]);
        state = reg ? (reg.active ? 'active' : reg.installing ? 'installing' : 'waiting') : 'not ready';
      } catch (e) { state = String(e); }
      const keys = await caches.keys();
      const n = keys.length ? (await (await caches.open(keys[0])).keys()).length : 0;
      game.toasts.show(`SW ${state}: ${navigator.serviceWorker?.controller ? 'controlling' : 'not controlling'}, caches=${keys.join(',')}, files=${n}, online=${navigator.onLine}`, { ms: 30000, kind: 'answer' });
    }, 300);
  }
  renderer.render(game.sceneView(), clock.play); // show the loaded tank immediately
}

function onResize() {
  const oldW = renderer.worldW;
  renderer.resize();
  if (!game.state) { setupParticles(); return; }
  const k = renderer.worldW / oldW;
  if (k !== 1) {
    for (const f of game.state.fish) { f.m.x *= k; f.m.tx *= k; }
    for (const p of game.food.items) p.x *= k;
  }
  setupParticles();
  game.events.emit('view:resized');
}
// phones report the final size a little late after rotating: measure again shortly after
let resizeTimers = [];
function scheduleResize() {
  onResize();
  resizeTimers.forEach(clearTimeout);
  resizeTimers = [150, 500, 1000].map((ms) => setTimeout(() => { if (renderer.sizeChanged()) onResize(); }, ms));
}
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);
window.visualViewport?.addEventListener('resize', scheduleResize);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) clock.pause(); else clock.resume();
});

// ---- development hooks (used for headless screenshots) ----
// ?fresh       ignore the stored save (start a new game in memory)
// ?feedAt=x,y  drop food at world coords   ?sim=N  pre-simulate N seconds
// ?select=i    open the panel for fish i   ?tool=feed   ?settings  open settings
let fpsEl = null, fpsAcc = 0, fpsN = 0;
function devHooks() {
  if (params.has('debug')) {
    fpsEl = document.createElement('div');
    fpsEl.style.cssText = 'position:fixed;left:90px;bottom:8px;font:12px monospace;color:#fff;background:rgba(0,0,0,.3);padding:2px 6px;border-radius:6px;z-index:50';
    document.body.appendChild(fpsEl);
  }
  // sandbox helpers: only together with ?fresh, so they can never touch a real save
  const sandbox = saves.readOnly;
  const st = game.state;
  if (sandbox) {
    if (params.has('level')) st.player.level = Number(params.get('level'));
    if (params.has('coins')) st.player.coins = Number(params.get('coins'));
    if (params.has('spawn')) {
      // spawn=species[:growth[:sex[:variant]]],...
      for (const id of params.get('spawn').split(',')) {
        const [sid, g, sex, variant] = id.split(':');
        game.spawn(sid, { growth: g ? Number(g) : 1, hunger: 30, sex: sex || undefined, shiny: variant === 'shiny', morph: /^m[12]$/.test(variant || '') ? Number(variant[1]) : 0 });
      }
    }
    if (params.has('treasures')) {
      for (const f of st.fish) f.nextTreasureAt = Date.now() - 3 * 3600e3;
      game.applyTimeAway(3 * 3600e3);
    }
    if (params.has('items')) st.inventory = { shell: 3, gem: 2, glowstone: 1 };
    if (params.has('sick')) { const ids = params.get('sick').split(','); st.fish.forEach((f, i) => { if (ids[i]) f.illness = { id: ids[i], since: Date.now() }; }); st.medicine = 2; }
    if (params.has('fishCap')) st.upgrades.fishCap = Number(params.get('fishCap'));
    if (params.has('trophy')) {
      for (const id of params.get('trophy').split(',')) st.contests[id] = { tier: 3, lastAt: 0, wins: 4, trophies: ['bronze', 'silver', 'gold', 'champion'] };
    }
    if (params.has('helpers')) {
      for (const tok of (params.get('helpers') || '').split(',')) {
        const [id, tier, count] = tok.split(':'); // snail:2:3 = tier 2, three snails
        if (id) st.helpers[id] = { tier: Number(tier) || 1, on: true, opts: {}, ...(count && { count: Number(count) }) };
      }
    }
    if (params.has('decorAll')) {
      st.upgrades.decorCap = 4;
      for (const t of (params.get('decorAll') || 'castle,archRock,clam,chest,kelpTall,seaFan,starfish,conch,cave,anchor').split(',')) game.tank.placeNew(t);
    }
    if (params.has('statsDemo')) {
      Object.assign(st.stats, { fed: 340, grown: 3, collected: 30, bred: 1, earned: 800, maxFish: 4 });
      st.discovered.push('stripe_dart', 'moon_disc', 'golden_dotfish');
      st.shinies.push('sunny_dotfish');
    }
    if (params.has('bellaTrip')) { // ?bellaTrip: a parcel waits; ?bellaTrip=go: she leaves at once; ?bellaTrip=8: that many souvenirs
      const v = params.get('bellaTrip'), T = st.bellaTrips;
      if (v === 'go') game.bellaTrips.here = 1e6; else { T.items = SOUVENIRS.slice(0, Number(v) || 0).map((s) => s.id); T.dry = 9; packParcel(st); }
    }
    if (params.has('pairs')) { game.manager.page = 'pairs'; game.manager.open(); }
    if (params.has('hall')) params.get('hall').split(',').forEach((id, i) => { st.hall.s[id] = { n: `Star ${i + 1}`, x: i % 2 ? 'f' : 'm', at: Date.now(), got: i % 3 && id !== 'bella' ? 0 : 1 }; }); // ?hall=species,…: every third prize already taken
    if (params.has('foods')) st.foods = { shrimp: 5, krill: 3, golden: 2, plankton: 2, nimbleAlgae: 2, mussels: 1 };
    if (params.has('boost')) params.get('boost').split(',').forEach((id, i) => { if (id && st.fish[i]) st.fish[i].statBoost = { id, until: Date.now() + 8 * 60e3 }; }); // ?boost=plankton,,mussels per fish
    if (params.has('stick')) { const [place, side, size, feel] = params.get('stick').split(','); st.settings.stick = normalizeStick({ place, side, size, feel }); }
    if (params.has('clean')) st.cleanliness = Number(params.get('clean'));
    if (params.has('breedGuide')) setTimeout(() => game.tutorial.replayBreeding(), 300);
    if (params.has('breedStep')) setTimeout(() => { const p = game.tutorial.constructor.readyPair(game.state); game.tutorial.startBreeding(p); for (let k = 0; k < Number(params.get('breedStep')); k++) game.tutorial.next(); if (params.get('breedStep') === '1') game.select(p[0]); }, 300);
    if (params.has('tank')) { st.flags.tanksGiven = 0; game.switchTank(Number(params.get('tank'))); }
    if (params.has('happy')) {
      // happy=N for all fish, or happy=a,b,c per fish
      const vals = params.get('happy').split(',').map(Number);
      st.fish.forEach((f, i) => { f.happiness = vals[Math.min(i, vals.length - 1)]; f.fun = f.happiness; });
    }
    if (params.has('friend')) st.fish.forEach((f) => { f.friendship = Number(params.get('friend')); });
    if (params.has('env')) { st.env = normalizeEnv({ ...Object.fromEntries(params.get('env').split(',').map((p) => p.split(':'))), gear: Object.keys(GEAR) }); }
    if (params.has('theme')) { st.themesOwned.push(params.get('theme')); game.tank.useTheme(params.get('theme')); }
    if (params.has('court')) {
      const n = st.fish.length;
      game.breeding.beginCourtship(st.fish[n - 2], st.fish[n - 1]);
    }
    if (params.has('pairing')) game.breeding.startPairing(st.fish[st.fish.length - 2]);
  }
  if (params.has('feedAt')) {
    const [fx, fy] = params.get('feedAt').split(',').map(Number);
    game.dropFood(fx, fy, 6);
  }
  const preSim = Number(params.get('sim')) || 0;
  for (let s = 0; s < preSim; s += 1 / 30) game.update(1 / 30, s);
  clock.play = preSim;
  if (params.has('select')) {
    const f = game.state.fish[Number(params.get('select'))];
    if (f) game.select(f);
  }
  if (params.has('tool')) game.setTool(params.get('tool'));
  if (params.has('settings')) game.settingsPanel.open();
  if (sandbox) {
    if (params.has('shop')) game.shop.open(params.get('shop') || null);
    if (params.has('decorate')) game.decorate.enter();
    if (params.has('collection')) game.collection.open(params.get('collection') || null);
    if (params.has('fishdex')) game.fishdex.open(params.get('fishdex') || null);
    if (params.has('play')) game.play.open(params.get('play') || null);
    if (params.has('hour')) game.daynight.forcedHour = Number(params.get('hour'));
    if (params.has('visitor')) setTimeout(() => game.visitors.start(params.get('visitor')), 400);
    if (params.has('merchantOpen')) setTimeout(() => game.visitors.openMerchant(game.visitors.active), 1500);
    if (params.has('contest')) {
      setTimeout(async () => {
        const { showContest } = await import('./ui/playTabs.js');
        const f = st.fish.find((x) => x.growth >= 1);
        const res = f && game.contests.enter(params.get('contest'), f);
        if (res) showContest(game, res);
      }, 500);
    }
    if (params.has('ff')) {
      // fast-forward N seconds of play (sandbox testing)
      setTimeout(() => { for (let s = 0; s < Number(params.get('ff')); s += 1 / 30) game.update(1 / 30, s); }, 300);
    }
    if (params.has('mgPick')) game.minigames.start(params.get('mgPick'));
    if (params.has('minigame')) {
      // minigame=id[:secondsToFastForward] starts straight away (no intro card)
      const [mid, ff] = params.get('minigame').split(':');
      Promise.all([import('./dev/pilots.js'), game.minigames.start(mid, { skipIntro: true })]).then(([{ PILOTS }]) => {
        if (!ff) return;
        const mg = game.minigames;
        mg.count = -1;
        const demo = params.has('mgDemo'); // drive a fake finger to check scoring
        const W = renderer.worldW;
        for (let s = 0; s < Number(ff); s += 1 / 30) {
          game.update(1 / 30, s);
          if (!demo || mg.phase !== 'play') continue;
          const g = mg.active;
          if (mid === 'chase') { const q = [...g.plankton].sort((u, v) => (v.big - u.big) || (Math.hypot(u.x - g.orb.x, u.y - g.orb.y) - Math.hypot(v.x - g.orb.x, v.y - g.orb.y)))[0]; const p = q ? { x: q.x, y: q.y + 115 } : { x: W / 2, y: 500 }; s < 1 / 29 ? mg.down(p) : mg.move(p); }
          if (mid === 'bubbles' && g.bubbles.length && g.beatT < 0.034) mg.down({ x: g.bubbles[0].x, y: g.bubbles[0].y });
          PILOTS[mid]?.(g);
          if (mid === 'says' && g.phase === 'input' && Math.round(s * 30) % 12 === 0) { const pad = g.pads[g.seq[g.idx]]; mg.down({ x: pad.x, y: pad.y }); }
        }
      });
    }
    if (params.has('dragTest')) {
      // simulate dragging the first decoration 200 css px to the right
      const item = st.decor[0];
      const b = renderer.decorBox(item);
      const k = renderer.cssScale;
      const x0 = b.cx * k, y0 = (b.y + b.h * 0.6) * k;
      const before = item.x;
      const opt = (x, y) => ({ clientX: x, clientY: y, bubbles: true, pointerId: 1 });
      renderer.canvas.dispatchEvent(new PointerEvent('pointerdown', opt(x0, y0)));
      window.dispatchEvent(new PointerEvent('pointermove', opt(x0 + 100, y0)));
      window.dispatchEvent(new PointerEvent('pointermove', opt(x0 + 200, y0 + 10)));
      window.dispatchEvent(new PointerEvent('pointerup', opt(x0 + 200, y0 + 10)));
      game.toasts.show(`dragTest: x ${before.toFixed(3)} → ${item.x.toFixed(3)}, selected=${game.decorate.selected === item}`, { ms: 20000, kind: 'answer' });
    }
    if (params.has('tutTest')) {
      // walk through every tutorial step with real actions and report where it got to
      const tut = game.tutorial;
      const log = [];
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      (async () => {
        tut.start(); await wait(100); log.push(tut.i);
        game.select(st.fish[0]); await wait(600); log.push(tut.i);
        tut.next(); await wait(100); log.push(tut.i);
        game.events.emit('fish:ate', st.fish[0], {}); await wait(600); log.push(tut.i);
        game.shop.open(); await wait(600); log.push(tut.i);
        game.buyFish('sunny_dotfish', 'f'); await wait(600); log.push(tut.i);
        const gift = tut.gift; gift.landed = true; game.collectTreasure(gift); await wait(600); log.push(tut.i);
        game.events.emit('minigame:finished', 'chase', { score: 10, stars: 1, coins: 4 }); await wait(600); log.push(tut.i);
        game.fishdex.open(); await wait(600); log.push(tut.i);
        game.decorate.enter(); game.events.emit('decor:moved'); await wait(600); log.push(tut.i);
        tut.next(); await wait(100); log.push(tut.i);
        game.toasts.show(`tutTest steps: ${log.join(' → ')} done=${!!st.flags.tutorialDone}`, { ms: 30000, kind: 'answer' });
      })();
    }
    if (params.has('askInstall')) game.keeper.askInstall();
    if (params.has('askBackup')) game.keeper.askBackup();
    if (params.has('decorSel')) game.decorate.select(st.decor[Number(params.get('decorSel'))]);
    if (params.has('bag')) game.inventory.open();
    if (params.has('toy')) for (const id of params.get('toy').split(',')) game.toys.drop(id);
    if (params.has('playTab')) game.play.open(params.get('playTab'));
    if (params.has('camera')) game.setTool('camera');
    if (params.has('pair')) game.breeding.startPairing(st.fish[Number(params.get('pair'))]);
    if (params.has('rain')) { // ?rain=N  N coins fall across the whole tank (checks they avoid the buttons)
      const n = Number(params.get('rain')) || 12;
      for (let i = 0; i < n; i++) giftTreasure(st, 'coin', 3, (i + 0.5) / n, 60 + i * 8);
    }
    if (params.has('court') && !game.breeding.courtships.length) { // ?court  the first matching pair courts right away
      const a = st.fish.find((f) => st.fish.some((o) => o !== f && o.speciesId === f.speciesId && o.sex !== f.sex));
      const b = a && st.fish.find((o) => o !== a && o.speciesId === a.speciesId && o.sex !== a.sex);
      for (const f of [a, b]) { f.hunger = 5; f.happiness = 80; f.breedReadyAt = 0; }
      if (a && b) game.breeding.beginCourtship(a, b);
    }
    if (params.has('family')) { // ?family=species  two parents and three grown-up babies
      const mk = (o) => game.spawn(params.get('family') || 'moon_disc', { growth: 1, hunger: 5, ...o });
      const a = mk({ sex: 'm', name: 'Coral' }), b = mk({ sex: 'f', name: 'Finn' });
      a.genes.a[8] = 4; a.genes.a[9] = 3; a.genes.b[0] = a.genes.a[0] = 14;
      for (let i = 0; i < 3; i++) mk({ genes: inherit(a, b), kin: [a.name, b.name], sex: i ? 'f' : 'm' });
      if (params.has('choose')) game.breeding.startPairing(a);
    }
    if (params.has('selectLast')) game.select(st.fish[st.fish.length - 1]);
  }
}

function frame(now) {
  if (renderer.sizeChanged()) onResize(); // safety net for a missed or early resize event
  const dt = clock.tick(now);
  const t = clock.play;
  game.update(dt, t);
  renderer.render(game.sceneView(), t);

  if (fpsEl && dt > 0) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps`; fpsAcc = 0; fpsN = 0; }
  }
  requestAnimationFrame(frame);
}

// start drawing the water right away; fish appear as soon as the save is loaded
setupParticles();
requestAnimationFrame(frame);
boot();

// handy for console tinkering during development
window.__lagoon = { game, renderer, clock, store, saves };

// Hooks for the Android app wrapper (android/): save when the app is paused,
// and let the hardware Back button close whatever is open first.
window.fishySaveNow = () => { if (game.state) saves.saveNow(); };
window.fishyBack = () => {
  if (game.minigames?.phase === 'play') { game.minigames.stop(); return true; }
  const overlay = document.querySelector('.overlay');
  if (overlay) {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    return true;
  }
  if (game.decorate?.active) { game.decorate.exit(); return true; }
  const open = game.panels.find((p) => p.isOpen);
  if (open) { open.close(); return true; }
  if (game.tool) { game.setTool(null); return true; }
  return false;
};
