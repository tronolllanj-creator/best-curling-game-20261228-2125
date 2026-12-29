// game/src/hud.js
// All draw code lives here. 1600x900 logical canvas, horizontal sheet.

export const W = 1600;
export const H = 900;

// ---------------------------------------------------------------
// rounded rectangle path helper (returns nothing, just builds path)
// ---------------------------------------------------------------
export function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
  else {
    r = Object.assign({ tl: 0, tr: 0, br: 0, bl: 0 }, r);
  }
  ctx.beginPath();
  ctx.moveTo(x + r.tl, y);
  ctx.lineTo(x + w - r.tr, y);
  ctx.arcTo(x + w, y, x + w, y + r.tr, r.tr);
  ctx.lineTo(x + w, y + h - r.br);
  ctx.arcTo(x + w, y + h, x + w - r.br, y + h, r.br);
  ctx.lineTo(x + r.bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - r.bl, r.bl);
  ctx.lineTo(x, y + r.tl);
  ctx.arcTo(x, y, x + r.tl, y, r.tl);
  ctx.closePath();
}

// ---------------------------------------------------------------
// small hammer icon. Axes outward-left/totally stylized.
// width ~64, height ~48, drawn centred at (cx, cy)
// ---------------------------------------------------------------
export function drawHammer(ctx, accent, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // handle
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, 18);
  ctx.lineTo(10, -10);
  ctx.stroke();
  // head
  ctx.fillStyle = accent;
  roundRectPath(ctx, -2, -18, 26, 22, 4);
  ctx.fill();
  // striker face
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRectPath(ctx, 6, -14, 14, 14, 3);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------
// palette / shared text helpers
// ---------------------------------------------------------------
const F = {
  0: '#31d3c1',          // team 0 teal
  1: '#ff9a57',          // team 1 coral/amber
  bg: '#0b1230',         // panel navy
  bgSolid: '#070b1f',
  ink: '#f4f7ff',
  dim: 'rgba(244,247,255,0.72)',
  line: 'rgba(255,255,255,0.14)'
};
function teamCol(t) { return t === 0 ? F[0] : F[1]; }

function setFont(ctx, size, weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
}
function fill(ctx, c) { ctx.fillStyle = c; }

