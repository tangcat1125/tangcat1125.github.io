// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 正式前 45 度戰鬥主程式（章節制、小組敵人、70%語音容錯、飄飛EXP、復活藥水、暗黑龍泡澡戰前演出、進村與結局） ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { setupNaturalLighting } from '../shared/lighting.js';
import { BattleFogChunkSystem } from '../shared/fog-chunks.js';
import {
  createExpressiveSlime,
  createExpressiveBat,
  createExpressiveVampire,
  createExpressiveWyvern,
  createExpressiveSkeleton,
  createExpressiveZombie,
  createSummonCircle,
  loadDragonModel,
} from '../shared/voxel-models.js';
import { sfx, speakText, stopSpeaking } from '../shared/audio-sfx.js';
import { VoiceController, checkAnswerMatch } from '../shared/speech-engine.js';
import { PLAYER_EVOLUTIONS, ENEMY_TEMPLATES, CHAPTERS } from '../shared/game-data.js';
import { loadGradeVocab, getChapterWordPool, buildConfusableChoices, buildFreshChoices, markWordAsked } from '../shared/vocab-loader.js';
import { getStudentProfile, getPlayMode, saveGameProgress, consumePendingLoadSave } from '../shared/save-manager.js';

const $ = (id) => document.getElementById(id);
const voice = new VoiceController();

