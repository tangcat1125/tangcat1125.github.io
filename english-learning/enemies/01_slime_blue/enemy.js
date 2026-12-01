// === 01 藍史萊姆 數值與造型 (enemies/01_slime_blue/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeVoxelMobGeo, ENEMY_MATS, ENEMY_REGISTRY } from '../_shared/mob-builder.js';

const SLIME_BLUE_GEO = makeVoxelMobGeo([
  { x: 0, y: 0.34, z: 0, sx: 1.15, sy: 0.68, sz: 1.15, c: 0x38bdf8 },
  { x: 0, y: 0.72, z: 0, sx: 0.88, sy: 0.24, sz: 0.88, c: 0x7dd3fc },
  { x: 0, y: 0.88, z: 0, sx: 0.46, sy: 0.14, sz: 0.46, c: 0xbae6fd },
  { x: -0.24, y: 0.42, z: 0.56, sx: 0.16, sy: 0.20, sz: 0.08, c: 0x0f172a },
  { x:  0.24, y: 0.42, z: 0.56, sx: 0.16, sy: 0.20, sz: 0.08, c: 0x0f172a },
  { x: -0.20, y: 0.46, z: 0.59, sx: 0.06, sy: 0.06, sz: 0.04, c: 0xffffff },
  { x:  0.28, y: 0.46, z: 0.59, sx: 0.06, sy: 0.06, sz: 0.04, c: 0xffffff },
  { x: -0.38, y: 0.30, z: 0.56, sx: 0.14, sy: 0.08, sz: 0.06, c: 0xf472b6 },
  { x:  0.38, y: 0.30, z: 0.56, sx: 0.14, sy: 0.08, sz: 0.06, c: 0xf472b6 },
]);

ENEMY_REGISTRY.slime_blue = {
  id: 'slime_blue',
  label: '藍史萊姆',
  hp: 1, atk: 3, xp: 1, speed: 2.9, flyY: 0, radius: 1.0,
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#38bdf8',
  createMesh() {
    const m = new THREE.Mesh(SLIME_BLUE_GEO, ENEMY_MATS.slimeBlue);
    m.castShadow = true;
    const group = new THREE.Group(); group.add(m);
    return { group };
  },
};
