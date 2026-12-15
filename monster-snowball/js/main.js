/**
 * Main Game Controller for 怪獸的數字比大小—雪球大賽 v1.0
 * Co-Developed by: 貓老師 (Cat Teacher) × 筱嵐 (Xiaolan / Antigravity)
 *
 * State Machine:
 *   CINEMATIC -> TITLE -> SETUP -> SALUTE -> BATTLE -> RESULT
 */

(function (global) {
  const {
    DEV_META,
    printDeveloperTrace,
    attachHiddenWatermark,
    sound,
    GRADE_CONFIGS,
    generateQuestion,
    IntermediateStudentAI,
    loadRecords,
    saveRecord,
    clearRecords,
    saveLastSetup,
    loadLastSetup,
    exportRecordsToFile,
    importRecordsFromFile,
    analyzeLearningBehavior,
    renderAnalyticsHTML,
    buildCertificatesHTML,
    v3,
    Pure3DRenderer,
    renderVoxelBlockTitle,
    MonsterCharacter,
    SnowArena,
    CinematicDirector,
  } = global.SnowballGame;

// Hidden developer trace in console & window metadata
printDeveloperTrace();
attachHiddenWatermark(window);

// --- DOM Elements ---
const elScene = document.getElementById('scene-container');
const elCinematicOverlay = document.getElementById('cinematic-overlay');
const elCinematicSub = document.getElementById('cinematic-subtitle');
const elTitleOverlay = document.getElementById('title-overlay');
const elTitleCanvas = document.getElementById('voxelTitleCanvas');
const elSetupModal = document.getElementById('setup-modal');
const elBattleHud = document.getElementById('battle-hud');
const elBattleBanner = document.getElementById('battle-banner');
const elResultModal = document.getElementById('result-modal');
const elCertModal = document.getElementById('cert-modal');
const elRecordsModal = document.getElementById('records-modal');
const elToast = document.getElementById('toast');

// --- Pure Vanilla JS 3D Canvas Renderer (ZERO Three.js!) ---
const canvas = document.createElement('canvas');
elScene.innerHTML = '';
elScene.appendChild(canvas);
const renderer = new Pure3DRenderer(canvas);

// --- Arena & Teams ---
const arena = new SnowArena();

// Left Team (我方): Blue Slime, Red Slime, Ice/Frost Dragon
const leftChars = [
  new MonsterCharacter('blueSlime', 'left', v3(-6.2, 0, 2.7)),
  new MonsterCharacter('redSlime', 'left', v3(-6.6, 0, -2.5)),
  new MonsterCharacter('dragon', 'left', v3(-10.2, 0, 0.0)),
];

// Right Team (敵方): Blue Slime, Red Slime, Flame Dragon
const rightChars = [
  new MonsterCharacter('blueSlime', 'right', v3(6.2, 0, -2.7)),
  new MonsterCharacter('redSlime', 'right', v3(6.6, 0, 2.5)),
  new MonsterCharacter('dragon', 'right', v3(10.2, 0, 0.0)),
];

const cinematic = new CinematicDirector(renderer, arena, leftChars, rightChars);

// --- Game State ---
const MATCH_DURATION_SEC = 10 * 60; // 10 minutes
let gameState = 'CINEMATIC'; // CINEMATIC | TITLE | SETUP | SALUTE | BATTLE | RESULT
const battleTop = elBattleHud.querySelector('.hud-top');
const battlePanels = Array.from(elBattleHud.querySelectorAll('.quiz-panel, .ai-status-panel'));
let stageBounds = null, stageDirty = true, fittedLastFrame = false;
if (window.ResizeObserver) {
  const hudObserver = new ResizeObserver(() => { stageDirty = true; });
  [battleTop, ...battlePanels].forEach(node => hudObserver.observe(node));
}
function measureBattleFrame() {
  const top = battleTop.getBoundingClientRect().bottom;
  const edges = battlePanels.filter(panel => !panel.classList.contains('hidden')).map(panel => panel.getBoundingClientRect().top);
  const bottom = Math.min(renderer.height, ...edges);
  const margin = Math.max(10, renderer.height * .017);
  elBattleHud.style.setProperty('--battle-note-y', (top + 4) + 'px');
  stageBounds = [top + margin * 2.5, bottom - margin];
  stageDirty = false;
}
let matchTimeLeft = MATCH_DURATION_SEC;
let saluteEndsAt = 0;
let bannerTimer = 0;
let devBadgeClicks = 0;
let currentCertRecord = null;

const setupConfig = {
  grade: 1,
  topic: 'g1_all',
  className: '一年甲班',
  aiRight: true,
  leftTeamName: '冰雪史萊姆隊',
  rightTeamName: '烈焰雪怪 AI 隊',
  leftMembers: [],
  rightMembers: [],
};

const teamState = {
  left: null,
  right: null,
};

const aiProxy = new IntermediateStudentAI(1);

function createTeamRuntime(side, name, members, isAI) {
  return {
    side,
    name,
    members,
    isAI,
    chars: side === 'left' ? leftChars : rightChars,
    base: side === 'left' ? arena.leftBase : arena.rightBase,
    correct: 0,
    total: 0,
    streak: 0,
    maxStreak: 0,
    question: generateQuestion(setupConfig.grade, setupConfig.topic),
    questionShownAt: performance.now(),
    answerLogs: [],
    wrongLogs: [],
    autoThrowTimer: 0.8 + Math.random() * 0.6,
    lockInputUntil: 0,
  };
}

// --- Toast & Banner Helpers ---
let toastTimeout = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => elToast.classList.add('hidden'), 2800);
}

