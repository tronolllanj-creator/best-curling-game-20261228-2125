import { WORLD, SHEET, HACK, HOUSE, HOG_X, BACK_X, STONE_R, TEAMS, FRICTION, POWER_SPEED } from './config.js';

const SHEET_BG = ['#dfeff7', '#cfe6f2', '#bfd9ea'];
const RINGS = [
  { radius: HOUSE.rings[0], fill: '#3f8fd6' },
  { radius: HOUSE.rings[1], fill: '#eef6fb' },
  { radius: HOUSE.rings[2], fill: '#e2574c' },
  { radius: HOUSE.rings[3], fill: '#f4f8fb' },
];
const SPONSORS = [
  { word: 'AURORA ICE', color: '#5fd0e0' },
  { word: 'NORTHLIGHT', color: '#f2b25a' },
  { word: 'PEBBLE CO', color: '#9fc7ff' },
  { word: 'GLACIER BOWL', color: '#c98bff' },
];

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

function pointAlong(prev, p) {
  const px = prev.x, py = prev.y;
  let dx = p.x - px, dy = p.y - py;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  let tx = p.x - ux * (STONE_R + 2);
  let ty = p.y - uy * (STONE_R + 2);
  for (let t = 8; t < 44; t += 4) {
    if (tx - px < -30 || ty - py < -30) { tx = p.x - uy * t; ty = p.y + ux * t; }
    else if (tx - px > 30) { tx = p.x + uy * t; ty = p.y - ux * t; }
    else break;
  }
  return { x: tx, y: ty };
}

let pebbleCache = [];
function ensurePebbles(count) {
  if (pebbleCache.length >= count) return;
  let s = 1337;
  const rn = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  while (pebbleCache.length < count) {
    pebbleCache.push({ x: SHEET.x + 20 + rn() * (SHEET.w - 40), y: SHEET.y + 14 + rn() * (SHEET.h - 28), r: 0.8 + rn() * 1.8, a: 0.15 + rn() * 0.35 });
  }
}

function drawArena(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  g.addColorStop(0, '#0a1730'); g.addColorStop(0.5, '#0d2140'); g.addColorStop(1, '#081426');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  const bands = [
    { y: 60, c: 'rgba(120,220,200,0.16)' },
    { y: 120, c: 'rgba(150,180,255,0.12)' },
    { y: WORLD.h - 70, c: 'rgba(255,170,90,0.12)' },
  ];
  for (const b of bands) {
    const gg = ctx.createRadialGradient(WORLD.w*0.5, b.y, 10, WORLD.w*0.5, b.y, WORLD.w*0.7);
    gg.addColorStop(0, b.c); gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }
  if (typeof ctx.roundRect !== 'function') {
    ctx.beginPath();
    ctx.rect(0, 0, WORLD.w, WORLD.h);
  }
  const dots = 90;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < dots; i++) {
      const x = WORLD.w*0.04 + (i/(dots-1)) * WORLD.w*0.92;
      const baseY = row === 0 ? 24 : WORLD.h - 24;
      const jx = Math.sin(i*1.7 + row) * 8;
      const jy = Math.cos(i*2.3 + row*1.3) * 5;
      const r = 3 + (i % 5);
      const col = (i*31 + row*11) % 3;
      const cc = col === 0 ? 'rgba(140,180,220,0.30)' : (col === 1 ? 'rgba(110,150,200,0.26)' : 'rgba(200,160,120,0.22)');
      ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(x + jx, baseY + jy, r, 0, Math.PI*2); ctx.fill();
    }
  }
}

function drawBoardWord(ctx, word, x, y, color, size) {
  ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = 0.85;
  ctx.font = 'bold ' + size + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(word, x, y);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.strokeText(word, x, y);
  ctx.restore();
}