// === 1. 我方前 45 度全身戰鬥視角 3D 引擎 ===
class BattleArena3D {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    const isPortrait = window.innerWidth / window.innerHeight < 0.85;
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 58 : 48, window.innerWidth / window.innerHeight, 0.1, 160);
    this.camPosGoal = isPortrait ? new THREE.Vector3(-4.8, 4.3, 10.6) : new THREE.Vector3(-5.2, 3.6, 7.2);
    this.camLookGoal = isPortrait ? new THREE.Vector3(-0.2, -0.55, -0.4) : new THREE.Vector3(-0.2, 0.35, -0.4);
    this.camLookCur = this.camLookGoal.clone();
    this.camera.position.copy(this.camPosGoal);
    this.camera.lookAt(this.camLookCur);
    this.scene.add(this.camera);

    this.lighting = setupNaturalLighting(this.scene, this.renderer);
    this.lighting.setMood('day');

    this.clock = new THREE.Clock();
    this.t = 0;

    this.playerObj = null;
    this.playerRoot = new THREE.Group();
    this.playerBasePos = isPortrait ? new THREE.Vector3(-1.85, 0, 1.4) : new THREE.Vector3(-2.4, 0, 1.3);
    this.playerRoot.position.copy(this.playerBasePos);
    if (isPortrait) this.playerRoot.scale.setScalar(0.80);
    this.scene.add(this.playerRoot);

    this.enemyUnits = []; // 支援單體或 2~3 隻小組敵人！
    this.enemyRoot = new THREE.Group();
    this.enemyTargetPos = isPortrait ? new THREE.Vector3(1.25, 0, -2.0) : new THREE.Vector3(1.6, 0, -2.0);
    if (isPortrait) this.enemyRoot.scale.setScalar(0.80);
    this.scene.add(this.enemyRoot);

    // 水池（最終關暗黑龍泡澡演出用）
    this.bathPond = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.4, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.82 })
    );
    this.bathPond.position.set(2.3, 0.06, -4.2);
    this.bathPond.visible = false;
    this.scene.add(this.bathPond);

    this.splitBats = [];
    this.enemySummonCircle = null;
    this.enemyMinions = [];
    this.allySummonCircle = null;
    this.lightDragonGroup = null;
    this.lightDragonObj = null;
    this.lightDragonTimer = 0;

    this.projectiles = [];
    this.particles = [];
    this.camShake = 0;
    this.enemyHitTimer = 0;
    this.enemyLungeTimer = 0;
    this.playerHitTimer = 0;
    this.playerAttackTimer = 0;
    this.hopAdvanceTimer = 0;
    this.wandCharging = false;

    // 進化動畫狀態與四射柔和金光組（完全自動計時播放，絕不卡住）
    this.evoCutsceneActive = false;
    this.evoCutsceneT = 0;
    this.evoStartMs = 0;
    this.evoAutoTimer = null;
    this.evoDuration = 15.0;
    this.evoSwapped = false;
    this.evoNextIndex = 0;
    this.evoOnDone = null;
    this.evoRaysGroup = this._buildEvolutionRays();
    this.evoRaysGroup.visible = false;
    this.scene.add(this.evoRaysGroup);

    this.fogChunks = new BattleFogChunkSystem(this.scene, this.camera);
    this.fogChunks.revealBiomeChunk(0, false);
    this.setPlayerModel('slime_blue');

    window.addEventListener('resize', () => this._onResize());
    this._loop();
  }

  async setPlayerModel(modelType) {
    let obj = null;
    if (modelType === 'slime_blue') {
      obj = createExpressiveSlime('blue');
      obj.root.scale.setScalar(1.05);
    } else if (modelType === 'slime_red') {
      obj = createExpressiveSlime('red');
      obj.root.scale.setScalar(1.1);
    } else if (modelType === 'wyvern') {
      obj = createExpressiveWyvern();
      obj.root.scale.setScalar(0.88);
    } else if (modelType.endsWith('_dragon')) {
      const key = modelType.replace('_dragon', '');
      obj = await loadDragonModel(key);
      obj.root.scale.setScalar(0.75);
    }
    while (this.playerRoot.children.length > 0) this.playerRoot.remove(this.playerRoot.children[0]);
    this.playerObj = obj;
    if (obj) this.playerRoot.add(obj.root);
    const dx = this.enemyTargetPos.x - this.playerBasePos.x;
    const dz = this.enemyTargetPos.z - this.playerBasePos.z;
    this.playerRoot.rotation.y = Math.atan2(dx, dz);
  }

  setPlayerEvolutionColor(evoIndex) {
    const evo = PLAYER_EVOLUTIONS[Math.min(evoIndex, PLAYER_EVOLUTIONS.length - 1)];
    if (evo) this.setPlayerModel(evo.modelType);
  }

  setPlayerExpression(expr) {
    if (this.playerObj?.setExpression) this.playerObj.setExpression(expr);
  }

  _buildEvolutionRays() {
    const g = new THREE.Group();

    // 產生羽化柔邊的「四射聖光」漸層貼圖（中心亮金白 → 邊緣與尾端完全柔和淡出，絕不刺蝟！）
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 64;
    rayCanvas.height = 256;
    const rctx = rayCanvas.getContext('2d');
    const grad = rctx.createLinearGradient(0, 256, 0, 0);
    grad.addColorStop(0.0, 'rgba(255, 255, 240, 0.72)');
    grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.58)');
    grad.addColorStop(0.75, 'rgba(250, 204, 21, 0.22)');
    grad.addColorStop(1.0, 'rgba(250, 204, 21, 0.0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.moveTo(26, 256);
    rctx.lineTo(38, 256);
    rctx.lineTo(60, 0);
    rctx.lineTo(4, 0);
    rctx.closePath();
    rctx.fill();
    const rayTex = new THREE.CanvasTexture(rayCanvas);

    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.60,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // 18 道柔光扁平光束十字交錯四射，呈現動漫級四射聖光光芒！
    const planeGeo = new THREE.PlaneGeometry(1.45, 7.6);
    planeGeo.translate(0, 3.8, 0);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const tilt = ((i % 3) - 1) * 0.42;
      const beam = new THREE.Mesh(planeGeo, rayMat);
      beam.rotation.set(tilt, a, (i % 2 === 0 ? 0.55 : -0.55) + tilt * 0.4);
      g.add(beam);
    }

    // 中央柔和發光光暈球（無硬邊）
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const hctx = haloCanvas.getContext('2d');
    const hgrad = hctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    hgrad.addColorStop(0.0, 'rgba(255, 255, 240, 0.85)');
    hgrad.addColorStop(0.45, 'rgba(254, 240, 138, 0.45)');
    hgrad.addColorStop(1.0, 'rgba(250, 204, 21, 0.0)');
    hctx.fillStyle = hgrad;
    hctx.fillRect(0, 0, 128, 128);
    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(haloCanvas),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    haloSprite.scale.set(5.2, 5.2, 1);
    g.add(haloSprite);

    return g;
  }

  startEvolutionCutscene(newEvoIndex, newFormName, onDone) {
    if (this.evoAutoTimer) {
      clearTimeout(this.evoAutoTimer);
      this.evoAutoTimer = null;
    }
    this.evoCutsceneActive = true;
    this.evoCutsceneT = 0;
    this.evoStartMs = performance.now();
    this.evoSwapped = false;
    this.evoNextIndex = newEvoIndex;
    this.evoNextName = newFormName;
    this.evoOnDone = onDone;

    this.evoRaysGroup.visible = true;
    this.evoRaysGroup.position.set(this.playerBasePos.x, 1.0, this.playerBasePos.z);
    this.evoRaysGroup.scale.setScalar(0.15);
    this.setPlayerExpression('surprised');
    const fillEl = $('evo-progress-fill');
    if (fillEl) fillEl.style.width = '0%';
    const badgeEl = $('evo-badge');
    if (badgeEl) badgeEl.textContent = `✨ 勇者進化中！（自動播放 · 剩餘 ${Math.ceil(this.evoDuration)} 秒）`;
    sfx.evolve();

    // 保底自動完成計時器：無論畫面幀率或切頁，15 秒結束必自動完成並推進冒險！
    this.evoAutoTimer = setTimeout(() => {
      this.finishEvolutionCutscene();
    }, this.evoDuration * 1000 + 150);
  }

  finishEvolutionCutscene() {
    if (!this.evoCutsceneActive) return;
    this.evoCutsceneActive = false;
    if (this.evoAutoTimer) {
      clearTimeout(this.evoAutoTimer);
      this.evoAutoTimer = null;
    }
    this.evoRaysGroup.visible = false;
    this.playerRoot.position.copy(this.playerBasePos);
    if (!this.evoSwapped) {
      this.evoSwapped = true;
      this.setPlayerEvolutionColor(this.evoNextIndex);
    }
    const cb = this.evoOnDone;
    this.evoOnDone = null;
    if (cb) cb();
  }

  playRoadTravel(onArrive) {
    this.roadTravelActive = true;
    this.roadTravelT = 0;
    this.onRoadArrive = onArrive;
    this.setPlayerExpression('smile');
    sfx.hop();
    setTimeout(() => sfx.hop(), 320);
    setTimeout(() => sfx.hop(), 680);
    setTimeout(() => sfx.hop(), 1040);
  }

  clearEnemyObjects() {
    while (this.enemyRoot.children.length > 0) this.enemyRoot.remove(this.enemyRoot.children[0]);
    this.enemyUnits = [];
    this.splitBats = [];
    this.clearEnemySummon();
    this.clearAllySummon();
    this.bathPond.visible = false;
  }

  async _createSingleEnemyMesh(tpl) {
    const type = tpl.modelType;
    if (type === 'dark_blue_slime') {
      const o = createExpressiveSlime('dark_blue');
      o.root.scale.setScalar(1.12);
      return o;
    }
    if (type === 'slime_red') {
      const o = createExpressiveSlime('red');
      o.root.scale.setScalar(1.18);
      return o;
    }
    if (type === 'zombie') {
      const o = createExpressiveZombie();
      o.root.scale.setScalar(1.15);
      return o;
    }
    if (type === 'bat') {
      const o = createExpressiveBat();
      o.root.scale.setScalar(1.2);
      return o;
    }
    if (type === 'skeleton') {
      const o = createExpressiveSkeleton();
      o.root.scale.setScalar(1.16);
      return o;
    }
    if (type === 'wyvern') {
      const o = createExpressiveWyvern();
      o.root.scale.setScalar(1.02);
      return o;
    }
    if (type === 'vampire') {
      const o = createExpressiveVampire();
      o.root.scale.setScalar(1.16);
      return o;
    }
    if (type.endsWith('_dragon')) {
      const key = type.replace('_dragon', '');
      const o = await loadDragonModel(key);
      const isLarge = key === 'dark' || key === 'fire';
      o.root.scale.setScalar(isLarge ? 1.35 : 1.02);
      return o;
    }
    return createExpressiveSlime('red');
  }

  async spawnEncounter(tpl, count = 1, isBathIntro = false, chapterIndex = 0, encounterIndex = 0) {
    this.clearEnemyObjects();
    this.lighting.setMood(tpl.isDarkBoss ? 'dark_boss' : 'day');
    this.fogChunks.revealBiomeChunk(chapterIndex, !!tpl.isDarkBoss, encounterIndex);
    this.bathPond.visible = !!tpl.isDarkBoss;

    let targetPos = new THREE.Vector3(1.6, 0, -2.0);
    const isLargeBoss = tpl.modelType === 'dark_dragon' || tpl.modelType === 'fire_dragon';
    if (tpl.modelType === 'bat') targetPos.set(1.6, 1.3, -2.0);
    else if (tpl.flyHigh) targetPos.set(1.9, 2.2, -2.8); // 第四關二足飛龍真正在空中飛！
    else if (tpl.modelType.endsWith('_dragon')) targetPos.set(2.3, 0, isLargeBoss ? -4.2 : -3.2);

    this.enemyTargetPos.copy(targetPos);
    this.enemyRoot.position.set(targetPos.x + 4, targetPos.y, targetPos.z - 10);

    // 依小組數量 1 / 2 / 3 排開站位
    const offsets =
      count === 1 ? [[0, 0, 0]] :
      count === 2 ? [[-1.15, 0, 0.3], [1.15, 0, -0.3]] :
                    [[-1.65, 0, 0.4], [0, 0, -0.2], [1.65, 0, 0.4]];

    for (let i = 0; i < count; i++) {
      const u = await this._createSingleEnemyMesh(tpl);
      u.root.position.set(...offsets[i]);
      if (isBathIntro && u.setMode) u.setMode('sleep'); // 暗黑龍泡澡放鬆！
      this.enemyRoot.add(u.root);
      this.enemyUnits.push({ obj: u, phase: i * 1.1 });
    }

    const dx = this.playerBasePos.x - targetPos.x;
    const dz = this.playerBasePos.z - targetPos.z;
    this.enemyRoot.rotation.y = Math.atan2(dx, dz);
    this.playerRoot.rotation.y = Math.atan2(-dx, -dz);

    if (isBathIntro) {
      // 暗黑龍泡澡遠景：閃電天空＋遠拍水池被暗黑龍當泡澡池
      this.lighting.triggerLightning(2, -6);
      this.camPosGoal.set(-2.5, 6.2, 9.8);
      this.camLookGoal.set(2.0, 1.3, -4.0);
      this.enemyRoot.position.copy(targetPos);
    } else if (isLargeBoss) {
      this.camPosGoal.set(-6.6, 4.5, 8.8);
      this.camLookGoal.set(0.4, 1.1, -1.6);
    } else if (tpl.modelType.endsWith('_dragon') || tpl.flyHigh) {
      this.camPosGoal.set(-5.8, 3.9, 7.8);
      this.camLookGoal.set(0.1, 1.1, -1.2);
    } else {
      this.camPosGoal.set(-5.2, 3.6, 7.2);
      this.camLookGoal.set(-0.2, 0.35, -0.4);
    }
  }

  endBathIntroAndBattle() {
    this.enemyUnits.forEach((u) => { if (u.obj.setMode) u.obj.setMode('roar'); });
    this.lighting.triggerLightning(0, -4);
    this.camPosGoal.set(-6.6, 4.5, 8.8);
    this.camLookGoal.set(0.4, 1.1, -1.6);
  }

  // 取得敵人頭頂在螢幕上的 2D 座標（供 +N EXP 球起飛用）
  getEnemyHeadScreenPos() {
    const worldPos = this.enemyTargetPos.clone().add(new THREE.Vector3(0, 2.2, 0));
    worldPos.project(this.camera);
    return {
      x: (worldPos.x * 0.5 + 0.5) * window.innerWidth,
      y: (-worldPos.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  trimSquadToCount(aliveCount) {
    while (this.enemyUnits.length > aliveCount && this.enemyUnits.length > 0) {
      const rem = this.enemyUnits.pop();
      this.spawnBurst(rem.obj.root.getWorldPosition(new THREE.Vector3()), 16, 0xfacc15);
      this.enemyRoot.remove(rem.obj.root);
    }
  }

  splitVampireIntoFiveBats() {
    while (this.enemyRoot.children.length > 0) this.enemyRoot.remove(this.enemyRoot.children[0]);
    this.enemyUnits = [];
    this.splitBats = [];
    const offsets = [[-1.5, 1.5, 0.2], [-0.75, 2.0, -0.3], [0, 1.4, 0.3], [0.75, 2.0, -0.3], [1.5, 1.5, 0.2]];
    offsets.forEach(([x, y, z], i) => {
      const b = createExpressiveBat();
      b.root.position.set(x, y, z);
      b.root.scale.setScalar(0.92);
      b.setExpression('angry');
      this.enemyRoot.add(b.root);
      this.splitBats.push({ obj: b, base: new THREE.Vector3(x, y, z), phase: i * 1.1 });
    });
    this.spawnBurst(this.enemyTargetPos.clone().add(new THREE.Vector3(0, 1.4, 0)), 26, 0xa855f7);
  }

  removeOneSplitBat() {
    if (this.splitBats.length > 0) {
      const removed = this.splitBats.pop();
      this.spawnBurst(removed.obj.root.getWorldPosition(new THREE.Vector3()), 12, 0xc084fc);
      this.enemyRoot.remove(removed.obj.root);
    }
  }

  activateEnemySummon(colorHex = 0xd946ef) {
    if (this.enemySummonCircle) return;
    sfx.summon();
    this.enemySummonCircle = createSummonCircle(colorHex, 3.8);
    this.enemySummonCircle.group.position.set(this.enemyTargetPos.x, 0.1, this.enemyTargetPos.z);
    this.scene.add(this.enemySummonCircle.group);
    [[-2.2, 1.4, 1.2], [2.2, 1.4, -0.4]].forEach(([ox, y, oz], i) => {
      const m = createExpressiveBat();
      m.root.position.set(this.enemyTargetPos.x + ox, y, this.enemyTargetPos.z + oz);
      m.root.scale.setScalar(0.82);
      m.setExpression('angry');
      this.scene.add(m.root);
      this.enemyMinions.push({ obj: m, phase: i * 1.8 });
    });
  }

  clearEnemySummon() {
    if (this.enemySummonCircle) { this.scene.remove(this.enemySummonCircle.group); this.enemySummonCircle = null; }
    this.enemyMinions.forEach((m) => this.scene.remove(m.obj.root));
    this.enemyMinions = [];
  }

  activateAllySummon() {
    if (this.allySummonCircle) return;
    sfx.summon();
    this.allySummonCircle = createSummonCircle(0xfacc15, 2.6);
    this.allySummonCircle.group.position.set(this.playerBasePos.x, 0.1, this.playerBasePos.z);
    this.scene.add(this.allySummonCircle.group);
  }

  clearAllySummon() {
    if (this.allySummonCircle) { this.scene.remove(this.allySummonCircle.group); this.allySummonCircle = null; }
  }

  async summonLightDragonAssist(onBeamHit) {
    sfx.evolve();
    if (!this.lightDragonObj) {
      this.lightDragonObj = await loadDragonModel('light');
      this.lightDragonGroup = new THREE.Group();
      this.lightDragonObj.root.scale.setScalar(1.05);
      this.lightDragonObj.setMode('fly');
      this.lightDragonGroup.add(this.lightDragonObj.root);
    }
    this.lightDragonGroup.position.set(3.6, 3.0, 1.8);
    this.lightDragonGroup.rotation.y = -2.2;
    this.scene.add(this.lightDragonGroup);
    this.lightDragonTimer = 2.6;

    setTimeout(() => {
      this.fireBolt(
        new THREE.Vector3(3.4, 2.9, 1.5),
        this.enemyTargetPos.clone().add(new THREE.Vector3(0, 1.4, 0)),
        0xfef08a, 0.46, onBeamHit
      );
    }, 550);
  }

  firePlayerBolt(colorHex = 0x38bdf8, isSpecial = false, onHit = null) {
    this.playerAttackTimer = 0.45;
    this.setPlayerExpression('smile');
    const start = this.playerBasePos.clone().add(new THREE.Vector3(0.4, 1.0, -0.4));
    const end = this.enemyTargetPos.clone().add(new THREE.Vector3(0, 1.2, 0));
    this.fireBolt(start, end, colorHex, isSpecial ? 0.44 : 0.28, onHit);
  }

  fireEnemyBolt(colorHex = 0xef4444, onHit = null) {
    this.enemyLungeTimer = 0.5;
    this.playerHitTimer = 0.55;
    const start = this.enemyTargetPos.clone().add(new THREE.Vector3(0, 1.3, 0));
    const end = this.playerBasePos.clone().add(new THREE.Vector3(0, 0.9, 0));
    this.fireBolt(start, end, colorHex, 0.36, () => {
      sfx.hurt();
      this.setPlayerExpression('pain');
      setTimeout(() => this.setPlayerExpression('normal'), 1100);
      onHit?.();
    });
  }

  fireBolt(start, end, colorHex, size, onHit) {
    sfx.cast();
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(size, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: colorHex, emissiveIntensity: 2.2 })
    );
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, start: start.clone(), end: end.clone(), t: 0, onHit });
  }

  triggerEnemyHit(colorHex = 0xfacc15) {
    sfx.hit();
    this.camShake = 0.22;
    this.enemyHitTimer = 0.42;
    this.enemyUnits.forEach((u) => { if (u.obj.setExpression) u.obj.setExpression('angry'); });
    this.spawnBurst(this.enemyTargetPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 22, colorHex);
  }

  spawnBurst(origin, count, colorHex) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.9 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 6.5, Math.random() * 4.5 + 1.5, (Math.random() - 0.5) * 6);
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0.75 + Math.random() * 0.35 });
    }
  }

  _onResize() {
    const aspect = window.innerWidth / window.innerHeight;
    const isPortrait = aspect < 0.85;
    this.camera.fov = isPortrait ? 58 : 48;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camPosGoal.set(isPortrait ? -4.8 : -5.2, isPortrait ? 4.3 : 3.6, isPortrait ? 10.6 : 7.2);
    this.camLookGoal.set(-0.2, isPortrait ? -0.55 : 0.35, -0.4);
    this.playerRoot.scale.setScalar(isPortrait ? 0.80 : 1.0);
    this.enemyRoot.scale.setScalar(isPortrait ? 0.80 : 1.0);
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.t += dt;

    let sx = 0, sy = 0;
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.6);
      sx = (Math.random() - 0.5) * this.camShake * 0.45;
      sy = (Math.random() - 0.5) * this.camShake * 0.45;
    }
    if (!this.roadTravelActive && !this.evoCutsceneActive) {
      this.camera.position.lerp(this.camPosGoal, Math.min(1, dt * 3.2));
      this.camera.position.x += sx;
      this.camera.position.y += sy + Math.sin(this.t * 1.8) * 0.004;
      this.camLookCur.lerp(this.camLookGoal, Math.min(1, dt * 3.2));
      this.camera.lookAt(this.camLookCur);
    }

    // 進化 15 秒全自動環景拉遠動畫（使用真實時鐘自動推進，主角浮起四射柔和金光→變身→自動返回戰鬥！）
    if (this.evoCutsceneActive) {
      this.evoCutsceneT = Math.max(0, (performance.now() - this.evoStartMs) / 1000);
      const p = Math.min(1, this.evoCutsceneT / this.evoDuration);
      const remainSec = Math.max(0, Math.ceil(this.evoDuration - this.evoCutsceneT));
      const px = this.playerBasePos.x;
      const pz = this.playerBasePos.z;

      const fillEl = $('evo-progress-fill');
      if (fillEl) fillEl.style.width = `${(p * 100).toFixed(1)}%`;
      const badgeEl = $('evo-badge');
      if (badgeEl) {
        badgeEl.textContent = remainSec > 0
          ? `✨ 勇者進化中！（自動播放 · 剩餘 ${remainSec} 秒）`
          : '✨ 進化完成！即將自動繼續冒險…';
      }

      // 主角微微懸浮＋四射柔光隨進度綻放旋轉
      const liftY = Math.sin(p * Math.PI) * 0.95;
      this.playerRoot.position.set(px, liftY, pz);
      this.playerRoot.rotation.y += dt * (1.2 + Math.sin(p * Math.PI) * 3.2);
      if (this.playerObj?.animate) this.playerObj.animate(this.t, dt, { hopSpeed: 6.0, hopHeight: 0.15 });

      this.evoRaysGroup.position.set(px, liftY + 0.9, pz);
      this.evoRaysGroup.rotation.y += dt * 1.4;
      this.evoRaysGroup.rotation.z += dt * 0.55;
      const rayScale = p < 0.72 ? THREE.MathUtils.lerp(0.2, 1.35, p / 0.72) : THREE.MathUtils.lerp(1.35, 0.05, (p - 0.72) / 0.28);
      this.evoRaysGroup.scale.setScalar(Math.max(0.05, rayScale));

      // 對話框台詞階段自動切換
      const dlgEl = $('evo-dialog-text');
      if (p < 0.35) {
        if (dlgEl) dlgEl.textContent = '「喔！我怎麼全身在發光啊！」';
      } else if (p < 0.62) {
        if (dlgEl) dlgEl.textContent = '「好溫暖的光芒…身體正在進化變強！」';
      } else {
        if (!this.evoSwapped) {
          this.evoSwapped = true;
          this.setPlayerEvolutionColor(this.evoNextIndex);
          sfx.evolve();
          this.spawnBurst(new THREE.Vector3(px, liftY + 1.0, pz), 36, 0xfacc15);
        }
        if (dlgEl) dlgEl.textContent = `「✨ 太棒了！我進化成【${this.evoNextName}】了！」`;
      }

      // 環景 360° 旋轉拍攝＋逐漸拉遠運鏡！
      const orbitA = p * Math.PI * 2.25;
      const orbitR = THREE.MathUtils.lerp(4.4, 9.8, p);
      const orbitY = THREE.MathUtils.lerp(2.2, 4.8, p);
      this.camera.position.set(px + Math.sin(orbitA) * orbitR, orbitY, pz + Math.cos(orbitA) * orbitR);
      this.camera.lookAt(px, liftY + 1.0, pz);

      if (p >= 1) {
        this.finishEvolutionCutscene();
      }
    } else if (this.roadTravelActive) {
      this.roadTravelT += dt / 1.45;
      const p = Math.min(1, this.roadTravelT);
      const tx = THREE.MathUtils.lerp(this.playerBasePos.x, 0.0, Math.min(1, p * 2.2));
      const tz = THREE.MathUtils.lerp(this.playerBasePos.z, -14.5, p);
      this.playerRoot.position.set(tx, 0, tz);
      this.playerRoot.rotation.y = Math.PI; // 面向前方道路 (-Z)
      if (this.playerObj?.animate) this.playerObj.animate(this.t, dt, { hopSpeed: 12.5, hopHeight: 0.72 });

      // 攝影機切換為背後跟拍，一路看著勇者沿道路跳進前方新景色！
      this.camera.position.lerp(new THREE.Vector3(tx, 3.2, tz + 6.8), Math.min(1, dt * 5.0));
      this.camera.lookAt(tx, 1.1, tz - 6.0);

      if (p >= 1) {
        this.roadTravelActive = false;
        this.playerRoot.position.copy(this.playerBasePos);
        const cb = this.onRoadArrive;
        this.onRoadArrive = null;
        if (cb) cb();
      }
    } else {
      let hopSpeed = this.wandCharging ? 6.5 : 3.6;
      let hopHeight = 0.34;
      let pOff = 0;
      if (this.playerAttackTimer > 0) {
        this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt);
        pOff = Math.sin((this.playerAttackTimer / 0.45) * Math.PI) * 0.85;
      } else if (this.playerHitTimer > 0) {
        this.playerHitTimer = Math.max(0, this.playerHitTimer - dt);
        pOff = -Math.sin((this.playerHitTimer / 0.55) * Math.PI) * 0.55;
      }
      if (this.playerObj?.animate) this.playerObj.animate(this.t, dt, { hopSpeed, hopHeight });
      this.playerRoot.position.set(this.playerBasePos.x + pOff * 0.6, this.playerBasePos.y, this.playerBasePos.z - pOff * 0.7);
    }

    this.enemyRoot.position.lerp(this.enemyTargetPos, Math.min(1, dt * 4.2));
    if (this.enemyHitTimer > 0) {
      this.enemyHitTimer = Math.max(0, this.enemyHitTimer - dt);
      this.enemyRoot.position.x += Math.sin(this.enemyHitTimer * 35) * 0.18;
    }
    if (this.enemyLungeTimer > 0) {
      this.enemyLungeTimer = Math.max(0, this.enemyLungeTimer - dt);
      const lunge = Math.sin((this.enemyLungeTimer / 0.5) * Math.PI);
      this.enemyRoot.position.x -= lunge * 0.9;
      this.enemyRoot.position.z += lunge * 1.1;
    }

    this.enemyUnits.forEach((u) => { if (u.obj.animate) u.obj.animate(this.t + u.phase, dt); });
    this.splitBats.forEach((sb) => {
      sb.obj.animate(this.t + sb.phase);
      sb.obj.root.position.y = sb.base.y + Math.sin(this.t * 4 + sb.phase) * 0.25;
    });

    if (this.enemySummonCircle) this.enemySummonCircle.animate(this.t);
    if (this.allySummonCircle) this.allySummonCircle.animate(this.t);
    this.enemyMinions.forEach((m) => m.obj.animate(this.t + m.phase));

    if (this.lightDragonTimer > 0 && this.lightDragonObj) {
      this.lightDragonTimer -= dt;
      this.lightDragonObj.animate(this.t);
      if (this.lightDragonTimer <= 0 && this.lightDragonGroup) this.scene.remove(this.lightDragonGroup);
    }

    this.lighting.update(this.t, this.enemyTargetPos.clone().add(new THREE.Vector3(0, 2.2, 0)), dt);
    this.fogChunks.update(this.t, dt);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt * 3.0;
      p.mesh.position.lerpVectors(p.start, p.end, Math.min(1, p.t));
      p.mesh.rotation.y += dt * 12;
      if (p.t >= 1) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        p.onHit?.();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 11 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

