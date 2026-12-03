/**
 * Dedicated Ending Cinema Page Controller (js/ending-main.js)
 * Standalone page for ending.html — plays the 15.5s American Sports-Movie slow-mo finish & sunset hug
 * with its own fresh WebGL context, then navigates cleanly back to index.html?from=ending!
 *
 * Co-crafted by 貓老師 × 筱嵐 · v1.0 · 2026-12-03
 */

(function (global) {
  const {
    printDeveloperTrace,
    attachHiddenWatermark,
    sound,
    RelayTrackStage,
    RelayEndingCinema,
  } = global.UnitRelayGame;

  printDeveloperTrace();
  attachHiddenWatermark(window);

  const PENDING_ENDING_KEY = 'unit_relay_pending_ending_v1';
  const stage = new RelayTrackStage(document.getElementById('stage-canvas'));
  const endingCinema = new RelayEndingCinema(stage);
  const elSub = document.getElementById('intro-subtitle');

  const params = new URLSearchParams(window.location.search);
  const isDemo = params.get('demo') === '1';

  let opts = {
    winnerName: '閃電怪獸隊',
    loserName: '烈焰怪獸隊',
    winRunnerId: 'dragon',
    loseRunnerId: 'tiger',
    winDragon: 'ice',
    loseDragon: 'flame',
    fromRace: false,
  };

  if (!isDemo) {
    try {
      const raw = localStorage.getItem(PENDING_ENDING_KEY);
      if (raw) {
        opts = Object.assign(opts, JSON.parse(raw));
        localStorage.removeItem(PENDING_ENDING_KEY);
      }
    } catch {}
  }

  let finished = false;
  function goHome() {
    if (finished) return;
    finished = true;
    endingCinema.stop();
    window.location.href = opts.fromRace ? './index.html?from=ending' : './index.html?skipIntro=1';
  }

  window.addEventListener('resize', () => stage.resize());
  document.getElementById('btn-skip-ending').addEventListener('click', () => {
    sound.playClick();
    goHome();
  });

  endingCinema.start(opts);

  let prev = performance.now();
  function tick(now) {
    if (finished) return;
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;
    endingCinema.update(dt, sec, elSub, goHome);
  }
  requestAnimationFrame(tick);
})(window);
