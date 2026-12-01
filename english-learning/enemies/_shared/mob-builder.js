// === 敵方怪物共用方塊模型工具 (enemies/_shared/mob-builder.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export function makeVoxelMobGeo(blocks) {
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

export const ENEMY_MATS = {
  voxel:     new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.08 }),
  slimeBlue: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.90 }),
  slimeRed:  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.92 }),
};

// 全敵方單位註冊表（由各資料夾自動註冊造型與數值）
export const ENEMY_REGISTRY = {};
export const DRAGON_REGISTRY = {};
