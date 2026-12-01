// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 高精細微體素表情模型庫 & 3D 方塊標題生成器 (shared/voxel-models.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * 高效微體素雕刻器（自動剔除內部相鄰面，將數百個細緻體素合併為單一高效率 Mesh）
 */
class MicroVoxelSculptor {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, hex) {
    if (hex === null || hex === undefined) return;
    this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex);
  }
  del(x, y, z) {
    this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  has(x, y, z) {
    return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  fillBox(x0, y0, z0, x1, y1, z1, colorFn) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
          const c = typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn;
          this.set(x, y, z, c);
        }
      }
    }
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const c = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            this.set(x, y, z, c);
          }
        }
      }
    }
  }
  buildMesh(voxelSize, material) {
    const positions = [], normals = [], colors = [], indices = [];
    const col = new THREE.Color();
    const faces = [
      { d: [ 1, 0, 0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
      { d: [-1, 0, 0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      { d: [ 0, 1, 0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      { d: [ 0,-1, 0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      { d: [ 0, 0, 1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      { d: [ 0, 0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
    ];
    let vCount = 0;
    for (const [key, hex] of this.map.entries()) {
      const [ix, iy, iz] = key.split(',').map(Number);
      col.setHex(hex);
      for (const f of faces) {
        const [dx, dy, dz] = f.d;
        if (this.has(ix + dx, iy + dy, iz + dz)) continue;
        for (const [cx, cy, cz] of f.c) {
          positions.push((ix + cx - 0.5) * voxelSize, (iy + cy - 0.5) * voxelSize, (iz + cz - 0.5) * voxelSize);
          normals.push(dx, dy, dz);
          colors.push(col.r, col.g, col.b);
        }
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

function boxMesh(w, h, d, color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.4,
    metalness: opts.metalness ?? 0.08,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  if (opts.pos) m.position.set(...opts.pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  return m;
}

// 共用標準微體素材質
const VOXEL_STD_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.42,
  metalness: 0.1,
});

// 快取同主題的微體素史萊姆幾何體，確保建立多隻史萊姆依然瞬間完成
const SLIME_GEO_CACHE = new Map();

/**
 * 建立高精細微體素表情史萊姆（支援 normal / smile / angry / shy / pain / ko + 自然眨眼）
 * @param {'blue'|'red'|'mint'|'pink'|'gold'} theme
 */
export function createExpressiveSlime(theme = 'blue') {
  const palettes = {
    blue:       { deep: 0x0284c7, outer: 0x38bdf8, mid: 0x7dd3fc, top: 0xe0f2fe, core: 0x0369a1, iris: 0x0ea5e9, cheek: 0xf472b6, lid: 0x38bdf8 },
    dark_blue:  { deep: 0x0f172a, outer: 0x1e3a8a, mid: 0x1d4ed8, top: 0x3b82f6, core: 0x172554, iris: 0xef4444, cheek: 0x6366f1, lid: 0x1e3a8a, villain: true },
    elder_blue: { deep: 0x0369a1, outer: 0x38bdf8, mid: 0x7dd3fc, top: 0xe0f2fe, core: 0x0284c7, iris: 0x0ea5e9, cheek: 0xf9a8d4, lid: 0x38bdf8, elder: true },
    shop_green: { deep: 0x15803d, outer: 0x22c55e, mid: 0x4ade80, top: 0xdcfce7, core: 0x166534, iris: 0x10b981, cheek: 0xf9a8d4, lid: 0x22c55e, shop: true },
    red:        { deep: 0xb91c1c, outer: 0xef4444, mid: 0xfb7185, top: 0xffe4e6, core: 0x991b1b, iris: 0xf59e0b, cheek: 0xfde047, lid: 0xef4444, crown: true },
    mint:       { deep: 0x059669, outer: 0x34d399, mid: 0x6ee7b7, top: 0xd1fae5, core: 0x047857, iris: 0x10b981, cheek: 0xf9a8d4, lid: 0x34d399 },
    pink:       { deep: 0xdb2777, outer: 0xf472b6, mid: 0xf9a8d4, top: 0xfce7f3, core: 0xbe185d, iris: 0xec4899, cheek: 0xfb7185, lid: 0xf472b6 },
    gold:       { deep: 0xd97706, outer: 0xfbbf24, mid: 0xfde047, top: 0xfef9c3, core: 0xb45309, iris: 0xf59e0b, cheek: 0xfb7185, lid: 0xfbbf24 },
  };
  const pal = palettes[theme] || palettes.blue;

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // 高精細微體素圓潤果凍外殼（18×14×18 雕刻）
  if (!SLIME_GEO_CACHE.has(theme)) {
    const vb = new MicroVoxelSculptor();
    const vs = 0.085;
    for (let y = 0; y <= 13; y++) {
      // 底部略寬、頂部圓潤收攏的水滴果凍輪廓
      const ny = y / 13;
      const rBase = Math.sin(Math.pow(ny, 0.72) * Math.PI * 0.88 + 0.28) * 8.6;
      const rFlare = y <= 2 ? (2 - y) * 0.45 : 0;
      const r = Math.max(1.2, rBase + rFlare);
      for (let x = -9; x <= 9; x++) {
        for (let z = -9; z <= 9; z++) {
          const d = Math.hypot(x, z);
          if (d <= r) {
            // 表面高光與自然垂直漸層
            let col = pal.outer;
            if (y <= 2) col = pal.deep;
            else if (y >= 10) col = pal.top;
            else if (y >= 7) col = pal.mid;
            // 左上方白色果凍光澤點
            if (x >= -5 && x <= -2 && y >= 9 && y <= 11 && z >= 3 && z <= 6) {
              col = 0xffffff;
            }
            vb.set(x, y, z, col);
          }
        }
      }
    }
    // 頭頂可愛小水滴凸起
    vb.set(0, 14, 0, pal.top);
    vb.set(0, 15, 0, 0xffffff);

    const jellyMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
    });
    const built = vb.buildMesh(vs, jellyMat);
    built.position.y = vs * 0.5;
    SLIME_GEO_CACHE.set(theme, { geo: built.geometry, mat: jellyMat, yOff: vs * 0.5 });
  }

  const cached = SLIME_GEO_CACHE.get(theme);
  const shellMesh = new THREE.Mesh(cached.geo, cached.mat);
  shellMesh.position.y = cached.yOff;
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  body.add(shellMesh);

  // 內部發光果凍核心
  const core = boxMesh(0.56, 0.40, 0.56, pal.core, {
    pos: [0, 0.44, 0],
    emissive: pal.core,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    castShadow: false,
  });
  body.add(core);

  // 紅史萊姆附帶精細金冠
  if (pal.crown) {
    const crown = new THREE.Group();
    crown.position.set(0, 1.24, 0);
    crown.add(boxMesh(0.46, 0.11, 0.46, 0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.3 }));
    [[-0.18, 0.12, 0.18], [0.18, 0.12, 0.18], [0, 0.16, 0.18], [-0.18, 0.12, -0.18], [0.18, 0.12, -0.18]].forEach(([x, y, z]) => {
      crown.add(boxMesh(0.10, 0.16, 0.10, 0xfef08a, { pos: [x, y, z], emissive: 0xfacc15, emissiveIntensity: 0.55 }));
    });
    body.add(crown);
  }
  // 村長大隻善良藍史萊姆：慈祥白鬍子＋村長暖帽
  if (pal.elder) {
    body.add(boxMesh(0.86, 0.12, 0.86, 0xb45309, { pos: [0, 1.22, 0] }));
    body.add(boxMesh(0.56, 0.24, 0.56, 0xd97706, { pos: [0, 1.38, 0] }));
    body.add(boxMesh(0.60, 0.08, 0.60, 0xfacc15, { pos: [0, 1.30, 0] }));
    body.add(boxMesh(0.44, 0.14, 0.10, 0xf8fafc, { pos: [0, 0.34, 0.78] }));
    body.add(boxMesh(0.28, 0.12, 0.10, 0xf1f5f9, { pos: [0, 0.23, 0.78] }));
  }
  // 存檔商店綠色史萊姆：可愛店員小紅帽＋金色領結
  if (pal.shop) {
    body.add(boxMesh(0.58, 0.14, 0.58, 0xf59e0b, { pos: [0, 1.24, 0] }));
    body.add(boxMesh(0.32, 0.12, 0.08, 0xef4444, { pos: [0, 0.22, 0.76] }));
  }

  // === 精細表情臉部組件 ===
  const face = new THREE.Group();
  face.position.set(0, 0.52, 0.74);
  body.add(face);

  // 一般靈動大眼（瞳孔＋虹膜光澤＋雙高光）
  const normalEyes = new THREE.Group();
  const eyeL = new THREE.Group(); eyeL.position.set(-0.27, 0.04, 0);
  const eyeR = new THREE.Group(); eyeR.position.set( 0.27, 0.04, 0);
  [eyeL, eyeR].forEach((eg) => {
    eg.add(boxMesh(0.19, 0.25, 0.05, 0x0f172a, { roughness: 0.15, castShadow: false }));
    eg.add(boxMesh(0.13, 0.08, 0.055, pal.iris, { pos: [0, -0.06, 0.008], emissive: pal.iris, emissiveIntensity: 0.35, castShadow: false }));
    eg.add(boxMesh(0.065, 0.065, 0.06, 0xffffff, { pos: [-0.04, 0.065, 0.015], emissive: 0xffffff, emissiveIntensity: 0.7, castShadow: false }));
    eg.add(boxMesh(0.035, 0.035, 0.06, 0xffffff, { pos: [0.045, -0.04, 0.015], emissive: 0xffffff, emissiveIntensity: 0.5, castShadow: false }));
  });
  normalEyes.add(eyeL, eyeR);
  face.add(normalEyes);

  // 自然眨眼眼皮
  const lidL = boxMesh(0.21, 0.02, 0.07, pal.lid, { pos: [-0.27, 0.16, 0.012], castShadow: false });
  const lidR = boxMesh(0.21, 0.02, 0.07, pal.lid, { pos: [ 0.27, 0.16, 0.012], castShadow: false });
  face.add(lidL, lidR);

  // 微笑彎眼 (^ ^)
  const smileEyes = new THREE.Group();
  smileEyes.visible = false;
  [-0.27, 0.27].forEach((x) => {
    smileEyes.add(boxMesh(0.14, 0.048, 0.05, 0x0f172a, { pos: [x - 0.045, 0.06, 0.01], rot: [0, 0,  0.52], castShadow: false }));
    smileEyes.add(boxMesh(0.14, 0.048, 0.05, 0x0f172a, { pos: [x + 0.045, 0.06, 0.01], rot: [0, 0, -0.52], castShadow: false }));
  });
  face.add(smileEyes);

  // 痛苦緊閉眼 (> <)＋冷汗滴（被暗黑龍攻擊逃跑用）
  const painEyes = new THREE.Group();
  painEyes.visible = false;
  painEyes.add(boxMesh(0.16, 0.045, 0.05, 0x0f172a, { pos: [-0.26, 0.09, 0.012], rot: [0, 0, -0.45], castShadow: false }));
  painEyes.add(boxMesh(0.16, 0.045, 0.05, 0x0f172a, { pos: [-0.26, 0.01, 0.012], rot: [0, 0,  0.45], castShadow: false }));
  painEyes.add(boxMesh(0.16, 0.045, 0.05, 0x0f172a, { pos: [ 0.26, 0.09, 0.012], rot: [0, 0,  0.45], castShadow: false }));
  painEyes.add(boxMesh(0.16, 0.045, 0.05, 0x0f172a, { pos: [ 0.26, 0.01, 0.012], rot: [0, 0, -0.45], castShadow: false }));
  painEyes.add(boxMesh(0.08, 0.14, 0.06, 0xbae6fd, { pos: [0.48, 0.22, 0.02], emissive: 0x38bdf8, emissiveIntensity: 0.5, castShadow: false }));
  face.add(painEyes);

  // 暈眩 KO 眼 (X X)
  const koEyes = new THREE.Group();
  koEyes.visible = false;
  [-0.27, 0.27].forEach((x) => {
    koEyes.add(boxMesh(0.20, 0.045, 0.05, 0x0f172a, { pos: [x, 0.04, 0.012], rot: [0, 0,  0.78], castShadow: false }));
    koEyes.add(boxMesh(0.20, 0.045, 0.05, 0x0f172a, { pos: [x, 0.04, 0.012], rot: [0, 0, -0.78], castShadow: false }));
  });
  face.add(koEyes);

  // 生氣眉毛
  const angryBrows = new THREE.Group();
  angryBrows.visible = false;
  angryBrows.add(boxMesh(0.24, 0.055, 0.07, 0x0f172a, { pos: [-0.26, 0.21, 0.02], rot: [0, 0, -0.42], castShadow: false }));
  angryBrows.add(boxMesh(0.24, 0.055, 0.07, 0x0f172a, { pos: [ 0.26, 0.21, 0.02], rot: [0, 0,  0.42], castShadow: false }));
  face.add(angryBrows);

  // 腮紅（害羞時擴大發光）
  const cheekL = boxMesh(0.17, 0.09, 0.05, pal.cheek, { pos: [-0.45, -0.07, 0.01], emissive: pal.cheek, emissiveIntensity: 0.25, castShadow: false });
  const cheekR = boxMesh(0.17, 0.09, 0.05, pal.cheek, { pos: [ 0.45, -0.07, 0.01], emissive: pal.cheek, emissiveIntensity: 0.25, castShadow: false });
  face.add(cheekL, cheekR);

  // 感動淚珠（結局奔回家鄉用）
  const tearDrops = new THREE.Group();
  tearDrops.visible = false;
  [-0.36, 0.36].forEach((x) => {
    tearDrops.add(boxMesh(0.08, 0.13, 0.07, 0xe0f2fe, { pos: [x, -0.05, 0.03], emissive: 0x38bdf8, emissiveIntensity: 0.85, castShadow: false }));
    tearDrops.add(boxMesh(0.06, 0.08, 0.07, 0xbae6fd, { pos: [x * 1.15, -0.16, 0.03], emissive: 0x7dd3fc, emissiveIntensity: 0.75, castShadow: false }));
  });
  face.add(tearDrops);

  // 嘴巴
  const mouthNormal    = boxMesh(0.13, 0.04, 0.05, 0x0f172a, { pos: [0, -0.10, 0.01], castShadow: false });
  const mouthSmile     = boxMesh(0.21, 0.11, 0.05, 0xf43f5e, { pos: [0, -0.11, 0.01], castShadow: false });
  const mouthAngry     = boxMesh(0.20, 0.09, 0.05, 0x7f1d1d, { pos: [0, -0.12, 0.01], castShadow: false });
  const mouthSurprised = boxMesh(0.11, 0.13, 0.05, 0x0f172a, { pos: [0, -0.11, 0.01], castShadow: false });
  mouthSmile.visible = false;
  mouthAngry.visible = false;
  mouthSurprised.visible = false;
  face.add(mouthNormal, mouthSmile, mouthAngry, mouthSurprised);

  // 驚訝挑眉＋頭頂驚嘆號（結局聽到夥伴聲音用）
  const surprisedBrows = new THREE.Group();
  surprisedBrows.visible = false;
  surprisedBrows.add(boxMesh(0.18, 0.045, 0.06, 0x0f172a, { pos: [-0.27, 0.24, 0.02], castShadow: false }));
  surprisedBrows.add(boxMesh(0.18, 0.045, 0.06, 0x0f172a, { pos: [ 0.27, 0.24, 0.02], castShadow: false }));
  surprisedBrows.add(boxMesh(0.10, 0.30, 0.10, 0xfacc15, { pos: [0, 1.05, -0.2], emissive: 0xf59e0b, emissiveIntensity: 0.9, castShadow: false }));
  surprisedBrows.add(boxMesh(0.10, 0.10, 0.10, 0xfacc15, { pos: [0, 0.78, -0.2], emissive: 0xf59e0b, emissiveIntensity: 0.9, castShadow: false }));
  face.add(surprisedBrows);

  let expression = 'normal';
  let blinkPhase = Math.random() * 3.5;

  function setExpression(expr) {
    expression = expr;
    normalEyes.visible     = (expr === 'normal' || expr === 'angry' || expr === 'shy' || expr === 'surprised');
    smileEyes.visible      = (expr === 'smile' || expr === 'tears');
    painEyes.visible       = (expr === 'pain');
    koEyes.visible         = (expr === 'ko');
    angryBrows.visible     = (expr === 'angry');
    surprisedBrows.visible = (expr === 'surprised');
    tearDrops.visible      = (expr === 'tears');

    mouthNormal.visible    = (expr === 'normal' || expr === 'shy');
    mouthSmile.visible     = (expr === 'smile' || expr === 'tears');
    mouthAngry.visible     = (expr === 'angry' || expr === 'ko' || expr === 'pain');
    mouthSurprised.visible = (expr === 'surprised');

    const eyeScale = expr === 'surprised' ? 1.18 : 1.0;
    eyeL.scale.set(eyeScale, eyeScale, 1);
    eyeR.scale.set(eyeScale, eyeScale, 1);

    const cScale = expr === 'shy' ? 1.65 : expr === 'smile' ? 1.25 : 1.0;
    cheekL.scale.set(cScale, cScale, 1);
    cheekR.scale.set(cScale, cScale, 1);
    cheekL.material.emissiveIntensity = expr === 'shy' ? 0.78 : 0.25;
    cheekR.material.emissiveIntensity = expr === 'shy' ? 0.78 : 0.25;

    eyeL.position.y = expr === 'shy' ? 0.0 : 0.04;
    eyeR.position.y = expr === 'shy' ? 0.0 : 0.04;
  }

  function animate(t, dt = 0.016, opts = {}) {
    blinkPhase -= dt;
    let blinkAmt = 0;
    if (blinkPhase <= 0) {
      if (blinkPhase > -0.16) blinkAmt = Math.sin(((0 - blinkPhase) / 0.16) * Math.PI);
      else blinkPhase = 2.2 + Math.random() * 2.6;
    }
    if (expression === 'normal' || expression === 'angry' || expression === 'shy') {
      const h = Math.max(0.02, blinkAmt * 0.26);
      lidL.scale.y = h / 0.02;
      lidR.scale.y = h / 0.02;
      lidL.position.y = 0.16 - h * 0.45;
      lidR.position.y = 0.16 - h * 0.45;
      lidL.visible = blinkAmt > 0.05;
      lidR.visible = blinkAmt > 0.05;
    } else {
      lidL.visible = false;
      lidR.visible = false;
    }

    if (opts.ko) {
      body.scale.set(1.25, 0.58, 1.22);
      body.position.y = 0;
      body.rotation.z = 0.12;
      return;
    }

    const hopSpeed = opts.hopSpeed ?? 4.0;
    const hopHeight = opts.hopHeight ?? 0.40;
    const phase = (t * hopSpeed) + (opts.phaseOffset ?? 0);
    const hop = Math.abs(Math.sin(phase));

    body.position.y = hop * hopHeight;
    body.scale.set(1.07 - hop * 0.11, 0.89 + hop * 0.21, 1.07 - hop * 0.11);

    if (expression === 'shy') body.rotation.z = Math.sin(t * 14) * 0.06;
    else if (expression === 'angry' || expression === 'pain') body.rotation.z = Math.sin(t * 26) * 0.07;
    else body.rotation.z = Math.sin(phase * 0.5) * 0.04;
  }

  setExpression(pal.villain ? 'angry' : pal.elder || pal.shop ? 'smile' : 'normal');
  return { root, body, setExpression, animate };
}

/**
 * 高精細微體素殭屍（綠灰皮膚、破舊藍衣褲、平舉雙臂、紅眼）
 */
export function createExpressiveZombie() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const vb = new MicroVoxelSculptor();
  // 藍長褲雙腿
  vb.fillBox(-3, 0, -2, -1, 9, 2, (x, y) => (y <= 1 ? 0x1e293b : 0x1d4ed8));
  vb.fillBox( 1, 0, -2,  3, 9, 2, (x, y) => (y <= 1 ? 0x1e293b : 0x1d4ed8));
  // 破舊青色上衣
  vb.fillBox(-4, 10, -2, 4, 19, 2, (x, y) => ((x + y) % 5 === 0 ? 0x115e59 : 0x0d9488));
  // 綠灰頭顱
  vb.fillEllipsoid(0, 23, 0, 3.6, 3.6, 3.4, (x, y) => (y >= 25 ? 0x365314 : 0x65a30d));
  body.add(vb.buildMesh(0.068, VOXEL_STD_MAT));

  const eyeL = boxMesh(0.11, 0.09, 0.05, 0xf43f5e, { pos: [-0.13, 1.58, 0.25], emissive: 0xf43f5e, emissiveIntensity: 0.95 });
  const eyeR = boxMesh(0.11, 0.09, 0.05, 0xf43f5e, { pos: [ 0.13, 1.58, 0.25], emissive: 0xf43f5e, emissiveIntensity: 0.95 });
  body.add(eyeL, eyeR);

  // 殭屍平舉雙臂
  const armL = boxMesh(0.22, 0.22, 0.72, 0x4d7c0f, { pos: [-0.42, 1.24, 0.32] });
  const armR = boxMesh(0.22, 0.22, 0.72, 0x4d7c0f, { pos: [ 0.42, 1.24, 0.32] });
  body.add(armL, armR);

  function setExpression(expr) {
    const col = expr === 'angry' ? 0xef4444 : 0xf43f5e;
    eyeL.material.color.setHex(col); eyeR.material.color.setHex(col);
  }
  function animate(t) {
    body.position.y = Math.abs(Math.sin(t * 3.4)) * 0.07;
    body.rotation.z = Math.sin(t * 3.4) * 0.07;
    armL.rotation.x = Math.sin(t * 3.4) * 0.12;
    armR.rotation.x = -Math.sin(t * 3.4) * 0.12;
  }
  return { root, body, setExpression, animate };
}

/**
 * 高精細微體素蝙蝠（毛絨圓身、粉內耳、鋸齒蝙蝠翼、雙獠牙）
 */
export function createExpressiveBat() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const vb = new MicroVoxelSculptor();
  vb.fillEllipsoid(0, 0, 0, 4.2, 3.6, 3.6, (x, y, z) => (z > 2 && y < 0 ? 0x6b21a8 : 0x3b0764));
  vb.fillEllipsoid(0, 4.2, 0.6, 3.5, 3.0, 3.2, 0x4c1d95);
  // 尖耳朵與粉色內耳
  [-2.5, 2.5].forEach((ex) => {
    vb.fillBox(ex - 1, 6, 0, ex + 1, 9, 1, 0x3b0764);
    vb.set(ex, 10, 0, 0x3b0764);
    vb.fillBox(ex, 7, 1, ex, 8, 1, 0xf472b6);
  });
  // 雙獠牙
  vb.set(-1, 2, 4, 0xffffff);
  vb.set( 1, 2, 4, 0xffffff);
  body.add(vb.buildMesh(0.065, VOXEL_STD_MAT));

  const eyeL = boxMesh(0.11, 0.10, 0.05, 0xfacc15, { pos: [-0.12, 0.30, 0.26], emissive: 0xfacc15, emissiveIntensity: 1.0 });
  const eyeR = boxMesh(0.11, 0.10, 0.05, 0xfacc15, { pos: [ 0.12, 0.30, 0.26], emissive: 0xfacc15, emissiveIntensity: 1.0 });
  body.add(eyeL, eyeR);

  // 微體素鋸齒蝙蝠翅膀
  function makeWing(sign) {
    const wg = new THREE.Group();
    wg.position.set(sign * 0.28, 0.12, 0);
    const wv = new MicroVoxelSculptor();
    for (let i = 1; i <= 14; i++) {
      const h = i < 6 ? 5 : i < 11 ? 6 : 4;
      const yTop = Math.round(Math.sin((i / 14) * Math.PI) * 3);
      for (let y = yTop - h; y <= yTop; y++) {
        const isBone = (y === yTop || i === 5 || i === 10);
        wv.set(sign * i, y, 0, isBone ? 0x1e1b4b : 0x581c87);
      }
    }
    wg.add(wv.buildMesh(0.06, VOXEL_STD_MAT));
    return wg;
  }
  const wingL = makeWing(-1);
  const wingR = makeWing(1);
  body.add(wingL, wingR);

  function setExpression(expr) {
    const col = expr === 'angry' ? 0xef4444 : 0xfacc15;
    eyeL.material.color.setHex(col); eyeL.material.emissive.setHex(col);
    eyeR.material.color.setHex(col); eyeR.material.emissive.setHex(col);
  }
  function animate(t) {
    const flap = Math.sin(t * 14) * 0.68;
    wingL.rotation.z = flap;
    wingR.rotation.z = -flap;
    body.position.y = Math.sin(t * 5) * 0.22;
  }
  return { root, body, setExpression, animate };
}

/**
 * 高精細微體素吸血鬼（貴族高領紅裡披風、金扣馬甲、尖髮際線、紅眼獠牙）
 */
export function createExpressiveVampire() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const vb = new MicroVoxelSculptor();
  // 長褲與靴子
  vb.fillBox(-3, 0, -2, -1, 8, 2, (x, y) => (y <= 2 ? 0x09090b : 0x18181b));
  vb.fillBox( 1, 0, -2,  3, 8, 2, (x, y) => (y <= 2 ? 0x09090b : 0x18181b));
  // 燕尾服與深紅馬甲＋金扣
  vb.fillBox(-4, 9, -2, 4, 19, 2, (x, y, z) => {
    if (z === 2 && Math.abs(x) <= 2 && y >= 11 && y <= 18) {
      if (x === 0 && (y === 13 || y === 16)) return 0xfacc15;
      return 0x991b1b;
    }
    if (z === 2 && Math.abs(x) <= 1 && y === 19) return 0xf8fafc; // 白領結
    return 0x18181b;
  });
  // 高領長披風（外黑內紅）
  vb.fillBox(-7, 5, -4, 7, 25, -3, (x, y, z) => (z === -3 ? 0x991b1b : 0x0f172a));
  // 蒼白頭顱與貴族黑髮
  vb.fillEllipsoid(0, 23, 0, 3.6, 3.6, 3.4, (x, y, z) => {
    if (y >= 25 || z <= -2 || (y >= 24 && Math.abs(x) >= 2)) return 0x0f172a;
    if (y === 24 && x === 0 && z >= 2) return 0x0f172a; // 美人尖
    return 0xe2e8f0;
  });
  // 雙獠牙
  vb.set(-1, 21, 3, 0xffffff);
  vb.set( 1, 21, 3, 0xffffff);
  body.add(vb.buildMesh(0.068, VOXEL_STD_MAT));

  const eyeL = boxMesh(0.11, 0.08, 0.05, 0xef4444, { pos: [-0.13, 1.56, 0.25], emissive: 0xef4444, emissiveIntensity: 1.2 });
  const eyeR = boxMesh(0.11, 0.08, 0.05, 0xef4444, { pos: [ 0.13, 1.56, 0.25], emissive: 0xef4444, emissiveIntensity: 1.2 });
  const browL = boxMesh(0.17, 0.045, 0.06, 0x0f172a, { pos: [-0.13, 1.64, 0.26], rot: [0, 0, -0.32] });
  const browR = boxMesh(0.17, 0.045, 0.06, 0x0f172a, { pos: [ 0.13, 1.64, 0.26], rot: [0, 0,  0.32] });
  body.add(eyeL, eyeR, browL, browR);

  const armL = boxMesh(0.22, 0.72, 0.22, 0x18181b, { pos: [-0.46, 1.08, 0.16], rot: [-0.55, 0, 0.15] });
  const armR = boxMesh(0.22, 0.72, 0.22, 0x18181b, { pos: [ 0.46, 1.08, 0.16], rot: [-0.55, 0, -0.15] });
  body.add(armL, armR);

  function setExpression(expr) {
    browL.rotation.z = expr === 'angry' ? -0.48 : -0.25;
    browR.rotation.z = expr === 'angry' ?  0.48 :  0.25;
  }
  function animate(t) {
    body.position.y = Math.sin(t * 2.8) * 0.16;
    armL.rotation.x = -0.55 + Math.sin(t * 3.2) * 0.18;
    armR.rotation.x = -0.55 + Math.cos(t * 3.2) * 0.18;
  }
  return { root, body, setExpression, animate };
}

/**
 * 高精細微體素二足飛龍（鱗片軀幹、雙角龍首、骨翼、尖尾）
 */
export function createExpressiveWyvern() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const vb = new MicroVoxelSculptor();
  // 流線鱗片軀幹與淺色腹甲
  vb.fillEllipsoid(0, 4, 0, 5.2, 4.2, 8.5, (x, y, z, dx, dy) => {
    if (dy < -0.4) return (Math.floor(z / 2) % 2 === 0) ? 0xd9f99d : 0xbef264;
    if (dy > 0.75 && Math.abs(x) <= 1) return 0xfacc15; // 金色背棘
    return 0x16a34a;
  });
  // 頸部與龍首
  vb.fillEllipsoid(0, 9, 8, 3.6, 3.2, 5.0, (x, y, z, dx, dy) => (dy < -0.35 ? 0xbef264 : 0x22c55e));
  // 龍角
  [-2, 2].forEach((hx) => {
    vb.fillBox(hx, 12, 5, hx, 15, 6, 0xfef08a);
    vb.set(hx, 16, 4, 0xf59e0b);
  });
  // 尾巴與尾刺
  for (let i = 0; i < 12; i++) {
    const r = Math.max(1, 3 - Math.floor(i / 4));
    vb.fillBox(-r, 2 - Math.floor(i / 5), -9 - i, r, 4 - Math.floor(i / 5), -9 - i, i % 3 === 0 ? 0x15803d : 0x16a34a);
  }
  vb.fillBox(-1, 2, -22, 1, 4, -21, 0xfacc15);
  // 雙腿與白爪
  [-4, 4].forEach((lx) => {
    vb.fillBox(lx - 1, -2, -2, lx + 1, 2, 1, 0x15803d);
    vb.fillBox(lx - 1, -3, 1, lx + 1, -2, 3, 0xf8fafc);
  });
  body.add(vb.buildMesh(0.085, VOXEL_STD_MAT));

  const eyeL = boxMesh(0.14, 0.14, 0.06, 0xfacc15, { pos: [-0.24, 0.85, 1.05], emissive: 0xf59e0b, emissiveIntensity: 0.9 });
  const eyeR = boxMesh(0.14, 0.14, 0.06, 0xfacc15, { pos: [ 0.24, 0.85, 1.05], emissive: 0xf59e0b, emissiveIntensity: 0.9 });
  body.add(eyeL, eyeR);

  function makeWing(sign) {
    const wg = new THREE.Group();
    wg.position.set(sign * 0.45, 0.52, 0.1);
    const wv = new MicroVoxelSculptor();
    for (let i = 1; i <= 18; i++) {
      const spanZ = i < 10 ? 8 : Math.max(3, 18 - i);
      for (let z = -spanZ; z <= 3; z++) {
        const isBone = (z === 3 || i === 8 || i === 14);
        wv.set(sign * i, 0, z, isBone ? 0x14532d : 0x22c55e);
      }
    }
    wg.add(wv.buildMesh(0.08, VOXEL_STD_MAT));
    return wg;
  }
  const wingL = makeWing(-1);
  const wingR = makeWing(1);
  body.add(wingL, wingR);

  function setExpression(expr) {
    const col = expr === 'angry' ? 0xef4444 : 0xfacc15;
    eyeL.material.color.setHex(col); eyeR.material.color.setHex(col);
  }
  function animate(t) {
    const flap = Math.sin(t * 8.5) * 0.52;
    wingL.rotation.z = flap;
    wingR.rotation.z = -flap;
    body.position.y = Math.sin(t * 3.4) * 0.22;
  }
  return { root, body, setExpression, animate };
}

/**
 * 高精細微體素骷髏戰士（立體肋骨、肩甲、骨劍與徽章盾）
 */
export function createExpressiveSkeleton() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const vb = new MicroVoxelSculptor();
  // 雙腿骨與膝蓋
  [-2, 2].forEach((x) => {
    vb.fillBox(x, 0, 0, x + (x < 0 ? 1 : -1), 10, 1, 0xe2e8f0);
    vb.fillBox(x - 1, 0, 0, x + 1, 1, 2, 0xcbd5e1);
  });
  // 骨盆＋脊椎＋鏤空感肋骨
  vb.fillBox(-3, 10, -1, 3, 12, 1, 0xcbd5e1);
  vb.fillBox(-1, 12, -1, 1, 20, 0, 0xe2e8f0);
  [14, 16, 18].forEach((ry) => {
    vb.fillBox(-4, ry, -1, 4, ry, 2, (x, y, z) => (z === 2 && Math.abs(x) <= 1 ? null : 0xf1f5f9));
  });
  // 鐵肩甲
  vb.fillBox(-6, 18, -2, -4, 21, 2, 0x64748b);
  vb.fillBox( 4, 18, -2,  6, 21, 2, 0x64748b);
  // 精細頭骨（含顴骨與下顎）
  vb.fillEllipsoid(0, 24, 0, 3.6, 3.4, 3.4, 0xf8fafc);
  vb.fillBox(-2, 20, 1, 2, 21, 3, 0xe2e8f0);
  vb.set(-1, 21, 3, 0x0f172a);
  vb.set( 1, 21, 3, 0x0f172a);
  body.add(vb.buildMesh(0.068, VOXEL_STD_MAT));

  const eyeL = boxMesh(0.12, 0.10, 0.06, 0x38bdf8, { pos: [-0.13, 1.66, 0.24], emissive: 0x38bdf8, emissiveIntensity: 1.0 });
  const eyeR = boxMesh(0.12, 0.10, 0.06, 0x38bdf8, { pos: [ 0.13, 1.66, 0.24], emissive: 0x38bdf8, emissiveIntensity: 1.0 });
  body.add(eyeL, eyeR);

  // 右手寬劍＋左手騎士盾
  const armR = new THREE.Group(); armR.position.set(0.42, 1.32, 0.1);
  armR.add(boxMesh(0.12, 0.12, 0.56, 0xe2e8f0, { pos: [0, 0, 0.22] }));
  armR.add(boxMesh(0.28, 0.08, 0.08, 0xfacc15, { pos: [0, 0.08, 0.48] }));
  armR.add(boxMesh(0.10, 0.78, 0.05, 0x94a3b8, { pos: [0, 0.48, 0.48], metalness: 0.65, roughness: 0.25 }));
  body.add(armR);

  const shield = new THREE.Group(); shield.position.set(-0.46, 1.18, 0.34);
  shield.add(boxMesh(0.48, 0.62, 0.08, 0x334155, { metalness: 0.4 }));
  shield.add(boxMesh(0.26, 0.36, 0.10, 0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.3 }));
  body.add(shield);

  function setExpression(expr) {
    const col = expr === 'angry' ? 0xef4444 : 0x38bdf8;
    eyeL.material.color.setHex(col); eyeL.material.emissive.setHex(col);
    eyeR.material.color.setHex(col); eyeR.material.emissive.setHex(col);
  }
  function animate(t) {
    body.position.y = Math.abs(Math.sin(t * 4.0)) * 0.08;
    armR.rotation.x = Math.sin(t * 4.0) * 0.28;
  }
  return { root, body, setExpression, animate };
}

/**
 * 載入 flydragon 的 6 隻微方塊巨龍模型（懶載入）
 */
export async function loadDragonModel(dragonKey) {
  const map = {
    dark:  { path: '../enemies/dragons/dark_dragon/dragon.js',  fn: 'createDarkDragon' },
    earth: { path: '../enemies/dragons/earth_dragon/dragon.js', fn: 'createEarthDragon' },
    wood:  { path: '../enemies/dragons/wood_dragon/dragon.js',  fn: 'createWoodDragon' },
    ice:   { path: '../enemies/dragons/ice_dragon/dragon.js',   fn: 'createBlockIceDragon' },
    fire:  { path: '../enemies/dragons/fire_dragon/dragon.js',  fn: 'createBlockDragon' },
    light: { path: '../enemies/dragons/light_dragon/dragon.js', fn: 'createLightDragon' },
  };
  const info = map[dragonKey] || map.fire;
  const mod = await import(info.path);
  const dragon = mod[info.fn]();

  const shimmerMats = [];
  let shimmerEnabled = (dragonKey === 'dark');
  if (dragonKey === 'dark') {
    dragon.root.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.isMeshStandardMaterial) {
        obj.material = obj.material.clone();
        obj.material.metalness = Math.max(obj.material.metalness || 0, 0.32);
        obj.material.roughness = Math.min(obj.material.roughness || 0.5, 0.38);
        obj.material.emissive = new THREE.Color(0x581c87);
        obj.material.emissiveIntensity = 0.04;
        shimmerMats.push(obj.material);
      }
    });
  }

  let mode = 'idle';
  return {
    root: dragon.root,
    dragon,
    setMode(m) { mode = m; },
    setShimmer(flag) {
      shimmerEnabled = !!flag;
      if (!shimmerEnabled) {
        shimmerMats.forEach((mat) => { mat.emissiveIntensity = 0; });
      }
    },
    setExpression(expr) { mode = expr === 'angry' ? 'roar' : 'idle'; },
    animate(t) {
      dragon.animate(t, mode);
      if (shimmerEnabled && shimmerMats.length > 0) {
        shimmerMats.forEach((mat, i) => {
          // 極微幅自然的深紫鱗片光澤（絕不刺眼詭異閃爍）
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.9);
          mat.emissive.setHex(i % 2 === 0 ? 0x6b21a8 : 0x9d174d);
          mat.emissiveIntensity = 0.03 + pulse * 0.09;
        });
      }
    },
  };
}

/**
 * 魔法召喚陣
 */
export function createSummonCircle(colorHex = 0xd946ef, radius = 3.2) {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const outer = new THREE.Mesh(new THREE.RingGeometry(radius * 0.88, radius, 48), ringMat);
  outer.rotation.x = -Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.55, radius * 0.62, 36), ringMat);
  inner.rotation.x = -Math.PI / 2;
  const starA = new THREE.Mesh(new THREE.RingGeometry(radius * 0.62, radius * 0.85, 3), ringMat);
  starA.rotation.x = -Math.PI / 2;
  const starB = starA.clone();
  starB.rotation.z = Math.PI;
  g.add(outer, inner, starA, starB);

  const runes = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cube = boxMesh(0.22, 0.22, 0.22, colorHex, {
      pos: [Math.cos(a) * radius * 0.92, 0.2, Math.sin(a) * radius * 0.92],
      emissive: colorHex,
      emissiveIntensity: 1.5,
      castShadow: false,
    });
    g.add(cube);
    runes.push({ cube, offset: i * 0.5 });
  }

  return {
    group: g,
    animate(t) {
      g.rotation.y = t * 0.85;
      starB.rotation.z = Math.PI - t * 0.4;
      runes.forEach((r) => {
        r.cube.position.y = 0.25 + ((t * 1.4 + r.offset) % 2.4);
        r.cube.rotation.x = t * 3;
      });
    },
  };
}

