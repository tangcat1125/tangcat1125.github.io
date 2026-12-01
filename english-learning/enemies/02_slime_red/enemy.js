// === 02 紅史萊姆 數值與造型 (enemies/02_slime_red/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeVoxelMobGeo, ENEMY_MATS, ENEMY_REGISTRY } from '../_shared/mob-builder.js';

const SLIME_RED_GEO = makeVoxelMobGeo([
  { x: 0, y: 0.38, z: 0, sx: 1.32, sy: 0.76, sz: 1.32, c: 0xef4444 },
  { x: 0, y: 0.80, z: 0, sx: 1.00, sy: 0.28, sz: 1.00, c: 0xfb7185 },
  { x: 0, y: 0.98, z: 0, sx: 0.56, sy: 0.16, sz: 0.56, c: 0xfecdd3 },
  { x: -0.26, y: 0.48, z: 0.66, sx: 0.18, sy: 0.20, sz: 0.08, c: 0x1e1b4b },
  { x:  0.26, y: 0.48, z: 0.66, sx: 0.18, sy: 0.20, sz: 0.08, c: 0x1e1b4b },
  { x: 0, y: 1.12, z: 0, sx: 0.36, sy: 0.18, sz: 0.36, c: 0xfbbf24 },
]);

ENEMY_REGISTRY.slime_red = {
  id: 'slime_red',
  label: '紅史萊姆',
  hp: 3, atk: 5, xp: 2, speed: 2.9, flyY: 0, radius: 1.0,
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#f43f5e',
  dropsWeapon: ['dagger', 'staff'],
  createMesh() {
    const m = new THREE.Mesh(SLIME_RED_GEO, ENEMY_MATS.slimeRed);
    m.castShadow = true;
    const group = new THREE.Group(); group.add(m);
    return { group };
  },
};
