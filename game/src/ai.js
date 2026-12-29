import { HOUSE, HACK, STONE_R, FRICTION, POWER_SPEED } from './config.js';
import { shotRock, scoreEnd } from './physics.js';

function randNorm() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nearestGuard(state, targetX, targetY, team, avoid) {
  let best = null;
  let bestD = Infinity;
  for (const s of state.stones) {
    if (s.dead || s.team !== team || s.id === avoid) continue;
    const lineX = s.x;
    if (lineX < HACK.x + 80) continue;
    if (lineX >= targetX - 30) continue;
    const dy = Math.abs(s.y - targetY);
    const reach = STONE_R + 95;
    if (dy > reach) continue;
    const d = targetX - s.x;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function offsetFromGuard(targetX, targetY, guard) {
  const side = targetY >= guard.y ? 1 : -1;
  const bend = 75 + (targetX - guard.x) * 0.32;
  const ty = guard.y + side * bend;
  const tx = clamp(targetX - 30, targetX - 140, targetX);
  return { x: tx, y: ty };
}

function drawPower(state, targetX, targetY) {
  const dx = targetX - HACK.x;
  const dy = targetY - HACK.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const v = Math.sqrt(2 * FRICTION * dist);
  const p = (v - POWER_SPEED.min) / (POWER_SPEED.max - POWER_SPEED.min);
  return clamp(p, 0.42, 0.94);
}

function curlToBend(targetY, targetX) {
  const dy = targetY - HACK.y;
  const dx = targetX - HACK.x;
  const cd = Math.max(1, dx);
  const raw = dy / cd;
  let dir = Math.sign(raw);
  let mag = Math.min(1, Math.abs(raw) * 2.3);
  if (mag > 0.9) mag = 0.9 + Math.random() * 0.08;
  else if (mag > 0.5) mag = 0.5 + Math.random() * 0.35;
  else if (mag > 0.2) mag = 0.2 + Math.random() * 0.25;
  else mag = 0.08 + Math.random() * 0.16;
  return dir * mag;
}

function angleTo(targetX, targetY, curl) {
  const base = Math.atan2(targetY - HACK.y, targetX - HACK.x);
  const angle = base - 0.055 * curl;
  return angle;
}

function applyError(angle, power, curl, dErr) {
  const a1 = angle + randNorm() * dErr.angle;
  const p1 = clamp(power + randNorm() * dErr.power, 0.15, 0.98);
  const c1 = clamp(curl + randNorm() * dErr.curl, -1, 1);
  return { angle: a1, power: p1, curl: c1 };
}

function makeAim(targetX, targetY) {
  const dx = targetX - HACK.x;
  const dy = targetY - HACK.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const v0 = Math.sqrt(2 * FRICTION * dist);
  const curl = curlToBend(targetY, targetX);
  const bendRad = 0.055 * Math.abs(curl);
  const v = v0 / Math.cos(bendRad);
  const power = clamp((v - POWER_SPEED.min) / (POWER_SPEED.max - POWER_SPEED.min), 0.44, 0.94);
  const distance = dist / Math.cos(bendRad);
  const angle = Math.atan2(dy, dx) - 0.055 * curl;
  return { angle, power, curl };
}

function predictStop(stone, state) {
  let v = Math.hypot(stone.vx, stone.vy);
  let d = v * v / (2 * FRICTION);
  d *= 1 + 0.14 * Math.abs(state.sweeping ? 1 : 0);
  const ux = stone.vx / (v || 1);
  const uy = stone.vy / (v || 1);
  return { x: stone.x + ux * d, y: stone.y + uy * d };
}

export function chooseShot(state) {
  const team = state.turn;
  const opp = 1 - team;
  const diff = state.difficulty;
  const dErr =
    diff === 0
      ? { angle: 0.095, power: 0.075, curl: 0.17 }
      : diff === 1
        ? { angle: 0.045, power: 0.045, curl: 0.1 }
        : { angle: 0.02, power: 0.028, curl: 0.06 };

  const shot = shotRock(state.stones); const oppShot = shot && shot.team === opp ? shot : null;
  const ownShot = shot && shot.team === team ? shot : null;
  const btn = HOUSE.y;

  const opponentHolds = !!oppShot && oppShot.x > HOUSE.x - 120;
  const opponentExposed =
    !!oppShot &&
    opponentHolds &&
    Math.hypot(oppShot.x - HOUSE.x, oppShot.y - btn) < 95;

  const ownLineShot = scoreEnd(state.stones).team === team;
  const guardFrontX = HOUSE.x - 215;
  const refY = oppShot ? oppShot.y : ownShot ? ownShot.y : btn;
  const openLine = !nearestGuard(state, HOUSE.x, refY, team, null);

  let base;
  if (opponentExposed) {
    const bias = (team - 0.5) * 0.15;
    const twist = (Math.random() - 0.5) * 0.14;
    const dir = oppShot.y - btn >= 0 ? 1 : -1;
    base = {
      angle: Math.atan2(oppShot.y - HACK.y, oppShot.x - HACK.x) + twist + bias,
      power: 0.85 + Math.random() * 0.08,
      curl: dir * (0.1 + Math.random() * 0.14),
    };
  } else if (ownLineShot) {
    base = makeAim(guardFrontX + Math.random() * 35, refY + (Math.random() - 0.5) * 70);
    base.power = 0.6 + Math.random() * 0.17;
  } else if (!openLine) {
    const guard = nearestGuard(state, HOUSE.x, refY, team, null);
    const np = offsetFromGuard(HOUSE.x, refY, guard);
    base = makeAim(np.x, np.y);
  } else {
    const oy = btn + (Math.random() - 0.5) * 32;
    const ox = HOUSE.x + (Math.random() - 0.5) * 20;
    base = makeAim(ox, oy);
  }

  return applyError(base.angle, base.power, base.curl, dErr);
}

export function aiShouldSweep(state) {
  if (state.mode !== 'sliding') return false;
  const stone = state.stones.find((s) => s.id === state.currentId);
  if (!stone || !stone.moving) return false;
  if (stone.team === 0 && !state.twoPlayer) return false;
  const stop = predictStop(stone, state);
  const nearHouse = stop.y > HOUSE.y - HOUSE.rings[0] - 10 && stop.y < HOUSE.y + HOUSE.rings[0] + 10 && stop.x > HOUSE.x - 55 && stop.x < HOUSE.x + 60;
  const shortOfHouse = stop.x < HOUSE.x - 15;
  const targetHoles = nearHouse && shortOfHouse;
  return targetHoles;
}
