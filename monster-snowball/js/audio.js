/**
 * Procedural Web Audio Synthesizer for 怪獸的數字比大小—雪球大賽
 * Zero external audio assets required; crisp cute winter arcade sound effects.
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, endFreq, duration, type = 'sine', gainVal = 0.14, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq = 1200, gainVal = 0.1, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  resetBattleMusic() {
    this.musicStep = 0;
    this.nextMusicTime = 0;
  }

  updateBattleMusic(danger) {
    const ctx = this.ctx;
    if (this.muted || document.hidden || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (this.nextMusicTime < now) this.nextMusicTime = now;
    if (this.nextMusicTime > now + 0.08) return;

    // An eight-note pulse in D minor, with extra percussion as the snow rises.
    const eighth = 30 / (116 + 56 * danger);
    const step = this.musicStep % 8;
    const root = [146.83, 116.54, 130.81, 110][Math.floor(this.musicStep / 8)];
    const motif = [1, 1.5, 2, 1.5, 1.2, 1.5, 2.25, 2];
    const delay = this.nextMusicTime - now;
    const pitch = root * 2 * motif[step];
    this._tone(pitch, pitch, eighth * 0.64, 'triangle', 0.042, delay);
    if (step % 2 === 0) {
      const bass = root * (step === 6 ? 0.75 : 0.5);
      this._tone(bass, bass, eighth * 1.25, 'sine', 0.085, delay);
    }
    if (step === 0 || step === 4) this._tone(115, 48, 0.09, 'sine', 0.095, delay);
    if (step === 2 || step === 6) this._noise(0.055, 1900, 0.055, delay);
    if (danger > 0.6 && step % 2 === 1) this._noise(0.035, 4400, 0.045, delay);
    this.musicStep = (this.musicStep + 1) % 32;
    this.nextMusicTime += eighth;
  }

  playClick() {
    this._tone(660, 880, 0.08, 'triangle', 0.1);
  }

  playCorrect(streak = 1) {
    const base = 523.25 * Math.pow(1.04, Math.min(streak, 10));
    this._tone(base, base * 1.25, 0.12, 'triangle', 0.15, 0);
    this._tone(base * 1.5, base * 1.5, 0.18, 'sine', 0.13, 0.08);
  }

  playWrong() {
    this._tone(240, 160, 0.18, 'sawtooth', 0.1, 0);
    this._tone(180, 120, 0.22, 'sawtooth', 0.09, 0.12);
  }

  playThrow(sizeTier = 1) {
    if (sizeTier >= 10) {
      this._tone(220, 660, 0.35, 'sawtooth', 0.14, 0);
      this._noise(0.32, 900, 0.16, 0.04);
    } else if (sizeTier >= 4) {
      this._tone(340, 620, 0.18, 'triangle', 0.12, 0);
      this._noise(0.14, 1600, 0.09, 0.02);
    } else if (sizeTier >= 2) {
      this._tone(420, 720, 0.13, 'sine', 0.1, 0);
    } else {
      this._tone(520, 760, 0.08, 'sine', 0.05, 0);
    }
  }

  playSnowHit(sizeTier = 1) {
    if (sizeTier >= 10) {
      this._noise(0.45, 500, 0.22, 0);
      this._tone(130, 55, 0.35, 'triangle', 0.18, 0);
    } else if (sizeTier >= 4) {
      this._noise(0.22, 850, 0.13, 0);
      this._tone(190, 95, 0.16, 'sine', 0.11, 0);
    } else {
      this._noise(0.1, 1400, 0.05, 0);
    }
  }

  playDragonAwaken() {
    // Majestic crystalline fanfare + frost roar
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, n * 1.02, 0.28, 'triangle', 0.14, idx * 0.07);
    });
    this._noise(0.65, 1100, 0.16, 0.1);
  }

  playSalute() {
    this._tone(523.25, 523.25, 0.12, 'triangle', 0.14, 0);
    this._tone(659.25, 659.25, 0.12, 'triangle', 0.14, 0.14);
    this._tone(783.99, 783.99, 0.26, 'triangle', 0.16, 0.28);
  }

  playVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.38, 0.56, 0.7];
    melody.forEach((f, i) => {
      this._tone(f, f, 0.25, 'triangle', 0.16, times[i]);
    });
  }
}

  SG.sound = new SoundEngine();
})(window);