// panel: translucent dark navy with subtle team colour edge on given sides
function panel(ctx, x, y, w, h, team = -1, alpha = 0.78) {
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(11,18,48,${alpha})`;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = team >= 0 ? teamCol(team) : F.line;
  ctx.stroke();
}

function pip(ctx, cx, cy, r, color, empty) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (empty) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

// ---------------------------------------------------------------
// TURN BANNER logic
// ---------------------------------------------------------------
function turnLabel(state) {
  const t = state.turn;
  const name = t ? (state.twoPlayer ? 'RIVAL' : 'AI') : 'YOU';
  const top = (state.mode === 'sliding' || state.mode === 'aim')
    ? state.stones.find(s => s.id === state.currentId && s.moving)
    : null;
  const sweeping = !!state.sweeping && state.mode === 'sliding' && top;
  if (sweeping) return { text: 'SWEEP!  HOLD SPACE', color: F.ink };
  if (state.mode === 'aim') return { text: (t === 0 ? 'YOUR THROW' : (state.twoPlayer ? 'RIVAL' : 'AI') + ' THROW'), color: teamCol(t) };
  return { text: 'STONE SETTLING', color: F.dim };
}

// ---------------------------------------------------------------
// drawHUD - top bar + scoreboard + turn banner + aim panel + hints + message + paused
// ---------------------------------------------------------------
export function drawHUD(ctx, state) {
  const shot = (state.thrown ? state.thrown[0] + state.thrown[1] : 0);
  const total = shot + 1;
  const ends = 4;
  // pull ENDS / STONES from config-like contract; fall back to literals.
  const ENDS_N = (globalThis.__ENDS__ != null) ? globalThis.__ENDS__ : 4;
  const SPN = (globalThis.__SPN__ != null) ? globalThis.__SPN__ : 6;

  // ------------------------------- top bar
  panel(ctx, 20, 18, W - 40, 70, -1, 0.85);

  // name on left
  setFont(ctx, 22, 800); ctx.textBaseline = 'middle';
  fill(ctx, F.ink); ctx.textAlign = 'left';
  ctx.fillText('FROSTBITE ALLEY', 46, 56);

  // center: END n/ENDS
  setFont(ctx, 40, 900);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  fill(ctx, F.ink);
  ctx.fillText('END ' + state.end + ' / ' + ENDS_N, W / 2, 52);
  setFont(ctx, 15, 700);
  fill(ctx, F.dim);
  ctx.fillText('SHOT ' + total + ' / ' + (SPN * ENDS_N), W / 2, 74);

  // right: mute + 2P + difficulty
  setFont(ctx, 16, 700);
  ctx.textAlign = 'right';
  fill(ctx, F.dim);
  ctx.fillText('M ' + (state.muted ? 'muted' : 'sound'), W - 380, 44);
  fill(ctx, F.ink);
  ctx.fillText(state.twoPlayer ? '2P ON' : 'VS AI', W - 380, 70);
  fill(ctx, F.dim);
  ctx.fillText('LV ' + (state.difficulty || 1), W - 250, 44);
  fill(ctx, F.ink);
  ctx.fillText(state.paused ? 'PAUSED' : 'LIVE', W - 250, 70);

  // ------------------------------- scoreboard chips (left of top bar, below title area is too small; stack on top bar right)
  drawScoreChip(ctx, state, 430, 18);   // team 0
  drawScoreChip(ctx, state, 1060, 18);  // team 1

  // turn banner
  const lab = turnLabel(state);
  setFont(ctx, 28, 900);
  roundRectPath(ctx, W/2 - 180, 196, 360, 42, 12);
  fill(ctx, 'rgba(0,0,0,0.55)'); ctx.fill();
  ctx.fillStyle = lab.color; ctx.textAlign = 'center'; ctx.fillText(lab.text, W/2, 219);

  // message banner
  if (state.message && state.messageT > 0) {
    const a = Math.min(1, state.messageT / 0.5);
    roundRectPath(ctx, W/2 - 260, 160, 520, 50, 14);
    ctx.fillStyle = `rgba(7,11,31,${0.85 * a})`; ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.2*a})`; ctx.lineWidth = 2; ctx.stroke();
    setFont(ctx, 26, 900);
    ctx.fillStyle = `rgba(244,247,255,${a})`;
    ctx.textAlign = 'center'; ctx.textBaseline='middle';
    ctx.fillText(state.message, W/2, 185);
  }

  // aim panel (bottom-left)
  if (state.mode === 'aim') drawAimPanel(ctx, state);

  // controls hint, bottom
  panel(ctx, 20, H - 54, W - 40, 36, -1, 0.55);
  setFont(ctx, 16, 700);
  ctx.fillStyle = F.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(
    'MOUSE aim    WHEEL / W-S power    Q / E curl    SPACE deliver (hold to sweep)    T 2P    D difficulty    P pause    R restart    M mute',
    W / 2, H - 36);

  // paused overlay
  if (state.paused) {
    ctx.fillStyle = 'rgba(3,6,18,0.65)'; ctx.fillRect(0, 0, W, H);
    setFont(ctx, 84, 900);
    ctx.fillStyle = F.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', W/2, H/2 - 30);
    setFont(ctx, 26, 800);
    ctx.fillStyle = F.dim;
    ctx.fillText('P to resume    R to restart', W/2, H/2 + 30);
  }
}

const SHOT_CAP = 6;
 const ENDS_ = 4;
 const ENDS2 = ENDS_;
function drawScoreChip(ctx, state, x, y) {
  const t = x < W / 2 ? 0 : 1;
  const col = teamCol(t);
  const w = 380, h = 88;
  // chip slightly overlaps top bar
  panel(ctx, x, y + 78, w, h, t, 0.88);

  const name = t === 0 ? 'PLAYER' : (state.twoPlayer ? 'RIVAL' : 'AI');
  const sc = state.scores ? state.scores[t] : 0;
  const isHammer = state.hammer === t;
  const thrown = (state.thrown ? state.thrown[t] : 0);
  const remaining = Math.max(0, 6 - ((state.end * 6) + ((state.turn === t) ? thrown : 6)));
  // simpler: remaining tokens for current end
  const doneThisEnd = state.thrown ? state.thrown[t] : 0;
  const left = Math.max(0, 6 - doneThisEnd);

  // team dot + name
  ctx.beginPath(); ctx.arc(x + 28, y + 122, 14, 0, Math.PI*2);
  ctx.fillStyle = col; ctx.fill();
  setFont(ctx, 20, 800); ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle = F.ink; ctx.fillText(name, x + 52, y + 122);

  // score
  setFont(ctx, 56, 900);
  ctx.textAlign='right';
  ctx.fillStyle = F.ink;
  ctx.fillText(String(sc), x + w - 28, y + 126);
  setFont(ctx, 14,700); ctx.fillStyle=F.dim; ctx.fillText('SCORE', x + w - 28, y + 96);

  // hammer badge
  if (isHammer) {
    const hx = x + 258, hy = y + 122;
    drawHammer(ctx, col, hx, hy, 0.9);
    setFont(ctx, 14, 900);
    ctx.fillStyle = col; ctx.textAlign='center';
    ctx.fillText('HAMMER', hx, hy + 32);
  }

  // pips: 6 circles for remaining stones in current end
  const py = y + 152;
  const startX = x + 60;
  const step = 26, r = 9;
  for (let i = 0; i < 6; i++) {
    const filled = i < left;
    pip(ctx, startX + i * step, py, r, col, !filled);
  }
}

