// ============================================================================
// THE FORGOTTEN FOREST — Reusable Sound Effects Manager (SoundManager.js)
// ============================================================================
// Pure Vanilla JS (HTMLAudioElement pooling) SFX manager:
//   - Methods: play(soundName), stop(soundName), setVolume(volume),
//              mute(), unmute(), preloadSounds()
//   - Prevents excessive overlap via per-sound cooldowns & small audio pools
//   - Gracefully handles missing audio files (zero crashes, zero repeated 404s)
//   - Respects browser autoplay policy (waits for first user interaction)
//   - Strictly SFX only (no background music)
// ============================================================================

export const SFX_MANIFEST = {
  // 1. Player Sound Effects
  player_walk_grass: {
    path: 'assets/audio/sfx/player/walk-grass.wav',
    volume: 0.32,
    cooldownMs: 240,
    maxConcurrent: 1,
    preload: true,
  },
  player_run: {
    path: 'assets/audio/sfx/player/run.wav',
    volume: 0.38,
    cooldownMs: 180,
    maxConcurrent: 1,
    preload: false,
  },
  player_sword_attack: {
    path: 'assets/audio/sfx/player/sword-attack.wav',
    volume: 0.65,
    cooldownMs: 120,
    maxConcurrent: 2,
    preload: true,
  },
  player_damage: {
    path: 'assets/audio/sfx/player/take-damage.wav',
    volume: 0.72,
    cooldownMs: 180,
    maxConcurrent: 2,
    preload: true,
  },
  player_jump: {
    path: 'assets/audio/sfx/player/jump.wav',
    volume: 0.5,
    cooldownMs: 180,
    maxConcurrent: 1,
    preload: false,
  },
  player_death: {
    path: 'assets/audio/sfx/player/death.wav',
    volume: 0.78,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: true,
  },
  player_collect_item: {
    path: 'assets/audio/sfx/player/collect-item.wav',
    volume: 0.68,
    cooldownMs: 150,
    maxConcurrent: 2,
    preload: true,
  },
  player_open_chest: {
    path: 'assets/audio/sfx/player/open-chest.wav',
    volume: 0.68,
    cooldownMs: 250,
    maxConcurrent: 1,
    preload: false,
  },

  // 2. Enemy Sound Effects
  enemy_appear: {
    path: 'assets/audio/sfx/enemy/appear.wav',
    volume: 0.62,
    cooldownMs: 300,
    maxConcurrent: 1,
    preload: true,
  },
  enemy_attack: {
    path: 'assets/audio/sfx/enemy/attack.wav',
    volume: 0.66,
    cooldownMs: 160,
    maxConcurrent: 2,
    preload: true,
  },
  enemy_damage: {
    path: 'assets/audio/sfx/enemy/take-damage.wav',
    volume: 0.66,
    cooldownMs: 140,
    maxConcurrent: 2,
    preload: true,
  },
  enemy_death: {
    path: 'assets/audio/sfx/enemy/death.wav',
    volume: 0.72,
    cooldownMs: 300,
    maxConcurrent: 1,
    preload: true,
  },

  // 3. Boss Sound Effects
  boss_appear: {
    path: 'assets/audio/sfx/boss/appear.wav',
    volume: 0.8,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: false,
  },
  boss_attack: {
    path: 'assets/audio/sfx/boss/attack.wav',
    volume: 0.78,
    cooldownMs: 220,
    maxConcurrent: 2,
    preload: false,
  },
  boss_damage: {
    path: 'assets/audio/sfx/boss/take-damage.wav',
    volume: 0.72,
    cooldownMs: 160,
    maxConcurrent: 2,
    preload: false,
  },
  boss_defeated: {
    path: 'assets/audio/sfx/boss/defeated.wav',
    volume: 0.85,
    cooldownMs: 600,
    maxConcurrent: 1,
    preload: false,
  },

  // 4. Programming Quiz Sound Effects
  quiz_panel_open: {
    path: 'assets/audio/sfx/quiz/panel-open.wav',
    volume: 0.48,
    cooldownMs: 180,
    maxConcurrent: 1,
    preload: true,
  },
  quiz_answer_select: {
    path: 'assets/audio/sfx/quiz/answer-select.wav',
    volume: 0.45,
    cooldownMs: 80,
    maxConcurrent: 2,
    preload: true,
  },
  quiz_correct: {
    path: 'assets/audio/sfx/quiz/correct-answer.wav',
    volume: 0.7,
    cooldownMs: 180,
    maxConcurrent: 2,
    preload: true,
  },
  quiz_wrong: {
    path: 'assets/audio/sfx/quiz/wrong-answer.wav',
    volume: 0.68,
    cooldownMs: 180,
    maxConcurrent: 2,
    preload: true,
  },
  quiz_player_attack: {
    path: 'assets/audio/sfx/quiz/player-attack.wav',
    volume: 0.68,
    cooldownMs: 180,
    maxConcurrent: 2,
    preload: true,
  },
  quiz_enemy_attack: {
    path: 'assets/audio/sfx/quiz/enemy-attack.wav',
    volume: 0.68,
    cooldownMs: 180,
    maxConcurrent: 2,
    preload: true,
  },
  quiz_complete: {
    path: 'assets/audio/sfx/quiz/quiz-complete.wav',
    volume: 0.72,
    cooldownMs: 400,
    maxConcurrent: 1,
    preload: true,
  },
  quiz_concept_unlock: {
    path: 'assets/audio/sfx/quiz/concept-unlock.wav',
    volume: 0.7,
    cooldownMs: 350,
    maxConcurrent: 1,
    preload: false,
  },

  // 5. User Interface Sound Effects
  ui_click: {
    path: 'assets/audio/sfx/ui/button-click.wav',
    volume: 0.45,
    cooldownMs: 70,
    maxConcurrent: 2,
    preload: true,
  },
  ui_hover: {
    path: 'assets/audio/sfx/ui/button-hover.wav',
    volume: 0.24,
    cooldownMs: 90,
    maxConcurrent: 1,
    preload: true,
  },
  ui_menu_open: {
    path: 'assets/audio/sfx/ui/menu-open.wav',
    volume: 0.48,
    cooldownMs: 140,
    maxConcurrent: 1,
    preload: true,
  },
  ui_menu_close: {
    path: 'assets/audio/sfx/ui/menu-close.wav',
    volume: 0.45,
    cooldownMs: 140,
    maxConcurrent: 1,
    preload: true,
  },
  ui_inventory_open: {
    path: 'assets/audio/sfx/ui/inventory-open.wav',
    volume: 0.5,
    cooldownMs: 160,
    maxConcurrent: 1,
    preload: false,
  },
  ui_item_select: {
    path: 'assets/audio/sfx/ui/item-select.wav',
    volume: 0.45,
    cooldownMs: 90,
    maxConcurrent: 2,
    preload: false,
  },
  ui_quest_accept: {
    path: 'assets/audio/sfx/ui/quest-accept.wav',
    volume: 0.65,
    cooldownMs: 300,
    maxConcurrent: 1,
    preload: false,
  },
  ui_quest_complete: {
    path: 'assets/audio/sfx/ui/quest-complete.wav',
    volume: 0.72,
    cooldownMs: 350,
    maxConcurrent: 1,
    preload: false,
  },
  ui_level_up: {
    path: 'assets/audio/sfx/ui/level-up.wav',
    volume: 0.78,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: false,
  },
  ui_chapter_unlock: {
    path: 'assets/audio/sfx/ui/chapter-unlock.wav',
    volume: 0.76,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: false,
  },
  ui_chapter_complete: {
    path: 'assets/audio/sfx/ui/chapter-complete.wav',
    volume: 0.82,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: false,
  },
  ui_game_over: {
    path: 'assets/audio/sfx/ui/game-over.wav',
    volume: 0.78,
    cooldownMs: 500,
    maxConcurrent: 1,
    preload: false,
  },

  // 6. Environment & World Prop Sound Effects
  env_portal: {
    path: 'assets/audio/sfx/environment/portal.wav',
    volume: 0.68,
    cooldownMs: 300,
    maxConcurrent: 1,
    preload: false,
  },
  env_heal_spring: {
    path: 'assets/audio/sfx/environment/heal-spring.wav',
    volume: 0.65,
    cooldownMs: 300,
    maxConcurrent: 1,
    preload: false,
  },
  env_barrier_dissolve: {
    path: 'assets/audio/sfx/environment/barrier-dissolve.wav',
    volume: 0.75,
    cooldownMs: 400,
    maxConcurrent: 1,
    preload: false,
  },
};

