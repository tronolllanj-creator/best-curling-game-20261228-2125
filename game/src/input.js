// game/src/input.js
// Handles keyboard and mouse input, mapping to a logical 1600x900 coordinate space.
// All game modules read from the `input` object exported here.

export const keys = new Set();
export const mouse = { x: 0, y: 0, down: false, inside: false };

let logicalWidth = 1600;
let logicalHeight = 900;
let _onAction = null;
let _toLogical = null;

// Actions the game can respond to. Emits on non-repeat keydown or pointer events.
export function attachInput(canvas, onAction, toLogical) {
  _onAction = onAction;
  _toLogical = toLogical;
  logicalWidth = 1600;
  logicalHeight = 900;

  // --- Keyboard ---
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    // Prevent page scroll on arrow keys and space
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    // Ignore key auto-repeat; only fire discrete actions on first press
    if (e.repeat) return;
    keys.add(code);

    if (code === 'Space' || code === 'Enter') emit('deliver');
    else if (code === 'KeyP' || code === 'Escape') emit('pause');
    else if (code === 'KeyR') emit('restart');
    else if (code === 'KeyM') emit('mute');
    else if (code === 'KeyT') emit('twoPlayer');
    else if (code === 'KeyD') emit('difficulty');
    else if (code === 'KeyQ') emit('curlLeft');
    else if (code === 'KeyE') emit('curlRight');
    else if (code === 'KeyC') emit('curlNone');
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  // --- Mouse / Pointer ---
  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(ev);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toLogical(ev);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.inside = true;
    emit('pointerDown');
  });
  canvas.addEventListener('pointerup', (ev) => {
    mouse.down = false;
    emit('pointerUp');
  });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const sign = ev.deltaY < 0 ? 1 : -1;
    emit('wheel', sign);
  });
}

function emit(name, arg) {
  if (typeof _onAction === 'function') {
    if (arg === undefined) _onAction(name);
    else _onAction(name, arg);
  }
}

/**
 * Build a normalized control axis from keyboard state.
 * - aim:   -1 (A or Left) to +1 (D or Right)
 * - power: -1 (S or Down) to +1 (W or Up)</tr>
 * - sweep: 1 if Space held or mouse button pressed, else 0
 */
export function axis() {
  let aim = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) aim -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) aim += 1;

  let power = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) power += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) power -= 1;

  const sweep = (keys.has('Space') || mouse.down) ? 1 : 0;

  return { aim, power, sweep };
}

export function clearKeys() {
  keys.clear();
  mouse.down = false;
  mouse.inside = false;
}
