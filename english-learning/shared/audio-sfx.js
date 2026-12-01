// === 數位背景音樂（Chiptune / Fantasy BGM）、戰鬥音效與語音朗讀 (shared/audio-sfx.js) ===

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.currentTheme = null;
    this.bgmStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.muted) this.stopBGM();
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.13, delay = 0) {
    if (this.muted || !freq) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  // === 數位背景音樂循環引擎 ===
  startBGM(theme = 'battle') {
    if (this.muted) return;
    if (this.currentTheme === theme && this.bgmTimer) return;
    this.stopBGM();
    this.currentTheme = theme;
    this.bgmStep = 0;

    // 音階頻率表
    const N = {
      C3: 131, D3: 147, E3: 165, F3: 175, G3: 196, A3: 220, Bb3: 233, B3: 247,
      C4: 262, D4: 294, Eb4: 311, E4: 330, F4: 349, Fs4: 370, G4: 392, Ab4: 415, A4: 440, Bb4: 466, B4: 494,
      C5: 523, D5: 587, Eb5: 622, E5: 659, F5: 698, G5: 784, A5: 880,
    };

    const tracks = {
      // 村莊溫馨輕快旋律
      village: {
        tempo: 260,
        leadType: 'triangle',
        bassType: 'sine',
        lead: [N.E4, N.G4, N.C5, N.B4, N.A4, N.G4, N.E4, 0, N.F4, N.A4, N.G4, N.E4, N.D4, 0, N.G4, 0],
        bass: [N.C3, 0, N.G3, 0, N.A3, 0, N.E3, 0, N.F3, 0, N.C3, 0, N.G3, 0, N.G3, 0],
      },
      // 輕快冒險戰鬥數位音樂
      battle: {
        tempo: 175,
        leadType: 'square',
        bassType: 'triangle',
        lead: [N.E4, N.E4, N.G4, N.A4, N.C5, N.B4, N.A4, N.G4, N.F4, N.A4, N.G4, N.E4, N.D4, N.E4, N.G4, 0],
        bass: [N.C3, N.G3, N.C3, N.G3, N.A3, N.E3, N.A3, N.E3, N.F3, N.C3, N.G3, N.D3, N.G3, N.D3, N.G3, N.B3],
      },
      // 魔王／暗黑龍震撼戰鬥曲
      boss: {
        tempo: 145,
        leadType: 'sawtooth',
        bassType: 'square',
        lead: [N.D4, N.F4, N.Ab4, N.G4, N.F4, N.Eb4, N.D4, 0, N.D4, N.A4, N.Bb4, N.A4, N.G4, N.F4, N.E4, 0],
        bass: [N.D3, N.D3, N.A3, N.D3, N.Bb3, N.Bb3, N.A3, N.G3, N.D3, N.D3, N.A3, N.D3, N.G3, N.F3, N.E3, N.A3],
      },
      // 溫馨結局致謝音樂盒
      ending: {
        tempo: 320,
        leadType: 'sine',
        bassType: 'triangle',
        lead: [N.C5, N.B4, N.A4, N.G4, N.F4, N.E4, N.D4, N.E4, N.G4, N.A4, N.C5, N.D5, N.C5, 0, N.G4, 0],
        bass: [N.C3, 0, N.E3, 0, N.F3, 0, N.C3, 0, N.G3, 0, N.A3, 0, N.F3, 0, N.G3, 0],
      },
    };

    const tr = tracks[theme] || tracks.battle;
    this.bgmTimer = setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % tr.lead.length;
      const lFreq = tr.lead[idx];
      const bFreq = tr.bass[idx];
      if (lFreq) this.tone(lFreq, tr.tempo / 1000 * 0.88, tr.leadType, theme === 'ending' ? 0.055 : 0.038);
      if (bFreq) this.tone(bFreq, tr.tempo / 1000 * 0.92, tr.bassType, 0.032);
      this.bgmStep += 1;
    }, tr.tempo);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentTheme = null;
  }

  // === 遊戲事件音效 ===
  micOn() { this.tone(660, 0.08, 'sine', 0.12); this.tone(880, 0.1, 'sine', 0.12, 0.07); }
  cast() { this.tone(520, 0.11, 'triangle', 0.14); this.tone(1040, 0.16, 'sine', 0.12, 0.05); }
  hit() { this.tone(190, 0.14, 'sawtooth', 0.15); this.tone(110, 0.18, 'square', 0.11, 0.05); }
  hurt() { this.tone(240, 0.12, 'sawtooth', 0.15); this.tone(150, 0.22, 'sawtooth', 0.14, 0.09); }
  expOrb() { this.tone(880, 0.08, 'sine', 0.12); this.tone(1175, 0.12, 'sine', 0.13, 0.07); this.tone(1568, 0.16, 'sine', 0.12, 0.14); }
  hop() { this.tone(360, 0.07, 'triangle', 0.09); this.tone(520, 0.09, 'triangle', 0.09, 0.05); }
  potion() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.12, i * 0.06)); }
  special() { [440, 660, 880, 1320].forEach((f, i) => this.tone(f, 0.18, 'sawtooth', 0.11, i * 0.06)); }
  summon() { [220, 277, 330, 440, 554].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.12, i * 0.08)); }
  stageClear() {
    // 過關音樂短曲
    const seq = [[523,0],[659,0.1],[784,0.2],[1046,0.32],[784,0.46],[1046,0.58]];
    seq.forEach(([f, d]) => this.tone(f, 0.22, 'triangle', 0.15, d));
  }
  victory() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.14, i * 0.08));
  }
  evolve() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.15, i * 0.09));
  }
  miss() { this.tone(260, 0.14, 'triangle', 0.12); this.tone(185, 0.22, 'triangle', 0.12, 0.11); }
  angel() { [587, 740, 880, 1175].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.1, i * 0.16)); }
}

export const sfx = new SoundFX();

export function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text, lang = 'en-US', rate = 0.92) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}
