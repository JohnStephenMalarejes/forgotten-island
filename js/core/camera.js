// ============================================================================
// 2D RPG Camera — Smooth Player Tracking, Boundary Clamping & Screen Shake
// ============================================================================

export class Camera {
  constructor(viewportWidth, viewportHeight, scale = 1.5) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.scale = scale;

    this.x = 0;
    this.y = 0;
    this.worldWidth = viewportWidth;
    this.worldHeight = viewportHeight;

    this.shakeDuration = 0;
    this.shakeMagnitude = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  setViewport(width, height) {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  setWorldBounds(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  triggerShake(magnitude = 5, duration = 0.25) {
    this.shakeMagnitude = magnitude;
    this.shakeDuration = duration;
  }

  follow(targetX, targetY, dt, instant = false) {
    const viewW = this.viewportWidth / this.scale;
    const viewH = this.viewportHeight / this.scale;

    let desiredX = targetX - viewW / 2;
    let desiredY = targetY - viewH / 2;

    if (this.worldWidth > viewW) {
      desiredX = Math.max(0, Math.min(desiredX, this.worldWidth - viewW));
    } else {
      desiredX = (this.worldWidth - viewW) / 2;
    }

    if (this.worldHeight > viewH) {
      desiredY = Math.max(0, Math.min(desiredY, this.worldHeight - viewH));
    } else {
      desiredY = (this.worldHeight - viewH) / 2;
    }

    if (instant) {
      this.x = desiredX;
      this.y = desiredY;
    } else {
      const lerp = 1 - Math.exp(-10 * dt);
      this.x += (desiredX - this.x) * lerp;
      this.y += (desiredY - this.y) * lerp;
    }

    if (this.shakeDuration > 0) {
      this.shakeDuration = Math.max(0, this.shakeDuration - dt);
      this.shakeOffsetX = (Math.random() * 2 - 1) * this.shakeMagnitude;
      this.shakeOffsetY = (Math.random() * 2 - 1) * this.shakeMagnitude;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }

  applyTransform(ctx) {
    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(
      Math.round(-this.x + this.shakeOffsetX),
      Math.round(-this.y + this.shakeOffsetY)
    );
  }

  restore(ctx) {
    ctx.restore();
  }
}