function showBanner(msg, duration = 2.0) {
  elBattleBanner.textContent = msg;
  elBattleBanner.classList.remove('hidden');
  bannerTimer = duration;
}

// --- Opening Cinematic & Title ---
const resultCountdown = document.getElementById('result-countdown');
let resultDeadline = 0;
let displayedSeconds = -1;

function startResultCountdown() {
  resultDeadline = performance.now() + 30000;
  displayedSeconds = -1;
  updateResultCountdown(performance.now());
}

function updateResultCountdown(now) {
  const remaining = Math.ceil((resultDeadline - now) / 1000);
  if (remaining <= 0) {
    enterTitleScreen();
  } else if (remaining !== displayedSeconds) {
    displayedSeconds = remaining;
    resultCountdown.textContent = remaining + ' 秒後回到遊戲主頁';
  }
}

let demoThrowDelay = 0;
let demoTurn = 0;

function updateTitleRally(dt) {
  demoThrowDelay -= dt;
  if (demoThrowDelay > 0) return;
  const leftThrows = demoTurn % 2 === 0;
  const attackers = leftThrows ? leftChars : rightChars;
  const defenders = leftThrows ? rightChars : leftChars;
  const thrower = attackers[Math.floor(demoTurn / 2) % attackers.length];
  const target = defenders[Math.floor(Math.random() * defenders.length)];
  thrower.triggerThrow();
  const size = thrower.type === 'dragon' ? 4 : 2;
  arena.spawnSnowball(thrower.getMouthWorldPosition(), target.getMouthWorldPosition(), null, size);
  demoTurn++;
  demoThrowDelay = 0.85 + Math.random() * 0.4;
}

function enterTitleScreen() {
  arena.resetSnow();
  resetCharacterStates();
  demoTurn = 0;
  demoThrowDelay = 0.35;
  openingMusic.pause();
  gameState = 'TITLE';
  elCinematicOverlay.classList.add('hidden');
  elBattleHud.classList.add('hidden');
  elSetupModal.classList.add('hidden');
  elResultModal.classList.add('hidden');
  elTitleOverlay.classList.remove('hidden');
  renderVoxelBlockTitle(elTitleCanvas, '怪獸的數字比大小', '— 雪球大賽 —');
}

const openingMusic = new Audio('./opening.wav');
openingMusic.volume = 0.75;
const introMusicButton = document.getElementById('btn-intro-music');
introMusicButton.addEventListener('click', startOpeningCinematic);
function startOpeningCinematic() {
  introMusicButton.classList.add('hidden');
  openingMusic.currentTime = 0;
  openingMusic.muted = sound.muted;
  openingMusic.play().catch(error => {
    if (error.name === 'NotAllowedError' && cinematic.active) introMusicButton.classList.remove('hidden');
  });
  gameState = 'CINEMATIC';
  arena.resetSnow();
  resetCharacterStates();
  elTitleOverlay.classList.add('hidden');
  elBattleHud.classList.add('hidden');
  elSetupModal.classList.add('hidden');
  elResultModal.classList.add('hidden');
  elCinematicOverlay.classList.remove('hidden');

  cinematic.start(
    () => {
      sound.playDragonAwaken();
      enterTitleScreen();
    },
    (sub) => {
      elCinematicSub.textContent = sub;
    }
  );
}

function resetCharacterStates() {
  for (const c of [...leftChars, ...rightChars]) {
    c.buried = false;
    c.slowed = false;
    c.awakened = false;
    c.awakenTimer = 0;
    c.saluteAmount = 0;
    c.roarAmount = 0;
    c.currentSnowHeight = 0;
  }
}

// --- Setup Modal Logic (Grade Dropdown + Curriculum Viewpoint + Topic Selector) ---
function populateTopicsForGrade(grade, preferredTopic = null) {
  const cfg = GRADE_CONFIGS[grade] || GRADE_CONFIGS[1];
  const topicSel = document.getElementById('topic-select');
  topicSel.innerHTML = '';
  for (const t of cfg.topics) {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.label;
    topicSel.appendChild(opt);
  }
  const chosen = preferredTopic && cfg.topics.some((t) => t.id === preferredTopic)
    ? preferredTopic
    : cfg.topics[0].id;
  topicSel.value = chosen;
  setupConfig.topic = chosen;
  document.getElementById('grade-desc').textContent = cfg.viewpoint;
}

// Automatically align the grade prefix of the class name (e.g. 四年甲班 -> 二年甲班, 401 -> 201)
const GRADE_ZH = ['', '一', '二', '三', '四', '五', '六'];
function syncClassNameToGrade(grade) {
  const g = Math.min(6, Math.max(1, Number(grade) || 1));
  const input = document.getElementById('input-class');
  const cur = (input.value || '').trim();
  const zh = GRADE_ZH[g];
  let next;
  if (!cur) {
    next = `${zh}年甲班`;
  } else if (/^[一二三四五六]年/.test(cur)) {
    next = cur.replace(/^[一二三四五六]年/, `${zh}年`);
  } else if (/^[1-6]年/.test(cur)) {
    next = cur.replace(/^[1-6]年/, `${g}年`);
  } else if (/^[1-6]\d{2}$/.test(cur)) {
    next = `${g}${cur.slice(1)}`;
  } else {
    next = `${zh}年甲班`;
  }
  input.value = next;
  setupConfig.className = next;
}

