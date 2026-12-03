// ============================================================================
// THE FORGOTTEN FOREST — Looping RPG Background Music & Speech Blip Engine
// ============================================================================
// Pure Vanilla JS Web Audio API synthesizer providing 6 distinct, warm,
// loopable RPG music themes + character-voiced dialogue typewriter blips:
//   - Themes: 'menu' | 'prologue' | 'forest' | 'valley' | 'battle' | 'boss'
//   - Separate music volume & mute controls (independent of SFX)
//   - Smooth fade transitions & automatic browser autoplay-gesture unlock
//   - Zero external dependencies; never throws if audio context is unavailable
// ============================================================================

const NOTE_FREQ = {
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5,
};

// 16-step (2-bar or 4-bar) musical patterns per RPG region / battle state
const TRACKS = {
  // Warm nostalgic woodland-fantasy overture (A minor / C major)
  menu: {
    stepMs: 260,
    leadWave: 'triangle',
    arpWave: 'sine',
    bassWave: 'triangle',
    lead: [
      'E5', null, 'G5', null, 'A5', null, 'G5', 'E5',
      'D5', null, 'E5', null, 'C5', null, null, null,
      'E5', null, 'G5', null, 'C6', null, 'B5', 'A5',
      'G5', null, 'E5', 'D5', 'E5', null, null, null,
    ],
    arp: [
      'A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4',
      'G3', 'B3', 'D4', 'G4', 'C4', 'E4', 'G4', 'C5',
      'A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4',
      'G3', 'B3', 'D4', 'G4', 'E3', 'G3', 'B3', 'E4',
    ],
    bass: [
      'A2', null, null, null, 'F2', null, null, null,
      'G2', null, null, null, 'C2', null, null, null,
      'A2', null, null, null, 'F2', null, null, null,
      'G2', null, null, null, 'E2', null, null, null,
    ],
  },

  // Mysterious underground terminal room ambient pulse
  prologue: {
    stepMs: 290,
    leadWave: 'sine',
    arpWave: 'triangle',
    bassWave: 'sine',
    lead: [
      'E5', null, null, 'B4', 'C5', null, null, null,
      'D5', null, null, 'A4', 'B4', null, null, null,
      'G5', null, null, 'E5', 'Fs5', null, null, null,
      'E5', null, 'D5', null, 'B4', null, null, null,
    ],
    arp: [
      'E3', 'B3', 'E4', 'B3', 'C3', 'G3', 'C4', 'G3',
      'D3', 'A3', 'D4', 'A3', 'B2', 'Fs3', 'B3', 'Fs3',
      'E3', 'B3', 'G4', 'B3', 'D3', 'A3', 'Fs4', 'A3',
      'C3', 'G3', 'E4', 'G3', 'B2', 'Fs3', 'B3', null,
    ],
    bass: [
      'E2', null, null, null, 'C2', null, null, null,
      'D2', null, null, null, 'B2', null, null, null,
      'E2', null, null, null, 'D2', null, null, null,
      'C2', null, null, null, 'B2', null, null, null,
    ],
  },

  // Chapter 1: Enchanted Forgotten Forest woodland exploration (D Dorian)
  forest: {
    stepMs: 230,
    leadWave: 'triangle',
    arpWave: 'sine',
    bassWave: 'triangle',
    lead: [
      'D5', null, 'F5', 'G5', 'A5', null, 'G5', 'F5',
      'E5', null, 'C5', 'D5', 'E5', null, null, null,
      'F5', null, 'A5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'D5', null, 'E5', 'F5', 'D5', null, null, null,
    ],
    arp: [
      'D3', 'A3', 'D4', 'F4', 'D3', 'A3', 'D4', 'F4',
      'C3', 'G3', 'C4', 'E4', 'C3', 'G3', 'C4', 'E4',
      'Bb2', 'F3', 'Bb3', 'D4', 'C3', 'G3', 'C4', 'E4',
      'D3', 'A3', 'D4', 'F4', 'A2', 'E3', 'A3', 'C4',
    ],
    bass: [
      'D2', null, null, 'A2', 'D2', null, null, null,
      'C2', null, null, 'G2', 'C2', null, null, null,
      'Bb2', null, null, null, 'C2', null, null, null,
      'D2', null, null, null, 'A2', null, null, null,
    ],
  },

  // Chapter 2: Heroic Sunlit Dynamic Valley adventure (G Major / E Minor)
  valley: {
    stepMs: 205,
    leadWave: 'triangle',
    arpWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      'G5', null, 'Fs5', 'G5', 'B5', null, 'A5', 'G5',
      'Fs5', null, 'D5', 'E5', 'Fs5', null, null, null,
      'E5', null, 'G5', 'A5', 'B5', null, 'A5', 'G5',
      'A5', null, 'Fs5', 'D5', 'G5', null, null, null,
    ],
    arp: [
      'G3', 'B3', 'D4', 'G4', 'G3', 'B3', 'D4', 'G4',
      'D3', 'Fs3', 'A3', 'D4', 'D3', 'Fs3', 'A3', 'D4',
      'E3', 'G3', 'B3', 'E4', 'C3', 'E3', 'G3', 'C4',
      'D3', 'Fs3', 'A3', 'D4', 'G3', 'B3', 'D4', 'G4',
    ],
    bass: [
      'G2', null, 'D2', null, 'G2', null, 'D2', null,
      'D2', null, 'A2', null, 'D2', null, 'A2', null,
      'E2', null, 'B2', null, 'C2', null, 'G2', null,
      'D2', null, 'A2', null, 'G2', null, null, null,
    ],
  },

  // Energetic RPG Quiz Battle theme (E Minor)
  battle: {
    stepMs: 170,
    leadWave: 'sawtooth',
    arpWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      'E5', 'E5', 'G5', null, 'Fs5', 'E5', 'D5', null,
      'C5', 'D5', 'E5', 'G5', 'Fs5', null, null, null,
      'E5', 'G5', 'A5', null, 'B5', 'A5', 'G5', 'Fs5',
      'E5', 'D5', 'B4', 'D5', 'E5', null, null, null,
    ],
    arp: [
      'E3', 'G3', 'B3', 'E4', 'D3', 'Fs3', 'A3', 'D4',
      'C3', 'E3', 'G3', 'C4', 'B2', 'Fs3', 'B3', 'D4',
      'E3', 'G3', 'B3', 'E4', 'C3', 'E3', 'A3', 'C4',
      'D3', 'Fs3', 'A3', 'D4', 'E3', 'G3', 'B3', 'E4',
    ],
    bass: [
      'E2', null, 'E2', 'G2', 'D2', null, 'D2', 'Fs3',
      'C2', null, 'C2', 'E2', 'B2', null, 'B2', null,
      'E2', null, 'E2', 'G2', 'C2', null, 'C2', 'E2',
      'D2', null, 'D2', 'Fs3', 'E2', null, 'B2', null,
    ],
  },

  // High-stakes Boss Battle theme (C Minor dramatic pulse)
  boss: {
    stepMs: 155,
    leadWave: 'sawtooth',
    arpWave: 'sawtooth',
    bassWave: 'triangle',
    lead: [
      'C5', null, 'Eb5', 'D5', 'C5', 'Bb4', 'G4', null,
      'Ab4', 'Bb4', 'C5', 'Eb5', 'D5', null, 'G5', null,
      'G5', 'F5', 'Eb5', 'D5', 'C5', 'Eb5', 'F5', 'G5',
      'Ab5', 'G5', 'F5', 'D5', 'C5', null, null, null,
    ],
    arp: [
      'C3', 'Eb3', 'G3', 'C4', 'Bb2', 'D3', 'G3', 'Bb3',
      'Ab2', 'C3', 'Eb3', 'Ab3', 'G2', 'B2', 'D3', 'G3',
      'C3', 'Eb3', 'G3', 'C4', 'F3', 'Ab3', 'C4', 'F4',
      'Ab2', 'C3', 'F3', 'Ab3', 'G2', 'B2', 'D3', 'G3',
    ],
    bass: [
      'C2', 'C2', null, 'G2', 'Bb2', 'Bb2', null, 'G2',
      'Ab2', 'Ab2', null, 'Eb2', 'G2', 'G2', 'B2', null,
      'C2', 'C2', null, 'G2', 'F2', 'F2', null, 'C3',
      'Ab2', 'Ab2', 'F2', null, 'G2', 'G2', 'G2', null,
    ],
  },
};

