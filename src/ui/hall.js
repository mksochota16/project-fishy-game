/**
 * The "Hall of fame" tab of the Goals panel: a gold statue for every species
 * you have had a perfect fish of, with the prizes.
 */
import { SPECIES_BY_ID, SECRET_SPECIES } from '../data/species.js';
import { DEX_ORDER } from '../sim/dex.js';
import { hallOf, hallCount, checkHall, statueReady, bigReady, bigPrize, claimStatue, claimBig, HALL_PRIZE, HALL_STEP, HALL_TOTAL, HALL_BIG } from '../sim/hall.js';
import { drawPortrait } from './portrait.js';
import { priceHtml } from './shopTabs.js';
import { ICONS } from './icons.js';

const GOLD = [[92, 54, 6], [190, 124, 20], [246, 194, 62], [255, 244, 190]];
const goldAt = (v) => { const p = Math.min(2.999, Math.max(0, v * 3)), i = Math.floor(p), k = p - i; return GOLD[i].map((c, j) => c + (GOLD[i + 1][j] - c) * k); };
const RAMP = Array.from({ length: 256 }, (_, i) => goldAt(0.22 + 0.78 * (i / 255)));

/** The fish in gold on a stone base. */
export function drawStatue(canvas, sp, sex) {
  const w = canvas.width, h = canvas.height, baseH = Math.round(h * 0.2), fish = document.createElement('canvas');
  fish.width = w; fish.height = h - baseH;
  drawPortrait(fish, sp, { sex: sp.secret ? null : sex, fill: 0.86 });
  const fg = fish.getContext('2d'), px = fg.getImageData(0, 0, w, h - baseH), d = px.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const c = RAMP[Math.round(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11)]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
  fg.putImageData(px, 0, 0);
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, w, h);
  base(g, w, h, baseH, '#9fb4c2', '#c6d5de');
  g.drawImage(fish, 0, 2);
}
function base(g, w, h, baseH, side, top) {
  g.fillStyle = side; g.fillRect(w * 0.27, h - baseH * 0.62, w * 0.46, baseH * 0.62);
  g.fillStyle = top; g.fillRect(w * 0.22, h - baseH * 0.85, w * 0.56, baseH * 0.32);
}
function drawEmpty(canvas, sp) {
  const w = canvas.width, h = canvas.height, baseH = Math.round(h * 0.2), fish = document.createElement('canvas');
  fish.width = w; fish.height = h - baseH;
  drawPortrait(fish, sp, { silhouette: true, fill: 0.8 });
  const g = canvas.getContext('2d');
  base(g, w, h, baseH, '#d3dfe5', '#e2ebef');
  g.globalAlpha = 0.55; g.drawImage(fish, 0, 2); g.globalAlpha = 1;
}

const day = (at) => (at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const words = (p) => `${p.coins.toLocaleString('en')} coins and ${p.pearls} pearls${p.foods ? `, and ${Object.values(p.foods)[0]} portions of each special food and love krill` : ''}`;

export const hallKey = (st) => JSON.stringify([st.hall, st.discovered.length]);

export function renderHall(el, game, changed) {
  const st = game.state;
  checkHall(st);
  const H = hallOf(st), n = hallCount(st), i = H.big + 1; // the next big prize
  const claim = (prize, what) => {
    if (!prize) return;
    game.toasts.show(`${what}: you got ${words(prize)}!`, { icon: 'trophy', tone: 'good', kind: 'quiet' });
    game.events.emit('hall:claimed', prize);
    game.events.emit('save:request');
    changed();
  };

  const bar = document.createElement('div');
  bar.className = 'dex-progress';
  bar.innerHTML = `<div class="dex-count"><b>${n}</b> of ${HALL_TOTAL} species</div>
    <div class="dex-meter"><i style="width:${(n / HALL_TOTAL) * 100}%"></i></div>
    <p class="hall-note"></p><div class="dex-rewards"></div>`;
  bar.querySelector('.hall-note').textContent = `Breed a perfect (100%) fish to put up its statue.${i <= HALL_BIG && n < i * HALL_STEP ? ` ${i * HALL_STEP - n} more until the next big prize:` : ''}`;
  if (i <= HALL_BIG) {
    const ready = bigReady(st, i), b = document.createElement('button'), prize = bigPrize(i);
    b.className = `dex-reward${ready ? ' ready' : ''}`;
    b.disabled = !ready;
    b.innerHTML = `<span class="dr-pct">${i * HALL_STEP} species</span>${priceHtml(prize)}<span>+ foods</span>`;
    b.setAttribute('aria-label', `Prize for ${i * HALL_STEP} species: ${words(prize)}${ready ? ' (ready to claim)' : ''}`);
    b.addEventListener('click', () => claim(claimBig(st, i), `${i * HALL_STEP} perfect species`));
    bar.querySelector('.dex-rewards').appendChild(b);
  }
  el.appendChild(bar);

  const list = [...SECRET_SPECIES.filter((sp) => H.s[sp.id]), ...DEX_ORDER], rank = (sp) => (statueReady(st, sp.id) ? 0 : H.s[sp.id] ? 1 : 2);
  const grid = document.createElement('div');
  grid.className = 'dex-grid hall-grid';
  for (const sp of list.sort((a, b) => rank(a) - rank(b))) {
    const r = H.s[sp.id], ready = statueReady(st, sp.id), card = document.createElement('button');
    const known = !sp.breedingOnly || st.discovered.includes(sp.id) || (st.seen || []).includes(sp.id);
    card.className = `dex-card hall-card${r ? ' hall-gold' : ' dex-unknown'}${ready ? ' hall-ready' : ''}`;
    card.innerHTML = '<canvas width="150" height="110"></canvas><span class="dc-name"></span><span class="dc-meta"></span>';
    card.querySelector('.dc-name').textContent = known ? sp.name : '???';
    const meta = card.querySelector('.dc-meta');
    if (ready) meta.innerHTML = `<span class="hall-claim">Claim ${priceHtml(HALL_PRIZE[sp.rarity])}</span>`;
    else if (r) meta.textContent = [r.n, day(r.at)].filter(Boolean).join(' · ');
    else meta.innerHTML = `${ICONS.trophy} ${priceHtml(HALL_PRIZE[sp.rarity])}`;
    const cv = card.querySelector('canvas');
    if (r) drawStatue(cv, sp, r.x); else drawEmpty(cv, sp);
    card.addEventListener('click', () => (ready ? claim(claimStatue(st, sp.id), SPECIES_BY_ID[sp.id].name) : game.fishdex.open(sp.id)));
    grid.appendChild(card);
  }
  el.appendChild(grid);
}