function drawSheeetBoards(ctx, t) {
  ctx.save();
  ctx.fillStyle = '#183a5e';
  ctx.fillRect(SHEET.x - 46, SHEET.y - 30, SHEET.w + 92, 30);
  ctx.fillRect(SHEET.x - 46, SHEET.y + SHEET.h, SHEET.w + 92, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(SHEET.x - 46, SHEET.y - 30, SHEET.w + 92, 4);
  ctx.fillRect(SHEET.x - 46, SHEET.y + SHEET.h, SHEET.w + 92, 4);
  const y1 = SHEET.y - 15, y2 = SHEET.y + SHEET.h + 15;
  for (let i = 0; i < SPONSORS.length; i++) {
    const sp = SPONSORS[i];
    const x1 = SHEET.x + (i + 1) * (SHEET.w / (SPONSORS.length + 1));
    drawBoardWord(ctx, sp.word, x1, y1, sp.color, 22);
    const x2 = SHEET.x + (SHEET.w - (i + 1) * (SHEET.w / (SPONSORS.length + 1)));
    drawBoardWord(ctx, sp.word, x2, y2, sp.color, 22);
  }
  ctx.restore();
}

function drawPebbles(ctx) {
  ensurePebbles(260);
  ctx.save();
  for (const p of pebbleCache) {
    ctx.globalAlpha = p.a;
    ctx.fillStyle = 'rgba(90,130,160,0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function drawSheetLines(ctx) {
  const cy = SHEET.y + SHEET.h / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(70,110,150,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x, cy); ctx.lineTo(SHEET.x + SHEET.w, cy); ctx.stroke();
  ctx.strokeStyle = '#d24b3f'; ctx.lineWidth = 4;
  const hx = HOG_X, bx = BACK_X;
  ctx.beginPath(); ctx.moveTo(hx, SHEET.y); ctx.lineTo(hx, SHEET.y + SHEET.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, SHEET.y); ctx.lineTo(bx, SHEET.y + SHEET.h); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,60,50,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(HOUSE.x - HOUSE.rings[0] - 90, SHEET.y); ctx.lineTo(HOUSE.x - HOUSE.rings[0] - 90, SHEET.y + SHEET.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(BACK_X, SHEET.y); ctx.lineTo(BACK_X, SHEET.y + SHEET.h); ctx.stroke();
  const px = HACK.x, py = HACK.y;
  ctx.fillStyle = '#3a4a5a';
  ctx.fillRect(px - 8, py - 14, 16, 6); ctx.fillRect(px - 8, py + 8, 16, 6);
  ctx.fillStyle = '#2a3a4a';
  ctx.fillRect(px - 6, py - 12, 12, 2); ctx.fillRect(px - 6, py + 10, 12, 2);
  ctx.fillStyle = 'rgba(90,130,160,0.5)';
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('HOG', hx, SHEET.y + 6);
  ctx.fillText('BACK', bx, SHEET.y + 6);
  ctx.textBaseline = 'bottom';
  ctx.fillText('HOG', HOUSE.x - HOUSE.rings[0] - 90, SHEET.y + SHEET.h - 6);
  ctx.fillText('BACK', BACK_X, SHEET.y + SHEET.h - 6);
  ctx.fillStyle = 'rgba(60,90,120,0.6)';
  for (let x = SHEET.x + 40; x < SHEET.x + SHEET.w; x += 40) {
    ctx.fillRect(x, SHEET.y, 1, 6);
    ctx.fillRect(x, SHEET.y + SHEET.h - 6, 1, 6);
  }
  ctx.restore();
}

function drawSheeetBg(ctx) {
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); }
  else { ctx.rect(SHEET.x, SHEET.y, SHEET.w, SHEET.h); }
  ctx.closePath();
  const g = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  g.addColorStop(0, SHEET_BG[0]); g.addColorStop(0.5, SHEET_BG[1]); g.addColorStop(1, SHEET_BG[2]);
  ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  const sh = ctx.createRadialGradient(HOUSE.x, HOUSE.y, HOUSE.rings[0]*0.2, HOUSE.x, HOUSE.y, HOUSE.rings[0]*2.4);
  sh.addColorStop(0, 'rgba(255,255,255,0.20)'); sh.addColorStop(1, 'rgba(120,160,200,0)');
  ctx.fillStyle = sh; ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.restore();
}

function drawHouse(ctx) {
  // ring shadow
  ctx.save();
  ctx.beginPath(); ctx.arc(HOUSE.x + 3, HOUSE.y + 4, HOUSE.rings[0], 0, Math.PI*2);
  ctx.fillStyle = 'rgba(20,40,70,0.22)'; ctx.fill();
  for (const r of RINGS) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r.radius, 0, Math.PI*2);
    ctx.fillStyle = r.fill; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(40,60,90,0.5)'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, Math.max(3, HOUSE.rings[3]*0.55), 0, Math.PI*2);
  ctx.fillStyle = '#f4f8fb'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(40,60,90,0.6)'; ctx.stroke();
  ctx.restore();
}

function drawBrushTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = i / trail.length;
    const w = 2 + a * 22;
    ctx.strokeStyle = 'rgba(235,245,255,' + (0.18 + a*0.5).toFixed(3) + ')';
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(trail[i-1].x, trail[i-1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
  }
  for (let i = 1; i < trail.length; i += 2) {
    const a = i / trail.length;
    ctx.strokeStyle = 'rgba(200,225,245,' + (a*0.6).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(trail[i].x, trail[i].y - 6); ctx.lineTo(trail[i].x, trail[i].y + 6); ctx.stroke();
  }
  ctx.restore();
}

