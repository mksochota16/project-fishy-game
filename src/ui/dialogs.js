/**
 * Modal dialogs. Every irreversible action goes through `confirm()`, so a single
 * stray tap can never sell a fish, overwrite a save, or start over.
 */

/**
 * @param {object} o
 * @param {string} o.title
 * @param {string|Node} [o.body]
 * @param {string} [o.confirm]  label of the confirming button
 * @param {string|null} [o.cancel] label of the cancel button (null = no cancel)
 * @param {'primary'|'danger'} [o.tone]
 * @returns {Promise<boolean>}
 */
export function confirmDialog({ title, body = '', confirm = 'OK', cancel = 'Cancel', tone = 'primary' }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">
      <h2></h2><div class="dialog-body"></div>
      <div class="dialog-actions"></div></div>`;
    overlay.querySelector('h2').textContent = title;
    const bodyEl = overlay.querySelector('.dialog-body');
    if (typeof body === 'string') bodyEl.textContent = body; else bodyEl.appendChild(body);
    const actions = overlay.querySelector('.dialog-actions');

    const close = (v) => {
      overlay.classList.remove('in');
      setTimeout(() => overlay.remove(), 200);
      document.removeEventListener('keydown', onKey);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape' && cancel) close(false); };

    if (cancel) {
      const c = document.createElement('button');
      c.className = 'btn btn-ghost';
      c.textContent = cancel;
      c.addEventListener('click', () => close(false));
      actions.appendChild(c);
    }
    const ok = document.createElement('button');
    ok.className = `btn btn-${tone}`;
    ok.textContent = confirm;
    ok.addEventListener('click', () => close(true));
    actions.appendChild(ok);

    overlay.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target === overlay && cancel) close(false);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('in'), 20);
    ok.focus({ preventScroll: true });
  });
}

export const alertDialog = (title, body, confirm = 'OK') => confirmDialog({ title, body, confirm, cancel: null });

/** Build a small definition list node for previews. */
export function detailsList(rows, notes = []) {
  const wrap = document.createElement('div');
  const dl = document.createElement('dl');
  dl.className = 'details';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    dl.append(dt, dd);
  }
  wrap.appendChild(dl);
  for (const n of notes) {
    const p = document.createElement('p');
    p.className = n.tone === 'warn' ? 'note note-warn' : 'note';
    p.textContent = n.text;
    wrap.appendChild(p);
  }
  return wrap;
}

/**
 * A dialog with several buttons. Resolves with the chosen button's `value`,
 * or `dismiss` when closed with Escape or a tap outside.
 * @param {{title: string, body?: string|Node, choices: {label: string, value: any, tone?: string}[], dismiss?: any}} o
 */
export function choiceDialog({ title, body = '', choices, dismiss = null }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">
      <h2></h2><div class="dialog-body"></div><div class="dialog-actions"></div></div>`;
    overlay.querySelector('h2').textContent = title;
    const bodyEl = overlay.querySelector('.dialog-body');
    if (typeof body === 'string') bodyEl.textContent = body; else bodyEl.appendChild(body);
    const close = (v) => {
      overlay.classList.remove('in');
      setTimeout(() => overlay.remove(), 200);
      document.removeEventListener('keydown', onKey);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(dismiss); };
    let last = null;
    for (const c of choices) {
      const b = document.createElement('button');
      b.className = `btn btn-${c.tone || 'ghost'}`;
      b.textContent = c.label;
      b.addEventListener('click', () => close(c.value));
      overlay.querySelector('.dialog-actions').appendChild(b);
      last = b;
    }
    overlay.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target === overlay) close(dismiss);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('in'), 20);
    last?.focus({ preventScroll: true });
  });
}
