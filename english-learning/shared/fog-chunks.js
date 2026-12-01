// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 真實大氣遠景柔霧＋依魔王地貌設計的冒險道路與分塊景色系統 (shared/fog-chunks.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { createRollingTerrain, createDenseVoxelForest } from './world-builder.js';

function box(w, h, d, color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.06,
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

// 依各關魔王設計的 6 大地形與冒險路徑主題
export const BIOME_THEMES = [
  {
    // 第 1 關：山野小徑（壞蛋藍史萊姆／紅史萊姆／殭屍）
    id: 'mountain_wilds',
    label: '山野小徑',
    fogHex: 0xd8f2ff, fogNear: 18, fogFar: 50,
    lowColor: 0x4ca952, midColor: 0x5ec062, highColor: 0x82d874,
    roadHex: 0xdec69b, curbHex: 0x94a3b8, trunkColor: 0x6b3e1b,
    leafPalette: [0x15803d, 0x16a34a, 0x22c55e, 0x4ade80, 0x65a30d],
  },
  {
    // 第 2 關：暮光古林道（蝙蝠小組／紅史萊姆）
    id: 'twilight_forest',
    label: '暮光古林道',
    fogHex: 0x2b1d4a, fogNear: 16, fogFar: 46,
    lowColor: 0x1e3f35, midColor: 0x2d5a43, highColor: 0x3f6e58,
    roadHex: 0x5b4b6e, curbHex: 0x7e22ce, trunkColor: 0x3b0764,
    leafPalette: [0x1e3a5f, 0x312e81, 0x115e59, 0x4c1d95],
  },
  {
    // 第 3 關：地龍峽谷遺跡道（中魔王：地龍）
    id: 'earth_canyon_ruins',
    label: '地龍峽谷遺跡道',
    fogHex: 0xfde0b8, fogNear: 17, fogFar: 48,
    lowColor: 0x9a3412, midColor: 0xc27848, highColor: 0xd99b66,
    roadHex: 0xa8a29e, curbHex: 0x78716c, trunkColor: 0x78350f,
    leafPalette: [0x65a30d, 0x84cc16, 0xa16207, 0xb45309],
  },
  {
    // 第 4 關：森龍巨木秘境道（中魔王：森龍）
    id: 'wood_sanctuary',
    label: '森龍巨木秘境道',
    fogHex: 0xcff7df, fogNear: 17, fogFar: 48,
    lowColor: 0x14532d, midColor: 0x166534, highColor: 0x22c55e,
    roadHex: 0x854d0e, curbHex: 0x15803d, trunkColor: 0x451a03,
    leafPalette: [0x14532d, 0x15803d, 0x16a34a, 0x4ade80],
  },
  {
    // 第 5 關：冰火火山熔岩道（冰龍進化／大魔王：火焰龍）
    id: 'volcano_ice',
    label: '冰火火山熔岩道',
    fogHex: 0x2a1628, fogNear: 16, fogFar: 46,
    lowColor: 0x18181b, midColor: 0x27272a, highColor: 0x3f3f46,
    roadHex: 0x52525b, curbHex: 0xf97316, trunkColor: 0x1e1b4b,
    leafPalette: [0x0284c7, 0x38bdf8, 0x991b1b, 0x7c2d12],
  },
  {
    // 第 6 關：水池家鄉決戰道（最終魔王：暗黑龍）
    id: 'dark_pond',
    label: '水池家鄉決戰道',
    fogHex: 0x24113d, fogNear: 18, fogFar: 54,
    lowColor: 0x2d5238, midColor: 0x3f6e49, highColor: 0x4d7c59,
    roadHex: 0x94a3b8, curbHex: 0xd946ef, trunkColor: 0x3b1d47,
    leafPalette: [0x14532d, 0x166534, 0x3b0764, 0x1e3a5f],
  },
];

function buildBiomeChunk(biomeIdx, encounterIdx = 0) {
  const theme = BIOME_THEMES[Math.min(biomeIdx, BIOME_THEMES.length - 1)];
  const g = new THREE.Group();
  const swayProps = [];

  // 1. 起伏丘陵地形（中央開闊冒險走廊保持平坦，兩側自然高高低低）
  const terrainOpts = {
    size: 120, segments: 52, flatRadius: 9.5, amplitude: 3.4,
    lowColor: theme.lowColor, midColor: theme.midColor, highColor: theme.highColor,
  };
  g.add(createRollingTerrain(terrainOpts));

  // 2. 延伸向前方的蜿蜒冒險道路（從身後 z = +10 穿越戰鬥空地一路延伸到前方 z = -34！）
  const roadMat = new THREE.MeshStandardMaterial({ color: theme.roadHex, roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: theme.curbHex, roughness: 0.82 });
  for (let z = 10; z >= -34; z -= 1.8) {
    const curveX = Math.sin((z + encounterIdx * 7) * 0.09) * 1.4;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.0), roadMat);
    slab.position.set(curveX, 0.03, z);
    slab.receiveShadow = true;
    g.add(slab);

    // 路緣石塊／路樁（營造往前走的前進速度感！）
    if (Math.abs(Math.round(z)) % 3 === 0) {
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.55), curbMat);
      sL.position.set(curveX - 2.5, 0.12, z);
      sL.castShadow = true;
      const sR = sL.clone();
      sR.position.x = curveX + 2.5;
      g.add(sL, sR);
    }
  }

  // 戰鬥空地圓形廣場
  const arenaStone = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 6.8, 0.09, 32),
    roadMat
  );
  arenaStone.position.y = 0.03;
  arenaStone.receiveShadow = true;
  g.add(arenaStone);

  // 3. 滿佈高高低低的雕塑微體素森林（依 encounterIdx 變換隨機種子，每走過一段路都是新景色！）
  const forest = createDenseVoxelForest({
    count: theme.id === 'earth_canyon_ruins' ? 48 : 92,
    minRadius: 9.5,
    maxRadius: 44,
    seed: 100 + biomeIdx * 53 + encounterIdx * 19,
    terrainOpts,
    trunkColor: theme.trunkColor,
    leafPalette: theme.leafPalette,
    avoidPoints: [
      { x: 0, z: 0, r: 9.2 },
      { x: 0, z: -14, r: 4.8 }, // 保持前方道路視線暢通
      { x: 0, z: -24, r: 4.8 },
      { x: -5.5, z: 7.5, r: 5.8 }, // 避開前 45 度鏡頭
    ],
  });
  g.add(forest);

  // 4. 各魔王地貌專屬道路地標與近景特色佈景
  if (theme.id === 'mountain_wilds') {
    // 山野小徑：木柵欄、彩色野花叢、木造路標
    const flowerCols = [0xf472b6, 0xfacc15, 0xfef08a, 0x38bdf8, 0xfb7185];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fz = 6 - i * 2.1;
      const fx = side * (3.6 + (i % 3) * 1.4);
      const tuft = new THREE.Group();
      tuft.position.set(fx, 0, fz);
      tuft.add(box(0.11, 0.34, 0.11, 0x16a34a, { pos: [0, 0.17, 0], castShadow: false }));
      tuft.add(box(0.26, 0.24, 0.26, flowerCols[i % flowerCols.length], { pos: [0, 0.40, 0], castShadow: false }));
      g.add(tuft);
      swayProps.push({ obj: tuft, phase: i * 0.7 });
    }
    // 道路旁山野木柵欄
    for (let z = -6; z >= -22; z -= 3.2) {
      g.add(box(0.22, 1.1, 0.22, 0x92400e, { pos: [4.2, 0.55, z] }));
      g.add(box(0.14, 0.18, 3.2, 0xb45309, { pos: [4.2, 0.78, z - 1.6] }));
    }
  } else if (theme.id === 'twilight_forest') {
    // 暮光古林道：路兩側發光青紫蘑菇群
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const glowHex = i % 2 === 0 ? 0x38bdf8 : 0xe879f9;
      const mush = new THREE.Group();
      mush.position.set(side * (4.2 + (i % 3) * 1.3), 0, 5 - i * 2.4);
      mush.add(box(0.24, 0.55, 0.24, 0xe2e8f0, { pos: [0, 0.28, 0] }));
      mush.add(box(0.76, 0.32, 0.76, glowHex, { pos: [0, 0.62, 0], emissive: glowHex, emissiveIntensity: 0.78 }));
      g.add(mush);
      swayProps.push({ obj: mush, phase: i * 0.8 });
    }
  } else if (theme.id === 'earth_canyon_ruins') {
    // 地龍峽谷遺跡道：層疊紅岩柱＋古代火把石柱列道
    [-6, -13, -20, -27].forEach((z, idx) => {
      [-4.6, 4.6].forEach((x) => {
        const pil = new THREE.Group();
        pil.position.set(x, 0, z);
        pil.add(box(1.4, 0.45, 1.4, 0x78716c, { pos: [0, 0.22, 0] }));
        pil.add(box(1.0, 3.6 + (idx % 2) * 0.9, 1.0, 0xa8a29e, { pos: [0, 2.0, 0] }));
        const flame = box(0.36, 0.48, 0.36, 0xfbbf24, { pos: [0, 4.1 + (idx % 2) * 0.9, 0], emissive: 0xf97316, emissiveIntensity: 1.4, castShadow: false });
        pil.add(flame);
        swayProps.push({ obj: flame, phase: idx * 1.4 + x, isFlame: true });
        g.add(pil);
      });
    });
  } else if (theme.id === 'wood_sanctuary') {
    // 森龍巨木秘境道：巨型藤蔓木拱門跨過道路
    [-8, -18, -28].forEach((z) => {
      g.add(box(0.75, 5.2, 0.75, 0x451a03, { pos: [-3.8, 2.6, z] }));
      g.add(box(0.75, 5.2, 0.75, 0x451a03, { pos: [ 3.8, 2.6, z] }));
      g.add(box(8.8, 0.85, 0.95, 0x15803d, { pos: [0, 5.2, z] }));
      g.add(box(0.35, 1.4, 0.35, 0x4ade80, { pos: [-1.6, 4.2, z], emissive: 0x22c55e, emissiveIntensity: 0.35 }));
      g.add(box(0.35, 1.8, 0.35, 0x4ade80, { pos: [ 1.8, 4.0, z], emissive: 0x22c55e, emissiveIntensity: 0.35 }));
    });
  } else if (theme.id === 'volcano_ice') {
    // 冰火火山熔岩道：道路左右交錯發光熔岩裂縫＋璀璨寒冰晶柱！
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isIce = i % 2 === 0;
      const col = isIce ? 0x38bdf8 : 0xf97316;
      const h = isIce ? 2.8 : 1.9;
      const z = 4 - i * 2.8;
      const crys = box(0.78, h, 0.78, col, {
        pos: [side * (4.4 + (i % 2) * 1.2), h / 2, z],
        rot: [0.14, i, isIce ? 0.14 : -0.14],
        emissive: col,
        emissiveIntensity: 0.85,
      });
      g.add(crys);
      swayProps.push({ obj: crys, phase: i });
    }
  }

  return { group: g, swayProps, theme };
}

