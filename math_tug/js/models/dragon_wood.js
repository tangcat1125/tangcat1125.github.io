/* 由 flydragon wood_dragon\dragon.js 唯讀轉換為經典腳本（選龍時延後載入，不改原檔）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
// === Fine Micro-Voxel Ancient Wood Dragon (Wingless Forest Guardian + Branching Blossom Antlers + Razor-Leaf Thorn Storm + Botanical Summoning Circle with 8 Treants & 18 Fairies!) ===

const S = 0.022;      // Standard micro-voxel size (2.2 cm)
const S_FINE = 0.015; // Ultra-fine micro-voxel size for supple spine, neck & vine-whip tail
const FINE_K = S / S_FINE;

class VoxelBuilder {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, hex) {
    this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex);
  }
  del(x, y, z) {
    this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  has(x, y, z) {
    return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, rx, rz, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(rx, rz);
    const x0 = Math.floor(Math.min(ax, bx) - rMax - 1), x1 = Math.ceil(Math.max(ax, bx) + rMax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rMax - 1), y1 = Math.ceil(Math.max(ay, by) + rMax + 1);
    const z0 = Math.floor(Math.min(az, bz) - rMax - 1), z1 = Math.ceil(Math.max(az, bz) + rMax + 1);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const d = Math.hypot((x - px) / rx, (y - py) / rMax, (z - pz) / rz);
          if (d <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  buildMesh(material, voxelSize = S) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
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

// Ancient Forest Wood Dragon Palette (Oak Bark Brown, Moss-Emerald Scales, Pale-Leaf Sap Belly, Pink/Gold Blossoms!)
const C_BARK_DK    = 0x362417;
const C_BARK       = 0x4a3525;
const C_BARK_LT    = 0x6b4c35;
const C_MOSS_DK    = 0x1e4d38;
const C_MOSS       = 0x2d6a4f;
const C_MOSS_LT    = 0x52b788;
const C_LEAF_HI    = 0x74c69d;
const C_BELLY      = 0xd8f3dc;
const C_BELLY_SH   = 0xb7e4c7;
const C_ANTLER     = 0x5c3d28;
const C_ANTLER_TIP = 0x7f5539;
const C_BLOSSOM    = 0xf472b6;
const C_BLOSSOM_LT = 0xfbcfe8;
const C_GOLD       = 0xfbbf24;
const C_CLAW       = 0xd9cbb0;

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.45) {
    // Segmented warm pale-leaf & sap belly plates!
    return (Math.floor(z * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.78 && Math.abs(dx) < 0.26) {
    return (Math.abs(Math.floor(z * 0.6)) % 2 === 0) ? C_MOSS_LT : C_MOSS;
  }
  // Organic ancient oak-bark grain blended with lush moss-emerald patches!
  const grain = Math.sin(z * 0.45 + Math.sin(x * 0.5) * 1.4);
  const mossPatch = Math.sin(x * 0.55 + z * 0.38) + dy * 0.85;
  if (mossPatch > 0.65) return grain > 0.15 ? C_MOSS_LT : C_MOSS;
  if (dy > 0.25) return grain > 0.30 ? C_MOSS_DK : C_BARK;
  return grain > 0.35 ? C_BARK_DK : (grain < -0.35 ? C_BARK_LT : C_BARK);
}

function dragonLimbColor(x, y, z, t) {
  const barkBand = Math.sin(y * 0.85 + z * 0.45);
  const mossStreak = Math.cos(x * 0.7 + y * 0.35);
  if (mossStreak > 0.55 && t < 0.65) return C_MOSS;
  if (barkBand > 0.55) return C_BARK_DK;
  return t > 0.55 ? C_BARK : C_BARK_LT;
}

function createWoodDragon() {
  const root = new THREE.Group();
  root.name = 'BlockWoodDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.08,
  });

  const shellMeshes = [];
  const shellMaterials = [voxelMat];
  function addShell(parent, obj) {
    parent.add(obj);
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        shellMeshes.push(child);
        if (child.material && !shellMaterials.includes(child.material)) {
          shellMaterials.push(child.material);
        }
      }
    });
    return obj;
  }

  // === 1. Internal Red Articulated Forest Dragon Skeleton Overlay ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'WoodDragonRedSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const ribMat       = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45, depthTest: false });

  const jointNodes = [];
  const boneLinks = [];
  const jointGeo = new THREE.SphereGeometry(1, 14, 12);
  const boneGeo  = new THREE.CylinderGeometry(0.016, 0.016, 1, 8);

  function registerJoint(pivot, label, radius = 0.040) {
    const g = new THREE.Group();
    const o = new THREE.Mesh(jointGeo, jointMat);
    o.scale.setScalar(radius); o.renderOrder = 999;
    const c = new THREE.Mesh(jointGeo, jointCoreMat);
    c.scale.setScalar(radius * 0.42); c.renderOrder = 1000;
    g.add(o, c);
    skelGroup.add(g);
    jointNodes.push({ pivot, label, radius, mesh: g });
    return pivot;
  }
  function registerBone(aPivot, bPivot) {
    const m = new THREE.Mesh(boneGeo, boneMat);
    m.renderOrder = 998;
    skelGroup.add(m);
    boneLinks.push({ aPivot, bPivot, mesh: m });
  }

  // === 2. Lithe Wingless Forest Dragon Spine Hierarchy (6-Segment Supple Spine + 4-Segment Graceful S-Neck + 8-Segment Vine-Whip Tail!) ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.80, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.044);

  const lumbarFront1 = new THREE.Group();
  lumbarFront1.position.set(0, 0.012, 0.16);
  midSpine.add(lumbarFront1);
  registerJoint(lumbarFront1, '前腰椎1', 0.040);
  registerBone(midSpine, lumbarFront1);

  const lumbarFront2 = new THREE.Group();
  lumbarFront2.position.set(0, 0.014, 0.16);
  lumbarFront1.add(lumbarFront2);
  registerJoint(lumbarFront2, '前腰椎2', 0.042);
  registerBone(lumbarFront1, lumbarFront2);

  const chest = new THREE.Group();
  chest.position.set(0, 0.018, 0.18);
  lumbarFront2.add(chest);
  registerJoint(chest, '胸椎(雙肩帶)', 0.048);
  registerBone(lumbarFront2, chest);

  const lumbarRear1 = new THREE.Group();
  lumbarRear1.position.set(0, 0.008, -0.16);
  midSpine.add(lumbarRear1);
  registerJoint(lumbarRear1, '後腰椎1', 0.040);
  registerBone(midSpine, lumbarRear1);

  const lumbarRear2 = new THREE.Group();
  lumbarRear2.position.set(0, 0.008, -0.16);
  lumbarRear1.add(lumbarRear2);
  registerJoint(lumbarRear2, '後腰椎2', 0.041);
  registerBone(lumbarRear1, lumbarRear2);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.008, -0.18);
  lumbarRear2.add(pelvis);
  registerJoint(pelvis, '骨盆', 0.046);
  registerBone(lumbarRear2, pelvis);

  // 4-Segment Graceful Forest-Stag S-Neck
  const neck1 = new THREE.Group();
  neck1.position.set(0, 0.08, 0.24);
  chest.add(neck1);
  registerJoint(neck1, '頸椎1(根)', 0.038);
  registerBone(chest, neck1);

  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.15, 0.16);
  neck1.add(neck2);
  registerJoint(neck2, '頸椎2(下彎)', 0.035);
  registerBone(neck1, neck2);

  const neck3 = new THREE.Group();
  neck3.position.set(0, 0.17, 0.12);
  neck2.add(neck3);
  registerJoint(neck3, '頸椎3(上弓)', 0.032);
  registerBone(neck2, neck3);

  const neck4 = new THREE.Group();
  neck4.position.set(0, 0.12, 0.16);
  neck3.add(neck4);
  registerJoint(neck4, '頸椎4(寰樞)', 0.030);
  registerBone(neck3, neck4);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.05, 0.16);
  neck4.add(headPivot);
  registerJoint(headPivot, '木龍頭骨', 0.042);
  registerBone(neck4, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.02, 0.40);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '龍吻', 0.028);
  registerBone(headPivot, snoutTip);

  // Ribcage X-Ray Arches
  const skelRibGroup = new THREE.Group();
  chest.add(skelRibGroup);
  skelRibGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const z = 0.14 - i * 0.08;
    const rX = 0.21 - Math.abs(i - 2) * 0.02;
    const rY = 0.23 - Math.abs(i - 2) * 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.032, 6, 18), ribMat);
    rib.scale.set(rX, rY, 1);
    rib.position.set(0, -0.02, z);
    rib.renderOrder = 995;
    skelRibGroup.add(rib);
  }

  // === 3. Lithe Ancient Oak-Bark & Moss-Emerald Torso with Leafy Dorsal Crest (NO WINGS!) ===
  const fineTorsoCol = (x, y, z, dx, dy, dz) => dragonTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);

  // Helper: add lush mossy leaf frond + optional pink/gold blossom bud along dorsal ridge
  function addLeafCrest(vb, cy, cz, height, addBlossom = false) {
    vb.fillCapsule(0, cy * FINE_K, cz * FINE_K, 0, (cy + height) * FINE_K, (cz - 3.6) * FINE_K, 1.35 * FINE_K, 2.1 * FINE_K, (x, y, z, t) => (t > 0.6 ? C_LEAF_HI : C_MOSS_LT));
    vb.fillEllipsoid(-1.4 * FINE_K, (cy + height * 0.45) * FINE_K, (cz - 1.4) * FINE_K, 1.6 * FINE_K, 1.2 * FINE_K, 2.2 * FINE_K, C_MOSS);
    vb.fillEllipsoid( 1.4 * FINE_K, (cy + height * 0.45) * FINE_K, (cz - 1.4) * FINE_K, 1.6 * FINE_K, 1.2 * FINE_K, 2.2 * FINE_K, C_MOSS);
    if (addBlossom) {
      vb.fillEllipsoid(0, (cy + height * 0.85) * FINE_K, (cz - 2.6) * FINE_K, 1.3 * FINE_K, 1.3 * FINE_K, 1.3 * FINE_K, C_BLOSSOM);
      vb.set(0, Math.round((cy + height * 0.92) * FINE_K), Math.round((cz - 2.4) * FINE_K), C_GOLD);
    }
  }

  // Graceful Forest Chest with Leafy Moss Mantle (clean dorsal back — ZERO wing mounts!)
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.4 * FINE_K, 1.5 * FINE_K, 10.6 * FINE_K, 11.4 * FINE_K, 15.6 * FINE_K, fineTorsoCol);
    vb.fillEllipsoid(0, -3.0 * FINE_K, 8.2 * FINE_K, 7.8 * FINE_K, 8.0 * FINE_K, 9.0 * FINE_K, (x, y, z, dx, dy, dz) => {
      if (dy < 0.15) return (Math.floor((y / FINE_K) * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return fineTorsoCol(x, y, z, dx, dy, dz);
    });
    // Mossy shoulder mantle & leafy dorsal crest
    for (const s of [-1, 1]) {
      vb.fillEllipsoid(s * 8.4 * FINE_K, 5.2 * FINE_K, 2.5 * FINE_K, 3.6 * FINE_K, 2.4 * FINE_K, 6.4 * FINE_K, (x, y, z) => ((x + z) % 3 === 0 ? C_MOSS_LT : C_MOSS));
    }
    addLeafCrest(vb, 9.8,  5.5, 5.4, true);
    addLeafCrest(vb, 9.6, -1.0, 5.8, false);
    addLeafCrest(vb, 9.4, -7.2, 5.0, true);
    addShell(chest, vb.buildMesh(voxelMat, S_FINE));
  }
  // 5 Lithe Supple Lumbar Segments with Leafy Moss Dorsal Crest
  {
    const buildWaistSeg = (rx, ry, rz, hasBlossom) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, -0.3 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoCol);
      addLeafCrest(vb, ry - 1.2, 0.5, 4.6, hasBlossom);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(lumbarRear2,  buildWaistSeg(9.4, 9.4, 9.2, false));
    addShell(lumbarRear1,  buildWaistSeg(8.4, 8.4, 9.0, true));
    addShell(midSpine,     buildWaistSeg(7.8, 7.9, 9.0, false));
    addShell(lumbarFront1, buildWaistSeg(8.6, 8.8, 9.2, true));
    addShell(lumbarFront2, buildWaistSeg(9.6, 9.8, 9.4, false));
  }
  // Lithe Athletic Pelvis with Moss Mantle
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -0.8 * FINE_K, -1.0 * FINE_K, 10.8 * FINE_K, 10.4 * FINE_K, 14.2 * FINE_K, fineTorsoCol);
    addLeafCrest(vb, 9.0, 1.0, 5.2, true);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
  }
  // 4-Segment Slender Forest-Stag Neck with Mossy Leaf Fronds
  {
    const neckCol = (x, y, z, t) => {
      const fy = y / FINE_K;
      if (fy < -1.8) return (Math.floor((z / FINE_K) * 0.55) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return ((Math.floor(x / FINE_K) + Math.floor(z / FINE_K)) % 3 === 0) ? C_MOSS : C_BARK;
    };
    const buildNeckSeg = (dx, dy, dz, r, crestH, blossom) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, -1.8 * FINE_K, dx * FINE_K, dy * FINE_K, dz * FINE_K, r * FINE_K, (r + 0.3) * FINE_K, neckCol);
      addLeafCrest(vb, dy * 0.5 + r * 0.72, dz * 0.4, crestH, blossom);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(neck1, buildNeckSeg(0, 7.2, 7.6, 5.2, 4.4, true));
    addShell(neck2, buildNeckSeg(0, 8.0, 5.8, 4.4, 4.0, false));
    addShell(neck3, buildNeckSeg(0, 5.6, 7.2, 3.8, 3.5, true));
    addShell(neck4, buildNeckSeg(0, 2.6, 7.6, 3.3, 3.0, false));
  }

  // === 4. Living 512x512 Gentle Glowing Emerald-Gold Forest Dragon Eye (Warm Radiant Emerald-Gold Iris + Golden Soul Spark + Canvas Blink!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#07140d';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 34, cx, cy, 234);
    irisGrad.addColorStop(0.00, '#fef9c3'); // warm sunlit gold center
    irisGrad.addColorStop(0.32, '#86efac'); // glowing bright emerald
    irisGrad.addColorStop(0.68, '#2d9e6b'); // lush forest jade
    irisGrad.addColorStop(0.92, '#14452f'); // deep moss rim
    irisGrad.addColorStop(1.00, '#07140d');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.36)' : 'rgba(15, 58, 38, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 50, Math.sin(a) * 50);
      ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.restore();
    const topSh = ctx.createLinearGradient(0, 20, 0, 195);
    topSh.addColorStop(0, 'rgba(8, 28, 18, 0.52)');
    topSh.addColorStop(1, 'rgba(8, 28, 18, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }
  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const dragonEyeTex = new THREE.CanvasTexture(liveEyeCv);
  dragonEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastLid = -1, lastPupil = -1;

  function paintDragonEye(lidClose, pupilDilate = 0.62) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const pd = THREE.MathUtils.clamp(pupilDilate, 0.28, 1.05);
    if (Math.abs(c - lastLid) < 0.008 && Math.abs(pd - lastPupil) < 0.015) return;
    lastLid = c; lastPupil = pd;
    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Gentle ancient forest-spirit pupil (softer, fuller oval slit!)
    const pRx = 34 + pd * 50;
    const pRy = 110 + pd * 16;
    liveEyeCtx.fillStyle = '#07140d';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Warm Emerald-Gold Forest Soul Spark
    const sy = cy + pRy * 0.48;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 2, cx, sy, pRx * 1.05);
    sGlow.addColorStop(0, 'rgba(254, 249, 195, 0.96)');
    sGlow.addColorStop(0.45, 'rgba(110, 231, 183, 0.58)');
    sGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx * 0.95, pRy * 0.95, 0, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = '#fefce8';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, sy + 6, Math.max(6, pRx * 0.26), 8, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Warm sunlit catchlight
    liveEyeCtx.fillStyle = 'rgba(255, 253, 240, 0.92)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 48, cy - 64, 28, 18, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 350;
      const lowerY = 512 - c * 172;
      const arch = 34 * (1 - c * 0.65);
      liveEyeCtx.fillStyle = '#2d6a4f';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#4a3525';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 22 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#1b2e22';
      liveEyeCtx.lineWidth = 12; liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + arch * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 496, upperY + arch * 0.32);
      liveEyeCtx.stroke();
    }
    dragonEyeTex.needsUpdate = true;
  }
  paintDragonEye(0, 0.62);

  const dragonEyeMat = new THREE.MeshStandardMaterial({
    map: dragonEyeTex,
    emissive: 0x34d399,
    emissiveMap: dragonEyeTex,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.06,
  });

  // === 5. Sculpted Ancient Wood Dragon Head, Branching Wooden Antler-Horns with Emerald Leaves & Pink/Gold Blossoms! ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.075, 0.10);
  headPivot.add(jawPivot);
  registerJoint(jawPivot, '下顎', 0.028);
  registerBone(headPivot, jawPivot);

  const eyeBalls = [];
  const browPivots = [];
  const hornPivots = [];
  {
    const vb = new VoxelBuilder();
    // Graceful oak-bark cranium with mossy crown
    vb.fillEllipsoid(0, 1.5, 0, 7.8, 6.8, 8.0, (x, y, z) => (y > 5.0 ? C_MOSS : (Math.abs(x) < 2 && y > 3.5 ? C_MOSS_LT : C_BARK)));
    // Lithe tapered forest dragon snout
    vb.fillCapsule(0, -0.2, 4, 0, -1.0, 12, 4.5, 4.2, (x, y, z) => (y > 1.8 ? C_MOSS_DK : C_BARK));
    vb.fillCapsule(0, -0.8, 11, 0, -1.4, 17.5, 3.2, 3.1, (x, y, z, t) => (y > 1.2 ? C_MOSS : (t > 0.7 ? C_BARK_LT : C_BARK)));
    // Sculpted nostrils & mossy nasal leaf-bud horn
    vb.fillEllipsoid(-2.0, 0.5, 16.5, 1.2, 1.2, 1.4, C_BARK_DK);
    vb.fillEllipsoid( 2.0, 0.5, 16.5, 1.2, 1.2, 1.4, C_BARK_DK);
    vb.set(-2, 0, 18, C_MOSS_LT); vb.set(2, 0, 18, C_MOSS_LT);
    vb.fillCapsule(0, 1.5, 15.2, 0, 4.6, 12.6, 1.0, 1.2, C_ANTLER);
    vb.set(0, 5, 12, C_MOSS_LT);

    for (const s of [-1, 1]) {
      // Mossy brow ridge & leafy cheek frills
      vb.fillCapsule(s * 3.4, 4.8, 6.5, s * 6.6, 6.4, -1.0, 1.7, 1.8, C_MOSS_DK);
      vb.fillCapsule(s * 6.2, 0.6, -2, s * 11.0, 2.8, -8.2, 1.5, 2.0, (x, y, z, t) => (t > 0.5 ? C_MOSS_LT : C_MOSS));
      vb.fillCapsule(s * 6.0, -2.2, -1, s * 10.2, -2.6, -7.2, 1.3, 1.7, (x, y, z, t) => (t > 0.5 ? C_LEAF_HI : C_MOSS));
      // Blossom buds tucked behind cheek leaves
      vb.fillEllipsoid(s * 9.5, 1.5, -5.5, 1.1, 1.1, 1.1, C_BLOSSOM);
      // Carve deep eye socket
      for (let ez = 4; ez <= 8; ez++) {
        for (let ey = 0; ey <= 3; ey++) vb.del(s * 6, ey, ez);
      }
      // Recessed glowing emerald-gold dragon eyeball
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 5.5 * S, 1.8 * S, 6.2 * S);
      eyeSocket.rotation.y = s * 0.78;
      headPivot.add(eyeSocket);
      const eb = new THREE.Group();
      eyeSocket.add(eb);
      const eyeGeo = new THREE.SphereGeometry(0.045, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5);
      const pa = eyeGeo.attributes.position, ua = eyeGeo.attributes.uv;
      for (let vi = 0; vi < pa.count; vi++) ua.setXY(vi, 0.5 + (pa.getX(vi) / 0.045) * 0.48, 0.5 + (pa.getY(vi) / 0.045) * 0.48);
      ua.needsUpdate = true;
      const eMesh = new THREE.Mesh(eyeGeo, dragonEyeMat);
      eMesh.scale.set(1.06, 0.96, 0.44);
      addShell(eb, eMesh);
      eyeBalls.push(eb);

      // Gentle Moss-Leafy Eyebrow Ridge
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 5.6 * S, 3.5 * S, 6.4 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      bvb.fillCapsule(s * 0.1 * FINE_K, -0.3 * FINE_K,  3.4 * FINE_K, s * 0.8 * FINE_K, 0.5 * FINE_K,  0.2 * FINE_K, 0.85 * FINE_K, 0.95 * FINE_K, C_BARK_DK);
      bvb.fillCapsule(s * 0.8 * FINE_K,  0.5 * FINE_K,  0.3 * FINE_K, s * 1.1 * FINE_K, 1.3 * FINE_K, -3.2 * FINE_K, 0.90 * FINE_K, 1.00 * FINE_K, C_MOSS);
      bvb.fillCapsule(s * 1.1 * FINE_K,  1.2 * FINE_K, -3.0 * FINE_K, s * 1.6 * FINE_K, 2.2 * FINE_K, -5.8 * FINE_K, 0.72 * FINE_K, 0.85 * FINE_K, C_MOSS_LT);
      addShell(browPivot, bvb.buildMesh(voxelMat, S_FINE));
      browPivots.push({ pivot: browPivot, side: s });

      // 🌿🌸 BRANCHING WOODEN ANTLER-HORNS WITH EMERALD LEAVES & PINK/GOLD BLOSSOMS!
      const hPivot = new THREE.Group();
      hPivot.position.set(s * 0.10, 0.15, -0.04);
      headPivot.add(hPivot);
      registerJoint(hPivot, `${s > 0 ? '左' : '右'}樹角根`, 0.024);
      registerBone(headPivot, hPivot);
      const hTip = new THREE.Group();
      hTip.position.set(s * 0.24, 0.34, -0.30);
      hPivot.add(hTip);
      registerJoint(hTip, `${s > 0 ? '左' : '右'}樹角冠`, 0.018);
      registerBone(hPivot, hTip);

      const hvb = new VoxelBuilder();
      // Main sweeping ancient oak antler beam
      hvb.fillCapsule(0, 0, 0, s * 4.2, 6.2, -6.0, 2.0, 2.0, (x, y, z, t) => (t > 0.65 ? C_ANTLER_TIP : C_ANTLER));
      hvb.fillCapsule(s * 4.2, 6.2, -6.0, s * 9.5, 13.5, -13.0, 1.35, 1.35, C_ANTLER_TIP);
      // Forward-sweeping brow tine
      hvb.fillCapsule(s * 3.0, 4.5, -4.0, s * 5.8, 9.5, -0.5, 1.05, 1.05, C_ANTLER_TIP);
      // High upper crown tine
      hvb.fillCapsule(s * 6.4, 9.6, -9.2, s * 7.8, 17.2, -9.0, 0.95, 0.95, C_ANTLER_TIP);
      // Outer side branch tine
      hvb.fillCapsule(s * 7.2, 10.5, -10.2, s * 13.5, 12.8, -11.5, 0.90, 0.90, C_ANTLER_TIP);

      // Lush emerald leaf clusters sprouting from the wooden antler branches!
      const leafClusters = [
        [s * 5.8, 10.2, -0.5, 2.4, 1.8, 2.2],
        [s * 7.8, 17.6, -9.0, 2.6, 2.2, 2.6],
        [s * 13.5, 13.2, -11.5, 2.5, 1.9, 2.4],
        [s * 10.2, 14.2, -13.8, 2.8, 2.2, 2.6],
        [s * 5.0,  7.4, -7.2, 2.0, 1.6, 2.0],
      ];
      for (const [lx, ly, lz, rx, ry, rz] of leafClusters) {
        hvb.fillEllipsoid(lx, ly, lz, rx, ry, rz, (x, y, z) => {
          const h = Math.abs(Math.round(x * 3 + y * 5 + z * 7)) % 7;
          if (h === 0) return C_LEAF_HI;
          if (h === 1) return C_MOSS;
          return C_MOSS_LT;
        });
      }
      // Blooming Pink & Gold Forest Blossoms nestled among the antler leaves!
      const blossoms = [
        [s * 6.4, 11.4,  0.4, C_BLOSSOM],
        [s * 8.4, 19.0, -8.4, C_BLOSSOM_LT],
        [s * 7.2, 18.4, -9.8, C_GOLD],
        [s * 14.4, 14.2, -11.2, C_BLOSSOM],
        [s * 11.2, 15.6, -14.2, C_GOLD],
        [s * 9.8, 13.2, -12.6, C_BLOSSOM_LT],
      ];
      for (const [bx, by, bz, bCol] of blossoms) {
        hvb.fillEllipsoid(bx, by, bz, 1.35, 1.35, 1.35, bCol);
        hvb.set(bx, by + 1, bz, bCol === C_GOLD ? C_BLOSSOM_LT : C_GOLD);
      }

      addShell(hPivot, hvb.buildMesh(voxelMat));
      hornPivots.push(hPivot);
    }
    addShell(headPivot, vb.buildMesh(voxelMat));

    // Organic Berry-Rosewood Mouth Cavity + Ivory Forest Dragon Fangs
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8f2d3e, roughness: 0.52 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfffdf2, roughness: 0.24 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.070, 16, 12), mouthMat);
    upperPalate.scale.set(0.84, 0.34, 1.50);
    upperPalate.position.set(0, -0.076, 0.25);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.345, 0.040, 0.050], [0.285, 0.028, 0.056], [0.225, 0.022, 0.058]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.0095, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.096, fz);
        addShell(headPivot, fang);
      }
    }

    // Tapered Oak-Bark Lower Jaw with Mossy Chin-Beard Fronds
    const jvb = new VoxelBuilder();
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.0 * FINE_K, 7.5 * FINE_K, 3.8 * FINE_K, 3.1 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x8f2d3e : (y / FINE_K < -2.0 ? C_BELLY_SH : C_BARK_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 2.4 * FINE_K, 2.1 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x8f2d3e : (y / FINE_K < -1.8 ? C_BELLY : C_BARK)));
    // Mossy chin leaf-beard!
    jvb.fillCapsule(0, -2.0 * FINE_K, 11.0 * FINE_K, 0, -4.8 * FINE_K, 8.2 * FINE_K, 1.15 * FINE_K, 1.35 * FINE_K, C_MOSS_LT);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.1 * FINE_K, -1.8 * FINE_K, 8.0 * FINE_K, s * 3.6 * FINE_K, -4.4 * FINE_K, 4.5 * FINE_K, 1.0 * FINE_K, 1.2 * FINE_K, C_MOSS);
      jvb.fillCapsule(s * 3.3 * FINE_K, -1.6 * FINE_K, 3.8 * FINE_K, s * 5.0 * FINE_K, -3.5 * FINE_K, -0.5 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_MOSS_LT);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.060, 16, 12), mouthMat);
    lowerBed.scale.set(0.80, 0.26, 1.52);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.245, 0.032, 0.040], [0.185, 0.024, 0.046], [0.130, 0.018, 0.048]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.0085, len, 8), toothMat);
        lf.position.set(s * fx, 0.022, fz);
        addShell(jawPivot, lf);
      }
    }
  }

  // Animated Dragon Tongue
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0.018, 0.11);
  jawPivot.add(tonguePivot);
  {
    const tMat = new THREE.MeshStandardMaterial({ color: 0xd96b7c, roughness: 0.30 });
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), tMat);
    tMesh.scale.set(0.74, 0.24, 1.82);
    tMesh.position.set(0, 0, 0.045);
    addShell(tonguePivot, tMesh);
  }

  // === 6. 🌪️ RAZOR-LEAF & THORN STORM BREATH VFX (Swirling Emerald Razor-Leaves, Glowing Green Nature Energy & Flying Thorns — ZERO FIRE!) ===
  const stormGroup = new THREE.Group();
  stormGroup.position.set(0, -0.145, 0.25);
  stormGroup.rotation.x = 0.22;
  headPivot.add(stormGroup);

  const stormLight = new THREE.PointLight(0x34d399, 0, 9.5);
  stormLight.position.set(0, 0.05, 0.95);
  stormGroup.add(stormLight);

  function makeNatureWindTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.00, 'rgba(236, 253, 245, 0.96)');
    g.addColorStop(0.28, 'rgba(110, 231, 183, 0.82)');
    g.addColorStop(0.62, 'rgba(45, 160, 105, 0.44)');
    g.addColorStop(0.88, 'rgba(22, 101, 52, 0.12)');
    g.addColorStop(1.00, 'rgba(10, 50, 28, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 20; i++) {
      const x = (i / 20) * 128;
      const sg = ctx.createLinearGradient(x, 256, x, 10);
      sg.addColorStop(0.0, 'rgba(254, 249, 195, 0.50)');
      sg.addColorStop(0.55, 'rgba(82, 183, 136, 0.26)');
      sg.addColorStop(1.0, 'rgba(16, 185, 129, 0.0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, 0, 2 + (i % 3), 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeNatureMistTexture(isGoldPollen = false) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const blobs = isGoldPollen
      ? [[64, 64, 42, 0.95], [52, 54, 22, 0.72], [74, 68, 20, 0.65]]
      : [[64, 64, 40, 0.85], [46, 52, 28, 0.62], [80, 58, 26, 0.60], [58, 80, 26, 0.56], [74, 42, 24, 0.52]];
    for (const [bx, by, br, a] of blobs) {
      const rg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      if (isGoldPollen) {
        rg.addColorStop(0.00, `rgba(255, 253, 220, ${a})`);
        rg.addColorStop(0.40, `rgba(251, 191, 36, ${a * 0.78})`);
        rg.addColorStop(1.00, 'rgba(52, 211, 153, 0)');
      } else {
        rg.addColorStop(0.00, `rgba(220, 252, 231, ${a})`);
        rg.addColorStop(0.35, `rgba(82, 183, 136, ${a * 0.78})`);
        rg.addColorStop(0.70, `rgba(34, 139, 86, ${a * 0.36})`);
        rg.addColorStop(1.00, 'rgba(12, 65, 38, 0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const windTex   = makeNatureWindTexture();
  const mistTex   = makeNatureMistTexture(false);
  const pollenTex = makeNatureMistTexture(true);

  const makeWindCone = (rMouth, rFar, len, hex, opacity) => {
    const geo = new THREE.CylinderGeometry(rFar, rMouth, len, 16, 1, true);
    geo.rotateX(Math.PI * 0.5);
    geo.translate(0, 0, len * 0.5);
    const mat = new THREE.MeshBasicMaterial({
      map: windTex, color: hex, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    stormGroup.add(m);
    return m;
  };
  const windCore = makeWindCone(0.030, 0.18, 1.95, 0xd1fae5, 0.88);
  const windMid  = makeWindCone(0.052, 0.36, 2.55, 0x34d399, 0.52);

  // Swirling Emerald Nature Energy Plumes & Golden Pollen Sparks
  const stormPlumes = [];
  for (let i = 0; i < 64; i++) {
    const mat = new THREE.SpriteMaterial({
      map: mistTex, color: 0xffffff, transparent: true, opacity: 0.76,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    stormGroup.add(sp);
    stormPlumes.push({
      sprite: sp, kind: 'wind', seed: i / 64,
      ang: i * 2.39996,
      radMul: 0.30 + ((i * 37) % 10) * 0.09,
      rotSpd: (i % 2 === 0 ? 1 : -1) * (2.2 + (i % 5) * 0.7),
      turbFreq: 2.6 + (i % 6) * 0.7,
    });
  }
  for (let i = 0; i < 32; i++) {
    const mat = new THREE.SpriteMaterial({
      map: pollenTex, color: 0xfef08a, transparent: true, opacity: 0.92,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    stormGroup.add(sp);
    stormPlumes.push({
      sprite: sp, kind: 'pollen', seed: i / 32,
      ang: i * 2.39996 + 1.1,
      radMul: 0.58 + (i % 7) * 0.14,
      rotSpd: 0,
      turbFreq: 3.4 + (i % 5) * 0.8,
    });
  }

  // 56 High-Velocity Spinning 3D Emerald Razor-Leaves & Woody Thorns!
  const leafBladeGeo = new THREE.OctahedronGeometry(0.078, 0);
  leafBladeGeo.scale(0.58, 0.14, 1.85); // crisp flat diamond razor-leaf blade!
  const leafBladeMat = new THREE.MeshStandardMaterial({
    color: 0x52b788, emissive: 0x10b981, emissiveIntensity: 0.65,
    roughness: 0.28, metalness: 0.12, side: THREE.DoubleSide,
  });
  const thornGeo = new THREE.ConeGeometry(0.024, 0.22, 6);
  thornGeo.rotateX(Math.PI * 0.5);
  const thornMat = new THREE.MeshStandardMaterial({
    color: 0x4a3525, emissive: 0x2d6a4f, emissiveIntensity: 0.45,
    roughness: 0.45, metalness: 0.10,
  });

  const stormProjectiles = Array.from({ length: 56 }, (_, i) => {
    const isThorn = i % 3 === 0;
    const m = new THREE.Mesh(isThorn ? thornGeo : leafBladeGeo, isThorn ? thornMat : leafBladeMat);
    stormGroup.add(m);
    return {
      mesh: m,
      isThorn,
      seed: i / 56,
      ang: i * 2.39996 + 0.4,
      spreadMul: 0.40 + ((i * 29) % 11) * 0.12,
      spd: isThorn ? (2.3 + (i % 5) * 0.24) : (1.85 + (i % 6) * 0.22),
      spinX: (i % 2 === 0 ? 1 : -1) * (8 + (i % 5) * 2.5),
      spinY: (i % 3 === 0 ? 1 : -1) * (7 + (i % 4) * 2.2),
      scBase: isThorn ? (0.85 + (i % 4) * 0.15) : (0.95 + (i % 5) * 0.18),
    };
  });

  const _natureHot  = new THREE.Color(0xecfdf5);
  const _natureMid  = new THREE.Color(0x34d399);
  const _natureCool = new THREE.Color(0x15803d);
  stormGroup.visible = false;

  // === 6B. 🌿 12 ARTICULATED GROUND-GRASPING THORNY EMERALD VINES (Erupting & Coiling during Leaf-Storm Attack!) ===
  const vineGroup = new THREE.Group();
  vineGroup.name = 'GroundGraspingVines';
  vineGroup.visible = false;
  root.add(vineGroup);

  const vineStemMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f, emissive: 0x10b981, emissiveIntensity: 0.38,
    roughness: 0.42, metalness: 0.08,
  });
  const vineTipMat = new THREE.MeshStandardMaterial({
    color: 0x52b788, emissive: 0x34d399, emissiveIntensity: 0.48,
    roughness: 0.34, metalness: 0.10,
  });
  const vineThornMat = new THREE.MeshStandardMaterial({
    color: 0x362417, emissive: 0x1e4d38, emissiveIntensity: 0.30,
    roughness: 0.50, metalness: 0.06,
  });
  const vineMoundMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1d, emissive: 0x14532d, emissiveIntensity: 0.35,
    roughness: 0.72, metalness: 0.04,
  });

  const vineSegSpecs = [
    { len: 0.38, rBot: 0.068, rTop: 0.055 },
    { len: 0.36, rBot: 0.055, rTop: 0.044 },
    { len: 0.34, rBot: 0.044, rTop: 0.034 },
    { len: 0.30, rBot: 0.034, rTop: 0.023 },
    { len: 0.28, rBot: 0.023, rTop: 0.004 },
  ];
  const vineSegGeos = vineSegSpecs.map((s) => {
    const g = new THREE.CylinderGeometry(s.rTop, s.rBot, s.len, 7, 2);
    g.translate(0, s.len * 0.5, 0);
    return g;
  });
  const vineSmallThornGeo = new THREE.ConeGeometry(0.016, 0.095, 5);
  const vineMoundGeo = new THREE.ConeGeometry(0.16, 0.14, 7);
  vineMoundGeo.translate(0, 0.06, 0);

  const vineSpecs = [
    { x: -1.15, z: 1.55, sc: 0.95, delay: 0.00, grabSpd: 3.4, writheSpd: 4.8, curlDir:  1, ph: 0.2 },
    { x:  1.10, z: 1.65, sc: 0.98, delay: 0.02, grabSpd: 3.6, writheSpd: 5.0, curlDir: -1, ph: 1.1 },
    { x: -1.85, z: 2.15, sc: 1.08, delay: 0.04, grabSpd: 3.2, writheSpd: 4.5, curlDir:  1, ph: 2.0 },
    { x:  1.90, z: 2.25, sc: 1.05, delay: 0.05, grabSpd: 3.5, writheSpd: 4.7, curlDir: -1, ph: 2.9 },
    { x: -0.55, z: 2.65, sc: 1.12, delay: 0.06, grabSpd: 3.8, writheSpd: 5.3, curlDir:  1, ph: 3.7 },
    { x:  0.65, z: 2.85, sc: 1.10, delay: 0.07, grabSpd: 3.7, writheSpd: 5.1, curlDir: -1, ph: 4.5 },
    { x: -2.18, z: 3.25, sc: 1.20, delay: 0.09, grabSpd: 3.1, writheSpd: 4.4, curlDir:  1, ph: 5.2 },
    { x:  2.18, z: 3.40, sc: 1.18, delay: 0.10, grabSpd: 3.3, writheSpd: 4.6, curlDir: -1, ph: 0.7 },
    { x: -1.35, z: 4.05, sc: 1.24, delay: 0.12, grabSpd: 3.5, writheSpd: 4.9, curlDir:  1, ph: 1.8 },
    { x:  1.30, z: 4.20, sc: 1.22, delay: 0.13, grabSpd: 3.4, writheSpd: 4.8, curlDir: -1, ph: 2.6 },
    { x: -0.75, z: 4.85, sc: 1.15, delay: 0.15, grabSpd: 3.9, writheSpd: 5.4, curlDir:  1, ph: 3.9 },
    { x:  0.80, z: 5.15, sc: 1.16, delay: 0.16, grabSpd: 3.6, writheSpd: 5.2, curlDir: -1, ph: 4.9 },
  ];

  const graspingVines = vineSpecs.map((spec, vi) => {
    const base = new THREE.Group();
    base.position.set(spec.x, 0, spec.z);
    const baseYaw = Math.atan2(-spec.x, 3.25 - spec.z);
    base.rotation.y = baseYaw;
    vineGroup.add(base);

    // Mossy erupting earth/root mound at ground level
    const mound = new THREE.Mesh(vineMoundGeo, vineMoundMat);
    mound.rotation.y = vi * 0.9;
    base.add(mound);

    const stemRoot = new THREE.Group();
    base.add(stemRoot);

    const segs = [];
    let parent = stemRoot;
    for (let k = 0; k < vineSegSpecs.length; k++) {
      const sInfo = vineSegSpecs[k];
      const pivot = new THREE.Group();
      if (k > 0) pivot.position.set(0, vineSegSpecs[k - 1].len * 0.94, 0);
      parent.add(pivot);

      const segMesh = new THREE.Mesh(vineSegGeos[k], k >= 3 ? vineTipMat : vineStemMat);
      segMesh.castShadow = true;
      segMesh.receiveShadow = true;
      pivot.add(segMesh);

      // Sharp woody thorns jutting along each vine segment
      const thornCount = k < 4 ? 2 : 1;
      for (let ti = 0; ti < thornCount; ti++) {
        const th = new THREE.Mesh(vineSmallThornGeo, vineThornMat);
        const a = (k * 2.1 + ti * Math.PI + vi * 0.7);
        const r = THREE.MathUtils.lerp(sInfo.rBot, sInfo.rTop, 0.35 + ti * 0.40);
        const yPos = sInfo.len * (0.30 + ti * 0.42);
        th.position.set(Math.cos(a) * r, yPos, Math.sin(a) * r);
        th.rotation.order = 'YXZ';
        th.rotation.y = -a + Math.PI * 0.5;
        th.rotation.x = 1.08;
        th.scale.setScalar(1.0 - k * 0.14);
        pivot.add(th);
      }

      // Lush emerald razor-leaves sprouting from alternating sides of the vine
      if (k >= 1 && k <= 3) {
        const lf = new THREE.Mesh(leafBladeGeo, leafBladeMat);
        const la = (k % 2 === 0 ? 1 : -1) * 1.15 + vi * 0.3;
        lf.position.set(Math.cos(la) * (sInfo.rBot + 0.02), sInfo.len * 0.58, Math.sin(la) * (sInfo.rBot + 0.02));
        lf.rotation.set(0.35, -la, (k % 2 === 0 ? -0.55 : 0.55));
        lf.scale.setScalar(0.92 - k * 0.12);
        pivot.add(lf);
      }

      segs.push(pivot);
      parent = pivot;
    }

    return { base, mound, stemRoot, segs, spec, baseYaw };
  });

  // === 7. 4 LITHE FOREST-GUARDIAN CLAWED LIMBS (Zero Wings!) ===
  const clawMat     = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.34, metalness: 0.06 });
  const clawBaseMat = new THREE.MeshStandardMaterial({ color: C_BARK_DK, roughness: 0.48, metalness: 0.05 });

  function addSplayedClaws(pawPad, scale = 1.0) {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, 0.2 * FINE_K, 0.4 * FINE_K, 3.5 * scale * FINE_K, 2.2 * scale * FINE_K, 3.3 * scale * FINE_K, C_BARK_DK);

    const frontDigits = [
      { yaw:  0.46, len1: 0.102, len2: 0.080, r: 1.50, clawLen: 0.118, xOff: -0.042 },
      { yaw:  0.00, len1: 0.122, len2: 0.092, r: 1.66, clawLen: 0.136, xOff:  0.000 },
      { yaw: -0.46, len1: 0.102, len2: 0.080, r: 1.50, clawLen: 0.118, xOff:  0.042 },
    ];
    for (const d of frontDigits) {
      const sx = Math.sin(d.yaw), cz = Math.cos(d.yaw);
      const l1 = d.len1 * scale, l2 = d.len2 * scale;
      const p0x = d.xOff * scale, p0y = 0.004 * scale, p0z = 0.032 * scale;
      const p1x = p0x + sx * l1,  p1y = 0.016 * scale, p1z = p0z + cz * l1;
      const p2x = p1x + sx * l2,  p2y = -0.018 * scale, p2z = p1z + cz * l2;

      vb.fillCapsule(p0x / S_FINE, p0y / S_FINE, p0z / S_FINE, p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, d.r * scale, d.r * scale, C_BARK_DK);
      vb.fillCapsule(p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, p2x / S_FINE, p2y / S_FINE, p2z / S_FINE, (d.r * 0.84) * scale, (d.r * 0.84) * scale, C_MOSS);

      const talonGroup = new THREE.Group();
      talonGroup.position.set(p2x, p2y, p2z);
      talonGroup.rotation.y = d.yaw;
      pawPad.add(talonGroup);

      const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.019 * scale, d.clawLen * 0.56 * scale, 8), clawBaseMat);
      baseCone.rotation.x = Math.PI * 0.42;
      baseCone.position.set(0, -0.002 * scale, d.clawLen * 0.24 * scale);
      addShell(talonGroup, baseCone);

      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.014 * scale, d.clawLen * 0.72 * scale, 8), clawMat);
      hookTip.rotation.x = Math.PI * 0.62;
      hookTip.position.set(0, -0.018 * scale, d.clawLen * 0.52 * scale);
      addShell(talonGroup, hookTip);
    }

    // Rear grasping root-talon
    const hl1 = 0.090 * scale, hl2 = 0.066 * scale;
    const h0y = 0.006 * scale, h0z = -0.032 * scale;
    const h1y = 0.014 * scale, h1z = h0z - hl1;
    const h2y = -0.014 * scale, h2z = h1z - hl2;
    vb.fillCapsule(0, h0y / S_FINE, h0z / S_FINE, 0, h1y / S_FINE, h1z / S_FINE, 1.45 * scale, 1.45 * scale, C_BARK_DK);
    vb.fillCapsule(0, h1y / S_FINE, h1z / S_FINE, 0, h2y / S_FINE, h2z / S_FINE, 1.22 * scale, 1.22 * scale, C_MOSS);

    const rearTalon = new THREE.Group();
    rearTalon.position.set(0, h2y, h2z);
    pawPad.add(rearTalon);
    const rBase = new THREE.Mesh(new THREE.ConeGeometry(0.017 * scale, 0.062 * scale, 8), clawBaseMat);
    rBase.rotation.x = -Math.PI * 0.44;
    rBase.position.set(0, -0.002 * scale, -0.026 * scale);
    addShell(rearTalon, rBase);
    const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.012 * scale, 0.078 * scale, 8), clawMat);
    rTip.rotation.x = -Math.PI * 0.64;
    rTip.position.set(0, -0.018 * scale, -0.054 * scale);
    addShell(rearTalon, rTip);

    addShell(pawPad, vb.buildMesh(voxelMat, S_FINE));
  }

  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.21, 0.12, -0.02);
    chest.add(scapula);
    registerJoint(scapula, `${tag}肩胛`, 0.036);
    registerBone(chest, scapula);

    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.07, -0.17, 0.16);
    scapula.add(shoulder);
    registerJoint(shoulder, `${tag}肩`, 0.042);
    registerBone(scapula, shoulder);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 2, 0, sideSign * 1.1, -11.5, -6.5, 5.2, 5.6, dragonLimbColor);
      // Small moss-leaf tuft on outer shoulder
      vb.fillEllipsoid(sideSign * 4.5, -2.5, -2.0, 1.8, 1.5, 2.6, C_MOSS_LT);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.025, -0.25, -0.14);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.036);
    registerBone(shoulder, elbow);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.1, -13.8, 3.0, 3.9, 4.1, dragonLimbColor);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.025, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.032);
    registerBone(elbow, wrist);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, 0, -5.8, 2.5, 3.1, 3.3, C_BARK_DK);
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}前爪掌`, 0.028);
    registerBone(wrist, pawPad);
    addSplayedClaws(pawPad, 1.12);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.24);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}前爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.21 };
  }

  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.27, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.044);
    registerBone(pelvis, hip);
    {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(sideSign * 1.2, -3.5, 1.5, 7.2, 9.4, 9.2, dragonLimbColor);
      vb.fillCapsule(0, 2, 0, sideSign * 1.6, -11.8, 5.8, 6.4, 7.4, dragonLimbColor);
      vb.fillEllipsoid(sideSign * 5.8, -1.5, 0.5, 2.0, 1.6, 3.0, C_MOSS_LT);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.038, -0.26, 0.13);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.038);
    registerBone(hip, knee);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.8, -11.4, -7.8, 4.7, 5.1, dragonLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.040, -0.25, -0.18);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節`, 0.036);
    registerBone(knee, hock);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.8, 3.6, 3.9, C_BARK_DK);
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.09);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後爪掌`, 0.030);
    registerBone(hock, pawPad);
    addSplayedClaws(pawPad, 1.20);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.26);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}後爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { hip, knee, hock, pawPad, toeTip };
  }

  const legFL = buildForeleg( 1, '左前');
  const legFR = buildForeleg(-1, '右前');
  const legHL = buildHindleg( 1, '左後');
  const legHR = buildHindleg(-1, '右後');

  // === 8. 8-SEGMENT FLEXIBLE FLOWERING VINE-WHIP TAIL (Bark-to-Vine Taper + Leafy Fronds + Blossom Crown Tip!) ===
  const tailSegs = [];
  let tailParent = pelvis;
  const tailOffsets = [
    [0,  0.02, -0.22],
    [0, -0.02, -0.29],
    [0, -0.03, -0.29],
    [0, -0.02, -0.28],
    [0,  0.00, -0.27],
    [0,  0.02, -0.26],
    [0,  0.04, -0.25],
    [0,  0.05, -0.24],
  ];
  const tailRadii = [7.8, 6.6, 5.5, 4.5, 3.6, 2.8, 2.1, 1.5];
  for (let i = 0; i < 8; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `藤尾${i + 1}`, 0.032 - i * 0.0024);
    registerBone(tailParent, tp);
    const vb = new VoxelBuilder();
    const r = tailRadii[i] * FINE_K;
    const capLen = (i < 4 ? -14.2 : -13.6) * FINE_K;
    vb.fillCapsule(0, 0, 0, 0, -0.4 * FINE_K, capLen, r, r * 1.04, (x, y, z, t) => {
      if (y / FINE_K < -tailRadii[i] * 0.42) return C_BELLY_SH;
      // Smoothly transitions from ancient bark at base to lush emerald vine toward the whip tip!
      if (i >= 4) return (Math.abs(Math.floor(z / (4.0 * FINE_K))) % 2 === 0) ? C_MOSS : C_MOSS_LT;
      if (Math.abs(Math.floor(z / (4.5 * FINE_K))) % 2 === 0 && y > 0) return C_MOSS;
      return C_BARK;
    });
    // Leafy vine fronds sprouting alternately along the tail!
    const leafSide = (i % 2 === 0 ? 1 : -1);
    const spH = (3.4 - i * 0.20) * FINE_K;
    vb.fillCapsule(0, r * 0.80, -4.5 * FINE_K, 0, r * 0.80 + spH, -7.8 * FINE_K, 1.15 * FINE_K, 1.65 * FINE_K, C_MOSS_LT);
    vb.fillCapsule(leafSide * r * 0.7, 0, -8.5 * FINE_K, leafSide * (r + 3.2 * FINE_K), 1.4 * FINE_K, -11.5 * FINE_K, 1.1 * FINE_K, 1.8 * FINE_K, C_LEAF_HI);
    if (i === 2 || i === 5) {
      vb.fillEllipsoid(leafSide * (r + 2.2 * FINE_K), 1.6 * FINE_K, -10.0 * FINE_K, 1.3 * FINE_K, 1.3 * FINE_K, 1.3 * FINE_K, i === 2 ? C_BLOSSOM : C_GOLD);
    }

    // Lush Flowering Vine-Whip Blossom Crown on the last segment!
    if (i === 7) {
      // Fanning emerald sepal leaves
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        vb.fillCapsule(
          0, 0.5 * FINE_K, -13.5 * FINE_K,
          Math.cos(a) * 5.2 * FINE_K, 0.5 * FINE_K + Math.sin(a) * 4.4 * FINE_K, -18.5 * FINE_K,
          1.3 * FINE_K, 1.6 * FINE_K, C_MOSS_LT
        );
      }
      // Blooming pink sakura-lotus flower & warm golden stamen heart!
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.31;
        vb.fillEllipsoid(
          Math.cos(a) * 3.2 * FINE_K, 0.8 * FINE_K + Math.sin(a) * 3.0 * FINE_K, -17.5 * FINE_K,
          2.0 * FINE_K, 2.0 * FINE_K, 2.6 * FINE_K, k % 2 === 0 ? C_BLOSSOM : C_BLOSSOM_LT
        );
      }
      vb.fillEllipsoid(0, 0.8 * FINE_K, -18.6 * FINE_K, 2.0 * FINE_K, 2.0 * FINE_K, 2.2 * FINE_K, C_GOLD);
      // Graceful curling vine-whip tendril extending past the blossom!
      vb.fillCapsule(0, 1.0 * FINE_K, -19.5 * FINE_K, 0, 5.2 * FINE_K, -24.8 * FINE_K, 0.9 * FINE_K, 1.1 * FINE_K, C_LEAF_HI);
    }
    addShell(tp, vb.buildMesh(voxelMat, S_FINE));
    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.08, -0.35);
  tailParent.add(tailTip);
  registerJoint(tailTip, '花藤尾尖', 0.022);
  registerBone(tailParent, tailTip);

  // === 8B. 🌸 GROUND BOTANICAL SUMMONING CIRCLE + RISING POLLEN/LEAVES + 8 ANCIENT TREANTS (樹精) + 18 GLOWING FOREST FAIRIES (小妖精)! ===
  const summonGroup = new THREE.Group();
  summonGroup.visible = false;
  root.add(summonGroup);

  function makeBotanicalMandalaTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 248);
    if (isInner) {
      bg.addColorStop(0.00, 'rgba(254, 249, 195, 0.86)');
      bg.addColorStop(0.32, 'rgba(82, 183, 136, 0.56)');
      bg.addColorStop(0.72, 'rgba(45, 106, 79, 0.22)');
      bg.addColorStop(1.00, 'rgba(12, 45, 28, 0.0)');
    } else {
      bg.addColorStop(0.00, 'rgba(52, 211, 153, 0.12)');
      bg.addColorStop(0.68, 'rgba(45, 106, 79, 0.28)');
      bg.addColorStop(0.92, 'rgba(251, 191, 36, 0.45)');
      bg.addColorStop(1.00, 'rgba(12, 45, 28, 0.0)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#fef08a' : '#52b788';
    ctx.shadowColor = isInner ? '#fbbf24' : '#34d399';
    ctx.shadowBlur = 16;

    if (!isInner) {
      for (const [r, lw] of [[236, 6], [220, 3], [174, 4]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 8-petal botanical lotus / leaf mandala spokes
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(64, -36, 174, 0);
        ctx.quadraticCurveTo(64, 36, 0, 0);
        ctx.stroke();
        ctx.restore();
      }
      // Botanical leaf & blossom glyphs around outer ring
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyphs = ['✿','🌿','✦','❀','🍃','✧','✿','🌿','✦','❀','🍃','✧','✿','🌿','✦','❀'];
      for (let i = 0; i < glyphs.length; i++) {
        const a = (i / glyphs.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(glyphs[i], 0, 0);
        ctx.restore();
      }
    } else {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 136, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.stroke();
      // 12-petal golden floral star inside
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.quadraticCurveTo(84, -22, 136, 0);
        ctx.quadraticCurveTo(84, 22, 32, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Horizontal Ground Botanical Mandala Summoning Circle (y = 0.05 on floor!)
  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 0.05, 0.20);
  circlePivot.rotation.x = -Math.PI * 0.5;
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeBotanicalMandalaTexture(false), transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeBotanicalMandalaTexture(true), transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), innerCircleMat);
  innerCircleMesh.position.z = 0.03;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0x52b788, 0, 15.0);
  summonLight.position.set(0, 1.5, 0.3);
  summonGroup.add(summonLight);

  // 56 Rising Glowing Pollen & Drifting Emerald Leaf Particles from the Summoning Circle!
  const summonPollen = Array.from({ length: 56 }, (_, i) => {
    const isLeaf = i % 3 === 0;
    const obj = isLeaf
      ? new THREE.Mesh(leafBladeGeo, leafBladeMat)
      : new THREE.Sprite(new THREE.SpriteMaterial({
          map: pollenTex, color: i % 2 === 0 ? 0xfef08a : 0x6ee7b7,
          transparent: true, opacity: 0.90, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
    summonGroup.add(obj);
    return {
      obj, isLeaf,
      seed: i / 56,
      ang: i * 2.39996,
      rad: 0.75 + ((i * 31) % 15) * 0.22,
      spd: 0.22 + (i % 6) * 0.05,
      maxH: 2.2 + (i % 5) * 0.55,
    };
  });

  // === Shared BufferGeometry for 8 Ancient Treants (樹精) & 18 Glowing Forest Fairies (小妖精) ===
  const forestSpiritGeos = (() => {
    const S_TR = 0.026; // Treant voxel scale (tall gnarled ancient tree-spirits!)
    const trBody = new VoxelBuilder();
    // Gnarled mossy oak trunk + shoulder boughs
    trBody.fillCapsule(0, 8, 0, 0, 26, 0, 5.2, 4.8, (x, y, z) => {
      if (y > 20 && Math.abs(x) < 4) return C_MOSS;
      return ((x + y) % 3 === 0) ? C_BARK_DK : C_BARK;
    });
    // Mossy shoulders & gnarled brow ridge
    trBody.fillEllipsoid(0, 23, 0, 7.6, 3.8, 5.2, (x, y) => (y > 24 ? C_MOSS_LT : C_BARK));
    // Glowing amber-green ancient treant eyes!
    trBody.fillEllipsoid(-2.2, 20.5, 4.3, 1.1, 0.9, 0.9, 0xfef08a);
    trBody.fillEllipsoid( 2.2, 20.5, 4.3, 1.1, 0.9, 0.9, 0xfef08a);
    trBody.set(-2, 20, 5, 0x86efac); trBody.set(2, 20, 5, 0x86efac);
    // Lush multi-tiered leafy canopy crown + pink/gold forest blossoms!
    trBody.fillEllipsoid(0, 32, 0, 11.2, 6.8, 10.2, (x, y, z) => {
      const h = Math.abs(Math.round(x * 3 + y * 5 + z * 7)) % 11;
      if (h === 0) return C_BLOSSOM;
      if (h === 1) return C_GOLD;
      if (h < 5) return C_LEAF_HI;
      if (h < 8) return C_MOSS_LT;
      return C_MOSS;
    });
    trBody.fillEllipsoid(-6.5, 30, 3.2, 5.5, 4.4, 5.2, C_MOSS_LT);
    trBody.fillEllipsoid( 6.5, 30, -2.5, 5.8, 4.6, 5.2, C_MOSS);
    trBody.fillEllipsoid(0, 37, -1.0, 7.0, 4.0, 6.6, C_LEAF_HI);

    const makeTreantArm = (s) => {
      const vb = new VoxelBuilder();
      // Long gnarled swinging branch-arm + leafy twig fingers!
      vb.fillCapsule(0, 0, 0, s * 4.0, -10.5, 2.5, 2.2, 2.2, C_BARK);
      vb.fillCapsule(s * 4.0, -10.5, 2.5, s * 5.2, -19.5, 7.5, 1.6, 1.6, C_BARK_DK);
      // Branching twig fingers
      vb.fillCapsule(s * 5.2, -19.5, 7.5, s * 6.8, -23.5, 10.5, 0.9, 0.9, C_ANTLER_TIP);
      vb.fillCapsule(s * 5.2, -19.5, 7.5, s * 3.4, -24.0, 9.8, 0.9, 0.9, C_ANTLER_TIP);
      vb.fillEllipsoid(s * 4.5, -9.0, 2.0, 2.4, 2.0, 2.4, C_MOSS_LT);
      return vb.buildMesh(voxelMat, S_TR).geometry;
    };
    const makeTreantLeg = (s) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, s * 1.4, -9.5, 0.8, 2.5, 2.5, C_BARK_DK);
      vb.fillCapsule(s * 1.4, -9.5, 0.8, s * 2.2, -11.0, 4.5, 1.7, 1.8, C_BARK);
      return vb.buildMesh(voxelMat, S_TR).geometry;
    };

    // Tiny Luminous Forest Fairy / Pixie (小妖精) shared BufferGeometry!
    const S_FY = 0.015;
    const fyBody = new VoxelBuilder();
    fyBody.fillEllipsoid(0, 5.5, 0, 2.2, 2.2, 2.2, 0xffffff); // luminous fairy head
    fyBody.fillCapsule(0, 3.0, 0, 0, -2.5, 0, 1.7, 1.7, 0xffffff); // petite torso
    fyBody.fillEllipsoid(0, -3.2, 0, 3.2, 2.4, 3.2, 0xffffff); // flared petal dress!

    const makeFairyWing = (s) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(s * 0.14, 0.16, s * 0.24, 0.10, s * 0.19, -0.02);
      shape.bezierCurveTo(s * 0.14, -0.06, s * 0.06, -0.02, 0, -0.03);
      shape.bezierCurveTo(s * 0.12, -0.07, s * 0.14, -0.17, s * 0.06, -0.16);
      shape.bezierCurveTo(s * 0.02, -0.15, 0, -0.06, 0, 0);
      return new THREE.ShapeGeometry(shape, 8);
    };

    return {
      treant: {
        body: trBody.buildMesh(voxelMat, S_TR).geometry,
        armL: makeTreantArm( 1),
        armR: makeTreantArm(-1),
        legL: makeTreantLeg( 1),
        legR: makeTreantLeg(-1),
      },
      fairy: {
        body: fyBody.buildMesh(voxelMat, S_FY).geometry,
        wingL: makeFairyWing( 1),
        wingR: makeFairyWing(-1),
      },
    };
  })();

  // 8 Ancient Treants (樹精)
  const treants = Array.from({ length: 8 }, () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(forestSpiritGeos.treant.body, voxelMat);
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    const armL = new THREE.Group(); armL.position.set( 0.18, 0.58, 0.02); armL.add(new THREE.Mesh(forestSpiritGeos.treant.armL, voxelMat)); g.add(armL);
    const armR = new THREE.Group(); armR.position.set(-0.18, 0.58, 0.02); armR.add(new THREE.Mesh(forestSpiritGeos.treant.armR, voxelMat)); g.add(armR);
    const legL = new THREE.Group(); legL.position.set( 0.09, 0.26, 0);    legL.add(new THREE.Mesh(forestSpiritGeos.treant.legL, voxelMat)); g.add(legL);
    const legR = new THREE.Group(); legR.position.set(-0.09, 0.26, 0);    legR.add(new THREE.Mesh(forestSpiritGeos.treant.legR, voxelMat)); g.add(legR);
    g.visible = false;
    summonGroup.add(g);
    return { group: g, armL, armR, legL, legR, spec: {} };
  });

  // 18 Glowing Forest Fairies / Pixies (小妖精) in pastel emerald, warm gold & sakura pink!
  const fairyPalettes = [
    { body: 0x6ee7b7, emis: 0x34d399, wing: 0xa7f3d0 }, // pastel emerald
    { body: 0xfef08a, emis: 0xfbbf24, wing: 0xfef9c3 }, // warm golden pixie
    { body: 0xf9a8d4, emis: 0xf472b6, wing: 0xfbcfe8 }, // sakura pink fairy
  ];
  const fairyBodyMats = fairyPalettes.map((p) => new THREE.MeshStandardMaterial({
    color: p.body, emissive: p.emis, emissiveIntensity: 0.95, roughness: 0.20,
  }));
  const fairyWingMats = fairyPalettes.map((p) => new THREE.MeshBasicMaterial({
    color: p.wing, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));

  // Soft Pinkish-Gold Charm Shimmer Texture for the 18 Dazzling Fairies
  function makeCharmShimmerTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const rg = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
    rg.addColorStop(0.00, 'rgba(255, 250, 224, 0.92)');
    rg.addColorStop(0.28, 'rgba(255, 183, 213, 0.72)');
    rg.addColorStop(0.60, 'rgba(255, 111, 165, 0.34)');
    rg.addColorStop(1.00, 'rgba(255, 111, 165, 0.00)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 128, 128);
    // Soft 4-point pinkish-gold sparkle glint
    ctx.save();
    ctx.translate(64, 64);
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI * 0.5);
      const sg = ctx.createLinearGradient(0, 0, 54, 0);
      sg.addColorStop(0, 'rgba(255, 245, 210, 0.75)');
      sg.addColorStop(0.5, 'rgba(255, 158, 199, 0.32)');
      sg.addColorStop(1, 'rgba(255, 158, 199, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(54, 0); ctx.lineTo(0, 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const charmShimmerTex = makeCharmShimmerTexture();

  const fairies = Array.from({ length: 18 }, (_, i) => {
    const pi = i % 3;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(forestSpiritGeos.fairy.body, fairyBodyMats[pi]));
    const wingL = new THREE.Group(); wingL.position.set( 0.015, 0.03, -0.02); wingL.add(new THREE.Mesh(forestSpiritGeos.fairy.wingL, fairyWingMats[pi])); g.add(wingL);
    const wingR = new THREE.Group(); wingR.position.set(-0.015, 0.03, -0.02); wingR.add(new THREE.Mesh(forestSpiritGeos.fairy.wingR, fairyWingMats[pi])); g.add(wingR);
    // Soft luminous fairy halo sprite
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: pollenTex, color: fairyPalettes[pi].wing, transparent: true, opacity: 0.65,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.set(0.32, 0.32, 1);
    g.add(halo);
    // Dreamy pinkish-gold charm shimmer aura around each fluttering fairy!
    const charmMat = new THREE.SpriteMaterial({
      map: charmShimmerTex, color: i % 2 === 0 ? 0xffb7d5 : 0xffe0b2, transparent: true, opacity: 0.58,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const charmHalo = new THREE.Sprite(charmMat);
    charmHalo.scale.set(0.56, 0.56, 1);
    g.add(charmHalo);
    g.visible = false;
    summonGroup.add(g);
    return { group: g, wingL, wingR, charmHalo, spec: {} };
  });

  // 72 Glowing Pink Cherry-Blossom Petals (櫻花花瓣) continuously fluttering off the 18 Fairies!
  const sakuraPetalGeo = (() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.036);
    shape.bezierCurveTo( 0.034, -0.020,  0.038,  0.022,  0.012,  0.042);
    shape.lineTo(0, 0.028); // delicate sakura petal notch
    shape.lineTo(-0.012, 0.042);
    shape.bezierCurveTo(-0.038,  0.022, -0.034, -0.020,  0,     -0.036);
    return new THREE.ShapeGeometry(shape, 6);
  })();
  const sakuraPetalMats = [0xff9ec7, 0xffb7d5, 0xff6fa5].map((hex) => new THREE.MeshStandardMaterial({
    color: hex, emissive: hex, emissiveIntensity: 0.85,
    roughness: 0.25, metalness: 0.04, side: THREE.DoubleSide,
  }));
  const sakuraPetals = Array.from({ length: 72 }, (_, i) => {
    const mesh = new THREE.Mesh(sakuraPetalGeo, sakuraPetalMats[i % 3]);
    mesh.visible = false;
    summonGroup.add(mesh);
    return {
      mesh,
      fairyIdx: i % 18,
      waveOff: Math.floor(i / 18) * 0.25 + ((i * 19) % 11) * 0.018,
      life: 2.25 + (i % 7) * 0.20,
      fallDist: 0.95 + (i % 6) * 0.24,
      outSpd: 0.42 + (i % 5) * 0.14,
      swirlDir: i % 2 === 0 ? 1 : -1,
      swirlAmt: 0.22 + (i % 5) * 0.07,
      tumX: (i % 2 === 0 ? 1 : -1) * (2.6 + (i % 5) * 0.65),
      tumY: (i % 3 === 0 ? 1 : -1) * (3.1 + (i % 4) * 0.72),
      tumZ: (i % 2 === 0 ? -1 : 1) * (2.2 + (i % 6) * 0.52),
      scBase: 0.85 + (i % 5) * 0.14,
      ph: i * 1.6180339,
    };
  });
  const _fairySpawnPos = new THREE.Vector3();

  let lastSummonRollT = 999;
  function rollForestSpirits() {
    for (let i = 0; i < treants.length; i++) {
      const side = (i % 2 === 0 ? 1 : -1);
      const lane = Math.floor(i / 2);
      treants[i].spec = {
        side,
        x0: side * (1.45 + lane * 0.72 + Math.random() * 0.35),
        zStart: -3.2 - lane * 0.95,
        delay: 0.65 + i * 0.38,
        sc: 1.05 + Math.random() * 0.35,
        spd: 0.85 + Math.random() * 0.28,
        ph: Math.random() * Math.PI * 2,
      };
    }
    for (let i = 0; i < fairies.length; i++) {
      fairies[i].spec = {
        ang0: (i / fairies.length) * Math.PI * 2 + Math.random() * 0.3,
        radius: 1.15 + (i % 6) * 0.48 + Math.random() * 0.25,
        height: 0.75 + (i % 5) * 0.42 + Math.random() * 0.25,
        orbitSpd: (i % 2 === 0 ? 1 : -1) * (0.75 + (i % 4) * 0.25),
        bobSpd: 2.2 + (i % 5) * 0.55,
        delay: 0.35 + (i / fairies.length) * 2.2,
        sc: 0.88 + Math.random() * 0.36,
        ph: Math.random() * Math.PI * 2,
      };
    }
  }
  rollForestSpirits();

  // === 9. X-Ray Transparency & Live Skeleton Sync (No Wings!) ===
  let xrayEnabled = false;
  let shellOpacity = 1.0;

  function applyShellVisuals() {
    const effOp = xrayEnabled ? Math.min(shellOpacity, 0.16) : shellOpacity;
    const isTrans = effOp < 0.99;
    for (const m of shellMaterials) {
      m.transparent = isTrans;
      m.opacity = effOp;
      m.depthWrite = !isTrans;
      m.needsUpdate = true;
    }
    for (const mesh of shellMeshes) {
      mesh.visible = effOp > 0.01;
      mesh.castShadow = !isTrans;
    }
    skelGroup.visible = xrayEnabled;
    skelRibGroup.visible = xrayEnabled;
  }
  function setSkeletonXRay(enabled, customOp = null) {
    xrayEnabled = Boolean(enabled);
    shellOpacity = customOp !== null ? THREE.MathUtils.clamp(customOp, 0, 1) : (xrayEnabled ? 0.14 : 1.0);
    applyShellVisuals();
  }
  function setShellOpacity(op) {
    shellOpacity = THREE.MathUtils.clamp(op, 0, 1);
    applyShellVisuals();
  }

  const _invRoot = new THREE.Matrix4();
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();

  const localPos = (pivot, out = new THREE.Vector3()) => pivot.getWorldPosition(out).applyMatrix4(_invRoot);

  function syncSkeletonOverlay() {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();

    if (!skelGroup.visible) return;
    for (const j of jointNodes) {
      localPos(j.pivot, _pA);
      j.mesh.position.copy(_pA);
    }
    for (const b of boneLinks) {
      localPos(b.aPivot, _pA);
      localPos(b.bPivot, _pB);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len < 1e-4) { b.mesh.visible = false; continue; }
      b.mesh.visible = true;
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      b.mesh.position.copy(_mid);
      b.mesh.scale.set(1, len, 1);
      _quat.setFromUnitVectors(_up, _dir.normalize());
      b.mesh.quaternion.copy(_quat);
    }
  }

  // === 10. 2-Bone Analytical Quadruped IK ===
  const FL_L1 = Math.hypot(-0.25, -0.14);
  const FL_L2 = Math.hypot(-0.31,  0.07);
  const FL_A1_REST = Math.atan2(-0.14, 0.25);
  const FL_A2_REST = Math.atan2( 0.07, 0.31);
  const HL_L1 = Math.hypot(-0.26,  0.12);
  const HL_L2 = Math.hypot(-0.25, -0.16);
  const HL_A1_REST = Math.atan2( 0.12, 0.26);
  const HL_A2_REST = Math.atan2(-0.16, 0.25);
  const PAW_PAD_H = 0.068;

  function solveForelegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.shoulder, _pA);
    const wristTargetY = targetPawY + 0.130 + lift * 0.04;
    const wristTargetZ = targetPawZ - 0.058;
    const dy = wristTargetY - _pA.y;
    const dz = wristTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(FL_L1 - FL_L2) + 0.04, FL_L1 + FL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + D * D - FL_L2 * FL_L2) / (2 * FL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + FL_L2 * FL_L2 - D * D) / (2 * FL_L1 * FL_L2), -1, 1));
    const a1 = targetAng - angA;
    const a2 = a1 + (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x + leg.scapula.rotation.x;
    leg.shoulder.rotation.x = -(a1 - FL_A1_REST) - parentPitch;
    leg.elbow.rotation.x = -(a2 - a1) + (FL_A2_REST - FL_A1_REST);
    const forearmWorldPitch = parentPitch + leg.shoulder.rotation.x + leg.elbow.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredWristWorld = THREE.MathUtils.lerp(-0.06, 0.40, ls);
    leg.wrist.rotation.x = desiredWristWorld - forearmWorldPitch;
    const wristWorldPitch = forearmWorldPitch + leg.wrist.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-wristWorldPitch, 0.30, ls);
  }

  function solveHindlegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.hip, _pA);
    const hockTargetY = targetPawY + 0.215 + lift * 0.03;
    const hockTargetZ = targetPawZ - 0.095 - lift * 0.04;
    const dy = hockTargetY - _pA.y;
    const dz = hockTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(HL_L1 - HL_L2) + 0.04, HL_L1 + HL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + D * D - HL_L2 * HL_L2) / (2 * HL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + HL_L2 * HL_L2 - D * D) / (2 * HL_L1 * HL_L2), -1, 1));
    const a1 = targetAng + angA;
    const a2 = a1 - (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x;
    leg.hip.rotation.x = -(a1 - HL_A1_REST) - parentPitch;
    leg.knee.rotation.x = -(a2 - a1) + (HL_A2_REST - HL_A1_REST);
    const shinWorldPitch = parentPitch + leg.hip.rotation.x + leg.knee.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredHockWorld = THREE.MathUtils.lerp(0.04, -0.34, ls);
    leg.hock.rotation.x = desiredHockWorld - shinWorldPitch;
    const hockWorldPitch = shinWorldPitch + leg.hock.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-hockWorldPitch, 0.28, ls);
  }

  function poseForestNeck({ basePitch = -0.20, sCurve = 0.30, yaw = 0, wavePhase = 0, waveAmp = 0.05, stretch = 0, headLevel = 0.88, headTilt = 0 }) {
    const ext = 1 - THREE.MathUtils.clamp(stretch, 0, 1);
    const w1 = Math.sin(wavePhase) * waveAmp;
    const w2 = Math.sin(wavePhase - 0.7) * waveAmp;
    const w3 = Math.sin(wavePhase - 1.4) * waveAmp;
    const w4 = Math.sin(wavePhase - 2.1) * waveAmp;

    neck1.rotation.set(basePitch * ext + w1, yaw * 0.22, 0);
    neck2.rotation.set(-sCurve * 0.85 * ext + w2, yaw * 0.28, 0);
    neck3.rotation.set( sCurve * 1.15 * ext + w3, yaw * 0.28, 0);
    neck4.rotation.set( sCurve * 0.55 * ext + w4, yaw * 0.22, 0);

    const totalNeckPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
      + neck1.rotation.x + neck2.rotation.x + neck3.rotation.x + neck4.rotation.x;
    headPivot.rotation.set(-totalNeckPitch * headLevel, yaw * 0.18, headTilt);
  }

  let nextBlinkAt = 2.8, blinkStartAt = -99;

  // === 11. 9 Grounded Forest Wood Dragon Actions (Wingless!) ===
  function animate(t, mode = 'idle') {
    bodyPivot.position.set(0, 0.80, 0);
    bodyPivot.rotation.set(0, 0, 0);
    midSpine.rotation.set(0, 0, 0);
    lumbarRear1.rotation.set(0, 0, 0);
    lumbarRear2.rotation.set(0, 0, 0);
    lumbarFront1.rotation.set(0, 0, 0);
    lumbarFront2.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    pelvis.rotation.set(0, 0, 0);
    neck1.rotation.set(0, 0, 0);
    neck2.rotation.set(0, 0, 0);
    neck3.rotation.set(0, 0, 0);
    neck4.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    jawPivot.rotation.set(0, 0, 0);
    chest.scale.set(1, 1, 1);
    midSpine.scale.set(1, 1, 1);

    for (const l of [legFL, legFR]) {
      l.scapula.position.set(l.baseScapX, 0.12, -0.02);
      l.scapula.rotation.set(0, 0, 0);
      l.shoulder.rotation.set(0, 0, 0);
      l.elbow.rotation.set(0, 0, 0);
      l.wrist.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    for (const l of [legHL, legHR]) {
      l.hip.rotation.set(0, 0, 0);
      l.knee.rotation.set(0, 0, 0);
      l.hock.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    stormGroup.visible = false;
    vineGroup.visible = false;
    tonguePivot.visible = false;
    summonGroup.visible = false;
    summonLight.intensity = 0;

    const FRONT_BASE_Z = 0.62;
    const HIND_BASE_Z  = -0.46;
    let usedIK = false;
    let forceLidClose = 0;
    let stormIntensity = 0;

    const levelForeFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
        + l.scapula.rotation.x + l.shoulder.rotation.x + l.elbow.rotation.x + l.wrist.rotation.x;
      l.pawPad.rotation.x = -cum;
    };
    const levelHindFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x
        + l.hip.rotation.x + l.knee.rotation.x + l.hock.rotation.x;
      l.pawPad.rotation.x = -cum;
    };

    if (mode === 'idle') {
      // 🌿 古林待機
      usedIK = true;
      const b = Math.sin(t * 1.75);
      bodyPivot.position.y = 0.80 + b * 0.015;
      poseForestNeck({
        basePitch: -0.18, sCurve: 0.34,
        yaw: Math.sin(t * 0.52) * 0.40 + Math.sin(t * 1.18) * 0.12,
        wavePhase: t * 1.75, waveAmp: 0.032, stretch: 0, headLevel: 0.90,
        headTilt: Math.sin(t * 0.52) * 0.08,
      });
      jawPivot.rotation.x = 0.03 + Math.max(0, b) * 0.035;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.10 : (i < 3 ? 0.05 : 0.16 + (i - 3) * 0.035);
        const whipYaw = Math.sin(t * 1.85 - i * 0.48) * (0.14 + i * 0.055);
        tp.rotation.set(curlPitch + Math.sin(t * 1.85 - i * 0.5) * 0.03, whipYaw, 0);
      });
    } else if (mode === 'walk') {
      // 🐾 林間漫步
      usedIK = true;
      const w = t * 3.8;
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.35;
        const su = swing ? u / 0.35 : (u - 0.35) / 0.65;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.22, 0.22, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.22, -0.22, su);
        return { dy: lift * 0.16, dz, lift };
      };
      const fl = step(w), hr = step(w + 0.25), fr = step(w + Math.PI), hl = step(w + Math.PI + 0.25);
      bodyPivot.position.set(Math.sin(w) * 0.028, 0.78 + Math.abs(Math.sin(w)) * 0.028, 0);
      lumbarRear2.rotation.y  = Math.sin(w + 0.5) * 0.07;
      lumbarRear1.rotation.y  = Math.sin(w + 0.2) * 0.07;
      midSpine.rotation.y     = Math.sin(w) * 0.07;
      lumbarFront1.rotation.y = Math.sin(w - 0.3) * 0.07;
      lumbarFront2.rotation.y = Math.sin(w - 0.6) * 0.07;
      chest.rotation.set(0.04, -Math.sin(w) * 0.07, Math.sin(w) * 0.035);
      pelvis.rotation.set(0, Math.sin(w) * 0.09, -Math.sin(w) * 0.035);
      poseForestNeck({
        basePitch: -0.14, sCurve: 0.36 + Math.sin(w * 2) * 0.05,
        yaw: -Math.sin(w) * 0.14, wavePhase: w * 2, waveAmp: 0.04, stretch: 0.12, headLevel: 0.94,
      });
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.06 : (i < 3 ? 0.04 : 0.14 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(w - i * 0.52) * (0.18 + i * 0.058), 0);
      });
    } else if (mode === 'dash') {
      // 🍃 疾風林奔 (Agile bounding forest-stag quadruped sprint!)
      usedIK = true;
      const w = t * 8.2;
      const gallop = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.52;
        const su = swing ? u / 0.52 : (u - 0.52) / 0.48;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.32, 0.34, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.34, -0.32, su);
        return { dy: lift * 0.24, dz, lift };
      };
      const fl = gallop(w), fr = gallop(w + 0.55);
      const hl = gallop(w + Math.PI), hr = gallop(w + Math.PI + 0.55);
      const bound = Math.sin(w);
      bodyPivot.position.set(0, 0.76 + Math.max(0, bound) * 0.11, 0);
      bodyPivot.rotation.x = Math.cos(w) * 0.14;
      // Supple feline/stag spine flexion & extension during sprint!
      const flex = -Math.sin(w) * 0.10;
      lumbarRear2.rotation.x = flex * 0.7;
      lumbarRear1.rotation.x = flex;
      midSpine.rotation.x    = flex * 1.1;
      lumbarFront1.rotation.x = flex;
      lumbarFront2.rotation.x = flex * 0.8;
      chest.rotation.x       = 0.08 + flex * 0.5;
      poseForestNeck({
        basePitch: 0.08, sCurve: 0.18, yaw: Math.sin(w * 0.5) * 0.08,
        wavePhase: w, waveAmp: 0.035, stretch: 0.72, headLevel: 0.90,
      });
      jawPivot.rotation.x = 0.08 + Math.max(0, bound) * 0.06;
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      // Streaming trailing vine-whip tail!
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(-0.04 + Math.sin(w - i * 0.45) * 0.09, Math.sin(w * 0.5 - i * 0.42) * (0.14 + i * 0.045), 0);
      });
    } else if (mode === 'breath') {
      // 🌪️ 飛葉荊棘風暴 (Swirling Emerald Razor-Leaves, Glowing Green Nature Energy & Flying Thorns!)
      usedIK = true;
      const cyc = (t % 9.0) / 9.0;
      const inhale = THREE.MathUtils.smoothstep(cyc, 0.0, 0.09) * (1 - THREE.MathUtils.smoothstep(cyc, 0.10, 0.14));
      const blast  = THREE.MathUtils.smoothstep(cyc, 0.11, 0.16) * (1 - THREE.MathUtils.smoothstep(cyc, 0.88, 0.96));
      stormIntensity = blast;
      bodyPivot.position.set(0, 0.78 + inhale * 0.08 - blast * 0.05, -0.06 * inhale + 0.08 * blast);
      bodyPivot.rotation.x = -0.14 * inhale + 0.08 * blast;
      chest.scale.set(1 + inhale * 0.11 + blast * 0.04, 1 + inhale * 0.11 + blast * 0.04, 1 + inhale * 0.05);
      poseForestNeck({
        basePitch: -0.34 * inhale + 0.16 * blast,
        sCurve: 0.50 * inhale + 0.18 * (1 - blast),
        yaw: Math.sin(t * 1.4) * 0.46 * blast,
        stretch: blast * 0.82,
        headLevel: 0.85,
        headTilt: Math.sin(t * 16) * 0.025 * blast,
      });
      jawPivot.rotation.x = 0.08 + blast * 0.70;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * blast, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * blast, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.06 * blast, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04 * blast, 0);
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.04 : (i < 3 ? 0.08 : 0.18 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(t * 5.8 - i * 0.55) * (0.18 + blast * 0.16 + i * 0.048), 0);
      });

      // 🌿 12 Articulated Thorny Emerald Vines erupting from the ground, writhing & coiling to grasp enemies!
      if (blast > 0.01 && !xrayEnabled) {
        vineGroup.visible = true;
        for (const v of graspingVines) {
          const sp = v.spec;
          const rawE = THREE.MathUtils.clamp((blast - sp.delay) / (1 - sp.delay), 0, 1);
          const e = rawE * rawE * (3 - 2 * rawE);
          if (e <= 0.005) { v.base.visible = false; continue; }
          v.base.visible = true;

          const moundSc = Math.min(1, e * 1.45) * sp.sc;
          v.mound.scale.set(moundSc, moundSc * 0.9, moundSc);

          // Burst smoothly upward out of y = 0
          v.stemRoot.position.y = -0.28 * (1 - e);
          v.stemRoot.scale.set(
            (0.45 + 0.55 * e) * sp.sc,
            Math.max(0.01, e * sp.sc),
            (0.45 + 0.55 * e) * sp.sc
          );

          // Aggressive grasping/coiling wave + writhing sway
          const grabWave = 0.5 + 0.5 * Math.sin(t * sp.grabSpd + sp.ph);
          const coilStrength = THREE.MathUtils.smoothstep(e, 0.20, 1.0) * (0.58 + grabWave * 0.52);
          v.base.rotation.y = v.baseYaw + Math.sin(t * sp.writheSpd * 0.45 + sp.ph) * 0.32 * e;

          for (let k = 0; k < v.segs.length; k++) {
            const seg = v.segs[k];
            const wf = t * sp.writheSpd - k * 0.85 + sp.ph;
            const inwardCurl = (0.12 + k * 0.15) * coilStrength + Math.sin(wf) * (0.08 + k * 0.03) * e;
            const helicalTwist = sp.curlDir * (0.10 + k * 0.09) * coilStrength + Math.cos(wf * 0.88) * (0.12 + k * 0.04) * e;
            const segYaw = sp.curlDir * (0.08 + k * 0.06) * coilStrength;
            seg.rotation.set(inwardCurl, segYaw, helicalTwist);
          }
        }
      }
    } else if (mode === 'roar') {
      // 🌳 古木咆哮
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
      stormIntensity = 0.40 + pulse * 0.42;
      bodyPivot.position.set(0, 1.12 + pulse * 0.04, -0.10);
      bodyPivot.rotation.set(-0.92 - pulse * 0.08, Math.sin(t * 1.4) * 0.08, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      poseForestNeck({
        basePitch: 0.18, sCurve: 0.30, yaw: Math.sin(t * 1.4) * 0.18,
        stretch: pulse * 0.42, headLevel: 0.65, headTilt: Math.sin(t * 15) * 0.025 * pulse,
      });
      jawPivot.rotation.x = 0.22 + pulse * 0.56;
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(-0.42 - pulse * 0.24, 0, side * 0.28);
        l.elbow.rotation.set(-0.78 + pulse * 0.34, 0, 0);
        l.wrist.rotation.set(0.35, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.64; l.knee.rotation.x = 0.52; l.hock.rotation.x = -0.38; levelHindFlat(l);
      }
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.42 : (i < 4 ? 0.10 : 0.18), Math.sin(t * 4.8 - i * 0.52) * (0.16 + i * 0.055), 0));
    } else if (mode === 'perch') {
      // 🪵 盤根守護
      const b = Math.sin(t * 1.65);
      bodyPivot.position.set(0, 0.56 + b * 0.008, -0.05);
      bodyPivot.rotation.set(-0.44, 0, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      chest.rotation.x = 0.12;
      pelvis.rotation.x = 0.24;
      poseForestNeck({
        basePitch: -0.05, sCurve: 0.38, yaw: Math.sin(t * 0.55) * 0.50,
        wavePhase: t * 1.65, waveAmp: 0.024, stretch: 0, headLevel: 0.92,
      });
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.18); l.knee.rotation.x = 1.40; l.hock.rotation.x = -1.04; levelHindFlat(l);
      }
      root.updateMatrixWorld(true);
      legHR.pawPad.getWorldPosition(_pA);
      bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.36 : 0.08, 0.34 + i * 0.16 + Math.sin(t * 1.2 - i * 0.5) * 0.06, 0));
    } else if (mode === 'groom') {
      // ✨ 舒展枝葉 (Graceful forest stretch & flank/branch grooming!)
      usedIK = true;
      const sway = Math.sin(t * 4.5);
      forceLidClose = 0.58;
      bodyPivot.position.set(0, 0.76 + Math.sin(t * 2.2) * 0.02, 0);
      lumbarRear1.rotation.y = -0.10; midSpine.rotation.y = 0.18;
      lumbarFront1.rotation.y = 0.22; lumbarFront2.rotation.y = 0.24; chest.rotation.y = 0.26;
      neck1.rotation.set(0.08, 0.38, 0.06);
      neck2.rotation.set(0.14, 0.42, 0.06);
      neck3.rotation.set(0.18, 0.40, 0.06);
      neck4.rotation.set(0.18, 0.34, 0.04);
      headPivot.rotation.set(0.18 + sway * 0.08, 0.20, -0.12 + Math.cos(t * 3.0) * 0.06);
      jawPivot.rotation.x = 0.10 + (0.5 + 0.5 * sway) * 0.14;
      tonguePivot.visible = !xrayEnabled;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      tailSegs.forEach((tp, i) => tp.rotation.set(0.16, -0.26 - i * 0.09 + Math.sin(t * 1.6 - i * 0.5) * 0.09, 0));
    } else if (mode === 'sleep') {
      // 😴 盤根沉睡
      const b = Math.sin(t * 1.05);
      forceLidClose = 1.0;
      bodyPivot.position.set(0, 0.28 + b * 0.008, 0);
      bodyPivot.rotation.set(-0.04, 0, 0);
      lumbarRear2.rotation.y = 0.14; lumbarRear1.rotation.y = 0.18;
      midSpine.rotation.y = 0.20; lumbarFront1.rotation.y = 0.20; lumbarFront2.rotation.y = 0.20; chest.rotation.y = 0.18;
      neck1.rotation.set(0.24, 0.32, 0); neck2.rotation.set(0.22, 0.32, 0);
      neck3.rotation.set(0.18, 0.28, 0); neck4.rotation.set(0.14, 0.22, 0);
      headPivot.rotation.set(0.08, 0.18, -0.20);
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.18; l.elbow.rotation.x = -1.42; l.wrist.rotation.x = -0.06; levelForeFlat(l); }
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) { l.hip.rotation.set(-0.84, 0, side * 0.18); l.knee.rotation.x = 1.48; l.hock.rotation.x = -1.16; levelHindFlat(l); }
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.16 : 0.04, 0.42 + i * 0.22, 0));
    } else if (mode === 'summon') {
      // 🌸 森靈召喚陣 — Grounded Wood Dragon channeling Botanical Mandala + 8 Ancient Treants (樹精) + 18 Glowing Fairies (小妖精)!
      if (t < lastSummonRollT - 0.5) rollForestSpirits();
      lastSummonRollT = t;
      summonGroup.visible = true;
      usedIK = true;

      const circleOpen = THREE.MathUtils.smoothstep(t, 0.05, 1.15);
      const circleEnd  = 1 - THREE.MathUtils.smoothstep(t, 5.20, 6.05); // disappears once all 8 Treants & 18 Fairies have emerged!
      const circleVis  = circleOpen * circleEnd;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);

      // Grounded proud forest-guardian channeling stance in the center of the glowing mandala!
      bodyPivot.position.set(0, 0.82 + Math.sin(t * 2.0) * 0.018, 0);
      bodyPivot.rotation.set(-0.14 - pulse * 0.05, Math.sin(t * 0.65) * 0.06, 0);
      poseForestNeck({
        basePitch: -0.26, sCurve: 0.36, yaw: Math.sin(t * 0.72) * 0.28,
        wavePhase: t * 2.2, waveAmp: 0.03, stretch: 0.08, headLevel: 0.85,
      });
      jawPivot.rotation.x = 0.10 + pulse * 0.22;
      // Gentle emerald wind-leaf shimmer burst during the opening chant
      stormIntensity = THREE.MathUtils.smoothstep(t, 0.35, 1.15) * (1 - THREE.MathUtils.smoothstep(t, 2.3, 3.2)) * 0.38;

      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.04, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.02, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.04, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.02, 0);
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? -0.05 : 0.12, Math.sin(t * 2.4 - i * 0.48) * (0.18 + i * 0.055), 0);
      });

      // 1. Horizontal Ground Botanical Mandala Summoning Circle (vanishes cleanly once all Treants & Fairies have emerged!)
      circlePivot.visible = circleVis > 0.01;
      circlePivot.scale.setScalar(Math.max(0.001, circleOpen * (1.0 + Math.sin(t * 2.8) * 0.035 + (1 - circleEnd) * 0.20)));
      outerCircleMesh.rotation.z = t * 0.72;
      innerCircleMesh.rotation.z = -t * 1.25;
      outerCircleMat.opacity = circleVis * 0.90;
      innerCircleMat.opacity = circleVis * 0.86;
      summonLight.intensity = circleVis * (4.0 + pulse * 2.0);

      // 2. 56 Rising Glowing Pollen & Leaf Particles spiraling upward while the circle is active!
      for (const p of summonPollen) {
        const u = (t * p.spd + p.seed) % 1.0;
        const a = p.ang + u * 2.6 + t * 0.45;
        const r = p.rad * (0.85 + Math.sin(u * Math.PI) * 0.28) * circleOpen;
        p.obj.visible = circleVis > 0.03;
        p.obj.position.set(Math.cos(a) * r, 0.08 + u * p.maxH, 0.20 + Math.sin(a) * r);
        const fade = Math.sin(u * Math.PI) * circleVis;
        if (p.isLeaf) {
          p.obj.rotation.set(t * 2.5 + p.ang, t * 3.1, p.ang);
          p.obj.scale.setScalar(Math.max(0.01, fade * 1.15));
        } else {
          const sz = Math.max(0.01, (0.08 + fade * 0.14));
          p.obj.scale.set(sz, sz, 1);
          p.obj.material.opacity = fade * 0.92;
        }
      }

      // 3. 8 Ancient Treants (樹精) emerging from the glowing forest circle & striding forward with swinging branch-arms!
      for (const tr of treants) {
        const sp = tr.spec;
        const lt = t - sp.delay;
        if (lt <= 0) { tr.group.visible = false; continue; }
        tr.group.visible = true;
        const rise = THREE.MathUtils.smoothstep(lt, 0, 0.85);
        const cyc = (lt * 0.16 * sp.spd) % 1.0;
        const z = THREE.MathUtils.lerp(sp.zStart, 6.2, cyc);
        const stride = lt * 3.6 * sp.spd + sp.ph;
        const sSin = Math.sin(stride);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(cyc, 0.88, 1.0);
        const sc = sp.sc * rise * fadeOut;

        tr.group.position.set(sp.x0 + Math.sin(lt * 0.7 + sp.ph) * 0.18, Math.abs(sSin) * 0.06, z);
        tr.group.rotation.set(0.04 + Math.abs(sSin) * 0.04, Math.sin(lt * 0.6 + sp.ph) * 0.12, sSin * 0.05);
        tr.group.scale.setScalar(Math.max(0.01, sc));

        tr.legL.rotation.x =  sSin * 0.58;
        tr.legR.rotation.x = -sSin * 0.58;
        tr.armL.rotation.x = -sSin * 0.62 - 0.15;
        tr.armR.rotation.x =  sSin * 0.62 - 0.15;
        tr.armL.rotation.z =  0.14 + Math.cos(stride) * 0.12;
        tr.armR.rotation.z = -0.14 - Math.cos(stride) * 0.12;
      }

      // 4. 18 Glowing Forest Fairies / Pixies (小妖精) darting, spiraling & dancing with pinkish-gold charm shimmer!
      const evalFairyPos = (sp, lt, out) => {
        const a = sp.ang0 + lt * sp.orbitSpd;
        const r = sp.radius + Math.sin(lt * 1.4 + sp.ph) * 0.45;
        const x = Math.cos(a) * r + Math.sin(lt * 2.3 + sp.ph) * 0.25;
        const z = 0.25 + Math.sin(a) * r + Math.cos(lt * 1.9 + sp.ph) * 0.25;
        const y = Math.max(0.35, sp.height + Math.sin(lt * sp.bobSpd + sp.ph) * 0.42 + Math.cos(lt * 1.2 + sp.ph) * 0.18);
        out.set(x, y, z);
        return a;
      };

      for (const fy of fairies) {
        const sp = fy.spec;
        const lt = t - sp.delay;
        if (lt <= 0) { fy.group.visible = false; continue; }
        fy.group.visible = true;
        const appear = THREE.MathUtils.smoothstep(lt, 0, 0.65);
        const a = evalFairyPos(sp, lt, fy.group.position);
        // Face direction of spiral flight with playful banking tilt!
        const dirAng = a + (sp.orbitSpd > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        fy.group.rotation.set(0.18 + Math.sin(lt * sp.bobSpd + sp.ph) * 0.18, dirAng, -sp.orbitSpd * 0.22);
        fy.group.scale.setScalar(Math.max(0.01, sp.sc * appear));

        // Rapid butterfly/pixie wing flutter!
        const flutter = Math.sin(t * 36.0 + sp.ph) * 0.92;
        fy.wingL.rotation.y = -0.35 + flutter;
        fy.wingR.rotation.y =  0.35 - flutter;

        // Soft pinkish-gold dazzling charm shimmer pulse around each fairy
        const shimmer = 0.5 + 0.5 * Math.sin(t * 5.2 + sp.ph);
        const charmSz = 0.46 + shimmer * 0.22;
        fy.charmHalo.scale.set(charmSz, charmSz, 1);
        fy.charmHalo.material.opacity = (0.42 + shimmer * 0.34) * appear;
        fy.charmHalo.material.rotation = t * 1.4 + sp.ph;
      }

      // 5. 🌸 72 Glowing Pink Cherry-Blossom Petals continuously fluttering, tumbling & swirling off the Fairies!
      for (const p of sakuraPetals) {
        const fSpec = fairies[p.fairyIdx].spec;
        const lt = t - fSpec.delay;
        if (lt <= 0) { p.mesh.visible = false; continue; }
        const age = lt / p.life + p.waveOff;
        const u = age - Math.floor(age);
        const spawnLt = lt - u * p.life;
        if (spawnLt <= 0.05) { p.mesh.visible = false; continue; }

        p.mesh.visible = true;
        evalFairyPos(fSpec, spawnLt, _fairySpawnPos);

        // Drift gracefully outward & swirl downward in a dreamy pink-petal storm
        const outDirX = _fairySpawnPos.x;
        const outDirZ = _fairySpawnPos.z - 0.25;
        const outLen = Math.hypot(outDirX, outDirZ) || 1;
        const ux = outDirX / outLen;
        const uz = outDirZ / outLen;
        const drift = u * p.outSpd;
        const swirlAng = u * 4.4 * p.swirlDir + p.ph;
        const sway = Math.sin(u * 8.5 + p.ph) * 0.18;

        const px = _fairySpawnPos.x + ux * drift + Math.cos(swirlAng) * p.swirlAmt * (0.35 + u) - uz * sway;
        const pz = _fairySpawnPos.z + uz * drift + Math.sin(swirlAng) * p.swirlAmt * (0.35 + u) + ux * sway;
        const py = Math.max(0.04, _fairySpawnPos.y - u * p.fallDist + Math.sin(u * Math.PI * 2.0 + p.ph) * 0.10);

        p.mesh.position.set(px, py, pz);
        p.mesh.rotation.set(t * p.tumX + p.ph, t * p.tumY + p.ph * 0.7, t * p.tumZ);
        const fade = THREE.MathUtils.smoothstep(u, 0.0, 0.12) * (1 - THREE.MathUtils.smoothstep(u, 0.76, 1.0));
        p.mesh.scale.setScalar(Math.max(0.001, fade * p.scBase));
      }
    }

    // Living Breathing & Razor-Leaf Thorn Storm Particle Update
    const bWave = 0.5 + 0.5 * Math.sin(t * 1.85);
    chest.scale.x += bWave * 0.030;
    chest.scale.y += bWave * 0.036;
    if (jawPivot.rotation.x > 0.16 && !xrayEnabled) tonguePivot.visible = true;

    if (stormIntensity > 0.05 && !xrayEnabled) {
      stormGroup.visible = true;
      stormGroup.position.set(0, -0.148 - jawPivot.rotation.x * 0.025, 0.24);
      stormGroup.rotation.x = jawPivot.rotation.x * 0.45;
      const flicker = 0.90 + Math.sin(t * 36) * 0.10 + Math.cos(t * 23) * 0.07;
      stormLight.intensity = stormIntensity * 5.2 * flicker;

      const reach = stormIntensity * (1.05 + Math.sin(t * 28) * 0.08);
      windCore.scale.set(0.95 * flicker * stormIntensity, 0.95 * flicker * stormIntensity, reach);
      windMid.scale.set(1.10 * flicker * stormIntensity, 1.10 * flicker * stormIntensity, reach * 1.12);
      windCore.rotation.z = t * 6.5;
      windMid.rotation.z  = -t * 4.8;

      for (const fp of stormPlumes) {
        const speed = fp.kind === 'pollen' ? 2.3 : 1.95;
        const u = (t * speed + fp.seed) % 1.0;
        const maxDist = (fp.kind === 'pollen' ? 4.9 : 4.4) * stormIntensity;
        const dist = 0.06 + u * maxDist;
        const spread = (0.04 + Math.pow(u, 1.22) * (fp.kind === 'pollen' ? 1.35 : 1.02)) * fp.radMul * stormIntensity;
        const swirl = fp.ang + u * 4.2 + t * 2.4;
        const turbX = Math.sin(u * 9.0 - t * 6.0 + fp.ang) * 0.10 * u;
        const turbY = Math.cos(u * 8.0 - t * 5.5 + fp.ang) * 0.10 * u;

        fp.sprite.position.set(
          Math.cos(swirl) * spread + turbX,
          Math.sin(swirl) * spread * 0.92 + turbY + Math.pow(u, 1.5) * 0.20 * stormIntensity,
          dist
        );

        if (fp.kind === 'wind') {
          const sz = (0.14 + Math.pow(u, 0.82) * 0.78) * (0.85 + 0.22 * Math.sin(t * 14 + fp.ang)) * stormIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.rotation = fp.ang + t * fp.rotSpd;
          if (u < 0.30) fp.sprite.material.color.lerpColors(_natureHot, _natureMid, u / 0.30);
          else fp.sprite.material.color.lerpColors(_natureMid, _natureCool, (u - 0.30) / 0.70);
          fp.sprite.material.opacity = Math.min(1, u / 0.08) * Math.pow(1 - u, 1.12) * 0.74;
        } else {
          const sz = (0.055 + (1 - u) * 0.06) * stormIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.opacity = (1 - u) * 0.95;
        }
      }

      // 56 High-Velocity Swirling Emerald Razor-Leaves & Flying Thorns!
      for (const sp of stormProjectiles) {
        const u = (t * sp.spd + sp.seed) % 1.0;
        const dist = 0.16 + u * 5.6 * stormIntensity;
        const spread = (0.06 + Math.pow(u, 1.12) * 1.45) * sp.spreadMul * stormIntensity;
        const swirlAng = sp.ang + u * 5.2 + t * 2.2;
        sp.mesh.position.set(Math.cos(swirlAng) * spread, Math.sin(swirlAng) * spread * 0.88, dist);
        if (sp.isThorn) {
          sp.mesh.rotation.set(0.15 * Math.sin(t * 8 + sp.ang), 0.15 * Math.cos(t * 8 + sp.ang), t * sp.spinX);
        } else {
          sp.mesh.rotation.set(t * sp.spinX + sp.ang, t * sp.spinY, swirlAng);
        }
        const sc = (0.50 + Math.sin(u * Math.PI) * 0.90) * sp.scBase * stormIntensity;
        sp.mesh.scale.setScalar(sc);
      }
    } else {
      stormLight.intensity = 0;
    }

    // Living Blinking + Warm Expressive Gaze
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 2.8 + ((Math.sin(t * 23.1) * 0.5 + 0.5) * 2.8);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.20) ? Math.sin((bt / 0.20) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'breath' || mode === 'roar' || mode === 'dash') ? 0.40 : ((mode === 'perch' || mode === 'groom') ? 0.84 : 0.65);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.92) * 0.14 + Math.sin(t * 2.0) * 0.06);
    const gYaw = Math.sin(t * 0.70) * 0.18;
    const gPitch = Math.sin(t * 0.50 + 1.0) * 0.09;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    const browAng = (mode === 'breath' || mode === 'roar') ? 0.22 : (mode === 'sleep' ? -0.06 : 0.06);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(browAng, 0, -bp.side * browAng * 0.60);
    }

    // Post-Pose Ground Lock (100% Grounded Wood Dragon — ZERO Floating & ZERO Sinking!)
    root.updateMatrixWorld(true);
    const getLegMinY = (l) => {
      l.pawPad.getWorldPosition(_pA);
      let m = _pA.y - PAW_PAD_H;
      l.toeTip.getWorldPosition(_pA);
      if (_pA.y - 0.032 < m) m = _pA.y - 0.032;
      return m;
    };
    if (usedIK || mode === 'sleep') {
      const minF = Math.min(getLegMinY(legFL), getLegMinY(legFR));
      const minH = Math.min(getLegMinY(legHL), getLegMinY(legHR));
      const pFix = THREE.MathUtils.clamp((minF - minH) / 1.0, -0.14, 0.14);
      bodyPivot.rotation.x += pFix;
      root.updateMatrixWorld(true);
      bodyPivot.position.y -= Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
    } else if (mode === 'roar' || mode === 'perch') {
      bodyPivot.position.y -= Math.min(getLegMinY(legHL), getLegMinY(legHR));
    }

    // Smooth Base-Distributed Vine-Tail Floor Guard
    const tailNodes = [...tailSegs, tailTip];
    root.updateMatrixWorld(true);
    for (let pass = 0; pass < 6; pass++) {
      let maxPen = 0;
      for (let i = 1; i < tailNodes.length; i++) {
        tailNodes[i].getWorldPosition(_pA);
        if (_pA.y < 0.095) maxPen = Math.max(maxPen, 0.095 - _pA.y);
      }
      if (maxPen <= 0.001) break;
      const lift = maxPen * 0.95;
      for (let k = 0; k < tailSegs.length; k++) {
        tailSegs[k].rotation.x += lift * (k === 0 ? 0.36 : (0.64 / (tailSegs.length - 1)));
        if (k > 0) tailSegs[k].rotation.x = THREE.MathUtils.clamp(tailSegs[k].rotation.x, -0.35, 0.42);
      }
      root.updateMatrixWorld(true);
    }

    syncSkeletonOverlay();
  }

  return {
    root,
    joints: {
      bodyPivot, midSpine, lumbarRear1, lumbarRear2, lumbarFront1, lumbarFront2, chest, pelvis,
      neck1, neck2, neck3, neck4, headPivot, jawPivot,
      wingL: null, wingR: null, legFL, legFR, legHL, legHR, tailSegs, hornPivots,
    },
    setSkeletonXRay,
    setShellOpacity,
    animate,
    syncSkeletonOverlay,
  };
}

  MT.Models = MT.Models || {};
  MT.Models.DRAGON_REGISTRY = MT.Models.DRAGON_REGISTRY || {};
  MT.Models.DRAGON_REGISTRY['wood_dragon'] = {
    id: 'wood_dragon',
    label: '木龍',
    createMesh: function () {
      var d = createWoodDragon();
      var group = new THREE.Group();
      d.root.scale.setScalar(0.50);
      group.add(d.root);
      return {
        group: group,
        dragon: d,
        customAnimate: function (t) { if (d.animate) d.animate(t, 'idle', 0); }
      };
    }
  };
})(window.MT = window.MT || {});
