/* 獎狀歸獎狀、歷程歸歷程！
   - 「榮譽獎狀」分頁：正式 A4 獎狀版面（獎項徽章、受獎正文、總覽數據、評審團與老師簽名），不夾雜長題目表。
   - 「作答歷程明細」分頁：完整每題作答紀錄（題號、題目、作答紀錄、正確答案、結果、花費時間），支援篩選錯題與獨立列印。 */
(function (MT) {
  'use strict';

  function fmtSec(sec) {
    var n = Number(sec);
    if (!isFinite(n) || n < 0) n = 0;
    return n.toFixed(1) + ' 秒';
  }

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }

  function typeLabel(typeId) {
    var ms = window.MT_TEXT && window.MT_TEXT.mode_select && window.MT_TEXT.mode_select.operations;
    if (!ms) return typeId;
    if (typeId === 'mix') return (ms.mix && ms.mix.button) || '加減乘混合';
    if (ms.add_sub && ms.add_sub.modes && ms.add_sub.modes[typeId]) return ms.add_sub.modes[typeId].button;
    if (ms.mul && ms.mul.modes && ms.mul.modes[typeId]) return ms.mul.modes[typeId].button;
    return typeId;
  }

  function computeAwards(match) {
    var sm = match.summary();
    var out = { left: [], right: [] };
    var sides = ['left', 'right'];

    var fastestAvg = Infinity;
    sides.forEach(function (sd) {
      if (sm[sd].correct >= 3 && sm[sd].avgSec < fastestAvg) fastestAvg = sm[sd].avgSec;
    });

    sides.forEach(function (sd) {
      var team = match.teams[sd];
      if (team.isAI) return;

      var list = [];
      var entries = team.entries || [];
      var total = entries.length;
      var acc = total > 0 ? (sm[sd].correct / total) : 0;

      if (match.draw) {
        list.push({ id: 'draw', title: '勢均力敵獎', desc: '時間到時繩子剛好在正中間，兩隊實力旗鼓相當！' });
      } else if (match.winner === sd) {
        list.push({ id: 'champion', title: '拔河冠軍獎', desc: '團結合作，成功把勝利拉回家！' });
      }

      if (total >= 5 && acc >= 0.9 - 1e-9) {
        list.push({ id: 'accurate', title: '神準答題獎', desc: '答對率達 ' + Math.round(acc * 100) + '%，題題算得又穩又準！' });
      }

      if (sm[sd].correct >= 3 && Math.abs(sm[sd].avgSec - fastestAvg) < 1e-6) {
        list.push({ id: 'fastest', title: '閃電快算獎', desc: '平均每題只要 ' + fmtSec(sm[sd].avgSec) + '，反應像閃電一樣快！' });
      }

      if (!match.draw && match.winner === sd) {
        var half = match.winAbs * 0.5;
        var comeback = (sd === 'left') ? (match.maxX > half) : (match.minX < -half);
        if (comeback) {
          list.push({ id: 'comeback', title: '逆轉勝利獎', desc: '一度落後超過一半仍不放棄，演出漂亮大逆轉！' });
        }
      }

      var perfect = total > 0 && sm[sd].wrong === 0 && sm[sd].timeouts === 0;
      if (list.length === 0) {
        list.push({ id: 'effort', title: '努力不懈獎', desc: '每一題都拚到最後一刻，值得全班大聲鼓掌！' });
      }
      if (perfect) {
        list.push({ id: 'perfect', title: '零失誤全對獎', desc: '全場一題都沒錯，超級厲害！' });
      }

      out[sd] = list;
    });

    return out;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* 1. 純淨正式「榮譽獎狀」（不含長表格，乾淨莊重、一隊一張 A4） */
  function buildCertificateSheet(match, side, awards, rosterNames, honors) {
    var team = match.teams[side];
    var sm = match.summary()[side];
    var total = (team.entries || []).length;
    var accPct = total > 0 ? Math.round((sm.correct / total) * 100) : 0;

    var card = el('section', 'cert-sheet formal-cert ' + side);

    var header = el('div', 'cert-head');
    header.appendChild(el('div', 'cert-kicker', '怪物的數學大拔河賽'));
    header.appendChild(el('h3', 'cert-title', '榮 譽 獎 狀'));
    card.appendChild(header);

    var badgeRow = el('div', 'cert-awards');
    awards.forEach(function (aw) {
      var b = el('span', 'cert-badge ' + aw.id, '🏅 ' + aw.title);
      b.title = aw.desc;
      badgeRow.appendChild(b);
    });
    if (honors > 0) {
      badgeRow.appendChild(el('span', 'cert-badge honor', '★ 榮譽章 ×' + honors));
    }
    card.appendChild(badgeRow);

    var namesStr = rosterNames.join('、');
    card.appendChild(el('p', 'cert-body',
      team.name + '（' + namesStr + '）在「' + typeLabel(match.opts.type) + '」拔河賽中表現優異，特頒此狀，以資鼓勵。'));

    var stats = el('div', 'cert-stats');
    [
      ['共答題數', total + ' 題'],
      ['答對題數', sm.correct + ' 題'],
      ['答錯／超時', sm.wrong + ' 次／' + sm.timeouts + ' 題'],
      ['答對率', accPct + '%'],
      ['平均時間', sm.correct > 0 ? fmtSec(sm.avgSec) : '—'],
      ['最快一題', sm.correct > 0 ? fmtSec(sm.fastestSec) : '—']
    ].forEach(function (pair) {
      var box = el('div', 'cert-stat');
      box.appendChild(el('span', 'cs-k', pair[0]));
      box.appendChild(el('b', 'cs-v', pair[1]));
      stats.appendChild(box);
    });
    card.appendChild(stats);

    var issuer = el('div', 'cert-issuer', '怪物的數學大拔河賽　評審團');
    card.appendChild(issuer);

    var foot = el('div', 'cert-foot');
    foot.appendChild(el('span', null, '頒發日期：' + todayLabel()));
    foot.appendChild(el('span', null, '老師簽名：＿＿＿＿＿＿＿＿'));
    card.appendChild(foot);

    return card;
  }

  /* 2. 獨立「作答歷程明細」（每題對錯、答題紀錄、花費時間、錯題篩選） */
  function buildHistorySheet(match, side, rosterNames) {
    var team = match.teams[side];
    var sm = match.summary()[side];
    var entries = team.entries || [];
    var total = entries.length;

    var card = el('section', 'cert-sheet history-sheet ' + side);
    var head = el('div', 'hist-head');
    head.appendChild(el('h3', 'hist-title', '📋 ' + team.name + '　作答歷程明細'));
    head.appendChild(el('div', 'hist-meta',
      '題型：' + typeLabel(match.opts.type) + '　｜　隊員：' + rosterNames.join('、') +
      '　｜　共 ' + total + ' 題（答對 ' + sm.correct + '、答錯 ' + sm.wrong + ' 次、超時 ' + sm.timeouts + ' 題）'));
    card.appendChild(head);

    if (entries.length === 0) {
      card.appendChild(el('p', 'cert-empty', '本場尚無作答紀錄。'));
      return card;
    }

    // 錯題篩選開關（列印時自動隱藏）
    var filterBar = el('div', 'hist-filter no-print');
    var btnAll = el('button', 'opt small sel', '全部題目 (' + entries.length + ')'); btnAll.type = 'button';
    var wrongCount = entries.filter(function (en) { return en.wrongCount > 0 || en.result === 'timeout'; }).length;
    var btnWrong = el('button', 'opt small', '只看答錯／超時 (' + wrongCount + ')'); btnWrong.type = 'button';
    filterBar.appendChild(btnAll);
    filterBar.appendChild(btnWrong);
    card.appendChild(filterBar);

    var tbl = el('table', 'cert-table');
    var thead = document.createElement('thead');
    var hr = document.createElement('tr');
    ['題號', '題目', '作答紀錄', '正確答案', '結果', '花費時間'].forEach(function (h) {
      hr.appendChild(el('th', null, h));
    });
    thead.appendChild(hr);
    tbl.appendChild(thead);

    var tbody = document.createElement('tbody');
    var rows = [];
    entries.forEach(function (en) {
      var tr = document.createElement('tr');
      var isTimeout = en.result === 'timeout';
      var hasMistake = isTimeout || en.wrongCount > 0;
      tr.className = isTimeout ? 'row-late' : (en.wrongCount > 0 ? 'row-warn' : 'row-ok');

      var subs = (en.submissions || []).map(function (s) { return s.v; }).join(' → ');
      if (!subs) subs = isTimeout ? '（未作答）' : '—';
      var resText = isTimeout ? '超時'
        : (en.wrongCount > 0 ? ('答對（曾錯 ' + en.wrongCount + ' 次）') : '答對');

      tr.appendChild(el('td', 'c-no', '#' + en.no));
      tr.appendChild(el('td', 'c-q', en.text));
      tr.appendChild(el('td', 'c-sub', subs));
      tr.appendChild(el('td', 'c-ans', String(en.answer)));
      tr.appendChild(el('td', 'c-res', resText));
      tr.appendChild(el('td', 'c-sec', fmtSec(en.sec)));
      tbody.appendChild(tr);
      rows.push({ tr: tr, mistake: hasMistake });
    });
    tbl.appendChild(tbody);
    card.appendChild(tbl);

    btnAll.addEventListener('click', function () {
      btnAll.classList.add('sel'); btnWrong.classList.remove('sel');
      rows.forEach(function (r) { r.tr.style.display = ''; });
    });
    btnWrong.addEventListener('click', function () {
      btnWrong.classList.add('sel'); btnAll.classList.remove('sel');
      rows.forEach(function (r) { r.tr.style.display = r.mistake ? '' : 'none'; });
    });

    return card;
  }

  var modal = null;

  function open(match, initialTab) {
    close();
    var tab = initialTab === 'history' ? 'history' : 'cert';
    var awards = computeAwards(match);
    var overlay = el('div', 'cert-overlay');
    overlay.id = 'cert-overlay';
    overlay.setAttribute('data-print', tab);

    // 頂部切換列（獎狀 vs 歷程完全分開，各自獨立列印）
    var bar = el('div', 'cert-toolbar no-print');
    var tabs = el('div', 'cert-tabs');
    var tabCert = el('button', 'opt cert-tab', '🏆 榮譽獎狀'); tabCert.type = 'button';
    var tabHist = el('button', 'opt cert-tab', '📋 作答歷程明細'); tabHist.type = 'button';
    tabs.appendChild(tabCert);
    tabs.appendChild(tabHist);
    bar.appendChild(tabs);

    var btnPrintCert = el('button', 'startbtn cert-print-btn', '🖨️ 列印獎狀');
    btnPrintCert.type = 'button';
    btnPrintCert.addEventListener('click', function () {
      overlay.setAttribute('data-print', 'cert');
      window.print();
    });

    var btnPrintHist = el('button', 'opt cert-print-btn', '🖨️ 列印歷程');
    btnPrintHist.type = 'button';
    btnPrintHist.addEventListener('click', function () {
      overlay.setAttribute('data-print', 'history');
      window.print();
    });

    var btnClose = el('button', 'opt cert-close-btn', '關閉返回');
    btnClose.type = 'button';
    btnClose.addEventListener('click', close);

    bar.appendChild(btnPrintCert);
    bar.appendChild(btnPrintHist);
    bar.appendChild(btnClose);
    overlay.appendChild(bar);

    var certWrap = el('div', 'cert-sheets cert-view');
    var histWrap = el('div', 'cert-sheets history-view');
    ['left', 'right'].forEach(function (side) {
      if (match.teams[side].isAI) return;
      var names = MT.Roster ? MT.Roster.getDisplayNames(side, false) : ['隊員 1', '隊員 2', '隊員 3', '隊員 4', '隊員 5'];
      var honors = MT.Roster ? MT.Roster.getHonors(side) : 0;
      certWrap.appendChild(buildCertificateSheet(match, side, awards[side], names, honors));
      histWrap.appendChild(buildHistorySheet(match, side, names));
    });
    overlay.appendChild(certWrap);
    overlay.appendChild(histWrap);

    function setTab(which) {
      tab = which;
      overlay.setAttribute('data-print', which);
      tabCert.classList.toggle('sel', which === 'cert');
      tabHist.classList.toggle('sel', which === 'history');
      certWrap.classList.toggle('hidden', which !== 'cert');
      histWrap.classList.toggle('hidden', which !== 'history');
    }
    tabCert.addEventListener('click', function () { setTab('cert'); });
    tabHist.addEventListener('click', function () { setTab('history'); });
    setTab(tab);

    document.body.appendChild(overlay);
    modal = overlay;
  }

  function close() {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = null;
  }

  MT.Cert = {
    computeAwards: computeAwards,
    fmtSec: fmtSec,
    open: open,
    close: close
  };
})(window.MT = window.MT || {});
