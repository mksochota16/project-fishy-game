/**
 * Fish movement: goal-based wandering with smooth steering, so every fish feels
 * individual and never loops mechanically.
 *
 * Each fish picks a target point, cruises toward it with its own speed and
 * agility, occasionally idles/hovers, and turns around with a cartoon flip.
 * Food seeking (milestone 2) plugs in by overriding the target.
 */
import { rand, chance } from '../core/rng.js';
import { clamp, approach, damp } from '../core/util.js';
import { SAND_Y } from '../render/background.js';

export const SWIM_TOP = 70;
export const SWIM_BOTTOM = SAND_Y - 35;

/** Create the transient motion state for a fish (not saved). */
export function createMotion(worldW, size) {
  const m = {
    x: rand(120, worldW - 120),
    y: rand(SWIM_TOP + 60, SWIM_BOTTOM - 60),
    vx: 0, vy: 0,
    tx: 0, ty: 0,
    cruise: 1,          // speed multiplier for the current leg
    agility: rand(1.6, 2.6),
    personal: rand(0.85, 1.15),
    legTimer: 0,
    idle: 0,            // seconds remaining of a hover pause
    pause: 0,           // brief stop while eating
    foodId: 0,          // food item currently chased
    scan: rand(0, 0.3), // time until next food scan
    pulse: 0,           // eat "gulp" pulse 0..1
    facing: chance(0.5) ? 1 : -1,
    face: 1,            // rendered facing (-1..1), animates through 0 when turning
    tilt: 0,
    tailPhase: rand(0, Math.PI * 2),
    finPhase: rand(0, Math.PI * 2),
    blink: 0, blinkTimer: rand(1, 6),
    bobPhase: rand(0, Math.PI * 2),
    size,
  };
  m.face = m.facing;
  pickTarget(m, worldW);
  return m;
}

// ---------- buttons (`zones`: covered rectangles { x0, y0, x1, y1 }, see uiZones.js) ----------

/** How far the middle of a fish stays from a button. */
const roomFor = (m) => 6 + 24 * m.size;

const zoneAt = (zones, x, y, pad) => zones.find((z) => x > z.x0 - pad && x < z.x1 + pad && y > z.y0 - pad && y < z.y1 + pad);

/** The nearest place in the water next to the button that covers (x, y), or null when nothing does. */
export function clearOf(zones, x, y, pad, worldW) {
  if (!zones?.length) return null;
  let at = null;
  for (let i = 0; i < 3; i++) { // the way out of one button may lead behind another
    const p = at || { x, y }, z = zoneAt(zones, p.x, p.y, pad);
    if (!z) break;
    const ways = [
      { x: z.x0 - pad - 1, y: p.y }, { x: z.x1 + pad + 1, y: p.y },
      { x: p.x, y: z.y0 - pad - 1 }, { x: p.x, y: z.y1 + pad + 1 },
    ].filter((w) => w.x > 60 && w.x < worldW - 60 && w.y > SWIM_TOP && w.y < SWIM_BOTTOM);
    if (!ways.length) break;
    const cost = (w) => Math.hypot(w.x - p.x, w.y - p.y) + (zoneAt(zones, w.x, w.y, pad) ? 1e4 : 0);
    at = ways.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  }
  return at;
}

/** Sand fish live where the buttons are: they rest in the gap between them, or just above their edge. */
function restOnSand(m, worldW, zones) {
  const pad = 14, z = zoneAt(zones, m.tx, m.ty, pad);
  if (!z) return;
  const margin = 70 + 40 * m.size;
  const gaps = [z.x0 - pad - rand(4, 90), z.x1 + pad + rand(4, 90)]
    .filter((x) => x > margin && x < worldW - margin && !zoneAt(zones, x, m.ty, pad) && Math.abs(x - m.x) < 320);
  if (gaps.length && chance(0.6)) m.tx = gaps.reduce((a, b) => (Math.abs(b - m.x) < Math.abs(a - m.x) ? b : a));
  else m.ty = z.y0 - 18 * m.size - rand(4, 12);
}

/** Choose where to swim next, in the open part of the tank. */
export function pickTarget(m, worldW, style = null, zones = null) {
  wander(m, worldW, style);
  if (!zones?.length) return;
  if (style === 'bottom') { restOnSand(m, worldW, zones); return; }
  const pad = roomFor(m);
  for (let i = 0; i < 4 && zoneAt(zones, m.tx, m.ty, pad); i++) { m.idle = 0; wander(m, worldW, style); }
  const c = clearOf(zones, m.tx, m.ty, pad, worldW);
  if (c) { m.tx = c.x; m.ty = c.y < m.ty ? Math.max(SWIM_TOP + 10, c.y - rand(0, 50)) : c.y; }
}

