// ============================================================================
// Player Entity — Code Seeker Movement, Directional Animation & Stats
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';
import { CollisionSystem } from '../core/collision.js';

export class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.width = 32;
    this.height = 32;
    this.speed = GAME_CONFIG.PLAYER.SPEED;

    this.facing = 'down';
    this.isMoving = false;
    this.animTimer = 0;
    this.stepDust = [];
    this.stepParity = 0;

    this.name = 'Code Seeker';
    this.maxHp = GAME_CONFIG.PLAYER.BASE_HP;
    this.hp = GAME_CONFIG.PLAYER.BASE_HP;
    this.level = 1;
    this.experience = 0;
    this.score = 0;
    this.memoryCores = 0;

    this.stepSoundCooldown = 0;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.stepDust = [];
  }

  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }

  getHitboxAt(x, y) {
    return {
      x: x + GAME_CONFIG.PLAYER.HITBOX_OFFSET_X,
      y: y + GAME_CONFIG.PLAYER.HITBOX_OFFSET_Y,
      w: GAME_CONFIG.PLAYER.HITBOX_WIDTH,
      h: GAME_CONFIG.PLAYER.HITBOX_HEIGHT,
    };
  }

  getHitbox() {
    return this.getHitboxAt(this.x, this.y);
  }

  update(dt, input, map, solidTileIds, solidObjects, audio) {
    const move = input.getMovementVector();
    const wasMoving = this.isMoving;
    const prevX = this.x;
    const prevY = this.y;
    const wantsMove = move.x !== 0 || move.y !== 0;

    let isRunning = false;
    if (wantsMove) {
      if (Math.abs(move.x) > Math.abs(move.y)) {
        this.facing = move.x < 0 ? 'left' : 'right';
      } else {
        this.facing = move.y < 0 ? 'up' : 'down';
      }

      const dx = move.x * this.speed * dt;
      const dy = move.y * this.speed * dt;
      CollisionSystem.moveWithCollision(this, dx, dy, map, solidTileIds, solidObjects);

      const movedDist = Math.hypot(this.x - prevX, this.y - prevY);
      this.isMoving = movedDist > 0.05;

      if (this.isMoving) {
        isRunning = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
        this.stepSoundCooldown -= dt;
        if (this.stepSoundCooldown <= 0) {
          audio?.play(isRunning ? 'player_run' : 'player_walk_grass');
          this._spawnStepDust(move);
          this.stepSoundCooldown = isRunning ? 0.22 : 0.28;
        }
      }
    } else {
      this.isMoving = false;
      this.stepSoundCooldown = Math.min(this.stepSoundCooldown, 0.05);
    }

    if (this.isMoving !== wasMoving) {
      this.animTimer = 0;
      if (this.isMoving) {
        this._spawnStepDust(move);
      }
    }

    this.animTimer += isRunning ? dt * 1.25 : dt;

    // Update grounded footstep dust puffs
    for (let i = this.stepDust.length - 1; i >= 0; i--) {
      const p = this.stepDust[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.stepDust.splice(i, 1);
      }
    }
  }

  _spawnStepDust(move) {
    this.stepParity = 1 - this.stepParity;
    const sideOffset = this.stepParity === 0 ? -3.5 : 3.5;
    const footX = this.x + 16 + (Math.abs(move.x) > Math.abs(move.y) ? -move.x * 4 : sideOffset);
    const footY = this.y + 30;
    this.stepDust.push({
      x: footX,
      y: footY,
      vx: -move.x * 12 + (Math.random() - 0.5) * 8,
      vy: -4 - Math.random() * 6,
      size: 2.5 + Math.random() * 1.5,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  getAnimationName() {
    return `${this.isMoving ? 'walk' : 'idle'}_${this.facing}`;
  }

  healFull() {
    this.hp = this.maxHp;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    return this.hp <= 0;
  }

  render(ctx, spriteSystem) {
    // Subtle grounded footstep dust puffs behind the boots
    for (const p of this.stepDust) {
      const alpha = Math.max(0, (p.life / p.maxLife) * 0.45);
      ctx.fillStyle = `rgba(212, 232, 224, ${alpha.toFixed(3)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
    }

    // Ground shadow anchored directly beneath the boots (widens slightly during full stride)
    const strideFrame = this.isMoving ? Math.floor(this.animTimer * 8.5) % 4 : -1;
    const isContactStride = strideFrame === 0 || strideFrame === 2;
    const shadowRx = isContactStride ? 12.5 : 10.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(this.x + 16, this.y + 30.5, shadowRx, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Render crisp 44x44 character anchored cleanly at the feet over 32x32 logical footprint
    const drawSize = 44;
    spriteSystem.drawAnimated(
      ctx,
      'player',
      this.getAnimationName(),
      this.animTimer,
      this.x - (drawSize - this.width) / 2,
      this.y - (drawSize - this.height),
      drawSize,
      drawSize,
      { facing: this.facing }
    );
  }
}