function initSetupUI() {
  const saved = loadLastSetup();
  if (saved) Object.assign(setupConfig, saved);

  const gradeSel = document.getElementById('grade-select');
  gradeSel.value = String(setupConfig.grade || 1);
  populateTopicsForGrade(setupConfig.grade || 1, setupConfig.topic);

  document.getElementById('input-class').value = setupConfig.className || `${GRADE_ZH[setupConfig.grade || 1]}年甲班`;
  syncClassNameToGrade(setupConfig.grade || 1);
  document.getElementById('input-left-team').value = setupConfig.leftTeamName || '冰雪史萊姆隊';
  document.getElementById('input-right-team').value = setupConfig.rightTeamName || '烈焰雪怪 AI 隊';

  const leftInputs = document.querySelectorAll('#left-members-inputs .member-input');
  leftInputs.forEach((inp, i) => {
    inp.value = setupConfig.leftMembers[i] || '';
  });
  const rightInputs = document.querySelectorAll('#right-members-inputs .member-input');
  rightInputs.forEach((inp, i) => {
    inp.value = setupConfig.rightMembers[i] || '';
  });

  syncModeUI();
}

function syncModeUI() {
  document.getElementById('mode-ai').classList.toggle('active', setupConfig.aiRight);
  document.getElementById('mode-pvp').classList.toggle('active', !setupConfig.aiRight);
  document.getElementById('right-ai-note').classList.toggle('hidden', !setupConfig.aiRight);
  document.getElementById('right-members-wrap').classList.toggle('hidden', setupConfig.aiRight);
  document.getElementById('right-team-heading').textContent = setupConfig.aiRight
    ? '🔴 右隊（AI 中階代理）'
    : '🔴 右隊（玩家組）';
}

function readSetupFromForm() {
  setupConfig.grade = Number(document.getElementById('grade-select').value) || 1;
  setupConfig.topic = document.getElementById('topic-select').value;
  setupConfig.className = document.getElementById('input-class').value.trim() || '未填寫班級';
  setupConfig.leftTeamName = document.getElementById('input-left-team').value.trim() || '冰雪史萊姆隊';
  setupConfig.rightTeamName =
    document.getElementById('input-right-team').value.trim() ||
    (setupConfig.aiRight ? '烈焰雪怪 AI 隊' : '烈焰史萊姆隊');

  setupConfig.leftMembers = Array.from(document.querySelectorAll('#left-members-inputs .member-input'))
    .map((el) => el.value.trim())
    .filter(Boolean)
    .slice(0, 5);

  setupConfig.rightMembers = setupConfig.aiRight
    ? ['AI 中階代理']
    : Array.from(document.querySelectorAll('#right-members-inputs .member-input'))
        .map((el) => el.value.trim())
        .filter(Boolean)
        .slice(0, 5);

  saveLastSetup(setupConfig);
}

// --- Match Start & Salute ---
function launchMatch() {
  readSetupFromForm();
  sound.playSalute();

  arena.resetSnow();
  resetCharacterStates();
  matchTimeLeft = MATCH_DURATION_SEC;

  teamState.left = createTeamRuntime('left', setupConfig.leftTeamName, setupConfig.leftMembers, false);
  teamState.right = createTeamRuntime('right', setupConfig.rightTeamName, setupConfig.rightMembers, setupConfig.aiRight);
  aiProxy.setGrade(setupConfig.grade);
  aiProxy.reset();

  elTitleOverlay.classList.add('hidden');
  elSetupModal.classList.add('hidden');
  elResultModal.classList.add('hidden');
  elBattleHud.classList.remove('hidden');

  // Configure quiz dock for AI vs 2-Group VS
  const dock = document.getElementById('quiz-dock');
  const aiPanel = document.getElementById('ai-status-panel');
  const rightQuiz = document.getElementById('right-quiz-panel');
  if (setupConfig.aiRight) {
    dock.classList.add('single-mode');
    dock.classList.remove('dual-mode');
    aiPanel.classList.remove('hidden');
    rightQuiz.classList.add('hidden');
  } else {
    dock.classList.remove('single-mode');
    dock.classList.add('dual-mode');
    aiPanel.classList.add('hidden');
    rightQuiz.classList.remove('hidden');
  }

  const cfg = GRADE_CONFIGS[setupConfig.grade] || GRADE_CONFIGS[1];
  const topicObj = cfg.topics.find((t) => t.id === setupConfig.topic) || cfg.topics[0];
  document.getElementById('hud-grade-pill').textContent =
    `${cfg.label}・${setupConfig.className}｜${topicObj.label}`;
  document.getElementById('hud-left-name').textContent = teamState.left.name;
  document.getElementById('hud-right-name').textContent = teamState.right.name;
  document.getElementById('hud-left-members').textContent =
    teamState.left.members.length > 0 ? `組員：${teamState.left.members.join('、')}` : '組員：自由挑戰';
  document.getElementById('hud-right-members').textContent =
    teamState.right.isAI
      ? '🤖 AI 中階學生代理'
      : teamState.right.members.length > 0
      ? `組員：${teamState.right.members.join('、')}`
      : '組員：自由挑戰';

  renderQuestion('left');
  renderQuestion('right');
  syncBattleHUD();

  // Start Salute sequence!
  gameState = 'SALUTE';
  saluteEndsAt = performance.now() + 2400;
  quizButtons.forEach(button => { button.disabled = true; });
  showBanner('🙇 雙方敬禮！等「開始」亮起再答題。', 2.4);
}

// --- Question Rendering & Answer Processing ---
function renderQuestion(side) {
  const ts = teamState[side];
  if (!ts) return;
  ts.questionShownAt = performance.now();
  const q = ts.question;
  if (side === 'left') {
    document.getElementById('left-q-a').innerHTML = q.left.html;
    document.getElementById('left-q-b').innerHTML = q.right.html;
    const op = document.getElementById('left-q-op');
    op.textContent = '?';
    op.className = 'q-op';
  } else if (ts.isAI) {
    document.getElementById('ai-current-q').innerHTML = `${q.left.html} &nbsp;?&nbsp; ${q.right.html}`;
  } else {
    document.getElementById('right-q-a').innerHTML = q.left.html;
    document.getElementById('right-q-b').innerHTML = q.right.html;
    const op = document.getElementById('right-q-op');
    op.textContent = '?';
    op.className = 'q-op';
  }
}

