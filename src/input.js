// Gerencia teclado, mouse e Pointer Lock de forma desacoplada da lógica do jogo.

export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.mouseDown = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.isLocked = false;
    this.active = false;

    this.onLockChange = null;
    this.onReloadPressed = null;
    this.onScoreboardToggle = null;
    this.onWeaponSlotPressed = null;
    this.onMusicTogglePressed = null;
    this.onDebugTogglePressed = null;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3' && !e.repeat) {
        e.preventDefault();
        if (this.onDebugTogglePressed) this.onDebugTogglePressed();
        return;
      }

      if (!this.active) return;

      if (e.code === 'Tab') {
        e.preventDefault();
        if (!this.keys.has('Tab') && this.onScoreboardToggle) {
          this.onScoreboardToggle(true);
        }
      }

      if (e.code === 'KeyR' && !e.repeat && this.isLocked && this.onReloadPressed) {
        this.onReloadPressed();
      }

      if (e.code === 'KeyM' && !e.repeat && this.onMusicTogglePressed) {
        this.onMusicTogglePressed();
      }

      if (!e.repeat && this.isLocked && this.onWeaponSlotPressed) {
        if (e.code === 'Digit1') this.onWeaponSlotPressed(1);
        else if (e.code === 'Digit2') this.onWeaponSlotPressed(2);
        else if (e.code === 'Digit3') this.onWeaponSlotPressed(3);
      }

      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Tab' && this.onScoreboardToggle) {
        this.onScoreboardToggle(false);
      }
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      if (this.onScoreboardToggle) this.onScoreboardToggle(false);
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.active || !this.isLocked) return;
      if (e.button === 0) this.mouseDown = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active || !this.isLocked) return;
      this.lookDeltaX += e.movementX || 0;
      this.lookDeltaY += e.movementY || 0;
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.domElement;
      if (!this.isLocked) {
        this.mouseDown = false;
      }
      if (this.onLockChange) {
        this.onLockChange(this.isLocked);
      }
    });
  }

  setActive(active) {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.mouseDown = false;
      this.lookDeltaX = 0;
      this.lookDeltaY = 0;
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock();
      }
    }
  }

  requestPointerLock() {
    if (this.domElement.requestPointerLock) {
      this.domElement.requestPointerLock();
    }
  }

  consumeLookDelta() {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }

  getMoveInput() {
    if (!this.isLocked) {
      return { moveX: 0, moveZ: 0, jump: false, sprint: false, fire: false };
    }

    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const jump = this.keys.has('Space');
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    return {
      moveX: strafe,
      moveZ: forward,
      jump,
      sprint,
      fire: this.mouseDown,
    };
  }
}
