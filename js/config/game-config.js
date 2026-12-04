// ============================================================================
// Global Game Configuration & Balance Constants
// ============================================================================

export const GAME_CONFIG = {
  TILE_SIZE: 32,
  RENDER_SCALE: 1.5, // Crisp 48px on-screen tiles from 32px logical tiles
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 600,

  PLAYER: {
    BASE_HP: 100,
    SPEED: 155, // Logical pixels per second
    HITBOX_WIDTH: 20,
    HITBOX_HEIGHT: 18,
    HITBOX_OFFSET_X: 6,
    HITBOX_OFFSET_Y: 12,
    INTERACT_RADIUS: 46,
  },

  BATTLE: {
    TIMER_SECONDS: 30,
    DAMAGE_BY_DIFFICULTY: {
      easy: 20,
      medium: 30,
      hard: 50,
      boss: 55,
    },
    BOSS_DAMAGE_BY_DIFFICULTY: {
      easy: 40,
      medium: 45,
      hard: 55,
      boss: 60,
    },
    XP_PER_CORRECT: 25,
    XP_PER_LEVEL: 250,
  },

  STATES: {
    MENU: 'MENU',
    CUTSCENE: 'CUTSCENE',
    EXPLORING: 'EXPLORING',
    DIALOGUE: 'DIALOGUE',
    BATTLE: 'BATTLE',
    PAUSED: 'PAUSED',
    CHAPTER_COMPLETE: 'CHAPTER_COMPLETE',
    GAME_OVER: 'GAME_OVER',
  },

  STORAGE_KEYS: {
    LOCAL_SAVE: 'forgotten_forest_local_save_v1',
    SETTINGS: 'forgotten_forest_settings_v1',
  },
};
