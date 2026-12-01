// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 最終結局電影感動畫（65 秒完整分鏡）(ending_anim/main.js) ===
// 0-15s:  拉遠鏡頭：暗黑龍倒地，我方勇者從進化巨龍閃光變回藍色史萊姆
// 15-30s: 藍色史萊姆背影哀傷凝視暗黑龍 → 動手挖土飛濺泥塊覆蓋暗黑龍 → 升起 3D 墓碑
// 30-40s: 勇者藍史萊姆「驚訝表情」臉部特寫（好像聽到什麼）→ 拉遠鏡頭到四周，各地藍史萊姆跳回來
// 40-55s: 全部史萊姆擁抱著勇者史萊姆 → 各個角色分別走出來特寫說出自己的話
// 55-65s: 回到原初水池畔（全數位於石頭圈外草地，絕不穿模沉入石頭），自然平靜地跳跳生活 → 致謝畫面
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { createExpressiveSlime, loadDragonModel } from '../shared/voxel-models.js';
import { createRollingTerrain, createDenseVoxelForest, getTerrainHeight } from '../shared/world-builder.js';
import { sfx } from '../shared/audio-sfx.js';

const canvas = document.getElementById('ending-canvas');
const captionEl = document.getElementById('end-caption');
const creditsEl = document.getElementById('credits-overlay');
const btnSkip = document.getElementById('btn-skip-end');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 240);
const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');

// === 1. 原初水池畔場景（中心 (0, 0, -1.5)，石頭圈半徑 5.6~6.1） ===
const POND_CENTER = new THREE.Vector3(0, 0, -1.5);
const ENDING_TERRAIN_OPTS = { centerX: 0, centerZ: -14, size: 220, segments: 68, flatRadius: 17.5, amplitude: 4.2 };

function groundY(x, z) {
  return getTerrainHeight(x, z, ENDING_TERRAIN_OPTS);
}

function buildOriginalPondScene() {
  // 中央平坦山谷（涵蓋水池、重逢草地與遠方埋葬點），四周 360° 環繞高高低低起伏山丘與滿佈濃密森林！
  scene.add(createRollingTerrain(ENDING_TERRAIN_OPTS));
  scene.fog = new THREE.Fog(0xd8f2ff, 28, 86);

  const pondBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.2, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  pondBase.position.set(POND_CENTER.x, 0.01, POND_CENTER.z);
  scene.add(pondBase);

  const waterSurface = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 0.06, 32),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.80,
    })
  );
  waterSurface.position.set(POND_CENTER.x, 0.09, POND_CENTER.z);
  waterSurface.receiveShadow = true;
  scene.add(waterSurface);

  // 20 顆池畔石頭（半徑 5.6~6.0）
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 5.6 + (i % 3) * 0.22;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.88 + (i % 2) * 0.3, 0.42 + (i % 3) * 0.1, 0.78), stoneMat);
    st.position.set(POND_CENTER.x + Math.cos(a) * r, 0.18, POND_CENTER.z + Math.sin(a) * r);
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

  // 滿佈畫面、高高低低的 135 棵精細微體素橡樹與松柏森林
  scene.add(createDenseVoxelForest({
    count: 135,
    minRadius: 11.2,
    maxRadius: 68,
    centerX: 0,
    centerZ: -8,
    seed: 2026,
    terrainOpts: ENDING_TERRAIN_OPTS,
    avoidPoints: [
      { x: 0, z: -1.5, r: 10.5 },  // 避開水池與史萊姆草地
      { x: 0, z: -16.5, r: 8.0 },  // 避開擁抱重逢空地
      { x: 0, z: -28.0, r: 11.5 }, // 避開暗黑龍埋葬草丘與拉遠鏡頭
      { x: 0, z: 14.5, r: 7.5 },   // 避開水池主鏡頭視線
    ],
  }));

  return { waterSurface };
}

const pond = buildOriginalPondScene();

