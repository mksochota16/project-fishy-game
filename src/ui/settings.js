/**
 * Settings panel: sound, keeping the save safe, help, starting over.
 */
import { StickSettings } from './stickSettings.js';
import { canVibrate } from '../audio/haptics.js';
import { ICONS } from './icons.js';
import { confirmDialog, alertDialog, detailsList } from './dialogs.js';
import { exportSave, pickSaveFile, parseImport } from '../save/exportImport.js';
import { newGameState, normalize, summarize } from '../save/schema.js';
import { migrate } from '../save/migrate.js';
import { isStandalone, isApp, newestVersion, updateNow } from './install.js';
import { APP_VERSION } from '../version.js';

function when(ms) {
  if (!ms) return 'Never';
  const d = new Date(ms);
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function ago(ms) {
  if (!ms) return 'not yet';
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 5) return 'just now';
  if (s < 60) return `${s} seconds ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return when(ms);
}
const fishWord = (n) => (n === 1 ? '1 fish' : `${n} fish`);

export class SettingsPanel {
  constructor(game, saves) {
    this.game = game;
    this.saves = saves;      // SaveManager
    this.store = saves.store;

    this.button = document.createElement('button');
    this.button.className = 'corner-btn settings-btn';
    this.button.setAttribute('aria-label', 'Settings');
    this.button.innerHTML = ICONS.gear;
    this.button.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.button.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
    document.body.appendChild(this.button);

    this.el = document.createElement('aside');
    this.el.className = 'panel settings-panel';
    this.el.innerHTML = `
      <button class="icon-btn panel-close" aria-label="Close">${ICONS.close}</button>
      <h2 class="panel-title">Settings</h2>
      <section class="set-section">
        <h3>Sound</h3>
        <label class="switch set-switch"><span class="switch-text">Sound effects</span><input type="checkbox" class="st-sound"><span class="switch-ui"></span></label>
        <label class="switch set-switch"><span class="switch-text">Music</span><input type="checkbox" class="st-music"><span class="switch-ui"></span></label>
        <label class="switch set-switch st-vibrate-row"><span class="switch-text">Vibration in games</span><input type="checkbox" class="st-vibrate"><span class="switch-ui"></span></label>
      </section>
      <section class="set-section">
        <h3>Tank</h3>
        <label class="switch set-switch"><span class="switch-text">Day and night follow your clock</span><input type="checkbox" class="st-daynight"><span class="switch-ui"></span></label>
        <p class="note">When it's on, the tank gets dark at night and most fish doze off. Night fish glow.</p>
      </section>
      <section class="set-section">
        <h3>Joystick</h3>
        <div class="stick-options"></div>
        <canvas class="stick-try" aria-label="Try the joystick"></canvas>
        <p class="note">Try it here. It steers the fish in six games, such as Big Gulp and Shipwreck.</p>
      </section>
      <section class="set-section">
        <h3>Your save</h3>
        <div class="fp-row"><span>Last saved</span><b class="st-saved"></b></div>
        <div class="fp-row"><span>Last exported</span><b class="st-exported"></b></div>
        <p class="st-protect note"></p>
        <div class="btn-row">
          <button class="btn btn-primary st-export">Export save file</button>
          <button class="btn btn-ghost st-import">Import save file</button>
        </div>
        <button class="btn btn-ghost st-install">Add to Home Screen</button>
      </section>
      <section class="set-section">
        <h3>Automatic backups</h3>
        <p class="note">The game keeps your last 3 hourly backups on this device.</p>
        <ul class="backup-list"></ul>
      </section>
      <section class="set-section">
        <h3>Help</h3>
        <button class="btn btn-ghost st-tutorial">Replay the tutorial</button>
        <button class="btn btn-ghost st-breedguide">Show the breeding guide</button>
      </section>
      <section class="set-section">
        <h3>Start over</h3>
        <button class="btn btn-danger st-new">Start a new aquarium</button>
      </section>
      <p class="note set-version">Fishy Lagoon version ${APP_VERSION}</p>
      <div class="set-update">
        <button class="btn btn-small btn-ghost st-check">Check for updates</button>
        <p class="note st-update-note" aria-live="polite" hidden></p>
        <button class="btn btn-small st-reload" hidden></button>
      </div>`;
    document.body.appendChild(this.el);
    this.$ = (s) => this.el.querySelector(s);
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.$('.panel-close').addEventListener('click', () => this.close());
    this.$('.st-export').addEventListener('click', () => this.doExport());
    this.$('.st-import').addEventListener('click', () => this.doImport());
    this.$('.st-new').addEventListener('click', () => this.doNewGame());
    this.stick = new StickSettings(this.game, this.$('.stick-options'), this.$('.stick-try'));
    this.$('.st-vibrate-row').hidden = !canVibrate();
    for (const key of ['sound', 'music', 'vibrate']) {
      const cb = this.$(`.st-${key}`);
      cb.addEventListener('change', () => {
        this.game.state.settings[key] = cb.checked;
        this.game.events.emit('settings:changed');
        this.game.events.emit('save:request');
      });
    }
    this.$('.st-daynight').addEventListener('change', (e) => {
      this.game.state.settings.alwaysDay = !e.target.checked;
      this.game.daynight.checkT = 0;
      this.game.events.emit('save:request');
    });
    this.$('.st-install').addEventListener('click', () => { this.close(); this.game.keeper.askInstall(); });
    this.$('.st-tutorial').addEventListener('click', () => { this.close(); this.game.tutorial?.start(); });
    this.$('.st-breedguide').addEventListener('click', () => { this.close(); this.game.tutorial?.replayBreeding(); });
    this.$('.set-update').hidden = isApp(); // the app has its files built in
    this.$('.st-check').addEventListener('click', () => this.checkUpdate());
    this.$('.st-reload').addEventListener('click', () => this.updateGame());
    this.timer = null;
  }

  updateNote(text, button = '', main = false) {
    const b = this.$('.st-reload'), n = this.$('.st-update-note');
    n.textContent = text; n.hidden = !text;
    b.textContent = button; b.hidden = !button;
    b.classList.toggle('btn-primary', main); b.classList.toggle('btn-ghost', !main);
    (button ? b : n).scrollIntoView?.({ block: 'nearest' });
  }

  async checkUpdate(find = newestVersion) {
    const b = this.$('.st-check');
    if (b.disabled) return;
    b.disabled = true;
    this.updateNote('Checking…');
    const v = await find();
    b.disabled = false;
    if (!v) this.updateNote("Couldn't check. Are you online?");
    else if (v > APP_VERSION) this.updateNote(`Version ${v} is ready.`, 'Update now', true);
    else this.updateNote('You have the newest version.', 'Reload anyway');
  }

  async updateGame(update = updateNow) {
    const b = this.$('.st-reload');
    if (b.disabled) return;
    b.disabled = true;
    this.$('.st-update-note').textContent = 'Saving and updating…';
    const ok = await update(() => this.saves.saveNow());
    b.disabled = false;
    if (!ok) this.updateNote("Your game couldn't be saved, so nothing was changed. Export your save file first.");
  }

  get isOpen() { return this.el.classList.contains('open'); }

  open() {
    this.game.closePanels(this);
    this.el.classList.add('open');
    this.game.syncPanels();
    this.refresh();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.refreshStatus(), 2000);
  }

  close() {
    this.el.classList.remove('open');
    this.game.syncPanels();
    this.stick.close();
    clearInterval(this.timer);
  }

  refreshStatus() {
    this.$('.st-saved').textContent = ago(this.store.lastSavedAt);
    this.$('.st-exported').textContent = when(this.game.state.meta.lastExportAt);
    const installed = isStandalone();
    this.$('.st-protect').textContent = isApp()
      ? 'Your save is kept inside the app. Uninstalling the app deletes it, so export a backup file now and then.'
      : installed && this.store.persisted
      ? 'Installed as an app with protected storage: your browser will not clear your save.'
      : installed
        ? 'Installed as an app: your browser will not clear your save. A backup file now and then keeps an extra copy.'
        : this.store.persisted
          ? 'Your save is in protected storage on this device. Exporting a file now and then keeps an extra copy.'
          : 'Tip: add the game to your Home Screen so your browser never clears your save. Exporting a file now and then keeps an extra copy.';
    const inst = this.$('.st-install');
    inst.hidden = installed || !this.game.keeper?.canInstall;
  }

  async refresh() {
    this.refreshStatus();
    const set = this.game.state.settings;
    this.$('.st-sound').checked = set.sound !== false;
    this.$('.st-music').checked = set.music !== false;
    this.$('.st-vibrate').checked = set.vibrate !== false;
    this.stick.open();
    this.updateNote('');
    this.$('.st-daynight').checked = !set.alwaysDay;
    const list = await this.store.listBackups();
    const ul = this.$('.backup-list');
    ul.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'note';
      li.textContent = 'The first backup is made after you have played for a little while.';
      ul.appendChild(li);
      return;
    }
    for (const b of list) {
      const s = b.summary || summarize(b.data);
      const li = document.createElement('li');
      li.className = 'backup-item';
      li.innerHTML = `<div><b></b><small></small></div><button class="btn btn-small">Restore</button>`;
      li.querySelector('b').textContent = when(b.at);
      li.querySelector('small').textContent = `${b.reason}: level ${s.level}, ${fishWord(s.fishCount)}`;
      li.querySelector('button').addEventListener('click', () => this.doRestore(b));
      ul.appendChild(li);
    }
  }

  async doExport() {
    await this.saves.saveNow();
    const data = this.saves.snapshot();
    const result = await exportSave(data);
    if (result === 'cancelled') return;
    this.game.state.meta.lastExportAt = Date.now();
    this.game.events.emit('save:request');
    this.refreshStatus();
    this.game.toasts.show('Save file exported', { icon: 'star', tone: 'good', kind: 'answer' });
  }

  async doImport() {
    const picked = await pickSaveFile();
    if (!picked) return;
    if (picked.error) { await alertDialog('Import failed', picked.error); return; }
    const res = parseImport(picked.text);
    if (!res.ok) { await alertDialog('Import failed', res.error); return; }
    const s = res.summary;
    const notes = res.warnings.map((text) => ({ text, tone: 'warn' }));
    notes.push({ text: 'Your current aquarium will be backed up first, so you can restore it from Settings.' });
    const ok = await confirmDialog({
      title: 'Load this save?',
      body: detailsList([
        ['Level', String(s.level)],
        ['Fish', String(s.fishCount)],
        ['Coins', String(s.coins)],
        ['Pearls', String(s.pearls)],
        ['Saved', when(s.savedAt)],
      ], notes),
      confirm: 'Load save',
    });
    if (!ok) return;
    await this.replaceState(res.state, 'Before import');
    this.game.toasts.show('Save loaded', { icon: 'star', tone: 'good', kind: 'answer' });
  }

  async doRestore(backup) {
    const s = backup.summary || summarize(backup.data);
    const ok = await confirmDialog({
      title: 'Restore this backup?',
      body: detailsList([
        ['From', when(backup.at)],
        ['Level', String(s.level)],
        ['Fish', String(s.fishCount)],
      ], [{ text: 'Your current aquarium will be backed up first.' }]),
      confirm: 'Restore backup',
    });
    if (!ok) return;
    try {
      const { state } = normalize(migrate(backup.data));
      await this.replaceState(state, 'Before restore');
      this.game.toasts.show('Backup restored', { icon: 'star', tone: 'good', kind: 'answer' });
    } catch (e) {
      await alertDialog('Restore failed', e.message);
    }
  }

  async doNewGame() {
    const ok = await confirmDialog({
      title: 'Start a new aquarium?',
      body: 'You will start again with one baby fish. Your current aquarium is backed up first, so you can restore it from Settings.',
      confirm: 'Start new aquarium',
      tone: 'danger',
    });
    if (!ok) return;
    await this.replaceState(newGameState(), 'Before new aquarium');
    this.game.toasts.show('A fresh lagoon is ready!', { icon: 'star', tone: 'good', kind: 'quiet' });
  }

  /** Back up the current state, swap in `state`, and save immediately. */
  async replaceState(state, reason) {
    await this.store.maybeBackup(this.saves.snapshot(), reason);
    this.game.loadState(state, { fresh: true });
    await this.saves.saveNow();
    this.refresh();
  }
}
