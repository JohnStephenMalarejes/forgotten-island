// ============================================================================
// Enemy Entity — Patrol AI, Aggro Detection & Encounter Trigger
// ============================================================================

import { CollisionSystem } from '../core/collision.js';

export class Enemy {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description || '';
    this.enemyType = config.enemyType || 'normal'; // tutorial | normal | mini_boss | boss
    this.spriteKey = config.spriteKey || 'enemy_missing_tag';
    this.difficultyPool = config.difficultyPool || ['easy'];

    this.spawnX = config.x;
    this.spawnY = config.y;
    this.x = config.x;
    this.y = config.y;
    this.width = config.width || 32;
    this.height = config.height || 32;

    this.maxHp = config.hp || 60;
    this.hp = this.maxHp;
    this.damage = config.damage || 12;
    this.xpReward = config.xpReward || 45;
    this.scoreReward = config.scoreReward || 80;

    this.patrolRadius = config.patrolRadius ?? 56;
    this.aggroRadius = config.aggroRadius ?? 96;
    this.encounterRadius = config.encounterRadius ?? 26;
    this.speed = config.speed ?? 48;

    this.defeated = false;
    this.engagedCooldown = 0;
    this.animTimer = Math.random() * 4;
    this.patrolTarget = { x: this.spawnX, y: this.spawnY };
    this.waitTimer = 0.8;
    this.alerted = false;
  }

  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }

  getHitboxAt(x, y) {
    return {
      x: x + 4,
      y: y + 6,
      w: this.width - 8,
      h: this.height - 8,
    };
  }

  resetForBattle() {
    this.hp = this.maxHp;
  }

  setRetreatCooldown(seconds = 3.0) {
    this.engagedCooldown = seconds;
    this.alerted = false;
    this.x = this.spawnX;
    this.y = this.spawnY;
  }

  update(dt, player, map, solidTileIds, solidObjects) {
    if (this.defeated) return false;

    this.animTimer += dt;
    if (this.engagedCooldown > 0) {
      this.engagedCooldown = Math.max(0, this.engagedCooldown - dt);
    }

    const myCenter = this.getCenter();
    const playerCenter = player.getCenter();
    const distToPlayer = CollisionSystem.distance(
      myCenter.x,
      myCenter.y,
      playerCenter.x,
      playerCenter.y
    );

    // Check encounter collision
    if (this.engagedCooldown <= 0 && distToPlayer <= this.encounterRadius) {
      return true; // Triggers battle
    }

    // Patrol vs Chase AI
    if (this.patrolRadius > 0 || this.aggroRadius > 0) {
      if (this.engagedCooldown <= 0 && distToPlayer <= this.aggroRadius) {
        this.alerted = true;
        const angle = Math.atan2(playerCenter.y - myCenter.y, playerCenter.x - myCenter.x);
        const dx = Math.cos(angle) * (this.speed * 1.35) * dt;
        const dy = Math.sin(angle) * (this.speed * 1.35) * dt;
        CollisionSystem.moveWithCollision(this, dx, dy, map, solidTileIds, solidObjects);
      } else {
        this.alerted = false;
        if (this.patrolRadius > 0) {
          const distTarget = CollisionSystem.distance(
            this.x,
            this.y,
            this.patrolTarget.x,
            this.patrolTarget.y
          );
          if (distTarget < 6) {
            this.waitTimer -= dt;
            if (this.waitTimer <= 0) {
              const angle = Math.random() * Math.PI * 2;
              const r = Math.random() * this.patrolRadius;
              this.patrolTarget = {
                x: this.spawnX + Math.cos(angle) * r,
                y: this.spawnY + Math.sin(angle) * r,
              };
              this.waitTimer = 1.2 + Math.random() * 1.5;
            }
          } else {
            const angle = Math.atan2(this.patrolTarget.y - this.y, this.patrolTarget.x - this.x);
            const dx = Math.cos(angle) * this.speed * dt;
            const dy = Math.sin(angle) * this.speed * dt;
            CollisionSystem.moveWithCollision(this, dx, dy, map, solidTileIds, solidObjects);
          }
        }
      }
    }

    return false;
  }

  render(ctx, spriteSystem) {
    if (this.defeated) return;

    const isBoss = this.enemyType === 'boss' || this.enemyType === 'mini_boss';
    const drawW = this.enemyType === 'boss' ? 80 : this.enemyType === 'mini_boss' ? 64 : 44;
    const drawH = drawW;
    const drawX = this.x - (drawW - this.width) / 2;
    const drawY = this.y - (drawH - this.height);

    // Shadow & subtle corrupted ground ring (no blocky rectangle!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      this.x + this.width / 2,
      this.y + this.height - 1,
      drawW * 0.32,
      5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    const pulse = 0.28 + 0.18 * Math.sin(this.animTimer * 4);
    ctx.strokeStyle = isBoss ? `rgba(244, 63, 94, ${pulse + 0.25})` : `rgba(244, 63, 94, ${pulse})`;
    ctx.lineWidth = isBoss ? 2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(
      this.x + this.width / 2,
      this.y + this.height - 1,
      drawW * 0.38,
      6.5,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    spriteSystem.drawAnimated(
      ctx,
      this.spriteKey,
      this.alerted ? 'walk' : 'idle',
      this.animTimer,
      drawX,
      drawY,
      drawW,
      drawH
    );

    // Nameplate above enemy
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7, 13, 18, 0.82)';
    const labelW = ctx.measureText(this.name).width + 8;
    ctx.fillRect(this.x + this.width / 2 - labelW / 2, drawY - 13, labelW, 11);
    ctx.fillStyle = this.enemyType === 'normal' || this.enemyType === 'tutorial' ? '#fda4af' : '#fbbf24';
    ctx.fillText(this.name, this.x + this.width / 2, drawY - 4);

    // Alert "!" indicator
    if (this.alerted) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('!', this.x + this.width / 2, drawY - 18);
    }
  }
}
