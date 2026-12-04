// ============================================================================
// THE FORGOTTEN FOREST — Main Game Orchestrator (js/core/game.js)
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';
import { GameEngine } from './engine.js';
import { InputManager } from './input.js';
import { Camera } from './camera.js';
import { Player } from '../entities/player.js';
import { SpriteAnimationSystem } from '../systems/animation.js';
import { soundManager } from '../audio/SoundManager.js';
import { musicManager } from '../audio/MusicManager.js';
import { QuizSystem } from '../systems/quiz.js';
import { BattleSystem } from '../systems/battle.js';
import { ProgressionSystem } from '../systems/progression.js';
import { SaveSystem } from '../systems/save-system.js';
import { ChapterManager } from '../chapters/chapter-manager.js';
import { MainMenuUI } from '../ui/main-menu.js';
import { HudUI } from '../ui/hud.js';
import { BattleUI } from '../ui/battle-ui.js';
import { ChapterSelectUI } from '../ui/chapter-select.js';
import { PrologueCutscene } from '../ui/prologue-cutscene.js';
import { Notifications } from '../ui/notifications.js';

const STATES = GAME_CONFIG.STATES;

class ForgottenForestGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.input = new InputManager();
    this.audio = soundManager;
    this.music = musicManager;
    this.spriteSystem = new SpriteAnimationSystem();
    this.notifications = new Notifications();

    this.camera = new Camera(window.innerWidth, window.innerHeight, GAME_CONFIG.RENDER_SCALE);
    this.player = new Player();
    this.chapterManager = new ChapterManager();
    this.progression = new ProgressionSystem();
    this.saveSystem = new SaveSystem();
    this.quizSystem = new QuizSystem();

    this.battleUI = new BattleUI(this.spriteSystem);
    this.prologueCutscene = new PrologueCutscene(this.spriteSystem);
    this.currentSettings = this.saveSystem.loadSettings();
    this.battleSystem = new BattleSystem({
      quizSystem: this.quizSystem,
      audio: this.audio,
      battleUI: this.battleUI,
      onBattleEnd: (res) => this._handleBattleEnd(res),
    });

    this.mainMenuUI = new MainMenuUI({
      onNewGame: () => this.startNewGame(),
      onContinue: () => this.continueGame(),
      onOpenChapters: () => this.openChapterSelect(),
      onLogout: () => this.handleLogout(),
      onResume: () => this.resumeGame(),
      onSaveNow: () => this.manualSave(),
      onReturnToMenu: () => this.returnToMainMenu(),
      onSettingsChanged: (s) => this.applySettings(s),
    });

    this.hudUI = new HudUI(
      {
        onPause: () => this.pauseGame(),
        onOpenCodex: () => this.openCodex(),
        onNextChapter: () => this.launchNextChapter(),
        onReturnToMenu: () => this.returnToMainMenu(),
        onRetry: () => this.retryCurrentChapter(),
      },
      this.spriteSystem
    );

    this.chapterSelectUI = new ChapterSelectUI({
      onSelectChapter: (num) => this.startChapter(num),
      onClose: () => {},
    });

    this.engine = new GameEngine(this.canvas, {
      onUpdate: (dt, state, elapsed) => this.update(dt, state, elapsed),
      onRender: (ctx, state, elapsed) => this.render(ctx, state, elapsed),
    });

    this.authInfo = { mode: 'local_preview', user: null };
    this.nearbyObject = null;
    this.activeChapterNumber = 0;

    window.addEventListener('resize', () => {
      this.camera.setViewport(window.innerWidth, window.innerHeight);
    });
  }

  async boot() {
    // Load persisted user preferences & preload common SFX
    const settings = this.saveSystem.loadSettings();
    this.mainMenuUI.applySettingsUI(settings);
    this.applySettings(settings, false);
    this.audio.preloadSounds();
    this._bindGlobalUiSfx();

    // Load Supabase Auth / Cloud Progress or Local Preview Progress
    const initResult = await this.saveSystem.initialize();
    this.authInfo = initResult;
    if (initResult.progress) {
      this.progression.hydrate(initResult.progress);
      this.player.name = this.progression.state.username;
      this.player.hp = this.progression.state.playerHp || GAME_CONFIG.PLAYER.BASE_HP;
    }

    this._refreshMainMenu();
    this.music.playTrack('menu');
    this.engine.start();
  }

  _bindGlobalUiSfx() {
    // Delegated button hover & click sound effects across all UI screens
    document.addEventListener('pointerover', (e) => {
      const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .sign-plank:not(:disabled), .credits-float-btn:not(:disabled), .link-btn, .choice-btn:not(:disabled)');
      if (btn && !btn.contains(e.relatedTarget)) {
        this.audio.play('ui_hover');
      }
    });

    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .sign-plank:not(:disabled), .credits-float-btn:not(:disabled), .link-btn');
      if (btn) {
        this.audio.play('ui_click');
      }
    });
  }

  applySettings(settings, persist = true) {
    this.currentSettings = { ...this.currentSettings, ...settings };
    this.battleSystem.setTimerEnabled(this.currentSettings.battleTimer);
    this.audio.setVolume(this.currentSettings.sfxVolume ?? 0.8);
    if (this.currentSettings.sfxMuted) {
      this.audio.mute();
    } else {
      this.audio.unmute();
    }
    this.music.setVolume(this.currentSettings.bgmVolume ?? 0.45);
    if (this.currentSettings.bgmMuted) {
      this.music.mute();
    } else {
      this.music.unmute();
    }
    this.spriteSystem.showPlaceholderTags = Boolean(this.currentSettings.showPlaceholderTags);

    if (persist) {
      this.saveSystem.saveSettings(this.currentSettings);
    }
  }

  _refreshMainMenu() {
    this.mainMenuUI.updateAuthAndProfile({
      mode: this.authInfo.mode,
      user: this.authInfo.user,
      progression: this.progression,
      hasSave: this.saveSystem.hasLocalOrCloudSave(this.progression.state),
    });
  }

  async handleLogout() {
    await this.saveSystem.logout();
    this.authInfo = { mode: 'supabase_guest', user: null };
    this.notifications.show('LOGGED OUT', 'You have signed out of your Seeker account.', 'info');
    this._refreshMainMenu();
  }

  startNewGame() {
    this.player.healFull();
    this.startChapter(0); // Begin with Prologue: The Awakening
  }

  continueGame() {
    const savedChapter = Math.max(0, this.progression.state.currentChapter ?? 0);
    const savedDef = this.chapterManager.getChapterDefinition(savedChapter);
    if (savedDef?.isPlayable && this.progression.isChapterUnlocked(savedChapter)) {
      this.startChapter(savedChapter);
      return;
    }

    // Fallback to the highest unlocked playable chapter
    const playableUnlocked = this.chapterManager
      .getAllChapters()
      .filter((c) => c.isPlayable && this.progression.isChapterUnlocked(c.chapterNumber));
    const best = playableUnlocked[playableUnlocked.length - 1];
    this.startChapter(best ? best.chapterNumber : 0);
  }

  openChapterSelect() {
    this.chapterSelectUI.open(this.chapterManager.getAllChapters(), this.progression);
  }

  async startChapter(chapterNumber) {
    const loaded = this.chapterManager.loadChapter(chapterNumber, this.player, this.camera);
    if (!loaded) {
      this.notifications.show('LOCKED', 'This chapter is part of a future expansion phase.', 'warn');
      return;
    }

    this.activeChapterNumber = chapterNumber;
    this.progression.resetChapterSession();
    this.player.healFull();
    this.player.name = this.progression.state.username;

    // Preload chapter questions in background
    this.quizSystem.loadQuestionsForChapter(chapterNumber).catch(() => {});

    this.mainMenuUI.hideMainMenu();
    this.mainMenuUI.hidePause();
    this.prologueCutscene.stop();
    this.hudUI.hideChapterComplete();
    this.hudUI.hideGameOver();

    this.music.setDucked(false);
    this._playRegionMusic(chapterNumber);

    const enterExploreOrIntro = () => {
      this.hudUI.show();
      this._syncHud();
      if (loaded.definition.introDialogue?.length) {
        this.engine.setState(STATES.DIALOGUE);
        this.hudUI.openDialogue(loaded.definition.introDialogue, () => {
          this.engine.setState(STATES.EXPLORING);
        });
      } else {
        this.engine.setState(STATES.EXPLORING);
      }
    };

    // Play animated story cutscene when entering Prologue
    if (loaded.definition.storyScenes?.length) {
      this.hudUI.hide();
      this.engine.setState(STATES.CUTSCENE);
      this.prologueCutscene.start(loaded.definition.storyScenes, enterExploreOrIntro);
      return;
    }

    enterExploreOrIntro();
  }

  _playRegionMusic(chapterNumber) {
    if (chapterNumber === 0) {
      this.music.playTrack('prologue');
    } else if (chapterNumber === 2) {
      this.music.playTrack('valley');
    } else {
      this.music.playTrack('forest');
    }
  }

  pauseGame() {
    if (this.engine.state !== STATES.EXPLORING) return;
    this.engine.setState(STATES.PAUSED);
    this.music.setDucked(true);
    this.mainMenuUI.showPause();
  }

  resumeGame() {
    if (this.engine.state !== STATES.PAUSED) return;
    this.audio.play('ui_menu_close');
    this.music.setDucked(false);
    this.mainMenuUI.hidePause();
    this.engine.setState(STATES.EXPLORING);
  }

  async manualSave() {
    await this.saveSystem.saveCheckpoint(
      this.progression.state,
      this.activeChapterNumber,
      this.player.hp
    );
    this.audio.play('ui_quest_complete');
    this.notifications.show('PROGRESS SAVED', 'Your adventure state has been saved.', 'success');
  }

  returnToMainMenu() {
    this.audio.stop();
    this.music.setDucked(false);
    this.music.playTrack('menu');
    this.battleUI.close();
    this.prologueCutscene.stop();
    this.hudUI.hide();
    this.hudUI.hideChapterComplete();
    this.hudUI.hideGameOver();
    this.mainMenuUI.hidePause();
    this.mainMenuUI.showMainMenu();
    this._refreshMainMenu();
    this.engine.setState(STATES.MENU);
  }

  openCodex() {
    const def = this.chapterManager.activeDefinition;
    if (!def) return;
    this.hudUI.openCodex(def.lessons || [], this.chapterManager.discoveredLessonIds);
  }

  launchNextChapter() {
    const nextNum = this.activeChapterNumber + 1;
    const nextDef = this.chapterManager.getChapterDefinition(nextNum);
    if (nextDef?.isPlayable) {
      this.startChapter(nextNum);
    } else {
      this.returnToMainMenu();
      this.openChapterSelect();
    }
  }

  retryCurrentChapter() {
    this.startChapter(this.activeChapterNumber);
  }

  _syncHud() {
    this.hudUI.update({
      player: this.player,
      progression: this.progression,
      chapterDef: this.chapterManager.activeDefinition,
      objectiveText: this.chapterManager.getObjectiveText(),
      nearbyObject: this.nearbyObject,
    });
  }

  // ==========================================================================
  // CORE UPDATE LOOP
  // ==========================================================================
  update(dt, state) {
    if (state === STATES.EXPLORING) {
      if (this.input.consumePress('Escape')) {
        this.pauseGame();
        this.input.endFrame();
        return;
      }

      if (this.input.consumePress('KeyC')) {
        this.openCodex();
      }

      const { encounter, nearbyObject } = this.chapterManager.updateWorld(
        dt,
        this.player,
        this.input,
        this.audio
      );
      this.nearbyObject = nearbyObject;

      const pc = this.player.getCenter();
      this.camera.follow(pc.x, pc.y, dt);
      this._syncHud();

      if (encounter) {
        this._beginEncounter(encounter);
        this.input.endFrame();
        return;
      }

      if (nearbyObject && this.input.consumePress('KeyE', 'Space', 'Enter')) {
        this._interactWithObject(nearbyObject);
      }
    } else if (state === STATES.CUTSCENE) {
      this.prologueCutscene.update(dt);
      if (this.input.consumePress('Escape')) {
        this.prologueCutscene.skip();
      } else if (this.input.consumePress('Space', 'Enter', 'KeyE')) {
        this.prologueCutscene.advance();
      }
    } else if (state === STATES.DIALOGUE) {
      if (this.input.consumePress('Space', 'Enter', 'KeyE')) {
        this.audio.play('ui_click');
        this.hudUI.advanceDialogue();
      }
    } else if (state === STATES.PAUSED) {
      if (this.input.consumePress('Escape')) {
        this.resumeGame();
      }
    }

    this.input.endFrame();
  }

  async _interactWithObject(obj) {
    if (typeof obj.onInteract !== 'function') return;

    const wasMetGuide = Boolean(this.chapterManager.runtime.state.metGuide);
    const outcome = obj.onInteract(this.chapterManager.runtime.state, {
      player: this.player,
      enemies: this.chapterManager.runtime.enemies,
      map: this.chapterManager.runtime.map,
    });

    if (!outcome) return;

    if (obj.type === 'npc' && !wasMetGuide && this.chapterManager.runtime.state.metGuide) {
      this.audio.play('ui_quest_accept');
    } else if (obj.type === 'portal') {
      this.audio.play('env_portal');
    } else if (obj.type === 'shrine' && !outcome.lessonId) {
      this.audio.play('player_open_chest');
    }

    if (outcome.lessonId) {
      const isNewLesson = !this.chapterManager.discoveredLessonIds.has(outcome.lessonId);
      this.chapterManager.discoveredLessonIds.add(outcome.lessonId);
      this.audio.play(isNewLesson ? 'quiz_concept_unlock' : 'ui_item_select');
      this.notifications.show(
        'CODEX UPDATED',
        'Lesson recorded! Press [C] anytime to review it.',
        'info'
      );
    }

    if (outcome.collectedItem) {
      const { name, type, bonusScore } = outcome.collectedItem;
      this.audio.play('player_open_chest');
      this.audio.play('player_collect_item');
      this.progression.addCollectedItem(name, type, this.activeChapterNumber);
      this.progression.state.totalScore += bonusScore || 50;
      this.progression.state.chapterSessionStats.score += bonusScore || 50;
      this.saveSystem.recordCollectedRelic(this.activeChapterNumber, name, type);
      this.saveSystem.saveCheckpoint(this.progression.state, this.activeChapterNumber, this.player.hp);
      this.notifications.show('RELIC COLLECTED!', `${name} (+${bonusScore} Score)`, 'success');
    }

    if (outcome.healed) {
      this.audio.play('env_heal_spring');
      this.saveSystem.saveCheckpoint(this.progression.state, this.activeChapterNumber, this.player.hp);
      this.notifications.show('HP RESTORED', 'Checkpoint saved at Source Spring.', 'success');
    }

    if (outcome.completeChapter) {
      await this._completeActiveChapter();
      return;
    }

    if (outcome.dialogue?.length) {
      const defaultPortrait =
        obj.type === 'npc' ? obj.portrait || obj.spriteKey || 'guide_lira' : null;
      this.engine.setState(STATES.DIALOGUE);
      this.hudUI.openDialogue(
        outcome.dialogue,
        () => {
          this.engine.setState(STATES.EXPLORING);
          this._syncHud();
        },
        { defaultPortrait }
      );
    } else {
      this._syncHud();
    }
  }

  _beginEncounter(enemy) {
    this.camera.triggerShake(6, 0.25);
    const isBoss = enemy.enemyType === 'boss' || enemy.enemyType === 'mini_boss';
    this.audio.play(isBoss ? 'boss_appear' : 'enemy_appear');
    this.music.setDucked(false);
    this.music.playTrack(isBoss ? 'boss' : 'battle');

    if (enemy.introDialogue?.length) {
      this.engine.setState(STATES.DIALOGUE);
      this.hudUI.openDialogue(
        enemy.introDialogue,
        () => {
          this.engine.setState(STATES.BATTLE);
          this.battleSystem.startBattle(this.activeChapterNumber, this.player, enemy);
        },
        { defaultPortrait: enemy.spriteKey || null }
      );
      return;
    }

    this.engine.setState(STATES.BATTLE);
    this.battleSystem.startBattle(this.activeChapterNumber, this.player, enemy);
  }

  async _handleBattleEnd({ outcome, enemy, stats }) {
    if (outcome === 'victory') {
      const prevLevel = this.progression.state.currentLevel;
      const gained = this.progression.recordBattleOutcome(enemy, stats);
      if (gained.level > prevLevel) {
        this.audio.play('ui_level_up');
      }

      await this.saveSystem.recordBattle({
        chapterNumber: this.activeChapterNumber,
        enemyName: enemy.name,
        stats,
        xpEarned: gained.xpEarned,
        playerHp: this.player.hp,
      });
      await this.saveSystem.saveCheckpoint(
        this.progression.state,
        this.activeChapterNumber,
        this.player.hp
      );

      this.notifications.show(
        `${enemy.name.toUpperCase()} PURIFIED!`,
        `+${gained.xpEarned} XP | +${gained.totalScoreGain} Score`,
        'success'
      );

      const chapterCheck = this.chapterManager.notifyEnemyDefeated(enemy);
      if (chapterCheck.notification) {
        const n = chapterCheck.notification;
        if (n.title?.includes('BARRIER')) {
          this.audio.play('env_barrier_dissolve');
          this.audio.play('ui_quest_complete');
        } else {
          this.audio.play('ui_quest_complete');
        }
        this.notifications.show(n.title, n.message, n.type || 'success', 4800);
      }

      if (chapterCheck.completeChapter) {
        await this._completeActiveChapter();
        return;
      }

      this._playRegionMusic(this.activeChapterNumber);
      this.engine.setState(STATES.EXPLORING);
      this._syncHud();
      return;
    }

    if (outcome === 'defeat') {
      this.music.setDucked(true);
      this.engine.setState(STATES.GAME_OVER);
      this.hudUI.showGameOver();
      return;
    }

    // Retreat
    this.audio.play('ui_menu_close');
    this._playRegionMusic(this.activeChapterNumber);
    this.notifications.show('RETREATED', 'Study the Code Shrines and return stronger!', 'warn');
    this.engine.setState(STATES.EXPLORING);
    this._syncHud();
  }

  async _completeActiveChapter() {
    const def = this.chapterManager.activeDefinition;
    if (!def) return;

    this.audio.play('ui_chapter_complete');
    const summary = this.progression.completeChapter(def.chapterNumber, def.rewardItem);
    if (summary.rewardItem) {
      this.audio.play('player_collect_item');
    }
    if (summary.unlockedChapter !== null) {
      window.setTimeout(() => this.audio.play('ui_chapter_unlock'), 450);
    }

    await this.saveSystem.recordChapterCompletion({
      chapterNumber: def.chapterNumber,
      score: summary.score,
      accuracy: summary.accuracy,
      rewardItem: summary.rewardItem,
    });
    await this.saveSystem.saveCheckpoint(
      this.progression.state,
      summary.unlockedChapter ?? def.chapterNumber,
      this.player.hp
    );

    const nextDef = this.chapterManager.getChapterDefinition(def.chapterNumber + 1);
    this.engine.setState(STATES.CHAPTER_COMPLETE);
    this.hudUI.showChapterComplete({
      chapterDef: def,
      summary,
      nextChapterDef: nextDef,
    });
  }

  // ==========================================================================
  // CORE RENDER LOOP
  // ==========================================================================
  render(ctx, state, elapsedTime) {
    if (state === STATES.MENU) {
      this._renderMenuBackdrop(ctx, elapsedTime);
      return;
    }

    if (state === STATES.CUTSCENE) {
      this.prologueCutscene.render(ctx, elapsedTime);
      return;
    }

    this.chapterManager.renderWorld(
      ctx,
      this.camera,
      this.player,
      this.spriteSystem,
      elapsedTime
    );

    if (state === STATES.BATTLE) {
      this.battleUI.renderStageSprites(elapsedTime);
    } else if (state === STATES.CUTSCENE) {
      this.prologueCutscene.update(dt);
      if (this.input.consumePress('Escape')) {
        this.prologueCutscene.skip();
      } else if (this.input.consumePress('Space', 'Enter', 'KeyE')) {
        this.prologueCutscene.advance();
      }
    } else if (state === STATES.DIALOGUE) {
      this.hudUI.renderDialoguePortrait(elapsedTime);
    }
  }

  _renderMenuBackdrop(ctx, t) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // 1. Sprite-based Scenic World Backdrop (`assets/maps/menu-backdrop.png`)
    const bgImg = this.spriteSystem.getImage('menu_backdrop');
    if (bgImg) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const scale = Math.max(w / bgImg.width, h / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(bgImg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Animated Drifting Cloud & Bird Sprites (`assets/ui/menu-props.png`)
    const clouds = [
      { x: 0.12, y: 0.11, s: 1.05, spd: 9 },
      { x: 0.46, y: 0.08, s: 0.85, spd: 6 },
      { x: 0.78, y: 0.13, s: 1.15, spd: 11 },
      { x: 0.28, y: 0.25, s: 0.72, spd: 5 },
    ];
    for (const c of clouds) {
      const cw = 150 * c.s;
      const ch = 75 * c.s;
      const cx = ((c.x * w + t * c.spd) % (w + cw * 1.4)) - cw;
      this.spriteSystem.drawAnimated(ctx, 'menu_props', 'cloud', t, cx, c.y * h, cw, ch, { hideTag: true });
    }

    const bird1X = ((w * 0.28 + t * 18) % (w + 90)) - 45;
    const bird2X = ((w * 0.86 - t * 14 + w * 4) % (w + 90)) - 45;
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'bird', t, bird1X, h * 0.34 + Math.sin(t * 4) * 4, 34, 26, { hideTag: true });
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'bird', t, bird1X + 26, h * 0.365 + Math.cos(t * 4) * 3, 26, 20, { hideTag: true });
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'bird', t, bird2X, h * 0.37 + Math.sin(t * 3.5) * 4, 30, 22, { hideTag: true });

    // 3. Scenic Environment Prop Sprites (Kingdom Banner, Corrupted Banner, Forest Toadstools)
    const drawShadow = (cx, cy, rx, ry) => {
      ctx.fillStyle = 'rgba(4, 10, 14, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const bannerH = Math.min(96, Math.max(60, w * 0.074));
    const bannerW = bannerH * 0.75;
    drawShadow(w * 0.125 + bannerW * 0.42, h * 0.64 + bannerH * 0.94, bannerW * 0.28, 5);
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'banner_kingdom', t, w * 0.125, h * 0.64, bannerW, bannerH, { hideTag: true });
    drawShadow(w * 0.65 + bannerW * 0.41, h * 0.525 + bannerH * 0.78, bannerW * 0.24, 4);
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'banner_corrupt', t, w * 0.65, h * 0.525, bannerW * 0.82, bannerH * 0.82, { hideTag: true });

    const mushSize = Math.min(44, Math.max(28, w * 0.032));
    drawShadow(w * 0.25 + mushSize * 0.5, h * 0.87 + mushSize * 0.88, mushSize * 0.34, 4);
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'mushroom', t, w * 0.25, h * 0.87, mushSize, mushSize, { hideTag: true });
    drawShadow(w * 0.61 + mushSize * 0.38, h * 0.72 + mushSize * 0.66, mushSize * 0.26, 3);
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'mushroom', t, w * 0.61, h * 0.72, mushSize * 0.75, mushSize * 0.75, { hideTag: true });
    drawShadow(w * 0.72 + mushSize * 0.52, h * 0.85 + mushSize * 0.92, mushSize * 0.36, 4.5);
    this.spriteSystem.drawAnimated(ctx, 'menu_props', 'mushroom', t, w * 0.72, h * 0.85, mushSize * 1.05, mushSize * 1.05, { hideTag: true });

    // 4. Live Animated In-Game Character & Object Sprites on Both Sides of the River
    const leftBaseY = h * 0.79;
    const shrineSize = Math.min(92, Math.max(60, w * 0.078));
    drawShadow(w * 0.075 + shrineSize * 0.5, leftBaseY + shrineSize * 0.15, shrineSize * 0.34, 7);
    this.spriteSystem.drawAnimated(ctx, 'ui_code_shrine', 'activated', t, w * 0.075, leftBaseY - shrineSize * 0.8, shrineSize, shrineSize, { hideTag: true });

    const heroSize = Math.min(104, Math.max(68, w * 0.088));
    drawShadow(w * 0.235 + heroSize * 0.47, leftBaseY - 4, heroSize * 0.26, 6);
    this.spriteSystem.drawAnimated(ctx, 'guide_lira', 'idle', t, w * 0.235, leftBaseY - heroSize * 0.94, heroSize * 0.94, heroSize * 0.94, { hideTag: true });
    drawShadow(w * 0.17 + heroSize * 0.5, leftBaseY + heroSize * 0.14, heroSize * 0.27, 6);
    this.spriteSystem.drawAnimated(ctx, 'player', 'idle_right', t, w * 0.17, leftBaseY - heroSize * 0.8, heroSize, heroSize, { facing: 'right', hideTag: true });

    const foeSize = Math.min(76, Math.max(48, w * 0.062));
    const foeY = h * 0.625;
    drawShadow(w * 0.59 + foeSize * 0.5, foeY + foeSize * 0.50, foeSize * 0.30, 5);
    this.spriteSystem.drawAnimated(ctx, 'enemy_missing_tag', 'idle', t, w * 0.59, foeY - foeSize * 0.45, foeSize, foeSize, { hideTag: true });
    drawShadow(w * 0.66 + foeSize * 0.5, foeY + foeSize * 0.60, foeSize * 0.30, 5);
    this.spriteSystem.drawAnimated(ctx, 'enemy_variable_thief', 'idle', t + 0.4, w * 0.66, foeY - foeSize * 0.34, foeSize, foeSize, { hideTag: true });
  }
}

// Launch game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  const game = new ForgottenForestGame();
  game.boot();
});
