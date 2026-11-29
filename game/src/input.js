// Lullock's input: arrow keys or A/D to turn the piece, dragging with the
// mouse to turn it directly, any key or click to begin, R to start over at
// the end. Nothing here is fast: holding a key turns the piece at its gentle
// maximum, and letting go lets it drift on its own.

export function createInput(canvas, handlers) {
  let leftHeld = false;
  let rightHeld = false;
  let dragging = false;
  let lastX = 0;

  function turn() {
    return (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      leftHeld = true;
      handlers.onTurn(turn());
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      rightHeld = true;
      handlers.onTurn(turn());
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
    } else if (event.key === ' ' || event.key === 'Enter') {
      handlers.onBegin();
      event.preventDefault();
    } else {
      handlers.onBegin();
    }
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') leftHeld = false;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') rightHeld = false;
    handlers.onTurn(turn());
  }

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * canvas.width;
  }

  function onPointerDown(event) {
    handlers.onBegin();
    dragging = true;
    lastX = canvasX(event.clientX);
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const x = canvasX(event.clientX);
    // A full drag across the canvas turns the piece a quarter turn.
    handlers.onDrag((x - lastX) * 0.09);
    lastX = x;
  }

  function onPointerUp() {
    dragging = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
}
