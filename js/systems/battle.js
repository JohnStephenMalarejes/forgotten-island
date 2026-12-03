// ============================================================================
// Battle System — Turn-Based Programming Combat, Boss Mechanics & Telemetry
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';

export class BattleSystem {
  constructor({ quizSystem, audio, battleUI, onBattleEnd }) {
    this.quizSystem = quizSystem;
    this.audio = audio;
    this.battleUI = battleUI;
    this.onBattleEnd = onBattleEnd;

    this.active = false;
    this.chapterNumber = 1;
    this.player = null;
    this.enemy = null;
    this.currentQuestion = null;
    this.selectedChoice = null;
    this.turnResolved = false;

    this.stats = {
      questionsAnswered: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      score: 0,
      streak: 0,
    };

    this.timerEnabled = false;
    this.timerRemaining = GAME_CONFIG.BATTLE.TIMER_SECONDS;
    this.timerHandle = null;
    this.autoAdvanceHandle = null;
    this.sfxTimers = [];
  }

  _scheduleImpactSfx(fn, delayMs) {
    const id = window.setTimeout(() => {
      if (!this.active) return;
      fn();
    }, delayMs);
    this.sfxTimers.push(id);
  }

  setTimerEnabled(enabled) {
    this.timerEnabled = Boolean(enabled);
  }

  async startBattle(chapterNumber, player, enemy) {
    this.active = true;
    this.chapterNumber = chapterNumber;
    this.player = player;
    this.enemy = enemy;
    this.enemy.resetForBattle();

    this.stats = {
      questionsAnswered: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      score: 0,
      streak: 0,
    };

    await this.quizSystem.loadQuestionsForChapter(chapterNumber);

    this.battleUI.open({
      chapterNumber,
      player,
      enemy,
      onSelectChoice: (choice) => this._handleSelectChoice(choice),
      onSubmit: () => this._handleSubmit(),
      onContinue: () => this._handleContinue(),
      onRetreat: () => this._handleRetreat(),
    });

    this._nextTurn();
  }

  _nextTurn() {
    this.selectedChoice = null;
    this.turnResolved = false;

    // Escalate difficulty gently as enemy HP drops
    let pool = [...this.enemy.difficultyPool];
    if (this.enemy.enemyType === 'boss' && this.enemy.hp <= this.enemy.maxHp * 0.7) {
      pool = ['boss', 'hard'];
    } else if (this.enemy.enemyType === 'mini_boss' && this.enemy.isChargingSpecial) {
      pool = ['hard', 'boss'];
    }

    this.currentQuestion = this.quizSystem.getNextQuestion(this.chapterNumber, pool);
    this.battleUI.renderQuestion(this.currentQuestion, this.enemy, this.stats);
    this.audio?.play('quiz_panel_open');

    this._startTurnTimer();
  }

  _startTurnTimer() {
    this._clearTimer();
    if (!this.timerEnabled) {
      this.battleUI.updateTimer(null);
      return;
    }

    this.timerRemaining = GAME_CONFIG.BATTLE.TIMER_SECONDS;
    this.battleUI.updateTimer(this.timerRemaining);

    this.timerHandle = window.setInterval(() => {
      if (!this.active || this.turnResolved) {
        this._clearTimer();
        return;
      }
      this.timerRemaining -= 1;
      this.battleUI.updateTimer(this.timerRemaining);
      if (this.timerRemaining <= 0) {
        this._clearTimer();
        this._handleTimeout();
      }
    }, 1000);
  }

  _clearTimer() {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
    if (this.autoAdvanceHandle) {
      clearTimeout(this.autoAdvanceHandle);
      this.autoAdvanceHandle = null;
    }
    for (const id of this.sfxTimers) {
      clearTimeout(id);
    }
    this.sfxTimers = [];
  }

  _handleSelectChoice(choice) {
    if (this.turnResolved) return;
    this.selectedChoice = choice;
    this.audio?.play('quiz_answer_select');
    this.battleUI.setSelectedChoice(choice);
  }

  async _handleTimeout() {
    if (this.turnResolved) return;
    this.turnResolved = true;
    this.stats.questionsAnswered += 1;
    this.stats.incorrectAnswers += 1;
    this.stats.streak = 0;

    let enemyDmg = this.enemy.damage;
    const bossEvent = typeof this.enemy.onTurnResolved === 'function'
      ? this.enemy.onTurnResolved(false)
      : null;

    if (bossEvent?.extraEnemyDamage) {
      enemyDmg += bossEvent.extraEnemyDamage;
    }

    const playerDied = this.player.takeDamage(enemyDmg);
    const isBoss = this.enemy.enemyType === 'boss' || this.enemy.enemyType === 'mini_boss';

    this.audio?.play('quiz_wrong');
    this._scheduleImpactSfx(() => {
      this.audio?.play(isBoss ? 'boss_attack' : 'enemy_attack');
      this.audio?.play('quiz_enemy_attack');
    }, 180);
    this._scheduleImpactSfx(() => {
      this.audio?.play(playerDied ? 'player_death' : 'player_damage');
    }, 410);

    this.battleUI.showTurnOutcome({
      isCorrect: false,
      title: `TIME EXPIRED! ${this.enemy.name} strikes for ${enemyDmg} DMG!`,
      explanation: 'Answer before the timer reaches zero to defend yourself and attack.',
      correctAnswer: null,
      player: this.player,
      enemy: this.enemy,
      stats: this.stats,
      floatingText: `-${enemyDmg} HP`,
      bossEvent,
    });
  }

