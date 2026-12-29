import { ENDS, STONES_PER_END, TEAMS, HOUSE, HACK } from './config.js';
import { makeStone, deliverStone, stepStones, scoreEnd } from './physics.js';
import { attachInput, axis, mouse, clearKeys, keys } from './input.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { chooseShot, aiShouldSweep } from './ai.js';
import { drawWorld } from './render.js';
import { drawHUD, drawTitle, drawEndScore, drawFinal } from './hud.js';

const W = 1600;
const H = 900;
const MAX_DPR = 1.5;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const state = {
  mode: 'title',
  paused: false,
  time: 0,
  shot: null,
  muted: false,
  twoPlayer: false,
  difficulty: 1,
  end: 1,
  scores: [0, 0],
  hammer: 1,
  turn: 1,
  thrown: [0, 0],
  stones: [],
  currentId: 0,
  aim: { angle: 0, power: 0.62, curl: 0 },
  sweeping: false,
  brushTrail: [],
  particles: [],
  message: '',
  messageT: 0,
  aiTimer: 0,
  lastScore: null,
  winner: -1,
  shake: 0
};

window.__game = state;

let lastMouse = null;
let mouseDown = false;
let mouseMovedRecently = false;
let lastMouseT = -999;
let sweepSfxT = 0;

let dpr = 1;
let cssW = W;
let cssH = H;

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function setShot(kind) {
  state.shot = kind || null;
  state.end = 3;
  state.scores = [3, 2];
  state.hammer = 0;
  state.stones = [];
  state.currentId = 0;
  state.particles = [];
  state.brushTrail = [];
  state.sweeping = false;
  state.lastScore = null;
  state.winner = -1;
  state.messageT = 0;
  state.shake = 0;
  state.aim = { angle: 0, power: 0.62, curl: 0 };

  const hx = HOUSE.x;
  const hy = HOUSE.y;

  function add(team, x, y, highlight) {
    const s = makeStone(state.currentId, team); s.x = x; s.y = y;
    s.highlight = !!highlight;
    state.stones.push(s);
    state.currentId++;
  }

  // 7 stones: 4 team0, 3 team1, mixed in/near house, one guard
  add(0, hx - 40, hy - 26, true);
  add(0, hx + 34, hy + 18, true);
  add(0, hx - 96, hy + 60, false);
  add(0, hx + 120, hy - 70, false);
  add(1, hx - 6, hy + 8, false);
  add(1, hx + 84, hy + 52, false);
  add(1, hx - 150, hy - 40, true);
  // guard mid-sheet
  add(0, 620, hy + 70, false);

  if (kind === 'cover') {
    state.mode = 'title';
    state.message = '';
  } else if (kind === 'aim') {
    state.mode = 'aim';
    state.turn = 0;
    state.thrown = [3, 3];
    state.aim = { angle: 0.045, power: 0.66, curl: 1 };
    state.message = 'Take your shot';
    state.messageT = 1.4;
  } else if (kind === 'sweep') {
    state.mode = 'sliding';
    state.turn = 0;
    state.thrown = [3, 3];
    const cs = state.stones[0];
    cs.x = 760;
    cs.y = hy - 10;
    cs.vx = 250;
    cs.vy = 12;
    cs.moving = true;
    cs.curl = 1;
    state.stones.forEach(function(s, i){ if(i>0){ s.moving = false; s.vx=0; s.vy=0; } });
    state.sweeping = true;
    state.aim.curl = 1;
    // long arc brush trail behind/ahead of stone
    const trail = [];
    for (let i = 0; i < 48; i++) {
      const t = i / 47;
      const px = 520 + t * 420;
      const py = hy - 10 + Math.sin(t * 2.2) * 26;
      trail.push({ x: px, y: py, t: state.time - t * 0.5 });
    }
    state.brushTrail = trail;
    state.message = 'SWEEP!';
    state.messageT = 1.6;
  } else if (kind === 'score') {
    state.mode = 'endScore';
    state.lastScore = { team: 0, points: 2 };
    state.message = 'End 3: Team 0 scores 2';
    state.messageT = 2.0;
  }
}