function stoneCenter(state, team) {
  if (state.stones && state.stones.length) {
  return { x: HACK.x, y: HACK.y };
  }
  const cx = HACK.x;
  const cy = HACK.y;
  return { x: cx, y: cy };
}

function measureAim(state, team) {
  const c = stoneCenter(state, team);
  const a = state.aim;
  const power = a.power;
  const speed = POWER_SPEED.min + (POWER_SPEED.max - POWER_SPEED.min) * power;
  const dir = a.angle;
  const ax = Math.cos(dir) * speed;
  const ay = Math.sin(dir) * speed;
  const curlMag = a.curl * 30;
  let x = c.x, y = c.y, vx = ax, vy = ay;
  let curlBias = 0;
  const curDist = Math.hypot(HOUSE.x - x, HOUSE.y - y);
  if (curDist > 70) {
    const nx = (HOUSE.x - x) / (curDist||1), ny = (HOUSE.y - y) / (curDist||1);
    curlBias = (ny*ax - nx*ay) < 0 ? 1 : -1;
  }
  const steps = 300;
  const advance = 1 / 30;
  const curlAcc = curlMag;
  const path = [{ x, y }];
  let final = { x, y, curlSigned: curlBias };
  for (let i = 0; i < steps; i++) {
    x += vx * advance; y += vy * advance;
    const sp = Math.hypot(vx, vy) || 1; const px2 = -vy / sp, py2 = vx / sp;
    vx += px2 * curlAcc * advance; vy += py2 * curlAcc * advance;
    const ns = Math.max(0, sp - FRICTION * advance);
    vx *= ns / sp; vy *= ns / sp;
    path.push({ x, y });
    if (x < SHEET.x - 4 || x > SHEET.x + SHEET.w + 4 || y < SHEET.y - 4 || y > SHEET.y + SHEET.h + 4) break;
    const d = Math.hypot(vx, vy);
    if (d < 1.0) { final = { x, y, curlSigned: curlBias }; break; }
    final = { x, y, curlSigned: curlBias };
  }
  const endPos = final;
  const len = Math.hypot(endPos.x - c.x, endPos.y - c.y);
  ctxUnused(len || 1, endPos, curlSigned(curlAcc));
  return { path, end: endPos, curlSigned: curlBias };
}
function curlAcSign(_a, vx) { return vx >= 0 ? 1 : -1; }
function curlSigned(_a) { return 0; }
function ctxUnused(_a, _b, _c) {}

