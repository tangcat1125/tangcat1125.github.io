// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 獨立首頁與電影感故事分鏡動畫引擎 (story_home/main.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { createRollingTerrain, createDenseVoxelForest } from '../shared/world-builder.js';
import {
  createExpressiveSlime,
  createExpressiveBat,
  createExpressiveWyvern,
  createExpressiveSkeleton,
  createExpressiveZombie,
  createVoxelTitleText,
  createSummonCircle,
  loadDragonModel,
} from '../shared/voxel-models.js';
import {
  getStudentProfile,
  setStudentProfile,
  getPlayMode,
  setPlayMode,
  listPublicSaves,
  fetchAdminAnalytics,
  changeAdminPassword,
  importClassRoster,
  addAdminVocabWord,
  deleteAdminVocabWord,
  setPendingLoadSave,
} from '../shared/save-manager.js';
import { loadGradeVocab } from '../shared/vocab-loader.js';
import { sfx } from '../shared/audio-sfx.js';

const canvas = document.getElementById('story-canvas');
const captionEl = document.getElementById('story-caption');
const profileBarEl = document.getElementById('profile-bar');
const homeMenuEl = document.getElementById('home-menu');
const btnSkip = document.getElementById('btn-skip');
const btnReplay = document.getElementById('btn-replay');

// 載入並同步學生設定（年級、班級、座號、匿名英文名、作答模式）
const inpGrade    = document.getElementById('inp-grade');
const inpClass    = document.getElementById('inp-class');
const inpSeat     = document.getElementById('inp-seat');
const inpAlias    = document.getElementById('inp-alias');
const inpPlayMode = document.getElementById('inp-play-mode');

function syncProfileInputsFromStorage() {
  const p = getStudentProfile();
  inpGrade.value    = String(p.grade);
  inpClass.value    = p.className;
  inpSeat.value     = String(p.seat);
  inpAlias.value    = p.alias;
  inpPlayMode.value = getPlayMode();
}
function saveProfileFromInputs() {
  setPlayMode(inpPlayMode.value);
  return setStudentProfile({
    grade: Number(inpGrade.value),
    className: inpClass.value,
    seat: Number(inpSeat.value),
    alias: inpAlias.value,
  });
}
syncProfileInputsFromStorage();
[inpGrade, inpClass, inpSeat, inpAlias, inpPlayMode].forEach((el) => el.addEventListener('change', saveProfileFromInputs));

const startSetupModal = document.getElementById('start-setup-modal');

document.getElementById('btn-start-adventure').addEventListener('click', () => {
  syncProfileInputsFromStorage();
  startSetupModal.classList.remove('hidden');
});

document.getElementById('btn-close-setup').addEventListener('click', () => {
  startSetupModal.classList.add('hidden');
});

document.getElementById('btn-confirm-start').addEventListener('click', () => {
  saveProfileFromInputs();
  // 全新開始冒險：清空先前暫存進度，確保一律以「藍色史萊姆」初始狀態從第一關出發！（要續關請按「呼喚存檔」）
  try {
    localStorage.removeItem('monster_latest_progress');
    localStorage.removeItem('monster_cleared_chapters');
    sessionStorage.removeItem('monster_village_state');
    sessionStorage.removeItem('monster_village_resume');
  } catch {}
  window.location.href = '../world_map/index.html?new=1';
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const isStoryPortrait = () => window.innerWidth / window.innerHeight < 0.85;
const camera = new THREE.PerspectiveCamera(isStoryPortrait() ? 66 : 50, window.innerWidth / window.innerHeight, 0.1, 180);
const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');

// === 1. 自然水池畔場景 ===
function buildPondScene() {
  const terrainOpts = { centerX: 0, centerZ: -1.5, size: 170, segments: 56, flatRadius: 10.5, amplitude: 3.2 };
  scene.add(createRollingTerrain(terrainOpts));

  const pondBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.2, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  pondBase.position.set(0, 0.01, -1.5);
  scene.add(pondBase);

  const waterSurface = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 0.06, 32),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.80,
    })
  );
  waterSurface.position.set(0, 0.09, -1.5);
  waterSurface.receiveShadow = true;
  scene.add(waterSurface);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 5.6 + (i % 3) * 0.25;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.9 + (i % 2) * 0.35, 0.45 + (i % 3) * 0.12, 0.8), stoneMat);
    st.position.set(Math.cos(a) * r, 0.18, -1.5 + Math.sin(a) * r);
    st.rotation.y = a;
    st.castShadow = true;
    st.receiveShadow = true;
    scene.add(st);
  }

  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 0.25 });
  [[-1.8, -0.5], [1.9, -2.4], [0.4, -3.5], [-2.4, -2.9]].forEach(([x, z], idx) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12), lilyMat);
    pad.position.set(x, 0.14, z);
    scene.add(pad);
    if (idx % 2 === 0) {
      const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), flowerMat);
      fl.position.set(x, 0.28, z);
      scene.add(fl);
    }
  });

  // 滿佈高高低低的 105 棵立體微體素森林環繞原初水池
  scene.add(createDenseVoxelForest({
    count: 105,
    minRadius: 10.5,
    maxRadius: 56,
    centerX: 0,
    centerZ: -1.5,
    seed: 101,
    terrainOpts,
    avoidPoints: [
      { x: 0, z: -1.5, r: 10.0 },
      { x: 0, z: 12.0, r: 7.5 },
    ],
  }));

  return { waterSurface };
}

const pond = buildPondScene();

