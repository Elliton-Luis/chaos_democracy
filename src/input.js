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
    this.onWeaponScroll = null;
    this.onMusicTogglePressed = null;
    this.onDebugTogglePressed = null;
    this.onScopeToggle = null;
    this.onArsenalTogglePressed = null;
    this.onMapVoteTogglePressed = null;
    this.onRequestRuleVote = null;
    this.onCastRuleVote = null;
    this.ruleVoteOpen = false;
    this.onGrenadePressed = null;
    this._lastWheelTime = 0;
    this.crouchToggled = false;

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

      if (this.ruleVoteOpen) {
        if (/^Digit[1-4]$/.test(e.code)) {
          e.preventDefault();
          if (!e.repeat) this.onCastRuleVote?.(Number(e.code.at(-1)) - 1);
        }
        return;
      }

      if (e.code === 'Tab') {
        e.preventDefault();
        if (!this.keys.has('Tab') && this.onScoreboardToggle) {
          this.onScoreboardToggle(true);
        }
      }

      if (e.code === 'KeyR' && !e.repeat && this.isLocked && this.onReloadPressed) {
        this.onReloadPressed();
      }

      if (e.code === 'KeyN' && !e.repeat && this.onMusicTogglePressed) {
        this.onMusicTogglePressed();
      }

      if ((e.code === 'KeyM' || e.code === 'KeyB') && !e.repeat && this.onArsenalTogglePressed) {
        this.onArsenalTogglePressed();
      }

      if (e.code === 'KeyV' && !e.repeat && this.onMapVoteTogglePressed) {
        this.onMapVoteTogglePressed();
      }
      if (e.code === 'KeyT' && !e.repeat) {
        this.onRequestRuleVote?.();
        return;
      }

      // Z alterna agachamento (toggle); correr com Shift desativa o agachamento
      if (e.code === 'KeyZ' && !e.repeat && this.isLocked) {
        this.crouchToggled = !this.crouchToggled;
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.crouchToggled) {
        this.crouchToggled = false;
      }

      if (!e.repeat && this.isLocked && this.onGrenadePressed) {
        if (e.code === 'KeyG') this.onGrenadePressed('frag');
        else if (e.code === 'KeyF') this.onGrenadePressed('flash');
        else if (e.code === 'KeyQ') this.onGrenadePressed('recursion');
        else if (e.code === 'KeyC') this.onGrenadePressed('molotov');
      }

      if (!e.repeat && this.isLocked && this.onWeaponSlotPressed) {
        if (e.code === 'Digit1') this.onWeaponSlotPressed(1);
        else if (e.code === 'Digit2') this.onWeaponSlotPressed(2);
        else if (e.code === 'Digit3') this.onWeaponSlotPressed(3);
        else if (e.code === 'Digit4') this.onWeaponSlotPressed(4);
        else if (e.code === 'Digit5') this.onWeaponSlotPressed(5);
        else if (e.code === 'Digit6') this.onWeaponSlotPressed(6);
        else if (e.code === 'Digit7') this.onWeaponSlotPressed(7);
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
      if (!this.active || !this.isLocked || this.ruleVoteOpen) return;
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2 && this.onScopeToggle) this.onScopeToggle();
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.active) e.preventDefault();
    });

    window.addEventListener('wheel', (e) => {
      if (!this.active || !this.isLocked || this.ruleVoteOpen || !this.onWeaponScroll) return;
      if (Math.abs(e.deltaY) < 4) return;
      const now = performance.now();
      if (now - this._lastWheelTime < 85) return;
      this._lastWheelTime = now;
      this.onWeaponScroll(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active || !this.isLocked || this.ruleVoteOpen) return;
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
      this.crouchToggled = false;
      this.lookDeltaX = 0;
      this.lookDeltaY = 0;
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock();
      }
    }
  }

  setRuleVoteOpen(open) {
    this.ruleVoteOpen = open;
    if (open) {
      this.keys.clear();
      this.mouseDown = false;
      this.consumeLookDelta();
      this.onScoreboardToggle?.(false);
    }
  }

  resetCrouch() {
    this.crouchToggled = false;
  }

  requestPointerLock() {
    if (this.domElement.requestPointerLock) {
      this.domElement.requestPointerLock()?.catch(() => this.onLockChange?.(false));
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
      return { moveX: 0, moveZ: 0, jump: false, sprint: false, crouch: false, fire: false };
    }

    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const jump = this.keys.has('Space');
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    if (sprint && this.crouchToggled) {
      this.crouchToggled = false;
    }

    return {
      moveX: strafe,
      moveZ: forward,
      jump,
      sprint,
      crouch: this.crouchToggled,
      fire: this.mouseDown,
    };
  }
}