function getOpponentTargetPoint(attackerSide) {
  const opp = attackerSide === 'left' ? teamState.right : teamState.left;
  // Aim toward an active opponent character (or center of their 10x10 snow base)
  const activeOpp = opp.chars.filter((c) => !c.buried);
  const pickChar = activeOpp.length > 0
    ? activeOpp[Math.floor(Math.random() * activeOpp.length)]
    : opp.chars[Math.floor(Math.random() * opp.chars.length)];
  return v3(
    pickChar.homePos.x + (Math.random() - 0.5) * 2.2,
    0.6 + Math.min(3.0, opp.base.getHeightAtWorld(pickChar.homePos.x, pickChar.homePos.z) * 0.25),
    pickChar.homePos.z + (Math.random() - 0.5) * 2.2
  );
}

function fireMonsterSnowball(side, charType, blockSize) {
  const ts = teamState[side];
  const oppSide = side === 'left' ? 'right' : 'left';
  const attacker = ts.chars.find((c) => c.type === charType);
  if (!attacker) return false;

  // If buried, only Awakened Dragon can break free!
  if (attacker.buried && !(charType === 'dragon' && blockSize >= 10)) {
    return false;
  }

  attacker.triggerThrow();
  const origin = attacker.getMouthWorldPosition();
  const target = getOpponentTargetPoint(side);
  sound.playThrow(blockSize);

  arena.spawnSnowball(origin, target, oppSide, blockSize, () => {
    sound.playSnowHit(blockSize);
  });
  return true;
}

function handleAnswer(side, chosenSymbol) {
  if (gameState !== 'BATTLE') return;
  const ts = teamState[side];
  if (!ts) return;
  const now = performance.now();
  if (!ts.isAI && now < ts.lockInputUntil) return;

  const q = ts.question;
  const isCorrect = chosenSymbol === q.answer;
  const timeMs = Math.max(120, Math.round(now - (ts.questionShownAt || now)));
  ts.total++;
  ts.answerLogs.push({
    question: `${q.left.text} ? ${q.right.text}`,
    chosen: chosenSymbol,
    correct: q.answer,
    isCorrect,
    timeMs,
  });

  if (!ts.isAI) {
    const opEl = document.getElementById(side === 'left' ? 'left-q-op' : 'right-q-op');
    opEl.textContent = chosenSymbol;
    opEl.className = `q-op ${isCorrect ? 'correct' : 'wrong'}`;
    ts.lockInputUntil = now + 340;
  }

  if (isCorrect) {
    ts.correct++;
    ts.streak++;
    if (ts.streak > ts.maxStreak) ts.maxStreak = ts.streak;
    sound.playCorrect(ts.streak);

    const blueSlime = ts.chars.find((c) => c.type === 'blueSlime');
    const redSlime = ts.chars.find((c) => c.type === 'redSlime');
    const dragon = ts.chars.find((c) => c.type === 'dragon');
    const allSlimesBuried = blueSlime.buried && redSlime.buried;

    // 1. Every correct answer: Blue Slime throws 2-block snowball (unless buried)
    if (!blueSlime.buried) {
      fireMonsterSnowball(side, 'blueSlime', 2);
    }

    // 2. 3+ streak: Red Slime ALSO throws 4-block snowball (unless buried)
    if (ts.streak >= 3 && !redSlime.buried) {
      setTimeout(() => {
        if (gameState === 'BATTLE') fireMonsterSnowball(side, 'redSlime', 4);
      }, 140);
      if (ts.streak === 3) {
        showBanner(`🔴 ${ts.name} 連對 3 題！紅史萊姆發射 4 格大雪球！`, 2.0);
      }
    }

    // 3. 10+ streak (every 10 or 10+): Dragon Awakening! Becomes sole active attacker even if buried & blasts 10-block mega snowball!
    if (ts.streak >= 10 && (ts.streak === 10 || ts.streak % 5 === 0)) {
      dragon.triggerAwaken(10.0);
      // Clear snow around awakened dragon so it bursts free!
      ts.base.clearSnowAroundWorld(dragon.homePos.x, dragon.homePos.z, 3.2, 3.5);
      arena.spawnDragonBreathJet(
        dragon.getMouthWorldPosition(),
        side === 'left' ? 0x38bdf8 : 0xfb923c,
        24
      );
      sound.playDragonAwaken();
      showBanner(`🐉 ${ts.name} 連對 ${ts.streak} 題！龍系覺醒・10 格超級雪球！`, 2.6);
      setTimeout(() => {
        if (gameState === 'BATTLE') fireMonsterSnowball(side, 'dragon', 10);
      }, 240);
    } else if (allSlimesBuried && !dragon.awakened) {
      // Hint to player when slimes are buried: keep streaking to awaken the Dragon!
      if (!ts.isAI) {
        showToast(`⛄ 史萊姆被埋住了！目前已連對 ${ts.streak}/10 題，連對 10 題喚醒巨龍！`);
      }
    }
  } else {
    ts.streak = 0;
    ts.wrongLogs.push({
      question: `${q.left.text} ? ${q.right.text}`,
      chosen: chosenSymbol,
      correct: q.answer,
    });
    if (!ts.isAI) sound.playWrong();
  }

  // Advance to next question after brief visual feedback
  setTimeout(() => {
    if (gameState !== 'BATTLE') return;
    ts.question = generateQuestion(setupConfig.grade, setupConfig.topic);
    renderQuestion(side);
    syncBattleHUD();
  }, ts.isAI ? 120 : 320);

  syncBattleHUD();
}

