/* 由 flydragon_src/flydragon/enemies/01_slime_blue/enemy.js 剝掉 ES module 後改成經典腳本。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var MicroVoxelSculptor = MT.Models.MicroVoxelSculptor;
  var ENEMY_MATS = MT.Models.ENEMY_MATS;
  var ENEMY_REGISTRY = MT.Models.ENEMY_REGISTRY;
// === 01 藍史萊姆 高密度微體素水滴精雕版（圓潤果凍曲面＋立體大眼高光＋Q彈小手腳！） ===

function sbBuildBody(withFace) {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 8, 0, 12.5, 9.2, 12.5, (x, y, z, dx, dy) => (dy > 0.55 ? 0xe0f2fe : (dy > 0.05 ? 0x93e2ff : 0x5cc8ff)));
  b.fillEllipsoid(0, 17, 0, 4.2, 3.8, 4.2, 0xe0f2fe); // Cute droplet tip
  if (withFace) for (const s of [-1, 1]) {
    b.fillBox(s * 3.5, 8.5, 11.4, s * 5.8, 11.5, 12.4, 0x0f172a);
    b.set(s * 4.2, 11.0, 12.6, 0xffffff);
    b.fillBox(s * 6.5, 6.8, 10.6, s * 8.4, 7.8, 11.4, 0xf472b6);
  }
  return b.buildGeo(0.044);
}
const SB_BODY = sbBuildBody(true);
// M2.2：沒有眼睛／臉頰的身體（給 setFace 疊體素臉片用，例如連錯 8 題的 exhausted 臉）；其餘與 SB_BODY 完全相同
const SB_BODY_BLANK = sbBuildBody(false);
const SB_LIMB = (() => { const b = new MicroVoxelSculptor(); b.fillEllipsoid(0, 0, 0, 3.2, 2.4, 3.8, 0x67d2ff); return b.buildGeo(0.044); })();

ENEMY_REGISTRY.slime_blue = {
  id: 'slime_blue',
  label: '藍史萊姆',
  hp: 1, atk: 3, xp: 1, speed: 2.0, flyY: 0, radius: 1.0,
  bodyBlankGeo: SB_BODY_BLANK,
  faceEllipsoid: { rx: 12.5, ry: 9.2, rz: 12.5, cy: 8, y0: 13, voxel: 0.044 },   // face_grids.json 貼臉公式用（ART_PLAN：x=欄−7.5, y=y0−列）
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#38bdf8',
  createMesh() {
    const group = new THREE.Group();
    const m = new THREE.Mesh(SB_BODY, ENEMY_MATS.slimeBlue); m.castShadow = true; group.add(m);
    const armL = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); armL.position.set(-0.58, 0.42, 0.14); group.add(armL);
    const armR = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); armR.position.set( 0.58, 0.42, 0.14); group.add(armR);
    const legL = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); legL.position.set(-0.30, 0.10, 0.12); group.add(legL);
    const legR = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); legR.position.set( 0.30, 0.10, 0.12); group.add(legR);
    return { group, armL, armR, legL, legR };
  },
};

})(window.MT = window.MT || {});
