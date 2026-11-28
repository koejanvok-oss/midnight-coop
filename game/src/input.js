// Midnight Coop — keyboard and mouse input.
// One job: turn raw browser events into a small, testable input state.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    // World-space point of the last mouse click, or null once consumed.
    clickPoint: null,
    // True for one frame after Enter is pressed.
    enterPressed: false,
    // True for one frame after R is pressed.
    restartPressed: false,
    // True for one frame after Space (or a click) asks for a gobble.
    gobblePressed: false,
    // Canvas bounding box, refreshed on each event so clicks map correctly.
    rect: null,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  function refreshRect() {
    input.rect = canvas.getBoundingClientRect();
  }

  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      input.keys.add(mapped);
      event.preventDefault();
    }
    if (event.code === 'Enter' && !event.repeat) input.enterPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if (event.code === 'Space' && !event.repeat) {
      input.gobblePressed = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input.keys.delete(mapped);
  });

  canvas.addEventListener('mousedown', (event) => {
    refreshRect();
    const scaleX = canvas.width / input.rect.width;
    const scaleY = canvas.height / input.rect.height;
    input.clickPoint = {
      x: (event.clientX - input.rect.left) * scaleX,
      y: (event.clientY - input.rect.top) * scaleY,
    };
    input.gobblePressed = true;
  });

  // Movement vector from the keys currently held, normalised.
  input.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (input.keys.has('left')) x -= 1;
    if (input.keys.has('right')) x += 1;
    if (input.keys.has('up')) y -= 1;
    if (input.keys.has('down')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };

  // One-frame flags are cleared by the game loop after each update.
  input.endFrame = function endFrame() {
    input.enterPressed = false;
    input.restartPressed = false;
    input.gobblePressed = false;
  };

  return input;
}
