/**
 * 3D 400m Standard Oval Athletic Track Stage + 5-Second Cinematic Baton-Pass Renderer
 * - Overhead view of a 400m oval track (200m per half-lap relay handoff zones!)
 * - 3D Character Turntable Preview for Roster Demonstration
 * - 5-Second Movie-Style "All-Out Sprint & Baton Handoff" Cutscene!
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const THREE = global.THREE;

  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Exact pixel-to-world geometry matching the 1600×900 CanvasTexture on the 68×38.25 plane (0.0425 u/px):
  // - Straightaway: 620px × 0.0425 = 26.35u
  // - Inner grass curb: 200px × 0.0425 = 8.50u
  // - Lane divider:     255px × 0.0425 = 10.8375u
  // - Outer track curb: 310px × 0.0425 = 13.175u
  // => Center of Track = 10.84u; Lane 1 (inner) center = 9.67u (-1.17); Lane 2 (outer) center = 12.01u (+1.17)!
  const STRAIGHT_LEN = 26.35;
  const CURVE_R = 10.84;
  const LANE_1_OFFSET = -1.00; // r = 9.84u (1.34u clear of 8.50u inner white curb!)
  const LANE_2_OFFSET =  1.10; // r = 11.94u (1.23u clear of 13.175u outer white curb!)

  function clampLaneOffset(off) {
    // Strictly keep every runner + foot ring cleanly inside the brick-red track (9.76u .. 12.10u)!
    return Math.max(-1.08, Math.min(1.26, off));
  }

  function metersToTrackPoint(meters, laneOffset = 0) {
    // Normalize into [0, 400)
    const m = ((meters % 400) + 400) % 400;
    const r = CURVE_R + clampLaneOffset(laneOffset);
    const halfS = STRAIGHT_LEN * 0.5;

    if (m < 100) {
      // Bottom straight: left (-halfS) -> right (+halfS), running +X
      const t = m / 100;
      return { x: -halfS + t * STRAIGHT_LEN, z: r, yaw: Math.PI / 2 };
    } else if (m < 200) {
      // Right curve: bottom (+r) -> top (-r), counter-clockwise!
      const a = ((m - 100) / 100) * Math.PI; // 0 .. PI
      const x = halfS + Math.sin(a) * r;
      const z = Math.cos(a) * r;
      return { x, z, yaw: Math.PI / 2 + a };
    } else if (m < 300) {
      // Top straight: right (+halfS) -> left (-halfS), running -X
      const t = (m - 200) / 100;
      return { x: halfS - t * STRAIGHT_LEN, z: -r, yaw: -Math.PI / 2 };
    } else {
      // Left curve: top (-r) -> bottom (+r)
      const a = ((m - 300) / 100) * Math.PI;
      const x = -halfS - Math.sin(a) * r;
      const z = -Math.cos(a) * r;
      return { x, z, yaw: -Math.PI / 2 + a };
    }
  }

  class RelayTrackStage {
    constructor(canvas) {
      this.canvas = canvas;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.popups = [];

      // 2D Overlay for speed lines, sweat & floating distance popups
      this.overlay = document.createElement('canvas');
      this.overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;';
      document.body.appendChild(this.overlay);
      this.octx = this.overlay.getContext('2d');

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x7dd3fc);
      this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.0065);

      this.camera = new THREE.PerspectiveCamera(44, this.width / this.height, 0.1, 250);
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;

      this.scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x86efac, 1.1));
      const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
      sun.position.set(20, 38, 22);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
      sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28;
      this.scene.add(sun);

      this._build400mTrack();

      // Dynamic runner holders
      this.activeLeftRig = null;
      this.activeRightRig = null;
      this.batonPassGroup = new THREE.Group();
      this.batonPassGroup.visible = false;
      this.scene.add(this.batonPassGroup);

      // Turntable Preview Holder (for Roster Demo!)
      this.previewGroup = new THREE.Group();
      this.previewGroup.position.set(0, 0.5, 0);
      this.previewGroup.visible = false;
      this.scene.add(this.previewGroup);

      // Stephen Chow (周星馳式) Exaggerated Movie Camera State!
      // Includes: Dutch Angle Tilt, Dramatic FOV Warp (44° <-> 82° / 24°), Camera Shake, Gag Captions!
      this.streakCam = {
        active: false,
        timer: 0,
        duration: 2.8,
        side: 'left',
        mode: 'pullAway', // 'pullAway' | 'catchUp' | 'wrongGag'
        streak: 3,
        gagText: '',
      };
      this.shakeMag = 0;
      this.sprintFxTimer = 0;
      this.sprintFxSide = 'left';
      this.fallState = {
        left: { active: false, timer: 0, duration: 2.8 },
        right: { active: false, timer: 0, duration: 2.8 },
      };
      this.targetFov = 54;
      this.targetRoll = 0;
      this.cameraMode = 'front'; // Default: 'front' (前方誇飾鏡頭拍兩隊賣力奔跑!) | 'overhead' (400m上拍全景)
      this._camPos = new THREE.Vector3(0, 8.5, 22.0);
      this._camLook = new THREE.Vector3(0, 1.5, 9.5);
      this._leftLaneCur = LANE_1_OFFSET;
      this._rightLaneCur = LANE_2_OFFSET;

      this.resize();
    }

    toggleCameraMode() {
      this.cameraMode = this.cameraMode === 'front' ? 'overhead' : 'front';
      return this.cameraMode;
    }

    triggerStreakCamera(side, isLeading, streakCount) {
      const leadGags = [
        `🔥 連對 ${streakCount} 題！這就是傳說中的輕功水上飄！！`,
        `💨 連對 ${streakCount} 題！太快啦～連攝影師都追不上啦！！`,
        `⚡ 連對 ${streakCount} 題！我還沒用力你就落後了？！`,
      ];
      const chaseGags = [
        `🔥 連對 ${streakCount} 題！少林功夫好耶～急速超車啦！！`,
        `⚡ 連對 ${streakCount} 題！別跑！本座這就追上你！！`,
        `🚀 連對 ${streakCount} 題！燃燒吧小宇宙～逆轉暴衝！！`,
      ];
      const pool = isLeading ? leadGags : chaseGags;
      this.streakCam = {
        active: true,
        timer: 0,
        duration: 2.8,
        side,
        mode: isLeading ? 'pullAway' : 'catchUp',
        streak: streakCount,
        gagText: pool[streakCount % pool.length],
      };
      this.shakeMag = 0.55;
    }

    triggerWrongGagCamera(side) {
      const gags = ['……？！算錯啦～快看小指引！', '哎呀！絆到自己的腳啦！', '少林功夫好耶…咦？算錯了！'];
      this.streakCam = {
        active: true,
        timer: 0,
        duration: 1.25,
        side,
        mode: 'wrongGag',
        streak: 0,
        gagText: gags[Math.floor(Math.random() * gags.length)],
      };
      this.shakeMag = 0.35;
    }

    triggerPunchShake(mag = 0.28, side = 'left') {
      this.shakeMag = Math.max(this.shakeMag, mag);
      this.sprintFxTimer = Math.max(this.sprintFxTimer, 1.35);
      this.sprintFxSide = side;
    }

    triggerFallDown(side = 'left', duration = 2.8) {
      this.fallState[side] = { active: true, timer: 0, duration };
      this.shakeMag = Math.max(this.shakeMag, 0.55);
      this.streakCam = {
        active: true,
        timer: 0,
        duration: Math.min(2.2, duration),
        side,
        mode: 'wrongGag',
        streak: 0,
        gagText: '💥 哎呀！連錯跌倒啦～哭哭快爬起來！！',
      };
    }

    _build400mTrack() {
      this.trackGroup = new THREE.Group();

      // Surrounding bright stadium grass
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 140),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.08;
      ground.receiveShadow = true;
      this.trackGroup.add(ground);

      // Build crisp 400m brick-red oval track via procedural CanvasTexture on a wide plane!
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 900;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, 0, 1600, 900);

      const drawStadiumOval = (cx, cy, straightPx, rPx, fill, stroke, lw) => {
        ctx.beginPath();
        ctx.arc(cx - straightPx / 2, cy, rPx, Math.PI / 2, Math.PI * 1.5);
        ctx.arc(cx + straightPx / 2, cy, rPx, -Math.PI / 2, Math.PI / 2);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      };

      // Outer red track surface (400m)
      drawStadiumOval(800, 450, 620, 310, '#dc5a3a', '#ffffff', 8);
      // Lane divider line (Left inner lane vs Right outer lane)
      drawStadiumOval(800, 450, 620, 255, null, 'rgba(255,255,255,0.85)', 5);
      // Inner green soccer turf
      drawStadiumOval(800, 450, 620, 200, '#22c55e', '#ffffff', 8);

      // Center field markings
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(800, 250); ctx.lineTo(800, 650); ctx.stroke();
      ctx.beginPath(); ctx.arc(800, 450, 68, 0, Math.PI * 2); ctx.stroke();

      // 0m Start/Finish & 200m Relay Handoff Zone stripes!
      ctx.fillStyle = '#fde047';
      ctx.fillRect(485, 650, 18, 110); // 0m bottom-left relay zone
      ctx.fillRect(1095, 140, 18, 110); // 200m top-right relay zone

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏁 0m 起點／接棒區', 495, 795);
      ctx.fillText('🔄 200m 接棒區', 1105, 118);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '900 42px "Microsoft JhengHei", sans-serif';
      ctx.fillText('400m 怪獸接力主賽場', 800, 462);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const trackPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(68, 38.25),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
      );
      trackPlane.rotation.x = -Math.PI / 2;
      trackPlane.position.y = 0;
      trackPlane.receiveShadow = true;
      this.trackGroup.add(trackPlane);

      // Festive stadium banners around outer edge
      const flagColors = [0x38bdf8, 0xf43f5e, 0xfacc15, 0x34d399, 0xa855f7];
      for (let i = 0; i < 14; i++) {
        const x = -26 + i * 4;
        for (const z of [-18, 18]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
          pole.position.set(x, 1.6, z);
          this.trackGroup.add(pole);
          const fl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length] }));
          fl.position.set(x + 0.55, 2.8, z);
          this.trackGroup.add(fl);
        }
      }

      this.scene.add(this.trackGroup);
    }

    setTeamRunner(side, runnerId, dragonVariant) {
      const old = side === 'left' ? this.activeLeftRig : this.activeRightRig;
      if (old) this.scene.remove(old.group);
      const rig = UR.createRunnerMesh(runnerId, dragonVariant, side === 'left' ? 0x38bdf8 : 0xf43f5e);
      rig.group.scale.setScalar(1.35);
      this.scene.add(rig.group);
      if (side === 'left') this.activeLeftRig = rig;
      else this.activeRightRig = rig;
    }

    setPreviewRunner(runnerId, dragonVariant = 'ice') {
      while (this.previewGroup.children.length) this.previewGroup.remove(this.previewGroup.children[0]);
      const rig = UR.createRunnerMesh(runnerId, dragonVariant, 0xfde047);
      rig.group.scale.setScalar(1.9);
      this.previewGroup.add(rig.group);
      this.previewRig = rig;
    }

    setupBatonPassCast(fromId, toId, dragonVariant, teamColorHex) {
      while (this.batonPassGroup.children.length) this.batonPassGroup.remove(this.batonPassGroup.children[0]);
      this.passFromRig = UR.createRunnerMesh(fromId, dragonVariant, teamColorHex);
      this.passToRig = UR.createRunnerMesh(toId, dragonVariant, teamColorHex);
      this.passFromRig.group.scale.setScalar(1.55);
      this.passToRig.group.scale.setScalar(1.55);
      this.passToRig.baton.visible = false; // Receives baton mid-cutscene!
      this.batonPassGroup.add(this.passFromRig.group, this.passToRig.group);
    }

    _animateRig(rig, time, speedMult = 1.0, stunned = false, animMode = null) {
      if (!rig) return;
      // Fluttering team headband tails whipping dynamically in the wind!
      if (rig.headbandTails && rig.headbandTails.length) {
        rig.headbandTails.forEach((tp, idx) => {
          const flutter = Math.sin(time * (14 * speedMult) + idx * 1.9);
          tp.rotation.x = -0.15 + flutter * (0.28 * Math.min(1.6, speedMult));
          tp.rotation.y = (idx === 0 ? -0.18 : 0.18) + Math.cos(time * (11 * speedMult) + idx) * 0.18;
        });
      }
      // 1. If model has 貓老師's native high-detail IK animate() (Block Tiger, Ice Dragon, Fire Dragon!), call it directly!
      if (rig.nativeAnimate) {
        const mode = animMode || (rig.runnerId === 'tiger' ? 'gallop' : 'fly');
        rig.nativeAnimate(time * speedMult, mode);
        rig.inner.position.y = rig.runnerId === 'dragon' ? 0.9 + Math.sin(time * 5 * speedMult) * 0.25 : 0;
        rig.inner.rotation.z = stunned ? Math.PI * 0.35 : 0;
        return;
      }

      // 2. Real articulated joints for Slimes, Zombie, Skeleton & Vampire!
      const phase = time * 13.5 * speedMult;
      const bounce = stunned ? 0 : Math.abs(Math.sin(phase)) * 0.34;
      rig.inner.position.y = bounce;
      rig.inner.rotation.z = stunned ? Math.PI * 0.35 : Math.sin(phase) * 0.08;

      const j = rig.joints || {};
      if (!stunned) {
        const stride = Math.sin(phase);
        const oppStride = -stride;

        if (j.legL && j.legR) {
          j.legL.rotation.x = stride * 1.05;
          j.legR.rotation.x = oppStride * 1.05;
        }
        if (j.kneeL && j.kneeR) {
          j.kneeL.rotation.x = Math.max(0, -stride) * 0.95;
          j.kneeR.rotation.x = Math.max(0, -oppStride) * 0.95;
        }
        if (j.armL && j.armR) {
          const baseArm = rig.runnerId === 'zombie' ? -1.15 : 0;
          j.armL.rotation.x = baseArm + oppStride * 0.95;
          j.armR.rotation.x = baseArm + stride * 0.95;
        }
        if (j.elbowL && j.elbowR) {
          j.elbowL.rotation.x = -0.55 - Math.max(0, oppStride) * 0.5;
          j.elbowR.rotation.x = -0.55 - Math.max(0, stride) * 0.5;
        }
        if (j.wingL && j.wingR) {
          const wf = Math.sin(phase * 1.15) * 0.85;
          j.wingL.rotation.z = 0.2 + wf;
          j.wingR.rotation.z = -0.2 - wf;
          rig.inner.position.y += 0.52 + Math.cos(phase * 1.15) * 0.14;
        }
      }
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.overlay.width = Math.floor(this.width * dpr);
      this.overlay.height = Math.floor(this.height * dpr);
      this.overlay.style.width = this.width + 'px';
      this.overlay.style.height = this.height + 'px';
      this.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    addPopup(text, color, meters, laneOffset) {
      const pt = metersToTrackPoint(meters, laneOffset);
      const v = new THREE.Vector3(pt.x, 2.2, pt.z).project(this.camera);
      this.popups.push({
        text, color,
        x: (v.x * 0.5 + 0.5) * this.width,
        y: (-v.y * 0.5 + 0.5) * this.height,
        life: 1.3, maxLife: 1.3,
      });
    }

    updatePopups(dt) {
      for (let i = this.popups.length - 1; i >= 0; i--) {
        this.popups[i].life -= dt;
        this.popups[i].y -= dt * 36;
        if (this.popups[i].life <= 0) this.popups.splice(i, 1);
      }
    }

    renderPreviewTurntable(time) {
      this.octx.clearRect(0, 0, this.width, this.height);
      this.previewGroup.visible = true;
      this.batonPassGroup.visible = false;
      if (this.activeLeftRig) this.activeLeftRig.group.visible = false;
      if (this.activeRightRig) this.activeRightRig.group.visible = false;

      if (this.previewRig) {
        this.previewGroup.rotation.y = time * 0.9;
        this._animateRig(this.previewRig, time, 0.85, false);
      }
      this.camera.position.set(0, 4.2, 10.5);
      this.camera.lookAt(0, 1.6, 0);
      this.renderer.render(this.scene, this.camera);
    }

    /**
     * Overhead 400m Track View + Automatic 3+ Streak Dynamic Cinema Camera!
     */
    renderOverheadTrack(leftMeters, rightMeters, time, leftStun = false, rightStun = false, isBattle = true, dt = 0.016) {
      this.octx.clearRect(0, 0, this.width, this.height);
      this.previewGroup.visible = false;
      this.batonPassGroup.visible = false;

      // === 正式田徑接力跑道規則 ===
      // 第 1 棒 (0~200m)：嚴格分道跑（左隊第 1 跑道正中、右隊第 2 跑道正中）
      // 第 2 棒起 (>= 200m)：開始「搶內道」！領先者切入最省距離的第 1 跑道，
      // 落後者若接近 (< 16m) 自動平滑外切超車道，全程嚴格鎖在磚紅跑道內，絕不踩草皮、絕不撞邊欄！
      let targetLeftLane = LANE_1_OFFSET;
      let targetRightLane = LANE_2_OFFSET;
      const distGap = Math.abs(leftMeters - rightMeters);

      if (leftMeters >= 200) {
        // 第 2 棒起可搶內道：若落後且緊貼對手，微幅切到外側超車，其餘切入第 1 內道！
        targetLeftLane = (leftMeters < rightMeters && distGap < 16) ? 0.55 : LANE_1_OFFSET;
      }
      if (rightMeters >= 200) {
        // 第 2 棒起右隊也開始搶第 1 內道！若緊貼左隊則切外側超車，不會撞在一起也不會出界！
        targetRightLane = (rightMeters <= leftMeters && distGap < 16) ? 0.65 : LANE_1_OFFSET;
      }

      const laneLerp = Math.min(1, dt * 3.2);
      this._leftLaneCur += (clampLaneOffset(targetLeftLane) - this._leftLaneCur) * laneLerp;
      this._rightLaneCur += (clampLaneOffset(targetRightLane) - this._rightLaneCur) * laneLerp;

      const lp = metersToTrackPoint(leftMeters, this._leftLaneCur);
      const rp = metersToTrackPoint(rightMeters, this._rightLaneCur);

      const leftTurbo = this.streakCam.active && this.streakCam.side === 'left';
      const rightTurbo = this.streakCam.active && this.streakCam.side === 'right';

      // Advance fall-down & crying-get-up timers
      for (const s of ['left', 'right']) {
        const fs = this.fallState[s];
        if (fs && fs.active) {
          fs.timer += dt;
          if (fs.timer >= fs.duration) fs.active = false;
        }
      }

      const applyRunnerPose = (rig, pt, turbo, stun, fs, tOffset) => {
        if (!rig) return;
        rig.group.visible = true;
        rig.group.position.set(pt.x, 0, pt.z);
        rig.group.rotation.y = pt.yaw;
        if (fs && fs.active) {
          const fp = Math.min(1, fs.timer / fs.duration);
          let pitch = 0;
          let dropY = 0;
          if (fp < 0.22) {
            // Stage 1: Tumble faceplant onto track!
            const k = easeInOut(fp / 0.22);
            pitch = k * 1.36;
            dropY = -k * 0.22;
          } else if (fp < 0.68) {
            // Stage 2: Sobbing & crying on the ground!
            pitch = 1.36 + Math.sin(time * 24) * 0.08;
            dropY = -0.22 + Math.abs(Math.sin(time * 18)) * 0.06;
          } else {
            // Stage 3: Pushing up off the ground with determination!
            const k = easeInOut((fp - 0.68) / 0.32);
            pitch = (1 - k) * 1.36;
            dropY = -(1 - k) * 0.22 + Math.sin(k * Math.PI) * 0.25;
          }
          rig.inner.rotation.x = pitch;
          rig.inner.rotation.z = fp < 0.68 ? Math.sin(time * 20) * 0.12 : 0;
          this._animateRig(rig, time + tOffset, fp < 0.68 ? 0.35 : 0.9, false);
          rig.inner.position.y = Math.max(-0.25, dropY);
        } else {
          rig.inner.rotation.x = turbo ? 0.28 : 0;
          rig.inner.rotation.z = 0;
          this._animateRig(rig, time + tOffset, turbo ? 2.2 : 1.15, stun);
        }
      };

      applyRunnerPose(this.activeLeftRig, lp, leftTurbo, leftStun, this.fallState.left, 0);
      applyRunnerPose(this.activeRightRig, rp, rightTurbo, rightStun, this.fallState.right, 0.35);

      // === Stephen Chow (周星馳式) Exaggerated Movie Camera ===
      let desiredPos = new THREE.Vector3(0, 39.5, 25.0);
      let desiredLook = new THREE.Vector3(0, 0, 7.2);
      let drawSpeedLines = false;
      this.targetFov = 54;
      this.targetRoll = 0;

      if (!isBattle) {
        const sway = Math.sin(time * 0.35) * 4;
        desiredPos.set(sway, 31.0, 26.0);
        desiredLook.set(0, 0, 0);
        this.targetFov = 45;
      } else if (this.streakCam.active) {
        this.streakCam.timer += dt;
        if (this.streakCam.timer >= this.streakCam.duration) {
          this.streakCam.active = false;
        } else {
          const focusPt = this.streakCam.side === 'left' ? lp : rp;
          const oppPt = this.streakCam.side === 'left' ? rp : lp;
          const fx = Math.sin(focusPt.yaw);
          const fz = Math.cos(focusPt.yaw);
          const rx = Math.cos(focusPt.yaw);
          const rz = -Math.sin(focusPt.yaw);

          if (this.streakCam.mode === 'wrongGag') {
            // 無厘頭長焦冷風臉部定格特寫 (Telephoto Deadpan Zoom + Tilted Dutch Angle!)
            this.targetFov = 24;
            this.targetRoll = 0.18;
            desiredPos.set(focusPt.x + fx * 6.0 + rx * 1.1, 1.85, focusPt.z + fz * 6.0 + rz * 1.1);
            desiredLook.set(focusPt.x, 1.25, focusPt.z);
          } else if (this.streakCam.mode === 'pullAway') {
            // 周星馳《少林足球》超廣角貼地臉部大特寫拉開對手 (FOV 80° + Dutch Angle -15°!)
            drawSpeedLines = true;
            this.targetFov = 80;
            this.targetRoll = -0.22;
            desiredPos.set(focusPt.x + fx * 4.4 + rx * 1.8, 1.55, focusPt.z + fz * 4.4 + rz * 1.8);
            desiredLook.set(focusPt.x - fx * 1.6, 1.25, focusPt.z - fz * 1.6);
          } else {
            // 周星馳《功夫》極限超廣角肩後狂追 (FOV 84° + Dutch Angle +16°!)
            drawSpeedLines = true;
            this.targetFov = 84;
            this.targetRoll = 0.24;
            desiredPos.set(focusPt.x - fx * 4.8 + rx * 1.6, 1.85, focusPt.z - fz * 4.8 + rz * 1.6);
            desiredLook.set((focusPt.x + oppPt.x) * 0.5 + fx * 2.2, 1.25, (focusPt.z + oppPt.z) * 0.5 + fz * 2.2);
          }
        }
      } else if (this.cameraMode === 'front') {
        // Exaggerated Low-Angle Front Tracking Camera (誇張低角度前方狂拍 + 微微動感斜角!)
        const leadMeters = Math.max(leftMeters, rightMeters);
        const midMeters = (leftMeters + rightMeters) * 0.5;
        const anchorMeters = Math.abs(leftMeters - rightMeters) > 26 ? leadMeters : midMeters;
        const camAnchor = metersToTrackPoint(anchorMeters + 21, 0.2);
        const lookAnchor = metersToTrackPoint(anchorMeters - 3, 0.1);
        this.targetFov = 62;
        this.targetRoll = Math.sin(time * 2.2) * 0.065; // Dynamic energetic sports-movie roll!
        desiredPos.set(camAnchor.x, 3.2, camAnchor.z);
        desiredLook.set(lookAnchor.x, 0.45, lookAnchor.z);
      } else {
        this.targetFov = 45;
      }

      // Smooth FOV warp & Camera Shake!
      this.camera.fov += (this.targetFov - this.camera.fov) * 0.14;
      this.camera.updateProjectionMatrix();

      this.shakeMag = Math.max(0, this.shakeMag - dt * 1.4);
      this.sprintFxTimer = Math.max(0, this.sprintFxTimer - dt);
      const sx = (Math.random() - 0.5) * this.shakeMag;
      const sy = (Math.random() - 0.5) * this.shakeMag;

      const lerpSpeed = this.streakCam.active ? 0.18 : 0.09;
      this._camPos.lerp(desiredPos, lerpSpeed);
      this._camLook.lerp(desiredLook, lerpSpeed);
      this.camera.position.set(this._camPos.x + sx, this._camPos.y + sy, this._camPos.z);
      this.camera.lookAt(this._camLook);
      this.camera.rotation.z += this.targetRoll;

      this.renderer.render(this.scene, this.camera);

      const ctx = this.octx;
      const isBursting = drawSpeedLines || this.sprintFxTimer > 0;
      const fxSide = this.streakCam.active ? this.streakCam.side : this.sprintFxSide;
      const fxRig = fxSide === 'left' ? this.activeLeftRig : this.activeRightRig;

      // Project sprinting runner's head to 2D screen space for anime focus lines + effort expression!
      let focusX = this.width * 0.5, focusY = this.height * 0.42;
      if (fxRig && fxRig.group) {
        const hv = fxRig.group.position.clone().add(new THREE.Vector3(0, 1.9, 0)).project(this.camera);
        if (hv.z < 1) {
          focusX = Math.max(this.width * 0.18, Math.min(this.width * 0.82, (hv.x * 0.5 + 0.5) * this.width));
          focusY = Math.max(this.height * 0.2, Math.min(this.height * 0.65, (-hv.y * 0.5 + 0.5) * this.height));
        }
      }

      if (isBursting) {
        ctx.save();
        // 1. 密集動漫電影集中速度線 (Anime Tapered Radial Speed Lines!)
        const lineCount = drawSpeedLines ? 56 : 32;
        const maxR = Math.hypot(this.width, this.height);
        for (let i = 0; i < lineCount; i++) {
          const a = (i / lineCount) * Math.PI * 2 + Math.sin(time * 9 + i) * 0.03;
          const innerR = (drawSpeedLines ? 135 : 210) + ((i * 53 + time * 720) % 150);
          const spread = drawSpeedLines ? 0.016 : 0.01;
          ctx.fillStyle = i % 3 === 0
            ? (drawSpeedLines ? 'rgba(254, 240, 138, 0.55)' : 'rgba(255, 255, 255, 0.34)')
            : (drawSpeedLines ? 'rgba(255, 255, 255, 0.62)' : 'rgba(224, 242, 254, 0.28)');
          ctx.beginPath();
          ctx.moveTo(focusX + Math.cos(a) * innerR, focusY + Math.sin(a) * innerR);
          ctx.lineTo(focusX + Math.cos(a - spread) * maxR, focusY + Math.sin(a - spread) * maxR);
          ctx.lineTo(focusX + Math.cos(a + spread) * maxR, focusY + Math.sin(a + spread) * maxR);
          ctx.closePath();
          ctx.fill();
        }

        // 2. 卯起來跑的「拼命表情 + 飛濺汗珠 + 熱血擬聲詞」(Effort Face & Sweat VFX!)
        const jitX = Math.sin(time * 42) * 3.5;
        const jitY = Math.cos(time * 38) * 3.0;
        const ex = focusX + jitX;
        const ey = focusY - 46 + jitY;

        // Comic fiery effort aura & determined expression badge!
        ctx.font = drawSpeedLines ? '42px sans-serif' : '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(drawSpeedLines ? '😤🔥' : '😤💦', ex, ey);

        // Flying animated sweat drops & determination spark!
        ctx.font = '24px sans-serif';
        for (let k = 0; k < 4; k++) {
          const sp = (time * 3.2 + k * 0.25) % 1;
          const dx = (k % 2 === 0 ? -1 : 1) * (28 + sp * 58);
          const dy = -12 - sp * 34 + sp * sp * 38;
          ctx.globalAlpha = 1 - sp;
          ctx.fillText(k % 2 === 0 ? '💦' : '💢', ex + dx, ey + dy);
        }
        ctx.globalAlpha = 1;

        // Passionate movie comic shout right beside the runner!
        const shouts = ['喝啊！！', '衝啊！！', '拼了！！', '呼哈呼哈！！'];
        const shout = shouts[Math.floor(time * 2.5) % shouts.length];
        ctx.font = drawSpeedLines ? '900 28px "Microsoft JhengHei", sans-serif' : '900 21px "Microsoft JhengHei", sans-serif';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
        ctx.strokeText(shout, ex + 64, ey - 18);
        ctx.fillStyle = '#fde047';
        ctx.fillText(shout, ex + 64, ey - 18);

        // Subtle movie letterbox bars during 3+ streak super-sprint!
        if (drawSpeedLines) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
          ctx.fillRect(0, 0, this.width, 18);
          ctx.fillRect(0, this.height - 18, this.width, 18);
        }
        ctx.restore();
      }

      if (drawSpeedLines || (this.streakCam.active && this.streakCam.mode === 'wrongGag')) {
        ctx.save();
        if (this.streakCam.mode === 'wrongGag') {
          ctx.font = '38px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('😱💧', focusX, focusY - 42);
        }
        ctx.textAlign = 'center';
        ctx.font = '900 36px "Microsoft JhengHei", sans-serif';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 7;
        ctx.strokeText(this.streakCam.gagText, this.width * 0.5, 96);
        ctx.fillStyle = this.streakCam.mode === 'wrongGag' ? '#bae6fd' : '#fde047';
        ctx.fillText(this.streakCam.gagText, this.width * 0.5, 96);
        ctx.restore();
      }

      // 3. 跌倒在地上哭哭＋努力爬起來的 2D 漫畫表情特效！
      for (const s of ['left', 'right']) {
        const fs = this.fallState[s];
        const rig = s === 'left' ? this.activeLeftRig : this.activeRightRig;
        if (!fs || !fs.active || !rig) continue;
        const v = rig.group.position.clone().add(new THREE.Vector3(0, 1.5, 0)).project(this.camera);
        if (v.z >= 1) continue;
        const fx = (v.x * 0.5 + 0.5) * this.width;
        const fy = (-v.y * 0.5 + 0.5) * this.height;
        const fp = fs.timer / fs.duration;
        const isGettingUp = fp >= 0.68;

        ctx.save();
        ctx.textAlign = 'center';
        // Crying / teary determined face right above the fallen runner!
        ctx.font = '44px sans-serif';
        ctx.fillText(isGettingUp ? '😣💧' : '😭💦', fx + Math.sin(time * 32) * 3, fy - 38);

        // Cartoon fountain tears streaming out on both sides while crying!
        ctx.font = '24px sans-serif';
        for (let k = 0; k < 4; k++) {
          const tp = (time * 2.8 + k * 0.25) % 1;
          const dir = k % 2 === 0 ? -1 : 1;
          const tx = fx + dir * (22 + tp * 62);
          const ty = fy - 42 - tp * 28 + tp * tp * 54;
          ctx.globalAlpha = 1 - tp;
          ctx.fillText(k < 2 ? '💧' : (isGettingUp ? '✨' : '💫'), tx, ty);
        }
        ctx.globalAlpha = 1;

        // Cute comic speech bubble
        const cryText = isGettingUp ? '唔…我要爬起來繼續追！' : '嗚嗚…摔倒了啦！';
        ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
        ctx.strokeText(cryText, fx, fy - 82);
        ctx.fillStyle = isGettingUp ? '#fde047' : '#bae6fd';
        ctx.fillText(cryText, fx, fy - 82);
        ctx.restore();
      }

      // Draw popups
      for (const p of this.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }

    /**
     * 5-Second Movie-Style "All-Out Sprint & Baton Pass" Cutscene (5秒電影級竭盡心力接棒動畫!)
     */
    renderBatonPassCinematic(t, time, teamName, fromName, toName) {
      this.octx.clearRect(0, 0, this.width, this.height);
      this.previewGroup.visible = false;
      this.batonPassGroup.visible = true;
      if (this.activeLeftRig) this.activeLeftRig.group.visible = false;
      if (this.activeRightRig) this.activeRightRig.group.visible = false;

      const zLane = 9.84;
      if (t < 2.2) {
        // Phase 1 (0–2.2s): Low-angle frantic sprint with baton clenched in mouth!
        const p = easeInOut(t / 2.2);
        const fx = -11 + p * 9.5;
        this.passFromRig.group.position.set(fx, 0, zLane);
        this.passFromRig.group.rotation.y = Math.PI / 2;
        this.passFromRig.inner.rotation.x = 0.22;
        this.passFromRig.baton.visible = true;
        this._animateRig(this.passFromRig, time, 1.9, false);

        // Next runner turns around facing the incoming teammate, ready for mouth-to-mouth baton catch!
        this.passToRig.group.position.set(0.65, 0, zLane);
        this.passToRig.group.rotation.y = -Math.PI / 2;
        this.passToRig.inner.rotation.x = 0.12;
        this.passToRig.baton.visible = false;
        this._animateRig(this.passToRig, time, 0.7, false);

        this.camera.position.set(fx + 3.2, 2.2, zLane + 5.8);
        this.camera.lookAt(fx + 0.8, 1.35, zLane);
      } else if (t < 3.6) {
        // Phase 2 (2.2–3.6s): Dramatic Slow-Motion MOUTH-TO-MOUTH Baton Handoff Close-Up!!
        const p = easeInOut((t - 2.2) / 1.4);
        const kissClose = Math.sin(p * Math.PI); // peaks at p = 0.5 (mouths right together!)
        this.passFromRig.group.position.set(-1.2 + kissClose * 0.62, 0, zLane);
        this.passFromRig.group.rotation.y = Math.PI / 2;
        this.passFromRig.inner.rotation.x = 0.16 + kissClose * 0.14;

        this.passToRig.group.position.set(1.2 - kissClose * 0.62, 0, zLane);
        this.passToRig.group.rotation.y = -Math.PI / 2; // 面對面嘴對嘴接棒！
        this.passToRig.inner.rotation.x = 0.16 + kissClose * 0.14;

        const passed = p >= 0.5;
        this.passFromRig.baton.visible = !passed;
        this.passToRig.baton.visible = passed;
        this._animateRig(this.passFromRig, time, 0.35, false);
        this._animateRig(this.passToRig, time, 0.35, false);

        // Ultra-dramatic close-up orbit around the mouth-to-mouth handoff!
        this.camera.position.set(-0.6 + p * 1.8, 1.85, zLane + 3.8 - kissClose * 0.6);
        this.camera.lookAt(0, 1.25, zLane);
      } else {
        // Phase 3 (3.6–5.0s): Next runner turns forward biting the baton tightly and explodes into a sprint!
        const p = easeInOut((t - 3.6) / 1.4);
        this.passFromRig.group.position.set(-0.8, 0, zLane);
        this.passFromRig.baton.visible = false;
        this.passFromRig.inner.rotation.x = 0.35;

        const tx = 1.4 + p * 13.5;
        this.passToRig.group.position.set(tx, 0, zLane);
        this.passToRig.group.rotation.y = Math.PI / 2; // 咬緊接力棒轉身衝刺！
        this.passToRig.baton.visible = true;
        this.passToRig.inner.rotation.x = 0.25;
        this._animateRig(this.passToRig, time, 2.15, false);

        this.camera.position.set(tx - 4.5, 2.6 + p * 4.0, zLane + 6.5 + p * 3.0);
        this.camera.lookAt(tx, 1.5, zLane);
      }

      this.renderer.render(this.scene, this.camera);

      // Anime / Movie Speed Lines + Dramatic Mouth-to-Mouth Caption on 2D Overlay!
      const ctx = this.octx;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 20; i++) {
        const sy = (i / 20) * this.height;
        const sx = ((i * 173 + time * 980) % (this.width + 240)) - 240;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 180, sy);
        ctx.stroke();
      }
      if (t >= 2.4 && t < 3.6) {
        ctx.textAlign = 'center';
        ctx.font = '900 58px "Microsoft JhengHei", sans-serif';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8;
        ctx.strokeText('💋⚡ 極限嘴對嘴交棒！！', this.width * 0.5, this.height * 0.22);
        ctx.fillStyle = '#fde047';
        ctx.fillText('💋⚡ 極限嘴對嘴交棒！！', this.width * 0.5, this.height * 0.22);
      }
      ctx.restore();
    }
  }

  UR.RelayTrackStage = RelayTrackStage;
})(window);
