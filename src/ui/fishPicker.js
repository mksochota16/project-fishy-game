/**
 * Fish picker for one-fish minigames: shows how to play, then a card per
 * fish with its portrait, stats and best score in this game. Tapping a
 * card starts the game with that fish. Resolves to the fish, or null.
 */
import { drawPortrait } from './portrait.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { fishStats, statBarsHtml, boostOf } from '../data/stats.js';
import { ICONS } from './icons.js';

export function pickFish(game, Cls, { tiredNote = false } = {}) {
  return new Promise((resolve) => {
    const st = game.state;
    const buddy = game.buddy?.id();
    const fish = [...st.fish].sort((a, b) =>
      ((b.growth >= 1) - (a.growth >= 1)) || ((b.id === buddy) - (a.id === buddy)) || ((b.bests?.[Cls.id] || 0) - (a.bests?.[Cls.id] || 0)) || (b.friendship - a.friendship));
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `<div class="dialog picker-dialog" role="dialog" aria-modal="true">
      <h2></h2>
      <p class="picker-how"></p>
      ${tiredNote ? '<p class="note">You played this a moment ago, so rewards are halved for a few minutes.</p>' : ''}
      <p class="picker-ask">Who's playing?${Cls.statHint ? ` <small></small>` : ''}</p>
      <div class="picker-grid"></div>
      <div class="dialog-actions"><button class="btn btn-ghost picker-cancel">Not now</button></div></div>`;
    overlay.querySelector('h2').textContent = Cls.title;
    overlay.querySelector('.picker-how').textContent = game.minigames.howTo(Cls);
    if (Cls.statHint) overlay.querySelector('.picker-ask small').textContent = Cls.statHint;
    const grid = overlay.querySelector('.picker-grid');
    const done = (f) => { overlay.remove(); resolve(f); };
    for (const f of fish) {
      const sp = SPECIES_BY_ID[f.speciesId];
      const card = document.createElement('button');
      card.className = 'picker-card';
      const best = f.bests?.[Cls.id] || 0;
      card.innerHTML = `<canvas width="120" height="80"></canvas>
        <b class="pc-name"></b>
        <small class="pc-sub"></small>
        ${statBarsHtml(fishStats(f), { compact: true, boosted: boostOf(f)?.stat })}`;
      card.querySelector('.pc-name').textContent = f.name;
      const sub = [f.growth < 1 ? 'Young' : sp.name];
      if (f.id === buddy) sub.unshift('Best buddy');
      if (best) sub.push(`Best ${Cls.formatScore ? Cls.formatScore(best) : best}`);
      card.querySelector('.pc-sub').textContent = sub.join(' · ');
      if (f.id === buddy) card.classList.add('buddy');
      drawPortrait(card.querySelector('canvas'), sp, { morph: f.morph || 0, shiny: f.shiny, fish: f });
      card.addEventListener('click', () => done(f));
      grid.appendChild(card);
    }
    overlay.querySelector('.picker-cancel').addEventListener('click', () => done(null));
    overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) done(null); });
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('in'));
    overlay.querySelector('.picker-card')?.focus();
  });
}

export { ICONS };
