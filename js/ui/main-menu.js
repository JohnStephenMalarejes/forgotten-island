// ============================================================================
// Main Menu, Settings, Credits & Pause UI Controller
// ============================================================================

import { soundManager } from '../audio/SoundManager.js';

export class MainMenuUI {
  constructor(callbacks) {
    this.cb = callbacks;

    this.menuScreen = document.getElementById('main-menu-screen');
    this.settingsScreen = document.getElementById('settings-screen');
    this.creditsScreen = document.getElementById('credits-screen');
    this.pauseScreen = document.getElementById('pause-screen');

    this.authStatusPill = document.getElementById('auth-status-pill');
    this.authStatusText = document.getElementById('auth-status-text');
    this.btnLogin = document.getElementById('btn-goto-login');
    this.btnRegister = document.getElementById('btn-goto-register');
    this.btnLogout = document.getElementById('btn-logout');
    this.modeBanner = document.getElementById('mode-notice-banner');

    this.btnNewGame = document.getElementById('btn-new-game');
    this.btnContinue = document.getElementById('btn-continue-game');
    this.btnChapterSelect = document.getElementById('btn-chapter-select');
    this.btnSettings = document.getElementById('btn-settings');
    this.btnCredits = document.getElementById('btn-credits');

    this.elName = document.getElementById('menu-player-name');
    this.elLevel = document.getElementById('menu-player-level');
    this.elCores = document.getElementById('menu-player-cores');
    this.elScore = document.getElementById('menu-player-score');

    // Settings controls
    this.chkTimer = document.getElementById('setting-timer');
    this.chkSfxMuted = document.getElementById('setting-sfx-muted');
    this.rngSfxVolume = document.getElementById('setting-sfx-volume');
    this.elSfxVolumeLabel = document.getElementById('setting-sfx-volume-label');
    this.chkBgmMuted = document.getElementById('setting-bgm-muted');
    this.rngBgmVolume = document.getElementById('setting-bgm-volume');
    this.elBgmVolumeLabel = document.getElementById('setting-bgm-volume-label');
    this.chkTags = document.getElementById('setting-placeholder-tags');

    this._bindEvents();
  }

  _bindEvents() {
    this.btnNewGame?.addEventListener('click', () => this.cb.onNewGame());
    this.btnContinue?.addEventListener('click', () => this.cb.onContinue());
    this.btnChapterSelect?.addEventListener('click', () => this.cb.onOpenChapters());
    this.btnSettings?.addEventListener('click', () => this.openSettings());
    this.btnCredits?.addEventListener('click', () => this.openCredits());
    this.btnLogout?.addEventListener('click', () => this.cb.onLogout());

    document.getElementById('btn-close-settings')?.addEventListener('click', () => this.closeSettings());
    document.getElementById('btn-close-credits')?.addEventListener('click', () => this.closeCredits());

    // Pause menu buttons
    document.getElementById('btn-resume-game')?.addEventListener('click', () => this.cb.onResume());
    document.getElementById('btn-save-now')?.addEventListener('click', () => this.cb.onSaveNow());
    document.getElementById('btn-pause-settings')?.addEventListener('click', () => this.openSettings());
    document.getElementById('btn-return-menu')?.addEventListener('click', () => this.cb.onReturnToMenu());

    const emitSettings = () => {
      const volPct = this.rngSfxVolume ? Number(this.rngSfxVolume.value) : 80;
      const bgmPct = this.rngBgmVolume ? Number(this.rngBgmVolume.value) : 45;
      if (this.elSfxVolumeLabel) this.elSfxVolumeLabel.textContent = `${volPct}%`;
      if (this.elBgmVolumeLabel) this.elBgmVolumeLabel.textContent = `${bgmPct}%`;
      this.cb.onSettingsChanged({
        battleTimer: this.chkTimer.checked,
        sfxMuted: this.chkSfxMuted ? this.chkSfxMuted.checked : false,
        sfxVolume: volPct / 100,
        bgmMuted: this.chkBgmMuted ? this.chkBgmMuted.checked : false,
        bgmVolume: bgmPct / 100,
        showPlaceholderTags: this.chkTags.checked,
      });
    };
    this.chkTimer?.addEventListener('change', emitSettings);
    this.chkSfxMuted?.addEventListener('change', emitSettings);
    this.rngSfxVolume?.addEventListener('input', emitSettings);
    this.chkBgmMuted?.addEventListener('change', emitSettings);
    this.rngBgmVolume?.addEventListener('input', emitSettings);
    this.chkTags?.addEventListener('change', emitSettings);
  }