  async _handleSubmit() {
    if (!this.selectedChoice || this.turnResolved) return;
    this._clearTimer();
    this.turnResolved = true;
    this.battleUI.setSubmitting(true);

    try {
      const result = await this.quizSystem.validateAnswer(
        this.currentQuestion,
        this.selectedChoice,
        this.enemy.enemyType
      );

      this.stats.questionsAnswered += 1;

      if (result.isCorrect) {
        this.stats.correctAnswers += 1;
        this.stats.streak += 1;

        let totalDamage = result.damageDealt;
        // Small streak bonus (+5 at streak >= 3)
        const streakBonus = this.stats.streak >= 3 ? 5 : 0;
        totalDamage += streakBonus;

        this.enemy.hp = Math.max(0, this.enemy.hp - totalDamage);

        const bossEvent = typeof this.enemy.onTurnResolved === 'function'
          ? this.enemy.onTurnResolved(true)
          : null;

        if (bossEvent?.bonusDamage) {
          totalDamage += bossEvent.bonusDamage;
          this.enemy.hp = Math.max(0, this.enemy.hp - bossEvent.bonusDamage);
        }

        const earnedScore = (result.pointsEarned || 20) + streakBonus * 2;
        this.stats.score += earnedScore;
        const isBoss = this.enemy.enemyType === 'boss' || this.enemy.enemyType === 'mini_boss';

        this.audio?.play('quiz_correct');
        this._scheduleImpactSfx(() => {
          this.audio?.play('quiz_player_attack');
          this.audio?.play('player_sword_attack');
        }, 160);
        this._scheduleImpactSfx(() => {
          this.audio?.play(isBoss ? 'boss_damage' : 'enemy_damage');
          if (this.enemy.hp <= 0) {
            this.audio?.play(isBoss ? 'boss_defeated' : 'enemy_death');
          }
        }, 410);

        this.battleUI.showTurnOutcome({
          isCorrect: true,
          title: `CRITICAL CODE EXECUTION! Dealt ${totalDamage} DMG to ${this.enemy.name}!`,
          explanation: result.explanation,
          correctAnswer: result.correctAnswer,
          player: this.player,
          enemy: this.enemy,
          stats: this.stats,
          floatingText: `-${totalDamage} HP`,
          bossEvent,
        });

        // Automatically proceed to the next question (or victory) after full attack animation plays
        const delayMs = this.enemy.hp <= 0 ? 1550 : 1450;
        this.autoAdvanceHandle = window.setTimeout(() => {
          this.autoAdvanceHandle = null;
          if (this.active && this.turnResolved) {
            this._handleContinue();
          }
        }, delayMs);
      } else {
        this.stats.incorrectAnswers += 1;
        this.stats.streak = 0;

        let enemyDmg = this.enemy.damage;
        const bossEvent = typeof this.enemy.onTurnResolved === 'function'
          ? this.enemy.onTurnResolved(false)
          : null;

        if (bossEvent?.extraEnemyDamage) {
          enemyDmg += bossEvent.extraEnemyDamage;
        }

        const playerDied = this.player.takeDamage(enemyDmg);
        const isBoss = this.enemy.enemyType === 'boss' || this.enemy.enemyType === 'mini_boss';

        this.audio?.play('quiz_wrong');
        this._scheduleImpactSfx(() => {
          this.audio?.play(isBoss ? 'boss_attack' : 'enemy_attack');
          this.audio?.play('quiz_enemy_attack');
        }, 180);
        this._scheduleImpactSfx(() => {
          this.audio?.play(playerDied ? 'player_death' : 'player_damage');
        }, 410);

        this.battleUI.showTurnOutcome({
          isCorrect: false,
          title: `SYNTAX BREACH! ${this.enemy.name} counter-attacks for ${enemyDmg} DMG!`,
          explanation: result.explanation,
          correctAnswer: result.correctAnswer,
          player: this.player,
          enemy: this.enemy,
          stats: this.stats,
          floatingText: `-${enemyDmg} HP`,
          bossEvent,
        });
      }
    } catch (err) {
      this.turnResolved = false;
      this.battleUI.setSubmitting(false);
      this.battleUI.showError(err.message);
    }
  }

  _handleContinue() {
    if (!this.active) return;
    this._clearTimer();

    // Victory check
    if (this.enemy.hp <= 0) {
      this._finishBattle('victory');
      return;
    }

    // Defeat check
    if (this.player.hp <= 0) {
      this._finishBattle('defeat');
      return;
    }

    this._nextTurn();
  }

  _handleRetreat() {
    if (!this.active) return;
    if (this.enemy.enemyType === 'boss') {
      // Allow retreating from boss so the player can review Code Shrines!
      this._finishBattle('retreat');
      return;
    }
    this._finishBattle('retreat');
  }

  _finishBattle(outcome) {
    this._clearTimer();
    this.active = false;

    if (outcome === 'victory') {
      this.enemy.defeated = true;
      this.audio?.play('quiz_complete');
    } else if (outcome === 'defeat') {
      this.audio?.play('ui_game_over');
    } else {
      this.enemy.setRetreatCooldown(3.5);
    }

    this.battleUI.close();

    this.onBattleEnd({
      outcome,
      enemy: this.enemy,
      stats: { ...this.stats },
    });
  }
}
