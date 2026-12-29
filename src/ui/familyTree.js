/**
 * The family tree of one fish: itself on the left, up to five generations of
 * ancestors to the right. Tap a relative to read about it on the side.
 */
import { ICONS } from './icons.js';
import { drawPortrait } from './portrait.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { ownStats, statBarsHtml, STAT_NAMES } from '../data/stats.js';
import { traits, features, GENES, MARK_NAMES } from '../sim/genes.js';
import { markColour } from '../render/geneArt.js';
import { treeOf, treeFacts, childrenOf, relative, GENERATIONS } from '../sim/family.js';
import { activeIndex } from '../sim/tanks.js';

const W = 158, H = 48, GX = 34, GY = 8;
const TITLES = [['This fish', 'This fish'], ['Father', 'Mother'], ['Grandfather', 'Grandmother'], ['Great-grandfather', 'Great-grandmother']];
const relation = (depth, sex) => (TITLES[depth] ? TITLES[depth][sex === 'f' ? 1 : 0] : `Ancestor, ${depth} generations back`);

/**
 * Places every node: { n, d (generation), x, y, kid (index of its child), again }.
 * An ancestor that turns up twice is only followed further back the first time.
 */
export function layoutTree(tree, back = GENERATIONS) {
  const out = [], near = new Map(), done = new Set();
  (function scan(n, d) { if (n.fish) near.set(n.id, Math.min(d, near.get(n.id) ?? 99)); if (d < back) for (const p of n.parents || []) scan(p, d + 1); })(tree, 0);
  let row = 0;
  const place = (n, d, kid) => {
    const me = { n, d, kid, x: d * (W + GX), y: 0 }, i = out.push(me) - 1;
    const first = d === near.get(n.id) && !done.has(n.id);
    if (n.parents && d < back && !first) me.again = true;
    if (n.parents && d < back && first) { done.add(n.id); const ps = n.parents.map((p) => place(p, d + 1, i)); me.y = (ps[0].y + ps[1].y) / 2; } else me.y = row++ * (H + GY);
    return me;
  };
  place(tree, 0, -1);
  return { nodes: out, w: Math.max(...out.map((p) => p.x)) + W, h: row * (H + GY) - GY };
}

const NAMES = { ...STAT_NAMES, size: 'size', eye: 'eyes', finSize: 'fin length', tailSize: 'tail', shape: 'body shape', light: 'brightness', hue: 'body colour', fin: 'fin colour', belly: 'belly colour' };
/** What a child got mostly from its first (1) or second (2) parent, in words. */
export function passedOn(child, which) {
  const from = child.genes?.from || {}, T = traits(child);
  const out = GENES.filter((g) => from[g.id] === which && NAMES[g.id]).map((g) => NAMES[g.id].toLowerCase());
  if (from.mark === which && T.mark !== 'none') out.unshift(MARK_NAMES[T.mark]);
  return out;
}

