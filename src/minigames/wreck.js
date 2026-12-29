/**
 * Shipwreck: swim through the twelve rooms of a sunken ship. Coloured keys
 * open doors, crates can be pushed out of the way, and a grumpy octopus
 * takes coins from anyone it catches (hide in a big jar!). The rooms are
 * different on every visit; the captain's diary stays collected.
 */
import { Adventure, FONT } from './adventure.js';
import { finishTrip, prizeLine, wrapText } from './trip.js';
import { clamp, damp, TAU } from '../core/util.js';
import { statLerp } from '../data/stats.js';
import { WORLD_H } from '../render/background.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawOctopus } from '../render/helperArt.js';
import { drawTreasure } from '../sim/treasures.js';
import { drawRoom, drawWalls, drawDoor, drawChest, drawKey, drawJar, drawPlan } from '../render/wreckArt.js';
import { COLS, ROWS, RW, RH, LOCKS, DIARY, DIARY_PEARLS, buildWreck, normalizeWreck, neighbours, edgeKey, doorPoint, cellOf } from '../data/wreck.js';
import { ICONS } from '../ui/icons.js';

const WALL = 54;                 // how close the fish gets to a wall
const DOOR = 72;                 // half a door, for the middle of the fish
const PATROL = 150, CHASE = 300;
export const TIME = 180;

export class Wreck extends Adventure {
  static id = 'wreck';
  static title = 'Shipwreck';
  static blurb = 'Explore a sunken ship: find keys, open chests and piece together the captain\'s diary.';
  static howTo = 'Drag to swim. Coloured keys open doors of the same colour, and you can push crates out of the way. A grumpy octopus takes your coins: outswim it, or keep still inside a big jar. The rooms change every time.';
  static unlockLevel = 1;
  static tab = 'trips';
  static statHint = 'Speed outswims the octopus, agility steers, stamina pushes crates.';

  begin() {
    this.setup();
    this.state.wreck = this.state.wreck || normalizeWreck(null);
    this.phase = 'menu'; this.page = -1;
    this.plan = buildWreck();
    this.seen = {}; this.keys = []; this.opened = 0; this.newPages = []; this.left = TIME;
    this.vmax = statLerp(this.stats.speed, 370, 470); this.push = statLerp(this.stats.stamina, 0.7, 1.4);
    const [c, r] = cellOf(this.plan.start);
    this.x = (c + 0.5) * RW; this.y = r * RH + 260; this.vx = 0; this.vy = 0; this.face = 1; this.inv = 0; this.ink = 0; this.touch = null;
    const [oc, or] = cellOf(this.plan.octo);
    this.octo = { x: (oc + 0.5) * RW, y: (or + 0.6) * RH, mood: 'nap', nap: 14, path: [] };
    this.moveCam(1);
  }
  starThresholds() { return [50, 110, 175]; }
  get total() { return this.plan.chests.length; }

  // ---------- menu and diary ----------
  get goButton() { return { x: this.worldW / 2 + 20, y: 640, w: 350, h: 110 }; }
  get diaryButton() { return { x: this.worldW / 2 - 370, y: 640, w: 350, h: 110 }; }
  down(w) {
    const hit = (r) => w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h;
    if (this.phase !== 'menu') { this.touch = w; return; }
    if (this.page >= 0) {
      const n = this.state.wreck.pages;
      if (w.x > this.worldW * 0.68 && this.page < n - 1) this.page++; else if (w.x < this.worldW * 0.32 && this.page > 0) this.page--; else this.page = -1;
      this.emit('minigame:pop');
    } else if (hit(this.goButton)) { this.phase = 'swim'; this.emit('minigame:splash'); }
    else if (hit(this.diaryButton)) { if (this.state.wreck.pages) { this.page = 0; this.emit('minigame:pop'); } else this.emit('minigame:bonk'); }
  }
  move(w) { if (this.touch) this.touch = w; }
  up() { this.touch = null; }

