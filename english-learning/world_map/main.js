// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 精緻 45 度視角 3D 世界大地圖：多生態奇幻島嶼大陸＋已過關黃色複習光圈＋進階微體素地標 (world_map/main.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { createDetailedVoxelHouse } from '../shared/world-builder.js';
import {
  createExpressiveSlime,
  createExpressiveWyvern,
  loadDragonModel,
} from '../shared/voxel-models.js';
import { PLAYER_EVOLUTIONS } from '../shared/game-data.js';
import { getStudentProfile, getPlayMode, setPlayMode, listPublicSaves } from '../shared/save-manager.js';
import { sfx } from '../shared/audio-sfx.js';

const $ = (id) => document.getElementById(id);

const profile = getStudentProfile();
let playMode = getPlayMode();

$('m-player').textContent = `⭐ ${profile.alias}（${profile.grade}年級 ${profile.className}班）`;

function renderModeChip() {
  const el = $('m-mode');
  if (playMode === 'listening') {
    el.textContent = '🔊 聽音辨識模式 ⇄';
    el.classList.add('is-listening');
  } else {
    el.textContent = '🎤 口語辨識模式 ⇄';
    el.classList.remove('is-listening');
  }
}
renderModeChip();

$('m-mode').addEventListener('click', () => {
  playMode = playMode === 'listening' ? 'voice' : 'listening';
  setPlayMode(playMode);
  sfx.hop();
  renderModeChip();
});

const mapUrlParams = new URLSearchParams(window.location.search);
const isFreshStart = mapUrlParams.get('new') === '1';

// === 1. 讀取「已過關」關卡清單（全新 START 時歸零；過關後該關變黃色光圈，學生可隨時回去複習！） ===
function loadClearedChaptersSet() {
  const set = new Set();
  if (isFreshStart) return set;
  try {
    const raw = JSON.parse(localStorage.getItem('monster_cleared_chapters') || '[]');
    if (Array.isArray(raw)) raw.forEach((n) => set.add(Number(n)));
  } catch {}
  try {
    const latest = JSON.parse(localStorage.getItem('monster_latest_progress') || 'null');
    if (latest) {
      const nextIdx = Number(latest.nextChapterIndex ?? latest.chapterIndex ?? 0);
      for (let i = 0; i < nextIdx; i++) set.add(i);
      if (latest.clearedChapterIndex !== undefined) set.add(Number(latest.clearedChapterIndex));
    }
  } catch {}
  return set;
}
const clearedChapters = loadClearedChaptersSet();

// === 2. 6 大區域 + 中央暗黑水池座標（相連奇幻島嶼大陸） ===
const MAP_NODES = [
  {
    id: 'ch1', chapterIdx: 0, label: '第一關・山野小徑', short: '第一關・山野',
    desc: '青翠山野丘陵｜壞蛋藍色史萊姆、紅色史萊姆、沼澤殭屍',
    pos: new THREE.Vector3(0, 0, 9.6), color: 0x22c55e, groundColor: new THREE.Color(0x52b848), elev: 0.45,
  },
  {
    id: 'ch2', chapterIdx: 1, label: '第二關・暮光森林', short: '第二關・暮光林',
    desc: '紫藍暮光秘林｜暮光洞窟蝙蝠、蝙蝠小組、森林紅史萊姆、暗夜吸血鬼',
    pos: new THREE.Vector3(-10.5, 0, 5.2), color: 0x8b5cf6, groundColor: new THREE.Color(0x4a5582), elev: 0.25,
  },
  {
    id: 'ch3', chapterIdx: 2, label: '第三關・地龍峽谷遺跡', short: '第三關・地龍峽谷',
    desc: '赤褐岩石峽谷與古遺跡｜沼澤殭屍、墳場骷髏、中魔王・地龍',
    pos: new THREE.Vector3(-11.4, 0, -4.4), color: 0xd97706, groundColor: new THREE.Color(0xb87643), elev: 1.25,
  },
  {
    id: 'ch4', chapterIdx: 3, label: '第四關・森龍古木秘境', short: '第四關・森龍秘境',
    desc: '翠綠古樹靈境｜空中二足飛龍、暗夜吸血鬼、中魔王・森龍',
    pos: new THREE.Vector3(-4.6, 0, -10.8), color: 0x10b981, groundColor: new THREE.Color(0x2d8a5b), elev: 0.9,
  },
  {
    id: 'ch5', chapterIdx: 4, label: '第五關・冰火火山嶺', short: '第五關・冰火火山',
    desc: '極寒冰晶與熾熱火山｜三人怪物小組、大魔王・火焰龍',
    pos: new THREE.Vector3(4.8, 0, -10.6), color: 0xf97316, groundColor: new THREE.Color(0x6c7585), elev: 1.65,
  },
  {
    id: 'village', chapterIdx: -1, label: '和平村莊（村長家與存檔店）', short: '和平村莊',
    desc: '史萊姆溫馨家園｜找藍史萊姆村長複習考核、找綠史萊姆存檔領藥水',
    pos: new THREE.Vector3(11.4, 0, -1.2), color: 0x38bdf8, groundColor: new THREE.Color(0x63c75a), elev: 0.4, isVillage: true,
  },
  {
    id: 'ch6', chapterIdx: 5, label: '最終關・中央暗黑水池', short: '暗黑水池',
    desc: '被暗黑龍霸佔的家鄉水池｜最終決戰・暗黑龍！',
    pos: new THREE.Vector3(0, 0, -0.4), color: 0xa855f7, groundColor: new THREE.Color(0x3b1f54), elev: -0.55, isBoss: true,
  },
];

