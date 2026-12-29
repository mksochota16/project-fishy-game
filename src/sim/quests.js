/**
 * Starter quests: a one-time sticker sheet that walks new players through
 * every activity (feeding, toys, photos, races, fishing, trips…). Each quest
 * gives a sticker and a small reward; the full sheet gives pearls.
 * Things players already did count when the save loads.
 */
export const QUESTS = [
  { id: 'feed', text: 'Feed your fish 5 times', n: 5, on: 'fish:ate', retro: (st) => st.stats.fed, icon: 'food', color: '#ffb86b' },
  { id: 'pet', text: 'Pet a fish 3 times', n: 3, on: 'fish:petted', retro: (st) => st.stats.petted, icon: 'heart', color: '#ff9ab3' },
  { id: 'collect', text: 'Collect 10 treasures', n: 10, on: 'treasure:collected', retro: (st) => st.stats.collected, icon: 'coin', color: '#ffd96b' },
  { id: 'toy', text: 'Drop a toy into the tank', n: 1, on: 'toy:dropped', retro: (st) => st.stats.toys, icon: 'smile', color: '#ff8fa8' },
  { id: 'leap', text: 'Make fish leap for food 3 times (hold the food still above a fish)', n: 3, on: 'fish:leap', retro: (st) => st.stats.leaps, icon: 'food', color: '#7fd6ff' },
  { id: 'snap', text: 'Snap a moment for the photo album', n: 1, on: 'photo:moment', retro: (st) => Object.keys(st.album || {}).length, icon: 'star', color: '#b9e88a' },
  { id: 'bubbles', text: 'Play Bubble pop', n: 1, on: 'minigame:finished', amount: (id) => (id === 'bubbles' ? 1 : 0), retro: (st) => st.games?.bubbles?.plays || 0, icon: 'play', color: '#a8e6ff' },
  { id: 'race', text: 'Win a race in Reef Grand Prix', n: 1, on: 'race:finished', amount: (place) => (place === 1 ? 1 : 0), retro: (st) => st.stats.raceWins, icon: 'star', color: '#ffe680' },
  { id: 'reef', text: 'Score 30 in Reef Rescue', n: 1, on: 'minigame:finished', amount: (id, r) => (id === 'reef' && r?.score >= 30 ? 1 : 0), retro: (st) => ((st.games?.reef?.best || 0) >= 30 ? 1 : 0), icon: 'star', color: '#ffc6e0' },
  { id: 'fishing', text: 'Catch something at the Fishing pond', n: 1, on: 'fishing:caught', retro: (st) => st.games?.fishing?.plays || 0, icon: 'heart', color: '#7fe0c8' },
  { id: 'wreck', text: 'Visit the Shipwreck', n: 1, on: 'trip:done', amount: (id) => (id === 'wreck' ? 1 : 0), retro: (st) => st.games?.wreck?.plays || 0, icon: 'chest', color: '#d8b48a' },
  { id: 'rename', text: 'Give one of your fish a new name', n: 1, on: 'fish:renamed', retro: () => 0, icon: 'heart', color: '#c8b0ff' },
];
export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
export const QUEST_REWARD = { coins: 26, xp: 10 };
export const SHEET_REWARD = { pearls: 5 };

export const questHave = (st, q) => Math.min(q.n, st.quests?.have?.[q.id] || 0);
export const questDone = (st, q) => questHave(st, q) >= q.n;

export class QuestSystem {
  constructor(game) {
    this.game = game;
    game.quests = this;
    for (const on of new Set(QUESTS.map((q) => q.on))) game.events.on(on, (...args) => this.progress(on, args));
    game.events.on('state:loaded', () => { this.catchUp(); this.syncBadge(); });
  }

  get state() { return this.game.state; }

  /** Count what the player already did before quests existed (or while away). */
  catchUp() {
    const st = this.state;
    if (!st) return;
    st.quests ||= { done: [], claimed: [], have: {}, sheet: false };
    for (const q of QUESTS) {
      const before = st.quests.have[q.id] || 0;
      st.quests.have[q.id] = Math.min(q.n, Math.max(before, Math.floor(q.retro(st) || 0)));
    }
  }

  progress(on, args) {
    const st = this.state;
    if (!st?.quests) return;
    let changed = false;
    for (const q of QUESTS) {
      if (q.on !== on || questDone(st, q)) continue;
      const add = q.amount ? q.amount(...args) : 1;
      if (!add) continue;
      st.quests.have[q.id] = Math.min(q.n, (st.quests.have[q.id] || 0) + add);
      changed = true;
      if (questDone(st, q)) {
        this.game.toasts.show(`Quest done: ${q.text}. Claim your sticker in Play → Quests.`, { icon: 'star', tone: 'good', topic: 'quest', ref: q.id });
      }
    }
    if (changed) this.syncBadge();
  }

  claimable() {
    const st = this.state;
    return !!st?.quests && QUESTS.some((q) => questDone(st, q) && !st.quests.claimed.includes(q.id));
  }

  allClaimed() { return QUESTS.every((q) => this.state.quests.claimed.includes(q.id)); }

  claim(id) {
    const st = this.state, q = QUEST_BY_ID[id];
    if (!q || !questDone(st, q) || st.quests.claimed.includes(id)) return false;
    st.quests.claimed.push(id);
    st.player.coins += QUEST_REWARD.coins;
    st.stats.earned += QUEST_REWARD.coins;
    this.game.xp(QUEST_REWARD.xp);
    if (!st.quests.sheet && this.allClaimed()) {
      st.quests.sheet = true;
      st.player.pearls += SHEET_REWARD.pearls;
      this.game.toasts.show(`Sticker sheet complete! +${SHEET_REWARD.pearls} pearls`, { icon: 'pearl', tone: 'good' });
    }
    this.game.events.emit('quest:claimed', id);
    this.game.events.emit('save:request');
    this.syncBadge();
    return true;
  }

  syncBadge() {
    const on = this.claimable();
    this.game.play?.setTabBadge('quests', on);
    this.game.hud.setBadge('play', on || !!this.game.daily?.claimable() || !!this.game.orders?.on);
  }
}
