/**
 * Play panel tabs for the starter quests (a sticker sheet) and the photo album.
 */
import { ICONS } from './icons.js';
import { priceHtml } from './shopTabs.js';
import { drawPortrait } from './portrait.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { QUESTS, QUEST_REWARD, SHEET_REWARD, questHave, questDone } from '../sim/quests.js';
import { MOMENTS, PAGE, MOMENT_COINS } from '../sim/photos.js';

// ---------- quests ----------

export function renderQuests(el, game) {
  const st = game.state;
  const q = st.quests;
  const got = q.claimed.length;
  const intro = document.createElement('p');
  intro.className = 'play-intro';
  intro.textContent = `Little quests to try everything in the lagoon. Each one gives a sticker and ${QUEST_REWARD.coins} coins. Fill the sheet for ${SHEET_REWARD.pearls} pearls! (${got} of ${QUESTS.length} stickers)`;
  el.appendChild(intro);
  const sheet = document.createElement('div');
  sheet.className = 'sticker-sheet';
  for (const quest of QUESTS) {
    const done = questDone(st, quest), claimed = q.claimed.includes(quest.id);
    const card = document.createElement('div');
    card.className = `sticker${claimed ? ' got' : done ? ' ready' : ''}`;
    card.innerHTML = `<div class="st-face" style="--c:${quest.color}">${claimed ? ICONS[quest.icon] || ICONS.star : '?'}</div>
      <div class="st-text"><b></b><span class="st-count">${questHave(st, quest)} / ${quest.n}</span></div>
      <button class="btn btn-small ${done && !claimed ? 'btn-primary' : 'btn-ghost'}"></button>`;
    card.querySelector('b').textContent = quest.text;
    const b = card.querySelector('button');
    b.textContent = claimed ? 'Done' : done ? 'Claim' : 'To do';
    b.disabled = claimed || !done;
    b.addEventListener('click', () => { if (game.quests.claim(quest.id)) game.play.render(); });
    sheet.appendChild(card);
  }
  el.appendChild(sheet);
  const note = document.createElement('p');
  note.className = 'note';
  note.innerHTML = q.sheet ? `${ICONS.star} Sheet complete! Thanks for exploring the lagoon.` : `Full sheet bonus: ${priceHtml(SHEET_REWARD)}`;
  el.appendChild(note);
}

export const questsKey = (st) => JSON.stringify([st.quests?.have, st.quests?.claimed?.length]);

// ---------- album ----------

export function renderAlbum(el, game) {
  const st = game.state;
  const n = Object.keys(st.album).length;
  const intro = document.createElement('p');
  intro.className = 'play-intro';
  intro.textContent = `Use the Camera (bottom left) to photograph your fish. Catch them doing something special to fill the album: each new moment gives ${MOMENT_COINS} coins, and every page of ${PAGE} gives a pearl. (${n} of ${MOMENTS.length} moments)`;
  el.appendChild(intro);
  const grid = document.createElement('div');
  grid.className = 'album-grid';
  for (const m of MOMENTS) {
    const got = st.album[m.id];
    const card = document.createElement('figure');
    card.className = `photo${got ? ' got' : ''}`;
    card.innerHTML = `<canvas width="200" height="140"></canvas><figcaption><b></b><small></small></figcaption>`;
    card.querySelector('b').textContent = got ? m.name : '???';
    card.querySelector('small').textContent = got ? new Date(got.at).toLocaleDateString() : m.hint;
    const sp = got && SPECIES_BY_ID[got.sp];
    if (sp) drawPortrait(card.querySelector('canvas'), sp, { fill: 0.75 });
    grid.appendChild(card);
  }
  el.appendChild(grid);
}

export const albumKey = (st) => Object.keys(st.album || {}).length;
