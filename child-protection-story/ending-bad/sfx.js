"use strict";

/* =========================================================================
   壞結局 60 秒電影感音效（Web Audio：深淵低頻、通知音、漩渦風聲、咬合重擊、惡魔奸笑、收尾暖音）
   ========================================================================= */
const BadFilmSfx = (function () {
  const TRACK_URL = "../muse/end/bad/小宇小晴的日常（兒少福利）壞結局.mp3";
  let ctx = null;
  let enabled = true;
  let bgm = null;
  let droneOsc = null;

  function ensureBgm() {
    if (!enabled) return;
    try {
      if (!bgm) {
        bgm = new Audio(TRACK_URL);
        bgm.loop = true;
        bgm.volume = 0.65;
      }
      const p = bgm.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  function stopBgm() {
    if (bgm) {
      try { bgm.pause(); } catch (e) {}
    }
  }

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

  function startDrone() {
    ensureBgm();
    const c = ensure();
    if (!c || droneOsc) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.value = 66;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 175;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.032, c.currentTime + 1.0);
      o.connect(f);
      f.connect(g);
      g.connect(c.destination);
      o.start();
      droneOsc = o;
    } catch (e) {}
  }

  function setDronePitch(hz) {
    if (!ctx || !droneOsc) return;
    try {
      droneOsc.frequency.setTargetAtTime(hz, ctx.currentTime, 0.45);
    } catch (e) {}
  }

  function stopDrone() {
    stopBgm();
    if (droneOsc) {
      try { droneOsc.stop(); } catch (e) {}
      droneOsc = null;
    }
  }

  function ping(freq, dur) {
    const c = ensure();
    if (!c) return;
    try {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq || 880, t);
      o.frequency.exponentialRampToValueAtTime((freq || 880) * 0.72, t + (dur || 0.18));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.038, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.18));
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + (dur || 0.18) + 0.02);
    } catch (e) {}
  }

  function chompImpact() {
    const c = ensure();
    if (!c) return;
    try {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.7);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.15, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.82);
    } catch (e) {}
  }

  /* 惡魔閤嘴露出奸笑時的低沉怪笑聲 */
  function evilSmirk() {
    const c = ensure();
    if (!c) return;
    [240, 210, 185, 160].forEach((hz, i) => {
      setTimeout(() => {
        try {
          const t = c.currentTime;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(hz, t);
          o.frequency.exponentialRampToValueAtTime(hz * 0.84, t + 0.16);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.045, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          o.connect(g);
          g.connect(c.destination);
          o.start(t);
          o.stop(t + 0.2);
        } catch (e) {}
      }, i * 190);
    });
  }

  function gentleChime() {
    const c = ensure();
    if (!c) return;
    [523.25, 659.25, 783.99].forEach((hz, i) => {
      setTimeout(() => ping(hz, 0.55), i * 190);
    });
  }

  return {
    setEnabled(on) {
      enabled = !!on;
      if (!enabled) stopDrone();
      else startDrone();
    },
    isEnabled() { return enabled; },
    startDrone,
    setDronePitch,
    stopDrone,
    ping,
    chompImpact,
    evilSmirk,
    gentleChime
  };
})();
