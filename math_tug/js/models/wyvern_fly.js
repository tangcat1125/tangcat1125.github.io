/* 由 flydragon 03_wyvern_fly 剝離 ES module 改寫為經典腳本（不修改原檔）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var MicroVoxelSculptor = MT.Models.MicroVoxelSculptor;
  var ENEMY_MATS = MT.Models.ENEMY_MATS;
  var ENEMY_REGISTRY = MT.Models.ENEMY_REGISTRY;

  var SW = 0.025;
  var _geosCache = null;

  function makeWyvernGeos(pal) {
    var scaleColor = function (x, y, z, dx, dy) {
      if (dy < -0.42 && Math.abs(dx) < 0.72) return (Math.floor(z * 0.45) % 2 === 0) ? pal.belly : pal.bellySh;
      if (dy > 0.78 && Math.abs(dx) < 0.20) return pal.spine;
      var pat = ((Math.floor(x * 0.65) + Math.floor(z * 0.65)) % 3 === 0);
      if (dy > 0.35) return pat ? pal.scaleDk : pal.scale;
      return pat ? pal.scale : pal.scaleLt;
    };

    var bodyB = new MicroVoxelSculptor();
    bodyB.fillEllipsoid(0, 0, 2, 12.5, 9.8, 18.5, scaleColor);
    bodyB.fillEllipsoid(0, -1.5, -13, 9.5, 7.6, 11.5, scaleColor);
    for (var z = -18; z <= 14; z += 5) {
      bodyB.fillCapsule(0, 8.5, z, 0, 12.8, z - 2.5, 1.5, 0.4, pal.spine);
    }
    var bodyGeo = bodyB.buildGeo(SW);

    var neckB = new MicroVoxelSculptor();
    neckB.fillCapsule(0, 0, 0, 0, 11.5, 12.5, 6.2, 4.6, function (x, y, z) { return (y < 4 && z > 3 ? pal.belly : (Math.floor(z) % 3 === 0 ? pal.scaleDk : pal.scale)); });
    neckB.fillCapsule(0, 11.5, 12.5, 0, 18.0, 20.5, 4.6, 4.0, function (x, y) { return (y < 14 ? pal.bellySh : pal.scaleLt); });
    for (var k = 0; k < 4; k++) neckB.fillCapsule(0, 4 + k * 3.8, 2 + k * 4.5, 0, 6.5 + k * 3.8, -1 + k * 4.5, 1.2, 0.4, pal.spine);
    var neckGeo = neckB.buildGeo(SW);

    var headB = new MicroVoxelSculptor();
    headB.fillEllipsoid(0, 2.0, 3, 7.2, 5.4, 8.2, function (x, y) { return (y > 5.0 ? pal.scaleDk : pal.scale); });
    headB.fillCapsule(0, 0.8, 7, 0, 0.2, 18.5, 5.4, 3.0, function (x, y, z) { return (z > 15 ? pal.scaleDk : pal.scaleLt); });
    [-1, 1].forEach(function (s) {
      headB.fillCapsule(s * 4.2, 5.5, 0, s * 8.5, 13.5, -10.5, 2.2, 0.6, function (x, y, z, t) { return (t > 0.6 ? pal.hornTip : pal.horn); });
      headB.fillCapsule(s * 6.0, 1.0, 1, s * 9.2, 2.2, -5.5, 1.4, 0.4, pal.horn);
      headB.fillBox(s * 5.8, 4.2, 5.2, s * 7.2, 5.2, 9.5, pal.scaleDk);
      headB.fillBox(s * 6.2, 2.0, 5.5, s * 7.0, 3.8, 8.8, pal.eye);
      headB.fillBox(s * 6.8, 2.2, 6.8, s * 7.2, 3.6, 7.6, 0x0f172a);
      headB.fillCapsule(s * 3.2, -1.8, 15.5, s * 3.2, -4.4, 15.5, 0.8, 0.3, pal.claw);
    });
    var headGeo = headB.buildGeo(SW);

    var jawB = new MicroVoxelSculptor();
    jawB.fillCapsule(0, 0, 1, 0, -0.6, 15.5, 4.4, 2.4, function (x, y) { return (y > 0.4 ? 0x881337 : pal.belly); });
    [-1, 1].forEach(function (s) { jawB.fillCapsule(s * 2.6, 1.2, 12.5, s * 2.6, 3.2, 12.5, 0.7, 0.3, pal.claw); });
    var jawGeo = jawB.buildGeo(SW);

    function makeWing(s, isOuter) {
      var wb = new MicroVoxelSculptor();
      if (!isOuter) {
        wb.fillCapsule(0, 0, 0, s * 28, 7.5, 3.0, 2.8, 2.0, pal.wingBone);
        wb.fillCapsule(s * 28, 7.5, 3.0, s * 31, 11.0, 8.5, 1.6, 0.5, pal.claw);
        for (var u = 2; u <= 27; u++) {
          var span = Math.round(20 - Math.abs(u - 14) * 0.45);
          for (var w = 0; w < span; w++) {
            var wy = Math.round((u / 28) * 7.5 - w * 0.14);
            wb.set(s * u, wy, Math.round(2.5 - w), w >= span - 2 ? pal.wingEdge : pal.wingMem);
          }
        }
      } else {
        [[32, 3, 2], [26, -1, -11], [17, -3, -21]].forEach(function (f) {
          wb.fillCapsule(0, 0, 0, s * f[0], f[1], f[2], 1.6, 0.5, pal.wingBone);
        });
        for (var u2 = 1; u2 <= 31; u2++) {
          var maxZ = Math.round(21 * (1 - u2 / 34));
          for (var w2 = 0; w2 <= maxZ; w2++) {
            wb.set(s * u2, Math.round(u2 * 0.08 - w2 * 0.14), -w2, w2 >= maxZ - 1 ? pal.wingEdge : pal.wingMem);
          }
        }
      }
      return wb.buildGeo(SW);
    }

    var thighB = new MicroVoxelSculptor();
    thighB.fillCapsule(0, 0, 0, 0, -14.5, -2.5, 5.2, 3.4, function (x, y, z, t) { return (t > 0.5 ? pal.scaleDk : pal.scale); });
    var thighGeo = thighB.buildGeo(SW);

    var shinB = new MicroVoxelSculptor();
    shinB.fillCapsule(0, 0, 0, 0, -14.0, 3.2, 3.2, 2.2, pal.scaleDk);
    [-2.8, 0, 2.8].forEach(function (tx) { shinB.fillCapsule(tx, -14.2, 3.5, tx * 1.45, -15.2, 10.0, 1.3, 0.45, pal.claw); });
    shinB.fillCapsule(0, -14.2, 1.0, 0, -15.0, -3.5, 1.1, 0.4, pal.claw);
    var shinGeo = shinB.buildGeo(SW);

    var tail1B = new MicroVoxelSculptor();
    tail1B.fillCapsule(0, 0, 0, 0, -2.5, -22, 6.0, 3.4, function (x, y, z) { return (y > 2 && Math.abs(z) % 5 === 0 ? pal.spine : pal.scale); });
    var tail1Geo = tail1B.buildGeo(SW);

    var tail2B = new MicroVoxelSculptor();
    tail2B.fillCapsule(0, 0, 0, 0, -1.0, -20, 3.4, 1.2, pal.scaleDk);
    tail2B.fillEllipsoid(0, -1.0, -21, 5.2, 1.4, 5.5, pal.spine);
    var tail2Geo = tail2B.buildGeo(SW);

    return {
      bodyGeo: bodyGeo, neckGeo: neckGeo, headGeo: headGeo, jawGeo: jawGeo,
      wingInL: makeWing(-1, false), wingInR: makeWing(1, false),
      wingOutL: makeWing(-1, true), wingOutR: makeWing(1, true),
      thighGeo: thighGeo, shinGeo: shinGeo, tail1Geo: tail1Geo, tail2Geo: tail2Geo
    };
  }

  function getGeos() {
    if (!_geosCache) {
      _geosCache = makeWyvernGeos({
        scaleDk: 0x0f5132, scale: 0x16a34a, scaleLt: 0x4ade80,
        belly: 0xe9f5a8, bellySh: 0xc2d973, spine: 0xe6b84c,
        horn: 0x2a2428, hornTip: 0x6b7280, claw: 0xfefce8,
        wingBone: 0x0a3622, wingMem: 0x15803d, wingEdge: 0x052e16, eye: 0xfacc15
      });
    }
    return _geosCache;
  }

  function createRefinedWyvernMesh(opts) {
    opts = opts || {};
    var geos = getGeos();
    var group = new THREE.Group();
    var rigRoot = new THREE.Group();
    rigRoot.position.y = (opts.groundOffset != null) ? opts.groundOffset : 1.05;
    rigRoot.scale.setScalar(opts.scale || 0.72);
    group.add(rigRoot);

    var body = new THREE.Mesh(geos.bodyGeo, ENEMY_MATS.voxel); body.castShadow = true; rigRoot.add(body);

    var neckPivot = new THREE.Group(); neckPivot.position.set(0, 0.08, 0.42);
    neckPivot.add(new THREE.Mesh(geos.neckGeo, ENEMY_MATS.voxel));
    var headPivot = new THREE.Group(); headPivot.position.set(0, 0.46, 0.52);
    headPivot.add(new THREE.Mesh(geos.headGeo, ENEMY_MATS.voxel));
    var jaw = new THREE.Group(); jaw.position.set(0, -0.05, 0.08);
    jaw.add(new THREE.Mesh(geos.jawGeo, ENEMY_MATS.voxel));
    headPivot.add(jaw); neckPivot.add(headPivot); rigRoot.add(neckPivot);

    var wingL = new THREE.Group(); wingL.position.set(-0.26, 0.14, 0.12);
    wingL.add(new THREE.Mesh(geos.wingInL, ENEMY_MATS.voxel));
    var wingTipL = new THREE.Group(); wingTipL.position.set(-0.70, 0.19, 0.08);
    wingTipL.add(new THREE.Mesh(geos.wingOutL, ENEMY_MATS.voxel));
    wingL.add(wingTipL); rigRoot.add(wingL);

    var wingR = new THREE.Group(); wingR.position.set(0.26, 0.14, 0.12);
    wingR.add(new THREE.Mesh(geos.wingInR, ENEMY_MATS.voxel));
    var wingTipR = new THREE.Group(); wingTipR.position.set(0.70, 0.19, 0.08);
    wingTipR.add(new THREE.Mesh(geos.wingOutR, ENEMY_MATS.voxel));
    wingR.add(wingTipR); rigRoot.add(wingR);

    function makeLeg(s) {
      var leg = new THREE.Group(); leg.position.set(s * 0.24, -0.14, -0.14);
      leg.add(new THREE.Mesh(geos.thighGeo, ENEMY_MATS.voxel));
      var knee = new THREE.Group(); knee.position.set(0, -0.36, -0.06);
      knee.add(new THREE.Mesh(geos.shinGeo, ENEMY_MATS.voxel));
      leg.add(knee); rigRoot.add(leg);
      return { leg: leg, knee: knee };
    }
    var lL = makeLeg(-1), lR = makeLeg(1);

    var tail1 = new THREE.Group(); tail1.position.set(0, -0.04, -0.52);
    tail1.add(new THREE.Mesh(geos.tail1Geo, ENEMY_MATS.voxel));
    var tail2 = new THREE.Group(); tail2.position.set(0, -0.06, -0.54);
    tail2.add(new THREE.Mesh(geos.tail2Geo, ENEMY_MATS.voxel));
    tail1.add(tail2); rigRoot.add(tail1);

    var flying = !!opts.flying;
    return {
      group: group, rigRoot: rigRoot, neckPivot: neckPivot, headPivot: headPivot, jaw: jaw,
      wingL: wingL, wingR: wingR, wingTipL: wingTipL, wingTipR: wingTipR,
      legL: lL.leg, legR: lR.leg, kneeL: lL.knee, kneeR: lR.knee, tail1: tail1, tail2: tail2,
      customAnimate: function (t, phase) {
        var f = Math.sin(t * (flying ? 6.5 : 3.2) + phase);
        if (flying) {
          wingL.rotation.z = 0.22 + f * 0.45;
          wingR.rotation.z = -0.22 - f * 0.45;
          wingTipL.rotation.z = f * 0.30;
          wingTipR.rotation.z = -f * 0.30;
          rigRoot.position.y = 1.38 + Math.sin(t * 3.2 + phase) * 0.14;
        } else {
          wingL.rotation.z = 0.62 + f * 0.08;
          wingR.rotation.z = -0.62 - f * 0.08;
        }
        tail1.rotation.y = Math.sin(t * 2.5 + phase) * 0.16;
        tail2.rotation.y = Math.sin(t * 2.5 + phase - 0.6) * 0.22;
      }
    };
  }

  MT.Models.createRefinedWyvernMesh = createRefinedWyvernMesh;
  ENEMY_REGISTRY.wyvern_fly = {
    id: 'wyvern_fly',
    label: '二足飛龍',
    hp: 2, atk: 4, xp: 3, speed: 3.4, flyY: 1.4, radius: 1.25,
    isUndead: false, canBeGiant: true, hopAnim: false, barCol: '#4ade80',
    createMesh: function () { return createRefinedWyvernMesh({ flying: true, groundOffset: 1.38, scale: 0.72 }); }
  };
})(window.MT = window.MT || {});