/**
 * 戰鬥場景：自然大氣柔霧＋依魔王地貌的道路分塊切換系統
 */
export class BattleFogChunkSystem {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.camera.far = 160;
    this.camera.updateProjectionMatrix();

    this.currentChunk = null;
    this.revealT = 1.0;
    this.baseFogNear = 18;
    this.baseFogFar = 50;
  }

  revealBiomeChunk(biomeIndex, isDarkBoss = false, encounterIdx = 0) {
    if (this.currentChunk) {
      this.scene.remove(this.currentChunk.group);
    }
    const built = buildBiomeChunk(biomeIndex, encounterIdx);
    this.scene.add(built.group);
    this.currentChunk = built;
    this.revealT = 0.0;

    this.baseFogNear = built.theme.fogNear;
    this.baseFogFar = built.theme.fogFar;
    if (!isDarkBoss) {
      this.scene.fog = new THREE.Fog(built.theme.fogHex, this.baseFogNear * 0.45, this.baseFogFar * 0.58);
    }
  }

  update(t, dt) {
    if (this.revealT < 1.0) {
      this.revealT = Math.min(1.0, this.revealT + dt * 1.05);
      const ease = 1 - Math.pow(1 - this.revealT, 3);
      if (this.scene.fog && this.scene.fog.isFog) {
        this.scene.fog.near = THREE.MathUtils.lerp(this.baseFogNear * 0.45, this.baseFogNear, ease);
        this.scene.fog.far  = THREE.MathUtils.lerp(this.baseFogFar * 0.58, this.baseFogFar, ease);
      }
    }
    if (this.currentChunk?.swayProps) {
      this.currentChunk.swayProps.forEach((sp) => {
        if (sp.isFlame) sp.obj.scale.setScalar(0.88 + Math.sin(t * 12 + sp.phase) * 0.16);
        else sp.obj.rotation.z = Math.sin(t * 2.4 + sp.phase) * 0.08;
      });
    }
  }
}

/**
 * 村莊專用：真實大氣晨霧＋主角移動分塊細節揭露
 */
export class VillageFogRevealSystem {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.camera.far = 160;
    this.camera.updateProjectionMatrix();
    this.scene.fog = new THREE.Fog(0xdaf3ff, 16, 48);
    this.zones = [];
  }

  addZone({ center, radius = 6.0, initiallyRevealed = false, detailGroup }) {
    detailGroup.scale.setScalar(initiallyRevealed ? 1.0 : 0.01);
    detailGroup.visible = initiallyRevealed;
    this.scene.add(detailGroup);
    this.zones.push({ center, radius, revealed: initiallyRevealed, progress: initiallyRevealed ? 1 : 0, detailGroup });
  }

  update(heroPos, t, dt) {
    for (const z of this.zones) {
      if (!z.revealed && heroPos.distanceTo(z.center) <= z.radius) {
        z.revealed = true;
        z.detailGroup.visible = true;
      }
      if (z.revealed && z.progress < 1) {
        z.progress = Math.min(1, z.progress + dt * 2.6);
        const ease = 1 - Math.pow(1 - z.progress, 3);
        z.detailGroup.scale.setScalar(Math.max(0.01, ease));
      }
    }
  }
}