// === 2. 水池畔細緻微體素「善良藍色史萊姆」家族（全數為藍色，安全位於石頭圈外草地！） ===
const slimes = [
  { obj: createExpressiveSlime('blue'), base: new THREE.Vector3(-4.2, 0, 5.4), fleeDir: new THREE.Vector3(-1.0, 0,  0.55), expr: 'smile',  phase: 0.0, scale: 1.05 },
  { obj: createExpressiveSlime('blue'), base: new THREE.Vector3( 4.6, 0, 4.9), fleeDir: new THREE.Vector3( 1.0, 0,  0.55), expr: 'shy',    phase: 1.2, scale: 0.94 },
  { obj: createExpressiveSlime('blue'), base: new THREE.Vector3(-7.4, 0, 1.2), fleeDir: new THREE.Vector3(-1.1, 0, -0.25), expr: 'smile',  phase: 2.4, scale: 0.90 },
  { obj: createExpressiveSlime('blue'), base: new THREE.Vector3( 7.5, 0, 1.0), fleeDir: new THREE.Vector3( 1.1, 0, -0.25), expr: 'normal', phase: 3.1, scale: 0.92 },
  { obj: createExpressiveSlime('blue'), base: new THREE.Vector3(-0.6, 0, 6.2), fleeDir: new THREE.Vector3( 0.1, 0,  1.15), expr: 'smile',  phase: 0.7, scale: 1.16 },
];
slimes.forEach((s) => {
  s.obj.root.position.copy(s.base);
  s.obj.root.scale.setScalar(s.scale);
  s.obj.setExpression(s.expr);
  scene.add(s.obj.root);
});

// === 2.5 暗黑龍背後召喚陣湧出的怪物大軍（從後方較遠的鎖定召喚陣湧出！） ===
const SUMMON_CIRCLE_POS = new THREE.Vector3(0, 7.2, -11.5);
const summonedMinions = [
  { obj: createExpressiveSlime('red'),       targetSlimeIdx: 0, spawn: new THREE.Vector3(-1.4, 6.8, -11.2), flyY: 0,   speed: 3.1, phase: 0.0 },
  { obj: createExpressiveSlime('dark_blue'), targetSlimeIdx: 1, spawn: new THREE.Vector3( 1.4, 6.8, -11.2), flyY: 0,   speed: 3.2, phase: 0.6 },
  { obj: createExpressiveBat(),              targetSlimeIdx: 2, spawn: new THREE.Vector3(-2.6, 7.6, -11.0), flyY: 1.4, speed: 3.9, phase: 1.2 },
  { obj: createExpressiveBat(),              targetSlimeIdx: 3, spawn: new THREE.Vector3( 2.6, 7.6, -11.0), flyY: 1.4, speed: 3.9, phase: 1.8 },
  { obj: createExpressiveSkeleton(),         targetSlimeIdx: 4, spawn: new THREE.Vector3( 0.0, 6.5, -11.4), flyY: 0,   speed: 3.0, phase: 2.3 },
  { obj: createExpressiveZombie(),           targetSlimeIdx: 0, spawn: new THREE.Vector3(-0.7, 6.5, -11.4), flyY: 0,   speed: 2.8, phase: 2.9 },
  { obj: createExpressiveWyvern(),           targetSlimeIdx: 1, spawn: new THREE.Vector3( 2.8, 7.8, -11.2), flyY: 2.2, speed: 3.6, phase: 1.5 },
];
summonedMinions.forEach((m) => {
  m.obj.root.position.copy(m.spawn);
  m.obj.root.visible = false;
  if (m.obj.setExpression) m.obj.setExpression('angry');
  scene.add(m.obj.root);
});

// === 3. 3D 程式方塊主標《怪物的英文大作戰》 ===
const titleVoxel = createVoxelTitleText('怪物的英文大作戰', { voxelSize: 0.058, depth: 0.22 });
// 強化立體主標發光亮度，在手機與桌機藍天背景下更醒目立體！
titleVoxel.traverse((obj) => {
  if (obj.isMesh && obj.material && obj.material.emissiveIntensity !== undefined) {
    obj.material.emissiveIntensity = Math.max(obj.material.emissiveIntensity, 0.42);
  }
});
function updateTitlePortraitLayout() {
  if (isStoryPortrait()) {
    titleVoxel.scale.setScalar(0.84);
    titleVoxel.position.set(0, 9.2, -1.0);
  } else {
    titleVoxel.scale.setScalar(1.0);
    titleVoxel.position.set(0, 5.15, -2.5);
  }
}
updateTitlePortraitLayout();
scene.add(titleVoxel);

// === 4. 暗黑龍＋召喚陣＋攻擊能量球 ===
let darkDragon = null;
const darkGroup = new THREE.Group();
darkGroup.visible = false;
// 專屬立體輪廓補光（固定跟隨暗黑龍，讓紫黑鱗片與雙翼在暗夜背景中清晰耀眼！）
const dragonKeyLight = new THREE.PointLight(0xf0abfc, 14, 16, 1.2);
dragonKeyLight.position.set(1.6, 2.2, 3.6);
const dragonRimLight = new THREE.PointLight(0xfda4af, 10, 14, 1.2);
dragonRimLight.position.set(-2.2, 3.0, -1.8);
darkGroup.add(dragonKeyLight, dragonRimLight);
scene.add(darkGroup);

// 鎖定在暗黑龍後方遠處高空的巨型魔法召喚陣（絕不貼到龍尾或雙翼！）
const summonCircle = createSummonCircle(0xd946ef, 6.2);
summonCircle.group.position.copy(SUMMON_CIRCLE_POS);
summonCircle.group.rotation.x = Math.PI / 2;
summonCircle.group.visible = false;
scene.add(summonCircle.group);

