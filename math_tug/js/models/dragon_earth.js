/* 由 flydragon earth_dragon\dragon.js 唯讀轉換為經典腳本（選龍時延後載入，不改原檔）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
// === Fine Micro-Voxel Earth Dragon (Wingless Armored Boulder Drake + Wheel-Roll Juggernaut Charge + Tectonic Summoning Circle: 14 Clay Golems & 6 Colossal Stone Titans!) ===

const S = 0.022;      // Standard micro-voxel size (2.2 cm)
const S_FINE = 0.015; // Ultra-fine micro-voxel size for armored spine, neck & wrecking-ball tail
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
  fillBox(x0, y0, z0, x1, y1, z1, colorFn) {
    const xa = Math.floor(Math.min(x0, x1)), xb = Math.ceil(Math.max(x0, x1));
    const ya = Math.floor(Math.min(y0, y1)), yb = Math.ceil(Math.max(y0, y1));
    const za = Math.floor(Math.min(z0, z1)), zb = Math.ceil(Math.max(z0, z1));
    for (let x = xa; x <= xb; x++) {
      for (let y = ya; y <= yb; y++) {
        for (let z = za; z <= zb; z++) {
          const col = typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn;
          if (col !== null && col !== undefined) this.set(x, y, z, col);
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

// === Heavy Armored Basalt, Granite & Glowing Amber-Earth Crystal Palette ===
const C_SCALE_DK  = 0x3d3028; // Deep basalt-umber armor crevices
const C_SCALE     = 0x5c4636; // Primary rocky basalt-brown hide
const C_SCALE_LT  = 0x7c5e46; // Weathered sandstone-earth ridge scales
const C_GRANITE   = 0x57534e; // Heavy granite boulder plates
const C_GRANITE_DK= 0x3b3632; // Dark slate stone plate border
const C_BELLY     = 0xd6b485; // Sandy-ochre segmented belly plates
const C_BELLY_SH  = 0xb08b5c; // Shaded ochre belly grooves
const C_AMBER     = 0xd97706; // Glowing amber-earth crystal core
const C_AMBER_LT  = 0xf59e0b; // Bright molten-amber crystal tips
const C_HORN      = 0x2c221d; // Dense obsidian-basalt horns
const C_HORN_TIP  = 0x9c7b5c; // Worn stone horn tips
const C_CLAW      = 0xe7d3b4; // Heavy ivory-stone digging claws

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.42) {
    return (Math.floor(z * 0.42) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.78 && Math.abs(dx) < 0.28) return (Math.abs(Math.floor(z * 0.5)) % 2 === 0) ? C_AMBER : C_GRANITE;
  const rockBlock = ((Math.floor(x * 0.48) + Math.floor(z * 0.48)) % 3 === 0);
  if (dy > 0.42) return rockBlock ? C_GRANITE : C_SCALE_DK;
  return rockBlock ? C_SCALE : C_SCALE_LT;
}

function dragonLimbColor(x, y, z, t) {
  const plate = Math.sin(y * 0.65 + z * 0.45);
  if (plate > 0.58) return C_GRANITE;
  if (plate < -0.55) return C_SCALE_DK;
  return t > 0.5 ? C_SCALE : C_SCALE_LT;
}

function createEarthDragon() {
  const root = new THREE.Group();
  root.name = 'EarthDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.14,
  });

  const amberCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.28,
  });

  const shellMeshes = [];
  const shellMaterials = [voxelMat, amberCrystalMat];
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

  // === 1. Internal Red Articulated Skeleton Overlay (Wingless Quadruped Earth Drake!) ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'EarthDragonSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const ribMat       = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45, depthTest: false });

  const jointNodes = [];
  const boneLinks = [];
  const jointGeo = new THREE.SphereGeometry(1, 14, 12);
  const boneGeo  = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);

  function registerJoint(pivot, label, radius = 0.044) {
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

  // === 2. Heavy Armored Earth Drake Spine Hierarchy (6-Segment Curlable Spine + 4-Segment Thick Neck + 8-Segment Club Tail!) ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.78, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.048);

  const lumbarFront1 = new THREE.Group();
  lumbarFront1.position.set(0, 0.010, 0.15);
  midSpine.add(lumbarFront1);
  registerJoint(lumbarFront1, '前腰椎1', 0.044);
  registerBone(midSpine, lumbarFront1);

  const lumbarFront2 = new THREE.Group();
  lumbarFront2.position.set(0, 0.012, 0.15);
  lumbarFront1.add(lumbarFront2);
  registerJoint(lumbarFront2, '前腰椎2', 0.046);
  registerBone(lumbarFront1, lumbarFront2);

  const chest = new THREE.Group();
  chest.position.set(0, 0.015, 0.17);
  lumbarFront2.add(chest);
  registerJoint(chest, '重甲胸椎', 0.054);
  registerBone(lumbarFront2, chest);

  const lumbarRear1 = new THREE.Group();
  lumbarRear1.position.set(0, 0.008, -0.15);
  midSpine.add(lumbarRear1);
  registerJoint(lumbarRear1, '後腰椎1', 0.044);
  registerBone(midSpine, lumbarRear1);

  const lumbarRear2 = new THREE.Group();
  lumbarRear2.position.set(0, 0.008, -0.15);
  lumbarRear1.add(lumbarRear2);
  registerJoint(lumbarRear2, '後腰椎2', 0.045);
  registerBone(lumbarRear1, lumbarRear2);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.008, -0.17);
  lumbarRear2.add(pelvis);
  registerJoint(pelvis, '重甲骨盆', 0.052);
  registerBone(lumbarRear2, pelvis);

  // 4-Segment Sturdy Muscular Earth Drake Neck (shorter & thicker than sky dragons for ramming & rolling!)
  const neck1 = new THREE.Group();
  neck1.position.set(0, 0.07, 0.24);
  chest.add(neck1);
  registerJoint(neck1, '頸椎1(根)', 0.044);
  registerBone(chest, neck1);

  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.11, 0.15);
  neck1.add(neck2);
  registerJoint(neck2, '頸椎2', 0.040);
  registerBone(neck1, neck2);

  const neck3 = new THREE.Group();
  neck3.position.set(0, 0.11, 0.13);
  neck2.add(neck3);
  registerJoint(neck3, '頸椎3', 0.038);
  registerBone(neck2, neck3);

  const neck4 = new THREE.Group();
  neck4.position.set(0, 0.07, 0.14);
  neck3.add(neck4);
  registerJoint(neck4, '頸椎4', 0.036);
  registerBone(neck3, neck4);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.03, 0.15);
  neck4.add(headPivot);
  registerJoint(headPivot, '地龍頭骨', 0.046);
  registerBone(neck4, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.02, 0.38);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '岩吻', 0.030);
  registerBone(headPivot, snoutTip);

  // Ribcage X-Ray Arches
  const skelRibGroup = new THREE.Group();
  chest.add(skelRibGroup);
  skelRibGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const z = 0.14 - i * 0.08;
    const rX = 0.28 - Math.abs(i - 2) * 0.02;
    const rY = 0.26 - Math.abs(i - 2) * 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.036, 6, 18), ribMat);
    rib.scale.set(rX, rY, 1);
    rib.position.set(0, -0.02, z);
    rib.renderOrder = 995;
    skelRibGroup.add(rib);
  }

  // Helper: Glowing Amber-Earth Crystal Cluster for Dorsal Boulders!
  const crystalSpikeGeo = new THREE.OctahedronGeometry(1, 0);
  function addAmberBoulderCluster(parent, x, y, z, scale = 1.0, tiltBack = -0.32) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const main = new THREE.Mesh(crystalSpikeGeo, amberCrystalMat);
    main.scale.set(0.055 * scale, 0.125 * scale, 0.068 * scale);
    main.rotation.set(tiltBack, 0.35, 0);
    main.position.set(0, 0.05 * scale, 0);
    g.add(main);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(crystalSpikeGeo, amberCrystalMat);
      side.scale.set(0.036 * scale, 0.082 * scale, 0.044 * scale);
      side.rotation.set(tiltBack - 0.15, s * 0.5, -s * 0.42);
      side.position.set(s * 0.048 * scale, 0.025 * scale, -0.02 * scale);
      g.add(side);
    }
    addShell(parent, g);
  }

  // === 3. Heavy Boulder-Plated Armored Earth Drake Torso (NO WINGS — Massive Rocky Carapace & Amber Dorsal Boulders!) ===
  const fineTorsoCol = (x, y, z, dx, dy, dz) => dragonTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);

  // Broad Armored Basalt Chest + Shoulder Boulder Plates + Glowing Amber Dorsal Boulders
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.0 * FINE_K, 1.5 * FINE_K, 14.5 * FINE_K, 13.6 * FINE_K, 16.5 * FINE_K, fineTorsoCol);
    // Heavy forward sternum keel
    vb.fillEllipsoid(0, -3.5 * FINE_K, 8.8 * FINE_K, 10.5 * FINE_K, 9.2 * FINE_K, 9.6 * FINE_K, (x, y, z, dx, dy, dz) => {
      if (dy < 0.22) return (Math.floor((y / FINE_K) * 0.42) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return fineTorsoCol(x, y, z, dx, dy, dz);
    });
    // Heavy Dorsal Granite Boulder Ridge Plates (instead of wings — pure fortress earth armor!)
    for (const sz of [-6, 1, 7]) {
      vb.fillEllipsoid(0, 12.2 * FINE_K, sz * FINE_K, 5.2 * FINE_K, 4.4 * FINE_K, 4.6 * FINE_K, (x, y) => (y / FINE_K > 14.5 ? C_AMBER_LT : C_GRANITE));
      for (const s of [-1, 1]) {
        vb.fillEllipsoid(s * 9.5 * FINE_K, 8.2 * FINE_K, sz * FINE_K, 4.8 * FINE_K, 3.8 * FINE_K, 4.8 * FINE_K, (x, y) => (y / FINE_K > 10.0 ? C_GRANITE : C_GRANITE_DK));
      }
    }
    addShell(chest, vb.buildMesh(voxelMat, S_FINE));
    addAmberBoulderCluster(chest, 0, 0.30,  0.04, 1.25, -0.30);
    addAmberBoulderCluster(chest, 0, 0.28, -0.14, 1.15, -0.36);
  }

  // 5 Heavy Armored Lumbar Segments (interlocking boulder plates — flex tightly into a rolling wheel!)
  {
    const buildArmoredSeg = (rx, ry, rz, hasAmber) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, -0.4 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoCol);
      // Heavy dorsal granite carapace plate
      vb.fillEllipsoid(0, (ry - 0.5) * FINE_K, 0, (rx * 0.58) * FINE_K, 3.6 * FINE_K, (rz * 0.72) * FINE_K, (x, y) => (y / FINE_K > ry + 1.4 ? C_AMBER : C_GRANITE));
      // Lateral boulder osteoderms
      for (const s of [-1, 1]) {
        vb.fillEllipsoid(s * (rx * 0.78) * FINE_K, (ry * 0.48) * FINE_K, 0, 3.4 * FINE_K, 2.8 * FINE_K, 3.8 * FINE_K, C_GRANITE_DK);
      }
      const mesh = vb.buildMesh(voxelMat, S_FINE);
      return mesh;
    };
    addShell(lumbarRear2,  buildArmoredSeg(12.2, 11.4, 9.6, true));
    addShell(lumbarRear1,  buildArmoredSeg(11.4, 10.6, 9.4, true));
    addShell(midSpine,     buildArmoredSeg(11.0, 10.4, 9.4, true));
    addShell(lumbarFront1, buildArmoredSeg(11.8, 11.2, 9.6, true));
    addShell(lumbarFront2, buildArmoredSeg(13.0, 12.2, 9.8, true));

    addAmberBoulderCluster(lumbarFront2, 0, 0.29, 0, 1.05, -0.35);
    addAmberBoulderCluster(midSpine,     0, 0.26, 0, 1.10, -0.35);
    addAmberBoulderCluster(lumbarRear2,  0, 0.27, 0, 1.00, -0.38);
  }

  // Heavy Armored Pelvis
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -0.6 * FINE_K, -1.0 * FINE_K, 14.0 * FINE_K, 12.2 * FINE_K, 14.8 * FINE_K, fineTorsoCol);
    vb.fillEllipsoid(0, 11.0 * FINE_K, -0.5 * FINE_K, 5.5 * FINE_K, 4.0 * FINE_K, 5.2 * FINE_K, C_GRANITE);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
    addAmberBoulderCluster(pelvis, 0, 0.27, -0.02, 1.05, -0.40);
  }

  // 4-Segment Heavy Armored Earth-Drake Neck (thick boulder-crested bull neck!)
  {
    const neckCol = (x, y, z, t) => {
      const fy = y / FINE_K;
      if (fy < -2.2) return (Math.floor((z / FINE_K) * 0.5) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      if (fy > 3.6) return C_GRANITE;
      return ((Math.floor(x * 0.5) + Math.floor(z * 0.5)) % 2 === 0) ? C_SCALE : C_SCALE_DK;
    };
    const buildNeckSeg = (dx, dy, dz, r, boulderH) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, -2.0 * FINE_K, dx * FINE_K, dy * FINE_K, dz * FINE_K, r * FINE_K, (r + 0.6) * FINE_K, neckCol);
      vb.fillEllipsoid(0, (dy * 0.5 + r * 0.78) * FINE_K, (dz * 0.4) * FINE_K, 2.8 * FINE_K, boulderH * FINE_K, 3.0 * FINE_K, (x, y) => (y / FINE_K > dy * 0.5 + r * 0.78 + boulderH * 0.4 ? C_AMBER_LT : C_GRANITE));
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(neck1, buildNeckSeg(0, 5.4, 7.2, 7.6, 3.6));
    addShell(neck2, buildNeckSeg(0, 5.4, 6.4, 6.8, 3.3));
    addShell(neck3, buildNeckSeg(0, 3.8, 6.6, 6.2, 3.0));
    addShell(neck4, buildNeckSeg(0, 1.8, 7.0, 5.6, 2.6));
  }

  // === 4. Living 512x512 Fierce Amber-Gold Earth Dragon Eye (Molten-Amber Iris + Sharp Slit Pupil + Canvas Blink!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#140a04';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 38, cx, cy, 232);
    irisGrad.addColorStop(0.00, '#fffbeb');
    irisGrad.addColorStop(0.34, '#fbbf24');
    irisGrad.addColorStop(0.72, '#d97706');
    irisGrad.addColorStop(0.92, '#78350f');
    irisGrad.addColorStop(1.00, '#140a04');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.45)' : 'rgba(69, 26, 3, 0.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.restore();
    const topSh = ctx.createLinearGradient(0, 20, 0, 210);
    topSh.addColorStop(0, 'rgba(24, 12, 4, 0.65)');
    topSh.addColorStop(1, 'rgba(24, 12, 4, 0)');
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

    const pRx = 26 + pd * 44;
    const pRy = 118 + pd * 14;
    liveEyeCtx.fillStyle = '#0e0703';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    const sy = cy + pRy * 0.52;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 2, cx, sy, pRx * 0.95);
    sGlow.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
    sGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.58)');
    sGlow.addColorStop(1, 'rgba(217, 119, 6, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx * 0.95, pRy * 0.95, 0, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = '#fffbeb';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, sy + 6, Math.max(5, pRx * 0.24), 7, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    liveEyeCtx.fillStyle = 'rgba(255, 248, 225, 0.90)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 48, cy - 66, 26, 16, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 350;
      const lowerY = 512 - c * 172;
      const arch = 34 * (1 - c * 0.65);
      liveEyeCtx.fillStyle = '#5c4636';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#3d3028';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 22 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#241a14';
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
    emissive: 0x92400e,
    emissiveIntensity: 0.32,
    roughness: 0.12,
    metalness: 0.10,
  });

  // === 5. Heavy Armored Earth Dragon Head, Battering-Ram Snout, Thick Basalt Horns & Jaws (NO BREATH / JET!) ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.082, 0.09);
  headPivot.add(jawPivot);
  registerJoint(jawPivot, '重岩下顎', 0.032);
  registerBone(headPivot, jawPivot);

  const eyeBalls = [];
  const browPivots = [];
  const hornPivots = [];
  {
    const vb = new VoxelBuilder();
    // Broad armored cranium with granite dome plates
    vb.fillEllipsoid(0, 1.8, 0, 9.2, 7.8, 8.8, (x, y, z) => (y > 5.2 ? C_GRANITE : C_SCALE));
    // Thick, powerful armored battering-ram snout
    vb.fillCapsule(0, -0.2, 4, 0, -0.9, 12.2, 5.8, 4.9, (x, y, z) => (y > 2.2 ? C_GRANITE : C_SCALE));
    vb.fillCapsule(0, -0.8, 11, 0, -1.3, 17.2, 4.4, 4.0, (x, y, z, t) => (y > 1.4 ? C_GRANITE_DK : (t > 0.7 ? C_SCALE_LT : C_SCALE)));
    // Heavy rhino-like nasal battering horn!
    vb.fillCapsule(0, 1.8, 15.0, 0, 6.8, 13.0, 1.9, 2.0, (x, y, z, t) => (t > 0.6 ? C_AMBER_LT : C_HORN));
    vb.fillEllipsoid(-2.6, 0.4, 16.0, 1.3, 1.3, 1.5, C_SCALE_DK);
    vb.fillEllipsoid( 2.6, 0.4, 16.0, 1.3, 1.3, 1.5, C_SCALE_DK);

    for (const s of [-1, 1]) {
      // Heavy rocky brow plates & jaw-guard spikes
      vb.fillCapsule(s * 3.8, 5.2, 6.5, s * 7.6, 7.0, -1.5, 2.3, 2.2, C_GRANITE);
      vb.fillCapsule(s * 7.4, 0.2, -2, s * 12.2, 2.2, -8.5, 1.9, 2.1, C_GRANITE_DK);
      vb.fillCapsule(s * 7.0, -2.6, -1, s * 11.4, -2.6, -7.5, 1.6, 1.8, C_AMBER);
      for (let ez = 4; ez <= 8; ez++) {
        for (let ey = 0; ey <= 3; ey++) vb.del(s * 7, ey, ez);
      }

      // Glowing Amber-Gold 3D Eyeball
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 6.5 * S, 1.8 * S, 6.2 * S);
      eyeSocket.rotation.y = s * 0.78;
      headPivot.add(eyeSocket);
      const eb = new THREE.Group();
      eyeSocket.add(eb);
      const eyeGeo = new THREE.SphereGeometry(0.048, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5);
      const pa = eyeGeo.attributes.position, ua = eyeGeo.attributes.uv;
      for (let vi = 0; vi < pa.count; vi++) ua.setXY(vi, 0.5 + (pa.getX(vi) / 0.048) * 0.48, 0.5 + (pa.getY(vi) / 0.048) * 0.48);
      ua.needsUpdate = true;
      const eMesh = new THREE.Mesh(eyeGeo, dragonEyeMat);
      eMesh.scale.set(1.06, 0.94, 0.44);
      addShell(eb, eMesh);
      eyeBalls.push(eb);

      // Thick Heavy Rocky Brow Ridge
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 6.4 * S, 3.8 * S, 6.4 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      bvb.fillCapsule(s * 0.2 * FINE_K, -0.3 * FINE_K,  3.5 * FINE_K, s * 1.1 * FINE_K, 0.6 * FINE_K,  0.2 * FINE_K, 1.35 * FINE_K, 1.35 * FINE_K, C_GRANITE);
      bvb.fillCapsule(s * 1.1 * FINE_K,  0.6 * FINE_K,  0.2 * FINE_K, s * 1.6 * FINE_K, 1.6 * FINE_K, -3.5 * FINE_K, 1.45 * FINE_K, 1.45 * FINE_K, C_GRANITE_DK);
      bvb.fillCapsule(s * 1.6 * FINE_K,  1.5 * FINE_K, -3.2 * FINE_K, s * 2.2 * FINE_K, 2.5 * FINE_K, -6.5 * FINE_K, 1.10 * FINE_K, 1.15 * FINE_K, C_AMBER);
      addShell(browPivot, bvb.buildMesh(voxelMat, S_FINE));
      browPivots.push({ pivot: browPivot, side: s });

      // Massive Curved Stone-Ram Battering Horns
      const hPivot = new THREE.Group();
      hPivot.position.set(s * 0.13, 0.16, -0.05);
      headPivot.add(hPivot);
      registerJoint(hPivot, `${s > 0 ? '左' : '右'}岩角根`, 0.028);
      registerBone(headPivot, hPivot);
      const hTip = new THREE.Group();
      hTip.position.set(s * 0.18, 0.14, -0.32);
      hPivot.add(hTip);
      registerJoint(hTip, `${s > 0 ? '左' : '右'}岩角尖`, 0.022);
      registerBone(hPivot, hTip);
      const hvb = new VoxelBuilder();
      hvb.fillCapsule(0, 0, 0, s * 4.5, 4.2, -7.8, 3.1, 3.0, (x, y, z, t) => (t > 0.65 ? C_HORN_TIP : C_HORN));
      hvb.fillCapsule(s * 4.5, 4.2, -7.8, s * 8.2, 6.2, -14.8, 2.0, 2.0, C_HORN_TIP);
      addShell(hPivot, hvb.buildMesh(voxelMat));
      hornPivots.push(hPivot);
    }
    addShell(headPivot, vb.buildMesh(voxelMat));

    // Mouth Cavity + Heavy Crushing Fangs
    const mouthRedMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 });
    const toothMat    = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.28 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), mouthRedMat);
    upperPalate.scale.set(0.92, 0.34, 1.50);
    upperPalate.position.set(0, -0.078, 0.24);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.34, 0.048, 0.064], [0.275, 0.034, 0.070], [0.215, 0.028, 0.072]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.013, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.100, fz);
        addShell(headPivot, fang);
      }
    }

    // Heavy Armored Lower Jaw with Boulder Chin-Spikes
    const jvb = new VoxelBuilder();
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.1 * FINE_K, 7.6 * FINE_K, 5.0 * FINE_K, 3.8 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x7c2d12 : (y / FINE_K < -2.2 ? C_BELLY_SH : C_SCALE_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 3.4 * FINE_K, 2.8 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x7c2d12 : (y / FINE_K < -1.8 ? C_BELLY : C_SCALE)));
    jvb.fillCapsule(0, -2.2 * FINE_K, 11.4 * FINE_K, 0, -5.0 * FINE_K, 8.6 * FINE_K, 1.6 * FINE_K, 1.8 * FINE_K, C_GRANITE);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.8 * FINE_K, -2.0 * FINE_K, 8.2 * FINE_K, s * 4.6 * FINE_K, -4.8 * FINE_K, 4.5 * FINE_K, 1.4 * FINE_K, 1.5 * FINE_K, C_GRANITE_DK);
      jvb.fillCapsule(s * 4.0 * FINE_K, -1.8 * FINE_K, 3.8 * FINE_K, s * 6.0 * FINE_K, -3.8 * FINE_K, -0.5 * FINE_K, 1.4 * FINE_K, 1.5 * FINE_K, C_AMBER);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.070, 16, 12), mouthRedMat);
    lowerBed.scale.set(0.88, 0.26, 1.52);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.24, 0.040, 0.052], [0.18, 0.030, 0.058], [0.125, 0.024, 0.060]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.012, len, 8), toothMat);
        lf.position.set(s * fx, 0.024, fz);
        addShell(jawPivot, lf);
      }
    }
  }

  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0.018, 0.11);
  jawPivot.add(tonguePivot);
  {
    const tMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 });
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 10), tMat);
    tMesh.scale.set(0.82, 0.26, 1.80);
    tMesh.position.set(0, 0, 0.045);
    addShell(tonguePivot, tMesh);
  }

  // Explicitly disabled mouth breath group (NO BREATH / JET ATTACK — ALWAYS HIDDEN!)
  const fireGroup = new THREE.Group();
  fireGroup.visible = false;
  headPivot.add(fireGroup);

  // === 6. NO WINGS! (wingL = null, wingR = null) ===
  const wingL = null;
  const wingR = null;

  // === 7. 4 STURDY THICK ARMORED LEGS WITH HEAVY DIGGING CLAWS ===
  const clawMat     = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.34, metalness: 0.10 });
  const clawBaseMat = new THREE.MeshStandardMaterial({ color: C_HORN, roughness: 0.48, metalness: 0.08 });

  function addDiggingClaws(pawPad, scale = 1.0) {
    const vb = new VoxelBuilder();
    // Heavy broad armored foot pad
    vb.fillEllipsoid(0, 0.3 * FINE_K, 0.5 * FINE_K, 4.8 * scale * FINE_K, 2.8 * scale * FINE_K, 4.4 * scale * FINE_K, C_GRANITE_DK);

    // 3 Thick Heavy Shovel/Digging Toes + Broad Armored Claws
    const frontDigits = [
      { yaw:  0.42, len1: 0.095, len2: 0.075, r: 2.15, clawLen: 0.135, xOff: -0.056 },
      { yaw:  0.00, len1: 0.112, len2: 0.086, r: 2.38, clawLen: 0.155, xOff:  0.000 },
      { yaw: -0.42, len1: 0.095, len2: 0.075, r: 2.15, clawLen: 0.135, xOff:  0.056 },
    ];
    for (const d of frontDigits) {
      const sx = Math.sin(d.yaw), cz = Math.cos(d.yaw);
      const l1 = d.len1 * scale, l2 = d.len2 * scale;
      const p0x = d.xOff * scale, p0y = 0.005 * scale, p0z = 0.036 * scale;
      const p1x = p0x + sx * l1,  p1y = 0.014 * scale, p1z = p0z + cz * l1;
      const p2x = p1x + sx * l2,  p2y = -0.016 * scale, p2z = p1z + cz * l2;

      vb.fillCapsule(p0x / S_FINE, p0y / S_FINE, p0z / S_FINE, p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, d.r * scale, d.r * scale, C_GRANITE);
      vb.fillCapsule(p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, p2x / S_FINE, p2y / S_FINE, p2z / S_FINE, (d.r * 0.88) * scale, (d.r * 0.88) * scale, C_SCALE);

      const talonGroup = new THREE.Group();
      talonGroup.position.set(p2x, p2y, p2z);
      talonGroup.rotation.y = d.yaw;
      pawPad.add(talonGroup);

      const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.028 * scale, d.clawLen * 0.56 * scale, 6), clawBaseMat);
      baseCone.rotation.x = Math.PI * 0.44;
      baseCone.position.set(0, -0.002 * scale, d.clawLen * 0.24 * scale);
      addShell(talonGroup, baseCone);

      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.021 * scale, d.clawLen * 0.74 * scale, 6), clawMat);
      hookTip.rotation.x = Math.PI * 0.62;
      hookTip.position.set(0, -0.018 * scale, d.clawLen * 0.54 * scale);
      addShell(talonGroup, hookTip);
    }

    // Heavy Rear Anchor Dewclaw
    const hl1 = 0.082 * scale, hl2 = 0.060 * scale;
    const h0y = 0.006 * scale, h0z = -0.036 * scale;
    const h1y = 0.012 * scale, h1z = h0z - hl1;
    const h2y = -0.014 * scale, h2z = h1z - hl2;
    vb.fillCapsule(0, h0y / S_FINE, h0z / S_FINE, 0, h1y / S_FINE, h1z / S_FINE, 1.95 * scale, 1.95 * scale, C_GRANITE_DK);
    vb.fillCapsule(0, h1y / S_FINE, h1z / S_FINE, 0, h2y / S_FINE, h2z / S_FINE, 1.65 * scale, 1.65 * scale, C_SCALE);

    const rearTalon = new THREE.Group();
    rearTalon.position.set(0, h2y, h2z);
    pawPad.add(rearTalon);
    const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.088 * scale, 6), clawMat);
    rTip.rotation.x = -Math.PI * 0.60;
    rTip.position.set(0, -0.016 * scale, -0.044 * scale);
    addShell(rearTalon, rTip);

    addShell(pawPad, vb.buildMesh(voxelMat, S_FINE));
  }

  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.27, 0.12, -0.02);
    chest.add(scapula);
    registerJoint(scapula, `${tag}肩胛`, 0.040);
    registerBone(chest, scapula);

    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.08, -0.17, 0.16);
    scapula.add(shoulder);
    registerJoint(shoulder, `${tag}肩`, 0.048);
    registerBone(scapula, shoulder);
    {
      const vb = new VoxelBuilder();
      // Massive boulder-armored upper foreleg & shoulder pauldron!
      vb.fillEllipsoid(sideSign * 1.4, 0.5, 0.5, 6.8, 6.8, 7.2, C_GRANITE);
      vb.fillCapsule(0, 2, 0, sideSign * 1.2, -11.5, -6.5, 7.0, 7.4, dragonLimbColor);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.028, -0.25, -0.14);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.042);
    registerBone(shoulder, elbow);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.1, -13.8, 3.0, 5.6, 5.8, dragonLimbColor);
      // Armored forearm rock-gauntlet ridge
      vb.fillEllipsoid(sideSign * 2.4, -5.5, -1.8, 3.2, 5.4, 3.6, C_GRANITE_DK);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.025, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.036);
    registerBone(elbow, wrist);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, 0, -5.8, 2.5, 4.6, 4.8, C_GRANITE_DK);
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}重爪掌`, 0.032);
    registerBone(wrist, pawPad);
    addDiggingClaws(pawPad, 1.20);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.25);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}掘爪尖`, 0.022);
    registerBone(pawPad, toeTip);

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.27 };
  }

  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.32, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.050);
    registerBone(pelvis, hip);
    {
      const vb = new VoxelBuilder();
      // Colossal armored earth-drake thigh
      vb.fillEllipsoid(sideSign * 1.6, -3.5, 1.5, 9.2, 10.6, 10.6, dragonLimbColor);
      vb.fillCapsule(0, 2, 0, sideSign * 1.8, -11.8, 5.8, 8.0, 8.8, dragonLimbColor);
      vb.fillEllipsoid(sideSign * 4.5, -1.0, 1.0, 4.2, 5.8, 5.6, C_GRANITE);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.042, -0.26, 0.13);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.044);
    registerBone(hip, knee);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.8, -11.4, -7.8, 6.2, 6.6, dragonLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.040, -0.25, -0.18);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節`, 0.040);
    registerBone(knee, hock);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.8, 4.8, 5.2, C_GRANITE_DK);
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.09);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後爪掌`, 0.034);
    registerBone(hock, pawPad);
    addDiggingClaws(pawPad, 1.28);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.27);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}後爪尖`, 0.022);
    registerBone(pawPad, toeTip);

    return { hip, knee, hock, pawPad, toeTip };
  }

  const legFL = buildForeleg( 1, '左前');
  const legFR = buildForeleg(-1, '右前');
  const legHL = buildHindleg( 1, '左後');
  const legHR = buildHindleg(-1, '右後');

  // === 8. 8-SEGMENT HEAVY ARMORED TAIL WITH MASSIVE SPIKED WRECKING-BALL CLUB! ===
  const tailSegs = [];
  let tailParent = pelvis;
  const tailOffsets = [
    [0,  0.02, -0.22],
    [0, -0.01, -0.27],
    [0, -0.02, -0.27],
    [0, -0.01, -0.26],
    [0,  0.00, -0.25],
    [0,  0.01, -0.24],
    [0,  0.02, -0.23],
    [0,  0.03, -0.22],
  ];
  const tailRadii = [9.8, 8.6, 7.6, 6.6, 5.8, 5.2, 4.8, 4.4];
  for (let i = 0; i < 8; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `岩尾${i + 1}`, 0.038 - i * 0.002);
    registerBone(tailParent, tp);
    const vb = new VoxelBuilder();
    const r = tailRadii[i] * FINE_K;
    const capLen = -13.2 * FINE_K;
    vb.fillCapsule(0, 0, 0, 0, -0.3 * FINE_K, capLen, r, r * 1.08, (x, y, z, t) => {
      if (y / FINE_K < -tailRadii[i] * 0.42) return C_BELLY_SH;
      if (Math.abs(Math.floor(z / (4.2 * FINE_K))) % 2 === 0 && y > 0) return C_GRANITE;
      return C_SCALE;
    });
    // Dorsal Boulder Plates along tail
    const spH = (3.4 - i * 0.16) * FINE_K;
    vb.fillEllipsoid(0, r * 0.88, -6.2 * FINE_K, 2.6 * FINE_K, spH, 3.4 * FINE_K, (x, y) => (y > r * 0.88 + spH * 0.35 ? C_AMBER : C_GRANITE_DK));

    // MASSIVE SPIKED WRECKING-BALL CLUB ON THE LAST SEGMENT!
    if (i === 7) {
      const clubZ = -18.5 * FINE_K;
      vb.fillEllipsoid(0, 1.2 * FINE_K, clubZ, 11.2 * FINE_K, 9.8 * FINE_K, 12.0 * FINE_K, (x, y, z, dx, dy, dz) => {
        if (Math.abs(dx) < 0.25 && dy > 0.55) return C_AMBER_LT;
        if (Math.abs(dx) > 0.72 || Math.abs(dz) > 0.72) return C_GRANITE;
        return ((Math.floor(x * 0.5) + Math.floor(y * 0.5) + Math.floor(z * 0.5)) % 2 === 0) ? C_GRANITE_DK : C_SCALE_DK;
      });
      // Heavy Spikes protruding radially from the wrecking-ball mace!
      const spikeDirs = [
        [ 1,  0.2,  0.0], [-1,  0.2,  0.0],
        [ 0,  1.0,  0.0], [ 0, -0.9,  0.0],
        [ 0,  0.2, -1.0],
        [ 0.7,  0.7, -0.4], [-0.7,  0.7, -0.4],
        [ 0.7, -0.5, -0.4], [-0.7, -0.5, -0.4],
      ];
      for (const [sx, sy, sz] of spikeDirs) {
        const bx = sx * 9.0 * FINE_K, by = (1.2 + sy * 8.2) * FINE_K, bz = clubZ + sz * 9.5 * FINE_K;
        const tx = sx * 16.5 * FINE_K, ty = (1.2 + sy * 15.0) * FINE_K, tz = clubZ + sz * 17.5 * FINE_K;
        vb.fillCapsule(bx, by, bz, tx, ty, tz, 2.2 * FINE_K, 2.2 * FINE_K, (x, y, z, t) => (t > 0.55 ? C_AMBER_LT : C_HORN));
      }
    }
    addShell(tp, vb.buildMesh(voxelMat, S_FINE));
    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.04, -0.42);
  tailParent.add(tailTip);
  registerJoint(tailTip, '巨鎚尾球', 0.032);
  registerBone(tailParent, tailTip);

  // === 8A. 🛞 WHEEL-ROLL & SLAM VFX (Flying Kicked-Up 3D Rock Chunks + Billowing Dust Clouds + Tectonic Impact Ring!) ===
  const rollVfxGroup = new THREE.Group();
  rollVfxGroup.visible = false;
  root.add(rollVfxGroup);

  function makeDustTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const blobs = [[64, 64, 46, 0.72], [44, 54, 32, 0.52], [82, 58, 30, 0.50], [56, 82, 32, 0.46], [72, 42, 28, 0.44]];
    for (const [bx, by, br, a] of blobs) {
      const rg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      rg.addColorStop(0.0, `rgba(214, 180, 133, ${a})`);
      rg.addColorStop(0.55, `rgba(148, 110, 74, ${a * 0.55})`);
      rg.addColorStop(1.0, 'rgba(68, 48, 34, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const dustTex = makeDustTexture();

  const rockChunkGeo = new THREE.DodecahedronGeometry(0.095, 0);
  const rockChunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.88, metalness: 0.08 });
  const amberChunkMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xb45309, emissiveIntensity: 0.55, roughness: 0.35 });

  const kickedRocks = Array.from({ length: 36 }, (_, i) => {
    const m = new THREE.Mesh(rockChunkGeo, i % 5 === 0 ? amberChunkMat : rockChunkMat);
    m.castShadow = true;
    rollVfxGroup.add(m);
    return {
      mesh: m,
      seed: i / 36,
      xOff: ((i % 9) - 4) * 0.24 + ((i * 17) % 10 - 5) * 0.03,
      vx: ((i % 7) - 3) * 0.42,
      vy: 1.8 + (i % 5) * 0.55,
      vz: -(2.6 + (i % 6) * 0.58),
      sx: 0.65 + (i % 4) * 0.32,
      sy: 0.55 + ((i + 1) % 4) * 0.28,
      sz: 0.65 + ((i + 2) % 4) * 0.30,
      spin: (i % 2 === 0 ? 1 : -1) * (6.5 + (i % 5) * 2.2),
    };
  });

  const dustClouds = Array.from({ length: 28 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: dustTex, color: 0xe6c79c, transparent: true, opacity: 0.65, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    rollVfxGroup.add(sp);
    return {
      sprite: sp,
      seed: i / 28,
      xOff: ((i % 7) - 3) * 0.32,
      driftX: ((i % 5) - 2) * 0.35,
      rotSpd: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.4),
    };
  });

  // Expanding Tectonic Shockwave Ring (used during Slam & Wheel-Roll launch!)
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
  const shockRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 48), shockRingMat);
  shockRingMesh.rotation.x = -Math.PI * 0.5;
  shockRingMesh.position.y = 0.06;
  rollVfxGroup.add(shockRingMesh);

  // === 8A-2. 🌋 WHEEL-ROLL TERRAIN DEFORMATION & GROUND FISSURES (地形變化＋地裂!) ===
  const rollTerrainGroup = new THREE.Group();
  rollTerrainGroup.name = 'EarthDragonRollTerrain';
  rollTerrainGroup.visible = false;
  root.add(rollTerrainGroup);

  function makeFissureCrackTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 1024;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 512, 1024);

    // Jagged main chasm polyline from z = -1.5 (top) to +5.5 (bottom)
    const pts = [];
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const y = 18 + u * 988;
      const jag = (i === 0 || i === segs) ? 0 : Math.sin(i * 2.7) * 34 + Math.cos(i * 5.3) * 18;
      pts.push([256 + jag, y]);
    }

    const strokePath = (points, color, width, blur = 0, blurColor = color) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'miter';
      if (blur > 0) { ctx.shadowColor = blurColor; ctx.shadowBlur = blur; }
      ctx.beginPath();
      points.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      ctx.restore();
    };

    // Outer scorched fractured basalt border
    strokePath(pts, 'rgba(26, 16, 10, 0.92)', 112, 24, '#0c0704');
    // Secondary branching lateral ground cracks
    for (let i = 2; i < segs - 1; i += 2) {
      const [bx, by] = pts[i];
      const side = (i % 4 === 0) ? 1 : -1;
      const len = 72 + (i % 3) * 34;
      const branch = [
        [bx, by],
        [bx + side * len * 0.45, by + (i % 3 - 1) * 24],
        [bx + side * len, by + (i % 2 === 0 ? 32 : -26)],
      ];
      strokePath(branch, 'rgba(20, 12, 7, 0.92)', 26, 8, '#090503');
      strokePath(branch, 'rgba(217, 119, 6, 0.85)', 8, 12, '#f59e0b');
      strokePath(branch, 'rgba(254, 243, 199, 0.85)', 2.8, 6, '#fbbf24');
    }

    // Deep pitch-dark rift interior
    strokePath(pts, 'rgba(10, 5, 3, 0.98)', 64, 10, '#000000');
    // Glowing molten amber/magma depth inside the fissure!
    strokePath(pts, 'rgba(180, 62, 10, 0.94)', 36, 20, '#ea580c');
    strokePath(pts, 'rgba(245, 158, 11, 0.98)', 18, 16, '#fbbf24');
    strokePath(pts, 'rgba(255, 251, 235, 0.96)', 6.5, 10, '#fef08a');

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const fissureTex = makeFissureCrackTexture();
  const fissureMat = new THREE.MeshBasicMaterial({
    map: fissureTex, transparent: true, opacity: 0.96, depthWrite: false, side: THREE.DoubleSide,
  });
  // Main jagged ground fissure spanning z = -1.5 .. +5.5 (length 7.0m, centered at z = +2.0)
  const fissurePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 7.0), fissureMat);
  fissurePlane.rotation.x = -Math.PI * 0.5;
  fissurePlane.position.set(0, 0.032, 2.0);
  rollTerrainGroup.add(fissurePlane);

  // Additive pulsing magma-glow core strip along the fissure depth
  const fissureGlowMat = new THREE.MeshBasicMaterial({
    map: fissureTex, color: 0xffb347, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const fissureGlowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7.0), fissureGlowMat);
  fissureGlowPlane.rotation.x = -Math.PI * 0.5;
  fissureGlowPlane.position.set(0, 0.042, 2.0);
  rollTerrainGroup.add(fissureGlowPlane);

  // 18 Upheaved Jagged Tilted Terrain Slabs / Rock-Rift Plates flanking both sides of the crack (z = -1.5 .. +5.5)!
  const riftSlabGeo = new THREE.CylinderGeometry(0.32, 0.52, 0.46, 5);
  const riftSlabMat = new THREE.MeshStandardMaterial({ color: 0x4b3a2e, roughness: 0.90, metalness: 0.08 });
  const riftSlabDarkMat = new THREE.MeshStandardMaterial({ color: 0x352921, roughness: 0.92, metalness: 0.06 });
  const riftMagmaEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.95, roughness: 0.30,
  });

  const upheavedSlabs = Array.from({ length: 18 }, (_, i) => {
    const side = (i % 2 === 0) ? 1 : -1;
    const row = Math.floor(i / 2); // 0..8 along z = -1.5 .. +5.5
    const u = row / 8;
    const zPos = -1.35 + u * 6.70 + (side * 0.14);
    const xPos = side * (0.72 + (row % 3) * 0.18 + ((i * 7) % 5) * 0.04);

    const g = new THREE.Group();
    const mainSlab = new THREE.Mesh(riftSlabGeo, i % 3 === 0 ? riftSlabDarkMat : riftSlabMat);
    mainSlab.castShadow = true;
    mainSlab.receiveShadow = true;
    mainSlab.scale.set(1.15 + (i % 3) * 0.22, 0.65 + (i % 4) * 0.18, 1.35 + (i % 2) * 0.25);
    g.add(mainSlab);

    // Jagged secondary rock shard + glowing magma fracture lip on the crack-facing edge
    const shard = new THREE.Mesh(rockChunkGeo, riftSlabDarkMat);
    shard.castShadow = true;
    shard.position.set(-side * 0.22, 0.14, 0.08);
    shard.scale.set(2.4, 1.5, 2.8);
    shard.rotation.set(0.3, i * 0.8, -side * 0.4);
    g.add(shard);

    const magmaLip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.68), riftMagmaEdgeMat);
    magmaLip.position.set(-side * 0.34, -0.06, 0);
    g.add(magmaLip);

    g.position.set(xPos, -0.55, zPos);
    rollTerrainGroup.add(g);

    return {
      group: g,
      side,
      xPos,
      zPos,
      targetY: 0.12 + (i % 4) * 0.065,
      tiltZ: -side * (0.42 + (i % 3) * 0.14),
      tiltX: ((i % 5) - 2) * 0.11,
      yaw: side * (0.18 + (i % 4) * 0.12),
      delay: 0.30 + u * 0.85,
      seed: i * 1.37,
    };
  });

  // === 8B. 🪨 GROUND TECTONIC SUMMONING CIRCLE + RISING ROCK-PILLAR SHOCKWAVES + 14 CLAY GOLEMS (土人) + 6 COLOSSAL STONE TITANS (石像巨神兵)! ===
  const summonGroup = new THREE.Group();
  summonGroup.visible = false;
  root.add(summonGroup);

  function makeEarthSummonCircleTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 248);
    if (isInner) {
      bg.addColorStop(0.00, 'rgba(255, 243, 199, 0.85)');
      bg.addColorStop(0.32, 'rgba(245, 158, 11, 0.58)');
      bg.addColorStop(0.72, 'rgba(180, 83, 9, 0.24)');
      bg.addColorStop(1.00, 'rgba(69, 26, 3, 0.0)');
    } else {
      bg.addColorStop(0.00, 'rgba(217, 119, 6, 0.14)');
      bg.addColorStop(0.68, 'rgba(180, 83, 9, 0.30)');
      bg.addColorStop(0.92, 'rgba(251, 191, 36, 0.55)');
      bg.addColorStop(1.00, 'rgba(69, 26, 3, 0.0)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#fef3c7' : '#f59e0b';
    ctx.shadowColor = '#d97706';
    ctx.shadowBlur = 18;

    if (!isInner) {
      for (const [r, lw] of [[236, 7], [218, 3.5], [170, 4.5]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 8-pointed tectonic monolith octagon & fault lines
      ctx.lineWidth = 4.5;
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const a = rot + (i * Math.PI) / 2;
          const x = cx + Math.cos(a) * 218, y = cy + Math.sin(a) * 218;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const runes = ['⛰','ᛟ','ᛏ','ᛞ','⛰','ᛉ','ᛈ','ᛒ','⛰','ᚱ','ᚷ','ᚦ','⛰','ᚺ','ᚾ','ᛁ','⛰','ᛊ','ᛚ','ᛗ'];
      for (let i = 0; i < runes.length; i++) {
        const a = (i / runes.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(runes[i], 0, 0);
        ctx.restore();
      }
    } else {
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(cx, cy, 136, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
        ctx.lineTo(cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Horizontal Ground Tectonic Summoning Circle (y = 0.05)
  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 0.05, 0.25);
  circlePivot.rotation.x = -Math.PI * 0.5;
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeEarthSummonCircleTexture(false), transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeEarthSummonCircleTexture(true), transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), innerCircleMat);
  innerCircleMesh.position.z = 0.03;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0xf59e0b, 0, 16.0);
  summonLight.position.set(0, 1.8, 0.4);
  summonGroup.add(summonLight);

  // Rising Rock-Pillar Shockwaves around the Tectonic Circle!
  const pillarGroup = new THREE.Group();
  pillarGroup.position.set(0, 0, 0.25);
  summonGroup.add(pillarGroup);

  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.34, 1.35, 6);
  pillarGeo.translate(0, 0.675, 0);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.85, metalness: 0.12 });
  const pillarRuneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.85, roughness: 0.25 });

  const rockPillars = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const ringR = i % 2 === 0 ? 2.85 : 4.25;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * ringR, 0, Math.sin(a) * ringR);
    g.rotation.set((i % 2 === 0 ? 1 : -1) * 0.14, a, (i % 3 - 1) * 0.12);
    const shaft = new THREE.Mesh(pillarGeo, pillarMat);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pillarRuneMat);
    cap.position.y = 1.38;
    cap.scale.set(0.9, 1.6, 0.9);
    g.add(shaft, cap);
    pillarGroup.add(g);
    return { group: g, delay: (i % 2) * 0.35 + (i / 16) * 0.45, maxH: 0.72 + (i % 4) * 0.28 };
  });

  // Expanding Tectonic Ground Shockwave Ring inside summonGroup
  const summonWaveMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
  const summonWaveMesh = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 56), summonWaveMat);
  summonWaveMesh.rotation.x = -Math.PI * 0.5;
  summonWaveMesh.position.set(0, 0.07, 0.25);
  summonGroup.add(summonWaveMesh);

  // Stage 1 Ground-Breakout Earth Shards (erupting around the ascending Summoning Circle!)
  const circleShards = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r = 1.65 + (i % 4) * 0.68;
    const m = new THREE.Mesh(rockChunkGeo, i % 4 === 0 ? amberChunkMat : rockChunkMat);
    m.castShadow = true;
    m.visible = false;
    summonGroup.add(m);
    return {
      mesh: m,
      ang: a,
      r,
      hMax: 0.55 + (i % 5) * 0.24,
      sx: 0.95 + (i % 3) * 0.35,
      sy: 0.85 + (i % 4) * 0.32,
      sz: 0.95 + ((i + 1) % 3) * 0.32,
      spin: (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 4) * 1.1),
      phase: (i % 6) * 0.14,
    };
  });

  // === Stage 4: 石筍成盾 (Stalagmite Shield Wall — 14 Massive Jagged Interlocking 3D Stone Stalagmites with Glowing Amber Mineral Veins!) ===
  const stalagmiteWallGroup = new THREE.Group();
  stalagmiteWallGroup.name = 'StalagmiteShieldWall';
  stalagmiteWallGroup.position.set(0, 0, 0.25);
  summonGroup.add(stalagmiteWallGroup);

  const stalagmiteMat = new THREE.MeshStandardMaterial({ color: 0x473c35, roughness: 0.86, metalness: 0.12 });
  const stalagmiteDarkMat = new THREE.MeshStandardMaterial({ color: 0x2f2722, roughness: 0.90, metalness: 0.10 });
  const stalagmiteVeinMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.95, roughness: 0.24, metalness: 0.25,
  });

  const stalagmiteMainGeo = new THREE.CylinderGeometry(0.04, 0.36, 2.25, 5);
  stalagmiteMainGeo.translate(0, 1.125, 0);
  const stalagmiteSideGeo = new THREE.CylinderGeometry(0.03, 0.24, 1.38, 5);
  stalagmiteSideGeo.translate(0, 0.69, 0);
  const stalagmiteVeinGeo = new THREE.OctahedronGeometry(0.11, 0);

  const stalagmites = Array.from({ length: 14 }, (_, i) => {
    // Protective fortress arc (~240 deg) around the front (+Z) & flanks (±X) of the Earth Dragon, radius ≈ 2.6m!
    const u = i / 13; // 0..1 from right flank -> front -> left flank
    const arcAng = THREE.MathUtils.lerp(-Math.PI * 0.66, Math.PI * 0.66, u);
    const radius = 2.52 + (i % 2) * 0.18;
    const px = Math.sin(arcAng) * radius;
    const pz = Math.cos(arcAng) * radius;

    const g = new THREE.Group();
    g.position.set(px, -2.5, pz);
    // Face outward along the fortress arc normal
    g.rotation.y = arcAng;
    g.visible = false;

    const hScale = 0.88 + (i % 3) * 0.16 + (1 - Math.abs(u - 0.5) * 2) * 0.18;
    // Main towering jagged stone stalagmite spire (tilted outward like an impenetrable fortress bulwark!)
    const mainSpire = new THREE.Mesh(stalagmiteMainGeo, i % 2 === 0 ? stalagmiteMat : stalagmiteDarkMat);
    mainSpire.castShadow = true;
    mainSpire.receiveShadow = true;
    mainSpire.scale.set(1.05 + (i % 3) * 0.12, hScale, 0.95 + (i % 2) * 0.16);
    mainSpire.rotation.set(0.16 + (i % 3) * 0.04, (i * 0.9) % Math.PI, ((i % 3) - 1) * 0.06);
    g.add(mainSpire);

    // Interlocking side buttress spikes so adjacent stalagmites form a solid continuous shield wall!
    for (const s of [-1, 1]) {
      const sideSpike = new THREE.Mesh(stalagmiteSideGeo, s > 0 ? stalagmiteDarkMat : stalagmiteMat);
      sideSpike.castShadow = true;
      sideSpike.receiveShadow = true;
      sideSpike.position.set(s * 0.28, 0, -0.05);
      sideSpike.scale.set(0.95, 0.72 + ((i + (s > 0 ? 1 : 0)) % 3) * 0.16, 0.92);
      sideSpike.rotation.set(0.22, s * 0.45, -s * 0.24);
      g.add(sideSpike);
    }

    // Glowing amber mineral veins running diagonally up the stone faces!
    for (let v = 0; v < 3; v++) {
      const vein = new THREE.Mesh(stalagmiteVeinGeo, stalagmiteVeinMat);
      const vy = 0.42 + v * 0.48 * hScale;
      const vz = 0.24 - v * 0.055;
      vein.position.set(((v % 2 === 0 ? 1 : -1) * 0.08), vy, vz);
      vein.scale.set(0.45, 2.35 - v * 0.35, 0.55);
      vein.rotation.set(0.18, 0.25 * (v - 1), (v % 2 === 0 ? 1 : -1) * 0.22);
      g.add(vein);
    }

    // Shattered base rock collar
    const baseRock = new THREE.Mesh(rockChunkGeo, stalagmiteDarkMat);
    baseRock.position.set(0, 0.12, 0.24);
    baseRock.scale.set(2.4, 1.3, 1.8);
    baseRock.rotation.set(0.3, i * 0.7, 0.2);
    g.add(baseRock);

    stalagmiteWallGroup.add(g);

    // Center-front erupts first, cascading rapidly outward to the flanks starting at t = 7.4s!
    const distFromCenter = Math.abs(u - 0.5) * 2; // 0 at center-front, 1 at flanks
    return {
      group: g,
      px,
      pz,
      delay: 7.4 + distFromCenter * 0.95 + (i % 2) * 0.08,
      seed: i * 2.13,
    };
  });

  // === Shared-Geometry Summoned Earth Army: 土人 (Clay/Earth Golems) & 石像巨神兵 (Colossal Stone Titans)! ===
  const earthArmyGeos = (() => {
    const S_ARM = 0.022;

    // 1. 🏺 土人 (Clay/Earth Golem — stocky mud/terracotta voxel humanoid with glowing amber eyes & heavy fists!)
    const C_CLAY_DK = 0x5c341d;
    const C_CLAY    = 0x9a5b32;
    const C_CLAY_LT = 0xb87344;
    const C_EYE_AMB = 0xfef08a;

    const gTorso = new VoxelBuilder();
    gTorso.fillBox(-5, 0, -4, 5, 10, 4, (x, y, z) => {
      if (y === 5 && Math.abs(x) <= 1 && z >= 3) return C_AMBER_LT; // small clay core glyph
      return ((x + y + z) % 3 === 0) ? C_CLAY_DK : ((y > 7) ? C_CLAY_LT : C_CLAY);
    });
    const gHead = new VoxelBuilder();
    gHead.fillBox(-4, 0, -4, 4, 7, 4, (x, y, z) => ((x + y) % 3 === 0 ? C_CLAY_DK : C_CLAY_LT));
    // Glowing amber eyes!
    gHead.set(-2, 4, 4, C_EYE_AMB); gHead.set(-1, 4, 4, C_AMBER_LT);
    gHead.set( 2, 4, 4, C_EYE_AMB); gHead.set( 1, 4, 4, C_AMBER_LT);
    const gArm = new VoxelBuilder();
    gArm.fillBox(-2, -10, -2, 2, 1, 2, (x, y) => (y < -6 ? C_CLAY_DK : C_CLAY));
    gArm.fillBox(-3, -12, -3, 3, -8, 3, C_CLAY_DK); // heavy clay fist!
    const gLeg = new VoxelBuilder();
    gLeg.fillBox(-2, -9, -2, 2, 0, 2, (x, y) => (y < -6 ? C_CLAY_DK : C_CLAY));

    // 2. 🗿 石像巨神兵 (Colossal Stone Titan — 2.2x taller ancient rune-carved granite colossus with broad shoulders & golden-amber core runes!)
    const C_STN_DK  = 0x292524;
    const C_STN     = 0x57534e;
    const C_STN_LT  = 0x78716c;
    const C_RUNE    = 0xfbbf24;

    const tTorso = new VoxelBuilder();
    // Broad monumental stone torso + massive armored shoulder pauldrons
    tTorso.fillBox(-9, 0, -6, 9, 17, 6, (x, y, z) => {
      // Glowing golden-amber core rune diamond on chest!
      if (z >= 5 && Math.abs(x) + Math.abs(y - 10) <= 3) return (Math.abs(x) + Math.abs(y - 10) <= 1) ? 0xfffbeb : C_RUNE;
      if (y === 4 && z >= 5 && Math.abs(x) <= 5) return C_AMBER;
      return ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) ? C_STN : C_STN_DK;
    });
    // Massive broad boulder shoulders
    for (const s of [-1, 1]) {
      tTorso.fillBox(s * 8, 13, -7, s * 14, 20, 7, (x, y, z) => {
        if (y === 17 && Math.abs(z) <= 2) return C_RUNE;
        return (y > 18) ? C_STN_LT : C_STN;
      });
    }
    const tHead = new VoxelBuilder();
    // Ancient monolith stone-crown head with glowing amber visor rune
    tHead.fillBox(-5, 0, -5, 5, 10, 5, (x, y, z) => {
      if (z >= 4 && y >= 4 && y <= 6 && Math.abs(x) <= 3) return (Math.abs(x) <= 1 ? 0xfffbeb : C_RUNE);
      if (y >= 9 && Math.abs(x) % 2 === 0) return C_STN_LT;
      return ((x + y) % 3 === 0) ? C_STN_DK : C_STN;
    });
    const tArm = new VoxelBuilder();
    // Massive slamming granite pillar arm & boulder fist with amber rune bands!
    tArm.fillBox(-4, -18, -4, 4, 2, 4, (x, y, z) => {
      if ((y === -6 || y === -13) && (Math.abs(x) >= 3 || Math.abs(z) >= 3)) return C_RUNE;
      return (y < -12) ? C_STN_DK : C_STN;
    });
    tArm.fillBox(-5, -22, -5, 5, -15, 5, (x, y, z) => (y === -18 && Math.abs(x) <= 2 ? C_AMBER_LT : C_STN_DK));
    const tLeg = new VoxelBuilder();
    tLeg.fillBox(-4, -16, -4, 4, 0, 4, (x, y) => (y === -8 ? C_AMBER : (y < -12 ? C_STN_DK : C_STN)));

    return {
      golem: {
        torso: gTorso.buildMesh(voxelMat, S_ARM).geometry,
        head:  gHead.buildMesh(voxelMat, S_ARM).geometry,
        arm:   gArm.buildMesh(voxelMat, S_ARM).geometry,
        leg:   gLeg.buildMesh(voxelMat, S_ARM).geometry,
      },
      titan: {
        torso: tTorso.buildMesh(voxelMat, S_ARM).geometry,
        head:  tHead.buildMesh(voxelMat, S_ARM).geometry,
        arm:   tArm.buildMesh(voxelMat, S_ARM).geometry,
        leg:   tLeg.buildMesh(voxelMat, S_ARM).geometry,
      },
    };
  })();

  function buildEarthUnit(kind) {
    const g = new THREE.Group();
    if (kind === 'golem') {
      // Stocky Clay Golem (~0.62m tall)
      const body = new THREE.Group();
      body.position.y = 0.22;
      g.add(body);
      const torsoMesh = new THREE.Mesh(earthArmyGeos.golem.torso, voxelMat);
      torsoMesh.castShadow = true; torsoMesh.receiveShadow = true;
      body.add(torsoMesh);

      const head = new THREE.Group(); head.position.set(0, 0.24, 0);
      const headMesh = new THREE.Mesh(earthArmyGeos.golem.head, voxelMat);
      headMesh.castShadow = true; head.add(headMesh); body.add(head);

      const armL = new THREE.Group(); armL.position.set( 0.16, 0.20, 0);
      const armLM = new THREE.Mesh(earthArmyGeos.golem.arm, voxelMat); armLM.castShadow = true; armL.add(armLM); body.add(armL);
      const armR = new THREE.Group(); armR.position.set(-0.16, 0.20, 0);
      const armRM = new THREE.Mesh(earthArmyGeos.golem.arm, voxelMat); armRM.castShadow = true; armR.add(armRM); body.add(armR);

      const legL = new THREE.Group(); legL.position.set( 0.07, 0.02, 0);
      const legLM = new THREE.Mesh(earthArmyGeos.golem.leg, voxelMat); legLM.castShadow = true; legL.add(legLM); body.add(legL);
      const legR = new THREE.Group(); legR.position.set(-0.07, 0.02, 0);
      const legRM = new THREE.Mesh(earthArmyGeos.golem.leg, voxelMat); legRM.castShadow = true; legR.add(legRM); body.add(legR);

      return { group: g, kind, body, head, armL, armR, legL, legR };
    }
    // Colossal Stone Titan (~1.42m tall = 2.2x+ taller than Clay Golem!)
    const body = new THREE.Group();
    body.position.y = 0.40;
    g.add(body);
    const torsoMesh = new THREE.Mesh(earthArmyGeos.titan.torso, voxelMat);
    torsoMesh.castShadow = true; torsoMesh.receiveShadow = true;
    body.add(torsoMesh);

    const head = new THREE.Group(); head.position.set(0, 0.42, 0);
    const headMesh = new THREE.Mesh(earthArmyGeos.titan.head, voxelMat); headMesh.castShadow = true; head.add(headMesh); body.add(head);

    const armL = new THREE.Group(); armL.position.set( 0.34, 0.36, 0);
    const armLM = new THREE.Mesh(earthArmyGeos.titan.arm, voxelMat); armLM.castShadow = true; armL.add(armLM); body.add(armL);
    const armR = new THREE.Group(); armR.position.set(-0.34, 0.36, 0);
    const armRM = new THREE.Mesh(earthArmyGeos.titan.arm, voxelMat); armRM.castShadow = true; armR.add(armRM); body.add(armR);

    const legL = new THREE.Group(); legL.position.set( 0.14, 0.02, 0);
    const legLM = new THREE.Mesh(earthArmyGeos.titan.leg, voxelMat); legLM.castShadow = true; legL.add(legLM); body.add(legL);
    const legR = new THREE.Group(); legR.position.set(-0.14, 0.02, 0);
    const legRM = new THREE.Mesh(earthArmyGeos.titan.leg, voxelMat); legRM.castShadow = true; legR.add(legRM); body.add(legR);

    // Glowing amber chest light halo on each Colossal Stone Titan
    const coreGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({
      color: 0xfbbf24, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    coreGlow.position.set(0, 0.22, 0.155);
    body.add(coreGlow);

    return { group: g, kind: 'titan', body, head, armL, armR, legL, legR };
  }

  // Exact Legion Composition: 14 土人 (Clay Golems) + 6 石像巨神兵 (Colossal Stone Titans) = 20 Units!
  const armyKinds = [
    ...Array(14).fill('golem'),
    ...Array(6).fill('titan'),
  ];
  let lastSummonRollT = 999;
  const earthArmy = armyKinds.map((kind) => {
    const u = buildEarthUnit(kind);
    u.group.visible = false;
    summonGroup.add(u.group);
    return { ...u, spec: {} };
  });

  function rollEarthArmy() {
    let gIdx = 0, tIdx = 0;
    for (let i = 0; i < earthArmy.length; i++) {
      const u = earthArmy[i];
      if (u.kind === 'golem') {
        // Stage 2 (t = 1.6 -> 4.8s): 14 Clay Golem foot-soldiers erupt FIRST and march forward!
        const a = (gIdx / 14) * Math.PI * 2 + (gIdx % 2) * 0.16;
        const rStart = 1.95 + (gIdx % 3) * 0.48;
        u.spec = {
          ang: a,
          rStart,
          marchSpd: 0.38 + (gIdx % 4) * 0.07,
          delay: 1.60 + gIdx * 0.17,
          sc: 0.92 + (gIdx % 3) * 0.10,
          ph: gIdx * 1.15,
        };
        gIdx++;
      } else {
        // Stage 3 (t = 4.5 -> 7.8s): 6 Colossal Stone Titans heave massively up BEHIND the foot-soldiers!
        const a = (tIdx / 6) * Math.PI * 2 + Math.PI / 6;
        const rStart = 3.15 + (tIdx % 2) * 0.35;
        u.spec = {
          ang: a,
          rStart,
          marchSpd: 0.18 + (tIdx % 2) * 0.04,
          delay: 4.50 + tIdx * 0.42,
          sc: 1.08 + (tIdx % 2) * 0.12, // already 2.2x+ taller via voxel geometry!
          ph: tIdx * 1.05,
        };
        tIdx++;
      }
    }
  }
  rollEarthArmy();

  // === 9. X-Ray Transparency & Live Skeleton Sync ===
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
  const PAW_PAD_H = 0.072;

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
    const desiredWristWorld = THREE.MathUtils.lerp(-0.06, 0.36, ls);
    leg.wrist.rotation.x = desiredWristWorld - forearmWorldPitch;
    const wristWorldPitch = forearmWorldPitch + leg.wrist.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-wristWorldPitch, 0.28, ls);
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
    const desiredHockWorld = THREE.MathUtils.lerp(0.04, -0.32, ls);
    leg.hock.rotation.x = desiredHockWorld - shinWorldPitch;
    const hockWorldPitch = shinWorldPitch + leg.hock.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-hockWorldPitch, 0.26, ls);
  }

  function poseDrakeNeck({ basePitch = -0.10, sCurve = 0.22, yaw = 0, wavePhase = 0, waveAmp = 0.04, stretch = 0, headLevel = 0.85, headTilt = 0 }) {
    const ext = 1 - THREE.MathUtils.clamp(stretch, 0, 1);
    const w1 = Math.sin(wavePhase) * waveAmp;
    const w2 = Math.sin(wavePhase - 0.7) * waveAmp;
    const w3 = Math.sin(wavePhase - 1.4) * waveAmp;
    const w4 = Math.sin(wavePhase - 2.1) * waveAmp;
    neck1.rotation.set(basePitch * ext + w1, yaw * 0.22, 0);
    neck2.rotation.set(-sCurve * 0.75 * ext + w2, yaw * 0.28, 0);
    neck3.rotation.set( sCurve * 1.05 * ext + w3, yaw * 0.28, 0);
    neck4.rotation.set( sCurve * 0.50 * ext + w4, yaw * 0.22, 0);
    const totalNeckPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
      + neck1.rotation.x + neck2.rotation.x + neck3.rotation.x + neck4.rotation.x;
    headPivot.rotation.set(-totalNeckPitch * headLevel, yaw * 0.18, headTilt);
  }

  function updateDebrisVfx(t, intensity, zBias = 0, radialMode = false) {
    if (intensity <= 0.01) {
      rollVfxGroup.visible = false;
      return;
    }
    rollVfxGroup.visible = true;
    for (const rk of kickedRocks) {
      const u = (t * 1.65 + rk.seed) % 1.0;
      if (radialMode) {
        const a = rk.seed * Math.PI * 2;
        const r = 0.5 + u * 3.4 * intensity;
        const y = Math.max(0.06, 0.12 + u * rk.vy * 1.25 - 3.6 * u * u);
        rk.mesh.position.set(Math.cos(a) * r, y, zBias + Math.sin(a) * r);
      } else {
        const y = Math.max(0.06, 0.08 + u * rk.vy * 1.15 - 3.4 * u * u);
        rk.mesh.position.set(rk.xOff + rk.vx * u, y, zBias - 0.25 + rk.vz * u);
      }
      rk.mesh.rotation.set(t * rk.spin, t * rk.spin * 0.7, rk.seed * 6);
      const sc = Math.sin(u * Math.PI) * intensity;
      rk.mesh.scale.set(rk.sx * sc, rk.sy * sc, rk.sz * sc);
    }
    for (const dc of dustClouds) {
      const u = (t * 1.35 + dc.seed) % 1.0;
      if (radialMode) {
        const a = dc.seed * Math.PI * 2 + 0.3;
        const r = 0.6 + u * 3.6 * intensity;
        dc.sprite.position.set(Math.cos(a) * r, 0.25 + u * 0.95, zBias + Math.sin(a) * r);
      } else {
        dc.sprite.position.set(dc.xOff + dc.driftX * u, 0.22 + u * 1.15, zBias - 0.45 - u * 3.2);
      }
      const sz = (0.45 + u * 1.35) * intensity;
      dc.sprite.scale.set(sz, sz, 1);
      dc.sprite.material.rotation = dc.seed * 6 + t * dc.rotSpd;
      dc.sprite.material.opacity = Math.sin(u * Math.PI) * 0.58 * intensity;
    }
  }

  let nextBlinkAt = 2.8, blinkStartAt = -99;

  // === 11. 9 Grounded Earth Dragon Action Modes (ZERO Flight Modes, ZERO Mouth Breath!) ===
  function animate(t, mode = 'idle') {
    bodyPivot.position.set(0, 0.78, 0);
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

    fireGroup.visible = false; // ALWAYS OFF — Earth Dragon has NO breath/jet attack!
    tonguePivot.visible = false;
    rollVfxGroup.visible = false;
    rollTerrainGroup.visible = false;
    shockRingMat.opacity = 0;
    summonGroup.visible = false;
    summonLight.intensity = 0;

    const FRONT_BASE_Z = 0.60;
    const HIND_BASE_Z  = -0.45;
    let usedIK = false;
    let skipGroundLock = false;
    let skipTailFloorGuard = false;
    let forceLidClose = 0;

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
      const b = Math.sin(t * 1.55);
      bodyPivot.position.y = 0.78 + b * 0.016;
      poseDrakeNeck({
        basePitch: -0.10, sCurve: 0.24,
        yaw: Math.sin(t * 0.50) * 0.38 + Math.sin(t * 1.15) * 0.10,
        wavePhase: t * 1.55, waveAmp: 0.025, stretch: 0, headLevel: 0.88,
        headTilt: Math.sin(t * 0.50) * 0.06,
      });
      jawPivot.rotation.x = 0.03 + Math.max(0, b) * 0.04;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.08 : (i < 4 ? 0.04 : 0.10 + (i - 4) * 0.025);
        tp.rotation.set(curlPitch, Math.sin(t * 1.45 - i * 0.44) * (0.10 + i * 0.036), 0);
      });
    } else if (mode === 'walk') {
      usedIK = true;
      const w = t * 3.4;
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.34;
        const su = swing ? u / 0.34 : (u - 0.34) / 0.66;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.22, 0.22, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.22, -0.22, su);
        return { dy: lift * 0.15, dz, lift };
      };
      const fl = step(w), hr = step(w + 0.28), fr = step(w + Math.PI), hl = step(w + Math.PI + 0.28);
      bodyPivot.position.set(Math.sin(w) * 0.045, 0.76 + Math.abs(Math.sin(w)) * 0.032, 0);
      lumbarRear2.rotation.y  = Math.sin(w + 0.5) * 0.08;
      lumbarRear1.rotation.y  = Math.sin(w + 0.2) * 0.08;
      midSpine.rotation.y     = Math.sin(w) * 0.08;
      lumbarFront1.rotation.y = Math.sin(w - 0.3) * 0.08;
      lumbarFront2.rotation.y = Math.sin(w - 0.6) * 0.08;
      chest.rotation.set(0.05, -Math.sin(w) * 0.07, Math.sin(w) * 0.05);
      pelvis.rotation.set(0, Math.sin(w) * 0.09, -Math.sin(w) * 0.05);
      poseDrakeNeck({
        basePitch: -0.06, sCurve: 0.24 + Math.sin(w * 2) * 0.05,
        yaw: -Math.sin(w) * 0.14, wavePhase: w * 2, waveAmp: 0.035, stretch: 0.15, headLevel: 0.92,
      });
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.05 : (i < 4 ? 0.04 : 0.09);
        tp.rotation.set(curlPitch, Math.sin(w - i * 0.50) * (0.14 + i * 0.042), 0);
      });
    } else if (mode === 'charge') {
      // 🦏 Low-Slung Horn-Ramming Juggernaut Charge!
      usedIK = true;
      const w = t * 8.2;
      const bound = Math.sin(w);
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.44;
        const su = swing ? u / 0.44 : (u - 0.44) / 0.56;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.32, 0.34, su) : THREE.MathUtils.lerp(0.34, -0.32, su);
        return { dy: lift * 0.22, dz, lift };
      };
      const fl = step(w), fr = step(w + 0.45), hl = step(w + Math.PI), hr = step(w + Math.PI + 0.45);
      bodyPivot.position.set(0, 0.72 + Math.abs(bound) * 0.07, Math.sin(w * 0.5) * 0.10);
      bodyPivot.rotation.set(0.16 + bound * 0.07, 0, Math.sin(w) * 0.04);
      lumbarFront1.rotation.x = bound * 0.06;
      lumbarRear1.rotation.x  = -bound * 0.06;
      // Head lowered like a charging armored rhino/battering ram!
      poseDrakeNeck({
        basePitch: 0.28, sCurve: 0.08, yaw: Math.sin(w * 0.5) * 0.08,
        wavePhase: w, waveAmp: 0.025, stretch: 0.85, headLevel: 0.45,
      });
      jawPivot.rotation.x = 0.22 + Math.max(0, bound) * 0.18;
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      tailSegs.forEach((tp, i) => tp.rotation.set(0.06 + Math.sin(w - i * 0.4) * 0.05, Math.sin(w - i * 0.5) * 0.12, 0));
      updateDebrisVfx(t, 0.85, -0.2, false);
    } else if (mode === 'roll' || mode === 'breath') {
      // 🛞 巨輪翻滾衝鋒 (Wheel-Roll Juggernaut Charge Attack — curls tightly into an armored boulder wheel & spins rapidly forward around X-axis!)
      skipGroundLock = true;
      skipTailFloorGuard = true;
      const curlP = THREE.MathUtils.smoothstep(t, 0.0, 0.65);
      const spinT = Math.max(0, t - 0.50);
      const ramp  = THREE.MathUtils.smoothstep(spinT, 0.0, 0.55);
      // Forward spin around X-axis (positive X rotation rolls top forward toward +Z like a real wheel!)
      const spinAngle = spinT * (11.5 * ramp + 2.5 * (1 - ramp));
      // Dynamic forward surge tread motion so the rolling boulder feels alive and relentless
      const surgeZ = Math.sin(spinT * 1.45) * 0.55 * ramp;
      const hopY = Math.abs(Math.sin(spinAngle * 2.0)) * 0.045 * ramp;

      bodyPivot.position.set(0, THREE.MathUtils.lerp(0.78, 0.76, curlP) + hopY, surgeZ);
      bodyPivot.rotation.set(spinAngle, 0, Math.sin(spinT * 6.0) * 0.035 * ramp);

      // Curl all 6 spine segments tightly inward into a compact boulder wheel!
      midSpine.rotation.x     = 0.38 * curlP;
      lumbarFront1.rotation.x = 0.40 * curlP;
      lumbarFront2.rotation.x = 0.42 * curlP;
      chest.rotation.x        = 0.44 * curlP;
      lumbarRear1.rotation.x  = -0.38 * curlP;
      lumbarRear2.rotation.x  = -0.42 * curlP;
      pelvis.rotation.x       = -0.44 * curlP;

      // Tuck heavy neck & horned head tightly inside the armored boulder wheel!
      neck1.rotation.set(0.46 * curlP, 0, 0);
      neck2.rotation.set(0.44 * curlP, 0, 0);
      neck3.rotation.set(0.40 * curlP, 0, 0);
      neck4.rotation.set(0.36 * curlP, 0, 0);
      headPivot.rotation.set(0.34 * curlP, 0, 0);
      jawPivot.rotation.x = 0.04;

      // Fold all 4 thick armored legs tightly against the wheel flanks!
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.scapula.rotation.set(0.25 * curlP, 0, -side * 0.14 * curlP);
        l.shoulder.rotation.set(1.05 * curlP, 0, -side * 0.18 * curlP);
        l.elbow.rotation.set(-1.75 * curlP, 0, 0);
        l.wrist.rotation.set(0.75 * curlP, 0, 0);
        l.pawPad.rotation.set(0.40 * curlP, 0, 0);
      }
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-1.18 * curlP, 0, -side * 0.14 * curlP);
        l.knee.rotation.set(1.85 * curlP, 0, 0);
        l.hock.rotation.set(-1.15 * curlP, 0, 0);
        l.pawPad.rotation.set(0.45 * curlP, 0, 0);
      }

      // Wrap the 8-segment spiked wrecking-ball tail tightly around the wheel circumference!
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(-0.46 * curlP, 0, 0);
      });

      // Flying kicked-up 3D rock chunks & dust clouds racing behind the rolling boulder wheel!
      updateDebrisVfx(t, ramp * 1.15, surgeZ, false);
      if (ramp > 0.1) {
        const ringU = (spinT * 1.8) % 1.0;
        shockRingMesh.position.set(0, 0.06, surgeZ);
        shockRingMesh.scale.setScalar(0.5 + ringU * 2.2);
        shockRingMat.opacity = (1 - ringU) * 0.45 * ramp;
      }

      // 🌋 Terrain Deformation & Ground Fissures (地形變化＋地裂 along z = -1.5 .. +5.5!)
      rollTerrainGroup.visible = true;
      const riftOpen = THREE.MathUtils.smoothstep(t, 0.25, 1.35);
      const riftPulse = 0.5 + 0.5 * Math.sin(t * 7.5);
      fissurePlane.scale.set(0.18 + riftOpen * 0.82, Math.max(0.05, riftOpen), 1);
      fissurePlane.position.z = THREE.MathUtils.lerp(-0.2, 2.0, riftOpen);
      fissureMat.opacity = riftOpen * 0.96;
      fissureGlowPlane.scale.set(0.22 + riftOpen * (0.78 + riftPulse * 0.12), Math.max(0.05, riftOpen), 1);
      fissureGlowPlane.position.z = fissurePlane.position.z;
      fissureGlowMat.opacity = riftOpen * (0.55 + riftPulse * 0.38);
      riftMagmaEdgeMat.emissiveIntensity = 0.75 + riftPulse * 0.85;

      for (const sl of upheavedSlabs) {
        const heave = THREE.MathUtils.smoothstep(t - sl.delay, 0, 0.55);
        sl.group.visible = heave > 0.01;
        if (!sl.group.visible) continue;
        const jitter = (heave < 0.98 ? 0.045 : 0.012 * ramp) * Math.sin(t * 48 + sl.seed);
        const yUp = THREE.MathUtils.lerp(-0.55, sl.targetY, heave) + jitter;
        sl.group.position.set(sl.xPos + sl.side * heave * 0.08, yUp, sl.zPos);
        sl.group.rotation.set(sl.tiltX * heave, sl.yaw, sl.tiltZ * heave + jitter * 0.6);
      }
    } else if (mode === 'slam') {
      // 💥 震地猛擊 (Earthquake Ground Slam — rears up high -> crashes forelegs & tail club into the floor with shockwave & erupting boulders!)
      const cyc = (t % 3.2) / 3.2;
      const rearUp = THREE.MathUtils.smoothstep(cyc, 0.0, 0.36) * (1 - THREE.MathUtils.smoothstep(cyc, 0.40, 0.50));
      const impact = THREE.MathUtils.smoothstep(cyc, 0.48, 0.53) * (1 - THREE.MathUtils.smoothstep(cyc, 0.56, 0.92));
      const shake  = impact * Math.sin(t * 58) * 0.04;

      if (rearUp > 0.05) {
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.78, 1.16, rearUp), -0.10 * rearUp);
        bodyPivot.rotation.set(-0.92 * rearUp, 0, 0);
        poseDrakeNeck({ basePitch: 0.18 * rearUp, sCurve: 0.25, stretch: 0.25 * rearUp, headLevel: 0.70 });
        jawPivot.rotation.x = 0.55 * rearUp;
        for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
          l.shoulder.rotation.set(-0.62 * rearUp, 0, side * 0.24 * rearUp);
          l.elbow.rotation.set(-0.75 * rearUp, 0, 0);
          l.wrist.rotation.set(0.32 * rearUp, 0, 0);
        }
        for (const l of [legHL, legHR]) {
          l.hip.rotation.x = 0.58 * rearUp; l.knee.rotation.x = 0.48 * rearUp; l.hock.rotation.x = -0.34 * rearUp; levelHindFlat(l);
        }
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.38 * rearUp : 0.10 * rearUp, Math.sin(t * 3 - i * 0.4) * 0.10, 0));
      } else {
        usedIK = true;
        bodyPivot.position.set(shake, 0.78 - impact * 0.18, 0.12 * impact);
        bodyPivot.rotation.set(0.18 * impact, 0, shake * 0.8);
        poseDrakeNeck({ basePitch: 0.22 * impact - 0.10 * (1 - impact), sCurve: 0.20, stretch: 0.55 * impact, headLevel: 0.75 });
        jawPivot.rotation.x = 0.42 * impact;
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.14 * impact, 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.14 * impact, 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.06 * impact, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.06 * impact, 0);
        tailSegs.forEach((tp, i) => tp.rotation.set(-0.04, Math.sin(t * 6 - i * 0.5) * (0.14 + impact * 0.22), 0));
      }
      if (cyc >= 0.48) {
        const wu = Math.min(1, (cyc - 0.48) / 0.44);
        updateDebrisVfx(t, (1 - wu) * 1.25, 0.55, true);
        shockRingMesh.position.set(0, 0.07, 0.55);
        shockRingMesh.scale.setScalar(0.6 + wu * 4.4);
        shockRingMat.opacity = (1 - wu) * 0.90;
      }
    } else if (mode === 'roar') {
      // ⚡ 震天咆哮 (Grounded Rear-Up Roar with Earth Tremor — NO breath beam!)
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
      bodyPivot.position.set(Math.sin(t * 42) * 0.012 * pulse, 1.12 + pulse * 0.04, -0.10);
      bodyPivot.rotation.set(-0.90 - pulse * 0.08, Math.sin(t * 1.3) * 0.08, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      poseDrakeNeck({
        basePitch: 0.18, sCurve: 0.24, yaw: Math.sin(t * 1.3) * 0.16,
        stretch: pulse * 0.40, headLevel: 0.65, headTilt: Math.sin(t * 18) * 0.025 * pulse,
      });
      jawPivot.rotation.x = 0.28 + pulse * 0.56;
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(-0.45 - pulse * 0.24, 0, side * 0.28);
        l.elbow.rotation.set(-0.78 + pulse * 0.30, 0, 0);
        l.wrist.rotation.set(0.32, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.60; l.knee.rotation.x = 0.52; l.hock.rotation.x = -0.36; levelHindFlat(l);
      }
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.38 : (i < 4 ? 0.08 : 0.14), Math.sin(t * 4.5 - i * 0.48) * (0.14 + i * 0.045), 0));
      updateDebrisVfx(t, 0.35 + pulse * 0.30, 0.2, true);
    } else if (mode === 'perch') {
      // 🏔️ 盤岩俯視 (Regal Grounded Canyon Survey)
      const b = Math.sin(t * 1.5);
      bodyPivot.position.set(0, 0.56 + b * 0.008, -0.05);
      bodyPivot.rotation.set(-0.44, 0, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      chest.rotation.x = 0.12;
      pelvis.rotation.x = 0.22;
      poseDrakeNeck({
        basePitch: -0.04, sCurve: 0.32, yaw: Math.sin(t * 0.52) * 0.50,
        wavePhase: t * 1.5, waveAmp: 0.022, stretch: 0, headLevel: 0.92,
      });
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.18); l.knee.rotation.x = 1.40; l.hock.rotation.x = -1.04; levelHindFlat(l);
      }
      root.updateMatrixWorld(true);
      legHR.pawPad.getWorldPosition(_pA);
      bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.34 : 0.06, 0.30 + i * 0.14 + Math.sin(t * 1.1 - i * 0.45) * 0.05, 0));
    } else if (mode === 'sleep') {
      // 😴 蜷岩沉睡 (Curled Boulder-Mound Slumber)
      const b = Math.sin(t * 1.0);
      forceLidClose = 1.0;
      bodyPivot.position.set(0, 0.30 + b * 0.008, 0);
      bodyPivot.rotation.set(-0.04, 0, 0);
      lumbarRear2.rotation.y = 0.14; lumbarRear1.rotation.y = 0.18;
      midSpine.rotation.y = 0.20; lumbarFront1.rotation.y = 0.20; lumbarFront2.rotation.y = 0.20; chest.rotation.y = 0.18;
      neck1.rotation.set(0.22, 0.30, 0); neck2.rotation.set(0.20, 0.30, 0);
      neck3.rotation.set(0.18, 0.26, 0); neck4.rotation.set(0.14, 0.22, 0);
      headPivot.rotation.set(0.08, 0.18, -0.18);
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.18; l.elbow.rotation.x = -1.42; l.wrist.rotation.x = -0.06; levelForeFlat(l); }
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) { l.hip.rotation.set(-0.84, 0, side * 0.18); l.knee.rotation.x = 1.48; l.hock.rotation.x = -1.16; levelHindFlat(l); }
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.14 : 0.04, 0.38 + i * 0.20, 0));
    } else if (mode === 'summon') {
      // 🪨 大地召喚陣 (4-Stage Underground Earth Summoning Sequence!)
      // Stage 1 (0.0 -> 1.8s): Tectonic Summoning Circle RISES UP FROM UNDERGROUND (y = -0.85 -> +0.06) breaking through earth!
      // Stage 2 (1.6 -> 4.8s): FIRST, 14 土人 (Clay Golem foot-soldiers) erupt & march forward swinging heavy fists!
      // Stage 3 (4.5 -> 7.8s): NEXT, 6 石像巨神兵 (Colossal Stone Titans) heave massively up behind them & pound the earth!
      // Stage 4 (7.4 -> ∞):    FINALLY, 石筍成盾 — 14 massive jagged interlocking 3D Stone Stalagmites erupt into a protective fortress arc!
      if (t < lastSummonRollT - 0.5) rollEarthArmy();
      lastSummonRollT = t;
      summonGroup.visible = true;

      const stage1Rise = THREE.MathUtils.smoothstep(t, 0.0, 1.8);
      const circleEnd  = 1 - THREE.MathUtils.smoothstep(t, 8.60, 9.45); // disappears once all golems, titans & stalagmites have emerged!
      const circleFade = THREE.MathUtils.smoothstep(t, 0.0, 0.45) * circleEnd;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
      const stomp1 = THREE.MathUtils.smoothstep(t, 0.10, 0.65) * (1 - THREE.MathUtils.smoothstep(t, 0.85, 1.35));
      const stomp4 = THREE.MathUtils.smoothstep(t, 7.20, 7.50) * (1 - THREE.MathUtils.smoothstep(t, 7.65, 8.20));
      const stompPhase = Math.max(stomp1, stomp4);

      // Grounded Earth Dragon plants all 4 massive digging claws into the tectonic circle & bellows skyward!
      usedIK = true;
      bodyPivot.position.set(0, 0.78 - stompPhase * 0.12 + pulse * 0.02, 0);
      bodyPivot.rotation.set(-0.14 + stompPhase * 0.24, Math.sin(t * 0.7) * 0.05, 0);
      poseDrakeNeck({
        basePitch: -0.32 + stompPhase * 0.18, sCurve: 0.32, yaw: Math.sin(t * 0.65) * 0.28,
        wavePhase: t * 2.4, waveAmp: 0.025, stretch: 0.25, headLevel: 0.75,
      });
      jawPivot.rotation.x = 0.22 + pulse * 0.42;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.04, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04, 0);
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? -0.06 : 0.08, Math.sin(t * 2.4 - i * 0.48) * (0.16 + i * 0.04), 0));

      // === STAGE 1 (t = 0.0 -> 1.8s): Summoning Circle RISES UP FROM UNDERGROUND (y = -0.85 -> +0.06) with earth shards & dust! ===
      circlePivot.visible = circleFade > 0.01;
      circlePivot.position.y = THREE.MathUtils.lerp(-0.85, 0.06, stage1Rise);
      circlePivot.scale.setScalar(Math.max(0.001, (0.52 + 0.48 * stage1Rise) * (1.0 + Math.sin(t * 2.8) * 0.03)));
      outerCircleMesh.rotation.z = t * 0.65;
      innerCircleMesh.rotation.z = -t * 1.15;
      outerCircleMat.opacity = circleFade * 0.94;
      innerCircleMat.opacity = circleFade * 0.90;
      summonLight.intensity = circleFade * (4.8 + pulse * 2.6 + stomp4 * 3.0);

      // Rising earth shards breaking through the crust during Stage 1 (t = 0.0 -> 2.1s)
      const shardBurst = THREE.MathUtils.smoothstep(t, 0.05, 0.45) * (1 - THREE.MathUtils.smoothstep(t, 1.55, 2.25));
      for (const sh of circleShards) {
        if (shardBurst <= 0.01) { sh.mesh.visible = false; continue; }
        sh.mesh.visible = true;
        const u = ((t * 0.95 + sh.phase) % 1.0);
        const arcY = Math.max(-0.1, Math.sin(u * Math.PI) * sh.hMax * shardBurst);
        sh.mesh.position.set(Math.cos(sh.ang) * (sh.r + u * 0.35), arcY, 0.25 + Math.sin(sh.ang) * (sh.r + u * 0.35));
        sh.mesh.rotation.set(t * sh.spin, t * sh.spin * 0.7, sh.ang);
        const sc = Math.sin(u * Math.PI) * shardBurst;
        sh.mesh.scale.set(sh.sx * sc, sh.sy * sc, sh.sz * sc);
      }

      // Dust & flying debris burst during Stage 1 breakout & Stage 4 stalagmite eruption!
      const stage4Dust = THREE.MathUtils.smoothstep(t, 7.35, 7.65) * (1 - THREE.MathUtils.smoothstep(t, 8.65, 9.60));
      const summonDustIntensity = Math.max(shardBurst * 0.95, stage4Dust * 1.15);
      if (summonDustIntensity > 0.02) {
        updateDebrisVfx(t, summonDustIntensity, 0.25, true);
      }

      // Outer Rising Rock-Pillar Shockwaves framing the risen circle
      for (const rp of rockPillars) {
        const rise = THREE.MathUtils.smoothstep(t - (0.95 + rp.delay), 0, 0.75);
        rp.group.visible = rise > 0.01;
        const tremor = rise < 0.98 ? Math.sin(t * 45 + rp.delay * 10) * 0.03 : 0;
        rp.group.scale.set(0.85 + rise * 0.15, Math.max(0.01, rise * rp.maxH), 0.85 + rise * 0.15);
        rp.group.position.y = tremor;
      }

      // Expanding Tectonic Shockwave Pulses while the summoning circle is active
      const waveU = (t * 0.72) % 1.0;
      summonWaveMesh.visible = circleFade > 0.01;
      summonWaveMesh.scale.setScalar(0.8 + waveU * 5.2);
      summonWaveMat.opacity = stage1Rise * circleEnd * (1 - waveU) * 0.72;

      // === STAGE 2 (t = 1.6 -> 4.8s): 14 土人 (Clay Golems) FIRST ===
      // === STAGE 3 (t = 4.5 -> 7.8s): 6 石像巨神兵 (Colossal Stone Titans) NEXT ===
      for (const u of earthArmy) {
        const sp = u.spec;
        const lt = t - sp.delay;
        if (lt <= 0) { u.group.visible = false; continue; }
        u.group.visible = true;

        if (u.kind === 'golem') {
          // 🏺 Stage 2: Clay Golem erupts out of the earth, marches forward & swings heavy clay fists!
          const rise = THREE.MathUtils.smoothstep(lt, 0, 0.95);
          const walkT = Math.max(0, lt - 0.72);
          const dist = sp.rStart + Math.min(2.6, walkT * sp.marchSpd);
          const march = walkT * 5.8 + sp.ph;
          const x = Math.cos(sp.ang) * dist;
          const z = 0.25 + Math.sin(sp.ang) * dist;
          const emergeY = THREE.MathUtils.lerp(-0.58, 0.0, rise);
          const tremor = rise < 0.95 ? Math.sin(t * 52 + sp.ph) * 0.025 : 0;
          u.group.position.set(x + tremor, emergeY + Math.abs(Math.sin(march)) * 0.04 * rise, z);
          u.group.rotation.y = Math.atan2(x, z - 0.25);
          u.group.scale.setScalar(sp.sc * Math.max(0.05, rise));

          u.legL.rotation.x = Math.sin(march) * 0.58 * rise;
          u.legR.rotation.x = -Math.sin(march) * 0.58 * rise;
          u.armL.rotation.set(-0.65 - Math.sin(march) * 0.72, 0, 0.14);
          u.armR.rotation.set(-0.65 + Math.sin(march) * 0.72, 0, -0.14);
          u.body.rotation.z = Math.sin(march) * 0.08;
        } else {
          // 🗿 Stage 3: Colossal Stone Titan (2.2x+ taller) heaves massively up behind the golems & pounds the earth!
          const rise = THREE.MathUtils.smoothstep(lt, 0, 1.25);
          const walkT = Math.max(0, lt - 1.05);
          const dist = sp.rStart + Math.min(1.4, walkT * sp.marchSpd);
          const stride = walkT * 2.8 + sp.ph;
          const x = Math.cos(sp.ang) * dist;
          const z = 0.25 + Math.sin(sp.ang) * dist;
          const emergeY = THREE.MathUtils.lerp(-1.45, 0.0, rise);
          const heaveShake = rise < 0.96 ? Math.sin(t * 46 + sp.ph) * 0.045 : 0;
          // Periodic monumental double-fist earth slam!
          const slamCyc = ((walkT * 0.55 + sp.ph * 0.2) % 1.0);
          const raiseArm = THREE.MathUtils.smoothstep(slamCyc, 0.05, 0.42) * (1 - THREE.MathUtils.smoothstep(slamCyc, 0.45, 0.58));
          const poundDown = THREE.MathUtils.smoothstep(slamCyc, 0.54, 0.64) * (1 - THREE.MathUtils.smoothstep(slamCyc, 0.72, 0.95));

          u.group.position.set(x + heaveShake, emergeY + Math.abs(Math.sin(stride)) * 0.05 * rise, z);
          u.group.rotation.y = Math.atan2(x, z - 0.25);
          u.group.scale.setScalar(sp.sc * Math.max(0.05, rise));

          u.legL.rotation.x = Math.sin(stride) * 0.36 * rise;
          u.legR.rotation.x = -Math.sin(stride) * 0.36 * rise;
          u.body.rotation.x = -0.16 * raiseArm + 0.34 * poundDown;
          u.armL.rotation.set(-2.35 * raiseArm - 0.35 * poundDown + Math.sin(stride) * 0.25 * (1 - raiseArm - poundDown), 0, 0.18);
          u.armR.rotation.set(-2.35 * raiseArm - 0.35 * poundDown - Math.sin(stride) * 0.25 * (1 - raiseArm - poundDown), 0, -0.18);
          u.head.rotation.x = -0.18 * raiseArm + 0.20 * poundDown;
        }
      }

      // === STAGE 4 (t = 7.4 -> ∞): 石筍成盾 (14 Massive Interlocking Stone Stalagmites erupt into a protective fortress arc!) ===
      stalagmiteVeinMat.emissiveIntensity = 0.85 + Math.sin(t * 6.5) * 0.45;
      for (const st of stalagmites) {
        const lt = t - st.delay;
        if (lt <= 0) { st.group.visible = false; continue; }
        st.group.visible = true;
        // Violent fast upward thrust with seismic jitter & crisp rock-lock overshoot!
        const rise = THREE.MathUtils.smoothstep(lt, 0, 0.44);
        const overshoot = Math.sin(rise * Math.PI) * 0.14;
        const quake = rise < 0.98 ? Math.sin(t * 64 + st.seed) * 0.05 : 0;
        st.group.position.set(st.px + quake, THREE.MathUtils.lerp(-2.35, 0.0, rise) + overshoot, st.pz);
        const scXZ = 0.65 + 0.35 * rise;
        const scY = Math.max(0.05, rise * (1.0 + overshoot * 0.35));
        st.group.scale.set(scXZ, scY, scXZ);
      }
    }

    // Living Breathing & Amber Crystal Pulse
    const bWave = 0.5 + 0.5 * Math.sin(t * 1.7);
    chest.scale.x += bWave * 0.028;
    chest.scale.y += bWave * 0.032;
    if (jawPivot.rotation.x > 0.18 && !xrayEnabled) tonguePivot.visible = true;
    amberCrystalMat.emissiveIntensity = (mode === 'summon' || mode === 'roll' || mode === 'slam')
      ? (0.95 + Math.sin(t * 8.0) * 0.35)
      : (0.48 + bWave * 0.22);

    // Living Blinking + Dynamic Amber Reptilian Pupil + Eye Saccades
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 2.8 + ((Math.sin(t * 21.3) * 0.5 + 0.5) * 2.8);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.20) ? Math.sin((bt / 0.20) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'roll' || mode === 'charge' || mode === 'roar' || mode === 'slam') ? 0.30 : (mode === 'perch' ? 0.80 : 0.56);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.9) * 0.14);
    const gYaw = Math.sin(t * 0.68) * 0.16;
    const gPitch = Math.sin(t * 0.50 + 1.0) * 0.08;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    const angryBrow = (mode === 'roll' || mode === 'charge' || mode === 'slam' || mode === 'roar' || mode === 'summon') ? 0.26 : (mode === 'sleep' ? -0.05 : 0.12);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(angryBrow, 0, -bp.side * angryBrow * 0.65);
    }

    // Post-Pose Ground Lock (ZERO Floating & ZERO Sinking for grounded modes; skipped for spinning Wheel-Roll!)
    if (!skipGroundLock) {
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
      } else if (mode === 'roar' || mode === 'perch' || mode === 'slam') {
        bodyPivot.position.y -= Math.min(getLegMinY(legHL), getLegMinY(legHR));
      }
    }

    // Smooth Base-Distributed Tail Floor Guard (skipped during Wheel-Roll so club tail curls cleanly!)
    if (!skipTailFloorGuard) {
      const tailNodes = [...tailSegs, tailTip];
      root.updateMatrixWorld(true);
      for (let pass = 0; pass < 6; pass++) {
        let maxPen = 0;
        for (let i = 1; i < tailNodes.length; i++) {
          tailNodes[i].getWorldPosition(_pA);
          if (_pA.y < 0.115) maxPen = Math.max(maxPen, 0.115 - _pA.y);
        }
        if (maxPen <= 0.001) break;
        const lift = maxPen * 0.95;
        for (let k = 0; k < tailSegs.length; k++) {
          tailSegs[k].rotation.x += lift * (k === 0 ? 0.36 : (0.64 / (tailSegs.length - 1)));
          if (k > 0) tailSegs[k].rotation.x = THREE.MathUtils.clamp(tailSegs[k].rotation.x, -0.35, 0.42);
        }
        root.updateMatrixWorld(true);
      }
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
  MT.Models.DRAGON_REGISTRY['earth_dragon'] = {
    id: 'earth_dragon',
    label: '地龍',
    createMesh: function () {
      var d = createEarthDragon();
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
