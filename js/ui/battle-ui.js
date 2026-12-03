// ============================================================================
// Battle UI Controller — Quiz Battles, Boss Mechanics & Animated Sprite Stage
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';
import { renderCodeIntoElement } from './code-formatter.js';
import { BattleArena } from './battle-arena.js';

const TYPE_LABELS = {
  multiple_choice: 'MULTIPLE CHOICE',
  find_error: 'FIND THE ERROR',
  complete_code: 'COMPLETE THE CODE',
  predict_output: 'PREDICT THE OUTPUT',
  true_false: 'TRUE OR FALSE',
};

export class BattleUI {
  constructor(spriteSystem) {
    this.spriteSystem = spriteSystem;

    this.overlay = document.getElementById('battle-screen');
    this.container = document.getElementById('battle-container');

    this.elPlayerName = document.getElementById('battle-player-name');
    this.elPlayerHpFill = document.getElementById('battle-player-hp-fill');
    this.elPlayerHpText = document.getElementById('battle-player-hp-text');
    this.elStreak = document.getElementById('battle-streak-badge');

    this.elEnemyName = document.getElementById('battle-enemy-name');
    this.elEnemyType = document.getElementById('battle-enemy-type');
    this.elEnemyHpFill = document.getElementById('battle-enemy-hp-fill');
    this.elEnemyHpText = document.getElementById('battle-enemy-hp-text');

    this.arenaCanvas = document.getElementById('battle-arena-canvas');
    this.arena = new BattleArena(this.arenaCanvas, spriteSystem);

    this.elTimer = document.getElementById('battle-timer-box');
    this.elBossBanner = document.getElementById('battle-boss-mechanic');
    this.elFloatingFx = document.getElementById('battle-floating-fx');
    this.elStructureBar = document.getElementById('boss-structure-bar');

    this.elQType = document.getElementById('question-type-badge');
    this.elQTopic = document.getElementById('question-topic-badge');
    this.elQDiff = document.getElementById('question-difficulty-badge');
    this.elAccuracy = document.getElementById('battle-accuracy-live');
    this.elQText = document.getElementById('question-text');
    this.elQCode = document.getElementById('question-code');
    this.elChoices = document.getElementById('answer-choices');

    this.elFeedback = document.getElementById('battle-feedback');
    this.elFeedbackTitle = document.getElementById('feedback-title');
    this.elFeedbackExp = document.getElementById('feedback-explanation');

    this.btnSubmit = document.getElementById('btn-submit-answer');
    this.btnNext = document.getElementById('btn-next-turn');
    this.btnRetreat = document.getElementById('btn-flee-battle');

    this.callbacks = null;
    this.activePlayer = null;
    this.activeEnemy = null;
    this.choiceButtons = [];

    this._bindStaticEvents();
  }

  _bindStaticEvents() {
    this.btnSubmit?.addEventListener('click', () => this.callbacks?.onSubmit());
    this.btnNext?.addEventListener('click', () => this.callbacks?.onContinue());
    this.btnRetreat?.addEventListener('click', () => this.callbacks?.onRetreat());
  }

