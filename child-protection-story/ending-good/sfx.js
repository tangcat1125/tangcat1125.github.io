"use strict";

/* =========================================================================
   善結局 60 秒電影感配樂（破曉暖弦 → 感謝鈴聲 → 歡樂圈圈舞節奏 → 煙火大號角）
   ========================================================================= */
const GoodFilmSfx = (function () {
  const TRACK_URL = "../muse/end/good/小宇小晴的日常（兒少福利）好結局.mp3";
  let ctx = null;
  let enabled = true;
  let bgm = null;
  let mp3Ready = true;
  let timer = null;
  let step = 0;

  const WARM_SEQ = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 783.99];
  const DANCE_SEQ = [
    523.25, 659.25, 783.99, 1046.50, 987.77, 1046.50, 880.00, 783.99,
    698.46, 880.00, 783.99, 659.25, 587.33, 783.99, 1046.50, 0
  ];

  function ensure() {
    if (!enabled) return null;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, dur, vol, type) {
    const c = ensure();
    if (!c || !freq) return;
    try {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.036, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.36));
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + (dur || 0.36) + 0.03);
    } catch (e) {}
  }

  function startMusic(mode) {
    stopMusic();
    if (!enabled) return;
    if (mp3Ready) {
      try {
        if (!bgm) {
          bgm = new Audio(TRACK_URL);
          bgm.loop = true;
          bgm.volume = 0.65;
          bgm.addEventListener("error", () => {
            mp3Ready = false;
            startMusic(mode);
          }, { once: true });
        }
        const p = bgm.play();
        if (p && p.catch) {
          p.catch(() => {});
        }
        return;
      } catch (e) {
        mp3Ready = false;
      }
    }
    const isDance = mode === "dance";
    const seq = isDance ? DANCE_SEQ : WARM_SEQ;
    const ms = isDance ? 280 : 480;
    timer = setInterval(() => {
      if (!enabled || document.hidden) return;
      const hz = seq[step % seq.length];
      step++;
      if (hz) playTone(hz, isDance ? 0.26 : 0.44, isDance ? 0.04 : 0.03, "triangle");
      if (isDance && step % 2 === 0) playTone(261.63, 0.14, 0.022, "sine");
    }, ms);
  }

  function stopMusic() {
    if (bgm) {
      try { bgm.pause(); } catch (e) {}
    }
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function sparkle() {
    [783.99, 987.77, 1174.66, 1567.98].forEach((hz, i) => {
      setTimeout(() => playTone(hz, 0.34, 0.03, "sine"), i * 85);
    });
  }

  function fanfare() {
    [523.25, 659.25, 783.99, 1046.50].forEach((hz, i) => {
      setTimeout(() => playTone(hz, 0.65, 0.042, "triangle"), i * 110);
    });
  }

  return {
    setEnabled(on) {
      enabled = !!on;
      if (!enabled) stopMusic();
      else startMusic("warm");
    },
    isEnabled() { return enabled; },
    startMusic,
    stopMusic,
    sparkle,
    fanfare
  };
})();
