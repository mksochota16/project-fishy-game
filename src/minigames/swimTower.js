/**
 * Swim tower, "Sea to Stars": an endless climber. The fish bounces up by
 * itself; hold the left or right half of the screen to steer, and the sides
 * wrap around. The climb starts in the deep sea and goes on through a
 * harbour and the sky into space, past the Moon and on to the Galaxy, each
 * with its own platforms. Boosters
 * shoot the fish up, crabs, wind and storm clouds get in the way, and coins
 * and stars lure it onto side routes. Falling off the bottom ends the run.
 * Speed sets bounce height; agility sets steering.
 */
import { Adventure } from './adventure.js';
import { rand, chance, pick } from '../core/rng.js';
import { clamp, damp, TAU } from '../core/util.js';
import { WORLD_H } from '../render/background.js';
import { statLerp } from '../data/stats.js';
import { drawFishAt } from '../render/minigameArt.js';
import { drawTowerPlatform, drawTowerBack, drawSpring, drawRocket, drawWhale, drawCrab, drawStormCloud, drawBonusStar, drawUfo, drawAsteroid, drawBlackHole, drawGlider } from '../render/towerArt.js';
import { drawTreasure } from '../sim/treasures.js';

export const PX_PER_M = 40;
const GRAVITY = 980;
const SURFACE_M = 40;
const REGROW = 3;                       // seconds until a used-up platform is back, so nobody gets trapped below it
const HELP_AFTER = 4;                   // seconds without gaining height before a helper bubble comes
const STAR_COINS = 8, CRAB_COINS = 3;

/** Places by height. Platforms behave alike everywhere: base, spring (extra high), crumble (once), mover, once (a push, then gone). */
export const TOWER_PLACES = [
  { from: 0, name: 'Deep sea', base: 'leaf', spring: 'sponge', crumble: 'ledge', mover: 'jelly', once: 'bubble' },
  { from: SURFACE_M, name: 'Harbour', base: 'plank', spring: 'ball', crumble: 'crate', mover: 'gull' },
  { from: 80, name: 'Sky', base: 'cloud', spring: 'balloon', crumble: 'wisp', mover: 'gull' },
  { from: 130, name: 'Space', base: 'moonrock', spring: 'starling', crumble: 'dust', mover: 'satellite' },
  { from: 200, name: 'The Moon', base: 'crater', spring: 'lander', crumble: 'dust', mover: 'satellite', gravity: 0.72, gap: 1.25 },
  { from: 300, name: 'The Galaxy', base: 'planet', spring: 'sun', crumble: 'comet', mover: 'alien', gravity: 0.85, gap: 1.1 },
];
const LIFT = { rocket: ['Rocket!', 15], ufo: ['Beam me up!', 18] };
const GLIDE_TIME = 9;
export const towerPlace = (m) => [...TOWER_PLACES].reverse().find((p) => m >= p.from) || TOWER_PLACES[0];

export class SwimTower extends Adventure {
  static id = 'tower';
  static title = 'Swim tower';
  static blurb = 'Bounce from the deep sea through the clouds to the Moon and beyond!';
  static howTo = 'Your fish bounces up on its own. Hold the left or right side of the screen to steer; going off one side brings you back on the other. Land on crabs from above, stay out of storm clouds and asteroids, and grab rockets, shells, whale spouts and UFOs to shoot up. A glider slows your fall. Don\'t fall off the bottom!';
  static statHint = 'Speed bounces higher; agility steers better.';
  static unlockLevel = 12;
  static formatScore(v) { return `${v} m`; }