  // ---------- rooms and doors ----------
  roomAt(x, y) { return clamp(Math.floor(y / RH), 0, ROWS - 1) * COLS + clamp(Math.floor(x / RW), 0, COLS - 1); }
  edge(a, b) { return this.plan.edges[edgeKey(a, b)]; }
  /** null when the fish fits here, else { edge } with the door in the way, if there is one. */
  blocked(x, y) {
    if (x < 1 || y < 1 || x >= COLS * RW || y >= ROWS * RH) return {};
    const i = this.roomAt(x, y), lx = x % RW, ly = y % RH, sx = lx < WALL ? -1 : lx > RW - WALL ? 1 : 0, sy = ly < WALL ? -1 : ly > RH - WALL ? 1 : 0;
    if (!sx && !sy) return null;
    if (sx && sy) return {};
    const j = i + (sx || sy * COLS), e = neighbours(i).includes(j) ? this.edge(i, j) : null;
    if (!e) return {};
    const off = sx ? ly - RH / 2 : lx - RW / 2;
    if (Math.abs(off) > DOOR) return { edge: Math.abs(off) < 200 ? e : null, off };
    return e.kind === 'open' ? null : { edge: e, off, inFront: true };
  }

  step(dx, dy, dt) {
    const at = (x, y) => this.blocked(x, y);
    for (const [ax, ay] of [[dx, 0], [0, dy]]) {
      if (!ax && !ay) continue;
      const b = at(this.x + ax, this.y + ay);
      if (!b) { this.x += ax; this.y += ay; continue; }
      if (ax) this.vx *= 0.5; else this.vy *= 0.5;
      if (!b.edge) continue;
      if (b.inFront) this.knock(b.edge, dt);
      // slide towards the middle of a door the fish is nearly in front of
      if (Math.abs(b.off) > DOOR - 8) { const s = -Math.sign(b.off) * 260 * dt; if (ax) { if (!at(this.x, this.y + s)) this.y += s; } else if (!at(this.x + s, this.y)) this.x += s; }
    }
  }
  knock(e, dt) {
    const p = doorPoint(e.a, e.b);
    if (e.kind === 'lock') {
      const L = LOCKS[e.lock];
      if (this.keys.includes(e.lock)) { e.kind = 'open'; this.emit('minigame:point'); this.popAt(p.x, p.y - 60, 'Click!', L.color); this.burst(p.x, p.y, L.color, 14); } else if (!(e.told > this.time)) { e.told = this.time + 2.5; this.popAt(p.x, p.y - 70, `You need the ${L.name} key`, '#ffffff'); this.emit('minigame:bonk'); }
    } else if (e.kind === 'crate') {
      if (!e.push) this.popAt(p.x, p.y - 70, 'Push!', '#ffe680');
      e.push += dt * this.push;
      if (e.push >= 1) { e.kind = 'open'; this.addCoins(2); this.score += 2; this.emit('minigame:splash'); this.burst(p.x, p.y, '#b97c4b', 18); this.popAt(p.x, p.y - 60, '+2', '#ffe680'); }
    }
  }

