// ============================================================================
// In-Game HUD, Dialogue Modal, Code Codex, Chapter Complete & Game Over UI
// ============================================================================

import { renderCodeBlockHtml, renderCodeIntoElement } from './code-formatter.js';
import { soundManager } from '../audio/SoundManager.js';
import { musicManager } from '../audio/MusicManager.js';

export class HudUI {
  constructor(callbacks, spriteSystem = null) {
    this.cb = callbacks;
    this.spriteSystem = spriteSystem;

    this.hudEl = document.getElementById('game-hud');
    this.elName = document.getElementById('hud-player-name');
    this.elLevel = document.getElementById('hud-player-level');
    this.elHpFill = document.getElementById('hud-hp-fill');
    this.elHpText = document.getElementById('hud-hp-text');
    this.elChapter = document.getElementById('hud-chapter-title');
    this.elObjective = document.getElementById('hud-objective');
    this.elCores = document.getElementById('hud-core-count');
    this.elScore = document.getElementById('hud-score');
    this.elInteractPrompt = document.getElementById('interact-prompt');

    // Dialogue elements
    this.dialogueBox = document.getElementById('dialogue-box');
    this.elPortraitFrame = document.getElementById('dialogue-portrait-frame');
    this.elPortraitCanvas = document.getElementById('dialogue-portrait-canvas');
    this.portraitCtx = this.elPortraitCanvas?.getContext('2d') || null;
    this.elSpeaker = document.getElementById('dialogue-speaker');
    this.elTag = document.getElementById('dialogue-tag');
    this.elText = document.getElementById('dialogue-text');
    this.elCode = document.getElementById('dialogue-code');
    this.elPage = document.getElementById('dialogue-page');
    this.btnDialogueNext = document.getElementById('btn-dialogue-next');

    // Codex elements
    this.codexScreen = document.getElementById('codex-screen');
    this.codexList = document.getElementById('codex-list');

    // Completion & Game Over screens
    this.completeScreen = document.getElementById('chapter-complete-screen');
    this.gameOverScreen = document.getElementById('game-over-screen');

    this.dialogueQueue = [];
    this.dialogueIndex = 0;
    this.onDialogueDone = null;
    this.dialogueDefaultPortrait = null;
    this.activePortraitKey = null;
    this._lastPortraitTime = 0;

    // Typewriter state
    this.fullDialogueText = '';
    this.typedChars = 0;
    this.isTypingDialogue = false;
    this.typewriterTimer = null;
    this.activeVoiceProfile = 'system';

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('btn-pause')?.addEventListener('click', () => this.cb.onPause());
    document.getElementById('btn-codex')?.addEventListener('click', () => this.cb.onOpenCodex());
    document.getElementById('btn-close-codex')?.addEventListener('click', () => this.closeCodex());

    this.btnDialogueNext?.addEventListener('click', () => this.advanceDialogue());

    document.getElementById('btn-next-chapter')?.addEventListener('click', () => {
      this.hideChapterComplete();
      this.cb.onNextChapter();
    });
    document.getElementById('btn-complete-menu')?.addEventListener('click', () => {
      this.hideChapterComplete();
      this.cb.onReturnToMenu();
    });

    document.getElementById('btn-retry-chapter')?.addEventListener('click', () => {
      this.hideGameOver();
      this.cb.onRetry();
    });
    document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
      this.hideGameOver();
      this.cb.onReturnToMenu();
    });
  }

  show() {
    this.hudEl?.classList.remove('hidden');
  }

  hide() {
    this._stopTypewriter();
    this.hudEl?.classList.add('hidden');
    this.elInteractPrompt?.classList.add('hidden');
    this.dialogueBox?.classList.add('hidden');
    this.elPortraitFrame?.classList.add('hidden');
    this.activePortraitKey = null;
    this.dialogueDefaultPortrait = null;
  }

  update({ player, progression, chapterDef, objectiveText, nearbyObject }) {
    if (this.elName) this.elName.textContent = player.name.toUpperCase();
    if (this.elLevel) this.elLevel.textContent = `LV ${progression.state.currentLevel}`;

    const pct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    if (this.elHpFill) {
      this.elHpFill.style.width = `${pct}%`;
      this.elHpFill.classList.toggle('hp-low', pct <= 30);
    }
    if (this.elHpText) this.elHpText.textContent = `${player.hp}/${player.maxHp}`;

    if (this.elChapter && chapterDef) {
      this.elChapter.textContent = `${chapterDef.shortName}: ${chapterDef.region.toUpperCase()}`;
    }
    if (this.elObjective) {
      this.elObjective.textContent = `OBJ: ${objectiveText}`;
    }
    if (this.elCores) this.elCores.textContent = progression.getMemoryCoreCount();
    if (this.elScore) this.elScore.textContent = progression.state.totalScore;

    if (this.elInteractPrompt) {
      if (nearbyObject) {
        this.elInteractPrompt.textContent = `PRESS [E] OR [SPACE] — ${nearbyObject.name.toUpperCase()}`;
        this.elInteractPrompt.classList.remove('hidden');
      } else {
        this.elInteractPrompt.classList.add('hidden');
      }
    }
  }

  // Dialogue & Lesson Modal
  openDialogue(pages, onDone, options = {}) {
    if (!pages || pages.length === 0) {
      onDone?.();
      return;
    }
    this.dialogueQueue = pages;
    this.dialogueIndex = 0;
    this.onDialogueDone = onDone;
    this.dialogueDefaultPortrait = options.defaultPortrait || null;
    this.activePortraitKey = null;
    soundManager.play('ui_menu_open');
    this.dialogueBox?.classList.remove('hidden');
    this._renderCurrentDialogue();
  }

  _renderCurrentDialogue() {
    const page = this.dialogueQueue[this.dialogueIndex];
    if (!page) return;

    this._stopTypewriter();

    this.elSpeaker.textContent = page.speaker || 'SYSTEM';
    this.elTag.textContent = page.tag || 'STORY';

    renderCodeIntoElement(this.elCode, page.code);

    const portraitKey =
      page.portrait !== undefined ? page.portrait : this.dialogueDefaultPortrait;

    if (portraitKey && this.elPortraitFrame) {
      const changed = portraitKey !== this.activePortraitKey;
      this.activePortraitKey = portraitKey;

      const meta = this.spriteSystem?.getPortraitMeta(portraitKey);
      if (meta) {
        this.elPortraitFrame.style.setProperty('--portrait-accent', meta.accent);
        this.elPortraitFrame.style.background = meta.bg;
      }

      if (changed) {
        this.elPortraitFrame.classList.remove('hidden');
        this.elPortraitFrame.style.animation = 'none';
        void this.elPortraitFrame.offsetWidth;
        this.elPortraitFrame.style.animation = '';
      } else {
        this.elPortraitFrame.classList.remove('hidden');
      }

      this.renderDialoguePortrait(this._lastPortraitTime);
    } else {
      this.activePortraitKey = null;
      this.elPortraitFrame?.classList.add('hidden');
    }

    this.elPage.textContent = `${this.dialogueIndex + 1} / ${this.dialogueQueue.length}`;

    // Determine character voice blip profile
    const speakerUpper = String(page.speaker || '').toUpperCase();
    const tagUpper = String(page.tag || '').toUpperCase();
    if (portraitKey === 'guide_lira' || speakerUpper.includes('LIRA')) {
      this.activeVoiceProfile = 'guide';
    } else if (String(portraitKey || '').startsWith('boss_') || tagUpper.includes('BOSS')) {
      this.activeVoiceProfile = 'boss';
    } else {
      this.activeVoiceProfile = 'system';
    }

    this._startTypewriter(page.text || '');
  }

  _startTypewriter(text) {
    this.fullDialogueText = String(text);
    this.typedChars = 0;

    if (!this.fullDialogueText) {
      this.elText.textContent = '';
      this._finishTyping();
      return;
    }

    this.isTypingDialogue = true;
    this.elText.textContent = '';
    this.elText.classList.add('is-typing');
    this.elPortraitFrame?.classList.add('is-speaking');
    this.btnDialogueNext.textContent = 'SKIP [SPACE]';

    this.typewriterTimer = window.setInterval(() => {
      this.typedChars += 1;
      this.elText.textContent = this.fullDialogueText.slice(0, this.typedChars);

      const ch = this.fullDialogueText[this.typedChars - 1];
      if (ch && !/\s/.test(ch)) {
        musicManager.playSpeechBlip(
          this.activeVoiceProfile,
          soundManager.getVolume(),
          soundManager.isMuted()
        );
      }

      if (this.typedChars >= this.fullDialogueText.length) {
        this._finishTyping();
      }
    }, 24);
  }

  _finishTyping() {
    this._stopTypewriter();
    this.isTypingDialogue = false;
    this.elText.textContent = this.fullDialogueText;
    this.elText.classList.remove('is-typing');
    this.elPortraitFrame?.classList.remove('is-speaking');
    this.btnDialogueNext.textContent =
      this.dialogueIndex === this.dialogueQueue.length - 1 ? 'CLOSE [SPACE]' : 'NEXT [SPACE]';
  }

  _stopTypewriter() {
    if (this.typewriterTimer) {
      clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    this.elText?.classList.remove('is-typing');
    this.elPortraitFrame?.classList.remove('is-speaking');
  }

  renderDialoguePortrait(elapsedTime = 0) {
    this._lastPortraitTime = elapsedTime;
    if (
      !this.activePortraitKey ||
      !this.spriteSystem ||
      !this.portraitCtx ||
      !this.elPortraitCanvas ||
      this.dialogueBox?.classList.contains('hidden')
    ) {
      return;
    }

    this.spriteSystem.drawPortrait(
      this.portraitCtx,
      this.activePortraitKey,
      elapsedTime,
      this.elPortraitCanvas.width,
      this.elPortraitCanvas.height
    );
  }

  advanceDialogue() {
    if (this.dialogueBox?.classList.contains('hidden')) return;

    // First Space/Click while typing reveals the full line instantly
    if (this.isTypingDialogue) {
      this._finishTyping();
      return;
    }

    this.dialogueIndex += 1;
    if (this.dialogueIndex >= this.dialogueQueue.length) {
      this._stopTypewriter();
      soundManager.play('ui_menu_close');
      this.dialogueBox.classList.add('hidden');
      this.elPortraitFrame?.classList.add('hidden');
      this.activePortraitKey = null;
      this.dialogueDefaultPortrait = null;
      const done = this.onDialogueDone;
      this.onDialogueDone = null;
      done?.();
      return;
    }
    this._renderCurrentDialogue();
  }

  // Code Codex
  openCodex(lessons, discoveredIds) {
    if (!this.codexList) return;
    this.codexList.innerHTML = '';

    for (const lesson of lessons || []) {
      const unlocked = discoveredIds.has(lesson.id);
      const card = document.createElement('div');
      card.className = `codex-entry ${unlocked ? 'discovered' : ''}`;
      if (unlocked) {
        const pagesHtml = lesson.pages
          .map(
            (p) =>
              `<p>${this._escape(p.text)}</p>${
                p.code ? `<pre class="code-block">${renderCodeBlockHtml(p.code)}</pre>` : ''
              }`
          )
          .join('');
        card.innerHTML = `<div class="codex-entry-title">${this._escape(lesson.title)}</div>${pagesHtml}`;
      } else {
        card.innerHTML = `<div class="codex-entry-title">[UNDISCOVERED SHRINE]</div><p class="setting-desc">Find and activate Code Shrines across the map to record this programming lesson.</p>`;
      }
      card.addEventListener('click', () => {
        if (unlocked) soundManager.play('ui_item_select');
      });
      this.codexList.appendChild(card);
    }

    soundManager.play('ui_inventory_open');
    this.codexScreen?.classList.add('active');
  }

  closeCodex() {
    soundManager.play('ui_menu_close');
    this.codexScreen?.classList.remove('active');
  }

  showChapterComplete({ chapterDef, summary, nextChapterDef }) {
    document.getElementById('complete-title').textContent = `${chapterDef.shortName} COMPLETED!`;
    document.getElementById('complete-subtitle').textContent =
      `${chapterDef.region} has been restored using ${chapterDef.programmingLanguage}.`;
    document.getElementById('complete-reward-name').textContent =
      summary.rewardItem || chapterDef.rewardItem || 'Memory Core';
    document.getElementById('complete-score').textContent = summary.score;
    document.getElementById('complete-correct').textContent = summary.correctAnswers;
    document.getElementById('complete-incorrect').textContent = summary.incorrectAnswers;
    document.getElementById('complete-accuracy').textContent = `${summary.accuracy}%`;

    const nextBtn = document.getElementById('btn-next-chapter');
    if (nextChapterDef && nextChapterDef.isPlayable) {
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = `PLAY ${nextChapterDef.shortName}`;
      nextBtn.disabled = false;
    } else if (nextChapterDef) {
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = `${nextChapterDef.shortName} (COMING SOON)`;
      nextBtn.disabled = true;
    } else {
      nextBtn.classList.add('hidden');
    }

    this.completeScreen?.classList.add('active');
  }

  hideChapterComplete() {
    this.completeScreen?.classList.remove('active');
  }

  showGameOver() {
    this.gameOverScreen?.classList.add('active');
  }

  hideGameOver() {
    this.gameOverScreen?.classList.remove('active');
  }

  _escape(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
