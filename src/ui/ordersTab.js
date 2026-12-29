/** Play → Orders: the board, the dream order, the regulars and their letters. */
import { ICONS } from './icons.js';
import { priceHtml } from './shopTabs.js';
import { confirmDialog } from './dialogs.js';
import { drawPortrait, drawDecorIcon } from './portrait.js';
import { drawCustomer, drawLetterScene } from '../render/customerArt.js';
import { CUSTOMERS, CUSTOMER_BY_ID, HEARTS, heartsOf } from '../data/customers.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { DECOR_BY_TYPE } from '../data/decor.js';
import { ORDER_LEVEL, SWAP_MS, candidates, meets, wantText, payFor, orderXp, letterOf, letterDue, fillBoard } from '../sim/orders.js';
import { tankOfFish, activeIndex } from '../sim/tanks.js';
import { formatDuration } from '../sim/fish.js';
import { saleNotes } from './fishManager.js';

const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; return e; };
const face = (id, w = 92, h = 104) => { const c = make('canvas', 'or-face'); c.width = w; c.height = h; drawCustomer(c, id); return c; };
const heartRow = (n) => `<span class="fh-row">${Array.from({ length: 5 }, (_, i) => `<i class="fh ${i < n ? 'on' : ''}">${ICONS.heart}</i>`).join('')}</span>`;
const portrait = (f, w = 96, h = 64) => { const c = make('canvas'); c.width = w; c.height = h; drawPortrait(c, SPECIES_BY_ID[f.speciesId], { morph: f.morph || 0, shiny: f.shiny, fish: f }); return c; };

export function renderOrders(el, game) {
  const st = game.state;
  if (st.player.level < ORDER_LEVEL) {
    const p = make('p', 'play-intro'); p.innerHTML = `<span class="lock-note">${ICONS.lock} Customers start asking for fish at level ${ORDER_LEVEL}</span>`; el.appendChild(p); return;
  }
  fillBoard(st);
  const B = st.orders;
  el.appendChild(make('p', 'play-intro', 'Breed the fish they dream of and get far more than the normal price. There is no hurry: orders wait for you. A fish you hand over moves away for good.'));
  for (const o of B.list) el.appendChild(card(game, o));
  if (B.dream) el.appendChild(card(game, B.dream));
  else if (st.player.level < ORDER_LEVEL + 3) el.appendChild(make('p', 'note', `Dream orders start at level ${ORDER_LEVEL + 3}.`));

  el.appendChild(make('h3', 'or-title', 'Regulars'));
  const row = make('div', 'or-people');
  for (const c of CUSTOMERS) {
    const pts = B.points[c.id] || 0, h = heartsOf(pts), b = make('div', 'or-person');
    b.appendChild(face(c.id, 72, 82)); b.appendChild(make('b', '', c.name));
    b.insertAdjacentHTML('beforeend', heartRow(h));
    b.appendChild(make('small', '', `Loves ${c.likes}`));
    const gift = make('small', 'or-gift'), icon = make('canvas'); icon.width = icon.height = 56; drawDecorIcon(icon, c.gift, { silhouette: !B.gifts.includes(c.id) });
    gift.append(icon, make('span', '', B.gifts.includes(c.id) ? DECOR_BY_TYPE[c.gift].name : h < 5 ? `Gift at 5 hearts (${pts}/${HEARTS[4]})` : ''));
    b.appendChild(gift); row.appendChild(b);
  }
  el.appendChild(row);

  const mail = B.mail.filter((m) => letterDue(m)).reverse(), coming = B.mail.length - mail.length;
  el.appendChild(make('h3', 'or-title', 'Letters'));
  if (!mail.length) el.appendChild(make('p', 'note', coming ? 'A letter is on its way.' : 'Customers write to you some time after they get their fish.'));
  const list = make('div', 'or-mail');
  for (const m of mail) {
    const L = letterOf(m), b = make('button', `or-letter${m.read ? '' : ' new'}`);
    b.appendChild(portrait(L.fish, 72, 48)); const t = make('span'); t.append(make('b', '', L.who.name), make('small', '', L.text)); b.appendChild(t);
    b.addEventListener('click', () => openLetter(game, m)); list.appendChild(b);
  }
  el.appendChild(list);
}

