// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 獨立 3D 村莊場景：讀檔起始點＋大隻藍史萊姆村長 70% 出村考核＋綠史萊姆存檔店 (village/main.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { VillageFogRevealSystem } from '../shared/fog-chunks.js';
import {
  createRollingTerrain,
  createDenseVoxelForest,
  createDetailedVoxelHouse,
} from '../shared/world-builder.js';
import { createExpressiveSlime, createExpressiveWyvern, loadDragonModel } from '../shared/voxel-models.js';
import { sfx, speakText } from '../shared/audio-sfx.js';
import { VoiceController, checkAnswerMatch } from '../shared/speech-engine.js';
import { PLAYER_EVOLUTIONS, CHAPTERS } from '../shared/game-data.js';
import { loadGradeVocab, getChapterCoreWords, getChapterWordPool, buildElderQuizDeck } from '../shared/vocab-loader.js';
import {
  getStudentProfile,
  setStudentProfile,
  getPlayMode,
  saveGameProgress,
  consumePendingLoadSave,
} from '../shared/save-manager.js';

const $ = (id) => document.getElementById(id);
const voice = new VoiceController();

// 讀取學生身分與進度（支援從戰鬥過關進入 OR 從首頁「呼喚存檔」進入！）
let studentProfile = getStudentProfile();
let progress = {
  evoIndex: 0,
  hp: 3,
  maxHp: 3,
  atk: 1,
  exp: 0,
  potions: 1,
  clearedChapterIndex: 0,
  nextChapterIndex: 1,
  lightCharge: 0,
  vocabLog: { correct: [], wrong: [] },
  mode: 'voice',
};

const params = new URLSearchParams(window.location.search);
let cameFromLoad = false;

if (params.get('from') === 'load') {
  const loaded = consumePendingLoadSave();
  if (loaded && loaded.character_stats) {
    cameFromLoad = true;
    const cs = loaded.character_stats;
    if (loaded.student_profile) studentProfile = setStudentProfile(loaded.student_profile);
    const nextChap = Math.min(CHAPTERS.length - 1, cs.chapterIndex ?? cs.stageIndex ?? 0);
    progress = {
      ...progress,
      evoIndex: cs.evoIndex || 0,
      hp: cs.hp || cs.maxHp || 3,
      maxHp: cs.maxHp || 3,
      atk: cs.atk || 1,
      exp: cs.exp || 0,
      potions: cs.potions ?? 1,
      clearedChapterIndex: Math.max(0, nextChap - 1),
      nextChapterIndex: nextChap,
      lightCharge: cs.lightCharge || 0,
      vocabLog: loaded.vocab_log || { correct: [], wrong: [] },
    };
  }
} else {
  try {
    const raw = sessionStorage.getItem('monster_village_state') || localStorage.getItem('monster_latest_progress');
    if (raw) {
      const parsed = JSON.parse(raw);
      progress = { ...progress, ...parsed };
      if (progress.nextChapterIndex <= progress.clearedChapterIndex) {
        progress.nextChapterIndex = Math.min(CHAPTERS.length - 1, progress.clearedChapterIndex + 1);
      }
    }
  } catch {}
}

let shopPotionClaimed = false;
let elderPassed = false; // 村長 70% 複習預習對答考核通過才可出村挑戰！
let allWords = [];

// 村長考核狀態
let quizDeck = [];
let quizIdx = 0;
let quizCorrect = 0;
let quizLocked = false;

// === 1. 建立 3D 溫馨村莊場景 ===
const canvas = $('village-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const isVillagePortrait = window.innerWidth / window.innerHeight < 0.85;
const camera = new THREE.PerspectiveCamera(isVillagePortrait ? 58 : 48, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, isVillagePortrait ? 6.2 : 5.2, isVillagePortrait ? 18.2 : 12.6);
camera.lookAt(0, isVillagePortrait ? 0.5 : 1.6, -1.0);

const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');
const fogReveal = new VillageFogRevealSystem(scene, camera);

function vBox(w, h, d, color, pos, emissive = 0x000000, emInt = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.72, emissive, emissiveIntensity: emInt })
  );
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 1. 起伏丘陵地形（中央半徑 10.5 平坦村莊區，四周高高低低丘陵延伸入柔和晨霧）
const villageTerrainOpts = { size: 140, segments: 56, flatRadius: 10.5, amplitude: 3.0 };
scene.add(createRollingTerrain(villageTerrainOpts));

