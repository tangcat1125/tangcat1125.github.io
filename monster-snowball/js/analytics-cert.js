/**
 * Learning Behavior Analytics & Multi-Page Printable Certificate Engine
 * - Tracks per-question correctness & response time (ms)
 * - Classifies learning behavior positively & generates warm, encouraging comments
 * - Renders pure-code bar chart of response times (green = correct, coral = wrong)
 * - Generates A4 Landscape printable certificates with per-member page breaks,
 *   game date (ROC + Gregorian), positive feedback, and a procedural red Cat Paw Stamp (貓腳印印章)!
 *
 * 100% Pure Vanilla JS — Zero libraries, Zero external images!
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});
  const { DEV_META } = SG;

  /**
   * Compute comprehensive learning behavior analytics from answerLogs:
   * answerLogs: Array<{ question, chosen, correct, isCorrect, timeMs }>
   */
  function analyzeLearningBehavior(answerLogs = [], maxStreak = 0) {
    const total = answerLogs.length;
    const correctLogs = answerLogs.filter((l) => l.isCorrect);
    const wrongLogs = answerLogs.filter((l) => !l.isCorrect);
    const correct = correctLogs.length;
    const wrong = wrongLogs.length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    const avgMs = total > 0 ? Math.round(answerLogs.reduce((s, l) => s + l.timeMs, 0) / total) : 0;
    const avgCorrectMs =
      correct > 0 ? Math.round(correctLogs.reduce((s, l) => s + l.timeMs, 0) / correct) : 0;
    const avgWrongMs =
      wrong > 0 ? Math.round(wrongLogs.reduce((s, l) => s + l.timeMs, 0) / wrong) : 0;
    const fastestMs =
      correct > 0 ? Math.min(...correctLogs.map((l) => l.timeMs)) : total > 0 ? Math.min(...answerLogs.map((l) => l.timeMs)) : 0;

    const avgSec = Number((avgMs / 1000).toFixed(2));
    const avgCorrectSec = Number((avgCorrectMs / 1000).toFixed(2));
    const avgWrongSec = Number((avgWrongMs / 1000).toFixed(2));
    const fastestSec = Number((fastestMs / 1000).toFixed(2));

    // Positive pedagogical behavior classification & encouraging comment
    let styleTag = '🌟 勇敢探索型';
    let titleAward = '數學雪球小勇士獎';
    let analysisNote = '勇於嘗試每一道比大小題目，在雪球大賽中展現了滿滿的學習熱情！';
    let positiveComment =
      '你在「怪獸的數字比大小—雪球大賽」中展現了勇敢挑戰的精神，每一次作答都是進步的足跡，繼續保持這份對數學的好奇心與熱情，你一定會越來越厲害！';

    if (total === 0) {
      styleTag = '🌱 暖身起跑型';
      titleAward = '雪地冒險參與獎';
      analysisNote = '剛進入雪地戰場暖身，下一次大膽點擊大於、小於或等於，就能丟出大雪球喔！';
    } else if (accuracy >= 90 && avgSec <= 4.5) {
      styleTag = '⚡ 敏捷精準神射手';
      titleAward = '雪地數學神射手金獎';
      analysisNote = `平均每題僅花 ${avgSec} 秒且正確率高達 ${accuracy}%，對數字大小與位值概念非常熟練！`;
      positiveComment = `太耀眼了！你以平均每題 ${avgSec} 秒的驚人速度與 ${accuracy}% 的超高正確率征服雪地戰場，思考清晰又果斷，是大家學習的數學小榜樣！`;
    } else if (accuracy >= 85) {
      styleTag = '🧠 穩健思考小博士';
      titleAward = '穩健思考數學之星獎';
      analysisNote = `正確率高達 ${accuracy}%，平均思考 ${avgSec} 秒，能仔細比較數字大小再出手，答題品質非常優秀！`;
      positiveComment = `表現非常出色！你懂得先冷靜觀察數字再作答，拿下了 ${accuracy}% 的優異正確率${maxStreak >= 3 ? `與連續答對 ${maxStreak} 題的佳績` : ''}，這份細心與耐心非常值得大大讚賞！`;
    } else if (avgSec <= 3.5 && accuracy < 85) {
      styleTag = '🚀 熱血衝刺挑戰型';
      titleAward = '閃電反應勇氣獎';
      analysisNote = `反應超快（平均 ${avgSec} 秒／題），如果多停 1 秒看清楚位值或分數大小，正確率馬上就能衝上 90% 以上！`;
      positiveComment = `你的反應就像雪地閃電一樣敏捷（平均 ${avgSec} 秒／題），全力衝刺的熱情感染了整個隊伍！下次只要多深呼吸一秒檢查數字，你一定能成為無敵的數學冠軍！`;
    } else if (maxStreak >= 5) {
      styleTag = '🔥 越戰越勇連勝型';
      titleAward = '最佳團隊火力獎';
      analysisNote = `在比賽中創下連續答對 ${maxStreak} 題的好表現，抓到手感後越答越順！`;
      positiveComment = `好棒的毅力！你在雪球大賽中越戰越勇，創下連續答對 ${maxStreak} 題的精彩紀錄，為隊伍貢獻了滿滿的雪球火力，老師為你的堅持喝采！`;
    } else {
      styleTag = '🌱 踏實進步成長型';
      titleAward = '努力不懈進步獎';
      analysisNote = `全程完成 ${total} 題挑戰，平均思考 ${avgSec} 秒，每一次思考與訂正都在讓大腦變得更強壯！`;
      positiveComment = `你全程專注完成了 ${total} 題數字比大小挑戰，面對難題毫不放棄！每一題的思考都是最棒的成長養分，繼續加油，你正在一天天變得更強大！`;
    }

    return {
      total,
      correct,
      wrong,
      accuracy,
      maxStreak,
      avgSec,
      avgCorrectSec,
      avgWrongSec,
      fastestSec,
      styleTag,
      titleAward,
      analysisNote,
      positiveComment,
    };
  }

  /**
   * Build visual HTML block for Learning Behavior Analysis (summary + response-time bar chart + log table)
   */
  function renderAnalyticsHTML(teamName, members, answerLogs = [], maxStreak = 0) {
    const a = analyzeLearningBehavior(answerLogs, maxStreak);
    const maxTime = Math.max(2000, ...answerLogs.map((l) => l.timeMs || 0));

    const barsHTML =
      answerLogs.length === 0
        ? '<div class="chart-empty">尚無逐題作答資料</div>'
        : answerLogs
            .slice(-30)
            .map((l, idx) => {
              const pct = Math.max(12, Math.round((l.timeMs / maxTime) * 100));
              const sec = (l.timeMs / 1000).toFixed(1);
              return `
                <div class="time-bar-col" title="第${idx + 1}題：${l.question}｜作答 ${l.chosen}（正解 ${l.correct}）｜${sec}秒">
                  <span class="time-bar-sec">${sec}s</span>
                  <div class="time-bar-track">
                    <div class="time-bar-fill ${l.isCorrect ? 'ok' : 'err'}" style="height:${pct}%"></div>
                  </div>
                  <span class="time-bar-idx">${idx + 1}</span>
                </div>
              `;
            })
            .join('');

    const rowsHTML =
      answerLogs.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:#64748b;">本次尚無作答紀錄</td></tr>'
        : answerLogs
            .map(
              (l, idx) => `
              <tr class="${l.isCorrect ? 'row-ok' : 'row-err'}">
                <td>${idx + 1}</td>
                <td><code>${l.question}</code></td>
                <td><b>${l.chosen}</b></td>
                <td><b>${l.correct}</b></td>
                <td>${l.isCorrect ? '✅ 對' : '❌ 錯'}（${(l.timeMs / 1000).toFixed(2)} 秒）</td>
              </tr>
            `
            )
            .join('');

    return `
      <div class="analytics-panel">
        <div class="analytics-header">
          <span class="analytics-team">📊 ${teamName} 學習行為分析</span>
          <span class="analytics-style-badge">${a.styleTag}</span>
        </div>
        <div class="analytics-kpi-grid">
          <div class="kpi-card"><span>答對／總題數</span><b>${a.correct} / ${a.total}</b></div>
          <div class="kpi-card"><span>正確率</span><b>${a.accuracy}%</b></div>
          <div class="kpi-card"><span>平均對答時間</span><b>${a.avgSec} 秒</b></div>
          <div class="kpi-card"><span>最快答對</span><b>${a.fastestSec} 秒</b></div>
        </div>
        <div class="analytics-note">💡 <strong>學習行為觀察：</strong>${a.analysisNote}${
          a.wrong > 0 && a.correct > 0
            ? `（答對平均 ${a.avgCorrectSec} 秒、答錯平均 ${a.avgWrongSec} 秒）`
            : ''
        }</div>
        <div class="chart-box">
          <div class="chart-title">⏱ 逐題對答時間與對錯分布（綠＝答對、粉紅＝答錯，最多顯示最近 30 題）</div>
          <div class="time-bar-chart">${barsHTML}</div>
        </div>
        <details class="analytics-details">
          <summary>📋 展開逐題作答與耗時明細（共 ${answerLogs.length} 題）</summary>
          <div class="analytics-table-wrap">
            <table class="analytics-table">
              <thead>
                <tr><th>#</th><th>題目</th><th>作答</th><th>正解</th><th>結果與對答時間</th></tr>
              </thead>
              <tbody>${rowsHTML}</tbody>
            </table>
          </div>
        </details>
      </div>
    `;
  }

  /**
   * Procedural Red Cat Paw Seal Stamp SVG (貓腳印印章 — 零外部圖片！)
   */
  function createCatPawStampSVG() {
    return `
      <svg class="cat-paw-stamp" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" aria-label="貓腳印認證印章">
        <defs>
          <filter id="inkRough">
            <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" />
          </filter>
        </defs>
        <g filter="url(#inkRough)" fill="none" stroke="#c81e1e">
          <circle cx="70" cy="70" r="62" stroke-width="5" />
          <circle cx="70" cy="70" r="55" stroke-width="1.8" stroke-dasharray="4 3" />
          <!-- Cute Cat Paw Pads (肉球) -->
          <g fill="#c81e1e" stroke="none">
            <ellipse cx="45" cy="54" rx="8.5" ry="11" transform="rotate(-22 45 54)" />
            <ellipse cx="62" cy="43" rx="8" ry="11" transform="rotate(-7 62 43)" />
            <ellipse cx="79" cy="43" rx="8" ry="11" transform="rotate(7 79 43)" />
            <ellipse cx="95" cy="54" rx="8.5" ry="11" transform="rotate(22 95 54)" />
            <path d="M47,76 C47,62 93,62 93,76 C93,88 81,92 70,88 C59,92 47,88 47,76 Z" />
          </g>
          <!-- Seal text -->
          <text x="70" y="109" text-anchor="middle" fill="#c81e1e" stroke="none" font-size="12.5" font-weight="900" font-family="Microsoft JhengHei, serif" letter-spacing="1.5">貓老師×筱嵐</text>
          <text x="70" y="122" text-anchor="middle" fill="#c81e1e" stroke="none" font-size="9.5" font-weight="800" font-family="Microsoft JhengHei, serif" letter-spacing="2">認證印章</text>
        </g>
      </svg>
    `;
  }

  function formatGameDate(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    const y = d.getFullYear();
    const roc = y - 1911;
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return {
      rocText: `中華民國 ${roc} 年 ${m} 月 ${day} 日`,
      gregText: `西元 ${y} 年 ${String(m).padStart(2, '0')} 月 ${String(day).padStart(2, '0')} 日`,
    };
  }

  /**
   * Build one or multiple printable A4 Landscape Certificates (1 page per member!)
   */
  function buildCertificatesHTML(record, splitByMember = true) {
    const left = record.leftTeam || {};
    const analytics = left.analytics || analyzeLearningBehavior(left.answerLogs || [], left.maxStreak || 0);
    const dateInfo = formatGameDate(record.timestamp);
    const members = Array.isArray(left.members) ? left.members.filter(Boolean) : [];

    // Recipients: each registered member gets their own printable page, or 1 team certificate if no members entered
    const recipients =
      splitByMember && members.length > 0
        ? members.map((name) => ({ name, isIndividual: true }))
        : [{ name: left.name || '冰雪史萊姆隊', isIndividual: false }];

    return recipients
      .map((rec, idx) => {
        const pageBreakClass = idx < recipients.length - 1 ? 'cert-page-break' : '';
        return `
          <section class="cert-sheet ${pageBreakClass}">
            <div class="cert-outer-border">
              <div class="cert-inner-border">
                <div class="cert-corner tl">❄️</div>
                <div class="cert-corner tr">❄️</div>
                <div class="cert-corner bl">⛄</div>
                <div class="cert-corner br">🐉</div>

                <div class="cert-top-tag">${DEV_META.title}</div>
                <h1 class="cert-main-title">榮 譽 獎 狀</h1>
                <div class="cert-award-ribbon">🏆 ${analytics.titleAward}</div>

                <div class="cert-recipient-line">
                  <span class="cert-class">${record.className || ''}</span>
                  <span class="cert-name">${rec.name}</span>
                  <span class="cert-suffix">${rec.isIndividual ? '同學' : '全體隊員'}</span>
                </div>

                <p class="cert-body">
                  於 <strong>${dateInfo.gregText}</strong> 參加 <strong>「${record.gradeLabel || ''}」</strong> 怪獸雪球比大小競賽
                  （所屬隊伍：<strong>${left.name || '冰雪史萊姆隊'}</strong>），表現亮眼：
                  完成 <strong>${analytics.total} 題</strong> 挑戰，答對率達 <strong>${analytics.accuracy}%</strong>，
                  最高連對 <strong>${analytics.maxStreak} 題</strong>，平均每題反應時間 <strong>${analytics.avgSec} 秒</strong>
                  （學習風格：<strong>${analytics.styleTag}</strong>）。
                </p>

                <div class="cert-comment-box">
                  <div class="cert-comment-label">✨ 老師的正向鼓勵評語</div>
                  <div class="cert-comment-text">${analytics.positiveComment}</div>
                </div>

                <div class="cert-footer">
                  <div class="cert-date-block">
                    <div class="cert-date-roc">${dateInfo.rocText}</div>
                    <div class="cert-date-greg">遊戲日期：${dateInfo.gregText}</div>
                    <div class="cert-sign-line">頒獎單位：貓老師 × 筱嵐 數學學習雪地實驗室（${DEV_META.version}）</div>
                  </div>
                  <div class="cert-stamp-wrap">
                    ${createCatPawStampSVG()}
                  </div>
                </div>
              </div>
            </div>
          </section>
        `;
      })
      .join('');
  }

  SG.analyzeLearningBehavior = analyzeLearningBehavior;
  SG.renderAnalyticsHTML = renderAnalyticsHTML;
  SG.buildCertificatesHTML = buildCertificatesHTML;
})(window);
