// ============================================================================
// Prologue Animated Story Cutscene Controller & Canvas Renderer
// ============================================================================
// Renders a 3-act animated visual story using loaded 2D HD sprites, camera pan,
// grounded walk-ins, cast contact shadows, lighting VFX, particle motes,
// portrait framing, and typewriter narration.
// ============================================================================

import { soundManager } from '../audio/SoundManager.js';
import { musicManager } from '../audio/MusicManager.js';

export class PrologueCutscene {
  constructor(spriteSystem) {
    this.spriteSystem = spriteSystem;

    this.overlay = document.getElementById('story-cutscene-screen');
    this.elAct = document.getElementById('cutscene-act-label');
    this.elDots = document.getElementById('cutscene-dots');
    this.btnSkip = document.getElementById('btn-cutscene-skip');
    this.elPortraitFrame = document.getElementById('cutscene-portrait-frame');
    this.elPortraitCanvas = document.getElementById('cutscene-portrait-canvas');
    this.portraitCtx = this.elPortraitCanvas?.getContext('2d') || null;
    this.elSpeaker = document.getElementById('cutscene-speaker');
    this.elTag = document.getElementById('cutscene-tag');
    this.elText = document.getElementById('cutscene-text');
    this.elPage = document.getElementById('cutscene-page');
    this.btnNext = document.getElementById('btn-cutscene-next');

    this.scenes = [];
    this.sceneIndex = 0;
    this.sceneElapsed = 0;
    this.totalElapsed = 0;
    this.transitionAlpha = 1;
    this.active = false;
    this.onComplete = null;

    // Typewriter state
    this.fullText = '';
    this.typedChars = 0;
    this.isTyping = false;
    this.typewriterTimer = null;
    this.voiceProfile = 'guide';
    this.activePortraitKey = null;

    // Deterministic motes for background atmosphere
    this.motes = Array.from({ length: 44 }, (_, i) => ({
      x: ((i * 97 + 19) % 100) / 100,
      y: ((i * 53 + 11) % 100) / 100,
      r: 1.5 + (i % 4) * 0.9,
      speed: 0.02 + (i % 5) * 0.012,
      phase: i * 0.7,
    }));

    this.codeShards = ['</>', '{ }', '$aether', '<?php', '404', 'null!', '<div>', 'loop()'];

    this._bindEvents();
  }

  _bindEvents() {
    this.btnNext?.addEventListener('click', () => this.advance());
    this.btnSkip?.addEventListener('click', () => this.skip());
  }

  start(scenes, onComplete) {
    if (!scenes || scenes.length === 0) {
      onComplete?.();
      return;
    }

    this.scenes = scenes;
    this.sceneIndex = 0;
    this.sceneElapsed = 0;
    this.totalElapsed = 0;
    this.transitionAlpha = 1;
    this.onComplete = onComplete;
    this.active = true;

    this.overlay?.classList.remove('hidden');
    this._renderDots();
    this._enterCurrentScene();
  }

  stop() {
    this._stopTypewriter();
    this.active = false;
    this.activePortraitKey = null;
    this.overlay?.classList.add('hidden');
  }

  skip() {
    if (!this.active) return;
    soundManager.play('ui_menu_close');
    this._finishCutscene();
  }

  advance() {
    if (!this.active) return;

    if (this.isTyping) {
      this._finishTyping();
      return;
    }

    if (this.sceneIndex + 1 >= this.scenes.length) {
      soundManager.play('ui_quest_accept');
      this._finishCutscene();
      return;
    }

    soundManager.play('ui_click');
    this.sceneIndex += 1;
    this.sceneElapsed = 0;
    this.transitionAlpha = 0.85;
    this._renderDots();
    this._enterCurrentScene();
  }

  _finishCutscene() {
    const done = this.onComplete;
    this.onComplete = null;
    this.stop();
    done?.();
  }

