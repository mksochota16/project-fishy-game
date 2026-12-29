/**
 * The news list behind the bell: things that happened by themselves. Similar
 * news shares one line, and news about something solved disappears.
 *
 * state.news, newest first: { id, topic, icon, tone, at, read, danger, tank, go, parts: [{ text, ref }] }
 * `ref` is the id of the fish (when the topic is about fish), quest or task a part is about.
 */
import { allFish, activeIndex, tankOfFish, tankFull } from './tanks.js';
import { HUNGRY_AT } from './fish.js';
import { wrongHome } from './company.js';
import { taskDone } from './daily.js';
import { QUEST_BY_ID, questDone } from './quests.js';
import { readyCount } from '../data/achievements.js';

export const MAX_NEWS = 40;
export const NEWS_AGE = 3 * 24 * 3600e3;
const MAX_PARTS = 60;
const MIN = 60e3;

/**
 * fish:   parts are about fish; tapping goes to the fish, or to My fish for several
 * many:   the line for n parts
 * keep:   does this part still matter? (state, ref, message)
 * open:   does the whole message still matter? (state, game, message)
 * single: only the latest one counts
 * life:   ms until it is old news
 * go:     where a tap leads
 */
export const TOPICS = {
  hungry: { fish: true, many: (n) => `${n} fish are getting hungry`, keep: (st, f) => f.hunger >= HUNGRY_AT },
  starving: { fish: true, many: (n) => `${n} fish are starving! Please feed them soon.`, keep: (st, f) => f.hunger >= HUNGRY_AT },
  home: { fish: true, many: (n) => `${n} fish need a better tank. Tap to see which.`, keep: (st, f, m) => (st.fish.includes(f) ? !!wrongHome(f, st) : st.tanks?.[tankOfFish(st, f)]?.id === m.tank) },
  ill: { fish: true, many: (n) => `${n} fish look unwell. Tap to see which.`, keep: (st, f) => !!f.illness },
  sad: { fish: true, many: (n) => `${n} fish are feeling down. Feed, play, clean or decorate to cheer them up.`, life: 30 * MIN },
  grown: { fish: true, many: (n) => `${n} fish have grown` },
  baby: { fish: true, many: (n) => `${n} babies hatched!` },
  special: { fish: true, many: (n) => `${n} babies have something special` },
  friend: { fish: true, many: (n) => `${n} fish are closer friends now` },
  eggs: { many: (n) => `${n} pairs laid eggs!` },
  love: { single: true, life: 30 * MIN },
  rested: { single: true, life: 60 * MIN, go: 'fish' },
  eggFull: { single: true, open: (st, g, m) => { const i = tankIndex(st, m.tank); return i >= 0 && tankFull(st, i); }, go: 'shop:tank' },
  eggSoon: { single: true, life: 3 * MIN },
  visitor: { single: true, open: (st, g) => !!g.visitors?.active },
  daily: { many: (n) => `${n} daily tasks done. Claim them in Play.`, keep: (st, kind) => !!st.daily?.tasks.some((t) => t.kind === kind && taskDone(t) && !t.claimed), go: 'play:daily' },
  dailyNew: { single: true, life: 12 * 60 * MIN, go: 'play:daily' },
  quest: { many: (n) => `${n} quests done. Claim your stickers in Play → Quests.`, keep: (st, id) => !!QUEST_BY_ID[id] && questDone(st, QUEST_BY_ID[id]) && !st.quests.claimed.includes(id), go: 'play:quests' },
  goal: { single: true, open: (st) => readyCount(st) > 0, go: 'goals' },
  letter: { single: true, open: (st, g) => !g.orders || g.orders.unread().length > 0, go: 'play:orders' },
  dream: { single: true, go: 'play:orders' },
  algae: { single: true, open: (st, g, m) => tankIndex(st, m.tank) !== activeIndex(st) || st.cleanliness < 75, go: 'bag' },
  species: { many: (n) => `${n} new species discovered!`, go: 'fishdex' },
  shop: { many: (n) => `New things in the shop from ${n} levels`, go: 'shop:fish' },
};