export class SoundManager {
  constructor(manifest = SFX_MANIFEST) {
    this.manifest = { ...manifest };
    this.masterVolume = 0.8;
    this.muted = false;
    this.isUnlocked = false;

    // Reusable Audio pools: Map<soundName, HTMLAudioElement[]>
    this.pools = new Map();
    this.lastPlayedAt = new Map();
    this.missingSounds = new Set();
    this.resolvedPaths = new Map(); // Caches working .mp3 / .wav / .ogg path per sound

    this._bindUnlockGesture();
  }

  /**
   * Unlocks audio playback on the player's first gesture to obey browser
   * autoplay restrictions cleanly.
   */
  _bindUnlockGesture() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      if (this.isUnlocked) return;
      this.isUnlocked = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  _getCandidatePaths(basePath) {
    const stem = basePath.replace(/\.(mp3|wav|ogg)$/i, '');
    return [`${stem}.wav`, `${stem}.mp3`, `${stem}.ogg`];
  }

  _createAudioElement(soundName, entry) {
    if (typeof Audio === 'undefined') return null;
    const candidates = this.resolvedPaths.has(soundName)
      ? [this.resolvedPaths.get(soundName)]
      : this._getCandidatePaths(entry.path);

    let attemptIdx = 0;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = this._effectiveVolume(entry.volume);
    audio.muted = this.muted;

    audio.addEventListener(
      'canplaythrough',
      () => {
        if (!this.resolvedPaths.has(soundName)) {
          this.resolvedPaths.set(soundName, candidates[attemptIdx]);
        }
      },
      { once: true }
    );

    // Try .mp3 -> .wav -> .ogg cleanly; mark missing without crashing if none exist
    audio.addEventListener('error', () => {
      attemptIdx += 1;
      if (attemptIdx < candidates.length) {
        audio.src = candidates[attemptIdx];
        try {
          audio.load();
        } catch {
          // Ignore load errors
        }
      } else {
        this.missingSounds.add(soundName);
      }
    });

    audio.src = candidates[0];
    return audio;
  }

