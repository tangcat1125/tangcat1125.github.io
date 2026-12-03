/**
 * Title & Opening Cinema Controller (js/title-main.js)
 * Dedicated standalone controller for index.html so WebGL memory stays light & crash-free!
 * Navigates cleanly to:
 *  - ./race.html   (Setup + 400m Relay Race + 5s Baton Pass)
 *  - ./ending.html (15.5s American Sports-Movie Ending Cutscene)
 *
 * Co-crafted by 貓老師 × 筱嵐 · v1.0 · 2026-12-03
 */

(function (global) {
  const {
    DEV_META,
    printDeveloperTrace,
    attachHiddenWatermark,
    sound,
    loadRecords,
    clearRecords,
    exportRecordsToFile,
    importRecordsFromFile,
    analyzeLearningBehavior,
    renderAnalyticsHTML,
    buildCertificatesHTML,
    RelayTrackStage,
    RelayIntroCinema,
  } = global.UnitRelayGame;

  printDeveloperTrace();
  attachHiddenWatermark(window);

  const stage = new RelayTrackStage(document.getElementById('stage-canvas'));
  const introCinema = new RelayIntroCinema(stage);

  const elIntroOv = document.getElementById('intro-overlay');
  const elIntroSub = document.getElementById('intro-subtitle');
  const elTitle = document.getElementById('title-overlay');
  const elResult = document.getElementById('result-modal');
  const elCert = document.getElementById('cert-modal');
  const elRecords = document.getElementById('records-modal');
  const elToast = document.getElementById('toast');
  const btnLastAnalysis = document.getElementById('btn-last-analysis');

  let viewState = 'INTRO'; // INTRO | TITLE
  let devClicks = 0;
  let currentCertRecord = null;
  let currentCertSide = 'left';

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => elToast.classList.add('hidden'), 3600);
  }

  function refreshLatestAnalysisBtn() {
    const list = loadRecords();
    if (list.length > 0) {
      currentCertRecord = list[0];
      btnLastAnalysis.classList.remove('hidden');
    } else {
      btnLastAnalysis.classList.add('hidden');
    }
  }

  function enterTitleScreen(snapCamera = false) {
    introCinema.stop();
    if (snapCamera) {
      stage.camera.position.set(0, 14.5, 25.5);
      stage.camera.lookAt(0, 1.4, 8.2);
    }
    elIntroOv.classList.add('hidden');
    elTitle.style.opacity = '0';
    elTitle.style.transition = 'opacity 0.55s ease';
    elTitle.classList.remove('hidden');
    requestAnimationFrame(() => { elTitle.style.opacity = '1'; });
    viewState = 'TITLE';
    refreshLatestAnalysisBtn();
  }

  function startIntroCinema() {
    elTitle.classList.add('hidden');
    elResult.classList.add('hidden');
    elRecords.classList.add('hidden');
    elIntroOv.classList.remove('hidden');
    introCinema.start();
    viewState = 'INTRO';
  }

  function populateResultModalFromRecord(rec) {
    if (!rec) return;
    currentCertRecord = rec;
    const lt = rec.leftTeam || {};
    const rt = rec.rightTeam || {};
    const lAna = lt.analytics || analyzeLearningBehavior(lt.answerLogs || [], lt.maxStreak || 0);
    const rAna = rt.analytics || analyzeLearningBehavior(rt.answerLogs || [], rt.maxStreak || 0);
    const isAI = rec.mode === 'AI中階代理';

    document.getElementById('result-title').textContent = rec.winner === '平手！' ? '🤝 雙方平手！' : `🏆 恭喜「${rec.winner}」奪得接力冠軍！`;
    document.getElementById('result-reason').textContent = rec.reason || `${rec.className || ''}・${rec.gradeLabel || ''}`;
    document.getElementById('result-stats').innerHTML = `
      <div class="stat-box"><strong>🔵 ${lt.name || '左隊'}</strong><br/>組員：${(lt.members || []).join('、') || '未登記'}<br/>答對：<b>${lt.correct || 0}/${lt.total || 0}</b>（${lAna.accuracy}%）｜平均 ${lAna.avgSec} 秒</div>
      <div class="stat-box"><strong>🔴 ${rt.name || '右隊'}</strong><br/>組員：${isAI ? '🤖 AI 中階代理' : (rt.members || []).join('、') || '未登記'}<br/>答對：<b>${rt.correct || 0}/${rt.total || 0}</b>（${rAna.accuracy}%）｜平均 ${rAna.avgSec} 秒</div>
    `;
    let anaHTML = renderAnalyticsHTML(lt.name || '左隊', lt.answerLogs || [], lt.maxStreak || 0);
    if (!isAI && (rt.answerLogs || []).length > 0) anaHTML += renderAnalyticsHTML(rt.name || '右隊', rt.answerLogs || [], rt.maxStreak || 0);
    document.getElementById('result-analytics').innerHTML = anaHTML;
    document.getElementById('btn-open-cert-right').classList.toggle('hidden', isAI);
  }

  function openCertModal(rec, side = 'left') {
    if (!rec) return;
    currentCertRecord = rec;
    currentCertSide = side;
    document.getElementById('cert-print-area').innerHTML = buildCertificatesHTML(rec, document.getElementById('chk-split-member').checked, side);
    elCert.classList.remove('hidden');
  }

  function openRecordsModal() {
    const list = loadRecords();
    const box = document.getElementById('records-list');
    box.innerHTML = list.length === 0
      ? '<div class="record-item">目前尚無學習紀錄，完成一場接力賽後會自動儲存喔！</div>'
      : list.map((r, i) => `
          <div class="record-item">
            <div class="record-item-head"><span>${r.className || ''}・${r.gradeLabel || ''}</span><span>${new Date(r.timestamp).toLocaleString('zh-TW')}</span></div>
            <div>🏆 勝方：<b>${r.winner}</b>｜🔵 ${r.leftTeam?.name}：答對 ${r.leftTeam?.correct}/${r.leftTeam?.total}（${r.leftTeam?.accuracy}%）</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" class="btn-pill" style="padding:4px 12px;font-size:0.78rem;" data-ana="${i}">📊 查看學習分析</button>
              <button type="button" class="btn-pill btn-cert-pill" style="padding:4px 12px;font-size:0.78rem;" data-i="${i}">🏅 列印本次獎狀</button>
            </div>
          </div>
        `).join('');
    box.querySelectorAll('button[data-ana]').forEach((b) => b.addEventListener('click', () => {
      const rec = list[Number(b.getAttribute('data-ana'))];
      elRecords.classList.add('hidden');
      populateResultModalFromRecord(rec);
      elResult.classList.remove('hidden');
    }));
    box.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => openCertModal(list[Number(b.getAttribute('data-i'))], 'left')));
    elRecords.classList.remove('hidden');
  }

  let prev = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;

    if (viewState === 'INTRO') {
      introCinema.update(dt, sec, elIntroSub, enterTitleScreen);
    } else {
      introCinema.renderTitleBriefing(sec);
    }
  }

  // --- Events ---
  window.addEventListener('resize', () => stage.resize());
  document.getElementById('btn-skip-intro').addEventListener('click', () => { sound.playClick(); enterTitleScreen(); });
  document.getElementById('btn-replay-intro').addEventListener('click', () => { sound.playClick(); startIntroCinema(); });
  document.getElementById('btn-start').addEventListener('click', () => { sound.playClick(); window.location.href = './race.html'; });
  document.getElementById('btn-demo-ending').addEventListener('click', () => { sound.playClick(); window.location.href = './ending.html?demo=1'; });
  btnLastAnalysis.addEventListener('click', () => {
    sound.playClick();
    const list = loadRecords();
    if (list.length > 0) {
      populateResultModalFromRecord(list[0]);
      elResult.classList.remove('hidden');
    } else {
      openRecordsModal();
    }
  });
  document.getElementById('btn-open-records-title').addEventListener('click', () => { sound.playClick(); openRecordsModal(); });
  document.getElementById('btn-close-records').addEventListener('click', () => elRecords.classList.add('hidden'));
  document.getElementById('btn-close-result').addEventListener('click', () => elResult.classList.add('hidden'));
  document.getElementById('btn-back-title').addEventListener('click', () => elResult.classList.add('hidden'));
  document.getElementById('btn-play-again').addEventListener('click', () => { sound.playClick(); window.location.href = './race.html'; });
  document.getElementById('btn-open-cert-left').addEventListener('click', () => openCertModal(currentCertRecord, 'left'));
  document.getElementById('btn-open-cert-right').addEventListener('click', () => openCertModal(currentCertRecord, 'right'));
  document.getElementById('btn-close-cert').addEventListener('click', () => elCert.classList.add('hidden'));
  document.getElementById('chk-split-member').addEventListener('change', () => { if (currentCertRecord) openCertModal(currentCertRecord, currentCertSide); });
  document.getElementById('btn-print-certs').addEventListener('click', () => window.print());
  document.getElementById('btn-export-now').addEventListener('click', () => { exportRecordsToFile(); showToast('💾 已匯出學習紀錄！'); });
  document.getElementById('btn-export-json').addEventListener('click', () => { exportRecordsToFile(); showToast('💾 已匯出學習紀錄！'); });
  document.getElementById('input-import-json').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { const r = await importRecordsFromFile(f); showToast(`✅ 匯入 ${r.imported} 筆紀錄！`); openRecordsModal(); refreshLatestAnalysisBtn(); } catch (err) { showToast(`❌ ${err.message}`); }
    e.target.value = '';
  });
  document.getElementById('btn-clear-records').addEventListener('click', () => { clearRecords(); openRecordsModal(); refreshLatestAnalysisBtn(); });
  document.getElementById('dev-badge').addEventListener('click', () => { sound.playClick(); showToast(DEV_META.easterEggQuotes[devClicks++ % DEV_META.easterEggQuotes.length]); });

  // Boot: skip opening cinema when returning from race or ending!
  const params = new URLSearchParams(window.location.search);
  const from = params.get('from');
  if (params.get('skipIntro') === '1' || from === 'ending' || from === 'race') {
    enterTitleScreen(true);
    if (from === 'ending') {
      showToast('🌅 比賽紀錄已自動存檔！可點「📊 查看最新學習分析與獎狀」或「📚 存檔管理」檢視與列印！');
    }
  } else {
    startIntroCinema();
  }
  requestAnimationFrame(tick);
})(window);
