// GHOST SIGNAL — keyboard + mouse input. One shared held-key set, one
// press queue, and one mouse position; the game loop reads them, screens
// never attach their own listeners. The press queue matters: a quick tap
// (keydown + keyup inside one frame) must still reach the game, so a press
// is only consumed when the loop asks for it — never by the keyup.

export function createInput(canvas) {
  const keys = new Set(); // currently held
  const pressed = new Set(); // pressed since the loop last consumed them
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    keys,
    mouse,
    // Consume one pending click (true once per press).
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    // Consume one pending key press (true once per press, even a quick tap).
    takeKey(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    held(code) {
      return keys.has(code);
    },
  };
}
