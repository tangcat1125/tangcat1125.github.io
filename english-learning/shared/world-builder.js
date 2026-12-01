// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 高精細微體素自然場景、起伏地形、雕塑級微體素森林、雲朵遠山與精緻木屋 (shared/world-builder.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * 微體素雕刻合併器（剔除內部相鄰面，將數百個細緻體素合併為單一高效率頂點色幾何體）
 */
class WorldVoxelSculptor {
  constructor() { this.map = new Map(); }
  set(x, y, z, hex) {
    if (hex == null) return;
    this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex);
  }
  has(x, y, z) { return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            this.set(x, y, z, typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn);
          }
        }
      }
    }
  }
  fillBox(x0, y0, z0, x1, y1, z1, colorFn) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
          this.set(x, y, z, typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn);
        }
      }
    }
  }
  buildGeometry(voxelSize) {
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
    return geo;
  }
}

// === 快取高精細微體素橡樹、松柏、圓雲與巨石幾何體 ===
const TREE_GEO_CACHE = new Map();

function getOakTreeGeo(trunkHex, leafDark, leafMid, leafLight) {
  const key = `oak_${trunkHex}_${leafDark}_${leafMid}_${leafLight}`;
  if (TREE_GEO_CACHE.has(key)) return TREE_GEO_CACHE.get(key);

  const vb = new WorldVoxelSculptor();
  const barkDark = new THREE.Color(trunkHex).multiplyScalar(0.78).getHex();
  // 抓地樹根與微曲樹幹
  vb.fillBox(-2, 0, -1, 2, 1, 1, trunkHex);
  vb.fillBox(-1, 0, -2, 1, 1, 2, barkDark);
  vb.fillBox(-1, 1, -1, 1, 12, 1, (x, y) => ((x + y) % 3 === 0 ? barkDark : trunkHex));
  // 分岔樹枝
  vb.fillBox(-4, 9, 0, -1, 10, 1, trunkHex);
  vb.fillBox(1, 10, -1, 4, 11, 0, barkDark);

  // 多團圓潤微體素樹冠（上層受陽光偏亮、下層帶森林陰影）
  const leafShade = (x, y, z, dx, dy) => {
    if (dy > 0.35) return leafLight;
    if (dy < -0.35) return leafDark;
    return ((x + y + z) % 4 === 0) ? leafLight : leafMid;
  };
  vb.fillEllipsoid(0, 15, 0, 5.5, 4.2, 5.5, leafShade);
  vb.fillEllipsoid(-3.8, 12.5, 1.5, 3.8, 3.0, 3.8, leafShade);
  vb.fillEllipsoid(3.6, 13.0, -1.5, 3.6, 3.0, 3.6, leafShade);
  vb.fillEllipsoid(0.5, 18.5, 0.5, 3.4, 2.6, 3.4, leafShade);

  const geo = vb.buildGeometry(0.24);
  TREE_GEO_CACHE.set(key, geo);
  return geo;
}

function getPineTreeGeo(trunkHex, leafDark, leafMid, leafLight) {
  const key = `pine_${trunkHex}_${leafDark}_${leafMid}_${leafLight}`;
  if (TREE_GEO_CACHE.has(key)) return TREE_GEO_CACHE.get(key);

  const vb = new WorldVoxelSculptor();
  // 穩固樹幹
  vb.fillBox(-1, 0, -1, 1, 10, 1, trunkHex);
  // 5 層鋸齒微體素松針層（越往上越窄、越亮）
  const tiers = [
    { y0: 5,  h: 4, r: 5.2 },
    { y0: 9,  h: 4, r: 4.3 },
    { y0: 13, h: 4, r: 3.4 },
    { y0: 17, h: 4, r: 2.4 },
    { y0: 21, h: 3, r: 1.4 },
  ];
  tiers.forEach((tr, ti) => {
    for (let dy = 0; dy < tr.h; dy++) {
      const r = tr.r * (1 - dy / (tr.h + 1));
      const y = tr.y0 + dy;
      for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
        for (let z = -Math.ceil(r); z <= Math.ceil(r); z++) {
          const d = Math.hypot(x, z);
          // 略帶鋸齒邊緣，呈現自然松針感
          const jag = ((Math.abs(x * 3 + z * 5) % 3) === 0) ? 0.35 : 0;
          if (d <= r + jag) {
            const col = dy >= tr.h - 1 || ti >= 3 ? leafLight : dy === 0 ? leafDark : leafMid;
            vb.set(x, y, z, col);
          }
        }
      }
    }
  });
  vb.set(0, 24, 0, leafLight);

  const geo = vb.buildGeometry(0.23);
  TREE_GEO_CACHE.set(key, geo);
  return geo;
}

