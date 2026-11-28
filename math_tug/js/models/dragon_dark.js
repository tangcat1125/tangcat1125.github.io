/* 由 flydragon dark_dragon\dragon.js 唯讀轉換為經典腳本（選龍時延後載入，不改原檔）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
// === Fine Micro-Voxel Block Dark Dragon (Obsidian-Violet Abyssal Wyrm + Glowing Red Eyes + Black Hole Gravity Vortex + Eldritch Evil Gods & Shadow Bats Summon!) ===

const S = 0.022;      // Standard micro-voxel size (2.2 cm)
const S_FINE = 0.015; // Ultra-fine micro-voxel size for supple spine, neck & wing arms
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

// Abyssal Obsidian-Black, Dark-Violet & Glowing Crimson-Violet Dark Dragon Palette
const C_SCALE_DK  = 0x12101a;
const C_SCALE     = 0x1e182e;
const C_SCALE_LT  = 0x31244d;
const C_BELLY     = 0x2c223c;
const C_BELLY_SH  = 0x1a1326;
const C_HORN      = 0x161221;
const C_HORN_TIP  = 0x4c1d95;
const C_GOLD_SP   = 0x9333ea;
const C_CRIMSON   = 0xe11d48;
const C_CLAW      = 0x2a1f3d;
const C_WING_BONE = 0x100d18;

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.45) {
    // Segmented dark charcoal-purple belly plates
    return (Math.floor(z * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.80 && Math.abs(dx) < 0.22) {
    return (Math.floor(z * 0.35) % 2 === 0) ? C_CRIMSON : C_GOLD_SP; // glowing crimson-violet dorsal ridge
  }
  const scalePattern = ((Math.floor(x * 0.7) + Math.floor(z * 0.7)) % 3 === 0);
  if (dy > 0.40) return scalePattern ? C_SCALE_DK : C_SCALE;
  return scalePattern ? C_SCALE : C_SCALE_LT;
}

function dragonLimbColor(x, y, z, t) {
  const band = Math.sin(y * 0.8 + z * 0.4);
  if (band > 0.62) return C_SCALE_DK;
  return t > 0.5 ? C_SCALE : C_SCALE_LT;
}

function createDarkDragon() {
  const root = new THREE.Group();
  root.name = 'DarkDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.28,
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

  // === 1. Internal Red Articulated Fantasy Dragon Skeleton Overlay ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'DragonRedSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const wingBoneMat  = new THREE.MeshBasicMaterial({ color: 0xff6b2b, depthTest: false, transparent: true, opacity: 0.95 });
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
  function registerBone(aPivot, bPivot, isWing = false) {
    const m = new THREE.Mesh(boneGeo, isWing ? wingBoneMat : boneMat);
    m.renderOrder = 998;
    skelGroup.add(m);
    boneLinks.push({ aPivot, bPivot, mesh: m });
  }

  // === 2. Medieval European Dragon Spine Hierarchy (6-Segment Supple Spine + 4-Segment Goose-Style S-Neck + 6-Segment Tail!) ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.80, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.044);

  // Forward 3-Segment Sleek Elongated Thoracic-Lumbar Chain (midSpine -> lumbarFront1 -> lumbarFront2 -> chest)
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

  // Rearward 2-Segment Sleek Lumbar-Sacral Chain (midSpine -> lumbarRear1 -> lumbarRear2 -> pelvis)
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

  // 4-Segment Slender Aristocratic Frost-Swan Neck (longer & sleeker than Fire Dragon!)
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
  registerJoint(headPivot, '暗黑龍頭骨', 0.042);
  registerBone(neck4, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.02, 0.40);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '龍吻', 0.028);
  registerBone(headPivot, snoutTip);

  // Ribcage & Pelvic X-Ray Arches
  const skelRibGroup = new THREE.Group();
  chest.add(skelRibGroup);
  skelRibGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const z = 0.14 - i * 0.08;
    const rX = 0.22 - Math.abs(i - 2) * 0.02;
    const rY = 0.24 - Math.abs(i - 2) * 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.032, 6, 18), ribMat);
    rib.scale.set(rX, rY, 1);
    rib.position.set(0, -0.02, z);
    rib.renderOrder = 995;
    skelRibGroup.add(rib);
  }

  // === 3. Sleek, Slender, Lithe Glacial Ice Dragon Torso (Streamlined Chest + Slim Supple Waist + Athletic Pelvis!) ===
  const fineTorsoCol = (x, y, z, dx, dy, dz) => dragonTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);
  // Streamlined Glacial Chest with Crystalline Ice-Spike Dorsal Ridge
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.4 * FINE_K, 1.5 * FINE_K, 11.2 * FINE_K, 12.0 * FINE_K, 15.8 * FINE_K, fineTorsoCol);
    vb.fillEllipsoid(0, -3.2 * FINE_K, 8.2 * FINE_K, 8.2 * FINE_K, 8.4 * FINE_K, 9.2 * FINE_K, (x, y, z, dx, dy, dz) => {
      if (dy < 0.15) return (Math.floor((y / FINE_K) * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return fineTorsoCol(x, y, z, dx, dy, dz);
    });
    for (let sz = -6; sz <= 6; sz += 6) {
      vb.fillCapsule(0, 10.5 * FINE_K, sz * FINE_K, 0, 16.5 * FINE_K, (sz - 3.5) * FINE_K, 1.3 * FINE_K, 1.8 * FINE_K, C_HORN);
    }
    addShell(chest, vb.buildMesh(voxelMat, S_FINE));
  }
  // 5 Slender, Supple Elongated Lumbar Segments (distinctly sleeker & longer than Fire Dragon!)
  {
    const buildWaistSeg = (rx, ry, rz, hasSpike) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, -0.3 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoCol);
      if (hasSpike) {
        vb.fillCapsule(0, (ry - 1.0) * FINE_K, 0, 0, (ry + 4.8) * FINE_K, -3.2 * FINE_K, 1.15 * FINE_K, 1.6 * FINE_K, C_GOLD_SP);
      }
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(lumbarRear2,  buildWaistSeg(9.8,  9.8, 9.2, true));
    addShell(lumbarRear1,  buildWaistSeg(8.8,  8.8, 9.0, true));
    addShell(midSpine,     buildWaistSeg(8.2,  8.2, 9.0, true));
    addShell(lumbarFront1, buildWaistSeg(9.0,  9.2, 9.2, true));
    addShell(lumbarFront2, buildWaistSeg(10.2, 10.4, 9.4, true));
  }
  // Sleek Athletic Pelvis
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -0.8 * FINE_K, -1.0 * FINE_K, 11.4 * FINE_K, 10.8 * FINE_K, 14.4 * FINE_K, fineTorsoCol);
    vb.fillCapsule(0, 9.6 * FINE_K, 0, 0, 15.2 * FINE_K, -3.2 * FINE_K, 1.3 * FINE_K, 1.7 * FINE_K, C_HORN);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
  }
  // 4-Segment Slender Frost-Swan Neck (longer, slimmer, sharp ice-crystal crest!)
  {
    const neckCol = (x, y, z, t) => {
      const fy = y / FINE_K;
      if (fy < -1.8) return (Math.floor((z / FINE_K) * 0.55) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return C_SCALE;
    };
    const buildNeckSeg = (dx, dy, dz, r, spikeH) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, -1.8 * FINE_K, dx * FINE_K, dy * FINE_K, dz * FINE_K, r * FINE_K, (r + 0.3) * FINE_K, neckCol);
      vb.fillCapsule(0, (dy * 0.5 + r * 0.8) * FINE_K, (dz * 0.4) * FINE_K, 0, (dy * 0.5 + r + spikeH) * FINE_K, (dz * 0.4 - 3.4) * FINE_K, 0.95 * FINE_K, 1.3 * FINE_K, C_HORN);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(neck1, buildNeckSeg(0, 7.2, 7.6, 5.4, 4.8));
    addShell(neck2, buildNeckSeg(0, 8.0, 5.8, 4.6, 4.4));
    addShell(neck3, buildNeckSeg(0, 5.6, 7.2, 4.0, 3.8));
    addShell(neck4, buildNeckSeg(0, 2.6, 7.6, 3.5, 3.2));
  }

  // === 4. Living 512x512 Piercing Glowing RED Dark Dragon Eye (Blood-Crimson Iris + Razor Slit Pupil + Crimson Soul Spark + Emissive Glow!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#090206';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 34, cx, cy, 232);
    irisGrad.addColorStop(0.00, '#ff8585');
    irisGrad.addColorStop(0.28, '#ff1a2e');
    irisGrad.addColorStop(0.68, '#b91026');
    irisGrad.addColorStop(0.92, '#7f0a18');
    irisGrad.addColorStop(1.00, '#140308');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 88; i++) {
      const a = (i / 88) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 107, 107, 0.48)' : 'rgba(60, 4, 14, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
      ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.restore();
    const topSh = ctx.createLinearGradient(0, 20, 0, 200);
    topSh.addColorStop(0, 'rgba(18, 4, 14, 0.62)');
    topSh.addColorStop(1, 'rgba(18, 4, 14, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }
  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const dragonEyeTex = new THREE.CanvasTexture(liveEyeCv);
  dragonEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastLid = -1, lastPupil = -1;

  function paintDragonEye(lidClose, pupilDilate = 0.50) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const pd = THREE.MathUtils.clamp(pupilDilate, 0.22, 1.05);
    if (Math.abs(c - lastLid) < 0.008 && Math.abs(pd - lastPupil) < 0.015) return;
    lastLid = c; lastPupil = pd;
    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Razor-sharp abyssal vertical slit pupil
    const pRx = 18 + pd * 38;
    const pRy = 132 + pd * 16;
    liveEyeCtx.fillStyle = '#050104';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Glowing Crimson Soul-Spark at bottom of pupil!
    const sy = cy + pRy * 0.50;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 2, cx, sy, pRx * 1.15);
    sGlow.addColorStop(0, 'rgba(255, 225, 225, 0.96)');
    sGlow.addColorStop(0.42, 'rgba(255, 42, 68, 0.68)');
    sGlow.addColorStop(1, 'rgba(185, 16, 38, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx * 1.05, pRy * 0.95, 0, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = '#fff0f2';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, sy + 5, Math.max(5, pRx * 0.24), 7, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Upper crimson-white specular catchlight
    liveEyeCtx.fillStyle = 'rgba(255, 210, 215, 0.92)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 48, cy - 66, 26, 16, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 350;
      const lowerY = 512 - c * 172;
      const arch = 34 * (1 - c * 0.65);
      liveEyeCtx.fillStyle = '#1e182e';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#12101a';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 22 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#07050c';
      liveEyeCtx.lineWidth = 12; liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + arch * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 496, upperY + arch * 0.32);
      liveEyeCtx.stroke();
    }
    dragonEyeTex.needsUpdate = true;
  }
  paintDragonEye(0, 0.48);

  const dragonEyeMat = new THREE.MeshStandardMaterial({
    map: dragonEyeTex,
    emissive: 0xff1a2e,
    emissiveMap: dragonEyeTex,
    emissiveIntensity: 1.35,
    roughness: 0.06,
    metalness: 0.08,
  });

  // === 5. Sculpted Micro-Voxel Dragon Head, Sweeping Horns, Cheek Frills, Red Mouth & Animated Fire Breath! ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.075, 0.10);
  headPivot.add(jawPivot);
  registerJoint(jawPivot, '下顎', 0.028);
  registerBone(headPivot, jawPivot);

  const eyeBalls = [];
  const browPivots = [];
  const hornPivots = [];
  {
    // Fierce Sculpted Medieval European Dragon Upper Snout, Armored Brow & Tapered Mandible!
    const vb = new VoxelBuilder();
    // Broad armored dragon cranium + fierce forward-angled brow ridges
    vb.fillEllipsoid(0, 1.5, 0, 8.0, 7.0, 8.2, (x, y, z) => (y > 5.5 ? C_SCALE_DK : C_SCALE));
    // Sleek tapered medieval dragon snout (narrows cleanly toward the front instead of a blunt box!)
    vb.fillCapsule(0, -0.2, 4, 0, -1.0, 12, 4.7, 4.3, (x, y, z) => (y > 2.0 ? C_SCALE_DK : C_SCALE));
    vb.fillCapsule(0, -0.8, 11, 0, -1.4, 17.5, 3.4, 3.3, (x, y, z, t) => (y > 1.2 ? C_SCALE_DK : (t > 0.7 ? C_SCALE_LT : C_SCALE)));
    // Sculpted nostrils & swept-back nasal horn crest
    vb.fillEllipsoid(-2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.fillEllipsoid( 2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.set(-2, 0, 18, C_HORN); vb.set(2, 0, 18, C_HORN);
    vb.fillCapsule(0, 1.6, 15.5, 0, 5.4, 12.2, 1.1, 1.3, C_HORN); // fierce swept obsidian nasal horn!

    // Fierce brow ridges & cheek frill spikes (matching user's sketch!)
    for (const s of [-1, 1]) {
      vb.fillCapsule(s * 3.4, 5.0, 6.5, s * 6.8, 6.6, -1.0, 1.8, 1.9, C_SCALE_DK);
      // Swept-back obsidian brow hornlets
      vb.fillCapsule(s * 6.2, 6.2, -0.5, s * 8.4, 8.0, -5.5, 1.1, 1.1, C_HORN);
      // Cheek frill spikes fanning back
      vb.fillCapsule(s * 6.5, 0.5, -2, s * 11.4, 2.8, -8.5, 1.4, 1.7, C_GOLD_SP);
      vb.fillCapsule(s * 6.2, -2.5, -1, s * 10.8, -2.8, -7.5, 1.3, 1.5, C_GOLD_SP);
      // Carve deep eye socket
      for (let ez = 4; ez <= 8; ez++) {
        for (let ey = 0; ey <= 3; ey++) vb.del(s * 6, ey, ez);
      }
      // Recessed 3D glossy dragon eyeball
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 5.6 * S, 1.8 * S, 6.2 * S);
      eyeSocket.rotation.y = s * 0.78;
      headPivot.add(eyeSocket);
      const eb = new THREE.Group();
      eyeSocket.add(eb);
      const eyeGeo = new THREE.SphereGeometry(0.044, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5);
      const pa = eyeGeo.attributes.position, ua = eyeGeo.attributes.uv;
      for (let vi = 0; vi < pa.count; vi++) ua.setXY(vi, 0.5 + (pa.getX(vi) / 0.044) * 0.48, 0.5 + (pa.getY(vi) / 0.044) * 0.48);
      ua.needsUpdate = true;
      const eMesh = new THREE.Mesh(eyeGeo, dragonEyeMat);
      eMesh.scale.set(1.06, 0.94, 0.44);
      addShell(eb, eMesh);
      eyeBalls.push(eb);

      // Sleeker, Thinner, Cold Aristocratic Scaly Eyebrow (較細長冷峻的冰鱗眉骨!)
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 5.7 * S, 3.5 * S, 6.4 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      bvb.fillCapsule(s * 0.1 * FINE_K, -0.4 * FINE_K,  3.5 * FINE_K, s * 0.8 * FINE_K, 0.5 * FINE_K,  0.2 * FINE_K, 0.85 * FINE_K, 0.95 * FINE_K, C_SCALE_DK);
      bvb.fillCapsule(s * 0.8 * FINE_K,  0.5 * FINE_K,  0.3 * FINE_K, s * 1.1 * FINE_K, 1.3 * FINE_K, -3.2 * FINE_K, 0.92 * FINE_K, 1.02 * FINE_K, C_HORN);
      bvb.fillCapsule(s * 1.1 * FINE_K,  1.2 * FINE_K, -3.0 * FINE_K, s * 1.6 * FINE_K, 2.3 * FINE_K, -6.2 * FINE_K, 0.72 * FINE_K, 0.85 * FINE_K, C_HORN_TIP);
      addShell(browPivot, bvb.buildMesh(voxelMat, S_FINE));
      browPivots.push({ pivot: browPivot, side: s });

      // Articulated Sweeping Dragon Horns (matches the red bone lines in the user's sketch!)
      const hPivot = new THREE.Group();
      hPivot.position.set(s * 0.11, 0.15, -0.05);
      headPivot.add(hPivot);
      registerJoint(hPivot, `${s > 0 ? '左' : '右'}角根`, 0.024);
      registerBone(headPivot, hPivot);
      const hTip = new THREE.Group();
      hTip.position.set(s * 0.14, 0.16, -0.34);
      hPivot.add(hTip);
      registerJoint(hTip, `${s > 0 ? '左' : '右'}角尖`, 0.018);
      registerBone(hPivot, hTip);
      const hvb = new VoxelBuilder();
      hvb.fillCapsule(0, 0, 0, s * 3.5, 4.5, -8.5, 2.2, 2.2, (x, y, z, t) => (t > 0.65 ? C_HORN_TIP : C_HORN));
      hvb.fillCapsule(s * 3.5, 4.5, -8.5, s * 6.5, 7.2, -16.0, 1.3, 1.3, C_HORN_TIP);
      addShell(hPivot, hvb.buildMesh(voxelMat));
      hornPivots.push(hPivot);
    }
    addShell(headPivot, vb.buildMesh(voxelMat));

    // Smooth Painted Crimson Mouth Cavity + Prominent Sharp White Dragon Fangs!
    const mouthRedMat = new THREE.MeshStandardMaterial({ color: 0x991b2b, roughness: 0.50 });
    const toothMat    = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.20 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mouthRedMat);
    upperPalate.scale.set(0.86, 0.34, 1.52);
    upperPalate.position.set(0, -0.076, 0.25);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.345, 0.044, 0.052], [0.285, 0.030, 0.058], [0.225, 0.024, 0.060]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.010, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.098, fz);
        addShell(headPivot, fang);
      }
    }

    // Majestic Tapered Medieval European Dragon Lower Jaw (Ultra-Fine S_FINE V-taper + Armored Chin-Beard Spikes — ZERO boxy puppet chin!)
    const jvb = new VoxelBuilder();
    // Muscular jaw hinge tapering smoothly into a sharp, noble upturned chin point
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.0 * FINE_K, 7.5 * FINE_K, 4.0 * FINE_K, 3.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -2.0 ? C_BELLY_SH : C_SCALE_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 2.5 * FINE_K, 2.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -1.8 ? C_BELLY : C_SCALE)));
    // Swept-back medieval dragon chin-beard obsidian/gold spikes along the lower jaw!
    jvb.fillCapsule(0, -2.0 * FINE_K, 11.2 * FINE_K, 0, -4.6 * FINE_K, 8.2 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_HORN);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.2 * FINE_K, -1.8 * FINE_K, 8.2 * FINE_K, s * 3.8 * FINE_K, -4.4 * FINE_K, 4.5 * FINE_K, 1.0 * FINE_K, 1.2 * FINE_K, C_HORN);
      jvb.fillCapsule(s * 3.4 * FINE_K, -1.6 * FINE_K, 3.8 * FINE_K, s * 5.2 * FINE_K, -3.6 * FINE_K, -0.5 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_GOLD_SP);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), mouthRedMat);
    lowerBed.scale.set(0.82, 0.26, 1.55);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.245, 0.036, 0.042], [0.185, 0.026, 0.048], [0.130, 0.020, 0.050]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.009, len, 8), toothMat);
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
    const tMat = new THREE.MeshStandardMaterial({ color: 0xe64860, roughness: 0.28 });
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), tMat);
    tMesh.scale.set(0.75, 0.24, 1.85);
    tMesh.position.set(0, 0, 0.045);
    addShell(tonguePivot, tMesh);
  }

  // 🕳️ Live 3D Black Hole Singularity + Relativistic Purple-Crimson Accretion Disk + 96 Active Gravitational Suction Objects!
  const fireGroup = new THREE.Group();
  fireGroup.position.set(0, -0.145, 0.25);
  fireGroup.rotation.x = 0.16;
  headPivot.add(fireGroup);

  const BH_Z = 2.6;
  const fireLight = new THREE.PointLight(0xc026d3, 0, 14.0);
  fireLight.position.set(0, 0.0, BH_Z);
  fireGroup.add(fireLight);

  // Dark Void-Energy Siphon Tether Texture (connects dragon's open jaws to the Black Hole singularity!)
  function makeVoidBeamTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.00, 'rgba(255, 110, 160, 0.92)');
    g.addColorStop(0.28, 'rgba(168, 85, 247, 0.78)');
    g.addColorStop(0.68, 'rgba(107, 33, 168, 0.42)');
    g.addColorStop(1.00, 'rgba(30, 8, 52, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * 128;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.35)' : 'rgba(192, 132, 252, 0.35)';
      ctx.fillRect(x, 0, 3 + (i % 3), 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Procedural Spinning Purple-Crimson Relativistic Accretion Disk Texture
  function makeAccretionDiskTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.clearRect(0, 0, 512, 512);
    const rg = ctx.createRadialGradient(cx, cy, 56, cx, cy, 248);
    rg.addColorStop(0.00, 'rgba(0, 0, 0, 0.0)');
    rg.addColorStop(0.24, 'rgba(255, 235, 245, 0.98)');
    rg.addColorStop(0.32, 'rgba(244, 63, 94, 0.95)');
    rg.addColorStop(0.52, 'rgba(147, 51, 234, 0.80)');
    rg.addColorStop(0.76, 'rgba(88, 28, 135, 0.42)');
    rg.addColorStop(1.00, 'rgba(15, 5, 28, 0.00)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.fill();

    // Relativistic spiral plasma arms being ripped into the event horizon
    ctx.save();
    ctx.translate(cx, cy);
    for (let arm = 0; arm < 14; arm++) {
      const baseA = (arm / 14) * Math.PI * 2;
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(255, 90, 140, 0.62)' : 'rgba(192, 132, 252, 0.58)';
      ctx.lineWidth = 3 + (arm % 4) * 2;
      ctx.beginPath();
      for (let s = 0; s <= 40; s++) {
        const f = s / 40;
        const r = 64 + f * 176;
        const a = baseA + f * 2.4;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const voidBeamTex = makeVoidBeamTexture();
  const accretionTex = makeAccretionDiskTexture();

  // Stage 1: Gravitational Siphon Tether from Dragon's Jaws to Black Hole Core
  const makeVoidCone = (rMouth, rFar, len, hex, opacity) => {
    const geo = new THREE.CylinderGeometry(rFar, rMouth, len, 16, 1, true);
    geo.rotateX(Math.PI * 0.5);
    geo.translate(0, 0, len * 0.5);
    const mat = new THREE.MeshBasicMaterial({
      map: voidBeamTex, color: hex, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    fireGroup.add(m);
    return m;
  };
  const flameCore = makeVoidCone(0.032, 0.24, BH_Z, 0xe11d48, 0.72);
  const flameMid  = makeVoidCone(0.055, 0.42, BH_Z, 0x9333ea, 0.44);

  // Stage 2: 3D Black Hole Singularity Core (Pitch-Black Event Horizon + Photon Rings + Spinning Accretion Disks!)
  const blackHoleGroup = new THREE.Group();
  blackHoleGroup.position.set(0, 0.0, BH_Z);
  fireGroup.add(blackHoleGroup);

  const eventHorizon = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );
  blackHoleGroup.add(eventHorizon);

  const photonRingMat = new THREE.MeshBasicMaterial({
    color: 0xff2a6d, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const photonRingMain = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.034, 16, 64), photonRingMat);
  blackHoleGroup.add(photonRingMain);

  const lensingRingMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const lensingRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.026, 16, 64), lensingRingMat);
  lensingRing.rotation.x = Math.PI * 0.48;
  blackHoleGroup.add(lensingRing);

  const accretionMat1 = new THREE.MeshBasicMaterial({
    map: accretionTex, transparent: true, opacity: 0.94,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
  const accretionDisk1 = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), accretionMat1);
  accretionDisk1.rotation.x = Math.PI * 0.36;
  accretionDisk1.rotation.y = 0.24;
  blackHoleGroup.add(accretionDisk1);

  const accretionMat2 = new THREE.MeshBasicMaterial({
    map: accretionTex, color: 0xc084fc, transparent: true, opacity: 0.68,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
  const accretionDisk2 = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), accretionMat2);
  accretionDisk2.rotation.x = -Math.PI * 0.28;
  accretionDisk2.rotation.y = -0.32;
  blackHoleGroup.add(accretionDisk2);

  // Stage 3: 96 Surrounding Objects Violently Sucked Into the Black Hole Core!
  // (36 chunky 3D floating rocks/debris cubes + 20 shattered ground boulders + 24 glowing purple-red energy streaks + 16 light shards)
  const bhCubeGeo    = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  const bhBoulderGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const bhStreakGeo  = new THREE.BoxGeometry(0.038, 0.038, 0.42);
  const bhShardGeo   = new THREE.OctahedronGeometry(0.085, 0);

  const bhRockMat = new THREE.MeshStandardMaterial({
    color: 0x2a2238, emissive: 0x3b0764, emissiveIntensity: 0.28, roughness: 0.72, metalness: 0.20,
  });
  const bhBoulderMat = new THREE.MeshStandardMaterial({
    color: 0x1d1829, emissive: 0x581c87, emissiveIntensity: 0.22, roughness: 0.80, metalness: 0.15,
  });
  const bhStreakPurpleMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const bhStreakRedMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const bhShardMat = new THREE.MeshStandardMaterial({
    color: 0xff4d79, emissive: 0xe11d48, emissiveIntensity: 1.15, roughness: 0.15, metalness: 0.45,
  });

  const bhSuckItems = Array.from({ length: 96 }, (_, i) => {
    let kind, geo, mat;
    if (i < 36) {
      kind = 'cube'; geo = bhCubeGeo; mat = bhRockMat;
    } else if (i < 56) {
      kind = 'boulder'; geo = bhBoulderGeo; mat = bhBoulderMat;
    } else if (i < 80) {
      kind = 'streak'; geo = bhStreakGeo; mat = (i % 2 === 0 ? bhStreakPurpleMat : bhStreakRedMat);
    } else {
      kind = 'shard'; geo = bhShardGeo; mat = bhShardMat;
    }
    const m = new THREE.Mesh(geo, mat);
    blackHoleGroup.add(m);
    const phi = ((i * 73) % 100) / 100 * Math.PI * 2;
    const elev = (((i * 41) % 100) / 100 - 0.5) * 2.0; // -1..1
    return {
      mesh: m,
      kind,
      seed: i / 96,
      baseAng: phi,
      elev,
      maxR: 3.4 + ((i * 29) % 13) * 0.12, // 3.4m to 4.8m wide suction radius!
      spd: kind === 'streak' ? (0.58 + (i % 5) * 0.10) : (0.36 + (i % 7) * 0.06),
      spinDir: (i % 3 === 0 ? -1 : 1),
      spinX: (i % 2 === 0 ? 1 : -1) * (3.5 + (i % 5) * 1.4),
      spinY: (i % 3 === 0 ? 1 : -1) * (3.0 + (i % 4) * 1.3),
      sx: kind === 'cube' ? (0.75 + (i % 4) * 0.28) : (kind === 'boulder' ? (0.9 + (i % 3) * 0.35) : 1.0),
      sy: kind === 'cube' ? (0.65 + (i % 3) * 0.30) : (kind === 'boulder' ? (0.8 + (i % 4) * 0.25) : 1.0),
      sz: kind === 'cube' ? (0.75 + (i % 5) * 0.22) : (kind === 'boulder' ? (0.85 + (i % 3) * 0.30) : 1.0),
    };
  });

  fireGroup.visible = false;

  // === 6. 2 MAJESTIC DARK PURPLE-VEINED SHADOW BAT-DRAGON WINGS ===
  function makeWingMembraneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    // Dark Translucent Purple-Veined Shadow Bat-Wing Membrane!
    const g = ctx.createRadialGradient(240, 220, 28, 256, 256, 360);
    g.addColorStop(0.00, '#4c1d95');
    g.addColorStop(0.38, '#281145');
    g.addColorStop(0.75, '#130921');
    g.addColorStop(1.00, '#07040d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Dark obsidian shadow creases
    ctx.strokeStyle = 'rgba(6, 3, 12, 0.55)';
    for (let i = 0; i < 28; i++) {
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, (i / 28) * 512);
      ctx.quadraticCurveTo(256, (i / 28) * 512 + Math.sin(i * 1.7) * 36, 512, (i / 28) * 512 + Math.cos(i) * 24);
      ctx.stroke();
    }
    // Glowing purple & faint crimson abyssal veins
    for (let i = 0; i < 20; i++) {
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(225, 29, 72, 0.34)' : 'rgba(168, 85, 247, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((i / 20) * 512, 0);
      ctx.quadraticCurveTo((i / 20) * 512 + Math.sin(i * 1.3) * 30, 256, (i / 20) * 512, 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const wingMembraneMat = new THREE.MeshStandardMaterial({
    map: makeWingMembraneTexture(),
    emissive: 0x3b0764,
    emissiveIntensity: 0.48,
    roughness: 0.30,
    metalness: 0.18,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  shellMaterials.push(wingMembraneMat);

  function buildDragonWing(sideSign, tag) {
    // Mounted high on dorsal chest (secondary wing girdle — ZERO collision with foreleg shoulders!)
    const wingRoot = new THREE.Group();
    wingRoot.position.set(sideSign * 0.16, 0.19, -0.04);
    chest.add(wingRoot);
    registerJoint(wingRoot, `${tag}翼肩帶`, 0.036);
    registerBone(chest, wingRoot, true);

    const wingShoulder = new THREE.Group();
    wingRoot.add(wingShoulder);

    const wingElbow = new THREE.Group();
    wingElbow.position.set(sideSign * 0.46, 0.16, -0.20);
    wingShoulder.add(wingElbow);
    registerJoint(wingElbow, `${tag}翼肘`, 0.034);
    registerBone(wingRoot, wingElbow, true);

    const wingWrist = new THREE.Group();
    wingWrist.position.set(sideSign * 0.62, 0.22, 0.16);
    wingElbow.add(wingWrist);
    registerJoint(wingWrist, `${tag}翼腕`, 0.036);
    registerBone(wingElbow, wingWrist, true);

    // Muscular Wing-Shoulder Root Pad (fuses the wing root seamlessly into the dragon's upper back!)
    const vbRoot = new VoxelBuilder();
    vbRoot.fillEllipsoid(0, 0, 0, 4.0, 3.8, 4.6, C_SCALE_DK);
    addShell(wingRoot, vbRoot.buildMesh(voxelMat, S_FINE));

    // Voxel Wing Arm Bones (Thick muscular upper arm + sleek armored forearm!)
    const vbArm = new VoxelBuilder();
    vbArm.fillCapsule(0, 0, 0, sideSign * 0.46 / S_FINE, 0.16 / S_FINE, -0.20 / S_FINE, 3.2, 3.2, C_WING_BONE);
    addShell(wingShoulder, vbArm.buildMesh(voxelMat, S_FINE));

    const vbFore = new VoxelBuilder();
    vbFore.fillCapsule(0, 0, 0, sideSign * 0.62 / S_FINE, 0.22 / S_FINE, 0.16 / S_FINE, 2.5, 2.5, C_WING_BONE);
    addShell(wingElbow, vbFore.buildMesh(voxelMat, S_FINE));

    // Fierce Multi-Clawed Wing-Wrist Hand (2 curved ivory/obsidian wing claws at the apex — matching Reference Images #2 & #3!)
    const wClawMat = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.30 });
    const mainWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.145, 8), wClawMat);
    mainWristClaw.rotation.set(0.65, 0, -sideSign * 0.22);
    mainWristClaw.position.set(sideSign * 0.02, 0.07, 0.07);
    addShell(wingWrist, mainWristClaw);

    const subWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.095, 8), wClawMat);
    subWristClaw.rotation.set(0.95, 0, -sideSign * 0.10);
    subWristClaw.position.set(sideSign * -0.01, 0.03, 0.09);
    addShell(wingWrist, subWristClaw);

    // 4 Gracefully Curved Scythe-Like Wing Fingers (sweeping majestic medieval wingspan!)
    const fingerSpecs = [
      { mid: [sideSign * 0.52,  0.10,  0.04], tip: [sideSign * 1.04,  0.02, -0.18], hasClaw: true  }, // Finger 0: Long sweeping scythe leading edge!
      { mid: [sideSign * 0.44,  0.02, -0.18], tip: [sideSign * 0.84, -0.08, -0.52], hasClaw: true  }, // Finger 1
      { mid: [sideSign * 0.28, -0.04, -0.34], tip: [sideSign * 0.52, -0.14, -0.74], hasClaw: false }, // Finger 2
      { mid: [sideSign * 0.10, -0.08, -0.36], tip: [sideSign * 0.14, -0.16, -0.72], hasClaw: false }, // Finger 3: Inner trailing spar
    ];
    const fingers = [];
    const fingerTips = [];
    let finger0Mid = null;
    fingerSpecs.forEach((spec, fi) => {
      const fp = new THREE.Group();
      wingWrist.add(fp);
      const tip = new THREE.Group();
      tip.position.set(...spec.tip);
      fp.add(tip);
      if (fi === 0) {
        finger0Mid = new THREE.Group();
        finger0Mid.position.set(...spec.mid);
        fp.add(finger0Mid);
      }
      registerJoint(tip, `${tag}翼指${fi + 1}`, 0.018);
      registerBone(wingWrist, tip, true);
      // 2-segment curved wing finger spar (gives authentic bowed dragon-wing silhouette!)
      const fvb = new VoxelBuilder();
      const r1 = 1.65 - fi * 0.14, r2 = 1.15 - fi * 0.10;
      fvb.fillCapsule(0, 0, 0, spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, r1, r1, C_WING_BONE);
      fvb.fillCapsule(spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, spec.tip[0] / S_FINE, spec.tip[1] / S_FINE, spec.tip[2] / S_FINE, r2, r2, C_WING_BONE);
      addShell(fp, fvb.buildMesh(voxelMat, S_FINE));
      if (spec.hasClaw) {
        const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.075, 6), wClawMat);
        tipClaw.rotation.set(-0.35, 0, -sideSign * 1.15);
        tipClaw.position.set(sideSign * 0.025, -0.01, -0.02);
        addShell(tip, tipClaw);
      }
      fingers.push(fp);
      fingerTips.push(tip);
    });

    // Body anchors along the flank & hip so the wing membrane stays 100% fused to the body with ZERO gap!
    const flankAnchor = new THREE.Group();
    flankAnchor.position.set(sideSign * 0.19, 0.06, -0.02);
    midSpine.add(flankAnchor);
    const hipFlankAnchor = new THREE.Group();
    hipFlankAnchor.position.set(sideSign * 0.19, 0.04, -0.04);
    pelvis.add(hipFlankAnchor);

    // Live Deforming Full Scalloped Bat-Wing Membrane Mesh (100% Continuous, ZERO Gaps Anywhere!):
    // 4 scalloped concave bays × 4 sub-triangles (16) + leading finger0 arch cap (1) + propatagium (1) + wrist-inner-elbow (1) + shoulder-flank-hip body web (2) = 21 smooth UV-mapped triangles!
    const TRI_COUNT = 21;
    const memGeo = new THREE.BufferGeometry();
    const memPos = new Float32Array(TRI_COUNT * 3 * 3);
    const memUV  = new Float32Array(TRI_COUNT * 3 * 2);
    memGeo.setAttribute('position', new THREE.BufferAttribute(memPos, 3));
    memGeo.setAttribute('uv', new THREE.BufferAttribute(memUV, 2));
    const memMesh = new THREE.Mesh(memGeo, wingMembraneMat);
    memMesh.frustumCulled = false;
    memMesh.castShadow = true;
    memMesh.receiveShadow = true;
    root.add(memMesh);
    shellMeshes.push(memMesh);

    return { sideSign, wingRoot, wingShoulder, wingElbow, wingWrist, fingers, fingerTips, finger0Mid, flankAnchor, hipFlankAnchor, memGeo, memPos, memUV };
  }

  const wingL = buildDragonWing( 1, '左');
  const wingR = buildDragonWing(-1, '右');

  // === 7. 4 MUSCULAR REPTILIAN CLAWED LIMBS (5-Joint Forelegs & Z-Hindlegs with Menacing Long Articulated Eagle Talons!) ===
  const clawMat     = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.24, metalness: 0.12 });
  const clawBaseMat = new THREE.MeshStandardMaterial({ color: C_HORN, roughness: 0.38, metalness: 0.08 });

  function addSplayedClaws(pawPad, scale = 1.0) {
    // Sculpted compact reptilian metacarpal/heel knuckle pad (lets the long splayed eagle digits dominate!)
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, 0.2 * FINE_K, 0.4 * FINE_K, 3.6 * scale * FINE_K, 2.2 * scale * FINE_K, 3.4 * scale * FINE_K, C_SCALE_DK);

    // 3 Long Articulated Forward Eagle-Raptor Digits (widely splayed, arched phalanges + hooked razor talons!)
    const frontDigits = [
      { yaw:  0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff: -0.044 }, // Inner grasping toe
      { yaw:  0.00, len1: 0.125, len2: 0.095, r: 1.72, clawLen: 0.145, xOff:  0.000 }, // Longest central killing talon!
      { yaw: -0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff:  0.044 }, // Outer grasping toe
    ];
    for (const d of frontDigits) {
      const sx = Math.sin(d.yaw), cz = Math.cos(d.yaw);
      const l1 = d.len1 * scale, l2 = d.len2 * scale;
      // Knuckle 0 -> Arched Mid-Knuckle 1 -> Distal Tip 2 (classic arched raptor/eagle toe silhouette!)
      const p0x = d.xOff * scale, p0y = 0.004 * scale, p0z = 0.032 * scale;
      const p1x = p0x + sx * l1,  p1y = 0.016 * scale, p1z = p0z + cz * l1;
      const p2x = p1x + sx * l2,  p2y = -0.018 * scale, p2z = p1z + cz * l2;

      vb.fillCapsule(p0x / S_FINE, p0y / S_FINE, p0z / S_FINE, p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, d.r * scale, d.r * scale, C_SCALE_DK);
      vb.fillCapsule(p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, p2x / S_FINE, p2y / S_FINE, p2z / S_FINE, (d.r * 0.84) * scale, (d.r * 0.84) * scale, C_SCALE);

      // 2-Part Hooked Eagle Talon (dark obsidian base sheath + curved downward-hooking ivory/bone blade!)
      const talonGroup = new THREE.Group();
      talonGroup.position.set(p2x, p2y, p2z);
      talonGroup.rotation.y = d.yaw;
      pawPad.add(talonGroup);

      const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.020 * scale, d.clawLen * 0.56 * scale, 8), clawBaseMat);
      baseCone.rotation.x = Math.PI * 0.42;
      baseCone.position.set(0, -0.002 * scale, d.clawLen * 0.24 * scale);
      addShell(talonGroup, baseCone);

      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.015 * scale, d.clawLen * 0.72 * scale, 8), clawMat);
      hookTip.rotation.x = Math.PI * 0.62; // sharp downward eagle-talon hook!
      hookTip.position.set(0, -0.018 * scale, d.clawLen * 0.52 * scale);
      addShell(talonGroup, hookTip);
    }

    // 1 Long Opposable Rear Eagle Hallux (Back Grasping Talon for predatory grip!)
    const hl1 = 0.092 * scale, hl2 = 0.068 * scale;
    const h0y = 0.006 * scale, h0z = -0.032 * scale;
    const h1y = 0.014 * scale, h1z = h0z - hl1;
    const h2y = -0.014 * scale, h2z = h1z - hl2;
    vb.fillCapsule(0, h0y / S_FINE, h0z / S_FINE, 0, h1y / S_FINE, h1z / S_FINE, 1.50 * scale, 1.50 * scale, C_SCALE_DK);
    vb.fillCapsule(0, h1y / S_FINE, h1z / S_FINE, 0, h2y / S_FINE, h2z / S_FINE, 1.25 * scale, 1.25 * scale, C_SCALE);

    const rearTalon = new THREE.Group();
    rearTalon.position.set(0, h2y, h2z);
    pawPad.add(rearTalon);
    const rBase = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.064 * scale, 8), clawBaseMat);
    rBase.rotation.x = -Math.PI * 0.44;
    rBase.position.set(0, -0.002 * scale, -0.026 * scale);
    addShell(rearTalon, rBase);
    const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.013 * scale, 0.082 * scale, 8), clawMat);
    rTip.rotation.x = -Math.PI * 0.64; // hooked downward rear raptor claw!
    rTip.position.set(0, -0.018 * scale, -0.056 * scale);
    addShell(rearTalon, rTip);

    addShell(pawPad, vb.buildMesh(voxelMat, S_FINE));
  }

  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.22, 0.12, -0.02);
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
      vb.fillCapsule(0, 2, 0, sideSign * 1.1, -11.5, -6.5, 5.6, 6.0, dragonLimbColor);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.025, -0.25, -0.14);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.036);
    registerBone(shoulder, elbow);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.1, -13.8, 3.0, 4.2, 4.4, dragonLimbColor);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.025, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.032);
    registerBone(elbow, wrist);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, 0, -5.8, 2.5, 3.3, 3.5, C_SCALE_DK);
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}前爪掌`, 0.028);
    registerBone(wrist, pawPad);
    addSplayedClaws(pawPad, 1.15);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.24);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}前爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.22 };
  }

  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.28, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.044);
    registerBone(pelvis, hip);
    {
      // HUGE Muscular Medieval Dragon Thigh / Haunch Drumstick (matches BOTH side & top-down white sketches!)
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(sideSign * 1.2, -3.5, 1.5, 7.6, 9.8, 9.6, dragonLimbColor);
      vb.fillCapsule(0, 2, 0, sideSign * 1.6, -11.8, 5.8, 6.8, 7.8, dragonLimbColor);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.038, -0.26, 0.13);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.038);
    registerBone(hip, knee);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.8, -11.4, -7.8, 5.0, 5.4, dragonLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.040, -0.25, -0.18);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節`, 0.036);
    registerBone(knee, hock);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.8, 3.8, 4.1, C_SCALE_DK);
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.09);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後爪掌`, 0.030);
    registerBone(hock, pawPad);
    addSplayedClaws(pawPad, 1.25);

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

  // === 8. 8-SEGMENT MASSIVE THICK & LONG WHIPPING DRAGON TAIL WITH DORSAL SPINES & SCYTHE BLADE TIP! ===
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
  const tailRadii = [8.4, 7.2, 6.1, 5.1, 4.2, 3.3, 2.5, 1.8];
  for (let i = 0; i < 8; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `龍尾${i + 1}`, 0.034 - i * 0.0025);
    registerBone(tailParent, tp);
    const vb = new VoxelBuilder();
    const r = tailRadii[i] * FINE_K;
    const capLen = (i < 4 ? -14.2 : -13.2) * FINE_K;
    vb.fillCapsule(0, 0, 0, 0, -0.4 * FINE_K, capLen, r, r * 1.06, (x, y, z, t) => {
      if (y / FINE_K < -tailRadii[i] * 0.42) return C_BELLY_SH;
      if (Math.abs(Math.floor(z / (4.5 * FINE_K))) % 2 === 0 && y > 0) return C_SCALE_DK;
      return C_SCALE;
    });
    // Prominent Dorsal Golden Tail Spines
    const spH = (3.8 - i * 0.22) * FINE_K;
    vb.fillCapsule(0, r * 0.84, -4.5 * FINE_K, 0, r * 0.84 + spH, -7.8 * FINE_K, 1.25 * FINE_K, 1.55 * FINE_K, C_GOLD_SP);
    if (i < 4) {
      vb.fillCapsule(0, r * 0.82, -10.0 * FINE_K, 0, r * 0.82 + spH * 0.85, -12.8 * FINE_K, 1.1 * FINE_K, 1.35 * FINE_K, C_GOLD_SP);
    }
    // Fierce Curved Scythe / Spade Dragon Tail Weapon Blade on the last segment!
    if (i === 7) {
      vb.fillEllipsoid(0, 1.2 * FINE_K, -14.5 * FINE_K, 6.4 * FINE_K, 1.6 * FINE_K, 7.2 * FINE_K, (x, y, z) => (Math.abs(x) > 3.5 * FINE_K ? C_GOLD_SP : C_SCALE_DK));
      // Swept upturned obsidian scythe tip (matches the ferocious curling tip in the sketch!)
      vb.fillCapsule(0, 1.4 * FINE_K, -18.5 * FINE_K, 0, 6.2 * FINE_K, -24.0 * FINE_K, 1.6 * FINE_K, 1.9 * FINE_K, C_HORN);
    }
    addShell(tp, vb.buildMesh(voxelMat, S_FINE));
    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.08, -0.34);
  tailParent.add(tailTip);
  registerJoint(tailTip, '尾刃', 0.022);
  registerBone(tailParent, tailTip);

  // === 8B. 👁️ ABYSSAL ELDRITCH SUMMONING CIRCLE + VOID VORTEX + 3 ELDRITCH EVIL GODS (邪神) + 24 BLACK SHADOW BATS (黑蝙蝠)! ===
  const summonGroup = new THREE.Group();
  summonGroup.visible = false;
  root.add(summonGroup);

  function makeSummonCircleTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 248);
    if (isInner) {
      bg.addColorStop(0.00, 'rgba(255, 60, 105, 0.85)');
      bg.addColorStop(0.32, 'rgba(147, 51, 234, 0.55)');
      bg.addColorStop(0.72, 'rgba(88, 28, 135, 0.24)');
      bg.addColorStop(1.00, 'rgba(18, 6, 32, 0.0)');
    } else {
      bg.addColorStop(0.00, 'rgba(147, 51, 234, 0.14)');
      bg.addColorStop(0.68, 'rgba(126, 34, 206, 0.30)');
      bg.addColorStop(0.92, 'rgba(225, 29, 72, 0.56)');
      bg.addColorStop(1.00, 'rgba(18, 6, 32, 0.0)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#fb7185' : '#a855f7';
    ctx.shadowColor = isInner ? '#e11d48' : '#9333ea';
    ctx.shadowBlur = 18;

    if (!isInner) {
      for (const [r, lw] of [[236, 6], [220, 3], [174, 4]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 8-pointed eldritch chaos star
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
        ctx.stroke();
      }
      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const runes = ['👁','ᛉ','ᚦ','ᛟ','☠','ᛇ','ᛃ','ᚺ','👁','ᛞ','ᛒ','ᛏ','☠','ᛊ','ᛈ','ᚾ','👁','ᚹ','ᚷ','ᚱ'];
      for (let i = 0; i < runes.length; i++) {
        const a = (i / runes.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(runes[i], 0, 0);
        ctx.restore();
      }
    } else {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke();
      // Eldritch inverted pentagram/hexagram + central crimson eye sigil
      for (const rot of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = rot + (i * Math.PI * 2) / 3;
          const x = cx + Math.cos(a) * 134, y = cy + Math.sin(a) * 134;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.ellipse(cx, cy, 42, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09020a';
      ctx.beginPath(); ctx.ellipse(cx, cy, 7, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Vertical Abyssal Eldritch Summoning Circle BEHIND the Dark Dragon's Back (faces +Z, looms behind spread wings!)
  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 2.05, -1.75);
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(false), transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(true), transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.8), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 4.1), innerCircleMat);
  innerCircleMesh.position.z = 0.04;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0xa855f7, 0, 16.0);
  summonLight.position.set(0, 2.05, -1.25);
  summonGroup.add(summonLight);

  // Rotating Dark-Violet & Crimson Void Energy Vortex Rings
  const vortexGroup = new THREE.Group();
  vortexGroup.position.set(0, 0.02, 0.15);
  summonGroup.add(vortexGroup);
  const vortexRings = [];
  for (let i = 0; i < 4; i++) {
    const r = 1.75 + i * 0.72;
    const h = 0.60 + i * 0.24;
    const vGeo = new THREE.CylinderGeometry(r * 1.15, r * 0.90, h, 36, 4, true);
    const vPos = vGeo.attributes.position;
    for (let vi = 0; vi < vPos.count; vi++) {
      const vx = vPos.getX(vi), vy = vPos.getY(vi), vz = vPos.getZ(vi);
      const ang = Math.atan2(vz, vx);
      const crest = Math.sin(ang * 6 + i * 1.4) * 0.18 * ((vy + h * 0.5) / h);
      vPos.setY(vi, vy + crest);
    }
    vGeo.computeVertexNormals();
    const vMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x7e22ce : 0xe11d48,
      emissive: i % 2 === 0 ? 0x581c87 : 0x9f1239,
      emissiveIntensity: 0.85,
      roughness: 0.18, metalness: 0.35,
      transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const vm = new THREE.Mesh(vGeo, vMat);
    vm.position.y = h * 0.45;
    vortexGroup.add(vm);
    vortexRings.push({ mesh: vm, mat: vMat, spd: (i % 2 === 0 ? 1 : -1) * (1.7 - i * 0.22) });
  }

  // Abyssal Shadow-Ripple Floor Plane (dark void ripples radiating under the summoning circle)
  const abyssGeo = new THREE.PlaneGeometry(22, 22, 44, 44);
  abyssGeo.rotateX(-Math.PI * 0.5);
  const abyssBaseXZ = new Float32Array(abyssGeo.attributes.position.count * 2);
  {
    const p = abyssGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      abyssBaseXZ[i * 2]     = p.getX(i);
      abyssBaseXZ[i * 2 + 1] = p.getZ(i);
    }
  }
  const abyssMat = new THREE.MeshStandardMaterial({
    color: 0x12081f,
    emissive: 0x3b0764,
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.55,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const abyssMesh = new THREE.Mesh(abyssGeo, abyssMat);
  abyssMesh.position.y = 0.03;
  abyssMesh.receiveShadow = true;
  summonGroup.add(abyssMesh);

  // === Shared-Geometry Eldritch Evil Gods (3 邪神) & Black Shadow Bats (24 黑蝙蝠) ===
  const eldritchEyeMat = new THREE.MeshStandardMaterial({
    color: 0xff1a2e, emissive: 0xff1133, emissiveIntensity: 1.85, roughness: 0.12, metalness: 0.1,
  });
  const eldritchSlitMat = new THREE.MeshBasicMaterial({ color: 0x050105 });
  const eldritchHaloMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const eldritchHaloRedMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const batRedEyeMat = new THREE.MeshBasicMaterial({ color: 0xff1a2e });

  const abyssGeos = (() => {
    const S_ABYSS = 0.024;

    // 1. 👁️ 邪神 (Eldritch Evil God): Crowned obsidian-purple torso + spiked lovecraftian mantle + writhing shadow tentacle
    const dgBody = new VoxelBuilder();
    // Cloaked obsidian-violet lovecraftian torso & wide armored shoulders
    dgBody.fillEllipsoid(0, 6.0, 0, 6.5, 9.5, 5.2, (x, y, z) => (y > 10 ? 0x160f24 : (Math.abs(x) > 4 ? 0x3b0764 : 0x1f1433)));
    dgBody.fillEllipsoid(0, 14.0, 0, 5.2, 5.5, 4.8, (x, y) => (y > 16 ? 0x120b1e : 0x2a1847));
    // Jagged Eldritch Crown Spires (5 towering obsidian-crimson horns!)
    dgBody.fillCapsule(0, 18.0, 0, 0, 27.5, -1.5, 1.4, 1.5, 0x9333ea);
    for (const s of [-1, 1]) {
      dgBody.fillCapsule(s * 3.2, 17.2, 0, s * 6.8, 25.5, -2.0, 1.3, 1.3, 0x181026);
      dgBody.fillCapsule(s * 5.2, 15.0, 0, s * 9.8, 21.5, -1.0, 1.1, 1.2, 0xe11d48);
      // Floating shoulder pauldrons
      dgBody.fillCapsule(s * 5.8, 9.5, 0, s * 11.2, 12.8, -1.5, 2.2, 2.4, 0x261540);
    }
    // Deep recessed eye socket on the face
    for (let ex = -2; ex <= 2; ex++) {
      for (let ey = 12; ey <= 16; ey++) dgBody.del(ex, ey, 4);
    }

    // Writhing Void-Shadow Tentacle (shared across all 6 tentacles × 3 evil gods)
    const dgTent = new VoxelBuilder();
    dgTent.fillCapsule(0, 0, 0, 0, -6.5, 4.5, 1.6, 1.6, (x, y) => (y < -4 ? 0x3b0764 : 0x160f24));
    dgTent.fillCapsule(0, -6.5, 4.5, 0, -14.5, 1.5, 1.15, 1.15, (x, y) => (y < -11 ? 0x9333ea : 0x1f1433));
    dgTent.fillCapsule(0, -14.5, 1.5, 0, -21.0, 5.5, 0.72, 0.72, 0xe11d48);

    // 2. 🦇 黑蝙蝠 (Black Shadow Bat): Pitch-black voxel body + pointed bat ears + jagged flapping shadow wings!
    const batBody = new VoxelBuilder();
    batBody.fillEllipsoid(0, 0, 0, 2.4, 2.2, 4.2, (x, y) => (y > 0.8 ? 0x0c0912 : 0x1a1326));
    batBody.fillEllipsoid(0, 0.8, 3.8, 2.0, 1.8, 2.2, 0x100c18); // head
    // Pointed bat ears
    batBody.fillCapsule(-1.3, 2.2, 3.8, -2.0, 4.8, 3.4, 0.65, 0.65, 0x1a1326);
    batBody.fillCapsule( 1.3, 2.2, 3.8,  2.0, 4.8, 3.4, 0.65, 0.65, 0x1a1326);
    const makeBatWing = (s) => {
      const wv = new VoxelBuilder();
      // Jagged swept bat wing membrane + bone leading edge
      wv.fillCapsule(0, 0.4, 1.4, s * 7.5, 1.8, 2.0, 0.75, 0.85, 0x09070f);
      wv.fillCapsule(s * 7.5, 1.8, 2.0, s * 14.0, 0.4, -0.8, 0.60, 0.70, 0x120d1c);
      // Scalloped wing web fingers
      wv.fillCapsule(s * 2.5, 0.2, 1.0, s * 4.5, -0.4, -4.5, 0.45, 1.6, 0x1e1233);
      wv.fillCapsule(s * 6.8, 0.8, 1.4, s * 8.5, -0.3, -4.8, 0.45, 1.7, 0x261542);
      wv.fillCapsule(s * 10.5, 0.6, 0.6, s * 12.2, -0.4, -3.8, 0.40, 1.4, 0x1e1233);
      return wv.buildMesh(voxelMat, S_ABYSS * 0.78).geometry;
    };

    return {
      deityBody: dgBody.buildMesh(voxelMat, S_ABYSS).geometry,
      deityTent: dgTent.buildMesh(voxelMat, S_ABYSS).geometry,
      deityEye: new THREE.SphereGeometry(0.11, 18, 14),
      deitySlit: new THREE.BoxGeometry(0.026, 0.16, 0.06),
      deityHaloOuter: new THREE.TorusGeometry(0.46, 0.024, 10, 36),
      deityHaloInner: new THREE.TorusGeometry(0.32, 0.018, 8, 6), // hexagonal eldritch sigil ring!
      batBody: batBody.buildMesh(voxelMat, S_ABYSS * 0.78).geometry,
      batWingL: makeBatWing(1),
      batWingR: makeBatWing(-1),
      batEye: new THREE.BoxGeometry(0.022, 0.016, 0.022),
    };
  })();

  // Shared Eye Laser Beam Geometries & Additive Crimson-Violet Materials for the 3 Evil Gods (邪神單眼射線)
  const EYE_BEAM_LEN = 7.8;
  const eyeBeamCoreGeo = new THREE.CylinderGeometry(0.022, 0.040, EYE_BEAM_LEN, 12, 1, true);
  eyeBeamCoreGeo.rotateX(Math.PI * 0.5);
  eyeBeamCoreGeo.translate(0, 0, EYE_BEAM_LEN * 0.5);
  const eyeBeamMidGeo = new THREE.CylinderGeometry(0.050, 0.085, EYE_BEAM_LEN, 12, 1, true);
  eyeBeamMidGeo.rotateX(Math.PI * 0.5);
  eyeBeamMidGeo.translate(0, 0, EYE_BEAM_LEN * 0.5);
  const eyeBeamSheathGeo = new THREE.CylinderGeometry(0.095, 0.145, EYE_BEAM_LEN, 14, 1, true);
  eyeBeamSheathGeo.rotateX(Math.PI * 0.5);
  eyeBeamSheathGeo.translate(0, 0, EYE_BEAM_LEN * 0.5);
  const eyeChargeOrbGeo = new THREE.SphereGeometry(0.145, 16, 12);

  const eyeBeamCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe4e6, transparent: true, opacity: 0.96,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const eyeBeamMidMat = new THREE.MeshBasicMaterial({
    color: 0xff1a45, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const eyeBeamSheathMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7, transparent: true, opacity: 0.52,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const eyeChargeOrbMat = new THREE.MeshBasicMaterial({
    color: 0xff2a6d, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  // Build 3 Imposing Floating 邪神 (Eldritch Evil Gods) with Single-Eye Laser Beams!
  const evilGods = [
    { x: -2.45, y: 1.65, z: -1.25, yaw:  0.38, sc: 1.22, ph: 0.0, delay: 0.65 },
    { x:  0.00, y: 2.55, z: -1.40, yaw:  0.00, sc: 1.42, ph: 2.1, delay: 0.35 },
    { x:  2.45, y: 1.65, z: -1.25, yaw: -0.38, sc: 1.22, ph: 4.2, delay: 0.85 },
  ].map((cfg) => {
    const g = new THREE.Group();
    g.visible = false;
    g.add(new THREE.Mesh(abyssGeos.deityBody, voxelMat));

    // Giant Glowing Crimson Central Eye + Sweeping Crimson-Violet Eye Laser Beam!
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, 14.0 * 0.024, 4.4 * 0.024);
    const eyeOrb = new THREE.Mesh(abyssGeos.deityEye, eldritchEyeMat);
    const eyeSlit = new THREE.Mesh(abyssGeos.deitySlit, eldritchSlitMat);
    eyeSlit.position.z = 0.088;
    eyeGroup.add(eyeOrb, eyeSlit);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, 0, 0.095);
    const chargeOrb = new THREE.Mesh(eyeChargeOrbGeo, eyeChargeOrbMat);
    const beamCore = new THREE.Mesh(eyeBeamCoreGeo, eyeBeamCoreMat);
    const beamMid = new THREE.Mesh(eyeBeamMidGeo, eyeBeamMidMat);
    const beamSheath = new THREE.Mesh(eyeBeamSheathGeo, eyeBeamSheathMat);
    chargeOrb.visible = beamCore.visible = beamMid.visible = beamSheath.visible = false;
    beamPivot.add(chargeOrb, beamCore, beamMid, beamSheath);
    eyeGroup.add(beamPivot);
    g.add(eyeGroup);

    // 2 Rotating Dark Arcane Halo Rings behind the head
    const haloOuter = new THREE.Mesh(abyssGeos.deityHaloOuter, eldritchHaloMat);
    haloOuter.position.set(0, 15.5 * 0.024, -0.18);
    g.add(haloOuter);
    const haloInner = new THREE.Mesh(abyssGeos.deityHaloInner, eldritchHaloRedMat);
    haloInner.position.set(0, 15.5 * 0.024, -0.16);
    g.add(haloInner);

    // 6 Writhing Void-Shadow Tentacles
    const tentacles = [];
    for (let k = 0; k < 6; k++) {
      const tp = new THREE.Group();
      const a = (k / 6) * Math.PI * 2;
      tp.position.set(Math.sin(a) * 0.13, 0.04, Math.cos(a) * 0.11);
      tp.rotation.y = a;
      tp.add(new THREE.Mesh(abyssGeos.deityTent, voxelMat));
      g.add(tp);
      tentacles.push(tp);
    }

    summonGroup.add(g);
    return { group: g, eyeGroup, beamPivot, chargeOrb, beamCore, beamMid, beamSheath, haloOuter, haloInner, tentacles, cfg };
  });

  // Build 24 Swarming 黑蝙蝠 (Black Shadow Bats: [0..3] are special Merge Bats -> Vampire Lord, [4..23] swarm!)
  let lastSummonRollT = 999;
  const shadowBats = Array.from({ length: 24 }, () => {
    const g = new THREE.Group();
    g.visible = false;
    g.add(new THREE.Mesh(abyssGeos.batBody, voxelMat));
    // Glowing Red Eyes
    const eL = new THREE.Mesh(abyssGeos.batEye, batRedEyeMat);
    eL.position.set( 0.028, 0.020, 0.105);
    const eR = new THREE.Mesh(abyssGeos.batEye, batRedEyeMat);
    eR.position.set(-0.028, 0.020, 0.105);
    g.add(eL, eR);
    // Articulated Flapping Jagged Shadow Wings
    const wingL = new THREE.Group(); wingL.position.set( 0.038, 0.01, 0.01); wingL.add(new THREE.Mesh(abyssGeos.batWingL, voxelMat)); g.add(wingL);
    const wingR = new THREE.Group(); wingR.position.set(-0.038, 0.01, 0.01); wingR.add(new THREE.Mesh(abyssGeos.batWingR, voxelMat)); g.add(wingR);
    summonGroup.add(g);
    return { group: g, wingL, wingR, spec: {} };
  });
  const mergeBats = shadowBats.slice(0, 4);
  const swarmBats = shadowBats.slice(4);

  function rollBatSwarm() {
    for (let i = 0; i < swarmBats.length; i++) {
      const side = (i % 2 === 0 ? 1 : -1);
      swarmBats[i].spec = {
        side,
        x0: side * (0.75 + Math.random() * 3.4),
        y0: 0.75 + Math.random() * 2.1,
        delay: (i / swarmBats.length) * 3.0 + Math.random() * 0.35,
        sc: 0.85 + Math.random() * 0.55,
        spd: 0.90 + Math.random() * 0.55,
        ph: Math.random() * Math.PI * 2,
      };
    }
  }
  rollBatSwarm();

  // === 8C. 🦇×4 → 🧛 VOXEL CRIMSON VAMPIRE LORD (吸血鬼) + FUSION FLASH + 24 BLOOD-DRAIN ORBS + HEAL AURA + 3D HP BAR ===
  const MERGE_FOCAL = { x: 1.55, y: 1.35, z: 2.1 };

  // Crimson-Violet Fusion Flash Burst at (1.55, 1.35, 2.1)
  const fusionFlashGroup = new THREE.Group();
  fusionFlashGroup.position.set(MERGE_FOCAL.x, MERGE_FOCAL.y, MERGE_FOCAL.z);
  fusionFlashGroup.visible = false;
  summonGroup.add(fusionFlashGroup);

  const fusionCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe4e6, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const fusionHaloMat = new THREE.MeshBasicMaterial({
    color: 0xe11d48, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const fusionRingMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const fusionCoreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), fusionCoreMat);
  const fusionHaloMesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), fusionHaloMat);
  const fusionRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 12, 36), fusionRingMat);
  const fusionRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.036, 12, 36), fusionHaloMat);
  fusionRing2.rotation.x = Math.PI * 0.45;
  const fusionLight = new THREE.PointLight(0xff1a45, 0, 10.0);
  fusionFlashGroup.add(fusionCoreMesh, fusionHaloMesh, fusionRing1, fusionRing2, fusionLight);

  function buildVampire() {
    const S_V = 0.022;
    const vg = new THREE.Group();
    vg.visible = false;

    const C_V_SKIN  = 0xf2e8f2; // aristocratic pale vampire skin
    const C_V_SHAD  = 0xdccad9;
    const C_V_HAIR  = 0x0e0914;
    const C_V_ARMOR = 0x3b0718; // noble dark-crimson breastplate
    const C_V_CRIM  = 0x9f1239; // blood-crimson inner cape & trim
    const C_V_GOLD  = 0xe11d48; // bright crimson-ruby emblem
    const C_V_CAPE  = 0x0b0812; // pitch-black outer cape

    // 1. Noble Dark-Crimson Armored Torso, Legs, Pale Aristocratic Face & Tall Flared Bat-Collar!
    const vb = new VoxelBuilder();
    // Floating gothic armored legs & boots
    for (const s of [-1, 1]) {
      vb.fillCapsule(s * 2.3, -15.5, -0.5, s * 2.0, -3.0, 0.5, 2.0, 2.1, (x, y) => (y < -11 ? 0x160d20 : C_V_ARMOR));
      vb.fillEllipsoid(s * 2.4, -16.5, 1.4, 1.8, 1.4, 2.8, 0x0d0814); // sharp gothic boots
    }
    // Noble dark-crimson armored torso + ruby chest crest
    vb.fillEllipsoid(0, 2.5, 0, 5.4, 7.6, 3.6, (x, y, z) => {
      if (z > 2.2 && Math.abs(x) < 1.8 && y > 1.5 && y < 6.5) return C_V_GOLD;
      if (Math.abs(x) > 3.6) return 0x1e0814;
      return y > 0 ? C_V_ARMOR : 0x1b0b18;
    });
    // Spiked gothic shoulder pauldrons
    for (const s of [-1, 1]) {
      vb.fillEllipsoid(s * 6.2, 8.2, 0, 2.8, 2.4, 2.8, C_V_ARMOR);
      vb.fillCapsule(s * 6.8, 9.2, 0, s * 9.2, 11.4, -0.8, 1.1, 1.1, C_V_CRIM);
    }
    // Pale vampire neck & sculpted aristocratic pale face
    vb.fillCapsule(0, 9.5, 0, 0, 12.2, 0.3, 2.0, 2.0, C_V_SHAD);
    vb.fillEllipsoid(0, 14.8, 0.6, 3.7, 4.3, 3.6, (x, y, z) => (z > 1.5 ? C_V_SKIN : C_V_SHAD));
    // Swept-back dark gothic vampire hair + sharp widow's peak
    vb.fillEllipsoid(0, 17.5, -0.4, 4.0, 2.6, 3.8, C_V_HAIR);
    vb.fillCapsule(0, 18.0, 2.5, 0, 16.4, 4.2, 1.2, 1.0, C_V_HAIR); // widow's peak
    for (const s of [-1, 1]) {
      vb.fillCapsule(s * 3.5, 17.2, 0.2, s * 4.4, 14.0, -2.4, 1.4, 1.5, C_V_HAIR);
    }
    // Tall Flared Black/Crimson Bat-Collar Cape framing the head!
    for (const s of [-1, 1]) {
      // High jagged bat-wing collar spires (outer black, inner blood-crimson!)
      vb.fillCapsule(s * 3.8, 9.0, -2.6, s * 8.6, 20.5, -4.2, 1.6, 1.2, (x, y, z) => (z > -3.5 ? C_V_CRIM : C_V_CAPE));
      vb.fillCapsule(s * 2.2, 9.2, -3.2, s * 5.2, 18.8, -4.6, 1.8, 1.1, (x, y, z) => (z > -3.8 ? C_V_CRIM : C_V_CAPE));
      vb.fillCapsule(0, 9.4, -3.6, s * 2.6, 16.8, -4.8, 1.7, 1.0, (x, y, z) => (z > -4.0 ? C_V_CRIM : C_V_CAPE));
    }
    vg.add(vb.buildMesh(voxelMat, S_V));

    // Glowing Red Vampire Eyes
    const vEyeGeo = new THREE.BoxGeometry(0.036, 0.022, 0.024);
    const vEyeL = new THREE.Mesh(vEyeGeo, batRedEyeMat);
    vEyeL.position.set( 1.5 * S_V, 15.2 * S_V, 4.15 * S_V);
    const vEyeR = new THREE.Mesh(vEyeGeo, batRedEyeMat);
    vEyeR.position.set(-1.5 * S_V, 15.2 * S_V, 4.15 * S_V);
    vg.add(vEyeL, vEyeR);

    // Dark Crimson Mouth + Prominent Sharp White Vampire Fangs!
    const vMouth = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.020), new THREE.MeshBasicMaterial({ color: 0x4c0519 }));
    vMouth.position.set(0, 12.6 * S_V, 4.05 * S_V);
    vg.add(vMouth);
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe4e6, emissiveIntensity: 0.35, roughness: 0.15 });
    const fangGeo = new THREE.ConeGeometry(0.011, 0.044, 6);
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(fangGeo, fangMat);
      f.rotation.x = Math.PI;
      f.position.set(s * 0.022, 12.2 * S_V, 4.16 * S_V);
      vg.add(f);
    }

    // Articulated Billowing Lower Black/Crimson Bat-Cape
    const capeTail = new THREE.Group();
    capeTail.position.set(0, 8.5 * S_V, -3.6 * S_V);
    const cvb = new VoxelBuilder();
    for (let cy = 0; cy >= -26; cy -= 2) {
      const spread = 6.5 + (-cy) * 0.24;
      const zCurve = -1.2 - (-cy) * 0.16;
      cvb.fillCapsule(-spread, cy, zCurve, spread, cy, zCurve, 1.0, 1.0, (x, y, z) => (z > zCurve ? C_V_CRIM : C_V_CAPE));
    }
    capeTail.add(cvb.buildMesh(voxelMat, S_V));
    vg.add(capeTail);

    // Articulated Noble Vampire Arms with Pale Clawed Hands (reaching forward to drain blood!)
    const buildVampArm = (s) => {
      const ap = new THREE.Group();
      ap.position.set(s * 6.4 * S_V, 7.6 * S_V, 0.2 * S_V);
      const avb = new VoxelBuilder();
      avb.fillCapsule(0, 0, 0, s * 1.4, -4.5, 4.8, 1.7, 1.7, C_V_ARMOR);
      avb.fillCapsule(s * 1.4, -4.5, 4.8, s * 0.6, -5.2, 10.6, 1.45, 1.45, (x, y, z) => (z > 8.6 ? C_V_SKIN : C_V_CRIM));
      // Pale clawed fingers
      for (const fx of [-0.9, 0, 0.9]) {
        avb.fillCapsule(s * 0.6 + fx, -5.2, 10.6, s * 0.6 + fx * 1.2, -6.2, 12.8, 0.45, 0.45, C_V_SKIN);
      }
      ap.add(avb.buildMesh(voxelMat, S_V));
      vg.add(ap);
      return ap;
    };
    const leftArm = buildVampArm(1);
    const rightArm = buildVampArm(-1);

    // Subtle crimson aura under-glow on the Vampire Lord
    const vampLight = new THREE.PointLight(0xe11d48, 2.2, 6.5);
    vampLight.position.set(0, 0.25, 0.35);
    vg.add(vampLight);

    summonGroup.add(vg);
    return { group: vg, leftArm, rightArm, capeTail, vampLight };
  }
  const vampire = buildVampire();

  // 24 Glowing Crimson Blood-Drain Orbs (flying BACK from the Vampire directly into the Dark Dragon's chest!)
  const bloodCoreGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const bloodHaloGeo = new THREE.SphereGeometry(0.125, 10, 8);
  const bloodCoreMat = new THREE.MeshBasicMaterial({ color: 0xff244c });
  const bloodHaloMat = new THREE.MeshBasicMaterial({
    color: 0xe11d48, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const bloodDrops = Array.from({ length: 24 }, (_, i) => {
    const g = new THREE.Group();
    g.visible = false;
    g.add(new THREE.Mesh(bloodCoreGeo, bloodCoreMat));
    g.add(new THREE.Mesh(bloodHaloGeo, bloodHaloMat));
    summonGroup.add(g);
    return {
      group: g,
      phase: i / 24,
      spd: 0.78 + (i % 5) * 0.08,
      arcX: ((i % 7) - 3) * 0.22,
      arcY: 0.45 + (i % 4) * 0.28,
      arcZ: ((i % 5) - 2) * 0.24,
      sc: 0.78 + (i % 4) * 0.18,
    };
  });

  // Pulsing Crimson-Emerald Heal Aura on the Dark Dragon's Chest
  const healAuraGroup = new THREE.Group();
  healAuraGroup.visible = false;
  summonGroup.add(healAuraGroup);

  const healRingMat1 = new THREE.MeshBasicMaterial({
    color: 0x10b981, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const healRingMat2 = new THREE.MeshBasicMaterial({
    color: 0xf43f5e, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const healCoreMat = new THREE.MeshBasicMaterial({
    color: 0x34d399, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const healRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.032, 12, 40), healRingMat1);
  healRing1.rotation.x = Math.PI * 0.5;
  const healRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 12, 36), healRingMat2);
  healRing2.rotation.x = Math.PI * 0.36;
  const healCoreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), healCoreMat);
  const healLight = new THREE.PointLight(0x10b981, 0, 8.0);
  healAuraGroup.add(healRing1, healRing2, healCoreMesh, healLight);

  const healMoteGeo = new THREE.OctahedronGeometry(0.055, 0);
  const healMoteGreenMat = new THREE.MeshBasicMaterial({
    color: 0x34d399, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const healMoteRedMat = new THREE.MeshBasicMaterial({
    color: 0xff4d79, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const healMotes = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(healMoteGeo, i % 2 === 0 ? healMoteGreenMat : healMoteRedMat);
    healAuraGroup.add(m);
    return { mesh: m, seed: i / 12, ang: (i / 12) * Math.PI * 2, r: 0.55 + (i % 3) * 0.22 };
  });

  // 3D Floating Overhead Dark Dragon HP Bar (CanvasTexture THREE.Sprite — visible in live view & recorded MP4!)
  const hpCv = document.createElement('canvas');
  hpCv.width = 512; hpCv.height = 128;
  const hpCtx = hpCv.getContext('2d');
  const hpTex = new THREE.CanvasTexture(hpCv);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  let lastHpDrawn = -999;
  let lastHealStep = -999;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function paintHpBar(hpPct, isHealing, pulseAmt) {
    const clamped = THREE.MathUtils.clamp(hpPct, 0, 100);
    const pulseStep = Math.round(pulseAmt * 6);
    if (Math.abs(clamped - lastHpDrawn) < 0.35 && pulseStep === lastHealStep) return;
    lastHpDrawn = clamped;
    lastHealStep = pulseStep;

    hpCtx.clearRect(0, 0, 512, 128);

    // Outer abyssal glass frame
    drawRoundedRect(hpCtx, 10, 10, 492, 108, 22);
    hpCtx.fillStyle = 'rgba(11, 6, 22, 0.88)';
    hpCtx.fill();
    hpCtx.lineWidth = 3.5;
    hpCtx.strokeStyle = clamped >= 99.5
      ? '#34d399'
      : (isHealing ? `rgba(244, 63, 94, ${0.75 + pulseAmt * 0.25})` : 'rgba(168, 85, 247, 0.82)');
    hpCtx.stroke();

    // Title & Live Numeric HP Readout
    hpCtx.font = 'bold 24px "Segoe UI", "Microsoft JhengHei", sans-serif';
    hpCtx.textBaseline = 'middle';
    hpCtx.textAlign = 'left';
    hpCtx.fillStyle = '#f3e8ff';
    hpCtx.fillText('暗黑龍 DARK DRAGON', 28, 38);

    hpCtx.textAlign = 'right';
    hpCtx.font = 'bold 28px "Segoe UI", monospace';
    hpCtx.fillStyle = clamped >= 99.5 ? '#6ee7b7' : (isHealing ? '#fda4af' : '#fb7185');
    hpCtx.fillText(`HP ${Math.round(clamped)}%`, 484, 38);

    // Status Tag when Healing or Full
    if (isHealing && clamped < 99.5) {
      hpCtx.font = 'bold 16px "Segoe UI", sans-serif';
      hpCtx.textAlign = 'center';
      hpCtx.fillStyle = '#34d399';
      hpCtx.fillText('+ 吸血回血 BLOOD DRAIN', 316, 38);
    } else if (clamped >= 99.5) {
      hpCtx.font = 'bold 17px "Segoe UI", sans-serif';
      hpCtx.textAlign = 'center';
      hpCtx.fillStyle = '#a7f3d0';
      hpCtx.fillText('★ MAX HP FULL ★', 316, 38);
    }

    // HP Bar Track
    const bx = 26, by = 62, bw = 460, bh = 38;
    drawRoundedRect(hpCtx, bx, by, bw, bh, 12);
    hpCtx.fillStyle = 'rgba(28, 16, 44, 0.96)';
    hpCtx.fill();
    hpCtx.lineWidth = 2;
    hpCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    hpCtx.stroke();

    // HP Fill Bar
    const fillW = Math.max(16, (clamped / 100) * (bw - 6));
    drawRoundedRect(hpCtx, bx + 3, by + 3, fillW, bh - 6, 9);
    const barGrad = hpCtx.createLinearGradient(bx, 0, bx + bw, 0);
    if (clamped >= 99.5) {
      barGrad.addColorStop(0.0, '#be123c');
      barGrad.addColorStop(0.45, '#f43f5e');
      barGrad.addColorStop(0.78, '#10b981');
      barGrad.addColorStop(1.0, '#6ee7b7');
    } else if (isHealing) {
      barGrad.addColorStop(0.0, '#9f1239');
      barGrad.addColorStop(0.55, '#e11d48');
      barGrad.addColorStop(0.85, '#fb7185');
      barGrad.addColorStop(1.0, '#34d399');
    } else {
      barGrad.addColorStop(0.0, '#7f1d1d');
      barGrad.addColorStop(0.6, '#be123c');
      barGrad.addColorStop(1.0, '#fb7185');
    }
    hpCtx.fillStyle = barGrad;
    hpCtx.fill();

    // Glossy Top Highlight
    drawRoundedRect(hpCtx, bx + 6, by + 5, Math.max(8, fillW - 6), (bh - 10) * 0.42, 6);
    hpCtx.fillStyle = `rgba(255, 255, 255, ${0.22 + (isHealing ? pulseAmt * 0.16 : 0)})`;
    hpCtx.fill();

    // Glowing Leading-Edge Heal Pulse
    if (isHealing && clamped < 99.5) {
      const tipX = bx + 3 + fillW;
      const g = hpCtx.createRadialGradient(tipX, by + bh * 0.5, 2, tipX, by + bh * 0.5, 28);
      g.addColorStop(0, `rgba(167, 243, 208, ${0.95})`);
      g.addColorStop(0.5, `rgba(244, 63, 94, ${0.55})`);
      g.addColorStop(1, 'rgba(16, 185, 129, 0)');
      hpCtx.fillStyle = g;
      hpCtx.beginPath();
      hpCtx.arc(tipX, by + bh * 0.5, 28, 0, Math.PI * 2);
      hpCtx.fill();
    }

    hpTex.needsUpdate = true;
  }
  paintHpBar(42, false, 0);

  const hpBarMat = new THREE.SpriteMaterial({
    map: hpTex, transparent: true, depthTest: false, depthWrite: false,
  });
  const hpBarSprite = new THREE.Sprite(hpBarMat);
  hpBarSprite.scale.set(2.35, 0.59, 1);
  hpBarSprite.renderOrder = 1200;
  hpBarSprite.visible = false;
  summonGroup.add(hpBarSprite);

  // === 9. X-Ray Transparency & Live Membrane + Skeleton Sync ===
  let xrayEnabled = false;
  let shellOpacity = 1.0;

  function applyShellVisuals() {
    const effOp = xrayEnabled ? Math.min(shellOpacity, 0.16) : shellOpacity;
    const isTrans = effOp < 0.99;
    for (const m of shellMaterials) {
      m.transparent = isTrans || m === wingMembraneMat;
      m.opacity = (m === wingMembraneMat) ? Math.min(0.88, effOp) : effOp;
      m.depthWrite = !isTrans && m !== wingMembraneMat;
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
  const _wPts = Array.from({ length: 10 }, () => new THREE.Vector3());
  const _scMid = new THREE.Vector3();
  const _scP0  = new THREE.Vector3();
  const _scP1  = new THREE.Vector3();

  const localPos = (pivot, out = new THREE.Vector3()) => pivot.getWorldPosition(out).applyMatrix4(_invRoot);

  function updateWingMembrane(w) {
    // 0: wrist, 1..4: fingerTips[0..3], 5: elbow, 6: flankAnchor, 7: wingRoot, 8: hipFlankAnchor, 9: finger0Mid
    localPos(w.wingWrist, _wPts[0]);
    for (let i = 0; i < 4; i++) localPos(w.fingerTips[i], _wPts[i + 1]);
    localPos(w.wingElbow, _wPts[5]);
    localPos(w.flankAnchor, _wPts[6]);
    localPos(w.wingRoot, _wPts[7]);
    localPos(w.hipFlankAnchor, _wPts[8]);
    localPos(w.finger0Mid, _wPts[9]);

    let pk = 0, uk = 0;
    const pushTri = (a, b, c, ua, va, ub, vb, uc, vc) => {
      w.memPos[pk++] = a.x; w.memPos[pk++] = a.y; w.memPos[pk++] = a.z;
      w.memPos[pk++] = b.x; w.memPos[pk++] = b.y; w.memPos[pk++] = b.z;
      w.memPos[pk++] = c.x; w.memPos[pk++] = c.y; w.memPos[pk++] = c.z;
      w.memUV[uk++] = ua; w.memUV[uk++] = va;
      w.memUV[uk++] = ub; w.memUV[uk++] = vb;
      w.memUV[uk++] = uc; w.memUV[uk++] = vc;
    };

    // Helper: 4-subdivision scalloped concave bat-wing bay (pulls midpoint inward toward apex for authentic dragon wing arch!)
    const pushScallopedBay = (apex, tipA, tipB, curveDepth = 0.24) => {
      _scMid.addVectors(tipA, tipB).multiplyScalar(0.5).lerp(apex, curveDepth);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const q = (t, out) => {
          const it = 1 - t;
          out.set(
            it * it * tipA.x + 2 * it * t * _scMid.x + t * t * tipB.x,
            it * it * tipA.y + 2 * it * t * _scMid.y + t * t * tipB.y,
            it * it * tipA.z + 2 * it * t * _scMid.z + t * t * tipB.z
          );
        };
        q(t0, _scP0); q(t1, _scP1);
        pushTri(apex, _scP0, _scP1, 0.5, 0.05, t0, 0.95, t1, 0.95);
      }
    };

    // 4 Iconic Lush Scalloped Concave Dragon Wing Bays (16 triangles — fuller membrane!)
    pushScallopedBay(_wPts[0], _wPts[1], _wPts[2], 0.18); // Bay 1: finger0 -> finger1
    pushScallopedBay(_wPts[0], _wPts[2], _wPts[3], 0.18); // Bay 2: finger1 -> finger2
    pushScallopedBay(_wPts[0], _wPts[3], _wPts[4], 0.16); // Bay 3: finger2 -> finger3
    pushScallopedBay(_wPts[5], _wPts[4], _wPts[8], 0.20); // Bay 4: finger3 -> hipFlank (full lush trailing bay!)

    // Inner Seamless Propatagium, Bowed Leading-Edge Arch & Complete Body-Fused Web (5 triangles -> 100% FULL, ZERO GAPS!)
    pushTri(_wPts[0], _wPts[9], _wPts[1], 0.1, 0.05, 0.55, 0.05, 0.95, 0.15); // seals bowed leading-edge finger0 crescent!
    pushTri(_wPts[7], _wPts[0], _wPts[5], 0.1, 0.1, 0.9, 0.1, 0.5, 0.6);      // leading-edge propatagium (shoulder -> wrist -> elbow)
    pushTri(_wPts[0], _wPts[4], _wPts[5], 0.5, 0.1, 0.8, 0.8, 0.2, 0.7);      // wrist -> inner finger -> elbow
    pushTri(_wPts[7], _wPts[5], _wPts[6], 0.1, 0.2, 0.7, 0.5, 0.2, 0.7);      // shoulder -> elbow -> mid-flank
    pushTri(_wPts[5], _wPts[6], _wPts[8], 0.7, 0.5, 0.2, 0.7, 0.1, 0.95);     // elbow -> mid-flank -> hip-flank (closes waist gap 100%!)

    w.memGeo.attributes.position.needsUpdate = true;
    w.memGeo.attributes.uv.needsUpdate = true;
    w.memGeo.computeVertexNormals();
  }

  function syncSkeletonOverlay() {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    updateWingMembrane(wingL);
    updateWingMembrane(wingR);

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

  // === 10. 2-Bone Analytical Quadruped IK (Same Zero-Fracture Engine as Block Tiger!) ===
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

  // Helper: Three-Headed Dragon / Regal Perched Wing Fold + Golden-Eagle Flight Wingbeat!
  // - Spread (fold = 0): Full majestic scalloped wingspan with figure-8 downstroke & eagle tip flex!
  // - Folded (fold = 1): Iconic Three-Headed Dragon Perched Fold — each wing stays STRICTLY on its own side
  //   (ZERO left-right overlap, ZERO flat accordion self-crossing!):
  //   upper arm angles outward-up-back (+0.50 Y, +0.24 Z), forearm rises steeply to a high proud wrist peak
  //   (-0.40 Y, +0.68 Z), and all 4 fingers fan gracefully backward & downward (+0.74 Y, -0.82 Z) like a royal mantle!
  function poseWing(w, { flap = 0, sweep = 0, fold = 0, wristBend = 0, tipLag = 0, eagleSpread = 0 }) {
    const s = w.sideSign;
    w.wingShoulder.rotation.set(
      THREE.MathUtils.lerp(0.08 + sweep * 0.25, -0.10, fold),
      s * THREE.MathUtils.lerp(sweep, 0.50, fold),       // Stays cleanly outward-back on its own side (ZERO spine crossing!)
      s * THREE.MathUtils.lerp(flap, 0.24, fold)         // Lifts shoulder cleanly above upper back
    );
    w.wingElbow.rotation.set(
      0,
      s * THREE.MathUtils.lerp(-0.14 + sweep * 0.30 + wristBend * 0.45, -0.40, fold), // Gentle outward counter-turn (NO self-overlap!)
      s * THREE.MathUtils.lerp(flap * 0.34 + tipLag * 0.35, 0.68, fold)               // High proud raised dragon wing-wrist arch!
    );
    w.wingWrist.rotation.set(
      THREE.MathUtils.lerp(-0.12 * Math.max(0, -flap), -0.16, fold),
      s * THREE.MathUtils.lerp(wristBend, 0.74, fold),   // Fans fingers cleanly backward & outward behind the wrist!
      s * THREE.MathUtils.lerp(flap * 0.28 + tipLag * 0.55 + eagleSpread * 0.22, -0.82, fold) // Sweeps wing tips gracefully downward like a cape!
    );
    w.fingers.forEach((fp, i) => {
      const fanSpread = (1 - fold) * (eagleSpread * 0.14 * (2 - i));
      const foldPack  = fold * (0.08 * i); // keeps scalloped membrane bays visible & lush instead of crushed together!
      fp.rotation.set(
        0,
        s * (foldPack + fanSpread),
        s * ((flap * 0.14 + tipLag * (0.28 + i * 0.08) + eagleSpread * 0.18) * (1 - fold))
      );
    });
  }

  // Helper: Goose / Swan S-Curve Cervical Spine + Gyroscopic Head Stabilization!
  // Applies an organic S-wave across neck1->neck2->neck3->neck4 while keeping headPivot smoothly stabilized!
  function poseGooseNeck({ basePitch = -0.22, sCurve = 0.28, yaw = 0, wavePhase = 0, waveAmp = 0.06, stretch = 0, headLevel = 0.85, headTilt = 0 }) {
    const ext = 1 - THREE.MathUtils.clamp(stretch, 0, 1); // stretch = 1 straightens S-curve like a striking goose/fire blast!
    const w1 = Math.sin(wavePhase) * waveAmp;
    const w2 = Math.sin(wavePhase - 0.7) * waveAmp;
    const w3 = Math.sin(wavePhase - 1.4) * waveAmp;
    const w4 = Math.sin(wavePhase - 2.1) * waveAmp;

    // Classic Goose S-curve: lower neck sweeps forward-up (-), mid-upper arches back (+), crown pitches forward (-)
    neck1.rotation.set(basePitch * ext + w1, yaw * 0.22, 0);
    neck2.rotation.set(-sCurve * 0.85 * ext + w2, yaw * 0.28, 0);
    neck3.rotation.set( sCurve * 1.15 * ext + w3, yaw * 0.28, 0);
    neck4.rotation.set( sCurve * 0.55 * ext + w4, yaw * 0.22, 0);

    // Gyroscopic goose head stabilization: counter-rotates against body+neck pitch so head stays regal & level!
    const totalNeckPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
      + neck1.rotation.x + neck2.rotation.x + neck3.rotation.x + neck4.rotation.x;
    headPivot.rotation.set(-totalNeckPitch * headLevel, yaw * 0.18, headTilt);
  }

  // Living Blink State
  let nextBlinkAt = 2.6, blinkStartAt = -99;

  // === 11. 11 Medieval European Dragon Motion Modes ===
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
    fireGroup.visible = false;
    tonguePivot.visible = false;
    summonGroup.visible = false;
    summonLight.intensity = 0;
    fusionLight.intensity = 0;
    healLight.intensity = 0;
    vampire.vampLight.intensity = 0;

    const FRONT_BASE_Z = 0.62;
    const HIND_BASE_Z  = -0.46;
    let usedIK = false;
    let airborne = false;
    let forceLidClose = 0;
    let fireIntensity = 0;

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
      usedIK = true;
      const b = Math.sin(t * 1.85);
      bodyPivot.position.y = 0.80 + b * 0.015;
      poseGooseNeck({
        basePitch: -0.18, sCurve: 0.34,
        yaw: Math.sin(t * 0.55) * 0.42 + Math.sin(t * 1.25) * 0.12,
        wavePhase: t * 1.85, waveAmp: 0.035, stretch: 0, headLevel: 0.90,
        headTilt: Math.sin(t * 0.55) * 0.08,
      });
      jawPivot.rotation.x = 0.04 + Math.max(0, b) * 0.04;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.78, flap: 0.15 + b * 0.04 });
      poseWing(wingR, { fold: 0.78, flap: 0.15 + b * 0.04 });
      // Menacing slow-whipping S-curled dragon tail (sweeps heavy base, lashes curled blade tip!)
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.10 : (i < 3 ? 0.05 : 0.16 + (i - 3) * 0.035);
        const whipYaw = Math.sin(t * 1.9 - i * 0.46) * (0.14 + i * 0.052);
        tp.rotation.set(curlPitch + Math.sin(t * 1.9 - i * 0.5) * 0.03, whipYaw, 0);
      });
    } else if (mode === 'walk') {
      usedIK = true;
      const w = t * 4.0;
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.35;
        const su = swing ? u / 0.35 : (u - 0.35) / 0.65;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.22, 0.22, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.22, -0.22, su);
        return { dy: lift * 0.16, dz, lift };
      };
      const fl = step(w), hr = step(w + 0.25), fr = step(w + Math.PI), hl = step(w + Math.PI + 0.25);
      bodyPivot.position.set(Math.sin(w) * 0.03, 0.78 + Math.abs(Math.sin(w)) * 0.03, 0);
      // 6-segment reptilian lateral spine undulation!
      lumbarRear2.rotation.y  = Math.sin(w + 0.5) * 0.07;
      lumbarRear1.rotation.y  = Math.sin(w + 0.2) * 0.07;
      midSpine.rotation.y     = Math.sin(w) * 0.07;
      lumbarFront1.rotation.y = Math.sin(w - 0.3) * 0.07;
      lumbarFront2.rotation.y = Math.sin(w - 0.6) * 0.07;
      chest.rotation.set(0.04, -Math.sin(w) * 0.07, Math.sin(w) * 0.04);
      pelvis.rotation.set(0, Math.sin(w) * 0.09, -Math.sin(w) * 0.04);
      // Iconic Goose-Stride Head Bob & Level Stabilization!
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.36 + Math.sin(w * 2) * 0.06,
        yaw: -Math.sin(w) * 0.14, wavePhase: w * 2, waveAmp: 0.045, stretch: 0.12, headLevel: 0.94,
      });
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      poseWing(wingL, { fold: 0.72, flap: 0.18 + Math.sin(w) * 0.06 });
      poseWing(wingR, { fold: 0.72, flap: 0.18 - Math.sin(w) * 0.06 });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.06 : (i < 3 ? 0.04 : 0.14 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(w - i * 0.52) * (0.18 + i * 0.055), 0);
      });
    } else if (mode === 'takeoff') {
      // 🛫 Continuous Takeoff into Endless Flight (NEVER snaps back or interrupts after liftoff!)
      if (t < 1.05) {
        usedIK = true;
        const p = Math.max(0, t) / 1.05;
        const e = p * p * (3 - 2 * p);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.80, 0.58, e), -0.06 * e);
        bodyPivot.rotation.x = 0.18 * e;
        poseGooseNeck({ basePitch: -0.25, sCurve: 0.42 * e + 0.20, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        // Eagle launch: wings unfurl FULL & sweep high overhead!
        poseWing(wingL, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        poseWing(wingR, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.18 : 0.06, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        airborne = true;
        const tAir = t - 1.05;
        const climb  = THREE.MathUtils.smoothstep(tAir, 0, 2.2);
        const cruise = THREE.MathUtils.smoothstep(tAir, 1.8, 3.0);
        const w = tAir * 4.8;
        const beat = Math.sin(w), lead = Math.cos(w);
        const upCup = Math.max(0, beat);
        const baseY = THREE.MathUtils.lerp(0.66, 1.58, climb);
        bodyPivot.position.set(0, baseY - beat * THREE.MathUtils.lerp(0.18, 0.24, cruise), 0.18 * (1 - cruise));
        bodyPivot.rotation.set(
          THREE.MathUtils.lerp(-0.42, -0.06, cruise) + lead * 0.09,
          0,
          Math.sin(tAir * 1.1) * 0.06 * cruise
        );
        lumbarFront2.rotation.x = lead * 0.05;
        lumbarFront1.rotation.x = -lead * 0.04;
        lumbarRear1.rotation.x  = -lead * 0.05;
        poseGooseNeck({
          basePitch: 0.04, sCurve: THREE.MathUtils.lerp(0.18, 0.14, cruise),
          yaw: Math.sin(tAir * 0.85) * 0.14 * cruise,
          wavePhase: w, waveAmp: 0.035, stretch: THREE.MathUtils.lerp(0.65, 0.78, cruise), headLevel: 0.86,
        });
        jawPivot.rotation.x = 0.24 * (1 - cruise);
        poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        for (const l of [legFL, legFR]) {
          l.shoulder.rotation.x = THREE.MathUtils.lerp(0.58, 0.74, cruise);
          l.elbow.rotation.x    = THREE.MathUtils.lerp(-1.02, -1.20, cruise);
          l.wrist.rotation.x    = THREE.MathUtils.lerp(0.38, 0.46, cruise);
        }
        for (const l of [legHL, legHR]) {
          l.hip.rotation.x  = THREE.MathUtils.lerp(0.48, 0.80, cruise);
          l.knee.rotation.x = THREE.MathUtils.lerp(0.45, 0.36, cruise);
          l.hock.rotation.x = THREE.MathUtils.lerp(-0.35, -0.32, cruise);
        }
        tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.52) * 0.09, Math.sin(tAir * 1.5 - i * 0.5) * 0.12, 0));
      }
    } else if (mode === 'fly') {
      // 🪽 Wild-Goose / Golden-Eagle Aerodynamic Figure-8 Wingbeat + Long Stretched Goose Flight Neck!
      airborne = true;
      const w = t * 4.8;
      const beat = Math.sin(w);      // +1 = upstroke apex, -1 = downstroke bottom
      const lead = Math.cos(w);      // +1 = sweeping forward into power downstroke!
      const upCup = Math.max(0, beat);
      bodyPivot.position.set(0, 1.58 - beat * 0.24, 0);
      bodyPivot.rotation.set(-0.06 + lead * 0.09, 0, Math.sin(t * 1.1) * 0.06);
      // 6-segment aerial spine flex with wingbeats!
      lumbarFront2.rotation.x = lead * 0.05;
      lumbarFront1.rotation.x = -lead * 0.04;
      lumbarRear1.rotation.x  = -lead * 0.05;
      // Like a flying wild goose (大雁): neck extends sleek & forward with subtle traveling stabilization wave!
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.14, yaw: Math.sin(t * 0.85) * 0.14,
        wavePhase: w, waveAmp: 0.032, stretch: 0.78, headLevel: 0.88,
      });
      // Eagle/Goose Figure-8 Wingbeat:
      // Downstroke (lead > 0, beat falling): full wide spread + wingtip upward air-flex (-lead)
      // Upstroke (beat > 0): wrist & elbow cup inward (-upCup * 0.68) to slice air resistance!
      poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.74; l.elbow.rotation.x = -1.20; l.wrist.rotation.x = 0.46; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.80; l.knee.rotation.x = 0.36; l.hock.rotation.x = -0.32; }
      tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.55) * 0.09, Math.sin(t * 1.5 - i * 0.5) * 0.12, 0));
    } else if (mode === 'glide') {
      // 🦅 Golden-Eagle Thermal Soaring Glide (Dihedral V-wings + Splayed Wingtip Fingers + Goose Scanning Neck!)
      airborne = true;
      const bank = Math.sin(t * 0.90);
      bodyPivot.position.set(bank * 0.26, 1.64 + Math.sin(t * 1.5) * 0.09, 0);
      bodyPivot.rotation.set(0.05, bank * 0.15, -bank * 0.34);
      lumbarFront1.rotation.y = -bank * 0.08;
      lumbarRear1.rotation.y  = bank * 0.08;
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.18, yaw: -bank * 0.38,
        wavePhase: t * 1.5, waveAmp: 0.02, stretch: 0.65, headLevel: 0.92, headTilt: bank * 0.18,
      });
      const ripple = Math.sin(t * 3.6) * 0.045;
      poseWing(wingL, { fold: 0, flap: 0.18 + ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0, flap: 0.18 - ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.78; l.elbow.rotation.x = -1.24; l.wrist.rotation.x = 0.48; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.86; l.knee.rotation.x = 0.32; l.hock.rotation.x = -0.28; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.02, -bank * (0.14 + i * 0.05) + Math.sin(t * 1.8 - i * 0.5) * 0.06, 0));
    } else if (mode === 'land') {
      // 🛬 Continuous Dive-Flare Touchdown into Grounded Idle (NEVER teleports back up into the sky!)
      if (t < 1.95) {
        airborne = true;
        const p = Math.max(0, t) / 1.95;
        const flare = THREE.MathUtils.smoothstep(p, 0.30, 1.0);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(1.68, 0.92, p * p), THREE.MathUtils.lerp(-0.32, 0.10, p));
        bodyPivot.rotation.x = THREE.MathUtils.lerp(0.24, -0.44, flare);
        poseGooseNeck({ basePitch: -0.10, sCurve: 0.32 * flare + 0.15, stretch: 0.4 * (1 - flare), headLevel: 0.92 });
        // Eagle landing airbrake flare: wings cup forward & spread wide!
        poseWing(wingL, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        poseWing(wingR, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        for (const l of [legFL, legFR]) { l.shoulder.rotation.x = THREE.MathUtils.lerp(0.4, -0.45, flare); l.elbow.rotation.x = -0.35; }
        for (const l of [legHL, legHR]) { l.hip.rotation.x = THREE.MathUtils.lerp(0.5, -0.42, flare); l.knee.rotation.x = 0.65; l.hock.rotation.x = -0.42; }
        tailSegs.forEach((tp, i) => tp.rotation.set(0.10 * flare, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        usedIK = true;
        const tGnd = t - 1.95;
        const dip = Math.sin(THREE.MathUtils.clamp(tGnd / 0.85, 0, 1) * Math.PI);
        const foldP = THREE.MathUtils.smoothstep(tGnd, 0.25, 1.35);
        const b = Math.sin(tGnd * 1.85);
        bodyPivot.position.set(0, 0.80 - dip * 0.18 + b * 0.012 * foldP, THREE.MathUtils.lerp(0.10, 0, THREE.MathUtils.smoothstep(tGnd, 0, 0.95)));
        bodyPivot.rotation.x = 0.12 * dip;
        lumbarFront2.rotation.x = 0.10 * dip;
        chest.rotation.x = 0.10 * dip;
        poseGooseNeck({ basePitch: -0.20, sCurve: 0.36, yaw: Math.sin(tGnd * 0.55) * 0.28 * foldP, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * (1 - foldP), 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * (1 - foldP), 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        poseWing(wingL, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        poseWing(wingR, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? -0.06 : 0.10, Math.sin(t * 2 - i * 0.5) * (0.12 + i * 0.04), 0));
      }
    } else if (mode === 'breath') {
      // 🕳️ Sustained Black Hole Gravity Vortex Attack: Quick 1.0s inhale -> 7.0+ FULL SECONDS of relentless singularity suction!
      usedIK = true;
      const cyc = (t % 9.0) / 9.0;
      const inhale = THREE.MathUtils.smoothstep(cyc, 0.0, 0.08) * (1 - THREE.MathUtils.smoothstep(cyc, 0.09, 0.13));
      const blast  = THREE.MathUtils.smoothstep(cyc, 0.10, 0.15) * (1 - THREE.MathUtils.smoothstep(cyc, 0.90, 0.97));
      fireIntensity = blast;
      bodyPivot.position.set(0, 0.78 + inhale * 0.08 - blast * 0.05, -0.06 * inhale + 0.08 * blast);
      bodyPivot.rotation.x = -0.14 * inhale + 0.08 * blast;
      chest.scale.set(1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.06);
      poseGooseNeck({
        basePitch: -0.34 * inhale + 0.14 * blast,
        sCurve: 0.52 * inhale + 0.18 * (1 - blast),
        yaw: Math.sin(t * 0.95) * 0.30 * blast,
        stretch: blast * 0.85,
        headLevel: 0.85,
        headTilt: Math.sin(t * 16) * 0.025 * blast,
      });
      jawPivot.rotation.x = 0.08 + blast * 0.72;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * blast, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * blast, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.06 * blast, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04 * blast, 0);
      poseWing(wingL, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      poseWing(wingR, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.04 : (i < 3 ? 0.08 : 0.18 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(t * 5.6 - i * 0.55) * (0.16 + blast * 0.14 + i * 0.045), 0);
      });
    } else if (mode === 'roar') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
      fireIntensity = 0.65 + pulse * 0.35; // Roaring Black Hole Singularity Suction!
      bodyPivot.position.set(0, 1.14 + pulse * 0.04, -0.10);
      bodyPivot.rotation.set(-0.96 - pulse * 0.08, Math.sin(t * 1.4) * 0.08, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      poseGooseNeck({
        basePitch: 0.20, sCurve: 0.30, yaw: Math.sin(t * 1.4) * 0.18,
        stretch: pulse * 0.45, headLevel: 0.65, headTilt: Math.sin(t * 16) * 0.025 * pulse,
      });
      jawPivot.rotation.x = 0.22 + pulse * 0.58;
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(-0.42 - pulse * 0.25, 0, side * 0.28);
        l.elbow.rotation.set(-0.78 + pulse * 0.35, 0, 0);
        l.wrist.rotation.set(0.35, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.65; l.knee.rotation.x = 0.52; l.hock.rotation.x = -0.38; levelHindFlat(l);
      }
      poseWing(wingL, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.42 : (i < 4 ? 0.10 : 0.18), Math.sin(t * 4.8 - i * 0.52) * (0.16 + i * 0.055), 0));
    } else if (mode === 'perch') {
      const b = Math.sin(t * 1.7);
      bodyPivot.position.set(0, 0.56 + b * 0.008, -0.05);
      bodyPivot.rotation.set(-0.46, 0, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      chest.rotation.x = 0.12;
      pelvis.rotation.x = 0.24;
      poseGooseNeck({
        basePitch: -0.05, sCurve: 0.38, yaw: Math.sin(t * 0.55) * 0.52,
        wavePhase: t * 1.7, waveAmp: 0.025, stretch: 0, headLevel: 0.92,
      });
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.18); l.knee.rotation.x = 1.40; l.hock.rotation.x = -1.04; levelHindFlat(l);
      }
      root.updateMatrixWorld(true);
      legHR.pawPad.getWorldPosition(_pA);
      bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      poseWing(wingL, { fold: 0.88, flap: 0.08 + b * 0.03 });
      poseWing(wingR, { fold: 0.88, flap: 0.08 + b * 0.03 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.36 : 0.08, 0.32 + i * 0.16 + Math.sin(t * 1.2 - i * 0.5) * 0.06, 0));
    } else if (mode === 'sleep') {
      const b = Math.sin(t * 1.1);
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
      poseWing(wingL, { fold: 0.94, flap: -0.08 + b * 0.02 });
      poseWing(wingR, { fold: 0.94, flap: -0.08 + b * 0.02 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.16 : 0.04, 0.42 + i * 0.22, 0));
    } else if (mode === 'groom') {
      usedIK = true;
      const lick = Math.sin(t * 6.5);
      forceLidClose = 0.65;
      bodyPivot.position.set(0, 0.76, 0);
      lumbarRear1.rotation.y = -0.10; midSpine.rotation.y = 0.18;
      lumbarFront1.rotation.y = 0.22; lumbarFront2.rotation.y = 0.24; chest.rotation.y = 0.26;
      neck1.rotation.set(0.10, 0.42, 0.06);
      neck2.rotation.set(0.16, 0.44, 0.06);
      neck3.rotation.set(0.20, 0.42, 0.06);
      neck4.rotation.set(0.20, 0.36, 0.04);
      headPivot.rotation.set(0.22 + lick * 0.08, 0.22, -0.14);
      jawPivot.rotation.x = 0.14 + (0.5 + 0.5 * lick) * 0.16;
      tonguePivot.visible = !xrayEnabled;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.24, flap: 0.10 + lick * 0.04, sweep: 0.22 });
      poseWing(wingR, { fold: 0.82, flap: 0.14 });
      tailSegs.forEach((tp, i) => tp.rotation.set(0.14, -0.25 - i * 0.08 + Math.sin(t * 1.5 - i * 0.5) * 0.08, 0));
    } else if (mode === 'summon') {
      // 👁️ ABYSSAL ELDRITCH SUMMONING CIRCLE -> 3 ELDRITCH EVIL GODS (邪神) + 24 BLACK SHADOW BATS (黑蝙蝠)!
      if (t < lastSummonRollT - 0.5) rollBatSwarm();
      lastSummonRollT = t;
      summonGroup.visible = true;

      const circleOpen = THREE.MathUtils.smoothstep(t, 0.05, 1.05);
      const circleEnd  = 1 - THREE.MathUtils.smoothstep(t, 5.80, 6.65); // disappears once all Evil Gods, Bats & Vampire have emerged!
      const circleVis  = circleOpen * circleEnd;
      const vortexAmt  = THREE.MathUtils.smoothstep(t, 0.55, 1.75) * circleEnd;
      const abyssAmt   = THREE.MathUtils.smoothstep(t, 0.90, 2.20);
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);

      // Dark Dragon hovers ominously above the eldritch summoning circle, commanding the Evil Gods & Shadow Bat swarm!
      airborne = true;
      const hoverY = THREE.MathUtils.lerp(0.86, 1.34, abyssAmt) + Math.sin(t * 2.5) * 0.08;
      bodyPivot.position.set(0, hoverY, 0);
      bodyPivot.rotation.set(-0.24 * abyssAmt, Math.sin(t * 0.85) * 0.06, 0);
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.34, yaw: Math.sin(t * 0.75) * 0.24,
        wavePhase: t * 2.5, waveAmp: 0.025, stretch: 0.15, headLevel: 0.92,
      });
      jawPivot.rotation.x = 0.14 + pulse * 0.26;

      const wBeat = Math.sin(t * 3.8);
      poseWing(wingL, { fold: 0.05, flap: 0.34 + wBeat * 0.34, sweep: -0.08, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.05, flap: 0.34 + wBeat * 0.34, sweep: -0.08, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.48; l.elbow.rotation.x = -0.88; l.wrist.rotation.x = 0.34; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.52; l.knee.rotation.x = 0.42; l.hock.rotation.x = -0.30; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.06 + Math.sin(t * 3.2 - i * 0.45) * 0.08, Math.sin(t * 2.0 - i * 0.5) * (0.14 + i * 0.04), 0));

      // 1. Glowing Dark-Violet & Blood-Crimson Eldritch Summoning Circle (vanishes cleanly once all summons have emerged!)
      circlePivot.visible = circleVis > 0.01;
      circlePivot.scale.setScalar(Math.max(0.001, circleOpen * (1.0 + Math.sin(t * 3.4) * 0.045 + (1 - circleEnd) * 0.24)));
      outerCircleMesh.rotation.z = t * 0.85;
      innerCircleMesh.rotation.z = -t * 1.45;
      outerCircleMat.opacity = circleVis * 0.92;
      innerCircleMat.opacity = circleVis * 0.90;
      summonLight.intensity = circleVis * (5.0 + pulse * 2.8);

      // 2. Rotating Abyssal Void Vortex Rings
      vortexGroup.visible = vortexAmt > 0.01;
      for (const vr of vortexRings) {
        vr.mesh.rotation.y += 0.024 * vr.spd;
        vr.mesh.scale.set(0.85 + vortexAmt * 0.28, Math.max(0.05, vortexAmt), 0.85 + vortexAmt * 0.28);
        vr.mat.opacity = vortexAmt * 0.48;
      }

      // 3. Pulsing Abyssal Shadow-Ripple Floor
      abyssMesh.visible = abyssAmt > 0.01;
      abyssMat.opacity = abyssAmt * 0.78;
      if (abyssAmt > 0.01) {
        const p = abyssGeo.attributes.position;
        const amp = abyssAmt * 0.16;
        for (let i = 0; i < p.count; i++) {
          const bx = abyssBaseXZ[i * 2];
          const bz = abyssBaseXZ[i * 2 + 1];
          const dist = Math.hypot(bx, bz - 0.15);
          p.setY(i, Math.sin(dist * 1.8 - t * 4.2) * amp * Math.max(0, 1 - dist / 11));
        }
        p.needsUpdate = true;
        abyssGeo.computeVertexNormals();
      }

      // 4. 3 Imposing Floating 邪神 (Eldritch Evil Gods) with Rotating Halos, Glowing Crimson Eye + Sweeping Eye Laser Beams & 6 Writhing Tentacles!
      for (const dg of evilGods) {
        const lt = t - dg.cfg.delay;
        if (lt <= 0) {
          dg.group.visible = false;
          dg.chargeOrb.visible = dg.beamCore.visible = dg.beamMid.visible = dg.beamSheath.visible = false;
          continue;
        }
        dg.group.visible = true;
        const rise = THREE.MathUtils.smoothstep(lt, 0, 1.25);
        const bob = Math.sin(t * 1.9 + dg.cfg.ph) * 0.14;
        dg.group.position.set(dg.cfg.x, THREE.MathUtils.lerp(-0.4, dg.cfg.y, rise) + bob, dg.cfg.z);
        dg.group.rotation.set(Math.sin(t * 1.4 + dg.cfg.ph) * 0.06, dg.cfg.yaw + Math.sin(t * 0.8 + dg.cfg.ph) * 0.12, Math.cos(t * 1.3 + dg.cfg.ph) * 0.05);
        dg.group.scale.setScalar(Math.max(0.01, dg.cfg.sc * rise));
        dg.haloOuter.rotation.z = t * 1.65 + dg.cfg.ph;
        dg.haloInner.rotation.z = -t * 2.45 + dg.cfg.ph;
        dg.eyeGroup.scale.setScalar(1.0 + Math.sin(t * 5.5 + dg.cfg.ph) * 0.08);
        dg.tentacles.forEach((tp, k) => {
          tp.rotation.x = 0.22 + Math.sin(t * 4.6 + k * 1.05 + dg.cfg.ph) * 0.42;
          tp.rotation.z = Math.cos(t * 3.8 + k * 0.85 + dg.cfg.ph) * 0.28;
        });

        // 👁️ Single-Eye Laser Beam: Charge orb -> Sweeping Crimson-Violet Laser Beam across the battlefield!
        const chargeAmt = THREE.MathUtils.smoothstep(lt, 0.65, 1.20);
        const beamAmt   = THREE.MathUtils.smoothstep(lt, 1.10, 1.50);
        const bFlicker  = 0.84 + Math.sin(t * 44.0 + dg.cfg.ph) * 0.16;
        dg.chargeOrb.visible = chargeAmt > 0.01;
        dg.chargeOrb.scale.setScalar(Math.max(0.01, chargeAmt * (0.72 + beamAmt * 0.58) * bFlicker));
        const showBeam = beamAmt > 0.01;
        dg.beamCore.visible = dg.beamMid.visible = dg.beamSheath.visible = showBeam;
        if (showBeam) {
          dg.beamCore.scale.set(beamAmt * bFlicker, beamAmt * bFlicker, beamAmt);
          dg.beamMid.scale.set(beamAmt * (0.92 + bFlicker * 0.18), beamAmt * (0.92 + bFlicker * 0.18), beamAmt);
          dg.beamSheath.scale.set(beamAmt * (0.88 + bFlicker * 0.22), beamAmt * (0.88 + bFlicker * 0.22), beamAmt);
          dg.beamPivot.rotation.set(
            0.22 + Math.sin(t * 1.55 + dg.cfg.ph) * 0.13,
            Math.sin(t * 2.05 + dg.cfg.ph * 1.3) * 0.44,
            0
          );
        }
      }

      // 5. 20 Swarming 黑蝙蝠 (Black Shadow Bats) Bursting from Behind & Swooping Forward!
      const batT = t - 0.95;
      for (const b of swarmBats) {
        const sp = b.spec;
        const lt = batT - sp.delay;
        if (lt <= 0) { b.group.visible = false; continue; }
        b.group.visible = true;
        const cyc = (lt * 0.44 * sp.spd) % 1.0;
        const z = THREE.MathUtils.lerp(-2.2, 7.2, cyc);
        const swoop = Math.sin(cyc * Math.PI);
        const x = sp.x0 + Math.sin(cyc * Math.PI * 2.4 + sp.ph) * 1.15;
        const y = sp.y0 + swoop * 0.85 + Math.sin(t * 7.5 + sp.ph) * 0.22;
        b.group.position.set(x, y, z);
        b.group.rotation.set(
          -Math.cos(cyc * Math.PI) * 0.30,
          Math.cos(cyc * Math.PI * 2.4 + sp.ph) * 0.35,
          -Math.sin(cyc * Math.PI * 2.4 + sp.ph) * 0.42
        );
        const fade = THREE.MathUtils.smoothstep(cyc, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(cyc, 0.88, 1.0));
        b.group.scale.setScalar(Math.max(0.01, sp.sc * fade));
        const flap = Math.sin(t * 24.0 * sp.spd + sp.ph) * 1.08;
        b.wingL.rotation.z =  0.12 + flap;
        b.wingR.rotation.z = -0.12 - flap;
      }

      // 6. 🦇×4 → 🧛 Four Special Black Bats Fly Forward, Spiral Rapidly Inward (t=2.6->3.9s) & MERGE into Crimson Vampire Lord!
      for (let i = 0; i < mergeBats.length; i++) {
        const mb = mergeBats[i];
        if (t < 0.75 || t >= 3.92) {
          mb.group.visible = false;
          continue;
        }
        mb.group.visible = true;
        const baseA = i * Math.PI * 0.5;
        let bx, by, bz, yaw, roll, sc;
        if (t < 2.60) {
          // Burst out of the vertical portal behind the Dark Dragon toward the focal ring around (1.55, 1.35, 2.1)
          const u = THREE.MathUtils.clamp((t - 0.75) / 1.85, 0, 1);
          const eu = u * u * (3 - 2 * u);
          const sx = (i % 2 === 0 ? 1 : -1) * (0.9 + (i > 1 ? 0.55 : 0));
          const sy = 2.05 + (i < 2 ? 0.55 : -0.45);
          const sz = -1.75;
          const tx = MERGE_FOCAL.x + Math.cos(baseA) * 0.95;
          const ty = MERGE_FOCAL.y + Math.sin(baseA) * 0.42;
          const tz = MERGE_FOCAL.z + Math.sin(baseA) * 0.95;
          bx = THREE.MathUtils.lerp(sx, tx, eu) + Math.sin(u * Math.PI) * (i % 2 === 0 ? 0.55 : -0.35);
          by = THREE.MathUtils.lerp(sy, ty, eu) + Math.sin(u * Math.PI) * 0.50;
          bz = THREE.MathUtils.lerp(sz, tz, eu);
          yaw = Math.atan2(tx - sx, tz - sz) * 0.5;
          roll = -Math.sin(u * Math.PI) * 0.35 * (i % 2 === 0 ? 1 : -1);
          sc = 1.18 * THREE.MathUtils.smoothstep(u, 0, 0.14);
        } else {
          // Rapid inward fusion spiral around (1.55, 1.35, 2.1) from t=2.60 -> 3.90s!
          const u = THREE.MathUtils.clamp((t - 2.60) / 1.30, 0, 1);
          const r = THREE.MathUtils.lerp(0.95, 0.03, u * u);
          const ang = baseA + u * 6.5 + u * u * 15.0;
          bx = MERGE_FOCAL.x + Math.cos(ang) * r;
          by = MERGE_FOCAL.y + Math.sin(ang * 0.75 + i) * 0.42 * (1 - u);
          bz = MERGE_FOCAL.z + Math.sin(ang) * r;
          yaw = -ang;
          roll = -0.65 - u * 0.55;
          sc = 1.18 * (1 - THREE.MathUtils.smoothstep(u, 0.84, 1.0));
        }
        mb.group.position.set(bx, by, bz);
        mb.group.rotation.set(0.08, yaw, roll);
        mb.group.scale.setScalar(Math.max(0.01, sc));
        const mFlap = Math.sin(t * 32.0 + i * 1.4) * 1.16;
        mb.wingL.rotation.z =  0.14 + mFlap;
        mb.wingR.rotation.z = -0.14 - mFlap;
      }

      // Crimson-Violet Fusion Flash (t = 3.65 -> 4.55s)
      const flashIn  = THREE.MathUtils.smoothstep(t, 3.65, 3.92);
      const flashOut = 1 - THREE.MathUtils.smoothstep(t, 3.95, 4.60);
      const flashAmt = flashIn * flashOut;
      fusionFlashGroup.visible = flashAmt > 0.01;
      if (fusionFlashGroup.visible) {
        const exp = THREE.MathUtils.clamp((t - 3.65) / 0.95, 0, 1);
        fusionCoreMesh.scale.setScalar(0.35 + flashAmt * 1.45);
        fusionHaloMesh.scale.setScalar(0.50 + exp * 2.25);
        fusionRing1.scale.setScalar(0.45 + exp * 2.95);
        fusionRing2.scale.setScalar(0.40 + exp * 2.60);
        fusionRing1.rotation.z = t * 6.5;
        fusionRing2.rotation.y = -t * 7.2;
        fusionCoreMat.opacity = flashAmt * 0.96;
        fusionHaloMat.opacity = flashAmt * 0.74;
        fusionRingMat.opacity = flashAmt * 0.88;
        fusionLight.intensity = flashAmt * 11.0;
      } else {
        fusionLight.intensity = 0;
      }

      // 7. 🧛 Voxel Crimson Vampire Lord (forms at t >= 3.85s, lunges menacingly & drains blood!)
      const vampAppear = THREE.MathUtils.smoothstep(t, 3.85, 4.18);
      vampire.group.visible = vampAppear > 0.01;
      let vampX = MERGE_FOCAL.x, vampY = MERGE_FOCAL.y, vampZ = MERGE_FOCAL.z;
      if (vampire.group.visible) {
        const vt = Math.max(0, t - 3.85);
        const lunge = Math.sin(vt * 2.5) * 0.24;
        vampX = MERGE_FOCAL.x + Math.sin(vt * 1.3) * 0.14;
        vampY = MERGE_FOCAL.y + Math.sin(vt * 3.1) * 0.12;
        vampZ = MERGE_FOCAL.z + 0.18 + lunge;
        vampire.group.position.set(vampX, vampY, vampZ);
        vampire.group.rotation.set(0.14 + Math.max(0, lunge) * 0.55, -0.42 + Math.sin(vt * 1.4) * 0.18, Math.sin(vt * 2.0) * 0.06);
        vampire.group.scale.setScalar(Math.max(0.01, vampAppear * 1.15));
        vampire.leftArm.rotation.set(-0.42 - Math.sin(vt * 4.2) * 0.26, 0.18, 0.22);
        vampire.rightArm.rotation.set(-0.42 + Math.sin(vt * 4.2) * 0.26, -0.18, -0.22);
        vampire.capeTail.rotation.x = 0.24 + Math.sin(vt * 5.6) * 0.16;
        vampire.vampLight.intensity = vampAppear * (2.4 + Math.sin(vt * 6.0) * 0.6);
      } else {
        vampire.vampLight.intensity = 0;
      }

      // 8. 24 Glowing Crimson Blood-Drain Orbs Flying BACK from Vampire -> Dark Dragon's Chest/Heart!
      const drainT = t - 3.88;
      const dragonChestX = 0.0;
      const dragonChestY = hoverY + 0.08;
      const dragonChestZ = 0.34;
      for (const bd of bloodDrops) {
        if (drainT <= 0) { bd.group.visible = false; continue; }
        const startLag = bd.phase * 1.15;
        if (drainT < startLag) { bd.group.visible = false; continue; }
        bd.group.visible = true;
        const u = ((drainT - startLag) * bd.spd) % 1.0;
        const it = 1 - u;
        const p0x = vampX - 0.08, p0y = vampY + 0.12, p0z = vampZ + 0.18;
        const p1x = (p0x + dragonChestX) * 0.5 + bd.arcX;
        const p1y = Math.max(p0y, dragonChestY) + bd.arcY;
        const p1z = (p0z + dragonChestZ) * 0.5 + bd.arcZ;
        const ox = it * it * p0x + 2 * it * u * p1x + u * u * dragonChestX;
        const oy = it * it * p0y + 2 * it * u * p1y + u * u * dragonChestY;
        const oz = it * it * p0z + 2 * it * u * p1z + u * u * dragonChestZ;
        bd.group.position.set(ox, oy, oz);
        const pop = THREE.MathUtils.smoothstep(u, 0, 0.10) * (1 - THREE.MathUtils.smoothstep(u, 0.88, 1.0));
        bd.group.scale.setScalar(Math.max(0.01, bd.sc * pop * (0.9 + Math.sin(t * 16 + bd.phase * 12) * 0.15)));
      }

      // 9. Pulsing Crimson-Emerald Heal Aura on Dark Dragon + 3D Overhead HP Bar (42% -> 100%)!
      const healActive = THREE.MathUtils.smoothstep(t, 4.15, 4.55);
      const healProg   = THREE.MathUtils.smoothstep(t, 4.20, 10.60);
      const hpPct      = 42.0 + healProg * 58.0;
      const healPulse  = 0.5 + 0.5 * Math.sin(t * 8.5);
      const isHealing  = t >= 4.20;

      healAuraGroup.visible = healActive > 0.01;
      if (healAuraGroup.visible) {
        healAuraGroup.position.set(dragonChestX, dragonChestY, dragonChestZ);
        const hStrength = healActive * (hpPct < 99.5 ? (0.72 + healPulse * 0.35) : (0.48 + healPulse * 0.22));
        healRing1.rotation.z = t * 3.4;
        healRing2.rotation.y = -t * 4.2;
        healRing1.scale.setScalar(0.88 + healPulse * 0.22);
        healRing2.scale.setScalar(0.92 + (1 - healPulse) * 0.20);
        healCoreMesh.scale.setScalar(0.75 + healPulse * 0.35);
        healRingMat1.opacity = hStrength * 0.82;
        healRingMat2.opacity = hStrength * 0.76;
        healCoreMat.opacity  = hStrength * 0.42;
        healLight.intensity  = hStrength * 4.5;
        for (const hm of healMotes) {
          const mu = (t * 0.72 + hm.seed) % 1.0;
          const ma = hm.ang + mu * 4.2;
          hm.mesh.position.set(Math.cos(ma) * hm.r * (1 - mu * 0.35), -0.45 + mu * 1.45, Math.sin(ma) * hm.r * (1 - mu * 0.35));
          hm.mesh.rotation.set(t * 3.5, t * 2.8, 0);
          const mFade = THREE.MathUtils.smoothstep(mu, 0, 0.15) * (1 - THREE.MathUtils.smoothstep(mu, 0.75, 1.0));
          hm.mesh.scale.setScalar(Math.max(0.01, mFade * healActive * 1.15));
        }
      } else {
        healLight.intensity = 0;
      }

      // 3D Floating Overhead HP Bar hovering cleanly above the Dark Dragon during summon
      hpBarSprite.visible = circleOpen > 0.05;
      if (hpBarSprite.visible) {
        hpBarSprite.position.set(0, hoverY + 1.62, 0.18);
        hpBarMat.opacity = circleOpen * 0.98;
        paintHpBar(hpPct, isHealing, healPulse);
      }
    }

    // Living Breathing & 🕳️ Black Hole Singularity Gravity Suction Update
    const bWave = 0.5 + 0.5 * Math.sin(t * (airborne ? 4.0 : 1.9));
    chest.scale.x += bWave * 0.032;
    chest.scale.y += bWave * 0.038;
    if (jawPivot.rotation.x > 0.16 && !xrayEnabled) tonguePivot.visible = true;

    if (fireIntensity > 0.05 && !xrayEnabled) {
      fireGroup.visible = true;
      fireGroup.position.set(0, -0.148 - jawPivot.rotation.x * 0.022, 0.24);
      fireGroup.rotation.x = jawPivot.rotation.x * 0.38;
      const flicker = 0.90 + Math.sin(t * 36) * 0.10 + Math.cos(t * 23) * 0.07;
      fireLight.intensity = fireIntensity * 7.5 * flicker;

      // Stage 1: Gravitational Siphon Tether Beam from jaws to Black Hole core
      flameCore.scale.set(0.95 * flicker * fireIntensity, 0.95 * flicker * fireIntensity, fireIntensity);
      flameMid.scale.set(1.10 * flicker * fireIntensity, 1.10 * flicker * fireIntensity, fireIntensity);
      flameCore.rotation.z = t * 4.5;
      flameMid.rotation.z  = -t * 3.2;

      // Stage 2: Spinning Black Hole Core, Photon Rings & Relativistic Purple-Crimson Accretion Disks
      const bhScale = THREE.MathUtils.clamp(fireIntensity * (1.02 + Math.sin(t * 14) * 0.04), 0.05, 1.15);
      blackHoleGroup.scale.setScalar(bhScale);
      photonRingMain.rotation.z = t * 5.2;
      lensingRing.rotation.y = t * 3.8;
      accretionDisk1.rotation.z = -t * 6.4;
      accretionDisk2.rotation.z =  t * 4.9;

      // Stage 3: 96 Surrounding Objects Violently Spiraling Inward & Being Sucked Into the Event Horizon!
      for (const it of bhSuckItems) {
        const u = (t * it.spd + it.seed) % 1.0; // 0 = outer rim (r ~ 4m), 1 = swallowed into event horizon (r = 0)
        // Accelerating gravitational pull: slow at outer rim, violently fast near the event horizon!
        const r = it.maxR * Math.pow(1 - u, 1.65);
        const ang = it.baseAng + (u * 3.6 + u * u * 7.8) * it.spinDir;
        const y = it.elev * 2.1 * Math.pow(1 - u, 1.35);
        const px = Math.cos(ang) * r;
        const pz = Math.sin(ang) * r;
        it.mesh.position.set(px, y, pz);

        // Fade in smoothly at outer spawn rim, then violently shrink & vanish as it crosses the event horizon!
        const spawnIn = THREE.MathUtils.smoothstep(u, 0.0, 0.08);
        const swallow = 1.0 - THREE.MathUtils.smoothstep(u, 0.78, 0.99);
        const sc = Math.max(0.001, spawnIn * swallow);

        if (it.kind === 'streak') {
          // Point energy streak directly along its inward trajectory toward the black hole core in local space!
          _dir.set(-px, -y, -pz);
          if (_dir.lengthSq() > 1e-6) {
            _dir.normalize();
            _mid.set(0, 0, 1);
            it.mesh.quaternion.setFromUnitVectors(_mid, _dir);
          }
          // Spaghettification stretch as it gets sucked into the core!
          const stretch = 1.0 + u * 1.9;
          it.mesh.scale.set(sc * 0.9, sc * 0.9, sc * stretch);
        } else {
          it.mesh.rotation.set(t * it.spinX + it.baseAng, t * it.spinY, u * 5.0 * it.spinDir);
          it.mesh.scale.set(it.sx * sc, it.sy * sc, it.sz * sc);
        }
      }
    } else {
      fireLight.intensity = 0;
    }

    // Living Blinking + Dynamic Attention Reptilian Pupil + Eye Saccades!
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 2.6 + ((Math.sin(t * 23.1) * 0.5 + 0.5) * 2.8);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.20) ? Math.sin((bt / 0.20) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'breath' || mode === 'roar' || mode === 'fly') ? 0.32 : ((mode === 'perch' || mode === 'groom') ? 0.85 : 0.60);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.95) * 0.16 + Math.sin(t * 2.1) * 0.07);
    const gYaw = Math.sin(t * 0.72) * 0.18;
    const gPitch = Math.sin(t * 0.52 + 1.0) * 0.09;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    // Expressive scaly eyebrow furrow (fierce predatory scowl during breath/roar/summon!)
    const angryBrow = (mode === 'breath' || mode === 'roar' || mode === 'summon') ? 0.24 : (mode === 'sleep' ? -0.06 : 0.10);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(angryBrow, 0, -bp.side * angryBrow * 0.65);
    }

    // Post-Pose Ground Lock (ZERO Floating & ZERO Sinking for grounded modes!)
    root.updateMatrixWorld(true);
    const getLegMinY = (l) => {
      l.pawPad.getWorldPosition(_pA);
      let m = _pA.y - PAW_PAD_H;
      l.toeTip.getWorldPosition(_pA);
      if (_pA.y - 0.032 < m) m = _pA.y - 0.032;
      return m;
    };
    if (!airborne) {
      if (usedIK || mode === 'sleep') {
        const minF = Math.min(getLegMinY(legFL), getLegMinY(legFR));
        const minH = Math.min(getLegMinY(legHL), getLegMinY(legHR));
        const pFix = THREE.MathUtils.clamp((minF - minH) / 1.0, -0.14, 0.14);
        bodyPivot.rotation.x += pFix;
        root.updateMatrixWorld(true);
        bodyPivot.position.y -= Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
      } else if (mode === 'roar' || mode === 'perch' || mode === 'summon') {
        bodyPivot.position.y -= Math.min(getLegMinY(legHL), getLegMinY(legHR));
      }
    }

      // Smooth Base-Distributed Tail Floor Guard (ZERO tail floor penetration, ZERO 90° kinks across all 8 segments!)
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
      wingL, wingR, legFL, legFR, legHL, legHR, tailSegs, hornPivots,
    },
    setSkeletonXRay,
    setShellOpacity,
    animate,
    syncSkeletonOverlay,
  };
}

  MT.Models = MT.Models || {};
  MT.Models.DRAGON_REGISTRY = MT.Models.DRAGON_REGISTRY || {};
  MT.Models.DRAGON_REGISTRY['dark_dragon'] = {
    id: 'dark_dragon',
    label: '暗黑龍',
    createMesh: function () {
      var d = createDarkDragon();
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
