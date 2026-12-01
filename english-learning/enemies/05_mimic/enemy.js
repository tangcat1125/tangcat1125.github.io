// === 05 寶箱怪 數值與造型 (enemies/05_mimic/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeVoxelMobGeo, ENEMY_MATS, ENEMY_REGISTRY } from '../_shared/mob-builder.js';

const MIMIC_GEO = makeVoxelMobGeo([
  { x: 0, y: 0.36, z: 0, sx: 1.4, sy: 0.62, sz: 1.0, c: 0x78350f },
  { x: 0, y: 0.96, z: -0.15, sx: 1.4, sy: 0.36, sz: 0.96, c: 0x92400e },
  { x: 0, y: 0.68, z: 0.12, sx: 1.24, sy: 0.34, sz: 0.78, c: 0x991b1b },
  { x: -0.40, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
  { x:  0.00, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
  { x:  0.40, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
  { x: 0, y: 0.56, z: 0.56, sx: 0.42, sy: 0.12, sz: 0.55, c: 0xf43f5e },
]);

ENEMY_REGISTRY.mimic = {
  id: 'mimic',
  label: '寶箱怪',
  hp: 8, atk: 6, xp: 18, speed: 4.4, flyY: 0, radius: 1.15,
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#f59e0b',
  createMesh() {
    const m = new THREE.Mesh(MIMIC_GEO, ENEMY_MATS.voxel);
    m.castShadow = true;
    const group = new THREE.Group(); group.add(m);
    return { group };
  },
};