const attackBolts = [];
let attackWaveSpawned = false;
let roarLightningFired = false;
let stormLightningFired = false;

// 暗黑龍低頭噴射的雙層立體暗黑吐息光束（內核白紫＋外層紫紅能量錐）
const breathBeamGroup = new THREE.Group();
breathBeamGroup.visible = false;
const beamOuter = new THREE.Mesh(
  new THREE.ConeGeometry(1.55, 8.2, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false })
);
beamOuter.position.y = -4.1;
const beamInner = new THREE.Mesh(
  new THREE.ConeGeometry(0.62, 8.2, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xfdf4ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
);
beamInner.position.y = -4.1;
breathBeamGroup.add(beamOuter, beamInner);
scene.add(breathBeamGroup);

function spawnDarkAttackBarrage() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xd946ef,
    emissiveIntensity: 2.2,
  });
  slimes.forEach((s, idx) => {
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), mat);
    const start = new THREE.Vector3(0, 3.8, -2.2);
    const end = s.base.clone().add(new THREE.Vector3(0, 0.4, 0));
    b.position.copy(start);
    scene.add(b);
    attackBolts.push({ mesh: b, start, end, t: -idx * 0.14 });
  });
}

function clearAttackBolts() {
  attackBolts.forEach((b) => scene.remove(b.mesh));
  attackBolts.length = 0;
}

loadDragonModel('dark').then((d) => {
  darkDragon = d;
  d.root.scale.setScalar(1.55);
  d.setMode('fly');
  darkGroup.add(d.root);
});

// === 5. 故事分鏡控制 ===
let storyTime = 0;
let storyFinished = false;
const headWorldPos = new THREE.Vector3();

// 左右對抗陣形位置（右側：善良藍色史萊姆｜左側：邪惡怪物軍團＋高空左側暗黑龍）
const GOOD_STANDOFF_POS = [
  new THREE.Vector3( 5.4, 0, 5.2),
  new THREE.Vector3( 7.2, 0, 3.8),
  new THREE.Vector3( 6.8, 0, 1.4),
  new THREE.Vector3( 8.2, 0, 5.4),
  new THREE.Vector3( 4.4, 0, 3.6),
];
const EVIL_STANDOFF_POS = [
  new THREE.Vector3(-4.8, 0, 4.2),   // 紅史萊姆
  new THREE.Vector3(-6.4, 0, 5.4),   // 壞蛋暗藍史萊姆
  new THREE.Vector3(-5.6, 2.5, 2.2), // 蝙蝠 1
  new THREE.Vector3(-7.6, 3.0, 4.0), // 蝙蝠 2
  new THREE.Vector3(-7.4, 0, 1.6),   // 骷髏
  new THREE.Vector3(-5.8, 0, 1.8),   // 殭屍
  new THREE.Vector3(-4.2, 2.4, 0.8), // 二足飛龍（展翼盤旋於邪惡陣營中前排！）
];

// 主選單左右對抗互射魔法能量球
const vsClashOrbs = [
  new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x38bdf8, emissiveIntensity: 2.0 })
  ),
  new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd946ef, emissiveIntensity: 2.0 })
  ),
];
vsClashOrbs.forEach((o) => { o.visible = false; scene.add(o); });

function finishStoryNow() {
  storyFinished = true;
  storyTime = 30;
  // 啟用左右各半「左黑右藍漸層」對抗天空！
  lighting.setMood('split_vs');
  summonCircle.group.visible = false;
  breathBeamGroup.visible = false;
  clearAttackBolts();
  titleVoxel.visible = true;

  // 右側：善良藍色史萊姆面向左側擺出勇敢對抗姿態
  slimes.forEach((s, i) => {
    s.obj.root.position.copy(GOOD_STANDOFF_POS[i]);
    s.obj.root.rotation.y = -Math.PI * 0.45;
    s.obj.setExpression(i % 2 === 0 ? 'angry' : 'normal');
  });

  // 左側：邪惡怪物群面向右側擺出對抗姿態＋暗黑龍盤旋左側高空！
  darkGroup.visible = true;
  darkGroup.position.set(-6.5, 4.2, -1.8);
  darkGroup.rotation.set(0.12, 0.75, 0);
  summonedMinions.forEach((m, i) => {
    m.obj.root.visible = true;
    m.obj.root.position.copy(EVIL_STANDOFF_POS[i]);
    m.obj.root.rotation.y = Math.PI * 0.45;
    if (m.obj.setExpression) m.obj.setExpression('angry');
  });

  captionEl.classList.remove('dark-alert');
  captionEl.textContent = '小朋友們，試著讓自己成為史萊姆勇者吧！\n我們把自己住的家鄉搶回來！';
  homeMenuEl.classList.remove('hidden');
  btnSkip.classList.add('hidden');
  btnReplay.classList.remove('hidden');
}

function replayStory() {
  storyFinished = false;
  storyTime = 0;
  attackWaveSpawned = false;
  roarLightningFired = false;
  stormLightningFired = false;
  clearAttackBolts();
  startSetupModal.classList.add('hidden');
  homeMenuEl.classList.add('hidden');
  btnSkip.classList.remove('hidden');
  btnReplay.classList.add('hidden');
  lighting.setMood('day');
  darkGroup.visible = false;
  summonCircle.group.visible = false;
  breathBeamGroup.visible = false;
  summonedMinions.forEach((m) => { m.obj.root.visible = false; m.obj.root.position.copy(m.spawn); });
  vsClashOrbs.forEach((o) => { o.visible = false; });
  titleVoxel.visible = true;
  slimes.forEach((s) => {
    s.obj.root.position.copy(s.base);
    s.obj.root.rotation.y = 0;
    s.obj.setExpression(s.expr);
  });
}

