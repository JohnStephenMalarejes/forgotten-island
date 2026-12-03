// ============================================================================
// Quiz System — Loads Questions from Supabase (or Local Preview) & Validates
// ============================================================================
// Security model:
// - When Supabase is configured and authenticated:
//     * Loads questions from `public.questions_public` (which NEVER exposes
//       `correct_answer` to the browser).
//     * Calls the `validate-answer` Edge Function to check correctness and
//       receive authoritative damage, explanation, and points.
// - When Supabase is not configured yet (Local Preview Mode):
//     * Uses separated chapter data modules (`js/data/chapter-1-data.js`).
// ============================================================================

import { getSupabaseClient, invokeEdgeFunction, isSupabaseConfigured } from '../config/supabase.js';
import { GAME_CONFIG } from '../config/game-config.js';
import { CHAPTER_0_QUESTIONS, CHAPTER_1_QUESTIONS } from '../data/chapter-1-data.js';
import { CHAPTER_2_QUESTIONS } from '../data/chapter-2-data.js';

const LOCAL_QUESTION_BANKS = {
  0: CHAPTER_0_QUESTIONS,
  1: CHAPTER_1_QUESTIONS,
  2: CHAPTER_2_QUESTIONS,
};

export class QuizSystem {
  constructor() {
    this.chapterQuestions = new Map();
    this.usedQuestionIds = new Set();
    this.usingRemoteBank = false;
  }

  /**
   * Preloads questions for a chapter from Supabase `questions_public`,
   * falling back cleanly to the separated chapter data module if offline.
   */
  async loadQuestionsForChapter(chapterNumber) {
    if (this.chapterQuestions.has(chapterNumber)) {
      return this.chapterQuestions.get(chapterNumber);
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = await getSupabaseClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (sessionData?.session) {
          const { data: ch } = await supabase
            .from('chapters')
            .select('id')
            .eq('chapter_number', chapterNumber)
            .maybeSingle();

          if (ch?.id) {
            const { data: rows, error } = await supabase
              .from('questions_public')
              .select('id, topic, question_type, difficulty, question_text, code_snippet, choices, points')
              .eq('chapter_id', ch.id);

            if (!error && Array.isArray(rows) && rows.length > 0) {
              this.usingRemoteBank = true;
              this.chapterQuestions.set(chapterNumber, rows);
              return rows;
            }
          }
        }
      } catch (err) {
        console.warn('[QuizSystem] Falling back to local question dataset:', err);
      }
    }

    const localSet = LOCAL_QUESTION_BANKS[chapterNumber] || CHAPTER_1_QUESTIONS;
    this.usingRemoteBank = false;
    this.chapterQuestions.set(chapterNumber, localSet);
    return localSet;
  }

  /**
   * Picks the next question matching an enemy's difficulty pool without repeats.
   */
  getNextQuestion(chapterNumber, difficultyPool = ['easy']) {
    const bank = this.chapterQuestions.get(chapterNumber) || LOCAL_QUESTION_BANKS[chapterNumber] || [];
    const eligible = bank.filter((q) => difficultyPool.includes(q.difficulty));
    const pool = eligible.length > 0 ? eligible : bank;

    let unused = pool.filter((q) => !this.usedQuestionIds.has(q.id));
    if (unused.length === 0) {
      // Reset only this pool's IDs so player can keep battling
      pool.forEach((q) => this.usedQuestionIds.delete(q.id));
      unused = pool;
    }

    const chosen = unused[Math.floor(Math.random() * unused.length)];
    if (chosen) {
      this.usedQuestionIds.add(chosen.id);
    }
    return chosen;
  }

  /**
   * Validates the player's submitted answer.
   * Uses the server-side `validate-answer` Edge Function whenever live Supabase
   * remote questions are active.
   */
  async validateAnswer(question, selectedAnswer, enemyType = 'normal') {
    if (this.usingRemoteBank && isSupabaseConfigured()) {
      try {
        const result = await invokeEdgeFunction('validate-answer', {
          questionId: question.id,
          selectedAnswer,
          enemyType,
        });
        if (result && typeof result.isCorrect === 'boolean') {
          return result;
        }
      } catch (err) {
        console.warn('[QuizSystem] Edge Function validation error:', err);
        throw new Error('Could not verify answer with server. Check your Supabase Edge Functions deployment.');
      }
    }

    // Local Preview Mode validation (only used when Supabase isn't configured)
    const isCorrect = selectedAnswer.trim() === (question.correct_answer || '').trim();
    const isBoss = enemyType === 'boss' || enemyType === 'mini_boss';
    let damageDealt = 0;

    if (isCorrect) {
      damageDealt = isBoss
        ? GAME_CONFIG.BATTLE.BOSS_DAMAGE_BY_DIFFICULTY[question.difficulty] ?? 50
        : GAME_CONFIG.BATTLE.DAMAGE_BY_DIFFICULTY[question.difficulty] ?? 20;
    }

    return {
      isCorrect,
      correctAnswer: question.correct_answer,
      explanation: question.explanation,
      damageDealt,
      pointsEarned: isCorrect ? question.points || 20 : 0,
    };
  }
}
