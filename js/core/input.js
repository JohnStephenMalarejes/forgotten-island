// ============================================================================
// Input Manager — Keyboard (WASD + Arrows + Action) & Touch D-Pad Support
// ============================================================================

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.touchDir = { up: false, down: false, left: false, right: false };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    this._bindTouchControls();
  }

  _handleKeyDown(e) {
    // Allow normal typing when focused in form inputs
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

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

    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  }

  _handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _handleBlur() {
    this.keys.clear();
    this.justPressed.clear();
    this.touchDir = { up: false, down: false, left: false, right: false };
  }

  _bindTouchControls() {
    const dpadBtns = document.querySelectorAll('.dpad-btn');
    dpadBtns.forEach((btn) => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        this.touchDir[dir] = true;
      };
      const end = (e) => {
        e.preventDefault();
        this.touchDir[dir] = false;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
      btn.addEventListener('pointercancel', end);
    });

    const actBtn = document.getElementById('touch-interact');
    if (actBtn) {
      actBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.justPressed.add('KeyE');
      });
    }
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumePress(...codes) {
    for (const code of codes) {
      if (this.justPressed.has(code)) {
        this.justPressed.delete(code);
        return true;
      }
    }
    return false;
  }

  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.isDown('KeyW') || this.isDown('ArrowUp') || this.touchDir.up) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown') || this.touchDir.down) y += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft') || this.touchDir.left) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight') || this.touchDir.right) x += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  endFrame() {
    this.justPressed.clear();
  }
}