// === 3. 連續島嶼大陸高度場（四週自然沒入奇幻蔚藍海洋） ===
function getWorldMapHeight(x, z) {
  const distFromCenter = Math.hypot(x, z + 0.4);

  // 中央暗黑水池盆地平滑下凹
  if (distFromCenter < 4.7) {
    return -0.52 + (distFromCenter / 4.7) * 0.25;
  }

  // 反距離加權融合各生態區高度
  let wSum = 0.001;
  let hSum = 0;
  for (const n of MAP_NODES) {
    const d = Math.hypot(x - n.pos.x, z - n.pos.z);
    const w = 1 / (d * d + 18);
    wSum += w;
    hSum += w * n.elev;
  }
  let h = hSum / wSum;

  // 自然微起伏波浪
  h += Math.sin(x * 0.22) * Math.cos(z * 0.20) * 0.34;
  h += Math.sin(x * 0.48 + z * 0.36) * 0.12;

  // 島嶼邊緣自然緩降至海岸線與海底（呈現立體奇幻島嶼大陸）
  const islandAngle = Math.atan2(z, x);
  const coastRadius = 17.8 + Math.sin(islandAngle * 3) * 1.4 + Math.cos(islandAngle * 5) * 0.9;
  if (distFromCenter > coastRadius - 3.5) {
    const t = Math.min(1, (distFromCenter - (coastRadius - 3.5)) / 5.5);
    const smooth = t * t * (3 - 2 * t);
    h = THREE.MathUtils.lerp(h, -1.8, smooth);
  }
  return h;
}

MAP_NODES.forEach((n) => {
  n.pos.y = n.isBoss ? -0.32 : getWorldMapHeight(n.pos.x, n.pos.z);
});

// === 4. 初始化 Three.js（45 度立體 RPG 視角，非垂直俯視！） ===
const canvas = $('map-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe7ff, 44, 115);

// 45 度立體視角（手機直式自動拉高拉遠並加大 FOV，完整呈現整座島嶼！）
const isPortraitMap = () => window.innerWidth / window.innerHeight < 0.85;
const camera = new THREE.PerspectiveCamera(isPortraitMap() ? 55 : 42, window.innerWidth / window.innerHeight, 0.1, 180);
const camBasePos = isPortraitMap() ? new THREE.Vector3(0, 23.5, 34.5) : new THREE.Vector3(0, 16.5, 24.5);
const camBaseLook = new THREE.Vector3(0, 0.2, 1.2);
const camGoalPos = camBasePos.clone();
const camGoalLook = camBaseLook.clone();
const camCurLook = camBaseLook.clone();
camera.position.copy(camBasePos);
camera.lookAt(camCurLook);

const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');

// 額外暖陽斜射光，加強 45 度視角的建築與山嶺立體陰影感
const warmSun = new THREE.DirectionalLight(0xfff4d6, 0.72);
warmSun.position.set(18, 24, 16);
scene.add(warmSun);

// === 5. 建構高精細度連續奇幻島嶼大陸 + 周邊海洋 + 沙灘過渡 ===
const sandColor = new THREE.Color(0xe9d59c);
const rockEdgeColor = new THREE.Color(0x8c877c);
const seaBedColor = new THREE.Color(0x1d6fa5);

function buildDetailedContinent() {
  const geo = new THREE.PlaneGeometry(56, 48, 128, 112);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getWorldMapHeight(x, z);
    posAttr.setY(i, y);

    // 反距離加權生態地表色
    let wSum = 0.001;
    let r = 0, g = 0, b = 0;
    for (const n of MAP_NODES) {
      const d = Math.hypot(x - n.pos.x, z - n.pos.z);
      const w = 1 / (d * d + 22);
      wSum += w;
      r += n.groundColor.r * w;
      g += n.groundColor.g * w;
      b += n.groundColor.b * w;
    }
    tmpColor.setRGB(r / wSum, g / wSum, b / wSum);

    // 高度與海岸沙灘／海底自然過渡
    if (y < -0.75) {
      tmpColor.lerp(seaBedColor, Math.min(1, (-y - 0.75) / 0.9));
    } else if (y < -0.15 && Math.hypot(x, z + 0.4) > 8) {
      tmpColor.lerp(sandColor, Math.min(1, (-y - 0.15) / 0.6));
    } else if (y > 1.55) {
      tmpColor.lerp(rockEdgeColor, Math.min(0.45, (y - 1.55) * 0.4));
    }

    // 中央暗黑水池周圍深紫侵蝕
    const dc = Math.hypot(x, z + 0.4);
    if (dc < 6.4) {
      tmpColor.lerp(new THREE.Color(0x3a1c54), (1 - dc / 6.4) * 0.78);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.04, flatShading: true })
  );
  scene.add(mesh);
}
buildDetailedContinent();

