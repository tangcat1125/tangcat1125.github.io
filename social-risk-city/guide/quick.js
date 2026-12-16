(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const modal = byId("quickGuide"), trigger = byId("quickGuideOpen");
  const frames = [...modal.querySelectorAll("[data-guide-frame]")];
  const caption = byId("quickGuideCaption"), progress = byId("quickGuideProgress");
  const pause = byId("quickGuidePause");
  const captions = [
    "選小宇或小晴，再點「開始遊戲」。",
    "看到可疑訊息，點正在打字的草稿，不是「發布」。",
    "暫停有 15 秒。先看線索，再選擇查證、不轉傳或找大人。",
    "片尾後看獎狀和學生行為分析，跟孩子聊聊他的選擇。"
  ];
  const total = 15000;
  let raf = 0, baseline = 0, elapsed = 0, active = -1;
  function render(t) {
    const next = t < 3000 ? 0 : t < 7000 ? 1 : t < 11000 ? 2 : 3;
    progress.value = t;
    if (next === active) return;
    active = next;
    frames.forEach((frame, i) => { frame.hidden = i !== active; });
    caption.textContent = (active + 1) + "／4　" + captions[active];
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function tick(now) {
    raf = 0;
    if (!modal.open) return;
    elapsed = Math.min(total, now - baseline);
    render(elapsed);
    if (elapsed < total) raf = requestAnimationFrame(tick);
    else { pause.disabled = true; pause.textContent = "示範完畢"; }
  }
  function play() {
    baseline = performance.now() - elapsed;
    pause.disabled = false;
    pause.textContent = "暫停";
    raf = requestAnimationFrame(tick);
  }
  function replay() { stop(); elapsed = 0; render(0); play(); }
  trigger.addEventListener("click", () => {
    if (modal.open) return;
    modal.showModal();
    replay();
  });
  byId("quickGuideClose").addEventListener("click", () => modal.close());
  byId("quickGuideReplay").addEventListener("click", replay);
  pause.addEventListener("click", () => {
    if (raf) { stop(); pause.textContent = "繼續播放"; }
    else if (elapsed < total) play();
  });
  modal.addEventListener("close", () => {
    if (modal.open) return;
    stop();
    trigger.focus();
  });
})();