// 2. 滿佈高高低低的濃密森林環繞村莊（徹底淨空南側鏡頭前景，樹木全數座落於村莊後方與左右山丘！）
scene.add(createDenseVoxelForest({
  count: 90,
  minRadius: 11.5,
  maxRadius: 48,
  seed: 777,
  terrainOpts: villageTerrainOpts,
  avoidPoints: [
    { x: 0, z: 0, r: 11.5 },
    { x: 0, z: 18.0, r: 24.0 },
    { x: -12.0, z: 12.0, r: 13.0 },
    { x: 12.0, z: 12.0, r: 13.0 },
  ],
}));

// 3. 村莊石板廣場與連接小徑
const plaza = new THREE.Mesh(
  new THREE.CylinderGeometry(5.6, 6.0, 0.08, 32),
  new THREE.MeshStandardMaterial({ color: 0xe7d3ad, roughness: 0.88 })
);
plaza.position.set(0, 0.02, 0.6); plaza.receiveShadow = true; scene.add(plaza);

// 鋪設溫馨碎石路連通村長家與存檔商店
[[-2.5, 0.2], [-3.4, -0.4], [2.5, 0.2], [3.4, -0.4], [0, -2.5], [0, -4.0]].forEach(([x, z]) => {
  scene.add(vBox(1.4, 0.07, 1.1, 0xd6c096, [x, 0.04, z]));
});

// 左側：精緻微體素村長木屋＋大隻善良藍史萊姆村長（緊湊構圖，手機直式左右完整入鏡！）
scene.add(createDetailedVoxelHouse({
  roofColor: 0x0284c7,
  roofDarkColor: 0x0369a1,
  wallColor: 0xfef3c7,
  pos: [-4.4, 0, -2.6],
  rotY: 0.28,
}));
const elderSlime = createExpressiveSlime('elder_blue');
elderSlime.root.position.set(-3.2, 0, 0.3);
elderSlime.root.scale.setScalar(1.52);
elderSlime.root.rotation.y = 0.50;
scene.add(elderSlime.root);

// 右側：精緻微體素綠色商店木屋＋綠色史萊姆店員
scene.add(createDetailedVoxelHouse({
  roofColor: 0x16a34a,
  roofDarkColor: 0x15803d,
  wallColor: 0xfefce8,
  pos: [4.4, 0, -2.6],
  rotY: -0.28,
}));
const shopSlime = createExpressiveSlime('shop_green');
shopSlime.root.position.set(3.2, 0, 0.3);
shopSlime.root.scale.setScalar(1.20);
shopSlime.root.rotation.y = -0.50;
scene.add(shopSlime.root);

// === 村莊分塊高細節裝飾（主角靠近時晨霧散開揭露！） ===
// 1. 中央廣場：許願水井與花圃（初始即揭露）
const plazaDetails = new THREE.Group();
plazaDetails.add(vBox(1.1, 0.75, 1.1, 0x94a3b8, [0, 0.38, -0.6]));
plazaDetails.add(vBox(0.8, 0.12, 0.8, 0x38bdf8, [0, 0.76, -0.6], 0x0284c7, 0.3));
plazaDetails.add(vBox(0.14, 1.4, 0.14, 0x78350f, [-0.45, 1.1, -0.6]));
plazaDetails.add(vBox(0.14, 1.4, 0.14, 0x78350f, [ 0.45, 1.1, -0.6]));
plazaDetails.add(vBox(1.4, 0.25, 1.1, 0xb45309, [0, 1.85, -0.6]));
fogReveal.addZone({ center: new THREE.Vector3(0, 0, 1.0), radius: 6.0, initiallyRevealed: true, detailGroup: plazaDetails });