const arena = new BattleArena3D($('battle-canvas'));

// === 2. 遊戲核心狀態 ===
const studentProfile = getStudentProfile();
const configuredPlayMode = getPlayMode(); // 'voice'（口語辨識） | 'listening'（聽音點選，隱藏單字）
const state = {
  mode: configuredPlayMode === 'listening' ? 'choice' : 'voice',
  isListeningMode: configuredPlayMode === 'listening',
  bgmOn: true,
  words: [],
  chapterDeck: [],
  deckChapterIdx: -1,
  recentWords: [],
  currentWord: null,

  evoIndex: 0,
  hp: 3,
  maxHp: 3,
  atk: 1,
  exp: 0,
  potions: 0,
  streakCorrect: 0,
  streakWrong: 0,
  lightCharge: 0,

  chapterIndex: 0,
  encounterIndex: 0,
  activeTemplate: null,
  activeCount: 1,
  activeLabel: '',
  enemyHp: 2,
  enemyMaxHp: 2,
  vampireSplitDone: false,
  vampireBatsLeft: 0,
  enemyFrozenTurns: 0,
  enemySummonInterval: null,
  allySummonInterval: null,
  dotTimers: [],
  enemyActionTimer: null,
  ultInterval: null,
  ultActive: false,
  ultType: null, // 'random' | 'ultimate'

  vocabLog: { correct: [], wrong: [] },
  locked: false,
};