function wander(m, worldW, style) {
  const r = Math.random();
  const margin = 70 + 40 * m.size;
  if (style === 'bottom') {
    // short hops along the sand, then a rest propped on the fins
    m.tx = m.x + (chance(0.5) ? 1 : -1) * rand(60, 240);
    m.ty = rand(SAND_Y - 52, SAND_Y - 34);
    m.cruise = rand(1.1, 1.5);
    m.idle = rand(1.5, 4.5);
    m.tx = clamp(m.tx, margin, worldW - margin);
    m.legTimer = rand(2, 4);
    return;
  }
  if (style === 'cave' && r < 0.45) {
    // lurk low down for a while, like peeking out of a cave
    m.tx = clamp(m.x + rand(-160, 160), margin, worldW - margin);
    m.ty = rand(SWIM_BOTTOM - 40, SWIM_BOTTOM + 5);
    m.cruise = rand(0.4, 0.6);
    m.idle = rand(4, 9);
    m.legTimer = rand(8, 14);
    return;
  }
  if (style === 'jelly') {
    m.tx = clamp(m.x + rand(-200, 200), margin, worldW - margin);
    m.ty = rand(SWIM_TOP + 20, SWIM_BOTTOM - 60);
    m.cruise = rand(0.8, 1.1);
    m.legTimer = rand(8, 14);
    return;
  }
  if (r < 0.62) {
    // long horizontal traverse with gentle depth change
    // head toward whichever side has more room (weighted, not deterministic)
    const right = worldW - m.x, left = m.x;
    const dir = chance(right / (left + right)) ? 1 : -1;
    const dist = rand(220, Math.max(300, worldW * 0.6));
    m.tx = m.x + dir * dist;
    m.ty = m.y + rand(-90, 90);
    m.cruise = rand(0.75, 1.1);
  } else if (r < 0.85) {
    // explore a different depth
    m.tx = m.x + rand(-260, 260);
    m.ty = rand(SWIM_TOP + 20, SWIM_BOTTOM - 10);
    m.cruise = rand(0.6, 0.95);
  } else {
    // short lazy drift, then hover a moment
    m.tx = m.x + rand(-80, 80);
    m.ty = m.y + rand(-30, 30);
    m.cruise = rand(0.35, 0.55);
    m.idle = rand(1.2, 3.5);
  }
  m.tx = clamp(m.tx, margin, worldW - margin);
  m.ty = clamp(m.ty, SWIM_TOP + 10, SWIM_BOTTOM);
  m.legTimer = rand(5, 12);
}

/**
 * Advance a fish's motion.
 * @param m        motion state
 * @param species  species definition (speed)
 * @param dt       seconds
 * @param env      { worldW, t, energy (0..1, lower when sick), override: {x,y,speed}|null, vigour: the fish's own speed against its species, zones: places covered by buttons }
 */