  begin() {
    this.setup();
    const W = this.worldW;
    this.jump = statLerp(this.stats.speed, 760, 900);
    this.maxVx = statLerp(this.stats.agility, 280, 470);
    this.turn = statLerp(this.stats.agility, 3, 10);
    this.px = W / 2; this.py = -40;
    this.vx = 0; this.vy = -this.jump;
    this.camY = -WORLD_H + 120;
    this.best = 0;
    this.dir = 0;
    this.platforms = [{ kind: 'floor', type: 'floor', x: W / 2, y: 0, w: W * 2 }];
    this.items = []; this.storms = []; this.whales = []; this.holes = [];
    this.glide = 0;                    // seconds of gliding left
    this.squashed = 0;
    this.nextHoleY = -225 * PX_PER_M; this.nextGliderY = -rand(50, 70) * PX_PER_M;
    this.boost = null;                 // { kind: 'rocket' | 'spout', to: world y }
    this.wind = { dir: 0, t: 0, next: rand(8, 14) };
    this.stun = 0;
    this.topY = 0;
    this.stall = 0; this.helps = 0;    // seconds without gaining height, and bubbles sent since
    this.nextRocketY = -rand(22, 34) * PX_PER_M;
    this.nextWhaleY = -rand(12, 20) * PX_PER_M;
    this.nextStormY = -84 * PX_PER_M;
    this.place = TOWER_PLACES[0];
    this.record = this.bestBefore;
    this.passed = false;
    this.fill();
    this.hint = 'Hold left or right to steer';
  }

  starThresholds() { return [30, 85, 165]; }

  /** Add platforms up to just above the camera. Gaps and tricky kinds grow with height. */
  fill() {
    const W = this.worldW;
    while (this.topY > this.camY - 700) {
      const h = -this.topY / PX_PER_M;
      const k = Math.min(1, h / 170);
      const prevY = this.topY;
      this.topY -= rand(100, 150) + k * 75;
      const place = towerPlace(-this.topY / PX_PER_M);
      this.topY -= (prevY - this.topY) * ((place.gap || 1) - 1);
      const y = this.topY;
      const r = Math.random();
      let type = r < 0.1 + k * 0.04 ? 'spring' : r < 0.22 + k * 0.18 ? 'crumble' : r < 0.32 + k * 0.24 ? 'mover' : r < 0.38 + k * 0.24 && place.once ? 'once' : 'base';
      if (h < 3) type = 'base';
      const w = type === 'once' ? 70 : type === 'spring' ? 120 : rand(180, 235) - k * 45;
      // keep platforms within reach of the last one (the sides wrap, so measure both ways)
      const lastX = this.lastX ?? W / 2, reach = Math.min(W * 0.4, 430, this.maxVx * 1.15);
      const x = clamp(((lastX + rand(-reach, reach)) % W + W) % W, 100, W - 100);
      const p = { kind: place[type], type, x, y, w };
      // the first thing above the waves is a boat
      if (prevY > -SURFACE_M * PX_PER_M && y <= -SURFACE_M * PX_PER_M) Object.assign(p, { kind: 'boat', type: 'base', w: 300 });
      this.lastX = p.x;
      if (p.type === 'mover') p.vx = (chance(0.5) ? 1 : -1) * rand(55, 95 + k * 60);
      if (p.type === 'base' && h > 8) {
        if (chance(0.09)) p.spring = true;
        else if (chance(0.08 + k * 0.1)) p.crab = { x: rand(-30, 30) };
      }
      this.platforms.push(p);
      if (chance(0.55)) for (let i = 0; i < 3; i++) this.items.push({ kind: 'coin', x: x + (i - 1) * 55, y: y - 95 });
      // a side route: a second platform far from the path, often with a star
      if (W > 1000 && chance(0.42 - k * 0.12)) {
        const off = Math.min(W / 2, reach * 1.6 + 120) * pick([-1, 1]), sx = clamp(((x + off + rand(-80, 80)) % W + W) % W, 100, W - 100);
        this.platforms.push({ kind: place.base, type: 'base', x: sx, y: y + rand(-30, 30), w: rand(150, 200) });
        if (chance(0.5)) this.items.push({ kind: 'star', x: sx, y: y - 110 });
      }
      if (y < this.nextRocketY) { this.items.push({ kind: h > 140 && chance(0.6) ? 'ufo' : 'rocket', x: clamp(x + rand(-260, 260), 80, W - 80), y: y - 120 }); this.nextRocketY = y - rand(32, 50) * PX_PER_M; }
      if (y < this.nextWhaleY) {
        if (h < SURFACE_M - 6) this.whales.push({ x: clamp((x + W / 2) % W, 260, W - 260), y: y - 40, used: false });
        this.nextWhaleY = y - rand(14, 22) * PX_PER_M;
      }
      if (y < this.nextGliderY) { this.items.push({ kind: 'glider', x: clamp(x + rand(-200, 200), 80, W - 80), y: y - 115 }); this.nextGliderY = y - rand(45, 70) * PX_PER_M; }
      if (y < this.nextHoleY) { this.holes.push({ x: clamp((x + W / 2) % W, 160, W - 160), y: y - 90 }); this.nextHoleY = y - rand(18, 28) * PX_PER_M; }
      if (y < this.nextStormY && (h < 125 || h > 150)) { this.storms.push({ rock: h > 150, spin: rand(0, 6), x: clamp((x + W / 2) % W, 100, W - 100), y: y - 60, vx: pick([-1, 1]) * (h > 150 ? rand(70, 130) : rand(30, 70)) }); this.nextStormY = y - rand(7, 13) * PX_PER_M; }
    }
    // forget what is far below
    const bottom = this.camY + WORLD_H + 250;
    for (const key of ['platforms', 'items', 'storms', 'whales', 'holes']) this[key] = this[key].filter((p) => p.y < bottom && !p.gone);
  }