function getEvo() { return PLAYER_EVOLUTIONS[state.evoIndex]; }
function getChapter() { return CHAPTERS[state.chapterIndex]; }

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3200);
}

function popup(text, cls = 'dmg') {
  const el = document.createElement('div');
  el.className = `float-pop ${cls}`;
  el.textContent = text;
  $('popup-layer').appendChild(el);
  setTimeout(() => el.remove(), cls === 'evolve' ? 1750 : 1200);
}

function flashFX(cls, ms = 360) {
  const el = $('fx-overlay');
  el.className = `fx-overlay ${cls}`;
  setTimeout(() => { el.className = 'fx-overlay'; }, ms);
}

function setSubtitle(text, cls = '') {
  const el = $('subtitle-box');
  el.textContent = text;
  el.className = `subtitle-box ${cls}`.trim();
}

function cancelEnemyUltimate(interrupted = false) {
  if (state.ultInterval) { clearInterval(state.ultInterval); state.ultInterval = null; }
  const wasActive = state.ultActive;
  const wasType = state.ultType;
  state.ultActive = false;
  state.ultType = null;
  const banner = $('ult-timer-banner');
  if (banner) {
    banner.classList.add('hidden');
    banner.classList.remove('warn-atk');
  }
  if (interrupted && wasActive) {
    popup(wasType === 'ultimate' ? '🛡️ 破解大絕招！' : '🛡️ 打斷突襲！', 'special');
  }
}

function clearStageTimers() {
  if (state.enemySummonInterval) { clearInterval(state.enemySummonInterval); state.enemySummonInterval = null; }
  if (state.allySummonInterval) { clearInterval(state.allySummonInterval); state.allySummonInterval = null; }
  if (state.enemyActionTimer) { clearTimeout(state.enemyActionTimer); state.enemyActionTimer = null; }
  cancelEnemyUltimate(false);
  state.dotTimers.forEach((id) => clearInterval(id));
  state.dotTimers = [];
}

// === 地龍（evoIndex >= 3）以上專屬進階挑戰：敵方主動隨機攻擊＋大絕招限時答題！ ===
function scheduleEnemyActiveAttack() {
  if (state.enemyActionTimer) { clearTimeout(state.enemyActionTimer); state.enemyActionTimer = null; }
  if (state.evoIndex < 3 || state.locked || state.enemyHp <= 0) return;

  const delayMs = 7000 + Math.random() * 4500; // 7 ~ 11.5 秒隨機突襲節奏
  state.enemyActionTimer = setTimeout(() => {
    state.enemyActionTimer = null;
    if (state.locked || state.enemyHp <= 0 || state.evoIndex < 3) return;
    if (state.enemyFrozenTurns > 0 || state.ultActive) {
      scheduleEnemyActiveAttack();
      return;
    }

    const tpl = state.activeTemplate || {};
    const ultChance = tpl.isBoss ? 0.55 : 0.40;
    const isUltimate = Math.random() < ultChance;
    startTimedEnemyAttack(isUltimate);
  }, delayMs);
}

function startTimedEnemyAttack(isUltimate) {
  cancelEnemyUltimate(false);
  state.ultActive = true;
  state.ultType = isUltimate ? 'ultimate' : 'random';
  const totalMs = isUltimate ? 8000 : 3400;
  const startMs = performance.now();

  const banner = $('ult-timer-banner');
  const labelEl = $('ult-timer-label');
  const secEl = $('ult-timer-sec');
  const fillEl = $('ult-timer-fill');
  if (banner) {
    banner.classList.remove('hidden');
    banner.classList.toggle('warn-atk', !isUltimate);
  }
  if (labelEl) {
    labelEl.textContent = isUltimate
      ? `🔥 ${state.activeLabel || '敵方'} 施放【大絕招威壓】！限時答對才能破解！`
      : `⚠️ ${state.activeLabel || '敵方'} 發動主動隨機突襲！快答對打斷！`;
  }
  if (isUltimate) {
    popup('🔥 敵方大絕招！限時作答！', 'hurt');
    showToast('⏱️ 地龍進階挑戰：限時內答對才能破解敵方大絕招！');
  }

  state.ultInterval = setInterval(() => {
    if (state.locked || state.enemyHp <= 0 || !state.ultActive) {
      cancelEnemyUltimate(false);
      return;
    }
    const elapsed = performance.now() - startMs;
    const remainMs = Math.max(0, totalMs - elapsed);
    const pct = (remainMs / totalMs) * 100;
    if (secEl) secEl.textContent = `${(remainMs / 1000).toFixed(1)}s`;
    if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;

    if (remainMs <= 0) {
      cancelEnemyUltimate(false);
      const dmg = isUltimate
        ? Math.max(2, Math.ceil(state.maxHp * 0.35))
        : Math.max(1, Math.ceil(state.maxHp * 0.18));
      const boltCol = isUltimate ? 0xd946ef : 0xf97316;
      arena.fireEnemyBolt(boltCol, () => {
        if (state.locked) return;
        popup(isUltimate ? `💥 大絕招命中 -${dmg}!` : `⚡ 主動突襲 -${dmg}!`, 'hurt');
        damagePlayer(
          dmg,
          isUltimate
            ? `💥 超過限時！${state.activeLabel || '敵方'} 大絕招重擊 -${dmg} HP！`
            : `⚡ ${state.activeLabel || '敵方'} 主動隨機攻擊 -${dmg} HP！`
        );
        if (!state.locked && state.hp > 0) scheduleEnemyActiveAttack();
      });
    }
  }, 100);
}