export function openFamilyTree(game, id) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="dialog tree-dialog" role="dialog" aria-modal="true"><header><h2></h2><small></small><div class="seg tree-back" role="group" aria-label="Generations back"></div><button class="icon-btn tree-close" aria-label="Close">${ICONS.close}</button></header>
    <div class="tree-main"><div class="tree-scroll"><div class="tree-canvas"></div></div><aside class="tree-side"></aside></div></div>`;
  const $ = (s) => overlay.querySelector(s);
  const close = () => { overlay.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  overlay.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === overlay) close(); });
  $('.tree-close').addEventListener('click', close);

  const text = (parent, tag, value, cls = '') => { const el = document.createElement(tag); el.textContent = value; if (cls) el.className = cls; parent.appendChild(el); return el; };

  function side(p, nodes) {
    const box = $('.tree-side'), st = game.state, n = p.n, f = n.fish;
    box.innerHTML = ''; box.scrollTop = 0;
    if (!f) {
      text(box, 'b', n.name);
      text(box, 'small', relation(p.d, null).replace(/^(Father|Mother)$/, 'Parent'));
      text(box, 'p', 'Left your tanks before family records began, so only the name is known.', 'note');
      return;
    }
    const sp = SPECIES_BY_ID[f.speciesId], where = relative(st, n.id);
    const c = document.createElement('canvas'); c.width = 210; c.height = 126; box.appendChild(c);
    drawPortrait(c, sp, { morph: f.morph || 0, shiny: f.shiny, fish: f });
    text(box, 'b', f.name);
    text(box, 'small', `${relation(p.d, f.sex)} · ${sp.name}`);
    text(box, 'small', where?.alive ? `Lives in ${st.tanks[where.tank].name}` : 'Has left your tanks');
    text(box, 'small', f.gen ? `Generation ${f.gen}` : 'First of its line');
    box.insertAdjacentHTML('beforeend', statBarsHtml(ownStats(f), { compact: false }));
    const looks = features(f, markColour(sp, f)).map((x) => x.text);
    if (looks.length) text(box, 'p', `Looks: ${looks.join(', ')}.`);
    const kid = nodes[p.kid]?.n;
    if (kid?.fish) {
      const gave = passedOn(kid.fish, kid.parents.indexOf(n) + 1);
      text(box, 'p', gave.length ? `Gave ${kid.name}: ${gave.join(', ')}.` : `${kid.name} is an even mix of both parents.`);
    }
    const kids = childrenOf(st, n.id);
    if (kids.length) {
      text(box, 'p', `Children in your tanks (${kids.length})`, 'tree-kids-title');
      const row = document.createElement('div'); row.className = 'tree-kids'; box.appendChild(row);
      for (const k of kids.slice(0, 30)) { const b = text(row, 'button', k.name, 'btn btn-small btn-ghost'); b.addEventListener('click', () => show(k.id)); }
    }
    const acts = document.createElement('div'); acts.className = 'tree-acts'; box.appendChild(acts);
    if (p.d > 0) text(acts, 'button', `Show ${f.name}'s tree`, 'btn btn-small btn-ghost').addEventListener('click', () => show(n.id));
    if (where?.alive) text(acts, 'button', `Go to ${f.name}`, 'btn btn-small btn-primary').addEventListener('click', () => {
      if (where.tank !== activeIndex(game.state) && !game.switchTank(where.tank)) return;
      close(); game.select(f);
    });
  }

  let back = 2;
  function show(rootId) {
    const tree = treeOf(game.state, rootId), facts = treeFacts(tree), box = $('.tree-canvas');
    const most = Math.max(1, facts.deep), { nodes, w, h } = layoutTree(tree, Math.min(back, most));
    $('.tree-back').hidden = most < 3;
    $('.tree-back').innerHTML = '';
    for (let k = 2; k <= most; k++) { const b = text($('.tree-back'), 'button', k, Math.min(back, most) === k ? 'on' : ''); b.setAttribute('aria-label', `${k} generations back`); b.addEventListener('click', () => { back = k; show(rootId); }); }
    $('h2').textContent = `${tree.name}'s family`;
    $('header small').textContent = facts.known ? `${facts.known} known ancestor${facts.known === 1 ? '' : 's'}, ${facts.deep} generation${facts.deep === 1 ? '' : 's'} back` : tree.parents ? 'The parents are only known by name' : 'The first of its line';
    box.style.width = `${w}px`; box.style.height = `${h}px`;
    box.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${nodes.filter((p) => p.kid >= 0).map((p) => { const k = nodes[p.kid], x0 = k.x + W, y0 = k.y + H / 2, y1 = p.y + H / 2, m = x0 + GX / 2; return `<path d="M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${p.x} ${y1}"/>`; }).join('')}</svg>`;
    nodes.forEach((p, i) => {
      const f = p.n.fish, b = document.createElement('button');
      b.className = `tree-card${p.n.alive ? '' : ' gone'}${f ? ` sex-${f.sex}` : ' unknown'}${i ? '' : ' root'}`;
      b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${W}px;height:${H}px`;
      if (f) { const c = document.createElement('canvas'); c.width = 96; c.height = 72; b.appendChild(c); drawPortrait(c, SPECIES_BY_ID[f.speciesId], { morph: f.morph || 0, shiny: f.shiny, fish: f }); }
      const t = document.createElement('span'); b.appendChild(t);
      text(t, 'b', p.n.name); text(t, 'small', f ? (f.speciesId === nodes[0].n.fish?.speciesId ? relation(p.d, f.sex) : SPECIES_BY_ID[f.speciesId].name).replace('Ancestor, ', '') : 'only the name');
      if (p.again) b.classList.add('again');
      b.addEventListener('click', () => { box.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); side(p, nodes); });
      if (!i) b.classList.add('on');
      box.appendChild(b);
    });
    side(nodes[0], nodes);
    const s = $('.tree-scroll'); s.scrollLeft = 0; s.scrollTop = nodes[0].y + H / 2 - s.clientHeight / 2;
  }

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('in'));
  show(id);
  $('.tree-close').focus({ preventScroll: true });
}