// --- HUD Synchronization ---
function syncBattleHUD() {
  if (!teamState.left || !teamState.right) return;
  const mins = Math.floor(Math.max(0, matchTimeLeft) / 60);
  const secs = Math.floor(Math.max(0, matchTimeLeft) % 60);
  document.getElementById('hud-timer').textContent =
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  for (const side of ['left', 'right']) {
    const ts = teamState[side];
    const avgSnow = ts.base.getAverageHeight();
    const maxSnow = ts.base.getMaxHeight();
    const shownSnow = Math.min(50, Math.max(avgSnow, maxSnow * 0.75));

    document.getElementById(`hud-${side}-streak`).textContent = `連對 ${ts.streak}`;
    document.getElementById(`hud-${side}-snow-val`).textContent = shownSnow.toFixed(1);
    document.getElementById(`hud-${side}-snow-fill`).style.width = `${Math.min(100, (shownSnow / 12) * 100)}%`;

    const chips = document.querySelectorAll(`#hud-${side}-chars .char-chip`);
    chips.forEach((chip) => {
      const type = chip.getAttribute('data-char');
      const ch = ts.chars.find((c) => c.type === type);
      if (!ch) return;
      chip.classList.remove('slowed', 'buried', 'awakened');
      const baseLabel =
        type === 'blueSlime' ? '🔵 藍史萊姆' : type === 'redSlime' ? '🔴 紅史萊姆' : side === 'left' ? '🐉 冰霜龍' : '🐉 烈焰龍';
      if (ch.awakened) {
        chip.classList.add('awakened');
        chip.textContent = `${baseLabel} ✨覺醒`;
      } else if (ch.buried) {
        chip.classList.add('buried');
        chip.textContent = `${baseLabel} ⛄被埋`;
      } else if (ch.slowed) {
        chip.classList.add('slowed');
        chip.textContent = `${baseLabel} ❄️遲緩`;
      } else {
        chip.textContent = baseLabel;
      }
    });
  }

  document.getElementById('left-score-text').textContent =
    `答對 ${teamState.left.correct} / ${teamState.left.total}`;
  document.getElementById('right-score-text').textContent =
    `答對 ${teamState.right.correct} / ${teamState.right.total}`;
  document.getElementById('right-score-text-ai').textContent =
    `AI 答對 ${teamState.right.correct} / ${teamState.right.total}`;
  document.getElementById('ai-thought-text').textContent = aiProxy.lastActionText;
}

// --- End Match & Save Learning Record ---
function finishMatch(winnerSide, reasonText) {
  if (gameState === 'RESULT') return;
  gameState = 'RESULT';
  sound.playVictory();
  arena.clearProjectiles();

  const left = teamState.left;
  const right = teamState.right;
  const winnerName =
    winnerSide === 'left' ? left.name : winnerSide === 'right' ? right.name : '平手！';

  const leftAcc = left.total > 0 ? Math.round((left.correct / left.total) * 100) : 0;
  const rightAcc = right.total > 0 ? Math.round((right.correct / right.total) * 100) : 0;

  const cfgRec = GRADE_CONFIGS[setupConfig.grade] || GRADE_CONFIGS[1];
  const topicRec = cfgRec.topics.find((t) => t.id === setupConfig.topic) || cfgRec.topics[0];
  const leftAnalytics = analyzeLearningBehavior(left.answerLogs, left.maxStreak);

  // Persist learning record automatically (including full response-time analytics!)
  currentCertRecord = saveRecord({
    className: setupConfig.className,
    grade: setupConfig.grade,
    gradeLabel: `${cfgRec.label}（${topicRec.label}）`,
    mode: setupConfig.aiRight ? 'AI中階代理' : '雙組對戰',
    winner: winnerName,
    reason: reasonText,
    durationSec: Math.round(MATCH_DURATION_SEC - matchTimeLeft),
    leftTeam: {
      name: left.name,
      members: left.members,
      correct: left.correct,
      total: left.total,
      accuracy: leftAcc,
      maxStreak: left.maxStreak,
      snowDepth: Number(left.base.getAverageHeight().toFixed(2)),
      analytics: leftAnalytics,
      answerLogs: left.answerLogs.slice(0, 120),
      wrongLogs: left.wrongLogs.slice(0, 20),
    },
    rightTeam: {
      name: right.name,
      members: right.members,
      correct: right.correct,
      total: right.total,
      accuracy: rightAcc,
      maxStreak: right.maxStreak,
      snowDepth: Number(right.base.getAverageHeight().toFixed(2)),
    },
  });

  document.getElementById('result-title').textContent =
    winnerSide === 'draw' ? '🤝 雙方平手！精彩對決！' : `🏆 恭喜「${winnerName}」獲勝！`;
  document.getElementById('result-reason').textContent = reasonText;

  document.getElementById('result-stats').innerHTML = `
    <div class="stat-box">
      <strong>🔵 ${left.name}</strong><br/>
      組員：${left.members.length ? left.members.join('、') : '未登記'}<br/>
      答對題數：<b>${left.correct} / ${left.total}</b>（正確率 ${leftAcc}%）<br/>
      最高連對：<b>${left.maxStreak} 題</b>｜平均耗時 <b>${leftAnalytics.avgSec} 秒</b><br/>
      基地積雪：${left.base.getAverageHeight().toFixed(1)} 格
    </div>
    <div class="stat-box">
      <strong>🔴 ${right.name}</strong><br/>
      組員：${right.isAI ? '🤖 AI 中階代理' : right.members.length ? right.members.join('、') : '未登記'}<br/>
      答對題數：<b>${right.correct} / ${right.total}</b>（正確率 ${rightAcc}%）<br/>
      最高連對：<b>${right.maxStreak} 題</b><br/>
      基地積雪：${right.base.getAverageHeight().toFixed(1)} 格
    </div>
  `;

  document.getElementById('result-analytics').innerHTML = renderAnalyticsHTML(
    left.name,
    left.members,
    left.answerLogs,
    left.maxStreak
  );

  const wrongsEl = document.getElementById('result-wrongs');
  if (left.wrongLogs.length === 0) {
    wrongsEl.innerHTML = '✨ <strong>太棒了！我方本次零答錯，完全掌握大小比對！</strong>';
  } else {
    const items = left.wrongLogs
      .slice(0, 12)
      .map((w) => `<li><code>${w.question}</code> → 選了 <b>${w.chosen}</b>，正確應為 <b>${w.correct}</b></li>`)
      .join('');
    wrongsEl.innerHTML = `<strong>📝 我方錯題小複習（共 ${left.wrongLogs.length} 題）：</strong><ul style="margin:6px 0 0;padding-left:20px;">${items}</ul>`;
  }

  elResultModal.classList.remove('hidden');
  startResultCountdown();
}

