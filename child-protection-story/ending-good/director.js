"use strict";

/* =========================================================================
   善結局 60 秒電影導演腳本（空拍感、戲劇破曉、湧出感謝、抬頭看彩虹、12人空拍圈圈舞、煙火大慶典）
   0–10s   Act 1：暴風雨散去，第一道破曉金光灑落，主角站穩笑容
   10–22s  Act 2：10 位同學、朋友與家人湧出來，冒出滿滿感謝與溫暖泡泡
   22–34s  Act 3：全員一起抬頭看天空，雙層大彩虹與守護星光天燈升空
   34–50s  Act 4：空拍機起飛俯視廣場！12 位同學朋友家人手牽手開開心心跳圈圈舞
   50–60s  Act 5：高空煙火盛開、彩帶漫天，歡呼「我們守護住了所有！」→ 進獎狀與分析系統
   ========================================================================= */
(function () {
  const DURATION = 60000;
  const params = new URLSearchParams(location.search);
  const isEmbedded = window.parent !== window;

  let payload = {
    hero: params.get("hero") === "qing" ? "qing" : "yu",
    sound: true,
    guarded: [
      "守住自己：個資與照片不外洩",
      "守住同學：不偷拍、陪同學求助",
      "守住家人：識破詐騙與保護支付"
    ]
  };

  /* 畫面正中央一段一段呈現的溫馨敘事詩（呼應壞結局，貼近學生閱讀能力） */
  const POEMS = [
    {
      at: 0,
      text: "那幾天，手機一直響，\n陌生人的話、起鬨的聲音，讓人好緊張。\n但你沒有被拉進漩渦——\n你停下來，看清楚，保護了自己。"
    },
    {
      at: 10,
      text: "這次湧過來的，不是眼淚和責怪，\n而是同學、朋友和家人的笑容。\n「謝謝你沒偷拍我發抖影。」\n「謝謝你陪我去找大人。」"
    },
    {
      at: 22,
      text: "大家肩並肩，一起抬頭看天空，\n烏雲散開了，大彩虹就在頭頂。\n守住個資、守住界線、守住彼此，\n原來這就是長大的勇氣。"
    },
    {
      at: 34,
      text: "鏡頭飛上高空，看見我們圍成一個大圓圈，\n手牽著手，開開心心跳起圈圈舞！\n笑聲在整個小鎮上空迴盪——\n因為我們守護住了所有！"
    },
    {
      at: 50,
      text: "煙火在晴空下盛開，\n每一個你守護的人，都平平安安。\n帶著這份力量走回每一天——\n你真的很棒！"
    }
  ];

  let elapsed = 0;
  let lastNow = 0;
  let rafId = 0;
  let paused = false;
  let finished = false;
  let curAct = 0;
  let curPoemIdx = -1;
  let finalFired = false;
  let orbitAngle = 0;
  let circleDancers = [];

  const cinema = document.getElementById("cinema");
  const centerPoem = document.getElementById("centerPoem");
  const finalJoy = document.getElementById("finalJoy");
  const timeFill = document.getElementById("timeFill");
  const timeLabel = document.getElementById("timeLabel");
  const pauseBtn = document.getElementById("pauseBtn");
  const soundBtn = document.getElementById("soundBtn");
  const skipBtn = document.getElementById("skipBtn");
  const sunBeams = document.getElementById("sunBeams");
  const skySun = document.getElementById("skySun");
  const rainbow = document.getElementById("rainbow");
  const dawnHero = document.getElementById("dawnHero");
  const shatterBurst = document.getElementById("shatterBurst");
  const cheerSurge = document.getElementById("cheerSurge");
  const goodIconSwirl = document.getElementById("goodIconSwirl");
  const goodPhones = document.getElementById("goodPhones");
  const aerialStage = document.getElementById("aerialStage");
  const circleDancersBox = document.getElementById("circleDancers");
  const centerAngel = document.getElementById("centerAngel");
  const fxLayer = document.getElementById("fxLayer");

  function post(type, extra) {
    if (!isEmbedded || !window.parent) return;
    try {
      window.parent.postMessage(Object.assign({ type }, extra || {}), "*");
    } catch (e) {}
  }

  function showPoem(idx) {
    if (curPoemIdx === idx || !POEMS[idx]) return;
    curPoemIdx = idx;
    centerPoem.classList.add("swap");
    setTimeout(() => {
      centerPoem.textContent = POEMS[idx].text;
      centerPoem.classList.remove("swap");
    }, 260);
  }

  function buildAllActors() {
    const heroKey = payload.hero === "qing" ? "qing" : "yu";
    const otherKey = heroKey === "yu" ? "qing" : "yu";
    const mateKey = heroKey === "yu" ? "azhe" : "xiaoan";
    const heroName = heroKey === "yu" ? "小宇" : "小晴";
    const otherName = heroKey === "yu" ? "小晴" : "小宇";
    const mateName = heroKey === "yu" ? "阿哲" : "小安";

    /* 1. 破曉主角（放大 1.75 倍突顯開心表情！） */
    dawnHero.innerHTML = "";
    dawnHero.appendChild(makeChar(heroKey, "happy", 1.75, 0));

    /* 2. 四面八方湧出的 10 位感謝角色 */
    cheerSurge.innerHTML = "";
    const cheerers = [
      { key: mateKey, sx: -12, sy: 30, tx: 16, ty: 32, sc: .9, msg: "「謝謝你陪我找老師，我現在晚上有飯吃了！」" },
      { key: "bin", sx: 112, sy: 28, tx: 84, ty: 30, sc: .9, msg: "「謝謝你沒偷拍我發抖影，還拿衛生紙給我！」" },
      { key: "mom", sx: -12, sy: 76, tx: 17, ty: 76, sc: .94, msg: "「幸好你沒裝黃菓，家裡的手機支付好安全♥」" },
      { key: "dad", sx: 112, sy: 76, tx: 83, ty: 76, sc: .94, msg: "「全家福沒寫住址，爸爸好放心！」" },
      { key: "fen", sx: -10, sy: 54, tx: 10, ty: 55, sc: .84, msg: "「你沒有被紅菓短影片騙到，超冷靜的！」" },
      { key: "jun", sx: 110, sy: 54, tx: 90, ty: 55, sc: .84, msg: "「大家一起站出來，群組起鬨就停了！」" },
      { key: "teacher", sx: 26, sy: 114, tx: 30, ty: 84, sc: .88, msg: "「懂得截圖封鎖又找大人，老師以你為榮！」" },
      { key: otherKey, sx: 74, sy: 114, tx: 70, ty: 84, sc: .88, msg: "「" + heroName + "，還好我們互相提醒！」" },
      { key: "sister", sx: 28, sy: -14, tx: 30, ty: 20, sc: .78, msg: heroKey === "yu" ? "「哥哥保護了我，沒有告訴陌生人！」" : "「姐姐保護了我，沒有告訴陌生人！」" },
      { key: "ya", sx: 72, sy: -14, tx: 70, ty: 20, sc: .82, msg: "「天空放晴了，大家一起去看彩虹！」" }
    ];
    cheerers.forEach((c) => {
      const slot = document.createElement("div");
      slot.className = "cheerSlot";
      slot.style.left = c.sx + "%";
      slot.style.top = c.sy + "%";
      slot.style.setProperty("--sc", String(c.sc));
      slot.dataset.tx = String(c.tx);
      slot.dataset.ty = String(c.ty);
      const b = document.createElement("div");
      b.className = "thankBubble";
      b.textContent = c.msg;
      const ch = makeChar(c.key, "happy", 0.78, 0);
      if (c.tx < 50) ch.classList.add("faceRight");
      slot.append(b, ch);
      cheerSurge.appendChild(slot);
    });

    /* 3. Act 3：圍著主角發愛心與讚的旋轉特效 ＋ 6 支飛進來的守護事蹟手機 */
    goodIconSwirl.innerHTML = "";
    const praiseIcons = [
      ["♥ 好棒！", "heart"], ["👍 讚爆", "like"], ["★ 守護成功", "star"],
      ["♥ 謝謝你", "heart"], ["👍 超冷靜", "like"]
    ];
    for (let i = 0; i < 20; i++) {
      const [label, cls] = praiseIcons[i % praiseIcons.length];
      const sp = document.createElement("span");
      sp.className = "joyIcon " + cls;
      sp.textContent = label;
      sp.style.setProperty("--ang", (i * 18) + "deg");
      sp.style.setProperty("--dur", (2.6 + (i % 4) * 0.4) + "s");
      sp.style.setProperty("--del", (-i * 0.2) + "s");
      goodIconSwirl.appendChild(sp);
    }

    goodPhones.innerHTML = "";
    const defaultDeeds = [
      "查帳號識破假照片，截圖封鎖陌生人",
      "拒絕跟風紅菓短影片，守住門牌與校名",
      "拒絕安裝黃菓與可疑權限，守住手機支付",
      "刪掉偷拍影片，保護同學的臉與肖像權",
      "陪同學找老師與 113，不自己一個人硬扛",
      "站出來說不要，成功制止群組起鬨霸凌"
    ];
    const deeds = (payload.guarded && payload.guarded.length
      ? payload.guarded.concat(defaultDeeds)
      : defaultDeeds
    ).slice(0, 6);
    const phoneSpots = [
      { sx: -620, sy: -260, tx: -305, ty: -115, sr: -30, tr: -10, sc: .92, app: "✓ 守護自己", tag: "個資完全守住" },
      { sx: 620, sy: -260, tx: 305, ty: -115, sr: 30, tr: 10, sc: .92, app: "✓ 識破陷阱", tag: "不被紅菓帶風向" },
      { sx: -640, sy: 210, tx: -325, ty: 118, sr: -24, tr: 9, sc: .92, app: "✓ 守護家人", tag: "手機支付超安全" },
      { sx: 640, sy: 210, tx: 325, ty: 118, sr: 24, tr: -9, sc: .92, app: "✓ 守護同學", tag: "尊重肖像不偷拍" },
      { sx: -240, sy: -500, tx: -165, ty: -185, sr: -16, tr: -5, sc: .82, app: "✓ 勇於求助", tag: "信任大人來幫忙" },
      { sx: 240, sy: -500, tx: 165, ty: -185, sr: 16, tr: 5, sc: .82, app: "✓ 制止霸凌", tag: "全班都感謝你" }
    ];
    phoneSpots.forEach((p, idx) => {
      const el = document.createElement("div");
      el.className = "gPhone";
      el.style.setProperty("--sx", p.sx + "px");
      el.style.setProperty("--sy", p.sy + "px");
      el.style.setProperty("--tx", p.tx + "px");
      el.style.setProperty("--ty", p.ty + "px");
      el.style.setProperty("--sr", p.sr + "deg");
      el.style.setProperty("--tr", p.tr + "deg");
      el.style.setProperty("--sc", String(p.sc));
      el.innerHTML =
        '<div class="gpHeader"><span>' + p.app + '</span><span>★</span></div>' +
        '<div class="gpBody">' +
          '<div class="gpDeed">✓ ' + deeds[idx] + "</div>" +
          '<div class="gpBadge">' + p.tag + "</div>" +
          '<div class="gpPraise"><span>♥ 999+</span><span>👍 讚爆</span></div>' +
        "</div>";
      goodPhones.appendChild(el);
    });

    /* 4. 空拍俯視：12 人大圓圈舞者 */
    circleDancersBox.innerHTML = "";
    circleDancers = [];
    const dancers = [
      [heroKey, heroName], [otherKey, otherName], [mateKey, mateName],
      ["fen", "小芬"], ["jun", "阿俊"], ["mei", "小美"],
      ["bin", "阿彬"], ["ya", "小雅"], ["teacher", "老師"],
      ["mom", "媽媽"], ["dad", "爸爸"], ["sister", "妹妹"]
    ];
    dancers.forEach(([key, name], idx) => {
      const wrap = document.createElement("div");
      wrap.className = "dancer";
      const ch = makeChar(key, "happy", 0.76, 0);
      const tag = document.createElement("span");
      tag.className = "dTag";
      tag.textContent = name;
      wrap.append(ch, tag);
      circleDancersBox.appendChild(wrap);
      circleDancers.push({ el: wrap, ch, baseAngle: (idx / dancers.length) * Math.PI * 2 });
    });

    centerAngel.innerHTML = "";
    centerAngel.appendChild(makeChar("god", "happy", 0.96, 0));

    /* 5. 彩帶與高空煙火 */
    fxLayer.innerHTML = "";
    const colors = ["#ff5d8f", "#ffd60a", "#57cc7a", "#38bdf8", "#a78bfa", "#ff8c42"];
    for (let i = 0; i < 42; i++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.left = (Math.random() * 100) + "%";
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dur", (2.8 + Math.random() * 2.6) + "s");
      c.style.animationDelay = (-Math.random() * 4) + "s";
      fxLayer.appendChild(c);
    }
    const fwPos = [
      [18, 22, "#ffd60a", 0], [82, 20, "#ff5d8f", 0.5],
      [32, 16, "#57cc7a", 1.0], [68, 26, "#38bdf8", 1.4],
      [50, 14, "#ffd60a", 1.8]
    ];
    fwPos.forEach(([x, y, col, del]) => {
      const f = document.createElement("span");
      f.className = "firework";
      f.style.left = x + "%";
      f.style.top = y + "%";
      f.style.setProperty("--fw", col);
      f.style.animationDelay = del + "s";
      fxLayer.appendChild(f);
    });
  }

  function updateCircleOrbit(dt) {
    orbitAngle += dt * 0.00145; /* 歡快空拍大圓圈舞轉動 */
    const rx = Math.min(310, window.innerWidth * 0.38);
    const ry = Math.min(135, window.innerHeight * 0.20);
    circleDancers.forEach((d) => {
      const a = d.baseAngle + orbitAngle;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * ry;
      const depth = (Math.sin(a) + 1) / 2;
      const scale = 0.68 + depth * 0.38;
      d.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(2)})`;
      d.el.style.zIndex = String(10 + Math.round(depth * 24));
      d.ch.classList.toggle("faceRight", Math.sin(a) < 0);
    });
  }

  function enterAct(act) {
    if (curAct === act) return;
    curAct = act;
    cinema.dataset.act = String(act);

    if (act === 1) {
      /* 0–10s：破曉金光灑落、星光震波散去陰霾 */
      GoodFilmSfx.startMusic("warm");
      setTimeout(() => {
        if (finished) return;
        shatterBurst.classList.add("boom");
        sunBeams.classList.add("show");
        skySun.classList.add("show");
        GoodFilmSfx.sparkle();
      }, 1400);
    } else if (act === 2) {
      /* 10–22s：10 位同學朋友與家人從四周湧出感謝！ */
      const slots = [...cheerSurge.querySelectorAll(".cheerSlot")];
      slots.forEach((slot, i) => {
        setTimeout(() => {
          if (finished) return;
          slot.style.left = slot.dataset.tx + "%";
          slot.style.top = slot.dataset.ty + "%";
          slot.classList.add("in");
          setTimeout(() => {
            if (!finished) slot.classList.add("talk");
          }, 600);
        }, 250 + i * 780);
      });
      GoodFilmSfx.sparkle();
    } else if (act === 3) {
      /* 22–34s：大家一起抬頭看彩虹，同時每支手機飛進來圍著主角發愛心與讚！ */
      rainbow.classList.add("show");
      cheerSurge.classList.add("lookUp");
      dawnHero.classList.add("lookUp");
      goodIconSwirl.classList.add("show");
      goodPhones.classList.add("show");
      GoodFilmSfx.sparkle();
      const phones = [...goodPhones.querySelectorAll(".gPhone")];
      phones.forEach((ph, i) => {
        setTimeout(() => {
          if (finished) return;
          ph.classList.add("in");
          GoodFilmSfx.sparkle();
        }, 250 + i * 950);
      });
    } else if (act === 4) {
      /* 34–50s：空拍機起飛！高空鳥瞰 12 人手牽手跳圈圈舞！ */
      dawnHero.classList.add("hide");
      cheerSurge.classList.add("hide");
      goodIconSwirl.classList.remove("show");
      goodPhones.querySelectorAll(".gPhone").forEach((ph) => ph.classList.add("liftOut"));
      aerialStage.classList.add("show");
      centerAngel.classList.add("show");
      fxLayer.classList.add("show");
      GoodFilmSfx.startMusic("dance");
      GoodFilmSfx.fanfare();
    } else if (act === 5) {
      /* 50–60s：煙火盛開與最終歡呼 */
      GoodFilmSfx.fanfare();
    }
  }

  function finishFilm() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    GoodFilmSfx.stopMusic();
    post("good-film-done");
  }

  function tick(now) {
    if (finished) return;
    rafId = requestAnimationFrame(tick);
    const dt = lastNow ? Math.min(100, now - lastNow) : 0;
    lastNow = now;
    if (paused) return;

    elapsed = Math.min(DURATION, elapsed + dt);
    const sec = elapsed / 1000;
    timeFill.style.width = ((elapsed / DURATION) * 100).toFixed(2) + "%";
    timeLabel.textContent = Math.floor(sec) + "s / 60s";

    let pIdx = 0;
    for (let i = 0; i < POEMS.length; i++) {
      if (sec >= POEMS[i].at) pIdx = i;
    }
    if (sec < 55.5) showPoem(pIdx);

    if (sec < 10) enterAct(1);
    else if (sec < 22) enterAct(2);
    else if (sec < 34) enterAct(3);
    else if (sec < 50) enterAct(4);
    else enterAct(5);

    if (curAct >= 4) updateCircleOrbit(dt);

    if (sec >= 55.5 && !finalFired) {
      finalFired = true;
      finalJoy.classList.add("show");
      centerPoem.style.opacity = "0";
      GoodFilmSfx.sparkle();
    }
    if (elapsed >= DURATION) finishFilm();
  }

  function startPlayback() {
    buildAllActors();
    GoodFilmSfx.setEnabled(payload.sound !== false);
    soundBtn.textContent = "音效：" + (GoodFilmSfx.isEnabled() ? "開" : "關");
    elapsed = 0;
    lastNow = 0;
    curAct = 0;
    curPoemIdx = -1;
    finalFired = false;
    finished = false;
    post("good-film-started");
    rafId = requestAnimationFrame(tick);
  }

  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    cinema.classList.toggle("paused", paused);
    pauseBtn.textContent = paused ? "繼續動畫" : "暫停動畫";
    if (paused) GoodFilmSfx.stopMusic();
    else if (GoodFilmSfx.isEnabled()) GoodFilmSfx.startMusic(curAct >= 4 ? "dance" : "warm");
  });

  soundBtn.addEventListener("click", () => {
    const next = !GoodFilmSfx.isEnabled();
    GoodFilmSfx.setEnabled(next);
    soundBtn.textContent = "音效：" + (next ? "開" : "關");
    if (next) GoodFilmSfx.startMusic(curAct >= 4 ? "dance" : "warm");
  });

  skipBtn.addEventListener("click", () => {
    finishFilm();
  });

  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || !e.data || e.data.type !== "good-film-start") return;
    payload = Object.assign(payload, e.data);
    startPlayback();
  });

  if (isEmbedded) {
    post("good-film-ready");
    setTimeout(() => { if (curAct === 0 && !finished) startPlayback(); }, 1500);
  } else {
    const sw = document.createElement("button");
    sw.type = "button";
    const syncSw = () => { sw.textContent = "切換主角：" + (payload.hero === "qing" ? "小晴（女）" : "小宇（男）"); };
    syncSw();
    sw.addEventListener("click", () => {
      cancelAnimationFrame(rafId);
      payload.hero = payload.hero === "qing" ? "yu" : "qing";
      syncSw();
      sunBeams.classList.remove("show");
      skySun.classList.remove("show");
      rainbow.classList.remove("show");
      shatterBurst.classList.remove("boom");
      dawnHero.classList.remove("hide", "lookUp");
      cheerSurge.classList.remove("hide", "lookUp");
      goodIconSwirl.classList.remove("show");
      goodPhones.classList.remove("show");
      aerialStage.classList.remove("show");
      centerAngel.classList.remove("show");
      fxLayer.classList.remove("show");
      finalJoy.classList.remove("show");
      centerPoem.style.opacity = "";
      startPlayback();
    });
    document.getElementById("cinemaBar").insertBefore(sw, skipBtn);
    startPlayback();
  }
})();
