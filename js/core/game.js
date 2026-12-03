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
import { QuizSystem } from '../systems/quiz.js';
import { BattleSystem } from '../systems/battle.js';
import { ProgressionSystem } from '../systems/progression.js';
import { SaveSystem } from '../systems/save-system.js';
import { ChapterManager } from '../chapters/chapter-manager.js';
import { MainMenuUI } from '../ui/main-menu.js';
import { HudUI } from '../ui/hud.js';
import { BattleUI } from '../ui/battle-ui.js';
import { ChapterSelectUI } from '../ui/chapter-select.js';
import { Notifications } from '../ui/notifications.js';

const STATES = GAME_CONFIG.STATES;

class ForgottenForestGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.input = new InputManager();
    this.audio = soundManager;
    this.spriteSystem = new SpriteAnimationSystem();
    this.notifications = new Notifications();

    this.camera = new Camera(window.innerWidth, window.innerHeight, GAME_CONFIG.RENDER_SCALE);
    this.player = new Player();
    this.chapterManager = new ChapterManager();
    this.progression = new ProgressionSystem();
    this.saveSystem = new SaveSystem();
    this.quizSystem = new QuizSystem();

    this.battleUI = new BattleUI(this.spriteSystem);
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
    this.engine.start();
  }

  _bindGlobalUiSfx() {
    // Delegated button hover & click sound effects across all UI screens
    document.addEventListener('pointerover', (e) => {
      const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .link-btn, .choice-btn:not(:disabled)');
      if (btn && !btn.contains(e.relatedTarget)) {
        this.audio.play('ui_hover');
      }
    });

    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('.pixel-btn:not(:disabled), .link-btn');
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
    const target = Math.min(1, Math.max(0, this.progression.state.currentChapter ?? 0));
    this.startChapter(target);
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
    this.hudUI.hideChapterComplete();
    this.hudUI.hideGameOver();
    this.hudUI.show();

    this._syncHud();

    // Show chapter story intro dialogue
    if (loaded.definition.introDialogue?.length) {
      this.engine.setState(STATES.DIALOGUE);
      this.hudUI.openDialogue(loaded.definition.introDialogue, () => {
        this.engine.setState(STATES.EXPLORING);
      });
    } else {
      this.engine.setState(STATES.EXPLORING);
    }
  }

  pauseGame() {
    if (this.engine.state !== STATES.EXPLORING) return;
    this.engine.setState(STATES.PAUSED);
    this.mainMenuUI.showPause();
  }

  resumeGame() {
    if (this.engine.state !== STATES.PAUSED) return;
    this.audio.play('ui_menu_close');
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
    this.battleUI.close();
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

      this.engine.setState(STATES.EXPLORING);
      this._syncHud();
      return;
    }

    if (outcome === 'defeat') {
      this.engine.setState(STATES.GAME_OVER);
      this.hudUI.showGameOver();
      return;
    }

    // Retreat
    this.audio.play('ui_menu_close');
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

    this.chapterManager.renderWorld(
      ctx,
      this.camera,
      this.player,
      this.spriteSystem,
      elapsedTime
    );

    if (state === STATES.BATTLE) {
      this.battleUI.renderStageSprites(elapsedTime);
    } else if (state === STATES.DIALOGUE) {
      this.hudUI.renderDialoguePortrait(elapsedTime);
    }
  }

  _renderMenuBackdrop(ctx, t) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#071018');
    grad.addColorStop(0.6, '#0c201d');
    grad.addColorStop(1, '#091512');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pixelated silhouettes of ancient forest pines
    ctx.fillStyle = '#0e2921';
    for (let x = -20; x < w + 40; x += 64) {
      const treeH = 140 + ((x * 13) % 70);
      ctx.fillRect(x, h - treeH, 36, treeH);
      ctx.fillRect(x + 8, h - treeH - 28, 20, 28);
    }

    // Subtle ambient drifting forest motes
    for (let i = 0; i < 30; i++) {
      const px = ((i * 97 + t * (12 + (i % 4) * 5)) % (w + 40)) - 20;
      const py = ((i * 67) % h) + Math.sin(t * 1.4 + i) * 18;
      const alpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.8 + i));
      ctx.fillStyle = i % 2 === 0 ? `rgba(52, 211, 153, ${alpha})` : `rgba(56, 189, 248, ${alpha})`;
      ctx.fillRect(Math.round(px), Math.round(py), 4, 4);
    }
  }
}

// Launch game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  const game = new ForgottenForestGame();
  game.boot();
});
