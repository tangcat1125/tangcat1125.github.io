// === 09 噬敵木藤（木龍召喚怪）數值與造型 (enemies/09_boss_vine/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { ENEMY_REGISTRY } from '../_shared/mob-builder.js';

ENEMY_REGISTRY.boss_vine = {
  id: 'boss_vine',
  label: '噬敵木藤',
  hp: 10, atk: 6, xp: 20, speed: 0, flyY: 0, radius: 1.0,
  isUndead: false, canBeGiant: false, hopAnim: false, barCol: '#22c55e',
  createMesh() {
    const g = new THREE.Group();
    const vm = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78 });
    const segs = [];
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.04, 0.28 - i * 0.04, 0.75, 7), vm);
      seg.position.y = 0.38 + i * 0.68; seg.castShadow = true; g.add(seg); segs.push(seg);
    }
    return { group: g, segs };
  },
};
