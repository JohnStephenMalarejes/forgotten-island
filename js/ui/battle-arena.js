// ============================================================================
// Battle Arena 2D Canvas Renderer & Combat Choreography System
// ============================================================================
// Renders a full panoramic 2D RPG battleground with:
//   - Region-aware animated environment (Prologue Lab / Forgotten Forest / Boss Sanctum)
//   - Dynamic lunge, cast, projectile bolt, slash burst, recoil, screen shake
//   - Particle bursts, shockwave rings, boss charge aura, defeat dissolution
//   - Rising floating damage numbers right above the struck combatant
// ============================================================================

const CODE_GLYPHS = ['<>', '{}', '0', '1', ';', '#', '/>'];

export class BattleArena {
  constructor(canvas, spriteSystem) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.spriteSystem = spriteSystem;

    this.logicalW = 880;
    this.logicalH = 230;

    this.chapterNumber = 1;
    this.player = null;
    this.enemy = null;

    this.lastTime = 0;
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.ambientMotes = [];

    this.action = null; // Active attack animation timeline
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.redFlashAlpha = 0;
    this.whiteFlashAlpha = 0;
    this.enemyDefeatProgress = 0; // 0 -> 1 fade/dissolve
    this.enemyDefeatedAnim = false;

    this._initAmbientMotes();
    this._syncResolution();
  }

  _syncResolution() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.logicalW * dpr);
    this.canvas.height = Math.floor(this.logicalH * dpr);
    this.dpr = dpr;
  }

  _initAmbientMotes() {
    this.ambientMotes = [];
    for (let i = 0; i < 28; i++) {
      this.ambientMotes.push({
        x: Math.random() * this.logicalW,
        y: 25 + Math.random() * (this.logicalH - 55),
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 10,
        size: 2 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  reset({ chapterNumber = 1, player, enemy }) {
    this.chapterNumber = chapterNumber;
    this.player = player;
    this.enemy = enemy;
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.action = null;
    this.shakeTime = 0;
    this.redFlashAlpha = 0;
    this.whiteFlashAlpha = 0;
    this.enemyDefeatProgress = 0;
    this.enemyDefeatedAnim = false;
    this.lastTime = performance.now();
    this._syncResolution();
  }

  triggerPlayerAttack({ damageText, isCrit = false, enemyDefeated = false }) {
    this.action = {
      type: 'player_attack',
      elapsed: 0,
      duration: 0.95,
      impacted: false,
      damageText: damageText || '',
      isCrit,
      enemyDefeated,
    };
  }

  triggerEnemyAttack({ damageText, isSpecial = false }) {
    this.action = {
      type: 'enemy_attack',
      elapsed: 0,
      duration: 0.95,
      impacted: false,
      damageText: damageText || '',
      isSpecial,
    };
  }

  _spawnBurst(x, y, colors, count, speedMin, speedMax, withGlyphs = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        gravity: 160,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2.5 + Math.random() * 4,
        color: colors[i % colors.length],
        glyph: withGlyphs && i % 4 === 0 ? CODE_GLYPHS[i % CODE_GLYPHS.length] : null,
      });
    }
  }

  _spawnDefeatDissolve(x, y) {
    for (let i = 0; i < 48; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 90,
        y: y + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * 65,
        vy: -55 - Math.random() * 110,
        gravity: -20, // Floats upward like purified digital light
        life: 0.75 + Math.random() * 0.6,
        maxLife: 1.35,
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#fbbf24' : i % 2 === 0 ? '#34d399' : '#38bdf8',
        glyph: i % 5 === 0 ? CODE_GLYPHS[i % CODE_GLYPHS.length] : null,
      });
    }
  }

  _addFloatingText(x, y, text, color, isCrit = false) {
    this.floatingTexts.push({
      x,
      y,
      vy: -54,
      text,
      color,
      isCrit,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  render(elapsedTime) {
    if (!this.ctx || !this.player || !this.enemy) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this._update(dt);

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr || 1, 0, 0, this.dpr || 1, 0, 0);

    // Arena screen shake
    if (this.shakeTime > 0) {
      const sx = (Math.random() * 2 - 1) * this.shakeMag;
      const sy = (Math.random() * 2 - 1) * this.shakeMag;
      ctx.translate(sx, sy);
    }

    const isBoss =
      this.enemy.enemyType === 'boss' || this.enemy.enemyType === 'mini_boss';

    // 1. Atmospheric 2D RPG Environment Backdrop
    this._drawEnvironment(ctx, elapsedTime, isBoss);

    // 2. Compute animated fighter positions & states
    const basePlayerX = 195;
    const baseEnemyX = 685;
    const groundY = 192;

    let playerX = basePlayerX;
    let playerY = groundY;
    let playerAnim = 'idle_right';
    let playerHitTint = 0;

    let enemyX = baseEnemyX;
    let enemyY = groundY;
    let enemyAnim = 'idle';
    let enemyHitFlash = 0;

    if (this.action) {
      const t = this.action.elapsed;
      if (this.action.type === 'player_attack') {
        if (t < 0.24) {
          // Lunge forward smoothly
          const p = Math.sin((t / 0.24) * (Math.PI / 2));
          playerX = basePlayerX + p * 82;
          playerY = groundY - Math.sin(p * Math.PI) * 10;
          playerAnim = 'walk_right';
        } else if (t < 0.56) {
          // Hold cast stance
          playerX = basePlayerX + 82;
          playerAnim = 'idle_right';
        } else {
          // Smooth glide back
          const p = Math.min(1, (t - 0.56) / 0.35);
          playerX = basePlayerX + (1 - p) * 82;
          playerAnim = 'walk_right';
        }

        // Enemy recoil on impact (0.40s -> 0.78s)
        if (t >= 0.4 && t < 0.78) {
          const rec = 1 - (t - 0.4) / 0.38;
          enemyX = baseEnemyX + Math.sin(rec * Math.PI) * 26;
          enemyHitFlash = rec;
        }
      } else if (this.action.type === 'enemy_attack') {
        if (t < 0.24) {
          const p = Math.sin((t / 0.24) * (Math.PI / 2));
          enemyX = baseEnemyX - p * 88;
          enemyY = groundY - Math.sin(p * Math.PI) * 14;
          enemyAnim = 'walk';
        } else if (t < 0.54) {
          enemyX = baseEnemyX - 88;
          enemyAnim = 'walk';
        } else {
          const p = Math.min(1, (t - 0.54) / 0.35);
          enemyX = baseEnemyX - (1 - p) * 88;
        }

        // Player knockback & red flash on impact
        if (t >= 0.4 && t < 0.78) {
          const rec = 1 - (t - 0.4) / 0.38;
          playerX = basePlayerX - Math.sin(rec * Math.PI) * 26;
          playerHitTint = rec;
        }
      }
    }

    // Grounded fighters keep boots planted on shadow; only spectral/levitating foes hover gently
    const floatingKeys = new Set([
      'enemy_missing_tag',
      'enemy_css_glitch',
      'enemy_layout_phantom',
      'enemy_variable_thief',
      'enemy_loop_creature',
      'enemy_function_phantom',
      'enemy_form_corruptor',
      'boss_broken_architect',
      'boss_logic_devourer',
    ]);
    const isFloatingEnemy = floatingKeys.has(this.enemy.spriteKey);
    const enemyHover = isFloatingEnemy
      ? Math.sin(elapsedTime * 3.4 + 1.2) * (isBoss ? 3.5 : 2.5)
      : 0;

    // 3. Draw Player (Code Seeker)
    const playerSize = 114;
    this._drawShadow(ctx, playerX, groundY + 4, 40, 11, '#34d399', 0.22);

    // Staff casting charge aura during lunge
    if (this.action?.type === 'player_attack' && this.action.elapsed < 0.32) {
      const chargeP = this.action.elapsed / 0.32;
      const r = 10 + (1 - chargeP) * 26;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * (1 - chargeP * 0.4)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(playerX + 36, playerY - 62, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
      ctx.beginPath();
      ctx.arc(playerX + 36, playerY - 62, 7 + chargeP * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    if (playerHitTint > 0.05) {
      ctx.filter = `brightness(${1 + playerHitTint * 0.9}) sepia(${playerHitTint}) hue-rotate(-50deg) saturate(${1 + playerHitTint * 4})`;
    }
    this.spriteSystem.drawAnimated(
      ctx,
      'player',
      playerAnim,
      elapsedTime,
      playerX - playerSize / 2,
      playerY - playerSize * 0.94,
      playerSize,
      playerSize,
      { facing: 'right', hideTag: true }
    );
    ctx.restore();

    // 4. Draw Enemy / Boss
    const enemySize =
      this.enemy.enemyType === 'boss'
        ? 168
        : this.enemy.enemyType === 'mini_boss'
        ? 148
        : 118;

    const enemyAlpha = Math.max(0, 1 - this.enemyDefeatProgress);
    if (enemyAlpha > 0.01) {
      this._drawShadow(
        ctx,
        enemyX,
        groundY + 4,
        isBoss ? 58 : 42,
        isBoss ? 14 : 11,
        '#f43f5e',
        (isBoss ? 0.38 : 0.24) * enemyAlpha
      );

      // Boss special charge telegraph aura (e.g. Box Model Crush)
      if (this.enemy.isChargingSpecial) {
        const ringPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 10);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + ringPulse * 0.45})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(enemyX, groundY - enemySize * 0.45, 58 + ringPulse * 14, 62 + ringPulse * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = enemyAlpha;
      if (enemyHitFlash > 0.05) {
        ctx.filter = `brightness(${1 + enemyHitFlash * 2.2}) contrast(${1 + enemyHitFlash * 0.4})`;
      }
      const dissolveLift = this.enemyDefeatProgress * 28;
      this.spriteSystem.drawAnimated(
        ctx,
        this.enemy.spriteKey,
        enemyAnim,
        elapsedTime,
        enemyX - enemySize / 2,
        enemyY - enemySize * 0.94 + enemyHover - dissolveLift,
        enemySize,
        enemySize,
        { hideTag: true }
      );
      ctx.restore();
    }

    // 5. Active Projectiles & Code Slash Impact Overlay
    this._drawActionProjectiles(ctx, playerX, enemyX, groundY, enemySize);

    // 6. Shockwaves, Particles & Floating Damage Numbers
    this._drawShockwaves(ctx);
    this._drawParticles(ctx);
    this._drawFloatingTexts(ctx);

    // 7. Screen Hit Vignette Flashes
    if (this.redFlashAlpha > 0.01) {
      ctx.fillStyle = `rgba(244, 63, 94, ${this.redFlashAlpha})`;
      ctx.fillRect(0, 0, this.logicalW, this.logicalH);
    }
    if (this.whiteFlashAlpha > 0.01) {
      ctx.fillStyle = `rgba(224, 242, 254, ${this.whiteFlashAlpha})`;
      ctx.fillRect(0, 0, this.logicalW, this.logicalH);
    }

    ctx.restore();
  }

  _update(dt) {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.redFlashAlpha > 0) this.redFlashAlpha = Math.max(0, this.redFlashAlpha - dt * 1.4);
    if (this.whiteFlashAlpha > 0) this.whiteFlashAlpha = Math.max(0, this.whiteFlashAlpha - dt * 2.4);

    if (this.enemyDefeatedAnim && this.enemyDefeatProgress < 1) {
      this.enemyDefeatProgress = Math.min(1, this.enemyDefeatProgress + dt * 1.15);
    }

    // Ambient floating fireflies / embers
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 10) {
        m.y = this.logicalH - 30;
        m.x = Math.random() * this.logicalW;
      }
      if (m.x < 0) m.x = this.logicalW;
      if (m.x > this.logicalW) m.x = 0;
    }

    // Update active combat action timeline
    if (this.action) {
      this.action.elapsed += dt;

      // Trigger impact effects right when projectile lands (t = 0.40s)
      if (!this.action.impacted && this.action.elapsed >= 0.4) {
        this.action.impacted = true;

        if (this.action.type === 'player_attack') {
          this.shakeTime = 0.28;
          this.shakeMag = this.action.isCrit ? 8 : 5;
          this.whiteFlashAlpha = this.action.isCrit ? 0.28 : 0.16;

          this.shockwaves.push({
            x: 685,
            y: 128,
            r: 12,
            maxR: this.action.isCrit ? 115 : 85,
            color: this.action.isCrit ? '#fbbf24' : '#34d399',
            life: 0.35,
            maxLife: 0.35,
          });

          this._spawnBurst(
            685,
            128,
            ['#34d399', '#38bdf8', '#fef08a', '#ffffff'],
            this.action.isCrit ? 34 : 24,
            90,
            260,
            true
          );

          this._addFloatingText(
            685,
            66,
            this.action.isCrit ? `${this.action.damageText} CRIT!` : this.action.damageText,
            this.action.isCrit ? '#fde047' : '#34d399',
            this.action.isCrit
          );

          if (this.action.enemyDefeated) {
            this.enemyDefeatedAnim = true;
            this._spawnDefeatDissolve(685, 128);
          }
        } else if (this.action.type === 'enemy_attack') {
          this.shakeTime = 0.34;
          this.shakeMag = this.action.isSpecial ? 10 : 6.5;
          this.redFlashAlpha = this.action.isSpecial ? 0.34 : 0.22;

          this.shockwaves.push({
            x: 195,
            y: 132,
            r: 10,
            maxR: 88,
            color: '#f43f5e',
            life: 0.36,
            maxLife: 0.36,
          });

          this._spawnBurst(
            195,
            132,
            ['#f43f5e', '#fb923c', '#a855f7', '#fecdd3'],
            26,
            80,
            240,
            false
          );

          this._addFloatingText(
            195,
            68,
            this.action.damageText,
            '#fb7185',
            this.action.isSpecial
          );
        }
      }

      if (this.action.elapsed >= this.action.duration) {
        this.action = null;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      s.r = 12 + prog * (s.maxR - 12);
    }

    // Update floating damage texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  _drawEnvironment(ctx, t, isBoss) {
    const w = this.logicalW;
    const h = this.logicalH;
    const horizonY = 148;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (this.chapterNumber === 0) {
      sky.addColorStop(0, '#050c17');
      sky.addColorStop(1, '#0e2438');
    } else if (this.chapterNumber === 2) {
      if (isBoss) {
        sky.addColorStop(0, '#1a0c2e');
        sky.addColorStop(0.55, '#3b184f');
        sky.addColorStop(1, '#6b2945');
      } else {
        sky.addColorStop(0, '#13203b');
        sky.addColorStop(0.55, '#2b3e63');
        sky.addColorStop(1, '#6b5563');
      }
    } else if (isBoss) {
      sky.addColorStop(0, '#160717');
      sky.addColorStop(0.55, '#2b0d24');
      sky.addColorStop(1, '#3d1424');
    } else {
      sky.addColorStop(0, '#07131e');
      sky.addColorStop(0.6, '#0e2829');
      sky.addColorStop(1, '#163c33');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY);

    // Moon / Valley Sunset Sun Halo in background sky
    const moonX = isBoss ? w * 0.5 : w * 0.52;
    const moonY = 52;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, isBoss ? 115 : 85);
    if (this.chapterNumber === 2) {
      halo.addColorStop(0, isBoss ? 'rgba(244, 114, 182, 0.5)' : 'rgba(253, 224, 71, 0.45)');
      halo.addColorStop(0.5, isBoss ? 'rgba(167, 139, 250, 0.22)' : 'rgba(251, 146, 60, 0.2)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (isBoss) {
      halo.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
      halo.addColorStop(0.5, 'rgba(168, 85, 247, 0.16)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (this.chapterNumber === 0) {
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      halo.addColorStop(0, 'rgba(167, 243, 208, 0.35)');
      halo.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, horizonY);

    if (this.chapterNumber !== 0) {
      ctx.fillStyle =
        this.chapterNumber === 2
          ? isBoss
            ? '#f5d0fe'
            : '#fef08a'
          : isBoss
          ? '#fda4af'
          : '#d1fae5';
      ctx.beginPath();
      ctx.arc(moonX, moonY, isBoss ? 22 : 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizon silhouettes (Server racks / Valley Canyon Cliffs & Peaks / Ancient pines)
    if (this.chapterNumber === 0) {
      ctx.fillStyle = '#091826';
      for (let x = 20; x < w; x += 72) {
        ctx.fillRect(x, 42, 42, horizonY - 42);
        ctx.fillStyle = Math.sin(t * 4 + x) > 0 ? '#34d399' : '#38bdf8';
        ctx.fillRect(x + 8, 56, 6, 4);
        ctx.fillRect(x + 18, 56, 6, 4);
        ctx.fillStyle = '#091826';
      }
    } else if (this.chapterNumber === 2) {
      // Distant misty valley mountain ridge
      ctx.fillStyle = isBoss ? '#2c1745' : '#2c3d59';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(110, 66);
      ctx.lineTo(240, 108);
      ctx.lineTo(390, 56);
      ctx.lineTo(540, 102);
      ctx.lineTo(700, 62);
      ctx.lineTo(w, 106);
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // Foreground terraced canyon cliff walls framing the valley pass
      ctx.fillStyle = isBoss ? '#3b1e3d' : '#4f372d';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(0, 52);
      ctx.lineTo(145, 74);
      ctx.lineTo(255, horizonY);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, horizonY);
      ctx.lineTo(w, 48);
      ctx.lineTo(w - 155, 72);
      ctx.lineTo(w - 265, horizonY);
      ctx.closePath();
      ctx.fill();

      // Valley river glint winding in the middle distance
      ctx.fillStyle = isBoss ? 'rgba(192, 132, 252, 0.32)' : 'rgba(56, 189, 248, 0.38)';
      ctx.beginPath();
      ctx.moveTo(w * 0.44, horizonY);
      ctx.lineTo(w * 0.48, horizonY - 24);
      ctx.lineTo(w * 0.54, horizonY - 24);
      ctx.lineTo(w * 0.6, horizonY);
      ctx.closePath();
      ctx.fill();

      // Ancient cliffside ruin pillars with glowing PHP/Bootstrap runes
      ctx.fillStyle = isBoss ? '#3c214f' : '#4a3d5c';
      ctx.fillRect(62, horizonY - 76, 22, 76);
      ctx.fillRect(w - 88, horizonY - 82, 22, 82);
      ctx.fillStyle = isBoss ? '#e879f9' : '#38bdf8';
      ctx.fillRect(70, horizonY - 56, 6, 16);
      ctx.fillRect(w - 80, horizonY - 60, 6, 16);
    } else {
      ctx.fillStyle = isBoss ? '#1f0b1c' : '#0b211c';
      for (let x = -20; x < w + 40; x += 52) {
        const treeH = 54 + ((x * 17) % 44);
        ctx.beginPath();
        ctx.moveTo(x + 26, horizonY - treeH);
        ctx.lineTo(x + 54, horizonY);
        ctx.lineTo(x - 2, horizonY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isBoss ? '#2c1528' : '#16302f';
      ctx.fillRect(58, horizonY - 78, 22, 78);
      ctx.fillRect(w - 86, horizonY - 84, 24, 84);
      ctx.fillStyle = isBoss ? '#f43f5e' : '#38bdf8';
      ctx.fillRect(66, horizonY - 58, 5, 16);
      ctx.fillRect(w - 76, horizonY - 62, 5, 16);
    }

    // Perspective Ground Floor Plane
    const floor = ctx.createLinearGradient(0, horizonY, 0, h);
    if (this.chapterNumber === 0) {
      floor.addColorStop(0, '#0c2030');
      floor.addColorStop(1, '#07131d');
    } else if (this.chapterNumber === 2) {
      if (isBoss) {
        floor.addColorStop(0, '#362647');
        floor.addColorStop(1, '#1c1229');
      } else {
        floor.addColorStop(0, '#3b5742');
        floor.addColorStop(0.45, '#4c4338');
        floor.addColorStop(1, '#2b241f');
      }
    } else if (isBoss) {
      floor.addColorStop(0, '#241122');
      floor.addColorStop(1, '#120812');
    } else {
      floor.addColorStop(0, '#17382c');
      floor.addColorStop(0.45, '#122c24');
      floor.addColorStop(1, '#0b1c17');
    }
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle perspective grid lines
    ctx.strokeStyle =
      this.chapterNumber === 2
        ? isBoss
          ? 'rgba(232, 121, 249, 0.2)'
          : 'rgba(167, 139, 250, 0.16)'
        : isBoss
        ? 'rgba(244, 63, 94, 0.14)'
        : 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = horizonY + (i * i) * 5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = -120; x <= w + 120; x += 88) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + (x - w / 2) * 0.45, horizonY);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Boss Sanctum glowing arcane duel circle on the floor
    if (isBoss) {
      const glow = 0.22 + 0.12 * Math.sin(t * 3);
      ctx.strokeStyle = `rgba(251, 191, 36, ${glow})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w / 2, 192, 290, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft horizon mist band
    const mist = ctx.createLinearGradient(0, horizonY - 18, 0, horizonY + 26);
    mist.addColorStop(0, 'rgba(0,0,0,0)');
    mist.addColorStop(0.5, isBoss ? 'rgba(244, 63, 94, 0.12)' : 'rgba(52, 211, 153, 0.12)');
    mist.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 18, w, 44);

    // Ambient drifting fireflies / boss embers
    for (const m of this.ambientMotes) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.5 + m.phase));
      ctx.fillStyle = isBoss
        ? `rgba(251, 146, 60, ${a})`
        : `rgba(110, 231, 183, ${a})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }
  }

  _drawShadow(ctx, x, y, rx, ry, auraHex, auraAlpha) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = auraHex;
    ctx.globalAlpha = auraAlpha;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx + 6, ry + 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawActionProjectiles(ctx, playerX, enemyX, groundY, enemySize) {
    if (!this.action) return;
    const t = this.action.elapsed;

    if (this.action.type === 'player_attack') {
      // Arcane Code Bolt flying from player staff to enemy (0.16s -> 0.42s)
      if (t >= 0.16 && t <= 0.44) {
        const p = Math.min(1, (t - 0.16) / 0.26);
        const startX = playerX + 38;
        const endX = 670;
        const bx = startX + (endX - startX) * p;
        const by = groundY - 64 - Math.sin(p * Math.PI) * 16;

        // Glowing beam trail
        const grad = ctx.createLinearGradient(bx - 90, by, bx + 12, by);
        grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.75)');
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = this.action.isCrit ? 12 : 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.max(startX, bx - 95), by);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Bright projectile head orb
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(bx, by, this.action.isCrit ? 12 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Code Slash sprite burst over enemy on impact (0.40s -> 0.76s)
      if (t >= 0.4 && t <= 0.76) {
        const fxElapsed = t - 0.4;
        const slashSize = this.action.isCrit ? 156 : 128;
        this.spriteSystem.drawAnimated(
          ctx,
          'fx_code_slash',
          'slash',
          fxElapsed,
          enemyX - slashSize / 2,
          groundY - enemySize * 0.55 - slashSize / 2,
          slashSize,
          slashSize,
          { hideTag: true }
        );
      }
    } else if (this.action.type === 'enemy_attack') {
      // Corrupted Shadow Bolt flying from enemy to player (0.16s -> 0.44s)
      if (t >= 0.16 && t <= 0.44) {
        const p = Math.min(1, (t - 0.16) / 0.26);
        const startX = enemyX - 42;
        const endX = 205;
        const bx = startX + (endX - startX) * p;
        const by = groundY - 62 - Math.sin(p * Math.PI) * 18;

        const grad = ctx.createLinearGradient(bx + 90, by, bx - 12, by);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        grad.addColorStop(0.55, 'rgba(244, 63, 94, 0.85)');
        grad.addColorStop(1, '#fef08a');
        ctx.strokeStyle = grad;
        ctx.lineWidth = this.action.isSpecial ? 14 : 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.min(startX, bx + 95), by);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(bx, by, this.action.isSpecial ? 13 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crimson X-slash claw marks on player impact (0.40s -> 0.72s)
      if (t >= 0.4 && t <= 0.72) {
        const a = 1 - (t - 0.4) / 0.32;
        ctx.save();
        ctx.strokeStyle = `rgba(244, 63, 94, ${a})`;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(playerX - 30, groundY - 88);
        ctx.lineTo(playerX + 30, groundY - 34);
        ctx.moveTo(playerX + 30, groundY - 88);
        ctx.lineTo(playerX - 30, groundY - 34);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawShockwaves(ctx) {
    for (const s of this.shockwaves) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 3.5 * a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.glyph) {
        ctx.font = 'bold 11px monospace';
        ctx.fillText(p.glyph, p.x, p.y);
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const a = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = ft.isCrit ? 'bold 20px "Press Start 2P", monospace' : 'bold 16px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#05090d';
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