// === 2. 遠方山丘埋葬點（遠離水池 z = -28）＋倒地暗黑龍＋變身前勇者巨龍＋墓碑 ===
const BURIAL_POS = new THREE.Vector3(0, 0, -28);

let darkDragon = null;
const darkGroup = new THREE.Group();
// 不再旋轉 Z 軸導致半身陷進地底，直接使用暗黑龍內建的地面貼合 sleep 倒臥姿態！
darkGroup.position.set(BURIAL_POS.x + 1.2, 0.05, BURIAL_POS.z);
darkGroup.rotation.y = -0.35;
scene.add(darkGroup);

loadDragonModel('dark').then((d) => {
  darkDragon = d;
  d.root.scale.setScalar(1.25);
  d.setMode('sleep');
  d.setShimmer(false); // 倒地後關閉紫紅閃光，呈現自然安息狀態
  darkGroup.add(d.root);
});

// 我方變身前的進化巨龍形態（第 1 幕先以巨龍現身，再閃光變回藍色史萊姆！）
let heroDragon = null;
const heroDragonGroup = new THREE.Group();
heroDragonGroup.position.set(BURIAL_POS.x - 3.0, 0, BURIAL_POS.z + 2.2);
heroDragonGroup.rotation.y = 0.9;
scene.add(heroDragonGroup);

loadDragonModel('fire').then((d) => {
  heroDragon = d;
  d.root.scale.setScalar(0.95);
  d.setMode('idle');
  heroDragonGroup.add(d.root);
});

// 我方藍色勇者史萊姆（變身後現身）
const heroSlime = createExpressiveSlime('blue');
heroSlime.root.position.set(BURIAL_POS.x - 2.6, 0, BURIAL_POS.z + 2.6);
heroSlime.root.scale.setScalar(1.12);
heroSlime.root.visible = false;
scene.add(heroSlime.root);

// 變身璀璨金光球（必須設定 depthWrite: false 與預設隱藏，避免遮擋半透明果凍外殼！）
const glowOrb = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false })
);
glowOrb.position.set(BURIAL_POS.x - 2.6, 1.4, BURIAL_POS.z + 2.4);
glowOrb.visible = false;
scene.add(glowOrb);

// 土丘＋3D 墓碑＋花朵
const graveGroup = new THREE.Group();
graveGroup.position.set(BURIAL_POS.x + 1.2, 0, BURIAL_POS.z);

const mound = new THREE.Mesh(
  new THREE.SphereGeometry(2.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.92 })
);
mound.scale.set(1.3, 0.58, 1.0);
mound.receiveShadow = true;
graveGroup.add(mound);

const tombGroup = new THREE.Group();
tombGroup.visible = false;
const tombMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
const tombDarkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
const tombBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.88), tombDarkMat);
tombBase.position.set(0, 1.0, -0.35); tombBase.castShadow = true; tombGroup.add(tombBase);
const tombSlab = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.9, 0.44), tombMat);
tombSlab.position.set(0, 2.05, -0.35); tombSlab.castShadow = true; tombGroup.add(tombSlab);
const tombArch = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.44), tombMat);
tombArch.position.set(0, 3.1, -0.35); tombArch.castShadow = true; tombGroup.add(tombArch);
const emblemV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.08), tombDarkMat);
emblemV.position.set(0, 2.18, -0.11);
const emblemH = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.08), tombDarkMat);
emblemH.position.set(0, 2.32, -0.11);
tombGroup.add(emblemV, emblemH);
[[-0.8, 1.0, 0.6], [0.7, 0.96, 0.5], [0, 1.1, 0.85]].forEach(([x, y, z], i) => {
  const fl = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: i === 1 ? 0xfacc15 : 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 0.25 })
  );
  fl.position.set(x, y, z);
  tombGroup.add(fl);
});
graveGroup.add(tombGroup);
graveGroup.scale.setScalar(0.01);
graveGroup.visible = false;
scene.add(graveGroup);

