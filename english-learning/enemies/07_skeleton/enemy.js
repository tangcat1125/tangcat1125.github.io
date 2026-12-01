// === 07 墳場骷髏 數值與造型 (enemies/07_skeleton/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeVoxelMobGeo, ENEMY_MATS, ENEMY_REGISTRY } from '../_shared/mob-builder.js';

const SKELETON_GEO = makeVoxelMobGeo([
  { x: -0.16, y: 0.38, z: 0, sx: 0.14, sy: 0.76, sz: 0.14, c: 0xe2e8f0 },
  { x:  0.16, y: 0.38, z: 0, sx: 0.14, sy: 0.76, sz: 0.14, c: 0xe2e8f0 },
  { x: 0, y: 1.05, z: 0, sx: 0.50, sy: 0.66, sz: 0.22, c: 0xcbd5e1 },
  { x: 0, y: 1.08, z: 0.12, sx: 0.34, sy: 0.08, sz: 0.06, c: 0x1e293b },
  { x: 0, y: 0.92, z: 0.12, sx: 0.34, sy: 0.08, sz: 0.06, c: 0x1e293b },
  { x: -0.36, y: 1.15, z: 0.25, sx: 0.13, sy: 0.13, sz: 0.66, c: 0xe2e8f0 },
  { x:  0.36, y: 1.15, z: 0.25, sx: 0.13, sy: 0.13, sz: 0.66, c: 0xe2e8f0 },
  { x: 0, y: 1.66, z: 0, sx: 0.52, sy: 0.50, sz: 0.50, c: 0xf8fafc },
  { x: -0.12, y: 1.68, z: 0.26, sx: 0.13, sy: 0.12, sz: 0.05, c: 0x0f172a },
  { x:  0.12, y: 1.68, z: 0.26, sx: 0.13, sy: 0.12, sz: 0.05, c: 0x0f172a },
]);

ENEMY_REGISTRY.skeleton = {
  id: 'skeleton',
  label: '墳場骷髏',
  hp: 2, atk: 4, xp: 5, speed: 3.8, flyY: 0, radius: 1.0,
  isUndead: true, canBeGiant: true, hopAnim: false, barCol: '#e2e8f0',
  createMesh() {
    const m = new THREE.Mesh(SKELETON_GEO, ENEMY_MATS.voxel);
    m.castShadow = true;
    const group = new THREE.Group(); group.add(m);
    return { group };
  },
};