function splash(n, x, y) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 220;
    state.particles.push({
      x: x, y: y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.3 + Math.random() * 0.4,
      max: 0.7,
      r: 1.2 + Math.random() * 2.2,
      hue: 190 + Math.random() * 30
    });
  }
}

function nearestDead(x, y) {
  let best = null;
  let bd = 1e9;
  for (const s of state.stones) {
    if (s.dead || !s.moving) continue;
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const rect = canvas.getBoundingClientRect();
  cssW = rect.width || W;
  cssH = rect.height || H;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}

window.addEventListener('resize', resize);
resize();

function updateDTransform() {
  const scale = Math.min(cssW / W, cssH / H);
  const offX = (cssW - W * scale) * 0.5;
  const offY = (cssH - H * scale) * 0.5;
  const d = ctx.setTransform;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
}

function render() {
  ctx.save();
  updateDTransform();
  drawWorld(ctx, state);
  if (state.mode === 'title') { drawHUD(ctx, state); drawTitle(ctx, state); }
  else if (state.mode === 'endScore') { drawHUD(ctx, state); drawEndScore(ctx, state); }
  else if (state.mode === 'finished') { drawHUD(ctx, state); drawFinal(ctx, state); }
  else drawHUD(ctx, state);
  if (state.paused && state.mode !== 'title') {
    ctx.fillStyle = 'rgba(6,12,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Press P to resume', W / 2, H / 2 + 52);
  }
  ctx.restore();
}

function updateStatus() {
  if (state.mode === 'title') { status.textContent = 'Curling 2026 - press Enter to start'; return; }
  if (state.mode === 'finished') {
    if (state.winner >= 0) status.textContent = 'Final ' + state.scores[0] + ' - ' + state.scores[1] + '  ' + TEAMS[state.winner].name + ' wins';
    else status.textContent = 'Final ' + state.scores[0] + ' - ' + state.scores[1] + '  Draw';
    return;
  }
  const tname = TEAMS[state.turn].name;
  status.textContent = 'End ' + state.end + '/' + ENDS + '   ' + TEAMS[0].name + ' ' + state.scores[0] + ' - ' + state.scores[1] + ' ' + TEAMS[1].name + '   Turn: ' + tname + (state.hammer === state.turn ? ' (hammer)' : '');
}
function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.currentId = 0;
  state.lastScore = null;
  state.sweeping = false;
  state.brushTrail = [];
  state.turn = 1 - state.hammer;
  beginTurn();
}

function startMatch() {
  state.mode = 'aim';
  state.paused = false;
  state.end = 1;
  state.scores = [0, 0];
  state.hammer = 1;
  startEnd();
}

function aiDeliver() {
  const prevTurn = state.turn;
  state.stones.push(makeStone(state.currentId, state.turn));
  state.currentId++;
  deliverStone(state.stones[state.stones.length - 1], state.aim);
  state.thrown[state.turn]++;
  state.mode = 'sliding';
  state.sweeping = false;
  state.brushTrail = [];
  sfx('deliver');
}

function beginTurn() {
  if (state.shot) return;
  if (state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END) { finishEnd(); return; }
  const isHuman = (state.turn === 0) || state.twoPlayer;
  if (isHuman) {
    state.mode = 'aim';
    state.aim = { angle: 0, power: 0.62, curl: 0 };
    state.message = TEAMS[state.turn].name + ' - aim and throw';
    state.messageT = 1.6;
  } else {
    state.mode = 'aiWait';
    state.aiTimer = 1.1;
    state.message = TEAMS[state.turn].name + ' is thinking...';
    state.messageT = 1.6;
  }
}

