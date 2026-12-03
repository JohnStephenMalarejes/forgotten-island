// ============================================================================
// Save System — Supabase Cloud Sync + Edge Functions + Local Preview Fallback
// ============================================================================

import { getSupabaseClient, invokeEdgeFunction, isSupabaseConfigured } from '../config/supabase.js';
import { GAME_CONFIG } from '../config/game-config.js';

export class SaveSystem {
  constructor() {
    this.user = null;
    this.profile = null;
    this.cloudActive = false;
  }

  /**
   * Checks current Supabase auth session and loads cloud progress if signed in.
   */
  async initialize() {
    if (isSupabaseConfigured()) {
      const supabase = await getSupabaseClient();
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session?.user) {
          this.user = sessionData.session.user;
          this.cloudActive = true;
          const cloudState = await this._loadFromSupabase(supabase, this.user.id);
          return { mode: 'supabase', user: this.user, progress: cloudState };
        }
        return { mode: 'supabase_guest', user: null, progress: this._loadLocal() };
      }
    }

    return { mode: 'local_preview', user: null, progress: this._loadLocal() };
  }

  async _loadFromSupabase(supabase, userId) {
    const [profileRes, progressRes, chaptersRes, chProgRes, itemsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('player_progress').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('chapters').select('id, chapter_number'),
      supabase.from('chapter_progress').select('*').eq('user_id', userId),
      supabase.from('collected_items').select('*').eq('user_id', userId),
    ]);

    this.profile = profileRes.data || null;
    const chapterNumById = new Map((chaptersRes.data || []).map((c) => [c.id, c.chapter_number]));

    const unlockedChapters = [0, 1];
    const completedChapters = {};
    for (const row of chProgRes.data || []) {
      const num = chapterNumById.get(row.chapter_id);
      if (num === undefined) continue;
      if (row.is_unlocked && !unlockedChapters.includes(num)) {
        unlockedChapters.push(num);
      }
      if (row.is_completed) {
        completedChapters[num] = {
          bestScore: row.best_score,
          accuracy: Number(row.accuracy),
          completedAt: row.completed_at,
        };
      }
    }

    const collectedItems = (itemsRes.data || []).map((item) => ({
      itemName: item.item_name,
      itemType: item.item_type,
      chapterNumber: chapterNumById.get(item.chapter_id) ?? 1,
    }));

    const p = progressRes.data;
    return {
      username: this.profile?.username || this.user?.email?.split('@')[0] || 'Code Seeker',
      currentChapter: p?.current_chapter ?? 0,
      currentLevel: p?.current_level ?? 1,
      playerHp: p?.player_hp ?? GAME_CONFIG.PLAYER.BASE_HP,
      totalExperience: p?.total_experience ?? 0,
      totalScore: p?.total_score ?? 0,
      unlockedChapters,
      completedChapters,
      collectedItems,
    };
  }

  _loadLocal() {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.LOCAL_SAVE);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  hasLocalOrCloudSave(progressionState) {
    return (
      progressionState.totalScore > 0 ||
      progressionState.totalExperience > 0 ||
      Object.keys(progressionState.completedChapters || {}).length > 0 ||
      Boolean(this._loadLocal())
    );
  }

  async saveCheckpoint(progressionState, currentChapter, playerHp) {
    const snapshot = {
      ...progressionState,
      currentChapter,
      playerHp,
      savedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(GAME_CONFIG.STORAGE_KEYS.LOCAL_SAVE, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }

    if (this.cloudActive && this.user) {
      const supabase = await getSupabaseClient();
      if (supabase) {
        await supabase
          .from('player_progress')
          .update({
            current_chapter: currentChapter,
            player_hp: Math.max(1, Math.floor(playerHp)),
          })
          .eq('user_id', this.user.id);
      }
    }
  }

  async recordBattle({ chapterNumber, enemyName, stats, xpEarned, playerHp }) {
    if (this.cloudActive && this.user) {
      try {
        await invokeEdgeFunction('complete-chapter', {
          action: 'record_battle',
          chapterNumber,
          enemyName,
          questionsAnswered: stats.questionsAnswered,
          correctAnswers: stats.correctAnswers,
          incorrectAnswers: stats.incorrectAnswers,
          score: stats.score,
          xpEarned,
          playerHp,
        });
      } catch (err) {
        console.warn('[SaveSystem] Edge function record_battle failed:', err);
      }
    }
  }

  async recordChapterCompletion({ chapterNumber, score, accuracy, rewardItem }) {
    if (this.cloudActive && this.user) {
      try {
        await invokeEdgeFunction('complete-chapter', {
          action: 'complete_chapter',
          chapterNumber,
          score,
          accuracy,
          rewardItem,
        });
      } catch (err) {
        console.warn('[SaveSystem] Edge function complete_chapter failed:', err);
      }
    }
  }

  async recordCollectedRelic(chapterNumber, itemName, itemType = 'relic') {
    if (this.cloudActive && this.user) {
      try {
        const supabase = await getSupabaseClient();
        const { data: ch } = await supabase
          .from('chapters')
          .select('id')
          .eq('chapter_number', chapterNumber)
          .maybeSingle();

        if (ch?.id) {
          await supabase.from('collected_items').upsert(
            {
              user_id: this.user.id,
              chapter_id: ch.id,
              item_name: itemName,
              item_type: itemType,
            },
            { onConflict: 'user_id,item_name,chapter_id' }
          );
        }
      } catch (err) {
        console.warn('[SaveSystem] Could not save relic:', err);
      }
    }
  }

  async logout() {
    if (isSupabaseConfigured()) {
      const supabase = await getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    this.user = null;
    this.profile = null;
    this.cloudActive = false;
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.SETTINGS);
      return {
        battleTimer: false,
        sfxMuted: false,
        sfxVolume: 0.8,
        bgmMuted: false,
        bgmVolume: 0.45,
        showPlaceholderTags: true,
        ...(raw ? JSON.parse(raw) : {}),
      };
    } catch {
      return {
        battleTimer: false,
        sfxMuted: false,
        sfxVolume: 0.8,
        bgmMuted: false,
        bgmVolume: 0.45,
        showPlaceholderTags: true,
      };
    }
  }

  saveSettings(settings) {
    try {
      localStorage.setItem(GAME_CONFIG.STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }
}