// 環繞島嶼的澄澈蔚藍奇幻海洋
const oceanMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.22,
  roughness: 0.22,
  metalness: 0.15,
  transparent: true,
  opacity: 0.86,
});
const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(160, 140), oceanMat);
oceanMesh.rotation.x = -Math.PI / 2;
oceanMesh.position.y = -0.68;
scene.add(oceanMesh);

// === 6. 高精細度微體素地標建構工具 ===
function vox(w, h, d, color, x, y, z, emissive = 0x000000, emInt = 0, parent = scene) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.78, emissive, emissiveIntensity: emInt })
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// 精細多層橡樹
function buildVoxelOak(x, z, scale = 1.0, leafMain = 0x22c55e, leafTop = 0x4ade80, trunkCol = 0x78350f) {
  const g = new THREE.Group();
  const y = getWorldMapHeight(x, z);
  g.position.set(x, y, z);
  vox(0.32, 0.95, 0.32, trunkCol, 0, 0.47, 0, 0, 0, g);
  vox(1.15, 0.45, 1.15, leafMain, 0, 1.05, 0, 0, 0, g);
  vox(0.92, 0.42, 0.92, leafTop, 0.08, 1.42, -0.06, 0, 0, g);
  vox(0.55, 0.30, 0.55, leafTop, -0.05, 1.72, 0.04, 0, 0, g);
  g.scale.setScalar(scale);
  scene.add(g);
  return g;
}

// 精細 5 層鋸齒松樹（山野／暮光／森龍皆可用）
function buildVoxelPine(x, z, scale = 1.0, colA = 0x15803d, colB = 0x16a34a, trunkCol = 0x5c2d0c) {
  const g = new THREE.Group();
  const y = getWorldMapHeight(x, z);
  g.position.set(x, y, z);
  vox(0.28, 0.85, 0.28, trunkCol, 0, 0.42, 0, 0, 0, g);
  const tiers = [
    [1.35, 0.34, 0.85, colA],
    [1.08, 0.34, 1.15, colB],
    [0.82, 0.34, 1.45, colA],
    [0.54, 0.32, 1.74, colB],
    [0.28, 0.28, 1.98, colB],
  ];
  tiers.forEach(([w, h, ty, c]) => vox(w, h, w, c, 0, ty, 0, 0, 0, g));
  g.scale.setScalar(scale);
  scene.add(g);
  return g;
}

// 精細花叢與草石
function buildFlowerPatch(x, z, flowerColor = 0xf472b6) {
  const g = new THREE.Group();
  const y = getWorldMapHeight(x, z);
  g.position.set(x, y, z);
  vox(0.38, 0.14, 0.38, 0x16a34a, 0, 0.07, 0, 0, 0, g);
  vox(0.14, 0.16, 0.14, flowerColor, -0.1, 0.20, 0.06, flowerColor, 0.2, g);
  vox(0.12, 0.14, 0.12, 0xfef08a, 0.11, 0.18, -0.07, 0xfacc15, 0.2, g);
  scene.add(g);
}

// 精細發光魔法蘑菇（暮光森林用）
function buildMagicMushroom(x, z, capColor = 0xe879f9) {
  const g = new THREE.Group();
  const y = getWorldMapHeight(x, z);
  g.position.set(x, y, z);
  vox(0.18, 0.42, 0.18, 0xe2e8f0, 0, 0.21, 0, 0, 0, g);
  vox(0.62, 0.22, 0.62, capColor, 0, 0.48, 0, capColor, 0.55, g);
  vox(0.36, 0.14, 0.36, 0xfdf4ff, 0, 0.64, 0, capColor, 0.45, g);
  scene.add(g);
}

