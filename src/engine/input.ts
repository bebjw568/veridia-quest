export type InputAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'attack'
  | 'item'
  | 'shield'
  | 'dash'
  | 'cycleItem'
  | 'select1'
  | 'select2'
  | 'select3'
  | 'select4'
  | 'select5'
  | 'select6'
  | 'pause'
  | 'mute'
  | 'confirm';

const KEY_MAP: Record<string, InputAction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyZ: 'attack',
  KeyJ: 'attack',
  Space: 'attack',
  KeyX: 'item',
  KeyK: 'item',
  ShiftLeft: 'shield',
  ShiftRight: 'shield',
  KeyL: 'shield',
  KeyC: 'dash',
  KeyF: 'dash',
  KeyQ: 'cycleItem',
  KeyE: 'cycleItem',
  Tab: 'cycleItem',
  Digit1: 'select1',
  Digit2: 'select2',
  Digit3: 'select3',
  Digit4: 'select4',
  Digit5: 'select5',
  Digit6: 'select6',
  Escape: 'pause',
  KeyP: 'pause',
  KeyM: 'mute',
  Enter: 'confirm',
};

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'Tab',
]);

export class InputManager {
  private keyHeld = new Set<InputAction>();
  private touchHeld = new Set<InputAction>();
  private prevHeld = new Set<InputAction>();
  private justPressedSet = new Set<InputAction>();
  private justReleasedSet = new Set<InputAction>();
  private activeCodes = new Map<string, InputAction>();
  private onInteract?: () => void;

  private isDialogOpen: () => boolean;

  constructor(isDialogOpen: () => boolean, onFirstInteract?: () => void) {
    this.isDialogOpen = isDialogOpen;
    this.onInteract = onFirstInteract;

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.onInteract?.();
    if (this.isDialogOpen()) return;
    const action = KEY_MAP[e.code];
    if (!action) return;
    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    this.activeCodes.set(e.code, action);
    this.keyHeld.add(action);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const action = this.activeCodes.get(e.code) ?? KEY_MAP[e.code];
    this.activeCodes.delete(e.code);
    if (!action) return;
    let stillHeld = false;
    for (const a of this.activeCodes.values()) {
      if (a === action) {
        stillHeld = true;
        break;
      }
    }
    if (!stillHeld) {
      this.keyHeld.delete(action);
    }
  };

  private handleBlur = (): void => {
    this.activeCodes.clear();
    this.keyHeld.clear();
    this.touchHeld.clear();
  };

  setTouchAction(action: InputAction, active: boolean): void {
    if (active) {
      this.onInteract?.();
      this.touchHeld.add(action);
    } else {
      this.touchHeld.delete(action);
    }
  }

  update(): void {
    const current = new Set<InputAction>();
    for (const a of this.keyHeld) current.add(a);
    for (const a of this.touchHeld) current.add(a);

    this.justPressedSet.clear();
    this.justReleasedSet.clear();

    for (const a of current) {
      if (!this.prevHeld.has(a)) this.justPressedSet.add(a);
    }
    for (const a of this.prevHeld) {
      if (!current.has(a)) this.justReleasedSet.add(a);
    }
    this.prevHeld = current;
  }

  held(action: InputAction): boolean {
    return this.prevHeld.has(action);
  }

  justPressed(action: InputAction): boolean {
    return this.justPressedSet.has(action);
  }

  justReleased(action: InputAction): boolean {
    return this.justReleasedSet.has(action);
  }

  confirmJustPressed(): boolean {
    return this.justPressed('confirm') || this.justPressed('attack');
  }

  skipJustPressed(): boolean {
    return this.confirmJustPressed() || this.justPressed('pause');
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
