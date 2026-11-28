/* 由 flydragon 04_wyvern_ground 改寫為經典腳本（不修改原檔）。 */
(function (MT) {
  'use strict';
  var ENEMY_REGISTRY = MT.Models.ENEMY_REGISTRY;

  ENEMY_REGISTRY.wyvern_ground = {
    id: 'wyvern_ground',
    label: '地面飛龍',
    hp: 2, atk: 4, xp: 1, speed: 2.4, flyY: 0, radius: 1.20,
    isUndead: false, canBeGiant: true, hopAnim: false, barCol: '#a3e635',
    createMesh: function () {
      var m = MT.Models.createRefinedWyvernMesh({ flying: false, groundOffset: 0.72, scale: 0.68 });
      m.wingL.rotation.z = 0.62;
      m.wingR.rotation.z = -0.62;
      return m;
    }
  };
})(window.MT = window.MT || {});
