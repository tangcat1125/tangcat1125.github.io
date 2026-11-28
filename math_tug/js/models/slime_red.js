/* 由 flydragon 02_slime_red 改寫為經典腳本（不修改原檔），加入無臉身體以支援 6 種個性體素臉。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var MicroVoxelSculptor = MT.Models.MicroVoxelSculptor;
  var ENEMY_MATS = MT.Models.ENEMY_MATS;
  var ENEMY_REGISTRY = MT.Models.ENEMY_REGISTRY;

  function srBuildBody(withFace) {
    var b = new MicroVoxelSculptor();
    b.fillEllipsoid(0, 9, 0, 14.0, 10.2, 14.0, function (x, y, z, dx, dy) {
      return dy > 0.55 ? 0xffe4e6 : (dy > 0.05 ? 0xfda4af : 0xf43f5e);
    });
    // 王者黃金皇冠
    b.fillEllipsoid(0, 19.5, 0, 6.2, 2.2, 6.2, 0xfbbf24);
    var tips = [[0, 4.5], [4.5, 0], [-4.5, 0], [0, -4.5]];
    for (var i = 0; i < tips.length; i++) {
      b.fillCapsule(tips[i][0], 20, tips[i][1], tips[i][0], 23.5, tips[i][1], 1.4, 0.6, 0xfde047);
    }
    if (withFace) {
      var sides = [-1, 1];
      for (var j = 0; j < sides.length; j++) {
        var s = sides[j];
        b.fillBox(s * 4.0, 9.5, 12.8, s * 6.5, 12.5, 13.8, 0x1e1b4b);
        b.set(s * 4.8, 12.0, 14.0, 0xfde047);
      }
    }
    return b.buildGeo(0.044);
  }

  var SR_BODY = srBuildBody(true);
  var SR_BODY_BLANK = srBuildBody(false);
  var SR_LIMB = (function () {
    var b = new MicroVoxelSculptor();
    b.fillEllipsoid(0, 0, 0, 3.6, 2.6, 4.2, 0xfb7185);
    return b.buildGeo(0.044);
  })();

  ENEMY_REGISTRY.slime_red = {
    id: 'slime_red',
    label: '紅史萊姆',
    hp: 3, atk: 5, xp: 2, speed: 2.1, flyY: 0, radius: 1.0,
    bodyBlankGeo: SR_BODY_BLANK,
    faceEllipsoid: { rx: 14.0, ry: 10.2, rz: 14.0, cy: 9, y0: 14, voxel: 0.044 },
    isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#f43f5e',
    createMesh: function () {
      var group = new THREE.Group();
      var m = new THREE.Mesh(SR_BODY, ENEMY_MATS.slimeRed); m.castShadow = true; group.add(m);
      var armL = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); armL.position.set(-0.66, 0.46, 0.16); group.add(armL);
      var armR = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); armR.position.set( 0.66, 0.46, 0.16); group.add(armR);
      var legL = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); legL.position.set(-0.34, 0.12, 0.14); group.add(legL);
      var legR = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); legR.position.set( 0.34, 0.12, 0.14); group.add(legR);
      return { group: group, armL: armL, armR: armR, legL: legL, legR: legR };
    }
  };
})(window.MT = window.MT || {});
