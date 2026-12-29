/**
 * Fish hospital: illnesses, symptoms and medicine.
 *
 * Illness only develops while the game is open, from neglect (long hunger,
 * a dirty tank) or, rarely, bad luck. An ill fish loses health slowly down
 * to 30 and is unhappy, but illness never kills a fish on its own.
 * One dose of medicine (Shop > Food & care) cures any illness; the seahorse
 * nurse helper can give it automatically.
 */
import { chance, rand } from '../core/rng.js';
import { TAU } from '../core/util.js';
import { HUNGRY_AT } from './fish.js';

export const ILLNESSES = {
  finrot: { name: 'Fin rot', symptom: 'Ragged, sore fins', cause: 'Comes from going hungry for too long or a very dirty tank.' },
  spots: { name: 'Spotty itch', symptom: 'White spots on the skin', cause: 'Comes from a dirty tank. Keep the glass clean!' },
  hiccups: { name: 'Bubble hiccups', symptom: 'Hiccups out bubbles and makes no treasure', cause: 'Just bad luck now and then.' },
};

export const MEDICINE = { name: 'Fish medicine', pack: 3, price: { coins: 60 }, level: 3, desc: 'Sea-salt drops that cure any illness. One dose per fish.' };

const MIN_HEALTH = 30;
const DRAIN_PER_MIN = 2.5;

/** Chance per play-minute of catching each illness. */
export function illnessRisk(f, state) {
  const clean = state.cleanliness ?? 100;
  const happyFactor = (f.happiness ?? 60) >= 70 ? 0.5 : 1;
  return {
    finrot: ((f.hunger >= HUNGRY_AT + 20 ? 0.04 : 0) + (clean < 30 ? 0.015 : 0)) * happyFactor,
    spots: (clean < 40 ? ((40 - clean) / 40) * 0.03 : 0) * happyFactor,
    hiccups: 0.0005,
  };
}

/** Advance illness for one fish by `dt` play seconds. Returns the illness id if it just started. */
export function updateIllness(f, state, dt, now = Date.now()) {
  if (f.illness) {
    if (f.health > MIN_HEALTH) f.health = Math.max(MIN_HEALTH, f.health - DRAIN_PER_MIN * (dt / 60));
    return null;
  }
  if (f.growth < 0.05) return null; // newborns are protected
  const risk = illnessRisk(f, state);
  for (const id of Object.keys(risk)) {
    if (risk[id] > 0 && chance(risk[id] * (dt / 60))) {
      f.illness = { id, since: now };
      return id;
    }
  }
  return null;
}

export class Hospital {
  constructor(game) {
    this.game = game;
    game.hospital = this;
    game.systems.push(this);
    this.checkT = 0;
    this.hics = [];
  }

  get state() { return this.game.state; }

  medicineFor() { return (this.state.medicine || 0) > 0; }

  buyMedicine() {
    const tank = this.game.tank;
    const why = tank.cannotAfford(MEDICINE.price, MEDICINE.level);
    if (why) return tank.fail(why);
    tank.pay(MEDICINE.price);
    this.state.medicine = (this.state.medicine || 0) + MEDICINE.pack;
    this.game.toasts.show(`Bought ${MEDICINE.pack} doses of medicine. Use the Treat button on a sick fish.`, { icon: 'heart', tone: 'good', kind: 'quiet' });
    this.game.events.emit('medicine:bought');
    this.game.events.emit('save:request');
    return true;
  }

  /** Give one dose. Returns true when the fish was cured. */
  treat(f, { by = 'player' } = {}) {
    if (!f?.illness) return false;
    if (!this.medicineFor()) {
      if (by === 'player') this.game.toasts.show('No medicine left. Buy some in Shop > Food & care.', { icon: 'warn', tone: 'warn', kind: 'answer' });
      return false;
    }
    this.state.medicine--;
    const name = ILLNESSES[f.illness.id]?.name || 'illness';
    f.illness = null;
    f.health = Math.min(100, f.health + 15);
    f.m.pulse = 1;
    for (let k = 0; k < 6; k++) this.game.particles.spawnBubble(f.m.x + rand(-20, 20), f.m.y, rand(2, 4), k * 0.05);
    this.state.stats.treated = (this.state.stats.treated || 0) + 1;
    this.game.toasts.show(by === 'nurse' ? `The seahorse nurse cured ${f.name}'s ${name.toLowerCase()}.` : `${f.name} is feeling better!`, { icon: 'heart', tone: 'good', kind: by === 'nurse' ? 'news' : 'quiet', fish: f });
    this.game.events.emit('fish:cured', f);
    this.game.events.emit('save:request');
    return true;
  }

  update(dt, simDt) {
    const st = this.state;
    if (!st || simDt <= 0 || this.game.careHidden) return;
    this.checkT += simDt;
    const step = this.checkT >= 5 ? this.checkT : 0;
    if (step) this.checkT = 0;
    for (const f of st.fish) {
      if (f.illness) updateIllness(f, st, simDt);
      else if (step) {
        const id = updateIllness(f, st, step);
        if (id) {
          this.game.toasts.show(`${f.name} looks unwell: ${ILLNESSES[id].name.toLowerCase()}. Tap them to treat it.`, { icon: 'warn', tone: 'warn', topic: 'ill', fish: f });
          this.game.events.emit('fish:ill', f, id);
        }
      }
      // hiccup bubbles
      if (f.illness?.id === 'hiccups') {
        f.m.hicT = (f.m.hicT ?? rand(1, 3)) - dt;
        if (f.m.hicT <= 0) {
          f.m.hicT = rand(2, 4.5);
          f.m.vy -= 40;
          this.game.particles.spawnBubble(f.m.x + f.m.facing * 30 * f.m.size, f.m.y - 6, 6, 0);
          this.hics.push({ x: f.m.x, y: f.m.y - 40 * f.m.size, t: 0 });
        }
      }
    }
    for (let i = this.hics.length - 1; i >= 0; i--) {
      const h = this.hics[i];
      h.t += dt;
      h.y -= 20 * dt;
      if (h.t > 1.2) this.hics.splice(i, 1);
    }
  }
}

/** Symptoms drawn over the fish, in its local coordinates (b = body bounds). */
export function drawSymptoms(ctx, f, b, t) {
  const id = f.illness?.id;
  if (!id) return;
  if (id === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = ((i * 37) % 100) / 100 * b.rx * 1.2 - b.rx * 0.65;
      const y = ((i * 53) % 100) / 100 * b.ry * 1.0 - b.ry * 0.5;
      ctx.beginPath(); ctx.arc(x, y, 2.2 + (i % 3) * 0.6, 0, TAU); ctx.fill();
    }
  } else if (id === 'finrot') {
    // frayed, discoloured tail edge
    ctx.strokeStyle = 'rgba(120,70,50,0.75)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const x0 = -b.rx * 0.85;
    for (let i = -2; i <= 2; i++) {
      const y = i * b.ry * 0.28;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - 8 - Math.abs(i) * 2, y + Math.sin(t * 3 + i) * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(140,90,60,0.35)';
    ctx.beginPath(); ctx.ellipse(x0 + 4, 0, 8, b.ry * 0.6, 0, 0, TAU); ctx.fill();
  }
}