// --- Certificate Preview & Paginated Print ---
function openCertificateModal(record) {
  if (!record) return;
  currentCertRecord = record;
  const split = document.getElementById('chk-split-member').checked;
  document.getElementById('cert-print-area').innerHTML = buildCertificatesHTML(record, split);
  elCertModal.classList.remove('hidden');
}

// --- Records Modal ---
function openRecordsModal() {
  const list = loadRecords();
  const container = document.getElementById('records-list');
  if (list.length === 0) {
    container.innerHTML = '<div class="record-item">目前尚無學習紀錄，完成一場雪球大賽後會自動儲存喔！</div>';
  } else {
    container.innerHTML = list
      .map((r, idx) => {
        const dtStr = new Date(r.timestamp).toLocaleString('zh-TW');
        const lMembers = r.leftTeam?.members?.length ? r.leftTeam.members.join('、') : '未登記';
        const avgStr = r.leftTeam?.analytics ? `｜平均 ${r.leftTeam.analytics.avgSec} 秒（${r.leftTeam.analytics.styleTag}）` : '';
        return `
          <div class="record-item">
            <div class="record-item-head">
              <span>${r.className || ''}・${r.gradeLabel || ''}（${r.mode || ''}）</span>
              <span>${dtStr}</span>
            </div>
            <div>🏆 勝方：<b>${r.winner}</b>（${r.reason || ''}）</div>
            <div>🔵 ${r.leftTeam?.name}［${lMembers}］：答對 ${r.leftTeam?.correct}/${r.leftTeam?.total}（${r.leftTeam?.accuracy}%），最高連對 ${r.leftTeam?.maxStreak} 題${avgStr}</div>
            <div>🔴 ${r.rightTeam?.name}：答對 ${r.rightTeam?.correct}/${r.rightTeam?.total}（${r.rightTeam?.accuracy}%），最高連對 ${r.rightTeam?.maxStreak} 題</div>
            <button type="button" class="btn-pill btn-cert-pill record-cert-btn" data-rec-idx="${idx}">🏅 列印本次獎狀（貓腳印印章）</button>
          </div>
        `;
      })
      .join('');
    container.querySelectorAll('.record-cert-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-rec-idx'));
        if (list[i]) openCertificateModal(list[i]);
      });
    });
  }
  elRecordsModal.classList.remove('hidden');
}

// --- Main Update Loop ---
let prevTime = performance.now();

