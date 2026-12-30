/**
 * Where the on-screen buttons cover the tank, in world coordinates. Fish avoid
 * these places (see behaviour.js), so they are easier to tap.
 */
const PARTS = '.topbar, .settings-btn, .news-btn, .tools, .nav';
const MARGIN = 8;
const HIDDEN = ['minigame', 'decorating', 'sponging']; // body classes that hide the buttons

export class UiZones {
  constructor(game) {
    this.game = game;
    this.rects = [];
    this.wait = 0;
    game.events.on('view:resized', () => { this.wait = 0; });
    game.systems.push(this);
  }

  /** Buttons come and go (new ones unlock, numbers get longer), so look again every second. */
  update(dt) {
    this.wait -= dt;
    if (this.wait <= 0) { this.wait = 1; this.measure(); }
  }

  measure() {
    if (this.hidden) return; // the buttons come back to the same places
    const k = this.game.renderer.cssScale || 1;
    this.rects = [...document.querySelectorAll(PARTS)].map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ x0: r.left / k - MARGIN, y0: r.top / k - MARGIN, x1: r.right / k + MARGIN, y1: r.bottom / k + MARGIN }));
  }

  get hidden() { return HIDDEN.some((c) => document.body.classList.contains(c)); }

  /** The covered places right now; none while the buttons are hidden. */
  get list() { return this.hidden ? [] : this.rects; }

  /** Where "Collect all" is when it shows. */
  get collect() {
    const e = document.querySelector('.collect-all'), k = this.game.renderer.cssScale || 1;
    if (!e?.offsetWidth) return null;
    const x = e.offsetLeft / k, w = Math.max(e.offsetWidth, 150) / 2 / k; // its text gets longer
    return { x0: x - w - MARGIN, x1: x + w + MARGIN, y0: e.offsetTop / k - MARGIN, y1: (e.offsetTop + e.offsetHeight) / k + MARGIN };
  }
}
