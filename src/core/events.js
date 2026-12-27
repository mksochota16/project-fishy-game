/** Tiny event emitter used to connect simulation events to UI, sound and progression. */
export class Events {
  constructor() { this.map = new Map(); }
  on(name, fn) {
    if (!this.map.has(name)) this.map.set(name, new Set());
    this.map.get(name).add(fn);
    return () => this.map.get(name).delete(fn);
  }
  /** Like emit, but stops at the first handler that returns true; returns whether one did. */
  handle(name, ...args) {
    const set = this.map.get(name);
    if (set) for (const fn of [...set]) if (fn(...args) === true) return true;
    return false;
  }
  emit(name, ...args) {
    const set = this.map.get(name);
    if (set) for (const fn of [...set]) fn(...args);
  }
}
