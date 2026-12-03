// ============================================================================
// Core Engine — requestAnimationFrame Game Loop & State Controller
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';

export class GameEngine {
  constructor(canvas, { onUpdate, onRender }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.state = GAME_CONFIG.STATES.MENU;
    this.running = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;

    this._handleResize = this._resizeCanvas.bind(this);
    window.addEventListener('resize', this._handleResize);
    this._resizeCanvas();
  }

  _resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.dpr = dpr;
  }

  setState(newState) {
    this.state = newState;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();

    const tick = (now) => {
      if (!this.running) return;

      // Clamp dt to 50ms to prevent collision tunneling after tab switches
      const dt = Math.min(0.05, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;
      this.elapsedTime += dt;

      this.ctx.setTransform(this.dpr || 1, 0, 0, this.dpr || 1, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
      this.onUpdate(dt, this.state, this.elapsedTime);
      this.onRender(this.ctx, this.state, this.elapsedTime);

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
