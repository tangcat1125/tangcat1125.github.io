// === 03 飛行二足飛龍 數值與造型 (enemies/03_wyvern_fly/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { ENEMY_REGISTRY } from '../_shared/mob-builder.js';

ENEMY_REGISTRY.wyvern_fly = {
  id: 'wyvern_fly',
  label: '飛行二足飛龍',
  hp: 2, atk: 1, xp: 3, speed: 5.2, flyY: 3.2, radius: 1.25,
  isUndead: false, canBeGiant: true, hopAnim: false, barCol: '#4ade80',
  createMesh() {
    const g = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
    const wm = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 1.5), bm); body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.78), bm); head.position.set(0, 0.45, 0.9); g.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 1.15), bm); tail.position.set(0, -0.08, -1.18); g.add(tail);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.92), wm); wingL.position.set(-1.1, 0.25, 0); g.add(wingL);
    const wingR = wingL.clone(); wingR.position.x = 1.1; g.add(wingR);
    return { group: g, wingL, wingR };
  },
};
