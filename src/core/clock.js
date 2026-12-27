/**
 * Play clock: advances only while the page is visible and the loop is running.
 * Hunger, health, growth and eggs use play time (see docs/implementation-plan.md §3).
 * Wall-clock systems (treasures, breeding cooldowns) use Date.now() separately.
 */
export class Clock {
  constructor() {
    this.play = 0;        // accumulated play seconds this session
    this.last = null;     // last rAF timestamp (ms)
    this.running = true;
  }

  /** Returns the clamped frame delta in seconds. */
  tick(nowMs) {
    if (this.last === null) { this.last = nowMs; return 0; }
    let dt = (nowMs - this.last) / 1000;
    this.last = nowMs;
    if (!this.running) return 0;
    if (!(dt > 0)) return 0;
    if (dt > 0.25) dt = 0.25;
    this.play += dt;
    return dt;
  }

  pause() { this.running = false; }
  resume() { this.running = true; this.last = null; }
}