// 2. 村長家區塊：藍光燈籠、書本木牌、長椅與花叢（跳過去時散霧揭露！）
const elderDetails = new THREE.Group();
elderDetails.add(vBox(0.18, 2.2, 0.18, 0x78350f, [-6.6, 1.1, 0.8]));
elderDetails.add(vBox(0.45, 0.45, 0.45, 0x7dd3fc, [-6.6, 2.35, 0.8], 0x0ea5e9, 1.2));
elderDetails.add(vBox(1.6, 0.35, 0.55, 0x92400e, [-5.4, 0.35, 1.8]));
elderDetails.add(vBox(0.28, 0.28, 0.28, 0xf472b6, [-3.0, 0.2, 1.6], 0xf472b6, 0.2));
elderDetails.add(vBox(0.28, 0.28, 0.28, 0xfacc15, [-2.5, 0.2, 1.9], 0xfacc15, 0.2));
fogReveal.addZone({ center: new THREE.Vector3(-4.2, 0, 0.5), radius: 4.8, initiallyRevealed: false, detailGroup: elderDetails });

// 3. 存檔商店區塊：暖黃燈籠、發光復活藥水陳列架、木圍籬（跳過去時散霧揭露！）
const shopDetails = new THREE.Group();
shopDetails.add(vBox(0.18, 2.2, 0.18, 0x78350f, [6.6, 1.1, 0.8]));
shopDetails.add(vBox(0.45, 0.45, 0.45, 0xfef08a, [6.6, 2.35, 0.8], 0xf59e0b, 1.2));
shopDetails.add(vBox(1.4, 0.75, 0.65, 0xb45309, [5.6, 0.38, 1.7]));
// 桌上發光的復活藥水瓶
shopDetails.add(vBox(0.22, 0.34, 0.22, 0x34d399, [5.25, 0.92, 1.7], 0x10b981, 1.0));
shopDetails.add(vBox(0.22, 0.34, 0.22, 0xf472b6, [5.65, 0.92, 1.7], 0xec4899, 1.0));
shopDetails.add(vBox(0.22, 0.34, 0.22, 0x38bdf8, [6.05, 0.92, 1.7], 0x0ea5e9, 1.0));
fogReveal.addZone({ center: new THREE.Vector3(4.2, 0, 0.5), radius: 4.8, initiallyRevealed: false, detailGroup: shopDetails });

// 4. 北方冒險拱門（出發時揭露！）
const gateDetails = new THREE.Group();
gateDetails.add(vBox(0.45, 3.4, 0.45, 0x78350f, [-2.0, 1.7, -4.6]));
gateDetails.add(vBox(0.45, 3.4, 0.45, 0x78350f, [ 2.0, 1.7, -4.6]));
gateDetails.add(vBox(4.8, 0.55, 0.55, 0xb45309, [0, 3.45, -4.6]));
gateDetails.add(vBox(0.4, 0.4, 0.4, 0xfacc15, [0, 3.9, -4.6], 0xf59e0b, 1.1));
fogReveal.addZone({ center: new THREE.Vector3(0, 0, -3.5), radius: 4.8, initiallyRevealed: false, detailGroup: gateDetails });

// 我方主角模型（依玩家實際進化形態顯示：藍史萊姆／紅史萊姆／二足飛龍／地龍／冰龍／森龍／火焰龍！）
const heroRoot = new THREE.Group();
heroRoot.position.set(0, 0, 3.6);
scene.add(heroRoot);

