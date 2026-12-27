/**
 * Connects the game to storage:
 *  - autosave every 10 s, shortly after key actions ('save:request'),
 *    when the app is hidden, and on pagehide (Safari doesn't reliably fire beforeunload)
 *  - single-tab guard: if the game is opened in another tab, this tab stops
 *    saving so two copies never overwrite each other
 */
import { serialize } from './schema.js';

const AUTOSAVE_MS = 10000;
const DEBOUNCE_MS = 400;

/** Real time passed since the last save, ignoring a clock that moved backwards. */
export function elapsedSince(savedAt, now = Date.now()) {
  const ms = now - (savedAt || now);
  return { ms: Math.max(0, ms), clockWentBack: ms < -60000 };
}

export class SaveManager {
  constructor(game, store) {
    this.game = game;
    this.store = store;
    this.asleep = false;
    this.readOnly = false; // set by ?fresh so a test session never overwrites the real save
    this.debounce = null;
    this.tabId = Math.random().toString(36).slice(2);
  }

  start() {
    setInterval(() => this.saveNow(), AUTOSAVE_MS);
    this.game.events.on('save:request', () => {
      clearTimeout(this.debounce);
      this.debounce = setTimeout(() => this.saveNow(), DEBOUNCE_MS);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); });
    window.addEventListener('pagehide', () => this.saveNow());
    window.addEventListener('beforeunload', () => this.saveNow());
  }

  saveNow() {
    if (this.asleep || this.readOnly || !this.game.state) return Promise.resolve();
    const data = serialize(this.game.state, Date.now());
    this.game.state.savedAt = data.savedAt;
    return this.store.save(data);
  }

  /** Serialized copy of the current state (for backups before risky actions). */
  snapshot() {
    return serialize(this.game.state, Date.now());
  }

  /**
   * Call before loading: tells any other open tab to save and step aside, then
   * waits briefly so its final save is on disk before this tab reads it.
   */
  claimTab() {
    if (!('BroadcastChannel' in window)) return Promise.resolve();
    this.channel = new BroadcastChannel('fishy-lagoon');
    this.channel.onmessage = (e) => {
      if (e.data?.type === 'hello' && e.data.id !== this.tabId && !this.asleep) {
        this.saveNow();
        this.sleep();
      }
    };
    this.channel.postMessage({ type: 'hello', id: this.tabId });
    return new Promise((r) => setTimeout(r, 300));
  }

  sleep() {
    this.asleep = true;
    this.game.paused = true;
    let el = document.getElementById('tab-guard');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tab-guard';
      el.className = 'overlay';
      el.innerHTML = `<div class="dialog"><h2>Your lagoon is open in another tab</h2>
        <p>To keep your save safe, only one tab can look after the fish at a time.</p>
        <div class="dialog-actions"><button class="btn btn-primary">Play here instead</button></div></div>`;
      el.querySelector('button').addEventListener('click', () => {
        this.channel.postMessage({ type: 'hello', id: this.tabId });
        location.reload();
      });
      document.body.appendChild(el);
    }
  }
}