  down(w) { this.dir = w.x < this.worldW / 2 ? -1 : 1; }
  move(w) { if (this.dir) this.dir = w.x < this.worldW / 2 ? -1 : 1; }
  up() { this.dir = 0; }

  update(dt, t) {
    if (this.gone() || dt <= 0) return;
    this.fade(dt);
    const W = this.worldW;
    this.stun = Math.max(0, this.stun - dt);
    this.updateWind(dt);
    this.vx = damp(this.vx, this.dir * this.maxVx + (this.boost ? 0 : this.wind.dir * 170), this.turn, dt);
    this.px += this.vx * dt;
    if (this.px < -30) this.px += W + 60;
    if (this.px > W + 30) this.px -= W + 60;
    const prevY = this.py;
    if (this.boost) {
      this.vy = damp(this.vy, -1500, 6, dt);
      if (this.py <= this.boost.to) { this.boost = null; this.vy = -this.jump; }
    } else {
      this.vy += GRAVITY * (this.place.gravity || 1) * dt;
      if (this.glide > 0) { this.glide -= dt; if (this.vy > 210) this.vy = 210; }
    }
    this.py += this.vy * dt;

    this.updatePlatforms(dt, prevY);
    this.updateThings(dt, t);

    // camera follows upward only
    this.camY = Math.min(this.camY, this.py - WORLD_H * 0.45);
    const m = Math.max(0, Math.floor(-this.py / PX_PER_M));
    if (m > this.best) { this.best = m; this.stall = 0; this.helps = 0; } else this.stall += dt;
    if (this.stall > HELP_AFTER) this.sendHelp();
    this.score = this.best;
    const place = towerPlace(this.best);
    if (place !== this.place) {
      this.place = place;
      this.pops.push({ x: W / 2, y: this.camY + 260, text: `${place.name}!`, t: 2.2, color: '#ffe680' });
      if (place.from === SURFACE_M) { this.emit('minigame:splash'); this.burst(this.px, this.py, '#ffffff', 16, { left: 300, right: 300 }); }
    }
    if (this.record > 10 && !this.passed && this.best > this.record) {
      this.passed = true;
      this.popAt(W / 2, this.camY + 330, 'New best!', '#ffe680');
      this.emit('minigame:point');
    }
    if (this.best > 4) this.hint = this.wind.t > 0 ? 'Wind!' : place.name;
    this.fill();
    if (this.py > this.camY + WORLD_H + 80) this.finished = true;
  }