let heroObj = null;
async function buildVillageHeroModel(evoIndex) {
  while (heroRoot.children.length > 0) heroRoot.remove(heroRoot.children[0]);
  const evo = PLAYER_EVOLUTIONS[Math.min(evoIndex, PLAYER_EVOLUTIONS.length - 1)];
  let obj = null;
  if (evo.modelType === 'slime_blue') {
    obj = createExpressiveSlime('blue');
    obj.root.scale.setScalar(1.05);
    obj.setExpression('smile');
  } else if (evo.modelType === 'slime_red') {
    obj = createExpressiveSlime('red');
    obj.root.scale.setScalar(1.1);
    obj.setExpression('smile');
  } else if (evo.modelType === 'wyvern') {
    obj = createExpressiveWyvern();
    obj.root.scale.setScalar(0.88);
  } else if (evo.modelType.endsWith('_dragon')) {
    const key = evo.modelType.replace('_dragon', '');
    obj = await loadDragonModel(key);
    obj.root.scale.setScalar(0.68);
  }
  heroObj = obj;
  if (obj) heroRoot.add(obj.root);
}
buildVillageHeroModel(progress.evoIndex);

let heroTarget = new THREE.Vector3(0, 0, 3.6);
let onHeroArrive = null;

function hopHeroTo(x, z, callback) {
  sfx.ensure();
  sfx.startBGM('village');
  sfx.hop();
  heroTarget.set(x, 0, z);
  onHeroArrive = callback;
}

// === 2. UI 更新與村長 70% 出村考核 ===
function updateTopUI() {
  const evo = PLAYER_EVOLUTIONS[Math.min(progress.evoIndex, PLAYER_EVOLUTIONS.length - 1)];
  const nextChap = CHAPTERS[Math.min(progress.nextChapterIndex, CHAPTERS.length - 1)];
  $('v-banner').textContent = cameFromLoad
    ? `🏡 歡迎回來 ${studentProfile.grade}年級「${studentProfile.alias}」！先在村長家複習預習達 70% 即可出發！`
    : `🏡 史萊姆和平村莊（過關獎勵：🧪 復活藥水 +1｜村長考核達 70% 即可出發！）`;
  $('v-form').textContent = `⭐ ${evo.name}（${studentProfile.grade}年級詞庫）`;
  $('v-potion').textContent = `🧪 復活藥水 x${progress.potions}`;
  $('next-chapter-name').textContent = elderPassed
    ? `✅ 村長已核准！出發：${nextChap.name}`
    : `🔒 需先通過村長 70% 考核 (${nextChap.name})`;
}

function setElderTab(tab) {
  ['tab-prev', 'tab-next', 'tab-quiz'].forEach((id) => $(id).classList.toggle('active', id === `tab-${tab}`));
  const isQuiz = tab === 'quiz';
  $('elder-word-list').classList.toggle('hidden', isQuiz);
  $('elder-quiz-panel').classList.toggle('hidden', !isQuiz);

  if (isQuiz) {
    startElderQuiz();
  } else {
    renderWordList(tab);
  }
}

function renderWordList(tab) {
  const listEl = $('elder-word-list');
  listEl.innerHTML = '';
  const chapIdx = tab === 'prev' ? progress.clearedChapterIndex : progress.nextChapterIndex;
  const wrongNames = (progress.vocabLog?.wrong || []).map((x) => x.word || x);
  const wrongSet = new Set(wrongNames.map((s) => s.toLowerCase()));
  const pool = getChapterCoreWords(allWords, chapIdx);

  const summaryLi = document.createElement('li');
  summaryLi.className = 'word-row';
  summaryLi.style.background = '#eff6ff';
  summaryLi.style.borderColor = '#93c5fd';
  summaryLi.innerHTML = `<strong>📚 第 ${chapIdx + 1} 關專屬詞庫：共 ${pool.length} 個單字</strong>`;
  listEl.appendChild(summaryLi);

  pool.forEach((w) => {
    const li = document.createElement('li');
    li.className = 'word-row';
    const warn = wrongSet.has(w.word.toLowerCase()) ? ' <span style="color:#dc2626;font-size:0.82rem;">(曾答錯・重點複習！)</span>' : '';
    li.innerHTML = `
      <div>
        <strong>${w.word}</strong> ${w.meaning} <span style="color:#64748b;font-size:0.86rem;">${w.phonetic || ''}</span>${warn}
      </div>
    `;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hear-btn';
    b.textContent = '🔊 聽發音';
    b.addEventListener('click', () => speakText(w.word, 'en-US'));
    li.appendChild(b);
    listEl.appendChild(li);
  });
}