export function updateMotion(m, species, dt, env) {
  const energy = env.energy ?? 1;
  const base = species.speed * (env.vigour ?? 1) * m.personal * (0.55 + 0.45 * energy);

  let tx = m.tx, ty = m.ty, speed = base * m.cruise;
  if (m.pause > 0) {
    m.pause -= dt;
    tx = m.x; ty = m.y; speed = 0;
  } else if (env.override) {
    tx = env.override.x; ty = env.override.y;
    speed = base * (env.override.speed ?? 1.5);
  } else {
    // behind a button (after a meal, or pushed there): swim out before anything else
    const out = species.swim !== 'bottom' && env.zones?.length ? clearOf(env.zones, m.x, m.y, roomFor(m) * 0.6, env.worldW) : null;
    if (out && (m.idle > 0 || zoneAt(env.zones, m.tx, m.ty, roomFor(m) * 0.6))) {
      m.idle = 0; m.legTimer = 6;
      m.tx = out.x + Math.sign(out.x - m.x) * 60; m.ty = clamp(out.y + Math.sign(out.y - m.y) * 40, SWIM_TOP + 10, SWIM_BOTTOM);
    }
    if (out) {
      const d = Math.hypot(out.x - m.x, out.y - m.y) || 1;
      m.vx += (out.x - m.x) / d * 40 * dt; m.vy += (out.y - m.y) / d * 60 * dt;
    }
    m.legTimer -= dt;
    const dx0 = m.tx - m.x, dy0 = m.ty - m.y;
    if (dx0 * dx0 + dy0 * dy0 < 400 || m.legTimer <= 0) {
      if (m.idle > 0) {
        m.idle -= dt;
        speed = 0;
      } else {
        pickTarget(m, env.worldW, species.swim, env.zones);
        tx = m.tx; ty = m.ty;
      }
    }
  }

  // desired velocity with gentle arrival slowdown
  const dx = tx - m.x, dy = ty - m.y;
  const dist = Math.hypot(dx, dy) || 1;
  const arrive = env.override ? 1 : clamp(dist / 120, 0.25, 1);
  const jelly = species.swim === 'jelly';
  // jellies move in pulses: a push, then a drift
  const pulse = jelly ? 0.25 + 1.2 * Math.max(0, Math.sin(env.t * 2.2 + m.bobPhase)) : 1;
  let dvx = (dx / dist) * speed * arrive * pulse;
  let dvy = (dy / dist) * speed * arrive * (jelly ? 1 : 0.75) * pulse; // fish prefer horizontal motion

  // subtle personal wiggle so paths are never straight lines
  dvy += Math.sin(env.t * 0.9 + m.bobPhase) * 6 * energy;

  // a strong current flows to the left: fish swim against most of it, and resting fish face it
  const flow = env.flow && species.swim !== 'bottom' ? Math.sign(env.flow) * Math.min(Math.abs(env.flow), species.speed * 0.4) : 0;
  dvx -= flow * 0.8;

  m.vx = damp(m.vx, dvx, m.agility, dt);
  m.vy = damp(m.vy, dvy, m.agility * 0.9, dt);

  m.x += (m.vx + flow) * dt;
  m.y += m.vy * dt;

  // soft bounds
  const margin = 40 + 30 * m.size;
  if (m.x < margin) m.vx += (margin - m.x + Math.abs(flow)) * 3 * dt;
  if (m.x > env.worldW - margin) m.vx -= (m.x - (env.worldW - margin)) * 3 * dt;
  // fish may dip right down to the sand when chasing food
  // (bigger fish keep their whole body in the water and out of the sand)
  const floor = species.swim === 'bottom' ? SAND_Y - 10 - 20 * m.size : Math.min(SWIM_BOTTOM + 10, SAND_Y + 8 - 30 * m.size);
  m.y = clamp(m.y, SWIM_TOP + 16 * m.size, env.override ? SAND_Y - 6 - 20 * m.size : floor);

  // facing with hysteresis, animated cartoon flip
  if (flow && Math.abs(m.vx) < 30) m.facing = -Math.sign(flow);
  else if (m.vx > 6) m.facing = 1;
  else if (m.vx < -6) m.facing = -1;
  m.face = approach(m.face, m.facing, dt * 4.5);

  const sp = Math.hypot(m.vx, m.vy);
  const speedRatio = clamp((sp + Math.abs(flow)) / (species.speed || 50), 0, 2);
  m.tilt = jelly ? 0 : damp(m.tilt, clamp(Math.atan2(m.vy, Math.abs(m.vx) + 20) * 0.6, -0.45, 0.45), 4, dt);
  if (m.puffT > 0) { m.puffT -= dt; m.puff = Math.min(1, (m.puff || 0) + dt * 5); } else if (m.puff) m.puff = Math.max(0, m.puff - dt * 1.2);
  m.tailPhase += dt * (2.2 + speedRatio * 9) * (0.6 + 0.4 * energy) * (1 + 0.6 * (env.youth || 0));
  m.finPhase += dt * (3 + speedRatio * 3);

  // blinking
  m.blinkTimer -= dt;
  if (m.blinkTimer <= 0) { m.blink = 1; m.blinkTimer = rand(2.5, 7); }
  m.blink = Math.max(0, m.blink - dt * 7);
  m.pulse = Math.max(0, m.pulse - dt * 3);
}

/** Gentle separation so fish don't stack on top of each other. */
export function separate(fishes, dt) {
  for (let i = 0; i < fishes.length; i++) {
    const a = fishes[i].m;
    for (let j = i + 1; j < fishes.length; j++) {
      const b = fishes[j].m;
      const dx = b.x - a.x, dy = b.y - a.y;
      const minD = 28 * (a.size + b.size);
      const d2 = dx * dx + dy * dy;
      if (d2 < minD * minD && d2 > 0.01) {
        const d = Math.sqrt(d2), push = (minD - d) / minD * 30 * dt;
        const nx = dx / d, ny = dy / d;
        a.vx -= nx * push; a.vy -= ny * push * 0.6;
        b.vx += nx * push; b.vy += ny * push * 0.6;
      }
    }
  }
}
