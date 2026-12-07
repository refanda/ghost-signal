// Keyboard and mouse input: one shared state object the scenes read each
// frame, plus an edge-triggered key set for one-shot actions (refit, starmap).

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys that went down since the last consumePressed()
    pointer: { x: 0, y: 0, down: false, active: false },
    click: null, // { x, y } of the latest click, consumed by scenes
  };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.pointer.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.down = true;
    input.pointer.active = true;
    input.click = { x: p.x, y: p.y };
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });

  input.consumePressed = (key) => {
    if (input.pressed.has(key)) {
      input.pressed.delete(key);
      return true;
    }
    return false;
  };
  input.clearPressed = () => input.pressed.clear();
  input.takeClick = () => {
    const c = input.click;
    input.click = null;
    return c;
  };

  return input;
}

export function driveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) dx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) dy += 1;
  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }
  return { dx, dy };
}

export function scanHeld(input) {
  return input.keys.has(' ') || input.pointer.down;
}
