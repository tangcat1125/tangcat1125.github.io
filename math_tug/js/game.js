/* 《怪物的數學大拔河賽》主程式
   創意與原出處：https://www.facebook.com/devin2357
   遊戲時間只靠 update(dt) 推進；MT.debug.step(sec) 可快轉（測試用）。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;
  var TEXT = window.MT_TEXT || {};
  var UI = MT.UI;
  var fmt = UI.fmt;

  var CJK_FONT = '"Noto Sans CJK TC","Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
  var SIDES = ['left', 'right'];
  var TEAM = {
    left:  { id: 'left',  dotTeam: 'yellow', label: 0xb45309, xSign: -1, slotYaw:  Math.PI / 2 },
    right: { id: 'right', dotTeam: 'green',  label: 0x15803d, xSign:  1, slotYaw: -Math.PI / 2 }
  };
  var SLOT_SPACING = 1.68, SLOT_FRONT = 2.30, SLOT_Z = 0.7;
  var LINE_SPACING = 1.75, LINE_FRONT = 1.65, LINE_Z = 5.8;
  var ENTER_X = 16.5, WALK_SPEED = 4.8;
  var ROPE_HALF = 9.8;
  var SHIFT_MAX = 1.4;                 // 繩子標記走到終點線時，整組在場上位移的公尺數
  var BOW_SECONDS = 1.2, BOW_COUNT = 3;
  var SALUTE_BOW_SEC = 1.15, SALUTE_SHAKE_SEC = 1.15;
  var END_BOW_SEC = 1.35, END_HANDSHAKE_SEC = 1.65;
  var CD = { ready: 0.9, step: 0.9, go: 0.8 };

  var S = {                            // 遊戲狀態
    phase: 'init', phaseT: 0, paused: false,
    settings: { players: 2, type: 'add_1d', winCells: 10, qLimit: 20, timeLimit: (MT.CONFIG && MT.CONFIG.match && MT.CONFIG.match.timeLimitSec) || 480 },
    match: null, shift: 0, overDelay: 0, bigUntil: 0, streakUntil: 0, wob: 0, wobPhase: 0, titleReady: false,
    ai: { hold: 0, pending: false },
    evoCharge: { left: 0, right: 0 },
    flowLog: [], clock: 0
  };
  var actors = { left: [], right: [] };
  var allActors = [];
  var labels = {};
  var scene, renderer, camera, controls, rig, env, social, tug, ropeMesh, ribbonMesh, clashFx, titleText = null;
  var fpsState = { frames: 0, t0: 0, fps: 0 };

  function $(id) { return document.getElementById(id); }
  function pickLine(arr) { return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : ''; }
  function teamName(side) {
    if (side === 'right' && S.settings.players === 1) return (TEXT.cpu && TEXT.cpu.team_name) || 'CPU';
    var custom = MT.Roster ? MT.Roster.getTeamName(side).trim() : '';
    if (custom) return custom;
    return (TEXT.teams && TEXT.teams[side]) || side;
  }
  function teamColorInfo(side) {
    var tag = MT.Roster ? MT.Roster.getTag(side) : { color: TEAM[side].dotTeam, mark: side === 'left' ? 'star' : 'ring' };
    var c = (MT.Models && MT.Models.HEAD_COLORS && MT.Models.HEAD_COLORS[tag.color]) || { main: TEAM[side].label, css: '#eab308', text: '#a16207' };
    return { colorKey: tag.color, markKey: tag.mark, hex: c.main, css: c.css, text: c.text };
  }
  function names() { return { left: teamName('left'), right: teamName('right') }; }

  /* ---------- 場景 ---------- */
  function makeGroundLabel(text, colorInfo, side) {
    var canvas = document.createElement('canvas');
    var w = 1024, h = 340;
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d');
    var css = colorInfo.css || '#eab308';
    var textCss = colorInfo.text || css;

    function roundRect(x, y, rw, rh, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + rw - r, y); ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r); ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh); ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // 固定在拔河場地上的隊伍方框（不會亂跑；開賽後整隊走進框框就位）
    roundRect(14, 12, w - 28, 224, 34);
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = css;
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 10;
    ctx.strokeStyle = css;
    ctx.stroke();

    roundRect(24, 22, w - 48, 204, 26);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.stroke();

    // 貼地隊名牌（含所選頭頂標籤圖樣）
    var markList = (MT.Models && MT.Models.HEAD_MARKS) || [];
    var markIcon = '';
    for (var mi = 0; mi < markList.length; mi++) if (markList[mi].id === colorInfo.markKey) { markIcon = markList[mi].icon + ' '; break; }
    var fullLabel = markIcon + text;
    var font = '900 62px ' + CJK_FONT;
    ctx.font = font;
    var pw = Math.max(380, Math.min(w - 80, Math.ceil(ctx.measureText(fullLabel).width) + 110));
    var px = (w - pw) / 2, py = 230, ph = 96;
    roundRect(px, py, pw, ph, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = css;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textCss;
    ctx.fillText(fullLabel, w / 2, py + ph / 2 + 2);

    var tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    var mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1
    });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.85), mat);
    mesh.rotation.x = -Math.PI / 2;
    // 固定在拔河場地左右兩側定點（掛在 scene 上，不隨亂跑或拉繩亂飄）
    var fixedCenterX = TEAM[side].xSign * (SLOT_FRONT + 2 * SLOT_SPACING);
    mesh.position.set(fixedCenterX, 0.0135, SLOT_Z + 0.42);
    mesh.renderOrder = 0;
    mesh.name = 'teamGroundLabel_' + side;
    return mesh;
  }

  function setLabel(side) {
    if (labels[side]) { scene.remove(labels[side]); labels[side].geometry.dispose(); labels[side].material.map.dispose(); labels[side].material.dispose(); }
    labels[side] = makeGroundLabel(teamName(side), teamColorInfo(side), side);
    scene.add(labels[side]);
  }

  function addScene() {
    env = MT.Env.build(scene, renderer);

    // 中線與兩側終點線（繩子標記走到哪一條，哪隊就贏）
    function stripe(x, color, h) {
      var s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 3.4), new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 }));
      s.position.set(x, 0.03, SLOT_Z - 0.2); s.receiveShadow = true; scene.add(s);
      if (h) {
        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 8), new THREE.MeshStandardMaterial({ color: 0xe5e7eb }));
        pole.position.set(x, h / 2, SLOT_Z - 1.9); pole.castShadow = true; scene.add(pole);
        var flag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.04), new THREE.MeshStandardMaterial({ color: color }));
        flag.position.set(x + 0.27, h - 0.2, SLOT_Z - 1.9); flag.castShadow = true; scene.add(flag);
      }
    }
    stripe(0, 0xffffff, 0);
    stripe(-SHIFT_MAX, 0xfacc15, 1.6);
    stripe(SHIFT_MAX, 0x16a34a, 1.6);

    tug = new THREE.Group(); tug.name = 'tug'; scene.add(tug);
    ropeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, ROPE_HALF * 2, 12), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7, metalness: 0.08 }));
    ropeMesh.rotation.z = Math.PI / 2; ropeMesh.position.set(0, 0.42, SLOT_Z); ropeMesh.castShadow = true; tug.add(ropeMesh);
    ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
    ribbonMesh.position.set(0, 0.42, SLOT_Z); ribbonMesh.castShadow = true; tug.add(ribbonMesh);
    // M2.2：拉鋸時繩子中央的火花（繩中央標記頂 0.60 m 再往上 0.05 m）
    clashFx = MT.ClashFx.create(tug, { base: [0, 0.65, SLOT_Z] });
  }

  function makeActorInstance(side, i, formId, personalityId) {
    var safeId = ((MT.Models.ENEMY_REGISTRY || {})[formId] || (MT.Models.DRAGON_REGISTRY || {})[formId]) ? formId : 'slime_blue';
    var ci = teamColorInfo(side);
    var a = MT.Models.create(safeId, { team: ci.colorKey, mark: ci.markKey, phase: i * 0.7 + (side === 'left' ? 0 : 1.2), slot: i, side: side });
    a.side = side; a.slot = i; a.formId = safeId; a.root.name = side + '_' + (i + 1);
    a.nav = { sx: 0, sz: 0, tx: 0, tz: 0, yaw: 'camera', delay: 0, moving: false, u: 1, dur: 0.01 };
    if (personalityId && a.setPersonality) a.setPersonality(personalityId);
    return a;
  }

  function swapActorForm(side, slot, formId) {
    MT.Models.ensureLoaded(formId, function (ok) {
      if (!ok) return;
      var old = actors[side] && actors[side][slot];
      if (!old) return;
      var p = old.root.position.clone();
      var ry = old.root.rotation.y;
      var nav = old.nav;
      var pid = old.getPersonality ? old.getPersonality() : null;
      tug.remove(old.root);
      var neu = makeActorInstance(side, slot, formId, pid);
      neu.root.position.copy(p);
      neu.root.rotation.y = ry;
      neu.nav = nav;
      tug.add(neu.root);
      actors[side][slot] = neu;
      var ai = allActors.indexOf(old);
      if (ai >= 0) allActors[ai] = neu;
    });
  }

  function makeActors() {
    SIDES.forEach(function (side) {
      var forms = MT.Roster ? MT.Roster.getForms(side) : ['slime_blue', 'slime_blue', 'slime_blue', 'slime_blue', 'slime_blue'];
      var savedP = MT.Roster ? MT.Roster.getPersonalities(side) : null;
      for (var i = 0; i < 5; i++) {
        var fId = forms[i] || 'slime_blue';
        var a = makeActorInstance(side, i, fId, savedP ? savedP[i] : null);
        a.root.position.set(TEAM[side].xSign * ENTER_X, 0, LINE_Z);
        tug.add(a.root);
        actors[side].push(a); allActors.push(a);
        if (fId !== a.formId) swapActorForm(side, i, fId); // 延後載入記憶中的龍模型
      }
      if (MT.Personality) {
        if (!savedP) {
          var picks = MT.Personality.assignTeam(actors[side]);
          if (MT.Roster) MT.Roster.setPersonalities(side, picks);
        }
        MT.Personality.setTeamMode(actors[side], 'opening');
      }
    });
  }

  function lineupPos(side, i) { return { x: TEAM[side].xSign * (LINE_FRONT + i * LINE_SPACING), z: LINE_Z }; }
  function slotPos(side, i) { return { x: TEAM[side].xSign * (SLOT_FRONT + i * SLOT_SPACING), z: SLOT_Z }; }

  function sendTo(side, i, pos, yaw, delay) {
    var a = actors[side][i], n = a.nav, p = a.root.position;
    n.sx = p.x; n.sz = p.z; n.tx = pos.x; n.tz = pos.z; n.yaw = yaw;
    n.delay = delay || 0; n.u = 0;
    var d = Math.sqrt((n.tx - n.sx) * (n.tx - n.sx) + (n.tz - n.sz) * (n.tz - n.sz));
    n.dur = Math.max(0.01, d / WALK_SPEED);
    n.moving = d > 0.04;
  }
  function sendAll(kind, yaw) {   // kind: 'lineup' | 'slot'
    SIDES.forEach(function (side) {
      for (var i = 0; i < 5; i++) sendTo(side, i, kind === 'slot' ? slotPos(side, i) : lineupPos(side, i), yaw === 'rope' ? TEAM[side].slotYaw : 'camera', i * 0.15);
    });
  }
  function angDiff(a, b) { var d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function moveActors(dt) {
    var all = true;
    allActors.forEach(function (a) {
      var n = a.nav, p = a.root.position, want;
      if (n.delay > 0) { n.delay -= dt; all = false; a.pose.speed = 1; a.pose.hop = 1; return; }
      if (n.moving && n.u < 1) {
        n.u = Math.min(1, n.u + dt / n.dur);
        var e = easeInOutCubic(n.u);
        p.x = n.sx + (n.tx - n.sx) * e;
        p.z = n.sz + (n.tz - n.sz) * e;
        want = Math.atan2(n.tx - n.sx, n.tz - n.sz);
        var vel = n.u < 0.5 ? 12 * n.u * n.u : 12 * (1 - n.u) * (1 - n.u);
        var k = Math.min(1, vel / 3);
        a.pose.speed = 0.8 + 1.1 * k; a.pose.hop = 1 + 1.2 * k;
        if (n.u >= 1) { p.x = n.tx; p.z = n.tz; n.moving = false; a.pose.speed = 1; a.pose.hop = 1; }
        else all = false;
      } else {
        p.x = n.tx; p.z = n.tz; n.moving = false;
        a.pose.speed = 1; a.pose.hop = 1;
        want = (n.yaw === 'camera') ? Math.atan2(camera.position.x - p.x, camera.position.z - p.z) : n.yaw;
      }
      var diff = angDiff(a.root.rotation.y, want), rate = 9 * dt;
      a.root.rotation.y += Math.max(-rate, Math.min(rate, diff));
      if (Math.abs(diff) > 0.05 && !n.moving) all = false;
    });
    return all;
  }

  function updateLabels() {
    // 隊伍貼地框框固定在拔河場左右定點，不再跟著亂跑
  }

  function onTeamStyleChange(side) {
    var ci = teamColorInfo(side);
    if (actors[side]) {
      actors[side].forEach(function (a) { if (a.setHeadTag) a.setHeadTag(ci.colorKey, ci.markKey); });
    }
    setLabel(side);
    UI.setTeamNames(names());
  }

  function flashNotice(text) {
    UI.setHint(text);
    setTimeout(function () {
      if (S.phase === 'setup' || S.phase === 'over' || S.phase === 'title') UI.setHint(null);
    }, 2400);
  }

  function onExportSave() {
    if (!MT.Roster) return;
    var fname = MT.Roster.exportSaveFile();
    flashNotice('💾 已匯出存檔：' + fname);
  }

  function onImportSave(file) {
    if (!MT.Roster) return;
    MT.Roster.importSaveFile(file, function (ok, msg) {
      if (!ok) { alert(msg); return; }
      SIDES.forEach(function (side) {
        var forms = MT.Roster.getForms(side);
        var savedP = MT.Roster.getPersonalities(side);
        for (var i = 0; i < 5; i++) {
          swapActorForm(side, i, forms[i] || 'slime_blue');
          if (savedP && savedP[i] && actors[side][i] && actors[side][i].setPersonality) {
            actors[side][i].setPersonality(savedP[i]);
          }
        }
        onTeamStyleChange(side);
      });
      UI.syncRoster();
      flashNotice('📂 ' + msg);
    });
  }

  /* ---------- 流程 ---------- */
  var matchMusic = null;

  function playMatchMusic(restart) {
    if (!matchMusic) {
      matchMusic = new Audio('audio/Slime_Kingdom_Victory_Lap.mp3');
      matchMusic.loop = true;
      matchMusic.volume = 0.22;
    }
    if (restart) matchMusic.currentTime = 0;
    var playing = matchMusic.play();
    if (playing) playing.catch(function () { /* Audio may be blocked by the browser. */ });
  }

  function setPhase(p) {
    if (p === 'positioning') playMatchMusic(true);
    if ((p === 'courtesy' || p === 'over' || p === 'title' || p === 'setup') && matchMusic) matchMusic.pause();
    S.phase = p; S.phaseT = 0;
    S.flowLog.push({ phase: p, t: +S.clock.toFixed(2) });
  }

  function onSetting(k, v) {
    S.settings[k] = v;
    if (k === 'players') { setLabel('right'); }
    UI.syncSetting(S.settings);
  }

  function enterTitle() {
    setPhase('title');
    UI.setHint(null); UI.setBig(null);
    if (titleText) { scene.remove(titleText.group); titleText.dispose(); }
    var str = (TEXT.title && TEXT.title.title) || '';
    titleText = MT.VoxelText.build(str, window.MT_GLYPHS, { voxel: 0.125, split: 3, depth: 3 });
    titleText.group.position.set(0, 4.0, -2);
    scene.add(titleText.group);
    MT.titleText = titleText;
    UI.showTitle(true);
    if (social && !social.isActive()) social.start();
  }

  function enterSetup() {
    if (S.phase !== 'title') return;
    setPhase('setup');
    UI.showTitle(false);
    if (titleText) titleText.leave();
    UI.showSetup(true);
    UI.syncSetting(S.settings);
    if (social && !social.isActive()) social.start();
  }

  function onTitleAny() { if (S.phase === 'title' && S.phaseT > 0.4) enterSetup(); }

  function startFromSetup() {
    if (S.phase !== 'setup') return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    UI.showMonsterIntro(null);
    if (social) social.stop();
    UI.showSetup(false);
    newMatch();
    setPhase('positioning');
    UI.setHint((TEXT.intro && TEXT.intro.positioning && TEXT.intro.positioning.hint) || '');
    sendAll('slot', 'rope');
  }

  function newMatch() {
    var st = S.settings;
    var forms = MT.Roster ? { left: MT.Roster.getForms('left'), right: MT.Roster.getForms('right') } : null;
    S.match = MT.createMatch({ players: st.players, type: st.type, winCells: st.winCells, qLimit: st.qLimit, timeLimit: st.timeLimit, names: names(), forms: forms, seed: MT.debug && MT.debug.seed != null ? MT.debug.seed : null });
    S.shift = 0; S.wob = 0; S.streakUntil = 0; UI.setStreakMsg(null); if (clashFx) clashFx.reset(); S.ai.hold = 0; S.ai.pending = false;
    S.evoCharge = { left: 0, right: 0 };
    if (MT.Evolve && MT.Evolve.clearPanelPicker) {
      SIDES.forEach(function (sd) { MT.Evolve.clearPanelPicker(sd, UI.getEvoBox(sd)); });
    }
    allActors.forEach(function (a) { a.pose.pull = 0; a.pose.jump = 0; a.pose.hop = 1; a.pose.speed = 1; a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; a.pose.tugging = 0; a.pose.slip = 0; a.pose.stumble = 0; });
    if (MT.Personality) SIDES.forEach(function (side) { MT.Personality.setTeamMode(actors[side], 'opening'); MT.Personality.setTeamMood(actors[side], 'idle', 0); });
    UI.configurePanels(names(), st.players);
    UI.resetPanels();
    var evoNeed = (MT.CONFIG && MT.CONFIG.evolve && MT.CONFIG.evolve.everyCorrect) || 5;
    SIDES.forEach(function (sd) { UI.setEvoProgress(sd, 0, evoNeed); });
    UI.showPanels(true); UI.showRopebar(true);
    UI.setRope(0, S.match.winAbs);
    UI.setPanelBubble('right', st.players === 1 ? (TEXT.cpu && TEXT.cpu.intro) : null);
    UI.showOver(false);
  }

  function beginSalute() {
    setPhase('salute');
    allActors.forEach(function (a) { a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; });
    UI.setHint('兩隊相互敬禮！');
    UI.setBig(null);
  }

  function beginCountdown() {
    setPhase('countdown');
    allActors.forEach(function (a) { a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; });
    UI.setHint((TEXT.intro && TEXT.intro.positioning && TEXT.intro.positioning.ready) || '');
    UI.setBig((TEXT.countdown && TEXT.countdown.ready) || '', 'ready');
  }

  function beginEndCourtesy() {
    setPhase('courtesy');
    S.overDelay = 0;
    UI.setBig(null);
    UI.setStreakMsg(null);
    UI.showMatchClock(false);
    if (clashFx) clashFx.reset();
    if (MT.Evolve && MT.Evolve.clearPanelPicker) {
      SIDES.forEach(function (sd) { MT.Evolve.clearPanelPicker(sd, UI.getEvoBox(sd)); });
    }
    allActors.forEach(function (a) { a.pose.pull = 0; a.pose.jump = 0; a.pose.hop = 1; a.pose.speed = 1; a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; a.pose.tugging = 0; a.pose.slip = 0; a.pose.stumble = 0; });
    // 兩隊隊長走近中央面對面敬禮與握手，其餘隊員也向前靠攏面向對手
    SIDES.forEach(function (side) {
      var xSign = TEAM[side].xSign;
      var yaw = TEAM[side].slotYaw;
      for (var i = 0; i < 5; i++) {
        var pos = (i === 0)
          ? { x: xSign * 0.72, z: SLOT_Z + 0.55 }
          : { x: xSign * (1.85 + (i - 1) * 1.48), z: SLOT_Z + 0.35 };
        sendTo(side, i, pos, yaw, i * 0.06);
      }
      if (MT.Personality) {
        MT.Personality.setTeamMode(actors[side], 'over');
        MT.Personality.setTeamMood(actors[side], 'happy', 0);
      }
    });
    UI.setHint('比賽結束！兩隊相互敬禮！');
  }

  function startPlay() {
    setPhase('play');
    if (MT.Personality) SIDES.forEach(function (side) { MT.Personality.setTeamMode(actors[side], 'play'); MT.Personality.setTeamMood(actors[side], 'idle', 0); });
    UI.setHint(null);
    UI.setBig((TEXT.countdown && TEXT.countdown.go) || '', 'go');
    S.bigUntil = S.clock + CD.go;
    S.match.start();
    handleEvents();
  }

  function onReplay() {
    if (S.phase !== 'over') return;
    if (MT.Cert) MT.Cert.close();
    if (MT.Evolve) MT.Evolve.close();
    newMatch();                          // 乾淨重來：新比賽物件、拉繩回中央、答題框清空
    setPhase('positioning');
    UI.setHint((TEXT.intro && TEXT.intro.positioning && TEXT.intro.positioning.hint) || '');
    sendAll('slot', 'rope');
  }

  function onResetEvolution() {
    if (MT.Roster) MT.Roster.resetEvolution();
    SIDES.forEach(function (side) {
      for (var i = 0; i < 5; i++) swapActorForm(side, i, 'slime_blue');
    });
    UI.setHint('已重置進化，全員回到藍史萊姆！');
    setTimeout(function () { if (S.phase === 'setup') UI.setHint(null); }, 2000);
  }

  function onHome() {
    if (MT.Cert) MT.Cert.close();
    if (MT.Evolve) MT.Evolve.close();
    var reset = confirm('回到首頁時，要一併重置分組名單與進化嗎？\n（按「確定」重置；按「取消」保留並回首頁）');
    if (reset && MT.Roster) {
      MT.Roster.resetAll();
      SIDES.forEach(function (side) {
        for (var i = 0; i < 5; i++) swapActorForm(side, i, 'slime_blue');
        if (MT.Personality) {
          var picks = MT.Personality.assignTeam(actors[side]);
          MT.Roster.setPersonalities(side, picks);
        }
      });
    }
    S.match = null; S.shift = 0; S.wob = 0; S.streakUntil = 0; UI.setStreakMsg(null); if (clashFx) clashFx.reset();
    UI.showOver(false); UI.showPanels(false); UI.showRopebar(false); UI.resetPanels(); UI.showMatchClock(false);
    allActors.forEach(function (a) { a.pose.jump = 0; a.pose.pull = 0; a.pose.hop = 1; a.pose.speed = 1; a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; });
    if (MT.Personality) SIDES.forEach(function (side) { MT.Personality.setTeamMode(actors[side], 'opening'); MT.Personality.setTeamMood(actors[side], 'idle', 0); });
    enterTitle();
  }

  function onShowCert(tab) {
    if (S.match && MT.Cert) MT.Cert.open(S.match, tab || 'cert');
  }

  function onChangeMode() {
    if (S.phase !== 'over') return;
    if (MT.Cert) MT.Cert.close();
    if (MT.Evolve) MT.Evolve.close();
    S.match = null; S.shift = 0; S.wob = 0; S.streakUntil = 0; UI.setStreakMsg(null); if (clashFx) clashFx.reset();
    UI.showOver(false); UI.showPanels(false); UI.showRopebar(false); UI.resetPanels();
    allActors.forEach(function (a) { a.pose.jump = 0; a.pose.pull = 0; a.pose.hop = 1; a.pose.speed = 1; a.pose.bow = 0; a.pose.shake = 0; a.pose.handshake = 0; });
    UI.showMatchClock(false);
    setPhase('setup');
    if (MT.Personality) SIDES.forEach(function (side) { MT.Personality.setTeamMode(actors[side], 'opening'); MT.Personality.setTeamMood(actors[side], 'idle', 0); });
    UI.showSetup(true); UI.syncSetting(S.settings);
    if (social) social.start(); else sendAll('lineup', 'camera');
  }

  function togglePause() {
    if (S.phase !== 'play') return;
    S.paused = !S.paused;
    if (S.paused && matchMusic) matchMusic.pause();
    else if (!S.paused) playMatchMusic(false);
    UI.showPause(S.paused);
  }

  function press(side, key) {
    if (S.phase !== 'play' || S.paused || !S.match) return false;
    return S.match.press(side, key);
  }

  /* ---------- 比賽事件 → 畫面 ---------- */
  function handleEvents() {
    var M = S.match; if (!M) return;
    var evs = M.drainEvents();
    evs.forEach(function (e) {
      var aiSide = M.ai ? M.ai.side : null;
      if (e.type === 'correct') {
        UI.flashPanel(e.side, 'ok', pickLine(TEXT.correct));
        UI.setRope(M.x, M.winAbs);
        var opp = e.side === 'left' ? 'right' : 'left';
        actors[e.side].forEach(function (a) { a.pose.pull = 1; });
        actors[opp].forEach(function (a) { a.pose.stumble = 0.9; });
        if (MT.Personality) {
          MT.Personality.setTeamMood(actors[e.side], 'happy', 1.4);
          MT.Personality.setTeamMood(actors[opp], 'nervous', 0.9);
        }
        // 答題中累積進化充能：每答對 N 題就在該隊答題框開啟即時進化選擇！
        var evoNeed = (MT.CONFIG && MT.CONFIG.evolve && MT.CONFIG.evolve.everyCorrect) || 5;
        S.evoCharge[e.side] = (S.evoCharge[e.side] || 0) + 1;
        if (S.evoCharge[e.side] >= evoNeed && MT.Evolve && MT.Evolve.openInMatchPicker && M.phase === 'play') {
          S.evoCharge[e.side] = 0;
          UI.setEvoProgress(e.side, 0, evoNeed);
          var isAISide = S.settings.players === 1 && e.side === 'right';
          MT.Evolve.openInMatchPicker(UI.getEvoBox(e.side), {
            side: e.side, matchType: S.settings.type, isAI: isAISide
          }, function (res) {
            if (res && res.evolved) {
              swapActorForm(e.side, res.slot, res.formId);
              if (S.match && S.match.teams && S.match.teams[e.side] && S.match.teams[e.side].members[res.slot]) {
                S.match.teams[e.side].members[res.slot].form = res.formId;
              }
              var disp = MT.Roster ? MT.Roster.getDisplayNames(e.side, isAISide) : [];
              var who = (res.slot === 0 ? '隊長 ' : ((res.slot + 1) + '號 ')) + (disp[res.slot] || '');
              UI.setPanelMsg(e.side, '✨ ' + who + ' 進化成 ' + MT.Evolve.formName(res.formId) + '！');
            } else if (res && res.honor) {
              UI.setPanelMsg(e.side, '★ 全員滿階！獲得榮譽章 ×' + res.honor);
            }
          });
        } else {
          UI.setEvoProgress(e.side, S.evoCharge[e.side], evoNeed);
        }
      } else if (e.type === 'wrong') {
        UI.flashPanel(e.side, 'bad', pickLine(TEXT.wrong));
        actors[e.side].forEach(function (a) { a.pose.slip = 1; });
        if (MT.Personality) MT.Personality.setTeamMood(actors[e.side], 'nervous', 1.2);
      } else if (e.type === 'timeout') {
        UI.flashPanel(e.side, 'late', (TEXT.pace && TEXT.pace.timeup) || '');
        actors[e.side].forEach(function (a) { a.pose.slip = 0.85; });
        if (MT.Personality) MT.Personality.setTeamMood(actors[e.side], 'nervous', 1.2);
      } else if (e.type === 'ai_thinking') {
        if (S.ai.hold > 0) S.ai.pending = true; else UI.setPanelBubble(aiSide, pickLine(TEXT.cpu && TEXT.cpu.thinking));
      } else if (e.type === 'ai_correct') {
        UI.setPanelBubble(aiSide, pickLine(TEXT.cpu && TEXT.cpu.correct)); S.ai.hold = 1.2; S.ai.pending = true;
      } else if (e.type === 'ai_wrong') {
        UI.setPanelBubble(aiSide, pickLine(TEXT.cpu && TEXT.cpu.wrong)); S.ai.hold = 1.2; S.ai.pending = true;
      } else if (e.type === 'final_rush') {
        UI.setBig(finalRushCopy(), 'rush');
        S.bigUntil = S.clock + 1.5;
      } else if (e.type === 'streak_burst') {
        streakBanner('burst.banner', e.side, 'burst_' + e.side, 'burst.captain_line');
      } else if (e.type === 'streak_clash') {
        streakBanner('clash.banner', 'both', 'clash');
      } else if (e.type === 'streak_exhausted') {
        streakBanner('exhausted.banner', e.side, 'exhausted');
      } else if (e.type === 'exhaust_recover') {
        var rl = MT.Streak.text(TEXT, 'exhausted.recover_line', e.side, S.settings.players);
        if (rl) UI.flashPanel(e.side, 'ok', rl);
      } else if (e.type === 'win' || e.type === 'draw') {
        S.overDelay = 1.0;
      }
    });
  }

  /* M2.2 橫幅：文案走 MT_TEXT.streak，缺鍵用 MT.Streak 內建備援；captain_line（M2 沒有氣泡）當橫幅副標 */
  function streakBanner(key, side, kind, subKey) {
    var players = S.settings.players;
    var main = MT.Streak.text(TEXT, key, side, players);
    var sub = subKey ? MT.Streak.text(TEXT, subKey, side, players) : '';
    UI.setStreakMsg(main, sub, kind);
    S.streakUntil = S.clock + ((MT.CONFIG.streak && MT.CONFIG.streak.bannerSec) || 1.5);
  }

  /* 依比賽狀態同步角色演出（無狀態、每幀算；非比賽中一律清空）＋拉鋸時繩子視覺晃動 */
  function syncStreakFx(dt) {
    var M = S.match, playing = M && S.phase === 'play';
    var SC = MT.CONFIG.streak || {};
    SIDES.forEach(function (side) {
      var t = playing ? M.teams[side] : null;
      var bursting = !!(t && t.burstT > 0 && !t.exhausted);
      var o = { sweat: bursting, strain: bursting ? (M.clash ? 1.5 : 1) : 0, exhausted: !!(t && t.exhausted) };
      actors[side].forEach(function (a) { a.setStreakFx(o); });
    });
    var amp = (playing && M.clash) ? (SC.clashWobbleAmp || 0) : 0;
    S.wob += (amp - S.wob) * (1 - Math.exp(-dt / 0.15));
    if (S.wob < 1e-4 && amp === 0) S.wob = 0;
    S.wobPhase += dt * (SC.clashWobbleHz || 2.5) * Math.PI * 2;
    return Math.sin(S.wobPhase) * S.wob;
  }

  function renderPanels() {
    var M = S.match; if (!M) return;
    SIDES.forEach(function (side) {
      var t = M.teams[side];
      UI.renderPanel(side, {
        q: (S.phase === 'play' || S.phase === 'over') && t.q ? t.q.text : '',
        buf: t.buffer, correct: t.correct, wrong: t.wrong,
        remain: M.remaining(side), limit: M.opts.qLimit
      });
    });
  }

  function finalRushCopy() {
    var v = TEXT.match && TEXT.match.final_rush;
    if (v == null || v === '') return '最後衝刺！拉力加倍！';
    if (typeof v === 'string') return v;
    if (typeof v === 'object') return v.title || v.text || v.main || v.message || '最後衝刺！拉力加倍！';
    return String(v);
  }

  function drawCopy() {
    var d = TEXT.result_page && TEXT.result_page.draw;
    if (d && typeof d === 'object' && d.title) {
      return {
        title: d.title,
        subtitle: d.subtitle || '',
        left: (d.captain_lines && d.captain_lines.left) || '',
        right: (d.captain_lines && d.captain_lines.right) || ''
      };
    }
    if (typeof d === 'string' && d) return { title: d, subtitle: '', left: '', right: '' };
    return { title: '平手！兩隊一樣強！', subtitle: '', left: '', right: '' };
  }

  function showOver() {
    var M = S.match, sm = M.summary(), st = S.settings, w = M.winner, n = names();
    var isDraw = !!M.draw || w == null;
    if (MT.Roster) MT.Roster.recordMatch(sm, st.type);
    UI.setBig(null);
    UI.showMatchClock(false);

    function renderOverCard(evoLine) {
      var scoreLine = fmt((TEXT.result_page && TEXT.result_page.score_line) || '{left} {lscore} ： {rscore} {right}',
        { left: n.left, lscore: sm.left.correct, rscore: sm.right.correct, right: n.right });
      function line(side) {
        var s = sm[side];
        return n[side] + '：答對 ' + s.correct + ' 題　答錯 ' + s.wrong + ' 次　超時 ' + s.timeouts + ' 題　平均 ' + s.avgSec.toFixed(1) + ' 秒／題';
      }
      if (isDraw) {
        var dc = drawCopy();
        UI.setOver({
          draw: true,
          title: dc.title,
          subtitle: dc.subtitle,
          scoreLine: scoreLine,
          cpuLine: '',
          evoLine: evoLine || '',
          captainLeft: dc.left,
          captainRight: dc.right,
          stats: line('left') + '\n' + line('right')
        });
      } else {
        UI.setOver({
          draw: false,
          title: fmt((TEXT.victory && TEXT.victory.win_title) || '{team}獲勝！', { team: n[w] }),
          subtitle: '',
          scoreLine: scoreLine,
          cpuLine: st.players === 1 ? ((w === 'right') ? (TEXT.cpu && TEXT.cpu.win) : (TEXT.cpu && TEXT.cpu.lose)) : '',
          evoLine: evoLine || '',
          captainLeft: '',
          captainRight: '',
          stats: line('left') + '\n' + line('right')
        });
      }
      UI.showOver(true);
      SIDES.forEach(function (side) {
        if (MT.Personality) {
          MT.Personality.setTeamMode(actors[side], 'over');
          MT.Personality.setTeamMood(actors[side], isDraw ? 'happy' : (side === w ? 'happy' : 'nervous'), 0);
        }
        actors[side].forEach(function (a) {
          if (isDraw) { a.pose.hop = 1; a.pose.speed = 0.8; a.pose.pull = 0; a.pose.bow = 0; }
          else { a.pose.hop = (side === w) ? 7 : 0.6; a.pose.speed = (side === w) ? 1.7 : 0.6; a.pose.pull = 0; a.pose.bow = 0; }
        });
      });
    }

    // 進化已改在答題過程中即時選擇；賽後直接呈現乾淨結算與獎狀入口
    renderOverCard('');
  }

  /* ---------- 每幀更新 ---------- */
  function update(dt) {
    S.clock += dt; S.phaseT += dt;
    var arrived;

    if (S.bigUntil && S.clock >= S.bigUntil) { S.bigUntil = 0; if (S.phase === 'play') UI.setBig(null); }
    if (S.streakUntil && (S.clock >= S.streakUntil || S.phase !== 'play')) { S.streakUntil = 0; UI.setStreakMsg(null); }

    if (titleText) {
      titleText.update(dt);
      if (titleText.gone) { scene.remove(titleText.group); titleText.dispose(); titleText = null; MT.titleText = null; }
    }

    switch (S.phase) {
      case 'enter':
        arrived = moveActors(dt);
        if (arrived && S.phaseT > 0.5) { setPhase('bow'); UI.setHint((TEXT.intro && TEXT.intro.bow && TEXT.intro.bow.hint) || ''); }
        break;
      case 'bow': {
        moveActors(dt);
        var k = S.phaseT / BOW_SECONDS, idx = Math.min(BOW_COUNT - 1, Math.floor(k)), u = k - Math.floor(k);
        var down = u < 0.5 ? u * 2 : (1 - u) * 2;
        var bow = (k >= BOW_COUNT) ? 0 : easeInOutCubic(down);
        allActors.forEach(function (a) { a.pose.bow = bow; });
        var lines = (TEXT.intro && TEXT.intro.bow && TEXT.intro.bow.lines) || [];
        UI.setBig(k < BOW_COUNT ? (lines[idx] || '') : null, 'ready');
        if (k >= BOW_COUNT) { allActors.forEach(function (a) { a.pose.bow = 0; }); UI.setBig(null); enterTitle(); }
        break;
      }
      case 'title':
        if (social && social.isActive()) social.update(dt, camera); else moveActors(dt);
        break;
      case 'setup':
        if (social && social.isActive()) social.update(dt, camera); else moveActors(dt);
        break;
      case 'positioning':
        arrived = moveActors(dt);
        if (arrived && S.phaseT > 0.35) beginSalute();
        break;
      case 'salute': {
        moveActors(dt);
        var st = S.phaseT;
        if (st < SALUTE_BOW_SEC) {
          var u1 = st / SALUTE_BOW_SEC;
          var b1 = easeInOutCubic(u1 < 0.5 ? u1 * 2 : (1 - u1) * 2);
          allActors.forEach(function (a) { a.pose.bow = b1; a.pose.shake = 0; });
        } else if (st < SALUTE_BOW_SEC + SALUTE_SHAKE_SEC) {
          var u2 = (st - SALUTE_BOW_SEC) / SALUTE_SHAKE_SEC;
          var sh = Math.sin(u2 * Math.PI);
          allActors.forEach(function (a) { a.pose.bow = 0; a.pose.shake = sh; });
          UI.setHint('甩甩身體，熱身準備！');
          if (MT.Personality && u2 < 0.15) SIDES.forEach(function (side) { MT.Personality.setTeamMood(actors[side], 'happy', 1.2); });
        } else {
          allActors.forEach(function (a) { a.pose.bow = 0; a.pose.shake = 0; });
          beginCountdown();
        }
        break;
      }
      case 'countdown': {
        moveActors(dt);
        var t = S.phaseT;
        if (t >= CD.ready + CD.step * 3) startPlay();
        else if (t >= CD.ready + CD.step * 2) UI.setBig((TEXT.countdown && TEXT.countdown['1']) || '1');
        else if (t >= CD.ready + CD.step) UI.setBig((TEXT.countdown && TEXT.countdown['2']) || '2');
        else if (t >= CD.ready) { UI.setHint(null); UI.setBig((TEXT.countdown && TEXT.countdown['3']) || '3'); }
        break;
      }
      case 'play':
        if (!S.paused) {
          S.match.update(dt);
          handleEvents();
          if (S.ai.hold > 0) { S.ai.hold -= dt; if (S.ai.hold <= 0 && S.ai.pending && S.match.ai) { S.ai.pending = false; UI.setPanelBubble(S.match.ai.side, pickLine(TEXT.cpu && TEXT.cpu.thinking)); } }
        }
        if (S.match.phase === 'over') { beginEndCourtesy(); }
        break;
      case 'courtesy': {
        moveActors(dt);
        var ct = S.phaseT;
        if (ct < END_BOW_SEC) {
          var eu = Math.max(0, (ct - 0.25) / Math.max(0.1, END_BOW_SEC - 0.25));
          var eb = eu > 0 ? easeInOutCubic(eu < 0.5 ? eu * 2 : (1 - eu) * 2) : 0;
          allActors.forEach(function (a) { a.pose.bow = eb; a.pose.handshake = 0; });
        } else if (ct < END_BOW_SEC + END_HANDSHAKE_SEC) {
          var hu = (ct - END_BOW_SEC) / END_HANDSHAKE_SEC;
          var hs = Math.sin(hu * Math.PI);
          allActors.forEach(function (a) { a.pose.bow = 0; a.pose.handshake = hs; });
          UI.setHint('握手致意，謝謝指教！');
        } else {
          allActors.forEach(function (a) { a.pose.bow = 0; a.pose.handshake = 0; });
          UI.setHint(null);
          setPhase('over');
          showOver();
        }
        break;
      }
      case 'over':
        if (S.overDelay > 0) { S.overDelay -= dt; if (S.overDelay <= 0) showOver(); }
        break;
    }

    // 拉繩位移（演出約 0.25 秒衰減，不改公式；結束致意時回到中央讓兩隊握手）
    var target = (S.match && S.phase !== 'courtesy' && S.phase !== 'over') ? (S.match.x / S.match.winAbs) * SHIFT_MAX : 0;
    S.shift += (target - S.shift) * (1 - Math.exp(-dt / 0.12));
    S.wobX = syncStreakFx(dt);                 // 僅視覺：晃動只加在 tug 的畫面位置，match.x（勝負用）不受影響
    var activePlay = (S.phase === 'play' && !S.paused);
    var tugMicro = activePlay ? Math.sin(S.clock * 9.5) * 0.035 : 0;
    tug.position.x = S.shift + S.wobX + tugMicro;
    if (ropeMesh && ribbonMesh) {
      var ropeVib = activePlay ? Math.sin(S.clock * 26) * 0.012 : 0;
      ropeMesh.position.y = 0.42 + ropeVib;
      ribbonMesh.position.y = 0.42 + ropeVib;
      ribbonMesh.rotation.z = activePlay ? Math.sin(S.clock * 11) * 0.12 : 0;
    }
    var targetTug = activePlay ? 1 : 0;
    allActors.forEach(function (a) {
      a.pose.tugging += (targetTug - (a.pose.tugging || 0)) * (1 - Math.exp(-dt / 0.14));
      a.pose.pull = Math.max(0, a.pose.pull - dt / 0.65);
      a.pose.slip = Math.max(0, (a.pose.slip || 0) - dt / 0.65);
      a.pose.stumble = Math.max(0, (a.pose.stumble || 0) - dt / 0.55);
    });
    updateLabels();
    renderPanels();
    if (S.phase === 'play' && S.match) UI.setMatchClock(S.match.matchRemaining(), S.match.opts.timeLimit, S.match.finalRush);
    else UI.showMatchClock(false);
  }

  /* ---------- 啟動 ---------- */
  function init() {
    var stage = $('stage');
    if (!THREE || !THREE.WebGLRenderer || !THREE.OrbitControls) throw new Error('Three.js r170 或 OrbitControls 未正確掛上 window.THREE');

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    if (THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ec8ee);
    scene.fog = new THREE.Fog(0x8ec8ee, 38, 80);

    rig = MT.createCamera(renderer);
    camera = rig.camera; controls = rig.controls;

    UI.build($('ui'), {
      onTitleAny: onTitleAny, onSetting: onSetting, onStart: startFromSetup,
      onKey: function (side, key) { press(side, key); },
      onReplay: onReplay, onChangeMode: onChangeMode, onHome: onHome,
      onShowCert: onShowCert, onResetEvolution: onResetEvolution,
      onTeamStyleChange: onTeamStyleChange, onExportSave: onExportSave, onImportSave: onImportSave
    });

    addScene();
    makeActors();
    if (MT.Social) social = MT.Social.create(allActors, function (a) { return lineupPos(a.side, a.slot); });
    setLabel('left'); setLabel('right');

    // 開場決定遊戲前（title／setup）：點擊場上任何一隻怪物，顯示牠的能力、體重與個性自我介紹
    var raycaster = new THREE.Raycaster();
    var ptr = new THREE.Vector2();
    var downXY = null;
    renderer.domElement.addEventListener('pointerdown', function (ev) {
      downXY = { x: ev.clientX, y: ev.clientY };
    });
    renderer.domElement.addEventListener('pointerup', function (ev) {
      if (!downXY) return;
      var dx = ev.clientX - downXY.x, dy = ev.clientY - downXY.y;
      downXY = null;
      if (dx * dx + dy * dy > 36) return;   // 拖曳旋轉鏡頭不觸發點擊
      if (S.phase !== 'title' && S.phase !== 'setup') return;
      var rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      var roots = allActors.map(function (a) { return a.root; });
      var hits = raycaster.intersectObjects(roots, true);
      if (!hits.length) return;
      var obj = hits[0].object;
      var picked = null;
      while (obj && !picked) {
        for (var k = 0; k < allActors.length; k++) if (allActors[k].root === obj) { picked = allActors[k]; break; }
        obj = obj.parent;
      }
      if (!picked) return;
      // 讓被點到的怪物開心跳一下、面向鏡頭並自我介紹
      picked.pose.hop = 3.2;
      setTimeout(function () { if (S.phase === 'title' || S.phase === 'setup') picked.pose.hop = 1; }, 750);
      if (picked.setPersonalityMood) picked.setPersonalityMood('happy', 2.2);
      var p = picked.root.position;
      picked.root.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);

      var isAI = S.settings.players === 1 && picked.side === 'right';
      var dispNames = MT.Roster ? MT.Roster.getDisplayNames(picked.side, isAI) : [];
      var stuName = dispNames[picked.slot] || ('隊員 ' + (picked.slot + 1));
      var role = picked.slot === 0 ? '隊長' : ((picked.slot + 1) + ' 號');
      var formId = picked.formId || 'slime_blue';
      var monName = (MT.Evolve && MT.Evolve.formName(formId)) || formId;
      var stObj = (window.MT_STATS && window.MT_STATS.forms && window.MT_STATS.forms[formId]) || { power: 1.0, weight: 1.0 };
      var pid = picked.getPersonality ? picked.getPersonality() : 'cute';
      var pData = (TEXT.personalities && TEXT.personalities[pid]) || {
        name: (MT.Personality && MT.Personality.NAMES && MT.Personality.NAMES[pid]) || '活潑',
        badge: '✨ 個性',
        desc: '',
        intro: '你好！我是{name}（{monster}），力量 {power}、體重 {weight}！'
      };
      var speech = fmt(pData.intro, {
        name: stuName, monster: monName,
        power: stObj.power.toFixed(2), weight: stObj.weight.toFixed(2)
      });
      UI.showMonsterIntro({
        title: teamName(picked.side) + '　' + role + ' ' + stuName + '（' + monName + '）',
        pills: [
          { cls: 'pow', text: '💪 力量 ' + stObj.power.toFixed(2) },
          { cls: 'wgt', text: '⚖️ 體重 ' + stObj.weight.toFixed(2) },
          { cls: 'per', text: pData.badge || ('✨ ' + pData.name) }
        ],
        speech: '「' + speech + '」',
        desc: pData.desc || ''
      });
    });

    window.addEventListener('resize', function () { renderer.setSize(window.innerWidth, window.innerHeight); });
    MT.Input.install(function () { return { active: S.phase === 'play' && !S.paused, single: S.settings.players === 1 }; }, press);
    window.addEventListener('keydown', function (ev) {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (S.phase === 'title' && ev.code !== 'KeyR' && !/^(Shift|Control|Alt|Meta|Caps|F\d)/.test(ev.code)) { onTitleAny(); return; }
      if (ev.code === 'KeyP' || ev.code === 'Escape') { if (S.phase === 'play') { ev.preventDefault(); togglePause(); } }
    });

    // 開場：怪物從兩側走上台
    sendAll('lineup', 'camera');
    setPhase('enter');
    UI.setHint((TEXT.intro && TEXT.intro.bow && TEXT.intro.bow.hint) || '');

    var last = performance.now();
    fpsState.t0 = last;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      update(dt);
      var t = now * 0.001;
      var vh = renderer.domElement.clientHeight || window.innerHeight;
      controls.update();
      if (env) env.update(dt, t);
      for (var i = 0; i < allActors.length; i++) { allActors[i].animate(t); allActors[i].updateDot(camera, vh); }
      clashFx.update(dt, !!(S.phase === 'play' && S.match && S.match.clash), camera, vh);     // 拉鋸火花（視覺；用真時間）
      renderer.render(scene, camera);
      fpsState.frames++;
      var el = now - fpsState.t0;
      if (el >= 1000) { fpsState.fps = fpsState.frames * 1000 / el; fpsState.frames = 0; fpsState.t0 = now; }
    }
    requestAnimationFrame(frame);

    MT.scene = scene; MT.renderer = renderer; MT.camera = camera; MT.controls = controls;
    MT.env = env;
    MT.clashFx = clashFx;
    MT.actors = allActors; MT.actorsBySide = actors; MT.state = S;
    MT.resetCamera = rig.reset; MT.getCameraState = rig.getState; MT.defaultCameraState = rig.defaultState;
    MT.getFps = function () { return fpsState.fps; };
    MT.measureFps = function (ms) {
      ms = ms || 3000;
      return new Promise(function (resolve) {
        var n = 0, t0 = performance.now();
        (function step(now) { n++; if (now - t0 >= ms) resolve({ frames: n, ms: now - t0, fps: n / ((now - t0) / 1000) }); else requestAnimationFrame(step); })(t0);
      });
    };
    MT.debug = MT.debug || {};
    MT.debug.step = function (sec, dt) { dt = dt || 0.05; var n = Math.round(sec / dt); for (var i = 0; i < n; i++) update(dt); };
    MT.debug.getMatch = function () { return S.match; };
    MT.debug.setSetting = function (k, v) { onSetting(k, v); };
    MT.debug.phase = function () { return S.phase; };
    MT.debug.press = press;
    MT.debug.toSetup = function () { if (S.phase === 'title') enterSetup(); };
    MT.ready = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window.MT = window.MT || {});