// 挖土泥塊飛濺粒子池
const dirtParticles = [];
const dirtGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
const dirtMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
let dirtCooldown = 0;

function spawnDirtClod(origin) {
  const m = new THREE.Mesh(dirtGeo, dirtMat);
  m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.2, (Math.random() - 0.5) * 0.5));
  const vel = new THREE.Vector3(2.4 + Math.random() * 1.4, 2.8 + Math.random() * 1.8, -1.6 + (Math.random() - 0.5) * 1.2);
  scene.add(m);
  dirtParticles.push({ m, vel, life: 0.85 });
}

// === 3. 各地歸來的善良藍色史萊姆群（站位自然不均勻，且嚴格在石頭圈外 r >= 7.5 絕不沉入石頭！） ===
// 水池中心 (0, -1.5)，石頭半徑 5.6~6.0，故所有水池生活站位半徑設在 7.5 ~ 9.2！
function pondOutside(deg, radius) {
  const rad = (deg * Math.PI) / 180;
  return new THREE.Vector3(POND_CENTER.x + Math.cos(rad) * radius, 0, POND_CENTER.z + Math.sin(rad) * radius);
}

const HUG_CENTER = new THREE.Vector3(0, 0, -16.5); // 擁抱勇者的草原空地

const friends = [
  // 0: 小藍（感動含淚，第一位走出來說話）
  {
    name: '小藍',
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(-24, 0, -10),
    hugPos: new THREE.Vector3(HUG_CENTER.x - 1.3, 0, HUG_CENTER.z + 0.6),
    speakPos: new THREE.Vector3(HUG_CENTER.x - 0.8, 0, HUG_CENTER.z + 2.8),
    pondPos: pondOutside(72, 7.6), // 南東草地（遠離石頭）
    speakExpr: 'tears',
    speech: '小藍（含淚）：「嗚嗚…我真的好想家，還以為再也見不到大家了！」',
    hopSpeed: 4.4, hopHeight: 0.50, spinLife: false, phase: 0.0, scale: 1.06,
  },
  // 1: 跳跳（喜悅高跳，第二位走出來說話）
  {
    name: '跳跳',
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(25, 0, -14),
    hugPos: new THREE.Vector3(HUG_CENTER.x + 1.3, 0, HUG_CENTER.z + 0.4),
    speakPos: new THREE.Vector3(HUG_CENTER.x + 0.9, 0, HUG_CENTER.z + 2.9),
    pondPos: pondOutside(18, 8.2), // 東側草地
    speakExpr: 'smile',
    speech: '跳跳（喜悅）：「你真的打敗暗黑龍了！你就是我們最厲害的小勇者！」',
    hopSpeed: 6.0, hopHeight: 0.72, spinLife: true, phase: 0.8, scale: 1.0,
  },
  // 2: 害羞果凍（害羞開心，第三位走出來說話）
  {
    name: '果凍',
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(-18, 0, 8),
    hugPos: new THREE.Vector3(HUG_CENTER.x - 0.5, 0, HUG_CENTER.z - 1.2),
    speakPos: new THREE.Vector3(HUG_CENTER.x - 0.1, 0, HUG_CENTER.z + 2.7),
    pondPos: pondOutside(152, 7.9), // 西南草地
    speakExpr: 'shy',
    speech: '果凍（害羞開心）：「謝謝你勇敢開口說英文救了大家…我們一起回水池玩吧！」',
    hopSpeed: 3.3, hopHeight: 0.34, spinLife: false, phase: 1.6, scale: 0.94,
  },
  // 3~6: 其他非均勻分布的自然夥伴群
  {
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(20, 0, 6),
    hugPos: new THREE.Vector3(HUG_CENTER.x + 0.9, 0, HUG_CENTER.z - 1.1),
    pondPos: pondOutside(42, 8.8), // 與跳跳靠在一起聊天
    hopSpeed: 4.8, hopHeight: 0.45, spinLife: false, phase: 2.3, scale: 0.98,
  },
  {
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(-22, 0, -28),
    hugPos: new THREE.Vector3(HUG_CENTER.x - 1.6, 0, HUG_CENTER.z - 0.5),
    pondPos: pondOutside(134, 8.6), // 與果凍靠在一起
    hopSpeed: 3.6, hopHeight: 0.38, spinLife: false, phase: 3.0, scale: 1.02,
  },
  {
    obj: createExpressiveSlime('blue'),
    start: new THREE.Vector3(19, 0, -27),
    hugPos: new THREE.Vector3(HUG_CENTER.x + 1.6, 0, HUG_CENTER.z - 0.3),
    pondPos: pondOutside(92, 8.0), // 南邊開闊草地
    hopSpeed: 5.2, hopHeight: 0.56, spinLife: false, phase: 1.2, scale: 0.92,
  },
];