function startElderQuiz() {
  quizDeck = buildElderQuizDeck(allWords, progress.clearedChapterIndex, progress.nextChapterIndex, progress.vocabLog?.wrong || [], 5);
  quizIdx = 0;
  quizCorrect = 0;
  quizLocked = false;
  $('quiz-result-box').classList.add('hidden');
  renderQuizQuestion();
}

function showVillageToast(msg) {
  const el = $('v-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3600);
}

function goNextChapterNow() {
  $('modal-elder').classList.add('hidden');
  $('modal-shop').classList.add('hidden');
  const nextChapIdx = Math.max(0, Math.min(CHAPTERS.length - 1, Number(progress.nextChapterIndex) || 1));
  const payload = { ...progress, nextChapterIndex: nextChapIdx, chapterIndex: nextChapIdx };
  sessionStorage.setItem('monster_village_resume', JSON.stringify(payload));
  try { localStorage.setItem('monster_latest_progress', JSON.stringify(payload)); } catch {}
  hopHeroTo(0, -2.2, () => {
    window.location.href = `../battle/index.html?from=village&chapter=${nextChapIdx}`;
  });
}

function renderQuizQuestion() {
  if (quizIdx >= quizDeck.length) {
    const pct = Math.round((quizCorrect / Math.max(1, quizDeck.length)) * 100);
    const box = $('quiz-result-box');
    box.classList.remove('hidden');
    if (pct >= 70) {
      elderPassed = true;
      sfx.stageClear();
      box.style.background = '#ecfdf5';
      box.style.borderColor = '#10b981';
      box.style.color = '#065f46';
      box.innerHTML = `🎉 太棒了！複習預習正確率達 <strong>${pct}%</strong>（${quizCorrect}/${quizDeck.length}），村長准許你出村挑戰下一關囉！<br/><button id="btn-go-battle-now" class="action-btn btn-save-ok" style="margin-top:10px;">⚔️ 立刻出發前往下一關！</button>`;
      document.getElementById('btn-go-battle-now')?.addEventListener('click', goNextChapterNow);
      updateTopUI();
    } else {
      sfx.miss();
      box.style.background = '#fffbeb';
      box.style.borderColor = '#f59e0b';
      box.style.color = '#92400e';
      box.innerHTML = `目前正確率 ${pct}%（需達 70% 才能出村喔！）<br/><button id="btn-retry-quiz" class="action-btn btn-save-ok" style="margin-top:8px;">🔄 再考一次！</button>`;
      document.getElementById('btn-retry-quiz')?.addEventListener('click', startElderQuiz);
    }
    return;
  }

  quizLocked = false;
  const w = quizDeck[quizIdx];
  const isListening = getPlayMode() === 'listening';
  $('quiz-progress').textContent = `考核題 ${quizIdx + 1} / ${quizDeck.length} ｜ 已答對 ${quizCorrect} 題（達 70% 即准許出村！）`;
  if (isListening) {
    $('quiz-word').textContent = '🔊 聽音辨字';
    $('quiz-meaning').textContent = `中文提示：${w.meaning}`;
    $('quiz-feedback').textContent = '請聽發音，從下方四個英文單字中選出正確答案！';
    $('btn-quiz-mic').classList.add('hidden');
  } else {
    $('quiz-word').textContent = w.word;
    $('quiz-meaning').textContent = `${w.meaning} ${w.phonetic || ''}`;
    $('quiz-feedback').textContent = '請點擊「🎤 開口唸出」或下方四選一作答！';
    $('btn-quiz-mic').classList.remove('hidden');
  }

  const choicesEl = $('quiz-choices');
  choicesEl.innerHTML = '';
  const opts = [...(w.backupOptions || [w.word])].sort(() => Math.random() - 0.5);
  opts.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quiz-choice-btn';
    b.textContent = opt;
    b.addEventListener('click', () => {
      if (quizLocked) return;
      const ok = checkAnswerMatch([opt], [w.word, ...(w.acceptKeywords || [])], 0.95);
      handleQuizAnswer(ok, opt, b);
    });
    choicesEl.appendChild(b);
  });
  setTimeout(() => speakText(w.word, 'en-US'), 250);
}