function card(game, o) {
  const st = game.state, who = CUSTOMER_BY_ID[o.who], { fits, near } = candidates(st, o), box = make('section', `or-card${o.dream ? ' dream' : ''}${fits.length ? ' ready' : ''}`);
  box.appendChild(face(o.who));
  const main = make('div', 'or-main'), head = make('div', 'or-head');
  head.appendChild(make('b', '', who.name));
  if (o.dream) head.insertAdjacentHTML('beforeend', `<span class="or-dream">${ICONS.star} Dream order</span>`);
  head.insertAdjacentHTML('beforeend', heartRow(heartsOf(st.orders.points[o.who])));
  main.append(head, make('p', 'or-ask', `“${who.ask[o.ask % who.ask.length]}”`));
  const best = fits[0] || near[0]?.f, wants = make('div', 'or-wants');
  for (const c of o.want) { const ok = best && meets(c, best), w = make('span', ok ? 'ok' : ''); if (ok) w.innerHTML = '<i>✓</i>'; w.append(wantText(c)); wants.appendChild(w); }
  main.appendChild(wants);
  const pay = make('p', 'or-pay');
  pay.innerHTML = o.dream ? `Pays ${priceHtml({ coins: o.coins, pearls: o.pearls })} <small>+${orderXp(o)} XP</small>` : `Pays <b>${String(o.mult).replace('.0', '')}×</b> the fish's normal price${fits.length ? `: up to ${priceHtml(payFor(o, fits[0]))}` : ''} <small>+${orderXp(o)} XP</small>`;
  main.appendChild(pay);
  const strip = make('div', 'or-fish');
  if (fits.length) for (const f of fits.slice(0, 4)) {
    const b = make('button', 'or-give'); b.append(portrait(f), make('b', '', f.name)); b.insertAdjacentHTML('beforeend', `<small>${priceHtml(payFor(o, f))}</small>`);
    b.setAttribute('aria-label', `Give ${f.name} to ${who.name}`); b.addEventListener('click', () => give(game, o, f)); strip.appendChild(b);
  } else if (near.length) {
    strip.appendChild(make('small', 'or-near', 'Closest so far:'));
    for (const { f, n } of near) {
      const b = make('button', 'or-give near'); b.append(portrait(f), make('b', '', f.name), make('small', '', `${n} of ${o.want.length}`));
      b.addEventListener('click', () => game.manager.goTo(f)); strip.appendChild(b);
    }
  } else strip.appendChild(make('small', 'or-near', 'None of your grown fish come close yet.'));
  if (fits.length > 4) strip.appendChild(make('small', 'or-near', `and ${fits.length - 4} more`));
  main.appendChild(strip); box.appendChild(main);
  {
    const left = o.dream ? game.orders.dreamLeft() : game.orders.swapLeft(), b = make('button', 'btn btn-small btn-ghost or-swap', left ? `Swap in ${formatDuration(Math.ceil(left / 1000))}` : 'Swap');
    b.disabled = left > 0; b.title = o.dream ? 'Another dream order instead, once a day' : `A new order instead of this one, every ${SWAP_MS / 60e3} minutes`;
    b.addEventListener('click', () => { if (o.dream ? game.orders.swapDream() : game.orders.swap(o.id)) game.play.render(); }); box.appendChild(b);
  }
  return box;
}

async function give(game, o, f) {
  const st = game.state, who = CUSTOMER_BY_ID[o.who], body = make('div', 'or-confirm'), pics = make('div', 'or-pics');
  pics.append(portrait(f, 168, 112), face(o.who)); body.appendChild(pics);
  body.insertAdjacentHTML('beforeend', `<p class="fm-total">You get ${priceHtml(payFor(o, f))} and ${orderXp(o)} XP</p>`);
  body.appendChild(make('p', 'note', `${f.name} moves away for good.`));
  for (const t of saleNotes(st, [f])) body.appendChild(make('p', 'note note-warn', t));
  if (!await confirmDialog({ title: `Give ${f.name} to ${who.name}?`, body, confirm: `Give ${f.name}`, tone: 'primary' }) || game.state !== st) return;
  if (tankOfFish(st, f) < 0) { game.play.render(); return; }
  const res = game.orders.deliver(o.id, f);
  if (!res) { game.toasts.show(`${f.name} can't be handed over right now.`, { icon: 'warn', tone: 'warn', kind: 'answer' }); game.play.render(); return; }
  game.toasts.show(`${who.name} is delighted! +${res.pay.coins.toLocaleString('en')} coins${res.pay.pearls ? ` and ${res.pay.pearls} pearls` : ''}`, { icon: 'coin', tone: 'good', kind: 'quiet' });
  if (res.gift) game.toasts.show(`${who.name} gives you a present: ${DECOR_BY_TYPE[res.gift].name}! Find it in Decorate, under Stored.`, { icon: 'gift', tone: 'good', go: 'decorate' });
  else if (res.more) game.toasts.show(`${who.name} likes you more: ${res.hearts} of 5 hearts. Orders get harder and pay better.`, { icon: 'heart', tone: 'good', go: 'play:orders' });
  if (game.play.isOpen) game.play.render();
}

function openLetter(game, m) {
  const L = letterOf(m), body = make('div', 'or-open'), c = make('canvas'); c.width = 840; c.height = 480;
  const t0 = performance.now(), step = () => { drawLetterScene(c, m.who, L.fish, (performance.now() - t0) / 1000 + 1); if (c.isConnected || performance.now() - t0 < 300) requestAnimationFrame(step); };
  step(); body.append(c, make('p', '', L.text), make('p', 'or-sign', L.who.name));
  m.read = true; game.events.emit('save:request'); game.orders.badge();
  confirmDialog({ title: `News from ${L.fish.name}`, body, confirm: 'Lovely!', cancel: null }).then(() => { if (game.play.isOpen) game.play.render(); });
}

export const ordersKey = (st) => { const B = st.orders; return B ? JSON.stringify([B.list.map((o) => [o.id, candidates(st, o).fits.map((f) => f.id)]), B.dream?.id, B.mail.filter((m) => letterDue(m)).length, Math.ceil(Math.max(0, B.swapAt - Date.now()) / 10000)]) : ''; };
