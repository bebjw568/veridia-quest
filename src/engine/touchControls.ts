import type { InputAction } from './input.ts';

export interface TouchController {
  clearAll(): void;
  destroy(): void;
}

const DIR_ACTIONS: InputAction[] = ['up', 'down', 'left', 'right'];

function haptic(ms: number): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore vibrate permission/policy errors
    }
  }
}

/**
 * Wires an 8-way sliding thumb D-pad (with pointer capture + deadzone + haptics)
 * and pointer-captured multi-touch action buttons so thumbs can slide and hold
 * simultaneously without losing input or opening mobile context menus.
 */
export function initTouchControls(
  rootEl: HTMLElement,
  onAction: (action: InputAction, active: boolean) => void,
): TouchController {
  const dpad = rootEl.querySelector<HTMLElement>('#dpad-pad');
  const nub = rootEl.querySelector<HTMLElement>('#dpad-nub');
  const dirEls: Partial<Record<InputAction, HTMLElement | null>> = {
    up: rootEl.querySelector<HTMLElement>('.dpad-dir-up'),
    down: rootEl.querySelector<HTMLElement>('.dpad-dir-down'),
    left: rootEl.querySelector<HTMLElement>('.dpad-dir-left'),
    right: rootEl.querySelector<HTMLElement>('.dpad-dir-right'),
  };
  const buttons = Array.from(rootEl.querySelectorAll<HTMLButtonElement>('[data-action]'));

  let dpadPointerId: number | null = null;
  let activeDirKey = '';
  const activeDirSet = new Set<InputAction>();

  // Per-button active pointerId sets for safe multi-touch & hold
  const buttonPointers = new Map<HTMLButtonElement, Set<number>>();
  const cleanupFns: (() => void)[] = [];

  const setDirState = (next: Set<InputAction>): void => {
    const sortedKey = Array.from(next).sort().join('+');
    if (sortedKey !== activeDirKey) {
      if (sortedKey !== '') {
        haptic(8);
      }
      activeDirKey = sortedKey;
    }

    for (const dir of DIR_ACTIONS) {
      const shouldBeActive = next.has(dir);
      const isActive = activeDirSet.has(dir);
      if (shouldBeActive !== isActive) {
        if (shouldBeActive) activeDirSet.add(dir);
        else activeDirSet.delete(dir);
        onAction(dir, shouldBeActive);
      }
      dirEls[dir]?.classList.toggle('is-active', shouldBeActive);
    }
  };

  const resetDpad = (): void => {
    dpadPointerId = null;
    activeDirKey = '';
    for (const dir of DIR_ACTIONS) {
      if (activeDirSet.has(dir)) {
        activeDirSet.delete(dir);
        onAction(dir, false);
      }
      dirEls[dir]?.classList.remove('is-active');
    }
    dpad?.classList.remove('is-active');
    if (nub) {
      nub.style.transform = 'translate(-50%, -50%)';
    }
  };

  const updateDpadFromPoint = (clientX: number, clientY: number): void => {
    if (!dpad) return;
    const rect = dpad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    const maxTravel = Math.min(26, Math.max(16, rect.width * 0.19));
    const clampDist = Math.min(dist, maxTravel);
    const angle = Math.atan2(dy, dx);
    if (nub) {
      const nx = dist > 0.5 ? Math.cos(angle) * clampDist : 0;
      const ny = dist > 0.5 ? Math.sin(angle) * clampDist : 0;
      nub.style.transform = `translate(calc(-50% + ${nx.toFixed(1)}px), calc(-50% + ${ny.toFixed(1)}px))`;
    }

    const next = new Set<InputAction>();
    const deadzone = 12;
    if (dist >= deadzone) {
      // Quantize angle into 8 sectors (45 deg each, centered on cardinals & diagonals)
      const sector = Math.round(angle / (Math.PI / 4));
      switch (sector) {
        case 0:
          next.add('right');
          break;
        case 1:
          next.add('right');
          next.add('down');
          break;
        case 2:
          next.add('down');
          break;
        case 3:
          next.add('left');
          next.add('down');
          break;
        case 4:
        case -4:
          next.add('left');
          break;
        case -3:
          next.add('left');
          next.add('up');
          break;
        case -2:
          next.add('up');
          break;
        case -1:
          next.add('right');
          next.add('up');
          break;
      }
    }

    setDirState(next);
  };

  if (dpad) {
    const onDpadDown = (e: PointerEvent): void => {
      if (dpadPointerId !== null) return;
      e.preventDefault();
      dpadPointerId = e.pointerId;
      dpad.classList.add('is-active');
      try {
        dpad.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure for synthetic events
      }
      updateDpadFromPoint(e.clientX, e.clientY);
    };

    const onDpadMove = (e: PointerEvent): void => {
      if (e.pointerId !== dpadPointerId) return;
      e.preventDefault();
      updateDpadFromPoint(e.clientX, e.clientY);
    };

    const onDpadEnd = (e: PointerEvent): void => {
      if (e.pointerId !== dpadPointerId) return;
      e.preventDefault();
      resetDpad();
    };

    dpad.addEventListener('pointerdown', onDpadDown);
    dpad.addEventListener('pointermove', onDpadMove);
    dpad.addEventListener('pointerup', onDpadEnd);
    dpad.addEventListener('pointercancel', onDpadEnd);
    dpad.addEventListener('lostpointercapture', onDpadEnd);

    cleanupFns.push(() => {
      dpad.removeEventListener('pointerdown', onDpadDown);
      dpad.removeEventListener('pointermove', onDpadMove);
      dpad.removeEventListener('pointerup', onDpadEnd);
      dpad.removeEventListener('pointercancel', onDpadEnd);
      dpad.removeEventListener('lostpointercapture', onDpadEnd);
    });
  }

  for (const btn of buttons) {
    const action = btn.dataset.action as InputAction;
    const pointers = new Set<number>();
    buttonPointers.set(btn, pointers);

    const onDown = (e: PointerEvent): void => {
      e.preventDefault();
      const wasEmpty = pointers.size === 0;
      pointers.add(e.pointerId);
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure for synthetic events
      }
      if (wasEmpty) {
        btn.classList.add('is-active');
        haptic(10);
        onAction(action, true);
      }
    };

    const onEnd = (e: PointerEvent): void => {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault();
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        btn.classList.remove('is-active');
        onAction(action, false);
      }
    };

    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onEnd);
    btn.addEventListener('pointercancel', onEnd);
    btn.addEventListener('lostpointercapture', onEnd);

    cleanupFns.push(() => {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onEnd);
      btn.removeEventListener('pointercancel', onEnd);
      btn.removeEventListener('lostpointercapture', onEnd);
    });
  }

  const suppressContextMenu = (e: Event): void => {
    e.preventDefault();
  };
  rootEl.addEventListener('contextmenu', suppressContextMenu);
  cleanupFns.push(() => rootEl.removeEventListener('contextmenu', suppressContextMenu));

  const clearAll = (): void => {
    resetDpad();
    for (const [btn, pointers] of buttonPointers) {
      if (pointers.size > 0) {
        pointers.clear();
        btn.classList.remove('is-active');
        onAction(btn.dataset.action as InputAction, false);
      }
    }
  };

  window.addEventListener('blur', clearAll);
  cleanupFns.push(() => window.removeEventListener('blur', clearAll));

  return {
    clearAll,
    destroy(): void {
      clearAll();
      for (const fn of cleanupFns) fn();
    },
  };
}
