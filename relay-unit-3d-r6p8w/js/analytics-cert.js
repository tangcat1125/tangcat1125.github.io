/**
 * Learning Behavior Analytics & Multi-Page Printable Cat-Paw Certificates
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const { DEV_META } = UR;

  function analyzeLearningBehavior(answerLogs = [], maxStreak = 0) {
    const total = answerLogs.length;
    const okLogs = answerLogs.filter((l) => l.isCorrect);
    const errLogs = answerLogs.filter((l) => !l.isCorrect);
    const correct = okLogs.length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const avgMs = total > 0 ? Math.round(answerLogs.reduce((s, l) => s + l.timeMs, 0) / total) : 0;
    const fastestMs = okLogs.length > 0 ? Math.min(...okLogs.map((l) => l.timeMs)) : total > 0 ? Math.min(...answerLogs.map((l) => l.timeMs)) : 0;
    const avgSec = Number((avgMs / 1000).toFixed(2));
    const fastestSec = Number((fastestMs / 1000).toFixed(2));

    let styleTag = '🌟 單位探索跑者';
    let titleAward = '單位換算接力勇士獎';
    let analysisNote = '勇敢挑戰各階段單位換算，每一棒都展現滿滿團隊合作精神！';
    let positiveComment = '你在「怪獸接力大賽—單位換算極速跑道」中展現了超棒的策略排棒與計算毅力，每一次交棒都是成長的見證，繼續保持這份熱情！';

    if (total > 0 && accuracy >= 90 && avgSec <= 5.5) {
      styleTag = '⚡ 極速換算王牌';
      titleAward = '400公尺單位換算金牌獎';
      analysisNote = `平均每題僅花 ${avgSec} 秒且正確率高達 ${accuracy}%，對單位進位關係非常熟練！`;
      positiveComment = `太精彩了！你以平均 ${avgSec} 秒的極速與 ${accuracy}% 的高正確率帶領怪獸接力隊一路狂奔，對單位換算掌握得非常精準，是大家學習的好榜樣！`;
    } else if (total > 0 && accuracy >= 82) {
      styleTag = '🧠 穩健精算跑者';
      titleAward = '精準接棒數學之星獎';
      analysisNote = `正確率高達 ${accuracy}%，平均思考 ${avgSec} 秒，能仔細核對單位進位再出手，非常穩健！`;
      positiveComment = `表現非常出色！你懂得善用小指引與進位觀念仔細計算，拿下了 ${accuracy}% 的亮眼正確率，這份沉著與細心非常值得大大讚賞！`;
    } else if (total > 0) {
      styleTag = '🌱 踏實衝刺成長型';
      titleAward = '全力以赴接力進步獎';
      analysisNote = `全程完成 ${total} 題單位換算挑戰（平均 ${avgSec} 秒／題），善用輔助算式後越來越熟練！`;
      positiveComment = `你在 400 公尺接力賽道上全程專注完成 ${total} 題挑戰，遇到困難也絕不輕言放棄！每一棒的努力都是最棒的成長養分，老師為你大聲喝采！`;
    }

    return { total, correct, wrong: errLogs.length, accuracy, maxStreak, avgSec, fastestSec, styleTag, titleAward, analysisNote, positiveComment };
  }

  function renderAnalyticsHTML(teamName, answerLogs = [], maxStreak = 0) {
    const a = analyzeLearningBehavior(answerLogs, maxStreak);
    const maxTime = Math.max(2500, ...answerLogs.map((l) => l.timeMs || 0));
    const barsHTML = answerLogs.length === 0
      ? '<div style="color:#64748b;font-size:0.84rem;">尚無逐題作答資料</div>'
      : answerLogs.slice(-28).map((l, idx) => {
          const pct = Math.max(12, Math.round((l.timeMs / maxTime) * 100));
          const sec = (l.timeMs / 1000).toFixed(1);
          return `<div class="time-bar-col" title="第${idx + 1}題：${l.question}｜${sec}秒"><span class="time-bar-sec">${sec}s</span><div class="time-bar-track"><div class="time-bar-fill ${l.isCorrect ? 'ok' : 'err'}" style="height:${pct}%"></div></div><span class="time-bar-idx">${idx + 1}</span></div>`;
        }).join('');
    const rowsHTML = answerLogs.map((l, i) => `<tr class="${l.isCorrect ? 'row-ok' : 'row-err'}"><td>${i + 1}</td><td>${l.question}</td><td><b>${l.chosen}</b></td><td><b>${l.correct}</b></td><td>${l.isCorrect ? '✅' : '❌'} (${(l.timeMs / 1000).toFixed(2)}s)</td></tr>`).join('');
    return `
      <div class="analytics-panel">
        <div class="analytics-header"><span class="analytics-team">📊 ${teamName} 學習行為分析</span><span class="analytics-style-badge">${a.styleTag}</span></div>
        <div class="analytics-kpi-grid">
          <div class="kpi-card"><span>答對／總題數</span><b>${a.correct} / ${a.total}</b></div>
          <div class="kpi-card"><span>正確率</span><b>${a.accuracy}%</b></div>
          <div class="kpi-card"><span>平均對答時間</span><b>${a.avgSec} 秒</b></div>
          <div class="kpi-card"><span>最快答對</span><b>${a.fastestSec} 秒</b></div>
        </div>
        <div class="analytics-note">💡 <strong>行為觀察：</strong>${a.analysisNote}</div>
        <div class="chart-box"><div class="chart-title">⏱ 逐題對答時間與對錯分布（綠＝答對、粉紅＝答錯）</div><div class="time-bar-chart">${barsHTML}</div></div>
        <details class="analytics-details"><summary>📋 展開逐題作答明細（共 ${answerLogs.length} 題）</summary><div class="analytics-table-wrap"><table class="analytics-table"><thead><tr><th>#</th><th>題目</th><th>作答</th><th>正解</th><th>結果</th></tr></thead><tbody>${rowsHTML}</tbody></table></div></details>
      </div>
    `;
  }

  function createCatPawStampSVG() {
    return `<svg class="cat-paw-stamp" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#c81e1e"><circle cx="70" cy="70" r="62" stroke-width="5"/><circle cx="70" cy="70" r="55" stroke-width="1.8" stroke-dasharray="4 3"/><g fill="#c81e1e" stroke="none"><ellipse cx="45" cy="54" rx="8.5" ry="11" transform="rotate(-22 45 54)"/><ellipse cx="62" cy="43" rx="8" ry="11" transform="rotate(-7 62 43)"/><ellipse cx="79" cy="43" rx="8" ry="11" transform="rotate(7 79 43)"/><ellipse cx="95" cy="54" rx="8.5" ry="11" transform="rotate(22 95 54)"/><path d="M47,76 C47,62 93,62 93,76 C93,88 81,92 70,88 C59,92 47,88 47,76 Z"/></g><text x="70" y="109" text-anchor="middle" fill="#c81e1e" stroke="none" font-size="12.5" font-weight="900" font-family="Microsoft JhengHei, serif" letter-spacing="1.5">貓老師×筱嵐</text><text x="70" y="122" text-anchor="middle" fill="#c81e1e" stroke="none" font-size="9.5" font-weight="800" font-family="Microsoft JhengHei, serif" letter-spacing="2">認證印章</text></g></svg>`;
  }

  function buildCertificatesHTML(record, splitByMember = true, side = 'left') {
    const team = side === 'right' ? record.rightTeam || {} : record.leftTeam || {};
    const a = team.analytics || analyzeLearningBehavior(team.answerLogs || [], team.maxStreak || 0);
    const d = record.timestamp ? new Date(record.timestamp) : new Date();
    const roc = `中華民國 ${d.getFullYear() - 1911} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
    const greg = `西元 ${d.getFullYear()} 年 ${String(d.getMonth() + 1).padStart(2, '0')} 月 ${String(d.getDate()).padStart(2, '0')} 日`;
    const members = Array.isArray(team.members) ? team.members.filter((m) => m && m !== 'AI 中階代理') : [];
    const recipients = splitByMember && members.length > 0 ? members.map((n) => ({ name: n, ind: true })) : [{ name: team.name || '怪獸接力隊', ind: false }];

    return recipients.map((rec, idx) => `
      <section class="cert-sheet ${idx < recipients.length - 1 ? 'cert-page-break' : ''}">
        <div class="cert-outer-border"><div class="cert-inner-border">
          <div class="cert-corner tl">🏃</div><div class="cert-corner tr">🏅</div><div class="cert-corner bl">🐯</div><div class="cert-corner br">🐉</div>
          <div class="cert-top-tag">${DEV_META.title}</div>
          <h1 class="cert-main-title">榮 譽 獎 狀</h1>
          <div class="cert-award-ribbon">🏆 ${a.titleAward}</div>
          <div class="cert-recipient-line"><span>${record.className || ''}</span><span class="cert-name">${rec.name}</span><span>${rec.ind ? '同學' : '全體隊員'}</span></div>
          <p class="cert-body">於 <strong>${greg}</strong> 參加 <strong>「${record.gradeLabel || ''}」</strong> 400 公尺怪獸接力單位換算競賽（所屬隊伍：<strong>${team.name || ''}</strong>），表現優秀：完成 <strong>${a.total} 題</strong> 換算挑戰，正確率 <strong>${a.accuracy}%</strong>，平均每題對答時間 <strong>${a.avgSec} 秒</strong>（學習風格：<strong>${a.styleTag}</strong>）。</p>
          <div class="cert-comment-box"><div class="cert-comment-label">✨ 老師的正向鼓勵評語</div><div class="cert-comment-text">${a.positiveComment}</div></div>
          <div class="cert-footer">
            <div class="cert-date-block"><div class="cert-date-roc">${roc}</div><div class="cert-date-greg">遊戲日期：${greg}</div><div class="cert-sign-line">頒獎單位：貓老師 × 筱嵐 數學學習跑道實驗室（${DEV_META.version}）</div></div>
            <div class="cert-stamp-wrap">${createCatPawStampSVG()}</div>
          </div>
        </div></div>
      </section>
    `).join('');
  }

  UR.analyzeLearningBehavior = analyzeLearningBehavior;
  UR.renderAnalyticsHTML = renderAnalyticsHTML;
  UR.buildCertificatesHTML = buildCertificatesHTML;
})(window);
