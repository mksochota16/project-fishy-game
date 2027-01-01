/**
 * Contextual tips: a one-time friendly toast the first time a feature
 * comes up. Never forced, never repeated, never during the tutorial.
 */
import { STAT_FOOD_BY_ID } from '../data/upgrades.js';

const TIPS = {
  play: 'Games cheer your fish up and build friendship. Daily tasks and contests live here too.',
  fishdex: 'Every fish you meet goes in the Fishdex. Tap a card to see how to get it. Rare fish recipes reveal step by step.',
  fish: 'All your fish in every tank. Sort them, see who needs help, or move and sell several at once.',
  helpers: 'Helpers work in the tank you buy them for: snails clean the glass (you can have three), the crab collects treasures, the octopus plays matchmaker.',
  contests: 'Pick a grown-up fish to enter. Happy, friendly fish do best, and shiny or rare ones shine at the Beauty show.',
  night: "It's night in your lagoon! Most fish doze off near the sand. Night fish glow. You can turn this off in Settings.",
  algae: 'Algae is growing on the glass. Take the sponge from your Bag and rub it off, or get a snail helper to keep fish happy and healthy.',
  sick: 'A fish is feeling ill. Tap it and press Treat. Medicine is in Shop > Food & care.',
  egg: 'Eggs glimmer when a rare fish might be inside. Eggs hatch while you play.',
  unhappy: 'A fish is feeling down. Feed it, play a game, and check that the tank is clean and not too crowded.',
  visitor: 'Visitors drop by now and then. Tap them; they leave on their own if you are busy.',
  stats: 'Every fish has speed, agility and stamina. They change how it does in action games, so try different fish! Tap a fish to see its stats.',
  rot: 'Food that nobody eats rots on the sand and makes algae grow. Feed a little at a time.',
  boost: 'Special foods lift one stat for 10 minutes. Tap a fish, then Boost. Let it breed in that time, and its babies are born better.',
  krill: 'Love krill can go to a fish you choose, even a full one. Tap a grown fish, then Boost. Give it to both parents before they breed.',
  record: 'New record! Beating a game\'s record wins a pearl, once a day for each game.',
};

export class Tips {
  constructor(game) {
    this.game = game;
    game.tips = this;
    const ev = game.events;
    ev.on('panel:opened', (p) => {
      if (p === game.play) this.show('play');
      else if (p === game.manager) this.show('fish');
      else if (p === game.fishdex) this.show('fishdex');
    });
    ev.on('shop:tab', (id) => { if (id === 'helpers') this.show('helpers'); });
    ev.on('food:bought', (id) => { if (STAT_FOOD_BY_ID[id]) this.show('boost'); else if (id === 'krill') this.show('krill'); });
    ev.on('fish:ill', () => this.show('sick', 2500));
    ev.on('fish:bred', () => this.show('egg', 4000));
    ev.on('fish:unhappy', () => this.show('unhappy', 1500));
    ev.on('visitor:arrived', () => this.show('visitor', 5000));
    ev.on('minigame:finished', (id) => { if (game.minigames.games.get(id)?.solo) this.show('stats', 2500); });
    ev.on('minigame:record', () => this.show('record', 2500));
    ev.on('food:rotted', () => { if ((game.state.flags.rotted || 0) >= 5) this.show('rot', 300); });
    this.checkT = 5;
    game.systems.push(this);
  }

  seen(id) { return !!this.game.state?.flags?.tips?.[id]; }

  show(id, delay = 600) {
    const st = this.game.state;
    if (!st || this.seen(id) || this.game.tutorial?.active) return;
    // never during a game: try again a little later
    if (this.game.minigames?.running) { setTimeout(() => this.show(id, 0), 4000); return; }
    st.flags.tips ||= {};
    st.flags.tips[id] = 1;
    setTimeout(() => this.game.toasts.show(TIPS[id], { icon: 'star' }), delay);
    this.game.events.emit('save:request');
  }

  update(dt) {
    this.checkT -= dt;
    if (this.checkT > 0) return;
    this.checkT = 5;
    const st = this.game.state;
    if (this.game.play?.isOpen && this.game.play.tab === 'contests') this.show('contests', 300);
    if (this.game.daynight?.isNight) this.show('night', 1500);
    if (st.cleanliness < 55) this.show('algae', 500);
  }
}
