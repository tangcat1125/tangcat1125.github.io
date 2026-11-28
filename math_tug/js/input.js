/* 鍵盤分邊：一個 window keydown 以 e.code 路由，左右同時輸入互不干擾。
   2 組：左隊＝數字列 Digit0–9＋Enter 送出＋Backspace 刪除；
         右隊＝數字鍵盤 Numpad0–9＋NumpadEnter 送出＋NumpadDecimal（.）刪除。
   1 組：左隊（真人）同時接受兩邊的鍵，右隊是電腦。 */
(function (MT) {
  'use strict';

  function route(code, singleHuman) {
    var m;
    if ((m = /^Digit([0-9])$/.exec(code))) return { side: 'left', key: m[1] };
    if (code === 'Enter') return { side: 'left', key: 'enter' };
    if (code === 'Backspace') return { side: 'left', key: 'back' };
    if ((m = /^Numpad([0-9])$/.exec(code))) return { side: singleHuman ? 'left' : 'right', key: m[1] };
    if (code === 'NumpadEnter') return { side: singleHuman ? 'left' : 'right', key: 'enter' };
    if (code === 'NumpadDecimal') return { side: singleHuman ? 'left' : 'right', key: 'back' };
    return null;
  }

  var installed = null;
  function install(getState, press) {
    if (installed) window.removeEventListener('keydown', installed);
    installed = function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var st = getState();             // { active:boolean, single:boolean }
      var r = route(ev.code, st.single);
      if (!r) return;
      if (!st.active) { return; }
      ev.preventDefault();
      if (ev.repeat && r.key !== 'back') return;
      press(r.side, r.key);
    };
    window.addEventListener('keydown', installed);
  }

  MT.Input = { route: route, install: install };
})(window.MT = window.MT || {});
