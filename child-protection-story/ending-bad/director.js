"use strict";

/* =========================================================================
   壞結局 60 秒電影導演腳本（重製電影版）
   0–20s   Act 1：大量角色湧出（帶眼淚與抱怨訊息泡泡），主角開始在中央旋轉
   20–34s  Act 2：讚、愛心、分享、推從四面八方旋轉捲進主角背後，手機一隻一隻飛進來（螢幕全是恐怖短影音與外洩個資）
   34–48s  Act 3：家裡的床在空中旋轉、棉被在空中飛舞 → 緊緊捆住主角 → 拖進漩渦最中間
   48–56s  Act 4：惡魔大臉張開大嘴巴 → 吞掉主角與所有畫面 → 嘴巴閤起來 → 露出奸笑！
   56–60s  Act 5：暖光收尾反思 → 自動進入獎狀與行為分析系統（隨時可跳過）
   ========================================================================= */
(function () {
  const DURATION = 60000;
  const params = new URLSearchParams(location.search);
  const isEmbedded = window.parent !== window;

  let payload = {
    hero: params.get("hero") === "qing" ? "qing" : "yu",
    donkey: 4,
    sound: true,
    badChoices: [
      { title: "紅菓跟風拍短影片", label: "連門牌與定位一起上傳", platform: "紅菓" },
      { title: "裝了黃菓極速版", label: "把簡訊與無障礙權限全按允許", platform: "黃菓" },
      { title: "偷拍同學出糗發抖影", label: "加特效上傳衝觀看數", platform: "抖影" },
      { title: "答應陌生人去見面", label: "沒有告訴大人", platform: "UNE" }
    ]
  };

  /* 畫面正中央一段一段呈現的敘事詩（貼近學生閱讀能力） */
  const POEMS = [
    {
      at: 0,
      text: "一開始，只是滑了一下手機，\n覺得好玩，覺得沒關係。\n按下分享、按下允許，\n卻沒發現——腳下已經開始旋轉下墜。"
    },
    {
      at: 10,
      text: "同學的眼淚、家人的擔心，\n一句一句從四面八方湧過來。\n「為什麼拍我發抖影？」\n「為什麼不告訴大人？」"
    },
    {
      at: 20,
      text: "讚、愛心、分享、推，越轉越快，\n一支又一支手機朝你飛來。\n紅菓短影音洩漏了校名與住址，\n黃菓在背景偷走了家裡的手機支付。"
    },
    {
      at: 34,
      text: "讚和通知停不下來，\n手機螢幕一個接一個逼近你。\n越怕被罵、越不敢說出口，\n就越被拖進漩渦的最中間。"
    },
    {
      at: 48,
      text: "深淵的底部，惡魔張開了大嘴，\n吞掉手機，吞掉秘密，也吞掉孤單的你。\n嘴巴閤起來的那一刻——\n它露出了得意的奸笑。"
    }
  ];

  let elapsed = 0;
  let lastNow = 0;
  let rafId = 0;
  let paused = false;
  let finished = false;
  let curAct = 0;
  let curPoemIdx = -1;
  let bindFired = false;
  let swallowFired = false;
  let chompFired = false;
  let smirkFired = false;
  let reflectFired = false;
  let pingTimer = 0;

  const cinema = document.getElementById("cinema");
  const centerPoem = document.getElementById("centerPoem");
  const finalReflection = document.getElementById("finalReflection");
  const timeFill = document.getElementById("timeFill");
  const timeLabel = document.getElementById("timeLabel");
  const pauseBtn = document.getElementById("pauseBtn");
  const soundBtn = document.getElementById("soundBtn");
  const skipBtn = document.getElementById("skipBtn");
  const fallingHero = document.getElementById("fallingHero");
  const crowdSurge = document.getElementById("crowdSurge");
  const iconSwirlLayer = document.getElementById("iconSwirlLayer");
  const flyingPhones = document.getElementById("flyingPhones");
  const demonFace = document.getElementById("demonFace");

  function post(type, extra) {
    if (!isEmbedded || !window.parent) return;
    try {
      window.parent.postMessage(Object.assign({ type }, extra || {}), "*");
    } catch (e) {}
  }

  function triggerShake(hard) {
    cinema.classList.remove("shake", "hardShake");
    void cinema.offsetWidth;
    cinema.classList.add(hard ? "hardShake" : "shake");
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
    const mateKey = heroKey === "yu" ? "azhe" : "xiaoan";
    const otherKey = heroKey === "yu" ? "qing" : "yu";

    /* 1. 中央旋轉的主角（放大 1.75 倍突顯驚恐表情！） */
    fallingHero.innerHTML = "";
    fallingHero.appendChild(makeChar(heroKey, "scared", 1.75, Math.min(4, Math.max(2, payload.donkey || 4))));

    /* 2. 前 20 秒湧出來的大量角色與抱怨泡泡 */
    crowdSurge.innerHTML = "";
    const dynamicMsgs = (payload.badChoices || []).map((c) =>
      "「你剛才竟然" + (c.label || "這樣選") + "……害到大家了！」"
    );
    const complainers = [
      { key: mateKey, sx: -12, sy: 26, tx: 15, ty: 28, sc: .88, msg: "「我只告訴你一個人……為什麼還是沒人幫我？」" },
      { key: "bin", sx: 112, sy: 24, tx: 85, ty: 26, sc: .88, msg: "「你為什麼偷拍我出糗發抖影！大家都在笑我！」" },
      { key: "mom", sx: -12, sy: 76, tx: 16, ty: 74, sc: .92, msg: "「家裡的手機支付一直被黃菓盜刷，你怎麼沒說？」" },
      { key: "dad", sx: 112, sy: 76, tx: 84, ty: 74, sc: .92, msg: "「陌生人竟然知道我們家住哪、幾點不在家！」" },
      { key: "fen", sx: -10, sy: 50, tx: 10, ty: 52, sc: .82, msg: dynamicMsgs[0] || "「那張照片被你轉傳到別班，害他哭了一整天！」" },
      { key: "jun", sx: 110, sy: 50, tx: 90, ty: 52, sc: .82, msg: dynamicMsgs[1] || "「你照紅菓短影片拍門牌，陌生人都找來了！」" },
      { key: "teacher", sx: 26, sy: 114, tx: 29, ty: 84, sc: .86, msg: "「遇到威脅和偷拍，為什麼不第一時間找老師？」" },
      { key: otherKey, sx: 74, sy: 114, tx: 71, ty: 84, sc: .86, msg: dynamicMsgs[2] || "「我一直傳訊息問你還好嗎，你怎麼都不回……」" },
      { key: "sister", sx: 28, sy: -14, tx: 30, ty: 20, sc: .76, msg: "「陌生人怎麼知道我放學幾點接送……我好怕！」" },
      { key: "grandma", sx: 72, sy: -14, tx: 70, ty: 20, sc: .80, msg: "「冒充家人的詐騙訊息，怎麼把驗證碼給出去了？」" }
    ];
    complainers.forEach((c) => {
      const slot = document.createElement("div");
      slot.className = "surgeSlot";
      slot.style.left = c.sx + "%";
      slot.style.top = c.sy + "%";
      slot.style.setProperty("--sc", String(c.sc));
      slot.dataset.tx = String(c.tx);
      slot.dataset.ty = String(c.ty);
      const b = document.createElement("div");
      b.className = "complainBubble";
      b.textContent = c.msg;
      const ch = makeChar(c.key, "scared", 0.78, 0);
      if (c.tx < 50) ch.classList.add("faceRight");
      slot.append(b, ch);
      slot.insertAdjacentHTML("beforeend", '<i class="tearDot l"></i><i class="tearDot r"></i>');
      crowdSurge.appendChild(slot);
    });

    /* 3. 讚、愛心、分享、推 從外面旋轉捲進主角背後 */
    iconSwirlLayer.innerHTML = "";
    const iconTypes = [
      ["👍 讚 +999", "like"], ["♥ 愛心 2.4萬", "heart"], ["↗ 分享 4,820", "share"], ["↻ 推爆", "boost"]
    ];
    for (let i = 0; i < 20; i++) {
      const [label, cls] = iconTypes[i % iconTypes.length];
      const sp = document.createElement("span");
      sp.className = "swirlIcon " + cls;
      sp.textContent = label;
      sp.style.setProperty("--ang", (i * 18) + "deg");
      sp.style.setProperty("--dur", (2.6 + (i % 4) * 0.45) + "s");
      sp.style.setProperty("--del", (-i * 0.22) + "s");
      iconSwirlLayer.appendChild(sp);
    }

    /* 4. 一支一支從周遭飛進來的手機（螢幕上是恐怖短影音與洩漏個資） */
    flyingPhones.innerHTML = "";
    const phoneSpecs = [
      { sx: -620, sy: -320, tx: -300, ty: -145, sr: -35, tr: -12, sc: .92, app: "紅菓短影片", vis: "▶ 校服＋家門口開箱\n門牌・定位全曝光！", leak: "陌生人：我知道你住哪！", bar: "♥ 1.8萬" },
      { sx: 620, sy: -300, tx: 300, ty: -140, sr: 35, tr: 12, sc: .92, app: "黃菓・背景偷刷", vis: "⚠ 行動支付盜刷\n-$1,980 / -$3,500", leak: "簡訊驗證碼已被背景讀取", bar: "餘額不足" },
      { sx: -640, sy: 260, tx: -310, ty: 145, sr: -28, tr: 10, sc: .94, app: "抖影・熱門嘲笑", vis: "▶ 偷拍同學哭臉\n搞笑濾鏡瘋傳中", leak: "同學臉孔與校名全曝光", bar: "↗ 轉傳 3,410" },
      { sx: 640, sy: 260, tx: 310, ty: 145, sr: 28, tr: -10, sc: .94, app: "UNE・威脅私訊", vis: "⚠ 明天放學後門見\n不來就傳給全班！", leak: "聊天紀錄已被陌生人截圖", bar: "99+ 未讀" },
      { sx: 0, sy: -520, tx: -120, ty: -195, sr: -18, tr: -6, sc: .82, app: "小紅薯・假禮包", vis: "🎁 免費點數陷阱\n姓名地址已送出", leak: "個資外洩・陌生來電狂響", bar: "已收不回" },
      { sx: 0, sy: 520, tx: 125, ty: 195, sr: 18, tr: 6, sc: .82, app: "脆・八卦轉發", vis: "🔥 小鎮八卦站\n快看這張截圖！", leak: "全校群組都在瘋狂轉傳", bar: "↻ 推 9,120" }
    ];
    phoneSpecs.forEach((p) => {
      const el = document.createElement("div");
      el.className = "flyPhone";
      el.style.setProperty("--sx", p.sx + "px");
      el.style.setProperty("--sy", p.sy + "px");
      el.style.setProperty("--tx", p.tx + "px");
      el.style.setProperty("--ty", p.ty + "px");
      el.style.setProperty("--sr", p.sr + "deg");
      el.style.setProperty("--tr", p.tr + "deg");
      el.style.setProperty("--sc", String(p.sc));
      el.innerHTML =
        '<div class="fpHead"><span>' + p.app + '</span><span>● REC</span></div>' +
        '<div class="fpScreen">' +
          '<div class="fpVisual">' + p.vis.replace(/\n/g, "<br>") + "</div>" +
          '<div class="fpLeak">' + p.leak + "</div>" +
          '<div class="fpBar"><span>' + p.bar + "</span><span>無法收回</span></div>" +
        "</div>";
      flyingPhones.appendChild(el);
    });
  }

  function enterAct(act) {
    if (curAct === act) return;
    curAct = act;
    cinema.dataset.act = String(act);

    if (act === 1) {
      /* 0–20s：主角開始旋轉，大量角色分批湧出抱怨！ */
      fallingHero.className = "spinSlow";
      BadFilmSfx.startDrone();
      BadFilmSfx.setDronePitch(76);
      const slots = [...crowdSurge.querySelectorAll(".surgeSlot")];
      slots.forEach((slot, i) => {
        setTimeout(() => {
          if (finished) return;
          slot.style.left = slot.dataset.tx + "%";
          slot.style.top = slot.dataset.ty + "%";
          slot.classList.add("in");
          setTimeout(() => {
            if (!finished) {
              slot.classList.add("talk");
              BadFilmSfx.ping(680 + (i % 5) * 90, 0.13);
            }
          }, 650);
        }, 550 + i * 1150);
      });
    } else if (act === 2) {
      /* 20–34s：抱怨群淡出，讚愛心分享推旋轉捲進主角背後＋手機一隻一隻飛進來！ */
      crowdSurge.classList.add("fadeOut");
      fallingHero.className = "spinFast";
      iconSwirlLayer.classList.add("show");
      flyingPhones.classList.add("show");
      triggerShake(false);
      BadFilmSfx.setDronePitch(96);
      const phones = [...flyingPhones.querySelectorAll(".flyPhone")];
      phones.forEach((ph, i) => {
        setTimeout(() => {
          if (finished) return;
          ph.classList.add("in");
          BadFilmSfx.ping(860 + i * 75, 0.16);
          if (i % 2 === 1) triggerShake(false);
        }, 350 + i * 1400);
      });
    } else if (act === 3) {
      /* 34–48s：漩渦加速旋轉，將主角與四周手機一路拖進深淵最中間 */
      fallingHero.className = "boundDrag";
      BadFilmSfx.setDronePitch(112);
      triggerShake(false);
    } else if (act === 4) {
      /* 48–56s：惡魔大臉張開大嘴巴 → 吞掉主角與所有畫面 → 閤嘴 → 奸笑！ */
      demonFace.classList.add("show");
      BadFilmSfx.setDronePitch(48);
      triggerShake(false);
    } else if (act === 5) {
      /* 56–60s：暖光反思收尾 */
      finalReflection.classList.add("show");
      centerPoem.style.opacity = "0";
      BadFilmSfx.stopDrone();
      BadFilmSfx.gentleChime();
    }
  }

  function finishFilm() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    BadFilmSfx.stopDrone();
    post("bad-film-done");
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

    /* 敘事詩段落切換 */
    let pIdx = 0;
    for (let i = 0; i < POEMS.length; i++) {
      if (sec >= POEMS[i].at) pIdx = i;
    }
    if (sec < 56.2) showPoem(pIdx);

    /* 五大幕推進 */
    if (sec < 20) enterAct(1);
    else if (sec < 34) {
      enterAct(2);
      pingTimer += dt;
      if (pingTimer > 1250) {
        pingTimer = 0;
        BadFilmSfx.ping(740 + Math.random() * 380, 0.12);
      }
    } else if (sec < 48) {
      enterAct(3);
      if (sec >= 40.5 && !bindFired) {
        bindFired = true;
        triggerShake(false);
      }
    } else if (sec < 56.4) {
      enterAct(4);
      /* 50.2s：主角與所有手機全部吸入惡魔大嘴！ */
      if (sec >= 50.2 && !swallowFired) {
        swallowFired = true;
        fallingHero.classList.add("swallowed");
        flyingPhones.querySelectorAll(".flyPhone").forEach((ph) => ph.classList.add("suck"));
        iconSwirlLayer.classList.remove("show");
      }
      /* 52.0s：惡魔嘴巴重擊閤起來（CHOMP!） */
      if (sec >= 52.0 && !chompFired) {
        chompFired = true;
        demonFace.classList.add("chomp");
        triggerShake(true);
        BadFilmSfx.chompImpact();
      }
      /* 53.3s：惡魔閤嘴後露出奸笑（SMIRK!） */
      if (sec >= 53.3 && !smirkFired) {
        smirkFired = true;
        demonFace.classList.remove("chomp");
        demonFace.classList.add("smirk");
        BadFilmSfx.evilSmirk();
      }
    } else {
      if (!reflectFired) {
        reflectFired = true;
        enterAct(5);
      }
    }

    if (elapsed >= DURATION) finishFilm();
  }

  function startPlayback() {
    buildAllActors();
    BadFilmSfx.setEnabled(payload.sound !== false);
    soundBtn.textContent = "音效：" + (BadFilmSfx.isEnabled() ? "開" : "關");
    elapsed = 0;
    lastNow = 0;
    curAct = 0;
    curPoemIdx = -1;
    bindFired = false;
    swallowFired = false;
    chompFired = false;
    smirkFired = false;
    reflectFired = false;
    finished = false;
    post("bad-film-started");
    rafId = requestAnimationFrame(tick);
  }

  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    cinema.classList.toggle("paused", paused);
    pauseBtn.textContent = paused ? "繼續動畫" : "暫停動畫";
    if (paused) BadFilmSfx.stopDrone();
    else if (BadFilmSfx.isEnabled() && curAct < 5) BadFilmSfx.startDrone();
  });

  soundBtn.addEventListener("click", () => {
    const next = !BadFilmSfx.isEnabled();
    BadFilmSfx.setEnabled(next);
    soundBtn.textContent = "音效：" + (next ? "開" : "關");
  });

  skipBtn.addEventListener("click", () => {
    finishFilm();
  });

  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || !e.data || e.data.type !== "bad-film-start") return;
    payload = Object.assign(payload, e.data);
    startPlayback();
  });

  if (isEmbedded) {
    post("bad-film-ready");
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
      crowdSurge.classList.remove("fadeOut");
      iconSwirlLayer.classList.remove("show");
      flyingPhones.classList.remove("show");
      demonFace.classList.remove("show", "chomp", "smirk");
      finalReflection.classList.remove("show");
      centerPoem.style.opacity = "";
      startPlayback();
    });
    document.getElementById("cinemaBar").insertBefore(sw, skipBtn);
    startPlayback();
  }
})();
