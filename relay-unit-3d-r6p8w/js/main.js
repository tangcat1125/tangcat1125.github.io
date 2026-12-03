/**
 * Main Controller for 怪獸接力大賽—單位換算極速跑道 v1.0
 * - 7 Playable Voxel Monsters (Dragon 1-of-2: Ice or Flame)
 * - 60-Second Countdown Lineup Order (auto-randomizes if player doesn't finish in 60s!)
 * - 400m Overhead Track (Each runner runs 200m; 7 legs = 1400m!)
 * - 5-Second Movie-Style Baton-Pass Cutscene on every leg handoff!
 * - Progressive Unit Conversion (Grades 3–6: Money Bills/Coins -> Length/Weight/Vol -> Area/Ton -> Volume/Frac)
 * - Learning Behavior Analytics + Cat-Paw Paginated A4 Certificates
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const {
    DEV_META,
    printDeveloperTrace,
    attachHiddenWatermark,
    sound,
    loadRecords,
    saveRecord,
    clearRecords,
    saveLastSetup,
    loadLastSetup,
    exportRecordsToFile,
    importRecordsFromFile,
    GRADE_CONFIGS,
    generateQuestion,
    IntermediateStudentAI,
    analyzeLearningBehavior,
    renderAnalyticsHTML,
    buildCertificatesHTML,
    RUNNER_ROSTER,
    RelayTrackStage,
    RelayIntroCinema,
    RelayEndingCinema,
  } = global.UnitRelayGame;

  printDeveloperTrace();
  attachHiddenWatermark(window);

  const stage = new RelayTrackStage(document.getElementById('stage-canvas'));
  const introCinema = new RelayIntroCinema(stage);
  const endingCinema = new RelayEndingCinema(stage);
  const elIntroOv = document.getElementById('intro-overlay');
  const elIntroSub = document.getElementById('intro-subtitle');
  const elSkipIntro = document.getElementById('btn-skip-intro');
  const elTitle = document.getElementById('title-overlay');
  const elSetup = document.getElementById('setup-modal');
  const elBatonOv = document.getElementById('baton-overlay');
  const elBatonSub = document.getElementById('baton-subtitle');
  const elHud = document.getElementById('battle-hud');
  const elBanner = document.getElementById('battle-banner');
  const elResult = document.getElementById('result-modal');
  const elCert = document.getElementById('cert-modal');
  const elRecords = document.getElementById('records-modal');
  const elToast = document.getElementById('toast');

  const LEG_METERS = 200; // 每個角色至少跑 200 公尺!
  const TOTAL_LEGS = 7;
  const TOTAL_GOAL_METERS = LEG_METERS * TOTAL_LEGS; // 1400m
  const BATON_CUTSCENE_SEC = 5.0; // 接棒動畫 5 秒!

  let gameState = 'INTRO'; // INTRO | TITLE | SETUP | RACE | BATON_PASS | ENDING | RESULT
  let endingFromRace = false;

  function enterTitleScreen() {
    introCinema.stop();
    endingCinema.stop();
    elIntroOv.classList.add('hidden');
    elSetup.classList.add('hidden');
    elHud.classList.add('hidden');
    elResult.classList.add('hidden');
    elTitle.classList.remove('hidden');
    gameState = 'TITLE';
  }

  function startIntroCinema() {
    endingCinema.stop();
    elTitle.classList.add('hidden');
    elSetup.classList.add('hidden');
    elHud.classList.add('hidden');
    elResult.classList.add('hidden');
    elSkipIntro.textContent = '跳過開場 ⏭';
    elIntroOv.classList.remove('hidden');
    introCinema.start();
    gameState = 'INTRO';
  }

  function startEndingCinema(opts, fromRace = false) {
    introCinema.stop();
    endingFromRace = fromRace;
    elTitle.classList.add('hidden');
    elSetup.classList.add('hidden');
    elHud.classList.add('hidden');
    elBatonOv.classList.add('hidden');
    elResult.classList.add('hidden');
    elSkipIntro.textContent = '跳過結尾 ⏭';
    elIntroOv.classList.remove('hidden');
    endingCinema.start(opts);
    gameState = 'ENDING';
  }

  function onEndingComplete() {
    enterTitleScreen();
    if (endingFromRace) {
      document.getElementById('btn-last-analysis').classList.remove('hidden');
      showToast('🌅 比賽紀錄已自動存檔！可點「📊 查看本場學習分析與獎狀」或「📚 存檔管理」檢視與列印！');
    }
  }
  let lineupCountdown = 60.0;
  let isPaused = false;
  let bannerTimer = 0;
  let devClicks = 0;
  let currentCertRecord = null;
  let currentCertSide = 'left';

  // Active 5-second Baton Pass cutscene state
  let batonState = { active: false, elapsed: 0, teamName: '', fromName: '', toName: '', returnTo: 'RACE' };

  const setupConfig = {
    grade: 3,
    topic: 'g3_money_all',
    className: '三年甲班',
    aiRight: true,
    leftTeamName: '閃電怪獸隊',
    rightTeamName: '烈焰怪獸 AI 隊',
    leftMembers: [],
    rightMembers: [],
    dragonVariant: 'ice', // 'ice' | 'flame' (龍系只能選一種!)
    leftOrder: RUNNER_ROSTER.map((r) => r.id),
  };

  let selectedGuideId = 'slime_blue';
  const teams = { left: null, right: null };
  const aiProxy = new IntermediateStudentAI(3);

  function getRunnerSpec(id) {
    return RUNNER_ROSTER.find((r) => r.id === id) || RUNNER_ROSTER[0];
  }

  function shuffleIds(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let toastTimer = null;
  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add('hidden'), 2600);
  }

  function showBanner(msg, dur = 2.0) {
    elBanner.textContent = msg;
    elBanner.classList.remove('hidden');
    bannerTimer = dur;
  }

  // --- Setup Modal, 3D Roster Demo & 60s Lineup Countdown ---
  const GRADE_ZH = ['', '一', '二', '三', '四', '五', '六'];
  function syncClassNameToGrade(g) {
    const inp = document.getElementById('input-class');
    const cur = (inp.value || '').trim();
    const zh = GRADE_ZH[g] || '三';
    let next = !cur ? `${zh}年甲班` : /^[一二三四五六]年/.test(cur) ? cur.replace(/^[一二三四五六]年/, `${zh}年`) : `${zh}年甲班`;
    inp.value = next;
    setupConfig.className = next;
  }

  function populateTopics(g, pref = null) {
    const cfg = GRADE_CONFIGS[g] || GRADE_CONFIGS[3];
    const sel = document.getElementById('topic-select');
    sel.innerHTML = '';
    for (const t of cfg.topics) {
      const o = document.createElement('option');
      o.value = t.id; o.textContent = t.label;
      sel.appendChild(o);
    }
    const chosen = pref && cfg.topics.some((t) => t.id === pref) ? pref : cfg.topics[0].id;
    sel.value = chosen;
    setupConfig.topic = chosen;
    document.getElementById('grade-desc').textContent = cfg.viewpoint;
  }

  function showGuideForRunner(id) {
    selectedGuideId = id;
    const sp = getRunnerSpec(id);
    const displayName = id === 'dragon' ? (setupConfig.dragonVariant === 'ice' ? '❄️ 冰龍（龍系）' : '🔥 火焰龍（龍系）') : `${sp.icon} ${sp.name}`;
    document.getElementById('guide-name').textContent = displayName;
    document.getElementById('guide-quirk').textContent = sp.quirkTag;
    document.getElementById('guide-stats').textContent = `身高 ${sp.height}｜體重 ${sp.weight}｜基礎速度 ${sp.speedStars}`;
    document.getElementById('guide-desc').textContent = `${sp.skillName}：${sp.skillDesc}`;
    stage.setPreviewRunner(id, setupConfig.dragonVariant);
    renderLineupList();
  }

  function renderLineupList() {
    const box = document.getElementById('lineup-list');
    box.innerHTML = '';
    setupConfig.leftOrder.forEach((id, idx) => {
      const sp = getRunnerSpec(id);
      const label = id === 'dragon' ? (setupConfig.dragonVariant === 'ice' ? '❄️ 冰龍' : '🔥 火焰龍') : `${sp.icon} ${sp.name}`;
      const row = document.createElement('div');
      row.className = 'lineup-row' + (id === selectedGuideId ? ' selected' : '');
      row.innerHTML = `
        <span class="leg-num">第 ${idx + 1} 棒</span>
        <span class="leg-info">${label}<small>${sp.height} / ${sp.weight} / ${sp.speedStars}</small></span>
        <div class="leg-btns">
          <button type="button" class="leg-move-btn" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>▲</button>
          <button type="button" class="leg-move-btn" data-dir="1" ${idx === setupConfig.leftOrder.length - 1 ? 'disabled' : ''}>▼</button>
        </div>
      `;
      row.addEventListener('click', (e) => {
        const moveBtn = e.target.closest('.leg-move-btn');
        if (moveBtn) {
          sound.playClick();
          const dir = Number(moveBtn.getAttribute('data-dir'));
          const targetIdx = idx + dir;
          if (targetIdx >= 0 && targetIdx < setupConfig.leftOrder.length) {
            const arr = setupConfig.leftOrder;
            [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
            renderLineupList();
          }
          return;
        }
        sound.playClick();
        showGuideForRunner(id);
      });
      box.appendChild(row);
    });
  }

  function syncModeUI() {
    document.getElementById('mode-pvp').classList.toggle('active', !setupConfig.aiRight);
    document.getElementById('mode-ai').classList.toggle('active', setupConfig.aiRight);
    document.getElementById('right-members-wrap').classList.toggle('hidden', setupConfig.aiRight);
    document.getElementById('right-team-heading').textContent = setupConfig.aiRight ? '🔴 右隊（AI 中階代理）' : '🔴 右隊（玩家組）';
  }

  function openSetupWithCountdown() {
    const saved = loadLastSetup();
    if (saved) Object.assign(setupConfig, saved);
    if (!Array.isArray(setupConfig.leftOrder) || setupConfig.leftOrder.length !== 7) {
      setupConfig.leftOrder = RUNNER_ROSTER.map((r) => r.id);
    }

    document.getElementById('grade-select').value = String(setupConfig.grade || 3);
    populateTopics(setupConfig.grade || 3, setupConfig.topic);
    document.getElementById('input-class').value = setupConfig.className || '三年甲班';
    syncClassNameToGrade(setupConfig.grade || 3);
    document.getElementById('input-left-team').value = setupConfig.leftTeamName || '閃電怪獸隊';
    document.getElementById('input-right-team').value = setupConfig.rightTeamName || '烈焰怪獸 AI 隊';
    document.querySelectorAll('#left-members-inputs .member-input').forEach((el, i) => { el.value = setupConfig.leftMembers[i] || ''; });
    document.querySelectorAll('#right-members-inputs .member-input').forEach((el, i) => { el.value = setupConfig.rightMembers[i] || ''; });
    document.getElementById('pick-dragon-ice').classList.toggle('active', setupConfig.dragonVariant === 'ice');
    document.getElementById('pick-dragon-flame').classList.toggle('active', setupConfig.dragonVariant === 'flame');
    syncModeUI();

    lineupCountdown = 60.0; // 1 分鐘排棒倒數!
    introCinema.stop();
    elTitle.classList.add('hidden');
    elSetup.classList.remove('hidden');
    gameState = 'SETUP';
    showGuideForRunner(setupConfig.leftOrder[0]);
  }

  function readSetup() {
    setupConfig.grade = Number(document.getElementById('grade-select').value) || 3;
    setupConfig.topic = document.getElementById('topic-select').value;
    setupConfig.className = document.getElementById('input-class').value.trim() || '三年甲班';
    setupConfig.leftTeamName = document.getElementById('input-left-team').value.trim() || '閃電怪獸隊';
    setupConfig.rightTeamName = document.getElementById('input-right-team').value.trim() || '烈焰怪獸隊';
    setupConfig.leftMembers = Array.from(document.querySelectorAll('#left-members-inputs .member-input')).map((i) => i.value.trim()).filter(Boolean).slice(0, 5);
    setupConfig.rightMembers = setupConfig.aiRight ? ['AI 中階代理'] : Array.from(document.querySelectorAll('#right-members-inputs .member-input')).map((i) => i.value.trim()).filter(Boolean).slice(0, 5);
    saveLastSetup(setupConfig);
  }

  // --- Team Race State ---
  function createRaceTeam(side, name, members, isAI, order, dragonVariant) {
    return {
      side, name, members, isAI, order, dragonVariant,
      legIndex: 0, // 0..6
      legMeters: 0, // 0..200 per leg
      totalMeters: 0, // 0..1400
      legCorrectCount: 0,
      dragonCharge: 0,
      stunTimer: 0,
      correct: 0, total: 0, streak: 0, maxStreak: 0,
      wrongOnCurrent: 0,
      question: generateQuestion(setupConfig.grade, setupConfig.topic, 0),
      questionShownAt: performance.now(),
      answerLogs: [],
      lockUntil: 0,
    };
  }

  function launchRace() {
    readSetup();
    sound.playGunStart();
    isPaused = false;
    document.getElementById('btn-pause').textContent = '⏸';

    const oppDragon = setupConfig.dragonVariant === 'ice' ? 'flame' : 'ice';
    const rightOrder = shuffleIds(RUNNER_ROSTER.map((r) => r.id));

    teams.left = createRaceTeam('left', setupConfig.leftTeamName, setupConfig.leftMembers, false, setupConfig.leftOrder.slice(), setupConfig.dragonVariant);
    teams.right = createRaceTeam('right', setupConfig.rightTeamName, setupConfig.rightMembers, setupConfig.aiRight, rightOrder, oppDragon);
    aiProxy.setGrade(setupConfig.grade);
    aiProxy.reset();

    stage.setTeamRunner('left', teams.left.order[0], teams.left.dragonVariant);
    stage.setTeamRunner('right', teams.right.order[0], teams.right.dragonVariant);

    elSetup.classList.add('hidden');
    elResult.classList.add('hidden');
    elHud.classList.remove('hidden');

    const cfg = GRADE_CONFIGS[setupConfig.grade];
    const tObj = cfg.topics.find((t) => t.id === setupConfig.topic) || cfg.topics[0];
    document.getElementById('hud-grade-pill').textContent = `${cfg.label}・${setupConfig.className}｜${tObj.label}`;
    document.getElementById('hud-left-name').textContent = teams.left.name;
    document.getElementById('hud-right-name').textContent = teams.right.name;
    document.getElementById('right-owner-tag').textContent = teams.right.isAI ? '🤖 右隊 AI 代理' : '🔴 右隊加速答題';
    document.getElementById('right-ai-overlay').classList.toggle('hidden', !teams.right.isAI);

    renderQuiz('left');
    renderQuiz('right');
    syncHUD();
    gameState = 'RACE';
    showBanner('🔫 砰！400 公尺怪獸接力大賽開跑！每棒衝刺 200 公尺！', 2.2);
  }

  function renderQuiz(side) {
    const t = teams[side];
    if (!t) return;
    t.questionShownAt = performance.now();
    t.wrongOnCurrent = 0;
    const q = t.question;
    document.getElementById(`${side}-prompt`).textContent = `[${q.diffBadge}] ${q.prompt}`;
    document.getElementById(`${side}-hint`).textContent = q.hint;
    const fEl = document.getElementById(`${side}-formula`);
    fEl.textContent = q.formulaScaffold;
    fEl.classList.add('hidden');
    document.getElementById(`${side}-btn-help`).classList.toggle('hidden', Boolean(t.isAI));

    const optBox = document.getElementById(`${side}-options`);
    optBox.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((txt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.textContent = `${letters[idx]}. ${txt}`;
      if (!t.isAI) btn.addEventListener('click', () => handleAnswer(side, idx, btn));
      else btn.disabled = true;
      optBox.appendChild(btn);
    });
  }

  function triggerBatonPassCutscene(side, fromId, toId, returnTo = 'RACE') {
    const t = teams[side];
    const fromSp = getRunnerSpec(fromId);
    const toSp = getRunnerSpec(toId);
    const dragonVar = t ? t.dragonVariant : setupConfig.dragonVariant;
    const colHex = side === 'left' ? 0x38bdf8 : 0xf43f5e;
    stage.setupBatonPassCast(fromId, toId, dragonVar, colHex);
    sound.playBatonPass();

    batonState = {
      active: true,
      elapsed: 0,
      teamName: t ? t.name : '閃電怪獸隊',
      fromName: fromId === 'dragon' ? (dragonVar === 'ice' ? '冰龍' : '火焰龍') : fromSp.name,
      toName: toId === 'dragon' ? (dragonVar === 'ice' ? '冰龍' : '火焰龍') : toSp.name,
      returnTo,
    };
    elTitle.classList.add('hidden');
    elHud.classList.add('hidden');
    elBatonOv.classList.remove('hidden');
    gameState = 'BATON_PASS';
  }

  function advanceRunnerDistance(side, meters) {
    const t = teams[side];
    if (!t || gameState !== 'RACE') return;
    t.legMeters += meters;
    t.totalMeters = Math.min(TOTAL_GOAL_METERS, t.legIndex * LEG_METERS + Math.min(LEG_METERS, t.legMeters));

    // Check if runner completed their 200m leg!
    if (t.legMeters >= LEG_METERS) {
      if (t.legIndex < TOTAL_LEGS - 1) {
        const fromId = t.order[t.legIndex];
        t.legIndex++;
        t.legMeters = 0;
        t.legCorrectCount = 0;
        t.dragonCharge = 0;
        const toId = t.order[t.legIndex];
        stage.setTeamRunner(side, toId, t.dragonVariant);
        triggerBatonPassCutscene(side, fromId, toId, 'RACE');
      } else {
        // All 7 runners finished 200m each (1400m total) -> VICTORY!
        t.totalMeters = TOTAL_GOAL_METERS;
        finishRace(side, `🏆 ${t.name} 完成全部 7 棒（1400 公尺）接力衝線奪冠！`);
      }
    }
  }

  function handleAnswer(side, chosenIdx, clickedBtn = null) {
    if (gameState !== 'RACE') return;
    const t = teams[side];
    const opp = teams[side === 'left' ? 'right' : 'left'];
    if (!t) return;
    const now = performance.now();
    if (!t.isAI && now < t.lockUntil) return;

    const q = t.question;
    const isCorrect = chosenIdx === q.correctIndex;
    const timeMs = Math.max(150, Math.round(now - (t.questionShownAt || now)));
    t.total++;
    t.answerLogs.push({ question: q.prompt, chosen: q.options[chosenIdx], correct: q.correctLabel, isCorrect, timeMs });

    const curId = t.order[t.legIndex];
    const sp = getRunnerSpec(curId);
    const laneOff = side === 'left' ? -1.1 : 1.2;

    if (isCorrect) {
      t.correct++;
      t.streak++;
      t.legCorrectCount++;
      if (t.streak > t.maxStreak) t.maxStreak = t.streak;
      if (clickedBtn) clickedBtn.classList.add('opt-correct');
      sound.playCorrect(t.streak);

      // Compute unique character quirk sprint boost!
      let gain = sp.baseMetersPerCorrect;
      let popText = `+${gain}m!`;
      if (curId === 'slime_blue' && t.streak >= 2) {
        gain = Math.round(gain * 1.3);
        popText = `💧連跳 +${gain}m!`;
      } else if (curId === 'slime_red' && t.legMeters >= 120) {
        gain = Math.round(gain * 1.35);
        popText = `👑末段 +${gain}m!`;
      } else if (curId === 'tiger') {
        if (t.legCorrectCount <= 2) {
          gain = Math.round(gain * 0.7);
          popText = `🐯暖機 +${gain}m`;
        } else {
          gain = Math.round(gain * 1.35);
          popText = `🐯狂奔 +${gain}m!`;
        }
      } else if (curId === 'vampire') {
        opp.legMeters = Math.max(0, opp.legMeters - 8);
        popText = `🦇滑翔 +${gain}m (敵-8m)`;
      } else if (curId === 'dragon') {
        t.dragonCharge++;
        if (t.dragonCharge >= 3) {
          t.dragonCharge = 0;
          gain += 65;
          popText = `🐉巨龍暴衝 +${gain}m!!`;
          showBanner(`🐉 ${t.name} 巨龍蓄力滿 3 題！超長飛躍 +${gain} 公尺！`, 2.0);
        }
      }

      if (t.streak >= 3) {
        gain = Math.round(gain * 1.25);
        popText = `🔥連對${t.streak}狂衝 +${gain}m!`;
        const isLeading = t.totalMeters >= opp.totalMeters;
        stage.triggerStreakCamera(side, isLeading, t.streak);
      } else {
        stage.triggerPunchShake(0.24);
      }

      stage.addPopup(popText, '#4ade80', t.totalMeters, laneOff);
      advanceRunnerDistance(side, gain);

      t.lockUntil = now + 260;
      setTimeout(() => {
        if (gameState !== 'RACE') return;
        t.question = generateQuestion(setupConfig.grade, setupConfig.topic, t.correct);
        renderQuiz(side);
        syncHUD();
      }, t.isAI ? 120 : 250);
    } else {
      t.streak = 0;
      t.wrongOnCurrent++;
      if (!t.isAI) {
        sound.playWrong();
        stage.triggerWrongGagCamera(side);
      }
      if (clickedBtn) { clickedBtn.disabled = true; clickedBtn.classList.add('opt-eliminated'); }
      if (curId === 'skeleton') {
        t.stunTimer = 1.5;
        stage.addPopup('💀 緊張散架！停1.5秒', '#fb7185', t.totalMeters, laneOff);
      } else if (curId === 'zombie') {
        stage.addPopup('🛡️ 殭屍不減速！', '#c084fc', t.totalMeters, laneOff);
      }
      if (t.wrongOnCurrent >= 2) {
        document.getElementById(`${side}-formula`).classList.remove('hidden');
      }
      if (t.isAI && t.wrongOnCurrent >= 2) {
        t.question = generateQuestion(setupConfig.grade, setupConfig.topic, t.correct);
        renderQuiz(side);
      }
    }
    syncHUD();
  }

  function syncHUD() {
    if (!teams.left || !teams.right) return;
    for (const side of ['left', 'right']) {
      const t = teams[side];
      const curId = t.order[t.legIndex];
      const sp = getRunnerSpec(curId);
      const rName = curId === 'dragon' ? (t.dragonVariant === 'ice' ? '❄️ 冰龍' : '🔥 火焰龍') : `${sp.icon} ${sp.name}`;
      document.getElementById(`hud-${side}-leg`).textContent = `第 ${t.legIndex + 1}/7 棒・${rName}`;
      document.getElementById(`hud-${side}-dist`).textContent = `${Math.floor(t.legMeters)}/200m（總 ${Math.floor(t.totalMeters)}m）`;
      document.getElementById(`${side}-skill-pill`).textContent = sp.skillName;
    }
    if (teams.right.isAI) document.getElementById('right-ai-overlay').textContent = `🤖 ${aiProxy.lastActionText}`;
  }

  function finishRace(winnerSide, reasonText) {
    if (gameState === 'ENDING' || gameState === 'RESULT') return;
    sound.playVictory();
    elHud.classList.add('hidden');
    elBatonOv.classList.add('hidden');

    const L = teams.left, R = teams.right;
    const isLeftWin = winnerSide !== 'right';
    const winnerName = winnerSide === 'left' ? L.name : winnerSide === 'right' ? R.name : '平手！';
    const lAna = analyzeLearningBehavior(L.answerLogs, L.maxStreak);
    const rAna = analyzeLearningBehavior(R.answerLogs, R.maxStreak);
    const cfg = GRADE_CONFIGS[setupConfig.grade];
    const tObj = cfg.topics.find((t) => t.id === setupConfig.topic) || cfg.topics[0];

    currentCertRecord = saveRecord({
      className: setupConfig.className,
      grade: setupConfig.grade,
      gradeLabel: `${cfg.label}（${tObj.label}）`,
      mode: setupConfig.aiRight ? 'AI中階代理' : '雙組對戰',
      winner: winnerName,
      reason: reasonText,
      leftTeam: { name: L.name, members: L.members, correct: L.correct, total: L.total, accuracy: lAna.accuracy, maxStreak: L.maxStreak, analytics: lAna, answerLogs: L.answerLogs.slice(0, 120) },
      rightTeam: { name: R.name, members: R.members, correct: R.correct, total: R.total, accuracy: rAna.accuracy, maxStreak: R.maxStreak, analytics: rAna, answerLogs: R.isAI ? [] : R.answerLogs.slice(0, 120) },
    });

    populateResultModalFromRecord(currentCertRecord, L.totalMeters, L.legIndex + 1, R.totalMeters, R.legIndex + 1, R.isAI);

    // 無論哪隊獲勝，都播放美式慢動作衝線與夕陽擁抱結尾動畫，結束後自動回到主畫面！
    const winTeam = isLeftWin ? L : R;
    const loseTeam = isLeftWin ? R : L;
    startEndingCinema({
      winnerName: winTeam.name,
      loserName: loseTeam.name,
      winRunnerId: winTeam.order[winTeam.legIndex] || 'dragon',
      loseRunnerId: loseTeam.order[loseTeam.legIndex] || 'tiger',
      winDragon: winTeam.dragonVariant || 'ice',
      loseDragon: loseTeam.dragonVariant || 'flame',
    }, true);
  }

  function populateResultModalFromRecord(rec, lDist, lLeg, rDist, rLeg, rIsAI) {
    if (!rec) return;
    currentCertRecord = rec;
    const lt = rec.leftTeam || {};
    const rt = rec.rightTeam || {};
    const lAna = lt.analytics || analyzeLearningBehavior(lt.answerLogs || [], lt.maxStreak || 0);
    const rAna = rt.analytics || analyzeLearningBehavior(rt.answerLogs || [], rt.maxStreak || 0);
    const isAI = rIsAI !== undefined ? rIsAI : rec.mode === 'AI中階代理';

    document.getElementById('result-title').textContent = rec.winner === '平手！' ? '🤝 雙方平手！' : `🏆 恭喜「${rec.winner}」奪得接力冠軍！`;
    document.getElementById('result-reason').textContent = rec.reason || `${rec.className || ''}・${rec.gradeLabel || ''}`;
    const lDistText = lDist !== undefined ? `<br/>完成距離：<b>${Math.floor(lDist)}m</b>（第 ${lLeg} 棒）` : '';
    const rDistText = rDist !== undefined ? `<br/>完成距離：<b>${Math.floor(rDist)}m</b>（第 ${rLeg} 棒）` : '';
    document.getElementById('result-stats').innerHTML = `
      <div class="stat-box"><strong>🔵 ${lt.name || '左隊'}</strong><br/>組員：${(lt.members || []).join('、') || '未登記'}${lDistText}<br/>答對：<b>${lt.correct || 0}/${lt.total || 0}</b>（${lAna.accuracy}%）｜平均 ${lAna.avgSec} 秒</div>
      <div class="stat-box"><strong>🔴 ${rt.name || '右隊'}</strong><br/>組員：${isAI ? '🤖 AI 中階代理' : (rt.members || []).join('、') || '未登記'}${rDistText}<br/>答對：<b>${rt.correct || 0}/${rt.total || 0}</b>（${rAna.accuracy}%）｜平均 ${rAna.avgSec} 秒</div>
    `;
    let anaHTML = renderAnalyticsHTML(lt.name || '左隊', lt.answerLogs || [], lt.maxStreak || 0);
    if (!isAI && (rt.answerLogs || []).length > 0) anaHTML += renderAnalyticsHTML(rt.name || '右隊', rt.answerLogs || [], rt.maxStreak || 0);
    document.getElementById('result-analytics').innerHTML = anaHTML;
    document.getElementById('btn-open-cert-right').classList.toggle('hidden', isAI);
  }

  function openCertModal(rec, side = 'left') {
    if (!rec) return;
    currentCertRecord = rec;
    currentCertSide = side;
    document.getElementById('cert-print-area').innerHTML = buildCertificatesHTML(rec, document.getElementById('chk-split-member').checked, side);
    elCert.classList.remove('hidden');
  }

  function openRecordsModal() {
    const list = loadRecords();
    const box = document.getElementById('records-list');
    box.innerHTML = list.length === 0
      ? '<div class="record-item">目前尚無學習紀錄，完成一場接力賽後會自動儲存喔！</div>'
      : list.map((r, i) => `
          <div class="record-item">
            <div class="record-item-head"><span>${r.className || ''}・${r.gradeLabel || ''}</span><span>${new Date(r.timestamp).toLocaleString('zh-TW')}</span></div>
            <div>🏆 勝方：<b>${r.winner}</b>｜🔵 ${r.leftTeam?.name}：答對 ${r.leftTeam?.correct}/${r.leftTeam?.total}（${r.leftTeam?.accuracy}%）</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" class="btn-pill" style="padding:4px 12px;font-size:0.78rem;" data-ana="${i}">📊 查看學習分析</button>
              <button type="button" class="btn-pill btn-cert-pill" style="padding:4px 12px;font-size:0.78rem;" data-i="${i}">🏅 列印本次獎狀</button>
            </div>
          </div>
        `).join('');
    box.querySelectorAll('button[data-ana]').forEach((b) => b.addEventListener('click', () => {
      const rec = list[Number(b.getAttribute('data-ana'))];
      elRecords.classList.add('hidden');
      populateResultModalFromRecord(rec);
      elResult.classList.remove('hidden');
    }));
    box.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => openCertModal(list[Number(b.getAttribute('data-i'))], 'left')));
    elRecords.classList.remove('hidden');
  }

  // --- Main Loop ---
  let prev = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) elBanner.classList.add('hidden');
    }
    stage.updatePopups(dt);

    if (gameState === 'INTRO') {
      introCinema.update(dt, sec, elIntroSub, enterTitleScreen);
    } else if (gameState === 'ENDING') {
      endingCinema.update(dt, sec, elIntroSub, onEndingComplete);
    } else if (gameState === 'TITLE') {
      introCinema.renderTitleBriefing(sec);
    } else if (gameState === 'SETUP') {
      // 60-Second Lineup Countdown! Auto-randomizes & launches if time hits 0!
      lineupCountdown -= dt;
      const sLeft = Math.max(0, Math.ceil(lineupCountdown));
      document.getElementById('lineup-countdown').textContent = `⏱ 排棒倒數：00:${String(sLeft).padStart(2, '0')}`;
      if (lineupCountdown <= 0) {
        setupConfig.leftOrder = shuffleIds(setupConfig.leftOrder);
        showToast('⏱ 1 分鐘時間到！系統已自動隨機排棒並起跑！');
        launchRace();
        return;
      }
      stage.renderPreviewTurntable(sec);
    } else if (gameState === 'BATON_PASS') {
      batonState.elapsed += dt;
      const t = batonState.elapsed;
      if (t < 2.3) elBatonSub.textContent = `🔥 【${batonState.teamName}】${batonState.fromName} 竭盡全力衝向接棒區！`;
      else if (t < 3.5) elBatonSub.textContent = `⚡ 關鍵交棒瞬間！${batonState.fromName} ➜ ${batonState.toName}！`;
      else if (t < BATON_CUTSCENE_SEC) elBatonSub.textContent = `🚀 ${batonState.toName} 接過金色接力棒全力爆衝！！`;
      else {
        elBatonOv.classList.add('hidden');
        if (batonState.returnTo === 'TITLE') {
          elTitle.classList.remove('hidden');
          gameState = 'TITLE';
        } else {
          elHud.classList.remove('hidden');
          gameState = 'RACE';
          syncHUD();
        }
        return;
      }
      stage.renderBatonPassCinematic(t, sec, batonState.teamName, batonState.fromName, batonState.toName);
    } else if (gameState === 'RACE') {
      if (!isPaused) {
        // Gentle passive jogging speed per character + stun countdown
        for (const side of ['left', 'right']) {
          const t = teams[side];
          if (t.stunTimer > 0) {
            t.stunTimer = Math.max(0, t.stunTimer - dt);
          } else {
            const sp = getRunnerSpec(t.order[t.legIndex]);
            advanceRunnerDistance(side, sp.passiveMetersPerSec * dt);
            if (gameState !== 'RACE') break;
          }
        }
        if (gameState === 'RACE' && teams.right.isAI) {
          const aiRes = aiProxy.update(dt, teams.right.question);
          if (aiRes) handleAnswer('right', aiRes.chosenIdx);
        }
        syncHUD();
      }
      stage.renderOverheadTrack(teams.left.totalMeters, teams.right.totalMeters, sec, teams.left.stunTimer > 0, teams.right.stunTimer > 0, true, dt);
    } else {
      stage.renderOverheadTrack(teams.left ? teams.left.totalMeters : 0, teams.right ? teams.right.totalMeters : 0, sec, false, false, false);
    }
  }

  // --- Events ---
  window.addEventListener('resize', () => stage.resize());
  elSkipIntro.addEventListener('click', () => {
    sound.playClick();
    if (gameState === 'ENDING') onEndingComplete();
    else enterTitleScreen();
  });
  document.getElementById('btn-replay-intro').addEventListener('click', () => { sound.playClick(); startIntroCinema(); });
  document.getElementById('btn-demo-ending').addEventListener('click', () => {
    sound.playClick();
    startEndingCinema({
      winnerName: '閃電怪獸隊',
      loserName: '烈焰怪獸隊',
      winRunnerId: 'dragon',
      loseRunnerId: 'tiger',
      winDragon: 'ice',
      loseDragon: 'flame',
    }, false);
  });
  document.getElementById('btn-last-analysis').addEventListener('click', () => {
    sound.playClick();
    if (currentCertRecord) elResult.classList.remove('hidden');
    else openRecordsModal();
  });
  document.getElementById('btn-start').addEventListener('click', () => { sound.playClick(); openSetupWithCountdown(); });
  document.getElementById('btn-cancel-setup').addEventListener('click', () => { sound.playClick(); enterTitleScreen(); });
  document.getElementById('btn-demo-baton').addEventListener('click', () => { introCinema.stop(); triggerBatonPassCutscene('left', 'tiger', 'dragon', 'TITLE'); });
  document.getElementById('grade-select').addEventListener('change', (e) => { sound.playClick(); setupConfig.grade = Number(e.target.value) || 3; populateTopics(setupConfig.grade); syncClassNameToGrade(setupConfig.grade); });
  document.getElementById('topic-select').addEventListener('change', (e) => { setupConfig.topic = e.target.value; });
  document.getElementById('mode-pvp').addEventListener('click', () => { sound.playClick(); setupConfig.aiRight = false; syncModeUI(); });
  document.getElementById('mode-ai').addEventListener('click', () => { sound.playClick(); setupConfig.aiRight = true; syncModeUI(); });
  document.getElementById('pick-dragon-ice').addEventListener('click', () => { sound.playClick(); setupConfig.dragonVariant = 'ice'; document.getElementById('pick-dragon-ice').classList.add('active'); document.getElementById('pick-dragon-flame').classList.remove('active'); showGuideForRunner('dragon'); });
  document.getElementById('pick-dragon-flame').addEventListener('click', () => { sound.playClick(); setupConfig.dragonVariant = 'flame'; document.getElementById('pick-dragon-flame').classList.add('active'); document.getElementById('pick-dragon-ice').classList.remove('active'); showGuideForRunner('dragon'); });
  document.getElementById('btn-shuffle-order').addEventListener('click', () => { sound.playClick(); setupConfig.leftOrder = shuffleIds(setupConfig.leftOrder); renderLineupList(); });
  document.getElementById('btn-launch-race').addEventListener('click', launchRace);

  for (const side of ['left', 'right']) {
    document.getElementById(`${side}-btn-help`).addEventListener('click', () => { sound.playClick(); document.getElementById(`${side}-formula`).classList.remove('hidden'); });
  }
  document.getElementById('btn-cam-mode').addEventListener('click', (e) => {
    sound.playClick();
    const m = stage.toggleCameraMode();
    e.currentTarget.textContent = m === 'front' ? '📷 前方' : '📷 全景';
    showToast(m === 'front' ? '📷 已切換為「前方追蹤鏡頭」（看角色賣力奔跑！）' : '📷 已切換為「400 公尺上拍全景」');
  });
  document.getElementById('btn-pause').addEventListener('click', (e) => { sound.playClick(); isPaused = !isPaused; e.currentTarget.textContent = isPaused ? '▶' : '⏸'; });
  document.getElementById('btn-mute').addEventListener('click', (e) => { e.currentTarget.textContent = sound.toggleMute() ? '🔇' : '🔊'; });
  document.getElementById('btn-records-ingame').addEventListener('click', openRecordsModal);
  document.getElementById('btn-open-records-title').addEventListener('click', openRecordsModal);
  document.getElementById('btn-close-records').addEventListener('click', () => elRecords.classList.add('hidden'));
  document.getElementById('btn-end-early').addEventListener('click', () => {
    if (gameState !== 'RACE') return;
    const w = teams.left.totalMeters > teams.right.totalMeters ? 'left' : teams.right.totalMeters > teams.left.totalMeters ? 'right' : 'draw';
    finishRace(w, '🏁 老師提前結束接力並完成學習行為結算！');
  });
  document.getElementById('btn-close-result').addEventListener('click', () => elResult.classList.add('hidden'));
  document.getElementById('btn-open-cert-left').addEventListener('click', () => openCertModal(currentCertRecord, 'left'));
  document.getElementById('btn-open-cert-right').addEventListener('click', () => openCertModal(currentCertRecord, 'right'));
  document.getElementById('btn-close-cert').addEventListener('click', () => elCert.classList.add('hidden'));
  document.getElementById('chk-split-member').addEventListener('change', () => { if (currentCertRecord) openCertModal(currentCertRecord, currentCertSide); });
  document.getElementById('btn-print-certs').addEventListener('click', () => window.print());
  document.getElementById('btn-export-now').addEventListener('click', () => { exportRecordsToFile(); showToast('💾 已匯出學習紀錄！'); });
  document.getElementById('btn-export-json').addEventListener('click', () => { exportRecordsToFile(); showToast('💾 已匯出學習紀錄！'); });
  document.getElementById('input-import-json').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { const r = await importRecordsFromFile(f); showToast(`✅ 匯入 ${r.imported} 筆紀錄！`); openRecordsModal(); } catch (err) { showToast(`❌ ${err.message}`); }
    e.target.value = '';
  });
  document.getElementById('btn-clear-records').addEventListener('click', () => { clearRecords(); openRecordsModal(); });
  document.getElementById('btn-play-again').addEventListener('click', () => { elResult.classList.add('hidden'); openSetupWithCountdown(); });
  document.getElementById('btn-back-title').addEventListener('click', () => { elResult.classList.add('hidden'); elTitle.classList.remove('hidden'); gameState = 'TITLE'; });
  document.getElementById('dev-badge').addEventListener('click', () => { sound.playClick(); showToast(DEV_META.easterEggQuotes[devClicks++ % DEV_META.easterEggQuotes.length]); });

  // Boot with Opening Story Cinema!
  startIntroCinema();
  requestAnimationFrame(tick);
})(window);