// 精細階梯紅岩柱與峽谷石拱（第三關・地龍峽谷用）
function buildMesaRock(x, z, h = 2.6) {
  const g = new THREE.Group();
  const y = getWorldMapHeight(x, z);
  g.position.set(x, y, z);
  vox(1.65, h * 0.42, 1.55, 0x9a3412, 0, h * 0.21, 0, 0, 0, g);
  vox(1.32, h * 0.36, 1.24, 0xc2410c, 0.05, h * 0.58, -0.04, 0, 0, g);
  vox(0.95, h * 0.24, 0.90, 0xea580c, -0.04, h * 0.86, 0.03, 0, 0, g);
  vox(0.45, 0.22, 0.45, 0xf59e0b, 0.1, h * 1.02, 0, 0xf59e0b, 0.25, g);
  scene.add(g);
}

// === 7. 佈置六大生態區域精細地標 ===

// 【1】第一關・山野小徑（南側：多層橡樹、松樹、花叢、木路標、石塊）
buildVoxelOak(-3.8, 10.6, 1.05, 0x22c55e, 0x4ade80);
buildVoxelPine(-2.3, 12.2, 0.92, 0x15803d, 0x22c55e);
buildVoxelOak(3.8, 10.8, 1.12, 0x16a34a, 0x4ade80);
buildVoxelPine(5.6, 9.5, 0.95, 0x15803d, 0x22c55e);
buildVoxelOak(2.2, 12.6, 0.85, 0x22c55e, 0x86efac);
buildFlowerPatch(-1.8, 9.8, 0xf472b6);
buildFlowerPatch(2.1, 9.2, 0xfacc15);
buildFlowerPatch(4.2, 8.2, 0x38bdf8);
// 木頭指路牌
{
  const y = getWorldMapHeight(-2.1, 8.4);
  vox(0.14, 1.15, 0.14, 0x78350f, -2.1, y + 0.58, 8.4);
  vox(0.85, 0.28, 0.1, 0xd97706, -1.85, y + 0.95, 8.4);
}

// 【2】第二關・暮光森林（西南：紫藍高聳松樹、發光魔法蘑菇、螢火蟲粒子）
buildVoxelPine(-13.2, 6.2, 1.25, 0x312e81, 0x4338ca, 0x3b2645);
buildVoxelPine(-12.2, 3.0, 1.15, 0x3730a3, 0x6366f1, 0x3b2645);
buildVoxelPine(-8.4, 7.6, 1.05, 0x312e81, 0x4f46e5, 0x3b2645);
buildVoxelOak(-13.8, 8.2, 0.95, 0x4c1d95, 0x7c3aed, 0x3b2645);
buildMagicMushroom(-9.2, 4.0, 0xe879f9);
buildMagicMushroom(-11.8, 6.8, 0x38bdf8);
buildMagicMushroom(-8.5, 6.2, 0xf472b6);

// 【3】第三關・地龍峽谷遺跡（西北：層疊紅岩柱、峽谷拱門、地晶礦脈）
buildMesaRock(-13.8, -3.2, 3.0);
buildMesaRock(-13.4, -6.8, 3.5);
buildMesaRock(-10.2, -7.2, 2.3);
// 峽谷石拱門
{
  const y = getWorldMapHeight(-12.2, -5.0);
  vox(0.75, 2.5, 0.75, 0x9a3412, -13.2, y + 1.25, -5.0);
  vox(0.75, 2.5, 0.75, 0x9a3412, -11.2, y + 1.25, -5.0);
  vox(2.8, 0.65, 0.85, 0xc2410c, -12.2, y + 2.65, -5.0);
  // 琥珀水晶
  vox(0.32, 0.82, 0.32, 0xfbbf24, -10.1, y + 0.45, -3.4, 0xf59e0b, 0.7);
  vox(0.24, 0.58, 0.24, 0xfde047, -9.8, y + 0.32, -3.6, 0xfacc15, 0.7);
}

// 【4】第四關・森龍古木秘境（北偏西：巨型古樹群、垂吊藤蔓、發光森林花）
buildVoxelOak(-7.2, -11.4, 1.48, 0x059669, 0x34d399, 0x5c3a1e);
buildVoxelPine(-4.8, -13.2, 1.35, 0x047857, 0x10b981, 0x5c3a1e);
buildVoxelOak(-1.9, -12.4, 1.32, 0x059669, 0x6ee7b7, 0x5c3a1e);
buildVoxelPine(-7.8, -9.2, 1.05, 0x065f46, 0x10b981, 0x5c3a1e);
buildFlowerPatch(-3.2, -10.2, 0x6ee7b7);
buildFlowerPatch(-5.8, -9.8, 0xfde047);

