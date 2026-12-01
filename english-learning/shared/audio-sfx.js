// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 音樂與音效核心（主頁／村莊／大地圖使用 Across_the_Uncharted_Plains.mp3；作戰使用原創數位戰鬥曲；口說／聽發音自動靜音所有音樂）(shared/audio-sfx.js) ===

const MAIN_THEME_URL = new URL('../music/Across_the_Uncharted_Plains.mp3', import.meta.url).href;
const MP3_THEMES = new Set(['main', 'home', 'world_map', 'village']);

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.currentTheme = null;
    this.bgmStep = 0;

    // 主音樂 MP3 播放器（遊戲主頁、村長和平村莊、世界大地圖共用）
    this.mainAudio = null;
    this.pendingUnlockTheme = null;
    this._unlockBound = false;

    // 口說（stt）或聽發音（tts）期間強制暫停所有背景音樂，讓學生清楚聽音與正確發音！
    this.voiceLocks = new Set();
    this._ttsSafetyTimer = null;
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

  _ensureMainAudio() {
    if (!this.mainAudio) {
      this.mainAudio = new Audio(MAIN_THEME_URL);
      this.mainAudio.loop = true;
      this.mainAudio.preload = 'auto';
      this.mainAudio.volume = 0.42;
    }
    return this.mainAudio;
  }

  _bindAutoplayUnlock() {
    if (this._unlockBound) return;
    this._unlockBound = true;
    const unlock = () => {
      if (this.muted || this.voiceLocks.size > 0) return;
      if (this.pendingUnlockTheme) {
        const th = this.pendingUnlockTheme;
        this.pendingUnlockTheme = null;
        this.startBGM(th);
      } else if (this.currentTheme && MP3_THEMES.has(this.currentTheme) && this.mainAudio?.paused) {
        this.mainAudio.play().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.muted) {
      this.stopBGM();
    }
  }

  // 口說（'stt'）或聽發音（'tts'）啟動時：立刻關閉／暫停所有背景音樂！
  suspendBGMForVoice(lockKey = 'voice') {
    this.voiceLocks.add(lockKey);
    if (this.mainAudio && !this.mainAudio.paused) {
      try { this.mainAudio.pause(); } catch {}
    }
  }

  // 口說或聽發音結束後：若兩者皆已結束且未靜音，平滑恢復原本場地的背景音樂
  resumeBGMForVoice(lockKey = 'voice') {
    this.voiceLocks.delete(lockKey);
    if (this.voiceLocks.size > 0 || this.muted) return;
    if (this.currentTheme && MP3_THEMES.has(this.currentTheme)) {
      const a = this._ensureMainAudio();
      a.play().catch(() => {
        this.pendingUnlockTheme = this.currentTheme;
        this._bindAutoplayUnlock();
      });
    }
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

  // === 背景音樂總控：主頁／大地圖／村莊播 Across_the_Uncharted_Plains.mp3；作戰播原創數位曲 ===
  startBGM(theme = 'battle') {
    this.currentTheme = theme;
    if (this.muted) return;

    // 1. 遊戲主頁、世界大地圖、村長和平村莊 → 播放專屬主音樂 MP3（村長存檔點音量更輕柔）！
    if (MP3_THEMES.has(theme)) {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      const audio = this._ensureMainAudio();
      audio.volume = theme === 'village' ? 0.18 : 0.42;
      if (this.voiceLocks.size > 0) {
        try { audio.pause(); } catch {}
        return;
      }
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.pendingUnlockTheme = theme;
          this._bindAutoplayUnlock();
        });
      }
      return;
    }

    // 2. 作戰／魔王／結局 → 暫停 MP3，播放原創數位背景音樂！
    if (this.mainAudio && !this.mainAudio.paused) {
      try { this.mainAudio.pause(); } catch {}
    }
    if (this.bgmTimer && this._activeSynthTheme === theme) return;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this._activeSynthTheme = theme;
    this.bgmStep = 0;

    const N = {
      C3: 131, D3: 147, E3: 165, F3: 175, G3: 196, A3: 220, Bb3: 233, B3: 247,
      C4: 262, D4: 294, Eb4: 311, E4: 330, F4: 349, Fs4: 370, G4: 392, Ab4: 415, A4: 440, Bb4: 466, B4: 494,
      C5: 523, D5: 587, Eb5: 622, E5: 659, F5: 698, G5: 784, A5: 880,
    };

    const tracks = {
      battle: {
        tempo: 175,
        leadType: 'square',
        bassType: 'triangle',
        lead: [N.E4, N.E4, N.G4, N.A4, N.C5, N.B4, N.A4, N.G4, N.F4, N.A4, N.G4, N.E4, N.D4, N.E4, N.G4, 0],
        bass: [N.C3, N.G3, N.C3, N.G3, N.A3, N.E3, N.A3, N.E3, N.F3, N.C3, N.G3, N.D3, N.G3, N.D3, N.G3, N.B3],
      },
      boss: {
        tempo: 145,
        leadType: 'sawtooth',
        bassType: 'square',
        lead: [N.D4, N.F4, N.Ab4, N.G4, N.F4, N.Eb4, N.D4, 0, N.D4, N.A4, N.Bb4, N.A4, N.G4, N.F4, N.E4, 0],
        bass: [N.D3, N.D3, N.A3, N.D3, N.Bb3, N.Bb3, N.A3, N.G3, N.D3, N.D3, N.A3, N.D3, N.G3, N.F3, N.E3, N.A3],
      },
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
      // 口說或聽發音期間完全靜音數位音樂，不干擾學生聽音與發音！
      if (this.muted || this.voiceLocks.size > 0) return;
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
    if (this.mainAudio && !this.mainAudio.paused) {
      try { this.mainAudio.pause(); } catch {}
    }
    this._activeSynthTheme = null;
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
  if (sfx._ttsSafetyTimer) {
    clearTimeout(sfx._ttsSafetyTimer);
    sfx._ttsSafetyTimer = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  sfx.resumeBGMForVoice('tts');
}

export function speakText(text, lang = 'en-US', rate = 0.78) {
  if (!('speechSynthesis' in window)) return;
  if (sfx._ttsSafetyTimer) {
    clearTimeout(sfx._ttsSafetyTimer);
    sfx._ttsSafetyTimer = null;
  }
  window.speechSynthesis.cancel();

  // 聽發音時立即關閉所有背景音樂，讓學生清楚聽見單字發音！
  sfx.suspendBGMForVoice('tts');

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = rate;
  const finish = () => {
    if (sfx._ttsSafetyTimer) {
      clearTimeout(sfx._ttsSafetyTimer);
      sfx._ttsSafetyTimer = null;
    }
    sfx.resumeBGMForVoice('tts');
  };
  utter.onend = finish;
  utter.onerror = finish;
  // 保底計時器：避免部分瀏覽器未觸發 onend 導致音樂沒恢復
  sfx._ttsSafetyTimer = setTimeout(finish, 4200);
  window.speechSynthesis.speak(utter);
}
