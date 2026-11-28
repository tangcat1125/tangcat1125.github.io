/* 薄適配層：統一回傳 { root, parts, pose, animate, updateDot, setExpr, getFaceAnchor }。
   M2 只建藍史萊姆；龍檔稍後延後載入。
   隊伍色點照 art/M1_head_dots.md 做法 A：MicroVoxelSculptor 體素球＋MeshBasicMaterial(vertexColors)，
   外框＝同一幾何 BackSide、墨色、放大 1.22，再加一圈白環＋隊徽（canvas Sprite，不載入外部圖，file:// 不會污染）。
   M2.1 尺寸（米米）：色核直徑 0.24 m（約 5–6 個體素），外框仍 ×1.22（約 0.29 m）；
   中心高度＝bbox 頂 + 0.10 + 0.12；浮動 ±0.02 m；螢幕色核至少 10 px，僅低於 10 px 時放大、上限 ×1.25。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  MT.Models = MT.Models || {};

  var TEAM_DOT = {
    yellow: { main: 0xfacc15, light: 0xfef08a, dark: 0xa16207, mark: 'star',   css: '#eab308', text: '#a16207', name: '亮黃' },
    green:  { main: 0x16a34a, light: 0x4ade80, dark: 0x14532d, mark: 'ring',   css: '#16a34a', text: '#15803d', name: '翠綠' },
    pink:   { main: 0xec4899, light: 0xf9a8d4, dark: 0x9d174d, mark: 'heart',  css: '#ec4899', text: '#be185d', name: '粉紅' },
    orange: { main: 0xf97316, light: 0xfdba74, dark: 0x9a3412, mark: 'bolt',   css: '#f97316', text: '#c2410c', name: '亮橘' },
    purple: { main: 0xa855f7, light: 0xd8b4fe, dark: 0x6b21a8, mark: 'crown',  css: '#a855f7', text: '#7e22ce', name: '亮紫' },
    cyan:   { main: 0x06b6d4, light: 0x67e8f9, dark: 0x155e75, mark: 'clover', css: '#06b6d4', text: '#0e7490', name: '青藍' }
  };
  var HEAD_MARKS = [
    { id: 'star',   icon: '★', name: '星星' },
    { id: 'ring',   icon: '○', name: '圓環' },
    { id: 'heart',  icon: '♥', name: '愛心' },
    { id: 'bolt',   icon: '⚡', name: '閃電' },
    { id: 'crown',  icon: '♛', name: '皇冠' },
    { id: 'clover', icon: '♣', name: '幸運草' }
  ];
  MT.Models.HEAD_COLORS = TEAM_DOT;
  MT.Models.HEAD_MARKS = HEAD_MARKS;
  var INK = 0x0f172a;
  var VOXEL = 0.044;
  var DOT_RADIUS = 0.12;             // 色核半徑（m）；直徑 0.24 m
  var DOT_GAP = 0.10;                // 距 bbox 頂端
  var BOB_AMP = 0.02, BOB_HZ = 1.2;
  var DOT_MIN_PX = 10, DOT_MAX_BOOST = 1.25;

  var dotGeoCache = {};
  var badgeTex = {};
  var contactShadowTex = null;
  var contactShadowGeo = null;

  function getContactShadowTexture() {
    if (contactShadowTex) return contactShadowTex;
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var g = cv.getContext('2d');
    var grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0.0, 'rgba(15, 32, 18, 0.56)');
    grad.addColorStop(0.45, 'rgba(15, 32, 18, 0.34)');
    grad.addColorStop(0.78, 'rgba(15, 32, 18, 0.11)');
    grad.addColorStop(1.0, 'rgba(15, 32, 18, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    contactShadowTex = new THREE.CanvasTexture(cv);
    contactShadowTex.needsUpdate = true;
    return contactShadowTex;
  }

  function makeContactShadow(radius) {
    if (!contactShadowGeo) {
      contactShadowGeo = new THREE.PlaneGeometry(1, 1);
      contactShadowGeo.rotateX(-Math.PI / 2);
    }
    var mat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.92
    });
    var mesh = new THREE.Mesh(contactShadowGeo, mat);
    mesh.position.set(0, 0.015, 0);
    mesh.scale.set(radius * 2, 1, radius * 2);
    mesh.renderOrder = 1;
    mesh.name = 'contactShadow';
    return mesh;
  }

  /* 預先擷取每個身體網格在 (x, z) 格點上的最低表面頂點（Float32Array），
     讓每幀只需做極輕量矩陣乘法即可算出真實幾何最低世界 Y，完全不穿地也不會因 AABB 旋轉而浮空。 */
  function buildBottomProfile(geo) {
    var pos = geo && geo.attributes && geo.attributes.position;
    if (!pos || pos.count === 0) return new Float32Array(0);
    var cell = 0.08;
    var map = Object.create(null);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var key = Math.round(x / cell) + ',' + Math.round(z / cell);
      var cur = map[key];
      if (!cur || y < cur[1]) map[key] = [x, y, z];
    }
    var keys = Object.keys(map);
    var out = new Float32Array(keys.length * 3);
    for (var k = 0; k < keys.length; k++) {
      var p = map[keys[k]];
      out[k * 3] = p[0];
      out[k * 3 + 1] = p[1];
      out[k * 3 + 2] = p[2];
    }
    return out;
  }

  function computeMinWorldY(items) {
    var minY = Infinity;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], mesh = it.mesh, pts = it.pts;
      if (!mesh.visible || !pts.length) continue;
      var e = mesh.matrixWorld.elements;
      var m1 = e[1], m5 = e[5], m9 = e[9], m13 = e[13];
      for (var j = 0; j < pts.length; j += 3) {
        var wy = m1 * pts[j] + m5 * pts[j + 1] + m9 * pts[j + 2] + m13;
        if (wy < minY) minY = wy;
      }
    }
    return minY;
  }

  function makeHeadDotGeo(colorKey) {
    var ck = TEAM_DOT[colorKey] ? colorKey : 'yellow';
    if (dotGeoCache[ck]) return dotGeoCache[ck];
    var c = TEAM_DOT[ck], b = new MT.Models.MicroVoxelSculptor();
    var r = DOT_RADIUS / VOXEL;      // ≈ 2.727 個體素半徑，直徑約 5–6 格
    b.fillEllipsoid(0, 0, 0, r, r, r,
      function (x, y, z, dx, dy) { return dy > 0.45 ? c.light : (dy > -0.4 ? c.main : c.dark); });
    dotGeoCache[ck] = b.buildGeo(VOXEL);
    return dotGeoCache[ck];
  }

  function drawStar(g, cx, cy, rOut, rIn) {
    g.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 5, b = a + Math.PI / 5;
      if (i === 0) g.moveTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      else g.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      g.lineTo(cx + Math.cos(b) * rIn, cy + Math.sin(b) * rIn);
    }
    g.closePath();
    g.fillStyle = '#0f172a';
    g.fill();
  }

  function drawMark(g, mark) {
    if (mark === 'star') {
      drawStar(g, 64, 64, 24, 10);
    } else if (mark === 'ring') {
      g.beginPath(); g.arc(64, 64, 18, 0, Math.PI * 2);
      g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.stroke();
    } else if (mark === 'heart') {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(64, 84);
      g.bezierCurveTo(64, 84, 38, 66, 38, 52);
      g.bezierCurveTo(38, 40, 52, 36, 64, 48);
      g.bezierCurveTo(76, 36, 90, 40, 90, 52);
      g.bezierCurveTo(90, 66, 64, 84, 64, 84);
      g.fill();
      g.lineWidth = 3; g.strokeStyle = '#0f172a'; g.stroke();
    } else if (mark === 'bolt') {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(70, 36); g.lineTo(46, 66); g.lineTo(62, 66);
      g.lineTo(56, 92); g.lineTo(82, 60); g.lineTo(66, 60);
      g.closePath(); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#0f172a'; g.stroke();
    } else if (mark === 'crown') {
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.moveTo(40, 80); g.lineTo(44, 50); g.lineTo(56, 64);
      g.lineTo(64, 44); g.lineTo(72, 64); g.lineTo(84, 50);
      g.lineTo(88, 80); g.closePath(); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#0f172a'; g.stroke();
    } else if (mark === 'clover') {
      g.fillStyle = '#ffffff';
      [[64, 48], [50, 64], [78, 64], [64, 76]].forEach(function (pt) {
        g.beginPath(); g.arc(pt[0], pt[1], 11, 0, Math.PI * 2); g.fill();
      });
      g.lineWidth = 3; g.strokeStyle = '#0f172a';
      g.beginPath(); g.moveTo(64, 78); g.lineTo(64, 92); g.stroke();
    }
  }

  function getBadgeTexture(mark) {
    var mk = mark || 'star';
    if (badgeTex[mk]) return badgeTex[mk];
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2);
    g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.stroke();
    drawMark(g, mk);
    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    badgeTex[mk] = tex;
    return tex;
  }

  function makeHeadDot(colorKey, markKey) {
    var ck = TEAM_DOT[colorKey] ? colorKey : 'yellow';
    var mk = markKey || TEAM_DOT[ck].mark;
    var g = makeHeadDotGeo(ck);
    var core = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
    var hull = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
    hull.scale.setScalar(1.22);
    var badge = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getBadgeTexture(mk), transparent: true, depthWrite: false, depthTest: false
    }));
    badge.scale.setScalar(0.40);     // 對齊 0.24 m 色核、0.29 m 外框
    badge.renderOrder = 2;
    var grp = new THREE.Group();
    grp.name = 'teamDot';
    grp.userData = { core: core, hull: hull, badge: badge };
    grp.add(core); grp.add(hull); grp.add(badge);
    return grp;
  }

  var _v = new THREE.Vector3();
  var FACE_LOCAL = new THREE.Vector3(0, 0.85, 0.55);

  var DRAGON_SCRIPTS = {
    fire_dragon:  'js/models/dragon_fire.js',
    ice_dragon:   'js/models/dragon_ice.js',
    wood_dragon:  'js/models/dragon_wood.js',
    earth_dragon: 'js/models/dragon_earth.js',
    light_dragon: 'js/models/dragon_light.js',
    dark_dragon:  'js/models/dragon_dark.js'
  };
  var loadingScripts = {};

  MT.Models.ensureLoaded = function (id, cb) {
    var reg = (MT.Models.ENEMY_REGISTRY || {})[id] || (MT.Models.DRAGON_REGISTRY || {})[id];
    if (reg) { if (cb) cb(true); return; }
    var src = DRAGON_SCRIPTS[id];
    if (!src) { if (cb) cb(false); return; }
    if (loadingScripts[id]) { loadingScripts[id].push(cb); return; }
    loadingScripts[id] = [cb];
    var s = document.createElement('script');
    s.src = src;
    s.onload = function () {
      var list = loadingScripts[id] || [];
      delete loadingScripts[id];
      list.forEach(function (fn) { if (fn) fn(true); });
    };
    s.onerror = function () {
      var list = loadingScripts[id] || [];
      delete loadingScripts[id];
      list.forEach(function (fn) { if (fn) fn(false); });
    };
    document.body.appendChild(s);
  };

  MT.Models.create = function (id, opts) {
    opts = opts || {};
    var def = (MT.Models.ENEMY_REGISTRY || {})[id] || (MT.Models.DRAGON_REGISTRY || {})[id];
    if (!def || typeof def.createMesh !== 'function') throw new Error('MT.Models.create: 尚未載入模型 ' + id);
    var mesh = def.createMesh();
    var inner = mesh.group;
    inner.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    var root = new THREE.Group();
    root.name = id;
    root.add(inner);

    /* 收集本體網格的底面支撐點（不含色點、陰影、特效），用於每幀精準防穿地 */
    var groundItems = [];
    inner.traverse(function (o) {
      if (o.isMesh && o.geometry) groundItems.push({ mesh: o, pts: buildBottomProfile(o.geometry) });
    });

    /* 色點中心高度＝該怪物 bbox 頂 + 0.10 + 半徑 0.12（用 Box3 量，不寫死） */
    var bbox = new THREE.Box3().setFromObject(inner);
    var top = bbox.max.y;
    var groundY = (MT.CONFIG && MT.CONFIG.physics && MT.CONFIG.physics.groundY != null) ? MT.CONFIG.physics.groundY : 0.016;
    var restGroundOffset = Math.max(0, groundY - bbox.min.y);
    inner.position.y = restGroundOffset;
    var footRadius = Math.max(0.48, Math.max(bbox.max.x - bbox.min.x, bbox.max.z - bbox.min.z) * 0.62);
    var contactShadow = makeContactShadow(footRadius);
    root.add(contactShadow);
    var dotBaseY = top + DOT_GAP + DOT_RADIUS;

    var parts = { inner: inner, body: inner.children[0] || inner, armL: mesh.armL, armR: mesh.armR, legL: mesh.legL, legR: mesh.legR, dot: null };
    // M2.2：連對爆發／拉鋸／脫力演出（冷汗、用力拉、脫力）；須在色點加入前掛上，才能只收集模型本體的材質
    var fxHolder = {};
    var getFaceWorld = function (out) { return inner.localToWorld(out.copy(FACE_LOCAL)); };
    if (MT.StreakFx) MT.StreakFx.attach(fxHolder, {
      inner: inner, parts: parts, root: root, def: def, side: opts.side, phase: (opts.phase != null) ? opts.phase : 0, slot: opts.slot || 0,
      getAnchor: getFaceWorld
    });
    // 個性系統（6 種個性表情、開場自動演出與頭頂小特效；不影響力量與體重）
    var pHolder = {};
    if (MT.Personality && MT.Personality.attach) MT.Personality.attach(pHolder, {
      id: id, inner: inner, parts: parts, root: root, side: opts.side, phase: (opts.phase != null) ? opts.phase : 0, slot: opts.slot || 0,
      setBaseFace: fxHolder.setBaseFace,
      getAnchor: getFaceWorld
    });
    if (opts.team) {
      parts.dot = makeHeadDot(opts.team, opts.mark);
      parts.dot.position.set(0, dotBaseY, 0);
      inner.add(parts.dot);
    }

    var phase = (opts.phase != null) ? opts.phase : Math.random() * Math.PI * 2;
    var pose = { hop: 1, speed: 1, bow: 0, pull: 0, jump: 0, shake: 0, handshake: 0, tugging: 0, slip: 0, stumble: 0 };

    function updateDot(camera, viewH) {
      if (fxHolder.fxBillboard) fxHolder.fxBillboard(camera, viewH);
      if (pHolder.pBillboard) pHolder.pBillboard(camera);
      if (!parts.dot) return;
      parts.dot.getWorldPosition(_v);
      var dist = Math.max(0.5, camera.position.distanceTo(_v));
      var focal = (viewH * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      var px = (DOT_RADIUS * 2) * focal / dist;          // 未放大時的色核像素
      var boost = 1;
      if (px < DOT_MIN_PX) boost = Math.min(DOT_MAX_BOOST, DOT_MIN_PX / Math.max(px, 0.001));
      parts.dot.scale.setScalar(boost);
    }

    var lastMinY = groundY;
    var actor = {
      id: id, root: root, parts: parts, pose: pose, dotBaseY: dotBaseY,
      animate: function (t) {
        var w = t * 3.1 * pose.speed + phase;
        var s = Math.sin(w);
        var bowDamp = 1 - Math.min(1, pose.bow) * 0.85;     // 鞠躬時腳步站穩，不跟著彈跳
        var tugOn = pose.tugging || 0;
        var hopY = Math.abs(s) * 0.055 * pose.hop * bowDamp * (1 - tugOn * 0.55) + pose.jump;
        inner.position.x = 0;
        inner.position.y = restGroundOffset + hopY;
        inner.position.z = 0;
        inner.rotation.x = pose.bow * 0.58 - pose.pull * 0.34;
        inner.rotation.y = 0;
        inner.rotation.z = 0;
        var swing = s * 0.28 * Math.min(pose.speed, 1.6) * bowDamp;
        if (parts.armL) { parts.armL.rotation.x = 0; parts.armL.rotation.z = swing; }
        if (parts.armR) { parts.armR.rotation.x = 0; parts.armR.rotation.z = -swing; }
        if (parts.legL) parts.legL.rotation.x = swing * 0.35;
        if (parts.legR) parts.legR.rotation.x = -swing * 0.35;

        // 比賽進行中持續拔河用力動作（嘿咻嘿咻後仰拉繩、雙手緊抓前伸、腳步踩穩抖動）
        if (tugOn > 0.001) {
          var heave = Math.sin(t * 5.4 + phase * 0.65);          // 持續一拉一放的節奏
          var brace = 0.5 + 0.5 * heave;                         // 0..1 發力週期
          var strainTremor = Math.sin(t * 28 + phase * 2.1) * 0.025 * tugOn;
          inner.rotation.x -= (0.20 + brace * 0.16) * tugOn;     // 持續往後傾用力拉
          inner.position.z -= (0.06 + brace * 0.12 + pose.pull * 0.14) * tugOn;
          inner.rotation.z += Math.sin(t * 5.4 + phase) * 0.08 * tugOn + strainTremor;
          // 雙手伸向前緊抓繩子並隨發力前後抽拉
          var armPull = -0.88 - brace * 0.22 - pose.pull * 0.25;
          if (parts.armL) { parts.armL.rotation.x = armPull * tugOn; parts.armL.rotation.z = -0.26 * tugOn; }
          if (parts.armR) { parts.armR.rotation.x = armPull * tugOn; parts.armR.rotation.z =  0.26 * tugOn; }
          // 雙腳快速小碎步蹬地
          var dig = Math.sin(t * 14 + phase) * 0.42 * tugOn;
          if (parts.legL) parts.legL.rotation.x = dig;
          if (parts.legR) parts.legR.rotation.x = -dig;
        }
        // 答錯／超時：腳滑踉蹌往前栽一下、雙手亂揮再趕緊拉穩
        if (pose.slip > 0.001) {
          var sl = pose.slip;
          inner.rotation.x += 0.36 * sl;
          inner.rotation.z += Math.sin(t * 26 + phase) * 0.24 * sl;
          inner.position.z += 0.16 * sl;
          if (parts.armL) parts.armL.rotation.z += 0.55 * sl;
          if (parts.armR) parts.armR.rotation.z -= 0.55 * sl;
        }
        // 被對手答對猛拉過去：身體被扯向前、努力煞車穩住
        if (pose.stumble > 0.001) {
          var sb = pose.stumble;
          inner.rotation.x += 0.24 * sb;
          inner.position.z += 0.14 * sb;
          inner.rotation.z += Math.sin(t * 22 + phase) * 0.14 * sb;
        }

        if (mesh.customAnimate) mesh.customAnimate(t, phase);
        if (parts.dot) parts.dot.position.y = dotBaseY + BOB_AMP * Math.sin(Math.PI * 2 * BOB_HZ * t + phase);
        if (fxHolder.fxAnimate) fxHolder.fxAnimate(t);      // M2.2：在基本姿勢之上疊加冷汗／用力拉／脫力
        if (pHolder.pAnimate) pHolder.pAnimate(t, pose);    // 個性動作（於防穿地之前疊加，確保絕不穿地）
        if (tugOn > 0.001) {
          var sq = (0.5 + 0.5 * Math.sin(t * 5.4 + phase * 0.65)) * 0.055 * tugOn;
          inner.scale.set(inner.scale.x * (1 + sq), inner.scale.y * (1 - sq), inner.scale.z * (1 + sq));
        }

        // 開局甩甩身體（果凍抖動＋雙手拍拍）
        if (pose.shake > 0.001) {
          var sh = pose.shake;
          var jw = Math.sin(t * 32 + phase) * 0.14 * sh;
          inner.rotation.y += Math.sin(t * 36 + phase) * 0.44 * sh;
          inner.rotation.z += Math.sin(t * 28 + phase) * 0.24 * sh;
          inner.scale.set(inner.scale.x * (1 + jw), inner.scale.y * (1 - jw * 0.75), inner.scale.z * (1 + jw));
          if (parts.armL) parts.armL.rotation.z += Math.sin(t * 36 + phase) * 0.72 * sh;
          if (parts.armR) parts.armR.rotation.z -= Math.sin(t * 36 + phase) * 0.72 * sh;
        }
        // 結束相互握手（伸手向前同步上下搖動）
        if (pose.handshake > 0.001) {
          var hs = pose.handshake;
          var pump = Math.sin(t * 14) * 0.34 * hs;
          inner.rotation.x += 0.14 * hs;
          if (parts.armL) { parts.armL.rotation.x = -0.92 * hs + pump; parts.armL.rotation.z = -0.22 * hs; }
          if (parts.armR) { parts.armR.rotation.x = -0.92 * hs + pump; parts.armR.rotation.z =  0.22 * hs; }
        }

        // 地面線物理防穿地：任何姿勢／模型最低世界座標皆不可低於 groundY
        root.updateMatrixWorld(true);
        var minY = computeMinWorldY(groundItems);
        if (minY < groundY) {
          inner.position.y += (groundY - minY);
          root.updateMatrixWorld(true);
          minY = groundY;
        }
        lastMinY = minY;

        if (contactShadow) {
          var actualLift = Math.max(0, minY - groundY);
          var lift = Math.max(0, Math.min(1, actualLift / 1.4));
          var sc = footRadius * 2 * (1 - lift * 0.32);
          contactShadow.scale.set(sc, 1, sc);
          contactShadow.material.opacity = 0.92 * (1 - lift * 0.45);
        }
      },
      getMinWorldY: function () { return lastMinY; },
      updateDot: updateDot,
      setExpr: function () { /* M5：外掛臉片 */ },
      getFaceAnchor: function (out) {
        var v = out || new THREE.Vector3();
        return inner.localToWorld(v.copy(FACE_LOCAL));
      }
    };
    actor.setHeadTag = function (colorKey, markKey) {
      if (!parts.dot || !parts.dot.userData) return;
      var ck = TEAM_DOT[colorKey] ? colorKey : 'yellow';
      var mk = markKey || TEAM_DOT[ck].mark;
      var g = makeHeadDotGeo(ck);
      parts.dot.userData.core.geometry = g;
      parts.dot.userData.hull.geometry = g;
      parts.dot.userData.badge.material.map = getBadgeTexture(mk);
      parts.dot.userData.badge.material.needsUpdate = true;
    };
    actor.setStreakFx = fxHolder.setStreakFx || function () {};
    actor.setFace = fxHolder.setFace || function () {};            // M2.2 最小版：只換眼和嘴
    actor.setBaseFace = fxHolder.setBaseFace || function () {};
    actor.setPersonality = pHolder.setPersonality || function () {};
    actor.getPersonality = pHolder.getPersonality || function () { return null; };
    actor.setPersonalityMood = pHolder.setPersonalityMood || function () {};
    actor.setPersonalityMode = pHolder.setPersonalityMode || function () {};
    actor.fxInfo = fxHolder.fxInfo || function () { return null; };
    actor.fxReset = fxHolder.fxReset || function () {};
    return actor;
  };
})(window.MT = window.MT || {});
