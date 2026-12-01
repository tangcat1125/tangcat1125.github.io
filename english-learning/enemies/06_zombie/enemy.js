// === 06 墳場殭屍 數值與造型 (enemies/06_zombie/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeVoxelMobGeo, ENEMY_MATS, ENEMY_REGISTRY } from '../_shared/mob-builder.js';

const ZOMBIE_GEO = makeVoxelMobGeo([
  { x: -0.18, y: 0.36, z: 0, sx: 0.26, sy: 0.72, sz: 0.28, c: 0x1e3a5f },
  { x:  0.18, y: 0.36, z: 0, sx: 0.26, sy: 0.72, sz: 0.28, c: 0x1e3a5f },
  { x: 0, y: 1.05, z: 0, sx: 0.66, sy: 0.72, sz: 0.36, c: 0x0f766e },
  { x: -0.44, y: 1.18, z: 0.34, sx: 0.22, sy: 0.22, sz: 0.76, c: 0x4d7c0f },
  { x:  0.44, y: 1.18, z: 0.34, sx: 0.22, sy: 0.22, sz: 0.76, c: 0x4d7c0f },
  { x: 0, y: 1.66, z: 0, sx: 0.56, sy: 0.54, sz: 0.54, c: 0x65a30d },
  { x: -0.13, y: 1.70, z: 0.28, sx: 0.12, sy: 0.10, sz: 0.04, c: 0xf43f5e },
  { x:  0.13, y: 1.70, z: 0.28, sx: 0.12, sy: 0.10, sz: 0.04, c: 0xf43f5e },
]);

ENEMY_REGISTRY.zombie = {
  id: 'zombie',
  label: '墳場殭屍',
  hp: 2, atk: 4, xp: 5, speed: 3.8, flyY: 0, radius: 1.0,
  isUndead: true, canBeGiant: true, hopAnim: false, barCol: '#a855f7',
  createMesh() {
    const m = new THREE.Mesh(ZOMBIE_GEO, ENEMY_MATS.voxel);
    m.castShadow = true;
    const group = new THREE.Group(); group.add(m);
    return { group };
  },
};