// === 敵人頭頂出現 +N EXP，飄飛至我方經驗值條並閃動！ ===
function flyExpToHud(amount, onArrive) {
  const start = arena.getEnemyHeadScreenPos();
  const expBox = $('hud-exp-box');
  const rect = expBox.getBoundingClientRect();
  const targetX = rect.left + rect.width * 0.5;
  const targetY = rect.top + rect.height * 0.5;

  const orb = document.createElement('div');
  orb.className = 'exp-fly-orb';
  orb.textContent = `+${amount} EXP`;
  orb.style.left = `${start.x}px`;
  orb.style.top = `${start.y}px`;
  document.body.appendChild(orb);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      orb.style.left = `${targetX}px`;
      orb.style.top = `${targetY}px`;
      orb.style.transform = 'translate(-50%, -50%) scale(0.75)';
    });
  });

  setTimeout(() => {
    orb.remove();
    sfx.expOrb();
    expBox.classList.add('exp-flash');
    setTimeout(() => expBox.classList.remove('exp-flash'), 480);
    onArrive?.();
  }, 880);
}

function updateHUD() {
  const evo = getEvo();
  const chap = getChapter();
  const tpl = state.activeTemplate || ENEMY_TEMPLATES.bad_slime_blue;

  $('hud-form').textContent = `⭐ ${evo.name}`;
  $('hud-hp').textContent = `${Math.max(0, state.hp)} / ${state.maxHp}`;
  $('hud-atk').textContent = state.atk;
  $('hud-potions').textContent = state.potions;
  $('hud-hp-bar').style.width = `${Math.max(0, (state.hp / state.maxHp) * 100)}%`;

  $('hud-exp-text').textContent = evo.nextExp ? `${state.exp} / ${evo.nextExp}` : `${state.exp} (MAX)`;
  $('hud-exp-bar').style.width = evo.nextExp ? `${Math.min(100, (state.exp / evo.nextExp) * 100)}%` : '100%';
  $('hud-special-hint').textContent = evo.specialDesc;

  $('hud-chapter').textContent = chap.name.split('・')[0];
  $('hud-stage').textContent = `${state.encounterIndex + 1} / ${chap.encounters.length}`;

  const stEl = $('hud-streak');
  if (state.streakCorrect >= 2) {
    stEl.textContent = `連對 x${state.streakCorrect}`;
    stEl.classList.remove('hidden');
  } else {
    stEl.classList.add('hidden');
  }

  $('btn-toggle-mode').textContent = state.mode === 'voice' ? '🔊 切聽音選字' : '🎤 切口語辨識';
  $('voice-dock').classList.toggle('hidden', state.mode !== 'voice');
  $('choice-dock').classList.toggle('hidden', state.mode !== 'choice');

  if (state.vampireBatsLeft > 0) {
    $('enemy-name').textContent = `🦇 吸血鬼分裂蝙蝠（剩 ${state.vampireBatsLeft} 隻）`;
    $('enemy-hp-text').textContent = `剩餘蝙蝠 ${state.vampireBatsLeft} / 5`;
    $('enemy-hp-bar').style.width = `${(state.vampireBatsLeft / 5) * 100}%`;
  } else {
    $('enemy-name').textContent = state.activeLabel || tpl.name;
    $('enemy-hp-text').textContent = `HP ${Math.max(0, state.enemyHp)} / ${state.enemyMaxHp}`;
    $('enemy-hp-bar').style.width = `${Math.max(0, (state.enemyHp / state.enemyMaxHp) * 100)}%`;
  }
  $('enemy-tier').textContent = tpl.tier;
  $('enemy-atk-text').textContent = `ATK ${tpl.atk} ｜ EXP +${tpl.xp * state.activeCount}`;

  const tags = [];
  if (state.evoIndex >= 3) tags.push('<span class="status-chip">🔥 地龍進階戰：主動突襲＋相近字干擾</span>');
  if (state.enemySummonInterval) tags.push('<span class="status-chip">🌀 敵方召喚陣啟動中！</span>');
  if (state.allySummonInterval) tags.push('<span class="status-chip vine">✨ 我方召喚陣圍攻中！</span>');
  if (state.enemyFrozenTurns > 0) tags.push('<span class="status-chip freeze">❄️ 冰龍凍結</span>');
  $('enemy-status-tags').innerHTML = tags.join('');

  const lightDock = $('light-dragon-dock');
  const lightBtn = $('btn-summon-light');
  if (evo.canSummonLightDragon) {
    lightDock.classList.remove('hidden');
    const ready = state.lightCharge >= 4;
    lightBtn.disabled = !ready || state.locked;
    lightBtn.classList.toggle('ready', ready);
    $('light-charge-text').textContent = ready ? '✨ 點擊召喚！' : `集氣 ${state.lightCharge} / 4`;
  } else {
    lightDock.classList.add('hidden');
  }
}

function nextWord() {
  if (!state.words.length) return;
  if (state.deckChapterIdx !== state.chapterIndex || state.chapterDeck.length === 0) {
    const wrongNames = (state.vocabLog.wrong || []).map((x) => x.word || x);
    state.chapterDeck = getChapterWordPool(state.words, state.chapterIndex, wrongNames, state.recentWords);
    state.deckChapterIdx = state.chapterIndex;
  }
  const w = state.chapterDeck.shift();
  state.currentWord = w;
  state.recentWords.push(w.word.toLowerCase());
  if (state.recentWords.length > 60) state.recentWords.shift();
  markWordAsked(w.word);

  // 若老師於首頁選擇「聽音點選模式」，判讀區不出現英文單字拼字，改為聽音辨字！
  if (state.isListeningMode) {
    $('q-word').textContent = '🔊 聽音辨字';
    $('q-meaning').textContent = `中文提示：${w.meaning}`;
    $('q-phonetic').textContent = '';
  } else {
    $('q-word').textContent = w.word;
    $('q-meaning').textContent = w.meaning;
    $('q-phonetic').textContent = w.phonetic || '';
  }
  $('q-hint').textContent = `💡 提示：${w.hint || '聽發音再選一次喔！'}`;
  $('q-hint').classList.add('hidden');

  const grid = $('choice-grid');
  grid.innerHTML = '';
  // 進化成地龍（evoIndex >= 3）後啟用「相近字干擾選項」；其餘動態從 330 字庫抽全新干擾項！
  const opts = state.evoIndex >= 3
    ? buildConfusableChoices(w, state.words, 4)
    : buildFreshChoices(w, state.words, 4);
  opts.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice-btn';
    b.textContent = opt;
    b.addEventListener('click', () => {
      if (state.locked) return;
      if (checkAnswerMatch([opt], [w.word, ...(w.acceptKeywords || [])], 0.95)) {
        b.classList.add('correct');
        onAnswerCorrect(opt);
      } else {
        b.classList.add('wrong');
        b.disabled = true;
        onAnswerWrong([opt]);
      }
    });
    grid.appendChild(b);
  });

  setTimeout(() => speakText(w.word, 'en-US'), 240);
}

async function loadEncounter(chapIdx, encIdx, overrideTemplateId = null) {
  clearStageTimers();
  state.chapterIndex = chapIdx;
  state.encounterIndex = encIdx;
  state.streakWrong = 0;
  state.vampireSplitDone = false;
  state.vampireBatsLeft = 0;
  state.enemyFrozenTurns = 0;
  state.locked = false;

  const chap = getChapter();
  let enc = chap.encounters[encIdx];

  // 若切換到不同關卡，強制重抽本關專屬全新字詞卡！
  if (state.deckChapterIdx !== chapIdx) {
    state.chapterDeck = [];
    state.deckChapterIdx = -1;
    if (encIdx === 0) {
      showToast(`🗺️ 進入【${chap.name}】！已載入本關全新字詞卡！`);
    }
  }

  // 魔王進化條件（無彈窗干擾！未達進化形態前自動派出本關巡邏小怪練等，一進化達標立刻現身迎戰魔王！）
  if (!overrideTemplateId && enc.requireEvoIndex !== undefined && state.evoIndex < enc.requireEvoIndex) {
    const mobPool = chap.encounters.filter((e) => e.requireEvoIndex === undefined);
    if (mobPool.length > 0) {
      enc = mobPool[Math.floor(Math.random() * mobPool.length)];
      // 保持 encounterIndex 在魔王前一格，等打倒巡邏小怪並進化達標後就會自動推進至魔王！
      state.encounterIndex = Math.max(0, encIdx - 1);
    }
  }

  const tpl = overrideTemplateId ? ENEMY_TEMPLATES[overrideTemplateId] : ENEMY_TEMPLATES[enc.template];
  const count = overrideTemplateId ? 1 : (enc.count || 1);
  state.activeTemplate = tpl;
  state.activeCount = count;
  state.activeLabel = overrideTemplateId ? `復仇・${tpl.name}` : (enc.label || tpl.name);
  state.enemyMaxHp = tpl.hp * count;
  state.enemyHp = state.enemyMaxHp;

  if (state.bgmOn) sfx.startBGM(tpl.isBoss ? 'boss' : 'battle');

  // 最終關（第 6 關）：先演出暗黑龍水池泡澡戰前過場！
  if (chap.hasDarkBathIntro && encIdx === 0 && !overrideTemplateId) {
    state.locked = true;
    $('screen-battle').classList.remove('active');
    $('dark-bath-overlay').classList.remove('hidden');
    await arena.spawnEncounter(tpl, 1, true, chapIdx, encIdx);
    return;
  }

  updateHUD();
  setSubtitle(`⚔️ ${chap.name}：遭遇【${state.activeLabel}】！`);
  await arena.spawnEncounter(tpl, count, false, chapIdx, encIdx);
  nextWord();
  scheduleEnemyActiveAttack();
}

