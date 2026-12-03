// ============================================================================
// Chapter Selection UI — Playable Chapters + Locked Map Previews
// ============================================================================

import { soundManager } from '../audio/SoundManager.js';

export class ChapterSelectUI {
  constructor({ onSelectChapter, onClose }) {
    this.onSelectChapter = onSelectChapter;
    this.onClose = onClose;

    this.screen = document.getElementById('chapter-select-screen');
    this.grid = document.getElementById('chapter-grid');

    document.getElementById('btn-close-chapters')?.addEventListener('click', () => {
      soundManager.play('ui_menu_close');
      this.close();
      this.onClose?.();
    });
  }

  open(chapters, progression) {
    if (!this.grid) return;
    this.grid.innerHTML = '';

    for (const ch of chapters) {
      const unlocked = progression.isChapterUnlocked(ch.chapterNumber);
      const completed = progression.isChapterCompleted(ch.chapterNumber);
      const stats = progression.state.completedChapters[ch.chapterNumber];
      const canLaunch = ch.isPlayable && unlocked;

      const card = document.createElement('article');
      card.className = `chapter-card ${canLaunch ? 'playable' : 'locked'} ${completed ? 'completed' : ''}`;

      const statusLabel = completed
        ? 'COMPLETED'
        : canLaunch
        ? 'PLAYABLE'
        : unlocked
        ? 'PHASE 3 PREVIEW'
        : 'LOCKED';
      const statusClass = completed ? 'completed' : canLaunch ? 'unlocked' : 'locked';

      card.innerHTML = `
        <div class="chapter-preview-banner" style="background: ${ch.previewTheme.bg}">
          <span class="chapter-num-tag">${ch.shortName}</span>
          <span class="chapter-status-tag ${statusClass}">${statusLabel}</span>
        </div>
        <h3 class="chapter-card-title">${ch.title}</h3>
        <div class="chapter-card-tech">${ch.region} &bull; ${ch.programmingLanguage}</div>
        <p class="chapter-card-desc">${ch.description}</p>
        <div class="chapter-card-meta">
          <span>Reward: ${ch.rewardItem}</span>
          <span>${stats ? `Best: ${stats.bestScore} (${stats.accuracy}%)` : ''}</span>
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = `pixel-btn pixel-btn-sm ${canLaunch ? 'pixel-btn-primary' : ''}`;
      actionBtn.disabled = !canLaunch;
      actionBtn.textContent = canLaunch
        ? completed
          ? 'REPLAY CHAPTER'
          : 'ENTER REGION'
        : unlocked
        ? 'COMING IN NEXT PHASE'
        : 'LOCKED REGION';

      if (canLaunch) {
        actionBtn.addEventListener('click', () => {
          soundManager.play('ui_item_select');
          this.close();
          this.onSelectChapter(ch.chapterNumber);
        });
      }

      card.appendChild(actionBtn);
      this.grid.appendChild(card);
    }

    soundManager.play('ui_menu_open');
    this.screen?.classList.add('active');
  }

  close() {
    this.screen?.classList.remove('active');
  }
}