// 【5】第五關・冰火火山嶺（北側：階梯黑曜火山錐＋流動熔岩河＋對側冰藍水晶簇）
{
  // 黑曜石階梯火山錐
  const vx = 6.8, vz = -12.5;
  const vy = getWorldMapHeight(vx, vz);
  vox(3.6, 1.1, 3.6, 0x27272a, vx, vy + 0.55, vz);
  vox(2.7, 1.1, 2.7, 0x3f3f46, vx, vy + 1.60, vz);
  vox(1.85, 1.0, 1.85, 0x27272a, vx, vy + 2.60, vz);
  vox(1.25, 0.28, 1.25, 0xf97316, vx, vy + 3.12, vz, 0xea580c, 1.3); // 岩漿火山口
  // 沿坡流下的發光熔岩河
  for (let i = 0; i < 6; i++) {
    const lx = vx - i * 0.35;
    const lz = vz + 1.2 + i * 0.42;
    const ly = getWorldMapHeight(lx, lz);
    vox(0.55, 0.2, 0.55, 0xf97316, lx, ly + 0.12, lz, 0xef4444, 1.1);
  }
  // 對側冰晶簇（極寒冰龍領地）
  const ix = 2.4, iz = -12.2;
  const iy = getWorldMapHeight(ix, iz);
  vox(0.75, 2.7, 0.75, 0x7dd3fc, ix, iy + 1.35, iz, 0x38bdf8, 0.45);
  vox(0.55, 2.0, 0.55, 0xbae6fd, ix + 0.72, iy + 1.0, iz + 0.35, 0x0ea5e9, 0.45);
  vox(0.48, 1.55, 0.48, 0xe0f2fe, ix - 0.6, iy + 0.78, iz + 0.42, 0x7dd3fc, 0.5);
}

// 【6】和平村莊（東側：兩棟精細微體素小屋＋路燈＋花圃＋水井）
const house1 = createDetailedVoxelHouse({ roofColor: 0x0284c7, wallColor: 0xfef3c7 });
house1.scale.setScalar(0.58);
house1.position.set(13.2, getWorldMapHeight(13.2, -3.0), -3.0);
house1.rotation.y = -0.55;
scene.add(house1);

const house2 = createDetailedVoxelHouse({ roofColor: 0x16a34a, wallColor: 0xfffbeb });
house2.scale.setScalar(0.55);
house2.position.set(13.8, getWorldMapHeight(13.8, 0.4), 0.4);
house2.rotation.y = -0.82;
scene.add(house2);

buildVoxelOak(12.2, 3.2, 0.95, 0x22c55e, 0x4ade80);
buildFlowerPatch(10.8, 1.2, 0xf472b6);
buildFlowerPatch(10.4, -2.5, 0xfacc15);
// 村莊暖黃路燈
{
  const lx = 9.8, lz = -0.2;
  const ly = getWorldMapHeight(lx, lz);
  vox(0.14, 1.55, 0.14, 0x475569, lx, ly + 0.77, lz);
  vox(0.36, 0.36, 0.36, 0xfef08a, lx, ly + 1.68, lz, 0xf59e0b, 1.2);
}

// 【7】中央・暗黑水池（多層紫黑玄武岩環＋漩渦發光水面＋4 座暗黑符文石碑）
const pondY = -0.32;
const pondWater = new THREE.Mesh(
  new THREE.CylinderGeometry(4.15, 4.15, 0.18, 36),
  new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: 0xa855f7,
    emissiveIntensity: 0.72,
    roughness: 0.12,
    transparent: true,
    opacity: 0.92,
  })
);
pondWater.position.set(0, pondY, -0.4);
scene.add(pondWater);

