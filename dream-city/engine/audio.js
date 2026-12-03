/* ============================================================================
 * audio.js — 電影開場 MP3 配樂 + 遊戲進行中 8-bit 點陣數碼 BGM + 小人滴滴叫音效
 * ============================================================================ */
(function (root) {
  'use strict';

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      // Bind to DOM <audio id="intro-bgm"> (reliable over file://!) or fallback to new Audio
      this.introBgm = document.getElementById('intro-bgm') || new Audio('music/A_Very_Serious_Tiptoe.mp3');
      this.introBgm.loop = true;
      this.introBgm.volume = 0.65;
      this.introPlaying = false;
      this._unlockBound = false;

      // 8-bit Chiptune BGM Sequencer state
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmMode = 'none'; // 'none' | 'intro' | 'game' | 'apocalypse'
      this._installAutoUnlock();
      // Also retry immediately once the local MP3 finishes buffering!
      this.introBgm.addEventListener('canplay', () => {
        if (this.bgmMode === 'intro' && !this.muted && this.introBgm.paused) {
          this.introBgm.play().then(() => { this.introPlaying = true; }).catch(() => {});
        }
      }, { once: true });
    }

    _installAutoUnlock() {
      if (this._unlockBound || typeof window === 'undefined') return;
      this._unlockBound = true;
      const tryUnlock = () => {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        if (this.bgmMode === 'intro' && !this.muted && this.introBgm.paused) {
          this.introBgm.play().then(() => {
            this.introPlaying = true;
          }).catch(() => {});
        }
      };
      ['pointerdown', 'mousedown', 'click', 'keydown', 'touchstart'].forEach(ev => {
        window.addEventListener(ev, tryUnlock, { passive: true });
      });
    }

    _updateAudioHint() {
      const btn = document.getElementById('btn-cinema-audio');
      if (!btn) return;
      btn.textContent = this.muted ? '🔇 靜音' : '🔊 配樂';
      btn.style.background = '';
      btn.style.color = '';
    }

    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.bgmMode === 'intro' && !this.muted && this.introBgm.paused) {
        this.introBgm.play().then(() => {
          this.introPlaying = true;
          this._updateAudioHint(false);
        }).catch(() => {});
      }
    }

    setMuted(m) {
      this.muted = m;
      this.introBgm.muted = m;
      if (m) {
        this.introBgm.pause();
        this._updateAudioHint(false);
      } else if (this.bgmMode === 'intro') {
        this.introBgm.play().then(() => {
          this.introPlaying = true;
          this._updateAudioHint(false);
        }).catch(() => this._updateAudioHint(true));
      }
    }

    playIntroMusic(onBlocked) {
      this.stopChiptune();
      this.bgmMode = 'intro';
      if (this.muted) return;
      // Only restart from 0 if not already playing
      if (this.introBgm.paused) {
        try { this.introBgm.currentTime = 0; } catch (e) {}
      }
      const p = this.introBgm.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.introPlaying = true;
          this._updateAudioHint(false);
        }).catch(() => {
          this.introPlaying = false;
          this._updateAudioHint(true);
          if (onBlocked) onBlocked();
        });
      }
    }

    playGameChiptune(apocalypse = false) {
      this.introBgm.pause();
      this.bgmMode = apocalypse ? 'apocalypse' : 'game';
      this.stopChiptune();
      this.init();

      // Cheerful 8-bit Digital Pixel Melody (C Major / Pentatonic) vs Urgent Minor
      const melodyNormal = [
        523.25, 0, 659.25, 783.99, 880.00, 783.99, 659.25, 0,
        587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
        659.25, 783.99, 1046.5, 0, 880.00, 783.99, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 523.25, 0, 0, 0
      ];
      const bassNormal = [
        130.81, 0, 196.00, 0, 146.83, 0, 196.00, 0,
        146.83, 0, 220.00, 0, 130.81, 0, 196.00, 0,
        164.81, 0, 246.94, 0, 174.61, 0, 220.00, 0,
        130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0
      ];
      const melodyApoc = [
        311.13, 0, 329.63, 311.13, 293.66, 0, 261.63, 246.94,
        311.13, 392.00, 466.16, 0, 440.00, 392.00, 311.13, 0
      ];
      const bassApoc = [
        77.78, 77.78, 116.54, 77.78, 73.42, 73.42, 110.00, 73.42,
        77.78, 77.78, 116.54, 77.78, 65.41, 65.41, 98.00, 65.41
      ];

      const tempoMs = apocalypse ? 145 : 185;
      this.bgmStep = 0;
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const mel = apocalypse ? melodyApoc : melodyNormal;
        const bas = apocalypse ? bassApoc : bassNormal;
        const i = this.bgmStep % mel.length;
        if (mel[i] > 0) this.tone(mel[i], tempoMs * 0.00085, 'square', apocalypse ? 0.032 : 0.026);
        if (bas[i] > 0) this.tone(bas[i], tempoMs * 0.0012, 'triangle', 0.042);
        // Subtle 8-bit hi-hat tick on off-beats
        if (this.bgmStep % 2 === 1) this.tone(2400, 0.018, 'square', 0.008, 1200);
        this.bgmStep++;
      }, tempoMs);
    }

    stopChiptune() {
      if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    }

    // Original Composed Cinematic Ending Soundtracks (ZERO reuse of intro MP3!)
    // 'bad': Epic Dark Orchestral-Synth Dragon Requiem (booming war timpani + detuned gothic brass chords + dramatic melody)
    // 'good': Cozy Cloud Lullaby Music-Box (warm Cmaj7 chords + comedic distant red-phone ring)
    playEndingMusic(type = 'bad') {
      // Hard-stop the intro MP3 completely so it NEVER plays during endings!
      this.introBgm.pause();
      try { this.introBgm.currentTime = 0; } catch (e) {}
      this.introPlaying = false;
      this.bgmMode = type === 'bad' ? 'ending_bad' : 'ending_good';
      this.stopChiptune();
      this.init();

      if (type === 'bad') {
        // Rich filtered orchestral-synth brass chord helper
        const playBrassChord = (freqs, dur, vol) => {
          if (this.muted || !this.ctx) return;
          const now = this.ctx.currentTime;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1100, now);
          filter.frequency.exponentialRampToValueAtTime(340, now + dur);
          filter.connect(this.ctx.destination);

          for (const f of freqs) {
            for (const detune of [-7, 7]) {
              const o = this.ctx.createOscillator();
              const g = this.ctx.createGain();
              o.type = 'sawtooth';
              o.frequency.setValueAtTime(f, now);
              o.detune.setValueAtTime(detune, now);
              g.gain.setValueAtTime(0.001, now);
              g.gain.linearRampToValueAtTime(vol, now + 0.08);
              g.gain.exponentialRampToValueAtTime(0.001, now + dur);
              o.connect(g); g.connect(filter);
              o.start(now); o.stop(now + dur + 0.05);
            }
          }
        };

        // Booming cinematic war timpani hit
        const playTimpani = (freq = 78, vol = 0.22) => {
          if (this.muted || !this.ctx) return;
          const now = this.ctx.currentTime;
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq * 1.45, now);
          o.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.38);
          g.gain.setValueAtTime(vol, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          o.connect(g); g.connect(this.ctx.destination);
          o.start(now); o.stop(now + 0.48);
          this.noise(0.08, 0.045);
        };

        // D-Minor / Phrygian Dark Apocalypse Progression (Dm -> Bb -> Gm -> A7)
        const chords = [
          [146.83, 220.00, 293.66, 349.23], // Dm
          [116.54, 174.61, 233.08, 293.66], // Bb
          [98.00,  146.83, 196.00, 233.08], // Gm
          [110.00, 164.81, 220.00, 277.18], // A major (Phrygian dominant tension!)
        ];
        // Dramatic cinematic dark-fantasy horn melody
        const lead = [
          293.66, 0, 311.13, 293.66, 440.00, 0, 466.16, 440.00,
          392.00, 0, 349.23, 311.13, 293.66, 0, 277.18, 293.66,
          587.33, 0, 622.25, 587.33, 523.25, 0, 466.16, 440.00,
          466.16, 440.00, 392.00, 349.23, 329.63, 0, 277.18, 0,
        ];
        const timpRoots = [73.42, 58.27, 49.00, 55.00];

        this.bgmStep = 0;
        this.bgmTimer = setInterval(() => {
          if (this.muted || !this.ctx || this.bgmMode !== 'ending_bad') return;
          const s = this.bgmStep++;
          const bar = Math.floor((s % 32) / 8);
          const beatInBar = s % 8;

          // Heavy Gothic Brass Chord on beat 0 & 4 of each bar
          if (beatInBar === 0) playBrassChord(chords[bar], 1.45, 0.032);
          // Booming Cinematic War Timpani on dramatic accents
          if (beatInBar === 0 || beatInBar === 3 || beatInBar === 6) {
            playTimpani(timpRoots[bar], beatInBar === 0 ? 0.24 : 0.14);
          }
          // Soaring Dark Horn Lead with warm triangle+sawtooth blend
          const m = lead[s % lead.length];
          if (m > 0) {
            this.tone(m, 0.42, 'sawtooth', 0.038);
            this.tone(m * 0.5, 0.42, 'triangle', 0.045);
          }
        }, 185);
      } else {
        const lullaby = [
          523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 523.25, 0,
          440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 440.00, 0,
          349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 349.23, 0,
          392.00, 493.88, 587.33, 698.46, 587.33, 493.88, 392.00, 0,
        ];
        const pad = [
          130.81, 0, 0, 0, 196.00, 0, 0, 0,
          110.00, 0, 0, 0, 164.81, 0, 0, 0,
          87.31,  0, 0, 0, 130.81, 0, 0, 0,
          98.00,  0, 0, 0, 146.83, 0, 0, 0,
        ];
        this.bgmStep = 0;
        this.bgmTimer = setInterval(() => {
          if (this.muted || !this.ctx || this.bgmMode !== 'ending_good') return;
          const s = this.bgmStep++;
          const m = lullaby[s % lullaby.length];
          const p = pad[s % pad.length];
          if (m > 0) this.tone(m, 0.42, 'sine', 0.055);
          if (p > 0) this.tone(p, 0.75, 'triangle', 0.05);
          if (s % 16 === 14 || s % 16 === 15) {
            this.tone(1180, 0.07, 'square', 0.02);
          }
        }, 240);
      }
    }

    tone(freq, dur, type = 'sine', vol = 0.065, slide = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, slide), t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    }

    noise(dur, vol = 0.065) {
      if (this.muted || !this.ctx) return;
      const sr = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, sr * dur, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * dur * 0.35));
      const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = vol;
      src.buffer = buf; src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
    }

    // Digital pixel "Di-Di!" squeak when NPC is pinched up!
    pinchUp() {
      this.tone(920, 0.07, 'square', 0.06, 1320, 0);
      this.tone(1180, 0.08, 'square', 0.06, 1560, 0.085);
    }
    // Cute repeating "Di-Di!" digital beep while being held up
    didi(angry = false) {
      if (angry) {
        this.tone(540, 0.06, 'square', 0.048, 460, 0);
        this.tone(620, 0.06, 'square', 0.048, 520, 0.075);
      } else {
        this.tone(1046, 0.055, 'square', 0.042, 1280, 0);
        this.tone(1244, 0.06, 'square', 0.042, 1480, 0.075);
      }
    }
    chirp(angry = false) { this.didi(angry); }
    dropDown() { this.tone(640, 0.11, 'square', 0.05, 280, 0); }
    rotate() { this.tone(420, 0.07, 'square', 0.035, 580, 0); }
    bless() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, 'square', 0.045, null, i * 0.05)); }
    angelAlert() { this.tone(880, 0.3, 'triangle', 0.07, null, 0); this.tone(1318, 0.38, 'triangle', 0.06, null, 0.16); }
    angelSave() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.065, null, i * 0.06)); }
    abyss() { this.noise(0.22, 0.09); this.tone(170, 0.9, 'sawtooth', 0.075, 32, 0.04); this.tone(120, 0.95, 'square', 0.05, 28, 0.12); }
    dome() { this.tone(330, 0.2, 'square', 0.05, 740, 0); this.tone(660, 0.24, 'triangle', 0.05, 520, 0.1); }
    curse() { this.tone(560, 0.11, 'square', 0.055, 240, 0); this.tone(340, 0.16, 'square', 0.055, 150, 0.11); }
    smite() { this.noise(0.24, 0.1); this.tone(920, 0.22, 'sawtooth', 0.07, 140, 0); }
    satanRing() { this.tone(311, 0.16, 'square', 0.055, 293, 0); this.tone(233, 0.22, 'square', 0.055, 220, 0.18); }
    error() { this.tone(180, 0.15, 'square', 0.07, 120, 0); this.tone(140, 0.22, 'square', 0.07, 85, 0.14); }
    bust() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.18, 'square', 0.055, null, i * 0.06)); }
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.sfx = new AudioEngine();
})(typeof window !== 'undefined' ? window : globalThis);
