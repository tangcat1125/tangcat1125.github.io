// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 遊戲模擬示範畫面 (demo_sim/main.js) ===
// 示範流程：
// 1. 藍色史萊姆遭遇紅色史萊姆（HP 3）→ 出現英文單字對話框
// 2. 第一題模擬答對 → 藍史萊姆攻擊紅史萊姆（紅史萊姆 HP 3 -> 2）
// 3. 第二題故意答錯 → 紅史萊姆生氣反擊！我方戰敗 → 跳轉獨立結束動畫 gameover_anim/index.html?from=demo
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { createExpressiveSlime } from '../shared/voxel-models.js';
import { sfx, speakText } from '../shared/audio-sfx.js';

const canvas = document.getElementById('demo-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const isDemoPortrait = () => window.innerWidth / window.innerHeight < 0.85;
const camera = new THREE.PerspectiveCamera(isDemoPortrait() ? 58 : 50, window.innerWidth / window.innerHeight, 0.1, 220);
function applyDemoCamera() {
  const p = isDemoPortrait();
  camera.fov = p ? 58 : 50;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.position.set(0, p ? 4.3 : 2.7, p ? 14.2 : 7.6);
  camera.lookAt(0, p ? 0.2 : 1.0, 0);
  camera.updateProjectionMatrix();
}
applyDemoCamera();

const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');

// 草地舞台
const grass = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 90),
  new THREE.MeshStandardMaterial({ color: 0x5cc060, roughness: 0.92 })
);
grass.rotation.x = -Math.PI / 2;
grass.receiveShadow = true;
scene.add(grass);

// 左側：我方藍色史萊姆（面向右側紅史萊姆）
const blueSlime = createExpressiveSlime('blue');
blueSlime.root.position.set(-2.3, 0, 0.6);
blueSlime.root.rotation.y = Math.PI * 0.42;
blueSlime.root.scale.setScalar(1.15);
scene.add(blueSlime.root);

// 右側：敵方紅色史萊姆（HP 3，面向左側藍史萊姆）
const redSlime = createExpressiveSlime('red');
redSlime.root.position.set(2.3, 0, 0.2);
redSlime.root.rotation.y = -Math.PI * 0.42;
redSlime.root.scale.setScalar(1.22);
scene.add(redSlime.root);

// 投射物動畫清單
const bolts = [];
function launchBolt(fromVec, toVec, colorHex, onHit) {
  sfx.cast();
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: colorHex, emissiveIntensity: 2.0 })
  );
  mesh.position.copy(fromVec);
  scene.add(mesh);
  bolts.push({ mesh, from: fromVec.clone(), to: toVec.clone(), t: 0, onHit });
}

let allyHp = 3;
let enemyHp = 3;
let step = 1; // 1: 模擬答對, 2: 故意答錯被反擊致死
let busy = false;
let allyKnock = 0;
let enemyKnock = 0;

const allyHpText = document.getElementById('ally-hp-text');
const allyHpFill = document.getElementById('ally-hp-fill');
const enemyHpText = document.getElementById('enemy-hp-text');
const enemyHpFill = document.getElementById('enemy-hp-fill');
const stepGuide = document.getElementById('step-guide');
const wordEl = document.getElementById('demo-word');
const meaningEl = document.getElementById('demo-meaning');
const subEl = document.getElementById('demo-subtitle');
const micBtn = document.getElementById('btn-demo-mic');
const micLabel = document.getElementById('btn-demo-label');

function updateBars() {
  allyHpText.textContent = `HP ${allyHp} / 3`;
  allyHpFill.style.width = `${(allyHp / 3) * 100}%`;
  enemyHpText.textContent = `HP ${enemyHp} / 3`;
  enemyHpFill.style.width = `${(enemyHp / 3) * 100}%`;
}

document.getElementById('btn-hear').addEventListener('click', () => {
  speakText(wordEl.textContent, 'en-US');
});