export class MusicManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxBlipGain = null;
    this.musicFilter = null;

    this.volume = 0.45;
    this.muted = false;
    this.ducked = false;

    this.currentTrack = null;
    this.pendingTrack = null;
    this.stepIndex = 0;
    this.timerHandle = null;
    this.isUnlocked = false;
    this.lastBlipAt = 0;

    this._bindUnlockGesture();
  }

  _bindUnlockGesture() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this._ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.isUnlocked = true;
      if (this.pendingTrack && !this.timerHandle) {
        const next = this.pendingTrack;
        this.pendingTrack = null;
        this.playTrack(next);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1850;
      this.musicFilter.Q.value = 0.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this._targetGain();

      this.musicFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.sfxBlipGain = this.ctx.createGain();
      this.sfxBlipGain.gain.value = 0.22;
      this.sfxBlipGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  _targetGain() {
    if (this.muted) return 0;
    const duckMult = this.ducked ? 0.35 : 1.0;
    return Math.max(0, Math.min(0.65, this.volume * 0.38 * duckMult));
  }

  _syncMasterGain(rampSeconds = 0.18) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this._targetGain();
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, Math.max(0.02, rampSeconds / 3));
  }

  playTrack(trackName) {
    if (!TRACKS[trackName]) return;
    if (this.currentTrack === trackName && this.timerHandle) return;

    this.currentTrack = trackName;
    if (!this.isUnlocked) {
      this.pendingTrack = trackName;
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }

    this.stepIndex = 0;
    const track = TRACKS[trackName];
    this._syncMasterGain(0.25);

    this._playStep(track);
    this.timerHandle = window.setInterval(() => {
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        this._playStep(track);
      }
    }, track.stepMs);
  }

  stop() {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
    this.currentTrack = null;
    this.pendingTrack = null;
  }

  setDucked(isDucked) {
    this.ducked = Boolean(isDucked);
    this._syncMasterGain(0.2);
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    if (Number.isNaN(clamped)) return;
    this.volume = clamped;
    this._syncMasterGain(0.1);
  }

  mute() {
    this.muted = true;
    this._syncMasterGain(0.1);
  }

  unmute() {
    this.muted = false;
    this._syncMasterGain(0.15);
  }

  _playStep(track) {
    const idx = this.stepIndex % track.lead.length;
    this.stepIndex += 1;

    const durSec = (track.stepMs / 1000) * 1.35;
    const leadNote = track.lead[idx];
    const arpNote = track.arp[idx];
    const bassNote = track.bass[idx];

    if (leadNote && NOTE_FREQ[leadNote]) {
      this._triggerVoice(NOTE_FREQ[leadNote], track.leadWave, durSec * 1.15, 0.24);
    }
    if (arpNote && NOTE_FREQ[arpNote]) {
      this._triggerVoice(NOTE_FREQ[arpNote], track.arpWave, durSec * 0.85, 0.14);
    }
    if (bassNote && NOTE_FREQ[bassNote]) {
      this._triggerVoice(NOTE_FREQ[bassNote], track.bassWave, durSec * 1.9, 0.34);
    }
  }

  _triggerVoice(freq, waveType, duration, peakGain) {
    if (!this.ctx || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = waveType || 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.musicFilter);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Plays a crisp character-voiced RPG typewriter speech blip.
   * Respects SFX mute/volume passed from SoundManager.
   */
  playSpeechBlip(profile = 'system', sfxVolume = 0.8, sfxMuted = false) {
    if (sfxMuted || !this.isUnlocked) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBlipAt < 46) return;
    this.lastBlipAt = nowMs;

    const ctx = this._ensureContext();
    if (!ctx || !this.sfxBlipGain) return;
    if (ctx.state === 'suspended') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    let baseFreq = 410;
    let wave = 'triangle';
    let dur = 0.042;
    let gainScale = 0.11;

    if (profile === 'guide') {
      baseFreq = 580 + Math.random() * 110;
      wave = 'sine';
      dur = 0.05;
      gainScale = 0.13;
    } else if (profile === 'boss') {
      baseFreq = 128 + Math.random() * 38;
      wave = 'sawtooth';
      dur = 0.055;
      gainScale = 0.09;
    } else {
      baseFreq = 370 + Math.random() * 65;
      wave = 'triangle';
      dur = 0.036;
      gainScale = 0.09;
    }

    osc.type = wave;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (profile === 'boss' ? 0.84 : 1.08), now + dur);

    const peak = Math.max(0.001, gainScale * sfxVolume);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(this.sfxBlipGain);

    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}

export const musicManager = new MusicManager();