  // ---------- swimming ----------
  update(dt) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    if (this.phase === 'menu') return;
    if (this.phase === 'end') { this.endT += dt; if (this.endT > 1.6) this.finished = true; return; }
    this.left -= dt; this.inv = Math.max(0, this.inv - dt); this.ink = Math.max(0, this.ink - dt);
    let ax = 0, ay = 0;
    if (this.touch) { const dx = this.touch.x + this.camX - this.x, dy = this.touch.y + this.camY - this.y, d = Math.hypot(dx, dy); if (d > 16) { const k = Math.min(1, d / 220); ax = dx / d * k; ay = dy / d * k; } }
    const turn = statLerp(this.stats.agility, 4, 7);
    this.vx = damp(this.vx, ax * this.vmax, turn, dt); this.vy = damp(this.vy, ay * this.vmax, turn, dt);
    this.step(this.vx * dt, this.vy * dt, dt);
    if (Math.abs(this.vx) > 25) this.face = Math.sign(this.vx);
    this.moveCam(dt);
    this.look(dt);
    this.moveOcto(dt);
    this.hint = this.octo.mood === 'chase' ? 'The octopus! Swim away or hide in a jar' : `Chests ${this.opened} of ${this.total}, tide turns in ${Math.max(0, Math.ceil(this.left))} s`;
    if (this.opened === this.total) { const bonus = Math.round(this.left / 4); this.score += bonus; this.end(`Every chest open! +${bonus}`); } else if (this.left <= 0) this.end('The tide turns: time to go home');
  }
  end(text) { this.phase = 'end'; this.endT = 0; this.touch = null; this.popAt(this.x, this.y - 120, text, '#ffe680'); this.pops[this.pops.length - 1].t = 1.6; }
  moveCam(dt) {
    const W = this.worldW, tx = clamp(this.x - W / 2, -40, Math.max(-40, COLS * RW - W + 330)) /* the plan never hides a chest */, ty = clamp(this.y - WORLD_H / 2, -90, ROWS * RH - WORLD_H + 90);
    this.camX = dt >= 1 ? tx : damp(this.camX, tx, 6, dt); this.camY = dt >= 1 ? ty : damp(this.camY, ty, 6, dt);
  }

  look(dt) {
    const room = this.roomAt(this.x, this.y), P = this.plan;
    if (!this.seen[room]) { this.seen[room] = 0.01; this.popAt((cellOf(room)[0] + 0.5) * RW, cellOf(room)[1] * RH + 130, P.rooms[room].kind, '#ffffff'); this.pops[this.pops.length - 1].t = 1.8; }
    for (const i of Object.keys(this.seen)) this.seen[i] = Math.min(1, this.seen[i] + dt * 2.5);
    const near = (o, d) => Math.hypot(o.x - this.x, o.y - this.y) < d;
    for (const c of P.coins) if (!c.got && near(c, 74)) { c.got = true; this.addCoins(1); this.score++; this.emit('minigame:tick'); this.burst(c.x, c.y, '#ffd23f', 4); }
    for (const k of P.keys) if (!k.got && near(k, 90)) { k.got = true; this.keys.push(k.lock); this.score += 5; this.emit('minigame:point'); this.popAt(k.x, k.y - 60, `The ${LOCKS[k.lock].name} key!`, '#ffe680'); this.burst(k.x, k.y, LOCKS[k.lock].color, 14); if (this.octo.mood === 'nap') this.octo.nap = Math.min(this.octo.nap, 1); }
    for (const c of P.chests) {
      if (!c.done && near({ x: c.x, y: c.y - 30 }, 120)) { c.open += dt / 0.6; if (c.open >= 1) this.openChest(c); } else if (!c.done) c.open = Math.max(0, c.open - dt);
    }
  }
  openChest(c) {
    c.done = true; c.open = 1; this.opened++;
    const pts = c.big ? 40 : 10, W = this.state.wreck;
    let text = c.big ? "The captain's treasure!" : `+${c.coins} coins`;
    this.addCoins(c.coins); c.got = c.coins; this.score += pts;
    if (c.page && W.pages < DIARY.length) {
      this.newPages.push(W.pages); W.pages++; this.score += 10; text = 'A diary page!';
      if (W.pages === DIARY.length) { this.state.player.pearls += DIARY_PEARLS; this.diaryDone = true; text = 'The diary is complete!'; }
    }
    if (c.pearl) { this.state.player.pearls++; this.pearl = true; text = 'A pearl!'; }
    this.popAt(c.x, c.y - 110, text, '#ffe680'); this.burst(c.x, c.y - 40, '#ffd23f', c.big ? 34 : 14); this.emit('minigame:point');
  }

  // ---------- the octopus ----------
  get hidden() { return Math.hypot(this.vx, this.vy) < 70 && this.plan.jars.some((j) => Math.hypot(j.x - this.x, j.y - 40 - this.y) < 85); }
  moveOcto(dt) {
    const o = this.octo, mine = this.roomAt(o.x, o.y), yours = this.roomAt(this.x, this.y);
    if (o.mood === 'nap') { if ((o.nap -= dt) <= 0) { o.mood = 'patrol'; o.path = []; } return; }
    const e = this.edge(mine, yours), reach = mine === yours || (o.mood === 'chase' && neighbours(mine).includes(yours) && e?.kind === 'open');
    if (reach && !this.hidden && this.inv <= 0) {
      if (o.mood !== 'chase') { o.mood = 'chase'; o.wake = 0.7; this.emit('minigame:bonk'); this.popAt(o.x, o.y - 90, '!', '#ff8a7a'); }
      o.path = mine === yours ? [{ x: this.x, y: this.y }] : [doorPoint(mine, yours), { x: this.x, y: this.y }];
    } else if (o.mood === 'chase') { o.mood = 'patrol'; o.path = []; this.popAt(o.x, o.y - 90, '?', '#ffffff'); }
    if (o.wake > 0) { o.wake -= dt; return; }
    if (!o.path.length) {
      const next = neighbours(mine).filter((j) => this.edge(mine, j)?.kind === 'open'), j = next[Math.floor(Math.random() * next.length)], [c, r] = cellOf(j ?? mine);
      const spot = { x: (c + 0.25 + Math.random() * 0.5) * RW, y: (r + 0.35 + Math.random() * 0.35) * RH };
      o.path = j === undefined ? [spot] : [doorPoint(mine, j), spot];
    }
    const p = o.path[0], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), v = (o.mood === 'chase' ? CHASE : PATROL) * dt;
    if (d <= v) { o.x = p.x; o.y = p.y; o.path.shift(); } else { o.x += dx / d * v; o.y += dy / d * v; }
    if (this.inv <= 0 && !this.hidden && Math.hypot(o.x - this.x, o.y - this.y) < 78) {
      const n = Math.min(6, this.coins); this.coins -= n; this.stolen = (this.stolen || 0) + n; this.caught = (this.caught || 0) + 1;
      this.inv = 4; this.ink = 2.2; o.mood = 'nap'; o.nap = 6; o.path = [];
      this.popAt(this.x, this.y - 90, n ? `Splotch! ${n} coins gone` : 'Splotch!', '#e3c6ff'); this.burst(this.x, this.y, '#3a2455', 22); this.emit('minigame:miss');
    }
  }

  finish() { finishTrip(this, this.opened); }
  extraRewards() {
    const out = [...super.extraRewards(), `${ICONS.star} Opened ${this.opened} of ${this.total} chests`];
    for (const i of this.newPages) out.push(`${ICONS.star} Diary, ${DIARY[i][0]}: “${DIARY[i][1]}”`);
    if (this.diaryDone) out.push(`${ICONS.pearl || ICONS.star} The whole diary: +${DIARY_PEARLS} pearls`);
    if (this.pearl) out.push(`${ICONS.pearl || ICONS.star} A pearl from a chest`);
    return [...out, ...prizeLine(this)];
  }

  // ---------- drawing ----------
  draw(ctx, t) {
    const W = this.worldW, P = this.plan;
    ctx.fillStyle = '#071d2b'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4);
    ctx.save(); ctx.translate(-this.camX, -this.camY);
    const shown = P.rooms.filter((r) => this.seen[r.i] || (this.phase === 'menu' && r.i === P.start));
    const inView = (r) => { const [c, q] = cellOf(r.i); return c * RW < this.camX + W + 30 && (c + 1) * RW > this.camX - 30 && q * RH < this.camY + WORLD_H + 30 && (q + 1) * RH > this.camY - 30; };
    const rooms = shown.filter(inView);
    for (const r of rooms) { const [c, q] = cellOf(r.i); ctx.globalAlpha = this.seen[r.i] || 1; ctx.save(); ctx.translate(c * RW, q * RH); drawRoom(ctx, r, t); ctx.restore(); }
    for (const r of rooms) { const [c, q] = cellOf(r.i); ctx.globalAlpha = this.seen[r.i] || 1; drawWalls(ctx, c * RW, q * RH, neighbours(r.i).filter((j) => this.edge(r.i, j)).map((j) => doorPoint(r.i, j))); }
    ctx.globalAlpha = 1;
    const vis = new Set(rooms.map((r) => r.i));
    for (const e of Object.values(P.edges)) if (e.kind !== 'open' && (vis.has(e.a) || vis.has(e.b))) { const p = doorPoint(e.a, e.b); drawDoor(ctx, p, e, e.push ? Math.sin(t * 40) * 4 : 0); }
    for (const j of P.jars) if (vis.has(j.room)) drawJar(ctx, j.x, j.y, false);
    for (const c of P.chests) if (vis.has(c.room)) drawChest(ctx, c, t);
    for (const c of P.coins) if (!c.got && vis.has(c.room)) drawTreasure(ctx, 'coin', c.x, c.y + Math.sin(t * 2 + c.x) * 5, 1.3, t);
    for (const k of P.keys) if (!k.got && vis.has(k.room)) drawKey(ctx, k.x, k.y + Math.sin(t * 2) * 8, LOCKS[k.lock].color, 1.3, t);
    const o = this.octo;
    if (vis.has(this.roomAt(o.x, o.y))) { ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1.9, 1.9); drawOctopus(ctx, t, { blink: o.mood === 'nap' ? 1 : 0 }); ctx.restore(); if (o.mood === 'nap') { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `900 34px ${FONT}`; ctx.fillText('z', o.x + 60, o.y - 80 + Math.sin(t * 2) * 8); ctx.fillText('Z', o.x + 86, o.y - 112 + Math.sin(t * 2) * 8); } }
    if (this.phase !== 'menu') drawFishAt(ctx, this.hero, this.x, this.y, 1, this.face, t, { roll: clamp(this.vy / 900, -0.5, 0.5), alpha: this.inv > 0 && Math.sin(t * 24) > 0 ? 0.5 : 1 });
    for (const j of P.jars) if (vis.has(j.room)) drawJar(ctx, j.x, j.y, true);
    this.drawBits(ctx); for (const p of this.pops) this.drawPop(ctx, p, 1.5);
    ctx.restore();
    if (this.phase === 'menu') { this.drawStart(ctx, W); return; }
    if (this.ink > 0) { ctx.fillStyle = `rgba(30,14,50,${Math.min(0.75, this.ink * 0.5)})`; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(W * ((i * 0.37 + 0.12) % 1), WORLD_H * ((i * 0.53 + 0.2) % 1), 230, 170, i, 0, TAU); ctx.fill(); } }
    drawPlan(ctx, W - 290, WORLD_H - 236, this, t);
  }
  drawStart(ctx, W) {
    ctx.fillStyle = 'rgba(6,24,40,0.62)'; ctx.fillRect(-2, -2, W + 4, WORLD_H + 4); ctx.textAlign = 'center';
    const n = this.state.wreck.pages;
    if (this.page >= 0) {
      const [day, text] = DIARY[this.page], x = W / 2 - 480;
      ctx.fillStyle = '#f6e6bf'; ctx.fillRect(x, 170, 960, 600); ctx.fillStyle = '#e3cb94'; ctx.fillRect(x, 170, 26, 600);
      ctx.fillStyle = '#7a4a22'; ctx.font = `900 54px ${FONT}`; ctx.fillText(day, W / 2, 268);
      ctx.fillStyle = '#4a3220'; ctx.font = `700 42px ${FONT}`; wrapText(ctx, text, 820).forEach((row, i) => ctx.fillText(row, W / 2, 360 + i * 60));
      ctx.fillStyle = '#7a4a22'; ctx.font = `800 32px ${FONT}`; ctx.fillText(`Page ${this.page + 1} of ${DIARY.length}. Tap here to close.`, W / 2, 730);
      ctx.fillStyle = '#fff'; ctx.font = `900 110px ${FONT}`; if (this.page > 0) ctx.fillText('‹', x - 90, 500); if (this.page < n - 1) ctx.fillText('›', x + 1050, 500);
      return;
    }
    ctx.fillStyle = '#fff'; ctx.font = `900 62px ${FONT}`; ctx.fillText('The Merry Marigold', W / 2, 290);
    ctx.font = `700 38px ${FONT}`; ['Twelve rooms, eleven chests, three keys', 'and one grumpy octopus.', n < DIARY.length ? `${DIARY.length - n} pages of the captain's diary are still missing.` : "You have found the captain's whole diary!"].forEach((s, i) => ctx.fillText(s, W / 2, 380 + i * 58));
    for (const [q, c, s] of [[this.diaryButton, n ? '#3f8fd0' : '#7d93a3', `Diary ${n}/${DIARY.length}`], [this.goButton, '#ff9a3c', 'Swim inside!']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, 34); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 42px ${FONT}`; ctx.fillText(s, q.x + q.w / 2, q.y + 70, q.w - 30); }
  }
}
