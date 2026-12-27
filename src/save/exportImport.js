/**
 * Export a save as a downloadable .json file, and read/validate a file for import.
 * On iOS the share sheet ("Save to Files") is used when available, because
 * plain downloads are unreliable in home-screen web apps.
 */
import { checksum, normalize, summarize } from './schema.js';
import { migrate } from './migrate.js';

export function exportFileName(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `fishy-lagoon-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

/** Returns 'shared' | 'downloaded' | 'cancelled'. */
export async function exportSave(data) {
  const json = JSON.stringify(data, null, 1);
  const name = exportFileName();

  // Android app: the native side shows a "Save as" picker and writes the file.
  if (typeof window.FishyApp !== 'undefined' && window.FishyApp.saveFile) {
    return new Promise((resolve) => {
      window.__fishySaved = (ok) => { delete window.__fishySaved; resolve(ok ? 'downloaded' : 'cancelled'); };
      window.FishyApp.saveFile(name, json);
    });
  }
  const blob = new Blob([json], { type: 'application/json' });

  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && navigator.canShare) {
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Fishy Lagoon save' });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
      // fall through to a normal download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloaded';
}

/** Open the system file picker; resolves with the file's text, or null if cancelled. */
export function pickSaveFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.style.display = 'none';
    document.body.appendChild(input);
    let settled = false;
    input.addEventListener('change', async () => {
      settled = true;
      const file = input.files && input.files[0];
      input.remove();
      if (!file) { resolve(null); return; }
      if (file.size > 5 * 1024 * 1024) { resolve({ error: 'That file is too large to be a Fishy Lagoon save.' }); return; }
      try { resolve({ text: await file.text(), name: file.name }); }
      catch { resolve({ error: 'The file could not be read.' }); }
    });
    // if the picker is dismissed, some browsers never fire change; clean up on next focus
    window.addEventListener('focus', () => setTimeout(() => { if (!settled) { input.remove(); resolve(null); } }, 1500), { once: true });
    input.click();
  });
}

/**
 * Validate an imported file's text.
 * Returns { ok: true, data, state, summary, warnings } or { ok: false, error }.
 */
export function parseImport(text) {
  let raw;
  try { raw = JSON.parse(text); }
  catch { return { ok: false, error: 'This file is not a valid save: it could not be read as JSON.' }; }
  try {
    const warnings = [];
    if (raw && raw.checksum && raw.checksum !== checksum(raw)) {
      warnings.push('This file looks edited or slightly damaged. It can still be loaded, but check the details below.');
    }
    const migrated = migrate(raw);
    const { state, warnings: w2 } = normalize(migrated);
    return { ok: true, data: migrated, state, summary: summarize(state), warnings: [...warnings, ...w2] };
  } catch (e) {
    return { ok: false, error: e.message || 'This file is not a Fishy Lagoon save.' };
  }
}