function deliver() {
  if (state.mode !== 'aim') return;
  const id = state.currentId;
  const s = makeStone(id, state.turn);
  state.stones.push(s);
  state.currentId++;
  deliverStone(s, state.aim);
  state.thrown[state.turn]++;
  state.mode = 'sliding';
  state.sweeping = false;
  state.brushTrail = [];
  sfx('deliver');
}

function finishEnd() {
  const res = scoreEnd(state.stones, state.hammer);
  const pts = res.points;
  const team = res.team;
  state.lastScore = { team: team, points: pts };
  for (const s of state.stones) s.highlight = (s.team === team && pts > 0 && res.counting.includes(s.id));
  if (pts > 0) state.scores[team] += pts;
  if (pts > 0) state.hammer = 1 - team;
  state.mode = (state.end >= ENDS) ? 'finished' : 'endScore';
  if (state.mode === 'finished') {
    if (state.scores[0] > state.scores[1]) state.winner = 0;
    else if (state.scores[1] > state.scores[0]) state.winner = 1;
    else state.winner = -1;
    state.message = state.winner >= 0 ? TEAMS[state.winner].name + ' wins the match!' : 'Match tied';
    state.messageT = 3.5;
    sfx(state.winner >= 0 ? 'win' : 'score');
  } else {
    state.message = pts > 0 ? ('Team ' + (team + 1) + ' scores ' + pts) : 'End is blank';
    state.messageT = 2.2;
    sfx('score');
  }
}

function nextEnd() {
  if (state.mode !== 'endScore') return;
  state.end++;
  startEnd();
}

function clearAll() {
  const keys = ['Enter',' ','a','d','w','s','q','e','c','p','m','t','r','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  for (const k of keys) clearKeys(k);
}

function onKey(e) {
  const code = e.code || '';
  const key = e.key || '';
  const k = key.length === 1 ? key.toLowerCase() : key;
  const shot = !!state.shot;
  const canConfirm = state.mode === 'title' || state.mode === 'endScore' || state.mode === 'finished';
  const confirmKeys = ['Enter', ' '];
  const confirm = (k === 'Enter' || code === 'Enter' || code === 'Space' || k === ' ') && canConfirm;
  let handled = true;
  if (code === 'Space' || code === 'Enter' || confirm) {
    if (confirm) {
      if (state.mode === 'title') startMatch();
      else if (state.mode === 'endScore') nextEnd();
      else if (state.mode === 'finished') startMatch();
    } else if (state.mode === 'aim') {
      deliver();
    }
  } else if (k === 'p') {
    if (canConfirm) { /* ignore */ }
    else state.paused = !state.paused;
  } else if (k === 'm') {
    toggleMute();
  } else if (k === 't') {
    state.twoPlayer = !state.twoPlayer;
  } else if (k === 'r') {
    if (!shot) startMatch();
  } else {
    handled = false;
  }
  if (handled) { e.preventDefault(); }
}

function onMouseDown(e) {
  mouseDown = true;
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) / (rect.width / W);
  const sy = (e.clientY - rect.top) / (rect.height / H);
  lastMouse = { x: sx, y: sy };
  lastMouseT = state.time;
  mouseMovedRecently = true;
  if (state.shot) return;
  const canConfirm = state.mode === 'title' || state.mode === 'endScore' || state.mode === 'finished';
  if (canConfirm) {
    if (state.mode === 'title') startMatch();
    else if (state.mode === 'endScore') nextEnd();
    else if (state.mode === 'finished') startMatch();
  } else if (state.mode === 'aim') {
    deliver();
  }
}

function onMouseUp() { mouseDown = false; }

function onMove(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) / (rect.width / W);
  const sy = (e.clientY - rect.top) / (rect.height / H);
  lastMouse = { x: sx, y: sy };
  lastMouseT = state.time;
  mouseMovedRecently = true;
}

window.addEventListener('keydown', onKey, { passive: false });
window.addEventListener('mousedown', onMouseDown);
window.addEventListener('mousemove', onMove);
window.addEventListener('mouseup', onMouseUp);