function drawTrajectory(ctx, state, team) {
  const m = measureAim(state, team);
  const color = TEAMS[team].color;
  const step = 2;
  for (let i = 0; i < m.path.length; i += step) {
    const p = m.path[i];
    const a = clamp(1 - i / m.path.length, 0.1, 0.85);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI*2);
    ctx.globalAlpha = a; ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.globalAlpha = 1; const end = m.end;
  drawLandingRing(ctx, end.x, end.y, color, 1);
  drawGhostStone(ctx, end.x, end.y, team, 0.28);
}
function colorWithAlpha(color, a) {
  if (color.indexOf('rgba') === 0) return color;
  return color + 'A';
}
function drawLandingRing(ctx, x, y, color, pulse) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.globalAlpha = 0.6 + pulse*0.2;
  ctx.beginPath(); ctx.arc(x, y, STONE_R + 6, 0, Math.PI*2); ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.beginPath(); ctx.arc(x, y, STONE_R + 14, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
}
function drawGhostStone(ctx, x, y, team, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const col = TEAMS[team].color;
  ctx.beginPath(); ctx.ellipse(x+3, y+4, STONE_R, STONE_R*0.85, 0, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(20,30,40,0.4)'; ctx.fill();
  const g = ctx.createRadialGradient(x - STONE_R*0.3, y - STONE_R*0.3, 2, x, y, STONE_R);
  g.addColorStop(0, '#c9ced4'); g.addColorStop(0.6, '#8a9099'); g.addColorStop(1, '#5a6068');
  ctx.beginPath(); ctx.arc(x, y, STONE_R, 0, Math.PI*2); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, STONE_R*0.5, 0, Math.PI*2); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function drawStone(ctx, s, state, t) {
  if (s.dead) return;
  const col = TEAMS[s.team].color;
  const hl = TEAMS[s.team].handle || col;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 4, STONE_R, STONE_R*0.85, 0, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(15,25,35,0.32)'; ctx.fill();
  const g = ctx.createRadialGradient(s.x - STONE_R*0.3, s.y - STONE_R*0.35, 2, s.x, s.y, STONE_R);
  g.addColorStop(0, '#d3d8de'); g.addColorStop(0.55, '#98a0a8'); g.addColorStop(1, '#565c64');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI*2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(30,40,50,0.5)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R*0.62, 0, Math.PI*2); ctx.lineWidth = STONE_R*0.22; ctx.strokeStyle = hl; ctx.stroke();
  const rot = (s.spin || 0) * t * 0.5 + (s.moving ? t*3 : 0);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(rot);
  ctx.beginPath(); ctx.arc(0, 0, STONE_R*0.34, -0.6, 0.6);
  ctx.lineWidth = STONE_R*0.16; ctx.strokeStyle = hl; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, STONE_R*0.10, 0, Math.PI*2); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(s.x - STONE_R*0.32, s.y - STONE_R*0.36, STONE_R*0.34, STONE_R*0.18, -0.5, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill();
  if (s.highlight) {
    const pulse = 0.5 + 0.5*Math.sin(t*6);
    ctx.globalAlpha = 0.4 + pulse*0.5;
    ctx.lineWidth = 3; ctx.strokeStyle = TEAMS[s.team].light;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 4, 0, Math.PI*2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function drawSweeping(ctx, state, t) {
  if (!state.sweeping) return;
  let target = null;
  if (state.currentId != null) { for (const s of state.stones) { if (s.id === state.currentId && s.moving) { target = s; break; } } }
  if (!target) { for (const s of state.stones) { if (s.moving) { target = s; break; } } }
  if (!target) return;
  const col = TEAMS[target.team].color;
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const bc = pointAlong({ x: target.x, y: target.y }, { x: target.x - target.vx, y: target.y - target.vy });
    const bx = bc.x + side*22, by = bc.y - 30;
    const hx = target.x + side*10, hy = target.y - 8;
    ctx.save();
    ctx.strokeStyle = 'rgba(120,90,60,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(bx, by - 34); ctx.stroke();
    ctx.fillStyle = '#d8d2c4';
    ctx.beginPath(); ctx.arc(bx, by - 38, 6, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = col;
    const wob = Math.sin(t*20 + side) * 3;
    ctx.beginPath(); ctx.ellipse(bx, by, 16, 9, side*0.2 + wob*0.02, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const px = bx + (Math.random()-0.5)*24, py = by + 14 + Math.random()*8;
      ctx.fillStyle = 'rgba(235,245,255,0.35)';
      ctx.beginPath(); ctx.arc(px, py + k*4, 1.5, 0, Math.PI*2); ctx.fill();
    }
  }
}
function drawParticles(ctx, list) {
  if (!list) return;
  for (const p of list) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color || 'rgba(235,245,255,0.8)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 2, 0, Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawVignette(ctx) {
  const g = ctx.createRadialGradient(WORLD.w/2, WORLD.h/2, WORLD.h*0.3, WORLD.w/2, WORLD.h/2, WORLD.h*0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
}

export function drawWorld(ctx, state) {
  const t = state.time || 0;
  ctx.save();
  if (state.shake && state.shake > 0) {
    const s = Math.min(14, state.shake);
    ctx.translate((Math.random()-0.5)*s, (Math.random()-0.5)*s);
  }
  drawArena(ctx);
  drawSheeetBg(ctx);
  drawSheetLines(ctx);
  drawBoardWord(ctx, 'AURORA ICE', WORLD.w*0.2, 14, '#5fd0e0', 16);
  drawBoardWord(ctx, 'NORTHLIGHT', WORLD.w*0.8, WORLD.h - 14, '#f2b25a', 16);
  drawBoardWord(ctx, 'PEBBLE CO', WORLD.w*0.5, 14, '#9fc7ff', 16);
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); } else { ctx.rect(SHEET.x, SHEET.y, SHEET.w, SHEET.h); }
  ctx.clip();
  drawPebbles(ctx);
  drawHouse(ctx);
  drawBrushTrail(ctx, state.brushTrail);
  drawSheeetBoards(ctx, t);
  const team = state.turn != null ? state.turn : 0;
  if (state.mode === 'aim') drawTrajectory(ctx, state, team);
  const list = state.stones ? state.stones : [];
  const sorted = list.slice().sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, state, t);
  drawSweeping(ctx, state, t);
  drawParticles(ctx, state.particles);
  ctx.restore();
  drawVignette(ctx);
  ctx.restore();
}
