/**
 * Friendly, unobtrusive notifications at the top of the screen, one at a time.
 * Others wait in line. During a game they wait until its results card is
 * closed, except those marked `now`; then similar ones are joined.
 */
import { ICONS } from './icons.js';

const MIN_MS = 1800;         // everybody gets at least this long
const QUEUE = 8;             // the oldest unimportant ones give way
const AFTER_GAME = 3;
const STALE_MS = 120e3;
const TAP_MS = 400;          // a message this soon after a tap is an answer to it

/** Messages that say the same about several fish: [pattern, text for n of them]. */
const JOIN = [
  [/ (?:is|are) getting hungry$/, (n) => `${n} fish are getting hungry`],
  [/ (?:is all grown up|grew into an? [\w ]+)!$/, (n) => `${n} fish have grown`],
  [/ looks unwell: /, (n) => `${n} fish look unwell. Tap them to treat them.`],
  [/^A baby .+ hatched! /, (n) => `${n} babies hatched!`],
  [/ laid \d+ eggs?!$/, (n) => `${n} pairs laid eggs!`],
  [/^New species discovered: /, (n) => `${n} new species discovered!`],
  [/^Daily task done: /, (n) => `${n} daily tasks done. Claim them in Play.`],
  [/^Quest done: /, (n) => `${n} quests done. Claim your stickers in Play → Quests.`],
];
const serious = (m) => m.tone === 'warn' || m.tone === 'sad';

/** Join messages of the same kind. Those about fish count every fish once. */
export function joinSimilar(list) {
  const out = [], groups = new Map();
  for (const m of list) {
    const rule = JOIN.find(([re]) => re.test(m.text));
    const g = rule && groups.get(rule);
    if (g) { g.all.push(m); g.at = Math.max(g.at, m.at); continue; }
    const copy = { ...m, all: [m], rule };
    if (rule) groups.set(rule, copy);
    out.push(copy);
  }
  for (const g of out) {
    if (g.all.length > 1) {
      const names = new Set(); let n = 0;
      g.all.forEach((m, i) => {
        const many = /^(\d+) fish /.exec(m.text), at = m.text.search(g.rule[0]);
        if (many) n += +many[1];
        else if (at > 0 && !/ laid /.test(m.text)) m.text.slice(0, at).split(' and ').forEach((x) => names.add(x));
        else names.add(i);
      });
      n += names.size;
      if (n > 1) g.text = g.rule[1](n);
    }
    delete g.all; delete g.rule;
  }
  return out;
}

export class Toasts {
  /** `busy()`: a game is running or its results are on screen. */
  constructor(busy = () => false) {
    this.el = document.createElement('div');
    this.el.className = 'toasts';
    this.el.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.el);
    this.busy = busy;
    this.t = 0;
    this.queue = [];
    this.current = null;     // { text, …, node, since }
    this.wasBusy = false;
    this.tapAt = -Infinity;
    this.onTap = () => { this.tapAt = this.t; };
    document.addEventListener('click', this.onTap, true);
    document.addEventListener('pointerup', this.onTap, true);
    let last = performance.now();
    this.timer = setInterval(() => { const n = performance.now(); this.tick(n - last); last = n; }, 100);
  }

  show(text, { icon = 'star', tone = 'info', ms = 3600, now = false } = {}) {
    if (this.current?.text === text || this.queue.some((m) => m.text === text)) return;
    const m = { text, icon, tone, ms, now, at: this.t }, busy = this.busy();
    if (now) this.queue.unshift(m);
    else if (!busy && this.t - this.tapAt < TAP_MS) {
      // an answer to a tap comes at once; what it interrupts gets its turn again
      const c = this.current;
      if (c && !serious(c)) { if (this.t - c.since < MIN_MS) this.queue.unshift(this.plain(c)); this.hide(); }
      this.queue.unshift(m);
    } else this.queue.push(m);
    if (!busy && this.queue.length > QUEUE) {
      const i = this.queue.findIndex((q) => q !== m && !serious(q));
      this.queue.splice(Math.max(0, i), 1);
    }
    this.tick(0);
  }

  plain({ node, since, ...m }) { return m; }

  /** Move time on by `ms`: put away what was read, show what is next. */
  tick(ms) {
    this.t += ms;
    const busy = this.busy();
    if (this.wasBusy && !busy) this.sortAfterGame();
    if (busy && !this.wasBusy && this.current && !this.current.now) { this.queue.unshift(this.plain(this.current)); this.hide(); }
    this.wasBusy = busy;
    const ready = (m) => !busy || m.now;
    const c = this.current;
    if (c) {
      const time = this.queue.some(ready) ? Math.max(MIN_MS, c.ms / 2) : c.ms;
      if (this.t - c.since < time) return;
      this.hide();
    }
    const i = this.queue.findIndex(ready);
    if (i >= 0) this.put(this.queue.splice(i, 1)[0]);
  }

  sortAfterGame() {
    const fresh = this.queue.filter((m) => serious(m) || this.t - m.at <= STALE_MS);
    this.queue = joinSimilar(fresh).sort((a, b) => serious(b) - serious(a)).slice(0, AFTER_GAME);
  }

  put(m) {
    const n = document.createElement('div');
    n.className = `toast toast-${m.tone}`;
    n.innerHTML = `<span class="toast-icon">${ICONS[m.icon] || ''}</span><span class="toast-text"></span>`;
    n.querySelector('.toast-text').textContent = m.text;
    n.addEventListener('click', () => { if (this.current?.node === n) { this.hide(); this.tick(0); } });
    this.el.replaceChildren(n);
    this.current = { ...m, node: n, since: this.t };
    setTimeout(() => n.classList.add('in'), 20);
  }

  hide() {
    const n = this.current?.node;
    this.current = null;
    if (!n) return;
    n.classList.remove('in');
    n.classList.add('out');
    setTimeout(() => n.remove(), 300);
  }

  /** Another tank or another save: nothing here matters any more. */
  clear() { this.queue = []; this.hide(); }

  destroy() {
    clearInterval(this.timer);
    document.removeEventListener('click', this.onTap, true);
    document.removeEventListener('pointerup', this.onTap, true);
    this.el.remove();
  }
}
