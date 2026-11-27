// Keyboard + mouse input. Jump: Space / ArrowUp / W / left mouse click / on-screen JUMP
// button. Slide: ArrowDown / S / right mouse click / on-screen SLIDE button. The game also
// reads pointer movement: holding the mouse over the left half of the screen and clicking
// slides, over the right half jumps — so a mouse-only player can do everything.

export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_SLIDE = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  let actions = 0;
  let jumpHeld = false;
  let slideHeld = false;
  const keys = new Set();

  function press(action) {
    actions |= action;
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      press(ACTION_JUMP | ACTION_CONFIRM);
      jumpHeld = true;
      e.preventDefault();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      press(ACTION_SLIDE);
      slideHeld = true;
      e.preventDefault();
    } else if (e.code === 'Enter') {
      press(ACTION_CONFIRM);
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      press(ACTION_PAUSE);
    } else if (e.code === 'KeyM') {
      press(ACTION_MUTE);
    } else if (e.code === 'KeyR') {
      press(ACTION_CONFIRM);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') jumpHeld = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') slideHeld = false;
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (e.button === 2) {
      press(ACTION_SLIDE);
      slideHeld = true;
    } else if (x < 0.5) {
      press(ACTION_SLIDE);
      slideHeld = true;
    } else {
      press(ACTION_JUMP | ACTION_CONFIRM);
      jumpHeld = true;
    }
    e.preventDefault();
  }

  function onPointerUp(e) {
    if (e.button === 2) slideHeld = false;
    else jumpHeld = false;
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    get jumpHeld() {
      return jumpHeld;
    },
    get slideHeld() {
      return slideHeld;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
