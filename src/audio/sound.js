/**
 * All audio is synthesised with Web Audio: no sound files.
 *  - Sound effects: plops, chimes and pops for game actions.
 *  - Ambience: soft filtered-noise water with occasional bubble blips.
 *  - Music: a slow, gentle generative melody over a warm pad (pentatonic,
 *    so it never sounds wrong).
 * The context is created/resumed on the first tap (required on iOS) and
 * suspended while the page is hidden.
 */

const PENTA = [0, 2, 4, 7, 9];          // major pentatonic steps
const ROOT = 57;                         // A3
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class Sound {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
    this.musicOn = true;
    this.musicPaused = false; // a rhythm game is playing its own beat
    this.lastPlayed = {};
    this.musicTimer = null;
    this.ambientTimer = null;
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else this.ctx.resume();
    });
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.gain(0.55, this.master);
      this.musicBus = this.gain(0, this.master);
      this.ambBus = this.gain(0, this.master);
      // short echo shared by music & chimes for a watery feel
      this.echo = this.ctx.createDelay(1);
      this.echo.delayTime.value = 0.32;
      const fb = this.gain(0.28, this.echo);
      this.echo.connect(fb);
      const wet = this.gain(0.22, this.master);
      this.echo.connect(wet);
      this.startAmbience();
      this.startMusic();
      this.apply();
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
  }

  gain(v, dest) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    if (dest) g.connect(dest);
    return g;
  }

  setEnabled({ sfx, music }) {
    if (sfx !== undefined) this.sfxOn = !!sfx;
    if (music !== undefined) this.musicOn = !!music;
    this.apply();
  }

  /** Hush the background melody (rhythm games) or bring it back. */
  pauseMusic(on) {
    this.musicPaused = !!on;
    this.apply();
  }

  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(this.sfxOn ? 0.55 : 0, t, 0.05);
    this.ambBus.gain.setTargetAtTime(this.sfxOn ? 0.05 : 0, t, 0.6);
    const music = this.musicOn && !this.musicPaused;
    this.musicBus.gain.setTargetAtTime(music ? 0.16 : 0, t, this.musicPaused ? 0.12 : 0.8);
  }

  // ---------- building blocks ----------

  /** A single enveloped oscillator note. */
  tone(freq, { type = 'sine', at = 0, dur = 0.25, vol = 0.3, attack = 0.005, slideTo = null, bus = null, echo = false } = {}) {
    const c = this.ctx;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus || this.sfxBus);
    if (echo) g.connect(this.echo);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noiseBuffer() {
    if (this._noise) return this._noise;
    const c = this.ctx;
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this._noise = b;
    return b;
  }

  /** Avoid machine-gun repeats of the same effect. */
  ready(name, gapMs) {
    const now = performance.now();
    if (now - (this.lastPlayed[name] || 0) < gapMs) return false;
    this.lastPlayed[name] = now;
    return true;
  }

  // ---------- effects ----------

  play(name) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const fx = FX[name];
    if (fx && this.ready(name, fx.gap ?? 60)) fx.play(this);
  }

  // ---------- ambience ----------

  startAmbience() {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.gain(140);
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    src.connect(lp);
    lp.connect(this.ambBus);
    src.start();
    lfo.start();
    const blip = () => {
      if (this.sfxOn && c.state === 'running') {
        const f = 500 + Math.random() * 700;
        this.tone(f, { dur: 0.09, vol: 0.05, slideTo: f * 1.8, bus: this.ambBus.gain.value > 0 ? this.sfxBus : this.ambBus });
      }
      this.ambientTimer = setTimeout(blip, 1800 + Math.random() * 4500);
    };
    blip();
  }

  // ---------- music ----------

  startMusic() {
    const beat = 0.75; // seconds per step (slow and calm)
    let step = 0;
    let deg = 2;
    const chords = [0, 5, 3, 4]; // I – vi – IV – V in pentatonic-friendly roots
    const chordRoot = [0, 9, 5, 7];
    const tick = () => {
      if (this.musicOn && !this.musicPaused && this.ctx.state === 'running') {
        const bar = Math.floor(step / 8) % chords.length;
        // pad: soft triad every 8 steps
        if (step % 8 === 0) {
          const r = ROOT + chordRoot[bar] - 12;
          for (const iv of [0, 7, 16]) {
            this.tone(midi(r + iv), { type: 'triangle', dur: beat * 8.5, vol: 0.06, attack: 1.2, bus: this.musicBus });
          }
        }
        // melody: wandering pentatonic notes with rests
        if (Math.random() < (step % 2 === 0 ? 0.7 : 0.3)) {
          deg = Math.max(0, Math.min(9, deg + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
          const n = ROOT + 12 + PENTA[deg % 5] + 12 * Math.floor(deg / 5);
          this.tone(midi(n), { type: 'sine', dur: beat * 1.8, vol: 0.12, attack: 0.02, bus: this.musicBus, echo: true });
        }
        // gentle low pluck on the beat
        if (step % 4 === 0) this.tone(midi(ROOT + chordRoot[bar] - 24), { type: 'sine', dur: beat * 2, vol: 0.1, bus: this.musicBus });
      }
      step++;
      this.musicTimer = setTimeout(tick, beat * 1000);
    };
    tick();
  }
}

/** Fish says: one note per spot (a major chord, so every sequence sounds like a tune). */
export const SPOT_NOTES = [69, 73, 76, 81];
const spotNote = (n) => ({ gap: 60, play: (s) => {
  s.tone(midi(n), { type: 'triangle', dur: 0.32, vol: 0.2, echo: true });
  s.tone(midi(n + 12), { dur: 0.18, vol: 0.05 });
} });
const drum = (vol) => ({ gap: 60, play: (s) => s.tone(170, { dur: 0.16, vol, slideTo: 55 }) });

/** Effect recipes. `gap` = minimum ms between repeats. */
const FX = {
  note0: spotNote(SPOT_NOTES[0]), note1: spotNote(SPOT_NOTES[1]), note2: spotNote(SPOT_NOTES[2]), note3: spotNote(SPOT_NOTES[3]),
  beat: { gap: 60, play: (s) => { drum(0.4).play(s); s.tone(660, { type: 'triangle', dur: 0.05, vol: 0.05 }); } },
  beatStrong: { gap: 60, play: (s) => { drum(0.55).play(s); s.tone(880, { type: 'triangle', dur: 0.08, vol: 0.1 }); } },
  plop: { gap: 90, play: (s) => {
    const f = 380 + Math.random() * 120;
    s.tone(f, { dur: 0.16, vol: 0.22, slideTo: f * 0.45 });
    s.tone(f * 2.4, { at: 0.02, dur: 0.06, vol: 0.06 });
  } },
  eat: { gap: 140, play: (s) => s.tone(900 + Math.random() * 300, { dur: 0.07, vol: 0.08, slideTo: 1400 }) },
  coin: { gap: 50, play: (s) => {
    s.tone(1318, { type: 'triangle', dur: 0.12, vol: 0.18 });
    s.tone(1760, { type: 'triangle', at: 0.07, dur: 0.25, vol: 0.16, echo: true });
  } },
  pearl: { gap: 80, play: (s) => {
    for (const [i, f] of [1568, 1976, 2349].entries()) s.tone(f, { at: i * 0.06, dur: 0.35, vol: 0.12, echo: true });
  } },
  item: { gap: 80, play: (s) => {
    s.tone(660, { type: 'triangle', dur: 0.1, vol: 0.18 });
    s.tone(990, { type: 'triangle', at: 0.06, dur: 0.2, vol: 0.14, echo: true });
  } },
  buy: { gap: 200, play: (s) => {
    for (const [i, f] of [784, 988, 1175, 1568].entries()) s.tone(f, { type: 'triangle', at: i * 0.07, dur: 0.22, vol: 0.15, echo: i === 3 });
  } },
  splash: { gap: 200, play: (s) => {
    const c = s.ctx, t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = s.noiseBuffer();
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, t);
    bp.frequency.exponentialRampToValueAtTime(400, t + 0.4);
    const g = s.gain(0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(bp); bp.connect(g); g.connect(s.sfxBus);
    src.start(t); src.stop(t + 0.5);
    for (let i = 0; i < 4; i++) s.tone(500 + Math.random() * 500, { at: 0.1 + i * 0.07, dur: 0.08, vol: 0.06, slideTo: 1400 });
  } },
  levelup: { gap: 500, play: (s) => {
    const notes = [0, 4, 7, 12, 16, 19, 24];
    notes.forEach((n, i) => s.tone(midi(69 + n), { type: 'triangle', at: i * 0.08, dur: 0.4, vol: 0.14, echo: true }));
  } },
  hatch: { gap: 300, play: (s) => {
    s.tone(1200, { dur: 0.05, vol: 0.12 });
    s.tone(1500, { at: 0.06, dur: 0.05, vol: 0.12 });
    [72, 76, 79, 84].forEach((n, i) => s.tone(midi(n), { at: 0.18 + i * 0.08, dur: 0.3, vol: 0.12, echo: true }));
  } },
  love: { gap: 400, play: (s) => {
    s.tone(midi(76), { type: 'sine', dur: 0.35, vol: 0.14, echo: true });
    s.tone(midi(81), { type: 'sine', at: 0.16, dur: 0.5, vol: 0.14, echo: true });
  } },
  goal: { gap: 400, play: (s) => {
    [0, 7, 12, 16].forEach((n, i) => s.tone(midi(72 + n), { type: 'triangle', at: i * 0.1, dur: 0.5, vol: 0.13, echo: true }));
  } },
  click: { gap: 40, play: (s) => s.tone(660, { type: 'triangle', dur: 0.05, vol: 0.07 }) },
  tick: { gap: 60, play: (s) => s.tone(520, { dur: 0.05, vol: 0.08, slideTo: 760 }) },
  squeak: { gap: 170, play: (s) => { const f = 900 + Math.random() * 500; s.tone(f, { type: 'sine', dur: 0.09, vol: 0.05, slideTo: f * 1.5 }); } },
  sad: { gap: 1000, play: (s) => {
    s.tone(midi(64), { type: 'triangle', dur: 0.5, vol: 0.12 });
    s.tone(midi(60), { type: 'triangle', at: 0.35, dur: 0.8, vol: 0.12 });
  } },
  warn: { gap: 800, play: (s) => s.tone(midi(67), { type: 'triangle', dur: 0.25, vol: 0.1, slideTo: midi(62) }) },
  // Bella: "woof woof", two short barks (a growly falling voice through a soft filter, plus a breathy puff)
  woof: { gap: 500, play: (s) => {
    const c = s.ctx, t0 = c.currentTime;
    for (const [at, f0, len] of [[0, 420, 0.16], [0.24, 380, 0.2]]) {
      const t = t0 + at;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + len);
      lp.Q.value = 4;
      const g = s.gain(0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.32, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      lp.connect(g); g.connect(s.sfxBus);
      for (const [type, mul] of [['sawtooth', 1], ['square', 0.5]]) {
        const o = c.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0 * mul, t);
        o.frequency.exponentialRampToValueAtTime(f0 * mul * 0.42, t + len);
        o.connect(lp);
        o.start(t); o.stop(t + len + 0.02);
      }
      const n = c.createBufferSource();
      n.buffer = s.noiseBuffer();
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      const ng = s.gain(0);
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      n.connect(bp); bp.connect(ng); ng.connect(s.sfxBus);
      n.start(t); n.stop(t + 0.1);
    }
  } },
};
