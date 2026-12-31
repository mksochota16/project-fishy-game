/**
 * Welcome-back summary after a longer break: how long you were away, what
 * piled up (treasures, rested fish) and a reminder that the fish waited.
 */
import { confirmDialog } from './dialogs.js';
import { ICONS } from './icons.js';
import { formatDuration } from '../sim/fish.js';
import { awayLines } from '../sim/helpersAway.js';
import { allFish } from '../sim/tanks.js';

export const WELCOME_MIN_MS = 10 * 60 * 1000; // shorter breaks just get a toast

/** "3 young fish grew while you were away. 1 is now a juvenile." */
export function grewText({ grew, juveniles }) {
  return `${grew} young fish grew while you were away.${juveniles ? ` ${juveniles} ${juveniles === 1 ? 'is now a juvenile' : 'are now juveniles'}.` : ''}`;
}

export class WelcomeBack {
  constructor(game) {
    this.game = game;
    // listen last-in-line: other systems fill the summary first, the dialog opens a moment later
    game.events.on('time:away', (s) => {
      if (s.ms < WELCOME_MIN_MS || !game.state) return;
      s.summarized = true;
      setTimeout(() => this.show(s), 700);
    });
  }

  async show(s) {
    const g = this.game, st = g.state;
    const ul = document.createElement('ul');
    ul.className = 'wb-list';
    const add = (icon, text) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="wb-icon">${ICONS[icon]}</span><span></span>`;
      li.lastChild.textContent = text;
      ul.appendChild(li);
    };
    const waiting = st.treasures.length;
    if (s.treasures > 0) add('chest', `Your fish left ${s.treasures} new treasure${s.treasures === 1 ? '' : 's'} on the sand.`);
    else if (waiting) add('chest', `${waiting} treasure${waiting === 1 ? ' is' : 's are'} still waiting on the sand.`);
    for (const l of s.helped ? awayLines(s.helped) : []) add(l.icon, l.text);
    if (s.grew > 0) add('sprout', grewText(s));
    if (s.rested > 0) add('heart', `${s.rested} fish ${s.rested === 1 ? 'is' : 'are'} rested and ready to breed again.`);
    const fish = allFish(st).length;
    add('sprout', fish
      ? `Your ${fish === 1 ? 'fish' : `${fish} fish`} waited patiently: nobody got hungrier while you were away.`
      : 'Your tank is waiting for some new fish.');
    if (st.eggs.length) add('sprout', `${st.eggs.length} egg${st.eggs.length === 1 ? '' : 's'} will keep developing now that you are back.`);

    const body = document.createElement('div');
    const p = document.createElement('p');
    p.className = 'wb-away';
    p.textContent = `You were away for ${formatDuration(s.ms / 1000)}.`;
    body.append(p, ul);
    const landedSoon = waiting > 0;
    const ok = await confirmDialog({
      title: 'Welcome back!',
      body,
      confirm: landedSoon ? 'Collect treasures' : 'Back to the lagoon',
      cancel: landedSoon ? 'Later' : null,
    });
    if (ok && landedSoon) {
      // treasures need a moment to settle on the sand before they can be collected
      for (const t of st.treasures) { t.landed = true; t.y = t.restY; }
      g.collectAll();
    }
  }
}