function handleQuizAnswer(isCorrect, heard, btnEl = null) {
  quizLocked = true;
  const w = quizDeck[quizIdx];
  if (isCorrect) {
    quizCorrect += 1;
    sfx.victory();
    if (btnEl) btnEl.classList.add('ok');
    $('quiz-feedback').textContent = `✅ 答對了！「${heard}」非常標準！`;
    progress.vocabLog.correct.push({ word: w.word, meaning: w.meaning, at: new Date().toISOString() });
  } else {
    sfx.miss();
    if (btnEl) btnEl.classList.add('no');
    $('quiz-feedback').textContent = `❌ 聽到「${heard}」，正確是「${w.word}」，沒關係下一題加油！`;
    progress.vocabLog.wrong.push({ word: w.word, heard, at: new Date().toISOString() });
  }
  quizIdx += 1;
  setTimeout(renderQuizQuestion, 900);
}

$('btn-quiz-hear').addEventListener('click', () => {
  if (quizDeck[quizIdx]) speakText(quizDeck[quizIdx].word, 'en-US');
});

$('btn-quiz-mic').addEventListener('click', () => {
  if (quizLocked || !quizDeck[quizIdx]) return;
  const w = quizDeck[quizIdx];
  sfx.micOn();
  $('quiz-feedback').textContent = `🔴 收音中…請大聲唸出「${w.word}」`;
  voice.start({
    lang: 'en-US',
    maxMs: 6000,
    onInterim: (txt) => { if (txt) $('quiz-feedback').textContent = `🎤 聽到：「${txt}」`; },
    onFinish: (transcripts) => {
      const ok = checkAnswerMatch(transcripts, [w.word, ...(w.acceptKeywords || [])], 0.70);
      handleQuizAnswer(ok, transcripts[0] || '無聲音');
    },
    onError: (msg) => { $('quiz-feedback').textContent = msg; },
  });
});

// === 3. 村莊按鈕事件 ===
$('btn-go-elder').addEventListener('click', () => {
  hopHeroTo(-2.4, 1.2, () => {
    setElderTab('prev');
    $('modal-elder').classList.remove('hidden');
  });
});

$('btn-go-shop').addEventListener('click', () => {
  hopHeroTo(2.4, 1.2, () => {
    $('shop-result').classList.add('hidden');
    const saveBtn = $('btn-confirm-save');
    saveBtn.disabled = false;
    saveBtn.dataset.saved = '0';
    saveBtn.textContent = shopPotionClaimed ? '💾 再次存檔進度' : '💾 要！立即存檔（領取復活藥水）';
    $('modal-shop').classList.remove('hidden');
  });
});

$('btn-next-chapter').addEventListener('click', () => {
  if (!elderPassed) {
    // 還沒通過村長 70% 考核 → 自動跳去村長家並開啟考核分頁！
    hopHeroTo(-2.4, 1.2, () => {
      $('modal-elder').classList.remove('hidden');
      setElderTab('quiz');
    });
    return;
  }
  goNextChapterNow();
});

$('tab-prev').addEventListener('click', () => setElderTab('prev'));
$('tab-next').addEventListener('click', () => setElderTab('next'));
$('tab-quiz').addEventListener('click', () => setElderTab('quiz'));

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    voice.stop(false);
    $(btn.dataset.close).classList.add('hidden');
  });
});