$('btn-start-dark-boss').addEventListener('click', () => {
  $('dark-bath-overlay').classList.add('hidden');
  $('screen-battle').classList.add('active');
  arena.endBathIntroAndBattle();
  state.locked = false;
  updateHUD();
  setSubtitle('🟣 最終決戰開始！大聲唸出英文單字擊敗暗黑龍！');
  nextWord();
  scheduleEnemyActiveAttack();
});

$('btn-train-more').addEventListener('click', () => {
  $('modal-evo-gate').classList.remove('active');
  // 回到本關第 1 場小怪繼續練等
  loadEncounter(state.chapterIndex, 0);
});

function checkEvolution(onAfterEvolution = null) {
  let evolved = false;
  while (true) {
    const cur = getEvo();
    if (!cur.nextExp || state.exp < cur.nextExp) break;
    if (state.evoIndex + 1 >= PLAYER_EVOLUTIONS.length) break;
    state.exp -= cur.nextExp;
    state.evoIndex += 1;
    const next = getEvo();
    state.maxHp = next.maxHp;
    state.hp = next.maxHp;
    state.atk = next.atk;
    evolved = true;
  }
  if (evolved) {
    const cur = getEvo();
    $('screen-battle').classList.remove('active');
    $('evo-cutscene-overlay').classList.remove('hidden');
    $('evo-dialog-text').textContent = '「喔！我怎麼全身在發光啊！」';
    arena.startEvolutionCutscene(state.evoIndex, cur.name, () => {
      $('evo-cutscene-overlay').classList.add('hidden');
      $('screen-battle').classList.add('active');
      flashFX('evolve-flash', 650);
      popup(`🌟 進化成功！成為【${cur.name}】！`, 'evolve');
      showToast(`🎉 進化成 ${cur.name}（ATK ${cur.atk} / HP ${cur.maxHp}）！`);
      updateHUD();
      onAfterEvolution?.();
    });
    return true;
  }
  updateHUD();
  onAfterEvolution?.();
  return false;
}

$('btn-skip-evo').addEventListener('click', () => {
  arena.finishEvolutionCutscene();
});

function damageEnemy(amount, label = null) {
  if (state.vampireBatsLeft > 0) {
    state.vampireBatsLeft = Math.max(0, state.vampireBatsLeft - 1);
    arena.removeOneSplitBat();
    popup(label || '🦇 擊落 1 隻蝙蝠！', 'dmg');
    if (state.vampireBatsLeft <= 0) onEncounterCleared();
    else updateHUD();
    return;
  }

  state.enemyHp = Math.max(0, state.enemyHp - amount);
  arena.triggerEnemyHit();
  popup(label || `⚡ -${amount}!`, label ? 'special' : 'dmg');

  // 若為小組怪物（2~3 隻），依剩餘血量比例逐隻擊倒！
  if (state.activeCount > 1 && state.enemyHp > 0) {
    const perUnit = state.activeTemplate.hp;
    const alive = Math.ceil(state.enemyHp / perUnit);
    arena.trimSquadToCount(alive);
  }

  updateHUD();
  if (state.enemyHp <= 0) {
    arena.trimSquadToCount(0);
    onEncounterCleared();
  }
}

function damagePlayer(amount, reason = '') {
  state.hp = Math.max(0, state.hp - amount);
  flashFX('hit-flash', 360);
  popup(`💔 -${amount} HP`, 'hurt');
  if (reason) setSubtitle(reason, 'miss');
  updateHUD();

  if (state.hp <= 0) {
    state.locked = true;
    clearStageTimers();
    if (state.potions > 0) {
      $('revive-desc').textContent = `你目前擁有 ${state.potions} 瓶復活藥水，要立刻使用 1 瓶滿血復活嗎？`;
      $('modal-revive').classList.add('active');
    } else {
      setTimeout(() => { window.location.href = '../gameover_anim/index.html'; }, 1100);
    }
  }
}

$('btn-use-potion').addEventListener('click', () => {
  $('modal-revive').classList.remove('active');
  state.potions = Math.max(0, state.potions - 1);
  state.hp = state.maxHp;
  state.streakWrong = 0;
  state.locked = false;
  clearStageTimers();
  arena.clearEnemySummon();
  sfx.potion();
  flashFX('evolve-flash', 550);
  const enemyLabel = state.activeLabel || state.activeTemplate?.name || '目前怪物';
  showToast(`🧪 原地滿血復活！HP 恢復至 ${state.maxHp}，繼續挑戰【${enemyLabel}】！`);
  setSubtitle(`🧪 使用復活藥水原地復活！直接繼續迎戰【${enemyLabel}】！`, 'success');
  updateHUD();
  nextWord();
  scheduleEnemyActiveAttack();
});

$('btn-give-up').addEventListener('click', () => {
  window.location.href = '../gameover_anim/index.html';
});

function onEncounterCleared() {
  if (state.locked) return;
  state.locked = true;
  clearStageTimers();
  arena.clearEnemySummon();
  arena.clearAllySummon();

  const tpl = state.activeTemplate;
  const gainedXp = tpl.xp * state.activeCount;
  sfx.victory();

  // 敵方頭上出現 +N EXP 並飄飛進我方 EXP 條閃動！（若觸發進化，先播完 15 秒進化動畫再沿路前進！）
  flyExpToHud(gainedXp, () => {
    state.exp += gainedXp;
    checkEvolution(() => {
      const chap = getChapter();
      setSubtitle('👣 勇者沿著冒險道路跳躍前進，前往下一個景色…', 'success');

      arena.playRoadTravel(() => {
        if (state.encounterIndex + 1 < chap.encounters.length) {
          loadEncounter(state.chapterIndex, state.encounterIndex + 1);
        } else {
          sfx.stageClear();
          // 記錄已過關關卡，讓世界大地圖該關亮起「黃色光圈」供學生隨時回去複習！
          try {
            const cleared = JSON.parse(localStorage.getItem('monster_cleared_chapters') || '[]');
            const set = new Set(Array.isArray(cleared) ? cleared.map(Number) : []);
            set.add(state.chapterIndex);
            localStorage.setItem('monster_cleared_chapters', JSON.stringify([...set]));
          } catch {}
          if (state.chapterIndex + 1 >= CHAPTERS.length) {
            setTimeout(() => { window.location.href = '../ending_anim/index.html'; }, 700);
          } else {
            state.potions += 1;
            const villagePayload = {
              evoIndex: state.evoIndex,
              hp: state.maxHp,
              maxHp: state.maxHp,
              atk: state.atk,
              exp: state.exp,
              potions: state.potions,
              clearedChapterIndex: state.chapterIndex,
              nextChapterIndex: state.chapterIndex + 1,
              lightCharge: state.lightCharge,
              vocabLog: state.vocabLog,
              mode: state.mode,
            };
            sessionStorage.setItem('monster_village_state', JSON.stringify(villagePayload));
            try { localStorage.setItem('monster_latest_progress', JSON.stringify(villagePayload)); } catch {}
            showToast('🏆 過關！獲得 🧪 復活藥水 +1，前往和平村莊！');
            setTimeout(() => { window.location.href = '../village/index.html'; }, 1050);
          }
        }
      });
    });
  });
}