btnSkip.addEventListener('click', finishStoryNow);
btnReplay.addEventListener('click', replayStory);

// === 6. 學生呼喚存檔彈窗（匿名＋隱藏排名評估，讀檔後先回村長家與存檔點！） ===
const saveModal = document.getElementById('save-modal');
const saveListEl = document.getElementById('save-list');

async function openSaveModal() {
  saveModal.classList.remove('hidden');
  saveListEl.innerHTML = '<div class="empty-msg">讀取存檔清單中…</div>';
  const saves = await listPublicSaves();
  if (!saves.length) {
    saveListEl.innerHTML = '<div class="empty-msg">目前還沒有存檔喔！先開始冒險並存檔吧！</div>';
    return;
  }
  saveListEl.innerHTML = '';
  saves.forEach((s) => {
    const p = s.student_profile || {};
    const cs = s.character_stats || {};
    const vl = s.vocab_log || {};
    const card = document.createElement('div');
    card.className = 'save-item';
    card.innerHTML = `
      <div class="save-top">
        <span class="save-title">🏷️ ${p.grade || 3}年級 ${p.className || ''}班 ${p.seat || '?'}號「${p.alias || '小勇者'}」｜ ${cs.formName || '藍色史萊姆'}</span>
        <span style="font-size:0.8rem;color:#64748b;">🕒 ${String(s.savedAt || s.id).replace('T', ' ')}</span>
      </div>
      <div class="save-meta">
        ⚔️ 攻擊力 ${cs.atk ?? 1} ｜ ❤️ HP ${cs.hp ?? 3}/${cs.maxHp ?? 3} ｜ 🧪 藥水 ${cs.potions ?? 0} ｜ 🗺️ 第 ${(cs.chapterIndex ?? cs.stageIndex ?? 0) + 1} 關<br/>
        📚 已收集字庫：對字 ${(vl.correct || []).length} 筆 ／ 待複習字 ${(vl.wrong || []).length} 筆
      </div>
    `;
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn-load-save';
    loadBtn.textContent = '🏡 回到村長家與存檔點繼續';
    loadBtn.addEventListener('click', () => {
      if (p.grade) setStudentProfile(p);
      setPendingLoadSave(s);
      // 呼喚存檔後先進入村長家與存檔點（村莊），在村長家複習預習達 70% 再出村挑戰下一關！
      window.location.href = '../village/index.html?from=load';
    });
    card.appendChild(loadBtn);
    saveListEl.appendChild(card);
  });
}

document.getElementById('btn-open-saves').addEventListener('click', openSaveModal);
document.getElementById('btn-close-saves').addEventListener('click', () => saveModal.classList.add('hidden'));

// === 6.5 老師 Admin 管理後台（排名、相對學習效應、個別教學思考分析） ===
const adminModal = document.getElementById('admin-modal');
let verifiedAdminPwd = '';

async function renderAdminDashboard() {
  const grade = document.getElementById('adm-filter-grade').value;
  const className = document.getElementById('adm-filter-class').value.trim();
  const res = await fetchAdminAnalytics(verifiedAdminPwd, { grade, className });
  if (!res.ok) return;

  const a = res.analytics;
  document.getElementById('adm-total').textContent = a.totalStudents;
  document.getElementById('adm-avg').textContent = `${a.classAvgAccuracy}%`;

  const wrongBox = document.getElementById('adm-top-wrong');
  wrongBox.innerHTML = a.topWrongWords.length
    ? a.topWrongWords.map((w) => `<span class="wrong-chip">${w.word} (${w.count}次)</span>`).join('')
    : '尚無錯誤紀錄';

  const listEl = document.getElementById('adm-student-list');
  if (!a.students.length) {
    listEl.innerHTML = '<div class="empty-msg">此篩選條件下尚無學生紀錄。</div>';
    return;
  }
  listEl.innerHTML = '';
  a.students.forEach((st) => {
    const relCls = st.relativeToClassAvg >= 0 ? 'delta-pos' : 'delta-neg';
    const relSign = st.relativeToClassAvg >= 0 ? '+' : '';
    const progCls = st.progressDelta >= 0 ? 'delta-pos' : 'delta-neg';
    const progSign = st.progressDelta >= 0 ? '+' : '';
    const weakText = (st.weakWords || []).slice(0, 4).map((w) => `${w.word}(${w.wrongCount})`).join('、') || '無明顯弱點';
    const card = document.createElement('div');
    card.className = 'save-item';
    card.innerHTML = `
      <div class="save-top">
        <span class="save-title">#${st.rank} ｜ ${st.grade}年 ${st.className}班 ${st.seat}號（匿名：${st.alias}）</span>
        <span style="font-weight:900;color:#0284c7;">正確率 ${st.accuracyPercent}% ｜ ${st.gradeLabel}</span>
      </div>
      <div class="save-meta">
        📈 相對班級平均：<span class="${relCls}">${relSign}${st.relativeToClassAvg}%</span> ｜
        歷次進步幅度：<span class="${progCls}">${progSign}${st.progressDelta}%</span>（共存檔 ${st.saveCount} 次）｜
        對 ${st.correctCount} / 錯 ${st.wrongCount} ｜ 形態：${st.formName}（第 ${st.chapterReached} 關）<br/>
        🎯 弱點單字：${weakText}
      </div>
      <div class="save-analysis">
        <strong>💡 給老師的教學思考與分析：</strong>${st.teacherInsight}
      </div>
    `;
    listEl.appendChild(card);
  });
}

