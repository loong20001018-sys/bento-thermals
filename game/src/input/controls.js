/**
 * Keyboard + Mouse flight controls for Bento Thermals.
 * Supports Arrows/WASD pitch & roll, Q/E rudder yaw, Shift/Ctrl aero trim/flare,
 * pointer mouse steering, and action hotkeys (C, P/Esc, H, R, M).
 */

import { clamp } from '../math3d.js';

export function createInputController(canvas, callbacks) {
  const keys = new Set();
  const state = {
    mouseActive: false,
    mouseDragging: false,
    mouseX: 0, // -1..1
    mouseY: 0, // -1..1
  };

  function onKeyDown(e) {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    const firstPress = !keys.has(code);
    keys.add(code);

    if (!firstPress) return;
    callbacks.onUserGesture?.();

    if (code === 'KeyC') callbacks.onToggleCamera?.();
    else if (code === 'KeyP' || code === 'Escape') callbacks.onTogglePause?.();
    else if (code === 'KeyH') callbacks.onToggleHelp?.();
    else if (code === 'KeyR') callbacks.onRestart?.();
    else if (code === 'KeyM') callbacks.onToggleMute?.();
    else if (code === 'KeyG') {
      state.mouseActive = !state.mouseActive;
      callbacks.onMouseModeChange?.(state.mouseActive);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onBlur() {
    keys.clear();
    state.mouseDragging = false;
  }

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    // Apply comfortable center deadzone
    state.mouseX = Math.abs(nx) < 0.08 ? 0 : clamp((nx - Math.sign(nx) * 0.08) / 0.72, -1, 1);
    state.mouseY = Math.abs(ny) < 0.08 ? 0 : clamp((ny - Math.sign(ny) * 0.08) / 0.72, -1, 1);
  }

  function onPointerDown(e) {
    if (e.target !== canvas) return;
    state.mouseDragging = true;
    updatePointer(e);
    callbacks.onUserGesture?.();
  }

  function onPointerMove(e) {
    if (state.mouseDragging || state.mouseActive) {
      updatePointer(e);
    }
  }

  function onPointerUp() {
    state.mouseDragging = false;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    getControlVector() {
      let pitch = 0;
      let roll = 0;
      let yaw = 0;
      let trim = 0;

      // Pitch: ArrowUp / S pulls nose up (climb); ArrowDown / W noses down (dive)
      if (keys.has('ArrowUp') || keys.has('KeyS')) pitch += 1;
      if (keys.has('ArrowDown') || keys.has('KeyW')) pitch -= 1;

      // Roll: ArrowRight / D banks right; ArrowLeft / A banks left
      if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;

      // Fine rudder yaw
      if (keys.has('KeyE')) yaw += 1;
      if (keys.has('KeyQ')) yaw -= 1;

      // Aero Trim: Shift = tuck nose / build speed; Ctrl / B / Space = airbrake flare
      if (keys.has('ShiftLeft') || keys.has('ShiftRight')) trim += 1;
      if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyB') || keys.has('Space')) {
        trim -= 1;
      }

      // Blend mouse steering when dragging on canvas or mouse-steer toggled on
      if (state.mouseDragging || state.mouseActive) {
        if (roll === 0) roll = state.mouseX * 0.92;
        if (pitch === 0) pitch = state.mouseY * 0.82;
      }

      return {
        pitch: clamp(pitch, -1, 1),
        roll: clamp(roll, -1, 1),
        yaw: clamp(yaw, -1, 1),
        trim: clamp(trim, -1, 1),
        mouseSteering: state.mouseDragging || state.mouseActive,
      };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