// 水面旋轉魔法漩渦光環
const pondSwirl = new THREE.Mesh(
  new THREE.RingGeometry(1.4, 2.7, 32),
  new THREE.MeshBasicMaterial({ color: 0xe879f9, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
);
pondSwirl.rotation.x = -Math.PI / 2;
pondSwirl.position.set(0, pondY + 0.12, -0.4);
scene.add(pondSwirl);

// 細緻石環與 4 座暗黑符文柱
for (let i = 0; i < 20; i++) {
  const a = (i / 20) * Math.PI * 2;
  const sx = Math.cos(a) * 4.45;
  const sz = -0.4 + Math.sin(a) * 4.45;
  const sy = getWorldMapHeight(sx, sz);
  vox(0.88, 0.56, 0.88, i % 2 === 0 ? 0x1e1b4b : 0x312e81, sx, Math.max(pondY + 0.15, sy + 0.12), sz);
}
const runeObelisks = [];
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  const ox = Math.cos(a) * 5.2;
  const oz = -0.4 + Math.sin(a) * 5.2;
  const oy = getWorldMapHeight(ox, oz);
  const g = new THREE.Group();
  g.position.set(ox, oy, oz);
  vox(0.52, 1.9, 0.52, 0x1e1b4b, 0, 0.95, 0, 0, 0, g);
  vox(0.32, 0.32, 0.32, 0xe879f9, 0, 2.18, 0, 0xd946ef, 1.35, g);
  scene.add(g);
  runeObelisks.push(g);
}

// 45 度天空中飄浮的立體方塊白雲
const clouds = [];
[
  [-16, 11.5, -14], [14, 12.2, -16], [0, 13.0, -19], [-20, 10.5, 4], [20, 11.2, 6],
].forEach(([cx, cy, cz], idx) => {
  const cg = new THREE.Group();
  vox(3.2, 0.75, 1.8, 0xffffff, 0, 0, 0, 0, 0, cg);
  vox(2.0, 0.65, 1.4, 0xf8fafc, 0.4, 0.55, 0, 0, 0, cg);
  vox(1.4, 0.5, 1.1, 0xf1f5f9, -0.9, 0.38, 0.2, 0, 0, cg);
  cg.position.set(cx, cy, cz);
  scene.add(cg);
  clouds.push({ g: cg, baseX: cx, speed: 0.35 + idx * 0.08 });
});

// === 8. 隨地形起伏的細緻石板冒險道路 ===
function buildTerrainRoad(p1, p2, steps = 11, stoneColor = 0xe7dcc6) {
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const x = THREE.MathUtils.lerp(p1.x, p2.x, f) + Math.sin(f * Math.PI) * 0.35;
    const z = THREE.MathUtils.lerp(p1.z, p2.z, f) + Math.sin(f * Math.PI) * 0.22;
    const y = getWorldMapHeight(x, z);
    const tile = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.14, 7),
      new THREE.MeshStandardMaterial({ color: stoneColor, roughness: 0.85 })
    );
    tile.position.set(x, y + 0.08, z);
    tile.rotation.y = i * 0.6;
    scene.add(tile);
  }
}

buildTerrainRoad(MAP_NODES[0].pos, MAP_NODES[1].pos, 11);
buildTerrainRoad(MAP_NODES[1].pos, MAP_NODES[2].pos, 10);
buildTerrainRoad(MAP_NODES[2].pos, MAP_NODES[3].pos, 10);
buildTerrainRoad(MAP_NODES[3].pos, MAP_NODES[4].pos, 10);
buildTerrainRoad(MAP_NODES[4].pos, MAP_NODES[5].pos, 11);
buildTerrainRoad(MAP_NODES[5].pos, MAP_NODES[0].pos, 12);
buildTerrainRoad(MAP_NODES[4].pos, new THREE.Vector3(0.4, 0, -4.6), 7, 0xc084fc);

// === 9. 關卡光圈（已過關自動變「金色黃光圈」可回去複習！）＋互動標籤 ===
const clickableMeshes = [];
const labelEls = [];
const ringMarkers = [];

MAP_NODES.forEach((node, idx) => {
  const isCenter = Boolean(node.isBoss);
  const isCleared = !node.isVillage && !isCenter && clearedChapters.has(node.chapterIdx);
  const r = isCenter ? 4.5 : 1.75;
  const ringColor = isCleared ? 0xfacc15 : node.color;

  const ringGroup = new THREE.Group();
  ringGroup.position.set(node.pos.x, node.pos.y + 0.18, node.pos.z);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.72, r, 36),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: isCleared ? 0.96 : 0.88 })
  );
  ring.rotation.x = -Math.PI / 2;
  ringGroup.add(ring);

  // 已過關關卡額外疊加柔和金色發光內圈，學生一眼認出可以回去複習！
  if (isCleared) {
    const aura = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.72, 32),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.34, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = -0.02;
    ringGroup.add(aura);
  }

  scene.add(ringGroup);
  ringMarkers.push({ group: ringGroup, isCleared });

  const hitDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.6, r + 0.6, 0.8, 20),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitDisc.position.set(node.pos.x, node.pos.y + 0.3, node.pos.z);
  hitDisc.userData.nodeIdx = idx;
  scene.add(hitDisc);
  clickableMeshes.push(hitDisc);

  const tag = document.createElement('div');
  tag.className = `map-tag ${node.isBoss ? 'boss' : ''} ${isCleared ? 'cleared' : ''}`;
  tag.textContent = isCleared ? `⭐ ${node.short}（可複習）` : node.short;
  $('node-labels').appendChild(tag);
  labelEls.push({ el: tag, pos: new THREE.Vector3(node.pos.x, node.pos.y + (isCenter ? 3.2 : 2.2), node.pos.z) });
});