/** Places a message can lead to, besides a fish. */
export const PLACES = ['shop:fish', 'shop:decor', 'shop:food', 'shop:tank', 'shop:helpers', 'play:games', 'play:quests', 'play:daily', 'play:orders', 'play:album', 'goals', 'fishdex', 'fish', 'bag', 'decorate'];

const tankIndex = (st, id) => (st.tanks || []).findIndex((t) => t.id === id);
const topicOf = (m) => TOPICS[m.topic] || {};
export const isAboutFish = (m) => !!(topicOf(m).fish || m.fishy);

export function newsText(m) {
  const n = m.parts.length;
  return n > 1 && topicOf(m).many ? topicOf(m).many(n) : m.parts.at(-1).text;
}

/** Add a message, or put it on the line that already says the same. Returns the line. */
export function addNews(st, text, { icon = 'star', tone = 'info', topic = null, fish = null, ref = fish?.id ?? null, go = null, danger = false } = {}, now = Date.now()) {
  const list = (st.news ||= []), T = TOPICS[topic] || {};
  const lasting = T.keep || T.open || T.single; // about how things are, not about what happened
  let m = topic ? list.find((x) => x.topic === topic && (lasting || !x.read)) : list.find((x) => !x.read && !x.topic && x.parts[0].text === text);
  if (m) list.splice(list.indexOf(m), 1);
  else m = { id: (st.newsId = (st.newsId || 0) + 1), topic, parts: [], danger: false };
  if (T.single || !topic) m.parts = [];
  if (ref !== null) m.parts = m.parts.filter((p) => p.ref !== ref);
  m.parts = [...m.parts, { text, ref }].slice(-MAX_PARTS);
  Object.assign(m, { icon, tone, at: now, read: false, danger: m.danger || danger, tank: st.tanks?.[activeIndex(st)]?.id || null, go: go || T.go || null, fishy: !!fish });
  list.unshift(m);
  list.length = Math.min(list.length, MAX_NEWS);
  return m;
}

/** Drop what is solved or old. True when something changed. */
export function sweepNews(st, game = {}, now = Date.now()) {
  if (!st.news?.length) return false;
  const fish = new Map(allFish(st).map((f) => [f.id, f]));
  let changed = false;
  st.news = st.news.filter((m) => {
    const T = topicOf(m);
    if (T.keep) {
      const left = m.parts.filter((p) => { const x = T.fish ? fish.get(p.ref) : p.ref; return x !== undefined && x !== null && T.keep(st, x, m); });
      if (left.length !== m.parts.length) { m.parts = left; changed = true; }
    }
    const ok = m.parts.length && now - m.at < Math.min(T.life || NEWS_AGE, NEWS_AGE) && (!T.open || T.open(st, game, m));
    if (!ok) changed = true;
    return ok;
  });
  return changed;
}

export const unreadNews = (st) => (st.news || []).filter((m) => !m.read);

/** Where a tap leads: { fish } | { place } | null. */
export function newsTarget(st, m) {
  if (isAboutFish(m)) {
    const here = allFish(st).filter((f) => m.parts.some((p) => p.ref === f.id));
    return here.length > 1 ? { place: 'fish' } : here.length ? { fish: here[0] } : null;
  }
  return m.go ? { place: m.go } : null;
}

const word = (v, fallback) => (typeof v === 'string' && /^[\w-]{1,20}$/.test(v) ? v : fallback);

/** A valid list from anything in a save. */
export function normalizeNews(list, now = Date.now()) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const m of list) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.parts) || !Number.isFinite(m.at)) continue;
    const parts = m.parts.filter((p) => p && typeof p.text === 'string' && p.text)
      .map((p) => ({ text: p.text.slice(0, 300), ref: typeof p.ref === 'string' || Number.isFinite(p.ref) ? p.ref : null })).slice(-MAX_PARTS);
    if (!parts.length || now - m.at > NEWS_AGE) continue;
    out.push({ id: out.length + 1, topic: Object.hasOwn(TOPICS, m.topic ?? '') ? m.topic : null, icon: word(m.icon, 'star'), tone: word(m.tone, 'info'), at: Math.min(m.at, now),
      read: !!m.read, danger: !!m.danger, tank: word(m.tank, null), go: PLACES.includes(m.go) ? m.go : null, fishy: !!m.fishy, parts });
  }
  return out.slice(0, MAX_NEWS);
}