friends.forEach((f) => {
  f.obj.root.position.copy(f.start);
  f.obj.root.scale.setScalar(f.scale);
  f.obj.setExpression('smile');
  f.obj.root.visible = false;
  scene.add(f.obj.root);
});

// === 4. 65 秒精準分鏡時間軸 ===
const TOTAL_DURATION = 65.0;
let endTime = 0;
let done = false;
const camPosGoal = new THREE.Vector3();
const camLookGoal = new THREE.Vector3();

function showCredits() {
  done = true;
  creditsEl.classList.remove('hidden');
  btnSkip.classList.add('hidden');
  sfx.startBGM('ending');
}

btnSkip.addEventListener('click', showCredits);
setTimeout(() => sfx.startBGM('ending'), 400);

const clock = new THREE.Clock();
let t = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  if (!done) endTime += dt;

  pond.waterSurface.position.y = 0.09 + Math.sin(t * 2.2) * 0.015;
  if (darkDragon) darkDragon.animate(t);
  if (heroDragon && heroDragonGroup.visible) heroDragon.animate(t);

  // 更新挖土飛濺泥塊
  for (let i = dirtParticles.length - 1; i >= 0; i--) {
    const dp = dirtParticles[i];
    dp.life -= dt;
    dp.vel.y -= 10 * dt;
    dp.m.position.addScaledVector(dp.vel, dt);
    dp.m.rotation.x += dt * 7;
    dp.m.scale.setScalar(Math.max(0.01, dp.life));
    if (dp.life <= 0) {
      scene.remove(dp.m);
      dirtParticles.splice(i, 1);
    }
  }

  if (endTime < 15.0) {
    // 【第 1 幕 0~15s】拉遠鏡頭：暗黑龍倒地、我方勇者從巨龍閃光變回藍色史萊姆
    const p = endTime / 15.0;
    if (p < 0.35) {
      captionEl.textContent = '最終決戰結束了…巨大的暗黑龍緩緩倒在遠方的草丘上。';
      heroDragonGroup.visible = true;
      heroSlime.root.visible = false;
      glowOrb.visible = false;
      glowOrb.material.opacity = 0;
    } else if (p < 0.72) {
      const tp = (p - 0.35) / 0.37;
      captionEl.textContent = '我方勇者身上綻放溫暖的金色光芒，慢慢從巨龍變回最初的藍色史萊姆…';
      glowOrb.visible = true;
      glowOrb.material.opacity = Math.sin(tp * Math.PI) * 0.92;
      glowOrb.scale.setScalar(0.8 + Math.sin(tp * Math.PI) * 1.5);
      heroDragonGroup.visible = tp < 0.5;
      heroSlime.root.visible = tp >= 0.5;
      heroSlime.setExpression('normal');
    } else {
      captionEl.textContent = '金光散去，小小的藍色史萊姆靜靜站在倒地的暗黑龍面前…';
      heroDragonGroup.visible = false;
      heroSlime.root.visible = true;
      glowOrb.visible = false;
      glowOrb.material.opacity = 0;
      heroSlime.setExpression('normal');
    }
    if (heroSlime.root.visible) heroSlime.animate(t, dt, { hopSpeed: 2.4, hopHeight: 0.16 });

    // 拉遠全景運鏡（寬闊遠拍倒地暗黑龍與勇者變身）
    camera.position.set(
      BURIAL_POS.x - 10.5 + p * 3.0,
      5.8 - p * 0.8,
      BURIAL_POS.z + 13.5
    );
    camera.lookAt(BURIAL_POS.x - 0.5, 1.3, BURIAL_POS.z + 0.5);

  } else if (endTime < 30.0) {
    // 【第 2 幕 15~30s】藍色史萊姆背影哀傷凝視暗黑龍 → 動手挖土覆蓋 → 出現墓碑
    const seg = endTime - 15.0; // 0..15s
    heroDragonGroup.visible = false;
    heroSlime.root.visible = true;
    glowOrb.visible = false;
    glowOrb.material.opacity = 0;

    // 史萊姆面向倒地的暗黑龍（露出背影給鏡頭）
    const dx = (BURIAL_POS.x + 1.2) - heroSlime.root.position.x;
    const dz = BURIAL_POS.z - heroSlime.root.position.z;
    heroSlime.root.rotation.y = Math.atan2(dx, dz);

    if (seg < 5.0) {
      // 15~20s：背影哀傷凝視
      captionEl.textContent = '藍色史萊姆靜靜地站在後方，哀傷地望著倒地的暗黑龍…';
      heroSlime.setExpression('shy');
      heroSlime.animate(t, dt, { hopSpeed: 1.8, hopHeight: 0.08 });
      // 背影過肩鏡頭
      camPosGoal.set(heroSlime.root.position.x - 2.2, 2.0, heroSlime.root.position.z + 3.2);
      camLookGoal.set(BURIAL_POS.x + 0.8, 0.9, BURIAL_POS.z);
    } else if (seg < 12.0) {
      // 20~27s：動手挖土把暗黑龍覆蓋起來！
      const dp = (seg - 5.0) / 7.0;
      captionEl.textContent = '小史萊姆忍住難過，一點一點動手挖土，溫柔地把暗黑龍覆蓋起來…';
      heroSlime.setExpression('pain');
      heroSlime.animate(t, dt, { hopSpeed: 9.5, hopHeight: 0.32 });

      // 持續噴出泥土方塊飛向暗黑龍！
      dirtCooldown -= dt;
      if (dirtCooldown <= 0) {
        spawnDirtClod(heroSlime.root.position);
        dirtCooldown = 0.14;
      }

      graveGroup.visible = true;
      graveGroup.scale.setScalar(THREE.MathUtils.lerp(0.08, 1.0, dp));
      darkGroup.position.y = THREE.MathUtils.lerp(0.35, -2.5, dp);

      camPosGoal.set(BURIAL_POS.x - 4.5, 3.0, BURIAL_POS.z + 6.5);
      camLookGoal.set(BURIAL_POS.x + 0.5, 1.1, BURIAL_POS.z + 0.4);
    } else {
      // 27~30s：出現墓碑！
      const tp = (seg - 12.0) / 3.0;
      captionEl.textContent = '土丘上立起了一座莊嚴的墓碑，願這片大地從此不再有戰爭…';
      darkGroup.visible = false;
      tombGroup.visible = true;
      tombGroup.position.y = THREE.MathUtils.lerp(-2.2, 0, Math.min(1, tp * 1.4));
      heroSlime.setExpression('normal');
      heroSlime.animate(t, dt, { hopSpeed: 2.0, hopHeight: 0.12 });

      camPosGoal.set(BURIAL_POS.x - 3.0, 2.8, BURIAL_POS.z + 6.8);
      camLookGoal.set(BURIAL_POS.x + 1.0, 1.6, BURIAL_POS.z);
    }
    camera.position.lerp(camPosGoal, Math.min(1, dt * 3.0));
    camera.lookAt(camLookGoal);

  } else if (endTime < 40.0) {
    // 【第 3 幕 30~40s】勇者藍史萊姆驚訝臉部特寫（好像聽到什麼）→ 拉遠到四周，各地藍史萊姆跳回來！
    const seg = endTime - 30.0; // 0..10s
    darkGroup.visible = false;
    tombGroup.visible = true;
    tombGroup.position.y = 0;

    if (seg < 4.5) {
      // 30~34.5s：臉部特寫驚訝表情！
      captionEl.textContent = '「咦…？那是什麼聲音？」藍色勇者史萊姆突然驚訝地轉過頭！';
      heroSlime.root.rotation.y = THREE.MathUtils.lerp(heroSlime.root.rotation.y, 0.0, dt * 5.0);
      heroSlime.setExpression('surprised');
      heroSlime.animate(t, dt, { hopSpeed: 3.5, hopHeight: 0.22 });

      const hp = heroSlime.root.position;
      camPosGoal.set(hp.x + 0.2, 1.15, hp.z + 2.45);
      camLookGoal.set(hp.x, 0.78, hp.z);
      camera.position.lerp(camPosGoal, Math.min(1, dt * 5.5));
      camera.lookAt(camLookGoal);
    } else {
      // 34.5~40s：拉遠鏡頭環拍四周，各地的藍色史萊姆跳跳回來了！
      const rp = (seg - 4.5) / 5.5;
      captionEl.textContent = '快看四周！各地失散的藍色史萊姆們聽到消息，全都高興地跳回來了！';
      heroSlime.root.position.lerp(HUG_CENTER, dt * 1.4);
      heroSlime.root.rotation.y = 0;
      heroSlime.setExpression('smile');
      heroSlime.animate(t, dt, { hopSpeed: 5.5, hopHeight: 0.45 });

      friends.forEach((f) => {
        f.obj.root.visible = true;
        f.obj.root.position.lerpVectors(f.start, f.hugPos, Math.min(1, rp * 0.95));
        const dx = f.hugPos.x - f.start.x;
        const dz = f.hugPos.z - f.start.z;
        f.obj.root.rotation.y = Math.atan2(dx, dz);
        f.obj.setExpression('smile');
        f.obj.animate(t, dt, { phaseOffset: f.phase, hopSpeed: 7.5, hopHeight: 0.6 });
      });

      camPosGoal.set(Math.sin(rp * 0.9) * 18, 12.5, HUG_CENTER.z + 18);
      camLookGoal.set(HUG_CENTER.x, 0.8, HUG_CENTER.z);
      camera.position.lerp(camPosGoal, Math.min(1, dt * 2.5));
      camera.lookAt(camLookGoal);
    }

  } else if (endTime < 55.0) {
    // 【第 4 幕 40~55s】全部史萊姆擁抱著勇者史萊姆 → 各個角色分別出來特寫說出自己的話！
    const seg = endTime - 40.0; // 0..15s
    heroSlime.root.position.lerp(HUG_CENTER, dt * 4);
    heroSlime.root.rotation.y = 0;
    heroSlime.setExpression('tears');
    heroSlime.animate(t, dt, { hopSpeed: 4.5, hopHeight: 0.38 });

    if (seg < 4.0) {
      // 40~44s：大家緊緊擁抱勇者史萊姆
      captionEl.textContent = '大家激動地衝上前，緊緊擁抱著最勇敢的小藍史萊姆！';
      friends.forEach((f) => {
        f.obj.root.visible = true;
        f.obj.root.position.lerp(f.hugPos, dt * 4.0);
        const dx = HUG_CENTER.x - f.obj.root.position.x;
        const dz = HUG_CENTER.z - f.obj.root.position.z;
        f.obj.root.rotation.y = Math.atan2(dx, dz);
        f.obj.setExpression('smile');
        f.obj.animate(t, dt, { phaseOffset: f.phase, hopSpeed: 6.2, hopHeight: 0.45 });
      });
      camPosGoal.set(HUG_CENTER.x + Math.sin(seg * 0.6) * 2.4, 3.0, HUG_CENTER.z + 6.5);
      camLookGoal.set(HUG_CENTER.x, 0.8, HUG_CENTER.z);
    } else {
      // 44~55s：三位夥伴依序走出來，特寫說出自己的感受！
      const spIdx = seg < 7.7 ? 0 : seg < 11.4 ? 1 : 2;
      const speaker = friends[spIdx];
      captionEl.textContent = speaker.speech;

      friends.forEach((f, idx) => {
        const dest = idx === spIdx ? f.speakPos : f.hugPos;
        f.obj.root.position.lerp(dest, dt * 3.8);
        f.obj.root.rotation.y = idx === spIdx ? 0 : Math.atan2(HUG_CENTER.x - f.obj.root.position.x, HUG_CENTER.z - f.obj.root.position.z);
        f.obj.setExpression(idx === spIdx ? f.speakExpr : 'smile');
        f.obj.animate(t, dt, { phaseOffset: f.phase, hopSpeed: f.hopSpeed, hopHeight: f.hopHeight * 0.75 });
      });

      const spPos = speaker.obj.root.position;
      camPosGoal.set(spPos.x + 0.25, 1.25, spPos.z + 2.55);
      camLookGoal.set(spPos.x, 0.72, spPos.z);
    }
    camera.position.lerp(camPosGoal, Math.min(1, dt * 4.2));
    camera.lookAt(camLookGoal);

  } else if (endTime < TOTAL_DURATION) {
    // 【第 5 幕 55~65s】回到原初水池畔（嚴格位於石頭圈外草地 r >= 7.6），自然平靜地跳跳生活！
    const heroPondPos = pondOutside(108, 7.8); // 石頭圈外南西草地，絕不碰石頭
    heroSlime.root.position.lerp(heroPondPos, dt * 1.8);
    heroSlime.root.rotation.y = Math.sin(t * 1.1) * 0.35;
    heroSlime.setExpression('smile');
    heroSlime.animate(t, dt, { hopSpeed: 4.5, hopHeight: 0.48 });

    friends.forEach((f, idx) => {
      f.obj.root.position.lerp(f.pondPos, dt * 1.8);
      if (f.spinLife) f.obj.root.rotation.y += dt * 3.5;
      else f.obj.root.rotation.y = Math.sin(t * 1.3 + idx) * 0.5;
      const cycle = Math.floor((t + idx * 1.6) / 3.4) % 3;
      f.obj.setExpression(idx === 2 ? 'shy' : cycle === 0 ? 'smile' : 'normal');
      f.obj.animate(t, dt, { phaseOffset: f.phase, hopSpeed: f.hopSpeed, hopHeight: f.hopHeight });
    });

    captionEl.textContent = '從此以後，史萊姆們圍著心愛的水池開心地跳來跳去，回復了平靜幸福的生活 ✨';

    camPosGoal.set(Math.sin(t * 0.28) * 2.2, 4.6, 15.2);
    camLookGoal.set(0, 1.2, -1.2);
    camera.position.lerp(camPosGoal, Math.min(1, dt * 2.2));
    camera.lookAt(camLookGoal);

  } else if (!done) {
    showCredits();
  }

  // 全場強制貼地校正：不論角色在平坦山谷或起伏山丘上奔跑跳躍，皆精準貼齊地面高度，絕不陷進地底！
  heroSlime.root.position.y = groundY(heroSlime.root.position.x, heroSlime.root.position.z);
  friends.forEach((f) => {
    if (f.obj.root.visible) {
      f.obj.root.position.y = groundY(f.obj.root.position.x, f.obj.root.position.z);
    }
  });

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
