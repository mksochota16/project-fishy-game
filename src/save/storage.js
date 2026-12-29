/**
 * Durable save storage built for Safari/iOS:
 *  - main copy in IndexedDB, mirror copy in localStorage
 *  - loading picks the newest copy that is valid
 *  - localStorage writes are synchronous, so the mirror survives `pagehide`
 *  - rolling automatic backups (max 3, at most one per hour) in IndexedDB
 *  - asks the browser for persistent storage
 */
import { SAVE_FORMAT, checksum, summarize } from './schema.js';

const STORE = 'kv';
const MAX_BACKUPS = 3;
const BACKUP_EVERY_MS = 60 * 60 * 1000;

/** Reject if `p` takes longer than `ms` (a stuck IndexedDB must never block the game). */
function withTimeout(p, ms, what) {
  return Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error(`${what} timed out`)), ms))]);
}

function openDb(name) {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

function idbOp(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    const req = fn(store);
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Parse + sanity-check a stored save; returns null if unusable. */
function readCandidate(value) {
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value;
    if (!data || data.format !== SAVE_FORMAT || !Array.isArray(data.fish)) return null;
    if (data.checksum && data.checksum !== checksum(data)) return null; // damaged copy
    return data;
  } catch {
    return null;
  }
}

export class SaveStore {
  /** @param {string} name  storage namespace; tests use their own so they never touch the real save */
  constructor(name = 'fishy-lagoon') {
    this.name = name;
    this.LS_KEY = `${name}:save`;
    this.LS_BACKUP_KEY = `${name}:backup-latest`;
    this.db = null;
    this.persisted = false;
    this.lastSavedAt = 0;
    this.lastError = null;
  }

  async init() {
    // if IndexedDB doesn't answer, carry on with the localStorage copy
    try { this.db = await withTimeout(openDb(this.name), 4000, 'Opening IndexedDB'); } catch (e) { this.lastError = e; this.db = null; }
    try { if (navigator.storage?.persisted) this.persisted = await withTimeout(navigator.storage.persisted(), 2000, 'storage.persisted'); } catch { /* ignore */ }
  }

  /** Ask for persistent storage. Call from a user gesture: some browsers show a prompt. */
  async requestPersistence() {
    try {
      if (navigator.storage?.persisted) this.persisted = await navigator.storage.persisted();
      if (!this.persisted && navigator.storage?.persist) this.persisted = await navigator.storage.persist();
    } catch { /* not supported: rely on the PWA install + mirror */ }
    return this.persisted;
  }

  /** Load the newest valid copy from IndexedDB or localStorage. */
  async load() {
    const candidates = [];
    if (this.db) {
      try { candidates.push(readCandidate(await idbOp(this.db, 'readonly', (s) => s.get('save')))); } catch { /* ignore */ }
    }
    try { candidates.push(readCandidate(localStorage.getItem(this.LS_KEY))); } catch { /* ignore */ }
    const valid = candidates.filter(Boolean).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    if (valid.length) return valid[0];

    // both main copies unusable: fall back to the newest backup
    const backups = await this.listBackups();
    if (backups.length) return backups[0].data;
    try { return readCandidate(localStorage.getItem(this.LS_BACKUP_KEY)); } catch { return null; }
  }

  /**
   * Write a serialized save. The localStorage mirror is written synchronously
   * first (safe during pagehide); IndexedDB follows asynchronously.
   * Resolves with false when neither worked.
   */
  save(data) {
    const json = JSON.stringify(data);
    let ok = true;
    try { localStorage.setItem(this.LS_KEY, json); } catch (e) { this.lastError = e; ok = false; }
    this.lastSavedAt = data.savedAt;
    if (!this.db) return Promise.resolve(ok);
    return idbOp(this.db, 'readwrite', (s) => s.put(data, 'save'))
      .then(() => { ok = true; return this.maybeBackup(data); })
      .then(() => ok, (e) => { this.lastError = e; return ok; });
  }

  async listBackups() {
    if (!this.db) return [];
    try {
      const list = (await idbOp(this.db, 'readonly', (s) => s.get('backups'))) || [];
      return list.filter((b) => readCandidate(b.data)).sort((a, b) => b.at - a.at);
    } catch { return []; }
  }

  /**
   * Make a rolling backup if the newest one is older than an hour.
   * Passing a `reason` (e.g. 'Before import') forces a backup now.
   */
  async maybeBackup(data, reason = null) {
    if (!this.db) return;
    const list = await this.listBackups();
    if (!reason && list.length && data.savedAt - list[0].at < BACKUP_EVERY_MS) return;
    const entry = { at: data.savedAt, reason: reason || 'Automatic', summary: summarize(data), data };
    const next = [entry, ...list].slice(0, MAX_BACKUPS);
    await idbOp(this.db, 'readwrite', (s) => s.put(next, 'backups'));
    try { localStorage.setItem(this.LS_BACKUP_KEY, JSON.stringify(data)); } catch { /* quota: skip mirror */ }
  }

  /** Clear the current save (used by "Start a new aquarium" after a backup). */
  async clearMain() {
    try { localStorage.removeItem(this.LS_KEY); } catch { /* ignore */ }
    if (this.db) await idbOp(this.db, 'readwrite', (s) => s.delete('save'));
  }
}
