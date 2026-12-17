"use strict";

/* ---------- 壞結局 60 秒獨立動畫橋接器（iframe + postMessage） ---------- */
let badFilmFrame = null;
let badFilmListen = null;

function closeBadEndingFilm() {
  if (badFilmListen) {
    window.removeEventListener("message", badFilmListen);
    badFilmListen = null;
  }
  if (badFilmFrame) {
    badFilmFrame.remove();
    badFilmFrame = null;
  }
  if (typeof setBgmPaused === "function") setBgmPaused(false);
}

function playBadEndingFilm(onDone) {
  closeBadEndingFilm();
  if (typeof setBgmPaused === "function") setBgmPaused(true);

  const frame = document.createElement("iframe");
  frame.id = "badEndingFilmFrame";
  frame.title = "壞結局 60 秒動畫";
  frame.srcdoc = RELEASE_FILM_VIEWS.bad;
  frame.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100dvh;border:0;z-index:200;background:#07030d;";
  badFilmFrame = frame;

  const badChoices = (S && S.log ? S.log.choices : [])
    .filter((c) => c.kind !== "good")
    .map((c) => ({ title: c.title, label: c.label, platform: c.platform }));

  function sendStart() {
    try {
      frame.contentWindow.postMessage(
        {
          type: "bad-film-start",
          hero: S ? S.hero : "yu",
          donkey: donkeyLevel(),
          sound: typeof bgmOn === "boolean" ? bgmOn : true,
          badChoices
        },
        "*"
      );
    } catch (e) {}
  }

  badFilmListen = (e) => {
    if (!badFilmFrame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === "bad-film-ready") sendStart();
    if (e.data.type === "bad-film-done") {
      closeBadEndingFilm();
      if (onDone) onDone();
    }
  };
  window.addEventListener("message", badFilmListen);
  frame.addEventListener("error", () => {
    closeBadEndingFilm();
    if (onDone) onDone();
  }, { once: true });

  document.body.appendChild(frame);
}

/* ---------- 善結局 40 秒快樂圈圈舞動畫橋接器（iframe + postMessage） ---------- */
let goodFilmFrame = null;
let goodFilmListen = null;

function closeGoodEndingFilm() {
  if (goodFilmListen) {
    window.removeEventListener("message", goodFilmListen);
    goodFilmListen = null;
  }
  if (goodFilmFrame) {
    goodFilmFrame.remove();
    goodFilmFrame = null;
  }
  if (typeof setBgmPaused === "function") setBgmPaused(false);
}

function playGoodEndingFilm(onDone) {
  closeGoodEndingFilm();
  if (typeof setBgmPaused === "function") setBgmPaused(true);

  const frame = document.createElement("iframe");
  frame.id = "goodEndingFilmFrame";
  frame.title = "善結局快樂圈圈舞動畫";
  frame.srcdoc = RELEASE_FILM_VIEWS.good;
  frame.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100dvh;border:0;z-index:200;background:#8fd8ef;";
  goodFilmFrame = frame;

  const guarded = S && S.guarded && S.guarded.length ? S.guarded.slice(0, 5) : [];

  function sendStart() {
    try {
      frame.contentWindow.postMessage(
        {
          type: "good-film-start",
          hero: S ? S.hero : "yu",
          sound: typeof bgmOn === "boolean" ? bgmOn : true,
          guarded
        },
        "*"
      );
    } catch (e) {}
  }

  goodFilmListen = (e) => {
    if (!goodFilmFrame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === "good-film-ready") sendStart();
    if (e.data.type === "good-film-done") {
      closeGoodEndingFilm();
      if (onDone) onDone();
    }
  };
  window.addEventListener("message", goodFilmListen);
  frame.addEventListener("error", () => {
    closeGoodEndingFilm();
    if (onDone) onDone();
  }, { once: true });

  document.body.appendChild(frame);
}