function teamDanger(chars) {
  let peak = 0;
  let total = 0;
  for (const ch of chars) {
    const depth = ch.awakened ? 0 : Math.min(1, ch.currentSnowHeight / ch.burySnowHeight);
    peak = Math.max(peak, depth);
    total += depth;
  }
  return 0.4 * peak + 0.6 * total / chars.length;
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsedSec = now * 0.001;

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) elBattleBanner.classList.add('hidden');
  }

  if (gameState === 'CINEMATIC') {
    cinematic.update(dt);
    for (const c of [...leftChars, ...rightChars]) c.update(dt, elapsedSec, false);
  } else if (gameState === 'TITLE' || gameState === 'SETUP') {
    cinematic.setTitleOrbit(elapsedSec);
    const rally = gameState === 'TITLE';
    for (const c of [...leftChars, ...rightChars]) c.update(dt, elapsedSec, rally);
    if (rally) updateTitleRally(dt);
  } else if (gameState === 'SALUTE') {
    cinematic.setBattleView(0.07);
    const saluteTimer = Math.max(0, (saluteEndsAt - now) / 1000);
    // Cute synchronized bow!
    const bowWave = Math.sin(Math.max(0, Math.min(1, (2.4 - saluteTimer) / 1.8)) * Math.PI);
    for (const c of [...leftChars, ...rightChars]) {
      c.saluteAmount = bowWave;
      c.update(dt, elapsedSec, false);
    }
    if (saluteTimer <= 0) {
      for (const c of [...leftChars, ...rightChars]) c.saluteAmount = 0;
      sound.resetBattleMusic();
      gameState = 'BATTLE';
      quizButtons.forEach(button => { button.disabled = false; });
      const startNow = performance.now();
      teamState.left.questionShownAt = startNow;
      teamState.right.questionShownAt = startNow;
      showBanner('❄️ 雪球大戰開始！快比大小丟雪球！', 1.8);
    }
  } else if (gameState === 'BATTLE') {
    cinematic.setBattleView(0.06);
    matchTimeLeft -= dt;

    // Update each team's snow states, auto slime snowball throwing, and burial check
    for (const side of ['left', 'right']) {
      const ts = teamState[side];
      for (const ch of ts.chars) {
        const localH = ts.base.getHeightAtWorld(ch.homePos.x, ch.homePos.z);
        ch.updateSnowState(localH);
        ch.update(dt, elapsedSec, true);
      }

      // Slimes continuously toss small 1-block snowballs (slower when snow > character height, stopped if buried!)
      const activeSlimes = ts.chars.filter((c) => c.type !== 'dragon' && !c.buried);
      if (activeSlimes.length > 0) {
        const avgSpeed = activeSlimes.reduce((acc, c) => acc + c.getSpeedFactor(), 0) / activeSlimes.length;
        ts.autoThrowTimer -= dt * avgSpeed;
        if (ts.autoThrowTimer <= 0) {
          ts.autoThrowTimer = 1.65 + Math.random() * 0.7;
          const thrower = activeSlimes[Math.floor(Math.random() * activeSlimes.length)];
          fireMonsterSnowball(side, thrower.type, 1);
        }
      }
    }

    sound.updateBattleMusic(Math.max(teamDanger(leftChars), teamDanger(rightChars)));

    // Update AI Proxy if Right Team is AI
    if (teamState.right.isAI) {
      const rightActive = teamState.right.chars.some((c) => !c.buried);
      const slowedFactor = teamState.right.chars.some((c) => c.slowed) ? 0.85 : 1.0;
      if (rightActive) {
        const aiRes = aiProxy.update(dt, teamState.right.question, slowedFactor);
        if (aiRes) {
          handleAnswer('right', aiRes.chosen);
        }
      }
    }

    syncBattleHUD();

    // Check End Condition 1: All characters on one side completely buried in snow!
    const leftAllBuried = teamState.left.chars.every((c) => c.buried);
    const rightAllBuried = teamState.right.chars.every((c) => c.buried);
    if (leftAllBuried || rightAllBuried) {
      if (rightAllBuried && !leftAllBuried) {
        finishMatch('left', '⛄ 敵方全體怪獸都被埋進雪堆裡了！我方大獲全勝！');
      } else if (leftAllBuried && !rightAllBuried) {
        finishMatch('right', '⛄ 我方全體怪獸都被埋進雪堆裡了！下次再挑戰！');
      } else {
        finishMatch('draw', '⛄ 雙方怪獸同時被雪堆淹沒，精彩平手！');
      }
    } else if (matchTimeLeft <= 0) {
      // Check End Condition 2: 10 minutes elapsed
      const lSnow = teamState.left.base.getAverageHeight();
      const rSnow = teamState.right.base.getAverageHeight();
      if (lSnow < rSnow - 0.1) {
        finishMatch('left', '⏱ 10 分鐘時間到！我方積雪較少、成功守住基地！');
      } else if (rSnow < lSnow - 0.1) {
        finishMatch('right', '⏱ 10 分鐘時間到！敵方積雪較少獲勝！');
      } else if (teamState.left.correct > teamState.right.correct) {
        finishMatch('left', '⏱ 時間到！雙方積雪相當，我方答對題數較多獲勝！');
      } else if (teamState.right.correct > teamState.left.correct) {
        finishMatch('right', '⏱ 時間到！雙方積雪相當，敵方答對題數較多獲勝！');
      } else {
        finishMatch('draw', '⏱ 10 分鐘時間到！雙方勢均力敵平手！');
      }
    }
  } else {
    // Give players time to finish reviewing or printing an open record.
    if (gameState === 'RESULT') {
      if (!elCertModal.classList.contains('hidden') || !elRecordsModal.classList.contains('hidden')) {
        resultDeadline = 0;
      } else if (resultDeadline === 0) {
        startResultCountdown();
      } else {
        updateResultCountdown(now);
      }
    }
    cinematic.setBattleView(0.05);
    for (const c of [...leftChars, ...rightChars]) c.update(dt, elapsedSec, false);
  }

  arena.update(dt, elapsedSec);

  // Render full 3D winter scene in pure Canvas2D!
  const fitField = gameState === 'BATTLE' || gameState === 'SALUTE';
  if (fitField) {
    if (stageDirty || !fittedLastFrame) measureBattleFrame();
    renderer.fitBattleFrame(...stageBounds);
  } else {
    renderer.resetBattleFrame();
  }
  fittedLastFrame = fitField;
  const highlightSnowballs = fitField || gameState === 'TITLE';
  renderer.beginFrame();
  arena.draw(renderer, highlightSnowballs);
  for (const c of leftChars) c.draw(renderer, elapsedSec);
  for (const c of rightChars) c.draw(renderer, elapsedSec);
  renderer.endFrame();
  if (highlightSnowballs && arena.snowballs.length) arena.drawSnowballFlights(renderer);
}

// --- Event Listeners ---
window.addEventListener('resize', () => {
  renderer.resize();
  stageDirty = true;
});

document.getElementById('btn-skip-intro').addEventListener('click', () => {
  sound.playClick();
  cinematic.skip();
});

document.getElementById('btn-replay-intro').addEventListener('click', () => {
  sound.playClick();
  startOpeningCinematic();
});

document.getElementById('btn-start').addEventListener('click', () => {
  sound.playClick();
  initSetupUI();
  elSetupModal.classList.remove('hidden');
  gameState = 'SETUP';
});

document.getElementById('btn-close-setup').addEventListener('click', () => {
  sound.playClick();
  enterTitleScreen();
});

