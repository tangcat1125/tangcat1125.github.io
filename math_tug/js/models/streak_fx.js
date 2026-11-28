/* M2.2 連對爆發／拉鋸／脫力的角色演出（只管畫面，不碰勝負邏輯）。美術全部來自米米的格子 JSON，
   3D 用「頂點色方片／方塊」搭（file:// 不能拿 webp 當 WebGL 貼圖，也沒用 webp）：
     window.MT_EMOTE     ← art/fx/emote/emote_grids.json（sweat、tired）
     window.MT_STREAKFX  ← art/fx/strain、clash、exhausted 的 JSON＋art/faces/face_grids.json（tools/build_fx_data.js 產生）
   對外：
     MT.StreakFx.attach(actorHolder, ctx)  → holder.setStreakFx({ sweat, strain(0|1|1.5), exhausted }) / setFace(mood) / fxInfo() / fxReset()
     MT.ClashFx.create(parentGroup, opts)  → 繩中央的火花（update(dt, active, camera, viewH)）
     MT.StreakFx.EXHAUST_POSE / exhaustPose(kind) → 翼龍／龍的關節弧度（M3 合併 proto 時用；M2 只有史萊姆，尚未套用）
   爆發：冷汗（sweat，循環）＋用力線（strain 6 幀循環、同隊每隻錯開 0–200 ms、右隊鏡射）＋身體後仰抖動（暫代，程式姿勢）。
   脫力：exhausted 臉（只換眼和嘴）＋壓扁＋灰化＋頭頂 tired＋臉側 sweat；進場 600 ms easeInOut、答對 300 ms 還原。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var FX = window.MT_STREAKFX || {}, EMOTE = (window.MT_EMOTE && window.MT_EMOTE.glyphs) || {};

  /* ---------------- 常數（都可調；單位公尺／秒） ---------------- */
  var EMOTE_CELL = 0.018;                              // 16 格≈0.29 m
  var T_IN = 0.160, T_HOLD = 1.000, T_OUT = 0.180;     // emote_grids.json timing
  var POP_FROM = 0.55, POP_C1 = 3.1326479;             // easeOutBack：0.55 → 1.12 → 1.0
  var MIN_PX = { emote: 24, strain: 44, clash: 64 }, MAX_BOOST = { emote: 2.2, strain: 2.6, clash: 2.4 };   // 螢幕上的最小尺寸（米米：emote 至少 24 px）

  var SWEAT_BURST = { anchor: 'face', offset: [-0.30, 0.20, 0.10], mirrorX: true };   // 爆發冷汗：臉後側太陽穴（與用力線錯開）；暫代，米米可改
  var SWEAT_EXH = { offset: [0.22, 0.18, 0.12], bobAmp: 0.03, bobHz: 2 };           // exhausted.json／emote_grids.json：臉側
  var TIRED = { offset: [0.0, 0.50, 0.06], bobAmp: 0.025, bobHz: 0.6 };             // 頭頂，常駐
  var STRAIN = { offset: [0.18, 0.02, 0.06], size: [0.36, 0.24], staggerMax: 0.2 };
  var FACE_DROP = 0.40;      // 史萊姆的 getFaceAnchor() 在頭尖上方；爆發的冷汗／用力線往下放到臉的高度（脫力的 tired／sweat 不下放，照米米偏移）
  var STRAIN_LEAN = -0.20, STRAIN_SHAKE = 0.013;       // 暫代：身體更往後仰（拔河姿勢）＋高頻抖動

  var EXH = FX.exhausted || {};
  var EXH_T = (EXH.timing) || {};
  var EXH_IN = (EXH_T.enter_ms || 600) / 1000, EXH_OUT = (EXH_T.exit_ms || 300) / 1000;
  var EXH_GREY = EXH.grey || { desaturate: 0.6, tint: '#cbd5e1', brightness: 0.82, slime_desaturate: 0.45 };
  var EXH_SLIME = (EXH.pose && EXH.pose.slime) || { scale: { y: 0.9, xz: 1.05 }, add_rotation: { inner: { x: 0.12 } } };
  var BREATH_AMP = 0.04, BREATH_HZ = 0.7;

  function easeOutBack(u) { var t = u - 1; return 1 + (POP_C1 + 1) * t * t * t + POP_C1 * t * t; }
  function easeInOutQuad(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function easeOutQuad(u) { return 1 - (1 - u) * (1 - u); }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

  /* ---------------- 格子 → 頂點色方片（單一 BufferGeometry） ---------------- */
  // rows：字串陣列；palette：{ 字元: '#hex' }；px,py：錨點（格子邊緣座標，y 向下）
  function gridGeo(rows, palette, cell, px, py) {
    var pos = [], col = [], idx = [], c = new THREE.Color(), n = 0, w = rows[0].length;
    for (var y = 0; y < rows.length; y++) for (var x = 0; x < w; x++) {
      var k = rows[y].charAt(x);
      if (k === '0' || k === '.' || !palette[k]) continue;
      c.set(palette[k]);
      var x0 = (x - px) * cell, x1 = x0 + cell, y1 = (py - y) * cell, y0 = y1 - cell;
      pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
      for (var i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.userData = { cells: n / 4, w: w * cell, h: rows.length * cell };
    return g;
  }
  function spriteMat() { return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); }

  var emoteGeoCache = {};
  function emoteGeo(name) {
    if (emoteGeoCache[name]) return emoteGeoCache[name];
    var g = EMOTE[name];
    return (emoteGeoCache[name] = gridGeo(g ? g.grid : ['0'], g ? g.colors : {}, EMOTE_CELL, g ? g.grid[0].length / 2 : 0, g ? g.grid.length / 2 : 0));
  }
  var strainGeos = null;
  function getStrain() {
    if (strainGeos) return strainGeos;
    var s = FX.strain, frames = (s && s.frames) || [], cell = STRAIN.size[0] / (s ? s.cell[0] : 24);
    strainGeos = { ms: [], geo: [], total: 0 };
    frames.forEach(function (f) {
      strainGeos.geo.push(gridGeo(f.grid, s.palette, cell, s.anchor.pivot_cell[0], s.anchor.pivot_cell[1]));
      strainGeos.ms.push(f.ms / 1000); strainGeos.total += f.ms / 1000;
    });
    return strainGeos;
  }
  var clashGeos = null;
  function getClash() {
    if (clashGeos) return clashGeos;
    var s = FX.clash, frames = (s && s.frames) || [], size = (s && s.anchor.size_m) || 0.7, cell = size / (s ? s.cell[0] : 32);
    clashGeos = { ms: [], geo: [], total: 0 };
    frames.forEach(function (f) {
      clashGeos.geo.push(gridGeo(f.grid, s.palette, cell, s.cell[0] / 2, s.cell[1] / 2));     // 格子中心 (15.5,15.5)＝邊緣座標 (16,16)
      clashGeos.ms.push(f.ms / 1000); clashGeos.total += f.ms / 1000;
    });
    return clashGeos;
  }
  function frameAt(set, t) { var a = 0; for (var i = 0; i < set.ms.length; i++) { a += set.ms[i]; if (t < a) return i; } return -1; }

  /* ---------------- 共用：世界座標 billboard 放置 ---------------- */
  var _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3();
  function basis(camera) {
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); _t.set(0, 0, 1).applyQuaternion(camera.quaternion);
  }
  // 錨點世界座標 + 鏡頭空間偏移（x 螢幕右、y 上、z 朝鏡頭）→ 轉成 grp.parent 的區域座標；並朝向鏡頭
  function place(grp, anchorW, off, camera, extraY) {
    _w.copy(anchorW).addScaledVector(_r, off[0]).addScaledVector(_u, off[1] + (extraY || 0)).addScaledVector(_t, off[2]);
    grp.parent.updateWorldMatrix(true, false);
    grp.position.copy(grp.parent.worldToLocal(_v.copy(_w)));
    grp.parent.getWorldQuaternion(_q).invert();
    grp.quaternion.copy(_q).multiply(camera.quaternion);
  }
  function boostFor(kind, worldW, sizeM, camera, viewH) {
    var dist = Math.max(0.5, camera.position.distanceTo(worldW));
    var focal = (viewH * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    var px = sizeM * focal / dist;
    return px < MIN_PX[kind] ? Math.min(MAX_BOOST[kind], MIN_PX[kind] / Math.max(px, 0.001)) : 1;
  }

  /* ---------------- Emote（冷汗／疲憊）：160 ms easeOutBack 進、停留、180 ms 淡出 ---------------- */
  // mode 'cycle'：進→停 1 s→出→（若仍 on）再來；'persist'：進→一直停到 off→出
  function Emote(name, mode, parent) {
    this.geo = emoteGeo(name); this.mode = mode;
    this.mat = spriteMat();
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.renderOrder = 3; this.mesh.frustumCulled = false;
    this.grp = new THREE.Group(); this.grp.visible = false; this.grp.add(this.mesh); parent.add(this.grp);
    this.on = false; this.phase = 0; this.t = 0; this.delay = 0; this.opacity = 0; this.scale = 0; this.boost = 1; this.bobY = 0; this.bobAmp = 0.03; this.bobHz = 2; this.age = 0;
  }
  Emote.prototype.setOn = function (on, delay) {
    if (on && !this.on) { this.phase = 1; this.t = 0; this.delay = delay || 0; this.age = 0; }
    if (!on && this.on && this.phase > 0 && this.phase < 3) { this.phase = 3; this.t = 0; }
    this.on = on;
  };
  Emote.prototype.update = function (dt) {
    if (this.phase === 0) { this.grp.visible = false; this.opacity = 0; this.scale = 0; return; }
    if (this.delay > 0) { this.delay -= dt; this.grp.visible = false; this.opacity = 0; return; }
    this.t += dt; this.age += dt;
    if (this.phase === 1 && this.t >= T_IN) { this.phase = 2; this.t -= T_IN; }
    if (this.phase === 2 && this.mode === 'cycle' && this.t >= T_HOLD) { this.phase = 3; this.t -= T_HOLD; }
    if (this.phase === 3 && this.t >= T_OUT) { if (this.on && this.mode === 'cycle') { this.phase = 1; this.t -= T_OUT; } else { this.phase = 0; this.t = 0; this.grp.visible = false; this.opacity = 0; this.scale = 0; return; } }
    var sc = 1, op = 1; this.bobY = 0;
    if (this.phase === 1) { var k = this.t / T_IN; sc = POP_FROM + (1 - POP_FROM) * easeOutBack(k); op = clamp01(k * 2.2); }
    else if (this.phase === 2) { this.bobY = this.bobAmp * Math.sin(Math.PI * 2 * this.bobHz * this.age); }
    else { op = 1 - clamp01(this.t / T_OUT); }
    this.opacity = op; this.scale = sc * this.boost; this.mat.opacity = op;
    this.grp.visible = op > 0.01; this.grp.scale.setScalar(this.scale);
  };

  /* ---------------- 脫力：臉（體素，只換眼和嘴） ---------------- */
  var faceGeoCache = {};
  function faceGeo(mood, fe) {
    var key = mood + ':' + fe.y0; if (faceGeoCache[key]) return faceGeoCache[key];
    var F = FX.faces, grid = F && F.grids && F.grids[mood];
    if (!grid) return null;
    var v = fe.voxel, pos = [], col = [], nor = [], idx = [], c = new THREE.Color(), n = 0;
    var FACES = [[[1, 0, 0], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 0, 0], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]],
      [[0, 1, 0], [-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]], [[0, -1, 0], [-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]],
      [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 0, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]];
    for (var r = 0; r < grid.length; r++) for (var cc = 0; cc < grid[r].length; cc++) {
      var ch = grid[r].charAt(cc); if (ch === '.' || !F.legend[ch]) continue;
      var x = cc - 7.5, y = fe.y0 - r;
      var rad = 1 - (x / fe.rx) * (x / fe.rx) - ((y - fe.cy) / fe.ry) * ((y - fe.cy) / fe.ry);
      var z = Math.round(fe.rz * Math.sqrt(Math.max(0, rad))) + 1;
      c.set(F.legend[ch]);
      FACES.forEach(function (f) {
        for (var i = 1; i <= 4; i++) { pos.push((x + f[i][0] * 0.5) * v, (y + f[i][1] * 0.5) * v, (z + f[i][2] * 0.5) * v); nor.push(f[0][0], f[0][1], f[0][2]); col.push(c.r, c.g, c.b); }
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
      });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.userData = { cells: n / 24 };
    return (faceGeoCache[key] = g);
  }

  /* ---------------- 脫力：灰化（先 geometry.clone()、存原色、解除時換回） ---------------- */
  var TINT = new THREE.Color();

  MT.StreakFx = {
    EXHAUST_POSE: EXH.pose || null,                       // 翼龍／龍的關節弧度（M3 再套用；史萊姆已在這裡用）
    exhaustPose: function (kind) { return (EXH.pose && EXH.pose[kind]) || null; },
    CONST: { MIN_PX: MIN_PX, MAX_BOOST: MAX_BOOST, SWEAT_BURST: SWEAT_BURST, SWEAT_EXH: SWEAT_EXH, TIRED: TIRED, STRAIN: STRAIN, EXH_IN: EXH_IN, EXH_OUT: EXH_OUT },

    attach: function (holder, ctx) {
      var inner = ctx.inner, parts = ctx.parts, root = ctx.root, phase = ctx.phase || 0, slot = ctx.slot || 0, def = ctx.def || {};
      var mirror = ctx.side === 'right' ? -1 : 1;
      var getAnchor = ctx.getAnchor;
      var fe = def.faceEllipsoid || { rx: 12.5, ry: 9.2, rz: 12.5, cy: 8, y0: 13, voxel: 0.044 };

      // 模型本體（不含色點、特效；attach 須在色點加入前呼叫）。第 1 個是身體。
      var entries = [];
      inner.traverse(function (o) { if (o.isMesh) entries.push({ mesh: o, geo0: o.geometry, work: null, workBase: null, orig: null, lastT: -1 }); });
      var bodyEntry = entries[0];

      var st = { sweat: false, strain: 0, exhausted: false };
      var emSweat = new Emote('sweat', 'cycle', root), emTired = new Emote('tired', 'persist', root);
      emTired.bobAmp = TIRED.bobAmp; emTired.bobHz = TIRED.bobHz;
      var strainMat = spriteMat(), strainSet = getStrain();
      var strainMesh = new THREE.Mesh(strainSet.geo[0] || new THREE.BufferGeometry(), strainMat); strainMesh.renderOrder = 3; strainMesh.frustumCulled = false;
      strainMesh.scale.x = mirror;                                           // 綠隊鏡射
      var strainGrp = new THREE.Group(); strainGrp.visible = false; strainGrp.add(strainMesh); root.add(strainGrp);
      var SS = { on: false, delay: 0, t: 0, frame: 0, boost: 1, drawn: false };
      var faceMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 }));
      faceMesh.visible = false; faceMesh.castShadow = false; inner.add(faceMesh);
      var faceMood = 'idle';
      var baseFaceMood = 'idle';
      var E = { u: 0, on: false, val: 0, lastGrey: -1, breath: 0, age: 0, lastT: null, dt: 0 };
      var strainK = 0, lastT = null;
      var base = { armLy: parts.armL ? parts.armL.position.y : 0 };

      /* 最小可用的 setFace：只換眼和嘴（身體換成沒眼睛的版本＋疊 face_grids 體素臉片）；'idle' 還原原本的眼睛 */
      function setFace(mood) {
        if (mood === faceMood) return;
        var g = (mood !== 'idle' && def.bodyBlankGeo) ? faceGeo(mood, fe) : null;
        if (mood !== 'idle' && !g) return;                                   // 沒這個臉：忽略
        faceMood = mood;
        if (g) { faceMesh.geometry = g; faceMesh.visible = true; } else { faceMesh.visible = false; }
        E.lastGrey = -1;                                                     // 換身體幾何後灰化要重算
        applyGrey(E.val, true);
      }
      holder.setFace = setFace;
      holder.setBaseFace = function (mood) {
        baseFaceMood = mood || 'idle';
        if (E.val <= 0.5) setFace(baseFaceMood);
      };

      function baseGeoOf(en) { return (en === bodyEntry && faceMood !== 'idle' && def.bodyBlankGeo) ? def.bodyBlankGeo : en.geo0; }
      function applyGrey(t, force) {
        var desat = (EXH_GREY.slime_desaturate != null ? EXH_GREY.slime_desaturate : 0.45) * t;
        TINT.set(EXH_GREY.tint || '#cbd5e1').multiplyScalar(EXH_GREY.brightness != null ? EXH_GREY.brightness : 0.82);
        for (var e = 0; e < entries.length; e++) {
          var en = entries[e], bg = baseGeoOf(en);
          if (t <= 0.001) { if (en.mesh.geometry !== bg) en.mesh.geometry = bg; en.lastT = -1; continue; }
          if (!en.work || en.workBase !== bg) {
            if (en.work) en.work.dispose();
            en.work = bg.clone();                                           // 共用快取幾何一定先 clone
            en.workBase = bg; en.orig = new Float32Array(bg.attributes.color.array); en.lastT = -1;   // 存原色
          }
          if (!force && Math.abs(en.lastT - t) < 0.002) continue;
          en.lastT = t;
          var o = en.orig, a = en.work.attributes.color, arr = a.array;
          var fr = 1 + (TINT.r - 1) * t, fg = 1 + (TINT.g - 1) * t, fb = 1 + (TINT.b - 1) * t;
          for (var i = 0; i < o.length; i += 3) {
            var r = o[i], g = o[i + 1], b = o[i + 2], l = 0.299 * r + 0.587 * g + 0.114 * b;
            arr[i] = (r + (l - r) * desat) * fr; arr[i + 1] = (g + (l - g) * desat) * fg; arr[i + 2] = (b + (l - b) * desat) * fb;
          }
          a.needsUpdate = true;
          if (en.mesh.geometry !== en.work) en.mesh.geometry = en.work;
        }
      }

      holder.setStreakFx = function (o) {
        o = o || {};
        var sw = !!(o.sweat || o.exhausted), sn = (!o.exhausted && o.strain) ? (+o.strain || 0) : 0;
        emSweat.setOn(sw, slot * 0.09);
        if (sn > 0 && !SS.on) { SS.on = true; SS.t = 0; SS.delay = Math.random() * STRAIN.staggerMax; }
        if (!(sn > 0) && SS.on) { SS.on = false; }
        st.sweat = sw; st.strain = sn; st.exhausted = !!o.exhausted;
        if (st.exhausted !== E.on) { E.on = st.exhausted; emTired.setOn(E.on, 0); }
      };

      /* adapter.animate 結尾呼叫（在基本姿勢算完之後疊加）。t＝秒（真時間）。 */
      holder.fxAnimate = function (t) {
        var dt = lastT == null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t; E.dt = dt;
        // 用力拉（暫代姿勢）
        strainK += (st.strain - strainK) * (1 - Math.exp(-dt / 0.12));
        if (strainK > 0.001) {
          inner.rotation.x += strainK * STRAIN_LEAN;
          inner.position.x += Math.sin(t * 58 + phase * 3.1) * STRAIN_SHAKE * strainK;
          inner.position.y += Math.abs(Math.sin(t * 29 + phase)) * 0.02 * strainK;
        }
        // 脫力：進場 600 ms easeInOut；還原 300 ms easeOut
        if (E.on) E.u = Math.min(1, E.u + dt / EXH_IN); else E.u = Math.max(0, E.u - dt / EXH_OUT);
        E.val = E.on ? easeInOutQuad(E.u) : (E.u > 0 ? 1 - easeOutQuad(1 - E.u) : 0);
        var v = E.val;
        if (v > 0.001) {
          E.age += dt;
          var sc = EXH_SLIME.scale || { y: 0.9, xz: 1.05 };
          inner.scale.set(1 + (sc.xz - 1) * v, 1 + (sc.y - 1) * v, 1 + (sc.xz - 1) * v);
          var rx = (EXH_SLIME.add_rotation && EXH_SLIME.add_rotation.inner && EXH_SLIME.add_rotation.inner.x) || 0.12;
          inner.rotation.x += rx * v + (E.on && E.u >= 1 ? BREATH_AMP * Math.sin(Math.PI * 2 * BREATH_HZ * E.age) : 0);   // 停留：頭 ±0.04 rad、0.7 Hz
          inner.position.y = inner.position.y * (1 - v) + (E.on && E.u >= 1 ? 0.01 * Math.sin(Math.PI * 2 * BREATH_HZ * E.age) : 0) * v;
        } else { inner.scale.set(1, 1, 1); E.age = 0; }
        if (v > 0.5 && faceMood !== 'exhausted') setFace('exhausted');
        if (v <= 0.5 && faceMood !== baseFaceMood) setFace(baseFaceMood);
        applyGrey(v, false);
        // 冷汗／疲憊／用力線的計時
        emSweat.bobAmp = st.exhausted ? SWEAT_EXH.bobAmp : 0.03; emSweat.bobHz = st.exhausted ? SWEAT_EXH.bobHz : 2;
        emSweat.update(dt); emTired.update(dt);
        if (SS.on) {
          if (SS.delay > 0) { SS.delay -= dt; strainGrp.visible = false; }
          else {
            SS.t = (SS.t + dt) % (strainSet.total || 1);
            var fi = frameAt(strainSet, SS.t); if (fi < 0) fi = 0;
            SS.frame = fi; if (strainMesh.geometry !== strainSet.geo[fi]) strainMesh.geometry = strainSet.geo[fi];
            strainMat.opacity = 1; strainGrp.visible = true;
          }
        } else strainGrp.visible = false;
      };

      /* adapter.updateDot 內呼叫（世界矩陣已更新）：把 billboard 擺到錨點、朝向鏡頭、螢幕上至少約 N px。 */
      var _a = new THREE.Vector3(), _a2 = new THREE.Vector3();
      holder.fxBillboard = function (camera, viewH) {
        var anyVis = emSweat.grp.visible || emTired.grp.visible || strainGrp.visible || emSweat.phase > 0 || emTired.phase > 0;
        if (!anyVis) return;
        basis(camera);
        getAnchor(_a);                                                       // getFaceAnchor()（世界座標）
        if (emSweat.phase > 0) {
          var o = st.exhausted ? SWEAT_EXH.offset : SWEAT_BURST.offset, ox = (!st.exhausted && SWEAT_BURST.mirrorX) ? o[0] * mirror : o[0];
          _a2.copy(_a); if (!st.exhausted) _a2.y -= FACE_DROP;
          emSweat.boost = boostFor('emote', _a2, emSweat.geo.userData.w, camera, viewH);
          place(emSweat.grp, _a2, [ox, o[1], o[2]], camera, emSweat.bobY);
          emSweat.grp.scale.setScalar(emSweat.scale);
        }
        if (emTired.phase > 0) {
          emTired.boost = boostFor('emote', _a, emTired.geo.userData.w, camera, viewH);
          place(emTired.grp, _a, TIRED.offset, camera, emTired.bobY);
          emTired.grp.scale.setScalar(emTired.scale);
        }
        if (strainGrp.visible) {
          _a2.copy(_a); _a2.y -= FACE_DROP;
          SS.boost = boostFor('strain', _a2, STRAIN.size[0], camera, viewH);
          place(strainGrp, _a2, [STRAIN.offset[0] * mirror, STRAIN.offset[1], STRAIN.offset[2]], camera, 0);
          strainGrp.scale.setScalar(SS.boost);
        }
      };

      holder.fxInfo = function () {
        return {
          sweatVisible: emSweat.grp.visible, sweatOpacity: +emSweat.opacity.toFixed(3), sweatScale: +emSweat.scale.toFixed(3), sweatPhase: emSweat.phase, sweatT: +emSweat.t.toFixed(3),
          cells: emoteGeo('sweat').userData.cells,
          strainVisible: strainGrp.visible, strainFrame: SS.frame, strainMirror: strainMesh.scale.x, strainCells: strainMesh.geometry.userData ? strainMesh.geometry.userData.cells : 0, strainBoost: +SS.boost.toFixed(2), strainDelay: +Math.max(0, SS.delay).toFixed(3),
          strain: +strainK.toFixed(3),
          exhaust: +E.val.toFixed(3), exhaustU: +E.u.toFixed(3), face: faceMood, faceVisible: faceMesh.visible, faceCells: faceMesh.geometry.userData ? faceMesh.geometry.userData.cells : 0,
          grey: entries.some(function (en) { return en.mesh.geometry === en.work && en.work; }), tiredVisible: emTired.grp.visible, tiredPhase: emTired.phase,
          scaleY: +inner.scale.y.toFixed(3), scaleXZ: +inner.scale.x.toFixed(3),
          target: { sweat: st.sweat, strain: st.strain, exhausted: st.exhausted }
        };
      };
      holder.fxReset = function () {
        st.sweat = false; st.strain = 0; st.exhausted = false; SS.on = false; strainGrp.visible = false; strainK = 0;
        emSweat.phase = 0; emSweat.on = false; emSweat.grp.visible = false; emTired.phase = 0; emTired.on = false; emTired.grp.visible = false;
        E.on = false; E.u = 0; E.val = 0; E.age = 0; setFace(baseFaceMood); applyGrey(0, true); inner.scale.set(1, 1, 1);
      };
    }
  };

  /* ---------------- 繩中央火花（拉鋸）：6 幀不循環、每 450–900 ms 再爆、同時最多 2 個 ---------------- */
  MT.ClashFx = {
    create: function (parent, opts) {
      opts = opts || {};
      var set = getClash(), A = (FX.clash && FX.clash.anchor) || {};
      var jitter = A.jitter_m != null ? A.jitter_m : 0.06, rep = A.repeat_ms || [450, 900], maxAlive = A.max_alive || 2, size = A.size_m || 0.7;
      var base = opts.base || [0, 0.65, 0];                                  // 繩中央標記上方 0.05 m（tug 區域座標）
      var pool = [];
      for (var i = 0; i < maxAlive; i++) {
        var m = new THREE.Mesh(set.geo[0] || new THREE.BufferGeometry(), spriteMat());
        m.renderOrder = 6; m.frustumCulled = false; m.material.depthTest = false;
        var g = new THREE.Group(); g.visible = false; g.add(m); parent.add(g);
        pool.push({ grp: g, mesh: m, alive: false, t: 0, frame: 0, jx: 0, jy: 0 });
      }
      var S = { next: 0, spawned: 0, active: false, boost: 1, freeze: null };
      var rnd = opts.random || Math.random;
      function spawn() {
        for (var i = 0; i < pool.length; i++) if (!pool[i].alive) {
          var p = pool[i]; p.alive = true; p.t = 0; p.frame = 0; p.jx = (rnd() * 2 - 1) * jitter; p.jy = (rnd() * 2 - 1) * jitter; S.spawned++; return true;
        }
        return false;
      }
      var _p = new THREE.Vector3();
      return {
        update: function (dt, active, camera, viewH) {
          S.active = active;
          if (active) {
            S.next -= dt;
            if (S.next <= 0) { if (spawn()) S.next = (rep[0] + rnd() * (rep[1] - rep[0])) / 1000; else S.next = 0.05; }
          } else S.next = 0;                                                 // 結束後不再爆；已在播的播完
          basis(camera);
          for (var i = 0; i < pool.length; i++) {
            var p = pool[i]; if (!p.alive) { p.grp.visible = false; continue; }
            p.t += dt;
            if (S.freeze != null) { var fs = 0; for (var q = 0; q < S.freeze; q++) fs += set.ms[q]; if (p.t > fs + 0.001) p.t = fs + 0.001; }   // 僅測試截圖用：停在某一幀
            var fi = frameAt(set, p.t);
            if (fi < 0) { p.alive = false; p.grp.visible = false; continue; }
            p.frame = fi; if (p.mesh.geometry !== set.geo[fi]) p.mesh.geometry = set.geo[fi];
            p.grp.visible = true;
            p.grp.parent.updateWorldMatrix(true, false);
            _p.set(base[0] + p.jx, base[1] + p.jy, base[2]);
            p.grp.position.copy(_p);
            p.grp.parent.getWorldQuaternion(_q).invert(); p.grp.quaternion.copy(_q).multiply(camera.quaternion);
            _w.copy(_p).applyMatrix4(p.grp.parent.matrixWorld);
            S.boost = boostFor('clash', _w, size, camera, viewH);
            p.grp.scale.setScalar(S.boost);
          }
        },
        info: function () { var a = pool.filter(function (p) { return p.alive; }); return { alive: a.length, spawned: S.spawned, frames: a.map(function (p) { return p.frame; }), boost: +S.boost.toFixed(2), maxAlive: maxAlive, cells: set.geo[2] ? set.geo[2].userData.cells : 0 }; },
        freeze: function (f) { S.freeze = f == null ? null : f; },
        reset: function () { pool.forEach(function (p) { p.alive = false; p.grp.visible = false; }); S.next = 0; },
        pool: pool
      };
    }
  };
})(window.MT = window.MT || {});
