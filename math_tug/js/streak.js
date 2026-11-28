/* M2.2：連對爆發／拉鋸／脫力的文案取用（純邏輯，可在 Node 單元測試）。
   文案來源 MT_TEXT.streak（呆呆）：burst.banner／burst.captain_line／clash.banner／
   exhausted.banner／exhausted.recover_line。橫幅裡的 {team} 換成隊伍簡稱（teams.*_short，
   1 組時右隊用 cpu.team_short）。缺鍵才用下面的備援暫代字；備援只存在程式裡，不寫進 text.json。 */
(function (MT) {
  'use strict';

  var FALLBACK = {
    'burst.banner': '連對8題！爆發衝刺！',
    'burst.captain_line': '',
    'clash.banner': '雙方拉鋸！',
    'exhausted.banner': '脫力了…',
    'exhausted.recover_line': ''
  };

  function dig(obj, path) {
    var parts = path.split('.'), o = obj;
    for (var i = 0; i < parts.length; i++) {
      if (o == null || typeof o !== 'object') return undefined;
      o = o[parts[i]];
    }
    return o;
  }

  function teamShort(TEXT, side, players) {
    TEXT = TEXT || {};
    if (side === 'right' && players === 1) {
      var c = TEXT.cpu || {};
      if (c.team_short) return c.team_short;
      if (c.team_name) return c.team_name;
    }
    var t = TEXT.teams || {};
    return t[side + '_short'] || t[side] || (side === 'left' ? '左隊' : '右隊');
  }

  /* key：'burst.banner' 等。回傳已替換 {team} 的字串；缺鍵用備援。 */
  function text(TEXT, key, side, players) {
    var v = dig(TEXT && TEXT.streak, key);
    if (v && typeof v === 'object') v = v.text || v.title || v.main || '';
    if (typeof v !== 'string' || v === '') v = FALLBACK[key] || '';
    return v.replace(/\{team\}/g, teamShort(TEXT, side, players));
  }

  MT.Streak = { text: text, teamShort: teamShort, FALLBACK: FALLBACK, KEYS: Object.keys(FALLBACK) };
})(window.MT = window.MT || {});