micBtn.addEventListener('click', () => {
  if (busy) return;
  busy = true;
  micBtn.disabled = true;

  if (step === 1) {
    // 步驟 1：模擬唸對 apple → 攻擊紅史萊姆
    sfx.micOn();
    speakText('apple', 'en-US');
    subEl.className = 'demo-subtitle ok';
    subEl.textContent = '🎤 辨識成功：「apple」！藍色史萊姆發射水魔法攻擊！';
    blueSlime.setExpression('smile');

    setTimeout(() => {
      launchBolt(
        new THREE.Vector3(-1.6, 0.9, 0.5),
        new THREE.Vector3(2.1, 0.9, 0.2),
        0x38bdf8,
        () => {
          sfx.hit();
          enemyHp = 2;
          enemyKnock = 0.55;
          redSlime.setExpression('angry');
          updateBars();
          subEl.textContent = '💥 命中！紅色史萊姆 HP 3 → 2\n（需要唸對 3 次才能打倒喔！）';

          // 進入步驟 2：故意示範答錯被反擊
          setTimeout(() => {
            step = 2;
            wordEl.textContent = 'water';
            meaningEl.textContent = '水 /ˈwɔː.tər/';
            stepGuide.textContent = '步驟 2 / 2：接下來示範「故意答錯」，\n看看敵方反擊扣血的效果！';
            subEl.className = 'demo-subtitle';
            subEl.textContent = '點擊下方按鈕，\n看看唸錯單字時會發生什麼事…';
            micBtn.classList.add('danger');
            micLabel.textContent = '步驟2：模擬故意答錯（看看反擊！）';
            micBtn.disabled = false;
            busy = false;
          }, 1700);
        }
      );
    }, 650);
  } else if (step === 2) {
    // 步驟 2：模擬故意唸錯 → 紅史萊姆生氣反擊致死 → 跳轉獨立結束動畫
    sfx.miss();
    subEl.className = 'demo-subtitle miss';
    subEl.textContent = '❌ 辨識結果：「banana」（與 water 不符）\n紅色史萊姆生氣反擊！';
    redSlime.setExpression('angry');
    blueSlime.setExpression('shy');

    setTimeout(() => {
      launchBolt(
        new THREE.Vector3(1.6, 1.0, 0.2),
        new THREE.Vector3(-2.1, 0.9, 0.6),
        0xef4444,
        () => {
          sfx.hit();
          allyHp = 0;
          allyKnock = 0.7;
          blueSlime.setExpression('ko');
          updateBars();
          subEl.textContent = '💥 藍色史萊姆 HP 歸零！\n即將進入「請再接再厲」結束動畫…';

          setTimeout(() => {
            window.location.href = '../gameover_anim/index.html?from=demo';
          }, 1600);
        }
      );
    }, 800);
  }
});

const clock = new THREE.Clock();
let t = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;

  blueSlime.animate(t, dt, { ko: allyHp <= 0, hopSpeed: 3.8, hopHeight: 0.35 });
  redSlime.animate(t, dt, { phaseOffset: 1.5, hopSpeed: 4.1, hopHeight: 0.4 });

  if (enemyKnock > 0) {
    enemyKnock = Math.max(0, enemyKnock - dt);
    redSlime.root.position.x = 2.3 + Math.sin(enemyKnock * 12) * 0.45;
  } else {
    redSlime.root.position.x = 2.3;
  }

  if (allyKnock > 0) {
    allyKnock = Math.max(0, allyKnock - dt);
    blueSlime.root.position.x = -2.3 - Math.sin(allyKnock * 12) * 0.45;
  } else {
    blueSlime.root.position.x = -2.3;
  }

  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.t += dt * 2.8;
    b.mesh.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
    b.mesh.rotation.y += dt * 10;
    if (b.t >= 1) {
      scene.remove(b.mesh);
      bolts.splice(i, 1);
      b.onHit?.();
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  applyDemoCamera();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateBars();
animate();