/**
 * 發光 3D 方塊天使光圈
 */
export function createAngelHalo() {
  const g = new THREE.Group();
  const blocks = 18;
  const r = 0.62;
  for (let i = 0; i < blocks; i++) {
    const a = (i / blocks) * Math.PI * 2;
    g.add(boxMesh(0.16, 0.10, 0.13, 0xfef08a, {
      pos: [Math.cos(a) * r, 0, Math.sin(a) * r],
      rot: [0, -a, 0],
      emissive: 0xfacc15,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      castShadow: false,
    }));
  }
  return g;
}

/**
 * 程式方塊組成的 3D 立體主標文字
 */
export function createVoxelTitleText(text, opts = {}) {
  const voxelSize = opts.voxelSize ?? 0.058;
  const depth = opts.depth ?? 0.22;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  canvas.width = Math.max(128, text.length * fontSize + 24);
  canvas.height = fontSize + 16;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${fontSize}px "Microsoft JhengHei", "Noto Sans TC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const coords = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (img[(y * canvas.width + x) * 4 + 3] > 110) {
        coords.push([x - canvas.width / 2, (canvas.height / 2) - y]);
      }
    }
  }

  const geo = new THREE.BoxGeometry(voxelSize * 0.96, voxelSize * 0.96, depth);
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.26,
    metalness: 0.18,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.22,
  });
  const inst = new THREE.InstancedMesh(geo, mat, coords.length);
  inst.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const gradientPalette = [0x38bdf8, 0x34d399, 0xfacc15, 0xfb923c, 0xf472b6, 0xa855f7];

  coords.forEach(([cx, cy], idx) => {
    dummy.position.set(cx * voxelSize, cy * voxelSize, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    const t = (cx + canvas.width / 2) / canvas.width;
    const pIdx = Math.min(gradientPalette.length - 1, Math.floor(t * gradientPalette.length));
    color.setHex(gradientPalette[pIdx]);
    if (cy > 2) color.offsetHSL(0, 0, 0.08);
    inst.setColorAt(idx, color);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.add(inst);
  return group;
}