document.getElementById('btn-admin').addEventListener('click', () => {
  adminModal.classList.remove('hidden');
  document.getElementById('admin-error').classList.add('hidden');
  if (verifiedAdminPwd) {
    document.getElementById('admin-login-box').classList.add('hidden');
    document.getElementById('admin-dashboard').classList.remove('hidden');
    renderAdminDashboard();
  }
});
document.getElementById('btn-close-admin').addEventListener('click', () => adminModal.classList.add('hidden'));
document.getElementById('btn-admin-login').addEventListener('click', async () => {
  const pwd = document.getElementById('inp-admin-pwd').value;
  const errEl = document.getElementById('admin-error');
  const res = await fetchAdminAnalytics(pwd);
  if (!res.ok) {
    errEl.textContent = res.error || '密碼錯誤！';
    errEl.classList.remove('hidden');
    return;
  }
  verifiedAdminPwd = pwd;
  errEl.classList.add('hidden');
  document.getElementById('admin-login-box').classList.add('hidden');
  document.getElementById('admin-dashboard').classList.remove('hidden');
  renderAdminDashboard();
  renderAdminVocabPreview();
});

async function renderAdminVocabPreview() {
  const g = Number(document.getElementById('adm-vocab-grade').value || 3);
  const words = await loadGradeVocab(g);
  const box = document.getElementById('adm-vocab-preview');
  box.innerHTML = '';
  words.slice(0, 30).forEach((w) => {
    const chip = document.createElement('span');
    chip.className = 'wrong-chip';
    chip.style.background = w.isCustom ? '#dcfce7' : '#e0f2fe';
    chip.style.color = w.isCustom ? '#166534' : '#0369a1';
    chip.innerHTML = `${w.word}(${w.meaning}) D${w.difficulty || 1}`;
    if (w.isCustom) {
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = ' ×';
      del.style.cssText = 'border:none;background:transparent;color:#dc2626;font-weight:900;cursor:pointer;padding:0 2px;';
      del.addEventListener('click', async () => {
        await deleteAdminVocabWord(verifiedAdminPwd, g, w.word);
        renderAdminVocabPreview();
      });
      chip.appendChild(del);
    }
    box.appendChild(chip);
  });
  const more = document.createElement('span');
  more.style.cssText = 'font-size:0.8rem;color:#64748b;font-weight:700;padding:2px 6px;';
  more.textContent = `（該年級共 ${words.length} 字）`;
  box.appendChild(more);
}

document.getElementById('adm-vocab-grade').addEventListener('change', renderAdminVocabPreview);
document.getElementById('btn-adm-add-word').addEventListener('click', async () => {
  const g = Number(document.getElementById('adm-vocab-grade').value || 3);
  const word = document.getElementById('inp-v-word').value.trim();
  const meaning = document.getElementById('inp-v-meaning').value.trim();
  const phonetic = document.getElementById('inp-v-phonetic').value.trim();
  const topic = document.getElementById('inp-v-topic').value.trim() || '老師自訂';
  const difficulty = Number(document.getElementById('inp-v-diff').value || 1);
  const msgEl = document.getElementById('adm-vocab-msg');

  const res = await addAdminVocabWord(verifiedAdminPwd, { grade: g, word, meaning, phonetic, topic, difficulty });
  msgEl.classList.remove('hidden');
  if (res.ok) {
    msgEl.style.color = '#059669';
    msgEl.textContent = `✅ 已將「${word} (${meaning})」加入 ${g} 年級詞庫（目前共 ${res.total} 字），並已自動生成四選一選項！`;
    document.getElementById('inp-v-word').value = '';
    document.getElementById('inp-v-meaning').value = '';
    document.getElementById('inp-v-phonetic').value = '';
    renderAdminVocabPreview();
  } else {
    msgEl.style.color = '#dc2626';
    msgEl.textContent = `❌ ${res.error}`;
  }
});
document.getElementById('btn-adm-refresh').addEventListener('click', renderAdminDashboard);
document.getElementById('adm-filter-grade').addEventListener('change', renderAdminDashboard);

// 老師後台 3 分頁切換邏輯
document.querySelectorAll('[data-adm-tab]').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    const target = tabBtn.dataset.admTab;
    document.querySelectorAll('[data-adm-tab]').forEach((b) => b.classList.toggle('active', b === tabBtn));
    ['analytics', 'vocab', 'settings'].forEach((name) => {
      document.getElementById(`adm-pane-${name}`).classList.toggle('hidden', name !== target);
    });
    if (target === 'vocab') renderAdminVocabPreview();
    if (target === 'analytics') renderAdminDashboard();
  });
});
document.getElementById('btn-change-admin-pwd').addEventListener('click', async () => {
  const newPwd = document.getElementById('inp-new-admin-pwd').value;
  const msgEl = document.getElementById('adm-pwd-msg');
  const res = await changeAdminPassword(verifiedAdminPwd, newPwd);
  msgEl.classList.remove('hidden');
  if (res.ok) {
    verifiedAdminPwd = newPwd.trim();
    document.getElementById('inp-new-admin-pwd').value = '';
    msgEl.style.color = '#059669';
    msgEl.textContent = '✅ 老師 Admin 密碼已修改成功並儲存！下次登入請使用新密碼。';
  } else {
    msgEl.style.color = '#dc2626';
    msgEl.textContent = `❌ ${res.error}`;
  }
});

