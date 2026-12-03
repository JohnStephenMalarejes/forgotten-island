// ============================================================================
// Progression System — XP, Levels, Accuracy, Chapter Unlocks & Memory Cores
// ============================================================================

import { GAME_CONFIG } from '../config/game-config.js';

export class ProgressionSystem {
  constructor() {
    this.state = {
      username: 'Code Seeker',
      currentChapter: 0,
      currentLevel: 1,
      playerHp: GAME_CONFIG.PLAYER.BASE_HP,
      totalExperience: 0,
      totalScore: 0,
      unlockedChapters: [0, 1], // Prologue + Chapter 1 accessible
      completedChapters: {}, // { [chapterNumber]: { bestScore, accuracy, completedAt } }
      collectedItems: [], // [{ itemName, itemType, chapterNumber }]
      chapterSessionStats: {
        score: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
      },
    };
  }

  hydrate(saved) {
    if (!saved) return;
    this.state = {
      ...this.state,
      ...saved,
      unlockedChapters: Array.from(new Set([0, 1, ...(saved.unlockedChapters || [])])),
      completedChapters: saved.completedChapters || {},
      collectedItems: saved.collectedItems || [],
      chapterSessionStats: {
        score: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
      },
    };
  }

  resetChapterSession() {
    this.state.chapterSessionStats = {
      score: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
    };
  }

  recordBattleOutcome(enemy, battleStats) {
    const xpEarned =
      battleStats.correctAnswers * GAME_CONFIG.BATTLE.XP_PER_CORRECT +
      (enemy.xpReward || 40);
    const totalScoreGain = battleStats.score + (enemy.scoreReward || 60);

    this.state.totalExperience += xpEarned;
    this.state.totalScore += totalScoreGain;
    this.state.currentLevel = Math.max(
      1,
      Math.floor(this.state.totalExperience / GAME_CONFIG.BATTLE.XP_PER_LEVEL) + 1
    );

    this.state.chapterSessionStats.score += totalScoreGain;
    this.state.chapterSessionStats.correctAnswers += battleStats.correctAnswers;
    this.state.chapterSessionStats.incorrectAnswers += battleStats.incorrectAnswers;

    return { xpEarned, totalScoreGain, level: this.state.currentLevel };
  }

  addCollectedItem(itemName, itemType, chapterNumber) {
    const exists = this.state.collectedItems.some(
      (i) => i.itemName === itemName && i.chapterNumber === chapterNumber
    );
    if (!exists) {
      this.state.collectedItems.push({ itemName, itemType, chapterNumber });
      return true;
    }
    return false;
  }

  getMemoryCoreCount() {
    return this.state.collectedItems.filter((i) => i.itemType === 'memory_core').length;
  }

  completeChapter(chapterNumber, rewardItem) {
    const { score, correctAnswers, incorrectAnswers } = this.state.chapterSessionStats;
    const total = correctAnswers + incorrectAnswers;
    const accuracy = total > 0 ? Math.round((correctAnswers / total) * 100) : 100;

    const prev = this.state.completedChapters[chapterNumber] || { bestScore: 0, accuracy: 0 };
    this.state.completedChapters[chapterNumber] = {
      bestScore: Math.max(prev.bestScore, score),
      accuracy: Math.max(prev.accuracy, accuracy),
      completedAt: new Date().toISOString(),
    };

    if (rewardItem) {
      this.addCollectedItem(rewardItem, 'memory_core', chapterNumber);
    }

    const nextChapter = chapterNumber + 1;
    if (!this.state.unlockedChapters.includes(nextChapter) && nextChapter <= 7) {
      this.state.unlockedChapters.push(nextChapter);
    }

    this.state.currentChapter = Math.max(
      this.state.currentChapter,
      nextChapter <= 2 ? nextChapter : chapterNumber
    );

    return {
      score,
      correctAnswers,
      incorrectAnswers,
      accuracy,
      rewardItem,
      unlockedChapter: nextChapter <= 7 ? nextChapter : null,
    };
  }

  isChapterUnlocked(chapterNumber) {
    return this.state.unlockedChapters.includes(chapterNumber);
  }

  isChapterCompleted(chapterNumber) {
    return Boolean(this.state.completedChapters[chapterNumber]);
  }
}
