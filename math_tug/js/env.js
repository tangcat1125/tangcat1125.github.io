/* 場景環境：自然草皮、流動藍天白雲、左上主光源與柔和陰影。
   純程式化 CanvasTexture＋3D 幾何，零外部貼圖載入，完全相容 file:// 雙擊執行。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;

  /* 簡易可重現偽亂數，確保每次開啟草地與花草配置一致且自然 */
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* ---------- 1. 程式化草皮紋理（色彩＋凹凸） ---------- */
  function makeGrassTextures(renderer) {
    var size = 512;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var g = cv.getContext('2d');

    var bv = document.createElement('canvas');
    bv.width = bv.height = size;
    var bg = bv.getContext('2d');

    var rng = makeRng(20261128);

    // 基底草色＋極輕微草坪條紋感
    g.fillStyle = '#5da642';
    g.fillRect(0, 0, size, size);
    bg.fillStyle = '#787878';
    bg.fillRect(0, 0, size, size);

    // 柔和草坪修剪色帶（無縫週期）
    for (var sy = 0; sy < 4; sy++) {
      if (sy % 2 === 0) {
        g.fillStyle = 'rgba(130, 205, 92, 0.14)';
        g.fillRect(0, sy * (size / 4), size, size / 4);
      } else {
        g.fillStyle = 'rgba(52, 112, 38, 0.10)';
        g.fillRect(0, sy * (size / 4), size, size / 4);
      }
    }

    // 有機深淺草斑（wrap 邊緣確保無縫平鋪）
    function drawWrappedCircle(ctx, x, y, r, style) {
      ctx.fillStyle = style;
      for (var ox = -1; ox <= 1; ox++) {
        for (var oy = -1; oy <= 1; oy++) {
          var cx = x + ox * size, cy = y + oy * size;
          if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    var patchColors = [
      'rgba(74, 142, 52, 0.18)',
      'rgba(116, 190, 78, 0.18)',
      'rgba(86, 160, 60, 0.16)',
      'rgba(138, 202, 86, 0.12)'
    ];
    for (var p = 0; p < 140; p++) {
      var px = rng() * size, py = rng() * size, pr = 14 + rng() * 34;
      drawWrappedCircle(g, px, py, pr, patchColors[p % patchColors.length]);
      drawWrappedCircle(bg, px, py, pr, (p % 2 === 0) ? 'rgba(160,160,160,0.14)' : 'rgba(90,90,90,0.14)');
    }

    // 細密草葉筆觸（雙層：深底葉＋亮尖葉，並做邊緣無縫）
    var bladeDark = ['#3f7f2d', '#498e35', '#51993b'];
    var bladeMid  = ['#62b046', '#6ebb4f', '#5aa441'];
    var bladeTip  = ['#82cc5d', '#94d66b', '#75c253'];

    function drawBlade(x, y, len, lean, w, color, bumpVal) {
      for (var ox = -1; ox <= 1; ox++) {
        for (var oy = -1; oy <= 1; oy++) {
          var bx = x + ox * size, by = y + oy * size;
          if (bx < -16 || bx > size + 16 || by < -16 || by > size + 16) continue;
          g.strokeStyle = color;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(bx, by);
          g.quadraticCurveTo(bx + lean * 0.5, by - len * 0.55, bx + lean, by - len);
          g.stroke();

          bg.strokeStyle = bumpVal;
          bg.lineWidth = w;
          bg.beginPath();
          bg.moveTo(bx, by);
          bg.lineTo(bx + lean, by - len);
          bg.stroke();
        }
      }
    }

    g.lineCap = 'round';
    bg.lineCap = 'round';
    for (var i = 0; i < 4200; i++) {
      var x = rng() * size;
      var y = rng() * size;
      var len = 5 + rng() * 9;
      var lean = (rng() - 0.42) * 5;
      var w = 1.0 + rng() * 1.4;
      var pick = rng();
      var col = pick < 0.34 ? bladeDark[(i) % 3] : (pick < 0.76 ? bladeMid[(i) % 3] : bladeTip[(i) % 3]);
      var bvCol = pick < 0.34 ? 'rgba(70,70,70,0.55)' : (pick < 0.76 ? 'rgba(145,145,145,0.55)' : 'rgba(215,215,215,0.65)');
      drawBlade(x, y, len, lean, w, col, bvCol);
    }

    // 零星小三葉草／微亮點
    for (var c = 0; c < 110; c++) {
      var cx = rng() * size, cy = rng() * size;
      g.fillStyle = (c % 5 === 0) ? 'rgba(254, 249, 195, 0.55)' : 'rgba(163, 230, 118, 0.45)';
      g.fillRect(cx, cy, 2, 2);
    }

    var map = new THREE.CanvasTexture(cv);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(14, 9);
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

    var bump = new THREE.CanvasTexture(bv);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(14, 9);

    if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
      var aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      map.anisotropy = aniso;
      bump.anisotropy = aniso;
    }

    return { map: map, bump: bump };
  }

  /* ---------- 2. 程式化泥土賽道紋理（柔化草緣） ---------- */
  function makePathTexture(renderer) {
    var w = 512, h = 128;
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var g = cv.getContext('2d');
    var rng = makeRng(7741);

    // 柔邊漸層泥土底（上下緣柔化融入草皮）
    var grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.00, 'rgba(182, 148, 92, 0.0)');
    grad.addColorStop(0.11, 'rgba(188, 154, 98, 0.85)');
    grad.addColorStop(0.24, 'rgba(202, 168, 110, 0.98)');
    grad.addColorStop(0.50, 'rgba(210, 177, 118, 1.0)');
    grad.addColorStop(0.76, 'rgba(200, 166, 108, 0.98)');
    grad.addColorStop(0.89, 'rgba(184, 150, 94, 0.85)');
    grad.addColorStop(1.00, 'rgba(182, 148, 92, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // 左右兩端柔化
    g.globalCompositeOperation = 'destination-in';
    var hGrad = g.createLinearGradient(0, 0, w, 0);
    hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.04, 'rgba(255,255,255,1)');
    hGrad.addColorStop(0.96, 'rgba(255,255,255,1)');
    hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    g.fillStyle = hGrad;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-atop';

    // 細碎砂土與腳步踩踏痕
    for (var i = 0; i < 1600; i++) {
      var x = rng() * w;
      var y = 10 + rng() * (h - 20);
      var r = 0.8 + rng() * 2.2;
      g.fillStyle = (i % 3 === 0) ? 'rgba(148, 114, 66, 0.24)'
                  : (i % 3 === 1) ? 'rgba(232, 206, 156, 0.24)'
                  : 'rgba(166, 130, 78, 0.18)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // 賽道邊緣點綴零星小草叢，讓交界更自然
    g.globalCompositeOperation = 'source-over';
    for (var k = 0; k < 220; k++) {
      var gx = 16 + rng() * (w - 32);
      var topEdge = (k % 2 === 0);
      var gy = topEdge ? (4 + rng() * 14) : (h - 18 + rng() * 14);
      g.fillStyle = (k % 3 === 0) ? 'rgba(84, 154, 56, 0.55)' : 'rgba(104, 176, 72, 0.45)';
      g.fillRect(gx, gy, 2 + rng() * 3, 2 + rng() * 2);
    }

    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    return tex;
  }

  /* ---------- 3. 立體草叢與野花（InstancedMesh，僅 2 個 Draw Call） ---------- */
  function buildGrassDetails(scene) {
    var rng = makeRng(99103);

    // 單支小草葉幾何（兩片交叉三角形草葉，輕量且立體）
    var bladeGeo = new THREE.ConeGeometry(0.08, 0.34, 4);
    bladeGeo.translate(0, 0.16, 0);
    var bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.88, metalness: 0.0
    });

    var tuftCount = 380;
    var tufts = new THREE.InstancedMesh(bladeGeo, bladeMat, tuftCount);
    tufts.receiveShadow = true;
    tufts.castShadow = false;
    tufts.name = 'grassTufts';

    var dummy = new THREE.Object3D();
    var color = new THREE.Color();
    var tuftPalette = [0x4c9a36, 0x5fb244, 0x73c452, 0x3f8a2e, 0x84ce5e];
    var tuftData = [];

    var placed = 0, guard = 0;
    while (placed < tuftCount && guard < 4000) {
      guard++;
      var x = (rng() - 0.5) * 52;
      var z = -19.5 + rng() * 36;
      // 避開中央泥土賽道（z: -1.6..2.8, x: -11.5..11.5）與開場列隊走道（z: 4.9..7.1, x: -12..12）
      if (Math.abs(x) < 11.4 && z > -1.7 && z < 2.6) continue;
      if (Math.abs(x) < 10.5 && z > 4.9 && z < 7.1) continue;

      var sx = 0.7 + rng() * 0.9;
      var sy = 0.65 + rng() * 1.05;
      var ry = rng() * Math.PI * 2;
      var tilt = (rng() - 0.5) * 0.25;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(tilt, ry, (rng() - 0.5) * 0.2);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      tufts.setMatrixAt(placed, dummy.matrix);

      color.setHex(tuftPalette[placed % tuftPalette.length]);
      tufts.setColorAt(placed, color);
      tuftData.push({ x: x, z: z, sx: sx, sy: sy, ry: ry, tilt: tilt, ph: rng() * Math.PI * 2 });
      placed++;
    }
    tufts.count = placed;
    tufts.instanceMatrix.needsUpdate = true;
    if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
    scene.add(tufts);

    // 零星小體素野花（增加草地層次）
    var flowerGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    var flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
    var flowerCount = 48;
    var flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    flowers.name = 'meadowFlowers';
    var flowerPalette = [0xfef08a, 0xffffff, 0xfbcfe8, 0xfde047, 0xe0f2fe];
    var fPlaced = 0;
    guard = 0;
    while (fPlaced < flowerCount && guard < 1000) {
      guard++;
      var fx = (rng() - 0.5) * 44;
      var fz = -18 + rng() * 31;
      if (Math.abs(fx) < 11.8 && fz > -2.2 && fz < 3.0) continue;
      if (Math.abs(fx) < 10.8 && fz > 4.6 && fz < 7.4) continue;
      dummy.position.set(fx, 0.12 + rng() * 0.08, fz);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      var fs = 0.75 + rng() * 0.6;
      dummy.scale.set(fs, fs, fs);
      dummy.updateMatrix();
      flowers.setMatrixAt(fPlaced, dummy.matrix);
      color.setHex(flowerPalette[fPlaced % flowerPalette.length]);
      flowers.setColorAt(fPlaced, color);
      fPlaced++;
    }
    flowers.count = fPlaced;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    scene.add(flowers);

    // 遠方低緩草丘（柔化地平線邊緣，不遮擋天空與白雲）
    var hillGroup = new THREE.Group();
    hillGroup.name = 'distantHills';
    var hillSpecs = [
      { x: -24, z: -22.5, rx: 14, ry: 2.0, rz: 5.5, col: 0x5ea849 },
      { x:  -5, z: -23.5, rx: 16, ry: 1.7, rz: 5.2, col: 0x67b352 },
      { x:  16, z: -22.8, rx: 15, ry: 2.1, rz: 5.5, col: 0x58a245 },
      { x:  32, z: -21.5, rx: 13, ry: 1.8, rz: 5.0, col: 0x64af50 }
    ];
    var hillGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    hillSpecs.forEach(function (h) {
      var m = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({
        color: h.col, roughness: 0.95, metalness: 0.0
      }));
      m.position.set(h.x, -0.25, h.z);
      m.scale.set(h.rx, h.ry, h.rz);
      m.receiveShadow = false;
      hillGroup.add(m);
    });
    scene.add(hillGroup);

    return { tufts: tufts, tuftData: tuftData, dummy: dummy };
  }

  /* ---------- 4. 漸層藍天穹頂（含左上方太陽微光） ---------- */
  function buildSkyDome(scene) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    var g = cv.getContext('2d');

    // 垂直藍天漸層（天頂深藍 → 中段亮天藍 → 地平線柔亮淺藍）
    var skyGrad = g.createLinearGradient(0, 0, 0, 256);
    skyGrad.addColorStop(0.00, '#2f8ae0');
    skyGrad.addColorStop(0.24, '#56aef0');
    skyGrad.addColorStop(0.44, '#88ccf8');
    skyGrad.addColorStop(0.53, '#cbe9fd');
    skyGrad.addColorStop(0.62, '#e2f4ff');
    skyGrad.addColorStop(1.00, '#a6d68c');
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, 512, 256);

    // 左上方太陽柔光暈（對應主光源方向 (-11, 17, 11)）
    var sunX = 148, sunY = 82;
    var halo = g.createRadialGradient(sunX, sunY, 6, sunX, sunY, 90);
    halo.addColorStop(0.0, 'rgba(255, 252, 224, 0.85)');
    halo.addColorStop(0.25, 'rgba(255, 246, 200, 0.38)');
    halo.addColorStop(0.65, 'rgba(255, 242, 195, 0.10)');
    halo.addColorStop(1.0, 'rgba(255, 242, 195, 0.0)');
    g.fillStyle = halo;
    g.fillRect(sunX - 95, sunY - 95, 190, 190);

    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

    var dome = new THREE.Mesh(
      new THREE.SphereGeometry(115, 32, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    dome.name = 'skyDome';
    // 旋轉使太陽柔光對準預設鏡頭看到的左上方
    dome.rotation.y = -Math.PI * 0.18;
    scene.add(dome);
    return dome;
  }

  /* ---------- 5. 流動的 3D 體素蓬鬆白雲 ---------- */
  function buildClouds(scene) {
    var group = new THREE.Group();
    group.name = 'flowingClouds';

    var topMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x304050, emissiveIntensity: 0.16 });
    var midMat = new THREE.MeshLambertMaterial({ color: 0xf4faff, emissive: 0x26384a, emissiveIntensity: 0.12 });
    var botMat = new THREE.MeshLambertMaterial({ color: 0xd8ecfb, emissive: 0x1e3044, emissiveIntensity: 0.10 });
    var boxGeo = new THREE.BoxGeometry(1, 1, 1);

    function makeCloud(scale, style) {
      var c = new THREE.Group();
      // 體素堆疊蓬鬆雲朵（上白下微藍，搭配左上光源立體感）
      var puffs = style === 0 ? [
        [0, 0.0, 0, 4.4, 0.85, 2.0, botMat],
        [-1.3, 0.45, 0.1, 2.4, 1.0, 1.7, midMat],
        [1.4, 0.4, -0.1, 2.2, 0.9, 1.6, midMat],
        [-0.2, 0.85, 0.05, 2.5, 1.15, 1.6, topMat],
        [0.9, 0.72, 0.15, 1.5, 0.85, 1.3, topMat]
      ] : style === 1 ? [
        [0, 0.0, 0, 5.4, 0.8, 2.1, botMat],
        [-1.8, 0.42, 0, 2.3, 0.95, 1.7, midMat],
        [0.1, 0.62, 0.1, 2.9, 1.15, 1.8, topMat],
        [2.0, 0.35, -0.1, 2.0, 0.85, 1.5, midMat],
        [-0.8, 0.98, 0, 1.8, 0.9, 1.4, topMat]
      ] : [
        [0, 0.0, 0, 3.4, 0.75, 1.6, botMat],
        [-0.8, 0.45, 0.05, 2.0, 0.95, 1.4, topMat],
        [0.9, 0.38, -0.05, 1.8, 0.82, 1.3, midMat]
      ];
      for (var i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        var m = new THREE.Mesh(boxGeo, p[6]);
        m.position.set(p[0], p[1], p[2]);
        m.scale.set(p[3], p[4], p[5]);
        c.add(m);
      }
      c.scale.setScalar(scale);
      return c;
    }

    // 雲層分佈：
    // 前景/中景天空帶（z = -28..-50, y = 2.6..7.2）在預設鏡頭正上方清晰可見並持續流動
    // 高空雲層（y = 9.5..15.5）在老師拖曳旋轉鏡頭仰看時依然豐富自然
    var specs = [
      // 預設鏡頭可見天空帶（三層視差）
      { x: -34, y: 4.4, z: -34, s: 1.15, spd: 0.95, st: 0 },
      { x: -18, y: 5.5, z: -40, s: 1.35, spd: 0.65, st: 1 },
      { x:  -4, y: 3.9, z: -31, s: 0.95, spd: 1.10, st: 2 },
      { x:  11, y: 5.2, z: -37, s: 1.25, spd: 0.80, st: 0 },
      { x:  26, y: 4.2, z: -33, s: 1.05, spd: 0.98, st: 1 },
      { x:  42, y: 5.7, z: -42, s: 1.40, spd: 0.60, st: 0 },
      { x: -46, y: 3.5, z: -44, s: 1.30, spd: 0.55, st: 2 },
      { x: -26, y: 6.4, z: -48, s: 1.55, spd: 0.48, st: 1 },
      { x:   3, y: 6.2, z: -46, s: 1.50, spd: 0.52, st: 0 },
      { x:  32, y: 6.5, z: -49, s: 1.60, spd: 0.45, st: 1 },
      // 較高空與兩側雲層（旋轉鏡頭時環繞感）
      { x: -38, y: 11.5, z: -26, s: 1.30, spd: 0.85, st: 1 },
      { x: -12, y: 12.8, z: -22, s: 1.20, spd: 0.92, st: 0 },
      { x:  16, y: 11.8, z: -25, s: 1.35, spd: 0.78, st: 1 },
      { x:  40, y: 13.2, z: -20, s: 1.15, spd: 0.88, st: 2 },
      { x: -28, y: 10.2, z:  -6, s: 1.10, spd: 1.02, st: 2 },
      { x:  22, y: 10.8, z:  -4, s: 1.15, spd: 0.96, st: 0 },
      { x:  -6, y: 14.2, z:  10, s: 1.25, spd: 0.75, st: 1 }
    ];

    var items = [];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      var mesh = makeCloud(sp.s, sp.st);
      mesh.position.set(sp.x, sp.y, sp.z);
      group.add(mesh);
      items.push({ mesh: mesh, baseY: sp.y, speed: sp.spd, phase: i * 1.17 });
    }

    scene.add(group);
    return { group: group, items: items, limitX: 56 };
  }

  /* ---------- 6. 建立整體場景環境 ---------- */
  MT.Env = {
    build: function (scene, renderer) {
      scene.background = new THREE.Color(0x88ccf8);
      scene.fog = new THREE.Fog(0xc6e6fa, 44, 108);

      // 天空穹頂與流動白雲
      var sky = buildSkyDome(scene);
      var clouds = buildClouds(scene);

      // 光源統一在左上方：自然日光＋草地反光＋右側柔和補光
      var hemi = new THREE.HemisphereLight(0xe4f4ff, 0x5c7d3b, 0.85);
      hemi.position.set(0, 20, 0);
      scene.add(hemi);

      var sun = new THREE.DirectionalLight(0xfff5dc, 1.48);
      sun.position.set(-11, 17, 11);   // 左上前方主光源
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 48;
      sun.shadow.camera.left = -17;
      sun.shadow.camera.right = 17;
      sun.shadow.camera.top = 12;
      sun.shadow.camera.bottom = -12;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.025;
      sun.shadow.radius = 2.5;
      scene.add(sun);

      // 右後方柔和天空補光（避免背光面死黑，不投射第二個影子）
      var fill = new THREE.DirectionalLight(0xbde0ff, 0.34);
      fill.position.set(10, 7, -9);
      scene.add(fill);

      scene.add(new THREE.AmbientLight(0xffffff, 0.14));

      // 自然紋理草皮地面（後緣維持在 z ≈ -20.5，保留上方開闊藍天白雲）
      var grassTex = makeGrassTextures(renderer);
      var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(76, 44),
        new THREE.MeshStandardMaterial({
          map: grassTex.map,
          bumpMap: grassTex.bump,
          bumpScale: 0.06,
          roughness: 0.92,
          metalness: 0.01
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, 0, 1.5);
      ground.receiveShadow = true;
      ground.name = 'grassGround';
      scene.add(ground);

      // 柔邊泥土拔河賽道
      var pathTex = makePathTexture(renderer);
      var path = new THREE.Mesh(
        new THREE.PlaneGeometry(25.8, 4.0),
        new THREE.MeshStandardMaterial({
          map: pathTex,
          transparent: true,
          roughness: 0.90,
          metalness: 0.01,
          depthWrite: false
        })
      );
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0.012, 0.5);
      path.receiveShadow = true;
      path.name = 'dirtPath';
      scene.add(path);

      // 立體小草叢、野花與遠方低緩草丘
      var grassDetails = buildGrassDetails(scene);
      var swayTick = 0;

      function update(dt, t) {
        // 白雲持續由左向右流動＋極輕微上下漂浮
        var items = clouds.items, lim = clouds.limitX;
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          it.mesh.position.x += it.speed * dt;
          if (it.mesh.position.x > lim) it.mesh.position.x = -lim;
          it.mesh.position.y = it.baseY + Math.sin(t * 0.45 + it.phase) * 0.12;
        }

        // 草叢微風輕擺（節流每 2 幀更新一次，兼顧流暢度與 60fps）
        swayTick++;
        if ((swayTick & 1) === 0 && grassDetails.tuftData.length) {
          var td = grassDetails.tuftData, dm = grassDetails.dummy, tufts = grassDetails.tufts;
          for (var j = 0; j < td.length; j++) {
            var d = td[j];
            var wind = Math.sin(t * 1.9 + d.x * 0.25 + d.ph) * 0.09;
            dm.position.set(d.x, 0, d.z);
            dm.rotation.set(d.tilt, d.ry, wind);
            dm.scale.set(d.sx, d.sy, d.sx);
            dm.updateMatrix();
            tufts.setMatrixAt(j, dm.matrix);
          }
          tufts.instanceMatrix.needsUpdate = true;
        }
      }

      return {
        sky: sky,
        clouds: clouds,
        sun: sun,
        ground: ground,
        path: path,
        update: update
      };
    }
  };
})(window.MT = window.MT || {});