function onAnswerCorrect(heardText) {
  if (state.locked) return;
  stopSpeaking();
  voice.stop(false);
  setMicUI(false);

  const w = state.currentWord;
  state.vocabLog.correct.push({ word: w.word, meaning: w.meaning, at: new Date().toISOString() });
  state.streakCorrect += 1;
  state.streakWrong = 0;

  // 若敵方正在蓄力隨機突襲或大絕招，答對立刻打斷並重新排程！
  if (state.ultActive) {
    cancelEnemyUltimate(true);
    scheduleEnemyActiveAttack();
  }

  if (state.enemySummonInterval) {
    clearInterval(state.enemySummonInterval);
    state.enemySummonInterval = null;
    arena.clearEnemySummon();
    showToast('✨ 英文魔法驅散了敵方召喚陣！');
  }

  const evo = getEvo();
  if (evo.canSummonLightDragon && state.lightCharge < 4) state.lightCharge += 1;

  const tpl = state.activeTemplate;
  if (tpl.canSplitToBats && !state.vampireSplitDone) {
    state.vampireSplitDone = true;
    state.vampireBatsLeft = 5;
    arena.splitVampireIntoFiveBats();
    setSubtitle('🦇 吸血鬼發動閃避！我方攻擊無效並分裂成 5 隻蝙蝠！快逐一擊落！', 'miss');
    popup('🦇 分裂 5 蝙蝠！', 'special');
    updateHUD();
    setTimeout(() => { if (!state.locked) nextWord(); }, 900);
    return;
  }

  const sp = evo.specialTrigger;
  const triggerSpecial = sp && state.streakCorrect > 0 && (state.streakCorrect % sp.streak === 0);
  setSubtitle(`✅ 辨識成功「${heardText}」！${triggerSpecial ? `發動【${sp.name}】！` : '發射魔法攻擊！'}`, 'success');

  arena.firePlayerBolt(triggerSpecial ? 0xfacc15 : 0x38bdf8, triggerSpecial, () => {
    if (triggerSpecial && state.vampireBatsLeft === 0) {
      sfx.special();
      if (sp.type === 'half_hp') {
        // 對一般小怪可直接減半；對中魔王／大魔王則造成 25% 剩餘血量（或 2 倍攻擊）重擊，避免魔王摸兩下就秒殺！
        const dmg = tpl.isBoss
          ? Math.max(state.atk * 2, Math.ceil(state.enemyHp * 0.25))
          : Math.max(state.atk, Math.ceil(state.enemyHp / 2));
        damageEnemy(dmg, `${sp.name} -${dmg}!`);
      } else if (sp.type === 'freeze_hit') {
        state.enemyFrozenTurns = 1;
        damageEnemy(state.atk, `❄️ 凍結吐息 -${state.atk}!`);
      } else if (sp.type === 'vine_dot_5s') {
        damageEnemy(state.atk, `${sp.name}!`);
        startEnemyDot(5, 1, '🌿 藤蔓纏繞 -1');
      } else if (sp.type === 'burn_freeze_5s') {
        state.enemyFrozenTurns = 1;
        const perSec = Math.max(1, Math.ceil(state.enemyHp / 2 / 5));
        startEnemyDot(5, perSec, `🔥 燃燒 -${perSec}`);
      } else if (sp.type === 'ally_summon_circle') {
        damageEnemy(state.atk);
        arena.activateAllySummon();
        if (!state.allySummonInterval) {
          state.allySummonInterval = setInterval(() => {
            if (state.locked || state.enemyHp <= 0) { clearInterval(state.allySummonInterval); state.allySummonInterval = null; return; }
            damageEnemy(1, '✨ 友軍雜兵 -1');
          }, 1200);
        }
      }
    } else {
      damageEnemy(state.atk);
    }

    if (!state.locked) setTimeout(() => { if (!state.locked) nextWord(); }, 720);
  });
}

function startEnemyDot(seconds, dmgPerSec, label) {
  let left = seconds;
  const iv = setInterval(() => {
    left -= 1;
    if (state.locked || state.enemyHp <= 0 || left < 0) { clearInterval(iv); return; }
    damageEnemy(dmgPerSec, label);
  }, 1000);
  state.dotTimers.push(iv);
}

function onAnswerWrong(transcripts) {
  if (state.locked) return;
  const w = state.currentWord;
  state.vocabLog.wrong.push({ word: w.word, heard: transcripts[0] || '', at: new Date().toISOString() });
  state.streakCorrect = 0;
  state.streakWrong += 1;

  if (state.enemyFrozenTurns > 0) {
    state.enemyFrozenTurns -= 1;
    setSubtitle(`❄️ 敵方被凍結無法反擊！請再唸一次「${w.word}」`, 'miss');
    updateHUD();
    return;
  }

  const tpl = state.activeTemplate;
  const rule = tpl.specialRule || {};
  const heardText = transcripts[0] ? `聽到「${transcripts[0]}」` : '沒聽清楚';

  if (state.streakWrong >= 4 && rule.wrong4) {
    arena.activateEnemySummon(tpl.isDarkBoss ? 0xd946ef : 0xf97316);
    popup(rule.wrong4.name, 'hurt');
    setSubtitle(`❌ ${heardText}！${rule.wrong4.desc}`, 'miss');
    if (!state.enemySummonInterval) {
      state.enemySummonInterval = setInterval(() => {
        if (state.locked || state.hp <= 0) return;
        damagePlayer(1, '🌀 召喚陣雜兵襲擊！快答對英文單字解除！');
      }, 4200);
    }
    updateHUD();
    return;
  }

  if (state.streakWrong === 3 && rule.wrong3) {
    const dmg = rule.wrong3.type === 'half_hp' ? Math.max(1, Math.ceil(state.hp / 2)) : 3;
    arena.fireEnemyBolt(tpl.isDarkBoss ? 0x9333ea : 0xef4444, () => {
      popup(rule.wrong3.name, 'hurt');
      damagePlayer(dmg, `❌ ${heardText}！${rule.wrong3.desc}`);
    });
    return;
  }

  if (state.streakWrong === 2 && rule.wrong2) {
    const dmg = rule.wrong2.type === 'half_hp' ? Math.max(1, Math.ceil(state.hp / 2)) : 2;
    arena.fireEnemyBolt(0xf97316, () => {
      popup(rule.wrong2.name, 'hurt');
      damagePlayer(dmg, `❌ ${heardText}！${rule.wrong2.desc}`);
    });
    return;
  }

  const baseDmg = state.evoIndex === 0 ? 1 : Math.min(tpl.atk, Math.max(1, Math.ceil(state.maxHp * 0.35)));
  arena.fireEnemyBolt(0xef4444, () => {
    damagePlayer(baseDmg, `❌ ${heardText}（正確是 ${w.word}）！${tpl.name} 反擊 -${baseDmg} HP！`);
  });
}

$('btn-summon-light').addEventListener('click', async () => {
  if (state.locked || state.lightCharge < 4) return;
  state.lightCharge = 0;
  updateHUD();
  showToast('🐉✨ 光龍降臨支援！施放聖光裁決！');
  await arena.summonLightDragonAssist(() => {
    const lightDmg = Math.max(15, Math.ceil(state.enemyHp * 0.45));
    damageEnemy(lightDmg, `✨ 光龍聖光裁決 -${lightDmg}!`);
    state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * 0.3));
    updateHUD();
  });
});

async function triggerSave() {
  const evo = getEvo();
  const res = await saveGameProgress({
    studentProfile,
    vocabLog: state.vocabLog,
    characterStats: {
      evoIndex: state.evoIndex,
      formId: evo.id,
      formName: evo.name,
      hp: state.hp,
      maxHp: state.maxHp,
      atk: state.atk,
      exp: state.exp,
      potions: state.potions,
      chapterIndex: state.chapterIndex,
      stageIndex: state.chapterIndex,
      lightCharge: state.lightCharge,
    },
  });
  showToast(res.savedToDisk ? `💾 已存檔至 ${res.folder}` : `💾 已儲存至本機快取`);
}
$('btn-save').addEventListener('click', triggerSave);

$('btn-bgm').addEventListener('click', () => {
  state.bgmOn = !state.bgmOn;
  sfx.setMuted(!state.bgmOn);
  if (state.bgmOn) sfx.startBGM(state.activeTemplate?.isBoss ? 'boss' : 'battle');
  $('btn-bgm').textContent = state.bgmOn ? '🎵 音樂：開' : '🔇 音樂：關';
});

// 放棄鍵（快要上課時一鍵靜音結束，立刻刷回無音樂首頁待機！）
$('btn-quit-silent')?.addEventListener('click', () => {
  state.locked = true;
  clearStageTimers();
  voice.stop(false);
  stopSpeaking();
  sfx.setMuted(true);
  sfx.stopBGM();
  window.location.href = '../story_home/index.html?silent=1';
});

function setMicUI(recording) {
  $('btn-mic').classList.toggle('recording', recording);
  $('mic-btn-label').textContent = recording ? '點擊提前送出' : '點我唸單字';
  if (!recording) $('mic-timer-bar').style.width = '0%';
  arena.wandCharging = recording;
}

$('btn-mic').addEventListener('click', () => {
  if (state.locked || !state.currentWord) return;
  const w = state.currentWord;
  if (voice.isRecording) { voice.stop(true, (t) => finishVoice(w, t)); return; }
  stopSpeaking();
  sfx.micOn();
  setMicUI(true);
  setSubtitle(`🔴 收音中…請唸出「${w.word}」`, 'listening');

  const isMobileMic = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const baseThresh = getChapter().speechThreshold ?? 0.70;
  const effThresh = isMobileMic ? Math.max(0.60, baseThresh - 0.08) : baseThresh;
  const acceptList = [w.word, ...(w.acceptKeywords || [])];

  voice.start({
    lang: 'en-US',
    maxMs: 6500,
    quickMatchFn: (alts) => checkAnswerMatch(alts, acceptList, effThresh),
    onInterim: (txt) => { if (txt) setSubtitle(`🎤 即時字幕：「${txt}」`, 'listening'); },
    onTick: (pct) => { $('mic-timer-bar').style.width = `${pct}%`; },
    onFinish: (t) => finishVoice(w, t),
    onError: (msg) => { setMicUI(false); setSubtitle(msg, 'miss'); },
  });
});