$('btn-confirm-save').addEventListener('click', async () => {
  const saveBtn = $('btn-confirm-save');
  if (saveBtn.dataset.saved === '1') {
    $('modal-shop').classList.add('hidden');
    return;
  }
  saveBtn.disabled = true;
  saveBtn.textContent = '⏳ 正在寫入 save data 資料夾…';

  const evo = PLAYER_EVOLUTIONS[Math.min(progress.evoIndex, PLAYER_EVOLUTIONS.length - 1)];
  let gotBonus = false;
  if (!shopPotionClaimed) {
    shopPotionClaimed = true;
    progress.potions += 1;
    gotBonus = true;
  }
  sfx.potion();

  const res = await saveGameProgress({
    studentProfile,
    vocabLog: progress.vocabLog,
    characterStats: {
      evoIndex: progress.evoIndex,
      formId: evo.id,
      formName: evo.name,
      hp: progress.maxHp,
      maxHp: progress.maxHp,
      atk: progress.atk,
      exp: progress.exp,
      potions: progress.potions,
      chapterIndex: progress.nextChapterIndex,
      stageIndex: progress.nextChapterIndex,
      lightCharge: progress.lightCharge,
    },
  });
  updateTopUI();
  const box = $('shop-result');
  box.classList.remove('hidden');
  const bonusStr = gotBonus ? `綠色史萊姆送你 🧪 復活藥水 +1（目前共 ${progress.potions} 瓶）！` : `進度已更新保存（目前藥水 ${progress.potions} 瓶）！`;
  box.innerHTML = `✅ <strong>存檔成功！</strong><br/>已寫入本機路徑：<code>${res.folder}</code><br/>${bonusStr}`;
  showVillageToast(`💾 存檔成功！已存入 ${res.folder}`);

  saveBtn.disabled = false;
  saveBtn.dataset.saved = '1';
  saveBtn.textContent = '✨ 存檔完成！點此關閉並繼續';
});

let bgmOn = true;
$('btn-bgm').addEventListener('click', () => {
  bgmOn = !bgmOn;
  sfx.setMuted(!bgmOn);
  if (bgmOn) sfx.startBGM('village');
  $('btn-bgm').textContent = bgmOn ? '🎵 音樂：開' : '🔇 音樂：關';
});

// === 4. 3D 主迴圈 ===
const clock = new THREE.Clock();
let t = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;

  elderSlime.animate(t, dt, { hopSpeed: 2.6, hopHeight: 0.25 });
  shopSlime.animate(t, dt, { phaseOffset: 1.4, hopSpeed: 3.6, hopHeight: 0.34 });

  const dist = heroRoot.position.distanceTo(heroTarget);
  if (dist > 0.12) {
    const dir = heroTarget.clone().sub(heroRoot.position).normalize();
    heroRoot.position.addScaledVector(dir, Math.min(dist, dt * 6.5));
    heroRoot.rotation.y = Math.atan2(dir.x, dir.z);
    if (heroObj?.animate) heroObj.animate(t, dt, { hopSpeed: 10.5, hopHeight: 0.65 });
  } else {
    if (heroObj?.animate) heroObj.animate(t, dt, { hopSpeed: 3.4, hopHeight: 0.3 });
    if (onHeroArrive) {
      const cb = onHeroArrive;
      onHeroArrive = null;
      cb();
    }
  }

  fogReveal.update(heroRoot.position, t, dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;
  const p = aspect < 0.85;
  camera.fov = p ? 58 : 48;
  camera.aspect = aspect;
  camera.position.set(0, p ? 6.2 : 5.2, p ? 18.2 : 12.6);
  camera.lookAt(0, p ? 0.5 : 1.6, -1.0);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

async function init() {
  allWords = await loadGradeVocab(studentProfile.grade);
  updateTopUI();
  // 進入村長和平點立即播放主音樂 Across_the_Uncharted_Plains.mp3（聽發音／口說考核時自動靜音）
  sfx.startBGM('village');
  animate();
}
init();