  open({ chapterNumber = 1, player, enemy, onSelectChoice, onSubmit, onContinue, onRetreat }) {
    this.callbacks = { onSelectChoice, onSubmit, onContinue, onRetreat };
    this.activePlayer = player;
    this.activeEnemy = enemy;

    const isBoss = enemy.enemyType === 'boss' || enemy.enemyType === 'mini_boss';
    this.container?.classList.toggle('boss-mode', isBoss);

    this.elPlayerName.textContent = player.name.toUpperCase();
    this.elEnemyName.textContent = enemy.name.toUpperCase();

    const typeLabel =
      enemy.enemyType === 'boss'
        ? 'FINAL BOSS'
        : enemy.enemyType === 'mini_boss'
        ? 'MINI-BOSS'
        : enemy.enemyType === 'tutorial'
        ? 'TUTORIAL'
        : 'ENEMY';
    this.elEnemyType.textContent = typeLabel;
    this.elEnemyType.classList.toggle('boss', isBoss);

    // Show 3-Phase Boss Restoration Bar for multi-phase chapter bosses
    const phaseConfigs = {
      structural_restoration: {
        label: 'SANCTUM RESTORATION:',
        nodes: ['1. <HEADER>', '2. CSS GRID', '3. SEMANTIC CORE'],
      },
      engine_restoration: {
        label: 'KINGDOM ENGINE RESTORATION:',
        nodes: ['1. PHP ENGINE', '2. FORM PIPELINE', '3. BOOTSTRAP GRID'],
      },
    };
    const phaseCfg = phaseConfigs[enemy.bossMechanic];
    if (phaseCfg && this.elStructureBar) {
      const labelEl = this.elStructureBar.querySelector('.structure-label');
      if (labelEl) labelEl.textContent = phaseCfg.label;
      const nodeEls = this.elStructureBar.querySelectorAll('.structure-node');
      nodeEls.forEach((el, idx) => {
        if (phaseCfg.nodes[idx]) el.textContent = phaseCfg.nodes[idx];
      });
      this.elStructureBar.classList.remove('hidden');
      this._updateStructureNodes(0);
    } else {
      this.elStructureBar?.classList.add('hidden');
    }

    this.elBossBanner?.classList.add('hidden');
    this.elFloatingFx.textContent = '';

    this.arena.reset({ chapterNumber, player, enemy });

    this._updateBars(player, enemy, { streak: 0, questionsAnswered: 0, correctAnswers: 0 });
    this.overlay?.classList.remove('hidden');
  }

  close() {
    this.overlay?.classList.add('hidden');
    this.activePlayer = null;
    this.activeEnemy = null;
  }

  /**
   * Renders the panoramic animated 2D battle arena during the requestAnimationFrame loop.
   */
  renderStageSprites(elapsedTime) {
    if (!this.activePlayer || !this.activeEnemy) return;
    this.arena.render(elapsedTime);
  }

