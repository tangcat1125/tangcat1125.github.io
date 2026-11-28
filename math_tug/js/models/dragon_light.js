/* 由 flydragon light_dragon\dragon.js 唯讀轉換為經典腳本（選龍時延後載入，不改原檔）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
// === Fine Micro-Voxel Celestial Light Dragon (Pearl-Ivory & Sacred-Gold Divine Wyrm + Golden Halo + Sacred Light-Arrow Barrage + Heavenly Angel Legion!) ===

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

// Celestial Pearl-Ivory & Sacred-Gold Light Dragon Palette (God-Tier, Gentle, Radiant Divine Wyrm!)
const C_SCALE_DK  = 0xe2e8f0; // Soft pearl-silver shadow scale
const C_SCALE     = 0xf8fafc; // Pure celestial pearl-white scale
const C_SCALE_LT  = 0xfffbeb; // Warm luminous ivory-cream highlight
const C_BELLY     = 0xfde68a; // Radiant sacred-gold belly plate
const C_BELLY_SH  = 0xfbbf24; // Rich gilded sacred-gold belly segment
const C_HORN      = 0xfde68a; // Gleaming golden-white sweeping horn
const C_HORN_TIP  = 0xfffef5; // Luminous pearl-white horn tip
const C_GOLD_SP   = 0xfbbf24; // Ornate sacred-gold crest & dorsal spines
const C_CLAW      = 0xfef3c7; // Polished ivory-gold talons
const C_WING_BONE = 0xfff7ed; // Radiant pearl-ivory wing spars

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.45) {
    // Segmented sacred-gold belly plates!
    return (Math.floor(z * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.80 && Math.abs(dx) < 0.22) return C_GOLD_SP; // sacred-gold dorsal ridge
  const scalePattern = ((Math.floor(x * 0.7) + Math.floor(z * 0.7)) % 3 === 0);
  if (dy > 0.40) return scalePattern ? C_SCALE_DK : C_SCALE;
  return scalePattern ? C_SCALE : C_SCALE_LT;
}

function dragonLimbColor(x, y, z, t) {
  const band = Math.sin(y * 0.8 + z * 0.4);
  if (band > 0.62) return C_SCALE_DK;
  return t > 0.5 ? C_SCALE : C_SCALE_LT;
}

function createLightDragon() {
  const root = new THREE.Group();
  root.name = 'LightDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.18,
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
  registerJoint(headPivot, '光龍頭骨', 0.042);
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

  // === 4. Living 512x512 Gentle Compassionate Divine Golden-Amber Eye (Warm Sky-Gold Iris + Soft Rounder Pupil + Starlight Catchlight + Canvas Blink!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#3b2008';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 234);
    irisGrad.addColorStop(0.00, '#fffef5');
    irisGrad.addColorStop(0.32, '#fef08a');
    irisGrad.addColorStop(0.68, '#f59e0b');
    irisGrad.addColorStop(0.90, '#b45309');
    irisGrad.addColorStop(1.00, '#451a03');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 88; i++) {
      const a = (i / 88) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 253, 235, 0.48)' : 'rgba(146, 64, 14, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 220, Math.sin(a) * 220);
      ctx.stroke();
    }
    ctx.restore();
    // Soft warm top shade (gentle depth, never harsh)
    const topSh = ctx.createLinearGradient(0, 24, 0, 190);
    topSh.addColorStop(0, 'rgba(92, 45, 8, 0.34)');
    topSh.addColorStop(1, 'rgba(92, 45, 8, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }
  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const dragonEyeTex = new THREE.CanvasTexture(liveEyeCv);
  dragonEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastLid = -1, lastPupil = -1;

  function paintDragonEye(lidClose, pupilDilate = 0.65) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const pd = THREE.MathUtils.clamp(pupilDilate, 0.35, 1.05);
    if (Math.abs(c - lastLid) < 0.008 && Math.abs(pd - lastPupil) < 0.015) return;
    lastLid = c; lastPupil = pd;
    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Gentle, compassionate rounder divine pupil (NOT a harsh angry slit!)
    const pRx = 62 + pd * 34;
    const pRy = 76 + pd * 30;
    const pupGrad = liveEyeCtx.createRadialGradient(cx, cy - 10, 12, cx, cy, Math.max(pRx, pRy));
    pupGrad.addColorStop(0.0, '#1c0f06');
    pupGrad.addColorStop(0.75, '#311808');
    pupGrad.addColorStop(1.0, '#5c2c0c');
    liveEyeCtx.fillStyle = pupGrad;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Warm Golden-White Lower Crescent Glow inside the gentle eye!
    const sy = cy + pRy * 0.58;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 4, cx, sy, pRx * 1.18);
    sGlow.addColorStop(0, 'rgba(255, 254, 240, 0.92)');
    sGlow.addColorStop(0.45, 'rgba(253, 224, 71, 0.55)');
    sGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy + 16, pRx * 1.10, pRy * 0.92, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Radiant twin celestial catchlights (gives a deeply gentle, soulful gaze!)
    liveEyeCtx.fillStyle = 'rgba(255,255,255,0.96)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 50, cy - 58, 30, 22, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = 'rgba(255,251,235,0.88)';
    liveEyeCtx.beginPath(); liveEyeCtx.arc(cx + 38, cy + 44, 13, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 340;
      const lowerY = 512 - c * 176;
      const arch = 44 * (1 - c * 0.55);
      liveEyeCtx.fillStyle = '#f1f5f9';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#e2e8f0';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 24 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#b45309';
      liveEyeCtx.lineWidth = 10; liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + arch * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 496, upperY + arch * 0.32);
      liveEyeCtx.stroke();
    }
    dragonEyeTex.needsUpdate = true;
  }
  paintDragonEye(0, 0.68);

  const dragonEyeMat = new THREE.MeshStandardMaterial({
    map: dragonEyeTex, emissive: 0xf59e0b, emissiveMap: dragonEyeTex, emissiveIntensity: 0.32,
    roughness: 0.06, metalness: 0.06,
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

      // Soft Gentle Arched Celestial Eyebrow (溫柔優雅的微拱白金眉骨 — ZERO angry scowl!)
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 5.7 * S, 3.8 * S, 6.2 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      bvb.fillCapsule(s * 0.1 * FINE_K,  0.1 * FINE_K,  3.2 * FINE_K, s * 0.7 * FINE_K, 0.8 * FINE_K,  0.2 * FINE_K, 0.78 * FINE_K, 0.88 * FINE_K, C_SCALE_LT);
      bvb.fillCapsule(s * 0.7 * FINE_K,  0.8 * FINE_K,  0.2 * FINE_K, s * 1.1 * FINE_K, 0.9 * FINE_K, -3.0 * FINE_K, 0.82 * FINE_K, 0.90 * FINE_K, C_HORN);
      bvb.fillCapsule(s * 1.1 * FINE_K,  0.9 * FINE_K, -3.0 * FINE_K, s * 1.5 * FINE_K, 1.5 * FINE_K, -5.8 * FINE_K, 0.65 * FINE_K, 0.78 * FINE_K, C_HORN_TIP);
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

    // Warm Rose-Coral Mouth Cavity + Gleaming Pearl-White Fangs
    const mouthRedMat = new THREE.MeshStandardMaterial({ color: 0xb54457, roughness: 0.44 });
    const toothMat    = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.18 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mouthRedMat);
    upperPalate.scale.set(0.86, 0.34, 1.52);
    upperPalate.position.set(0, -0.076, 0.25);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.345, 0.040, 0.052], [0.285, 0.028, 0.058], [0.225, 0.022, 0.060]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.0095, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.098, fz);
        addShell(headPivot, fang);
      }
    }

    // Majestic Tapered Celestial Dragon Lower Jaw (Pearl-Ivory & Sacred-Gold Chin Crest)
    const jvb = new VoxelBuilder();
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.0 * FINE_K, 7.5 * FINE_K, 4.0 * FINE_K, 3.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0xb54457 : (y / FINE_K < -2.0 ? C_BELLY_SH : C_SCALE_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 2.5 * FINE_K, 2.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0xb54457 : (y / FINE_K < -1.8 ? C_BELLY : C_SCALE)));
    jvb.fillCapsule(0, -2.0 * FINE_K, 11.2 * FINE_K, 0, -4.4 * FINE_K, 8.2 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_HORN);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.2 * FINE_K, -1.8 * FINE_K, 8.2 * FINE_K, s * 3.8 * FINE_K, -4.2 * FINE_K, 4.5 * FINE_K, 1.0 * FINE_K, 1.2 * FINE_K, C_HORN);
      jvb.fillCapsule(s * 3.4 * FINE_K, -1.6 * FINE_K, 3.8 * FINE_K, s * 5.2 * FINE_K, -3.4 * FINE_K, -0.5 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_GOLD_SP);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), mouthRedMat);
    lowerBed.scale.set(0.82, 0.26, 1.55);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.245, 0.032, 0.042], [0.185, 0.024, 0.048], [0.130, 0.018, 0.050]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.0085, len, 8), toothMat);
        lf.position.set(s * fx, 0.022, fz);
        addShell(jawPivot, lf);
      }
    }
  }

  // === 5B. ✨ Floating Rotating Sacred Golden Halo (Hovering Behind/Above the Light Dragon's Head!) ===
  const haloPivot = new THREE.Group();
  haloPivot.position.set(0, 0.25, -0.22);
  haloPivot.rotation.x = -0.32;
  headPivot.add(haloPivot);

  const haloGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb, emissive: 0xfbbf24, emissiveIntensity: 1.45,
    roughness: 0.12, metalness: 0.72,
  });
  const haloOuterRing = new THREE.Group();
  haloPivot.add(haloOuterRing);
  const haloMainTorus = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.014, 14, 48), haloGoldMat);
  haloOuterRing.add(haloMainTorus);
  const haloInnerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.007, 10, 40), haloGoldMat);
  haloOuterRing.add(haloInnerTorus);

  // 8 Radiant Celestial Diamond-Sunburst Rays around the Sacred Halo
  const haloRayGeo = new THREE.OctahedronGeometry(0.026, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const ray = new THREE.Mesh(haloRayGeo, haloGoldMat);
    ray.position.set(Math.cos(a) * (isMajor ? 0.345 : 0.315), Math.sin(a) * (isMajor ? 0.345 : 0.315), 0);
    ray.rotation.z = a - Math.PI * 0.5;
    ray.scale.set(isMajor ? 0.55 : 0.38, isMajor ? 2.1 : 1.35, 0.32);
    haloOuterRing.add(ray);
  }

  // Soft Additive Celestial Glow Disc inside the Halo
  const haloGlowTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    const rg = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    rg.addColorStop(0.00, 'rgba(255, 254, 240, 0.65)');
    rg.addColorStop(0.42, 'rgba(253, 224, 71, 0.35)');
    rg.addColorStop(0.76, 'rgba(251, 191, 36, 0.16)');
    rg.addColorStop(1.00, 'rgba(251, 191, 36, 0.00)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const haloGlowMat = new THREE.MeshBasicMaterial({
    map: haloGlowTex, transparent: true, opacity: 0.72,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const haloGlowDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), haloGlowMat);
  haloPivot.add(haloGlowDisc);

  const haloLight = new THREE.PointLight(0xfde68a, 1.35, 4.2);
  haloLight.position.set(0, 0, 0.08);
  haloPivot.add(haloLight);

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

  // 🏹 Live 3D Sacred Light-Arrow Barrage (Celestial Magic Bow/Focus Ring + 42 Gleaming Golden-White 3D Light Arrows + Stardust!)
  const fireGroup = new THREE.Group();
  // Positioned cleanly in front of the open throat & angled between upper and lower jaws
  fireGroup.position.set(0, -0.145, 0.25);
  fireGroup.rotation.x = 0.22;
  headPivot.add(fireGroup);

  const fireLight = new THREE.PointLight(0xfde68a, 0, 11.0);
  fireLight.position.set(0, 0.05, 1.05);
  fireGroup.add(fireLight);

  // Celestial Magic Bow / Focus Ring Texture (blooming in front of the Light Dragon's open mouth!)
  function makeFocusRingTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    const cx = 128, cy = 128;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 124);
    if (isInner) {
      rg.addColorStop(0.00, 'rgba(255, 255, 250, 0.96)');
      rg.addColorStop(0.26, 'rgba(254, 240, 138, 0.72)');
      rg.addColorStop(0.65, 'rgba(251, 191, 36, 0.22)');
      rg.addColorStop(1.00, 'rgba(251, 191, 36, 0.00)');
    } else {
      rg.addColorStop(0.00, 'rgba(255, 253, 240, 0.12)');
      rg.addColorStop(0.68, 'rgba(253, 224, 71, 0.34)');
      rg.addColorStop(0.90, 'rgba(255, 251, 235, 0.65)');
      rg.addColorStop(1.00, 'rgba(251, 191, 36, 0.00)');
    }
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = isInner ? '#fffef5' : '#fde68a';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    if (!isInner) {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 112, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 92, 0, Math.PI * 2); ctx.stroke();
      // 8-pointed celestial star & bow-sigil ticks
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
        ctx.lineTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
        ctx.stroke();
      }
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 108 : 56;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        ctx.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeStardustTexture() {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const rg = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    rg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    rg.addColorStop(0.32, 'rgba(254, 240, 138, 0.85)');
    rg.addColorStop(0.70, 'rgba(251, 191, 36, 0.25)');
    rg.addColorStop(1.0, 'rgba(251, 191, 36, 0.0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const focusOuterTex = makeFocusRingTexture(false);
  const focusInnerTex = makeFocusRingTexture(true);
  const stardustTex   = makeStardustTexture();

  // Stage 1: Radiant Celestial Magic Bow / Focus Ring right in front of the mouth
  const focusRingGroup = new THREE.Group();
  focusRingGroup.position.set(0, 0, 0.34);
  fireGroup.add(focusRingGroup);

  const focusOuterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: focusOuterTex, transparent: true, opacity: 0.92,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
  );
  const focusInnerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.58),
    new THREE.MeshBasicMaterial({
      map: focusInnerTex, transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
  );
  focusInnerMesh.position.z = 0.03;

  // Twin Luminous Sacred Bow Arcs flanking the Focus Ring!
  const bowArcMat = new THREE.MeshBasicMaterial({
    color: 0xfffbeb, transparent: true, opacity: 0.88,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const bowArcGeo = new THREE.TorusGeometry(0.42, 0.014, 10, 28, Math.PI * 0.72);
  const bowArcL = new THREE.Mesh(bowArcGeo, bowArcMat);
  bowArcL.rotation.z = Math.PI * 0.64;
  const bowArcR = new THREE.Mesh(bowArcGeo, bowArcMat);
  bowArcR.rotation.z = -Math.PI * 0.36;
  focusRingGroup.add(focusOuterMesh, focusInnerMesh, bowArcL, bowArcR);

  // Subtle Soft Golden Light-Stream Aura Cone guiding the arrow volley
  const streamAuraGeo = new THREE.CylinderGeometry(0.42, 0.06, 4.4, 16, 1, true);
  streamAuraGeo.rotateX(Math.PI * 0.5);
  streamAuraGeo.translate(0, 0, 2.5);
  const streamAuraMesh = new THREE.Mesh(
    streamAuraGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfde68a, transparent: true, opacity: 0.14,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
  );
  fireGroup.add(streamAuraMesh);

  // Stage 2: 42 Gleaming 3D Golden-White Light Arrows (Shaft + Diamond Arrowhead + Feathered Fletching + Trailing Light Streak!)
  const arrowShaftGeo = new THREE.CylinderGeometry(0.011, 0.009, 0.72, 6);
  arrowShaftGeo.rotateX(Math.PI * 0.5);

  const arrowHeadGeo = new THREE.OctahedronGeometry(0.034, 0);
  arrowHeadGeo.scale(0.82, 0.82, 2.55);

  const arrowFletchGeo = new THREE.PlaneGeometry(0.095, 0.22);
  arrowFletchGeo.rotateX(Math.PI * 0.5);

  const arrowTrailGeo = new THREE.ConeGeometry(0.024, 0.68, 6, 1, true);
  arrowTrailGeo.rotateX(-Math.PI * 0.5);

  const arrowCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfffef5, transparent: true, opacity: 0.98,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const arrowGoldMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24, transparent: true, opacity: 0.90,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const arrowTrailMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a, transparent: true, opacity: 0.45,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });

  const lightArrows = Array.from({ length: 42 }, (_, i) => {
    const ag = new THREE.Group();
    const shaft = new THREE.Mesh(arrowShaftGeo, arrowCoreMat);
    const head  = new THREE.Mesh(arrowHeadGeo, arrowCoreMat);
    head.position.z = 0.40;
    const f1 = new THREE.Mesh(arrowFletchGeo, arrowGoldMat);
    f1.position.z = -0.28;
    const f2 = new THREE.Mesh(arrowFletchGeo, arrowGoldMat);
    f2.position.z = -0.28;
    f2.rotation.z = Math.PI * 0.5;
    const trail = new THREE.Mesh(arrowTrailGeo, arrowTrailMat);
    trail.position.z = -0.66;
    ag.add(shaft, head, f1, f2, trail);
    fireGroup.add(ag);
    return {
      group: ag,
      seed: i / 42,
      ang: i * 2.39996,
      ringRad: 0.04 + ((i * 19) % 10) * 0.036,
      spreadMul: 0.22 + ((i * 29) % 11) * 0.075,
      spd: 2.35 + (i % 6) * 0.24,
      rollSpd: (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 4) * 0.9),
      lenScale: 0.85 + (i % 5) * 0.12,
    };
  });

  // Stage 3: 36 Shimmering Golden Stardust Motes streaming around the Light-Arrow Volley
  const lightSparks = Array.from({ length: 36 }, (_, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: stardustTex, color: i % 2 === 0 ? 0xfffbeb : 0xfde68a,
      transparent: true, opacity: 0.90, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    fireGroup.add(sp);
    return {
      sprite: sp,
      seed: i / 36,
      ang: i * 2.39996 + 0.7,
      radMul: 0.35 + (i % 7) * 0.13,
      spd: 1.85 + (i % 5) * 0.22,
    };
  });

  fireGroup.visible = false;

  // === 6. 2 MAJESTIC PEARL-WHITE & SACRED-GOLD CELESTIAL DRAGON WINGS ===
  function makeWingMembraneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    // Luminous Backlit Pearl-White & Sacred-Gold Celestial Feather-Vein Membrane!
    const g = ctx.createRadialGradient(240, 200, 26, 256, 256, 368);
    g.addColorStop(0.00, '#fffef8');
    g.addColorStop(0.36, '#fef3c7');
    g.addColorStop(0.70, '#fde047');
    g.addColorStop(0.90, '#f59e0b');
    g.addColorStop(1.00, '#d97706');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Radiant golden feather-plume light veins fanning outward
    ctx.strokeStyle = 'rgba(255, 254, 245, 0.65)';
    for (let i = 0; i < 32; i++) {
      ctx.lineWidth = 1.6 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, (i / 32) * 512);
      ctx.quadraticCurveTo(256, (i / 32) * 512 + Math.sin(i * 1.3) * 28, 512, (i / 32) * 512 + Math.cos(i) * 18);
      ctx.stroke();
    }
    // Delicate gilded sacred filigree ribs
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.24)';
    for (let i = 0; i < 20; i++) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((i / 20) * 512, 0);
      ctx.quadraticCurveTo((i / 20) * 512 + Math.sin(i) * 24, 256, (i / 20) * 512, 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const wingMembraneMat = new THREE.MeshStandardMaterial({
    map: makeWingMembraneTexture(),
    emissive: 0xf59e0b,
    emissiveIntensity: 0.52,
    roughness: 0.26,
    metalness: 0.14,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.90,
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

  // === 8B. 👼 HEAVENLY CELESTIAL SUMMONING CIRCLE (DESCENDING FROM SKY) + GOLDEN PILLAR OF HEAVEN + 3-TIER TACTICAL ANGEL LEGION ===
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
      bg.addColorStop(0.00, 'rgba(255, 255, 248, 0.90)');
      bg.addColorStop(0.32, 'rgba(254, 240, 138, 0.56)');
      bg.addColorStop(0.72, 'rgba(251, 191, 36, 0.22)');
      bg.addColorStop(1.00, 'rgba(217, 119, 6, 0.00)');
    } else {
      bg.addColorStop(0.00, 'rgba(254, 243, 199, 0.14)');
      bg.addColorStop(0.68, 'rgba(251, 191, 36, 0.28)');
      bg.addColorStop(0.92, 'rgba(255, 251, 235, 0.56)');
      bg.addColorStop(1.00, 'rgba(217, 119, 6, 0.00)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#fffef5' : '#fde68a';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 16;

    if (!isInner) {
      for (const [r, lw] of [[236, 6], [220, 3], [174, 4]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 8-pointed radiant celestial sunburst star
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
        ctx.stroke();
      }
      ctx.fillStyle = '#fffef5';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyphs = ['✦','✧','☀','✧','✦','✧','☀','✧','✦','✧','☀','✧','✦','✧','☀','✧'];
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
      ctx.beginPath(); ctx.arc(cx, cy, 138, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
      // Intersecting sacred squares (8-point celestial seal)
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const a = rot + (i * Math.PI) / 2;
          const x = cx + Math.cos(a) * 138, y = cy + Math.sin(a) * 138;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHealCrossTexture() {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const rg = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    rg.addColorStop(0.00, 'rgba(255, 255, 240, 0.95)');
    rg.addColorStop(0.35, 'rgba(110, 231, 183, 0.72)');
    rg.addColorStop(0.70, 'rgba(253, 224, 71, 0.25)');
    rg.addColorStop(1.00, 'rgba(52, 211, 153, 0.00)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#fffef5';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 8;
    ctx.fillRect(28, 12, 8, 40);
    ctx.fillRect(12, 28, 40, 8);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const healCrossTex = makeHealCrossTexture();

  // Overhead Sky Celestial Summoning Circle (descends from y = 6.8 to y = 3.5, horizontal!)
  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 6.8, 0.25);
  circlePivot.rotation.x = -Math.PI * 0.5;
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(false), transparent: true, opacity: 0.96,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(true), transparent: true, opacity: 0.94,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 7.8), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), innerCircleMat);
  innerCircleMesh.position.z = -0.04;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0xfde68a, 0, 18.0);
  summonLight.position.set(0, 5.5, 0.25);
  summonGroup.add(summonLight);

  // Descending Golden Pillar of Heaven / Sunbeam Cone shining DOWN from the sky circle onto the Light Dragon & Angel Army!
  const pillarTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const ctx = cv.getContext('2d');
    // Top (y = 0 -> cylinder top right under sky circle) is brightest, shining down to soft sunlit ground pool (y = 256)!
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.00, 'rgba(255, 254, 242, 0.92)');
    g.addColorStop(0.24, 'rgba(254, 240, 138, 0.60)');
    g.addColorStop(0.68, 'rgba(251, 191, 36, 0.28)');
    g.addColorStop(0.94, 'rgba(253, 224, 71, 0.14)');
    g.addColorStop(1.00, 'rgba(253, 224, 71, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 128;
      const sg = ctx.createLinearGradient(x, 0, x, 256);
      sg.addColorStop(0.00, 'rgba(255, 255, 255, 0.55)');
      sg.addColorStop(0.55, 'rgba(254, 240, 138, 0.20)');
      sg.addColorStop(1.00, 'rgba(254, 240, 138, 0.00)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, 0, 2 + (i % 3), 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  const pillarGroup = new THREE.Group();
  pillarGroup.position.set(0, 0.02, 0.25);
  summonGroup.add(pillarGroup);

  const pillarOuterMat = new THREE.MeshBasicMaterial({
    map: pillarTex, color: 0xfde68a, transparent: true, opacity: 0.0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const pillarCoreMat = new THREE.MeshBasicMaterial({
    map: pillarTex, color: 0xfffef5, transparent: true, opacity: 0.0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  // Unit-height sunbeam cones (bottom at y = 0, top at y = 1) scaled dynamically to circleY so beam connects sky circle -> ground!
  const pillarOuterGeo = new THREE.CylinderGeometry(2.25, 3.45, 1.0, 32, 1, true);
  pillarOuterGeo.translate(0, 0.5, 0);
  const pillarOuterMesh = new THREE.Mesh(pillarOuterGeo, pillarOuterMat);

  const pillarCoreGeo = new THREE.CylinderGeometry(1.05, 1.65, 1.0, 24, 1, true);
  pillarCoreGeo.translate(0, 0.5, 0);
  const pillarCoreMesh = new THREE.Mesh(pillarCoreGeo, pillarCoreMat);

  // Soft golden sunlit projection pool on the ground where the descending sunbeam lands
  const groundPoolMat = new THREE.MeshBasicMaterial({
    map: haloGlowTex, color: 0xfde68a, transparent: true, opacity: 0.0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const groundPoolMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), groundPoolMat);
  groundPoolMesh.rotation.x = -Math.PI * 0.5;
  groundPoolMesh.position.y = 0.02;
  pillarGroup.add(pillarOuterMesh, pillarCoreMesh, groundPoolMesh);

  // 4 Descending Golden Light Rings cascading down the Pillar of Heaven sunbeam cone
  const heavenRings = Array.from({ length: 4 }, (_, i) => {
    const rMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xfffbeb : 0xfbbf24, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const rm = new THREE.Mesh(new THREE.TorusGeometry(1.85 + i * 0.22, 0.024, 10, 48), rMat);
    rm.rotation.x = Math.PI * 0.5;
    pillarGroup.add(rm);
    return { mesh: rm, mat: rMat, seed: i / 4 };
  });

  // === Build Shared-Geometry 3-Tier Heavenly Angel Legion (60fps Shared BufferGeometries!) ===
  const angelGeos = (() => {
    const S_ANG = 0.020;
    // Graceful celestial humanoid torso + armored robe
    const bodyVb = new VoxelBuilder();
    bodyVb.fillCapsule(0, 12, 0, 0, 22, 0, 4.0, 3.2, (x, y) => (y > 19 || Math.abs(x) < 1.3 ? 0xfbbf24 : 0xf8fafc)); // chestplate & gold trim
    bodyVb.fillCapsule(0, 2, 0, 0, 12, 0, 4.6, 3.8, (x, y) => (y < 4.5 ? 0xfde68a : 0xfffbeb)); // flowing white-gold tunic
    bodyVb.fillEllipsoid(0, 27, 0, 3.2, 3.4, 3.2, (x, y) => (y > 28.5 ? 0xfde68a : 0xfff7ed)); // noble head & golden circlet
    for (const s of [-1, 1]) {
      bodyVb.fillEllipsoid(s * 5.0, 21.5, 0, 2.2, 1.8, 2.2, 0xfbbf24); // sacred golden pauldrons
    }

    // Feathered Angel Wing (Left & Right)
    const makeAngelWing = (s) => {
      const wv = new VoxelBuilder();
      wv.fillCapsule(0, 0, 0, s * 10, 7, -3, 1.6, 1.8, 0xf8fafc);
      wv.fillCapsule(s * 10, 7, -3, s * 19, 12, -5, 1.2, 2.0, 0xfffbeb);
      wv.fillCapsule(s * 5, 2, -2, s * 15, 2, -6, 1.0, 2.2, 0xfef3c7);
      wv.fillCapsule(s * 3, -2, -2, s * 11, -5, -5, 0.9, 1.8, 0xfde68a);
      return wv.buildMesh(voxelMat, S_ANG).geometry;
    };

    // Huge Sacred Golden Tower Shield (for 5 Large Shield Archangels!)
    const shieldVb = new VoxelBuilder();
    for (let x = -7; x <= 7; x++) {
      for (let y = -13; y <= 13; y++) {
        const taper = y < -4 ? (1 - (-4 - y) / 14) : 1.0;
        if (Math.abs(x) > 7 * taper) continue;
        const isBorder = Math.abs(x) >= 6 * taper - 0.5 || y >= 12 || y <= -12;
        const isCross  = Math.abs(x) <= 1 || (y >= 1 && y <= 3);
        const col = isBorder ? 0xfbbf24 : (isCross ? 0xfffef5 : 0xfde68a);
        shieldVb.set(x, y, 0, col);
        shieldVb.set(x, y, 1, isBorder || isCross ? 0xfffbeb : 0xf59e0b);
      }
    }

    // Curved Golden Protective Ward Barrier for Shield Archangels
    const shieldWardGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.72, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
    const shieldBaseRingGeo = new THREE.TorusGeometry(0.28, 0.014, 8, 28);
    shieldBaseRingGeo.rotateX(Math.PI * 0.5);

    // Long Glowing Golden Sacred Lance / Spear (for 8 Medium Spear Angels!)
    const spearShaftGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.15, 8);
    spearShaftGeo.rotateX(Math.PI * 0.5);
    const spearTipGeo = new THREE.OctahedronGeometry(0.044, 0);
    spearTipGeo.scale(0.85, 0.85, 2.9);
    const spearGuardGeo = new THREE.BoxGeometry(0.14, 0.028, 0.032);
    const spearGlowGeo = new THREE.ConeGeometry(0.062, 0.56, 8, 1, true);
    spearGlowGeo.rotateX(Math.PI * 0.5);

    // Angel Halo, Healing Orb, Expanding Emerald-Gold Healing Ring & Translucent Healing Light Beam
    const haloGeo = new THREE.TorusGeometry(0.105, 0.012, 8, 28);
    haloGeo.rotateX(Math.PI * 0.5);
    const healOrbGeo = new THREE.SphereGeometry(0.068, 14, 10);
    const healRingGeo = new THREE.TorusGeometry(0.32, 0.018, 8, 32);
    healRingGeo.rotateX(Math.PI * 0.5);
    const healBeamGeo = new THREE.CylinderGeometry(0.016, 0.042, 1.0, 8, 1, true);

    return {
      body: bodyVb.buildMesh(voxelMat, S_ANG).geometry,
      wingL: makeAngelWing(1),
      wingR: makeAngelWing(-1),
      shield: shieldVb.buildMesh(voxelMat, S_ANG).geometry,
      shieldWard: shieldWardGeo,
      shieldBaseRing: shieldBaseRingGeo,
      spearShaft: spearShaftGeo,
      spearTip: spearTipGeo,
      spearGuard: spearGuardGeo,
      spearGlow: spearGlowGeo,
      halo: haloGeo,
      healOrb: healOrbGeo,
      healRing: healRingGeo,
      healBeam: healBeamGeo,
    };
  })();

  const angelBodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.28, metalness: 0.26,
    emissive: 0xfef3c7, emissiveIntensity: 0.16,
  });
  const angelHaloMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const angelGoldWeaponMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.72,
  });
  const angelSpearTipMat = new THREE.MeshBasicMaterial({
    color: 0xfffef5, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending,
  });
  const angelShieldAuraMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a, transparent: true, opacity: 0.28,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const angelHealOrbMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending,
  });

  function buildAngelUnit(role) {
    const g = new THREE.Group();
    const bodyMesh = new THREE.Mesh(angelGeos.body, angelBodyMat);
    bodyMesh.castShadow = true;
    g.add(bodyMesh);

    const halo = new THREE.Mesh(angelGeos.halo, angelHaloMat);
    halo.position.set(0, 0.68, -0.01);
    g.add(halo);

    const wingL = new THREE.Group();
    wingL.position.set(0.08, 0.42, -0.08);
    wingL.add(new THREE.Mesh(angelGeos.wingL, angelBodyMat));
    g.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(-0.08, 0.42, -0.08);
    wingR.add(new THREE.Mesh(angelGeos.wingR, angelBodyMat));
    g.add(wingR);

    if (role === 'shield') {
      // 🛡️ Huge Glowing Sacred Golden Tower Shield + Curved Protective Golden Shield Aura defending the Light Dragon!
      const shieldPivot = new THREE.Group();
      shieldPivot.position.set(0, 0.32, 0.22);
      shieldPivot.add(new THREE.Mesh(angelGeos.shield, angelBodyMat));
      const shieldAura = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.72), angelShieldAuraMat);
      shieldAura.position.z = 0.04;
      const wardMat = new THREE.MeshBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const shieldWard = new THREE.Mesh(angelGeos.shieldWard, wardMat);
      shieldWard.position.set(0, 0.02, -0.18);
      shieldPivot.add(shieldAura, shieldWard);
      g.add(shieldPivot);
      const baseRingMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24, transparent: true, opacity: 0.45,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const baseRing = new THREE.Mesh(angelGeos.shieldBaseRing, baseRingMat);
      baseRing.position.set(0, 0.02, 0);
      g.add(baseRing);
      return { group: g, role, wingL, wingR, halo, shieldPivot, shieldWard, wardMat, baseRingMat };
    }

    if (role === 'spear') {
      // 🔱 Long Glowing Golden Sacred Lance / Spear + Aerial Dive Thrust Flare!
      const spearPivot = new THREE.Group();
      spearPivot.position.set(0.16, 0.34, 0.12);
      const shaft = new THREE.Mesh(angelGeos.spearShaft, angelGoldWeaponMat);
      const guard = new THREE.Mesh(angelGeos.spearGuard, angelGoldWeaponMat);
      guard.position.z = 0.52;
      const tip = new THREE.Mesh(angelGeos.spearTip, angelSpearTipMat);
      tip.position.z = 0.68;
      const spearGlowMat = new THREE.MeshBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.35,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const spearGlow = new THREE.Mesh(angelGeos.spearGlow, spearGlowMat);
      spearGlow.position.z = 0.62;
      spearPivot.add(shaft, guard, tip, spearGlow);
      g.add(spearPivot);
      return { group: g, role, wingL, wingR, halo, spearPivot, spearGlowMat };
    }

    // 💚 Small Healing Angel / Cherub: Healing Orb + Emerald-Gold Healing Rings + Rising Healing Motes/Crosses + Soft Healing Beam!
    const orb = new THREE.Mesh(angelGeos.healOrb, angelHealOrbMat);
    orb.position.set(0, 0.34, 0.16);
    g.add(orb);
    const healRingMat = new THREE.MeshBasicMaterial({
      color: 0x34d399, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const healRing = new THREE.Mesh(angelGeos.healRing, healRingMat);
    healRing.position.set(0, 0.24, 0.0);
    g.add(healRing);

    const healBeamMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const healBeam = new THREE.Mesh(angelGeos.healBeam, healBeamMat);
    healBeam.visible = false;
    summonGroup.add(healBeam);

    const targetRingMat = new THREE.MeshBasicMaterial({
      color: 0xa7f3d0, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const targetRing = new THREE.Mesh(angelGeos.healRing, targetRingMat);
    targetRing.visible = false;
    summonGroup.add(targetRing);

    const healMotes = Array.from({ length: 3 }, (_, mi) => {
      const mMat = new THREE.SpriteMaterial({
        map: healCrossTex,
        color: mi % 2 === 0 ? 0x6ee7b7 : 0xfef08a,
        transparent: true, opacity: 0.0,
        depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mMat);
      sp.visible = false;
      summonGroup.add(sp);
      return { sprite: sp, mat: mMat, seed: mi / 3, ang: mi * 2.094 };
    });

    return { group: g, role: 'healer', wingL, wingR, halo, orb, healRing, healRingMat, healBeam, healBeamMat, targetRing, targetRingMat, healMotes };
  }

  // Distinct 3-Tier Tactical Heavenly Angel Legion:
  // - 5 Large Shield Archangels (scale 1.45×): stand guard in a tight protective semi-circle (R ≈ 1.85m, y ≈ 0) around the Light Dragon!
  // - 8 Medium Spear Angels (scale 1.05×): soar high (y = 1.6..3.6), banking, diving & surging forward (+Z) in aerial lance sweeps!
  // - 10 Small Healing Angels (scale 0.68×): weave around ALL allied units (Light Dragon, 5 Shield Archangels & 8 Spear Angels) with emerald-gold rings, rising crosses & healing beams!
  const angelLegion = [];
  const shieldUnits = [];
  const spearUnits = [];

  const shieldAngles = [-1.42, -0.72, 0.0, 0.72, 1.42];
  for (let i = 0; i < 5; i++) {
    const u = buildAngelUnit('shield');
    u.group.visible = false;
    summonGroup.add(u.group);
    const ang = shieldAngles[i];
    const R = 1.85;
    const unit = {
      ...u,
      baseX: Math.sin(ang) * R,
      baseY: 0.0,
      baseZ: Math.cos(ang) * R,
      yaw: ang,
      sc: 1.45,
      delay: 0.55 + Math.abs(i - 2) * 0.16,
      ph: i * 1.25,
    };
    angelLegion.push(unit);
    shieldUnits.push(unit);
  }
  for (let i = 0; i < 8; i++) {
    const u = buildAngelUnit('spear');
    u.group.visible = false;
    summonGroup.add(u.group);
    const side = i % 2 === 0 ? 1 : -1;
    const rank = Math.floor(i / 2); // 0..3
    const unit = {
      ...u,
      side,
      rank,
      baseX: side * (1.55 + rank * 0.58),
      zBack: -0.35 - rank * 0.30,
      zFront: 3.15 + (3 - rank) * 0.35,
      sweepSpd: 0.36 + (rank % 2) * 0.055,
      sweepPh: (i / 8) * Math.PI * 2,
      sc: 1.05,
      delay: 0.95 + rank * 0.18 + (side > 0 ? 0 : 0.08),
      ph: i * 0.95,
    };
    angelLegion.push(unit);
    spearUnits.push(unit);
  }
  const shieldHealerPairs = [[0, 1], [2, 3], [4, 0]];
  const spearHealerPairs  = [[0, 1], [2, 3], [4, 5], [6, 7]];
  for (let i = 0; i < 10; i++) {
    const u = buildAngelUnit('healer');
    u.group.visible = false;
    summonGroup.add(u.group);
    let healTargetType = 'dragon';
    let targetIndices = null;
    let weaveRad = 1.25;
    let weaveYOff = 0.28;
    let weaveSpd = 0.85;
    if (i < 3) {
      healTargetType = 'dragon';
      weaveRad = 1.18 + i * 0.24;
      weaveYOff = 0.24 + (i - 1) * 0.32;
      weaveSpd = (i % 2 === 0 ? 1 : -1) * (0.78 + i * 0.14);
    } else if (i < 6) {
      healTargetType = 'shield';
      targetIndices = shieldHealerPairs[i - 3];
      weaveRad = 0.68;
      weaveYOff = 0.52;
      weaveSpd = (i % 2 === 0 ? 1 : -1) * 1.15;
    } else {
      healTargetType = 'spear';
      targetIndices = spearHealerPairs[i - 6];
      weaveRad = 0.64;
      weaveYOff = 0.44;
      weaveSpd = (i % 2 === 0 ? 1 : -1) * 1.35;
    }
    angelLegion.push({
      ...u,
      healTargetType,
      targetIndices,
      weaveAng0: (i / 10) * Math.PI * 2,
      weaveRad,
      weaveYOff,
      weaveSpd,
      sc: 0.68,
      delay: 1.25 + (i % 5) * 0.15,
      ph: i * 0.78,
    });
  }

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
      // 🔥 Sustained Devastating Dragon Fire Breath: Quick 1.1s S-coil inhale -> 7.0 FULL SECONDS of continuous roaring wildfire!
      usedIK = true;
      const cyc = (t % 9.0) / 9.0;
      const inhale = THREE.MathUtils.smoothstep(cyc, 0.0, 0.09) * (1 - THREE.MathUtils.smoothstep(cyc, 0.10, 0.14));
      const blast  = THREE.MathUtils.smoothstep(cyc, 0.11, 0.16) * (1 - THREE.MathUtils.smoothstep(cyc, 0.88, 0.96));
      fireIntensity = blast;
      bodyPivot.position.set(0, 0.78 + inhale * 0.08 - blast * 0.05, -0.06 * inhale + 0.08 * blast);
      bodyPivot.rotation.x = -0.14 * inhale + 0.08 * blast;
      chest.scale.set(1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.06);
      // Coils tight S-curve on inhale, then STRIKES forward sweeping smoothly side-to-side during the 7-second inferno!
      poseGooseNeck({
        basePitch: -0.34 * inhale + 0.16 * blast,
        sCurve: 0.52 * inhale + 0.18 * (1 - blast),
        yaw: Math.sin(t * 1.35) * 0.48 * blast,
        stretch: blast * 0.85,
        headLevel: 0.85,
        headTilt: Math.sin(t * 18) * 0.025 * blast,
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
      fireIntensity = 0.45 + pulse * 0.45; // Roaring Frost-Beam + Flying Ice-Hailstorm!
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
      // 6-segment spine curls gracefully like a sleeping medieval wyrm!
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
      // ✨ Swan-Neck Wing Preening: 6-segment spine + 4-segment goose neck curves gracefully around to preen the extended wing!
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
      // 👼 HEAVENLY SKY SUMMONING CIRCLE (DESCENDING FROM SKY) -> GOLDEN PILLAR OF HEAVEN SUNBEAM -> 3-TIER TACTICAL ANGEL LEGION!
      summonGroup.visible = true;

      const circleOpen    = THREE.MathUtils.smoothstep(t, 0.05, 1.05);
      const circleEnd     = 1 - THREE.MathUtils.smoothstep(t, 5.40, 6.30); // disappears once all Shield, Spear & Healing Angels have arrived!
      const circleVis     = circleOpen * circleEnd;
      const circleDescend = THREE.MathUtils.smoothstep(t, 0.0, 1.85);
      const pillarAmt     = THREE.MathUtils.smoothstep(t, 0.25, 1.35) * circleEnd;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);

      // Gentle, divine Light Dragon hovers serenely beneath the descending golden sky circle, blessing its Angel Legion!
      airborne = true;
      const hoverY = THREE.MathUtils.lerp(0.84, 1.32, pillarAmt) + Math.sin(t * 2.1) * 0.06;
      bodyPivot.position.set(0, hoverY, 0);
      bodyPivot.rotation.set(-0.18 * pillarAmt, Math.sin(t * 0.65) * 0.05, 0);
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.34, yaw: Math.sin(t * 0.65) * 0.22,
        wavePhase: t * 2.1, waveAmp: 0.022, stretch: 0.12, headLevel: 0.94,
      });
      jawPivot.rotation.x = 0.08 + pulse * 0.16;
      fireIntensity = THREE.MathUtils.smoothstep(t, 0.35, 1.05) * (1 - THREE.MathUtils.smoothstep(t, 2.2, 3.0)) * 0.42;

      const wBeat = Math.sin(t * 3.2);
      poseWing(wingL, { fold: 0.04, flap: 0.34 + wBeat * 0.28, sweep: -0.06, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.04, flap: 0.34 + wBeat * 0.28, sweep: -0.06, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.46; l.elbow.rotation.x = -0.84; l.wrist.rotation.x = 0.32; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.50; l.knee.rotation.x = 0.40; l.hock.rotation.x = -0.28; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.06 + Math.sin(t * 2.6 - i * 0.45) * 0.07, Math.sin(t * 1.6 - i * 0.5) * (0.12 + i * 0.035), 0));

      // 1. Radiant Golden Celestial Summoning Circle DESCENDING FROM THE SKY (vanishes cleanly once the entire Angel Army has arrived!)
      const circleY = THREE.MathUtils.lerp(6.8, 3.5, circleDescend) + Math.sin(t * 1.4) * 0.08 * circleDescend;
      circlePivot.visible = circleVis > 0.01;
      circlePivot.position.set(0, circleY, 0.25);
      circlePivot.rotation.x = -Math.PI * 0.5;
      circlePivot.scale.setScalar(Math.max(0.001, circleOpen * (1.0 + Math.sin(t * 2.6) * 0.035 + (1 - circleEnd) * 0.22)));
      outerCircleMesh.rotation.z = t * 0.72;
      innerCircleMesh.rotation.z = -t * 1.18;
      outerCircleMat.opacity = circleVis * 0.94;
      innerCircleMat.opacity = circleVis * 0.92;
      summonLight.position.set(0, circleY - 0.55, 0.25);
      summonLight.intensity = circleVis * (5.2 + pulse * 2.4);

      // 2. Descending Golden Pillar of Heaven / Sunbeam Cone shining DOWN from the sky circle onto the Light Dragon & Angel Army!
      pillarGroup.visible = pillarAmt > 0.01;
      pillarGroup.position.set(0, 0.02, 0.25);
      pillarOuterMesh.scale.set(1, Math.max(0.1, circleY), 1);
      pillarCoreMesh.scale.set(1, Math.max(0.1, circleY), 1);
      pillarOuterMesh.rotation.y = t * 0.48;
      pillarCoreMesh.rotation.y  = -t * 0.82;
      pillarOuterMat.opacity = pillarAmt * (0.34 + pulse * 0.12);
      pillarCoreMat.opacity  = pillarAmt * (0.46 + pulse * 0.14);
      groundPoolMat.opacity  = pillarAmt * (0.42 + pulse * 0.14);
      for (const hr of heavenRings) {
        const u = (t * 0.38 + hr.seed) % 1.0;
        hr.mesh.position.y = THREE.MathUtils.lerp(circleY - 0.12, 0.10, u);
        hr.mesh.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.48, u));
        hr.mat.opacity = pillarAmt * Math.sin(u * Math.PI) * 0.65;
      }

      // Helper: Smooth high-altitude aerial attack-sweep trajectory (y = 1.6..3.6, aggressive +Z surge!) for Medium Spear Angels
      const evalSpearPos = (a, u, out) => {
        const ang = u * Math.PI * 2;
        const x = a.baseX + a.side * Math.sin(ang) * 0.72;
        const y = THREE.MathUtils.clamp(2.58 + Math.cos(ang) * 0.88 + Math.sin(ang * 2) * 0.18 + (a.rank % 2) * 0.12, 1.6, 3.6);
        const z = THREE.MathUtils.lerp(a.zBack, a.zFront, 0.5 - 0.5 * Math.cos(ang)) + Math.sin(ang) * 0.45;
        return out.set(x, y, z);
      };

      // 3. 3-Tier Tactical Heavenly Angel Legion (5 Shield Guards + 8 Aerial Spear Strikers + 10 All-Unit Healers!)
      for (const a of angelLegion) {
        const lt = t - a.delay;
        if (lt <= 0) {
          a.group.visible = false;
          if (a.role === 'healer') {
            a.healBeam.visible = false;
            a.targetRing.visible = false;
            for (const m of a.healMotes) m.sprite.visible = false;
          }
          continue;
        }
        a.group.visible = true;
        const arrive = THREE.MathUtils.smoothstep(lt, 0, 1.15);
        const flap = Math.sin(t * (a.role === 'healer' ? 8.5 : (a.role === 'spear' ? 6.4 : 3.4)) + a.ph);
        a.wingL.rotation.y = -0.22 - flap * (a.role === 'shield' ? 0.24 : 0.48);
        a.wingR.rotation.y =  0.22 + flap * (a.role === 'shield' ? 0.24 : 0.48);
        a.halo.rotation.z = t * 1.4 + a.ph;

        if (a.role === 'shield') {
          // 🛡️ 5 Large Shield Archangels: descend from sky circle & plant firmly on the ground (y ≈ 0) in a protective semi-circle (R ≈ 1.85m) around the Light Dragon!
          const dropY = THREE.MathUtils.lerp(circleY - 0.35, a.baseY, arrive);
          const spawnX = THREE.MathUtils.lerp(a.baseX * 0.38, a.baseX, arrive);
          const spawnZ = THREE.MathUtils.lerp(0.25 + a.baseZ * 0.30, a.baseZ, arrive);
          a.group.position.set(spawnX, dropY, spawnZ);
          a.group.rotation.set(0, a.yaw, 0);
          a.group.scale.setScalar(a.sc * Math.max(0.01, arrive));
          // Raise giant glowing golden tower shields outward with subtle pulsing protective shield aura!
          const brace = 0.5 + 0.5 * Math.sin(t * 2.4 + a.ph);
          a.shieldPivot.position.set(0, 0.33 + brace * 0.018, 0.22 + brace * 0.025);
          a.wardMat.opacity = arrive * (0.18 + brace * 0.14);
          a.baseRingMat.opacity = arrive * (0.35 + brace * 0.22);
        } else if (a.role === 'spear') {
          // 🔱 8 Medium Spear Angels: soar high (y = 1.6..3.6), banking, diving & surging aggressively forward (+Z) thrusting glowing golden lances!
          const u = lt * a.sweepSpd + a.sweepPh / (Math.PI * 2);
          evalSpearPos(a, u, _pA);
          evalSpearPos(a, u + 0.015, _pB);
          const vx = _pB.x - _pA.x, vy = _pB.y - _pA.y, vz = _pB.z - _pA.z;
          const horiz = Math.hypot(vx, vz) || 0.001;
          const yaw = Math.atan2(vx, vz);
          const pitch = THREE.MathUtils.clamp(Math.atan2(-vy, horiz) * 0.65, -0.45, 0.55);
          const bankRoll = THREE.MathUtils.clamp(-vx * 1.4, -0.58, 0.58);
          const attackAmt = THREE.MathUtils.smoothstep(vz, -0.02, 0.14);

          const px = THREE.MathUtils.lerp(a.baseX * 0.35, _pA.x, arrive);
          const py = THREE.MathUtils.lerp(circleY - 0.25, _pA.y, arrive);
          const pz = THREE.MathUtils.lerp(0.25, _pA.z, arrive);
          a.group.position.set(px, py, pz);
          a.group.rotation.set(pitch + attackAmt * 0.14, yaw, bankRoll);
          a.group.scale.setScalar(a.sc * Math.max(0.01, arrive));
          a.spearPivot.position.z = 0.12 + attackAmt * 0.34 + Math.sin(t * 14 + a.ph) * 0.025 * attackAmt;
          a.spearGlowMat.opacity = arrive * (0.20 + attackAmt * 0.72);
        } else {
          // 💚 10 Small Healing Angels / Cherubs: weave around ALL allied units (Light Dragon, 5 Shield Archangels & 8 Spear Angels),
          // emitting emerald-gold healing rings, rising healing crosses/motes, and soft translucent healing light beams!
          if (a.healTargetType === 'dragon') {
            _pB.set(Math.sin(t * 0.7 + a.ph) * 0.22, hoverY + 0.12, 0.12 + Math.cos(t * 0.6 + a.ph) * 0.22);
          } else if (a.healTargetType === 'shield') {
            const u0 = shieldUnits[a.targetIndices[0]];
            const u1 = shieldUnits[a.targetIndices[1]];
            if (u0.group.visible && u1.group.visible) {
              const sw = THREE.MathUtils.smoothstep(0.5 + 0.5 * Math.sin(t * 0.55 + a.ph), 0.22, 0.78);
              _pB.lerpVectors(u0.group.position, u1.group.position, sw);
              _pB.y += 0.56;
            } else if (u0.group.visible) {
              _pB.copy(u0.group.position); _pB.y += 0.56;
            } else if (u1.group.visible) {
              _pB.copy(u1.group.position); _pB.y += 0.56;
            } else {
              _pB.set(0, hoverY + 0.12, 0.12);
            }
          } else {
            const u0 = spearUnits[a.targetIndices[0]];
            const u1 = spearUnits[a.targetIndices[1]];
            if (u0.group.visible && u1.group.visible) {
              const sw = THREE.MathUtils.smoothstep(0.5 + 0.5 * Math.sin(t * 0.48 + a.ph), 0.25, 0.75);
              _pB.lerpVectors(u0.group.position, u1.group.position, sw);
              _pB.y += 0.36;
            } else if (u0.group.visible) {
              _pB.copy(u0.group.position); _pB.y += 0.36;
            } else if (u1.group.visible) {
              _pB.copy(u1.group.position); _pB.y += 0.36;
            } else {
              _pB.set(0, hoverY + 0.12, 0.12);
            }
          }

          const weaveAng = a.weaveAng0 + lt * a.weaveSpd;
          const bob = Math.sin(t * 3.6 + a.ph) * 0.12;
          const desiredX = _pB.x + Math.cos(weaveAng) * a.weaveRad;
          const desiredY = Math.max(0.42, _pB.y + a.weaveYOff + bob);
          const desiredZ = _pB.z + Math.sin(weaveAng) * a.weaveRad;

          const hx = THREE.MathUtils.lerp(Math.cos(weaveAng) * 0.6, desiredX, arrive);
          const hy = THREE.MathUtils.lerp(circleY - 0.2, desiredY, arrive);
          const hz = THREE.MathUtils.lerp(0.25 + Math.sin(weaveAng) * 0.6, desiredZ, arrive);
          a.group.position.set(hx, hy, hz);
          a.group.rotation.set(0, Math.atan2(_pB.x - hx, _pB.z - hz), 0);
          a.group.scale.setScalar(a.sc * Math.max(0.01, arrive));

          // Expanding emerald-gold healing ring around the cherub
          const ringU = (t * 0.76 + a.ph * 0.15) % 1.0;
          a.healRing.scale.setScalar(0.35 + ringU * 2.55);
          a.healRing.position.y = 0.24 - ringU * 0.16;
          a.healRingMat.opacity = arrive * Math.sin(ringU * Math.PI) * 0.76;

          // Soft translucent emerald-gold healing light beam from cherub's orb -> allied unit!
          _pA.set(hx, hy + 0.22 * a.sc, hz);
          _dir.subVectors(_pB, _pA);
          const dist = _dir.length();
          if (dist > 0.08 && arrive > 0.22) {
            a.healBeam.visible = true;
            _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
            a.healBeam.position.copy(_mid);
            a.healBeam.scale.set(1, dist, 1);
            _quat.setFromUnitVectors(_up, _dir.normalize());
            a.healBeam.quaternion.copy(_quat);
            a.healBeamMat.opacity = arrive * (0.24 + 0.14 * Math.sin(t * 5.2 + a.ph));

            // Glowing emerald-gold healing ring pulsing directly on the healed allied unit
            a.targetRing.visible = true;
            const trU = (t * 0.68 + a.ph * 0.22) % 1.0;
            a.targetRing.position.set(_pB.x, _pB.y - 0.15 + trU * 0.42, _pB.z);
            a.targetRing.scale.setScalar(0.55 + trU * 1.45);
            a.targetRingMat.opacity = arrive * Math.sin(trU * Math.PI) * 0.62;
          } else {
            a.healBeam.visible = false;
            a.targetRing.visible = false;
          }

          // 3 Rising emerald-gold healing light crosses / motes drifting up around the healed ally & cherub!
          for (const m of a.healMotes) {
            m.sprite.visible = arrive > 0.20;
            const mu = (t * 0.58 + m.seed + a.ph * 0.11) % 1.0;
            const mAng = m.ang + t * 1.8;
            const mRad = 0.22 + mu * 0.28;
            const anchorX = THREE.MathUtils.lerp(_pB.x, hx, 0.30);
            const anchorY = THREE.MathUtils.lerp(_pB.y - 0.18, hy, 0.25);
            const anchorZ = THREE.MathUtils.lerp(_pB.z, hz, 0.30);
            m.sprite.position.set(anchorX + Math.cos(mAng) * mRad, anchorY + mu * 0.85, anchorZ + Math.sin(mAng) * mRad);
            const ms = 0.14 + Math.sin(mu * Math.PI) * 0.14;
            m.sprite.scale.set(ms, ms, 1);
            m.mat.opacity = arrive * Math.sin(mu * Math.PI) * 0.90;
          }
        }
      }
    }

    // Living Breathing, Floating Sacred Halo & Sacred Light-Arrow Barrage Update
    const bWave = 0.5 + 0.5 * Math.sin(t * (airborne ? 3.4 : 1.7));
    chest.scale.x += bWave * 0.028;
    chest.scale.y += bWave * 0.034;
    if (jawPivot.rotation.x > 0.16 && !xrayEnabled) tonguePivot.visible = true;

    // Floating Rotating Sacred Golden Halo behind/above the Light Dragon's head!
    haloPivot.visible = !xrayEnabled;
    haloPivot.position.y = 0.25 + Math.sin(t * 2.2) * 0.018;
    haloOuterRing.rotation.z = t * (mode === 'breath' || mode === 'summon' || mode === 'roar' ? 1.65 : 0.65);
    const haloBoost = (mode === 'breath' || mode === 'summon' || mode === 'roar') ? 1.8 : 1.0;
    haloLight.intensity = (1.15 + 0.35 * Math.sin(t * 3.0)) * haloBoost;
    haloGlowMat.opacity = (0.62 + 0.16 * Math.sin(t * 2.8)) * Math.min(1.25, haloBoost);

    if (fireIntensity > 0.05 && !xrayEnabled) {
      fireGroup.visible = true;
      // Dynamically bisect the exact open mouth angle between upper snout & lower jaw
      fireGroup.position.set(0, -0.148 - jawPivot.rotation.x * 0.025, 0.24);
      fireGroup.rotation.x = jawPivot.rotation.x * 0.45;
      const pulseGlow = 0.92 + Math.sin(t * 26) * 0.08 + Math.cos(t * 17) * 0.05;
      fireLight.intensity = fireIntensity * 6.4 * pulseGlow;

      // Stage 1: Blooming Radiant Celestial Magic Bow / Focus Ring in front of the mouth
      const ringScale = fireIntensity * (0.95 + Math.sin(t * 12) * 0.06);
      focusRingGroup.scale.setScalar(Math.max(0.01, ringScale));
      focusOuterMesh.rotation.z = t * 2.2;
      focusInnerMesh.rotation.z = -t * 3.6;
      bowArcL.rotation.z = Math.PI * 0.64 + Math.sin(t * 6) * 0.06;
      bowArcR.rotation.z = -Math.PI * 0.36 - Math.sin(t * 6) * 0.06;
      streamAuraMesh.scale.set(fireIntensity, fireIntensity, fireIntensity * 1.15);

      // Stage 2: 42 Gleaming 3D Golden-White Light Arrows streaming forward in a focused majestic volley!
      for (const la of lightArrows) {
        const u = (t * la.spd + la.seed) % 1.0;
        const dist = 0.28 + u * 6.0 * fireIntensity;
        const spread = (la.ringRad + Math.pow(u, 1.18) * 0.92 * la.spreadMul) * fireIntensity;
        const ang = la.ang + u * 0.65;
        la.group.position.set(Math.cos(ang) * spread, Math.sin(ang) * spread * 0.85, dist);
        la.group.rotation.set(0, 0, t * la.rollSpd + la.ang);
        const fade = Math.min(1, u / 0.08) * (1 - THREE.MathUtils.smoothstep(u, 0.82, 1.0));
        const sc = (0.45 + fade * 0.65) * fireIntensity;
        la.group.scale.set(sc, sc, sc * la.lenScale);
      }

      // Stage 3: 36 Shimmering Golden Stardust Motes trailing the Light-Arrow Volley
      for (const sp of lightSparks) {
        const u = (t * sp.spd + sp.seed) % 1.0;
        const dist = 0.25 + u * 5.6 * fireIntensity;
        const spread = (0.08 + Math.pow(u, 1.15) * 1.15) * sp.radMul * fireIntensity;
        const swirl = sp.ang + u * 2.6;
        sp.sprite.position.set(Math.cos(swirl) * spread, Math.sin(swirl) * spread * 0.9, dist);
        const sz = (0.06 + Math.sin(u * Math.PI) * 0.08) * fireIntensity;
        sp.sprite.scale.set(sz, sz, 1);
        sp.sprite.material.opacity = Math.sin(u * Math.PI) * 0.92;
      }
    } else {
      fireLight.intensity = 0;
    }

    // Living Blinking + Gentle Compassionate Divine Eyes + Serene Arched Eyebrows!
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 3.0 + ((Math.sin(t * 23.1) * 0.5 + 0.5) * 3.0);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.24) ? Math.sin((bt / 0.24) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'breath' || mode === 'roar') ? 0.58 : ((mode === 'perch' || mode === 'groom' || mode === 'summon') ? 0.86 : 0.72);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.85) * 0.12);
    const gYaw = Math.sin(t * 0.60) * 0.15;
    const gPitch = Math.sin(t * 0.45 + 1.0) * 0.07;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    // Gentle, serene arched eyebrows (NEVER harsh angry scowl!)
    const gentleBrow = (mode === 'sleep') ? -0.10 : ((mode === 'breath' || mode === 'roar') ? 0.02 : -0.05);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(gentleBrow, 0, bp.side * 0.05);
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
  MT.Models.DRAGON_REGISTRY['light_dragon'] = {
    id: 'light_dragon',
    label: '光龍',
    createMesh: function () {
      var d = createLightDragon();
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
