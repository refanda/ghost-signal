// GHOST SIGNAL — keyboard and mouse input. Keys land in state.keys; clicks are
// delivered as canvas coordinates so each screen can hit-test its own buttons.

import { markGesture } from './audio.js';

export function bindInput(state, canvas, onKey, onClick) {
  window.addEventListener('keydown', (event) => {
    markGesture();
    if (event.repeat) return;
    state.keys.add(event.code);
    onKey(event.code);
  });
  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    state.keys.clear();
  });
  canvas.addEventListener('mousedown', (event) => {
    markGesture();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    onClick((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
  });
}
