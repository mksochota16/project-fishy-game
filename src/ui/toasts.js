/**
 * Friendly, unobtrusive notifications at the top of the screen.
 * At most 3 visible; repeated identical messages are merged.
 */
import { ICONS } from './icons.js';

const MAX = 3;

export class Toasts {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'toasts';
    this.el.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.el);
  }

  show(text, { icon = 'star', tone = 'info', ms = 3600 } = {}) {
    for (const n of this.el.children) {
      if (n.dataset.text === text) return; // already showing
    }
    while (this.el.children.length >= MAX) this.el.firstChild.remove();
    const n = document.createElement('div');
    n.className = `toast toast-${tone}`;
    n.dataset.text = text;
    n.innerHTML = `<span class="toast-icon">${ICONS[icon] || ''}</span><span class="toast-text"></span>`;
    n.querySelector('.toast-text').textContent = text;
    n.addEventListener('click', () => this.dismiss(n));
    this.el.appendChild(n);
    requestAnimationFrame(() => n.classList.add('in'));
    setTimeout(() => this.dismiss(n), ms);
  }

  dismiss(n) {
    if (!n.isConnected) return;
    n.classList.remove('in');
    n.classList.add('out');
    setTimeout(() => n.remove(), 300);
  }
}
