/**
 * Dedicated Opening Story Cinema & Title Strategy-Briefing Scene (js/intro-cinema.js)
 *
 * Storyboard (19.5 seconds):
 *  Beat 1 (0.0–4.2s): 瀑布下修煉的兩色史萊姆 — 由上而下俯拍瀑布水柱衝擊藍／紅史萊姆！
 *  Beat 2 (4.2–8.8s): 夕陽下功夫特訓 — 老虎、骷髏、殭屍、吸血鬼整齊列隊練功＋個別特寫！
 *  Beat 3 (8.8–15.2s): 冰龍與火焰龍村長特寫噴射 → 電影決鬥感掃拍兩村全體選手！
 *  Beat 4 (15.2–19.5s): 裁判「小咪」特寫舉手宣佈 400m／每棒 200m 規則，請村長排順序！
 *  Title Screen: 兩隊在跑道起跑線前整隊，冰龍＆火焰龍隊長正頭頭是道向隊員叮嚀戰術！
 *
 * Co-crafted by 貓老師 × 筱嵐 · v1.0 · 2026-12-03
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const THREE = global.THREE;

  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  class RelayIntroCinema {
    constructor(stage) {
      this.stage = stage;
      this.scene = stage.scene;
      this.camera = stage.camera;
      this.duration = 22.8;
      this.elapsed = 0;
      this.active = false;

      // Dedicated Cinema Set Group (built lazily on start() and freed on stop() to save GPU RAM!)
      this.cinemaRoot = new THREE.Group();
      this.cinemaRoot.visible = false;
      this.scene.add(this.cinemaRoot);
      this._cinemaBuilt = false;

      // Dedicated Title Start-Line Strategy Briefing Group (built lazily on first Title frame!)
      this.titleBriefRoot = new THREE.Group();
      this.titleBriefRoot.visible = false;
      this.scene.add(this.titleBriefRoot);
      this._titleBuilt = false;
    }

    _ensureCinemaBuilt() {
      if (this._cinemaBuilt) return;
      this._cinemaBuilt = true;
      this._buildWaterfallSet();
      this._buildSunsetKungFuSet();
      this._buildDuelAndRefereeSet();
    }

    _ensureTitleBuilt() {
      if (this._titleBuilt) return;
      this._titleBuilt = true;
      this._buildTitleBriefingSet();
    }

    _makeWaterfallTex() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 512;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, 'rgba(186,230,253,0.45)');
      grad.addColorStop(0.2, 'rgba(56,189,248,0.88)');
      grad.addColorStop(0.5, 'rgba(125,211,252,0.95)');
      grad.addColorStop(0.8, 'rgba(56,189,248,0.88)');
      grad.addColorStop(1, 'rgba(186,230,253,0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);
      // Shimmering white cascade foam streaks
      for (let i = 0; i < 65; i++) {
        const x = (i * 37) % 240 + 4;
        const y = (i * 89) % 512;
        const w = 4 + (i % 4) * 3;
        const h = 45 + (i % 5) * 28;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(224,242,254,0.52)';
        ctx.fillRect(x, y, w, h);
        if (y + h > 512) ctx.fillRect(x, 0, w, (y + h) - 512);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    _makeLagoonTex() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(256, 256, 25, 256, 256, 250);
      g.addColorStop(0, '#67e8f9');
      g.addColorStop(0.32, '#22d3ee');
      g.addColorStop(0.68, '#0284c7');
      g.addColorStop(1, '#0f766e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      // Gentle water ripples & sunlit caustics
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      for (let r = 48; r <= 220; r += 34) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    _addVoxelTree(parent, x, y, z, scale = 1, isSakura = false) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 2.2, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
      );
      trunk.position.y = 1.1;
      g.add(trunk);
      const leafCols = isSakura ? [0xf472b6, 0xf9a8d4, 0xfce7f3] : [0x15803d, 0x16a34a, 0x22c55e];
      const tiers = isSakura
        ? [[2.4, 1.1, 2.4, 2.3], [1.9, 1.0, 1.9, 3.1], [1.2, 0.8, 1.2, 3.75]]
        : [[2.4, 0.9, 2.4, 2.0], [1.85, 0.9, 1.85, 2.8], [1.25, 0.9, 1.25, 3.55], [0.65, 0.7, 0.65, 4.2]];
      tiers.forEach(([w, h, d, cy], i) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color: leafCols[i % leafCols.length], roughness: 0.78 })
        );
        m.position.y = cy;
        m.castShadow = true;
        g.add(m);
      });
      g.position.set(x, y, z);
      g.scale.setScalar(scale);
      parent.add(g);
    }

    _hideTeamRing(rig) {
      if (!rig || !rig.group) return;
      rig.group.children.forEach((ch) => {
        if (ch.isMesh && ch.geometry && ch.geometry.type === 'RingGeometry') ch.visible = false;
      });
    }

    // === Beat 1 Set: Ghibli-Style Voxel Emerald Valley Waterfall Sanctuary ===
    _buildWaterfallSet() {
      this.waterfallGroup = new THREE.Group();

      // Lush expansive emerald valley floor (eliminates empty void!)
      const valleyGround = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 140),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.92 })
      );
      valleyGround.rotation.x = -Math.PI / 2;
      valleyGround.position.y = -0.35;
      this.waterfallGroup.add(valleyGround);

      // Shimmering turquoise mountain lagoon with radial ripples
      const lagoon = new THREE.Mesh(
        new THREE.CircleGeometry(11.5, 40),
        new THREE.MeshStandardMaterial({ map: this._makeLagoonTex(), roughness: 0.16, metalness: 0.12 })
      );
      lagoon.rotation.x = -Math.PI / 2;
      lagoon.position.set(0, -0.05, 1.8);
      this.waterfallGroup.add(lagoon);

      // Tiered voxel cliff canyon wrapping around the waterfall with lush green moss caps!
      const rockMats = [
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 }),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }),
      ];
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
      const lightMossMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 });

      const addCliffBlock = (x, y, z, w, h, d, matIdx = 0, withMoss = true) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rockMats[matIdx % rockMats.length]);
        b.position.set(x, y + h * 0.5, z);
        b.castShadow = true; b.receiveShadow = true;
        this.waterfallGroup.add(b);
        if (withMoss) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.36, d + 0.16), matIdx % 2 === 0 ? mossMat : lightMossMat);
          cap.position.set(x, y + h + 0.14, z);
          this.waterfallGroup.add(cap);
        }
      };

      // Central waterfall cliff wall & stepped side gorge walls
      addCliffBlock(0, -0.4, -5.2, 11.5, 16.5, 5.0, 2, true);
      addCliffBlock(-7.6, -0.4, -3.5, 6.2, 14.2, 6.2, 0, true);
      addCliffBlock( 7.6, -0.4, -3.5, 6.2, 14.8, 6.2, 0, true);
      addCliffBlock(-11.4, -0.4, 1.2, 5.6, 10.5, 7.2, 1, true);
      addCliffBlock( 11.4, -0.4, 1.2, 5.6, 11.2, 7.2, 1, true);
      addCliffBlock(-10.8, -0.4, 7.5, 5.0, 6.5, 6.5, 0, true);
      addCliffBlock( 10.8, -0.4, 7.5, 5.0, 6.2, 6.5, 0, true);
      // Lower riverside moss boulders framing the pool
      addCliffBlock(-5.6, -0.4, -0.6, 3.2, 3.4, 3.0, 1, true);
      addCliffBlock( 5.8, -0.4, -0.4, 3.4, 3.8, 3.2, 1, true);
      addCliffBlock(-6.8, -0.4, 5.4, 2.6, 1.8, 2.4, 0, true);
      addCliffBlock( 7.0, -0.4, 5.0, 2.8, 2.1, 2.6, 0, true);

      // Lush voxel pine & sakura trees perched on the cliff terraces!
      this._addVoxelTree(this.waterfallGroup, -6.8, 13.8, -2.2, 1.25, true);
      this._addVoxelTree(this.waterfallGroup,  7.2, 14.4, -2.0, 1.3, false);
      this._addVoxelTree(this.waterfallGroup, -10.5, 10.1, 1.6, 1.15, false);
      this._addVoxelTree(this.waterfallGroup,  10.6, 10.8, 1.4, 1.2, true);
      this._addVoxelTree(this.waterfallGroup, -5.8, 3.0, -0.5, 0.85, true);
      this._addVoxelTree(this.waterfallGroup,  6.0, 3.4, -0.2, 0.9, false);
      this._addVoxelTree(this.waterfallGroup, -9.8, 6.1, 7.2, 1.05, true);
      this._addVoxelTree(this.waterfallGroup,  9.8, 5.8, 7.0, 1.05, false);

      // Stepped mossy meditation boulder where the two slimes train!
      addCliffBlock(0, -0.35, 0.45, 5.2, 0.72, 3.6, 0, false);
      addCliffBlock(0,  0.32, 0.35, 4.2, 0.56, 2.8, 1, true);

      // Multi-layered animated cascading waterfall ribbons!
      this.wfTex = this._makeWaterfallTex();
      const wfMainMat = new THREE.MeshStandardMaterial({
        map: this.wfTex, transparent: true, opacity: 0.92, roughness: 0.12, emissive: 0x0284c7, emissiveIntensity: 0.18,
      });
      const wfCore = new THREE.Mesh(new THREE.BoxGeometry(4.4, 16.6, 0.85), wfMainMat);
      wfCore.position.set(0, 8.2, -2.35);
      this.waterfallGroup.add(wfCore);

      // Waterfall crest curve at the top lip
      const wfLip = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 4.5, 12), wfMainMat);
      wfLip.rotation.z = Math.PI / 2;
      wfLip.position.set(0, 16.2, -2.55);
      this.waterfallGroup.add(wfLip);

      // Pulsing white splash foam rings at the waterfall impact zone!
      this.wfFoamRings = [];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.6, 2.25, 28),
          new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.04 + i * 0.01, -0.3);
        this.waterfallGroup.add(ring);
        this.wfFoamRings.push({ mesh: ring, phase: i / 3 });
      }

      // Billowing mist clouds & sparkling spray droplets + sakura petals!
      this.waterDrops = [];
      const mistGeo = new THREE.DodecahedronGeometry(0.45, 0);
      const mistMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.62 });
      for (let i = 0; i < 28; i++) {
        const d = new THREE.Mesh(mistGeo, mistMat);
        d.position.set((Math.random() - 0.5) * 4.8, 0.4 + Math.random() * 2.2, -1.6 + (Math.random() - 0.5) * 2.4);
        d.userData = { phase: Math.random() * Math.PI * 2, spd: 1.4 + Math.random() * 1.6, baseX: d.position.x };
        this.waterfallGroup.add(d);
        this.waterDrops.push(d);
      }

      // Blue & Red Slimes meditating heroically on the mossy waterfall rock (no artificial UI ring!)
      this.wfBlue = UR.createRunnerMesh('slime_blue', 'ice', 0x38bdf8);
      this.wfBlue.baton.visible = false;
      this._hideTeamRing(this.wfBlue);
      this.wfBlue.group.position.set(-1.15, 0.98, 0.45);
      this.wfBlue.group.scale.setScalar(1.32);

      this.wfRed = UR.createRunnerMesh('slime_red', 'flame', 0xf43f5e);
      this.wfRed.baton.visible = false;
      this._hideTeamRing(this.wfRed);
      this.wfRed.group.position.set(1.15, 0.98, 0.45);
      this.wfRed.group.scale.setScalar(1.32);

      this.waterfallGroup.add(this.wfBlue.group, this.wfRed.group);
      this.cinemaRoot.add(this.waterfallGroup);
    }

    // === Beat 2 Set: Golden Sunset Mountain-Top Kung-Fu Dojo ===
    _buildSunsetKungFuSet() {
      this.sunsetGroup = new THREE.Group();

      // Double-halo glowing golden setting sun
      const sunHalo = new THREE.Mesh(
        new THREE.CircleGeometry(19, 36),
        new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.42 })
      );
      sunHalo.position.set(0, 10.5, -32);
      const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(12.5, 36),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      sunDisc.position.set(0, 10.5, -31.5);
      this.sunsetGroup.add(sunHalo, sunDisc);

      // Distant layered mountain silhouettes
      const mtnMat = new THREE.MeshBasicMaterial({ color: 0x9a3412 });
      const mtnSpecs = [[-22, 6.5, -26, 18, 13], [-8, 5.2, -25, 16, 11], [10, 6.0, -25, 18, 12], [24, 7.0, -26, 18, 14]];
      mtnSpecs.forEach(([x, y, z, w, h]) => {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(w * 0.55, h, 4), mtnMat);
        peak.position.set(x, y - 2, z);
        peak.rotation.y = Math.PI / 4;
        this.sunsetGroup.add(peak);
      });

      // Warm golden-earth dojo floor + stepped stone courtyard platform!
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 90),
        new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.92 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.35;
      this.sunsetGroup.add(ground);

      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
      const basePlat = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 9.5), stoneMat);
      basePlat.position.set(0, -0.18, 0);
      basePlat.receiveShadow = true;
      this.sunsetGroup.add(basePlat);

      // Vermilion Kung-Fu Dojo Torii Gate framing the sunset!
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
      for (const sx of [-9.2, 9.2]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 10), redMat);
        pil.position.set(sx, 3.6, -3.8);
        this.sunsetGroup.add(pil);
        // Glowing warm paper lantern beside each pillar!
        const lantern = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.85, 0.65),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        lantern.position.set(sx * 0.86, 5.0, -3.6);
        this.sunsetGroup.add(lantern);
      }
      const beamTop = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.55, 0.75), darkWood);
      beamTop.position.set(0, 7.35, -3.8);
      const beamSub = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.42, 0.55), redMat);
      beamSub.position.set(0, 6.25, -3.8);
      this.sunsetGroup.add(beamTop, beamSub);

      // Drifting golden-crimson autumn maple leaves!
      this.autumnLeaves = [];
      const leafGeo = new THREE.BoxGeometry(0.24, 0.05, 0.24);
      const leafMats = [
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        new THREE.MeshBasicMaterial({ color: 0xfb923c }),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      ];
      for (let i = 0; i < 28; i++) {
        const lf = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
        lf.position.set((Math.random() - 0.5) * 20, 1 + Math.random() * 7, (Math.random() - 0.5) * 8);
        lf.userData = { phase: Math.random() * Math.PI * 2, spd: 1.0 + Math.random() * 1.4 };
        this.sunsetGroup.add(lf);
        this.autumnLeaves.push(lf);
      }

      const ids = ['tiger', 'skeleton', 'zombie', 'vampire'];
      this.kungfuRigs = ids.map((id, i) => {
        const r = UR.createRunnerMesh(id, 'ice', 0xf59e0b);
        r.baton.visible = false;
        this._hideTeamRing(r);
        r.group.position.set(-6 + i * 4, 0, 0);
        r.group.scale.setScalar(1.45);
        this.sunsetGroup.add(r.group);
        return r;
      });
      this.cinemaRoot.add(this.sunsetGroup);
    }

    // === Beat 3 & 4 Set: Two Villages Duel + Dragon Breath + Referee 小咪 ===
    _buildDuelAndRefereeSet() {
      this.duelGroup = new THREE.Group();

      // Left Village (Ice Dragon Chief + 6 villagers) at x = -11
      this.iceChief = UR.createRunnerMesh('dragon', 'ice', 0x38bdf8);
      this.iceChief.baton.visible = false;
      this.iceChief.group.position.set(-11, 0.5, 0);
      this.iceChief.group.rotation.y = Math.PI / 2;
      this.iceChief.group.scale.setScalar(1.65);
      this.duelGroup.add(this.iceChief.group);

      // Right Village (Flame Dragon Chief + 6 villagers) at x = +11
      this.flameChief = UR.createRunnerMesh('dragon', 'flame', 0xf43f5e);
      this.flameChief.baton.visible = false;
      this.flameChief.group.position.set(11, 0.5, 0);
      this.flameChief.group.rotation.y = -Math.PI / 2;
      this.flameChief.group.scale.setScalar(1.65);
      this.duelGroup.add(this.flameChief.group);

      const villagers = ['slime_blue', 'slime_red', 'tiger', 'zombie', 'skeleton', 'vampire'];
      this.leftVillagers = villagers.map((id, i) => {
        const r = UR.createRunnerMesh(id, 'ice', 0x38bdf8);
        r.baton.visible = false;
        r.group.position.set(-13.5, 0, -6.5 + i * 2.6);
        r.group.rotation.y = Math.PI / 2;
        r.group.scale.setScalar(1.2);
        this.duelGroup.add(r.group);
        return r;
      });
      this.rightVillagers = villagers.map((id, i) => {
        const r = UR.createRunnerMesh(id, 'flame', 0xf43f5e);
        r.baton.visible = false;
        r.group.position.set(13.5, 0, -6.5 + i * 2.6);
        r.group.rotation.y = -Math.PI / 2;
        r.group.scale.setScalar(1.2);
        this.duelGroup.add(r.group);
        return r;
      });

      // Breath particles for Ice & Flame Dragon Chiefs
      this.breathParticles = [];
      const pGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
      for (let i = 0; i < 36; i++) {
        const isIce = i < 18;
        const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: isIce ? 0x7dd3fc : 0xfb923c }));
        m.visible = false;
        this.duelGroup.add(m);
        this.breathParticles.push({ mesh: m, isIce, phase: (i % 18) / 18 });
      }

      // Referee 小咪 on podium at (0, 0, 5)
      this.refPodium = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.7, 2.6),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
      );
      this.refPodium.position.set(0, 0.35, 5.2);
      this.duelGroup.add(this.refPodium);

      this.xiaomiRef = UR.createXiaomiRefereeMesh();
      this.xiaomiRef.group.position.set(0, 0.7, 5.2);
      this.xiaomiRef.group.scale.setScalar(1.65);
      this.duelGroup.add(this.xiaomiRef.group);

      this.cinemaRoot.add(this.duelGroup);
    }

    // === Title Screen Set: Both Teams lined up before Start Line + Dragon Captains lecturing strategy! ===
    _buildTitleBriefingSet() {
      const villagers = ['slime_blue', 'slime_red', 'tiger', 'zombie', 'skeleton', 'vampire'];
      // Left Team huddle on bottom-left track straight (near 0m start line!)
      this.titleLeftChief = UR.createRunnerMesh('dragon', 'ice', 0x38bdf8);
      this.titleLeftChief.baton.visible = false;
      this.titleLeftChief.group.position.set(-7.5, 0.2, 6.2);
      this.titleLeftChief.group.rotation.y = 0; // 正面朝 +Z 面向所有隊員進行戰術叮嚀！
      this.titleLeftChief.group.scale.setScalar(1.45);
      this.titleBriefRoot.add(this.titleLeftChief.group);

      this.titleLeftSquad = villagers.map((id, i) => {
        const r = UR.createRunnerMesh(id, 'ice', 0x38bdf8);
        r.baton.visible = false;
        const rx = -12.5 + i * 2.0, rz = 10.6;
        r.group.position.set(rx, 0, rz);
        r.group.rotation.y = Math.atan2(-7.5 - rx, 6.2 - rz); // 全部轉身專心盯著冰龍隊長聽訓！
        r.group.scale.setScalar(1.1);
        this.titleBriefRoot.add(r.group);
        return r;
      });

      // Right Team huddle on bottom-right track straight
      this.titleRightChief = UR.createRunnerMesh('dragon', 'flame', 0xf43f5e);
      this.titleRightChief.baton.visible = false;
      this.titleRightChief.group.position.set(7.5, 0.2, 6.2);
      this.titleRightChief.group.rotation.y = 0; // 正面朝 +Z 面向所有隊員進行戰術叮嚀！
      this.titleRightChief.group.scale.setScalar(1.45);
      this.titleBriefRoot.add(this.titleRightChief.group);

      this.titleRightSquad = villagers.map((id, i) => {
        const r = UR.createRunnerMesh(id, 'flame', 0xf43f5e);
        r.baton.visible = false;
        const rx = 2.5 + i * 2.0, rz = 10.6;
        r.group.position.set(rx, 0, rz);
        r.group.rotation.y = Math.atan2(7.5 - rx, 6.2 - rz); // 全部轉身專心盯著火焰龍隊長聽訓！
        r.group.scale.setScalar(1.1);
        this.titleBriefRoot.add(r.group);
        return r;
      });

      // Referee 小咪 standing near center start line watching both teams!
      this.titleRef = UR.createXiaomiRefereeMesh();
      this.titleRef.group.position.set(0, 0, 7.6);
      this.titleRef.group.scale.setScalar(1.45);
      this.titleBriefRoot.add(this.titleRef.group);
    }

    start() {
      this._ensureCinemaBuilt();
      this.active = true;
      this.elapsed = 0;
    }

    stop() {
      this.active = false;
      this.cinemaRoot.visible = false;
      this.titleBriefRoot.visible = false;
      this.stage.trackGroup.visible = true;
      this.scene.background.setHex(0x7dd3fc);
      this.scene.fog.color.setHex(0xbae6fd);
    }

    renderTitleBriefing(time) {
      this._ensureTitleBuilt();
      this.cinemaRoot.visible = false;
      this.titleBriefRoot.visible = true;
      this.stage.trackGroup.visible = true;
      this.stage.previewGroup.visible = false;
      this.stage.batonPassGroup.visible = false;
      if (this.stage.activeLeftRig) this.stage.activeLeftRig.group.visible = false;
      if (this.stage.activeRightRig) this.stage.activeRightRig.group.visible = false;

      this.scene.background.setHex(0x7dd3fc);
      this.scene.fog.color.setHex(0xbae6fd);

      // Dragon captains using their REAL native 'roar'/'idle' animation while briefing their squad!
      for (const chief of [this.titleLeftChief, this.titleRightChief]) {
        if (chief.nativeAnimate) chief.nativeAnimate(time, 'idle');
      }
      for (const r of [...this.titleLeftSquad, ...this.titleRightSquad]) {
        if (r.nativeAnimate) r.nativeAnimate(time, 'idle');
        else r.inner.position.y = Math.abs(Math.sin(time * 4.2 + r.group.position.x)) * 0.16;
      }
      if (this.titleRef.animateReferee) {
        this.titleRef.animateReferee(time, 'cheer');
      } else if (this.titleRef.rightArmPivot) {
        this.titleRef.rightArmPivot.rotation.x = -2.5 + Math.sin(time * 4) * 0.22;
      }

      // Smoothly blend camera from wherever it ended into gentle Title sway (ZERO snap!)
      const sway = Math.sin(time * 0.35) * 2.2;
      this.camera.position.x += (sway - this.camera.position.x) * 0.08;
      this.camera.position.y += (14.5 - this.camera.position.y) * 0.08;
      this.camera.position.z += (25.5 - this.camera.position.z) * 0.08;
      this.camera.lookAt(0, 1.4, 8.2);
      this.stage.renderer.render(this.scene, this.camera);

      // Cute floating strategy speech bubbles above both Dragon Captains!
      const ctx = this.stage.octx;
      ctx.clearRect(0, 0, this.stage.width, this.stage.height);
      const drawBubble = (wx, wy, wz, text, borderCol) => {
        const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
        const sx = (v.x * 0.5 + 0.5) * this.stage.width;
        const sy = (-v.y * 0.5 + 0.5) * this.stage.height;
        ctx.save();
        ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
        const w = ctx.measureText(text).width + 22;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(sx - w / 2, sy - 16, w, 30, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, sx, sy - 1);
        ctx.restore();
      };
      drawBubble(-7.5, 4.3, 6.2, '❄️ 冰龍隊長：大家聽好！先穩住再暴衝！', '#0ea5e9');
      drawBubble(7.5, 4.3, 6.2, '🔥 火焰龍隊長：接棒別掉棒，衝就對了！', '#f43f5e');
      drawBubble(0, 3.6, 7.6, '🙋‍♀️ 裁判小咪：準備好了就按 START 喔！', '#f59e0b');
    }

    update(dt, time, elSubtitle, onComplete) {
      if (!this.active) return;
      this.elapsed += dt;
      const t = this.elapsed;

      this.stage.octx.clearRect(0, 0, this.stage.width, this.stage.height);
      this.cinemaRoot.visible = true;
      this.titleBriefRoot.visible = false;
      this.stage.previewGroup.visible = false;
      this.stage.batonPassGroup.visible = false;
      if (this.stage.activeLeftRig) this.stage.activeLeftRig.group.visible = false;
      if (this.stage.activeRightRig) this.stage.activeRightRig.group.visible = false;

      if (t < 4.2) {
        // === BEAT 1: Top-down plunging shot along Waterfall onto Blue & Red Slimes ===
        const p = easeInOut(t / 4.2);
        this.stage.trackGroup.visible = false;
        this.waterfallGroup.visible = true;
        this.sunsetGroup.visible = false;
        this.duelGroup.visible = false;
        this.scene.background.setHex(0x38bdf8);
        this.scene.fog.color.setHex(0xbae6fd);

        // Scroll shimmering waterfall cascade texture!
        if (this.wfTex) this.wfTex.offset.y = (time * 1.85) % 1;
        // Pulsing white impact foam rings around the slimes!
        if (this.wfFoamRings) {
          for (const fr of this.wfFoamRings) {
            const fp = (fr.phase + time * 0.85) % 1;
            const sc = 0.7 + fp * 1.45;
            fr.mesh.scale.set(sc, sc, 1);
            fr.mesh.material.opacity = (1 - fp) * 0.65;
          }
        }
        // Rising sunlit waterfall mist clouds!
        for (const d of this.waterDrops) {
          d.position.y += dt * (d.userData.spd || 1.6);
          d.position.x = (d.userData.baseX || 0) + Math.sin(time * 2.5 + (d.userData.phase || 0)) * 0.35;
          const sc = 0.45 + (d.position.y / 3.5) * 0.9;
          d.scale.setScalar(sc);
          if (d.position.y > 3.6) d.position.y = 0.35;
        }
        // Slimes vibrating heroically under waterfall impact!
        this.wfBlue.inner.position.y = Math.sin(time * 24) * 0.05;
        this.wfRed.inner.position.y = Math.cos(time * 24) * 0.05;

        // Camera starts HIGH above the emerald canyon waterfall looking straight down, plunging toward the slimes!
        this.camera.position.set(Math.sin(p * 1.3) * 1.8, 15.8 - p * 11.4, 5.2 + p * 1.8);
        this.camera.lookAt(0, 1.35, 0.3);
        elSubtitle.textContent = '🌊 又到了每年的怪獸運動會！連最小的藍、紅史萊姆都在翠谷飛瀑下鍛鍊身心！';
      } else if (t < 8.8) {
        // === BEAT 2: Sunset Kung-Fu Training (Individual Close-ups -> Full Row) ===
        const p = (t - 4.2) / 4.6;
        this.stage.trackGroup.visible = false;
        this.waterfallGroup.visible = false;
        this.sunsetGroup.visible = true;
        this.duelGroup.visible = false;
        this.scene.background.setHex(0xea580c);
        this.scene.fog.color.setHex(0xfb923c);

        // Drifting golden-crimson autumn leaves in the sunset breeze!
        if (this.autumnLeaves) {
          for (const lf of this.autumnLeaves) {
            lf.position.y -= dt * (lf.userData.spd || 1.2);
            lf.position.x += Math.sin(time * 2.2 + lf.userData.phase) * dt * 1.4;
            lf.rotation.x += dt * 2.4;
            lf.rotation.z += dt * 1.8;
            if (lf.position.y < 0.1) lf.position.y = 7.5;
          }
        }

        // Synchronized Kung-Fu training hops & native Block Tiger gallop!
        this.kungfuRigs.forEach((r) => {
          if (r.nativeAnimate) {
            r.nativeAnimate(time * 1.2, 'gallop');
          } else {
            r.inner.position.y = Math.abs(Math.sin(time * 7.5)) * 0.55;
            r.inner.rotation.y = Math.sin(time * 3.8) * 0.35;
          }
        });

        if (p < 0.65) {
          // Quick kung-fu close-up glide across Tiger -> Skeleton -> Zombie -> Vampire!
          const gx = -6 + (p / 0.65) * 12;
          this.camera.position.set(gx, 2.2, 5.2);
          this.camera.lookAt(gx, 1.3, 0);
          elSubtitle.textContent = '🥋 每個村民都竭盡心力在夕陽下進行功夫特訓！';
        } else {
          // Pull back to frame all villagers training in neat unison against the giant setting sun!
          const q = easeInOut((p - 0.65) / 0.35);
          this.camera.position.set(0, 2.5 + q * 3.2, 6.5 + q * 11.5);
          this.camera.lookAt(0, 1.8, -2);
          elSubtitle.textContent = '🌅 整齊劃一的夕陽特訓，大家都準備好迎接年度大賽了！';
        }
      } else if (t < 15.2) {
        // === BEAT 3: Ice & Flame Dragon Chiefs Breath Roar -> Movie Duel Sweep Across Both Villages! ===
        const u = t - 8.8; // 0 .. 6.4s
        this.stage.trackGroup.visible = true;
        this.waterfallGroup.visible = false;
        this.sunsetGroup.visible = false;
        this.duelGroup.visible = true;
        this.scene.background.setHex(0x60c5ff);
        this.scene.fog.color.setHex(0xbae6fd);

        // Animate REAL Ice & Flame Dragon Chiefs with native 'breath' & 'fly' IK!
        const roaring = u < 2.8;
        for (const ch of [this.iceChief, this.flameChief]) {
          if (ch.nativeAnimate) ch.nativeAnimate(time, roaring ? 'breath' : 'roar');
        }
        for (const bp of this.breathParticles) {
          bp.mesh.visible = roaring;
          if (roaring) {
            const prog = (bp.phase + time * 1.4) % 1;
            const sx = bp.isIce ? -9.0 + prog * 9.0 : 9.0 - prog * 9.0;
            bp.mesh.position.set(sx, 2.6 + prog * 2.4 + Math.sin(time * 12 + bp.phase * 9) * 0.4, (bp.phase - 0.5) * 1.2);
            bp.mesh.scale.setScalar(0.6 + prog * 1.1);
          }
        }

        if (u < 1.4) {
          this.camera.position.set(-5.8, 3.2, 5.2);
          this.camera.lookAt(-10.5, 2.5, 0);
          elSubtitle.textContent = '❄️ 冰龍村長霸氣噴射冰霜，吹響年度運動會號角！';
        } else if (u < 2.8) {
          this.camera.position.set(5.8, 3.2, 5.2);
          this.camera.lookAt(10.5, 2.5, 0);
          elSubtitle.textContent = '🔥 火焰龍村長烈焰咆哮回擊，雙方戰意滿點！';
        } else if (u < 4.6) {
          const p = easeInOut((u - 2.8) / 1.8);
          this.camera.position.set(-7.5 + p * 2.0, 4.2 + p * 1.5, 9.5 - p * 16.0);
          this.camera.lookAt(-13.0, 1.5, 5.0 - p * 10.0);
          elSubtitle.textContent = '⚔️ 冰霜村選手列隊登場，個個蓄勢待發！';
        } else {
          const p = easeInOut((u - 4.6) / 1.8);
          this.camera.position.set(7.5 - p * 2.0, 4.2 + p * 1.5, -6.5 + p * 16.0);
          this.camera.lookAt(13.0, 1.5, -5.0 + p * 10.0);
          elSubtitle.textContent = '⚔️ 烈焰村選手強勢對峙，電影般的決鬥氣氛點燃全場！';
        }
      } else if (t < this.duration) {
        // === BEAT 4: Referee 小咪 Hero Close-Up Raising Hand! ===
        const p = easeInOut((t - 15.2) / (this.duration - 15.2));
        this.stage.trackGroup.visible = true;
        this.waterfallGroup.visible = false;
        this.sunsetGroup.visible = false;
        this.duelGroup.visible = true;
        for (const bp of this.breathParticles) bp.mesh.visible = false;

        // 小咪精緻版全身真實關節＋活潑切換表情啟動！
        if (this.xiaomiRef.animateReferee) {
          this.xiaomiRef.animateReferee(time, 'announce');
        } else if (this.xiaomiRef.rightArmPivot) {
          this.xiaomiRef.rightArmPivot.rotation.x = -2.65 - Math.sin(p * Math.PI) * 0.25 + Math.sin(time * 8) * 0.14;
        }
        this.xiaomiRef.group.position.y = 0.7 + Math.abs(Math.sin(time * 5.2)) * 0.10;

        // 電影級三段收尾：「全身展示 → 美少女大臉特寫 → 震撼拉遠環拍氣勢洶湧的全體隊員！」
        if (p < 0.27) {
          // 4A. 全身展示運鏡
          const q = easeInOut(p / 0.27);
          this.camera.position.set(Math.sin(q * Math.PI) * 1.5, 2.05 + q * 0.35, 11.4 - q * 1.4);
          this.camera.lookAt(0, 1.95 + q * 0.35, 5.2);
          elSubtitle.textContent = '🙋‍♀️ 裁判小咪：今年一樣是 400 公尺跑道，每棒跑完 200 公尺順利交棒！';
        } else if (p < 0.54) {
          // 4B. 平滑推近小咪活潑美少女大臉特寫！
          const q = easeInOut((p - 0.27) / 0.27);
          this.camera.position.set(Math.sin(q * 1.1) * 0.35, 2.4 + q * 0.65, 10.0 - q * 2.55);
          this.camera.lookAt(0, 2.3 + q * 0.62, 5.2);
          elSubtitle.textContent = '🙋‍♀️✨ 裁判小咪舉手宣佈：請各位村長開始安排順序喔！';
        } else {
          // 4C. 從小咪大臉震撼拉遠 → 電影廣角環拍兩村全體 14 位氣勢洶湧的隊員！
          const q = easeInOut((p - 0.54) / 0.46);
          // 兩村龍隊長展翅咆哮＋全體 12 位隊員齊聲躍起、氣勢爆棚！
          for (const ch of [this.iceChief, this.flameChief]) {
            if (ch.nativeAnimate) ch.nativeAnimate(time * 1.35, 'roar');
          }
          [...this.leftVillagers, ...this.rightVillagers].forEach((r, idx) => {
            if (r.nativeAnimate) r.nativeAnimate(time * 1.4 + idx * 0.3, 'gallop');
            else {
              r.inner.position.y = Math.abs(Math.sin(time * 8.5 + idx * 0.7)) * 0.42;
              r.inner.rotation.z = Math.sin(time * 7.0 + idx) * 0.1;
            }
          });

          // Full 360° heroic pull-back orbit that lands PIXEL-PERFECTLY on the Title Screen camera (0, 14.5, 25.5)!
          const radius = 2.25 + q * 18.05; // 2.25 -> 20.30 (5.2 + 20.3 = 25.5!)
          const angle = q * Math.PI * 2.0; // Full 360° panoramic orbit!
          const cx = Math.sin(angle) * radius;
          const cy = 3.05 + q * 11.45;     // 3.05 -> 14.50!
          const cz = 5.2 + Math.cos(angle) * radius;
          this.camera.position.set(cx, cy, cz);
          this.camera.lookAt(0, 2.92 - q * 1.52, 5.2 + q * 3.0); // smoothly arrives at (0, 1.4, 8.2)!
          elSubtitle.textContent = '🔥⚔️ 冰霜村 vs 烈焰村全體選手氣勢洶湧、蓄勢待發！怪獸接力大賽一觸即發！！';

          // Pre-warm Title Screen cast silently at q > 0.35 so the transition at 22.8s has ZERO stutter!
          if (q > 0.35 && !this._titleBuilt) {
            this._ensureTitleBuilt();
            this.titleBriefRoot.visible = false;
          }
        }
      } else {
        this.stop();
        if (onComplete) onComplete();
        return;
      }

      this.stage.renderer.render(this.scene, this.camera);
    }
  }

  UR.RelayIntroCinema = RelayIntroCinema;
})(window);