// 下載班級名冊 CSV 範本
document.getElementById('btn-download-roster-tpl').addEventListener('click', () => {
  const csv = '\uFEFF年級,班級,座號,匿名英文名\n5,502,1,Sunny\n5,502,2,Leo\n5,502,3,Mimi\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '班級學生名冊範本.csv';
  a.click();
});

// 匯入班級學生名冊（支援 CSV / JSON，於 save data/ 下為每位學生建立專屬數據庫）
document.getElementById('inp-roster-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const msgEl = document.getElementById('adm-pwd-msg');
  try {
    const text = (await file.text()).replace(/^\uFEFF/, '').trim();
    let students = [];
    if (file.name.toLowerCase().endsWith('.json') || text.startsWith('[') || text.startsWith('{')) {
      const parsed = JSON.parse(text);
      students = Array.isArray(parsed) ? parsed : (parsed.students || []);
    } else {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (i === 0 && (cols[0].includes('年級') || cols[0].toLowerCase() === 'grade')) continue;
        if (cols.length >= 4) {
          students.push({ grade: Number(cols[0]) || 3, className: cols[1], seat: Number(cols[2]) || 0, alias: cols[3] });
        }
      }
    }
    const res = await importClassRoster(verifiedAdminPwd, students);
    msgEl.classList.remove('hidden');
    if (res.ok) {
      msgEl.style.color = '#059669';
      msgEl.textContent = `✅ 成功匯入 ${res.count} 位學生，並已於 save data/ 下建立各學生專屬數據庫（student_db.json 與初始存檔）！`;
      renderAdminDashboard();
    } else {
      msgEl.style.color = '#dc2626';
      msgEl.textContent = `❌ ${res.error}`;
    }
  } catch (err) {
    msgEl.classList.remove('hidden');
    msgEl.style.color = '#dc2626';
    msgEl.textContent = `❌ 檔案解析失敗：${err.message}`;
  } finally {
    e.target.value = '';
  }
});

