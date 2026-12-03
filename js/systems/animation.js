// ============================================================================
// Configurable Sprite & Animation System
// ============================================================================
// - Loads original pixel-art PNG spritesheets from ASSETS_CONFIG.
// - Uses Canvas drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh).
// - Supports BOTH uniform grid sheets AND irregular frame rectangles:
//     animations: {
//       walk: { frames: [{ x: 4, y: 8, w: 28, h: 32, offsetX: 2, offsetY: 0 }, ...], fps: 8 }
//     }
// - Gracefully renders clearly identified retro pixel-art placeholders if an
//   asset file is missing, without ever crashing the game.
// ============================================================================

import { ASSETS_CONFIG } from '../config/assets-config.js';

export class SpriteAnimationSystem {
  constructor() {
    this.images = new Map();
    this.status = new Map(); // 'loading' | 'ready' | 'missing'
    this.showPlaceholderTags = true;
    this._preloadAll();
  }

  _preloadAll() {
    for (const [key, cfg] of Object.entries(ASSETS_CONFIG)) {
      if (!cfg.path) continue;
      this.status.set(key, 'loading');
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        this.status.set(key, 'ready');
      };
      img.onerror = () => {
        this.status.set(key, 'missing');
      };
      img.src = cfg.path;
    }
  }

  hasLoadedImage(key) {
    return this.status.get(key) === 'ready' && this.images.has(key);
  }

  getImage(key) {
    return this.hasLoadedImage(key) ? this.images.get(key) : null;
  }

  /**
   * Resolves source rectangle (sx, sy, sw, sh) for either irregular or grid animations.
   */
  _resolveFrame(cfg, animName, elapsed) {
    const anim =
      cfg.animations?.[animName] ||
      cfg.animations?.idle ||
      cfg.animations?.idle_down ||
      Object.values(cfg.animations || {})[0];

    if (!anim) {
      return { sx: 0, sy: 0, sw: cfg.frameWidth || 32, sh: cfg.frameHeight || 32, ox: 0, oy: 0 };
    }

    const fps = anim.fps || 4;

    // Irregular spritesheet frame list support
    if (Array.isArray(anim.frames) && anim.frames.length > 0) {
      const idx = Math.floor(elapsed * fps) % anim.frames.length;
      const f = anim.frames[idx];
      return {
        sx: f.x,
        sy: f.y,
        sw: f.w,
        sh: f.h,
        ox: f.offsetX || 0,
        oy: f.offsetY || 0,
      };
    }

    // Uniform grid spritesheet fallback
    const count = anim.count || 1;
    const idx = Math.floor(elapsed * fps) % count;
    const col = (anim.startCol || 0) + idx;
    const row = anim.row || 0;
    const fw = anim.frameWidth || cfg.frameWidth || 32;
    const fh = anim.frameHeight || cfg.frameHeight || 32;
    const marginX = anim.marginX || cfg.marginX || 0;
    const marginY = anim.marginY || cfg.marginY || 0;
    const spacingX = anim.spacingX || cfg.spacingX || 0;
    const spacingY = anim.spacingY || cfg.spacingY || 0;

    return {
      sx: marginX + col * (fw + spacingX),
      sy: marginY + row * (fh + spacingY),
      sw: fw,
      sh: fh,
      ox: 0,
      oy: 0,
    };
  }

  /**
   * Draws an animated sprite onto any 2D Canvas context (world OR battle stage).
   */
  drawAnimated(ctx, assetKey, animName, elapsed, dx, dy, dw, dh, opts = {}) {
    const cfg = ASSETS_CONFIG[assetKey] || {};
    const img = this.getImage(assetKey);

    if (img) {
      const frame = this._resolveFrame(cfg, animName, elapsed);
      const isHighDetail = frame.sw >= 64 || frame.sh >= 64;
      ctx.imageSmoothingEnabled = isHighDetail;
      if (isHighDetail) {
        ctx.imageSmoothingQuality = 'high';
      }
      ctx.drawImage(
        img,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        Math.round(dx + frame.ox),
        Math.round(dy + frame.oy),
        Math.round(dw),
        Math.round(dh)
      );
      return;
    }

    // Clearly identified retro pixel-art placeholder when PNG asset is not supplied yet
    this._drawPixelPlaceholder(ctx, assetKey, cfg, animName, elapsed, dx, dy, dw, dh, opts);
  }

  _drawPixelPlaceholder(ctx, assetKey, cfg, animName, elapsed, dx, dy, dw, dh, opts) {
    const bob = Math.sin(elapsed * 6) > 0 ? 0 : -1.5;
    const walkStep = animName.startsWith('walk') ? Math.sin(elapsed * 14) * 2 : 0;
    const x = Math.round(dx);
    const y = Math.round(dy + bob);
    const primary = cfg.placeholderColor || '#38bdf8';
    const accent = cfg.placeholderAccent || '#34d399';
    const isBoss = assetKey.startsWith('boss_');
    const isPlayer = assetKey === 'player';
    const isGuide = assetKey === 'guide_lira';

    ctx.save();

    if (isPlayer || isGuide) {
      // Crisp 16-bit adventurer silhouette
      const px = dw / 16;
      const py = dh / 16;

      // Cloak / body
      ctx.fillStyle = isPlayer ? '#0f766e' : '#7c3aed';
      ctx.fillRect(x + 4 * px, y + 7 * py, 8 * px, 6 * py);
      // Tunic trim
      ctx.fillStyle = primary;
      ctx.fillRect(x + 5 * px, y + 8 * py, 6 * px, 4 * py);
      // Head
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 5 * px, y + 3 * py, 6 * px, 4 * py);
      // Hood / hair
      ctx.fillStyle = isPlayer ? '#1e3a5f' : '#fbbf24';
      ctx.fillRect(x + 4 * px, y + 2 * py, 8 * px, 2 * py);
      // Eyes based on facing
      ctx.fillStyle = '#070d12';
      const facing = opts.facing || 'down';
      if (facing !== 'up') {
        const eyeShift = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
        ctx.fillRect(x + (6 + eyeShift) * px, y + 5 * py, 1.3 * px, 1.4 * py);
        ctx.fillRect(x + (9 + eyeShift) * px, y + 5 * py, 1.3 * px, 1.4 * py);
      }
      // Glowing Code Staff / Scarf
      ctx.fillStyle = accent;
      ctx.fillRect(x + 12 * px, y + 5 * py, 1.5 * px, 8 * py);
      ctx.fillRect(x + 11.5 * px, y + 4 * py, 2.5 * px, 2 * py);
      // Boots with walk stride
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 5 * px, y + 13 * py + walkStep, 2.5 * px, 2.5 * py);
      ctx.fillRect(x + 8.5 * px, y + 13 * py - walkStep, 2.5 * px, 2.5 * py);
    } else if (isBoss) {
      // Towering corrupted Architect / Destroyer pixel construct
      const px = dw / 16;
      const py = dh / 16;
      // Outer corruption frame
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(x + 2 * px, y + 2 * py, 12 * px, 12 * py);
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2, px * 0.8);
      ctx.strokeRect(x + 2 * px, y + 2 * py, 12 * px, 12 * py);
      // Crown / Horns
      ctx.fillStyle = accent;
      ctx.fillRect(x + 3 * px, y + 1 * py, 2 * px, 2 * py);
      ctx.fillRect(x + 7 * px, y + 0.5 * py, 2 * px, 2.5 * py);
      ctx.fillRect(x + 11 * px, y + 1 * py, 2 * px, 2 * py);
      // Core visor
      ctx.fillStyle = primary;
      ctx.fillRect(x + 4 * px, y + 5 * py, 8 * px, 2.5 * py);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 5.5 * px, y + 5.6 * py, 1.8 * px, 1.4 * py);
      ctx.fillRect(x + 9 * px, y + 5.6 * py, 1.8 * px, 1.4 * py);
      // Corrupted code ribs
      ctx.fillStyle = accent;
      ctx.fillRect(x + 4 * px, y + 9 * py, 8 * px, 1.2 * py);
      ctx.fillRect(x + 5 * px, y + 11 * py, 6 * px, 1.2 * py);
    } else {
      // Glitch sprite enemy
      const px = dw / 16;
      const py = dh / 16;
      ctx.fillStyle = primary;
      ctx.fillRect(x + 3 * px, y + 4 * py, 10 * px, 8 * py);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(x + 4 * px, y + 5 * py, 8 * px, 6 * py);
      // Glitch eyes
      ctx.fillStyle = accent;
      ctx.fillRect(x + 5.2 * px, y + 6.5 * py, 2 * px, 2 * py);
      ctx.fillRect(x + 9 * px, y + 6.5 * py, 2 * px, 2 * py);
      // Pixel glitch tendrils
      ctx.fillStyle = primary;
      ctx.fillRect(x + 4 * px, y + 12 * py + walkStep, 2 * px, 2.5 * py);
      ctx.fillRect(x + 7 * px, y + 12 * py - walkStep, 2 * px, 2.5 * py);
      ctx.fillRect(x + 10 * px, y + 12 * py + walkStep, 2 * px, 2.5 * py);
    }

    // Clearly identified placeholder tag (toggleable in Settings)
    if (this.showPlaceholderTags && !opts.hideTag) {
      const label = cfg.placeholderLabel || 'TMP';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 4;
      ctx.fillStyle = 'rgba(5, 9, 13, 0.72)';
      ctx.fillRect(x + dw / 2 - w / 2, y + dh - 8, w, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(label, x + dw / 2, y + dh - 1.5);
    }

    ctx.restore();
  }
}
