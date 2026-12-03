/* ============================================================================
 * intro_cinema.js — 電影故事開場動畫控制器（六幕分鏡）
 * 1. 大都市環景拍攝 (5s)
 * 2. 特寫市民滑手機找 the one (8s)
 * 3. 特寫城市最高「沒有窗的大樓」拉遠 (8s)
 * 4. 拉遠空拍整個城市 (5s)
 * 5. 雲端上帝睡覺 ZZZ → 驚醒比自己 → 鏡頭點頭 → 撒旦現身遞紅色轉盤電話 (10s)
 * 6. 主標《有夢最美，夢幻的美好城》＋ START ＋ 開發團隊：曾咘咘、唐貓貓、antigravity neon
 * ============================================================================ */
(function (root) {
  'use strict';

  const SCENES = [
    {
      id: 1, start: 0, end: 5,
      kicker: 'SCENE 01 · 序幕',
      lines: [
        '這是一個充滿夢幻的城市，',
        '對，<strong>有夢最美，希望最真！</strong>'
      ]
    },
    {
      id: 2, start: 5, end: 13,
      kicker: 'SCENE 02 · 尋夢者',
      lines: [
        '市民都充滿夢想，希望有最棒的生活！',
        '於是他們都靠手機在看訊息，試圖找到夢想中的 <em>the one</em>！'
      ]
    },
    {
      id: 3, start: 13, end: 21,
      kicker: 'SCENE 03 · 沉默的地標',
      lines: [
        '話說，這個城市有一個<strong>沒有窗的大樓</strong>………',
        '大家都不覺得他奇怪，但他一直存在。'
      ]
    },
    {
      id: 4, start: 21, end: 26,
      kicker: 'SCENE 04 · 日復一日',
      lines: [
        '這個城市的人們，就靠著這個夢想，',
        '過著一天又一天的。'
      ]
    },
    {
      id: 5, start: 26, end: 36.5,
      kicker: 'SCENE 05 · 雲端上的你',
      lines: [
        '對，<strong>你就是主角</strong>，你的幫手就是撒旦，',
        '你必須讓城市穩定運作！'
      ]
    }
  ];

  class IntroCinema {
    constructor() {
      this.mode = 'cinema'; // 'cinema' | 'title' | 'playing'
      this.time = 0;
      this.lastSceneId = -1;
      this.focusNpcId = null;

      this.overlay = document.getElementById('cinema-overlay');
      this.subText = document.getElementById('cinema-subtitle');
      this.cloudCanvas = document.getElementById('cloud-stage');
      this.cctx = this.cloudCanvas ? this.cloudCanvas.getContext('2d') : null;
      this.titleOverlay = document.getElementById('title-overlay');

      const audioBtn = document.getElementById('btn-cinema-audio');
      if (audioBtn) {
        audioBtn.addEventListener('click', () => {
          const sfx = root.DreamCity && root.DreamCity.sfx;
          if (!sfx) return;
          sfx.init();
          if (sfx.introBgm.paused && !sfx.muted) {
            sfx.playIntroMusic();
            audioBtn.textContent = '🔊 配樂';
          } else {
            sfx.setMuted(!sfx.muted);
            audioBtn.textContent = sfx.muted ? '🔇 靜音' : '🔊 配樂';
          }
        });
      }
    }

    start() {
      this.mode = 'cinema';
      this.time = 0;
      this.lastSceneId = -1;
      this.focusNpcId = null;
      this.overlay.classList.add('open');
      this.titleOverlay.classList.remove('open');
      if (this.cloudCanvas) this.cloudCanvas.classList.remove('open');
      this.setHudVisible(false);
      // Start flowing immediately & attempt autoplay music seamlessly!
      if (root.DreamCity && root.DreamCity.sfx) {
        root.DreamCity.sfx.playIntroMusic();
      }
    }

    skipToTitle() {
      this.mode = 'title';
      this.overlay.classList.remove('open');
      if (this.cloudCanvas) this.cloudCanvas.classList.remove('open');
      this.titleOverlay.classList.add('open');
      this.setHudVisible(false);
      if (root.DreamCity && root.DreamCity.sfx && root.DreamCity.sfx.introBgm.paused) {
        root.DreamCity.sfx.playIntroMusic();
      }
    }

    enterGame() {
      this.mode = 'playing';
      this.overlay.classList.remove('open');
      if (this.cloudCanvas) this.cloudCanvas.classList.remove('open');
      this.titleOverlay.classList.remove('open');
      this.setHudVisible(true);
      if (root.DreamCity && root.DreamCity.sfx) root.DreamCity.sfx.playGameChiptune(false);
    }

    setHudVisible(show) {
      const ids = ['hud', 'minimap-wrap', 'dock', 'threads-phone', 'cam-hint'];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = show ? '' : 'none';
      });
    }

    update(dt, cam, state) {
      if (this.mode === 'playing') return;

      if (this.mode === 'title') {
        // Gentle scenic orbit over the expanded 80x64 living Taipei city!
        cam.gx += (34 - cam.gx) * Math.min(1, dt * 1.5);
        cam.gy += (27 - cam.gy) * Math.min(1, dt * 1.5);
        cam.targetZoom = 0.78;
        cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 2.5);
        cam.targetYaw += dt * 0.055;
        cam.yaw += (cam.targetYaw - cam.yaw) * Math.min(1, dt * 4);
        return;
      }

      this.time += dt;
      if (this.time >= 36.5) {
        this.skipToTitle();
        return;
      }

      // Find current scene
      const scene = SCENES.find(s => this.time >= s.start && this.time < s.end) || SCENES[SCENES.length - 1];
      if (scene.id !== this.lastSceneId) {
        this.lastSceneId = scene.id;
        this.subText.innerHTML = scene.lines.join('<br>');
        this.subText.classList.remove('fade-in');
        void this.subText.offsetWidth;
        this.subText.classList.add('fade-in');
      }

      const localT = this.time - scene.start;
      const dur = scene.end - scene.start;
      const prog = Math.max(0, Math.min(1, localT / dur));

      // Camera Choreography for Scenes 1 ~ 4 (Synced to expanded 80x64 Taipei + 28-story Windowless Tower!)
      if (scene.id === 1) {
        // 1. 大都市環景拍攝 (5s)
        this.cloudCanvas.classList.remove('open');
        cam.gx = 34 + Math.cos(prog * 1.2) * 5.0;
        cam.gy = 27 + Math.sin(prog * 1.2) * 5.0;
        cam.targetZoom = 0.76 + prog * 0.08;
        cam.targetYaw = Math.PI / 4 + prog * 0.85;
      } else if (scene.id === 2) {
        // 2. 特寫部份市民滑手機找 the one (8s)
        this.cloudCanvas.classList.remove('open');
        let targetNpc = state.citizens.find(c => c.id === this.focusNpcId && !c.deceased_confirmed && !c.removing);
        if (!targetNpc) {
          targetNpc = state.citizens.find(c => !c.deceased_confirmed && !c.isTroll && !c.removing);
          if (targetNpc) {
            this.focusNpcId = targetNpc.id;
            targetNpc.phoneState = 'text';
            targetNpc.phoneTimer = 8;
          }
        }
        if (targetNpc) {
          cam.gx += (targetNpc.gx - cam.gx) * Math.min(1, dt * 3.5);
          cam.gy += (targetNpc.gy - cam.gy) * Math.min(1, dt * 3.5);
        }
        cam.targetZoom = 1.65;
        cam.targetYaw = Math.PI / 4 + 0.85 + prog * 0.25;
      } else if (scene.id === 3) {
        // 3. 特寫 28 層超高「沒有窗的大樓」(44, 27) → 震撼大幅拉遠鏡頭 (8s)
        this.cloudCanvas.classList.remove('open');
        cam.gx += (44 - cam.gx) * Math.min(1, dt * 3.2);
        cam.gy += (27 - cam.gy) * Math.min(1, dt * 3.2);
        cam.targetZoom = 1.38 - prog * 0.76; // Dramatic wide pullback to reveal full 28-story height!
        cam.targetYaw = Math.PI / 4 + 0.15 - prog * 0.35;
      } else if (scene.id === 4) {
        // 4. 拉遠空拍整個 80x64 大都會 (5s)
        this.cloudCanvas.classList.remove('open');
        cam.gx += (36 - cam.gx) * Math.min(1, dt * 2.5);
        cam.gy += (29 - cam.gy) * Math.min(1, dt * 2.5);
        cam.targetZoom = 0.52;
        cam.targetYaw = Math.PI / 4 - 0.2 + prog * 0.2;
      } else if (scene.id === 5) {
        // 5. 雲端上帝睡覺 ZZZ → 驚醒比自己 → 鏡頭點頭 → 撒旦交紅色轉盤電話 (10.5s)
        this.cloudCanvas.classList.add('open');
        this.renderCloudScene(localT);
      }

      cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 3.2);
      cam.yaw += (cam.targetYaw - cam.yaw) * Math.min(1, dt * 3.2);
    }

    // =========================================================================
    // SCENE 5 CINEMATIC MINECRAFT VOXEL ART (8x8 Pixel Skin + God Rays + Cloud Sea)
    // =========================================================================
    renderCloudScene(t) {
      const c = this.cloudCanvas;
      const g = this.cctx;
      if (!c || !g) return;
      if (c.width !== window.innerWidth || c.height !== window.innerHeight) {
        c.width = window.innerWidth;
        c.height = window.innerHeight;
      }
      const W = c.width, H = c.height;
      const cx = W * 0.5, cy = H * 0.54;
      const unit = Math.min(W / 1200, H / 680);
      const S = Math.max(0.85, Math.min(1.45, unit * 1.18)); // Cinematic close-up scale!

      // Draw a crisp shaded 3D voxel block with soft bevel lighting
      const vox = (x, y, w, h, d, front, side, top) => {
        if (d > 0) {
          g.fillStyle = side;
          g.beginPath();
          g.moveTo(x + w, y); g.lineTo(x + w + d, y - d * 0.48);
          g.lineTo(x + w + d, y + h - d * 0.48); g.lineTo(x + w, y + h);
          g.closePath(); g.fill();
          g.fillStyle = top;
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + d, y - d * 0.48);
          g.lineTo(x + w + d, y - d * 0.48); g.lineTo(x + w, y);
          g.closePath(); g.fill();
        }
        g.fillStyle = front;
        g.fillRect(x, y, w, h);
        // Subtle sunlit top-left rim highlight
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x, y, w, 2);
      };

      // Draw an 8x8 pixel-art face grid on top of a Minecraft head cube!
      const drawPixelGrid = (ox, oy, pxSize, rows, palette) => {
        for (let r = 0; r < rows.length; r++) {
          const row = rows[r];
          for (let col = 0; col < row.length; col++) {
            const ch = row[col];
            if (ch === '.' || !palette[ch]) continue;
            g.fillStyle = palette[ch];
            g.fillRect(ox + col * pxSize, oy + r * pxSize, pxSize + 0.4, pxSize + 0.4);
          }
        }
      };

      // Layered sunlit Minecraft cloud cluster
      const drawVoxelCloud = (x, y, w, h, alpha = 1) => {
        g.save();
        g.globalAlpha = alpha;
        vox(x - w * 0.5, y, w, h, h * 0.55, '#eef4fb', '#c7d6e8', '#ffffff');
        vox(x - w * 0.34, y - h * 0.55, w * 0.68, h * 0.6, h * 0.45, '#f8fbff', '#d6e3f2', '#ffffff');
        g.restore();
      };

      const isSleeping = t < 2.8;
      const isNodding = t >= 5.2 && t < 7.0;
      const satanAppear = Math.max(0, Math.min(1, (t - 7.0) / 0.85));
      const nodY = isNodding ? Math.sin(((t - 5.2) / 1.8) * Math.PI * 4) * 28 : 0;

      g.clearRect(0, 0, W, H);

      // 1. Cinematic Golden-Hour Heavenly Sky Gradient
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1d4ed8');
      sky.addColorStop(0.32, '#38bdf8');
      sky.addColorStop(0.68, '#bae6fd');
      sky.addColorStop(0.88, '#fde68a');
      sky.addColorStop(1, '#fed7aa');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);

      // Volumetric God Rays from upper-left sun
      g.save();
      const sunX = W * 0.16, sunY = H * 0.18;
      const sunGlow = g.createRadialGradient(sunX, sunY, 16, sunX, sunY, 340);
      sunGlow.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
      sunGlow.addColorStop(0.35, 'rgba(254, 240, 138, 0.32)');
      sunGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      g.fillStyle = sunGlow; g.fillRect(0, 0, W, H);
      // Crisp Minecraft Square Sun with layered halo
      g.fillStyle = 'rgba(255,251,235,0.45)'; g.fillRect(sunX - 38, sunY - 38, 76, 76);
      g.fillStyle = '#fffbeb'; g.fillRect(sunX - 24, sunY - 24, 48, 48);

      // Diagonal Sunbeams
      g.fillStyle = 'rgba(255, 250, 220, 0.08)';
      for (let r = 0; r < 4; r++) {
        g.beginPath();
        g.moveTo(sunX + r * 60, 0); g.lineTo(sunX + 110 + r * 60, 0);
        g.lineTo(sunX + 460 + r * 140, H); g.lineTo(sunX + 300 + r * 140, H);
        g.closePath(); g.fill();
      }
      g.restore();

      // Distant Cloud Sea Horizon
      for (let i = 0; i < 9; i++) {
        const bx = ((i * 220 + t * 10) % (W + 300)) - 150;
        drawVoxelCloud(bx, H * 0.84 + (i % 2) * 18, 220 + (i % 3) * 50, 32, 0.65);
      }

      // Main Camera Group
      g.save();
      g.translate(cx, cy + nodY);
      g.scale(S, S);

      // Midground Floating Voxel Clouds
      drawVoxelCloud(-310 + t * 8, -105, 140, 22, 0.72);
      drawVoxelCloud(320 - t * 6, -125, 160, 24, 0.68);

      // God's Grand Main Cloud Platform (Multi-tiered with soft contact shadow)
      const godX = satanAppear > 0 ? -96 * satanAppear : 0;
      g.fillStyle = 'rgba(30, 58, 138, 0.14)';
      g.fillRect(godX - 185, 84, 390, 22);
      drawVoxelCloud(godX, 54, 350, 40, 0.98);
      // Contact shadow under God
      g.fillStyle = 'rgba(100, 116, 139, 0.22)';
      g.fillRect(godX - 44, 28, 92, 10);

      // =======================================================================
      // PURE MINECRAFT 8x8-SKIN GOD CHARACTER
      // =======================================================================
      g.save();
      const wakeJump = (t >= 2.8 && t < 3.35) ? -Math.sin(((t - 2.8) / 0.55) * Math.PI) * 32 : 0;
      const breathe = isSleeping ? Math.sin(t * 2.4) * 2.2 : 0;
      g.translate(godX, 18 + wakeJump);

      if (isSleeping) {
        // --- SLEEPING MINECRAFT GOD ON CLOUD ---
        // Glowing Halo floating above head
        const hy = -68 + breathe;
        vox(-62, hy, 44, 7, 8, '#f59e0b', '#b45309', '#fef08a');
        g.fillStyle = '#bae6fd'; g.fillRect(-54, hy + 2, 28, 3);

        // Lying Body (White Robe + Gold Trim)
        vox(-12, -26 + breathe * 0.4, 76, 36, 18, '#f8fafc', '#cbd5e1', '#ffffff');
        g.fillStyle = '#f59e0b'; g.fillRect(10, -26 + breathe * 0.4, 14, 36);
        g.fillStyle = '#fde047'; g.fillRect(14, -26 + breathe * 0.4, 4, 36);
        // Folded Feet
        vox(64, -20 + breathe * 0.4, 28, 24, 14, '#e2e8f0', '#94a3b8', '#f8fafc');
        // Blocky Head (8x8 skin grid!)
        vox(-68, -48 + breathe, 56, 56, 18, '#fbdcc4', '#d9a679', '#ffffff');
        drawPixelGrid(-68, -48 + breathe, 7, [
          'HHHHHHHH',
          'HhhhhhhH',
          'HssssssH',
          'sCCssCCs',
          'sPssssPs',
          'wBBBBBBw',
          '.wBBBBw.',
          '..wwww..'
        ], {
          H: '#ffffff', h: '#e2e8f0', s: '#fbdcc4', C: '#334155',
          P: '#f9a8d4', B: '#f8fafc', w: '#cbd5e1'
        });

        // Floating Pixel ZZZ Cubes
        for (let i = 0; i < 3; i++) {
          const zt = (t * 0.72 + i * 0.33) % 1;
          const zx = -28 + zt * 62 + Math.sin(zt * 5) * 6;
          const zy = -64 - zt * 88;
          const sz = Math.round(22 + zt * 10);
          g.save();
          g.globalAlpha = Math.sin(zt * Math.PI);
          vox(zx - sz / 2, zy - sz / 2, sz, sz, 6, '#ffffff', '#bae6fd', '#ffffff');
          g.fillStyle = '#0284c7'; g.font = `900 ${Math.round(13 + zt * 6)}px monospace`; g.textAlign = 'center';
          g.fillText('Z', zx, zy + 5);
          g.restore();
        }
      } else {
        // --- AWAKE MINECRAFT GOD (8x8 PIXEL FACE + GOLDEN ROBE + HALO) ---
        // Floating Golden Pixel Halo cleanly ABOVE head!
        const haloFloat = Math.sin(t * 4) * 2.5;
        vox(-28, -148 + haloFloat, 56, 8, 10, '#f59e0b', '#b45309', '#fef08a');
        g.fillStyle = '#38bdf8'; g.fillRect(-18, -146 + haloFloat, 36, 4);

        // Boots & Robe Hem
        vox(-22, 0, 19, 14, 12, '#cbd5e1', '#94a3b8', '#f1f5f9');
        vox(3, 0, 19, 14, 12, '#cbd5e1', '#94a3b8', '#f1f5f9');

        // Grand White & Gold Minecraft Robe Torso
        vox(-28, -62, 56, 64, 16, '#f8fafc', '#cbd5e1', '#ffffff');
        // Vertical Gold Robe Trim & Sash
        g.fillStyle = '#f59e0b'; g.fillRect(-28, -62, 6, 64); g.fillRect(22, -62, 6, 64);
        g.fillStyle = '#fbbf24'; g.fillRect(-28, -8, 56, 7);
        g.fillStyle = '#d97706'; g.fillRect(-8, -62, 16, 64);
        g.fillStyle = '#fef08a'; g.fillRect(-4, -62, 8, 64);

        // Left Arm
        vox(-46, -60, 18, 48, 12, '#f8fafc', '#cbd5e1', '#ffffff');
        vox(-46, -18, 18, 12, 12, '#fbdcc4', '#d9a679', '#ffe8d6');
        g.fillStyle = '#f59e0b'; g.fillRect(-46, -24, 18, 5);

        // Right Arm: Pointing cleanly at own chest (3.3s ~ 7.0s)
        if (t >= 3.3 && satanAppear < 0.5) {
          const poke = Math.sin((t - 3.3) * 11) * 4;
          vox(28, -60, 18, 28, 12, '#f8fafc', '#cbd5e1', '#ffffff');
          vox(6 + poke, -40, 32, 14, 10, '#fbdcc4', '#d9a679', '#ffe8d6');
          // Clean Pixel Speech Bubble "我？！"
          vox(-124, -126, 74, 34, 6, '#ffffff', '#cbd5e1', '#ffffff');
          g.fillStyle = '#0f172a'; g.font = '900 16px sans-serif'; g.textAlign = 'center';
          g.fillText('我？！', -87, -103);
        } else {
          vox(28, -60, 18, 48, 12, '#f8fafc', '#cbd5e1', '#ffffff');
          vox(28, -18, 18, 12, 12, '#fbdcc4', '#d9a679', '#ffe8d6');
          g.fillStyle = '#f59e0b'; g.fillRect(28, -24, 18, 5);
        }

        // Crisp 8x8 Minecraft God Head!
        vox(-28, -122, 56, 56, 18, '#fbdcc4', '#d9a679', '#ffffff');
        const lookingRight = satanAppear > 0.3;
        drawPixelGrid(-28, -122, 7, lookingRight ? [
          'HHHHHHHH',
          'HhhhhhhH',
          'HssssssH',
          'sWEssWEs',
          'sPssssPs',
          'wBBmmBBw',
          '.wBBBBw.',
          '..wwww..'
        ] : [
          'HHHHHHHH',
          'HhhhhhhH',
          'HssssssH',
          'sEWssWEs',
          'sPssssPs',
          'wBBmmBBw',
          '.wBBBBw.',
          '..wwww..'
        ], {
          H: '#ffffff', h: '#e2e8f0', s: '#fbdcc4',
          W: '#ffffff', E: '#0f172a', P: '#f9a8d4',
          B: '#f8fafc', w: '#cbd5e1', m: '#94a3b8'
        });

        // Exclamation mark on wake up
        if (t < 4.0) {
          vox(44, -142, 10, 26, 4, '#ef4444', '#991b1b', '#fca5a5');
          vox(44, -110, 10, 10, 4, '#ef4444', '#991b1b', '#fca5a5');
        }
      }
      g.restore();

      // =======================================================================
      // PURE MINECRAFT 8x8-SKIN EXECUTIVE SATAN + DETAILED RED ROTARY PHONE!
      // =======================================================================
      if (satanAppear > 0) {
        g.save();
        const sx = 122 + (1 - satanAppear) * 80;
        const sy = 18;
        g.globalAlpha = satanAppear;

        // Purple-Gold Voxel Smoke Burst
        if (t < 8.1) {
          const puff = (t - 7.0) / 1.1;
          g.save(); g.globalAlpha = (1 - puff) * 0.7;
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const sz = 24 * (1 - puff * 0.5);
            g.fillStyle = k % 2 === 0 ? '#a855f7' : '#facc15';
            g.fillRect(sx + Math.cos(a) * puff * 74 - sz / 2, sy - 44 + Math.sin(a) * puff * 54 - sz / 2, sz, sz);
          }
          g.restore();
        }

        // Contact Shadow under Satan
        g.fillStyle = 'rgba(30, 27, 75, 0.28)';
        g.fillRect(sx - 38, 28, 82, 10);

        g.translate(sx, sy);
        // Tailored Suit Legs
        vox(-20, 0, 18, 16, 12, '#1e1b2e', '#090710', '#312e4a');
        vox(2, 0, 18, 16, 12, '#1e1b2e', '#090710', '#312e4a');
        // Executive Suit Torso (Detailed Lapels, Crisp White Shirt, Crimson Tie & Gold Pin)
        vox(-26, -62, 52, 64, 16, '#1e1b2e', '#0f0d1a', '#312e4a');
        g.fillStyle = '#312e4a'; g.fillRect(-16, -62, 8, 36); g.fillRect(8, -62, 8, 36); // Lapels
        g.fillStyle = '#f8fafc'; g.fillRect(-8, -62, 16, 26); // Shirt
        g.fillStyle = '#be123c'; g.fillRect(-3.5, -62, 7, 42); // Crimson Tie
        g.fillStyle = '#facc15'; g.fillRect(-5, -44, 10, 3); // Gold Tie Pin
        g.fillStyle = '#e11d48'; g.fillRect(10, -48, 8, 4); // Pocket Square

        // Right Arm
        vox(26, -60, 16, 48, 12, '#1e1b2e', '#0f0d1a', '#312e4a');
        vox(26, -18, 16, 10, 12, '#dc2626', '#991b1b', '#f87171');
        g.fillStyle = '#f8fafc'; g.fillRect(26, -22, 16, 4); // White cuff!

        // Left Arm extended toward God holding the Red Rotary Phone
        vox(-72, -46, 48, 16, 12, '#1e1b2e', '#0f0d1a', '#312e4a');
        vox(-82, -46, 12, 16, 12, '#dc2626', '#991b1b', '#f87171');
        g.fillStyle = '#f8fafc'; g.fillRect(-72, -46, 4, 16);

        // Stepped Curved Minecraft Devil Horns with Gold Rings
        vox(-32, -134, 12, 14, 10, '#991b1b', '#450a0a', '#dc2626');
        vox(-40, -146, 12, 14, 10, '#1c1917', '#09090b', '#44403c');
        g.fillStyle = '#facc15'; g.fillRect(-32, -126, 12, 4);
        vox(20, -134, 12, 14, 10, '#991b1b', '#450a0a', '#dc2626');
        vox(28, -146, 12, 14, 10, '#1c1917', '#09090b', '#44403c');
        g.fillStyle = '#facc15'; g.fillRect(20, -126, 12, 4);

        // Crisp 8x8 Minecraft Satan Head!
        vox(-28, -120, 56, 56, 18, '#dc2626', '#991b1b', '#180820');
        drawPixelGrid(-28, -120, 7, [
          'KKKKKKKK',
          'KppKKKKK',
          'KrrrrrrK',
          'rBBrrBBr',
          'rDGrrGDr',
          'rrrrrrrr',
          'rMmWWmMr',
          'rrrKKrrr'
        ], {
          K: '#180820', p: '#6d28d9', r: '#dc2626',
          B: '#18081e', D: '#18081e', G: '#fbbf24',
          M: '#2b0816', m: '#2b0816', W: '#ffffff'
        });
        // Crisp Gold Square Monocle + Chain
        g.strokeStyle = '#facc15'; g.lineWidth = 2.4;
        g.strokeRect(4, -95, 19, 13);
        g.fillStyle = '#facc15'; g.fillRect(23, -82, 2, 18);

        // === REFINED 3D RED ROTARY HOTLINE PHONE ===
        const ringShake = Math.sin(t * 28) * 2.0;
        g.save();
        g.translate(-98, -36 + ringShake * 0.35);

        // Coiled Dark-Red Phone Cord
        g.strokeStyle = '#7f1d1d'; g.lineWidth = 3;
        g.beginPath();
        g.moveTo(22, 14); g.quadraticCurveTo(32, 24, 24, 30); g.quadraticCurveTo(16, 36, 30, 40);
        g.stroke();

        // Stepped Classic Bell-Shaped Red Base
        vox(-24, 4, 48, 16, 14, '#dc2626', '#991b1b', '#ef4444');
        vox(-18, -6, 36, 12, 12, '#ef4444', '#b91c1c', '#f87171');
        // Metallic Silver Cradle Prongs
        g.fillStyle = '#cbd5e1'; g.fillRect(-13, -12, 4, 6); g.fillRect(9, -12, 4, 6);

        // Classic Circular White Rotary Dial + Gold Center + Finger Holes
        g.fillStyle = '#f8fafc'; g.strokeStyle = '#94a3b8'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 10, 9.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#1e293b';
        for (let d = 0; d < 8; d++) {
          const a = (d / 8) * Math.PI * 1.6 - 0.5;
          g.beginPath(); g.arc(Math.cos(a) * 6, 10 + Math.sin(a) * 6, 1.5, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(0, 10, 2.8, 0, Math.PI * 2); g.fill();

        // Vibrating Red Handset on Cradle!
        g.save();
        g.rotate(ringShake * 0.035);
        vox(-28, -20, 56, 9, 10, '#ef4444', '#b91c1c', '#fca5a5');
        vox(-30, -13, 14, 10, 10, '#dc2626', '#7f1d1d', '#ef4444');
        vox(16, -13, 14, 10, 10, '#dc2626', '#7f1d1d', '#ef4444');
        g.restore();

        // Golden Ringing Sparkles & Clean Badge
        g.fillStyle = '#fef08a';
        g.fillRect(-38, -24, 6, 3); g.fillRect(32, -24, 6, 3);
        g.fillStyle = 'rgba(15, 23, 42, 0.72)';
        g.beginPath(); g.roundRect(-42, -46, 84, 20, 99); g.fill();
        g.fillStyle = '#fde68a'; g.font = '900 11px sans-serif'; g.textAlign = 'center';
        g.fillText('☎️ 神魔熱線', 0, -32);
        g.restore();

        g.restore();
      }

      g.restore();
    }
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.IntroCinema = IntroCinema;
})(typeof window !== 'undefined' ? window : globalThis);
