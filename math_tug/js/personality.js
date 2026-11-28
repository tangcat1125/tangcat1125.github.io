/* 史萊姆 6 種個性系統（害羞／頑皮／可愛／活潑／勇敢／愛睡）：
   - 只影響表情、動作與小特效，完全不影響力量、體重與拉繩公式。
   - 每隊開賽前從 6 種洗牌取 5 種（同隊不重複）；開場無人操作時即各自演出個性。
   - 換臉優先順序：exhausted > lookup > encourage > happy/nervous > idle。
   - 純程式化體素格子，零外部貼圖，完全相容 file://。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;

  var LIST = ['shy', 'naughty', 'cute', 'lively', 'brave', 'sleepy'];
  var NAMES = {
    shy: '害羞',
    naughty: '頑皮',
    cute: '可愛',
    lively: '活潑',
    brave: '勇敢',
    sleepy: '愛睡'
  };

  /* ---------- 1. 註冊 18 張 16×10 個性體素臉（6 個性 × idle/happy/nervous） ---------- */
  // 圖例：K 墨黑 #0f172a、W 白 #ffffff、D 深粉腮紅 #db2777（紅／藍史萊姆都清晰）、
  //       R 紅嘴 #e11d48、T 汗藍 #2563eb、S 金星 #fde047、C 粉紅 #f472b6
  var EXTRA_LEGEND = { D: '#db2777', C: '#f472b6', B: '#38bdf8' };
  var FACE_GRIDS = {
    // 害羞 shy：斜眼偷看＋大腮紅＋小小嘴
    shy_idle: [
      '................',
      '................',
      '....KKK....KKK..',
      '....KKW....KKW..',
      '....KKK....KKK..',
      '.DDD........DDD.',
      '.DDD........DDD.',
      '.......KK.......',
      '................',
      '................'
    ],
    shy_happy: [
      '................',
      '................',
      '...KK......KK...',
      '..K..K....K..K..',
      '................',
      '.DDD........DDD.',
      '.DDD..K..K..DDD.',
      '.......KK.......',
      '................',
      '................'
    ],
    shy_nervous: [
      '................',
      '..............T.',
      '...KK......KK.T.',
      '..KKKK....KKKK..',
      '..KWKK....KKWK..',
      '.DDD........DDD.',
      '......K..K......',
      '.....K.KK.K.....',
      '................',
      '................'
    ],

    // 頑皮 naughty：斜眼賊笑／俏皮眨眼吐舌
    naughty_idle: [
      '................',
      '..KK........KK..',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '................',
      '................',
      '....K......KK...',
      '.....KKKKKK.....',
      '..........K.....',
      '................'
    ],
    naughty_happy: [
      '................',
      '................',
      '..KK.......KK...',
      '....K.....K..K..',
      '..KK............',
      '................',
      '....KKKKKKKK....',
      '.....KRRRRK.....',
      '.......DD.......',
      '................'
    ],
    naughty_nervous: [
      '................',
      '.............T..',
      '..KKK......KKKT.',
      '..KWK......KWK..',
      '..KKK......KKK..',
      '................',
      '.....K.KK.K.....',
      '....K......K....',
      '................',
      '................'
    ],

    // 可愛 cute：超大水汪汪亮眼＋粉腮紅＋貓咪 w 嘴
    cute_idle: [
      '................',
      '..KKKK....KKKK..',
      '..KWKK....KWKK..',
      '..KKWK....KKWK..',
      '..KKKK....KKKK..',
      '.DDD........DDD.',
      '.....K.KK.K.....',
      '......K..K......',
      '................',
      '................'
    ],
    cute_happy: [
      '..S..........S..',
      '................',
      '...KK......KK...',
      '..K..K....K..K..',
      '................',
      '.DDD........DDD.',
      '.....KKKKKK.....',
      '.....KRRRRK.....',
      '......KKKK......',
      '................'
    ],
    cute_nervous: [
      '................',
      '..KKKK....KKKK..',
      '..KWKK....KWKK..',
      '..BBBB....BBBB..',
      '................',
      '.DDD........DDD.',
      '......KKKK......',
      '......K..K......',
      '......KKKK......',
      '................'
    ],

    // 活潑 lively：精神大眼＋開朗大笑
    lively_idle: [
      '................',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '...KKK....KKK...',
      '................',
      '.DD..........DD.',
      '...KKKKKKKKKK...',
      '....KRRRRRRK....',
      '.....KKKKKK.....',
      '................'
    ],
    lively_happy: [
      '.S............S.',
      '...KK......KK...',
      '..K..K....K..K..',
      '................',
      '.DD..........DD.',
      '...KKKKKKKKKK...',
      '...KRRRRRRRRK...',
      '....KRRRRRRK....',
      '.....KKKKKK.....',
      '................'
    ],
    lively_nervous: [
      '................',
      '...KKK....KKK.T.',
      '...KWK....KWK.T.',
      '...KKK....KKK...',
      '................',
      '................',
      '....K.K.K.K.....',
      '.....K.K.K......',
      '................',
      '................'
    ],

    // 勇敢 brave：銳利濃眉＋自信堅定笑容
    brave_idle: [
      '................',
      '..KKK......KKK..',
      '....KK....KK....',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '...KKK....KKK...',
      '................',
      '....KKKKKKKK....',
      '.....K....K.....',
      '................'
    ],
    brave_happy: [
      '.S............S.',
      '..KKK......KKK..',
      '....KK....KK....',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '................',
      '...KKKKKKKKKK...',
      '....KWWWWWWK....',
      '.....KKKKKK.....',
      '................'
    ],
    brave_nervous: [
      '................',
      '..KKK......KKK..',
      '....KK....KK....',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '................',
      '....KKKKKKKK....',
      '....KWWWWWWK....',
      '....KKKKKKKK....',
      '................'
    ],

    // 愛睡 sleepy：半瞇睡眼＋小哈欠圓嘴
    sleepy_idle: [
      '................',
      '................',
      '................',
      '..KKKK....KKKK..',
      '...KK......KK...',
      '................',
      '.DD...KKKK...DD.',
      '......KRRK......',
      '......KKKK......',
      '................'
    ],
    sleepy_happy: [
      '................',
      '................',
      '................',
      '..K..K....K..K..',
      '...KK......KK...',
      '.DD..........DD.',
      '.....K....K.....',
      '......KKKK......',
      '................',
      '................'
    ],
    sleepy_nervous: [
      '................',
      '...KKK....KKK...',
      '...KWK....KWK...',
      '...KKK....KKK...',
      '................',
      '......KKKK......',
      '.....KRRRRK.....',
      '.....KRRRRK.....',
      '......KKKK......',
      '................'
    ]
  };

  /* 自動為所有史萊姆表情產生對應的「自然眨眼」閉眼臉片（保留嘴型、腮紅與汗滴） */
  function makeBlinkGrid(rows, key) {
    var out = rows.slice();
    var isBrave = key.indexOf('brave_') === 0;
    for (var r = 1; r <= 4; r++) {
      // 保留最右側汗滴 T（若該列有的話）
      var hasT = out[r] && out[r].charAt(14) === 'T';
      var hasT15 = out[r] && out[r].charAt(15) === 'T';
      var line = '................';
      if (isBrave && r === 1) line = '..KKK......KKK..';
      else if (isBrave && r === 3) line = '..KKKK....KKKK..';
      else if (!isBrave && r === 3) line = '..K..K....K..K..';
      else if (!isBrave && r === 4) line = '...KK......KK...';
      if (hasT) line = line.slice(0, 14) + 'T' + line.slice(15);
      if (hasT15) line = line.slice(0, 15) + 'T';
      out[r] = line;
    }
    // 清除第 5 列可能殘留的眼底黑點（保留腮紅 D／P）
    if (out[5]) out[5] = out[5].replace(/[KWB]/g, '.');
    return out;
  }

  function injectFaces() {
    var fx = window.MT_STREAKFX;
    if (!fx || !fx.faces) return;
    var k;
    for (k in EXTRA_LEGEND) {
      if (Object.prototype.hasOwnProperty.call(EXTRA_LEGEND, k)) fx.faces.legend[k] = EXTRA_LEGEND[k];
    }
    for (k in FACE_GRIDS) {
      if (Object.prototype.hasOwnProperty.call(FACE_GRIDS, k)) {
        fx.faces.grids[k] = FACE_GRIDS[k];
        fx.faces.grids[k + '_blink'] = makeBlinkGrid(FACE_GRIDS[k], k);
      }
    }
    if (fx.faces.grids.idle) {
      fx.faces.grids.idle_blink = makeBlinkGrid(fx.faces.grids.idle, 'idle');
    }
  }
  injectFaces();

  /* ---------- 2. 6 種個性專屬頭頂小特效（體素 billboard，純頂點色） ---------- */
  var MINI_FX_SPEC = {
    sleepy: {
      palette: { '1': '#0f172a', '2': '#e0f2fe', '3': '#7dd3fc' },
      grid: [
        '000000000000',
        '011111111100',
        '012222222100',
        '011111122100',
        '000001221000',
        '000012210000',
        '000122100000',
        '001221111100',
        '012222222100',
        '013333333100',
        '011111111100',
        '000000000000'
      ]
    },
    cute: {
      palette: { '1': '#0f172a', '2': '#f472b6', '3': '#fbcfe8', '4': '#db2777' },
      grid: [
        '000000000000',
        '001110011100',
        '012321122210',
        '123322222241',
        '122222222441',
        '122222224410',
        '012222244100',
        '001222441000',
        '000124410000',
        '000014100000',
        '000001000000',
        '000000000000'
      ]
    },
    lively: {
      palette: { '1': '#0f172a', '2': '#fde047', '3': '#ffffff' },
      grid: [
        '000001100000',
        '000012210000',
        '000012310000',
        '000123321000',
        '011233332110',
        '122333333221',
        '122333333221',
        '011233332110',
        '000123321000',
        '000012310000',
        '000012210000',
        '000001100000'
      ]
    },
    brave: {
      palette: { '1': '#0f172a', '2': '#f59e0b', '3': '#fef08a' },
      grid: [
        '000001100000',
        '000013210000',
        '000013210000',
        '011113211110',
        '133333222221',
        '012233222210',
        '001222222100',
        '001221122100',
        '012210012210',
        '011100001110',
        '000000000000',
        '000000000000'
      ]
    },
    naughty: {
      palette: { '1': '#0f172a', '2': '#fb923c', '3': '#fed7aa' },
      grid: [
        '000000000000',
        '000111111000',
        '001233322100',
        '012321122210',
        '012210012210',
        '001100122100',
        '000001221000',
        '000012210000',
        '000001100000',
        '000012210000',
        '000001100000',
        '000000000000'
      ]
    },
    shy: {
      palette: { '1': '#0f172a', '2': '#f472b6', '3': '#fbcfe8' },
      grid: [
        '000000000000',
        '000000000000',
        '000110001100',
        '001231012310',
        '012310123100',
        '012100121000',
        '001100011000',
        '000000000000',
        '000000000000',
        '000000000000',
        '000000000000',
        '000000000000'
      ]
    }
  };

  var miniGeoCache = {};
  function getMiniFxGeo(pid) {
    if (miniGeoCache[pid]) return miniGeoCache[pid];
    var sp = MINI_FX_SPEC[pid];
    if (!sp) return null;
    var rows = sp.grid, pal = sp.palette, cell = 0.024;
    var w = rows[0].length, h = rows.length, px = w / 2, py = h / 2;
    var pos = [], col = [], idx = [], c = new THREE.Color(), n = 0;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var k = rows[y].charAt(x);
        if (k === '0' || !pal[k]) continue;
        c.set(pal[k]);
        var x0 = (x - px) * cell, x1 = x0 + cell;
        var y1 = (py - y) * cell, y0 = y1 - cell;
        pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
        for (var i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
        n += 4;
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    miniGeoCache[pid] = g;
    return g;
  }

  /* ---------- 3. 洗牌抽選（同隊 5 隻不重複） ---------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* ---------- 4. 掛載到個別角色 ---------- */
  var _q = new THREE.Quaternion();
  var _v = new THREE.Vector3();
  var _w = new THREE.Vector3();
  var _r = new THREE.Vector3();
  var _u = new THREE.Vector3();
  var _f = new THREE.Vector3();

  function attach(holder, ctx) {
    var inner = ctx.inner, parts = ctx.parts, root = ctx.root;
    var phase = ctx.phase || 0;
    var slot = ctx.slot || 0;
    var side = ctx.side || 'left';
    var isSlime = !ctx.id || ctx.id.indexOf('slime') === 0;
    var ampScale = isSlime ? 1.0 : 0.6;   // 進化成翼龍／龍後動作幅度 ×0.6
    var fxScale = isSlime ? 1.0 : 1.4;

    var st = {
      id: null,
      mode: 'opening',   // 'opening' | 'play' | 'over'
      mood: 'idle',      // 'idle' | 'happy' | 'nervous' | 'lookup' | 'encourage'
      moodUntil: 0,
      lastT: null,
      clock: 0,
      fxVis: false,
      fxAlpha: 0,
      fxY: 0,
      fxX: 0,
      fxSc: 1,
      blinking: false,
      blinkT: 0,
      nextBlink: 0.5 + Math.random() * 2.4
    };

    // 個性小特效網格（掛在 root 上、billboard 朝向鏡頭）
    var fxMat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide
    });
    var fxMesh = new THREE.Mesh(new THREE.BufferGeometry(), fxMat);
    fxMesh.renderOrder = 4;
    fxMesh.frustumCulled = false;
    var fxGrp = new THREE.Group();
    fxGrp.visible = false;
    fxGrp.name = 'personalityFx';
    fxGrp.add(fxMesh);
    root.add(fxGrp);

    function resolvedFace() {
      if (!isSlime) return 'idle';
      if (st.mood === 'lookup') return 'lookup';
      if (st.mood === 'encourage') return 'encourage';
      var baseKey = st.id
        ? (st.id + '_' + (st.mood === 'happy' ? 'happy' : (st.mood === 'nervous' ? 'nervous' : 'idle')))
        : 'idle';
      var grids = window.MT_STREAKFX && window.MT_STREAKFX.faces && window.MT_STREAKFX.faces.grids;
      if (!grids) return 'idle';
      if (st.blinking && grids[baseKey + '_blink']) return baseKey + '_blink';
      if (grids[baseKey]) return baseKey;
      return 'idle';
    }

    function syncFace() {
      if (ctx.setBaseFace) ctx.setBaseFace(resolvedFace());
    }

    function setPersonality(pid) {
      if (LIST.indexOf(pid) === -1) return;
      st.id = pid;
      var g = getMiniFxGeo(pid);
      if (g) fxMesh.geometry = g;
      syncFace();
    }

    function setMood(mood, durationSec) {
      st.mood = mood || 'idle';
      st.moodUntil = durationSec > 0 ? (st.clock + durationSec) : 0;
      syncFace();
    }

    function setMode(mode) {
      st.mode = mode || 'opening';
    }

    /* 在 adapter.animate() 之後、groundClamp 之前呼叫：疊加 6 種個性動作與小特效 */
    function animate(t, pose) {
      var dt = st.lastT == null ? 0 : Math.min(0.1, Math.max(0, t - st.lastT));
      st.lastT = t;
      st.clock += dt;

      if (st.moodUntil > 0 && st.clock >= st.moodUntil) {
        st.mood = 'idle';
        st.moodUntil = 0;
        syncFace();
      }

      // 自然隨機眨眼（一開場上台就會各自獨立眨眼，偶爾出現可愛的連眨兩下）
      if (isSlime) {
        if (st.blinking) {
          st.blinkT -= dt;
          if (st.blinkT <= 0) {
            st.blinking = false;
            syncFace();
          }
        } else {
          st.nextBlink -= dt;
          if (st.nextBlink <= 0) {
            st.blinking = true;
            st.blinkT = (st.id === 'sleepy') ? 0.22 : 0.14;
            var quickDouble = Math.random() < 0.22;
            st.nextBlink = quickDouble
              ? 0.24
              : ((st.id === 'sleepy' ? 1.5 : 2.1) + Math.random() * 3.1);
            syncFace();
          }
        }
      }

      if (!st.id) { fxGrp.visible = false; return; }

      // 開場／待機全力演出（1.0）；鞠躬時減弱避免打架；比賽拉繩中降至 0.30
      var bowFactor = (pose && pose.bow > 0.05) ? (1 - Math.min(1, pose.bow) * 0.85) : 1;
      var modeMul = (st.mode === 'play') ? 0.30 : (st.mode === 'over' ? 0.85 : 1.0);
      var k = ampScale * bowFactor * modeMul;

      var pt = t + phase * 1.37 + slot * 0.61;
      st.fxVis = false;
      st.fxAlpha = 0;
      st.fxY = 0;
      st.fxX = 0;
      st.fxSc = fxScale;

      var sx = inner.scale.x, sy = inner.scale.y, sz = inner.scale.z;
      var armL = parts.armL, armR = parts.armR;

      if (st.id === 'shy') {
        // 害羞：微微往後縮、躲一下再偷偷左右探頭張望
        var cyc = (pt * 0.32) % 1;
        var hide = Math.sin(cyc * Math.PI);            // 0 → 1 → 0 緩慢縮起
        var peek = Math.sin(pt * 2.1) * 0.28;          // 害羞左右偷看
        inner.position.z -= hide * 0.18 * k;
        inner.position.x += Math.sin(pt * 1.1) * 0.08 * k;
        inner.rotation.y += peek * k;
        inner.rotation.z += Math.sin(pt * 2.1) * 0.07 * k;
        inner.scale.set(sx * (1 - hide * 0.05 * k), sy * (1 - hide * 0.07 * k), sz * (1 - hide * 0.05 * k));
        if (armL) armL.rotation.z += 0.28 * hide * k;
        if (armR) armR.rotation.z -= 0.28 * hide * k;
        if (hide > 0.35 && st.mode !== 'play') {
          st.fxVis = true;
          st.fxAlpha = Math.sin(((hide - 0.35) / 0.65) * Math.PI) * 0.9;
          st.fxX = 0.22;
          st.fxY = 0.04 + hide * 0.06;
          st.fxSc = fxScale * 0.95;
        }
      } else if (st.id === 'naughty') {
        // 頑皮：週期性往鄰居方向傾斜偷戳一下，再得意彈回晃動
        var cycN = (pt * 0.36) % 1;
        var dir = (slot % 2 === 0) ? 1 : -1;
        if (cycN < 0.28) {
          var u = Math.sin((cycN / 0.28) * Math.PI);
          inner.position.x += dir * u * 0.22 * k;
          inner.rotation.z -= dir * u * 0.26 * k;
          inner.rotation.y += dir * u * 0.35 * k;
          if (dir > 0 && armR) armR.rotation.z -= u * 0.75 * k;
          if (dir < 0 && armL) armL.rotation.z += u * 0.75 * k;
          if (st.mode !== 'play') {
            st.fxVis = true;
            st.fxAlpha = u;
            st.fxX = dir * 0.24;
            st.fxY = 0.14 + u * 0.10;
            st.fxSc = fxScale * (0.85 + u * 0.25);
          }
        } else {
          // 偷戳完得意小晃
          inner.rotation.y += Math.sin(pt * 4.2) * 0.14 * k;
          inner.position.y += Math.abs(Math.sin(pt * 4.2)) * 0.05 * k;
        }
      } else if (st.id === 'cute') {
        // 可愛：左右歪頭賣萌＋Q 彈微壓扁＋小手擺動＋愛心飄起
        var tilt = Math.sin(pt * 2.2) * 0.22 * k;
        var sq = Math.sin(pt * 4.4) * 0.06 * k;
        inner.rotation.z += tilt;
        inner.scale.set(sx * (1 + sq), sy * (1 - sq), sz * (1 + sq));
        if (armL) armL.rotation.z += (0.35 + Math.sin(pt * 4.4) * 0.25) * k;
        if (armR) armR.rotation.z -= (0.35 - Math.sin(pt * 4.4) * 0.25) * k;
        var cycC = (pt * 0.30) % 1;
        if (cycC < 0.55 && st.mode !== 'play') {
          var uc = cycC / 0.55;
          st.fxVis = true;
          st.fxAlpha = Math.sin(uc * Math.PI);
          st.fxX = Math.sin(uc * Math.PI * 2) * 0.08;
          st.fxY = 0.12 + uc * 0.28;
          st.fxSc = fxScale * (0.8 + Math.sin(uc * Math.PI) * 0.3);
        }
      } else if (st.id === 'lively') {
        // 活潑：精力充沛連跳兩下＋雙手高舉亂揮＋金星閃耀
        var cycL = (pt * 0.48) % 1;
        var jump = 0;
        if (cycL < 0.24) jump = Math.sin((cycL / 0.24) * Math.PI);
        else if (cycL >= 0.28 && cycL < 0.50) jump = Math.sin(((cycL - 0.28) / 0.22) * Math.PI) * 0.85;
        inner.position.y += jump * 0.34 * k;
        inner.rotation.y += Math.sin(pt * 5.2) * 0.24 * k;
        inner.scale.set(sx * (1 - jump * 0.07 * k), sy * (1 + jump * 0.12 * k), sz * (1 - jump * 0.07 * k));
        if (armL) armL.rotation.z += (0.55 + Math.sin(pt * 9.0) * 0.45) * k;
        if (armR) armR.rotation.z -= (0.55 + Math.cos(pt * 9.0) * 0.45) * k;
        if (jump > 0.15 && st.mode !== 'play') {
          st.fxVis = true;
          st.fxAlpha = Math.min(1, jump * 1.3);
          st.fxX = (slot % 2 === 0 ? 0.22 : -0.22);
          st.fxY = 0.16 + jump * 0.18;
          st.fxSc = fxScale * (0.85 + jump * 0.35);
        }
      } else if (st.id === 'brave') {
        // 勇敢：挺胸站直、充滿氣勢握拳鼓舞＋金色勇氣星
        var cycB = (pt * 0.34) % 1;
        var puff = cycB < 0.45 ? Math.sin((cycB / 0.45) * Math.PI) : 0;
        inner.rotation.x -= (0.08 + puff * 0.10) * k;
        inner.scale.set(sx * (1 + puff * 0.07 * k), sy * (1 + puff * 0.08 * k), sz * (1 + puff * 0.07 * k));
        if (armL) armL.rotation.z += puff * 0.65 * k;
        if (armR) armR.rotation.z -= puff * 0.65 * k;
        if (puff > 0.2 && st.mode !== 'play') {
          st.fxVis = true;
          st.fxAlpha = puff;
          st.fxX = 0;
          st.fxY = 0.20 + puff * 0.12;
          st.fxSc = fxScale * (0.9 + puff * 0.25);
        }
      } else if (st.id === 'sleepy') {
        // 愛睡：慢慢打瞌睡點頭微晃，偶爾突然驚醒抬頭＋頭頂飄出 Zzz
        var cycS = (pt * 0.22) % 1;
        var nod = 0;
        if (cycS < 0.78) {
          nod = Math.pow(cycS / 0.78, 1.4);
          inner.rotation.x += nod * 0.26 * k;
          inner.rotation.z += Math.sin(pt * 1.3) * 0.09 * k;
        } else if (cycS < 0.88) {
          // 突然驚醒彈起
          var wake = Math.sin(((cycS - 0.78) / 0.10) * Math.PI);
          inner.position.y += wake * 0.12 * k;
          inner.rotation.x -= wake * 0.08 * k;
        }
        var breath = Math.sin(pt * 1.4) * 0.04 * k;
        inner.scale.set(sx * (1 + breath), sy * (1 - breath), sz * (1 + breath));
        if (cycS < 0.78 && st.mode !== 'play') {
          var uz = (pt * 0.55) % 1;
          st.fxVis = true;
          st.fxAlpha = Math.sin(uz * Math.PI) * 0.92;
          st.fxX = 0.16 + uz * 0.14;
          st.fxY = 0.08 + uz * 0.34;
          st.fxSc = fxScale * (0.7 + uz * 0.45);
        }
      }

      // 額外答對開心情緒小彈跳
      if (st.mood === 'happy' && st.mode === 'play') {
        inner.position.y += Math.abs(Math.sin(t * 10 + phase)) * 0.06 * ampScale;
      }

      fxGrp.visible = st.fxVis && st.fxAlpha > 0.03;
      fxMat.opacity = st.fxAlpha;
    }

    function billboard(camera) {
      if (!fxGrp.visible) return;
      _r.set(1, 0, 0).applyQuaternion(camera.quaternion);
      _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      _f.set(0, 0, 1).applyQuaternion(camera.quaternion);
      if (ctx.getAnchor) ctx.getAnchor(_w);
      else inner.getWorldPosition(_w);
      _w.addScaledVector(_r, st.fxX).addScaledVector(_u, 0.30 + st.fxY).addScaledVector(_f, 0.12);
      root.updateWorldMatrix(true, false);
      fxGrp.position.copy(root.worldToLocal(_v.copy(_w)));
      root.getWorldQuaternion(_q).invert();
      fxGrp.quaternion.copy(_q).multiply(camera.quaternion);
      fxGrp.scale.setScalar(st.fxSc);
    }

    holder.setPersonality = setPersonality;
    holder.getPersonality = function () { return st.id; };
    holder.setPersonalityMood = setMood;
    holder.setPersonalityMode = setMode;
    holder.pAnimate = animate;
    holder.pBillboard = billboard;
  }

  MT.Personality = {
    enabled: true,
    LIST: LIST,
    NAMES: NAMES,
    attach: attach,
    assignTeam: function (teamActors) {
      if (!teamActors || !teamActors.length) return [];
      var picks = shuffle(LIST).slice(0, teamActors.length);
      for (var i = 0; i < teamActors.length; i++) {
        if (teamActors[i] && teamActors[i].setPersonality) teamActors[i].setPersonality(picks[i]);
      }
      return picks;
    },
    setTeamMood: function (teamActors, mood, durationSec) {
      if (!teamActors) return;
      for (var i = 0; i < teamActors.length; i++) {
        if (teamActors[i] && teamActors[i].setPersonalityMood) teamActors[i].setPersonalityMood(mood, durationSec);
      }
    },
    setTeamMode: function (teamActors, mode) {
      if (!teamActors) return;
      for (var i = 0; i < teamActors.length; i++) {
        if (teamActors[i] && teamActors[i].setPersonalityMode) teamActors[i].setPersonalityMode(mode);
      }
    }
  };

  /* ---------- 5. 開場「小小兵式」自由互動（聊天、推擠、追逐），按 Start 立刻結束歸位 ---------- */
  var CHAT_LINES = [
    ['咕嚕嚕～', '噗噗！'],
    ['等下加油！', '沒問題！'],
    ['嘿嘿～', '別戳我啦！'],
    ['誰比較快？', '當然是我！'],
    ['好期待喔！', '衝呀！'],
    ['欸欸你看！', '哇～好酷！'],
    ['拉得動嗎？', '看我厲害！']
  ];
  var BUMP_LINES = ['哎呀！', '別推我啦～', '哈哈！', '抓不到我！'];

  function makeBubbleSprite(text) {
    var cv = document.createElement('canvas');
    var g = cv.getContext('2d');
    var font = '800 34px "Noto Sans CJK TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
    g.font = font;
    var w = Math.max(130, Math.ceil(g.measureText(text).width) + 40), h = 64, r = 18;
    cv.width = w; cv.height = h;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.beginPath();
    g.moveTo(r, 6); g.lineTo(w - r, 6); g.quadraticCurveTo(w - 6, 6, w - 6, 6 + r);
    g.lineTo(w - 6, h - 14 - r); g.quadraticCurveTo(w - 6, h - 14, w - r, h - 14);
    g.lineTo(w * 0.56, h - 14); g.lineTo(w * 0.50, h - 2); g.lineTo(w * 0.44, h - 14);
    g.lineTo(r, h - 14); g.quadraticCurveTo(6, h - 14, 6, h - 14 - r); g.lineTo(6, 6 + r); g.quadraticCurveTo(6, 6, r, 6);
    g.closePath();
    g.fillStyle = 'rgba(255,255,255,0.94)'; g.fill();
    g.lineWidth = 4; g.strokeStyle = '#0f172a'; g.stroke();
    g.fillStyle = '#0f172a'; g.fillText(text, w / 2, (h - 10) / 2);
    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
    var wh = 0.62;
    spr.scale.set(wh * (w / h), wh, 1);
    spr.renderOrder = 5;
    spr.name = 'chatBubble';
    return spr;
  }

  function clearBubble(a) {
    if (a._bubble) {
      a.root.remove(a._bubble);
      if (a._bubble.material.map) a._bubble.material.map.dispose();
      a._bubble.material.dispose();
      a._bubble = null;
    }
  }

  function showBubble(a, text) {
    clearBubble(a);
    if (!text) return;
    var spr = makeBubbleSprite(text);
    spr.position.set(0, (a.dotBaseY || 1.2) + 0.62, 0);
    a.root.add(spr);
    a._bubble = spr;
  }

  function angDiff(a, b) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  MT.Social = {
    create: function (allActors, getHomePos) {
      var active = false;
      var events = [];        // 進行中的互動事件：chat / shove / chase
      var nextEventIn = 0.6;
      var wander = [];

      function resetWander() {
        wander = allActors.map(function (a) {
          var hp = getHomePos(a);
          return {
            tx: hp.x, tz: hp.z,
            wait: 0.4 + Math.random() * 1.8,
            busy: false
          };
        });
      }
      resetWander();

      function stop() {
        active = false;
        events = [];
        for (var i = 0; i < allActors.length; i++) {
          clearBubble(allActors[i]);
          allActors[i].pose.speed = 1;
          allActors[i].pose.hop = 1;
          if (wander[i]) wander[i].busy = false;
        }
      }

      function start() {
        stop();
        active = true;
        nextEventIn = 0.5;
        resetWander();
      }

      function pickFreePair() {
        var free = [];
        for (var i = 0; i < allActors.length; i++) {
          if (!wander[i].busy) free.push(i);
        }
        if (free.length < 2) return null;
        var ia = free[Math.floor(Math.random() * free.length)];
        // 優先找附近同伴互動，偶爾跨隊玩耍
        var best = -1, bestD = Infinity;
        for (var j = 0; j < free.length; j++) {
          var idx = free[j];
          if (idx === ia) continue;
          var dx = allActors[idx].root.position.x - allActors[ia].root.position.x;
          var dz = allActors[idx].root.position.z - allActors[ia].root.position.z;
          var d = Math.sqrt(dx * dx + dz * dz) + Math.random() * 3.5;
          if (d < bestD) { bestD = d; best = idx; }
        }
        return best >= 0 ? [ia, best] : null;
      }

      function spawnEvent() {
        var pair = pickFreePair();
        if (!pair) return;
        var ia = pair[0], ib = pair[1];
        var a = allActors[ia], b = allActors[ib];
        wander[ia].busy = true;
        wander[ib].busy = true;

        var roll = Math.random();
        var kind = roll < 0.40 ? 'chat' : (roll < 0.72 ? 'shove' : 'chase');

        if (kind === 'chat') {
          var mx = clamp((a.root.position.x + b.root.position.x) * 0.5, -7.8, 7.8);
          var mz = clamp((a.root.position.z + b.root.position.z) * 0.5, 4.2, 7.2);
          var lines = CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)];
          events.push({
            kind: 'chat', ia: ia, ib: ib, t: 0, dur: 4.2,
            ax: mx - 0.68, az: mz, bx: mx + 0.68, bz: mz,
            lines: lines, stage: 0
          });
        } else if (kind === 'shove') {
          events.push({
            kind: 'shove', ia: ia, ib: ib, t: 0, dur: 3.1,
            stage: 0, kx: 0, kz: 0
          });
        } else {
          // 追逐：在草地前排繞弧線你追我跑
          var cx = clamp((a.root.position.x + b.root.position.x) * 0.5, -6.2, 6.2);
          var cz = 5.4;
          events.push({
            kind: 'chase', ia: ia, ib: ib, t: 0, dur: 4.6,
            cx: cx, cz: cz, rx: 2.2 + Math.random() * 1.4, rz: 1.2 + Math.random() * 0.6,
            dir: Math.random() < 0.5 ? 1 : -1,
            ang0: Math.atan2(a.root.position.z - cz, a.root.position.x - cx)
          });
          showBubble(a, '抓不到我！');
          if (a.setPersonalityMood) a.setPersonalityMood('happy', 4.4);
          if (b.setPersonalityMood) b.setPersonalityMood('happy', 4.4);
        }
      }

      function moveTowards(actor, tx, tz, spd, dt) {
        var p = actor.root.position;
        var dx = tx - p.x, dz = tz - p.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d > 0.06) {
          var step = Math.min(d, spd * dt);
          p.x += (dx / d) * step;
          p.z += (dz / d) * step;
          var want = Math.atan2(dx, dz);
          actor.root.rotation.y += clamp(angDiff(actor.root.rotation.y, want), -9 * dt, 9 * dt);
          actor.pose.speed = 0.9 + Math.min(1.3, spd * 0.38);
          actor.pose.hop = 1.1 + Math.min(1.4, spd * 0.35);
          return false;
        }
        actor.pose.speed = 1;
        actor.pose.hop = 1;
        return true;
      }

      function facePos(actor, fx, fz, dt) {
        var p = actor.root.position;
        var want = Math.atan2(fx - p.x, fz - p.z);
        actor.root.rotation.y += clamp(angDiff(actor.root.rotation.y, want), -9 * dt, 9 * dt);
      }

      function update(dt, camera) {
        if (!active) return;

        nextEventIn -= dt;
        if (nextEventIn <= 0 && events.length < 3) {
          spawnEvent();
          nextEventIn = 1.6 + Math.random() * 1.8;
        }

        // 更新進行中的社交事件
        for (var e = events.length - 1; e >= 0; e--) {
          var ev = events[e];
          ev.t += dt;
          var a = allActors[ev.ia], b = allActors[ev.ib];

          if (ev.kind === 'chat') {
            var aOk = moveTowards(a, ev.ax, ev.az, 2.8, dt);
            var bOk = moveTowards(b, ev.bx, ev.bz, 2.8, dt);
            if (aOk && bOk) {
              facePos(a, b.root.position.x, b.root.position.z, dt);
              facePos(b, a.root.position.x, a.root.position.z, dt);
              a.pose.hop = 1.6; b.pose.hop = 1.6;
              if (ev.stage === 0) {
                ev.stage = 1;
                showBubble(a, ev.lines[0]);
                if (a.setPersonalityMood) a.setPersonalityMood('happy', 2.0);
              } else if (ev.stage === 1 && ev.t > 2.2) {
                ev.stage = 2;
                clearBubble(a);
                showBubble(b, ev.lines[1]);
                if (b.setPersonalityMood) b.setPersonalityMood('happy', 1.8);
              }
            }
          } else if (ev.kind === 'shove') {
            var pa = a.root.position, pb = b.root.position;
            if (ev.stage === 0) {
              // a 衝向 b 輕撞一下
              var dx = pb.x - pa.x, dz = pb.z - pa.z;
              var dist = Math.sqrt(dx * dx + dz * dz) || 0.01;
              moveTowards(a, pb.x - (dx / dist) * 0.72, pb.z - (dz / dist) * 0.72, 3.8, dt);
              facePos(b, pa.x, pa.z, dt);
              if (dist < 1.05 || ev.t > 1.3) {
                ev.stage = 1;
                ev.kx = (dx / dist) * 1.15;
                ev.kz = (dz / dist) * 0.55;
                showBubble(b, BUMP_LINES[Math.floor(Math.random() * BUMP_LINES.length)]);
                if (b.setPersonalityMood) b.setPersonalityMood('nervous', 1.2);
                if (a.setPersonalityMood) a.setPersonalityMood('happy', 1.4);
                a.pose.hop = 2.6;
              }
            } else {
              // b 被推滑開再晃回來
              pb.x = clamp(pb.x + ev.kx * dt * 2.2, -8.8, 8.8);
              pb.z = clamp(pb.z + ev.kz * dt * 2.2, 3.6, 7.6);
              ev.kx *= Math.exp(-dt * 4.5);
              ev.kz *= Math.exp(-dt * 4.5);
              b.pose.hop = 2.0;
              facePos(a, pb.x, pb.z, dt);
              facePos(b, pa.x, pa.z, dt);
            }
          } else if (ev.kind === 'chase') {
            // a 在前跑、b 在後追
            var angA = ev.ang0 + ev.dir * ev.t * 1.55;
            var angB = angA - ev.dir * 0.52;
            var tax = clamp(ev.cx + Math.cos(angA) * ev.rx, -8.6, 8.6);
            var taz = clamp(ev.cz + Math.sin(angA) * ev.rz, 3.6, 7.6);
            var tbx = clamp(ev.cx + Math.cos(angB) * ev.rx, -8.6, 8.6);
            var tbz = clamp(ev.cz + Math.sin(angB) * ev.rz, 3.6, 7.6);
            moveTowards(a, tax, taz, 4.4, dt);
            moveTowards(b, tbx, tbz, 4.3, dt);
          }

          if (ev.t >= ev.dur) {
            clearBubble(a); clearBubble(b);
            a.pose.speed = 1; a.pose.hop = 1;
            b.pose.speed = 1; b.pose.hop = 1;
            wander[ev.ia].busy = false;
            wander[ev.ib].busy = false;
            events.splice(e, 1);
          }
        }

        // 未參加雙人互動的史萊姆在自家範圍輕鬆漫步與四處張望
        for (var i = 0; i < allActors.length; i++) {
          var w = wander[i];
          if (w.busy) continue;
          var act = allActors[i];
          var arrived = moveTowards(act, w.tx, w.tz, 1.8, dt);
          if (arrived) {
            if (camera) facePos(act, camera.position.x, camera.position.z, dt);
            w.wait -= dt;
            if (w.wait <= 0) {
              var hp = getHomePos(act);
              w.tx = clamp(hp.x + (Math.random() - 0.5) * 2.2, -8.8, 8.8);
              w.tz = clamp(hp.z + (Math.random() - 0.5) * 1.8, 3.8, 7.5);
              w.wait = 1.4 + Math.random() * 2.4;
            }
          }
        }

        // 溫和防重疊推力（保持視覺間距、不互相穿模）
        var minSep = 1.02;
        for (var i1 = 0; i1 < allActors.length; i1++) {
          for (var i2 = i1 + 1; i2 < allActors.length; i2++) {
            var p1 = allActors[i1].root.position, p2 = allActors[i2].root.position;
            var dx = p2.x - p1.x, dz = p2.z - p1.z;
            var d2 = dx * dx + dz * dz;
            if (d2 > 1e-4 && d2 < minSep * minSep) {
              var d = Math.sqrt(d2);
              var push = (minSep - d) * 0.5 * Math.min(1, dt * 8);
              var nx = dx / d, nz = dz / d;
              p1.x = clamp(p1.x - nx * push, -9.0, 9.0);
              p1.z = clamp(p1.z - nz * push, 3.5, 7.8);
              p2.x = clamp(p2.x + nx * push, -9.0, 9.0);
              p2.z = clamp(p2.z + nz * push, 3.5, 7.8);
            }
          }
        }
      }

      return { start: start, stop: stop, update: update, isActive: function () { return active; } };
    }
  };
})(window.MT = window.MT || {});