function getCloudGeo() {
  if (TREE_GEO_CACHE.has('cloud')) return TREE_GEO_CACHE.get('cloud');
  const vb = new WorldVoxelSculptor();
  const cFn = (x, y, z, dx, dy) => (dy < -0.25 ? 0xe0f2fe : 0xffffff);
  vb.fillEllipsoid(0, 0, 0, 5.5, 2.2, 3.2, cFn);
  vb.fillEllipsoid(-3.6, -0.4, 0.5, 3.4, 1.7, 2.5, cFn);
  vb.fillEllipsoid(3.8, -0.3, -0.4, 3.6, 1.8, 2.6, cFn);
  vb.fillEllipsoid(0.6, 1.6, 0, 3.2, 1.6, 2.2, 0xffffff);
  const geo = vb.buildGeometry(0.36);
  TREE_GEO_CACHE.set('cloud', geo);
  return geo;
}

/**
 * 計算平滑起伏的丘陵地形高度（中心 flatRadius 內保持平坦，之外自然高高低低）
 */
export function getTerrainHeight(x, z, opts = {}) {
  const cx = opts.centerX ?? 0;
  const cz = opts.centerZ ?? 0;
  const flatRadius = opts.flatRadius ?? 9.5;
  const amp = opts.amplitude ?? 2.6;
  const d = Math.hypot(x - cx, z - cz);
  if (d <= flatRadius) return 0;
  const blend = THREE.MathUtils.smoothstep(d, flatRadius, flatRadius + 14);
  const h1 = Math.sin(x * 0.085) * Math.cos(z * 0.085) * amp;
  const h2 = Math.sin(x * 0.19 + 1.3) * Math.sin(z * 0.17 + 0.7) * (amp * 0.42);
  const rimLift = Math.min(3.8, Math.max(0, (d - flatRadius) * 0.09));
  return Math.max(0, (h1 + h2 + rimLift + amp * 0.45) * blend);
}

/**
 * 建立帶有自然頂點色漸層的高高低低丘陵草原地形
 */
export function createRollingTerrain(opts = {}) {
  const size = opts.size ?? 150;
  const segs = opts.segments ?? 64;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = [];
  const cLow = new THREE.Color(opts.lowColor ?? 0x4ca952);
  const cMid = new THREE.Color(opts.midColor ?? 0x5ec062);
  const cHigh = new THREE.Color(opts.highColor ?? 0x7bd36d);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z, opts);
    pos.setY(i, y);

    const t = THREE.MathUtils.clamp(y / 4.5, 0, 1);
    if (t < 0.5) tmp.lerpColors(cLow, cMid, t * 2);
    else tmp.lerpColors(cMid, cHigh, (t - 0.5) * 2);
    const patch = (Math.sin(x * 0.45) * Math.cos(z * 0.45)) * 0.03;
    tmp.offsetHSL(0, 0, patch);
    colors.push(tmp.r, tmp.g, tmp.b);
  }

  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 高精細雕塑級微體素濃密森林（橡樹＋松柏雙樹種 InstancedMesh + 苔石 + 花草 + 飄浮體素雲朵 + 遠景層疊山巒）
 */
