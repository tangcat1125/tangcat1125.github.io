// === 08 森之精靈（木龍召喚怪）數值與造型 (enemies/08_boss_fairy/enemy.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { ENEMY_REGISTRY } from '../_shared/mob-builder.js';

ENEMY_REGISTRY.boss_fairy = {
  id: 'boss_fairy',
  label: '森之精靈',
  hp: 5, atk: 4, xp: 10, speed: 3.6, flyY: 1.4, radius: 1.0,
  isUndead: false, canBeGiant: false, hopAnim: false, barCol: '#f472b6',
  createMesh() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xec4899, emissiveIntensity: 1.2 }));
    g.add(core);
    const wm = new THREE.MeshBasicMaterial({ color: 0xfce7f3, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), wm); wL.position.set(-0.55, 0.1, 0); g.add(wL);
    const wR = wL.clone(); wR.position.x = 0.55; g.add(wR);
    return { group: g, wL, wR };
  },
};