document.addEventListener('visibilitychange', function() { if (document.hidden) state.paused = true; });

  attachInput(canvas, (name, arg) => { if (name === 'wheel') state.aim.power = clamp(state.aim.power + arg * 0.04, 0.15, 1); else if (name === 'curlLeft') state.aim.curl = -1; else if (name === 'curlRight') state.aim.curl = 1; else if (name === 'curlNone') state.aim.curl = 0; else if (name === 'difficulty') state.difficulty = (state.difficulty + 1) % 3; }, (ev) => { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; }); const shotKind = new URLSearchParams(location.search).get('shot'); if (shotKind) setShot(shotKind); window.__shotReady = true; initAudio();
resize();

function loop(ts) {
  requestAnimationFrame(loop);
  const now = ts / 1000;
  let dt = now - (loop._last || now);
  loop._last = now;
  if (dt < 0) dt = 0;
  if (dt > 0.033) dt = 0.033;
  if (!state.paused) {
    state.time += dt;
    update(dt);
  }
  render();
  updateStatus();
}

function update(dt) {
  if (state.messageT > 0) state.messageT -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.5);

  // particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  if (state.shot) {
    // only particles/time animate; keep a gentle spray for sweep shot
    if (state.mode === 'sweep' && Math.random() < 0.6) {
      const cs = state.stones[0];
      splash(2, cs.x + 20, cs.y + (Math.random()-0.5)*20);
    }
    return;
  }

  mouseMovedRecently = (state.time - lastMouseT) < 0.5;

  if (state.mode === 'aim') {
    const a = state.aim;
    if (mouseMovedRecently && lastMouse) {
      a.angle = clamp(Math.atan2(lastMouse.y - HACK.y, lastMouse.x - HACK.x), -0.16, 0.16);
    }
    const ax = axis(); const x = ax.aim;
    if (x) a.angle = clamp(a.angle + x * dt * 0.5, -0.16, 0.16);
    const y = ax.power;
    if (y) a.power = clamp(a.power + y * dt * 0.5, 0.15, 1);
    if (keys.has('KeyC')) a.curl = 0;
    if (keys.has('KeyE')) a.curl = clamp(a.curl + dt * 1.5, -1, 1);
    if (keys.has('KeyQ')) a.curl = clamp(a.curl - dt * 1.5, -1, 1);
    if (keys.has('KeyD')) a.curl = a.curl;
  } else if (state.mode === 'aiWait') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      state.aim = chooseShot(state);
      aiDeliver();
    }
  } else if (state.mode === 'sliding') {
    const cur = state.stones.find(function(s){ return s.id === state.currentId - 1; });
    const humanCur = cur && (cur.team === 0 || state.twoPlayer);
    const wantSweep = humanCur && (axis().sweep || mouseDown);
    const aiSweep = (!humanCur) && aiShouldSweep(state);
    state.sweeping = wantSweep || aiSweep;

    if (state.sweeping && cur) {
      const ahead = { x: cur.x + 26, y: cur.y + Math.sin(state.time * 18) * 3 };
      state.brushTrail.push(ahead);
      if (state.brushTrail.length > 220) state.brushTrail.shift();
      splash(2, cur.x + 18, cur.y);
      sweepSfxT -= dt;
      if (sweepSfxT <= 0) { sfx('sweep'); sweepSfxT = 0.12; }
    }

    stepStones(state, dt, state.sweeping);

    let anyMoving = false;
    let lastHit = false;
    for (const s of state.stones) {
      if (s.moving) anyMoving = true;
      if (s.lastHit) { lastHit = true; s.lastHit = false; }
    }
    if (lastHit) { sfx('hit'); state.shake = Math.max(state.shake, 0.25); }

    if (!anyMoving) {
      state.sweeping = false;
      state.turn = 1 - state.turn;
      beginTurn();
    }
  }
}

window.addEventListener('DOMContentLoaded', function(){ resize(); });
requestAnimationFrame(loop);
