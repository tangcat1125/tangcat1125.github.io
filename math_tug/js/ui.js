/* DOM 介面：標題畫面、設定框、左下／右下答題框（含螢幕數字鍵）、繩子條、倒數、勝利畫面。
   全部用 div／button 手刻，沒有 <input>，所以不會搶鍵盤焦點。 */
(function (MT) {
  'use strict';
  var TEXT = window.MT_TEXT || {};
  var $ = {};   // 元件參照

  /* 程式內建的介面用字（文案檔沒有的幾條；之後請呆呆補進 text.json） */
  var UI_TEXT = {
    keysLeft: '數字列 0–9　Enter 送出　Backspace 刪除',
    keysRight: '數字鍵盤 0–9　Enter（數字鍵盤）送出　. 刪除',
    keysSingle: '數字列或數字鍵盤 0–9　Enter 送出　Backspace 或 . 刪除',
    qLimitLabel: '每題時限',
    seconds: '{n} 秒',
    noLimit: '不限時',
    correct: '答對 {n}',
    wrong: '答錯 {n}',
    aiNoKeys: '電腦隊自己作答',
    camHint: '左鍵／右鍵旋轉　滾輪縮放　中鍵平移　R 重設視角　P／Esc 暫停',
    resumeHint: '按 P 或 Esc 繼續',
    keysTitle: '鍵盤分工'
  };

  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function path(obj, p) { return p.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }

  function show(e, on) { e.classList.toggle('hidden', !on); }

  /* 螢幕數字鍵：pointerdown 即送出（不等 click），每個指頭各自獨立，多點觸控不互搶。 */
  function buildKeypad(side, onKey) {
    var pad = el('div', 'kp');
    var order = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'back', '0', 'enter'];
    var label = { back: '\u232b', enter: '\u21b5' };
    order.forEach(function (k) {
      var b = el('div', 'key' + (k === 'enter' ? ' ok' : (k === 'back' ? ' del' : '')), label[k] || k);
      b.setAttribute('data-k', k);
      b.setAttribute('role', 'button');
      b.setAttribute('aria-label', k);
      pad.appendChild(b);
    });
    var down = {};          // pointerId → 被按住的鍵（只用來加／拿掉亮起的樣式）
    pad.addEventListener('pointerdown', function (ev) {
      var t = ev.target.closest ? ev.target.closest('.key') : null;
      if (!t) return;
      ev.preventDefault();
      down[ev.pointerId] = t;
      t.classList.add('active');
      onKey(side, t.getAttribute('data-k'));
    });
    function up(ev) {
      var t = down[ev.pointerId];
      if (t) { t.classList.remove('active'); delete down[ev.pointerId]; }
    }
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('pointerleave', up);
    pad.addEventListener('mousedown', function (ev) { ev.preventDefault(); });     // 不要拿走焦點
    pad.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    return pad;
  }

  function buildPanel(side, onKey) {
    var p = el('div', 'panel ' + side + ' hidden');
    p.id = 'panel-' + side;
    var head = el('div', 'ph');
    var dot = el('span', 'pdot');
    var mark = el('img', 'aimark hidden'); mark.src = 'assets/ui/icon_ai_mark.webp'; mark.alt = '';
    var name = el('span', 'pname');
    var aiTitle = el('img', 'aititle hidden'); aiTitle.src = 'assets/ui/icon_ai.webp'; aiTitle.alt = '';
    var score = el('span', 'pscore');
    head.appendChild(dot); head.appendChild(mark); head.appendChild(name); head.appendChild(aiTitle); head.appendChild(score);
    var q = el('div', 'pq', '');
    var buf = el('div', 'pbuf', '');
    var bar = el('div', 'pbar'); var fill = el('i'); bar.appendChild(fill);
    var msg = el('div', 'pmsg', '');
    var evoProg = el('div', 'pevo-prog', '');
    var evoBox = el('div', 'pevo hidden');
    var bubble = el('div', 'pbubble hidden', '');
    var kp = buildKeypad(side, onKey);
    var keys = el('div', 'pkeys', '');
    p.appendChild(head); p.appendChild(q); p.appendChild(buf); p.appendChild(bar); p.appendChild(msg);
    p.appendChild(evoProg); p.appendChild(evoBox); p.appendChild(bubble);
    p.appendChild(kp); p.appendChild(keys);
    $['panel_' + side] = { root: p, name: name, score: score, q: q, buf: buf, fill: fill, msg: msg, evoProg: evoProg, evoBox: evoBox, bubble: bubble, kp: kp, keys: keys, dot: dot, mark: mark, aiTitle: aiTitle };
    return p;
  }

  function build(root, handlers) {
    var tx = TEXT;
    var title = (tx.title && tx.title.title) || '';
    if (title) document.title = title;

    // 頂端：繩子條
    var rb = el('div', 'ropebar hidden'); rb.id = 'ropebar';
    var rbl = el('span', 'rb-name L'), rbr = el('span', 'rb-name R');
    var rbmark = el('img', 'aimark hidden'); rbmark.src = 'assets/ui/icon_ai_mark.webp'; rbmark.alt = '';
    var track = el('div', 'rb-track'); var mid = el('i', 'rb-mid'); var mark = el('b', 'rb-mark');
    track.appendChild(mid); track.appendChild(mark);
    rb.appendChild(rbl); rb.appendChild(track); rb.appendChild(rbmark); rb.appendChild(rbr);
    $.ropebar = { root: rb, left: rbl, right: rbr, mark: mark, aimark: rbmark };
    root.appendChild(rb);
    var clock = el('div', 'matchclock hidden'); clock.id = 'matchclock'; clock.setAttribute('role', 'timer');
    $.clock = clock; root.appendChild(clock);

    // 氣泡／提示條（鞠躬、就位、倒數用）
    var hint = el('div', 'hintbar hidden'); hint.id = 'hintbar';
    $.hint = hint; root.appendChild(hint);
    var big = el('div', 'bigmsg hidden'); big.id = 'bigmsg';
    $.big = big; root.appendChild(big);
    // M2.2：連對爆發／拉鋸／脫力橫幅（pointer-events:none，不擋輸入）
    var smsg = el('div', 'streakmsg hidden'); smsg.id = 'streakmsg'; smsg.setAttribute('aria-live', 'polite');
    var smain = el('div', 'sm-main'), ssub = el('div', 'sm-sub');
    smsg.appendChild(smain); smsg.appendChild(ssub);
    $.streakmsg = smsg; $.streakmain = smain; $.streaksub = ssub; root.appendChild(smsg);

    // 鏡頭操作提示（右上角小字）
    var cam = el('div', 'camhint', UI_TEXT.camHint); root.appendChild(cam); $.camhint = cam;

    // 標題畫面
    var ts = el('div', 'screen titlescreen hidden'); ts.id = 'screen-title';
    var h1 = el('h1', 'sr', (tx.intro && tx.intro.title_screen && tx.intro.title_screen.title) || title);
    var tag = el('p', 'tagline', (tx.title && tx.title.tagline) || '');
    var press = el('p', 'press', (tx.intro && tx.intro.title_screen && tx.intro.title_screen.press_any) || '');
    var creditUrl = (tx.intro && tx.intro.title_screen && tx.intro.title_screen.credit_url) || 'https://www.facebook.com/devin2357';
    var creditLabel = (tx.intro && tx.intro.title_screen && tx.intro.title_screen.credit_label) || '創意來源：';
    var credit = el('p', 'credit');
    credit.appendChild(document.createTextNode(creditLabel));
    var creditLink = document.createElement('a');
    creditLink.href = creditUrl;
    creditLink.target = '_blank';
    creditLink.rel = 'noopener noreferrer';
    creditLink.textContent = creditUrl;
    creditLink.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    creditLink.addEventListener('click', function (ev) { ev.stopPropagation(); });
    credit.appendChild(creditLink);
    ts.appendChild(h1); ts.appendChild(tag); ts.appendChild(press); ts.appendChild(credit);
    $.title = ts; root.appendChild(ts);
    ts.addEventListener('pointerdown', function () { handlers.onTitleAny(); });

    // 設定框
    root.appendChild(buildSetup(handlers));

    // 左下／右下答題框
    root.appendChild(buildPanel('left', handlers.onKey));
    root.appendChild(buildPanel('right', handlers.onKey));

    // 勝利畫面
    root.appendChild(buildOver(handlers));

    // 暫停
    var pz = el('div', 'screen pausescreen hidden'); pz.id = 'screen-pause';
    pz.appendChild(el('h2', null, (tx.countdown && tx.countdown.pause) || ''));
    pz.appendChild(el('p', null, UI_TEXT.resumeHint));
    $.pause = pz; root.appendChild(pz);

    // 開場點擊場上怪物自我介紹卡（能力、體重、個性）
    var mc = el('div', 'monster-intro hidden'); mc.id = 'monster-intro';
    var mHead = el('div', 'mi-head');
    $.miTitle = el('div', 'mi-title', '');
    var mClose = el('button', 'mi-close', '×'); mClose.type = 'button';
    mClose.addEventListener('click', function () { show(mc, false); });
    mHead.appendChild($.miTitle); mHead.appendChild(mClose);
    $.miPills = el('div', 'mi-pills');
    $.miSpeech = el('div', 'mi-speech', '');
    $.miDesc = el('div', 'mi-desc', '');
    mc.appendChild(mHead); mc.appendChild($.miPills); mc.appendChild($.miSpeech); mc.appendChild($.miDesc);
    $.monsterIntro = mc;
    root.appendChild(mc);
  }

  function buildSetup(handlers) {
    var ms = TEXT.mode_select || {};
    var card = el('div', 'screen setup hidden'); card.id = 'screen-setup';
    card.appendChild(el('h2', null, ms.setup_title || ''));
    $.setupWatch = el('p', 'watch', (TEXT.intro && TEXT.intro.setup && TEXT.intro.setup.watching) || '');
    card.appendChild(el('div', 'setup-sub')); card.lastChild.appendChild($.setupWatch);

    // 參賽組數
    var rowP = el('div', 'row'); rowP.appendChild(el('span', 'lab', path(ms, 'players.label') || ''));
    $.optPlayers = {};
    [['1', path(ms, 'players.one.button')], ['2', path(ms, 'players.two.button')]].forEach(function (o) {
      var b = el('button', 'opt', o[1]); b.setAttribute('data-v', o[0]); b.type = 'button';
      b.addEventListener('click', function () { handlers.onSetting('players', parseInt(o[0], 10)); });
      $.optPlayers[o[0]] = b; rowP.appendChild(b);
    });
    card.appendChild(rowP);

    // 題型
    var rowT = el('div', 'row col'); rowT.appendChild(el('span', 'lab', ms.operation_label || ''));
    var groups = el('div', 'groups');
    $.optType = {};
    function addGroup(label, ids, names) {
      var g = el('div', 'grp'); g.appendChild(el('span', 'glab', label));
      ids.forEach(function (id, i) {
        var b = el('button', 'opt', names[i]); b.type = 'button'; b.setAttribute('data-v', id);
        b.addEventListener('click', function () { handlers.onSetting('type', id); });
        $.optType[id] = b; g.appendChild(b);
      });
      groups.appendChild(g);
    }
    var ops = ms.operations || {};
    var as = (ops.add_sub && ops.add_sub.modes) || {}, mu = (ops.mul && ops.mul.modes) || {};
    var asIds = Object.keys(as), muIds = Object.keys(mu);
    addGroup((ops.add_sub && ops.add_sub.button) || '', asIds, asIds.map(function (k) { return as[k].button; }));
    addGroup((ops.mul && ops.mul.button) || '', muIds, muIds.map(function (k) { return mu[k].button; }));
    addGroup('', ['mix'], [(ops.mix && ops.mix.button) || '']);
    rowT.appendChild(groups);
    card.appendChild(rowT);
    $.typeDesc = el('div', 'typedesc', ''); card.appendChild($.typeDesc);
    $.modeDesc = { add_sub: as, mul: mu, mix: { mix: ops.mix || {} } };

    // 獲勝距離
    var rowW = el('div', 'row'); rowW.appendChild(el('span', 'lab', path(ms, 'options.win_distance') || ''));
    $.optWin = {};
    [6, 8, 10, 12].forEach(function (n) {
      var b = el('button', 'opt small', n + ' ' + (path(ms, 'options.distance_unit') || '')); b.type = 'button';
      b.addEventListener('click', function () { handlers.onSetting('winCells', n); });
      $.optWin[n] = b; rowW.appendChild(b);
    });
    card.appendChild(rowW);

    // 每題時限
    var rowQ = el('div', 'row'); rowQ.appendChild(el('span', 'lab', UI_TEXT.qLimitLabel));
    $.optQ = {};
    [10, 20, 30, 0].forEach(function (n) {
      var b = el('button', 'opt small', n ? fmt(UI_TEXT.seconds, { n: n }) : UI_TEXT.noLimit); b.type = 'button';
      b.addEventListener('click', function () { handlers.onSetting('qLimit', n); });
      $.optQ[n] = b; rowQ.appendChild(b);
    });
    card.appendChild(rowQ);

    // 整場比賽時限（文案：mode_select.options.match_time／no_limit／match_time_unit）
    var rowL = el('div', 'row');
    rowL.appendChild(el('span', 'lab', path(ms, 'options.match_time') || '比賽時間'));
    $.optTime = {};
    var timeOpts = (MT.CONFIG && MT.CONFIG.match && MT.CONFIG.match.timeOptions) || [300, 480, 600, 0];
    var unit = path(ms, 'options.match_time_unit') || '分鐘';
    var noLim = path(ms, 'options.no_limit') || UI_TEXT.noLimit;
    timeOpts.forEach(function (n) {
      var label = n ? ((n / 60) + ' ' + unit) : noLim;
      var b = el('button', 'opt small', label); b.type = 'button'; b.setAttribute('data-v', String(n));
      b.addEventListener('click', function () { handlers.onSetting('timeLimit', n); });
      $.optTime[n] = b; rowL.appendChild(b);
    });
    card.appendChild(rowL);

    // 分組名單、自訂頭頂標籤與存檔／讀檔（直接做在設定框內）
    var rBox = el('div', 'roster-box');
    var rHead = el('div', 'roster-head');
    rHead.appendChild(el('span', 'lab', '名單與標籤'));
    var rWarn = el('span', 'roster-warn', '');
    $.rosterWarn = rWarn;
    var rTools = el('div', 'roster-tools');

    var btnSave = el('button', 'opt small savebtn', '💾 存檔'); btnSave.type = 'button';
    btnSave.addEventListener('click', function () {
      if (handlers.onExportSave) handlers.onExportSave();
    });
    var fileInp = document.createElement('input');
    fileInp.type = 'file'; fileInp.accept = '.json,application/json'; fileInp.className = 'hidden';
    fileInp.addEventListener('change', function () {
      if (fileInp.files && fileInp.files[0] && handlers.onImportSave) {
        handlers.onImportSave(fileInp.files[0]);
      }
      fileInp.value = '';
    });
    var btnLoad = el('button', 'opt small loadbtn', '📂 讀取存檔'); btnLoad.type = 'button';
    btnLoad.addEventListener('click', function () { fileInp.click(); });

    var btnClr = el('button', 'opt small', '清除名單'); btnClr.type = 'button';
    btnClr.addEventListener('click', function () {
      if (MT.Roster) MT.Roster.clearNames();
      UI.syncRoster();
    });
    var btnRst = el('button', 'opt small warn', '重置進化'); btnRst.type = 'button';
    btnRst.addEventListener('click', function () {
      if (confirm('確定要重置進化嗎？兩隊怪物都會變回藍史萊姆，名單會保留。')) {
        if (handlers.onResetEvolution) handlers.onResetEvolution();
      }
    });
    rTools.appendChild(btnSave); rTools.appendChild(btnLoad); rTools.appendChild(fileInp);
    rTools.appendChild(btnClr); rTools.appendChild(btnRst);
    rHead.appendChild(rWarn); rHead.appendChild(rTools);
    rBox.appendChild(rHead);

    $.rosterInputs = { left: [], right: [] };
    $.teamNameInputs = {};
    $.tagColorBtns = { left: {}, right: {} };
    $.tagMarkBtns = { left: {}, right: {} };
    $.rosterRowRight = null;
    var colorMap = (MT.Models && MT.Models.HEAD_COLORS) || {};
    var colorKeys = Object.keys(colorMap);
    var markList = (MT.Models && MT.Models.HEAD_MARKS) || [];

    ['left', 'right'].forEach(function (side) {
      var wrap = el('div', 'roster-team-wrap ' + side);
      if (side === 'right') $.rosterRowRight = wrap;

      // 隊名＋頭頂標籤顏色與圖樣選擇列
      var tagRow = el('div', 'tag-row');
      var tInp = document.createElement('input');
      tInp.type = 'text'; tInp.className = 'team-name-inp ' + side; tInp.maxLength = 8;
      tInp.placeholder = side === 'left' ? '黃點點隊' : '綠點點隊';
      tInp.addEventListener('input', function () {
        if (MT.Roster) MT.Roster.setTeamName(side, tInp.value);
        if (handlers.onTeamStyleChange) handlers.onTeamStyleChange(side);
      });
      $.teamNameInputs[side] = tInp;
      tagRow.appendChild(tInp);

      var swWrap = el('div', 'tag-swatches');
      colorKeys.forEach(function (ck) {
        var b = el('button', 'tag-dot'); b.type = 'button';
        b.style.background = colorMap[ck].css;
        b.title = colorMap[ck].name;
        b.addEventListener('click', function () {
          if (MT.Roster) MT.Roster.setTag(side, ck, null);
          UI.syncRoster();
          if (handlers.onTeamStyleChange) handlers.onTeamStyleChange(side);
        });
        $.tagColorBtns[side][ck] = b;
        swWrap.appendChild(b);
      });
      tagRow.appendChild(swWrap);

      var mkWrap = el('div', 'tag-marks');
      markList.forEach(function (mk) {
        var b = el('button', 'tag-mk', mk.icon); b.type = 'button';
        b.title = mk.name;
        b.addEventListener('click', function () {
          if (MT.Roster) MT.Roster.setTag(side, null, mk.id);
          UI.syncRoster();
          if (handlers.onTeamStyleChange) handlers.onTeamStyleChange(side);
        });
        $.tagMarkBtns[side][mk.id] = b;
        mkWrap.appendChild(b);
      });
      tagRow.appendChild(mkWrap);
      wrap.appendChild(tagRow);

      // 5 位隊員名字
      var trow = el('div', 'roster-team ' + side);
      var inps = el('div', 'roster-inputs');
      var aliases = (MT.Roster && MT.Roster.ALIASES && MT.Roster.ALIASES[side]) || [];
      for (var i = 0; i < 5; i++) {
        (function (idx) {
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'roster-inp';
          inp.maxLength = 6;
          inp.placeholder = (idx === 0 ? '隊長:' : (idx + 1) + ':') + (aliases[idx] || ('隊員' + (idx + 1)));
          inp.addEventListener('input', function () {
            if (MT.Roster) MT.Roster.setRawName(side, idx, inp.value);
            UI.updateRosterWarn();
          });
          $.rosterInputs[side].push(inp);
          inps.appendChild(inp);
        })(i);
      }
      trow.appendChild(inps);
      wrap.appendChild(trow);
      rBox.appendChild(wrap);
    });
    card.appendChild(rBox);

    // 鍵位說明
    var kh = el('div', 'keyhelp');
    kh.appendChild(el('b', null, UI_TEXT.keysTitle + '：'));
    $.keyhelp = el('span', null, ''); kh.appendChild($.keyhelp);
    card.appendChild(kh);

    var go = el('button', 'startbtn', (TEXT.intro && TEXT.intro.setup && TEXT.intro.setup.start_button) || ms.start_button || ''); go.type = 'button'; go.id = 'btn-start';
    go.addEventListener('click', function () { handlers.onStart(); });
    card.appendChild(go);
    $.setup = card;
    return card;
  }

  function buildOver(handlers) {
    var o = el('div', 'screen over hidden'); o.id = 'screen-over';
    $.overTitle = el('h2'); $.overScore = el('div', 'score'); $.overLine = el('div', 'cpuline'); $.overEvo = el('div', 'evoline'); $.overStats = el('div', 'stats');
    var row = el('div', 'btns');
    var certBtn = el('button', 'opt certbtn', '🏆 榮譽獎狀'); certBtn.type = 'button'; certBtn.id = 'btn-cert';
    certBtn.addEventListener('click', function () { if (handlers.onShowCert) handlers.onShowCert('cert'); });
    var histBtn = el('button', 'opt histbtn', '📋 作答歷程'); histBtn.type = 'button'; histBtn.id = 'btn-hist';
    histBtn.addEventListener('click', function () { if (handlers.onShowCert) handlers.onShowCert('history'); });
    var saveBtn = el('button', 'opt savebtn', '💾 存檔'); saveBtn.type = 'button'; saveBtn.id = 'btn-over-save';
    saveBtn.addEventListener('click', function () { if (handlers.onExportSave) handlers.onExportSave(); });
    var rp = el('button', 'startbtn', (TEXT.result_page && TEXT.result_page.replay) || '再來一場'); rp.type = 'button'; rp.id = 'btn-replay';
    rp.addEventListener('click', function () { handlers.onReplay(); });
    var cm = el('button', 'opt', (TEXT.result_page && TEXT.result_page.change_mode) || '換個模式'); cm.type = 'button'; cm.id = 'btn-change';
    cm.addEventListener('click', function () { handlers.onChangeMode(); });
    var hm = el('button', 'opt', (TEXT.result_page && TEXT.result_page.home) || '回到首頁'); hm.type = 'button'; hm.id = 'btn-home';
    hm.addEventListener('click', function () { if (handlers.onHome) handlers.onHome(); });
    row.appendChild(certBtn); row.appendChild(histBtn); row.appendChild(saveBtn); row.appendChild(rp); row.appendChild(cm); row.appendChild(hm);
    $.overTrophy = el('div', 'trophy', '\ud83c\udfc6');
    $.overSub = el('div', 'subtitle');
    $.overCapL = el('div', 'cap L'); $.overCapR = el('div', 'cap R');
    $.overCaps = el('div', 'caps'); $.overCaps.appendChild($.overCapL); $.overCaps.appendChild($.overCapR);
    o.appendChild($.overTrophy);
    o.appendChild($.overTitle); o.appendChild($.overSub); o.appendChild($.overScore);
    o.appendChild($.overLine); o.appendChild($.overEvo); o.appendChild($.overCaps); o.appendChild($.overStats); o.appendChild(row);
    $.over = o;
    return o;
  }

  var UI = {
    text: UI_TEXT, fmt: fmt,
    build: build,
    refs: $,

    showTitle: function (on) { show($.title, on); },
    showSetup: function (on) { show($.setup, on); },
    showOver: function (on) { show($.over, on); },
    showPause: function (on) { show($.pause, on); },
    showRopebar: function (on) { show($.ropebar.root, on); },
    showPanels: function (on) { show($.panel_left.root, on); show($.panel_right.root, on); },

    setHint: function (text) { if (text) { $.hint.textContent = text; show($.hint, true); } else show($.hint, false); },
    setBig: function (text, cls) {
      if (text) { $.big.textContent = text; $.big.className = 'bigmsg' + (cls ? ' ' + cls : ''); }
      else { $.big.textContent = ''; $.big.className = 'bigmsg hidden'; }
    },

    /* kind：'burst_left'｜'burst_right'｜'clash'｜'exhausted'；text 空＝收起 */
    setStreakMsg: function (text, sub, kind) {
      if (!text) { $.streakmain.textContent = ''; $.streaksub.textContent = ''; $.streakmsg.className = 'streakmsg hidden'; return; }
      $.streakmsg.className = 'streakmsg hidden'; void $.streakmsg.offsetWidth;   // 重新播 pop 動畫
      $.streakmain.textContent = text; $.streaksub.textContent = sub || '';
      $.streaksub.style.display = sub ? '' : 'none';
      $.streakmsg.className = 'streakmsg' + (kind ? ' ' + kind : '');
    },

    setTeamNames: function (names) {
      $.ropebar.left.textContent = names.left; $.ropebar.right.textContent = names.right;
      $.panel_left.name.textContent = names.left; $.panel_right.name.textContent = names.right;
    },

    syncSetting: function (s) {
      $.lastPlayers = s.players;
      Object.keys($.optPlayers).forEach(function (k) { $.optPlayers[k].classList.toggle('sel', parseInt(k, 10) === s.players); });
      Object.keys($.optType).forEach(function (k) { $.optType[k].classList.toggle('sel', k === s.type); });
      Object.keys($.optWin).forEach(function (k) { $.optWin[k].classList.toggle('sel', parseInt(k, 10) === s.winCells); });
      Object.keys($.optQ).forEach(function (k) { $.optQ[k].classList.toggle('sel', parseInt(k, 10) === s.qLimit); });
      if ($.optTime) Object.keys($.optTime).forEach(function (k) { $.optTime[k].classList.toggle('sel', parseInt(k, 10) === s.timeLimit); });
      var d = '';
      ['add_sub', 'mul', 'mix'].forEach(function (g) { var m = $.modeDesc[g]; if (m && m[s.type]) d = m[s.type].desc || ''; });
      $.typeDesc.textContent = d;
      $.keyhelp.textContent = (s.players === 1) ? UI_TEXT.keysSingle : ('左隊　' + UI_TEXT.keysLeft + '　｜　右隊　' + UI_TEXT.keysRight);
      if ($.rosterRowRight) show($.rosterRowRight, s.players !== 1);
      UI.syncRoster();
    },

    syncRoster: function () {
      if (!MT.Roster || !$.rosterInputs) return;
      ['left', 'right'].forEach(function (side) {
        var raw = MT.Roster.getRawNames(side);
        for (var i = 0; i < 5; i++) {
          var inp = $.rosterInputs[side][i];
          if (inp && document.activeElement !== inp) inp.value = raw[i] || '';
        }
        var tn = $.teamNameInputs && $.teamNameInputs[side];
        if (tn && document.activeElement !== tn) tn.value = MT.Roster.getTeamName(side) || '';
        var tag = MT.Roster.getTag(side);
        if ($.tagColorBtns && $.tagColorBtns[side]) {
          Object.keys($.tagColorBtns[side]).forEach(function (ck) {
            $.tagColorBtns[side][ck].classList.toggle('sel', ck === tag.color);
          });
        }
        if ($.tagMarkBtns && $.tagMarkBtns[side]) {
          Object.keys($.tagMarkBtns[side]).forEach(function (mk) {
            $.tagMarkBtns[side][mk].classList.toggle('sel', mk === tag.mark);
          });
        }
      });
      UI.updateRosterWarn();
    },

    updateRosterWarn: function () {
      if (!$.rosterWarn || !MT.Roster) return;
      var blank = MT.Roster.hasAnyBlank($.lastPlayers || 2);
      $.rosterWarn.textContent = blank ? '未填名字自動套代稱（點場上怪物可看自我介紹！）' : '名單已填妥（點場上怪物可看自我介紹！）';
      $.rosterWarn.classList.toggle('ok', !blank);
    },

    /* 依比賽設定顯示答題框的固定部分（隊名、有沒有螢幕鍵盤、鍵位提示） */
    configurePanels: function (names, players) {
      UI.setTeamNames(names);
      $.panel_left.dot.className = 'pdot yellow'; $.panel_right.dot.className = 'pdot green';
      $.panel_left.keys.textContent = players === 1 ? UI_TEXT.keysSingle : UI_TEXT.keysLeft;
      $.panel_right.keys.textContent = players === 1 ? UI_TEXT.aiNoKeys : UI_TEXT.keysRight;
      show($.panel_right.kp, players !== 1);
      show($.panel_right.mark, players === 1); show($.panel_right.aiTitle, players === 1); show($.ropebar.aimark, players === 1);
      $.panel_right.root.classList.toggle('ai', players === 1);
    },

    renderPanel: function (side, v) {
      var p = $['panel_' + side];
      p.q.textContent = v.q ? (v.q + ' = ?') : '';
      p.buf.textContent = v.buf === '' || v.buf == null ? '\u00a0' : v.buf;
      p.score.textContent = fmt(UI_TEXT.correct, { n: v.correct }) + '　' + fmt(UI_TEXT.wrong, { n: v.wrong });
      if (v.limit > 0) {
        p.fill.style.width = Math.max(0, Math.min(100, 100 * v.remain / v.limit)) + '%';
        p.fill.classList.toggle('low', v.remain <= 5);
      } else { p.fill.style.width = '100%'; p.fill.classList.remove('low'); }
    },

    flashPanel: function (side, kind, msg) {
      var p = $['panel_' + side];
      p.root.classList.remove('ok', 'bad', 'late');
      void p.root.offsetWidth;
      p.root.classList.add(kind);
      if (msg != null) p.msg.textContent = msg;
      clearTimeout(p._ft);
      p._ft = setTimeout(function () { p.root.classList.remove('ok', 'bad', 'late'); }, 600);
    },
    setPanelMsg: function (side, msg) { $['panel_' + side].msg.textContent = msg || ''; },
    setPanelBubble: function (side, text) {
      var b = $['panel_' + side].bubble;
      if (text) { b.textContent = text; show(b, true); } else show(b, false);
    },

    setRope: function (x, winAbs) {
      var pct = 50 + 50 * (x / winAbs);
      $.ropebar.mark.style.left = pct + '%';
    },

    setOver: function (info) {
      info = info || {};
      $.over.classList.toggle('draw', !!info.draw);
      $.overTitle.textContent = info.title || '';
      $.overSub.textContent = info.subtitle || '';
      show($.overSub, !!info.subtitle);
      $.overScore.textContent = info.scoreLine || '';
      $.overLine.textContent = info.cpuLine || '';
      show($.overLine, !!info.cpuLine);
      if ($.overEvo) { $.overEvo.textContent = info.evoLine || ''; show($.overEvo, !!info.evoLine); }
      $.overCapL.textContent = info.captainLeft || '';
      $.overCapR.textContent = info.captainRight || '';
      show($.overCaps, !!(info.captainLeft || info.captainRight));
      show($.overTrophy, !info.draw);
      $.overStats.textContent = info.stats || '';
    },
    setMatchClock: function (remain, limit, rushing) {
      if (!(limit > 0)) { show($.clock, false); return; }
      var sec = Math.max(0, Math.ceil(remain));
      var mm = Math.floor(sec / 60), ss = sec % 60;
      $.clock.textContent = mm + ':' + (ss < 10 ? '0' : '') + ss;
      var low = sec <= 30;
      $.clock.classList.toggle('low', low);
      $.clock.classList.toggle('rush', !!rushing && !low);
      show($.clock, true);
    },
    showMatchClock: function (on) { show($.clock, on); },

    setEvoProgress: function (side, cur, need) {
      var p = $['panel_' + side];
      if (!p || !p.evoProg) return;
      p.evoProg.textContent = '✨ 進化充能：' + cur + ' / ' + need + ' 題';
    },
    getEvoBox: function (side) { return $['panel_' + side] ? $['panel_' + side].evoBox : null; },

    showMonsterIntro: function (info) {
      if (!$.monsterIntro) return;
      if (!info) { show($.monsterIntro, false); return; }
      $.miTitle.textContent = info.title || '';
      $.miPills.innerHTML = '';
      (info.pills || []).forEach(function (pl) {
        $.miPills.appendChild(el('span', 'mi-pill ' + (pl.cls || ''), pl.text));
      });
      $.miSpeech.textContent = info.speech || '';
      $.miDesc.textContent = info.desc || '';
      show($.monsterIntro, true);
    },

    resetPanels: function () {
      ['left', 'right'].forEach(function (s) {
        var p = $['panel_' + s];
        p.q.textContent = ''; p.buf.textContent = '\u00a0'; p.msg.textContent = '';
        if (p.evoProg) p.evoProg.textContent = '';
        if (p.evoBox) { p.evoBox.innerHTML = ''; show(p.evoBox, false); }
        p.root.classList.remove('ok', 'bad', 'late');
        p.fill.style.width = '100%'; p.fill.classList.remove('low');
        show(p.bubble, false);
        p.score.textContent = '';
      });
    }
  };

  MT.UI = UI;
})(window.MT = window.MT || {});