// 中央暗黑水池上方盤旋的暗黑龍
let centerDarkDragon = null;
const centerDragonGroup = new THREE.Group();
centerDragonGroup.position.set(0, 2.5, -0.4);
scene.add(centerDragonGroup);
loadDragonModel('dark').then((d) => {
  centerDarkDragon = d;
  d.root.scale.setScalar(0.84);
  d.setMode('fly');
  centerDragonGroup.add(d.root);
});

// === 10. 玩家小勇者模型（依進化數值呈現，貼合大陸地形起伏） ===
const heroRoot = new THREE.Group();
heroRoot.position.set(1.8, getWorldMapHeight(1.8, 9.6), 9.6);
scene.add(heroRoot);

let heroObj = null;
let heroEvoIndex = 0;
let selectedIdx = 0;
let heroTarget = heroRoot.position.clone();

async function buildHeroModel(evoIndex) {
  while (heroRoot.children.length > 0) heroRoot.remove(heroRoot.children[0]);
  const evo = PLAYER_EVOLUTIONS[Math.min(evoIndex, PLAYER_EVOLUTIONS.length - 1)];
  let obj = null;
  if (evo.modelType === 'slime_blue') {
    obj = createExpressiveSlime('blue');
    obj.root.scale.setScalar(1.25);
  } else if (evo.modelType === 'slime_red') {
    obj = createExpressiveSlime('red');
    obj.root.scale.setScalar(1.3);
  } else if (evo.modelType === 'wyvern') {
    obj = createExpressiveWyvern();
    obj.root.scale.setScalar(0.9);
  } else if (evo.modelType.endsWith('_dragon')) {
    const key = evo.modelType.replace('_dragon', '');
    obj = await loadDragonModel(key);
    obj.root.scale.setScalar(0.72);
  }
  heroObj = obj;
  if (obj) heroRoot.add(obj.root);
  $('m-player').textContent = `⭐ ${profile.alias}（${profile.grade}年級 ${profile.className}班）｜ ${evo.name}`;
}

