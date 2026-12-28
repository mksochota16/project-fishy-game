/**
 * Keeping the aquarium safe for the long run:
 *  - registers the service worker (offline play),
 *  - gently suggests installing to the Home Screen (installed web apps are
 *    exempt from Safari's 7-day website-data cleanup),
 *  - reminds the player now and then to export a backup file.
 * Prompts never interrupt the tutorial or another dialog, and can be
 * snoozed or turned off.
 */
import { confirmDialog } from './dialogs.js';

const DAY = 24 * 3600 * 1000;
const INSTALL_SNOOZE = 3 * DAY;
const BACKUP_EVERY = 3 * DAY;
const MIN_PLAY_FOR_INSTALL = 3 * 60;   // seconds
const MIN_PLAY_FOR_BACKUP = 30 * 60;

/** True inside the Android app (android/), which injects a FishyApp bridge. */
export const isApp = () => typeof window.FishyApp !== 'undefined';

export const isStandalone = () =>
  isApp() ||
  window.matchMedia?.('(display-mode: standalone)').matches ||
  window.matchMedia?.('(display-mode: fullscreen)').matches ||
  window.navigator.standalone === true;

export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Register the service worker and keep the installed app up to date.
 * `hooks.busy()` says when a reload would interrupt the player (a minigame or a
 * dialog); `hooks.save()` stores the game before reloading.
 */
export function registerServiceWorker(params, hooks = {}) {
  if (isApp() || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  // skip on the local dev server so code changes always show up (opt in with ?sw)
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (params.has('nosw') || (local && !params.has('sw'))) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    return;
  }
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Service worker not registered', e));
  // hand the worker everything this page loaded so offline play works after the first visit
  navigator.serviceWorker.ready.then((reg) => {
    const urls = performance.getEntriesByType('resource').map((r) => r.name)
      .filter((u) => u.startsWith(location.origin) && !u.includes('/__'));
    reg.active?.postMessage({ type: 'precache', urls: [...new Set(urls.map((u) => u.split('?')[0]))] });
  }).catch(() => {});

  // look for a new version whenever the app comes back to the front, and every 30 min
  const check = () => navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 30 * 60e3);

  // a new worker took over: reload into the new version at a quiet moment
  let pending = false, reloading = false;
  const reloadNow = async () => {
    if (reloading) return;
    reloading = true;
    try { await hooks.save?.(); } catch { /* reload anyway */ }
    try { sessionStorage.setItem('fl-updated', '1'); } catch { /* private mode */ }
    location.reload();
  };
  const tryReload = () => { if (pending && !hooks.busy?.()) reloadNow(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return; // first install: this page is already current
    pending = true;
    if (document.hidden) reloadNow(); else tryReload();
  });
  document.addEventListener('visibilitychange', () => { if (pending && document.hidden) reloadNow(); });
  setInterval(tryReload, 5000);
}

/** True once, right after the page reloaded itself for an update. */
export function justUpdated() {
  try {
    if (sessionStorage.getItem('fl-updated') !== '1') return false;
    sessionStorage.removeItem('fl-updated');
    return true;
  } catch { return false; }
}

export class Keeper {
  constructor(game) {
    this.game = game;
    this.deferred = null; // Chrome/Android install prompt
    this.busy = false;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferred = e;
    });
    window.addEventListener('appinstalled', () => {
      this.deferred = null;
      game.toasts.show('Fishy Lagoon is installed. Your aquarium is safe on this device!', { icon: 'star', tone: 'good' });
    });
    setInterval(() => this.check(), 60 * 1000);
    game.events.on('tutorial:done', () => setTimeout(() => this.check(), 4 * 60 * 1000));
  }

  get canInstall() { return !isStandalone() && (isIos() || !!this.deferred); }

  quiet() {
    const g = this.game;
    return !g.state || this.busy || g.tutorial?.active || document.querySelector('.overlay') ||
      g.tool === 'decorate' || g.panels.some((p) => p.isOpen) || document.hidden;
  }

  check() {
    if (this.quiet()) return;
    const st = this.game.state, now = Date.now();
    const meta = st.meta;
    if (this.canInstall && !st.flags.installNever && st.playSeconds > MIN_PLAY_FOR_INSTALL &&
        now - (meta.installNagAt || 0) > INSTALL_SNOOZE) {
      this.askInstall();
      return;
    }
    const lastBackup = Math.max(meta.lastExportAt || 0, meta.backupNagAt || 0, st.createdAt || 0);
    if (st.playSeconds > MIN_PLAY_FOR_BACKUP && now - lastBackup > BACKUP_EVERY) this.askBackup();
  }

  async askInstall() {
    const st = this.game.state;
    this.busy = true;
    st.meta.installNagAt = Date.now();
    this.game.events.emit('save:request');
    const body = document.createElement('div');
    const p = document.createElement('p');
    p.textContent = 'Add Fishy Lagoon to your Home Screen. It opens full screen, works offline, and your browser will never clear your aquarium.';
    body.appendChild(p);
    let ok;
    if (this.deferred) {
      ok = await confirmDialog({ title: 'Keep your lagoon safe', body, confirm: 'Install', cancel: 'Not now' });
      if (ok) {
        const d = this.deferred;
        this.deferred = null;
        d.prompt();
        await d.userChoice.catch(() => null);
      }
    } else {
      const ol = document.createElement('ol');
      ol.className = 'install-steps';
      ol.innerHTML = `<li>Tap the <b>Share</b> button <span class="share-glyph" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5v10h14V11h-1" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg></span> in Safari.</li>
        <li>Choose <b>Add to Home Screen</b>.</li>
        <li>Open Fishy Lagoon from its new icon.</li>`;
      body.appendChild(ol);
      const note = document.createElement('p');
      note.className = 'note';
      note.textContent = 'Your fish come along: the installed game uses the same save.';
      body.appendChild(note);
      ok = await confirmDialog({ title: 'Keep your lagoon safe', body, confirm: 'Got it', cancel: 'Don’t ask again' });
      if (!ok) st.flags.installNever = true;
    }
    this.busy = false;
    this.game.events.emit('save:request');
  }

  async askBackup() {
    const st = this.game.state;
    this.busy = true;
    st.meta.backupNagAt = Date.now();
    this.game.events.emit('save:request');
    const last = st.meta.lastExportAt;
    const ok = await confirmDialog({
      title: 'Back up your lagoon?',
      body: last
        ? `Your last backup file is from ${new Date(last).toLocaleDateString()}. Exporting a fresh copy keeps your fish safe even if this device loses its data.`
        : 'A backup file keeps your fish safe even if this device loses its data. You can import it on any device.',
      confirm: 'Export a backup',
      cancel: 'Later',
    });
    this.busy = false;
    if (ok) await this.game.settingsPanel.doExport();
  }
}