export function createDenseVoxelForest(opts = {}) {
  const count = opts.count ?? 95;
  const minR = opts.minRadius ?? 11.5;
  const maxR = opts.maxRadius ?? 52;
  const cx = opts.centerX ?? 0;
  const cz = opts.centerZ ?? 0;
  const seed = opts.seed ?? 42;
  const avoidPoints = opts.avoidPoints ?? [];
  const trunkHex = opts.trunkColor ?? 0x6b3e1b;
  const pal = opts.leafPalette ?? [0x15803d, 0x16a34a, 0x22c55e, 0x4ade80, 0x65a30d];

  const leafDark = pal[0] ?? 0x15803d;
  const leafMid  = pal[Math.min(2, pal.length - 1)] ?? 0x22c55e;
  const leafLight = pal[Math.min(3, pal.length - 1)] ?? 0x4ade80;

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  const oaks = [];
  const pines = [];
  let tries = 0;
  while (oaks.length + pines.length < count && tries < count * 8) {
    tries++;
    const a = rand() * Math.PI * 2;
    const r = minR + Math.pow(rand(), 0.72) * (maxR - minR);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;

    let blocked = false;
    for (const ap of avoidPoints) {
      if (Math.hypot(x - ap.x, z - ap.z) < ap.r) { blocked = true; break; }
    }
    if (blocked) continue;

    const y = getTerrainHeight(x, z, opts.terrainOpts || { centerX: cx, centerZ: cz });
    const scale = 0.78 + rand() * 0.75;
    const item = { x, y, z, scale, rotY: rand() * Math.PI * 2 };
    if (rand() < 0.55) oaks.push(item);
    else pines.push(item);
  }

  const group = new THREE.Group();
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.80, metalness: 0.04 });
  const dummy = new THREE.Object3D();

  // 1. 精細雕塑微體素橡樹群
  if (oaks.length > 0) {
    const oakInst = new THREE.InstancedMesh(getOakTreeGeo(trunkHex, leafDark, leafMid, leafLight), treeMat, oaks.length);
    oakInst.castShadow = true;
    oakInst.receiveShadow = true;
    oaks.forEach((p, i) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      oakInst.setMatrixAt(i, dummy.matrix);
    });
    oakInst.instanceMatrix.needsUpdate = true;
    group.add(oakInst);
  }

  // 2. 精細雕塑微體素松柏群
  if (pines.length > 0) {
    const pineInst = new THREE.InstancedMesh(getPineTreeGeo(trunkHex, leafDark, leafMid, leafLight), treeMat, pines.length);
    pineInst.castShadow = true;
    pineInst.receiveShadow = true;
    pines.forEach((p, i) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale * 1.05);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
    });
    pineInst.instanceMatrix.needsUpdate = true;
    group.add(pineInst);
  }

  // 3. 圓潤立體微體素雲朵（點綴高空背景，增添童話層次感）
  const cloudCount = 10;
  const cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const cloudInst = new THREE.InstancedMesh(getCloudGeo(), cloudMat, cloudCount);
  for (let i = 0; i < cloudCount; i++) {
    const a = (i / cloudCount) * Math.PI * 2 + 0.3;
    const r = 24 + (i % 3) * 14;
    dummy.position.set(cx + Math.cos(a) * r, 14 + (i % 4) * 2.5, cz + Math.sin(a) * r);
    dummy.rotation.set(0, a + 0.5, 0);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.35);
    dummy.updateMatrix();
    cloudInst.setMatrixAt(i, dummy.matrix);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  group.add(cloudInst);

  // 4. 苔石、灌木與彩色野花細節
  const bushCount = Math.min(75, Math.floor(count * 0.85));
  const bushMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const bushInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.58, 0.85), bushMat, bushCount);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.86 });
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat, 24);
  const flowerColors = [0xf472b6, 0xfacc15, 0xfef08a, 0x38bdf8, 0xfb7185];
  const flowerInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), bushMat, bushCount);
  const col = new THREE.Color();

  for (let i = 0; i < bushCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.max(8.5, minR - 2.0) + rand() * (maxR * 0.6);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const y = getTerrainHeight(x, z, opts.terrainOpts || { centerX: cx, centerZ: cz });

    dummy.position.set(x, y + 0.24, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.65 + rand() * 0.65);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    col.setHex(pal[Math.floor(rand() * pal.length)]);
    bushInst.setColorAt(i, col);

    dummy.position.set(x + (rand() - 0.5) * 0.4, y + 0.58, z + (rand() - 0.5) * 0.4);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    col.setHex(flowerColors[i % flowerColors.length]);
    flowerInst.setColorAt(i, col);

    if (i < 24) {
      dummy.position.set(x + 0.8, y + 0.22, z - 0.6);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.set(1.1, 0.7, 1.0);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
  }
  [bushInst, flowerInst, rockInst].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  });

  return group;
}

