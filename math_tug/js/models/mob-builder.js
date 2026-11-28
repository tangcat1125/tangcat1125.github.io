/* 由 flydragon_src/flydragon/enemies/_shared/mob-builder.js 剝掉 ES module 後改成經典腳本。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
// === 敵方怪物共用高密度微體素雕刻工具 (enemies/_shared/mob-builder.js) ===

function makeVoxelMobGeo(blocks) {
  const positions = [], normals = [], colors = [], indices = [];
  const col = new THREE.Color();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const bp = box.attributes.position, bn = box.attributes.normal, bi = box.index;
  let vOff = 0;
  for (const b of blocks) {
    col.setHex(b.c);
    for (let i = 0; i < bp.count; i++) {
      positions.push(bp.getX(i) * b.sx + b.x, bp.getY(i) * b.sy + b.y, bp.getZ(i) * b.sz + b.z);
      normals.push(bn.getX(i), bn.getY(i), bn.getZ(i));
      colors.push(col.r, col.g, col.b);
    }
    for (let i = 0; i < bi.count; i++) indices.push(bi.getX(i) + vOff);
    vOff += bp.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

// === High-Density Micro-Voxel Sculptor (同方塊老虎等級：橢球／膠囊／曲面雕刻＋內部隱藏面剔除!) ===
class MicroVoxelSculptor {
  constructor() { this.map = new Map(); }
  set(x, y, z, hex) { this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex); }
  del(x, y, z) { this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); }
  has(x, y, z) { return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); }
  fillBox(x0, y0, z0, x1, y1, z1, colorFn) {
    const xa = Math.round(Math.min(x0, x1)), xb = Math.round(Math.max(x0, x1));
    const ya = Math.round(Math.min(y0, y1)), yb = Math.round(Math.max(y0, y1));
    const za = Math.round(Math.min(z0, z1)), zb = Math.round(Math.max(z0, z1));
    for (let x = xa; x <= xb; x++)
      for (let y = ya; y <= yb; y++)
        for (let z = za; z <= zb; z++) {
          const c = typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn;
          if (c !== null && c !== undefined) this.set(x, y, z, c);
        }
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.04) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const c = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (c !== null && c !== undefined) this.set(x, y, z, c);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, r0, r1, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(r0, r1) + 1;
    const x0 = Math.floor(Math.min(ax, bx) - rMax), x1 = Math.ceil(Math.max(ax, bx) + rMax);
    const y0 = Math.floor(Math.min(ay, by) - rMax), y1 = Math.ceil(Math.max(ay, by) + rMax);
    const z0 = Math.floor(Math.min(az, bz) - rMax), z1 = Math.ceil(Math.max(az, bz) + rMax);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const r = r0 + (r1 - r0) * t;
          if (r <= 0.1) continue;
          const d2 = (x - px) * (x - px) + (y - py) * (y - py) + (z - pz) * (z - pz);
          if (d2 <= r * r) {
            const c = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (c !== null && c !== undefined) this.set(x, y, z, c);
          }
        }
      }
    }
  }
  buildGeo(voxelSize = 0.04) {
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

const ENEMY_MATS = {
  voxel:     new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }),
  metal:     new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.65 }),
  slimeBlue: new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.10, metalness: 0.02,
    clearcoat: 1.0, clearcoatRoughness: 0.08,
    emissive: 0x38bdf8, emissiveIntensity: 0.26,
    transparent: true, opacity: 0.78
  }),
  slimeRed:  new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.10, metalness: 0.02,
    clearcoat: 1.0, clearcoatRoughness: 0.08,
    emissive: 0xf87171, emissiveIntensity: 0.24,
    transparent: true, opacity: 0.80
  }),
};

const ENEMY_REGISTRY = {};
const DRAGON_REGISTRY = {};

  MT.Models = MT.Models || {};
  MT.Models.makeVoxelMobGeo = makeVoxelMobGeo;
  MT.Models.MicroVoxelSculptor = MicroVoxelSculptor;
  MT.Models.ENEMY_MATS = ENEMY_MATS;
  MT.Models.ENEMY_REGISTRY = ENEMY_REGISTRY;
  MT.Models.DRAGON_REGISTRY = DRAGON_REGISTRY;
})(window.MT = window.MT || {});
