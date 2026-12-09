/**
 * Pure Vanilla JS Opening Cinematic & Camera Director (ZERO Three.js!)
 * Exact Storyboard:
 *   1. Face close-ups along Left Team lineup, then Right Team lineup (兩隊隊員列隊臉部特寫)
 *   2. Wide snowy pine forest shot from behind our team looking toward enemy (遠視我方背影拍對方)
 *   3. Orbit around enemy team sweeping back to frame our team from the front (環拍敵方拍我方正面)
 *   4. Dragons tilt heads skyward & shoot breath jets (龍系抬頭噴射)
 *   5. Enter Title Screen: "怪獸的數字比大小—雪球大賽" (程式方塊字) + START HUD + 貓老師 × 筱嵐 v1.0
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});
  const { v3, v3Lerp } = SG;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  class CinematicDirector {
    constructor(renderer, arena, leftChars, rightChars) {
      this.renderer = renderer;
      this.arena = arena;
      this.leftChars = leftChars;
      this.rightChars = rightChars;

      this.active = false;
      this.elapsed = 0;
      this.duration = 16.0;
      this.breathCooldown = 0;
      this.onComplete = null;
      this.onSubtitle = null;

      this.camPos = v3(0, 12.2, 20.5);
      this.camLook = v3(0, 1.8, -0.5);
    }

    start(onComplete, onSubtitle) {
      this.active = true;
      this.elapsed = 0;
      this.breathCooldown = 0;
      this.onComplete = onComplete;
      this.onSubtitle = onSubtitle;
    }

    skip() {
      if (!this.active) return;
      this.active = false;
      this.setBattleView(1.0);
      if (this.onComplete) this.onComplete();
    }

    setBattleView(lerpAlpha = 0.08) {
      const { width, height } = this.renderer;
      const classroom = width > 780 && height > 520 && width >= height;
      // Keep both teams above the answer controls and mirrored about the center line.
      const desiredPos = classroom ? v3(0, 13.0, 24.0) : v3(0, 12.2, 21.0);
      const desiredLook = classroom ? v3(0, -0.35, 0) : v3(0, 1.8, -0.5);
      this.camPos = v3Lerp(this.camPos, desiredPos, lerpAlpha);
      this.camLook = v3Lerp(this.camLook, desiredLook, lerpAlpha);
      this.renderer.setCamera(this.camPos, this.camLook);
    }

    setTitleOrbit(elapsedSec) {
      const angle = Math.sin(elapsedSec * 0.22) * 0.26;
      const desiredPos = v3(Math.sin(angle) * 20, 10.8, Math.cos(angle) * 20.5);
      const desiredLook = v3(0, 2.1, 0);
      this.camPos = v3Lerp(this.camPos, desiredPos, 0.05);
      this.camLook = v3Lerp(this.camLook, desiredLook, 0.05);
      this.renderer.setCamera(this.camPos, this.camLook);
    }

    update(dt) {
      if (!this.active) return;
      this.elapsed += dt;
      const t = this.elapsed;

      const leftDragon = this.leftChars.find((c) => c.type === 'dragon');
      const rightDragon = this.rightChars.find((c) => c.type === 'dragon');

      if (t < 1.8) {
        // Beat 1A-1: Left Team Dragon Hero Close-up (特寫我方冰霜龍)
        const p = easeInOutCubic(t / 1.8);
        this.camPos = v3(-6.2 + p * 0.4, 3.35 - p * 0.15, 1.3 - p * 1.1);
        this.camLook = v3(-10.0, 2.55, 0.0);
        if (this.onSubtitle) this.onSubtitle('我方主力「冰霜龍」霸氣登場！');
      } else if (t < 4.2) {
        // Beat 1A-2: Smooth Pull-Back to frame ALL Left Team teammates (拉遠呈現我方全員列隊)
        const p = easeInOutCubic((t - 1.8) / 2.4);
        this.camPos = v3Lerp(v3(-5.8, 3.2, 0.2), v3(-0.6, 5.4, 6.8), p);
        this.camLook = v3Lerp(v3(-10.0, 2.55, 0.0), v3(-7.6, 1.65, 0.0), p);
        if (this.onSubtitle) this.onSubtitle('我方怪獸小隊全員列隊登場！');
      } else if (t < 6.0) {
        // Beat 1B-1: Right Team Dragon Hero Close-up (特寫敵方烈焰龍)
        const p = easeInOutCubic((t - 4.2) / 1.8);
        this.camPos = v3(6.2 - p * 0.4, 3.35 - p * 0.15, -1.3 + p * 1.1);
        this.camLook = v3(10.0, 2.55, 0.0);
        if (this.onSubtitle) this.onSubtitle('敵方主力「烈焰龍」強勢現身！');
      } else if (t < 8.4) {
        // Beat 1B-2: Smooth Pull-Back to frame ALL Right Team teammates (拉遠呈現敵方全員列隊)
        const p = easeInOutCubic((t - 6.0) / 2.4);
        this.camPos = v3Lerp(v3(5.8, 3.2, -0.2), v3(0.6, 5.4, 6.8), p);
        this.camLook = v3Lerp(v3(10.0, 2.55, 0.0), v3(7.6, 1.65, 0.0), p);
        if (this.onSubtitle) this.onSubtitle('敵方怪獸小隊全員蓄勢待發！');
      } else if (t < 10.9) {
        // Beat 2: Wide snowy pine forest shot from behind our backs looking toward enemy
        const p = easeInOutCubic((t - 8.4) / 2.5);
        this.camPos = v3(-16.5 + p * 2.5, 6.2 + p * 1.6, 6.5 - p * 3.5);
        this.camLook = v3(6.5, 2.0, -0.5);
        if (this.onSubtitle) this.onSubtitle('銀白針葉林雪地戰場展開…');
      } else if (t < 13.5) {
        // Beat 3: Orbit around enemy team sweeping back to frame our team from the front
        const p = easeInOutCubic((t - 10.9) / 2.6);
        const angle = -0.35 + p * Math.PI * 0.95;
        const rad = 14.5;
        this.camPos = v3(
          2.5 + Math.cos(angle) * rad,
          5.8 + Math.sin(p * Math.PI) * 2.4,
          Math.sin(angle) * rad
        );
        this.camLook = v3Lerp(v3(8.0, 2.2, 0), v3(-8.0, 2.2, 0), p);
        if (this.onSubtitle) this.onSubtitle('雙方對峙，準備迎戰！');
      } else if (t < this.duration) {
        // Beat 4: Dragons tilt heads skyward & unleash frost/flame jets!
        const p = easeInOutCubic((t - 13.5) / (this.duration - 13.5));
        this.camPos = v3(0, 7.5 + p * 4.5, 16.5 + p * 4.0);
        this.camLook = v3(0, 3.2 - p * 1.2, 0);
        if (this.onSubtitle) this.onSubtitle('🐉 雙龍覺醒咆哮！雪球大賽即將開幕！');

        if (leftDragon) leftDragon.roarAmount = 1.0;
        if (rightDragon) rightDragon.roarAmount = 1.0;

        this.breathCooldown -= dt;
        if (this.breathCooldown <= 0) {
          this.breathCooldown = 0.08;
          if (leftDragon) this.arena.spawnDragonBreathJet(leftDragon.getMouthWorldPosition(), 0x38bdf8, 5);
          if (rightDragon) this.arena.spawnDragonBreathJet(rightDragon.getMouthWorldPosition(), 0xfb923c, 5);
        }
      } else {
        this.active = false;
        if (this.onComplete) this.onComplete();
        return;
      }

      this.renderer.setCamera(this.camPos, this.camLook);
    }
  }

  SG.CinematicDirector = CinematicDirector;
})(window);
