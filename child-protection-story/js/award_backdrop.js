"use strict";

/* =========================================================================
   獎評系統（獎狀／行為分析報告）專屬背景：
   上帝視角俯瞰所有角色圍著網頁四周走動，主角走一走會停下來抬頭跟上方鏡頭揮揮手！
   ========================================================================= */
const AwardBackdrop = (function () {
  let active = false;
  let rafId = 0;
  let lastT = 0;
  let walkers = [];
  let heroWalker = null;
  let waveCooldown = 3.2;
  let waveRemain = 0;

  const WAVE_LINES = [
    "嗨～上面的鏡頭！👋",
    "哈囉！謝謝你陪我走完！👋",
    "我們都平平安安喔！👋",
    "下次也要一起守護大家！👋"
  ];
  let waveLineIdx = 0;

  /* 沿著視窗四周矩形軌道（0..1）換算成 (x%, y%, dirX, side) */
  function rectOrbitPos(u) {
    const t = ((u % 1) + 1) % 1;
    const padX = 5.5, padY = 8.5;
    const xMin = padX, xMax = 100 - padX;
    const yMin = padY, yMax = 100 - padY;
    if (t < 0.25) {
      const p = t / 0.25;
      return { x: xMin + p * (xMax - xMin), y: yMin, dir: 1, side: "top" };
    } else if (t < 0.50) {
      const p = (t - 0.25) / 0.25;
      return { x: xMax, y: yMin + p * (yMax - yMin), dir: -1, side: "right" };
    } else if (t < 0.75) {
      const p = (t - 0.50) / 0.25;
      return { x: xMax - p * (xMax - xMin), y: yMax, dir: -1, side: "bottom" };
    } else {
      const p = (t - 0.75) / 0.25;
      return { x: xMin, y: yMax - p * (yMax - yMin), dir: 1, side: "left" };
    }
  }

  function buildWalkers() {
    const layer = $("awardBackdrop");
    if (!layer) return;
    layer.innerHTML = '<div class="abTrack" aria-hidden="true"></div>';
    walkers = [];
    heroWalker = null;

    const heroKey = S ? S.hero : "yu";
    const otherKey = heroKey === "yu" ? "qing" : "yu";
    const mateKey = heroKey === "yu" ? "azhe" : "xiaoan";
    const heroName = HEROES[heroKey].name;
    const otherName = HEROES[heroKey].other;
    const mateName = HEROES[heroKey].mate;
    const isDevil = S && ((S.endKind || endingKind()) === "support" || donkeyLevel() >= 4);

    const roster = [
      { key: heroKey, name: heroName + "（主角）", isHero: true },
      { key: otherKey, name: otherName },
      { key: mateKey, name: mateName },
      { key: isDevil ? "devil" : "god", name: isDevil ? "惡魔" : "守護天使" },
      { key: "fen", name: "小芬" },
      { key: "jun", name: "阿俊" },
      { key: "bin", name: "阿彬" },
      { key: "mei", name: "小美" },
      { key: "ya", name: "小雅" },
      { key: "teacher", name: "老師" },
      { key: "mom", name: "媽媽" },
      { key: "dad", name: "爸爸" },
      { key: "sister", name: "妹妹" },
      { key: "grandma", name: "阿嬤" }
    ];

    roster.forEach((r, idx) => {
      const wrap = document.createElement("div");
      wrap.className = "abWalker walking" + (r.isHero ? " isHero" : "");
      const bubble = document.createElement("div");
      bubble.className = "abBubble";
      const ch = makeChar(r.key, "happy", r.isHero ? 0.72 : 0.56, r.isHero ? donkeyLevel() : 0);
      const tag = document.createElement("span");
      tag.className = "abTag";
      tag.textContent = r.name;
      wrap.append(bubble, ch, tag);
      layer.appendChild(wrap);

      const item = {
        el: wrap,
        ch,
        bubble,
        isHero: !!r.isHero,
        u: idx / roster.length,
        speed: 0.028 + (idx % 3) * 0.002
      };
      walkers.push(item);
      if (r.isHero) heroWalker = item;
    });
  }

  function tick(now) {
    if (!active) return;
    rafId = requestAnimationFrame(tick);
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    if (paused) return;

    /* 主角揮手計時：每過幾秒停下來抬頭向鏡頭揮揮手！ */
    if (heroWalker) {
      if (waveRemain > 0) {
        waveRemain -= dt;
        if (waveRemain <= 0) {
          heroWalker.el.classList.remove("waving");
          heroWalker.el.classList.add("walking");
          heroWalker.bubble.classList.remove("show");
          waveCooldown = 3.8 + Math.random() * 2.2;
        }
      } else {
        waveCooldown -= dt;
        if (waveCooldown <= 0) {
          waveRemain = 2.6;
          heroWalker.el.classList.remove("walking");
          heroWalker.el.classList.add("waving");
          heroWalker.bubble.textContent = WAVE_LINES[waveLineIdx % WAVE_LINES.length];
          waveLineIdx++;
          heroWalker.bubble.classList.add("show");
        }
      }
    }

    walkers.forEach((w) => {
      const isWavingHero = w.isHero && waveRemain > 0;
      if (!isWavingHero) {
        w.u = (w.u + w.speed * dt) % 1;
      }
      const pos = rectOrbitPos(w.u);
      w.el.style.left = pos.x.toFixed(2) + "%";
      w.el.style.top = pos.y.toFixed(2) + "%";
      w.el.style.zIndex = String(w.isHero ? 30 : Math.round(pos.y));
      if (!isWavingHero) {
        w.ch.classList.toggle("faceRight", pos.dir > 0);
      }
    });
  }

  function show() {
    const layer = $("awardBackdrop");
    if (!layer) return;
    if (!active) {
      buildWalkers();
      layer.hidden = false;
      active = true;
      lastT = 0;
      waveCooldown = 1.6;
      waveRemain = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function hideIfClosed() {
    const certOpen = !$("certOverlay").hidden;
    const repOpen = !$("reportOverlay").hidden;
    if (certOpen || repOpen) return;
    active = false;
    cancelAnimationFrame(rafId);
    const layer = $("awardBackdrop");
    if (layer) {
      layer.hidden = true;
      layer.innerHTML = "";
    }
  }

  return { show, hideIfClosed };
})();
