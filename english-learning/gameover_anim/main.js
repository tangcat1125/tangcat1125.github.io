// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 獨立結束動畫：倒下史萊姆＋金色天使光圈＋「請再接再厲」 (gameover_anim/main.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { createExpressiveSlime, createAngelHalo } from '../shared/voxel-models.js';
import { sfx } from '../shared/audio-sfx.js';

const canvas = document.getElementById('gameover-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.2, 5.2);
camera.lookAt(0, 1.0, 0);

const lighting = setupNaturalLighting(scene, renderer);
lighting.setMood('day');

// 柔和草地
const grass = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: 0x65c168, roughness: 0.92 })
);
grass.rotation.x = -Math.PI / 2;
grass.receiveShadow = true;
scene.add(grass);

// 倒下的藍色史萊姆
const slime = createExpressiveSlime('blue');
slime.setExpression('ko');
slime.root.scale.setScalar(1.35);
scene.add(slime.root);

// 頭頂旋轉發光的天使光圈
const halo = createAngelHalo();
halo.position.set(0, 1.95, 0);
scene.add(halo);

// 飄升聖光粒子
const sparkles = [];
const spGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
const spMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.4 });
for (let i = 0; i < 18; i++) {
  const m = new THREE.Mesh(spGeo, spMat);
  const a = (i / 18) * Math.PI * 2;
  m.position.set(Math.cos(a) * 1.1, (i % 5) * 0.45, Math.sin(a) * 1.1);
  scene.add(m);
  sparkles.push({ m, a, offset: i * 0.35 });
}

// 播放溫柔天使音效
setTimeout(() => sfx.angel(), 300);

// 若來自示範畫面 (?from=demo)，倒數 5 秒自動回到故事首頁
const params = new URLSearchParams(window.location.search);
if (params.get('from') === 'demo') {
  document.getElementById('btn-retry').classList.add('hidden');
  const noteEl = document.getElementById('status-note');
  let sec = 5;
  noteEl.textContent = `示範結束！${sec} 秒後將自動回到故事首頁…`;
  const iv = setInterval(() => {
    sec -= 1;
    if (sec <= 0) {
      clearInterval(iv);
      window.location.href = '../story_home/index.html';
    } else {
      noteEl.textContent = `示範結束！${sec} 秒後將自動回到故事首頁…`;
    }
  }, 1000);
}

const clock = new THREE.Clock();
let t = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;

  slime.animate(t, dt, { ko: true });
  halo.position.y = 1.85 + Math.sin(t * 2.6) * 0.12;
  halo.rotation.y = t * 1.4;
  halo.rotation.z = Math.sin(t * 1.8) * 0.08;

  sparkles.forEach((s) => {
    s.m.position.y = 0.2 + ((t * 0.9 + s.offset) % 2.8);
    s.m.rotation.y = t * 3;
  });

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
