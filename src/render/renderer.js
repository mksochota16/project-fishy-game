/**
 * Canvas renderer. World space: fixed height WORLD_H (900), width follows the
 * screen aspect ratio. Static art is cached into sprites per resize.
 */
import { WORLD_H, SAND_Y, renderBackdrop, drawLightBands } from './background.js';
import { DECOR_ART } from './decorArt.js';
import { FISH_ART, paletteFor } from './fishArt.js';

const SPRITE_PAD = 24;
const DECOR_SCALE = 1.3;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = new Map();
    this.resize();
  }

  resize() {
    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.cssW = cssW;
    this.cssH = cssH;
    this.scale = this.canvas.height / WORLD_H;           // world -> device px
    this.cssScale = cssH / WORLD_H;                      // world -> css px
    this.worldW = (cssW / cssH) * WORLD_H;
    this.backdrop = renderBackdrop(this.canvas.width, this.canvas.height, this.worldW);
    this.sprites.clear();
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
      art.draw(ctx, t, item.seed);
    } else {
      const sp = this.decorSprite(item, s);
      ctx.drawImage(sp.canvas, -(sp.w / 2) * s, -(art.h + SPRITE_PAD) * s, sp.w * s, sp.h * s);
    }
    ctx.restore();
  }

  drawFish(ctx, fish, t) {
    const m = fish.m;
    const art = FISH_ART[fish.species.art];
    if (!art) return;
    const pal = paletteFor(fish.species, fish.variant);
    const s = m.size * 0.9;
    ctx.save();
    ctx.translate(m.x, m.y + Math.sin(t * 1.7 + m.bobPhase) * 2.2);
    ctx.rotate(m.tilt * m.facing);
    // cartoon turn: squash horizontally through zero, never fully invisible
    const fx = Math.sign(m.face || 1) * Math.max(0.12, Math.abs(m.face));
    ctx.scale(fx * s, s);
    art(ctx, pal, {
      tail: Math.sin(m.tailPhase) * 0.32,
      fin: m.finPhase,
      blink: m.blink,
      t,
      puff: fish.puff || 0,
    });
    ctx.restore();
  }

  render(scene, t) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.backdrop, 0, 0);
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    drawLightBands(ctx, t, this.worldW);
    scene.particles.drawMotes(ctx);

    for (const item of scene.decorSorted) this.drawDecor(ctx, item, t);
    for (const f of scene.fish) this.drawFish(ctx, f, t);

    scene.particles.drawBubbles(ctx);
  }
}
