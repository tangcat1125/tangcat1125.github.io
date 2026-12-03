/* ============================================================================
 * main.js — 台北麥塊夢幻城主程式
 * 整合：自由旋轉縮放鏡頭、皮克敏式「揪起小人偶」表情與重複訊息、行車 AI、撒旦開會
 * ============================================================================ */
(function () {
  'use strict';

  const { PRIORITY, clamp01, evaluateCitizenV33, computeCityDeteriorationV33 } = window.DreamCity.FormulaV33;
  const V = window.DreamCity.Voxel;
  const sfx = window.DreamCity.sfx;
  const Phrases = window.DreamCity.Phrases;
  const SatanArt = window.DreamCity.SatanArt;
  const Apocalypse = window.DreamCity.Apocalypse;
  const cinema = new window.DreamCity.IntroCinema();
  const ending = new window.DreamCity.EndingCinema({
    onBadEndingComplete: () => {
      resetGame();
      cinema.skipToTitle();
    },
  });
  let focusTarget = null; // Smooth camera fly-to target when inspecting a Threads post!
  const cityEvents = new window.DreamCity.CityEvents({
    onBanner: (txt, cls) => showBanner(txt, cls),
    onThreadsPost: (c, kind, body, opts) => threadsPhone.createPostFromCitizen(c, kind, body, opts),
    onSfx: () => sfx.satanRing(),
    onAddFloat: (gx, gy, txt, col) => addFloat(gx, gy, txt, col),
    isWalkable: (gx, gy) => isWalkable(gx, gy),
  });

  const threadsPhone = new window.DreamCity.ThreadsPhone({
    onOpenPost: (pid) => { if (state) threadsPhone.openPost(pid, state.citizens); },
    onFocusCitizen: (c, isOriginalAuthor, post) => {
      focusTarget = { gx: c.gx, gy: c.gy, zoom: 1.45, timer: 1.2 };
      state.effects.push({ type: 'ring', gx: c.gx, gy: c.gy, r: 8, maxR: 58, color: isOriginalAuthor ? '#e11d48' : '#f59e0b', life: 0.9, maxLife: 0.9 });
      if (!c.deceased_confirmed && !c.removing) {
        if (c.eval && c.eval.tier === 2) dispatchAngel(c);
        else {
          const line = isOriginalAuthor
            ? '不然你怎樣！！我就是要發脆！！！'
            : '不是我！！我只是亂按讚轉貼的，不是我主發啦！！';
          addFloat(c.gx, c.gy, isOriginalAuthor ? '🤬「不然你怎樣！」' : '😱「不是我！」', isOriginalAuthor ? '#e11d48' : '#d97706');
          pinchCitizen(c, line);
        }
      }
    },
    onPinchById: (id, isOriginalAuthor = true, post = null) => {
      if (!state) return;
      const c = state.citizens.find(x => x.id === id && !x.removing);
      if (c && !c.deceased_confirmed) {
        focusTarget = { gx: c.gx, gy: c.gy, zoom: 1.45, timer: 1.2 };
        if (c.eval.tier === 2) dispatchAngel(c);
        else {
          const line = isOriginalAuthor
            ? '不然你怎樣！！我就是要發脆！！！'
            : '不是我！！我只是路過按讚轉貼的，不是我主發啦！！';
          addFloat(c.gx, c.gy, isOriginalAuthor ? '🤬「不然你怎樣！」' : '😱「不是我！」', isOriginalAuthor ? '#e11d48' : '#d97706');
          pinchCitizen(c, line);
        }
      }
    },
    onThrottlePost: (post) => {
      if (!state) return;
      sfx.dome();
      state.score += 120;
      state.harmony = Math.min(100, state.harmony + 4);
      showBanner(`🛡️ 上帝啟動降流限速！已壓制【${post.authorName}】貼文的惡性洗讚擴散（+120分）`, 'angel');
    },
    onThrottleAll: (count) => {
      if (!state) return;
      sfx.dome();
      state.score += 180;
      state.harmony = Math.min(100, state.harmony + 7);
      showBanner(`🛡️ 上帝一鍵平息 ${count} 則惡性炎上擴散潮！城市安全指數回升！`, 'angel');
    },
    onReactionPacket: (actor, author, kind) => {
      if (!state) return;
      const d = Math.max(0.5, gdist(actor, author));
      const dur = kind === 'good' ? Math.min(2.4, d * 0.22) : Math.min(1.4, d * 0.13);
      state.packets.push({
        sx: actor.gx, sy: actor.gy, tx: author.gx, ty: author.gy,
        gx: actor.gx, gy: actor.gy, gz: 1.2,
        t: 0, dur, kind, faction: actor.faction, senderId: actor.id, targetId: author.id
      });
    },
  });

  const PAGE_MODE = window.DREAMCITY_PAGE || 'intro';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimap');
  const mctx = miniCanvas ? miniCanvas.getContext('2d') : null;
  const pinchCanvas = document.getElementById('pinch-canvas');
  const pctx = pinchCanvas ? pinchCanvas.getContext('2d') : null;

  let W = window.innerWidth, H = window.innerHeight;
  let world = null;
  let state = null;
  let nextId = 1;

  // Camera in Grid Space + Smooth Continuous Yaw (rotatable!) + Zoom
  const cam = {
    gx: 29.5, gy: 27.5,
    yaw: Math.PI / 4,       // 45° default isometric
    targetYaw: Math.PI / 4,
    zoom: 0.96,
    targetZoom: 0.96,
    dragging: false,
    rotatingDrag: false,
    lastX: 0, lastY: 0,
  };
  const mouse = { sx: W / 2, sy: H / 2, ix: 0, iy: 0, active: false };
  const keys = {};

  function resize() { W = window.innerWidth; H = window.innerHeight; canvas.width = W; canvas.height = H; }
  function screenToIso(sx, sy) { return { x: (sx - W / 2) / cam.zoom, y: (sy - H / 2) / cam.zoom }; }
  function clampCam() {
    cam.gx = Math.max(4, Math.min(V.GRID_W - 4, cam.gx));
    cam.gy = Math.max(4, Math.min(V.GRID_H - 4, cam.gy));
  }
  function isCamRotating() {
    const mod = ((cam.yaw % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
    return Math.abs(mod - Math.PI / 4) > 0.015;
  }

  const FACTIONS = {
    red:   { name: '赤焰網軍', color: '#ef4444', glow: 'rgba(239,68,68,0.34)' },
    blue:  { name: '深藍網軍', color: '#2563eb', glow: 'rgba(37,99,235,0.34)' },
    green: { name: '翡翠網軍', color: '#16a34a', glow: 'rgba(22,163,74,0.34)' },
  };
  const WEIRD_PREFIX = ['噗啾','咕嚕','咔滋','軟綿','蹦蹦','呆萌','亮晶','晃晃','方塊','像素','微糖','脆皮','圓滾','迷糊','呼嚕','叮咚','啪嗒','QQ'];
  const WEIRD_NOUN = ['布丁','蘿蔔','吐司','泡芙','珍奶怪','方糖','起司磚','抹茶糰','菇菇','電鍋精','蔥油餅','麻糬','荷包蛋','橡皮擦','地瓜球','胡椒餅','大福','波霸','鬆餅','水餃'];
  const TROLL_NAMES = ['雜訊方塊頭','免洗史萊姆','鍵盤稻草人','洗版發報機','回音機器人','像素大聲公'];

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const gdist = (a, b) => Math.hypot(a.gx - b.gx, a.gy - b.gy);

  function isTrafficGreen(inter, dir) {
    const p = inter.phase % inter.cycle;
    return (dir === 'N' || dir === 'S') ? p < 6.0 : (p >= 7.0 && p < 13.0);
  }
  // Strict 4-corner bounding-box walkability check so NPCs NEVER clip into buildings, trees, or river!
  function isWalkable(gx, gy) {
    if (!world) return false;
    const r = 0.38;
    const pts = [[gx - r, gy - r], [gx + r, gy - r], [gx - r, gy + r], [gx + r, gy + r]];
    for (const [px, py] of pts) {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix <= V.RIVER_MAX_X || ix >= V.GRID_W - 1 || iy < 1 || iy >= V.GRID_H - 1) return false;
      if (world.heightMap[ix][iy] > 0 || world.groundGrid[ix][iy] === 'water') return false;
    }
    return true;
  }
  function randomWalkableSpot(preferPark = false) {
    if (preferPark) {
      for (let t = 0; t < 20; t++) {
        const gx = rand(V.PARK_RECT.x0 + 0.5, V.PARK_RECT.x1 - 0.5);
        const gy = rand(V.PARK_RECT.y0 + 0.5, V.PARK_RECT.y1 - 0.5);
        if (isWalkable(gx, gy)) return { gx, gy };
      }
    }
    for (let t = 0; t < 40; t++) {
      const gx = rand(V.RIVER_MAX_X + 2, V.GRID_W - 2);
      const gy = rand(1.5, V.GRID_H - 2);
      if (isWalkable(gx, gy)) return { gx, gy };
    }
    return { gx: 25.5, gy: 23.5 };
  }

  function createVehicle() {
    const types = [
      { kind: 'bus',     color: '#0284c7', stripe: '#f8fafc', roof: '#e0f2fe', speed: 2.5 },
      { kind: 'bus',     color: '#16a34a', stripe: '#f8fafc', roof: '#dcfce7', speed: 2.5 },
      { kind: 'taxi',    color: '#facc15', stripe: '#eab308', roof: '#fef08a', speed: 3.6 },
      { kind: 'taxi',    color: '#facc15', stripe: '#eab308', roof: '#fef08a', speed: 3.5 },
      { kind: 'scooter', color: pick(['#f97316','#ec4899','#38bdf8','#a855f7']), helmet: pick(['#ef4444','#facc15','#ffffff','#22c55e']), speed: 4.3 },
      { kind: 'scooter', color: pick(['#f97316','#14b8a6','#6366f1']), helmet: pick(['#f8fafc','#38bdf8','#f43f5e']), speed: 4.4 },
      { kind: 'car',     color: pick(['#f8fafc','#ef4444','#3b82f6','#64748b','#8b5cf6']), roof: '#e2e8f0', speed: 3.3 },
    ];
    const t = pick(types);
    const horiz = Math.random() < 0.5;
    let gx, gy, dir;
    if (horiz) {
      const r = pick(V.H_ROADS); dir = Math.random() < 0.5 ? 'E' : 'W';
      gy = r + (dir === 'E' ? 1.0 : 0.0); gx = rand(V.RIVER_MAX_X + 2, V.GRID_W - 2);
    } else {
      const r = pick(V.V_ROADS); dir = Math.random() < 0.5 ? 'S' : 'N';
      gx = r + (dir === 'S' ? 0.0 : 1.0); gy = rand(2, V.GRID_H - 2);
    }
    return { id: nextId++, ...t, gx, gy, dir, curSpeed: t.speed };
  }

  function createCitizen(archetype = 'normal', opts = {}) {
    const id = nextId++;
    const name = opts.name || (archetype.startsWith('troll') ? `${pick(TROLL_NAMES)}#${id % 99}` : `${pick(WEIRD_PREFIX)}${pick(WEIRD_NOUN)}`);
    const pos = (opts.gx !== undefined) ? { gx: opts.gx, gy: opts.gy } : randomWalkableSpot(archetype === 'normal' && Math.random() < 0.25);
    const tgt = randomWalkableSpot(false);

    const c = {
      id, name, archetype, gx: pos.gx, gy: pos.gy,
      targetGx: tgt.gx, targetGy: tgt.gy,
      speed: rand(1.1, 1.75),
      skin: pick(['#fde2c8', '#f5cba7', '#f9dcc4']),
      hair: pick(['#1e293b', '#451a03', '#78350f', '#334155']),
      shirt: pick(['#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4', '#f97316']),
      pants: pick(['#1e293b', '#334155', '#1d4ed8', '#475569']),
      phoneState: 'walk', phoneTimer: rand(2.5, 7.0),
      recentMessages: [],
      deeds: [],
      luck: archetype === 'normal' ? 3 : 2,
      misfortune: 0, // Reaches 3 -> EXPLODED -> Triggers Satan Meeting!
      exploded: false,
      deceased_confirmed: false,
      S_self: 0, F_obit: 0, S_surge: 0, M_mem: 0,
      obsession: rand(0.05, 0.22), nonsense: rand(0.05, 0.2), derail: rand(0.05, 0.2),
      repeat: rand(0.05, 0.2), intolerance: rand(0.05, 0.2),
      D: rand(0.1, 0.35), G: rand(0.1, 0.35), A: rand(0.1, 0.35), H: rand(0.1, 0.4),
      common_ratio: rand(0.35, 0.7), a_mutual: rand(0.35, 0.8),
      unique_bridge: rand(0.25, 0.6), cluster_activity: rand(0.35, 0.7),
      alt_path_factor: pick([0.5, 0.8, 1.0]),
      I_pos: rand(0.45, 0.85), reach: rand(0.35, 0.7), reach_avg_a: rand(0.35, 0.75),
      O: rand(0.05, 0.2), E: rand(0.05, 0.2), Pe: rand(0.05, 0.22), S: rand(0.05, 0.22),
      red_lines: [], yellow_lines: [],
      isTroll: false, faction: null, squadId: null, leaderId: null,
      domed: false, domeTimer: 0, cursedTimer: 0, curseType: null,
      dyingTimer: 0, maxDyingTimer: 26,
      flowerCooldown: rand(3, 9), shootCooldown: rand(2.5, 5.2),
      friends: [], removing: false, eval: null, bobPhase: rand(0, Math.PI * 2),
    };

    if (archetype === 'statue') {
      c.deceased_confirmed = true; c.speed = 0; c.flowersCount = Math.floor(rand(4, 9));
    } else if (archetype === 'bridge_toxic') {
      c.common_ratio = 0.88; c.a_mutual = 0.88; c.unique_bridge = 0.92; c.cluster_activity = 0.90; c.alt_path_factor = 1.0;
      c.I_pos = 0.12; c.reach = 0.25; c.reach_avg_a = 0.28;
      c.obsession = 0.75; c.nonsense = 0.68; c.derail = 0.78; c.repeat = 0.75; c.intolerance = 0.72;
      c.O = 0.86; c.E = 0.82; c.Pe = 0.76; c.S = 0.88; c.shirt = '#0284c7';
    } else if (archetype === 'ignorant_booster') {
      c.D = 0.88; c.G = 0.86; c.A = 0.92; c.H = 0.86;
      c.I_pos = 0.34; c.common_ratio = 0.22; c.a_mutual = 0.16; c.unique_bridge = 0.2; c.cluster_activity = 0.2; c.alt_path_factor = 0.5;
      c.reach = 0.2; c.reach_avg_a = 0.2;
      c.obsession = 0.52; c.nonsense = 0.52; c.derail = 0.5; c.repeat = 0.62; c.intolerance = 0.5;
      c.O = 0.74; c.E = 0.64; c.Pe = 0.66; c.S = 0.85; c.shirt = '#d97706';
    } else if (archetype === 'fanatic') {
      c.obsession = 0.92; c.nonsense = 0.90; c.derail = 0.88; c.repeat = 0.90; c.intolerance = 0.88;
      c.I_pos = 0.15; c.O = 0.86; c.E = 0.92; c.Pe = 0.7; c.S = 0.9;
      c.common_ratio = 0.2; c.a_mutual = 0.14; c.alt_path_factor = 0.5; c.shirt = '#e11d48';
    } else if (archetype === 'toxic_delete') {
      c.O = 0.82; c.E = 0.76; c.Pe = 0.80; c.S = 0.78;
      c.obsession = 0.70; c.nonsense = 0.64; c.derail = 0.70; c.repeat = 0.66; c.intolerance = 0.70;
      c.I_pos = 0.10; c.common_ratio = 0.22; c.a_mutual = 0.15; c.alt_path_factor = 0.5;
      c.reach = 0.2; c.reach_avg_a = 0.2; c.shirt = '#7c3aed';
    } else if (archetype === 'troll_leader' || archetype === 'troll_minion') {
      c.isTroll = true; c.faction = opts.faction || pick(['red', 'blue', 'green']);
      c.squadId = opts.squadId || id; c.leaderId = opts.leaderId || id;
      c.shirt = FACTIONS[c.faction].color; c.speed = archetype === 'troll_leader' ? 1.5 : 1.75;
      c.obsession = 0.94; c.nonsense = 0.94; c.derail = 0.92; c.repeat = 0.96; c.intolerance = 0.95;
      c.O = 0.92; c.E = 0.95; c.Pe = 0.72; c.S = 0.98;
      c.I_pos = 0.04; c.common_ratio = 0.1; c.a_mutual = 0.08; c.alt_path_factor = 0.5;
      c.yellow_lines = ['Y1_系統性洗版', 'Y2_多帳號協同'];
      c.shootCooldown = rand(1.4, 2.6);
    }
    c.eval = evaluateCitizenV33(c);
    if (!c.deceased_confirmed) {
      c.recentMessages.push(Phrases.generateUtterance(c, 'text'));
      c.deeds = Phrases.generateInitialDeeds(c);
    }
    return c;
  }

  function isReadyForSatan(c) {
    if (!c || c.deceased_confirmed) return false;
    const ev = c.eval || evaluateCitizenV33(c);
    return !!(c.exploded || c.misfortune >= 3 || c.isTroll || ev.tier === 3 || ev.tier === 4);
  }

  function recordDeed(c, deed) {
    if (!deed || !c.deeds) return;
    if (c.deeds[0] === deed) return;
    c.deeds.unshift(deed);
    if (c.deeds.length > 4) c.deeds.pop();
  }

  function recordMessage(c, msg) {
    if (!msg) return;
    c.recentMessages.unshift(msg);
    if (c.recentMessages.length > 4) c.recentMessages.pop();
  }

  // =========================================================================
  // PIKMIN-STYLE PINCH & LIFT SYSTEM (揪起小人偶 + 表情 + 手腳揮動 + 重複台詞!)
  // =========================================================================
  function pinchCitizen(c, customLine = null) {
    c.eval = evaluateCitizenV33(c);
    state.pinched = {
      citizen: c,
      time: 0,
      repeatTimer: customLine ? 3.2 : 1.5,
      phraseIdx: 0,
      currentLine: customLine || Phrases.getPinchIntro(c),
    };
    sfx.pinchUp();
    updatePinchPanelUI();
    document.getElementById('pinch-panel').classList.add('open');
  }

  function releasePinched(playSound = true) {
    if (!state || !state.pinched) return;
    state.pinched = null;
    if (playSound) sfx.dropDown();
    const pp = document.getElementById('pinch-panel');
    if (pp) pp.classList.remove('open');
  }

  function updatePinchPanelUI() {
    if (!state || !state.pinched) return;
    const p = state.pinched, c = p.citizen, ev = c.eval;
    document.getElementById('pinch-name').textContent = c.name;
    const tb = document.getElementById('pinch-tier');
    tb.textContent = ev.meta.label; tb.style.background = ev.meta.color;
    document.getElementById('pinch-bubble').textContent = `「${p.currentLine}」`;
    const hist = c.recentMessages.length
      ? '<b>近期說過／發出的訊息：</b><br>' + c.recentMessages.map(m => `• ${m}`).join('<br>')
      : '尚無近期訊息紀錄';
    document.getElementById('pinch-history').innerHTML = hist;
  }

  function drawPinchedPortrait() {
    if (!state || !state.pinched) return;
    const p = state.pinched, c = p.citizen, ev = c.eval;
    const t = p.time;
    const cw = pinchCanvas.width, ch = pinchCanvas.height;
    pctx.clearRect(0, 0, cw, ch);

    // Soft spotlight background
    const g = pctx.createRadialGradient(cw / 2, ch * 0.55, 10, cw / 2, ch * 0.55, 70);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(224,242,254,0.2)');
    pctx.fillStyle = g; pctx.fillRect(0, 0, cw, ch);

    // Swing pendulum motion like a lifted Pikmin!
    const swing = Math.sin(t * 9.5) * 0.16;
    const kick = Math.sin(t * 22);
    const wave = Math.cos(t * 24);
    const isAngry = c.isTroll || ev.tier === 3 || ev.tier === 4 || ev.tier === 7;
    const isSweat = ev.tier === 5 || ev.tier === 6;

    // God's Golden Pinching Fingers at the top
    pctx.save();
    pctx.fillStyle = '#fde68a'; pctx.strokeStyle = '#d97706'; pctx.lineWidth = 2;
    pctx.beginPath(); pctx.roundRect(cw / 2 - 22, -4, 15, 28, 7); pctx.fill(); pctx.stroke();
    pctx.beginPath(); pctx.roundRect(cw / 2 + 7, -4, 15, 28, 7); pctx.fill(); pctx.stroke();

    // Pivot from top of head (where God pinches!)
    pctx.translate(cw / 2, 22);
    pctx.rotate(swing);

    // Flailing Arms (high-speed waving!)
    pctx.save();
    pctx.translate(-22, 46); pctx.rotate(-1.1 + wave * 0.85);
    pctx.fillStyle = c.shirt; pctx.fillRect(-5, 0, 10, 28);
    pctx.fillStyle = c.skin; pctx.fillRect(-4.5, 24, 9, 8);
    pctx.restore();

    pctx.save();
    pctx.translate(22, 46); pctx.rotate(1.1 - wave * 0.85);
    pctx.fillStyle = c.shirt; pctx.fillRect(-5, 0, 10, 28);
    pctx.fillStyle = c.skin; pctx.fillRect(-4.5, 24, 9, 8);
    // Tiny smartphone still clutched in waving hand!
    pctx.fillStyle = '#0f172a'; pctx.fillRect(-2, 27, 8, 12);
    pctx.fillStyle = isAngry ? '#ef4444' : '#38bdf8'; pctx.fillRect(-1, 28, 6, 9);
    pctx.restore();

    // Flailing Legs (frantically kicking in mid-air!)
    pctx.save();
    pctx.translate(-10, 74); pctx.rotate(kick * 0.72);
    pctx.fillStyle = c.pants; pctx.fillRect(-6, 0, 12, 26);
    pctx.fillStyle = '#0f172a'; pctx.fillRect(-6, 22, 12, 6);
    pctx.restore();

    pctx.save();
    pctx.translate(10, 74); pctx.rotate(-kick * 0.72);
    pctx.fillStyle = c.pants; pctx.fillRect(-6, 0, 12, 26);
    pctx.fillStyle = '#0f172a'; pctx.fillRect(-6, 22, 12, 6);
    pctx.restore();

    // Voxel Torso
    pctx.fillStyle = c.shirt; pctx.fillRect(-20, 40, 40, 36);
    pctx.fillStyle = V.shadeHex(c.shirt, 0.8, 10); pctx.fillRect(10, 40, 10, 36);
    pctx.strokeStyle = 'rgba(15,23,42,0.35)'; pctx.lineWidth = 1.8; pctx.strokeRect(-20, 40, 40, 36);

    // Voxel Head
    pctx.fillStyle = c.skin; pctx.fillRect(-22, 2, 44, 38);
    pctx.fillStyle = V.shadeHex(c.skin, 0.86, 8); pctx.fillRect(12, 2, 10, 38);
    pctx.strokeRect(-22, 2, 44, 38);
    // Hair
    pctx.fillStyle = c.hair; pctx.fillRect(-23, -2, 46, 13);

    // Expressive Animated Facial Expressions!
    pctx.strokeStyle = '#0f172a'; pctx.fillStyle = '#0f172a'; pctx.lineWidth = 2.4;
    const talkOpen = Math.abs(Math.sin(t * 14)) * 6;
    if (isAngry) {
      // Angry >皿< furrowed brows & shouting mouth
      pctx.beginPath(); pctx.moveTo(-14, 15); pctx.lineTo(-5, 19); pctx.moveTo(14, 15); pctx.lineTo(5, 19); pctx.stroke();
      pctx.fillRect(-12, 20, 5, 5); pctx.fillRect(7, 20, 5, 5);
      pctx.fillStyle = '#991b1b'; pctx.fillRect(-9, 28, 18, 4 + talkOpen);
      // Anger vein mark
      pctx.strokeStyle = '#ef4444'; pctx.lineWidth = 2;
      pctx.beginPath(); pctx.moveTo(12, 7); pctx.lineTo(16, 11); pctx.moveTo(16, 7); pctx.lineTo(12, 11); pctx.stroke();
    } else if (isSweat) {
      // Panicked @_@ / nervous eyes + sweat drop!
      pctx.beginPath(); pctx.arc(-9, 21, 4.5, 0, Math.PI * 2); pctx.arc(9, 21, 4.5, 0, Math.PI * 2); pctx.stroke();
      pctx.fillRect(-10, 20, 2.5, 2.5); pctx.fillRect(8, 20, 2.5, 2.5);
      pctx.beginPath(); pctx.arc(0, 32, 4 + talkOpen * 0.4, 0, Math.PI * 2); pctx.fill();
      // Blue sweat drop
      pctx.fillStyle = '#38bdf8'; pctx.beginPath(); pctx.arc(16, 15 + (t * 12) % 8, 3.2, 0, Math.PI * 2); pctx.fill();
    } else {
      // Surprised cute O_O / > < blushing face!
      pctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
      pctx.fillRect(-17, 24, 6, 4); pctx.fillRect(11, 24, 6, 4);
      pctx.fillStyle = '#0f172a';
      if (Math.sin(t * 5) > 0.4) {
        // Cute > < squint
        pctx.beginPath(); pctx.moveTo(-13, 17); pctx.lineTo(-7, 20); pctx.lineTo(-13, 23); pctx.stroke();
        pctx.beginPath(); pctx.moveTo(13, 17); pctx.lineTo(7, 20); pctx.lineTo(13, 23); pctx.stroke();
      } else {
        pctx.beginPath(); pctx.arc(-9, 20, 3.5, 0, Math.PI * 2); pctx.arc(9, 20, 3.5, 0, Math.PI * 2); pctx.fill();
      }
      pctx.fillStyle = '#e11d48';
      pctx.beginPath(); pctx.ellipse(0, 31, 5, 2.5 + talkOpen * 0.5, 0, 0, Math.PI * 2); pctx.fill();
    }
    pctx.restore();
  }

  // =========================================================================
  // GAME SETUP & POWERS
  // =========================================================================
  function resetGame() {
    nextId = 1;
    world = V.buildTaipeiWorld();
    cam.gx = 29.5; cam.gy = 27.5; cam.yaw = Math.PI / 4; cam.targetYaw = Math.PI / 4;
    cam.zoom = 0.96; cam.targetZoom = 0.96;

    state = {
      running: true, paused: false, showEye: true, tool: 'inspect',
      harmony: 84, score: 0, elapsed: 0, wave: 1,
      blessCooldown: 0, smiteCooldown: 0, smiteCharges: 2, aoeCooldown: 0,
      pinched: null, judgeTarget: null, satanMeeting: null, incomingCall: null,
      citizens: [], vehicles: [], packets: [], mists: [], effects: [], monsters: [],
      apocalypseTriggered: false,
      mrtTrains: [
        { gx: 4, gy: 7, dir: 1, speed: 6.5 },
        { gx: 36, gy: 7, dir: 1, speed: 6.5 },
        { gx: 68, gy: 7, dir: -1, speed: 6.5 },
      ],
      stats: { angelSaved: 0, demonStolen: 0, hellDelivered: 0, bridgesProtected: 0, cursesGiven: 0, blessed: 0, satanBusted: 0, mistakes: 0, flowersOffered: 0 },
      timers: { trollSpawn: 42, dyingEvent: 38, mutationEvent: 45, satanCall: 48, respawn: [] },
      feed: [],
    };
    const pp = document.getElementById('pinch-panel');
    if (pp) pp.classList.remove('open');

    state.citizens.push(createCitizen('statue', { name: '方塊長老（紀念雕像）', gx: 27, gy: 25 }));
    state.citizens.push(createCitizen('statue', { name: '像素先賢（紀念雕像）', gx: 32, gy: 25 }));
    state.citizens.push(createCitizen('statue', { name: '積木阿祖（紀念雕像）', gx: 29.5, gy: 30 }));

    for (let i = 0; i < 36; i++) state.citizens.push(createCitizen('normal'));
    for (let i = 0; i < 2; i++) state.citizens.push(createCitizen('bridge_toxic'));
    for (let i = 0; i < 2; i++) state.citizens.push(createCitizen('ignorant_booster'));
    for (let i = 0; i < 2; i++) state.citizens.push(createCitizen('toxic_delete'));
    state.citizens.push(createCitizen('fanatic'));

    for (let i = 0; i < 72; i++) state.vehicles.push(createVehicle());
    rebuildLinks();
    threadsPhone.reset();
    cityEvents.reset();
    updateHUD();
  }

  function rebuildLinks() {
    const living = state.citizens.filter(c => !c.deceased_confirmed && !c.isTroll && !c.removing);
    for (const c of living) {
      if (c.friends.length < 2) {
        const near = living.filter(o => o.id !== c.id && gdist(c, o) < 16 && !c.friends.includes(o.id));
        const cnt = c.eval && c.eval.B_final >= 0.70 ? 4 : 2;
        for (let i = 0; i < cnt && near.length; i++) c.friends.push(near.splice(Math.floor(Math.random() * near.length), 1)[0].id);
      }
    }
  }

  function pushFeed(text, kind = '', targetId = null) {
    // Legacy log hook kept quiet so the Threads smartphone remains clean & unhurried!
    if (state) {
      state.feed.unshift({ text, kind, targetId });
      if (state.feed.length > 20) state.feed.pop();
    }
  }
  function showBanner(text, cls = '') {
    const strip = document.getElementById('alert-strip');
    if (!strip || ending.active || cinema.mode !== 'playing') return;
    const div = document.createElement('div');
    div.className = `alert-pill ${cls}`; div.textContent = text;
    strip.appendChild(div);
    setTimeout(() => { div.style.opacity = '0'; div.style.transition = 'opacity 0.35s'; setTimeout(() => div.remove(), 350); }, 2800);
  }
  function addFloat(gx, gy, text, color = '#1e293b') {
    state.effects.push({ type: 'float', gx, gy, gz: 2.2, text, color, life: 1.9, maxLife: 1.9 });
  }

  function spawnTrollSquad() {
    const faction = pick(['red', 'blue', 'green']);
    const spot = pick([{ gx: 18, gy: 16 }, { gx: 32, gy: 18 }, { gx: 32, gy: 29 }, { gx: 19, gy: 30 }]);
    const leader = createCitizen('troll_leader', { faction, gx: spot.gx, gy: spot.gy });
    leader.squadId = leader.id; leader.leaderId = leader.id;
    state.citizens.push(leader);
    const cnt = 2 + Math.min(2, Math.floor(state.wave / 2));
    for (let i = 0; i < cnt; i++) {
      state.citizens.push(createCitizen('troll_minion', {
        faction, squadId: leader.id, leaderId: leader.id,
        gx: leader.gx + rand(-1.0, 1.0), gy: leader.gy + rand(-1.0, 1.0)
      }));
    }
    pushFeed(`🚩 ${FACTIONS[faction].name}小隊出沒台北街頭！`, 'bad');
  }

  function triggerDyingEvent() {
    const cands = state.citizens.filter(c => !c.deceased_confirmed && !c.isTroll && !c.removing && c.eval.tier !== 2 && (!state.pinched || state.pinched.citizen.id !== c.id));
    if (!cands.length) return;
    const t = pick(cands);
    t.S_self = rand(0.68, 0.95); t.F_obit = rand(0.58, 0.9); t.S_surge = rand(0.5, 0.85); t.M_mem = rand(0.3, 0.7);
    t.eval = evaluateCitizenV33(t); t.dyingTimer = t.maxDyingTimer;
    sfx.angelAlert();
    showBanner(`🕊️ 臨終偵測！【${t.name}】等待天使接引（小地圖藍點閃爍）`, 'angel');
    pushFeed(`🕊️ ${t.name} 進入過世凍結，倒數 ${t.maxDyingTimer}s！`, 'angel');
  }

  function applyBless(c) {
    if (state.blessCooldown > 0) { addFloat(c.gx, c.gy, '祝福冷卻中', '#475569'); return; }
    state.blessCooldown = 2.0;
    c.luck = Math.min(5, (c.luck || 2) + 1);
    c.misfortune = Math.max(0, (c.misfortune || 0) - 1);
    c.O = clamp01(c.O - 0.30); c.Pe = clamp01(c.Pe - 0.30); c.E = clamp01(c.E - 0.22); c.obsession = clamp01(c.obsession - 0.18);
    c.eval = evaluateCitizenV33(c);
    state.score += 65; state.harmony = Math.min(100, state.harmony + 2.5); state.stats.blessed++;
    sfx.bless();
    const luck = pick(['💵 撿到 1000 元！', '🧋 買珍奶免費加料！', '🐱 橘貓跑來蹭腳！', '✨ 心情放晴！']);
    recordDeed(c, `✨ 受到上帝祝福（幸運+1）：${luck}`);
    addFloat(c.gx, c.gy, `✨ 幸運+1：${luck}`, '#15803d');
    state.effects.push({ type: 'ring', gx: c.gx, gy: c.gy, r: 8, maxR: 54, color: '#22c55e', life: 0.65, maxLife: 0.65 });
    const peers = state.citizens.filter(o => !o.deceased_confirmed && !o.isTroll && !o.removing && o.id !== c.id && gdist(c, o) < 9).slice(0, 2);
    for (const p of peers) spawnPacket(c, p, 'good');
    threadsPhone.closeDetail();
  }

  function applyCurse(c) {
    c.eval = evaluateCitizenV33(c);
    // Deduct luck & accumulate misfortune (1 -> 2 -> 3 EXPLOSION!)
    c.luck = Math.max(0, (c.luck || 2) - 1);
    c.misfortune = Math.min(3, (c.misfortune || 0) + 1);
    const lv = Phrases.MISFORTUNE_LEVELS[Math.min(2, c.misfortune - 1)];
    c.cursedTimer = 6.5;
    c.curseType = lv.text;
    recordDeed(c, `${lv.icon} ${lv.text}`);
    sfx.curse();

    if (c.eval.tier === 9) {
      // Unfairly punishing an innocent good citizen!
      state.score = Math.max(0, state.score - 50);
      state.stats.mistakes++;
      addFloat(c.gx, c.gy, `⚠️ 誤懲好人！幸運-1 厄運+1 (-50分)`, '#be123c');
      pushFeed(`⚠️ 上帝扣了好人 ${c.name} 的幸運，街坊一陣錯愕！`, 'bad');
    } else {
      c.A = Math.max(0.15, c.A - 0.32); c.S = Math.max(0.1, c.S - 0.35);
      const pts = c.eval.tier === 6 ? 160 : 95;
      state.score += pts; state.harmony = Math.min(100, state.harmony + 3); state.stats.cursesGiven++;
      addFloat(c.gx, c.gy, `${lv.icon} 厄運 ${c.misfortune}/3！+${pts}`, '#b45309');
      pushFeed(`🌧️ ${c.name} 被扣幸運並累加厄運（${c.misfortune}/3）：${lv.text}`, 'good');
    }

    // Reached Level 3 Misfortune -> EXPLODED! Trigger Satan Emergency Meeting!
    if (c.misfortune >= 3 && !c.exploded) {
      c.exploded = true;
      state.effects.push({ type: 'ring', gx: c.gx, gy: c.gy, r: 10, maxR: 72, color: '#e11d48', life: 0.9, maxLife: 0.9 });
      showBanner(`💥 ${c.name} 厄運爆表當場炸裂！西裝撒旦前來召開緊急會議！`, 'purple');
      pushFeed(`💥 ${c.name} 厄運滿 3 層炸裂，正式觸發撒旦緊急會議！`, 'devil');
      setTimeout(() => {
        if (state && state.running && !c.removing && state.citizens.includes(c)) {
          openJudgeModal(c);
        }
      }, 650);
    }
    threadsPhone.closeDetail();
  }

  function applyDome(c) {
    c.eval = evaluateCitizenV33(c);
    c.domed = true;
    state.effects.push({ type: 'ring', gx: c.gx, gy: c.gy, r: 8, maxR: 62, color: '#0ea5e9', life: 0.75, maxLife: 0.75 });
    sfx.dome();
    if (c.eval.tier === 5) {
      c.domeTimer = 40;
      state.score += 200; state.harmony = Math.min(100, state.harmony + 5); state.stats.bridgesProtected++;
      addFloat(c.gx, c.gy, '🔇 活橋斷網保護成功！+200', '#0369a1');
      pushFeed(`🔇 為關鍵活橋 ${c.name} 罩上隔音斷網罩（+200分）`, 'angel');
    } else {
      c.domeTimer = 18;
      state.score += 35; state.harmony = Math.min(100, state.harmony + 1.5);
      addFloat(c.gx, c.gy, '🔇 強制靜音冷靜罩！+35', '#0284c7');
      pushFeed(`🔇 為 ${c.name} 罩上臨時斷網冷靜罩（暫停發脆 18 秒）`, 'angel');
    }
    threadsPhone.closeDetail();
  }

  function triggerApocalypse() {
    if (!state || state.apocalypseTriggered) return;
    state.apocalypseTriggered = true;
    state.monsters = Apocalypse.spawnApocalypseArmy(() => nextId++);
    sfx.playGameChiptune(true);
    sfx.abyss();
    setTimeout(() => sfx.satanRing(), 220);
    showBanner('🌋 末日降臨！撒旦召喚巨龍與異界怪物毀滅城市！快用 [5] 神雷轟退牠們！');
    pushFeed('🌋 危機爆發！撒旦從天空空降 4 隻元素巨龍與 10 隻巨型怪物偶！', 'bad');
  }

  function applySmite(gx, gy) {
    if (state.smiteCharges === undefined) state.smiteCharges = 2;
    if (state.smiteCooldown > 0) {
      addFloat(gx, gy, `⚡ 神雷冷卻中 (${Math.ceil(state.smiteCooldown)}s)`, '#475569');
      return;
    }
    state.smiteCharges--;
    if (state.smiteCharges <= 0) {
      state.smiteCooldown = 12.0; // 2 strikes -> 12s cooldown!
    }
    sfx.smite();
    state.effects.push({ type: 'lightning', gx, gy, life: 0.45, maxLife: 0.45 });
    let cleared = 0;
    for (let i = state.mists.length - 1; i >= 0; i--) {
      if (gdist({ gx, gy }, state.mists[i]) < state.mists[i].gr + 2.2) { state.mists.splice(i, 1); cleared++; }
    }
    // Strike Apocalypse Monsters & Sky-Dropping Dragons!
    let hitMonsters = 0;
    for (let i = state.monsters.length - 1; i >= 0; i--) {
      const m = state.monsters[i];
      const hitRange = m.isDragon ? 4.2 : 2.6;
      if (gdist({ gx, gy }, m) < hitRange) {
        m.hp -= 1;
        hitMonsters++;
        if (m.hp <= 0) {
          const pts = m.isDragon ? 600 : 180;
          const heal = m.isDragon ? 12 : 4;
          state.score += pts; state.harmony = Math.min(100, state.harmony + heal);
          addFloat(m.gx, m.gy, `⚡ 淨化 ${m.label}！+${pts}`, '#b45309');
          pushFeed(`⚡ 上帝神雷驅逐了 ${m.label}（+${pts}分，和諧度 +${heal}%）！`, 'good');
          state.effects.push({ type: 'ring', gx: m.gx, gy: m.gy, r: 12, maxR: m.isDragon ? 90 : 54, color: '#facc15', life: 0.7, maxLife: 0.7 });
          state.monsters.splice(i, 1);
        } else {
          addFloat(m.gx, m.gy, `⚡ 命中 ${m.label} (剩餘 ${m.hp})`, '#d97706');
        }
      }
    }
    if (cleared > 0) {
      const pts = cleared * 70; state.score += pts; state.harmony = Math.min(100, state.harmony + cleared * 3);
      addFloat(gx, gy, `⚡ 淨化 ${cleared} 團炎上黑霧！+${pts}`, '#b45309');
    } else if (hitMonsters === 0) {
      addFloat(gx, gy, '⚡ 警示神雷！', '#b45309');
    }
  }

  function dispatchAngel(c) {
    if (state.pinched && state.pinched.citizen.id === c.id) releasePinched(false);
    c.removing = true; state.stats.angelSaved++; state.score += 250; state.harmony = Math.min(100, state.harmony + 6);
    sfx.angelSave(); addFloat(c.gx, c.gy, '😇 天使接引成功！+250', '#0369a1');
    pushFeed(`😇 天使接引 ${c.name} 升天（+250分）！`, 'angel');
    state.effects.push({ type: 'angel_lift', gx: c.gx, gy: c.gy, life: 1.5, maxLife: 1.5 });
    state.timers.respawn.push({ timer: 4, arch: 'normal' });
  }

  function summonBlackHole(targets) {
    sfx.abyss();
    for (const t of targets) {
      if (state.pinched && state.pinched.citizen.id === t.id) releasePinched(false);
      // Spawn Swirling Vortex Black Hole that pulls the sinner in AND tugs nearby bystanders!
      const bhId = nextId++;
      t.suckedInto = { id: bhId, gx: t.gx, gy: t.gy, progress: 0 };
      state.effects.push({
        type: 'blackhole', id: bhId, gx: t.gx, gy: t.gy,
        life: 2.5, maxLife: 2.5, color: '#a855f7', pullRadius: 5.2
      });
      state.timers.respawn.push({ timer: rand(4.5, 7.5), arch: 'normal' });
    }
  }

  function spawnPacket(sender, target, kind, faction = null) {
    const msg = Phrases.generateUtterance(sender, 'text');
    recordMessage(sender, msg);
    // Report notable good/evil deeds to clickable HUD feed so player can track them!
    if (cinema.mode === 'playing' && Math.random() < 0.34) {
      if (kind === 'good') {
        pushFeed(`✨ ${sender.name} 在街頭散播溫暖善意！`, 'good', sender.id);
      } else if (kind === 'troll') {
        pushFeed(`🚩 ${sender.name} 正在街頭瘋狂洗版帶風向！`, 'bad', sender.id);
      } else {
        pushFeed(`💢 ${sender.name} 對路人狂發惡意負能量訊息！`, 'bad', sender.id);
      }
    }
    const d = Math.max(0.5, gdist(sender, target));
    const dur = kind === 'good' ? Math.min(2.6, d * 0.24) : Math.min(1.5, d * 0.13);
    state.packets.push({
      sx: sender.gx, sy: sender.gy, tx: target.gx, ty: target.gy,
      gx: sender.gx, gy: sender.gy, gz: 1.2,
      t: 0, dur, kind, faction, senderId: sender.id, targetId: target.id
    });
  }

  // Dual-Direction Satan Meeting
  function triggerSatanIncomingCall() {
    if (state.incomingCall || state.satanMeeting || state.judgeTarget) return;
    const living = state.citizens.filter(c => !c.deceased_confirmed && !c.removing && c.eval.tier !== 2);
    const bads = living.filter(c => c.isTroll || c.eval.tier === 3 || c.eval.tier === 4 || c.eval.tier === 7);
    const traps = living.filter(c => !c.isTroll && (c.eval.tier === 5 || c.eval.tier === 9));

    let proposal;
    const roll = Math.random();
    if (bads.length >= 2 && roll < 0.58) {
      const sneakTrap = traps.length > 0 && Math.random() < 0.55;
      const list = bads.slice(0, 2);
      if (sneakTrap) list.push(pick(traps)); else if (bads[2]) list.push(bads[2]);
      proposal = { type: 'batch_purge', title: '😈 撒旦主動提案：〈台北毒瘤快篩清倉〉', desc: '撒旦整理了一份一鍵移交名單，請求上帝蓋章……（務必核對算式！）', targets: list, hasTrap: sneakTrap };
    } else if (state.mists.length >= 1 || roll < 0.82) {
      proposal = { type: 'bargain', title: '😈 撒旦主動提案：〈炎上黑霧外包協議〉', desc: '撒旦願意一秒吸乾全台北黑霧＋回補 +12% 和諧度，代價 100 分！', cost: 100 };
    } else {
      const hot = bads[0] || living[0];
      proposal = { type: 'tipoff', title: '😈 撒旦緊急舉報：〈高危目標現蹤〉', desc: `撒旦回報【${hot.name}】正在散播負能量，問您要不要立刻飛過去處理！`, target: hot };
    }
    state.incomingCall = { timer: 11, proposal };
    sfx.satanRing();
    threadsPhone.setSatanAlert('☎️ 撒旦熱線來電中…（隱藏貼文已解鎖）');
    document.getElementById('call-desc').textContent = proposal.desc;
    document.getElementById('satan-call').classList.add('open');
    pushFeed('📞 撒旦主動來電請求開會！', 'devil');
  }

  function openSatanMeeting(mode = 'summoned', proposal = null) {
    state.incomingCall = null; document.getElementById('satan-call').classList.remove('open');
    state.satanMeeting = { mode, proposal }; sfx.satanRing();
    const living = state.citizens.filter(c => !c.deceased_confirmed && !c.removing);
    const bads = living.filter(c => isReadyForSatan(c) || c.eval.tier === 7);
    const bridges = living.filter(c => c.eval.tier === 5 && !c.domed);
    const trolls = living.filter(c => c.isTroll);

    document.getElementById('sm-portrait-slot').innerHTML = SatanArt.getSatanSVG(mode === 'summoned' ? 'deal' : 'smug');
    document.getElementById('sm-city-stats').innerHTML =
      `📊 <b>台北麥塊城現場簡報</b><br>• 已爆炸／可收割目標：<b>${bads.length}</b> 人<br>• 街頭三方網軍：<b>${trolls.length}</b> 人<br>• 需保護聯絡活橋：<b>${bridges.length}</b> 人<br>• 炎上黑霧：<b>${state.mists.length}</b> 處`;

    const titleEl = document.getElementById('sm-title'), quoteEl = document.getElementById('sm-quote');
    const subEl = document.getElementById('sm-subtitle'), contentEl = document.getElementById('sm-content');
    const actionsEl = document.getElementById('sm-actions');
    actionsEl.innerHTML = '';

    if (mode === 'summoned') {
      titleEl.textContent = '🍷 《神魔圓桌會議》— 上帝主動招喚撒旦';
      quoteEl.textContent = '「上帝親自召見真是我的榮幸。台北街頭今天又有幾個蠢蛋快爆炸了，需要我代勞收走嗎？」';
      subEl.textContent = '目前城內最該處理的搗蛋鬼名單：';
      const topList = bads.slice(0, 4);
      contentEl.innerHTML = topList.length
        ? `<div class="proposal-list">` + topList.map(c => `<div class="prop-item"><div><b>${c.name}</b></div><div style="font-size:11.5px;color:#e2e8f0;">${Phrases.getPlainSummary(c)}</div></div>`).join('') + `</div>`
        : `<div class="box">目前台北街頭相當和平，還沒有徹底爆炸的蠢蛋喔！你可以先去扣他們幸運、累加厄運。</div>`;
      actionsEl.innerHTML = `
        <button class="act-btn del" id="sm-batch-clean"><b>🔥 批次移交已爆炸／網軍 (${Math.min(4, bads.length)}人)</b><small>由撒旦開黑洞一口氣拖走</small></button>
        <button class="act-btn purp" id="sm-recall-troll"><b>🚩 要求撒旦撤回網軍 (-80分)</b><small>立刻解散 1 隊三方網軍</small></button>
        <button class="act-btn bless" id="sm-jump-bridge"><b>🔇 定位待保護活橋 (${bridges.length})</b><small>鏡頭飛往活橋位置</small></button>
        <button class="act-btn curse" id="sm-apoc"><b>🌋 挑釁撒旦：召喚異界巨龍！</b><small>立即體驗末日怪物毀滅城市（可用神雷反擊）</small></button>
      `;
      document.getElementById('sm-batch-clean').onclick = () => {
        if (!topList.length) { showBanner('目前還沒有爆炸的對象！先去累加他們厄運吧！', 'gold'); closeSatanMeeting(); return; }
        summonBlackHole(topList); const pts = topList.length * 140;
        state.score += pts; state.harmony = Math.min(100, state.harmony + topList.length * 3.5); state.stats.hellDelivered += topList.length;
        pushFeed(`🐙 會議決議：撒旦收走了 ${topList.length} 名爆炸蠢蛋／網軍（+${pts}分）`, 'devil'); closeSatanMeeting();
      };
      document.getElementById('sm-recall-troll').onclick = () => {
        if (state.score < 80 || !trolls.length) { sfx.error(); showBanner('積分不足 80 或無網軍！'); return; }
        const squad = state.citizens.filter(c => c.squadId === trolls[0].squadId && !c.removing);
        state.score -= 80; summonBlackHole(squad); pushFeed(`🍷 撒旦撤回了 ${squad.length} 名網軍！`, 'devil'); closeSatanMeeting();
      };
      document.getElementById('sm-jump-bridge').onclick = () => {
        if (bridges.length) { cam.gx = bridges[0].gx; cam.gy = bridges[0].gy; clampCam(); showBanner(`🔗 已定位活橋【${bridges[0].name}】！`, 'angel'); }
        else showBanner('目前沒有未保護的活橋！', 'gold');
        closeSatanMeeting();
      };
      document.getElementById('sm-apoc').onclick = () => {
        closeSatanMeeting();
        state.apocalypseTriggered = false;
        triggerApocalypse();
      };
    } else if (proposal.type === 'batch_purge') {
      titleEl.textContent = proposal.title;
      quoteEl.textContent = '「上帝您太忙了！我幫您把這幾位街頭搗蛋鬼打包好了，您可以先查他們發過什麼文，再決定要不要蓋章送進地獄！」';
      subEl.textContent = '⚠️ 請點「🔍 查發文」檢視他們到底發了什麼文（小心撒旦偷塞好人或活橋！）：';
      contentEl.innerHTML = `<div class="proposal-list">` + proposal.targets.map((c, idx) => {
        c.eval = evaluateCitizenV33(c);
        return `<div class="prop-item" style="flex-direction:column;align-items:stretch;gap:5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b>${c.name}</b>
            <button class="th-mini-btn accent sm-check-post" data-cidx="${idx}">🔍 查他發的文</button>
          </div>
          <div id="sm-post-box-${idx}" style="display:none;font-size:11.5px;background:rgba(0,0,0,0.32);padding:7px 9px;border-radius:8px;color:#f8fafc;line-height:1.5;"></div>
        </div>`;
      }).join('') + `</div>`;
      contentEl.querySelectorAll('.sm-check-post').forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.cidx);
          const c = proposal.targets[idx];
          const box = document.getElementById(`sm-post-box-${idx}`);
          const authored = threadsPhone.getPostsByAuthor(c.id);
          const postText = authored.length ? authored[0].body : (c.recentMessages[0] || Phrases.generateUtterance(c, 'text'));
          const summary = Phrases.getPlainSummary(c);
          box.innerHTML = `<div>📱 <b>Threads 發文紀錄：</b>「${postText}」</div><div style="color:#fde68a;margin-top:3px;">🕵️ 街頭目擊：${summary}</div>`;
          box.style.display = 'block';
          btn.textContent = '✅ 已查閱';
        };
      });
      actionsEl.innerHTML = `
        <button class="act-btn del" id="sm-sign"><b>🔥 蓋章批准全數移交</b><small>全都是壞蛋可獲大獎；中計將重罰！</small></button>
        <button class="act-btn dome" id="sm-bust"><b>🕵️ 抓包撒旦偷塞好人/活橋！</b><small>揭穿作弊反拿 +300 分！</small></button>
        <button class="act-btn bless" id="sm-refuse"><b>✋ 婉拒提案</b><small>安全散會</small></button>
      `;
      document.getElementById('sm-sign').onclick = () => {
        const valid = proposal.targets.filter(c => state.citizens.includes(c) && !c.removing);
        summonBlackHole(valid);
        if (proposal.hasTrap) {
          state.score = Math.max(0, state.score - 280); state.harmony = Math.max(0, state.harmony - 10); state.stats.mistakes++; sfx.error();
          showBanner('😈 中計了！撒旦偷塞了無辜好人或關鍵活橋！-280 分');
        } else {
          const pts = valid.length * 180; state.score += pts; state.harmony = Math.min(100, state.harmony + 8); state.stats.hellDelivered += valid.length;
          showBanner(`🔥 完美清倉！${valid.length} 名搗蛋鬼移交地獄（+${pts}分）`, 'purple');
        }
        closeSatanMeeting();
      };
      document.getElementById('sm-bust').onclick = () => {
        if (proposal.hasTrap) {
          document.getElementById('sm-portrait-slot').innerHTML = SatanArt.getSatanSVG('busted');
          state.score += 300; state.harmony = Math.min(100, state.harmony + 8); state.stats.satanBusted++; sfx.bust();
          showBanner('🕵️ 抓包成功！撒旦當場冒冷汗賠罪 +300 分！', 'gold');
          pushFeed('🕵️ 上帝看穿撒旦偷塞名單，撒旦冒冷汗賠罪 +300 分！', 'good');
          setTimeout(closeSatanMeeting, 650);
        } else { state.score = Math.max(0, state.score - 60); sfx.error(); showBanner('😅 冤枉撒旦了！這批全都是欠收的搗蛋鬼（-60 分）'); closeSatanMeeting(); }
      };
      document.getElementById('sm-refuse').onclick = closeSatanMeeting;
    } else if (proposal.type === 'bargain') {
      titleEl.textContent = proposal.title;
      quoteEl.textContent = '「給我 100 神聖積分，我彈個指就幫你吸乾全台北的炎上黑霧，再送 +12% 和諧度！」';
      subEl.textContent = '魔鬼交易條款：';
      contentEl.innerHTML = `<div class="box">• 支付：<b>100 神聖積分</b><br>• 獲得：<b>清空全城黑霧 (${state.mists.length} 處) ＋ 和諧度 +12%</b></div>`;
      actionsEl.innerHTML = `
        <button class="act-btn purp" id="sm-deal"><b>🤝 同意交易 (-100分)</b><small>立即淨化全城黑霧</small></button>
        <button class="act-btn bless" id="sm-no"><b>✨ 嚴詞拒絕 (+40 威望)</b><small>自己劈散黑霧！</small></button>
      `;
      document.getElementById('sm-deal').onclick = () => {
        if (state.score < 100) { sfx.error(); showBanner('積分不足 100！'); return; }
        state.score -= 100; state.mists = []; state.harmony = Math.min(100, state.harmony + 12); sfx.smite();
        showBanner('🍷 魔鬼交易達成！全城黑霧已清空！', 'purple'); closeSatanMeeting();
      };
      document.getElementById('sm-no').onclick = () => { state.score += 40; sfx.bless(); closeSatanMeeting(); };
    } else {
      const t = proposal.target;
      titleEl.textContent = proposal.title;
      quoteEl.textContent = `「報告上帝！我在台北街頭發現【${t.name}】正在大鬧，要不要直接飛過去揪起來看他幹了什麼好事？」`;
      subEl.textContent = `舉報對象：${t.name}`;
      contentEl.innerHTML = `<div class="box">🕵️ 街頭目擊：<b>${Phrases.getPlainSummary(t)}</b></div>`;
      actionsEl.innerHTML = `
        <button class="act-btn dome" id="sm-fly"><b>🎯 飛往現場並揪起來！</b><small>鏡頭直接鎖定目標</small></button>
        <button class="act-btn bless" id="sm-ok"><b>✋ 知道了</b><small>散會</small></button>
      `;
      document.getElementById('sm-fly').onclick = () => {
        closeSatanMeeting();
        if (state.citizens.includes(t) && !t.removing) { cam.gx = t.gx; cam.gy = t.gy; clampCam(); pinchCitizen(t); }
      };
      document.getElementById('sm-ok').onclick = closeSatanMeeting;
    }
    document.getElementById('modal-satan').classList.add('open');
  }
  function closeSatanMeeting() {
    state.satanMeeting = null;
    threadsPhone.setSatanAlert('');
    const el = document.getElementById('modal-satan');
    if (el) el.classList.remove('open');
  }

  function openJudgeModal(c) {
    c.eval = evaluateCitizenV33(c); state.judgeTarget = c;
    const ready = isReadyForSatan(c);

    document.getElementById('j-title').textContent = ready
      ? '🔥 《撒旦緊急會議》— 這傢伙真的爆炸了！'
      : '📖 《上帝事件簿》— 這傢伙在街頭幹了什麼？';

    document.getElementById('j-avatar-slot').innerHTML = ready
      ? SatanArt.getSatanSVG('deal')
      : `<div style="width:130px;height:130px;margin:0 auto;border-radius:50%;background:radial-gradient(circle,#fef3c7,#f59e0b);border:3px solid #fde68a;display:flex;align-items:center;justify-content:center;font-size:56px;box-shadow:0 8px 20px rgba(245,158,11,0.35);">👁️</div>`;

    document.getElementById('j-advisor-name').textContent = ready ? '地獄執行長・撒旦（親自出席）' : '上帝觀察視角（尚未爆炸）';
    document.getElementById('j-quote').textContent = ready
      ? `「喔呵呵～【${c.name}】終於徹底爆炸了！既然已經觸及底線，請上帝蓋個章，我立刻開地獄黑洞把這傢伙帶走！」`
      : `「這傢伙目前還沒徹底爆炸喔！看看他在街頭幹了什麼蠢事，決定要賜予好運，還是先扣他幸運、累加厄運吧！」`;

    document.getElementById('j-status-box').innerHTML = ready
      ? `<b style="color:#fda4af;">💥 已達撒旦會議門檻！</b><br>你可以直接蓋章移交地獄黑洞，或是網開一面。`
      : `<b style="color:#fde68a;">📋 觀察與獎懲階段</b><br>若他是蠢蛋，請按「扣幸運・累加厄運」，滿 3 層就會當場爆炸觸發撒旦會議！`;

    document.getElementById('j-name').textContent = c.name;
    document.getElementById('j-role').textContent = c.isTroll ? `【${FACTIONS[c.faction].name}】` : '【台北方塊市民】';

    const eb = document.getElementById('j-explode-badge');
    eb.textContent = ready ? '💥 已爆炸・撒旦待命' : (c.eval.tier === 5 ? '🔗 關鍵聯絡活橋' : '👀 觀察獎懲中');
    eb.style.background = ready ? '#e11d48' : (c.eval.tier === 5 ? '#0284c7' : '#d97706');

    const lk = Math.max(0, Math.min(5, c.luck || 0));
    const dm = Math.max(0, Math.min(3, c.misfortune || 0));
    document.getElementById('j-luck-val').textContent = '★'.repeat(lk) + '☆'.repeat(5 - lk) + ` (${lk}/5)`;
    document.getElementById('j-luck-bar').style.width = `${(lk / 5) * 100}%`;
    document.getElementById('j-doom-val').textContent = `${dm} / 3 層` + (dm >= 3 ? ' 💥爆炸!' : '');
    document.getElementById('j-doom-bar').style.width = `${(dm / 3) * 100}%`;

    // 4 Plain-Language Reference Meters powered by v3.3 engine (Easy to understand, ZERO formulas!)
    const ev = c.eval;
    const netScore = Math.round(ev.Net);
    const netLabel = netScore >= 10 ? '討喜' : (netScore >= 0 ? '普通' : (netScore >= -25 ? '微煩' : '超雷'));
    const netCol = netScore >= 0 ? '#4ade80' : (netScore >= -25 ? '#fbbf24' : '#fb7185');
    const crazyPct = Math.round(ev.F * 100);
    const titlePct = Math.round(ev.U * 100);
    const bridgePct = Math.round(ev.B_final * 100);

    document.getElementById('j-ref-grid').innerHTML = `
      <div class="m-card" style="padding:6px 8px;">
        <div class="k">❤️ 綜合評分</div>
        <div class="v" style="font-size:15px;color:${netCol}">${netScore > 0 ? '+' : ''}${netScore}</div>
        <div class="s">${netLabel}</div>
      </div>
      <div class="m-card" style="padding:6px 8px;">
        <div class="k">🔥 嘴砲瘋狂</div>
        <div class="v" style="font-size:15px;color:${crazyPct >= 75 ? '#fb7185' : '#f8fafc'}">${crazyPct}%</div>
        <div class="s">${crazyPct >= 80 ? '徹底失控' : (crazyPct >= 50 ? '愛引戰' : '還算冷靜')}</div>
      </div>
      <div class="m-card" style="padding:6px 8px;">
        <div class="k">📰 亂轉標題</div>
        <div class="v" style="font-size:15px;color:${titlePct >= 50 ? '#fbbf24' : '#f8fafc'}">${titlePct}%</div>
        <div class="s">${titlePct >= 50 ? '標準標題黨' : '正常轉發'}</div>
      </div>
      <div class="m-card" style="padding:6px 8px;">
        <div class="k">🔗 人脈重要</div>
        <div class="v" style="font-size:15px;color:${bridgePct >= 70 ? '#38bdf8' : '#f8fafc'}">${bridgePct}%</div>
        <div class="s">${bridgePct >= 70 ? '活橋！禁刪' : (ev.ghost_capped ? '幽靈假橋' : '一般路人')}</div>
      </div>
    `;

    const deedsList = (c.deeds && c.deeds.length) ? c.deeds : Phrases.generateInitialDeeds(c);
    document.getElementById('j-deeds').innerHTML = deedsList.map(d =>
      `<div class="prop-item" style="justify-content:flex-start;">${d}</div>`
    ).join('');

    const talks = (c.recentMessages && c.recentMessages.length) ? c.recentMessages.slice(0, 2).map(m => `「${m}」`).join('<br>') : '（安靜散步中）';
    document.getElementById('j-recent-talk').innerHTML = `<b>💬 剛剛在街頭喊／發的訊息：</b><br>${talks}`;

    document.getElementById('modal-judge').classList.add('open');
  }
  function closeJudgeModal() {
    state.judgeTarget = null;
    const el = document.getElementById('modal-judge');
    if (el) el.classList.remove('open');
  }

  function executeSingleJudgment(act, targetOverride = null) {
    const c = targetOverride || state.judgeTarget; if (!c) return;
    const ev = evaluateCitizenV33(c);
    closeJudgeModal();
    if (act === 'del') {
      // Only allow Satan Hell delivery if REALLY exploded / Red line / Fanatic / Troll!
      if (!isReadyForSatan(c) && ev.tier !== 5) {
        sfx.error();
        showBanner(`⏳ ${c.name} 還沒爆炸！先扣幸運累加厄運到 3 層，才會開撒旦會議！`, 'gold');
        addFloat(c.gx, c.gy, '還沒爆炸！先加厄運！', '#d97706');
        return;
      }
      if (ev.tier === 5 && !c.exploded) {
        summonBlackHole([c]); state.score = Math.max(0, state.score - 300); state.harmony = Math.max(0, state.harmony - 12);
        state.stats.mistakes++; sfx.error(); showBanner(`⚠️ 誤刪關鍵活橋 ${c.name}！整條街鄰居斷聯！-300 分`);
      } else if (ev.tier === 9 && !c.exploded) {
        summonBlackHole([c]); state.score = Math.max(0, state.score - 150); state.harmony = Math.max(0, state.harmony - 6);
        state.stats.mistakes++; sfx.error(); showBanner(`⚠️ 誤刪無辜好市民 ${c.name}！-150 分`);
      } else {
        let victims = [c];
        if (c.isTroll && c.archetype === 'troll_leader') victims = state.citizens.filter(o => !o.removing && o.squadId === c.squadId);
        summonBlackHole(victims);
        const pts = c.isTroll ? 160 * victims.length : 240;
        state.score += pts; state.harmony = Math.min(100, state.harmony + 5 * victims.length); state.stats.hellDelivered += victims.length;
        addFloat(c.gx, c.gy, `🔥 撒旦收割地獄黑洞！+${pts}`, '#7c3aed');
        pushFeed(`🐙 撒旦會議核准！地獄黑洞拖走了 ${victims.length > 1 ? c.name + ' 整隊' : c.name}（+${pts}分）`, 'devil');
      }
      threadsPhone.closeDetail();
      releasePinched(true);
    } else if (act === 'dome') { applyDome(c); releasePinched(true); }
    else if (act === 'curse') { applyCurse(c); releasePinched(true); }
    else if (act === 'bless') { applyBless(c); releasePinched(true); }
  }

  // =========================================================================
  // MAIN UPDATE LOOP
  // =========================================================================
  function update(dt) {
    if (ending.active) { ending.update(dt); return; }
    if (!state || !state.running || state.paused) return;

    const isPreview = cinema.mode !== 'playing';
    if (isPreview) {
      cinema.update(dt, cam, state);
    } else {
      // Camera Pan relative to current yaw rotation!
      const panSpd = (18 / cam.zoom) * dt;
      let moveRight = 0, moveDown = 0;
      if (keys['d'] || keys['arrowright']) moveRight += 1;
      if (keys['a'] || keys['arrowleft'])  moveRight -= 1;
      if (keys['s'] || keys['arrowdown'])  moveDown += 1;
      if (keys['w'] || keys['arrowup'])    moveDown -= 1;
      if (moveRight || moveDown) {
        const c = Math.cos(-cam.yaw), s = Math.sin(-cam.yaw);
        cam.gx += (moveRight * c - moveDown * s) * panSpd;
        cam.gy += (moveRight * s + moveDown * c) * panSpd;
        clampCam();
      }
      // Smooth fly-to camera when God taps a Threads post to inspect the author!
      if (focusTarget) {
        cam.gx += (focusTarget.gx - cam.gx) * Math.min(1, dt * 6);
        cam.gy += (focusTarget.gy - cam.gy) * Math.min(1, dt * 6);
        cam.targetZoom = focusTarget.zoom;
        focusTarget.timer -= dt;
        if (focusTarget.timer <= 0 || pointerDown) focusTarget = null;
      }

      // Smooth Yaw & Zoom interpolation
      cam.yaw += (cam.targetYaw - cam.yaw) * Math.min(1, dt * 9);
      cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 10);
      const deg = Math.round((((cam.yaw * 180) / Math.PI) % 360 + 360) % 360);
      const zl = document.getElementById('zoom-lbl');
      if (zl) zl.textContent = `🧭${deg}° · ${Math.round(cam.zoom * 100)}%`;
    }

    const inModal = !!(state.judgeTarget || state.satanMeeting);
    const simDt = inModal ? dt * 0.03 : dt;
    if (!isPreview) {
      state.elapsed += simDt;
      state.wave = 1 + Math.floor(state.elapsed / 40);
      threadsPhone.update(simDt, state.citizens, !inModal);
      cityEvents.update(simDt, state.citizens, !inModal);
    }
    if (state.blessCooldown > 0) state.blessCooldown = Math.max(0, state.blessCooldown - simDt);
    if (state.aoeCooldown > 0) state.aoeCooldown = Math.max(0, state.aoeCooldown - simDt);
    if (state.smiteCooldown > 0) {
      state.smiteCooldown = Math.max(0, state.smiteCooldown - simDt);
      if (state.smiteCooldown <= 0) state.smiteCharges = 2;
    }

    // Update Pinched Pikmin NPC animation, repeating phrases & digital Di-Di chirps!
    if (state.pinched) {
      const p = state.pinched;
      if (!state.citizens.includes(p.citizen) || p.citizen.removing) {
        releasePinched(false);
      } else {
        p.time += dt;
        p.didiTimer = (p.didiTimer === undefined ? 0.65 : p.didiTimer) - dt;
        if (p.didiTimer <= 0) {
          p.didiTimer = 0.72;
          const isAngry = p.citizen.isTroll || (p.citizen.eval && (p.citizen.eval.tier === 3 || p.citizen.eval.tier === 4 || p.citizen.eval.tier === 7));
          sfx.didi(isAngry);
        }
        p.repeatTimer -= dt;
        if (p.repeatTimer <= 0) {
          p.repeatTimer = 2.0;
          const msgs = p.citizen.recentMessages;
          if (msgs.length) {
            p.currentLine = msgs[p.phraseIdx % msgs.length];
            p.phraseIdx++;
          } else {
            p.currentLine = Phrases.generateUtterance(p.citizen, 'text');
          }
          updatePinchPanelUI();
        }
        drawPinchedPortrait();
      }
    }

    for (const inter of world.intersections) inter.phase = (inter.phase + simDt) % inter.cycle;
    for (const mrt of state.mrtTrains) {
      mrt.gx += mrt.dir * mrt.speed * simDt;
      if (mrt.gx > V.GRID_W + 4) mrt.gx = -4;
      if (mrt.gx < -4) mrt.gx = V.GRID_W + 4;
    }

    for (const v of state.vehicles) {
      let stop = false;
      const fx = v.dir === 'E' ? 1 : (v.dir === 'W' ? -1 : 0);
      const fy = v.dir === 'S' ? 1 : (v.dir === 'N' ? -1 : 0);
      for (const inter of world.intersections) {
        const dx = inter.gx - v.gx, dy = inter.gy - v.gy;
        const ahead = dx * fx + dy * fy, side = Math.abs(dx * fy - dy * fx);
        if (side < 1.2 && ahead > 1.2 && ahead < 2.3 && !isTrafficGreen(inter, v.dir)) { stop = true; break; }
      }
      if (!stop) {
        for (const o of state.vehicles) {
          if (o.id === v.id || o.dir !== v.dir) continue;
          const dx = o.gx - v.gx, dy = o.gy - v.gy;
          const ahead = dx * fx + dy * fy, side = Math.abs(dx * fy - dy * fx);
          if (side < 0.6 && ahead > 0 && ahead < 2.2) { stop = true; break; }
        }
      }
      v.curSpeed += ((stop ? 0 : v.speed) - v.curSpeed) * Math.min(1, simDt * 7);
      v.gx += fx * v.curSpeed * simDt; v.gy += fy * v.curSpeed * simDt;
      if (v.gx > V.GRID_W) v.gx = V.RIVER_MAX_X + 0.5;
      if (v.gx < V.RIVER_MAX_X) v.gx = V.GRID_W - 0.5;
      if (v.gy > V.GRID_H) v.gy = 0.5;
      if (v.gy < 0) v.gy = V.GRID_H - 0.5;
    }

    if (state.incomingCall && !inModal) {
      state.incomingCall.timer -= dt;
      document.getElementById('call-timer').textContent = `${Math.ceil(state.incomingCall.timer)}s`;
      if (state.incomingCall.timer <= 0) openSatanMeeting('proactive', state.incomingCall.proposal);
    }

    if (!isPreview) {
      state.timers.trollSpawn -= simDt;
      if (state.timers.trollSpawn <= 0) {
        if (state.citizens.filter(c => c.isTroll && !c.removing).length < 8) spawnTrollSquad();
        state.timers.trollSpawn = Math.max(28, 44 - state.wave * 1.5);
      }
      state.timers.dyingEvent -= simDt;
      if (state.timers.dyingEvent <= 0) { triggerDyingEvent(); state.timers.dyingEvent = rand(38, 52); }
      state.timers.mutationEvent -= simDt;
      if (state.timers.mutationEvent <= 0) {
        if (state.citizens.length < 56) { state.citizens.push(createCitizen(pick(['bridge_toxic', 'ignorant_booster', 'fanatic', 'toxic_delete']))); rebuildLinks(); }
        state.timers.mutationEvent = rand(35, 48);
      }
      state.timers.satanCall -= simDt;
      if (state.timers.satanCall <= 0) { triggerSatanIncomingCall(); state.timers.satanCall = rand(42, 56); }
    }
    for (let i = state.timers.respawn.length - 1; i >= 0; i--) {
      state.timers.respawn[i].timer -= simDt;
      if (state.timers.respawn[i].timer <= 0) { state.citizens.push(createCitizen(state.timers.respawn.splice(i, 1)[0].arch)); rebuildLinks(); }
    }

    const statues = state.citizens.filter(c => c.deceased_confirmed);
    let pressure = 0;

    const activeBlackHoles = state.effects.filter(ef => ef.type === 'blackhole');

    for (const c of state.citizens) {
      if (c.removing || c.deceased_confirmed) continue;
      c.eval = evaluateCitizenV33(c);
      c.pulledByVortex = false;

      // Sinner being spiraled & sucked into the vortex black hole!
      if (c.suckedInto) {
        c.suckedInto.progress += simDt / 1.9;
        const p = c.suckedInto.progress;
        const spiralAng = p * Math.PI * 6;
        const r = Math.max(0, (1 - p) * 0.7);
        c.gx = c.suckedInto.gx + Math.cos(spiralAng) * r;
        c.gy = c.suckedInto.gy + Math.sin(spiralAng) * r;
        if (p >= 1) c.removing = true;
        continue;
      }

      // Bystander Victims nearby get pulled toward active vortex black holes!
      let pulled = false;
      for (const bh of activeBlackHoles) {
        const dBh = gdist(c, bh);
        const rad = bh.pullRadius || 5.2;
        if (dBh < rad && dBh > 0.15) {
          const pullStrength = (1 - dBh / rad) * 3.8;
          const nx = c.gx + ((bh.gx - c.gx) / dBh) * pullStrength * simDt;
          const ny = c.gy + ((bh.gy - c.gy) / dBh) * pullStrength * simDt;
          if (isWalkable(nx, ny)) { c.gx = nx; c.gy = ny; }
          c.pulledByVortex = true;
          c.bobPhase += simDt * 18;
          pulled = true;
        }
      }
      if (pulled) continue;

      // If pinched, marching in parade, hit by weird car, or swarming crash site, skip random walk!
      if (c.hitStunTimer > 0) { c.hitStunTimer -= simDt; continue; }
      if ((state.pinched && state.pinched.citizen.id === c.id) || c.inParade || c.inCrashCrowd) {
        c.bobPhase += dt * 14;
        continue;
      }
      if (c.domed) { c.domeTimer -= simDt; if (c.domeTimer <= 0) c.domed = false; }
      if (c.cursedTimer > 0) {
        c.cursedTimer -= simDt; c.bobPhase += simDt * 12;
        const nx = c.gx + Math.cos(state.elapsed * 7 + c.id) * 2.5 * simDt;
        const ny = c.gy + Math.sin(state.elapsed * 7 + c.id) * 2.5 * simDt;
        if (isWalkable(nx, ny)) { c.gx = nx; c.gy = ny; }
        continue;
      }
      if (c.eval.tier === 2) {
        c.dyingTimer -= simDt;
        if (c.dyingTimer <= 0) {
          c.removing = true; state.stats.demonStolen++;
          state.score = Math.max(0, state.score - 200); state.harmony = Math.max(0, state.harmony - 8);
          sfx.abyss(); showBanner(`💀 臨終超時！惡魔搶走了 ${c.name}（-200分）`);
          state.effects.push({ type: 'blackhole', gx: c.gx, gy: c.gy, life: 1.4, maxLife: 1.4, color: '#e11d48' });
          state.timers.respawn.push({ timer: 4, arch: 'normal' });
        }
        continue;
      }

      // Natural Phone Behavior State Machine
      c.phoneTimer -= simDt;
      if (c.phoneTimer <= 0) {
        if (c.phoneState === 'walk' && !c.domed && Math.random() < 0.48) {
          c.phoneState = Math.random() < 0.45 ? 'call' : 'text';
          c.phoneTimer = rand(2.2, 4.5);
          recordMessage(c, Phrases.generateUtterance(c, c.phoneState));
        } else {
          c.phoneState = 'walk'; c.phoneTimer = rand(3.5, 7.5);
        }
      }

      const moveFactor = c.phoneState === 'text' ? 0.25 : (c.phoneState === 'call' ? 0.45 : 1.0);
      c.bobPhase += simDt * (c.phoneState === 'walk' ? 7 : 3);

      if (c.isTroll && c.archetype === 'troll_minion') {
        const ld = state.citizens.find(o => o.id === c.leaderId && !o.removing);
        if (ld) { c.targetGx = ld.gx + Math.cos(state.elapsed * 2 + c.id) * 1.1; c.targetGy = ld.gy + Math.sin(state.elapsed * 2 + c.id) * 1.1; }
      } else if (gdist(c, { gx: c.targetGx, gy: c.targetGy }) < 0.6) {
        const next = randomWalkableSpot((c.isTroll && Math.random() < 0.4) || (!c.isTroll && c.eval.tier === 9 && Math.random() < 0.35));
        c.targetGx = next.gx; c.targetGy = next.gy;
      }
      // Separate-axis sliding collision so citizens slide smoothly along building walls without ever clipping!
      const dx = c.targetGx - c.gx, dy = c.targetGy - c.gy, d = Math.hypot(dx, dy) || 1;
      const stepX = (dx / d) * c.speed * moveFactor * simDt;
      const stepY = (dy / d) * c.speed * moveFactor * simDt;
      let moved = false;
      if (isWalkable(c.gx + stepX, c.gy)) { c.gx += stepX; moved = true; }
      if (isWalkable(c.gx, c.gy + stepY)) { c.gy += stepY; moved = true; }
      if (!moved) {
        const alt = randomWalkableSpot(false);
        c.targetGx = alt.gx; c.targetGy = alt.gy;
      }

      const inPark = c.gx >= V.PARK_RECT.x0 && c.gx <= V.PARK_RECT.x1 && c.gy >= V.PARK_RECT.y0 && c.gy <= V.PARK_RECT.y1;
      if (inPark) {
        if (c.isTroll || c.eval.tier === 4 || c.eval.tier === 7) {
          if (!c.red_lines.includes('R2_污染紀念空間')) {
            c.red_lines.push('R2_污染紀念空間'); c.eval = evaluateCitizenV33(c);
            c.exploded = true;
            recordDeed(c, Phrases.DEEDS.r2);
            showBanner(`🚨 ${c.name} 闖入犬安紀念公園當場爆炸！觸發撒旦會議！`);
            if (!isPreview) threadsPhone.createPostFromCitizen(c, 'r2');
          }
          state.harmony = Math.max(0, state.harmony - 0.25 * simDt);
        } else if (c.eval.tier === 9 && !c.domed) {
          c.flowerCooldown -= simDt;
          if (c.flowerCooldown <= 0) {
            const st = statues.find(s => gdist(c, s) < 3.0);
            if (st) {
              c.flowerCooldown = rand(14, 22); st.flowersCount = Math.min(18, (st.flowersCount || 0) + 1);
              c.luck = Math.min(5, (c.luck || 2) + 1);
              recordDeed(c, '🌸 在犬安紀念公園向雕像溫柔獻花，獲得好運！');
              if (!isPreview) pushFeed(`🌸 ${c.name} 在犬安紀念公園行善獻花！`, 'good', c.id);
              state.stats.flowersOffered++; state.score += 45; state.harmony = Math.min(100, state.harmony + 0.4);
              addFloat(c.gx, c.gy, pick(['🌸 獻花好運：撿到錢！', '🌸 獻花好運：多掉飲料！', '🌸 獻花好運：橘貓蹭腳！']), '#15803d');
            }
          }
        }
      }

      if (!c.domed && (c.eval.tier === 3 || c.eval.tier === 4 || c.eval.tier === 7 || c.isTroll)) pressure += c.isTroll ? 0.22 : 0.16;

      if (!c.domed) {
        c.shootCooldown -= simDt;
        if (c.shootCooldown <= 0) {
          if (c.isTroll) {
            const en = state.citizens.filter(o => !o.removing && !o.deceased_confirmed && o.id !== c.id && gdist(c, o) < 9 && (!o.isTroll || o.faction !== c.faction));
            if (en.length) { c.phoneState = 'text'; c.phoneTimer = 1.6; spawnPacket(c, en.find(o => o.isTroll) || pick(en), 'troll', c.faction); }
            c.shootCooldown = rand(1.5, 2.8);
          } else if (c.eval.tier >= 3 && c.eval.tier <= 7) {
            const tgt = state.citizens.find(o => !o.removing && !o.deceased_confirmed && !o.isTroll && o.id !== c.id && gdist(c, o) < 8);
            if (tgt) { c.phoneState = 'text'; c.phoneTimer = 1.6; spawnPacket(c, tgt, 'malice'); }
            c.shootCooldown = rand(2.5, 4.5);
          } else if (c.eval.tier === 9 && Math.random() < 0.35) {
            const tgt = state.citizens.find(o => !o.removing && !o.deceased_confirmed && !o.isTroll && o.id !== c.id && gdist(c, o) < 7);
            if (tgt) { c.phoneState = 'text'; c.phoneTimer = 1.4; spawnPacket(c, tgt, 'good'); }
            c.shootCooldown = rand(4.5, 7.5);
          } else c.shootCooldown = 3.5;
        }
      }
    }

    for (let i = state.packets.length - 1; i >= 0; i--) {
      const p = state.packets[i];
      p.t += simDt / p.dur;
      p.gx = p.sx + (p.tx - p.sx) * p.t; p.gy = p.sy + (p.ty - p.sy) * p.t;
      p.gz = 1.2 + Math.sin(Math.min(1, p.t) * Math.PI) * 2.8;
      let boom = false;
      if (p.kind === 'troll') {
        for (let j = i - 1; j >= 0; j--) {
          const q = state.packets[j];
          if (q.kind === 'troll' && q.faction !== p.faction && gdist(p, q) < 0.7) {
            state.mists.push({ gx: (p.gx + q.gx) / 2, gy: (p.gy + q.gy) / 2, gr: 1.0, maxGr: 2.8, life: 10, maxLife: 10 });
            pushFeed(`☁️ 網軍訊息相撞炸出炎上黑霧！按 [5] 神雷劈散！`, 'bad');
            state.packets.splice(i, 1); state.packets.splice(j, 1); i--; boom = true; break;
          }
        }
      }
      if (boom) continue;
      if (p.t >= 1) {
        const tgt = state.citizens.find(c => c.id === p.targetId && !c.removing);
        if (tgt && !tgt.deceased_confirmed) {
          if (p.kind === 'good' && !tgt.isTroll) { tgt.O = clamp01(tgt.O - 0.08); tgt.Pe = clamp01(tgt.Pe - 0.08); }
          else if (!tgt.isTroll && !tgt.domed) {
            tgt.O = clamp01(tgt.O + 0.10); tgt.E = clamp01(tgt.E + 0.09); tgt.obsession = clamp01(tgt.obsession + 0.08); tgt.S = clamp01(tgt.S + 0.09);
          }
        }
        state.packets.splice(i, 1);
      }
    }

    for (let i = state.mists.length - 1; i >= 0; i--) {
      const m = state.mists[i]; m.life -= simDt; m.gr = Math.min(m.maxGr, m.gr + 1.0 * simDt);
      if (m.life <= 0) { state.mists.splice(i, 1); continue; }
      pressure += 0.45;
      for (const c of state.citizens) {
        if (!c.removing && !c.deceased_confirmed && !c.isTroll && !c.domed && gdist(c, m) < m.gr) {
          c.O = clamp01(c.O + 0.14 * simDt); c.E = clamp01(c.E + 0.12 * simDt);
        }
      }
    }

    for (let i = state.effects.length - 1; i >= 0; i--) {
      const ef = state.effects[i]; ef.life -= simDt;
      if (ef.type === 'float') ef.gz += 1.4 * simDt;
      if (ef.type === 'ring') ef.r += (ef.maxR - ef.r) * 5 * simDt;
      if (ef.life <= 0) state.effects.splice(i, 1);
    }
    state.citizens = state.citizens.filter(c => !c.removing);

    // Update Apocalypse Monsters & Sky-Dropping Dragons!
    for (const m of state.monsters) {
      m.anim += simDt;
      if (m.isDragon) {
        // Sky-drop descent & majestic orbit over the city
        m.gz += (m.targetGz - m.gz) * Math.min(1, simDt * 1.4);
        m.orbitAngle += m.speed * simDt;
        m.gx = 25.5 + Math.cos(m.orbitAngle) * m.orbitRadius;
        m.gy = 23.5 + Math.sin(m.orbitAngle) * (m.orbitRadius * 0.8);
        pressure += 0.55;
        m.breathCooldown -= simDt;
        if (m.breathCooldown <= 0) {
          m.breathCooldown = rand(3.5, 6.0);
          if (state.mists.length < 10) {
            state.mists.push({ gx: m.gx, gy: m.gy, gr: 1.2, maxGr: 3.1, life: 9, maxLife: 9 });
          }
          addFloat(m.gx, m.gy, `${m.label} 降下毀滅吐息！`, m.def.breath);
        }
      } else {
        // 2x-human-sized ground mob rampage!
        pressure += 0.28;
        if (gdist(m, { gx: m.targetGx, gy: m.targetGy }) < 0.8) {
          const nxt = randomWalkableSpot(Math.random() < 0.4);
          m.targetGx = nxt.gx; m.targetGy = nxt.gy;
        }
        const dx = m.targetGx - m.gx, dy = m.targetGy - m.gy, d = Math.hypot(dx, dy) || 1;
        const nx = m.gx + (dx / d) * m.def.speed * simDt;
        const ny = m.gy + (dy / d) * m.def.speed * simDt;
        if (isWalkable(nx, ny)) { m.gx = nx; m.gy = ny; }
        else { const nxt = randomWalkableSpot(false); m.targetGx = nxt.gx; m.targetGy = nxt.gy; }
      }
    }

    if (!isPreview) {
      const hotPostsCount = threadsPhone.posts.filter(p => !p.hidden && !p.throttled && (p.metaBoost || p.kind === 'fanatic' || p.kind === 'troll' || p.kind === 'ignorant' || p.kind === 'r2')).length;
      const det = computeCityDeteriorationV33(state.citizens, state.harmony, hotPostsCount, state.mists.length, state.monsters.length);
      state.deterioration = det;
      state.harmony = Math.max(0, state.harmony - det.drainPerSec * simDt);
      // When things reach the worst crisis (harmony <= 15%), Satan summons all monsters!
      if (state.harmony <= 15 && !state.apocalypseTriggered) {
        triggerApocalypse();
      }
    }
    if (state.harmony <= 0) {
      state.running = false; closeJudgeModal(); closeSatanMeeting(); releasePinched(false); sfx.abyss();
      const st = state.stats;
      const payload = {
        elapsed: state.elapsed, score: state.score,
        angels: st.angelSaved, hellDelivered: st.hellDelivered,
        satanBusted: st.satanBusted, bridgesSaved: st.bridgesProtected, blessed: st.blessed,
      };
      try { sessionStorage.setItem('dreamcity_last_stats', JSON.stringify(payload)); } catch (e) {}
      window.location.href = 'bad_ending.html';
      return;
    }
    // Good Ending: Survived full 10:00 (600s) while keeping Destruction Index safe!
    if (!isPreview && !state.endless && state.elapsed >= 600 && state.harmony > 15) {
      state.running = false; closeJudgeModal(); closeSatanMeeting(); releasePinched(false);
      const st = state.stats;
      const payload = {
        elapsed: state.elapsed, score: state.score,
        angels: st.angelSaved, hellDelivered: st.hellDelivered,
        satanBusted: st.satanBusted, bridgesSaved: st.bridgesProtected, blessed: st.blessed,
      };
      try { sessionStorage.setItem('dreamcity_last_stats', JSON.stringify(payload)); } catch (e) {}
      window.location.href = 'good_ending.html';
      return;
    }
    updateHUD();
  }

  function formatTime(sec) { return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; }
  function updateHUD() {
    if (!state || !document.getElementById('harmony-pct')) return;
    const h = Math.round(state.harmony);
    const chaos = Math.max(0, 100 - h);
    document.getElementById('harmony-pct').textContent = `${h}%`;
    document.getElementById('harmony-pct').style.color = h > 55 ? '#16a34a' : (h > 25 ? '#d97706' : '#e11d48');
    document.getElementById('harmony-bar').style.width = `${h}%`;
    const chaosEl = document.getElementById('chaos-val');
    if (chaosEl) {
      const acc = state.deterioration && state.deterioration.accelMult >= 1.55 && state.deterioration.drainPerSec > 0.25
        ? ` ⚡×${state.deterioration.accelMult.toFixed(1)}`
        : '';
      chaosEl.textContent = `${chaos}%${acc}`;
      chaosEl.style.color = (chaos >= 75 || acc) ? '#e11d48' : (chaos >= 45 ? '#d97706' : '#16a34a');
    }
    document.getElementById('score-val').textContent = state.score;
    // Chunky 10:00 -> 00:00 Survival Countdown Clock!
    const rem = Math.max(0, 600 - state.elapsed);
    const clockEl = document.getElementById('voxel-clock');
    document.getElementById('time-val').textContent = state.endless ? formatTime(state.elapsed) : formatTime(rem);
    if (clockEl) {
      clockEl.classList.toggle('warn', !state.endless && chaos >= 45 && chaos < 75);
      clockEl.classList.toggle('danger', chaos >= 75);
    }
    const civ = state.citizens.filter(c => !c.deceased_confirmed && !c.isTroll).length;
    const tr = state.citizens.filter(c => c.isTroll).length;
    document.getElementById('pop-val').textContent = `${civ}/${tr}/${state.vehicles.length}`;

    // Live Smite 2-charge / cooldown indicator on dock button [5]
    const smiteBtn = document.querySelector('.tool-btn[data-tool="smite"]');
    if (smiteBtn) {
      const lbl = smiteBtn.querySelector('span:last-child');
      if (lbl) {
        if (state.smiteCooldown > 0) {
          lbl.textContent = `冷卻 ${Math.ceil(state.smiteCooldown)}s`;
          smiteBtn.style.opacity = '0.58';
        } else {
          const ch = state.smiteCharges === undefined ? 2 : state.smiteCharges;
          lbl.textContent = `神雷驅霧 (${ch}/2)`;
          smiteBtn.style.opacity = '1';
        }
      }
    }
  }

  // =========================================================================
  // RENDERER (ROTATABLE 65° VOXEL WORLD + LIFTED PIKMIN NPC IN WORLD!)
  // =========================================================================
  // Detailed 3D Directional Voxel Vehicles: Taipei Bus, Yellow Taxi, Scooter + Helmet Rider, Sedan!
  function drawVoxelVehicle(v) {
    const p = V.project(v.gx, v.gy, 0.08, cam);
    // Project unit forward & right vectors in current camera yaw so vehicles align perfectly with roads!
    const fx = v.dir === 'E' ? 1 : (v.dir === 'W' ? -1 : 0);
    const fy = v.dir === 'S' ? 1 : (v.dir === 'N' ? -1 : 0);
    const pFwd = V.project(v.gx + fx * 0.5, v.gy + fy * 0.5, 0.08, cam);
    const pRgt = V.project(v.gx - fy * 0.5, v.gy + fx * 0.5, 0.08, cam);
    const ux = pFwd.x - p.x, uy = pFwd.y - p.y; // forward half-axis
    const rx = pRgt.x - p.x, ry = pRgt.y - p.y; // right half-axis

    // Helper: draw an oriented 3D voxel prism relative to vehicle center
    const drawPrism = (f0, f1, r0, r1, z0, z1, topCol, sideColA, sideColB) => {
      const pt = (f, r, z) => [p.x + ux * f + rx * r, p.y + uy * f + ry * r - z];
      const b0 = pt(f0, r0, z0), b1 = pt(f1, r0, z0), b2 = pt(f1, r1, z0), b3 = pt(f0, r1, z0);
      const t0 = pt(f0, r0, z1), t1 = pt(f1, r0, z1), t2 = pt(f1, r1, z1), t3 = pt(f0, r1, z1);
      const faces = [
        { q: [b0, b1, t1, t0], y: (b0[1] + b1[1]) / 2, col: sideColA },
        { q: [b1, b2, t2, t1], y: (b1[1] + b2[1]) / 2, col: sideColB },
        { q: [b2, b3, t3, t2], y: (b2[1] + b3[1]) / 2, col: sideColA },
        { q: [b3, b0, t0, t3], y: (b3[1] + b0[1]) / 2, col: sideColB },
      ].sort((a, b) => a.y - b.y);
      for (let i = 2; i < 4; i++) {
        const q = faces[i].q;
        ctx.fillStyle = faces[i].col;
        ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();
      }
      ctx.fillStyle = topCol;
      ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(t3[0], t3[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();
    };

    ctx.save();
    // Ground Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    const shR = v.kind === 'bus' ? 22 : (v.kind === 'scooter' ? 9 : 15);
    ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 3, shR, shR * 0.55, 0, 0, Math.PI * 2); ctx.fill();

    if (v.kind === 'bus') {
      // === TAIPEI BUS (Long 3D Voxel Bus + Windows Band + Roof AC!) ===
      drawPrism(-1.45, 1.45, -0.58, 0.58, 2, 11, v.color, V.shadeHex(v.color, 0.86), V.shadeHex(v.color, 0.68, 12));
      drawPrism(-1.42, 1.42, -0.56, 0.56, 11, 18, v.roof, '#1e293b', '#0f172a'); // Dark panoramic window band!
      drawPrism(-0.7, 0.6, -0.35, 0.35, 18, 21, '#cbd5e1', '#94a3b8', '#64748b'); // Roof AC unit
      // Headlights
      const hl1 = [p.x + ux * 1.46 + rx * 0.32, p.y + uy * 1.46 + ry * 0.32 - 5];
      const hl2 = [p.x + ux * 1.46 - rx * 0.32, p.y + uy * 1.46 - ry * 0.32 - 5];
      ctx.fillStyle = '#fef08a'; ctx.fillRect(hl1[0] - 2, hl1[1] - 2, 4, 4); ctx.fillRect(hl2[0] - 2, hl2[1] - 2, 4, 4);
    } else if (v.kind === 'taxi') {
      // === TAIPEI YELLOW TAXI (Vibrant Yellow + Black Cabin + White TAXI Roof Light!) ===
      drawPrism(-0.95, 0.95, -0.50, 0.50, 2, 9, '#facc15', '#eab308', '#ca8a04');
      drawPrism(-0.48, 0.42, -0.44, 0.44, 9, 15, '#fef08a', '#1e293b', '#0f172a'); // Cabin windows
      drawPrism(-0.15, 0.15, -0.22, 0.22, 15, 18, '#ffffff', '#e2e8f0', '#cbd5e1'); // TAXI roof sign!
      const hl = [p.x + ux * 0.96, p.y + uy * 0.96 - 5];
      ctx.fillStyle = '#fef08a'; ctx.fillRect(hl[0] - 3, hl[1] - 2, 6, 4);
    } else if (v.kind === 'scooter') {
      // === TAIWAN SCOOTER + HELMETED VOXEL RIDER! ===
      drawPrism(-0.55, 0.55, -0.24, 0.24, 2, 8, v.color, V.shadeHex(v.color, 0.85), V.shadeHex(v.color, 0.68));
      // Rider torso & colorful safety helmet!
      drawPrism(-0.22, 0.18, -0.22, 0.22, 8, 15, '#334155', '#1e293b', '#0f172a');
      drawPrism(-0.18, 0.18, -0.20, 0.20, 15, 21, v.helmet, V.shadeHex(v.helmet, 0.85), V.shadeHex(v.helmet, 0.7));
    } else {
      // === SEDAN CAR ===
      drawPrism(-0.92, 0.92, -0.48, 0.48, 2, 9, v.color, V.shadeHex(v.color, 0.86), V.shadeHex(v.color, 0.68, 10));
      drawPrism(-0.48, 0.40, -0.42, 0.42, 9, 15, v.roof, '#1e293b', '#0f172a');
    }
    ctx.restore();
  }

  function drawMinecraftNPC(c, isHovered) {
    const isPinched = !!(state.pinched && state.pinched.citizen.id === c.id);
    const liftZ = isPinched ? 1.85 : 0;
    const p = V.project(c.gx, c.gy, liftZ, cam);
    const gnd = V.project(c.gx, c.gy, 0, cam);

    ctx.save();
    // Ground shadow stays on ground even when lifted like a Pikmin!
    ctx.fillStyle = isPinched ? 'rgba(15, 23, 42, 0.16)' : 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath(); ctx.ellipse(gnd.x + 4, gnd.y + 2, isPinched ? 7 : 9, isPinched ? 3.5 : 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(p.x, p.y);

    if (c.deceased_confirmed) {
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-10, -8, 20, 10);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-7, -26, 14, 19);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(3, -26, 4, 19);
      ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🗿', 0, -10);
      const fc = Math.min(8, c.flowersCount || 0);
      for (let i = 0; i < fc; i++) {
        const a = (i / Math.max(1, fc)) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#f472b6';
        ctx.fillRect(Math.cos(a) * 15, 2 + Math.sin(a) * 6, 3.5, 3.5);
      }
      ctx.restore(); return;
    }

    const ev = c.eval;
    const swing = isPinched ? Math.sin(state.pinched.time * 22) * 5.5 : Math.sin(c.bobPhase) * (c.phoneState === 'walk' ? 3.2 : 1.0);
    const bob = isPinched ? Math.sin(state.pinched.time * 10) * 2.0 : Math.abs(Math.sin(c.bobPhase)) * -1.8;

    // (Toxic ground aura removed so bad actors blend naturally into the crowd!)
    if (ev.tier === 2) {
      const r = Math.max(0, c.dyingTimer / c.maxDyingTimer);
      ctx.fillStyle = 'rgba(56,189,248,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, -16, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r); ctx.stroke();
      ctx.fillStyle = '#0369a1'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`🕊️ ${c.dyingTimer.toFixed(1)}s`, 0, -40);
    }

    if (c.archetype === 'troll_minion') ctx.globalAlpha = 0.65;
    if (c.suckedInto) {
      const sp = Math.min(1, c.suckedInto.progress);
      ctx.rotate(sp * Math.PI * 8);
      const sc = Math.max(0.08, 1 - sp * 0.92);
      ctx.scale(sc, sc);
    } else if (isPinched) {
      ctx.rotate(Math.sin(state.pinched.time * 9.5) * 0.14);
    } else if (c.pulledByVortex) {
      ctx.rotate(Math.sin(state.elapsed * 22 + c.id) * 0.25);
    }

    // Legs (frantic kick when pinched!)
    ctx.fillStyle = c.pants;
    ctx.fillRect(-5 - (isPinched ? swing * 0.4 : 0), -8 + swing * 0.4, 4.5, 9);
    ctx.fillStyle = V.shadeHex(c.pants, 0.75, 10);
    ctx.fillRect(0.5 + (isPinched ? swing * 0.4 : 0), -8 - swing * 0.4, 4.5, 9);

    // Torso
    ctx.fillStyle = c.shirt; ctx.fillRect(-6, -20 + bob, 9, 12);
    ctx.fillStyle = V.shadeHex(c.shirt, 0.72, 12); ctx.fillRect(3, -20 + bob, 3.5, 12);
    if (isHovered || isPinched) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.strokeRect(-7, -31 + bob, 14, 31); }

    // Arms (raised & waving when pinched!)
    if (isPinched) {
      ctx.fillStyle = c.shirt;
      ctx.fillRect(-10, -25 + bob - swing * 0.5, 4, 9);
      ctx.fillRect(6, -25 + bob + swing * 0.5, 4, 9);
    } else {
      ctx.fillStyle = V.shadeHex(c.shirt, 0.9, 0);
      ctx.fillRect(-9, -19 + bob - swing * 0.4, 3, 10);
      const phoneCol = c.isTroll ? FACTIONS[c.faction].color : (ev.Net < -25 ? '#e11d48' : '#38bdf8');
      if (c.phoneState === 'call') {
        ctx.fillStyle = c.shirt; ctx.fillRect(6, -26 + bob, 3, 8);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(6.5, -28 + bob, 3.5, 6);
        ctx.fillStyle = phoneCol; ctx.fillRect(7, -27 + bob, 2.5, 4);
      } else if (c.phoneState === 'text') {
        ctx.fillStyle = c.shirt; ctx.fillRect(5, -18 + bob, 4, 6);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(7, -18 + bob, 4.5, 6.5);
        ctx.fillStyle = phoneCol; ctx.fillRect(7.5, -17.5 + bob, 3.5, 5);
      } else {
        ctx.fillStyle = V.shadeHex(c.shirt, 0.78, 10);
        ctx.fillRect(6, -19 + bob + swing * 0.4, 3, 10);
      }
    }

    // Head
    ctx.fillStyle = c.skin; ctx.fillRect(-5.5, -30 + bob, 9, 10);
    ctx.fillStyle = V.shadeHex(c.skin, 0.80, 10); ctx.fillRect(3.5, -30 + bob, 3, 10);
    ctx.fillStyle = c.hair; ctx.fillRect(-6, -32 + bob, 12.5, 4);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-3.5, -25.5 + bob, 2, 2); ctx.fillRect(1, -25.5 + bob, 2, 2);

    // Golden God Pinch Beam when lifted!
    if (isPinched) {
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -34 + bob, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    if (c.archetype === 'troll_leader') {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-11, -44 + bob, 2, 32);
      ctx.fillStyle = FACTIONS[c.faction].color; ctx.fillRect(-9, -44 + bob, 15, 9);
    }
    ctx.globalAlpha = 1;

    if (c.domed) {
      ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, -14, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Large, crisp comic-style speech/action bubbles overhead (NO identity spoilers!)
    let badge = '';
    if (c.suckedInto) badge = '🌀 啊——!';
    else if (c.pulledByVortex) badge = '😱 被吸住了!';
    else if (c.hitStunTimer > 0) badge = '💫 哎喲被撞了!';
    else if (isPinched) badge = `「${state.pinched.currentLine.slice(0, 12)}…」`;
    else if (c.cursedTimer > 0) badge = '💩 🐕';
    else if (c.domed) badge = '🔇 靜音中';
    else if (c.phoneState === 'call') badge = '📞 通話中';
    else if (c.phoneState === 'text') {
      const dots = '.'.repeat(1 + (Math.floor(state.elapsed * 3 + c.id) % 3));
      badge = `💬 ${dots}`;
    }
    if (badge) {
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      const tw = ctx.measureText(badge).width;
      const bw = Math.max(46, tw + 18);
      const bh = 25;
      const bx = -bw / 2;
      const by = -66 + bob;

      // Soft drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 3, bw, bh, 11); ctx.fill();

      // Big White Comic Speech Bubble + Little Pointer Tail!
      ctx.fillStyle = isPinched ? '#fef3c7' : '#ffffff';
      ctx.strokeStyle = isPinched ? '#f59e0b' : '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 11);
      ctx.fill(); ctx.stroke();

      // Speech tail triangle pointing down to head
      ctx.beginPath();
      ctx.moveTo(-5, by + bh - 1);
      ctx.lineTo(0, by + bh + 6);
      ctx.lineTo(5, by + bh - 1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, by + bh);
      ctx.lineTo(0, by + bh + 6);
      ctx.lineTo(5, by + bh);
      ctx.stroke();

      ctx.fillStyle = isPinched ? '#92400e' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(badge, 0, by + 17);
      ctx.restore();
    }
    ctx.restore();
  }

  function render() {
    if (ending.active) {
      ctx.clearRect(0, 0, W, H);
      ending.render(ctx, W, H);
      return;
    }
    ctx.clearRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#7cc0e2'); sky.addColorStop(1, '#cde8f4');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    if (!state || !world) return;

    const rotating = isCamRotating();
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(cam.zoom, cam.zoom);

    const pad = 180;
    const minX = -(W / 2) / cam.zoom - pad, maxX = (W / 2) / cam.zoom + pad;
    const minY = -(H / 2) / cam.zoom - pad, maxY = (H / 2) / cam.zoom + pad + 960;

    // PASS 1: Ground Tiles sorted by camera depth!
    const groundDraw = [];
    for (let x = 0; x < V.GRID_W; x++) {
      for (let y = 0; y < V.GRID_H; y++) {
        const p = V.project(x, y, 0, cam);
        if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
        groundDraw.push({ x, y, depth: p.depth });
      }
    }
    groundDraw.sort((a, b) => a.depth - b.depth);
    for (const g of groundDraw) V.drawVoxel(ctx, g.x, g.y, 0, world.groundGrid[g.x][g.y], cam, rotating);

    // PASS 2: Directional Cast Shadows on Ground
    ctx.fillStyle = 'rgba(22, 38, 62, 0.17)';
    for (const col of world.voxelColumns) {
      const h = world.heightMap[col.gx][col.gy];
      if (h <= 0) continue;
      const p = V.project(col.gx, col.gy, 0, cam);
      if (p.x < minX - 140 || p.x > maxX || p.y < minY - 140 || p.y > maxY) continue;
      const sx = h * 11, sy = h * 5.5;
      ctx.beginPath();
      ctx.moveTo(p.x + V.HW, p.y); ctx.lineTo(p.x + V.HW + sx, p.y + sy);
      ctx.lineTo(p.x + sx, p.y + V.HH + sy); ctx.lineTo(p.x, p.y + V.HH);
      ctx.closePath(); ctx.fill();
    }

    // PASS 3: Traffic Lights
    for (const inter of world.intersections) {
      const p = V.project(inter.gx, inter.gy, 0.15, cam);
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      ctx.fillStyle = isTrafficGreen(inter, 'N') ? '#22c55e' : '#ef4444';
      ctx.beginPath(); ctx.arc(p.x - 16, p.y - 9, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isTrafficGreen(inter, 'E') ? '#22c55e' : '#ef4444';
      ctx.beginPath(); ctx.arc(p.x + 16, p.y + 9, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // (Social connection lines intentionally removed — track good/evil deeds via the clickable HUD feed!)
    const hovered = findHoveredCitizen();

    // PASS 5: Unified Camera-Space Depth-Sorted 3D Draw List!
    const drawList = [];
    for (const col of world.voxelColumns) {
      const p = V.project(col.gx, col.gy, 0, cam);
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      drawList.push({ depth: p.depth, type: 'col', data: col });
    }
    for (const v of state.vehicles) {
      const p = V.project(v.gx, v.gy, 0, cam);
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      drawList.push({ depth: p.depth + 0.08, type: 'veh', data: v });
    }
    for (const c of state.citizens) {
      const p = V.project(c.gx, c.gy, 0, cam);
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      const isPinched = state.pinched && state.pinched.citizen.id === c.id;
      drawList.push({ depth: p.depth + (isPinched ? 2.5 : 0.12), type: 'npc', data: c });
    }
    for (const m of state.monsters) {
      if (m.isDragon) continue;
      const p = V.project(m.gx, m.gy, 0, cam);
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      drawList.push({ depth: p.depth + 0.25, type: 'mob', data: m });
    }
    for (const mrt of state.mrtTrains) {
      const p = V.project(mrt.gx, mrt.gy, 0, cam);
      drawList.push({ depth: p.depth + 0.5, type: 'mrt', data: mrt });
    }
    drawList.sort((a, b) => a.depth - b.depth);

    for (const item of drawList) {
      if (item.type === 'col') {
        for (const blk of item.data.blocks) V.drawVoxel(ctx, item.data.gx, item.data.gy, blk.z, blk.mat, cam, rotating);
      } else if (item.type === 'veh') drawVoxelVehicle(item.data);
      else if (item.type === 'npc') drawMinecraftNPC(item.data, hovered && hovered.id === item.data.id);
      else if (item.type === 'mob') Apocalypse.drawGroundMob(ctx, item.data, V, cam);
      else if (item.type === 'mrt') {
        const mrt = item.data;
        // Crisp 3D Directional Isometric Voxel Taipei MRT Train (3 linked cars aligned to track!)
        const carOrder = mrt.dir >= 0 ? [-1, 0, 1] : [1, 0, -1];
        for (const k of carOrder) {
          const cx = mrt.gx + k * 1.15;
          const cy = mrt.gy;
          const p = V.project(cx, cy, 2.08, cam);
          const pFwd = V.project(cx + 0.5, cy, 2.08, cam);
          const pRgt = V.project(cx, cy + 0.5, 2.08, cam);
          const ux = pFwd.x - p.x, uy = pFwd.y - p.y;
          const rx = pRgt.x - p.x, ry = pRgt.y - p.y;

          const drawCarPrism = (f0, f1, r0, r1, z0, z1, topC, sideA, sideB) => {
            const pt = (f, r, z) => [p.x + ux * f + rx * r, p.y + uy * f + ry * r - z];
            const b0 = pt(f0, r0, z0), b1 = pt(f1, r0, z0), b2 = pt(f1, r1, z0), b3 = pt(f0, r1, z0);
            const t0 = pt(f0, r0, z1), t1 = pt(f1, r0, z1), t2 = pt(f1, r1, z1), t3 = pt(f0, r1, z1);
            const poly = (pts, fill) => {
              ctx.fillStyle = fill;
              ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
              for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
              ctx.closePath(); ctx.fill();
            };
            poly([b0, b1, t1, t0], sideA);
            poly([b1, b2, t2, t1], sideB);
            poly([b2, b3, t3, t2], sideA);
            poly([b3, b0, t0, t3], sideB);
            poly([t0, t1, t2, t3], topC);
          };

          // Dark chassis & couplers
          drawCarPrism(-1.05, 1.05, -0.42, 0.42, 0, 3, '#334155', '#1e293b', '#0f172a');
          // Classic Taipei MRT lower cobalt-blue band
          drawCarPrism(-0.98, 0.98, -0.46, 0.46, 3, 8, '#0284c7', '#0284c7', '#0369a1');
          // Dark tinted glass window band
          drawCarPrism(-0.96, 0.96, -0.45, 0.45, 8, 14, '#1e293b', '#0f172a', '#1e3a5f');
          // Sleek silver-white MRT roof + AC pod
          drawCarPrism(-0.98, 0.98, -0.46, 0.46, 14, 17, '#f8fafc', '#e2e8f0', '#cbd5e1');
          drawCarPrism(-0.45, 0.45, -0.26, 0.26, 17, 19, '#cbd5e1', '#94a3b8', '#64748b');

          // Glowing headlights on leading car & red taillights on trailing car
          const isHead = (mrt.dir >= 0 && k === 1) || (mrt.dir < 0 && k === -1);
          const isTail = (mrt.dir >= 0 && k === -1) || (mrt.dir < 0 && k === 1);
          if (isHead || isTail) {
            const lf = isHead ? (mrt.dir >= 0 ? 1.0 : -1.0) : (mrt.dir >= 0 ? -1.0 : 1.0);
            ctx.fillStyle = isHead ? '#fef08a' : '#ef4444';
            ctx.beginPath();
            ctx.arc(p.x + ux * lf, p.y + uy * lf - 6, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // PASS 6: Street Parade Truck, Mists, Packets, Effects, Landmarks
    cityEvents.drawParade(ctx, V, cam);
    for (const m of state.mists) {
      const p = V.project(m.gx, m.gy, 0.8, cam), r = m.gr * V.HW * 1.1;
      const a = Math.min(0.78, (m.life / m.maxLife) * 0.9);
      const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r);
      g.addColorStop(0, `rgba(24,8,32,${a})`); g.addColorStop(0.6, `rgba(159,18,57,${a * 0.7})`); g.addColorStop(1, 'rgba(24,8,32,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔥 炎上黑霧', p.x, p.y + 4);
    }
    for (const pk of state.packets) {
      const p = V.project(pk.gx, pk.gy, pk.gz, cam), sh = V.project(pk.gx, pk.gy, 0.1, cam);
      ctx.fillStyle = 'rgba(15,23,42,0.18)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pk.kind === 'good' ? '#f59e0b' : (pk.kind === 'troll' ? FACTIONS[pk.faction].color : '#e11d48');
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const ef of state.effects) {
      const t = 1 - ef.life / ef.maxLife, p = V.project(ef.gx, ef.gy, ef.gz || 0.2, cam);
      if (ef.type === 'blackhole') {
        const r = 46 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5) * (ef.life < 0.4 ? ef.life / 0.4 : 1);
        ctx.save();
        // Outer gravity pull field ring
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)'; ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(10, r * 2.4), Math.max(6, r * 1.4), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Swirling Vortex Core
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, Math.max(5, r * 1.35));
        g.addColorStop(0, '#05010a'); g.addColorStop(0.55, '#3b0764'); g.addColorStop(0.85, 'rgba(147,51,234,0.55)'); g.addColorStop(1, 'rgba(168,85,247,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(5, r * 1.35), Math.max(3, r * 0.85), 0, 0, Math.PI * 2); ctx.fill();

        // Rotating Spiral Vortex Arms + Tentacles!
        for (let k = 0; k < 6; k++) {
          const baseAng = (k / 6) * Math.PI * 2 + t * 9.5;
          ctx.strokeStyle = k % 2 === 0 ? '#c084fc' : '#f43f5e';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let step = 0; step <= 10; step++) {
            const frac = step / 10;
            const ang = baseAng + frac * 1.65;
            const rad = frac * r * 1.45;
            const vx = p.x + Math.cos(ang) * rad;
            const vy = p.y + Math.sin(ang) * rad * 0.62;
            if (step === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (ef.type === 'angel_lift') {
        ctx.save(); ctx.globalAlpha = 1 - t * 0.85;
        ctx.fillStyle = 'rgba(254,240,138,0.52)'; ctx.fillRect(p.x - 22, p.y - 180, 44, 195);
        ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👼', p.x, p.y - t * 95); ctx.restore();
      } else if (ef.type === 'lightning') {
        ctx.save(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5; ctx.globalAlpha = ef.life / ef.maxLife;
        ctx.beginPath(); ctx.moveTo(p.x - 16, p.y - 230); ctx.lineTo(p.x + 12, p.y - 115); ctx.lineTo(p.x - 8, p.y - 45); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = 'rgba(250,204,21,0.45)'; ctx.beginPath(); ctx.arc(p.x, p.y, 44 * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      } else if (ef.type === 'ring') {
        ctx.save(); ctx.strokeStyle = ef.color; ctx.globalAlpha = ef.life / ef.maxLife; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, ef.r, ef.r * 0.65, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } else if (ef.type === 'float') {
        ctx.save(); ctx.globalAlpha = Math.min(1, ef.life / 0.5); ctx.font = 'bold 13.5px sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3.8; ctx.strokeStyle = '#ffffff'; ctx.strokeText(ef.text, p.x, p.y);
        ctx.fillStyle = ef.color; ctx.fillText(ef.text, p.x, p.y); ctx.restore();
      }
    }
    for (const lm of world.landmarks) {
      const p = V.project(lm.gx, lm.gy, lm.gz, cam);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.roundRect(p.x - 54, p.y - 22, 108, 22, 99); ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11.5px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(lm.name, p.x, p.y - 7);
    }

    // PASS 7: Sky-Dropping Giant Dragons (Rendered majestically above all city blocks!)
    for (const m of state.monsters) {
      if (m.isDragon) Apocalypse.drawSkyDragon(ctx, m, V, cam);
    }

    ctx.restore();

    // Atmospheric Smog / Dusk Shift driven directly by v3.3 Chaos Index!
    const chaosPct = Math.max(0, (100 - state.harmony) / 100);
    if (chaosPct > 0.25) {
      const a = Math.min(0.42, (chaosPct - 0.25) * 0.56);
      ctx.fillStyle = chaosPct > 0.65
        ? `rgba(127, 29, 29, ${a})`
        : `rgba(146, 64, 14, ${a * 0.65})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Apocalypse Crimson-Purple Ominous Sky Tint when Monsters are rampaging!
    if (state.monsters.length > 0) {
      ctx.fillStyle = 'rgba(88, 12, 56, 0.22)';
      ctx.fillRect(0, 0, W, H);
    }

    const sunBloom = ctx.createRadialGradient(0, 0, 20, 0, 0, W * 0.65);
    sunBloom.addColorStop(0, 'rgba(255,248,220,0.16)'); sunBloom.addColorStop(1, 'rgba(255,248,220,0)');
    ctx.fillStyle = sunBloom; ctx.fillRect(0, 0, W, H);

    // Live AoE Drag-Selection Circle (Mouse or Touch!) for Bless / Curse / Dome
    if (aoeDrag.active && cinema.mode === 'playing' && aoeDrag.gr > 0.35) {
      const toolColors = { bless: '#22c55e', curse: '#a855f7', dome: '#0ea5e9' };
      const toolNames  = { bless: '✨ 範圍賜好運', curse: '🌧️ 範圍加厄運', dome: '🔇 範圍斷網罩' };
      const col = toolColors[aoeDrag.tool] || '#a855f7';
      const pC = V.project(aoeDrag.gx, aoeDrag.gy, 0.08, cam);
      const cx = W / 2 + pC.x * cam.zoom;
      const cy = H / 2 + pC.y * cam.zoom;
      const rx = aoeDrag.gr * V.ISO_SCALE * cam.zoom;
      const ry = aoeDrag.gr * V.ISO_SCALE * V.PITCH_Y * cam.zoom;

      ctx.save();
      ctx.fillStyle = col + '28';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Highlight every citizen caught inside the dragged AoE zone!
      let count = 0;
      for (const c of state.citizens) {
        if (c.removing || c.deceased_confirmed) continue;
        if (Math.hypot(c.gx - aoeDrag.gx, c.gy - aoeDrag.gy) <= aoeDrag.gr) {
          count++;
          const pc = V.project(c.gx, c.gy, 0.3, cam);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(W / 2 + pc.x * cam.zoom, H / 2 + pc.y * cam.zoom, 18, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
      const lbl = `${toolNames[aoeDrag.tool]} · 框選 ${count} 人（放開施放）`;
      const tw = ctx.measureText(lbl).width + 24;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - ry - 38, tw, 28, 99); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, cx, cy - ry - 19);
      ctx.restore();
    } else if (cinema.mode === 'playing' && state.tool !== 'inspect' && mouse.active && !state.judgeTarget && !state.satanMeeting) {
      const toolColors = { bless: '#22c55e', curse: '#a855f7', dome: '#0ea5e9', smite: '#f59e0b' };
      const toolIcons  = { bless: '✨ 賜好運', curse: '🌧️ 加厄運', dome: '🔇 斷網罩', smite: '⚡ 落神雷' };
      const col = toolColors[state.tool] || '#f59e0b';
      let rx = mouse.sx, ry = mouse.sy;
      if (hovered && state.tool !== 'smite') {
        const hp = V.project(hovered.gx, hovered.gy, 0.5, cam);
        rx = W / 2 + hp.x * cam.zoom;
        ry = H / 2 + hp.y * cam.zoom;
      }
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(rx, ry, hovered ? 28 : 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.fillText(hovered ? `${toolIcons[state.tool]} → ${hovered.name}` : toolIcons[state.tool], rx, ry - 32);
      ctx.restore();
    }

    updateHoverTip(hovered);
    renderMinimap();
  }

  function renderMinimap() {
    if (!miniCanvas || !mctx) return;
    const mw = miniCanvas.width, mh = miniCanvas.height, sx = mw / V.GRID_W, sy = mh / V.GRID_H;
    mctx.fillStyle = '#ddd7c8'; mctx.fillRect(0, 0, mw, mh);
    mctx.fillStyle = '#38bdf8'; mctx.fillRect(0, 0, (V.RIVER_MAX_X + 1) * sx, mh);
    mctx.fillStyle = '#58a84b'; mctx.fillRect(V.PARK_RECT.x0 * sx, V.PARK_RECT.y0 * sy, (V.PARK_RECT.x1 - V.PARK_RECT.x0 + 1) * sx, (V.PARK_RECT.y1 - V.PARK_RECT.y0 + 1) * sy);
    mctx.fillStyle = '#525b68';
    for (const r of V.H_ROADS) mctx.fillRect(0, r * sy, mw, 2 * sy);
    for (const r of V.V_ROADS) mctx.fillRect(r * sx, 0, 2 * sx, mh);
    mctx.fillStyle = '#64748b'; mctx.fillRect(40 * sx, 23 * sy, 9 * sx, 9 * sy);
    for (const c of state.citizens) {
      if (c.deceased_confirmed) continue;
      if (c.eval.tier === 2) { mctx.fillStyle = '#0284c7'; mctx.fillRect(c.gx * sx - 2, c.gy * sy - 2, 4, 4); }
      else if (c.isTroll) { mctx.fillStyle = FACTIONS[c.faction].color; mctx.fillRect(c.gx * sx - 1.5, c.gy * sy - 1.5, 3, 3); }
      else if (c.eval.tier === 5) { mctx.fillStyle = '#0284c7'; mctx.fillRect(c.gx * sx - 1.5, c.gy * sy - 1.5, 3, 3); }
      else if (c.eval.tier <= 7) { mctx.fillStyle = '#e11d48'; mctx.fillRect(c.gx * sx - 1.5, c.gy * sy - 1.5, 3, 3); }
      else { mctx.fillStyle = '#16a34a'; mctx.fillRect(c.gx * sx - 1, c.gy * sy - 1, 2, 2); }
    }
    mctx.strokeStyle = '#d97706'; mctx.lineWidth = 2;
    mctx.strokeRect(cam.gx * sx - 16 / cam.zoom, cam.gy * sy - 12 / cam.zoom, 32 / cam.zoom, 24 / cam.zoom);
  }

  function findHoveredCitizen() {
    if (!state || !mouse.active) return null;
    let best = null, bestD = 52 / cam.zoom;
    for (const c of state.citizens) {
      if (c.removing) continue;
      const p = V.project(c.gx, c.gy, 0.5, cam);
      const d = Math.hypot(p.x - mouse.ix, p.y - mouse.iy);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  }

  function updateHoverTip(c) {
    const tip = document.getElementById('hover-tip');
    if (!tip) return;
    if (!c || ending.active || cinema.mode !== 'playing' || state.pinched || state.judgeTarget || state.satanMeeting) { tip.style.display = 'none'; return; }
    tip.style.display = 'block';
    const ev = c.eval;
    const actTxt = c.deceased_confirmed ? '雕像' : (c.phoneState === 'call' ? '📞 通話中' : (c.phoneState === 'text' ? '💬 發訊息中' : '🚶 散步中'));
    document.getElementById('tip-name').textContent = `${c.name} (${actTxt})`;
    const tb = document.getElementById('tip-tier');
    tb.textContent = isReadyForSatan(c) ? '💥 已爆炸' : ev.meta.label.replace(/^\d+\.\s*/, '');
    tb.style.background = isReadyForSatan(c) ? '#e11d48' : ev.meta.color;
    document.getElementById('tip-grid').innerHTML = c.deceased_confirmed
      ? `<div class="tip-cell" style="grid-column:span 3"><span>犬安公園雕像</span><b>已獻花 ${c.flowersCount || 0} 束</b></div>`
      : `
        <div class="tip-cell"><span>🍀 幸運</span><b style="color:#16a34a">${c.luck || 0} / 5</b></div>
        <div class="tip-cell"><span>💀 厄運</span><b style="color:#e11d48">${c.misfortune || 0} / 3</b></div>
        <div class="tip-cell"><span>狀態</span><b>${isReadyForSatan(c) ? '💥 爆炸' : '👀 觀察'}</b></div>
        <div class="tip-cell" style="grid-column:span 3"><span>🕵️ 剛剛幹了什麼</span><b>${Phrases.getPlainSummary(c)}</b></div>`;
  }

  // =========================================================================
  // INPUTS, ROTATION, ZOOM & UI BINDINGS
  // =========================================================================
  function setTool(t) {
    if (!state) return;
    state.tool = t;
    document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    canvas.style.cursor = t === 'inspect' ? 'grab' : 'crosshair';

    // If a citizen is ALREADY pinched, immediately cast bless/curse/dome on them and drop them!
    if (state.pinched && state.pinched.citizen && (t === 'bless' || t === 'curse' || t === 'dome')) {
      const c = state.pinched.citizen;
      if (t === 'bless') applyBless(c);
      else if (t === 'curse') applyCurse(c);
      else if (t === 'dome') applyDome(c);
      releasePinched(true);
      return;
    }
    // Otherwise show instant clear feedback on what clicking the map will do!
    const hints = {
      inspect: '🤏 已切換【揪起 / 天使】— 點擊街頭小人偶揪起檢視',
      bless:   '✨ 已裝備【賜予好運】— 輕點單人，或「按住拖曳畫圓」範圍降下好運！',
      curse:   '🌧️ 已裝備【扣運加厄運】— 輕點單人，或「按住拖曳畫圓」範圍降下厄運降壓！',
      dome:    '🔇 已裝備【活橋斷網罩】— 輕點單人，或「按住拖曳畫圓」範圍靜音降壓！',
      smite:   '⚡ 已裝備【神雷驅霧】— 點擊地圖任一處立刻落雷劈散黑霧與巨龍！',
    };
    if (hints[t] && cinema.mode === 'playing') {
      showBanner(hints[t], t === 'dome' ? 'angel' : (t === 'curse' ? 'purple' : 'gold'));
    }
  }
  function rotateCam(deltaRad) {
    cam.targetYaw += deltaRad;
    sfx.rotate();
  }
  function zoomCam(factor) {
    cam.targetZoom = Math.max(0.55, Math.min(2.3, cam.targetZoom * factor));
  }

  let pointerDown = false;
  let pointerButton = -1;
  let pointerMoved = 0;
  const MAX_AOE_R = 7.2; // Tactical block-sized AoE limit (NOT full screen!)
  const aoeDrag = { active: false, tool: null, gx: 0, gy: 0, gr: 0 };

  function applyAoE(tool, gx, gy, gr) {
    if (!state || !state.running) return;
    if (state.aoeCooldown > 0) {
      addFloat(gx, gy, `⏳ 範圍神力冷卻中 (${Math.ceil(state.aoeCooldown)}s)`, '#475569');
      return;
    }
    const targets = state.citizens
      .filter(c => !c.removing && !c.deceased_confirmed && c.eval.tier !== 2 && Math.hypot(c.gx - gx, c.gy - gy) <= gr)
      .slice(0, 8);
    if (!targets.length) {
      addFloat(gx, gy, '範圍內沒有小人偶！', '#64748b');
      return;
    }
    state.aoeCooldown = 6.0;
    const ringCol = tool === 'bless' ? '#22c55e' : (tool === 'curse' ? '#a855f7' : '#0ea5e9');
    state.effects.push({ type: 'ring', gx, gy, r: 16, maxR: gr * V.ISO_SCALE, color: ringCol, life: 0.85, maxLife: 0.85 });
    for (const c of targets) {
      if (tool === 'bless') { state.blessCooldown = 0; applyBless(c); }
      else if (tool === 'curse') applyCurse(c);
      else if (tool === 'dome') applyDome(c);
    }
    const label = tool === 'bless' ? '✨ 範圍賜好運' : (tool === 'curse' ? '🌧️ 範圍加厄運降壓' : '🔇 範圍靜音斷網罩');
    showBanner(`${label}！一次命中 ${targets.length} 位市民！（冷卻 6s）`, tool === 'dome' ? 'angel' : (tool === 'curse' ? 'purple' : 'gold'));
  }

  document.addEventListener('contextmenu', e => {
    if (e.target === canvas) e.preventDefault();
  });
  canvas.addEventListener('mousedown', e => {
    pointerDown = true;
    pointerButton = e.button;
    pointerMoved = 0;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      cam.rotatingDrag = true;
      cam.dragging = false;
      canvas.classList.add('rotating');
    } else if (e.button === 0) {
      if (cinema.mode === 'playing' && state && (state.tool === 'bless' || state.tool === 'curse' || state.tool === 'dome')) {
        // Hold & drag to paint a limited-radius AoE attack circle!
        const iso = screenToIso(e.clientX, e.clientY);
        const g = V.unproject(iso.x, iso.y, cam);
        aoeDrag.active = true;
        aoeDrag.tool = state.tool;
        aoeDrag.gx = g.gx;
        aoeDrag.gy = g.gy;
        aoeDrag.gr = 0;
        cam.dragging = false;
      } else {
        cam.dragging = true;
      }
      cam.rotatingDrag = false;
    }
  });
  window.addEventListener('mouseup', () => {
    if (aoeDrag.active) {
      if (aoeDrag.gr >= 1.15) {
        sfx.init();
        applyAoE(aoeDrag.tool, aoeDrag.gx, aoeDrag.gy, aoeDrag.gr);
      }
      aoeDrag.active = false;
      aoeDrag.gr = 0;
    }
    pointerDown = false;
    cam.dragging = false;
    cam.rotatingDrag = false;
    canvas.classList.remove('dragging', 'rotating');
  });
  window.addEventListener('mousemove', e => {
    mouse.sx = e.clientX; mouse.sy = e.clientY; mouse.active = true;
    const iso = screenToIso(e.clientX, e.clientY); mouse.ix = iso.x; mouse.iy = iso.y;
    if (pointerDown && cinema.mode === 'playing') {
      const dx = e.clientX - cam.lastX, dy = e.clientY - cam.lastY;
      pointerMoved += Math.hypot(dx, dy);
      cam.lastX = e.clientX; cam.lastY = e.clientY;

      if (aoeDrag.active) {
        const g = V.unproject(iso.x, iso.y, cam);
        aoeDrag.gr = Math.min(MAX_AOE_R, Math.hypot(g.gx - aoeDrag.gx, g.gy - aoeDrag.gy));
      } else if (cam.rotatingDrag) {
        // Right-drag / Middle-drag / Shift+Left-drag: immediate smooth 360-degree camera rotation!
        cam.targetYaw += dx * 0.011;
      } else if (cam.dragging && pointerMoved > 4) {
        // Left-drag: intuitive map panning!
        canvas.classList.add('dragging');
        const rx = -dx / (cam.zoom * V.ISO_SCALE);
        const ry = -dy / (cam.zoom * V.ISO_SCALE * V.PITCH_Y);
        const c = Math.cos(-cam.yaw), s = Math.sin(-cam.yaw);
        cam.gx += rx * c - ry * s;
        cam.gy += rx * s + ry * c;
        clampCam();
      }
    }
  });

  // Touch support for Hold-and-Drag AoE (and single-finger pan in inspect mode!)
  canvas.addEventListener('touchstart', e => {
    if (cinema.mode !== 'playing' || !state || e.touches.length !== 1) return;
    const t = e.touches[0];
    pointerDown = true;
    pointerMoved = 0;
    cam.lastX = t.clientX; cam.lastY = t.clientY;
    mouse.sx = t.clientX; mouse.sy = t.clientY; mouse.active = true;
    const iso = screenToIso(t.clientX, t.clientY); mouse.ix = iso.x; mouse.iy = iso.y;
    if (state.tool === 'bless' || state.tool === 'curse' || state.tool === 'dome') {
      e.preventDefault();
      const g = V.unproject(iso.x, iso.y, cam);
      aoeDrag.active = true; aoeDrag.tool = state.tool;
      aoeDrag.gx = g.gx; aoeDrag.gy = g.gy; aoeDrag.gr = 0;
      cam.dragging = false;
    } else {
      cam.dragging = true;
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    if (!pointerDown || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - cam.lastX, dy = t.clientY - cam.lastY;
    pointerMoved += Math.hypot(dx, dy);
    cam.lastX = t.clientX; cam.lastY = t.clientY;
    mouse.sx = t.clientX; mouse.sy = t.clientY;
    const iso = screenToIso(t.clientX, t.clientY); mouse.ix = iso.x; mouse.iy = iso.y;
    if (aoeDrag.active) {
      e.preventDefault();
      const g = V.unproject(iso.x, iso.y, cam);
      aoeDrag.gr = Math.min(MAX_AOE_R, Math.hypot(g.gx - aoeDrag.gx, g.gy - aoeDrag.gy));
    } else if (cam.dragging) {
      e.preventDefault();
      const rx = -dx / (cam.zoom * V.ISO_SCALE);
      const ry = -dy / (cam.zoom * V.ISO_SCALE * V.PITCH_Y);
      const c = Math.cos(-cam.yaw), s = Math.sin(-cam.yaw);
      cam.gx += rx * c - ry * s; cam.gy += rx * s + ry * c;
      clampCam();
    }
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    if (aoeDrag.active && aoeDrag.gr >= 1.15) {
      sfx.init();
      applyAoE(aoeDrag.tool, aoeDrag.gx, aoeDrag.gy, aoeDrag.gr);
    }
    aoeDrag.active = false; aoeDrag.gr = 0;
    pointerDown = false; cam.dragging = false;
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomCam(e.deltaY < 0 ? 1.13 : 0.88); }, { passive: false });

  canvas.addEventListener('click', e => {
    if (cinema.mode !== 'playing') return;
    // Allow slight hand jitter up to 14px so clicks on citizens never get silently eaten!
    if (pointerMoved > 14) return;
    if (!state || !state.running || state.paused || state.judgeTarget || state.satanMeeting) return;
    sfx.init();
    const iso = screenToIso(e.clientX, e.clientY); mouse.ix = iso.x; mouse.iy = iso.y;
    if (state.tool === 'smite') { const g = V.unproject(iso.x, iso.y, cam); applySmite(g.gx, g.gy); return; }
    const hit = findHoveredCitizen();
    if (!hit) {
      if (state.tool !== 'inspect') {
        const g = V.unproject(iso.x, iso.y, cam);
        addFloat(g.gx, g.gy, '👆 請對準街頭小人偶點擊！', '#d97706');
      } else {
        releasePinched(true);
      }
      return;
    }
    if (hit.deceased_confirmed) { addFloat(hit.gx, hit.gy, '🗿 犬安紀念雕像（免審判）', '#b45309'); return; }
    if (hit.eval.tier === 2) { dispatchAngel(hit); return; }
    if (state.tool === 'inspect') pinchCitizen(hit);
    else if (state.tool === 'bless') applyBless(hit);
    else if (state.tool === 'curse') applyCurse(hit);
    else if (state.tool === 'dome') applyDome(hit);
  });

  const onClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };

  if (miniCanvas) {
    miniCanvas.addEventListener('click', e => {
      const rect = miniCanvas.getBoundingClientRect();
      cam.gx = ((e.clientX - rect.left) / rect.width) * V.GRID_W;
      cam.gy = ((e.clientY - rect.top) / rect.height) * V.GRID_H;
      clampCam();
    });
  }

  // Camera Rotation & Zoom Buttons
  onClick('btn-rot-l', () => { sfx.init(); rotateCam(-Math.PI / 2); });
  onClick('btn-rot-r', () => { sfx.init(); rotateCam(Math.PI / 2); });
  onClick('btn-zoom-in', () => zoomCam(1.2));
  onClick('btn-zoom-out', () => zoomCam(0.83));

  // Pinch Panel Action Buttons
  onClick('pinch-judge', () => { if (state.pinched) openJudgeModal(state.pinched.citizen); });
  onClick('pinch-del', () => { if (state.pinched) executeSingleJudgment('del', state.pinched.citizen); });
  onClick('pinch-dome', () => { if (state.pinched) executeSingleJudgment('dome', state.pinched.citizen); });
  onClick('pinch-curse', () => { if (state.pinched) executeSingleJudgment('curse', state.pinched.citizen); });
  onClick('pinch-bless', () => { if (state.pinched) executeSingleJudgment('bless', state.pinched.citizen); });
  onClick('pinch-drop', () => releasePinched(true));

  document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  onClick('btn-summon-satan', () => { if (state && state.running && !state.judgeTarget) { sfx.init(); openSatanMeeting('summoned'); } });
  onClick('btn-call-accept', () => { if (state && state.incomingCall) { sfx.init(); openSatanMeeting('proactive', state.incomingCall.proposal); } });
  onClick('btn-call-ignore', () => { if (!state) return; state.incomingCall = null; threadsPhone.setSatanAlert(''); const sc = document.getElementById('satan-call'); if (sc) sc.classList.remove('open'); });

  // Page Navigation (Intro/Title <-> Game <-> Endings)
  onClick('btn-skip-cinema', () => { sfx.init(); cinema.skipToTitle(); });
  onClick('btn-replay-cinema', () => { sfx.init(); cinema.start(); });
  onClick('btn-start-game', () => {
    window.location.href = 'game.html';
  });
  onClick('btn-back-title', () => {
    window.location.href = 'index.html?title=1';
  });
  onClick('btn-home', () => { cam.gx = 29.5; cam.gy = 27.5; cam.targetZoom = 0.96; });
  onClick('btn-101', () => { cam.gx = 44; cam.gy = 27; cam.targetZoom = 0.72; });
  onClick('btn-eye', () => { if (!state) return; state.showEye = !state.showEye; const el = document.getElementById('btn-eye'); if (el) el.classList.toggle('active', state.showEye); });
  onClick('btn-pause', () => { if (!state) return; state.paused = !state.paused; const el = document.getElementById('btn-pause'); if (el) el.textContent = state.paused ? '▶️ 繼續' : '⏸️ 暫停'; });
  onClick('btn-mute', () => {
    sfx.setMuted(!sfx.muted);
    const el = document.getElementById('btn-mute');
    if (el) el.textContent = sfx.muted ? '🔇 靜音' : '🔊 音效';
  });
  const unlockAudio = () => {
    sfx.init();
    if (PAGE_MODE === 'game' && !sfx.muted && sfx.bgmMode === 'none') {
      sfx.playGameChiptune(false);
    }
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  onClick('btn-judge-close', closeJudgeModal);
  onClick('btn-satan-close', closeSatanMeeting);
  onClick('j-act-del', () => executeSingleJudgment('del'));
  onClick('j-act-dome', () => executeSingleJudgment('dome'));
  onClick('j-act-curse', () => executeSingleJudgment('curse'));
  onClick('j-act-bless', () => executeSingleJudgment('bless'));

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); keys[k] = true;
    if (PAGE_MODE !== 'game') return;
    if (e.key === 'Escape') { closeJudgeModal(); closeSatanMeeting(); releasePinched(true); }
    else if (e.key === 'Tab') { e.preventDefault(); if (state && state.running && !state.judgeTarget) openSatanMeeting('summoned'); }
    else if (k === 'q') rotateCam(-Math.PI / 2);
    else if (k === 'r') rotateCam(Math.PI / 2);
    else if (k === '+' || k === '=') zoomCam(1.18);
    else if (k === '-') zoomCam(0.85);
    else if (k === '1') setTool('inspect');
    else if (k === '2') setTool('bless');
    else if (k === '3') setTool('curse');
    else if (k === '4') setTool('dome');
    else if (k === '5') setTool('smite');
    else if (k === 'e') { const el = document.getElementById('btn-eye'); if (el) el.click(); }
    else if (k === 'm') { const el = document.getElementById('btn-mute'); if (el) el.click(); }
    else if (e.key === 'Home') { const el = document.getElementById('btn-home'); if (el) el.click(); }
    else if (e.key === ' ' && state && state.running && !state.judgeTarget && !state.satanMeeting) { e.preventDefault(); const el = document.getElementById('btn-pause'); if (el) el.click(); }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  V.buildVoxelAtlas();
  window.addEventListener('resize', resize);
  resize();
  resetGame();

  const params = new URLSearchParams(window.location.search);
  if (PAGE_MODE === 'game') {
    cinema.mode = 'playing';
    if (params.get('endless') === '1') state.endless = true;
    sfx.playGameChiptune(false);
  } else {
    if (params.get('title') === '1') cinema.skipToTitle();
    else cinema.start();
  }
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