  _effectiveVolume(baseVolume = 0.6) {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, baseVolume * this.masterVolume));
  }

  _getPool(soundName) {
    if (!this.pools.has(soundName)) {
      this.pools.set(soundName, []);
    }
    return this.pools.get(soundName);
  }

  /**
   * Preloads commonly used sound effects (or a specific list of names)
   * without throwing if any file has not been downloaded yet.
   */
  preloadSounds(soundNames = null) {
    if (typeof Audio === 'undefined') return;
    const targets = Array.isArray(soundNames)
      ? soundNames
      : Object.keys(this.manifest).filter((name) => this.manifest[name].preload);

    for (const name of targets) {
      const entry = this.manifest[name];
      if (!entry || this.missingSounds.has(name)) continue;
      const pool = this._getPool(name);
      if (pool.length === 0) {
        const el = this._createAudioElement(name, entry);
        if (el) {
          pool.push(el);
          try {
            el.load();
          } catch {
            // Ignore preload errors
          }
        }
      }
    }
  }

  /**
   * Plays a registered sound effect by name with overlap & missing-file guards.
   */
  play(soundName, options = {}) {
    if (this.muted || !this.isUnlocked) return false;
    if (this.missingSounds.has(soundName)) return false;

    const entry = this.manifest[soundName];
    if (!entry) return false;

    // Prevent rapid overlapping spam of identical sounds
    const now = performance.now();
    const cooldown = options.cooldownMs ?? entry.cooldownMs ?? 80;
    const prev = this.lastPlayedAt.get(soundName) || 0;
    if (now - prev < cooldown) return false;

    const pool = this._getPool(soundName);
    const maxConcurrent = entry.maxConcurrent || 2;

    // Find an idle audio instance from the pool
    let audio = pool.find((el) => el.paused || el.ended);

    if (!audio) {
      if (pool.length < maxConcurrent) {
        audio = this._createAudioElement(soundName, entry);
        if (!audio) return false;
        pool.push(audio);
      } else {
        // Reuse the oldest playing instance instead of spawning infinite nodes
        audio = pool[0];
        audio.pause();
      }
    }

    if (this.missingSounds.has(soundName)) return false;

    const scale = typeof options.volumeScale === 'number' ? options.volumeScale : 1;
    audio.volume = this._effectiveVolume(entry.volume * scale);
    audio.muted = this.muted;
    audio.currentTime = 0;

    this.lastPlayedAt.set(soundName, now);

    try {
      const promise = audio.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch((err) => {
          // Silently handle missing files or autoplay blocks
          if (err?.name === 'NotSupportedError') {
            this.missingSounds.add(soundName);
          }
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Stops a specific sound effect (or all active SFX if no name is passed).
   */
  stop(soundName = null) {
    if (soundName) {
      const pool = this.pools.get(soundName);
      if (!pool) return;
      for (const audio of pool) {
        audio.pause();
        audio.currentTime = 0;
      }
      return;
    }

    for (const pool of this.pools.values()) {
      for (const audio of pool) {
        audio.pause();
        audio.currentTime = 0;
      }
    }
  }

  /**
   * Sets global SFX volume (0.0 to 1.0) and updates active pooled instances.
   */
  setVolume(volume) {
    const clamped = Math.max(0, Math.min(1, Number(volume)));
    if (Number.isNaN(clamped)) return;
    this.masterVolume = clamped;

    for (const [name, pool] of this.pools.entries()) {
      const entry = this.manifest[name];
      const vol = this._effectiveVolume(entry?.volume ?? 0.6);
      for (const audio of pool) {
        audio.volume = vol;
      }
    }
  }

  getVolume() {
    return this.masterVolume;
  }

  mute() {
    this.muted = true;
    for (const pool of this.pools.values()) {
      for (const audio of pool) {
        audio.muted = true;
      }
    }
  }

  unmute() {
    this.muted = false;
    for (const [name, pool] of this.pools.entries()) {
      const entry = this.manifest[name];
      const vol = this._effectiveVolume(entry?.volume ?? 0.6);
      for (const audio of pool) {
        audio.muted = false;
        audio.volume = vol;
      }
    }
  }

  isMuted() {
    return this.muted;
  }

  getManifest() {
    return this.manifest;
  }
}

// Shared singleton usable across all chapters, entities, battles, and UI
export const soundManager = new SoundManager();