function finishVoice(w, transcripts) {
  setMicUI(false);
  if (!transcripts.length) { setSubtitle('沒聽到聲音喔，請靠近麥克風再試一次，或點右上角「🔊 切聽音選字」！', 'miss'); return; }
  const isMobileMic = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const baseThresh = getChapter().speechThreshold ?? 0.70;
  const threshold = isMobileMic ? Math.max(0.60, baseThresh - 0.08) : baseThresh;
  if (checkAnswerMatch(transcripts, [w.word, ...(w.acceptKeywords || [])], threshold)) {
    onAnswerCorrect(transcripts[0]);
  } else {
    onAnswerWrong(transcripts);
  }
}

$('btn-hear-word').addEventListener('click', () => { if (state.currentWord) speakText(state.currentWord.word, 'en-US'); });
$('btn-hint').addEventListener('click', () => $('q-hint').classList.toggle('hidden'));
$('btn-toggle-mode').addEventListener('click', () => {
  voice.stop(false); setMicUI(false);
  const toListening = state.mode === 'voice';
  state.mode = toListening ? 'choice' : 'voice';
  state.isListeningMode = toListening;
  // 立即更新題目區顯示：切到聽音選字時隱藏英文拼字並重播發音！
  if (state.currentWord) {
    const w = state.currentWord;
    if (state.isListeningMode) {
      $('q-word').textContent = '🔊 聽音辨字';
      $('q-meaning').textContent = `中文提示：${w.meaning}`;
      $('q-phonetic').textContent = '';
      setSubtitle('🔊 已切換為【聽音選字模式】！聽發音選出正確英文單字！');
      speakText(w.word, 'en-US');
    } else {
      $('q-word').textContent = w.word;
      $('q-meaning').textContent = w.meaning;
      $('q-phonetic').textContent = w.phonetic || '';
      setSubtitle('🎤 已切換為【口語辨識模式】！點擊麥克風大聲唸出單字！');
    }
  }
  updateHUD();
});

// === 3. 語音測試 ===
let vtData = null;
let vtIdx = 0;

function renderVoiceTestItem() {
  const item = vtData.items[vtIdx];
  $('vt-word').textContent = item.word;
  $('vt-meaning').textContent = `${item.meaning} ${item.phonetic || ''}`;
  $('vt-subtitle').className = 'subtitle-box';
  $('vt-subtitle').textContent = `測試題 ${vtIdx + 1}/${vtData.items.length}：請點擊麥克風唸出「${item.word}」`;
  $('vt-timer-bar').style.width = '0%';
}

function enterBattle(mode = 'voice', resumeObj = null) {
  voice.stop(false);
  sfx.ensure();
  state.mode = mode;
  $('screen-voicetest').classList.remove('active');
  $('screen-battle').classList.add('active');

  if (resumeObj) {
    state.evoIndex = Math.min(PLAYER_EVOLUTIONS.length - 1, resumeObj.evoIndex || 0);
    const evo = getEvo();
    state.maxHp = resumeObj.maxHp || evo.maxHp;
    state.hp = Math.max(1, resumeObj.hp || state.maxHp);
    state.atk = resumeObj.atk || evo.atk;
    state.exp = resumeObj.exp || 0;
    state.potions = resumeObj.potions || 0;
    state.lightCharge = resumeObj.lightCharge || 0;
    state.vocabLog = resumeObj.vocabLog || { correct: [], wrong: [] };
    arena.setPlayerEvolutionColor(state.evoIndex);
    const nextChap = Math.min(CHAPTERS.length - 1, resumeObj.nextChapterIndex ?? resumeObj.chapterIndex ?? resumeObj.stageIndex ?? 0);
    loadEncounter(nextChap, 0);
  } else {
    loadEncounter(window.__targetStartChapter ?? 0, 0);
  }
}

$('btn-vt-hear').addEventListener('click', () => { if (vtData?.items?.[vtIdx]) speakText(vtData.items[vtIdx].word, 'en-US'); });
$('btn-vt-skip-voice').addEventListener('click', () => enterBattle('voice'));
$('btn-vt-choice').addEventListener('click', () => {
  state.isListeningMode = true;
  enterBattle('choice');
});

$('btn-vt-mic').addEventListener('click', () => {
  if (!vtData?.items?.[vtIdx]) return;
  const item = vtData.items[vtIdx];
  const btn = $('btn-vt-mic');
  if (voice.isRecording) { voice.stop(true, (t) => evalVoiceTest(item, t)); return; }
  sfx.micOn();
  btn.classList.add('recording');
  $('vt-mic-label').textContent = '收音中…';
  $('vt-subtitle').className = 'subtitle-box listening';
  $('vt-subtitle').textContent = `正在聽你唸「${item.word}」…`;

  voice.start({
    lang: item.lang || 'en-US',
    maxMs: (vtData.maxSeconds || 6) * 1000,
    onInterim: (txt) => { if (txt) $('vt-subtitle').textContent = `聽到：「${txt}」`; },
    onTick: (pct) => { $('vt-timer-bar').style.width = `${pct}%`; },
    onFinish: (t) => evalVoiceTest(item, t),
    onError: (msg) => {
      btn.classList.remove('recording');
      $('vt-mic-label').textContent = '再測一次';
      $('vt-subtitle').className = 'subtitle-box miss';
      $('vt-subtitle').textContent = msg;
    },
  });
});

function evalVoiceTest(item, transcripts) {
  const btn = $('btn-vt-mic');
  btn.classList.remove('recording');
  $('vt-timer-bar').style.width = '0%';
  if (checkAnswerMatch(transcripts, [item.word, ...(item.acceptKeywords || [])], 0.70)) {
    sfx.victory();
    $('vt-subtitle').className = 'subtitle-box success';
    $('vt-subtitle').textContent = `✅ 通過！系統聽到「${transcripts[0] || item.word}」`;
    vtIdx += 1;
    if (vtIdx < vtData.items.length) setTimeout(renderVoiceTestItem, 800);
    else setTimeout(() => enterBattle('voice'), 900);
  } else {
    sfx.miss();
    $('vt-mic-label').textContent = '再測一次';
    $('vt-subtitle').className = 'subtitle-box miss';
    $('vt-subtitle').textContent = `聽到「${transcripts[0] || '無聲音'}」，請再靠近一點唸「${item.word}」`;
  }
}

async function init() {
  const [wordsRes, vtRes] = await Promise.all([
    loadGradeVocab(studentProfile.grade),
    fetch('../data/voice_test.json').then((r) => r.json()).catch(() => ({
      title: '語音暖身測試',
      description: '唸出 hello 開始冒險',
      maxSeconds: 6,
      items: [{ word: 'hello', meaning: '你好', acceptKeywords: ['hello', 'hi'] }],
    })),
  ]);
  state.words = wordsRes;
  vtData = vtRes;
  $('vt-title').textContent = vtData.title || '冒險前語音暖身測試';
  $('vt-desc').textContent = vtData.description || '';
  renderVoiceTestItem();

  const params = new URLSearchParams(window.location.search);
  const urlChapRaw = params.get('chapter');
  const urlChap = (urlChapRaw !== null && !Number.isNaN(Number(urlChapRaw)))
    ? Math.max(0, Math.min(CHAPTERS.length - 1, Number(urlChapRaw)))
    : null;

  // 從村莊返回進入下一關（同時支援 sessionStorage、localStorage 與 URL ?chapter=N，重整也不掉回第一關！）
  if (params.get('from') === 'village') {
    const raw = sessionStorage.getItem('monster_village_resume') || localStorage.getItem('monster_latest_progress');
    if (raw) {
      const data = JSON.parse(raw);
      if (urlChap !== null) data.nextChapterIndex = urlChap;
      const playMode = state.isListeningMode ? 'choice' : (data.mode || 'voice');
      enterBattle(playMode, data);
      return;
    }
    if (urlChap !== null) {
      enterBattle(state.isListeningMode ? 'choice' : 'voice', { nextChapterIndex: urlChap });
      return;
    }
  }
  // 從首頁呼喚存檔進來
  const pending = consumePendingLoadSave();
  if (params.get('load') === '1' && pending?.character_stats) {
    enterBattle(state.isListeningMode ? 'choice' : 'voice', { ...pending.character_stats, vocabLog: pending.vocab_log });
    return;
  }

  // 若從世界大地圖指定關卡進入 (?chapter=N)
  if (urlChap !== null) {
    const isFresh = params.get('new') === '1';
    const savedRaw = isFresh ? null : localStorage.getItem('monster_latest_progress');
    const savedProgress = savedRaw ? (() => { try { return JSON.parse(savedRaw); } catch { return null; } })() : null;
    if (state.isListeningMode) {
      enterBattle('choice', { ...(savedProgress || {}), nextChapterIndex: urlChap });
    } else {
      // 口語辨識模式：記住目標關卡，語音測試通過後直接進該關！
      state.chapterIndex = urlChap;
      window.__targetStartChapter = urlChap;
    }
    return;
  }

  // 若老師在首頁選擇「聽音點選模式」，自動略過語音測試直接進入戰鬥！
  if (state.isListeningMode) {
    enterBattle('choice');
  }
}

init();
