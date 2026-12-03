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
    this.isMoving = move.x !== 0 || move.y !== 0;

    if (this.isMoving) {
      if (Math.abs(move.x) > Math.abs(move.y)) {
        this.facing = move.x < 0 ? 'left' : 'right';
      } else {
        this.facing = move.y < 0 ? 'up' : 'down';
      }

      const dx = move.x * this.speed * dt;
      const dy = move.y * this.speed * dt;
      CollisionSystem.moveWithCollision(this, dx, dy, map, solidTileIds, solidObjects);

      this.stepSoundCooldown -= dt;
      if (this.stepSoundCooldown <= 0) {
        const isRunning = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
        audio?.play(isRunning ? 'player_run' : 'player_walk_grass');
        this.stepSoundCooldown = isRunning ? 0.22 : 0.3;
      }
    }

    this.animTimer += dt;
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
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(this.x + 16, this.y + 30, 11, 4.5, 0, 0, Math.PI * 2);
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
