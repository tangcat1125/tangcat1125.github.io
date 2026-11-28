/* 分組名單、自訂隊名與頭頂標籤、進化型態、戰績與 JSON 存檔／讀檔系統。
   F5 重新整理一律回到全新的全藍史萊姆；要延續進度請使用「💾 存檔」與「📂 讀取存檔」。 */
(function (MT) {
  'use strict';

  var ALIASES = {
    left:  ['小雞啾啾', '檸檬泡泡', '玉米小兵', '香蕉船長', '鬆餅妹妹'],
    right: ['青蛙呱呱', '毛毛蟲蟲', '四葉草草', '奇異果果', '小恐龍龍']
  };
  var AI_NAMES = ['電腦隊長', '電腦 2 號', '電腦 3 號', '電腦 4 號', '電腦 5 號'];
  var DEFAULT_FORMS = ['slime_blue', 'slime_blue', 'slime_blue', 'slime_blue', 'slime_blue'];

  function todayStr() {
    var d = new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function freshSide(side) {
    return {
      teamName: '',
      tagColor: side === 'left' ? 'yellow' : 'green',
      tagMark: side === 'left' ? 'star' : 'ring',
      names: ['', '', '', '', ''],
      forms: DEFAULT_FORMS.slice(),
      evolvedOnce: false,
      honors: 0,
      wins: 0,
      totalCorrect: 0,
      personalities: null
    };
  }

  var state = {
    schema: 'math_tug_save_v2',
    savedAt: '',
    left: freshSide('left'),
    right: freshSide('right'),
    history: []
  };

  function getStat(formId) {
    var f = window.MT_STATS && window.MT_STATS.forms && window.MT_STATS.forms[formId];
    return f ? { power: f.power, weight: f.weight } : { power: 1.0, weight: 1.0 };
  }

  function pName(pid) {
    var p = window.MT_TEXT && window.MT_TEXT.personalities && window.MT_TEXT.personalities[pid];
    return (p && p.name) || (MT.Personality && MT.Personality.NAMES && MT.Personality.NAMES[pid]) || pid || '';
  }

  /* 產生結構清楚、欄位完整的可讀 JSON 存檔物件 */
  function buildSavePayload() {
    function buildTeamObj(side) {
      var s = state[side];
      var members = [];
      for (var i = 0; i < 5; i++) {
        var formId = s.forms[i] || 'slime_blue';
        var st = getStat(formId);
        var pid = (s.personalities && s.personalities[i]) || null;
        members.push({
          slot: i + 1,
          name: s.names[i] || '',
          displayName: getDisplayNames(side, false)[i],
          form: formId,
          power: st.power,
          weight: st.weight,
          personality: pid,
          personalityName: pName(pid)
        });
      }
      return {
        teamName: s.teamName || '',
        tag: { color: s.tagColor, mark: s.tagMark },
        evolvedOnce: !!s.evolvedOnce,
        honors: s.honors || 0,
        wins: s.wins || 0,
        totalCorrect: s.totalCorrect || 0,
        members: members
      };
    }
    return {
      schema: 'math_tug_save_v2',
      savedAt: new Date().toISOString(),
      teams: {
        left: buildTeamObj('left'),
        right: buildTeamObj('right')
      },
      history: state.history.slice(-50)
    };
  }

  function applyParsed(parsed) {
    if (!parsed || typeof parsed !== 'object') return false;
    var srcTeams = (parsed.teams && typeof parsed.teams === 'object') ? parsed.teams : parsed;
    if (!srcTeams.left && !srcTeams.right) return false;

    ['left', 'right'].forEach(function (side) {
      var s = srcTeams[side];
      if (!s || typeof s !== 'object') return;
      var cur = state[side];
      if (typeof s.teamName === 'string') cur.teamName = s.teamName.slice(0, 8);
      if (s.tag && typeof s.tag === 'object') {
        if (typeof s.tag.color === 'string' && s.tag.color) cur.tagColor = s.tag.color;
        if (typeof s.tag.mark === 'string' && s.tag.mark) cur.tagMark = s.tag.mark;
      } else {
        if (typeof s.tagColor === 'string' && s.tagColor) cur.tagColor = s.tagColor;
        if (typeof s.tagMark === 'string' && s.tagMark) cur.tagMark = s.tagMark;
      }
      if (Array.isArray(s.members) && s.members.length === 5) {
        cur.names = s.members.map(function (m) { return String((m && m.name) || '').slice(0, 6); });
        cur.forms = s.members.map(function (m) { return (m && m.form) || 'slime_blue'; });
        var ps = s.members.map(function (m) { return (m && m.personality) || null; });
        if (ps.every(Boolean)) cur.personalities = ps;
      } else {
        if (Array.isArray(s.names) && s.names.length === 5) cur.names = s.names.map(function (v) { return String(v || '').slice(0, 6); });
        if (Array.isArray(s.forms) && s.forms.length === 5) cur.forms = s.forms.slice();
        if (Array.isArray(s.personalities) && s.personalities.length === 5) cur.personalities = s.personalities.slice();
      }
      cur.evolvedOnce = !!s.evolvedOnce;
      cur.honors = Number(s.honors) || 0;
      cur.wins = Number(s.wins) || 0;
      cur.totalCorrect = Number(s.totalCorrect) || 0;
    });
    if (Array.isArray(parsed.history)) state.history = parsed.history.slice(-50);
    return true;
  }

  function getDisplayNames(side, isAI) {
    if (isAI) return AI_NAMES.slice();
    var raw = state[side].names;
    var ali = ALIASES[side] || [];
    return raw.map(function (v, i) {
      var t = String(v || '').trim();
      if (t) return t;
      return ali[i] || ('隊員 ' + (i + 1));
    });
  }

  function exportSaveFile() {
    var payload = JSON.stringify(buildSavePayload(), null, 2);
    var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'math_tug_save_' + todayStr() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
    return a.download;
  }

  function importSaveFile(file, cb) {
    if (!file) { if (cb) cb(false, '未選擇檔案'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        if (!applyParsed(parsed)) {
          if (cb) cb(false, '存檔格式不正確，請選擇本遊戲匯出的 .json 存檔。');
          return;
        }
        if (cb) cb(true, '已成功讀取存檔：' + file.name);
      } catch (err) {
        if (cb) cb(false, '無法解析存檔檔案：' + err.message);
      }
    };
    reader.onerror = function () {
      if (cb) cb(false, '讀取檔案失敗');
    };
    reader.readAsText(file, 'utf-8');
  }

  // F5 重開時不從 localStorage 載入舊進化，一律從全新的全藍史萊姆開始！

  MT.Roster = {
    ALIASES: ALIASES,
    buildSavePayload: buildSavePayload,
    exportSaveFile: exportSaveFile,
    importSaveFile: importSaveFile,
    getState: function (side) { return state[side]; },
    getTeamName: function (side) { return (state[side] && state[side].teamName) || ''; },
    setTeamName: function (side, val) {
      if (!state[side]) return;
      state[side].teamName = String(val || '').slice(0, 8);
    },
    getTag: function (side) {
      var s = state[side];
      return {
        color: (s && s.tagColor) || (side === 'left' ? 'yellow' : 'green'),
        mark: (s && s.tagMark) || (side === 'left' ? 'star' : 'ring')
      };
    },
    setTag: function (side, color, mark) {
      if (!state[side]) return;
      if (color) state[side].tagColor = color;
      if (mark) state[side].tagMark = mark;
    },
    getRawNames: function (side) { return state[side].names.slice(); },
    setRawName: function (side, idx, val) {
      if (!state[side] || idx < 0 || idx >= 5) return;
      state[side].names[idx] = String(val || '').slice(0, 6);
    },
    clearNames: function () {
      state.left.names = ['', '', '', '', ''];
      state.right.names = ['', '', '', '', ''];
    },
    hasAnyBlank: function (players) {
      var sides = players === 1 ? ['left'] : ['left', 'right'];
      for (var i = 0; i < sides.length; i++) {
        var arr = state[sides[i]].names;
        for (var j = 0; j < 5; j++) if (!String(arr[j] || '').trim()) return true;
      }
      return false;
    },
    getDisplayNames: getDisplayNames,
    getForms: function (side) { return state[side].forms.slice(); },
    setForm: function (side, idx, formId) {
      if (!state[side] || idx < 0 || idx >= 5) return;
      state[side].forms[idx] = formId;
      state[side].evolvedOnce = true;
    },
    addHonor: function (side) {
      if (!state[side]) return 0;
      state[side].honors = (state[side].honors || 0) + 1;
      return state[side].honors;
    },
    getHonors: function (side) { return (state[side] && state[side].honors) || 0; },
    hasEvolvedOnce: function (side) { return !!(state[side] && state[side].evolvedOnce); },
    getPersonalities: function (side) { return state[side] && state[side].personalities; },
    setPersonalities: function (side, arr) {
      if (!state[side] || !Array.isArray(arr)) return;
      state[side].personalities = arr.slice(0, 5);
    },
    recordMatch: function (summary, typeId) {
      if (!summary) return;
      ['left', 'right'].forEach(function (side) {
        if (summary[side]) {
          state[side].totalCorrect = (state[side].totalCorrect || 0) + (summary[side].correct || 0);
          if (!summary.draw && summary.winner === side) state[side].wins = (state[side].wins || 0) + 1;
        }
      });
      state.history.push({
        date: todayStr(),
        type: typeId || '',
        left: summary.left ? { name: summary.left.name, correct: summary.left.correct } : null,
        right: summary.right ? { name: summary.right.name, correct: summary.right.correct } : null,
        winner: summary.draw ? 'draw' : summary.winner
      });
      if (state.history.length > 50) state.history = state.history.slice(-50);
    },
    resetEvolution: function () {
      ['left', 'right'].forEach(function (side) {
        state[side].forms = DEFAULT_FORMS.slice();
        state[side].evolvedOnce = false;
        state[side].honors = 0;
      });
    },
    resetAll: function () {
      state = { schema: 'math_tug_save_v2', savedAt: '', left: freshSide('left'), right: freshSide('right'), history: [] };
    }
  };
})(window.MT = window.MT || {});
