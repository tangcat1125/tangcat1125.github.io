/* 體素標題字：把字串拼成像素方塊字，方塊一顆顆掉下來、彈跳後組成文字。
   字形來源：
     1) window.MT_GLYPHS（美術 art/font/title_glyphs.json 轉出）：{ cell:16, glyphs:{ "怪":[16 列 '0'/'1'] ... } }
     2) 沒有 MT_GLYPHS 或缺字時，用離屏 2D canvas 以系統 CJK 字型畫字，再用 getImageData 二值化成位圖
        （canvas 文字不會被污染，不載入任何外部字型）。這條備援路徑保留，兩條路徑共用同一個渲染。
   外觀（美術規格 art/title_pixels.json）：
     - 每個實心格＝深度 3 的方塊；正面 #fef3c7、頂面 #fffbeb、側面／底面 #d97706。
     - 實體外加 1 個體素的墨色外殼 #0f172a（不烤進 16×16 格子）。
     - 落地陰影 #78350f：貼在字後面一層，向右下偏 1 格。
     - 字距 3 格、行距 4 格；兩行置中。
   M2.1 效能：合成單一 BufferGeometry，只留外露面（相鄰共用面、背面、被夾在中間的深度層都不建），
   頂點色分 front/top/side/outline/shadow。掉落動畫用頂點屬性 aDelay + uniform uTime（onBeforeCompile）。
   外殼／陰影與所屬實心格同一 delay、同一位移。組好之後凍結，不再改 uniform。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var FONT = '"Noto Sans CJK TC","Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
  var FALLBACK_CELL = 16;
  var DEFAULT_PALETTE = { main: '#fef3c7', top: '#fffbeb', side: '#d97706', outline: '#0f172a', shadow: '#78350f' };
  var DROP_DUR = 0.85;
  var BEFORE_TRI_PER_VOXEL = 12;     // 舊版：每顆 InstancedMesh 立方體 12 個三角形

  function bitmapFromCanvas(ch, cell) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = cell;
    var g = cv.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, cell, cell);
    g.fillStyle = '#000';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 ' + Math.round(cell * 0.98) + 'px ' + FONT;
    g.fillText(ch, cell / 2, cell / 2 + cell * 0.04);
    var d = g.getImageData(0, 0, cell, cell).data, rows = [];
    for (var y = 0; y < cell; y++) {
      var r = '';
      for (var x = 0; x < cell; x++) r += d[(y * cell + x) * 4 + 3] > 96 ? '1' : '0';
      rows.push(r);
    }
    return rows;
  }

  function glyphFor(ch, glyphs, cell) {
    if (glyphs && glyphs.glyphs && glyphs.glyphs[ch]) return { rows: glyphs.glyphs[ch], source: 'glyph' };
    return { rows: bitmapFromCanvas(ch, cell), source: 'canvas' };
  }

  var EASE_GLSL = [
    'float easeOutBounce(float t) {',
    '  if (t <= 0.0) return 0.0;',
    '  if (t >= 1.0) return 1.0;',
    '  float n1 = 7.5625;',
    '  float d1 = 2.75;',
    '  if (t < 1.0 / d1) return n1 * t * t;',
    '  if (t < 2.0 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }',
    '  if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }',
    '  t -= 2.625 / d1; return n1 * t * t + 0.984375;',
    '}',
    ''
  ].join('\n');

  /* 立方體 6 面，各 4 個角落（以體素中心為原點、半邊長 h）。順序：+x -x +y -y +z -z */
  function faceVerts(h) {
    return [
      [[h, -h, -h], [h, -h, h], [h, h, h], [h, h, -h]],
      [[-h, -h, h], [-h, -h, -h], [-h, h, -h], [-h, h, h]],
      [[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]],
      [[-h, -h, h], [h, -h, h], [h, -h, -h], [-h, -h, -h]],
      [[-h, -h, h], [-h, h, h], [h, h, h], [h, -h, h]],
      [[h, -h, -h], [h, h, -h], [-h, h, -h], [-h, -h, -h]]
    ];
  }
  var FACE_DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  var FACE_ROLE = ['side', 'side', 'top', 'side', 'front', 'back'];
  var TRI = [0, 2, 1, 0, 3, 2];  // 外側逆時針，避免 FrontSide 把正面裁掉

  /* opts: { voxel:0.13, depth:3, split:3（第一行幾個字）, letterGap:3, lineGap:4, seed:7, dropHeight:7, palette:{…} } */
  function build(text, glyphs, opts) {
    opts = opts || {};
    glyphs = glyphs === undefined ? window.MT_GLYPHS : glyphs;
    var P = {}, pal = (glyphs && glyphs.palette) || {};
    Object.keys(DEFAULT_PALETTE).forEach(function (k) { P[k] = (opts.palette && opts.palette[k]) || DEFAULT_PALETTE[k]; });
    if (!(opts.palette && opts.palette.main) && pal.main) P.main = pal.main;
    if (!(opts.palette && opts.palette.outline) && pal.outline) P.outline = pal.outline;
    if (!(opts.palette && opts.palette.shadow) && pal.shadow) P.shadow = pal.shadow;

    var chars = Array.from(String(text)).filter(function (c) { return c.trim() !== ''; });
    var cell = (glyphs && glyphs.cell) || opts.cell || FALLBACK_CELL;
    var vs = opts.voxel || 0.13, depth = opts.depth || 3;
    var letterGap = opts.letterGap == null ? 3 : opts.letterGap, lineGap = opts.lineGap == null ? 4 : opts.lineGap;
    var split = opts.split || chars.length;
    var lineChars = split >= chars.length ? [chars] : [chars.slice(0, split), chars.slice(split)];
    var H = opts.dropHeight || 7;
    var seed = opts.seed || 7;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

    var info = { sources: { glyph: 0, canvas: 0 }, lines: lineChars.map(function (l) { return l.join(''); }) };
    var stepX = cell + letterGap;
    var widest = 0;
    lineChars.forEach(function (l) { widest = Math.max(widest, l.length * stepX - letterGap); });
    var totalH = lineChars.length * cell + (lineChars.length - 1) * lineGap;

    var solid = {}, solidList = [];
    var ci = 0;
    lineChars.forEach(function (lc, li) {
      var lineW = lc.length * stepX - letterGap;
      lc.forEach(function (ch, k) {
        var gl = glyphFor(ch, glyphs, cell); info.sources[gl.source]++;
        var ox = Math.round((widest - lineW) / 2) + k * stepX;
        var oy = li * (cell + lineGap);
        for (var y = 0; y < gl.rows.length; y++) {
          for (var x = 0; x < gl.rows[y].length; x++) {
            if (gl.rows[y].charAt(x) !== '1') continue;
            var gx = ox + x, gy = totalH - 1 - (oy + y);
            var c = { x: gx, y: gy, ci: ci };
            solid[gx + ',' + gy] = c; solidList.push(c);
          }
        }
        ci++;
      });
    });

    function toWorldX(gx) { return (gx - widest / 2 + 0.5) * vs; }
    function toWorldY(gy) { return (gy - totalH / 2 + 0.5) * vs; }
    function toWorldZ(gz) { return (gz - (depth - 1) / 2) * vs; }

    /* 每格一個 delay：字的錯開 + 由上而下少許；外殼／陰影沿用所屬實心格的 delay，一起掉。 */
    solidList.forEach(function (c) {
      c.delay = c.ci * 0.14 + (totalH - c.y) * 0.01 + rnd() * 0.04;
    });

    var shell = {}, shellList = [];
    var ORTHO = [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]];
    solidList.forEach(function (c) {
      for (var i = 0; i < ORTHO.length; i++) {
        var nx = c.x + ORTHO[i][0], ny = c.y + ORTHO[i][1], key = nx + ',' + ny;
        if (solid[key] || shell[key]) continue;
        shell[key] = { x: nx, y: ny, ci: c.ci, delay: c.delay, owner: c };
        shellList.push(shell[key]);
      }
    });

    var shadowList = [], shadowSeen = {};
    solidList.concat(shellList).forEach(function (c) {
      var sx = c.x + 1, sy = c.y - 1, key = sx + ',' + sy;
      if (shadowSeen[key] || solid[key] || shell[key]) return;
      shadowSeen[key] = 1;
      shadowList.push({ x: sx, y: sy, delay: c.delay });
    });

    /* 佔據表：實心 z=0..depth-1、外殼同深、陰影 z=-1。中間層仍登記，用來剔除被擋住的面。 */
    var occ = {};
    function put(x, y, z, kind, delay) {
      occ[x + ',' + y + ',' + z] = { x: x, y: y, z: z, kind: kind, delay: delay };
    }
    solidList.forEach(function (c) {
      for (var z = 0; z < depth; z++) put(c.x, c.y, z, 'solid', c.delay);
    });
    shellList.forEach(function (c) {
      for (var z = 0; z < depth; z++) put(c.x, c.y, z, 'outline', c.delay);
    });
    shadowList.forEach(function (c) { put(c.x, c.y, -1, 'shadow', c.delay); });

    var solidCount = solidList.length * depth;
    var edgeCount = shellList.length * depth + shadowList.length;
    var voxelCount = solidCount + edgeCount;

    var COL = {};
    ['main', 'top', 'side', 'outline', 'shadow'].forEach(function (k) { COL[k] = new THREE.Color(P[k]); });
    var KIND_FACE_COLOR = {
      solid: { front: COL.main, top: COL.top, side: COL.side, back: COL.side },
      outline: { front: COL.outline, top: COL.outline, side: COL.outline, back: COL.outline },
      shadow: { front: COL.shadow, top: COL.shadow, side: COL.shadow, back: COL.shadow }
    };

    var h = vs * 0.5, verts = faceVerts(h);
    var pos = [], nor = [], col = [], delays = [], cells = [];
    var exposedFaces = 0;

    function emitFace(wx, wy, wz, fi, color, delay) {
      var vs4 = verts[fi], nx = FACE_DIR[fi][0], ny = FACE_DIR[fi][1], nz = FACE_DIR[fi][2];
      for (var k = 0; k < 6; k++) {
        var v = vs4[TRI[k]];
        pos.push(wx + v[0], wy + v[1], wz + v[2]);
        nor.push(nx, ny, nz);
        col.push(color.r, color.g, color.b);
        delays.push(delay);
        cells.push(wx, wy, wz);
      }
      exposedFaces++;
    }

    Object.keys(occ).forEach(function (key) {
      var v = occ[key], kind = v.kind, delay = v.delay;
      var wx = toWorldX(v.x), wy = toWorldY(v.y), wz = toWorldZ(v.z);
      var palK = KIND_FACE_COLOR[kind];
      for (var fi = 0; fi < 6; fi++) {
        if (FACE_ROLE[fi] === 'back') continue;                          // 剔除背面（−z）
        var dx = FACE_DIR[fi][0], dy = FACE_DIR[fi][1], dz = FACE_DIR[fi][2];
        if (occ[(v.x + dx) + ',' + (v.y + dy) + ',' + (v.z + dz)]) continue; // 相鄰共用面
        emitFace(wx, wy, wz, fi, palK[FACE_ROLE[fi]], delay);
      }
    });

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aDelay', new THREE.Float32BufferAttribute(delays, 1));
    geo.setAttribute('aCell', new THREE.Float32BufferAttribute(cells, 3));
    geo.computeBoundingBox();
    if (geo.boundingBox) geo.boundingBox.max.y += H;
    geo.computeBoundingSphere();

    var triangles = exposedFaces * 2;
    var beforeTriangles = voxelCount * BEFORE_TRI_PER_VOXEL;

    var uniforms = {
      uTime: { value: 0 },
      uLeave: { value: 0 },
      uDropH: { value: H },
      uDur: { value: DROP_DUR }
    };
    var mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uLeave = uniforms.uLeave;
      shader.uniforms.uDropH = uniforms.uDropH;
      shader.uniforms.uDur = uniforms.uDur;
      shader.vertexShader = 'attribute float aDelay;\nattribute vec3 aCell;\nuniform float uTime;\nuniform float uLeave;\nuniform float uDropH;\nuniform float uDur;\n' +
        EASE_GLSL + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          'float tau = uTime - aDelay;',
          'float tDrop = tau < 0.0 ? 0.0 : clamp(tau / uDur, 0.0, 1.0);',
          'float yOff = (tau < 0.0) ? uDropH : (1.0 - easeOutBounce(tDrop)) * uDropH;',
          'float sc = (tau < 0.0) ? 0.0001 : max(1.0 - uLeave, 0.0001);',
          'transformed = aCell + (transformed - aCell) * sc;',
          'transformed.y += yOff + uLeave * 3.0;'
        ].join('\n')
      );
    };
    mat.customProgramCacheKey = function () { return 'mtVoxelTitle_v2'; };

    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.name = 'voxelTitleMesh';

    var group = new THREE.Group();
    group.name = 'voxelTitle';
    group.add(mesh);

    var maxDelay = 0;
    solidList.concat(shellList).concat(shadowList).forEach(function (c) {
      if (c.delay > maxDelay) maxDelay = c.delay;
    });
    var assembleAt = maxDelay + DROP_DUR;
    var state = { t: 0, leaving: 0, leaveT: 0, frozen: false };

    function applyUniforms() {
      uniforms.uTime.value = state.t;
      uniforms.uLeave.value = state.leaving ? Math.min(1, state.leaveT / 0.6) : 0;
    }
    applyUniforms();

    return {
      group: group, mesh: mesh, edgeMesh: null,
      count: voxelCount, solidCount: solidCount, edgeCount: edgeCount,
      triangles: triangles, faces: exposedFaces, beforeTriangles: beforeTriangles,
      stats: { method: 'merged', voxels: voxelCount, exposedFaces: exposedFaces, triangles: triangles, beforeTriangles: beforeTriangles },
      info: info, palette: P,
      width: widest * vs, height: totalH * vs, cell: cell,
      assembleSeconds: assembleAt,
      get t() { return state.t; },
      get assembled() { return state.t >= assembleAt && !state.leaving; },
      get gone() { return state.leaving && state.leaveT >= 0.6; },
      update: function (dt) {
        if (state.frozen && !state.leaving) return;
        if (state.leaving) { state.leaveT += dt; applyUniforms(); return; }
        state.t += dt;
        applyUniforms();
        if (state.t >= assembleAt + 0.05) { state.t = assembleAt + 0.05; applyUniforms(); state.frozen = true; }
      },
      restart: function () {
        state.t = 0; state.leaving = 0; state.leaveT = 0; state.frozen = false;
        group.visible = true; applyUniforms();
      },
      setTime: function (t) {
        state.t = t; state.leaving = 0; state.leaveT = 0;
        state.frozen = t >= assembleAt;
        if (state.frozen) state.t = assembleAt + 0.05;
        applyUniforms();
      },
      leave: function () { if (!state.leaving) { state.leaving = 1; state.leaveT = 0; state.frozen = false; } },
      dispose: function () { geo.dispose(); mat.dispose(); }
    };
  }

  MT.VoxelText = { build: build, bitmapFromCanvas: bitmapFromCanvas };
})(window.MT = window.MT || {});