  /**
   * Side platforms can be too far from the next step of the climb. A fish that
   * gets no higher is offered a strong bubble on the way to the next platform.
   */
  sendHelp() {
    this.stall = 0;
    this.helps++;                      // every missed bubble is followed by a closer, stronger one
    const W = this.worldW, gap = (p) => { const d = p.x - this.px; return d > W / 2 ? d - W : d < -W / 2 ? d + W : d; };
    const floor = this.platforms.filter((p) => !p.help && p.y >= this.py).sort((a, b) => a.y - b.y)[0];
    if (!floor) return;
    const next = this.platforms.filter((p) => !p.help && p.y < floor.y - 90).sort((a, b) => b.y - a.y || Math.abs(gap(a)) - Math.abs(gap(b)))[0];
    const d = next ? gap(next) : 200, step = (d < 0 ? -1 : 1) * clamp(Math.abs(d) / 2, 130, 260) / Math.min(3, this.helps);
    for (const p of this.platforms) if (p.help) p.gone = true;
    const x = ((this.px + step) % W + W) % W;
    this.platforms.push({ kind: 'bubble', type: 'once', help: 1.2 + 0.15 * Math.min(4, this.helps), x: clamp(x, 60, W - 60), y: floor.y - 130, w: 110 });
    this.popAt(clamp(x, 160, W - 160), floor.y - 220, 'Hop on!', '#d6f6ff');
    this.emit('minigame:pop');
  }

  /** Gusts blow now and then above the waves (there is no wind in space). */
  updateWind(dt) {
    const w = this.wind;
    if (w.t > 0) { w.t -= dt; if (w.t <= 0) { w.dir = 0; w.next = rand(9, 16); } return; }
    if (this.best < SURFACE_M + 5 || this.best >= 130) return;
    w.next -= dt;
    if (w.next <= 0) { w.dir = pick([-1, 1]); w.t = 3; }
  }

  updatePlatforms(dt, prevY) {
    const W = this.worldW;
    for (const p of this.platforms) {
      if (p.vx) {
        p.x += p.vx * dt;
        if (p.x < 90 || p.x > W - 90) { p.vx = -p.vx; p.x = clamp(p.x, 90, W - 90); }
      }
      if (p.squash) p.squash = Math.max(0, p.squash - dt * 4);
      if (p.crumbling) { p.crumble = Math.min(1, (p.crumble || 0) + dt * 2.5); if (p.crumble >= 1) { p.crumbling = false; p.crumble = 0; p.away = REGROW; } }
      if (p.away) { p.away = Math.max(0, p.away - dt); continue; }
      if (this.boost) continue;
      const dx = Math.abs(this.px - p.x);
      // a crab: squash it from above, but don't bump into it from below
      if (p.crab && Math.abs(this.px - p.x - p.crab.x) < 62 && this.vy < 0 && this.stun <= 0 && this.py - 34 > p.y - 40 && this.py - 34 < p.y + 6) {
        this.knock('Pinch!');
      }
      if (this.vy <= 0 || p.crumbling || prevY > p.y || this.py < p.y || dx >= p.w / 2 + 26) continue;
      this.py = p.y;
      let v = this.jump;
      if (p.crab && Math.abs(this.px - p.x - p.crab.x) < 74) {
        this.burst(p.x + p.crab.x, p.y - 24, '#ff8a7a', 10, { left: 250, right: 250 });
        p.crab = null;
        this.squashed++;
        this.addCoins(CRAB_COINS);
        this.popAt(p.x, p.y - 70, `Squash! +${CRAB_COINS}`, '#ffe680');
        v *= 1.15;
      }
      if (p.spring && dx < 70) { p.spring = false; v *= 1.85; this.popAt(p.x, p.y - 60, 'Sproing!', '#ffc0d8'); }
      else if (p.type === 'spring') { v *= 1.5; p.squash = 1; this.popAt(p.x, p.y - 40, 'Boing!'); }
      if (p.type === 'crumble') p.crumbling = true;
      if (p.type === 'once') { if (p.help) p.gone = true; else p.away = REGROW; v *= p.help || 1.2; }
      this.vy = -v;
      this.emit(v > this.jump * 1.4 ? 'minigame:pop' : 'minigame:tick');
    }
  }