// ------------------------------- aim panel
function drawAimPanel(ctx, state) {
  const { power, curl, angle } = state.aim;
  const t = state.turn;
  const col = teamCol(t);
  const x = 24, y = H - 240, w = 560, h = 170;
  panel(ctx, x, y, w, h, t, 0.86);

  // header
  setFont(ctx, 16, 800); ctx.fillStyle = F.dim; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText('AIM', x + 18, y + 20);

  // POWER bar (left half)
  const barY = y + 38, barH = 56, labelW = 70, barX = x + 18 + labelW, barW = w - 2*18 - labelW - 150;
  setFont(ctx, 14, 800); ctx.fillStyle = F.dim;
  ctx.fillText('POWER', x + 18, barY + barH/2);

  roundRectPath(ctx, barX, barY, barW, barH, 8);
  // gradient teal -> coral
  const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  g.addColorStop(0, F[0]); g.addColorStop(0.45, '#fff6c9'); g.addColorStop(1, F[1]);
  ctx.fillStyle = g; ctx.fill();
  // dim unfilled track
  roundRectPath(ctx, barX, barY, barW, barH, 8);
  ctx.save();
  ctx.beginPath(); ctx.rect(barX + barW*power, barY, barW*(1-power)+2, barH);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.restore();
  // marker
  const mx = barX + barW * power;
  ctx.fillStyle = F.ink;
  ctx.beginPath();
  ctx.moveTo(mx - 10, barY - 6);
  ctx.lineTo(mx + 10, barY - 6);
  ctx.lineTo(mx, barY + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = F.ink; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(mx, barY + 6); ctx.lineTo(mx, barY + barH - 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth=1;
  roundRectPath(ctx, barX, barY, barW, barH, 8); ctx.stroke();
  setFont(ctx, 18, 900); ctx.fillStyle=F.ink; ctx.textAlign='center';
  ctx.fillText(Math.round(power*100)+'%', mx, barY + barH/2 + 2);

  // CURL indicator (right half)
  const cw = 140, cx = x + w - 18 - cw, cy = y + 38, chh = 56;
  setFont(ctx, 14, 800); ctx.fillStyle = F.dim; ctx.textAlign='left';
  ctx.fillText('CURL', cx + 6, cy + 14);
  const labels = ['L', 'S', 'R'];
  const idx = curl < -0.08 ? 0 : (curl > 0.08 ? 2 : 1);
  for (let i=0;i<3;i++){
    const ax = cx + 18 + i*44, ay = cy + chh - 14;
    ctx.strokeStyle = i===idx ? col : 'rgba(255,255,255,0.25)';
    ctx.fillStyle = i===idx ? col : 'rgba(255,255,255,0.25)';
    ctx.lineWidth=3; ctx.lineJoin='round';
    ctx.beginPath();
    if (i===0){ // left curve
      ctx.arc(ax+10, ay, 16, -Math.PI/2, Math.PI); ctx.stroke();
    } else if (i===1){ // straight
      ctx.moveTo(ax+10, ay-14); ctx.lineTo(ax+10, ay+14); ctx.stroke();
    } else { // right curve
      ctx.arc(ax-10, ay, 16, -Math.PI/2, Math.PI/2); ctx.stroke();
    }
    setFont(ctx, 14, 800); ctx.textAlign='center';
    ctx.fillText(labels[i], ax+10, ay + 26);
  }
  // arrow arrow arrow visual
  const headX = cx + cw/2, headY = cy + 30;
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=3;
  ctx.beginPath();
  if (curl < -0.08){ ctx.moveTo(headX-18, headY); ctx.lineTo(headX+10, headY); ctx.moveTo(headX-12, headY-8); ctx.lineTo(headX-2, headY); ctx.lineTo(headX-12, headY+8); }
  else if (curl > 0.08){ ctx.moveTo(headX-10, headY); ctx.lineTo(headX+18, headY); ctx.moveTo(headX+12, headY-8); ctx.lineTo(headX+22, headY); ctx.lineTo(headX+12, headY+8); }
  else { ctx.moveTo(headX-20, headY); ctx.lineTo(headX+20, headY); ctx.moveTo(headX-10, headY-8); ctx.lineTo(headX, headY); ctx.lineTo(headX-10, headY+8); }
  ctx.stroke();
  setFont(ctx, 13, 700); ctx.textAlign='center';
  ctx.fillText(Math.abs(curl).toFixed(2), headX, headY+24);

  // angle readout
  const deg = (angle*180/Math.PI);
  setFont(ctx, 16, 800); ctx.fillStyle=F.ink; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText('ANGLE', x + 18, y + h - 20);
  ctx.fillStyle=col;
  ctx.fillText(deg.toFixed(1) + ' deg', x + 110, y + h - 20);
  ctx.fillStyle=F.dim;
  ctx.fillText(state.turn===0 ? 'YOUR TURN' : (state.twoPlayer?'RIVAL':'AI')+' TURN', x + 18 + (w-320), y + h - 20);
}

// ---------------------------------------------------------------
// drawTitle
// ---------------------------------------------------------------
export function drawTitle(ctx, state) {
  // Pulsing prompt at bottom
  const t = (state.time || 0);
  const pulse = 0.55 + 0.45 * Math.sin(t * 4);

  // translucent panel left-of-centre
  const pw = 640, ph = 560;
  const px = W/2 - pw - 60, py = (H - ph)/2;
  panel(ctx, px, py, pw, ph, -1, 0.9);

  // glow accent stripe on left
  ctx.fillStyle = F[0]; ctx.fillRect(px, py, 6, ph);
  ctx.fillStyle = F[1]; ctx.fillRect(px + pw - 6, py, 6, ph);

  // NAME - huge
  setFont(ctx, 76, 900);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = F.ink;
  ctx.fillText('FROSTBITE', px + pw/2, py + 70);
  ctx.fillStyle = F[0];
  ctx.fillText('ALLEY', px + pw/2, py + 145);

  // subtitle
  setFont(ctx, 20, 700);
  ctx.fillStyle = F.dim;
  ctx.fillText('AN ORIGINAL 4-END CURLING RIVALRY', px + pw/2, py + 200);

  // feature lines
  const feats = [
    'Real curl, stone collisions and takeouts',
    'Sweeping reshapes the stone in motion',
    'Hammer and per-end scoring are enforced',
    'Face the AI -- or a human rival (T to toggle)',
    '4 ends x 6 stones per side'
  ];
  setFont(ctx, 18, 600);
  ctx.textAlign = 'left';
  let fy = py + 250;
  for (const f of feats) {
    ctx.fillStyle = F.dim;
    ctx.textAlign = 'left';
    ctx.fillText('\u00b7', px + 50, fy);
    ctx.fillStyle = F.ink;
    ctx.fillText(f, px + 70, fy);
    fy += 30;
  }

  // controls
  setFont(ctx, 16, 700);
  ctx.textAlign='left';
  fy += 8;
  ctx.fillStyle=F.dim;
  ctx.fillText('MOUSE aim    WHEEL / W-S power    Q / E curl    SPACE throw', px + 50, fy);
  fy += 22;
  ctx.fillStyle=F.ink;
  ctx.fillText('hold SPACE to sweep    2P with T    difficulty D', px + 50, fy);

  // pulsing ENTER prompt
  setFont(ctx, 40, 900);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = `rgba(244,247,255,${0.45 + 0.55*pulse})`;
  ctx.fillText('ENTER  OR  CLICK  TO  PLAY', px + pw/2, py + ph - 50);
  setFont(ctx, 14, 700);
  ctx.fillStyle=F.dim;
  ctx.fillText('free - no login, no ads', px + pw/2, py + ph - 24);

  // blinking cursor on right side
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle= F[0];
    ctx.fillRect(px + pw/2 + 350, py + ph - 55, 18, 14);
  }
}

// ---------------------------------------------------------------
// drawEndScore
// ---------------------------------------------------------------
export function drawEndScore(ctx, state) {
  const ls = state.lastScore || { team: -1, points: 0 };
  const endNo = state.end; // ending display
  const nextHammer = state.hammer;
  const tw = 720, th = 320;
  const x = W/2 - tw/2, y = H/2 - th/2;
  panel(ctx, x, y, tw, th, -1, 0.92);

  // title
  setFont(ctx, 30, 900); ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=F.ink;
  ctx.fillText('END ' + endNo + ' OVER', W/2, y + 40);

  // result line
  setFont(ctx, 28, 800);
  let resultText, resultColor;
  if (ls.points > 0) {
    const tName = ls.team === 0 ? 'PLAYER' : (state.twoPlayer ? 'RIVAL' : 'AI');
    resultText = tName + ' SCORES ' + ls.points;
    resultColor = teamCol(ls.team);
  } else {
    resultText = 'BLANK END - NO SCORING';
    resultColor = F.dim;
  }
  ctx.fillStyle = resultColor;
  ctx.fillText(resultText, W/2, y + 100);

  // running score
  setFont(ctx, 20, 700);
  ctx.textAlign='center';
  ctx.fillStyle=F.dim;
  ctx.fillText('RUNNING SCORE', W/2, y + 150);
  setFont(ctx, 56, 900);
  const s0 = state.scores ? state.scores[0] : 0;
  const s1 = state.scores ? state.scores[1] : 0;
  ctx.fillStyle = F[0];
  ctx.fillText(String(s0), W/2 - 80, y + 200);
  ctx.fillStyle = F[1];
  ctx.fillText(String(s1), W/2 + 80, y + 200);
  ctx.fillStyle=F.dim; setFont(ctx, 30,800);
  ctx.fillText('-', W/2, y + 200);

  // hammer next
  const hammerTeam = nextHammer;
  setFont(ctx, 18, 800);
  ctx.fillStyle = teamCol(hammerTeam);
  ctx.textAlign='center';
  ctx.fillText('NEXT HAMMER: ' + (hammerTeam===0?'PLAYER':(state.twoPlayer?'RIVAL':'AI')), W/2, y + 250);
  drawHammer(ctx, teamCol(hammerTeam), W/2 - 150, y + 252, 0.6);

  // enter prompt
  setFont(ctx, 24, 800);
  ctx.fillStyle=F.ink;
  ctx.fillText('ENTER : NEXT END', W/2, y + 290);
}

// ---------------------------------------------------------------
// drawFinal
// ---------------------------------------------------------------
export function drawFinal(ctx, state) {
  const t = state.winner;
  const col = teamCol(t);
  const tw = 820, th = 420;
  const x = W/2 - tw/2, y = H/2 - th/2;
  panel(ctx, x, y, tw, th, t, 0.92);

  setFont(ctx, 26, 900); ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle = F.dim;
  ctx.fillText('CHAMPION', W/2, y + 50);

  setFont(ctx, 72, 900);
  ctx.fillStyle = col;
  ctx.fillText(t === 0 ? 'PLAYER WINS' : (state.twoPlayer ? 'RIVAL WINS' : 'AI WINS'), W/2, y + 130);

  setFont(ctx, 64, 900);
  const s0 = state.scores ? state.scores[0] : 0;
  const s1 = state.scores ? state.scores[1] : 0;
  ctx.fillStyle = F[0];
  ctx.fillText(String(s0), W/2 - 120, y + 220);
  ctx.fillStyle = F.dim; setFont(ctx, 40, 800);
  ctx.fillText('-', W/2, y + 220);
  ctx.fillStyle = F[1]; setFont(ctx, 64, 900);
  ctx.fillText(String(s1), W/2 + 120, y + 220);

  setFont(ctx, 20, 700);
  ctx.fillStyle=F.dim;
  ctx.fillText('Final four-end tally', W/2, y + 285);

  // small champion hammer badge
  drawHammer(ctx, col, W/2, y + 340, 1.1);

  setFont(ctx, 26, 900);
  ctx.fillStyle=F.ink;
  ctx.fillText('ENTER : PLAY AGAIN', W/2, y + 395);
}
