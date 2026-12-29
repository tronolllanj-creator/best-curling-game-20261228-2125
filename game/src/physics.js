// curling/stones physics: pure, no DOM, no network.
import { SHEET, HACK, HOUSE, HOG_X, BACK_X, STONE_R, FRICTION, POWER_SPEED } from './config.js';

export function launchSpeed(power) {
  if (!Number.isFinite(power)) power = 0;
  const p = Math.max(0, Math.min(1, power));
  const { min, max } = POWER_SPEED;
  return min + (max - min) * p;
}

export function makeStone(id, team) {
  return {
    id,
    team,
    x: HACK.x,
    y: HACK.y,
    vx: 0,
    vy: 0,
    r: STONE_R,
    spin: 0,
    curl: 0,
    moving: false,
    dead: false,
    highlight: false,
    touched: false,
  };
}

export function deliverStone(stone, aim) {
  const speed = launchSpeed(aim ? aim.power : 0);
  const angle = aim ? aim.angle : 0;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.curl = aim ? aim.curl : 0;
  stone.spin = stone.curl;
  stone.moving = true;
  stone.dead = false;
  stone.touched = false;
}

function isSweeping(state, stone) {
  return state && state.sweeping && state.currentId === stone.id;
}

function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

function burst(state, x, y, strength) {
  const n = Math.max(4, Math.min(12, Math.round(strength)));
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 30 + Math.random() * 90;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.4 + Math.random() * 0.3,
      max: 0.7,
      r: 1.5 + Math.random() * 2,
    });
  }
}

function collidePair(a, b, state) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const minD = a.r + b.r;
  if (dist >= minD) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minD - dist;
  a.x -= nx * (overlap / 2);
  a.y -= ny * (overlap / 2);
  b.x += nx * (overlap / 2);
  b.y += ny * (overlap / 2);
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    const e = 0.92;
    const jimp = -(1 + e) * rel / 2;
    a.vx -= jimp * nx;
    a.vy -= jimp * ny;
    b.vx += jimp * nx;
    b.vy += jimp * ny;
    a.touched = true;
    b.touched = true;
    const impact = -rel;
    if (impact > 30) {
      const cx = a.x + nx * a.r;
      const cy = a.y + ny * a.r;
      burst(state, cx, cy, impact / 25);
      state.shake = Math.max(state.shake || 0, impact > 220 ? 5 : 2);
      state.lastHit = impact;
    }
    if (speedOf(a) > 7) a.moving = true;
    if (speedOf(b) > 7) b.moving = true;
  }
}

export function stepStones(state, dt) {
  const step = Math.max(0, dt);
  const stones = state.stones;
  let anyMoving = false;
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.moving || s.dead) continue;
    anyMoving = true;
    const sweeping = isSweeping(state, s);
    const fr = FRICTION * (sweeping ? 0.52 : 1);
    const sp = speedOf(s);
    if (sp > 0.0001) {
      const nx = s.vx / sp;
      const ny = s.vy / sp;
      const decel = fr * step;
      const newSp = Math.max(0, sp - decel);
      const k = newSp / sp;
      let ax = nx * (sp * k);
      let ay = ny * (sp * k);
      const perpX = -ny;
      const perpY = nx;
      const clampV = Math.max(0.25, Math.min(1.1, 1.15 - sp / 650));
      const sweepMul = sweeping ? 0.4 : 1;
      const curlAccel = s.curl * 34 * clampV * sweepMul;
      ax += perpX * curlAccel * step;
      ay += perpY * curlAccel * step;
      s.vx = ax;
      s.vy = ay;
      s.x += s.vx * step;
      s.y += s.vy * step;
      s.spin *= Math.max(0, 1 - 0.25 * step);
      if (speedOf(s) < 7) {
        s.vx = 0;
        s.vy = 0;
        s.moving = false;
      }
    }
  }
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.dead) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.dead) continue;
      if (!a.moving && !b.moving) continue;
      collidePair(a, b, state);
    }
  }
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (s.dead) continue;
    const top = SHEET.y - s.r;
    const bottom = SHEET.y + SHEET.h + s.r;
    if (s.y < top || s.y > bottom || s.x > BACK_X + s.r || s.x < SHEET.x) {
      s.dead = true;
      s.moving = false;
      s.vx = 0;
      s.vy = 0;
      continue;
    }
    if (!s.moving && s.x < HOG_X && !s.touched) {
      s.dead = true;
    }
  }
  if (state.particles && state.particles.length) {
    const alive = [];
    for (const p of state.particles) {
      p.life -= step;
      if (p.life <= 0) continue;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vx *= 0.9;
      p.vy *= 0.9;
      alive.push(p);
    }
    state.particles = alive;
  }
  if (state.shake) {
    state.shake = Math.max(0, state.shake - 8 * step);
  }
  for (let i = 0; i < stones.length; i++) {
    if (stones[i].moving && !stones[i].dead) anyMoving = true;
  }
  return anyMoving;
}

export function scoreEnd(stones) {
  let house;
  let rings;
  if (Array.isArray(HOUSE)) {
    house = HOUSE[0];
    rings = HOUSE[1];
  } else {
    house = HOUSE.center || HOUSE;
    rings = HOUSE.rings || [];
  }
  if (!rings || !rings.length) return { team: -1, points: 0, counting: [] };
  const houseR = rings[0];
  const out = { c: house, r: houseR };
  const inHouse = [];
  for (const s of stones) {
    if (s.dead) continue;
    const d = Math.hypot(s.x - out.c.x, s.y - out.c.y);
    if (d <= out.r + STONE_R * 0.4) inHouse.push({ s, d });
  }
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  inHouse.sort((a, b) => a.d - b.d);
  const firstTeam = inHouse[0].s.team;
  let oppBest = null;
  for (const e of inHouse) {
    if (e.s.team !== firstTeam) { oppBest = e; break; }
  }
  const counting = [];
  let points = 0;
  for (const e of inHouse) {
    if (e.s.team !== firstTeam) continue;
    if (oppBest && e.d >= oppBest.d) break;
    counting.push(e.s.id);
    points++;
  }
  if (!points) return { team: -1, points: 0, counting: [] };
  return { team: firstTeam, points, counting };
}

export function shotRock(stones) {
  let house;
  if (Array.isArray(HOUSE)) {
    house = HOUSE[0];
  } else {
    house = HOUSE.center || HOUSE;
  }
  const rings = Array.isArray(HOUSE) ? HOUSE[1] : HOUSE.rings || [];
  const houseR = (rings && rings.length) ? rings[0] : 28;
  let best = null;
  let bestD = Infinity;
  for (const s of stones) {
    if (s.dead) continue;
    const d = Math.hypot(s.x - house.x, s.y - house.y);
    if (d <= houseR + STONE_R * 0.4 && d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