  applySettingsUI(settings) {
    if (this.chkTimer) this.chkTimer.checked = Boolean(settings.battleTimer);
    if (this.chkSfxMuted) this.chkSfxMuted.checked = Boolean(settings.sfxMuted);
    const volPct = Math.round((settings.sfxVolume ?? 0.8) * 100);
    if (this.rngSfxVolume) this.rngSfxVolume.value = String(volPct);
    if (this.elSfxVolumeLabel) this.elSfxVolumeLabel.textContent = `${volPct}%`;
    if (this.chkBgmMuted) this.chkBgmMuted.checked = Boolean(settings.bgmMuted);
    const bgmPct = Math.round((settings.bgmVolume ?? 0.45) * 100);
    if (this.rngBgmVolume) this.rngBgmVolume.value = String(bgmPct);
    if (this.elBgmVolumeLabel) this.elBgmVolumeLabel.textContent = `${bgmPct}%`;
    if (this.chkTags) this.chkTags.checked = Boolean(settings.showPlaceholderTags);
  }

  updateAuthAndProfile({ mode, user, progression, hasSave }) {
    if (mode === 'supabase' && user) {
      this.authStatusPill?.classList.add('connected');
      this.authStatusText.textContent = `Cloud Sync: ${progression.state.username}`;
      this.btnLogin?.classList.add('hidden');
      this.btnRegister?.classList.add('hidden');
      this.btnLogout?.classList.remove('hidden');
      this.modeBanner?.classList.add('hidden');
    } else if (mode === 'supabase_guest') {
      this.authStatusPill?.classList.remove('connected');
      this.authStatusText.textContent = 'Guest Session (Sign in to Cloud Sync)';
      this.btnLogin?.classList.remove('hidden');
      this.btnRegister?.classList.remove('hidden');
      this.btnLogout?.classList.add('hidden');
      this.modeBanner?.classList.add('hidden');
    } else {
      this.authStatusPill?.classList.remove('connected');
      this.authStatusText.textContent = 'Local Preview Mode';
      this.btnLogin?.classList.remove('hidden');
      this.btnRegister?.classList.remove('hidden');
      this.btnLogout?.classList.add('hidden');
      if (this.modeBanner) {
        this.modeBanner.textContent =
          'Local Preview Mode active (progress saves in browser). Add your Supabase URL & anon key in js/config/supabase-env.js for Cloud Auth & Edge Function validation.';
        this.modeBanner.classList.remove('hidden');
      }
    }

    if (this.elName) this.elName.textContent = progression.state.username;
    if (this.elLevel) this.elLevel.textContent = progression.state.currentLevel;
    if (this.elCores) this.elCores.textContent = progression.getMemoryCoreCount();
    if (this.elScore) this.elScore.textContent = progression.state.totalScore;
    if (this.btnContinue) this.btnContinue.disabled = !hasSave;
  }

  showMainMenu() {
    this.menuScreen?.classList.add('active');
    this.pauseScreen?.classList.remove('active');
  }

  hideMainMenu() {
    this.menuScreen?.classList.remove('active');
  }

  openSettings() {
    soundManager.play('ui_menu_open');
    this.settingsScreen?.classList.add('active');
  }

  closeSettings() {
    soundManager.play('ui_menu_close');
    this.settingsScreen?.classList.remove('active');
  }

  openCredits() {
    soundManager.play('ui_menu_open');
    this.creditsScreen?.classList.add('active');
  }

  closeCredits() {
    soundManager.play('ui_menu_close');
    this.creditsScreen?.classList.remove('active');
  }

  showPause() {
    soundManager.play('ui_menu_open');
    this.pauseScreen?.classList.add('active');
  }

  hidePause() {
    this.pauseScreen?.classList.remove('active');
  }
}