// === 7. 主渲染與電影分鏡運鏡迴圈 ===
const clock = new THREE.Clock();
let totalT = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  totalT += dt;

  // 若暗黑龍還在載入中，停在 4.0s 等待，避免暗黑龍還沒出現就切分鏡
  if (!storyFinished) {
    if (storyTime < 4.0 || darkDragon) {
      storyTime += dt;
    }
  }

  const pMobFrame = isStoryPortrait();
  pond.waterSurface.position.y = 0.09 + Math.sin(totalT * 2.2) * 0.015;
  titleVoxel.position.y = (pMobFrame ? 9.2 : 5.15) + Math.sin(totalT * 1.8) * 0.14;
  titleVoxel.rotation.y = Math.sin(totalT * 0.7) * 0.05;

  // 暗黑攻擊能量球動畫
  for (let i = attackBolts.length - 1; i >= 0; i--) {
    const b = attackBolts[i];
    b.t += dt * 1.5;
    if (b.t >= 0) {
      b.mesh.visible = true;
      b.mesh.position.lerpVectors(b.start, b.end, Math.min(1, b.t));
      b.mesh.rotation.x += dt * 10;
      b.mesh.rotation.y += dt * 8;
      if (b.t >= 1) {
        scene.remove(b.mesh);
        attackBolts.splice(i, 1);
      }
    } else {
      b.mesh.visible = false;
    }
  }

  if (!storyFinished) {
    if (storyTime < 4.2) {
      // 【分鏡 1】陽光水池畔：史萊姆快樂跳躍＋3D 方塊主標
      lighting.setMood('day');
      titleVoxel.visible = true;
      darkGroup.visible = false;
      summonCircle.group.visible = false;
      captionEl.classList.remove('dark-alert');
      captionEl.textContent = '很久很久以前，\n有一群史萊姆在水池畔過著快樂的日子…';

      if (pMobFrame) {
        // 手機直式遠景拉開：完整呈現整座水池、全部 5 隻可愛跳躍的藍色史萊姆與立體標題！
        camera.position.set(Math.sin(totalT * 0.35) * 1.0, 6.8, 23.0);
        camera.lookAt(0, 1.4, -1.2);
      } else {
        camera.position.set(Math.sin(totalT * 0.35) * 1.4, 3.6, 12.0);
        camera.lookAt(0, 2.2, -1.0);
      }

      slimes.forEach((s) => {
        s.obj.animate(totalT, dt, { phaseOffset: s.phase, hopSpeed: 4.2, hopHeight: 0.46 });
      });
    } else if (storyTime < 7.8) {
      // 【分鏡 2】天空烏雲密布＋閃電！特寫暗黑龍由遠而近飛過來（全身含龍首完整入鏡）
      const p = (storyTime - 4.2) / 3.6;
      lighting.setMood('storm');
      if (!stormLightningFired) {
        stormLightningFired = true;
        lighting.triggerLightning(2.5, -9);
      }
      titleVoxel.visible = false;
      darkGroup.visible = true;
      summonCircle.group.visible = false;
      breathBeamGroup.visible = false;
      captionEl.classList.add('dark-alert');
      captionEl.textContent = '突然天空烏雲密布、閃電交加！\n暗黑龍從暴風中飛了過來…';

      // 暗黑龍由 z = -15 飛向 z = -3.8，鏡頭拉遠至 +10.2 並抬高注視點，確保龍頭與雙翼絕不裁切
      const dragonZ = THREE.MathUtils.lerp(-15, -3.8, p);
      const dragonY = 2.6 - p * 0.4 + Math.sin(totalT * 4.5) * 0.16;
      darkGroup.position.set(0, dragonY, dragonZ);
      darkGroup.rotation.set(0.06, 0, 0);

      if (darkDragon) {
        darkDragon.setMode('fly');
        darkDragon.animate(totalT);
      }
      lighting.update(totalT, darkGroup.position, dt);

      camera.position.set(Math.sin(p * 1.4) * (pMobFrame ? 1.6 : 2.2), pMobFrame ? 3.8 : 3.2, dragonZ + (pMobFrame ? 15.8 : 10.4));
      camera.lookAt(0, dragonY + 1.35, dragonZ);
    } else if (storyTime < 12.0) {
      // 【分鏡 3】暗黑龍高飛空中（絕不沉進水裡！）臉部特寫低頭噴射 → 拉遠至手繪展翼剪影
      const p = (storyTime - 7.8) / 4.2;
      lighting.setMood('dark_boss');
      darkGroup.visible = true;
      // 保持在空中 y = 5.6 懸停振翅，完全凌空於水池之上！
      const hoverY = 5.6 + Math.sin(totalT * 3.8) * 0.25;
      darkGroup.position.set(0, hoverY, -2.6);
      darkGroup.rotation.set(0.24, 0.22, 0);

      if (!roarLightningFired) {
        roarLightningFired = true;
        lighting.triggerLightning(-2.5, -6);
      }

      if (darkDragon) {
        // 使用 fly 飛空姿態，雙翼展開拍動且絕不觸發貼地鎖定！
        darkDragon.setMode('fly');
        darkDragon.animate(totalT);
        if (darkDragon.dragon?.joints?.headPivot) {
          darkDragon.dragon.joints.headPivot.getWorldPosition(headWorldPos);
        } else {
          headWorldPos.set(0, hoverY + 1.0, -1.0);
        }
      }

      // 啟動低頭暗黑吐息光束，從空中龍口斜射向水池！
      breathBeamGroup.visible = true;
      breathBeamGroup.position.copy(headWorldPos).add(new THREE.Vector3(0, -0.2, 0.35));
      breathBeamGroup.rotation.set(-0.62, 0.10, 0);
      const pulse = 0.88 + Math.sin(totalT * 24) * 0.16;
      breathBeamGroup.scale.set(pulse, 1.35, pulse);

      lighting.update(totalT, headWorldPos, dt);
      captionEl.textContent = '暗黑龍在空中展開雙翼，\n低頭對著水池噴射強大的暗黑吐息！';

      const ease = 1 - Math.pow(1 - p, 2);
      const camX = THREE.MathUtils.lerp(headWorldPos.x - 1.4, -5.2, ease);
      const camY = THREE.MathUtils.lerp(headWorldPos.y + 0.15, 6.2, ease);
      const camZ = THREE.MathUtils.lerp(headWorldPos.z + 3.2, 5.4, ease);
      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(headWorldPos.x, 0.0, ease),
        THREE.MathUtils.lerp(headWorldPos.y - 0.1, hoverY, ease),
        THREE.MathUtils.lerp(headWorldPos.z, -2.2, ease)
      );
    } else if (storyTime < 27.0) {
      // 【分鏡 4（完整 15 秒！）】鏡頭轉到暗黑龍背後 → 背後空中展開巨型召喚陣 → 湧出大批怪物追趕欺負善良藍色史萊姆！
      const p = (storyTime - 12.0) / 15.0;
      lighting.setMood('storm');
      darkGroup.visible = true;
      const hoverY = 5.6 + Math.sin(totalT * 3.8) * 0.25;
      darkGroup.position.set(0, hoverY, -2.6);
      darkGroup.rotation.set(0.26, 0, 0);

      // 背後遠處高空固定位置的巨型紫紅召喚陣（鎖死位置，僅自轉！）
      summonCircle.group.visible = true;
      summonCircle.group.position.copy(SUMMON_CIRCLE_POS);
      summonCircle.group.rotation.set(Math.PI / 2, 0, totalT * 0.85);

      if (!attackWaveSpawned) {
        attackWaveSpawned = true;
        lighting.triggerLightning(0, -4);
        spawnDarkAttackBarrage();
      }

      if (darkDragon) {
        darkDragon.setMode('fly');
        darkDragon.animate(totalT);
        if (darkDragon.dragon?.joints?.headPivot) {
          darkDragon.dragon.joints.headPivot.getWorldPosition(headWorldPos);
        }
      }

      // 吐息光束持續從空中轟擊水池
      breathBeamGroup.visible = true;
      breathBeamGroup.position.copy(headWorldPos).add(new THREE.Vector3(0, -0.2, 0.35));
      breathBeamGroup.rotation.set(-0.62, 0, 0);
      const pulse = 0.9 + Math.sin(totalT * 26) * 0.18;
      breathBeamGroup.scale.set(pulse, 1.35, pulse);

      lighting.update(totalT, darkGroup.position, dt);
      captionEl.textContent = p < 0.45
        ? '暗黑龍在空中啟動背後的巨大召喚陣，\n召喚出大批怪物湧向水池！'
        : '紅史萊姆、蝙蝠、骷髏與殭屍追著善良的藍色史萊姆，\n牠們只好痛苦地逃離家鄉…';

      // 鏡頭從暗黑龍背後高空緩緩滑轉，完整俯瞰背後召喚陣、吐息攻擊與下方怪物追趕藍史萊姆！
      const backAngle = THREE.MathUtils.lerp(Math.PI * 0.72, Math.PI * 1.28, p);
      const dist = THREE.MathUtils.lerp(11.5, 14.5, p) * (pMobFrame ? 1.42 : 1.0);
      camera.position.set(
        Math.sin(backAngle) * dist,
        THREE.MathUtils.lerp(8.2, 9.8, p) + (pMobFrame ? 2.2 : 0),
        -2.6 + Math.cos(backAngle) * dist
      );
      camera.lookAt(0, 1.8, 2.2);

      // 召喚怪物依序從背後召喚陣衝出，落地後追趕對應的善良藍色史萊姆！
      summonedMinions.forEach((m, idx) => {
        const delay = idx * 0.08;
        if (p < delay) return;
        m.obj.root.visible = true;
        const targetPos = slimes[m.targetSlimeIdx].obj.root.position;
        const desired = new THREE.Vector3(targetPos.x, m.flyY, targetPos.z);
        const dir = desired.clone().sub(m.obj.root.position);
        const distToTarget = dir.length();
        if (distToTarget > 1.3) {
          dir.normalize();
          m.obj.root.position.addScaledVector(dir, dt * m.speed);
        }
        m.obj.root.rotation.y = Math.atan2(targetPos.x - m.obj.root.position.x, targetPos.z - m.obj.root.position.z);
        if (m.obj.animate) m.obj.animate(totalT + m.phase, dt, { hopSpeed: 7.0, hopHeight: 0.5 });
      });

      // 善良藍色史萊姆露出「痛苦 (> <)」表情，四散逃離家鄉！
      slimes.forEach((s) => {
        s.obj.setExpression('pain');
        s.obj.root.position.addScaledVector(s.fleeDir, dt * 1.15);
        s.obj.root.rotation.y = Math.atan2(s.fleeDir.x, s.fleeDir.z);
        s.obj.animate(totalT, dt, { phaseOffset: s.phase, hopSpeed: 8.5, hopHeight: 0.6 });
      });
    } else {
      finishStoryNow();
    }
  } else {
    // 故事結束後待機首頁：左黑右藍漸層天空 ＋ 左側邪惡軍團 vs 右側善良藍色史萊姆對抗動作！
    const pMob = isStoryPortrait();
    if (pMob) {
      // 手機直式拉遠視角並上移主標，完整呈現暗黑龍、怪物大軍、藍史萊姆與《怪物的英文大作戰》立體字！
      camera.position.set(Math.sin(totalT * 0.25) * 0.5, 6.4, 24.5);
      camera.lookAt(0, -0.4, 0.2);
    } else {
      camera.position.set(Math.sin(totalT * 0.25) * 0.9, 3.8, 13.6);
      camera.lookAt(0, 2.2, -0.5);
    }

    const xScale = pMob ? 0.66 : 1.0;

    if (darkDragon) {
      darkGroup.position.set((pMob ? -3.6 : -5.6), (pMob ? 4.4 : 3.5) + Math.sin(totalT * 2.4) * 0.22, 0.2);
      darkGroup.rotation.set(0.12, 0.65 + Math.sin(totalT * 0.8) * 0.1, 0);
      darkGroup.scale.setScalar(pMob ? 0.80 : 1.0);
      darkDragon.setMode('fly');
      darkDragon.animate(totalT);
    }

    slimes.forEach((s, idx) => {
      const base = GOOD_STANDOFF_POS[idx];
      const lunge = Math.pow(Math.max(0, Math.sin(totalT * 2.6 + idx * 0.8)), 4) * 0.55;
      s.obj.root.position.set(base.x * xScale - lunge, 0, base.z);
      s.obj.root.rotation.y = -Math.PI * 0.45;
      s.obj.setExpression(lunge > 0.2 ? 'angry' : 'normal');
      s.obj.animate(totalT, dt, { phaseOffset: s.phase, hopSpeed: 5.2, hopHeight: 0.48 });
    });

    summonedMinions.forEach((m, idx) => {
      const base = EVIL_STANDOFF_POS[idx];
      const lunge = Math.pow(Math.max(0, Math.sin(totalT * 2.6 + idx * 0.8 + 1.2)), 4) * 0.55;
      m.obj.root.position.set(base.x * xScale + lunge, base.y, base.z);
      m.obj.root.rotation.y = Math.PI * 0.45;
      if (m.obj.animate) m.obj.animate(totalT + m.phase, dt, { hopSpeed: 5.5, hopHeight: 0.48 });
    });

    const clashT = (totalT * 0.65) % 1.0;
    vsClashOrbs[0].visible = true;
    vsClashOrbs[1].visible = true;
    vsClashOrbs[0].position.set(THREE.MathUtils.lerp(4.2 * xScale, 0.25, clashT), 1.6 + Math.sin(clashT * Math.PI) * 0.7, 3.8);
    vsClashOrbs[1].position.set(THREE.MathUtils.lerp(-4.2 * xScale, -0.25, clashT), 1.6 + Math.sin(clashT * Math.PI) * 0.7, 3.8);
    vsClashOrbs[0].rotation.y = totalT * 8;
    vsClashOrbs[1].rotation.y = -totalT * 8;
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;
  camera.fov = aspect < 0.85 ? 66 : 50;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateTitlePortraitLayout();
});

// 若從戰鬥按下「🏳️ 放棄」（?silent=1），直接靜音跳至待機首頁不播任何音樂，方便上課前立即收心！
const homeParams = new URLSearchParams(window.location.search);
if (homeParams.get('silent') === '1') {
  sfx.setMuted(true);
  sfx.stopBGM();
  finishStoryNow();
} else {
  // 遊戲主頁播放專屬主音樂 Across_the_Uncharted_Plains.mp3
  sfx.startBGM('home');
}
animate();