  renderQuestion(question, enemy, stats) {
    const isBoss = enemy.enemyType === 'boss' || enemy.enemyType === 'mini_boss';
    const dmgPreview = isBoss
      ? GAME_CONFIG.BATTLE.BOSS_DAMAGE_BY_DIFFICULTY[question.difficulty] ?? 50
      : GAME_CONFIG.BATTLE.DAMAGE_BY_DIFFICULTY[question.difficulty] ?? 20;

    this.elQType.textContent = TYPE_LABELS[question.question_type] || 'CHALLENGE';
    this.elQTopic.textContent = (question.topic || 'CODE').toUpperCase();
    this.elQDiff.textContent = `${(question.difficulty || 'easy').toUpperCase()} (${dmgPreview} DMG)`;

    this.elQText.textContent = question.question_text;

    renderCodeIntoElement(this.elQCode, question.code_snippet);

    // Build choices
    this.elChoices.innerHTML = '';
    this.choiceButtons = [];
    const choices = Array.isArray(question.choices) ? question.choices : [];
    this.elChoices.classList.toggle('two-col-tf', choices.length === 2);

    const keys = ['A', 'B', 'C', 'D'];
    choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.value = choiceText;

      const keySpan = document.createElement('span');
      keySpan.className = 'choice-key';
      keySpan.textContent = keys[idx] || String(idx + 1);

      const textSpan = document.createElement('span');
      textSpan.textContent = choiceText;

      btn.appendChild(keySpan);
      btn.appendChild(textSpan);
      btn.addEventListener('click', () => this.callbacks?.onSelectChoice(choiceText));

      this.elChoices.appendChild(btn);
      this.choiceButtons.push(btn);
    });

    this.elFeedback?.classList.add('hidden');
    this.btnSubmit.disabled = true;
    this.btnSubmit.textContent = 'EXECUTE CODE';
    this.btnSubmit.classList.remove('hidden');
    this.btnNext.classList.add('hidden');

    this._updateBars(this.activePlayer, enemy, stats);
  }

  setSelectedChoice(choiceValue) {
    this.choiceButtons.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.value === choiceValue);
    });
    this.btnSubmit.disabled = false;
  }

  setSubmitting(isLoading) {
    this.btnSubmit.disabled = isLoading;
    this.btnSubmit.textContent = isLoading ? 'VERIFYING...' : 'EXECUTE CODE';
  }

  updateTimer(seconds) {
    if (seconds === null || seconds === undefined) {
      this.elTimer?.classList.add('hidden');
      return;
    }
    this.elTimer?.classList.remove('hidden');
    this.elTimer.textContent = `${seconds}s`;
    this.elTimer.classList.toggle('urgent', seconds <= 8);
  }

  showTurnOutcome({
    isCorrect,
    title,
    explanation,
    correctAnswer,
    player,
    enemy,
    stats,
    floatingText,
    bossEvent,
  }) {
    // Highlight choices
    this.choiceButtons.forEach((btn) => {
      btn.disabled = true;
      if (correctAnswer && btn.dataset.value === correctAnswer) {
        btn.classList.add('correct');
      } else if (btn.classList.contains('selected') && !isCorrect) {
        btn.classList.add('wrong');
      }
    });

    // Arena combat choreography & floating damage
    this.elFloatingFx.textContent = floatingText || '';
    this.elFloatingFx.className = `floating-fx ${isCorrect ? 'dmg-enemy' : 'dmg-player'}`;

    if (isCorrect) {
      const isCrit = stats.streak >= 3 || Boolean(bossEvent?.interrupted);
      this.arena.triggerPlayerAttack({
        damageText: floatingText || '',
        isCrit,
        enemyDefeated: enemy.hp <= 0,
      });
    } else {
      this._triggerClass(this.container, 'shake');
      this.arena.triggerEnemyAttack({
        damageText: floatingText || '',
        isSpecial: Boolean(bossEvent?.specialHit),
      });
    }

    // Boss special mechanic banner & Structural Restoration nodes
    if (bossEvent?.banner) {
      this.elBossBanner.textContent = bossEvent.banner;
      this.elBossBanner.classList.remove('hidden');
    } else if (!enemy.isChargingSpecial) {
      this.elBossBanner?.classList.add('hidden');
    }

    if (bossEvent?.phaseRestored) {
      this._updateStructureNodes(bossEvent.phaseRestored);
    }

    // Explanation box
    this.elFeedback.className = `battle-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}`;
    this.elFeedbackTitle.textContent = title;
    this.elFeedbackExp.textContent = explanation || '';
    this.elFeedback.classList.remove('hidden');

    this._updateBars(player, enemy, stats);

    this.btnSubmit.classList.add('hidden');
    this.btnNext.classList.remove('hidden');
    this.btnNext.textContent =
      enemy.hp <= 0 ? 'CLAIM VICTORY' : player.hp <= 0 ? 'CONTINUE' : 'NEXT QUESTION';
  }

  showError(msg) {
    this.elFeedback.className = 'battle-feedback is-wrong';
    this.elFeedbackTitle.textContent = 'VALIDATION ERROR';
    this.elFeedbackExp.textContent = msg;
    this.elFeedback.classList.remove('hidden');
  }

  _updateBars(player, enemy, stats) {
    const pPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    this.elPlayerHpFill.style.width = `${pPct}%`;
    this.elPlayerHpFill.classList.toggle('hp-low', pPct <= 30);
    this.elPlayerHpText.textContent = `${player.hp} / ${player.maxHp} HP`;

    const ePct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
    this.elEnemyHpFill.style.width = `${ePct}%`;
    this.elEnemyHpText.textContent = `${enemy.hp} / ${enemy.maxHp} HP`;

    if (stats.streak >= 2) {
      this.elStreak.textContent = `STREAK x${stats.streak}`;
      this.elStreak.classList.remove('hidden');
    } else {
      this.elStreak.classList.add('hidden');
    }

    const acc =
      stats.questionsAnswered > 0
        ? Math.round((stats.correctAnswers / stats.questionsAnswered) * 100)
        : 100;
    this.elAccuracy.textContent = `ACC: ${acc}%`;
  }

  _updateStructureNodes(restoredCount) {
    const nodes = this.elStructureBar?.querySelectorAll('.structure-node') || [];
    nodes.forEach((node) => {
      const phase = Number(node.dataset.phase);
      node.classList.toggle('restored', phase <= restoredCount);
    });
  }

  _triggerClass(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }
}
