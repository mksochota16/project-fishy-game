/**
 * Messages. Each has a kind, which decides where it shows:
 *   news   (default) only in the list behind the bell
 *   danger a fish could be lost: pops up, and stays in the list
 *   answer pops up shortly: a tap didn't work, or asked for information
 *   quiet  nowhere, because the player sees it happen
 * Pop-ups come one at a time; during games only danger shows.
 */
import { ICONS } from './icons.js';
import { newsText } from '../sim/news.js';

const MIN_MS = 1800;         // everybody gets at least this long when others wait
const DANGER_MS = 6000;
const ANSWER_MS = 3000;

export class Toasts {
  /** `busy()`: a game is running or its results are on screen. `news(text, opts)` adds to the list and returns the line. */
  constructor({ busy = () => false, news = () => null } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'toasts';
    this.el.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.el);
    this.busy = busy;
    this.news = news;
    this.t = 0;
    this.queue = [];         // dangers waiting, then at most one answer
    this.current = null;     // { text, …, node, since }
    let last = performance.now();
    this.timer = setInterval(() => { const n = performance.now(); this.tick(n - last); last = n; }, 100);
  }

  show(text, { kind = 'news', icon = 'star', tone = 'info', ms, ...where } = {}) {
    if (kind === 'quiet') return;
    if (kind === 'answer') { this.answer({ text, icon, tone, ms: ms || ANSWER_MS }); return; }
    const danger = kind === 'danger', line = this.news(text, { icon, tone, danger, ...where });
    if (!danger) return;
    const m = { text: line ? newsText(line) : text, icon, tone, ms: ms || DANGER_MS, danger, line: line?.id };
    // the same trouble is already on screen or waiting: only its words change
    const same = [this.current, ...this.queue].find((x) => x && (x.text === m.text || (m.line && x.line === m.line)));
    if (same) {
      same.text = m.text;
      if (same.node) same.node.querySelector('.toast-text').textContent = m.text;
      return;
    }
    const i = this.queue.findIndex((x) => !x.danger);
    this.queue.splice(i < 0 ? this.queue.length : i, 0, m);
    this.tick(0);
  }

  /** The newest answer replaces the one before; danger stays until it was read. */
  answer(m) {
    if (this.busy()) return;
    this.queue = this.queue.filter((x) => x.danger);
    if (this.current && !this.current.danger) this.hide();
    this.queue.push(m);
    this.tick(0);
  }

  /** Move time on by `ms`: put away what was read, show what is next. */
  tick(ms) {
    this.t += ms;
    const c = this.current;
    if (c) {
      if (this.t - c.since < (this.queue.length ? Math.max(MIN_MS, c.ms / 2) : c.ms)) return;
      this.hide();
    }
    if (this.queue.length) this.put(this.queue.shift());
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

  /** Another tank or another save: nothing on screen matters any more. */
  clear() { this.queue = []; this.hide(); }

  destroy() { clearInterval(this.timer); this.el.remove(); }
}
