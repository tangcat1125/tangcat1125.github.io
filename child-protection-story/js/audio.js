"use strict";

/* ---------- 背景音樂系統（支援 music/*.mp3，無檔案時自動改用溫和八音盒旋律） ---------- */
const BGM_TRACKS = {
  main: "muse/小宇小晴的日常（兒少福利）.mp3",
  good: "muse/end/good/小宇小晴的日常（兒少福利）好結局.mp3",
  bad: "muse/end/bad/小宇小晴的日常（兒少福利）壞結局.mp3"
};
const BGM_VOLUME = 0.60; /* 主遊戲背景音樂音量 60% */

let bgmOn = true;
let bgmPaused = false;
let bgmCurrentKey = "main";
let bgmAudio = null;
let synthTimer = null;
let synthStep = 0;
let bgmUserUnlocked = false;
let bgmMp3Failed = {};

const SYNTH_NOTES = {
  main: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46,
         523.25, 659.25, 783.99, 1046.50, 783.99, 659.25, 587.33, 0],
  good: [523.25, 659.25, 783.99, 1046.50, 987.77, 1046.50, 783.99, 659.25],
  bad:  [440.00, 392.00, 349.23, 329.63, 293.66, 329.63, 349.23, 0]
};

function stopSynthBgm() {
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
}

function startSynthBgm(key) {
  stopSynthBgm();
  if (!bgmOn || bgmPaused || !bgmUserUnlocked) return;
  const seq = SYNTH_NOTES[key] || SYNTH_NOTES.main;
  synthTimer = setInterval(() => {
    if (!bgmOn || bgmPaused || document.hidden) return;
    const freq = seq[synthStep % seq.length];
    synthStep++;
    if (!freq) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") return;
      const t0 = audioCtx.currentTime;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.022, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.45);
    } catch (e) {}
  }, 520);
}

function stopMp3Bgm() {
  if (bgmAudio) {
    try { bgmAudio.pause(); } catch (e) {}
  }
}

function playBgm(key) {
  bgmCurrentKey = key || bgmCurrentKey || "main";
  if (!bgmOn || bgmPaused || !bgmUserUnlocked) return;
  stopSynthBgm();
  if (bgmMp3Failed[bgmCurrentKey]) {
    startSynthBgm(bgmCurrentKey);
    return;
  }
  const src = BGM_TRACKS[bgmCurrentKey];
  if (!src) {
    startSynthBgm(bgmCurrentKey);
    return;
  }
  try {
    if (!bgmAudio || bgmAudio.dataset.key !== bgmCurrentKey) {
      stopMp3Bgm();
      bgmAudio = new Audio(src);
      bgmAudio.loop = true;
      bgmAudio.volume = BGM_VOLUME;
      bgmAudio.dataset.key = bgmCurrentKey;
      bgmAudio.addEventListener("error", () => {
        bgmMp3Failed[bgmCurrentKey] = true;
        startSynthBgm(bgmCurrentKey);
      }, { once: true });
    }
    const p = bgmAudio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        bgmMp3Failed[bgmCurrentKey] = true;
        startSynthBgm(bgmCurrentKey);
      });
    }
  } catch (e) {
    bgmMp3Failed[bgmCurrentKey] = true;
    startSynthBgm(bgmCurrentKey);
  }
}

function syncBgmButton() {
  const btn = $("bgmBtn");
  if (!btn) return;
  btn.textContent = "音樂：" + (bgmOn ? "開" : "關");
  btn.setAttribute("aria-pressed", String(bgmOn));
  btn.classList.toggle("isOff", !bgmOn);
}

function setBgmEnabled(on) {
  bgmOn = !!on;
  syncBgmButton();
  if (!bgmOn) {
    stopMp3Bgm();
    stopSynthBgm();
  } else {
    bgmUserUnlocked = true;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
    playBgm(bgmCurrentKey);
  }
}

function setBgmPaused(isPaused) {
  bgmPaused = !!isPaused;
  if (bgmPaused) {
    stopMp3Bgm();
    stopSynthBgm();
  } else if (bgmOn && bgmUserUnlocked) {
    playBgm(bgmCurrentKey);
  }
}

function unlockBgmOnGesture() {
  if (bgmUserUnlocked) return;
  bgmUserUnlocked = true;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) {}
  if (bgmOn && !bgmPaused) playBgm(bgmCurrentKey);
}

document.addEventListener("pointerdown", unlockBgmOnGesture, { once: true });
document.addEventListener("keydown", unlockBgmOnGesture, { once: true });

if ($("bgmBtn")) {
  syncBgmButton();
  $("bgmBtn").addEventListener("click", () => {
    setBgmEnabled(!bgmOn);
  });
}
