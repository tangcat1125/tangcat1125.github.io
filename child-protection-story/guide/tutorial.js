"use strict";

/* =========================================================================
   新手老師「全自動」實戰教學指引
   按下開始後，系統自動一步一步驅動真實遊戲畫面與動作，老師完全不用手動點！
   ========================================================================= */
window.tutorialActive = false;

(function initTeacherTutorial() {
  let stepIdx = 0;
  let autoPaused = false;
  let runToken = 0;
  let spotTimer = null;
  let spotSelector = null;

  const dock = $("guideDock");
  const spot = $("guideSpot");
  const stepNumEl = $("guideStepNum");
  const titleEl = $("guideTitle");
  const bodyEl = $("guideBody");
  const progEl = $("guideProgFill");
  const actBtn = $("guideActBtn");
  const skipBtn = $("guideSkipBtn");
  const replayBtn = $("guideReplayBtn");

  function clearSpot() {
    spotSelector = null;
    if (spotTimer) {
      clearInterval(spotTimer);
      spotTimer = null;
    }
    spot.hidden = true;
  }

  function updateSpotRect() {
    if (!window.tutorialActive || !spotSelector) {
      spot.hidden = true;
      return;
    }
    const target = document.querySelector(spotSelector);
    const stage = $("stage");
    if (!target || !stage) {
      spot.hidden = true;
      return;
    }
    const r = target.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      spot.hidden = true;
      return;
    }
    const pad = 6;
    const left = Math.max(4, r.left - sr.left - pad);
    const top = Math.max(4, r.top - sr.top - pad);
    const width = Math.min(sr.width - left - 4, r.width + pad * 2);
    const height = Math.min(sr.height - top - 4, r.height + pad * 2);
    spot.style.left = left + "px";
    spot.style.top = top + "px";
    spot.style.width = width + "px";
    spot.style.height = height + "px";
    spot.classList.toggle("badgeBottom", top < 44);
    spot.hidden = false;
  }

  function highlight(selector) {
    clearSpot();
    spotSelector = selector;
    updateSpotRect();
    spotTimer = setInterval(updateSpotRect, 140);
  }

  /* 可暫停、可中斷的等待函式 */
  function smartWait(ms, token) {
    return new Promise((resolve) => {
      let left = ms;
      let last = performance.now();
      const iv = setInterval(() => {
        if (!window.tutorialActive || token !== runToken) {
          clearInterval(iv);
          resolve(false);
          return;
        }
        const now = performance.now();
        if (!autoPaused && !paused) {
          left -= (now - last);
        }
        last = now;
        if (left <= 0) {
          clearInterval(iv);
          resolve(true);
        }
      }, 80);
    });
  }

  function waitUntil(cond, timeoutMs, token) {
    return new Promise((resolve) => {
      let left = timeoutMs || 5000;
      let last = performance.now();
      const iv = setInterval(() => {
        if (!window.tutorialActive || token !== runToken) {
          clearInterval(iv);
          resolve(false);
          return;
        }
        const now = performance.now();
        if (!autoPaused && !paused) left -= (now - last);
        last = now;
        if (cond() || left <= 0) {
          clearInterval(iv);
          resolve(true);
        }
      }, 90);
    });
  }

  const STEPS = [
    {
      title: "第 1 步：選一位主角，按下開始",
      body: "開始畫面只要選「小宇」或「小晴」，背景的小鎮角色還會一直走動！全自動示範開始，我幫你選小宇進第一關……",
      target: "#startBtn",
      dock: "top",
      readMs: 2200,
      afterMs: 900,
      setup() {
        closeDialogue();
        if (!$("threadsOverlay").hidden) closePhoneCheck();
        if (profileOpen) closeProfile();
        if (!$("photoOverlay").hidden) $("photoClose").click();
        $("sleepOverlay").hidden = true;
        $("modalOverlay").hidden = true;
        $("certOverlay").hidden = true;
        $("reportOverlay").hidden = true;
        $("introOverlay").hidden = false;
        pickedHero = "yu";
        buildIntro();
      },
      async drive(token) {
        startGame("yu");
        await smartWait(600, token);
      }
    },
    {
      title: "第 2 步：主角散步，事件隨時隨機發生",
      body: "主角會自己走在小鎮裡（也可以用方向鍵或滑動畫面自由走動）。不會有固定地點的驚嘆號，事件會在隨機時間、隨機位置突然跳出來！",
      target: "#heroWrap",
      dock: "top",
      readMs: 1800,
      afterMs: 900,
      setup() {
        $("sleepOverlay").hidden = true;
      },
      async drive(token) {
        if (walkEnabled && walkTarget) {
          walkTarget.remainSec = Math.min(walkTarget.remainSec, 0.8);
          await waitUntil(() => !$("phoneWrap").hidden, 3000, token);
        }
        if (window.tutorialActive && token === runToken && $("phoneWrap").hidden) {
          showNode(0);
        }
      }
    },
    {
      title: "第 3 步：看懂上方的狀態列（HUD）",
      body: "上方即時顯示「危險燈」「心裡壓力」「保護力量」「分數」，右邊有「音樂」「暫停」。遊玩中不先說教，系統會悄悄紀錄學生真實反應！",
      target: "#hud",
      dock: "bottom",
      readMs: 2800,
      afterMs: 500,
      setup() {
        if (typingDone) typingDone();
      },
      async drive() {
        if (!$("photoOverlay").hidden) $("photoClose").click();
      }
    },
    {
      title: "第 4 步：打開「查手機」逛六大平台",
      body: "對話中隨時可點「查手機」，逛抖影、小紅薯、紅菓、黃菓、UNE、脆。紅色未讀數字會誘惑學生點進去——現在自動打開手機並進入「抖影」！",
      target: "#threadsBtn",
      dock: "bottom",
      readMs: 2200,
      afterMs: 1200,
      setup() {
        if (!$("photoOverlay").hidden) $("photoClose").click();
      },
      async drive(token) {
        showPhoneCheck("抖影", 1, null);
        if (!(await smartWait(1100, token))) return;
        openPlatform("抖影");
      }
    },
    {
      title: "第 5 步：點開陌生人個人資料抓破綻",
      body: "在平台裡點陌生帳號名字，就能看「個人資料頁」，查成立時間、追蹤數與共同好友——現在自動點開 @night_pro_88 並查成立時間！",
      target: "#threadsFeed .profileLink",
      dock: "bottom",
      readMs: 2000,
      afterMs: 1800,
      setup() {
        if ($("threadsOverlay").hidden) {
          showPhoneCheck("抖影", 1, null);
          openPlatform("抖影");
        }
      },
      async drive(token) {
        openProfile("@night_pro_88");
        if (!(await smartWait(1000, token))) return;
        const joinedBtn = document.querySelector('#pfScroll [data-clue="joined"]');
        if (joinedBtn) joinedBtn.click();
      }
    },
    {
      title: "第 6 步：30 秒選牌與隨機因果連動",
      body: "每場事件順序和地點都會隨機洗牌，但因果會延續（紅菓短影片洩個資、黃菓偷手機支付）。現在自動選一張牌，看分數、危險燈與小鎮反應！",
      target: "#choices",
      dock: "top",
      readMs: 2400,
      afterMs: 1800,
      setup() {
        if (profileOpen) closeProfile();
        if (!$("threadsOverlay").hidden) closePhoneCheck();
        if (!$("photoOverlay").hidden) $("photoClose").click();
      },
      async drive() {
        const btns = [...document.querySelectorAll("#choices .choiceBtn")];
        if (btns[0]) btns[0].click();
      }
    },
    {
      title: "第 7 步：日常發文題可以「放大看照片」",
      body: "遇到拍照或拍片題，學生可以點「放大看影片／照片」檢查定位標籤、路牌、名牌與同學臉孔——現在自動示範點擊放大按鈕！",
      target: "#photoCheckBtn",
      dock: "top",
      readMs: 2000,
      afterMs: 2000,
      setup() {
        showPhoto("dance", null, "d1daily", PHOTO_TRIGGER.d1daily);
      },
      async drive() {
        const btn = $("photoCheckBtn");
        if (btn && !btn.disabled) btn.click();
      }
    },
    {
      title: "第 8 步：自動示範完畢！即將回到首頁",
      body: "今晚故事結束後，系統會自動產生「行為分析報告」與「天神／惡魔獎狀」。示範結束，馬上自動帶你回到首頁，重新選角開始玩！",
      target: "#hud",
      dock: "bottom",
      readMs: 2800,
      isLast: true,
      setup() {
        if (!$("photoOverlay").hidden) $("photoClose").click();
      }
    }
  ];

  function syncPauseBtn() {
    const st = STEPS[stepIdx];
    if (st && st.isLast) {
      actBtn.textContent = "立即回首頁 ▶";
      actBtn.disabled = false;
      replayBtn.hidden = false;
      return;
    }
    actBtn.textContent = autoPaused ? "▶ 繼續自動示範" : "⏸ 暫停自動示範";
    actBtn.disabled = false;
    replayBtn.hidden = true;
  }

  async function runAutoSequence(token) {
    for (let i = 0; i < STEPS.length; i++) {
      if (!window.tutorialActive || token !== runToken) return;
      stepIdx = i;
      const st = STEPS[i];
      if (st.setup) st.setup();
      stepNumEl.textContent = "自動示範・第 " + (i + 1) + " / " + STEPS.length + " 步";
      titleEl.textContent = st.title;
      bodyEl.textContent = st.body;
      progEl.style.width = (((i + 1) / STEPS.length) * 100) + "%";
      dock.classList.toggle("dockTop", st.dock === "top");
      dock.classList.toggle("dockBottom", st.dock !== "top");
      dock.hidden = false;
      syncPauseBtn();
      highlight(st.target);

      if (st.isLast) {
        if (!(await smartWait(st.readMs || 2800, token))) return;
        stopTutorial(true);
        return;
      }

      /* 讓老師閱讀說明後自動執行動作 */
      if (!(await smartWait(st.readMs || 2200, token))) return;
      if (st.drive) {
        try { await st.drive(token); } catch (e) {}
      }
      if (!(await smartWait(st.afterMs || 1000, token))) return;
    }
  }

  function startTutorial() {
    if (paused) $("pauseBtn").click();
    runToken++;
    window.tutorialActive = true;
    autoPaused = false;
    stepIdx = 0;
    runAutoSequence(runToken);
  }

  function stopTutorial(returnToIntro) {
    runToken++;
    window.tutorialActive = false;
    autoPaused = false;
    clearSpot();
    dock.hidden = true;
    if (returnToIntro) {
      if (profileOpen) closeProfile();
      if (!$("threadsOverlay").hidden) closePhoneCheck();
      if (!$("photoOverlay").hidden) $("photoClose").click();
      closeDialogue();
      $("sleepOverlay").hidden = true;
      $("introOverlay").hidden = false;
      walkEnabled = false; walkTarget = null; autoWalk = false;
      buildScene("road");
      S = {hero:"yu",idx:0,events:[],B:18,shields:new Set(),learnedAdult:false,secrecy:false,helpUnlocked:false,
        evidence:false,friendSupport:false,gate:0,maxN:-99,curN:0,last:null,trustDone:false,lastKind:null,threadsDay:0,
        score:0,privacyExp:0,layerScore:{self:[0,0],mate:[0,0],family:[0,0]},guardedByLayer:{self:[],mate:[],family:[]},
        donkeyPts:0,goodCount:0,fastGood:0,guarded:[],segmentDay:1,segmentStart:performance.now(),segmentTimes:[],segmentDone:false,
        log:newBehaviorLog(),ctx:null,ended:false,earnedShields:null,reportAwarded:false};
      hideOther(); setCast("neutral"); updateHUD(0);
      $("dayLabel").textContent = "小鎮的一天";
      $("whoLabel").textContent = "選一位主角";
      $("lampName").textContent = "—";
      $("objText").textContent = "先選一位主角";
      $("objDist").textContent = "選好以後，就可以開始走路";
      buildIntro();
    }
  }

  actBtn.addEventListener("click", () => {
    if (!window.tutorialActive) return;
    const st = STEPS[stepIdx];
    if (st && st.isLast) {
      stopTutorial(true);
      return;
    }
    autoPaused = !autoPaused;
    syncPauseBtn();
  });

  skipBtn.addEventListener("click", () => {
    stopTutorial(true);
  });

  replayBtn.addEventListener("click", () => {
    startTutorial();
  });

  if ($("guideStartBtn")) {
    $("guideStartBtn").addEventListener("click", startTutorial);
  }
  if ($("guideBtn")) {
    $("guideBtn").addEventListener("click", startTutorial);
  }
  window.addEventListener("resize", updateSpotRect);
  window.startTeacherTutorial = startTutorial;
})();