/**
 * 精緻微體素鄉村木屋（石造地基、原木立柱、階梯瓦片斜屋頂、煙囪、暖光窗戶與花台、木門門廊）
 */
export function createDetailedVoxelHouse(opts = {}) {
  const roofHex = opts.roofColor ?? 0x0284c7;
  const roofDarkHex = opts.roofDarkColor ?? 0x0369a1;
  const wallHex = opts.wallColor ?? 0xfef3c7;
  const g = new THREE.Group();

  const mk = (w, h, d, color, pos, extra = {}) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: extra.roughness ?? 0.78,
        emissive: extra.emissive ?? 0x000000,
        emissiveIntensity: extra.emissiveIntensity ?? 0,
      })
    );
    m.position.set(...pos);
    m.castShadow = extra.castShadow ?? true;
    m.receiveShadow = true;
    return m;
  };

  g.add(mk(4.4, 0.45, 3.8, 0x94a3b8, [0, 0.225, 0]));
  g.add(mk(4.0, 2.5, 3.4, wallHex, [0, 1.65, 0]));
  [[-2.0, -1.7], [2.0, -1.7], [-2.0, 1.7], [2.0, 1.7]].forEach(([x, z]) => {
    g.add(mk(0.32, 2.6, 0.32, 0x78350f, [x, 1.68, z]));
  });
  g.add(mk(4.2, 0.22, 3.6, 0x78350f, [0, 2.85, 0]));

  for (let layer = 0; layer < 6; layer++) {
    const w = 4.9 - layer * 0.72;
    const d = 4.3 - layer * 0.14;
    const col = layer % 2 === 0 ? roofHex : roofDarkHex;
    g.add(mk(w, 0.34, d, col, [0, 3.05 + layer * 0.30, 0]));
  }
  g.add(mk(0.55, 0.36, 4.1, 0x78350f, [0, 4.88, 0]));
  g.add(mk(0.68, 1.6, 0.68, 0x64748b, [1.25, 4.5, -0.7]));
  g.add(mk(0.84, 0.24, 0.84, 0x475569, [1.25, 5.35, -0.7]));

  g.add(mk(1.18, 1.72, 0.16, 0x78350f, [0, 1.28, 1.72]));
  g.add(mk(0.92, 1.54, 0.20, 0x92400e, [0, 1.22, 1.74]));
  g.add(mk(0.14, 0.14, 0.24, 0xfacc15, [0.30, 1.18, 1.78], { emissive: 0xf59e0b, emissiveIntensity: 0.4 }));
  g.add(mk(1.45, 0.24, 0.65, 0x94a3b8, [0, 0.12, 2.05]));
  g.add(mk(0.28, 0.32, 0.28, 0xfef08a, [0, 2.38, 1.92], { emissive: 0xf59e0b, emissiveIntensity: 1.2, castShadow: false }));

  [-1.25, 1.25].forEach((wx) => {
    g.add(mk(0.86, 0.86, 0.14, 0x78350f, [wx, 1.72, 1.72]));
    g.add(mk(0.68, 0.68, 0.18, 0xfef9c3, [wx, 1.72, 1.73], { emissive: 0xfde047, emissiveIntensity: 0.65, castShadow: false }));
    g.add(mk(0.72, 0.08, 0.20, 0x78350f, [wx, 1.72, 1.74]));
    g.add(mk(0.08, 0.72, 0.20, 0x78350f, [wx, 1.72, 1.74]));
    g.add(mk(0.92, 0.22, 0.32, 0x92400e, [wx, 1.18, 1.85]));
    g.add(mk(0.22, 0.22, 0.22, 0xf472b6, [wx - 0.2, 1.38, 1.86], { castShadow: false }));
    g.add(mk(0.22, 0.22, 0.22, 0xfacc15, [wx + 0.2, 1.38, 1.86], { castShadow: false }));
  });

  if (opts.pos) g.position.set(...opts.pos);
  if (opts.rotY) g.rotation.y = opts.rotY;
  return g;
}