  updateThings(dt, t) {
    const y = this.py - 34, W = this.worldW;
    for (const it of this.items) {
      if (Math.hypot(it.x - this.px, it.y - y) > (it.kind === 'coin' ? 60 : 78)) continue;
      it.gone = true;
      if (LIFT[it.kind]) { this.boost = { kind: it.kind, to: this.py - LIFT[it.kind][1] * PX_PER_M }; this.popAt(this.px, y - 70, LIFT[it.kind][0], '#ffe680'); this.emit('minigame:splash'); continue; }
      if (it.kind === 'glider') { this.glide = GLIDE_TIME; this.popAt(this.px, y - 70, 'Glider!', '#bfefff'); this.emit('minigame:pop'); continue; }
      const n = it.kind === 'star' ? STAR_COINS : 1;
      this.addCoins(n);
      if (n > 1) this.popAt(it.x, it.y - 30, `+${n}`, '#ffe680');
      this.emit('minigame:point');
    }
    for (const w of this.whales) {
      if (w.used || this.boost || Math.abs(this.px - w.x) > 120 || Math.abs(y - (w.y - 30)) > 60) continue;
      w.used = true;
      this.boost = { kind: 'spout', to: this.py - 20 * PX_PER_M };
      this.popAt(w.x, w.y - 90, 'Whoosh!', '#bfefff');
      this.emit('minigame:splash');
    }
    for (const s of this.storms) {
      s.x += s.vx * dt;
      if (s.x < 90 || s.x > W - 90) { s.vx = -s.vx; s.x = clamp(s.x, 90, W - 90); }
      if (!this.boost && this.stun <= 0 && Math.abs(s.x - this.px) < 92 && Math.abs(s.y + 16 - y) < 62) this.knock(s.rock ? 'Bonk!' : 'Zap!');
    }
    for (const h of this.holes) {
      // pulls from the side; the middle spins the fish round and spits it out upwards
      const dx = h.x - this.px, dy = h.y - y, d = Math.hypot(dx, dy);
      if (this.boost || d > 430) continue;
      this.px += Math.sign(dx) * Math.min(Math.abs(dx), 190 * (1 - d / 430) * dt);
      if (d < 52 && !h.used) { h.used = true; this.px = W - this.px; this.vy = -this.jump * 1.3; this.popAt(this.px, y - 70, 'Wormhole!', '#d9b8ff'); this.emit('minigame:splash'); this.burst(this.px, y, '#d9b8ff', 14, { left: 260, right: 260 }); }
    }
  }

  /** A knock costs height, not the run: the fish loses its upward speed for a moment. */
  knock(text) {
    this.stun = 1.2;
    this.vy = Math.max(this.vy, 120);
    this.popAt(this.px, this.py - 100, text, '#ffb3b3');
    this.emit('minigame:bonk');
  }

