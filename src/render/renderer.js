/**
 * Canvas renderer. World space: fixed height WORLD_H (900), width follows the
 * screen aspect ratio. Static art is cached into sprites per resize.
 */
import { tintBackdrop, tintKey } from './envArt.js';
import { WORLD_H, SAND_Y, THEMES, renderBackdrop, drawLightBands } from './background.js';
import { DECOR_ART } from './decorArt.js';
import { FISH_ART, palePalette, youngPalette, FISH_BOUNDS } from './fishArt.js';
import { distress, HUNGRY_AT, youthOf } from '../sim/fish.js';
import { setEyeScale } from './fishKit.js';
import { fishPalette, paintFish } from './geneArt.js';
import { TAU } from '../core/util.js';
import { drawSymptoms } from '../sim/illness.js';

import { SPECIES_BY_ID } from '../data/species.js';

const speciesOfFish = (f) => SPECIES_BY_ID[f.speciesId];
const SPRITE_PAD = 24;
const DECOR_SCALE = 1.3;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = new Map();
    this.themeId = 'lagoon';
    this.resize();
  }

  resize() {
    // the canvas's real displayed size: on phones innerWidth/innerHeight can be
    // stale for a moment after rotating, which would stretch everything
    const cssW = Math.max(1, Math.round(this.canvas.clientWidth || window.innerWidth));
    const cssH = Math.max(1, Math.round(this.canvas.clientHeight || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.cssW = cssW;
    this.cssH = cssH;
    this.scale = this.canvas.height / WORLD_H;           // world -> device px
    this.cssScale = cssH / WORLD_H;                      // world -> css px
    this.worldW = (cssW / cssH) * WORLD_H;
    this.backdrop = renderBackdrop(this.canvas.width, this.canvas.height, this.worldW, this.theme);
    this.sprites.clear();
  }

  /** True when the canvas is shown at a different size than it was set up for. */
  sizeChanged() {
    const w = Math.round(this.canvas.clientWidth), h = Math.round(this.canvas.clientHeight);
    return w > 0 && h > 0 && (Math.abs(w - this.cssW) > 1 || Math.abs(h - this.cssH) > 1);
  }

  get theme() { return THEMES[this.themeId] || THEMES.lagoon; }

  setTheme(id) {
    if (id === this.themeId || !THEMES[id]) return;
    this.themeId = id;
    this.backdrop = renderBackdrop(this.canvas.width, this.canvas.height, this.worldW, this.theme);
  }

  /** Convert a CSS-pixel point (e.g. pointer event) to world coordinates. */
  toWorld(cssX, cssY) {
    return { x: cssX / this.cssScale, y: cssY / this.cssScale };
  }

  decorPlacement(item) {
    const x = item.x * this.worldW;
    const y = SAND_Y + 10 + item.d * 72;
    const s = DECOR_SCALE * (item.scale || 1) * (0.9 + 0.18 * item.d);
    return { x, y, s };
  }

  /** Axis-aligned world-space box of a decoration (for taps and highlights). */
  decorBox(item) {
    const art = DECOR_ART[item.type];
    const { x, y, s } = this.decorPlacement(item);
    const w = art.w * s, h = art.h * s;
    return { x: x - w / 2, y: y - h, w, h, cx: x, by: y };
  }

  decorSprite(item, s) {
    const art = DECOR_ART[item.type];
    const key = `${item.type}|${item.seed}|${s.toFixed(3)}`;
    let sp = this.sprites.get(key);
    if (sp) return sp;
    const k = s * this.scale;
    const w = art.w + SPRITE_PAD * 2, h = art.h + SPRITE_PAD * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * k);
    c.height = Math.ceil(h * k);
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, (w / 2) * k, (art.h + SPRITE_PAD) * k);
    art.draw(g, 0, item.seed);
    sp = { canvas: c, w, h };
    this.sprites.set(key, sp);
    return sp;
  }

  drawDecor(ctx, item, t) {
    const art = DECOR_ART[item.type];
    if (!art) return;
    const { x, y, s } = this.decorPlacement(item);
    ctx.save();
    ctx.translate(x, y);
    if (item.flip) ctx.scale(-1, 1);
    if (art.sway) {
      ctx.scale(s, s);
      if (this.flow && art.h > 100 && !art.bubbles) ctx.transform(1, 0, (item.flip ? -1 : 1) * (0.34 + 0.05 * Math.sin(t * 3 + item.seed)), 1, 0, 0);
      art.draw(ctx, t, item.seed);
    } else {
      const sp = this.decorSprite(item, s);
      ctx.drawImage(sp.canvas, -(sp.w / 2) * s, -(art.h + SPRITE_PAD) * s, sp.w * s, sp.h * s);
    }
    ctx.restore();
  }

  drawFish(ctx, fish, t, opts = {}) {
    const m = fish.m;
    const sp = fish.species || speciesOfFish(fish);
    const art = FISH_ART[sp.art];
    if (!art) return;
    const dis = distress(fish);
    const youth = youthOf(fish);
    const look = fishPalette(sp, fish), key = look.key;
    let pal = look.pal;
    // young fish: pastel colours that deepen as they grow; full colour only as adults
    if (youth > 0) pal = youngPalette(pal, key, 0.15 + 0.3 * youth);
    pal = palePalette(pal, key + '|y' + Math.round(youth * 10), opts.dead ? 1 : dis);
    const s = m.size * 0.9 * (1 + m.pulse * 0.08);
    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    else if (m.dim) ctx.globalAlpha = 0.35;
    // unwell fish sink a little lower and bob less
    // young fish bob more and wobble as they swim
    const bob = Math.sin(t * 1.7 + m.bobPhase) * (2.2 + 3 * youth) * (1 - dis * 0.7);
    const wobble = Math.sin(t * 6 + m.bobPhase) * 0.09 * youth;
    ctx.translate(m.x, m.y + bob + dis * 6 + (m.trickY || 0));
    const upright = sp.swim === 'upright';
    ctx.rotate(m.tilt * m.facing * (upright ? 0.25 : 1) + (opts.roll || 0) + (m.roll || 0) + wobble);
    // turning: the body narrows to about half width (never a paper-thin sliver)
    // and squashes a touch, so it reads as a round body rotating towards you
    const turn = Math.min(1, Math.abs(m.face));
    const fx = Math.sign(m.face || 1) * (0.55 + 0.45 * turn);
    const fy = 1 - 0.06 * (1 - turn);
    ctx.scale(fx * s * (m.trickSX || 1), fy * s * (opts.flipY || 1));
    setEyeScale(1 + 0.45 * youth);
    ctx.save();
    paintFish(ctx, sp, pal, {
      tail: Math.sin(m.tailPhase) * 0.32 * (1 - dis * 0.5) * (opts.dead ? 0 : 1),
      fin: m.finPhase,
      phase: m.tailPhase,
      blink: opts.dead ? 1 : m.blink,
      t,
      sad: opts.dead ? 0 : dis,
      puff: m.puff || 0,
      gape: m.gape || 0,
      happy: (fish.happiness ?? 60) >= 70,
    }, fish, (1 - 0.5 * youth) * (1 - 0.5 * (opts.dead ? 1 : dis)));
    ctx.restore();
    setEyeScale(1);
    if (fish.illness) drawSymptoms(ctx, fish, FISH_BOUNDS[sp.art] || { rx: 50, ry: 35 }, t);
    if (sp.crown) drawCrown(ctx, FISH_BOUNDS[sp.art] || { rx: 50, ry: 35 }, t);
    ctx.restore();
    if ((sp.rarity === 'legendary' || sp.rarity === 'mythic') && !opts.dead) drawTwinkles(ctx, m, FISH_BOUNDS[sp.art] || { rx: 50, ry: 35 }, s, t, sp.rarity === 'mythic');
  }

  drawSelection(ctx, fish, t) {
    const m = fish.m;
    const b = FISH_BOUNDS[speciesOfFish(fish).art] || { rx: 50, ry: 35 };
    const s = m.size * 0.9;
    const pulse = 1 + Math.sin(t * 4) * 0.04;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 20;
    ctx.beginPath();
    ctx.ellipse(0, 0, (b.rx * s + 14) * pulse, (b.ry * s + 12) * pulse, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  /** Small thought bubble above fish that need attention. */
  drawIndicator(ctx, fish, t) {
    const weak = fish.health < 40 || !!fish.illness;
    const hungry = fish.hunger >= HUNGRY_AT;
    const sad = (fish.happiness ?? 60) < 35;
    const m = fish.m;
    if (!weak && !hungry && !sad && !m.badHome) return;
    const b = FISH_BOUNDS[speciesOfFish(fish).art] || { ry: 35 };
    const x = m.x + m.facing * 8;
    const y = m.y - b.ry * m.size * 0.9 - 26 + Math.sin(t * 3 + m.bobPhase) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-6, 18, 4, 0, TAU);
    ctx.arc(-9, 25, 2.4, 0, TAU);
    ctx.fill();
    if (m.badHome) {
      // the wrong home: a little red house
      ctx.fillStyle = '#ff5d5d';
      ctx.beginPath(); ctx.moveTo(-9.5, -0.5); ctx.lineTo(0, -9.5); ctx.lineTo(9.5, -0.5); ctx.closePath(); ctx.fill();
      ctx.fillRect(-6.5, -1, 13, 9);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, 2.5, 4, 5.5);
    } else if (weak) {
      ctx.fillStyle = '#ff5d5d';
      ctx.fillRect(-2.5, -9, 5, 11);
      ctx.beginPath();
      ctx.arc(0, 6.5, 3, 0, TAU);
      ctx.fill();
    } else if (!hungry) {
      // unhappy: a little blue frowny face
      ctx.fillStyle = '#5b8fd6';
      ctx.beginPath(); ctx.arc(-4.5, -3, 2.2, 0, TAU); ctx.arc(4.5, -3, 2.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5b8fd6';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 8, 6, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = '#ff9a3c';
      for (const [fx, fy, r] of [[-5, -3, 4], [4, -5, 3.5], [1, 4, 4]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** The background picture in the colours of this tank's water, kept until something changes. */
  tintedBackdrop(env) {
    const key = tintKey(env);
    if (key === 'normal|shallow') return this.backdrop;
    if (this.tinted?.key !== key || this.tinted.from !== this.backdrop) {
      const c = document.createElement('canvas'); c.width = this.backdrop.width; c.height = this.backdrop.height;
      const g = c.getContext('2d'); g.drawImage(this.backdrop, 0, 0); tintBackdrop(g, env, c.width, c.height);
      this.tinted = { key, from: this.backdrop, canvas: c };
    }
    return this.tinted.canvas;
  }

  render(scene, t) {
    const ctx = this.ctx;
    this.flow = scene.game?.state?.env?.current === 'strong';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.tintedBackdrop(scene.game?.state?.env), 0, 0);
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    drawLightBands(ctx, t, this.worldW, this.theme);
    scene.particles.drawMotes(ctx);

    for (const item of scene.decorSorted) this.drawDecor(ctx, item, t);
    for (const fn of scene.game?.drawAfterDecor || []) fn(ctx, t);
    for (const fn of scene.game?.drawBehindFish || []) fn(ctx, t);
    scene.treasures?.draw(ctx, t);
    scene.food?.draw(ctx);

    for (const d of scene.dying || []) {
      const k = Math.min(1, d.t / 1.2);
      this.drawFish(ctx, d.fish, t, { dead: true, alpha: Math.max(0, 1 - d.t / 4), flipY: 1 - 2 * k, roll: 0 });
    }

    let selected = null;
    for (const f of scene.fish) {
      if (f.id === scene.selectedId) selected = f;
      this.drawFish(ctx, f, t);
    }
    for (const fn of scene.game?.drawAboveFish || []) fn(ctx, t);
    const sceneGame = scene.game?.minigames?.active?.constructor.scene;
    if (!sceneGame) scene.game?.daynight?.drawLighting(ctx, this.worldW, scene, t);
    if (selected) this.drawSelection(ctx, selected, t);
    for (const f of scene.fish) this.drawIndicator(ctx, f, t);

    scene.particles.drawBubbles(ctx);
    if (!sceneGame) for (const fn of scene.game?.drawOnGlass || []) fn(ctx, t);
    scene.treasures?.drawOverlay(ctx, t);
    // full-screen minigames draw last, over everything in the tank
    if (sceneGame) scene.game.minigames.active.draw(ctx, t);
  }
}

/** A little coral-and-gold crown above the head (mythic royals). Local fish coordinates. */
function drawCrown(ctx, b, t) {
  ctx.save();
  ctx.translate(b.rx * 0.28, -b.ry * 0.92);
  ctx.rotate(-0.12);
  ctx.fillStyle = '#ffcf3a';
  ctx.beginPath();
  ctx.moveTo(-13, 6); ctx.lineTo(-14, -6); ctx.lineTo(-7, 0); ctx.lineTo(0, -10); ctx.lineTo(7, 0); ctx.lineTo(14, -6); ctx.lineTo(13, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e89a1a';
  ctx.fillRect(-13, 3, 26, 3);
  const glow = 0.6 + 0.4 * Math.sin(t * 3);
  for (const [x, y, c] of [[-14, -6, '#ff5d8f'], [0, -10, '#5fd8ff'], [14, -6, '#ff5d8f']]) {
    ctx.fillStyle = c; ctx.globalAlpha = glow; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Twinkling stars around legendary (gold) and mythic (rainbow) fish. World coordinates. */
function drawTwinkles(ctx, m, b, s, t, mythic) {
  const n = mythic ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const ph = t * 0.9 + i * (TAU / n) + m.bobPhase;
    const tw = Math.max(0, Math.sin(t * 2.6 + i * 1.9 + m.bobPhase));
    if (tw < 0.1) continue;
    const x = m.x + Math.cos(ph) * (b.rx * s + 10), y = m.y + Math.sin(ph) * (b.ry * s + 8);
    const r = (mythic ? 6 : 5) * tw;
    ctx.fillStyle = mythic ? `hsla(${(t * 80 + i * 90) % 360}, 95%, 75%, ${tw})` : `rgba(255,230,120,${tw})`;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const an = (k / 8) * TAU, rr = k % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    ctx.closePath(); ctx.fill();
  }
}