document.getElementById('grade-select').addEventListener('change', (e) => {
  sound.playClick();
  setupConfig.grade = Number(e.target.value) || 1;
  populateTopicsForGrade(setupConfig.grade);
  syncClassNameToGrade(setupConfig.grade);
});

document.getElementById('topic-select').addEventListener('change', (e) => {
  sound.playClick();
  setupConfig.topic = e.target.value;
});

document.getElementById('mode-ai').addEventListener('click', () => {
  sound.playClick();
  setupConfig.aiRight = true;
  syncModeUI();
});

document.getElementById('mode-pvp').addEventListener('click', () => {
  sound.playClick();
  setupConfig.aiRight = false;
  syncModeUI();
});

document.getElementById('btn-launch-match').addEventListener('click', launchMatch);

// Separate pointer IDs let students on both sides answer at the same time.
const quizButtons = [...document.querySelectorAll('.ans-btn')];
quizButtons.forEach((button) => {
  const touches = new Set();
  let lastDirectTouch = -Infinity;
  const submit = () => handleAnswer(button.dataset.side, button.dataset.ans);
  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      touches.add(event.pointerId);
    }
  });
  button.addEventListener('pointercancel', (event) => touches.delete(event.pointerId));
  button.addEventListener('pointerup', (event) => {
    if (!touches.delete(event.pointerId)) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (!button.contains(hit) || button.disabled) return;
    lastDirectTouch = performance.now();
    submit();
  });
  button.addEventListener('click', (event) => {
    // Keep mouse, keyboard, and assistive clicks; don't count the touch's synthetic click twice.
    if (event.detail > 0 && !((event.pointerType || '') === 'mouse' && !event.sourceCapabilities?.firesTouchEvents)
        && performance.now() - lastDirectTouch < 500) return;
    submit();
  });
});

// Keyboard shortcuts during BATTLE
window.addEventListener('keydown', (e) => {
  if (gameState !== 'BATTLE') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key.toLowerCase();
  // Left team: 1 / 2 / 3 or A / S / D
  if (k === '1' || k === 'a') handleAnswer('left', '>');
  else if (k === '2' || k === 's') handleAnswer('left', '=');
  else if (k === '3' || k === 'd') handleAnswer('left', '<');
  // Right team (only when 2-Group VS mode)
  else if (!setupConfig.aiRight) {
    if (e.key === 'ArrowLeft') handleAnswer('right', '>');
    else if (e.key === 'ArrowDown') handleAnswer('right', '=');
    else if (e.key === 'ArrowRight') handleAnswer('right', '<');
  }
});

// HUD Mini Controls
document.getElementById('btn-mute').addEventListener('click', (e) => {
  const muted = sound.toggleMute();
  e.currentTarget.textContent = muted ? '🔇' : '🔊';
});

document.getElementById('btn-records-ingame').addEventListener('click', openRecordsModal);
document.getElementById('btn-open-records-title').addEventListener('click', openRecordsModal);
document.getElementById('btn-close-records').addEventListener('click', () => {
  elRecordsModal.classList.add('hidden');
});

document.getElementById('btn-end-early').addEventListener('click', () => {
  if (gameState !== 'BATTLE') return;
  const lSnow = teamState.left.base.getAverageHeight();
  const rSnow = teamState.right.base.getAverageHeight();
  const winner = lSnow < rSnow ? 'left' : rSnow < lSnow ? 'right' : 'draw';
  finishMatch(winner, '🏁 老師提前結束比賽並完成結算！');
});

document.getElementById('btn-close-result').addEventListener('click', enterTitleScreen);

document.getElementById('btn-open-cert').addEventListener('click', () => {
  sound.playClick();
  openCertificateModal(currentCertRecord);
});

document.getElementById('btn-close-cert').addEventListener('click', () => {
  elCertModal.classList.add('hidden');
});

document.getElementById('chk-split-member').addEventListener('change', () => {
  if (currentCertRecord) {
    const split = document.getElementById('chk-split-member').checked;
    document.getElementById('cert-print-area').innerHTML = buildCertificatesHTML(currentCertRecord, split);
  }
});

document.getElementById('btn-print-certs').addEventListener('click', () => {
  window.print();
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  sound.playClick();
  elResultModal.classList.add('hidden');
  initSetupUI();
  elSetupModal.classList.remove('hidden');
  gameState = 'SETUP';
});

document.getElementById('btn-back-title').addEventListener('click', () => {
  sound.playClick();
  enterTitleScreen();
});

// Save / Load JSON File Handlers
document.getElementById('btn-export-now').addEventListener('click', () => {
  exportRecordsToFile();
  showToast('💾 已匯出學習紀錄 JSON 檔！');
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  exportRecordsToFile();
  showToast('💾 已匯出學習紀錄 JSON 檔！');
});

document.getElementById('input-import-json').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const res = await importRecordsFromFile(file);
    showToast(`✅ 成功匯入 ${res.imported} 筆學習紀錄（共 ${res.total} 筆）！`);
    openRecordsModal();
  } catch (err) {
    showToast(`❌ 匯入失敗：${err.message}`);
  } finally {
    e.target.value = '';
  }
});

document.getElementById('btn-clear-records').addEventListener('click', () => {
  clearRecords();
  openRecordsModal();
  showToast('🗑 已清空本機學習紀錄');
});

// Hidden Developer Easter Egg on Badge Click (貓老師 × 筱嵐)
document.getElementById('dev-badge').addEventListener('click', () => {
  sound.playClick();
  const quote = DEV_META.easterEggQuotes[devBadgeClicks % DEV_META.easterEggQuotes.length];
  devBadgeClicks++;
  showToast(quote);
});

// --- Boot! ---
initSetupUI();
startOpeningCinematic();
requestAnimationFrame(animate);
})(window);
