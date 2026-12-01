// Keyboard and mouse input, read once per frame by the game loop. The ship
// answers in the same frame a key or the mouse moves: keys are polled from a
// live set, and the mouse target is tracked in arena coordinates, so there
// is no input lag beyond the frame itself.

// Keys that steer the skiff, plus the restart key.
const STEER_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
]);

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    // Mouse position in arena coordinates (null until the pointer enters).
    mouseX: null,
    mouseY: null,
    mouseInside: false,
    mouseHeld: false,
    // True for exactly one frame after R or a click on a dead screen.
    restartPressed: false,
    // True for exactly one frame after Enter / Space / click on the title screen.
    startPressed: false,
    // Any key or click, for waking the title screen and the audio context.
    anyPressed: false,
  };

  function arenaPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function refreshSteer() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
  }

  function onKeyDown(event) {
    if (STEER_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    refreshSteer();
    state.anyPressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      state.startPressed = true;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    refreshSteer();
  }

  function onMouseMove(event) {
    const p = arenaPoint(event.clientX, event.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseInside = true;
  }

  function onMouseDown(event) {
    const p = arenaPoint(event.clientX, event.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseInside = true;
    state.mouseHeld = true;
    state.anyPressed = true;
    state.startPressed = true;
  }

  function onMouseUp() {
    state.mouseHeld = false;
  }

  function onBlur() {
    keys.clear();
    refreshSteer();
    state.mouseHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Edge-triggered flags are consumed at the end of each frame.
  state.endFrame = function endFrame() {
    state.restartPressed = false;
    state.startPressed = false;
    state.anyPressed = false;
  };

  state.hasSteerInput = function hasSteerInput() {
    return state.up || state.down || state.left || state.right;
  };

  return state;
}
