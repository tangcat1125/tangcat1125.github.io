/**
 * Pure Web Audio API Procedural Sound & Fanfare Engine (Zero external audio!)
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _tone(f1, f2, dur, type = 'triangle', vol = 0.13, delay = 0) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playClick() { this._tone(680, 920, 0.07, 'triangle', 0.09); }
    playTick(urgent = false) { this._tone(urgent ? 1050 : 640, urgent ? 520 : 340, 0.05, 'square', urgent ? 0.08 : 0.04); }
    playCorrect(streak = 1) {
      const base = 523.25 * Math.pow(1.035, Math.min(streak, 10));
      this._tone(base, base * 1.25, 0.11, 'triangle', 0.14, 0);
      this._tone(base * 1.5, base * 1.5, 0.16, 'sine', 0.12, 0.08);
    }
    playWrong() {
      this._tone(235, 150, 0.16, 'sawtooth', 0.09, 0);
      this._tone(175, 115, 0.2, 'sawtooth', 0.08, 0.12);
    }
    playGunStart() {
      this._tone(523.25, 523.25, 0.14, 'triangle', 0.14, 0);
      this._tone(659.25, 659.25, 0.14, 'triangle', 0.14, 0.18);
      this._tone(1046.5, 1046.5, 0.28, 'triangle', 0.18, 0.36);
    }
    playBatonPass() {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => this._tone(n, n * 1.02, 0.22, 'triangle', 0.14, i * 0.08));
    }
    playVictory() {
      const m = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const t = [0, 0.12, 0.24, 0.36, 0.54, 0.68];
      m.forEach((f, i) => this._tone(f, f, 0.24, 'triangle', 0.15, t[i]));
    }
  }

  UR.sound = new SoundEngine();
})(window);