  draw(ctx, t) {
    if (!this.platforms) return;
    const W = this.worldW, cam = this.camY, surface = -SURFACE_M * PX_PER_M;
    drawTowerBack(ctx, W, cam, surface, PX_PER_M, t);
    ctx.save();
    ctx.translate(0, -cam);
    // height markers every 10 m along the left edge
    const topM = Math.ceil(-cam / PX_PER_M / 10) * 10;
    ctx.textAlign = 'left';
    ctx.font = '900 24px ui-rounded, "Nunito", system-ui, sans-serif';
    ctx.lineWidth = 2; ctx.setLineDash([8, 14]);
    for (let mm = Math.max(10, topM - 30); mm <= topM + 10; mm += 10) {
      const y = -mm * PX_PER_M;
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(`${mm} m`, 14, y - 8);
    }
    ctx.setLineDash([]);
    if (this.record > 10) {
      const y = -this.record * PX_PER_M;
      ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = 6; ctx.setLineDash([26, 16]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ff8a3c'; ctx.fillRect(W - 270, y - 48, 250, 46);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '900 30px ui-rounded, "Nunito", system-ui, sans-serif'; ctx.fillText(`Best: ${this.record} m`, W - 145, y - 15);
    }
    for (const h of this.holes) drawBlackHole(ctx, h.x, h.y, t);
    for (const w of this.whales) drawWhale(ctx, w.x, w.y, t, w.used ? 1 : 0.35);
    for (const p of this.platforms) {
      if (p.type === 'floor') { ctx.fillStyle = '#e8cf95'; ctx.fillRect(-10, p.y, W + 20, 400); continue; }
      if (p.away > 0.6) continue;
      ctx.globalAlpha = p.away ? 0.4 : 1;
      drawTowerPlatform(ctx, p, t);
      ctx.globalAlpha = 1;
      if (p.spring) drawSpring(ctx, p.x, p.y, t);
      if (p.crab) drawCrab(ctx, p.x + p.crab.x, p.y, t);
    }
    for (const it of this.items) {
      if (it.kind === 'coin') drawTreasure(ctx, 'coin', it.x, it.y, 1.6, t);
      else if (it.kind === 'star') drawBonusStar(ctx, it.x, it.y, t);
      else if (it.kind === 'ufo') drawUfo(ctx, it.x, it.y, 0.95, t, false);
      else if (it.kind === 'glider') drawGlider(ctx, it.x, it.y, 0.7, 1, t);
      else drawRocket(ctx, it.x, it.y, 0.9 + Math.sin(t * 5) * 0.04, t, false);
    }
    for (const s of this.storms) if (s.rock) drawAsteroid(ctx, s.x, s.y, t * Math.sign(s.vx) + s.spin); else drawStormCloud(ctx, s.x, s.y, t);
    this.drawHero(ctx, t);
    this.drawBits(ctx);
    for (const p of this.pops) this.drawPop(ctx, p, 1.5);
    ctx.restore();
    if (this.wind.t > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const x = ((i * 331 + t * 1100 * this.wind.dir) % (W + 400) + W + 400) % (W + 400) - 200, y = 130 + i * 62; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 150, y); ctx.stroke(); }
    }
    // steering hints at the bottom corners
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '900 80px ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = this.dir === -1 ? 0.9 : 0.3; ctx.fillText('‹', 80, WORLD_H - 50);
    ctx.globalAlpha = this.dir === 1 ? 0.9 : 0.3; ctx.fillText('›', W - 80, WORLD_H - 50);
    ctx.globalAlpha = 1;
  }

  drawHero(ctx, t) {
    if (!this.fish) return;
    const x = this.px, y = this.py - 34;
    const roll = this.stun > 0.6 ? Math.sin(t * 24) * 0.5 : clamp(this.vy / 1400, -0.6, 0.6) * -0.6;
    if (this.boost?.kind === 'rocket') drawRocket(ctx, x, y + 46, 1.25, t, true);
    if (this.boost?.kind === 'ufo') drawUfo(ctx, x, y - 96, 1.2, t, true);
    if (this.glide > 0 && !this.boost && (this.glide > 2 || Math.sin(t * 16) > 0)) drawGlider(ctx, x, y - 62, 1.1, this.vx >= 0 ? 1 : -1, t);
    if (this.boost?.kind === 'spout') { ctx.fillStyle = 'rgba(225,248,255,0.85)'; for (let i = 0; i < 12; i++) { const p = (t * 2 + i / 12) % 1; ctx.beginPath(); ctx.arc(x + Math.sin(i * 5) * 36, y + 20 + p * 330, 30 - p * 14, 0, TAU); ctx.fill(); } }
    drawFishAt(ctx, this.hero, x, y, 1.25, this.vx >= 0 ? 1 : -1, t, { roll, tailSpeed: this.vy < 0 ? 16 : 8 });
    if (this.py < -SURFACE_M * PX_PER_M) {
      // out of the water: a helmet full of sea
      ctx.fillStyle = 'rgba(130,215,250,0.28)'; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, y, 74, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 58, 3.7, 4.5); ctx.stroke();
    }
  }
}