  update(dt) {
    if (!this.active) return;
    this.sceneElapsed += dt;
    this.totalElapsed += dt;
    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.9);
    }
  }

  _renderDots() {
    if (!this.elDots) return;
    this.elDots.innerHTML = '';
    this.scenes.forEach((sc, idx) => {
      const dot = document.createElement('span');
      dot.className = `cutscene-dot ${idx === this.sceneIndex ? 'active' : idx < this.sceneIndex ? 'done' : ''}`;
      dot.title = sc.durationHint || sc.act || `Act ${idx + 1}`;
      this.elDots.appendChild(dot);
    });
  }

  _enterCurrentScene() {
    const scene = this.scenes[this.sceneIndex];
    if (!scene) return;

    this._stopTypewriter();

    if (this.elAct) this.elAct.textContent = scene.act || `ACT ${this.sceneIndex + 1}`;
    if (this.elSpeaker) this.elSpeaker.textContent = scene.speaker || 'CHRONICLES OF ELARION';
    if (this.elTag) this.elTag.textContent = scene.tag || 'STORY';
    if (this.elPage) this.elPage.textContent = `${this.sceneIndex + 1} / ${this.scenes.length}`;

    this.voiceProfile = scene.voice || 'system';

    if (scene.portrait && this.elPortraitFrame) {
      this.activePortraitKey = scene.portrait;
      const meta = this.spriteSystem?.getPortraitMeta(scene.portrait);
      if (meta) {
        this.elPortraitFrame.style.setProperty('--portrait-accent', meta.accent);
        this.elPortraitFrame.style.background = meta.bg;
      }
      this.elPortraitFrame.classList.remove('hidden');
      this.elPortraitFrame.style.animation = 'none';
      void this.elPortraitFrame.offsetWidth;
      this.elPortraitFrame.style.animation = '';
    } else {
      this.activePortraitKey = null;
      this.elPortraitFrame?.classList.add('hidden');
    }

    if (scene.id === 'aether_fall') {
      soundManager.play('combat_enemy_hit');
    } else if (scene.id === 'terminal_awakening') {
      soundManager.play('quiz_concept_unlock');
    } else {
      soundManager.play('ui_menu_open');
    }

    this._startTypewriter(scene.text || '');
  }

  _startTypewriter(text) {
    this.fullText = String(text);
    this.typedChars = 0;

    if (!this.fullText) {
      if (this.elText) this.elText.textContent = '';
      this._finishTyping();
      return;
    }

    this.isTyping = true;
    if (this.elText) {
      this.elText.textContent = '';
      this.elText.classList.add('is-typing');
    }
    this.elPortraitFrame?.classList.add('is-speaking');
    if (this.btnNext) this.btnNext.textContent = 'SKIP LINE [SPACE]';

    this.typewriterTimer = window.setInterval(() => {
      this.typedChars += 1;
      if (this.elText) {
        this.elText.textContent = this.fullText.slice(0, this.typedChars);
      }

      const ch = this.fullText[this.typedChars - 1];
      if (ch && !/\s/.test(ch)) {
        musicManager.playSpeechBlip(
          this.voiceProfile,
          soundManager.getVolume(),
          soundManager.isMuted()
        );
      }

      if (this.typedChars >= this.fullText.length) {
        this._finishTyping();
      }
    }, 24);
  }

  _finishTyping() {
    this._stopTypewriter();
    this.isTyping = false;
    if (this.elText) {
      this.elText.textContent = this.fullText;
      this.elText.classList.remove('is-typing');
    }
    this.elPortraitFrame?.classList.remove('is-speaking');
    if (this.btnNext) {
      const isLast = this.sceneIndex >= this.scenes.length - 1;
      this.btnNext.textContent = isLast ? 'BEGIN QUEST [SPACE]' : 'NEXT ACT [SPACE]';
    }
  }

  _stopTypewriter() {
    if (this.typewriterTimer) {
      clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    this.elText?.classList.remove('is-typing');
    this.elPortraitFrame?.classList.remove('is-speaking');
  }

  render(ctx, elapsedTime) {
    if (!this.active) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const st = this.sceneElapsed;
    const t = elapsedTime;
    const scene = this.scenes[this.sceneIndex] || this.scenes[0];

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    if (scene.id === 'golden_age') {
      this._renderGoldenAgeScene(ctx, w, h, st, t);
    } else if (scene.id === 'aether_fall') {
      this._renderAetherFallScene(ctx, w, h, st, t);
    } else {
      this._renderTerminalAwakeningScene(ctx, w, h, st, t);
    }

    // Subtle cinematic radial vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 7, 14, 0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Cross-fade curtain between acts
    if (this.transitionAlpha > 0) {
      ctx.fillStyle = `rgba(3, 7, 14, ${this.transitionAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();

    // Sync animated portrait frame
    if (this.activePortraitKey && this.portraitCtx && this.elPortraitCanvas) {
      this.spriteSystem.drawPortrait(
        this.portraitCtx,
        this.activePortraitKey,
        t,
        this.elPortraitCanvas.width,
        this.elPortraitCanvas.height
      );
    }
  }

  _drawCoverBackdrop(ctx, w, h, zoom = 1.05, panX = 0, panY = 0) {
    const bgImg = this.spriteSystem.getImage('menu_backdrop');
    if (bgImg) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const scale = Math.max(w / bgImg.width, h / bgImg.height) * zoom;
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      const dx = (w - dw) / 2 + panX;
      const dy = (h - dh) / 2 + panY;
      ctx.drawImage(bgImg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(0, 0, w, h);
    }
  }

  /**
   * Draws a dark contact shadow anchored at (footX, footY) and plants the
   * sprite baseline cleanly onto the ground plane (or with a grounded shadow
   * directly underneath if hoverOffset > 0 for spectral/wraith entities).
   */
  _drawGroundedActor(ctx, assetKey, animName, t, footX, footY, size, opts = {}) {
    const hover = opts.hoverOffset || 0;
    const baselineRatio = opts.baselineRatio ?? 0.94;
    const shadowScale = opts.shadowScale ?? 0.30;
    const shadowFade = Math.max(0.45, 1 - hover / 42);
    const rx = size * shadowScale * shadowFade;
    const ry = size * 0.08 * shadowFade;

    // Optional ground aura / magic circle under the feet on the floor plane
    if (opts.groundRingColor) {
      ctx.fillStyle = opts.groundRingColor;
      ctx.beginPath();
      ctx.ellipse(footX, footY, rx * 1.45, ry * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Solid dark RPG cast shadow right on the floor plane
    ctx.fillStyle = `rgba(4, 9, 16, ${(0.48 * shadowFade).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(footX, footY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle inner darker core right beneath boots/base
    if (hover < 4) {
      ctx.fillStyle = 'rgba(2, 6, 12, 0.34)';
      ctx.beginPath();
      ctx.ellipse(footX, footY, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawX = footX - size * 0.5;
    const drawY = footY - hover - size * baselineRatio;

    if (opts.alpha !== undefined) {
      ctx.save();
      ctx.globalAlpha = opts.alpha;
    }
    this.spriteSystem.drawAnimated(ctx, assetKey, animName, t, drawX, drawY, size, size, {
      facing: opts.facing,
      hideTag: true,
    });
    if (opts.alpha !== undefined) {
      ctx.restore();
    }
  }

  _drawWalkDust(ctx, footX, footY, t, dir = 1) {
    for (let i = 0; i < 3; i++) {
      const life = ((t * 2.8 + i * 0.33) % 1);
      const px = footX - dir * (6 + life * 22);
      const py = footY - 2 - life * 10 + Math.sin(life * Math.PI) * -3;
      const r = 2 + (1 - life) * 2.5;
      ctx.fillStyle = `rgba(226, 240, 232, ${((1 - life) * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderGoldenAgeScene(ctx, w, h, st, t) {
    const pan = Math.sin(Math.min(st, 10) * 0.12) * (w * 0.02);
    const zoom = 1.05 + Math.min(st, 12) * 0.004;
    this._drawCoverBackdrop(ctx, w, h, zoom, -pan, -h * 0.02);

    // Warm sunlit golden sky aura
    const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.25, 20, w * 0.5, h * 0.35, Math.max(w, h) * 0.65);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    sunGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.08)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Drifting clouds & birds
    for (let i = 0; i < 3; i++) {
      const cw = Math.min(220, w * 0.19);
      const ch = cw * 0.5;
      const cx = ((w * (0.14 + i * 0.34) + t * (10 + i * 3)) % (w + cw * 1.3)) - cw;
      this.spriteSystem.drawAnimated(ctx, 'menu_props', 'cloud', t, cx, h * (0.09 + i * 0.05), cw, ch, { hideTag: true });
    }
    const birdX = ((w * 0.2 + t * 28) % (w + 100)) - 50;
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'bird', t, birdX, h * 0.22 + Math.sin(t * 4) * 5, 38, 28, { hideTag: true });
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'bird', t, birdX + 34, h * 0.245 + Math.cos(t * 4) * 4, 28, 20, { hideTag: true });

    // Foreground sunlit meadow ridge so characters walk on solid terrain
    const groundTop = h * 0.655;
    const hillGrad = ctx.createLinearGradient(0, groundTop, 0, h);
    hillGrad.addColorStop(0, 'rgba(34, 84, 52, 0.88)');
    hillGrad.addColorStop(0.35, 'rgba(24, 62, 40, 0.94)');
    hillGrad.addColorStop(1, 'rgba(12, 34, 24, 0.98)');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundTop + 10);
    ctx.quadraticCurveTo(w * 0.32, groundTop - 16, w * 0.65, groundTop + 4);
    ctx.quadraticCurveTo(w * 0.86, groundTop + 14, w, groundTop + 2);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Sunlit cobble trail ribbon across the ridge
    const pathY = h * 0.685;
    ctx.fillStyle = 'rgba(178, 148, 102, 0.55)';
    ctx.beginPath();
    ctx.ellipse(w * 0.44, pathY + 3, w * 0.44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grounded Royal Banner & Glowing Code Shrine planted cleanly on the ridge
    const shrineSz = Math.min(132, Math.max(84, w * 0.11));
    this._drawGroundedActor(ctx, 'menu_props', 'banner_kingdom', t, w * 0.17, pathY - 4, 96, {
      baselineRatio: 0.96,
      shadowScale: 0.22,
    });
    this._drawGroundedActor(ctx, 'ui_code_shrine', 'activated', t, w * 0.50, pathY - 6, shrineSz, {
      baselineRatio: 0.95,
      shadowScale: 0.34,
      groundRingColor: 'rgba(52, 211, 153, 0.22)',
    });

    // Architect Lira stands firmly grounded on the right side of the Shrine (NO sky floating!)
    const liraSize = Math.min(122, Math.max(82, w * 0.098));
    const liraFootX = w * 0.62;
    const liraFootY = pathY + 2;
    this._drawGroundedActor(ctx, 'guide_lira', 'idle', t, liraFootX, liraFootY, liraSize, {
      baselineRatio: 0.94,
      shadowScale: 0.28,
      groundRingColor: 'rgba(110, 231, 183, 0.18)',
    });

    // Orbiting Memory Cores weaving smoothly around Lira
    const coreSz = Math.min(40, Math.max(26, w * 0.032));
    for (let i = 0; i < 3; i++) {
      const ang = t * 1.4 + (i * Math.PI * 2) / 3;
      const ox = liraFootX + Math.cos(ang) * (liraSize * 0.68) - coreSz * 0.5;
      const oy = liraFootY - liraSize * 0.68 + Math.sin(ang) * 14 - coreSz * 0.5;
      this.spriteSystem.drawAnimated(ctx, 'ui_memory_core', 'idle', t + i * 0.3, ox, oy, coreSz, coreSz, { hideTag: true });
    }

    // Code Seeker actively walks in along the sunlit path (0..2.3s) then stands grounded beside the shrine
    const walkDur = 2.3;
    const walkProg = Math.min(1, st / walkDur);
    const ease = 1 - Math.pow(1 - walkProg, 2);
    const heroSz = Math.min(122, Math.max(82, w * 0.098));
    const heroFootX = w * (0.20 + ease * 0.21);
    const heroFootY = pathY + 6;
    const isWalking = walkProg < 0.98;

    if (isWalking) {
      this._drawWalkDust(ctx, heroFootX, heroFootY, st, 1);
    }
    this._drawGroundedActor(
      ctx,
      'player',
      isWalking ? 'walk_right' : 'idle_right',
      isWalking ? st * 1.1 : t,
      heroFootX,
      heroFootY,
      heroSz,
      { facing: 'right', baselineRatio: 0.94, shadowScale: 0.27 }
    );

    // Gentle sunlit pollen motes rising softly
    for (const m of this.motes) {
      const my = ((m.y - t * m.speed + 10) % 1) * h;
      const mx = m.x * w + Math.sin(t * 1.4 + m.phase) * 16;
      const a = 0.32 + 0.36 * Math.sin(t * 2.8 + m.phase);
      ctx.fillStyle = `rgba(167, 243, 208, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderAetherFallScene(ctx, w, h, st, t) {
    const shakeAmp = Math.max(0, 7 - st * 2.2);
    const sx = shakeAmp > 0 ? Math.sin(t * 48) * shakeAmp : 0;
    const sy = shakeAmp > 0 ? Math.cos(t * 42) * shakeAmp * 0.6 : 0;

    ctx.save();
    ctx.translate(sx, sy);

    this._drawCoverBackdrop(ctx, w, h, 1.1, w * 0.015, -h * 0.01);

    // Stormy crimson-violet corruption sky wash
    const storm = ctx.createLinearGradient(0, 0, 0, h);
    storm.addColorStop(0, 'rgba(24, 7, 42, 0.85)');
    storm.addColorStop(0.55, 'rgba(65, 10, 42, 0.72)');
    storm.addColorStop(1, 'rgba(9, 6, 18, 0.9)');
    ctx.fillStyle = storm;
    ctx.fillRect(0, 0, w, h);

    // Periodic lightning crack across sky
    const flash = Math.max(0, Math.sin(t * 3.1) - 0.88) * 6;
    if (flash > 0) {
      ctx.fillStyle = `rgba(244, 114, 182, ${(flash * 0.16).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Floating corrupted syntax fracture shards in sky
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < 12; i++) {
      const fx = ((i * 137 + t * (24 + (i % 4) * 8)) % (w + 120)) - 60;
      const fy = h * (0.14 + (i % 5) * 0.08) + Math.sin(t * 2.1 + i) * 10;
      const alpha = 0.25 + 0.32 * Math.abs(Math.sin(t * 2.5 + i));
      ctx.fillStyle = i % 2 === 0 ? `rgba(251, 113, 133, ${alpha.toFixed(2)})` : `rgba(192, 132, 252, ${alpha.toFixed(2)})`;
      ctx.fillText(this.codeShards[i % this.codeShards.length], fx, fy);
    }

    // Solid darkened basalt battleground floor so all monsters & bosses are grounded on earth
    const floorTop = h * 0.635;
    const cliffGrad = ctx.createLinearGradient(0, floorTop, 0, h);
    cliffGrad.addColorStop(0, '#271734');
    cliffGrad.addColorStop(0.28, '#190e24');
    cliffGrad.addColorStop(1, '#090612');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(0, floorTop + 8);
    ctx.lineTo(w * 0.3, floorTop - 6);
    ctx.lineTo(w * 0.68, floorTop + 4);
    ctx.lineTo(w, floorTop - 4);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Glowing corruption crack across stone ridge edge
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, floorTop + 8);
    ctx.lineTo(w * 0.3, floorTop - 6);
    ctx.lineTo(w * 0.68, floorTop + 4);
    ctx.lineTo(w, floorTop - 4);
    ctx.stroke();

    const baseFootY = h * 0.695;

    // Grounded corrupted war banners planted in stone
    this._drawGroundedActor(ctx, 'menu_props', 'banner_corrupt', t, w * 0.16, baseFootY - 6, 98, {
      baselineRatio: 0.96,
      shadowScale: 0.24,
    });
    this._drawGroundedActor(ctx, 'menu_props', 'banner_corrupt', t, w * 0.84, baseFootY - 6, 98, {
      baselineRatio: 0.96,
      shadowScale: 0.24,
    });

    // Armored Layout Destroyer marches into formation from the left & plants boots firmly
    const marchProg = Math.min(1, st / 1.5);
    const marchEase = 1 - Math.pow(1 - marchProg, 2);
    const destrSz = Math.min(168, Math.max(110, w * 0.145));
    this._drawGroundedActor(
      ctx,
      'boss_layout_destroyer',
      marchProg < 0.98 ? 'walk' : 'idle',
      t,
      w * (0.24 + marchEase * 0.10),
      baseFootY + 4,
      destrSz,
      { baselineRatio: 0.94, shadowScale: 0.34 }
    );

    // Towering Logic Devourer hovering ONLY slightly over an illuminated arcane summoning circle with clear ground shadow
    const devSz = Math.min(230, Math.max(150, w * 0.195));
    const devHover = 8 + Math.sin(t * 2.2) * 3;
    this._drawGroundedActor(ctx, 'boss_logic_devourer', 'idle', t, w * 0.56, baseFootY + 6, devSz, {
      baselineRatio: 0.96,
      shadowScale: 0.34,
      hoverOffset: devHover,
      groundRingColor: 'rgba(217, 70, 239, 0.28)',
    });

    // Corrupted enemy vanguard firmly planted on their own ground shadows (NO air-bobbing!)
    const foeSz = Math.min(106, Math.max(70, w * 0.088));
    this._drawGroundedActor(ctx, 'enemy_missing_tag', 'idle', t, w * 0.26, baseFootY + 26, foeSz, {
      baselineRatio: 0.92,
      shadowScale: 0.28,
      hoverOffset: 2,
    });
    this._drawGroundedActor(ctx, 'enemy_variable_thief', 'idle', t + 0.3, w * 0.43, baseFootY + 30, foeSz, {
      baselineRatio: 0.94,
      shadowScale: 0.28,
    });
    this._drawGroundedActor(ctx, 'enemy_form_corruptor', 'idle', t + 0.5, w * 0.72, baseFootY + 24, foeSz, {
      baselineRatio: 0.94,
      shadowScale: 0.32,
      hoverOffset: 3,
      groundRingColor: 'rgba(249, 115, 22, 0.2)',
    });

    // Horizontal glitch scan-bars
    for (let i = 0; i < 5; i++) {
      const gy = ((i * 97 + t * 180) % h);
      const gw = 90 + (i * 47) % 220;
      const gx = ((i * 211 + Math.floor(t * 14) * 29) % Math.max(120, w - gw));
      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.fillRect(gx, gy, gw, 3);
    }

    // Crimson & violet embers
    for (const m of this.motes) {
      const my = ((m.y + t * m.speed * 1.3) % 1) * h;
      const mx = m.x * w + Math.cos(t * 2 + m.phase) * 20;
      ctx.fillStyle = m.phase % 2 > 1 ? 'rgba(251, 113, 133, 0.5)' : 'rgba(216, 180, 254, 0.45)';
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _renderTerminalAwakeningScene(ctx, w, h, st, t) {
    // Deep subterranean ancient terminal chamber
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#040a14');
    bgGrad.addColorStop(0.56, '#081828');
    bgGrad.addColorStop(1, '#0b1520');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const floorY = h * 0.58;

    // Perspective glowing circuit floor grid
    ctx.fillStyle = '#091420';
    ctx.fillRect(0, floorY, w, h - floorY);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      const topX = w * 0.5 + i * (w * 0.055);
      const botX = w * 0.5 + i * (w * 0.145);
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }
    for (let r = 0; r < 6; r++) {
      const frac = Math.pow((r + 1) / 6, 1.45);
      const y = floorY + frac * (h - floorY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Main horizontal walkway track where the Seeker walks in
    const walkY = h * 0.685;
    const pulse = 0.55 + 0.45 * Math.sin(t * 4);
    ctx.fillStyle = 'rgba(16, 48, 66, 0.72)';
    ctx.fillRect(0, walkY - 18, w, 34);
    ctx.strokeStyle = `rgba(52, 211, 153, ${(0.3 + pulse * 0.25).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, walkY - 18);
    ctx.lineTo(w, walkY - 18);
    ctx.moveTo(0, walkY + 16);
    ctx.lineTo(w, walkY + 16);
    ctx.stroke();

    // Glowing Digital Portal planted firmly on back floor dais
    const portalSz = Math.min(200, Math.max(125, w * 0.165));
    this._drawGroundedActor(ctx, 'ui_portal', 'idle', t, w * 0.75, floorY + 26, portalSz, {
      baselineRatio: 0.96,
      shadowScale: 0.42,
      groundRingColor: 'rgba(52, 211, 153, 0.24)',
    });

    // Ancient CRT Terminal Monitor seated firmly on the chamber floor
    const termW = Math.min(230, Math.max(155, w * 0.20));
    const termH = termW * 0.72;
    const termX = w * 0.50 - termW * 0.5;
    const termBaseY = floorY + 22;
    const termY = termBaseY - termH * 1.12;

    // Terminal floor cast shadow
    ctx.fillStyle = 'rgba(2, 6, 12, 0.55)';
    ctx.beginPath();
    ctx.ellipse(w * 0.50, termBaseY, termW * 0.36, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const crtGlow = ctx.createRadialGradient(w * 0.50, termY + termH * 0.45, 10, w * 0.50, termY + termH * 0.45, termW * 1.15);
    crtGlow.addColorStop(0, `rgba(52, 211, 153, ${(0.28 + pulse * 0.12).toFixed(2)})`);
    crtGlow.addColorStop(0.6, 'rgba(56, 189, 248, 0.1)');
    crtGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = crtGlow;
    ctx.fillRect(termX - termW, termY - termH * 0.6, termW * 3, termH * 2.2);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.fillRect(termX + termW * 0.36, termY + termH * 0.86, termW * 0.28, termH * 0.26);
    ctx.strokeRect(termX + termW * 0.36, termY + termH * 0.86, termW * 0.28, termH * 0.26);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.fillRect(termX, termY, termW, termH * 0.88);
    ctx.strokeRect(termX, termY, termW, termH * 0.88);

    const pad = 12;
    ctx.fillStyle = '#051f1c';
    ctx.fillRect(termX + pad, termY + pad, termW - pad * 2, termH * 0.88 - pad * 2);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(termX + pad, termY + pad, termW - pad * 2, termH * 0.88 - pad * 2);

    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    const lines = [
      'ELARION_CORE.exe',
      '> STATUS: AWAKENING',
      '> SEEKER_01: LINKED',
      '> PORTAL: LOCKED',
    ];
    const shown = Math.min(lines.length, 1 + Math.floor(st * 1.6));
    for (let i = 0; i < shown; i++) {
      ctx.fillStyle = i === 0 ? '#6ee7b7' : '#a7f3d0';
      ctx.fillText(lines[i], termX + pad + 10, termY + pad + 22 + i * 20);
    }

    // Hologram Projector Pedestal + Guide Lira standing directly over the emitter disc
    const liraSz = Math.min(120, Math.max(80, w * 0.095));
    const liraFootX = w * 0.29;
    const liraFootY = walkY - 4;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(liraFootX, liraFootY + 2, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle vertical hologram projection shimmer (no jumping off pedestal)
    const beamGrad = ctx.createLinearGradient(0, liraFootY - liraSz, 0, liraFootY);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(liraFootX - 28, liraFootY - liraSz * 0.9, 56, liraSz * 0.9);

    this._drawGroundedActor(ctx, 'guide_lira', 'idle', t, liraFootX, liraFootY, liraSz, {
      baselineRatio: 0.94,
      shadowScale: 0.26,
      alpha: 0.9 + 0.1 * Math.sin(t * 7),
    });

    // Code Seeker walks straight along the lit walkway corridor toward the terminal, then turns to face camera
    const walkDur = 2.2;
    const prog = Math.min(1, st / walkDur);
    const ease = 1 - Math.pow(1 - prog, 2);
    const heroSz = Math.min(122, Math.max(82, w * 0.098));
    const heroFootX = w * (0.12 + ease * 0.36);
    const heroFootY = walkY + 4;
    const isWalking = prog < 0.98;

    if (isWalking) {
      this._drawWalkDust(ctx, heroFootX, heroFootY, st, 1);
    }
    this._drawGroundedActor(
      ctx,
      'player',
      isWalking ? 'walk_right' : 'idle_down',
      isWalking ? st * 1.15 : t,
      heroFootX,
      heroFootY,
      heroSz,
      {
        facing: isWalking ? 'right' : 'down',
        baselineRatio: 0.94,
        shadowScale: 0.28,
        groundRingColor: `rgba(52, 211, 153, ${(0.22 + 0.16 * Math.sin(t * 4)).toFixed(2)})`,
      }
    );

    // Cyan-emerald data motes rising from the floor conduits
    for (const m of this.motes) {
      const my = ((m.y - t * m.speed * 1.2 + 10) % 1) * h;
      const mx = m.x * w + Math.sin(t * 1.8 + m.phase) * 14;
      ctx.fillStyle = m.phase % 2 > 1 ? 'rgba(56, 189, 248, 0.5)' : 'rgba(52, 211, 153, 0.5)';
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
