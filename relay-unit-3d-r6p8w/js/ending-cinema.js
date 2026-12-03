/**
 * Dedicated American Sports-Movie Ending Cutscene (js/ending-cinema.js)
 *
 * Storyboard (15.5 seconds — plays regardless of which team wins!):
 *  Beat 1 (0.0–4.2s): 美式誇張慢動作衝線 — 最後一棒慢動作衝破終點彩帶，火花四射！
 *  Beat 2 (4.2–8.2s): 所有隊友冒著感動眼淚衝上來緊緊擁抱最後一棒！
 *  Beat 3 (8.2–12.2s): 疲倦的勝者牽起輸家的手（或翅膀），熱血對話框鼓勵：
 *                      「下次我們再比一次吧！我們也會盡全力的！」
 *  Beat 4 (12.2–15.5s): 雙方在金色夕陽下溫馨擁抱 → 回到啟始主畫面（已自動存檔與分析）！
 *
 * Co-crafted by 貓老師 × 筱嵐 · v1.0 · 2026-12-03
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const THREE = global.THREE;

  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  class RelayEndingCinema {
    constructor(stage) {
      this.stage = stage;
      this.scene = stage.scene;
      this.camera = stage.camera;
      this.duration = 15.5;
      this.elapsed = 0;
      this.active = false;
      this.winnerName = '閃電怪獸隊';
      this.loserName = '烈焰怪獸隊';

      this.root = new THREE.Group();
      this.root.visible = false;
      this.scene.add(this.root);

      this._buildStaticProps();
    }

    _buildStaticProps() {
      // Finish Line Tape Posts & Two Halves of Breakable Tape
      const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.6, 10);
      const postMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.4, roughness: 0.3 });
      const pL = new THREE.Mesh(postGeo, postMat); pL.position.set(0, 1.8, 6.2);
      const pR = new THREE.Mesh(postGeo, postMat); pR.position.set(0, 1.8, 13.0);
      this.root.add(pL, pR);

      const tapeMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.35, side: THREE.DoubleSide });
      this.tapeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 3.4), tapeMat);
      this.tapeL.position.set(0, 1.35, 7.9);
      this.tapeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 3.4), tapeMat);
      this.tapeR.position.set(0, 1.35, 11.3);
      this.root.add(this.tapeL, this.tapeR);

      // Giant Golden Sunset Disc for Beat 4!
      this.sunsetSun = new THREE.Mesh(
        new THREE.CircleGeometry(18, 36),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      this.sunsetSun.position.set(0, 12, -26);
      this.sunsetSun.visible = false;
      this.root.add(this.sunsetSun);

      // Dynamic cast holder
      this.castGroup = new THREE.Group();
      this.root.add(this.castGroup);
    }

    start(opts = {}) {
      this.active = true;
      this.elapsed = 0;
      this.winnerName = opts.winnerName || '閃電怪獸隊';
      this.loserName = opts.loserName || '烈焰怪獸隊';
      const winId = opts.winRunnerId || 'dragon';
      const loseId = opts.loseRunnerId || 'tiger';
      const winDragon = opts.winDragon || 'ice';
      const loseDragon = opts.loseDragon || 'flame';

      while (this.castGroup.children.length) this.castGroup.remove(this.castGroup.children[0]);

      // 1. Winning Anchor Runner (100% Original Model!)
      this.winAnchor = UR.createRunnerMesh(winId, winDragon, 0x38bdf8);
      this.winAnchor.group.scale.setScalar(1.45);
      this.castGroup.add(this.winAnchor.group);

      // 2. Rival Runner (100% Original Model!)
      this.loseAnchor = UR.createRunnerMesh(loseId, loseDragon, 0xf43f5e);
      this.loseAnchor.group.scale.setScalar(1.4);
      this.castGroup.add(this.loseAnchor.group);

      // 3. Teammates rushing in with tears of joy!
      const mateIds = ['slime_blue', 'slime_red', 'tiger', 'zombie', 'skeleton'];
      this.teammates = mateIds.map((id, i) => {
        const r = UR.createRunnerMesh(id, winDragon, i % 2 === 0 ? 0x38bdf8 : 0xfde047);
        r.baton.visible = false;
        r.group.scale.setScalar(1.18);
        this.castGroup.add(r.group);
        return r;
      });

      this.tapeL.rotation.set(0, 0, 0);
      this.tapeR.rotation.set(0, 0, 0);
      this.tapeL.position.set(0, 1.35, 7.9);
      this.tapeR.position.set(0, 1.35, 11.3);
    }

    stop() {
      this.active = false;
      this.root.visible = false;
      this.sunsetSun.visible = false;
      this.camera.fov = 54;
      this.camera.updateProjectionMatrix();
      this.scene.background.setHex(0x7dd3fc);
      this.scene.fog.color.setHex(0xbae6fd);
    }

    update(dt, time, elSubtitle, onComplete) {
      if (!this.active) return;
      this.elapsed += dt;
      const t = this.elapsed;

      this.root.visible = true;
      this.stage.trackGroup.visible = true;
      this.stage.previewGroup.visible = false;
      this.stage.batonPassGroup.visible = false;
      if (this.stage.activeLeftRig) this.stage.activeLeftRig.group.visible = false;
      if (this.stage.activeRightRig) this.stage.activeRightRig.group.visible = false;

      const ctx = this.stage.octx;
      ctx.clearRect(0, 0, this.stage.width, this.stage.height);

      const zCenter = 9.6;

      if (t < 4.2) {
        // === BEAT 1: Epic American Slow-Motion Finish Tape Break! ===
        const p = easeInOut(t / 4.2);
        this.sunsetSun.visible = false;
        this.scene.background.setHex(0x60c5ff);
        this.scene.fog.color.setHex(0xbae6fd);

        const wx = -5.5 + p * 7.2; // crosses x = 0 around p = 0.76 (t ~ 3.2s)!
        this.winAnchor.group.position.set(wx, 0, zCenter - 0.6);
        this.winAnchor.group.rotation.y = Math.PI / 2;
        this.winAnchor.inner.rotation.x = 0.25;
        this.stage._animateRig(this.winAnchor, time, 0.35, false); // Dramatic 0.35x slow-mo!

        this.loseAnchor.group.position.set(wx - 4.2, 0, zCenter + 1.4);
        this.loseAnchor.group.rotation.y = Math.PI / 2;
        this.stage._animateRig(this.loseAnchor, time, 0.35, false);

        for (const m of this.teammates) m.group.visible = false;

        // Snap the red finish tape when winner crosses x = 0!
        if (wx >= -0.2) {
          const snap = Math.min(1, (wx + 0.2) / 2.0);
          this.tapeL.rotation.y = -snap * 1.1;
          this.tapeL.position.set(snap * 1.4, 1.35 + snap * 0.35, 7.9 - snap * 0.6);
          this.tapeR.rotation.y = snap * 1.1;
          this.tapeR.position.set(snap * 1.4, 1.35 + snap * 0.35, 11.3 + snap * 0.6);
        }

        // Dramatic low-angle side-front slow-mo tracking shot
        this.camera.fov = 38;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(wx + 4.8, 1.85, zCenter + 5.2);
        this.camera.lookAt(wx + 0.4, 1.35, zCenter);

        elSubtitle.textContent = `🏁 美式慢動作衝線！！「${this.winnerName}」最後一棒全力撞破終點彩帶！！`;
      } else if (t < 8.2) {
        // === BEAT 2: All Teammates Rush In With Tears of Joy to Hug the Anchor Runner! ===
        const p = easeInOut((t - 4.2) / 4.0);
        this.sunsetSun.visible = false;
        this.scene.background.setHex(0x7dd3fc);
        this.scene.fog.color.setHex(0xbae6fd);

        this.winAnchor.group.position.set(1.8, 0, zCenter);
        this.winAnchor.group.rotation.y = 0;
        this.winAnchor.inner.rotation.x = 0.12; // Panting exhausted!
        this.stage._animateRig(this.winAnchor, time, 0.35, false, 'idle');

        this.loseAnchor.group.position.set(-3.2, 0, zCenter + 1.2);
        this.loseAnchor.group.rotation.y = Math.PI / 2;
        this.stage._animateRig(this.loseAnchor, time, 0.3, false, 'idle');

        // Teammates rush in toward (1.8, 0, zCenter) and huddle around!
        this.teammates.forEach((m, i) => {
          m.group.visible = true;
          const a = (i / this.teammates.length) * Math.PI * 2 + 0.4;
          const dist = 7.2 - p * 5.2; // Rushes from 7.2u right into a tight 2.0u hug!
          m.group.position.set(1.8 + Math.cos(a) * dist, 0, zCenter + Math.sin(a) * dist);
          m.group.rotation.y = Math.atan2(1.8 - m.group.position.x, zCenter - m.group.position.z);
          this.stage._animateRig(m, time + i * 0.4, p < 0.7 ? 1.5 : 0.7, false);
        });

        const orb = p * Math.PI * 0.9;
        this.camera.fov = 48;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(1.8 + Math.sin(orb) * 8.2, 3.8, zCenter + Math.cos(orb) * 8.2);
        this.camera.lookAt(1.8, 1.3, zCenter);

        // Draw sparkling cartoon tears of joy (💧✨) flying around!
        ctx.save();
        ctx.font = '28px sans-serif';
        for (let i = 0; i < 12; i++) {
          const tx = this.stage.width * (0.28 + ((i * 73) % 44) / 100);
          const ty = this.stage.height * (0.25 + ((i * 41 + t * 26) % 42) / 100);
          ctx.fillText(i % 2 === 0 ? '💧' : '✨', tx, ty);
        }
        ctx.restore();

        elSubtitle.textContent = '😭✨ 全體隊友冒著感動的眼淚衝上來緊緊擁抱最後一棒！！';
      } else if (t < 12.2) {
        // === BEAT 3: Sportsmanship — Exhausted Winner Holds Loser's Hand/Wing + Passionate Speech Bubble! ===
        const p = easeInOut((t - 8.2) / 4.0);
        this.sunsetSun.visible = true;
        this.scene.background.setHex(0xfb923c);
        this.scene.fog.color.setHex(0xfdba74);

        this.winAnchor.group.position.set(0.85, 0, zCenter);
        this.winAnchor.group.rotation.y = -Math.PI / 2; // Facing opponent!
        this.winAnchor.inner.rotation.x = 0.08;
        this.stage._animateRig(this.winAnchor, time, 0.45, false, 'idle');

        this.loseAnchor.group.position.set(-0.85, 0, zCenter);
        this.loseAnchor.group.rotation.y = Math.PI / 2; // Facing winner!
        this.stage._animateRig(this.loseAnchor, time, 0.45, false, 'idle');

        // Teammates cheering warmly in background
        this.teammates.forEach((m, i) => {
          m.group.visible = true;
          m.group.position.set(-5.5 + i * 2.7, 0, zCenter - 4.2);
          m.group.rotation.y = 0;
          this.stage._animateRig(m, time + i, 0.5, false, 'idle');
        });

        this.camera.fov = 36;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(Math.sin(p * 0.5) * 1.2, 2.2, zCenter + 6.4 - p * 1.1);
        this.camera.lookAt(0, 1.5, zCenter);

        // Passionate Comic Speech Bubble!
        ctx.save();
        const bx = this.stage.width * 0.5, by = this.stage.height * 0.2;
        const msg = '「下次我們再比一次吧！我們也會盡全力的！」';
        ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
        const bw = ctx.measureText(msg).width + 54;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - 32, bw, 64, 22);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔥 ' + msg, bx, by);
        ctx.restore();

        elSubtitle.textContent = '🤝 雖然精疲力盡，但展現滿滿運動家精神，牽起對方的手彼此打氣！';
      } else if (t < this.duration) {
        // === BEAT 4: Both Teams Hugging Together Under the Golden Sunset! ===
        const p = easeInOut((t - 12.2) / (this.duration - 12.2));
        this.sunsetSun.visible = true;
        this.scene.background.setHex(0xea580c);
        this.scene.fog.color.setHex(0xfb923c);

        // Winner & Loser lean into a warm sunset hug!
        this.winAnchor.group.position.set(0.45, 0, zCenter);
        this.winAnchor.group.rotation.y = -Math.PI / 2;
        this.loseAnchor.group.position.set(-0.45, 0, zCenter);
        this.loseAnchor.group.rotation.y = Math.PI / 2;

        // Teammates gather in a big warm circle under the sunset!
        this.teammates.forEach((m, i) => {
          m.group.visible = true;
          const a = (i / this.teammates.length) * Math.PI * 2;
          m.group.position.set(Math.cos(a) * 2.8, 0, zCenter + Math.sin(a) * 2.2);
          m.group.rotation.y = Math.atan2(-m.group.position.x, zCenter - m.group.position.z);
        });

        // Slow emotional pull-back against the giant setting sun!
        this.camera.fov = 46;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(0, 2.6 + p * 3.8, zCenter + 6.5 + p * 8.5);
        this.camera.lookAt(0, 2.2, zCenter - 4);

        elSubtitle.textContent = '🌅 雙方在溫暖的夕陽下互相擁抱！學習紀錄已自動存檔，即將回到主畫面…';
      } else {
        this.stop();
        if (onComplete) onComplete();
        return;
      }

      // American Movie Letterbox Black Bars (電影上下黑邊，質感瞬間拉滿！)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(0, 0, this.stage.width, 36);
      ctx.fillRect(0, this.stage.height - 36, this.stage.width, 36);

      this.stage.renderer.render(this.scene, this.camera);
    }
  }

  UR.RelayEndingCinema = RelayEndingCinema;
})(window);