function selectNode(idx) {
  selectedIdx = idx;
  const node = MAP_NODES[idx];
  const isCleared = !node.isVillage && !node.isBoss && clearedChapters.has(node.chapterIdx);
  sfx.hop();
  const ox = node.isBoss ? 0 : 1.75;
  const oz = node.isBoss ? 4.8 : 0.45;
  const tx = node.pos.x + ox;
  const tz = node.pos.z + oz;
  heroTarget.set(tx, getWorldMapHeight(tx, tz), tz);

  // 45 度視角隨選取關卡微微跟隨平移（手機直式自動拉遠避免裁切）
  const pMode = isPortraitMap();
  camGoalPos.set(
    THREE.MathUtils.clamp(node.pos.x * 0.28, -4.5, 4.5),
    pMode ? 23.5 : 16.2,
    (pMode ? 34.0 : 24.0) + THREE.MathUtils.clamp(node.pos.z * 0.25, -2.5, 3.0)
  );
  camGoalLook.set(node.pos.x * 0.22, 0.3, node.pos.z * 0.22 + (pMode ? 1.8 : 0.6));

  $('sel-title').textContent = isCleared ? `⭐ ${node.label}（已過關・可隨時複習）` : node.label;
  $('sel-desc').textContent = node.desc;
  if (node.isVillage) {
    $('btn-enter-stage').textContent = '🏡 進入和平村莊';
  } else if (isCleared) {
    $('btn-enter-stage').textContent = `📖 回到【${node.short}】複習！`;
  } else {
    $('btn-enter-stage').textContent = `⚔️ 出發挑戰【${node.short}】！`;
  }

  document.querySelectorAll('.stage-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
  labelEls.forEach((l, i) => l.el.classList.toggle('active', i === idx));
}

const strip = $('stage-strip');
MAP_NODES.forEach((n, idx) => {
  const isCleared = !n.isVillage && !n.isBoss && clearedChapters.has(n.chapterIdx);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `stage-btn ${n.isBoss ? 'boss' : ''} ${isCleared ? 'cleared' : ''}`;
  b.textContent = isCleared ? `⭐ ${n.short}` : n.short;
  b.addEventListener('click', () => selectNode(idx));
  strip.appendChild(b);
});

$('btn-enter-stage').addEventListener('click', () => {
  const node = MAP_NODES[selectedIdx];
  if (node.isVillage) window.location.href = '../village/index.html';
  else window.location.href = `../battle/index.html?chapter=${node.chapterIdx}${isFreshStart ? '&new=1' : ''}`;
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
canvas.addEventListener('click', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0 && hits[0].object.userData.nodeIdx !== undefined) {
    selectNode(hits[0].object.userData.nodeIdx);
  }
});

// === 11. 主渲染迴圈 ===
const clock = new THREE.Clock();
let t = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;

  // 平滑 45 度攝影機跟隨
  camera.position.lerp(camGoalPos, Math.min(1, dt * 3.0));
  camCurLook.lerp(camGoalLook, Math.min(1, dt * 3.0));
  camera.lookAt(camCurLook);

  // 海洋微微波動與白雲飄移
  oceanMesh.position.y = -0.68 + Math.sin(t * 1.4) * 0.05;
  pondSwirl.rotation.z = t * 0.65;
  clouds.forEach((c) => {
    c.g.position.x = c.baseX + Math.sin(t * 0.18 * c.speed) * 2.4;
  });
  runeObelisks.forEach((ob, i) => {
    ob.children[1].position.y = 2.18 + Math.sin(t * 2.8 + i) * 0.16;
    ob.children[1].rotation.y = t * 1.5;
  });

  if (centerDarkDragon) {
    centerDragonGroup.position.y = 2.6 + Math.sin(t * 2.5) * 0.25;
    centerDragonGroup.rotation.y = t * 0.45;
    centerDarkDragon.animate(t);
  }

  ringMarkers.forEach((rm, i) => {
    const pulse = rm.isCleared ? 1 + Math.sin(t * 4.2 + i) * 0.08 : 1 + Math.sin(t * 3.0 + i) * 0.05;
    rm.group.scale.set(pulse, 1, pulse);
  });

  const dx = heroTarget.x - heroRoot.position.x;
  const dz = heroTarget.z - heroRoot.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.12) {
    const step = Math.min(dist, dt * 9.5);
    heroRoot.position.x += (dx / dist) * step;
    heroRoot.position.z += (dz / dist) * step;
    heroRoot.position.y = getWorldMapHeight(heroRoot.position.x, heroRoot.position.z);
    heroRoot.rotation.y = Math.atan2(dx, dz);
    if (heroObj?.animate) heroObj.animate(t, dt, { hopSpeed: 12, hopHeight: 0.55 });
  } else {
    heroRoot.position.y = getWorldMapHeight(heroRoot.position.x, heroRoot.position.z);
    if (heroObj?.animate) heroObj.animate(t, dt, { hopSpeed: 3.4, hopHeight: 0.22 });
  }

  labelEls.forEach(({ el, pos }) => {
    const v = pos.clone().project(camera);
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
  });

  lighting.update(t, new THREE.Vector3(0, 2, 0), dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;
  camera.fov = aspect < 0.85 ? 55 : 42;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  selectNode(selectedIdx);
});

async function init() {
  // 若從首頁按「START 開始冒險（?new=1）」，嚴格保持初始「藍色史萊姆」與「第一關」，不自動偷抓舊存檔！
  if (!isFreshStart) {
    try {
      const latest = JSON.parse(localStorage.getItem('monster_latest_progress') || 'null');
      if (latest?.evoIndex !== undefined) heroEvoIndex = Math.max(heroEvoIndex, latest.evoIndex);
      if (latest?.nextChapterIndex !== undefined) {
        const targetNodeIdx = MAP_NODES.findIndex((n) => n.chapterIdx === latest.nextChapterIndex);
        if (targetNodeIdx >= 0) selectedIdx = targetNodeIdx;
      }
    } catch {}
  } else {
    heroEvoIndex = 0;
    selectedIdx = 0;
  }

  // 若存檔中帶有更多已過關關卡，立即同步更新該關光圈為黃色＋可複習標籤
  MAP_NODES.forEach((node, idx) => {
    const isCleared = !node.isVillage && !node.isBoss && clearedChapters.has(node.chapterIdx);
    if (isCleared && ringMarkers[idx] && !ringMarkers[idx].isCleared) {
      ringMarkers[idx].isCleared = true;
      const ringMesh = ringMarkers[idx].group.children[0];
      if (ringMesh?.material) ringMesh.material.color.setHex(0xfacc15);
      if (labelEls[idx]?.el) {
        labelEls[idx].el.classList.add('cleared');
        labelEls[idx].el.textContent = `⭐ ${node.short}（可複習）`;
      }
      const btn = document.querySelectorAll('.stage-btn')[idx];
      if (btn) {
        btn.classList.add('cleared');
        btn.textContent = `⭐ ${node.short}`;
      }
    }
  });

  await buildHeroModel(heroEvoIndex);
  selectNode(selectedIdx);
  // 大地圖播放專屬主音樂 Across_the_Uncharted_Plains.mp3
  sfx.startBGM('world_map');
  animate();
}

init();
