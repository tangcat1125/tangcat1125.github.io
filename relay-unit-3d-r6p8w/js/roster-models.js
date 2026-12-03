/**
 * 100% Real Original High-Detail Micro-Voxel Models Adapter (js/roster-models.js)
 * Directly instantiates 貓老師's untouched masterpieces from window.OriginalModels:
 *   - 🔵 藍史萊姆 (ENEMY_REGISTRY.slime_blue)
 *   - 🔴 紅史萊姆 (ENEMY_REGISTRY.slime_red)
 *   - 🐯 方塊老虎 (createBlockTiger + built-in gallop/roar/idle IK animation!)
 *   - 🧟 墳場殭屍 (ENEMY_REGISTRY.zombie + real shoulder/elbow/hip/knee joints!)
 *   - 💀 墳場骷髏 (ENEMY_REGISTRY.skeleton + real bone joints + sword & shield!)
 *   - 🧛 暗夜吸血鬼 (matching high-density vampire cape + articulated wings & limbs!)
 *   - 🐉 冰龍 / 火焰龍 (createBlockIceDragon / createBlockDragon + built-in fly/breath/roar IK animation!)
 *   - 🙋‍♀️ 小咪裁判 (createXiaoMiFine — 100% original XiaoMi Fine Voxel-Fabric Edition!)
 *
 * Co-crafted by 貓老師 × 筱嵐 · v1.0 · 2026-12-03
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const THREE = global.THREE;
  const OM = global.OriginalModels || {};

  const RUNNER_ROSTER = [
    {
      id: 'slime_blue', name: '藍史萊姆', icon: '🔵', height: '75 cm', weight: '12 kg', speedStars: '★★★☆☆',
      baseMetersPerCorrect: 42, passiveMetersPerSec: 3.6,
      skillName: '💧 Q彈連跳', skillDesc: '體型小巧超靈活！只要連續答對 2 題，每次衝刺距離立刻 +30%！', quirkTag: '小巧穩健型',
    },
    {
      id: 'slime_red', name: '紅史萊姆', icon: '🔴', height: '85 cm', weight: '18 kg', speedStars: '★★★★☆',
      baseMetersPerCorrect: 44, passiveMetersPerSec: 3.9,
      skillName: '👑 王者末段衝刺', skillDesc: '戴著黃金王冠！跑過 120 公尺後越跑越快，最後 80 公尺衝刺力 +35%！', quirkTag: '後段爆發型',
    },
    {
      id: 'tiger', name: '方塊老虎', icon: '🐯', height: '135 cm', weight: '180 kg', speedStars: '★★★★★',
      baseMetersPerCorrect: 52, passiveMetersPerSec: 4.1,
      skillName: '🐾 百獸暖機衝刺', skillDesc: '「會跑但不見得一開始厲害！」體重 180kg 起跑前 2 題偏慢(-30%)，暖機後全力狂奔！', quirkTag: '重裝慢熱型',
    },
    {
      id: 'zombie', name: '墳場殭屍', icon: '🧟', height: '165 cm', weight: '62 kg', speedStars: '★★☆☆☆',
      baseMetersPerCorrect: 38, passiveMetersPerSec: 4.6,
      skillName: '🛡️ 不屈執念', skillDesc: '雖然慢，但毅力驚人！答錯完全不會停頓減速，基礎慢跑速度全隊最穩！', quirkTag: '零失誤坦克型',
    },
    {
      id: 'skeleton', name: '墳場骷髏', icon: '💀', height: '168 cm', weight: '14 kg', speedStars: '★★★★☆',
      baseMetersPerCorrect: 50, passiveMetersPerSec: 4.2,
      skillName: '💨 輕量疾風', skillDesc: '全身只有 14kg 跑超快！但小心答錯會緊張散架，原地停頓 1.5 秒！', quirkTag: '高風險極速型',
    },
    {
      id: 'vampire', name: '暗夜吸血鬼', icon: '🧛', height: '175 cm', weight: '48 kg', speedStars: '★★★☆☆',
      baseMetersPerCorrect: 40, passiveMetersPerSec: 3.5,
      skillName: '🦇 滑翔擾敵', skillDesc: '「會飛得不見得快！」大白天低空滑翔速度中等，但每次答對會偷讓對手退後 8 公尺！', quirkTag: '干擾戰術型',
    },
    {
      id: 'dragon', name: '龍系（冰龍／火焰龍）', icon: '🐉', height: '320 cm', weight: '850 kg', speedStars: '★★★☆☆',
      baseMetersPerCorrect: 36, passiveMetersPerSec: 3.2,
      skillName: '🔥❄️ 巨龍蓄力飛躍', skillDesc: '「會飛得不見得快！」850kg 超重起飛慢，但每累積答對 3 題就發動一次 +65 公尺巨龍暴衝！', quirkTag: '三連蓄力大招型',
    },
  ];

  // High-craft Gothic Vampire with Sculpted Scalloped Bat Wings, Obsidian Bone Ribs & Noble Cape!
  function createFineVampire() {
    const g = new THREE.Group();
    const matDark = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.45 });
    const matBone = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.25 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const matEye = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.28), matDark);
    torso.position.y = 0.88; torso.castShadow = true; g.add(torso);
    // Noble crimson vest + crisp white cravat + gold buttons
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.04), matRed);
    vest.position.set(0, 0.88, 0.14); g.add(vest);
    const cravat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.05), matWhite);
    cravat.position.set(0, 1.04, 0.15); g.add(cravat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), matGold);
    gem.position.set(0, 1.07, 0.18); g.add(gem);

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.07), matRed);
    cape.position.set(0, 0.78, -0.17); cape.rotation.x = 0.14; g.add(cape);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.07), matRed);
    collar.position.set(0, 1.24, -0.14); g.add(collar);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), matSkin);
    head.position.set(0, 1.38, 0.02); head.castShadow = true; g.add(head);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), matBone);
    hair.position.set(0, 1.56, 0.0); g.add(hair);
    // Widow's peak hair tip
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 4), matBone);
    peak.rotation.x = Math.PI; peak.position.set(0, 1.48, 0.22); g.add(peak);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.04), matEye);
      eye.position.set(s * 0.1, 1.39, 0.22); g.add(eye);
      // Tiny ivory vampire fangs!
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), matWhite);
      fang.rotation.x = Math.PI; fang.position.set(s * 0.055, 1.25, 0.23); g.add(fang);
    }

    const mkLimb = (x, y, w, h, m) => {
      const piv = new THREE.Group(); piv.position.set(x, y, 0);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m);
      mesh.position.y = -h * 0.5; mesh.castShadow = true; piv.add(mesh); g.add(piv);
      return piv;
    };
    const armL = mkLimb(-0.30, 1.12, 0.13, 0.48, matDark);
    const armR = mkLimb( 0.30, 1.12, 0.13, 0.48, matDark);
    const legL = mkLimb(-0.13, 0.58, 0.15, 0.56, matDark);
    const legR = mkLimb( 0.13, 0.58, 0.15, 0.56, matDark);

    // === Sculpted Gothic Bat Wings (立體蝙蝠骨翼＋尖銳翼爪＋弧形扇狀漸層翼膜！) ===
    const membraneMat = new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      emissive: 0x581c87,
      emissiveIntensity: 0.22,
      roughness: 0.35,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const buildBatWing = (side) => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.20, 1.08, -0.18);

      // Scalloped bat wing membrane shape in XY plane (mirrored by side!)
      const shp = new THREE.Shape();
      shp.moveTo(0, 0.02);
      shp.lineTo(side * 0.36, 0.38);  // Upper wing elbow peak
      shp.lineTo(side * 0.98, 0.48);  // Outer wing tip
      // 3 classic gothic scalloped bat-wing curves along the bottom edge!
      shp.quadraticCurveTo(side * 0.78, 0.12, side * 0.68, -0.18);
      shp.quadraticCurveTo(side * 0.50, 0.04, side * 0.34, -0.24);
      shp.quadraticCurveTo(side * 0.18, -0.02, 0, -0.28);
      shp.closePath();

      const memGeo = new THREE.ExtrudeGeometry(shp, { depth: 0.022, bevelEnabled: false });
      const memMesh = new THREE.Mesh(memGeo, membraneMat);
      memMesh.position.z = -0.011;
      memMesh.castShadow = true;
      wingPivot.add(memMesh);

      // Helper to add sculpted bone struts between 2 points
      const addBoneStrut = (x1, y1, x2, y2, thick = 0.042) => {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const bone = new THREE.Mesh(new THREE.BoxGeometry(len, thick, thick), matBone);
        bone.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0.005);
        bone.rotation.z = Math.atan2(dy, dx);
        wingPivot.add(bone);
      };

      // Main leading-edge bat arm bones + 3 radiating finger ribs!
      addBoneStrut(0, 0.02, side * 0.36, 0.38, 0.055);          // Upper arm bone
      addBoneStrut(side * 0.36, 0.38, side * 0.98, 0.48, 0.045); // Outer wing spar
      addBoneStrut(side * 0.36, 0.38, side * 0.68, -0.18, 0.032); // Finger rib 1
      addBoneStrut(side * 0.36, 0.38, side * 0.34, -0.24, 0.032); // Finger rib 2
      addBoneStrut(0, 0.02, 0, -0.28, 0.036);                    // Inner root bone

      // Sharp ivory wing-thumb claw at the upper elbow!
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 5), matGold);
      claw.position.set(side * 0.36, 0.45, 0.01);
      claw.rotation.z = -side * 0.25;
      wingPivot.add(claw);

      // Slight dramatic backward sweep so the wings look heroic in 3D!
      wingPivot.rotation.y = -side * 0.28;
      return wingPivot;
    };

    const wingL = buildBatWing(-1);
    const wingR = buildBatWing(1);
    g.add(wingL, wingR);

    return { group: g, armL, armR, legL, legR, wingL, wingR };
  }

  /**
   * Instantiate 100% REAL Original High-Detail Runner Model + Golden Relay Baton!
   */
  function createRunnerMesh(runnerId, dragonVariant = 'ice', teamColorHex = 0x38bdf8) {
    const group = new THREE.Group();
    const inner = new THREE.Group();
    group.add(inner);

    let nativeAnimate = null;
    let joints = {};
    let wingL = null, wingR = null;

    if (runnerId === 'slime_blue' && OM.ENEMY_REGISTRY?.slime_blue) {
      const m = OM.ENEMY_REGISTRY.slime_blue.createMesh();
      m.group.scale.setScalar(1.05);
      inner.add(m.group);
      joints = { armL: m.armL, armR: m.armR, legL: m.legL, legR: m.legR };
    } else if (runnerId === 'slime_red' && OM.ENEMY_REGISTRY?.slime_red) {
      const m = OM.ENEMY_REGISTRY.slime_red.createMesh();
      m.group.scale.setScalar(1.05);
      inner.add(m.group);
      joints = { armL: m.armL, armR: m.armR, legL: m.legL, legR: m.legR };
    } else if (runnerId === 'tiger' && OM.createBlockTiger) {
      const t = OM.createBlockTiger();
      t.root.scale.setScalar(0.95);
      inner.add(t.root);
      nativeAnimate = (time, mode) => t.animate(time, mode || 'gallop');
      joints = t.joints;
    } else if (runnerId === 'zombie' && OM.ENEMY_REGISTRY?.zombie) {
      const m = OM.ENEMY_REGISTRY.zombie.createMesh();
      m.group.scale.setScalar(1.1);
      inner.add(m.group);
      joints = { armL: m.armL, armR: m.armR, elbowL: m.elbowL, elbowR: m.elbowR, legL: m.legL, legR: m.legR, kneeL: m.kneeL, kneeR: m.kneeR };
    } else if (runnerId === 'skeleton' && OM.ENEMY_REGISTRY?.skeleton) {
      const m = OM.ENEMY_REGISTRY.skeleton.createMesh();
      m.group.scale.setScalar(1.1);
      inner.add(m.group);
      joints = { armL: m.armL, armR: m.armR, elbowL: m.elbowL, elbowR: m.elbowR, legL: m.legL, legR: m.legR, kneeL: m.kneeL, kneeR: m.kneeR };
    } else if (runnerId === 'dragon' && (OM.createBlockIceDragon || OM.createBlockDragon)) {
      const d = dragonVariant === 'ice' && OM.createBlockIceDragon ? OM.createBlockIceDragon() : OM.createBlockDragon();
      d.root.scale.setScalar(0.72);
      inner.add(d.root);
      nativeAnimate = (time, mode) => d.animate(time, mode || 'fly');
      joints = d.joints;
      wingL = d.joints.wingL;
      wingR = d.joints.wingR;
    } else {
      const v = createFineVampire();
      v.group.scale.setScalar(1.05);
      inner.add(v.group);
      joints = { armL: v.armL, armR: v.armR, legL: v.legL, legR: v.legR, wingL: v.wingL, wingR: v.wingR };
      wingL = v.wingL;
      wingR = v.wingR;
    }

    // Team marker ring beneath feet (compact so it stays 100% inside the brick-red lane!)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.66, 24),
      new THREE.MeshBasicMaterial({ color: teamColorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    // === 1. 金色接力棒：直接叼在嘴巴上！(Clenched horizontally in the runner's mouth!) ===
    const headAnchor = (joints && joints.headPivot) ? joints.headPivot : inner;
    const isRealHead = Boolean(joints && joints.headPivot);

    const mouthSpecs = {
      tiger:      { x: 0, y: -0.09, z: 0.25, len: 0.50, r: 0.036 },
      dragon:     { x: 0, y: -0.08, z: 0.29, len: 0.58, r: 0.040 },
      slime_blue: { x: 0, y: 0.34,  z: 0.55, len: 0.64, r: 0.048 },
      slime_red:  { x: 0, y: 0.38,  z: 0.62, len: 0.68, r: 0.050 },
      zombie:     { x: 0, y: 1.30,  z: 0.28, len: 0.62, r: 0.046 },
      skeleton:   { x: 0, y: 1.30,  z: 0.27, len: 0.62, r: 0.046 },
      vampire:    { x: 0, y: 1.28,  z: 0.25, len: 0.60, r: 0.045 },
    };
    const ms = mouthSpecs[runnerId] || { x: 0, y: 1.25, z: 0.28, len: 0.60, r: 0.046 };
    const baton = new THREE.Mesh(
      new THREE.CylinderGeometry(ms.r, ms.r, ms.len, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5, metalness: 0.65, roughness: 0.22 })
    );
    baton.rotation.z = Math.PI / 2; // 橫著咬在嘴裡！
    baton.position.set(ms.x, ms.y, ms.z);
    headAnchor.add(baton);

    // === 2. 兩隊專屬運動會熱血頭帶：直接綁在每個角色的真實額頭上！(Locked to headPivot on Tiger/Dragon!) ===
    const hbSpecs = {
      tiger:      { y: 0.145, z: 0.10, rx: 0.185, rz: 0.195, h: 0.055, tailLen: 0.32, knotS: 0.065 },
      dragon:     { y: 0.13,  z: 0.09, rx: 0.175, rz: 0.20,  h: 0.058, tailLen: 0.38, knotS: 0.07 },
      slime_blue: { y: 0.72,  z: 0.0,  rx: 0.55,  rz: 0.52,  h: 0.11,  tailLen: 0.48, knotS: 0.10 },
      slime_red:  { y: 0.80,  z: 0.0,  rx: 0.61,  rz: 0.58,  h: 0.11,  tailLen: 0.50, knotS: 0.10 },
      zombie:     { y: 1.50,  z: 0.0,  rx: 0.27,  rz: 0.27,  h: 0.09,  tailLen: 0.44, knotS: 0.09 },
      skeleton:   { y: 1.50,  z: 0.0,  rx: 0.26,  rz: 0.26,  h: 0.09,  tailLen: 0.44, knotS: 0.09 },
      vampire:    { y: 1.48,  z: 0.02, rx: 0.24,  rz: 0.24,  h: 0.09,  tailLen: 0.44, knotS: 0.09 },
    };
    const hb = hbSpecs[runnerId] || { y: 1.4, z: 0, rx: 0.30, rz: 0.30, h: 0.09, tailLen: 0.44, knotS: 0.09 };
    const hbMat = new THREE.MeshStandardMaterial({
      color: teamColorHex,
      emissive: teamColorHex,
      emissiveIntensity: 0.26,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const headbandGroup = new THREE.Group();
    headbandGroup.position.set(0, hb.y, hb.z);

    // Band wrapping snugly around the forehead
    const band = new THREE.Mesh(new THREE.CylinderGeometry(hb.rx, hb.rx * 1.02, hb.h, 20, 1, true), hbMat);
    band.scale.set(1, 1, hb.rz / hb.rx);
    headbandGroup.add(band);

    // Cute white knot at the back of the forehead band
    const knot = new THREE.Mesh(
      new THREE.BoxGeometry(hb.knotS, hb.knotS, hb.knotS),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    knot.position.set(0, 0, -hb.rz - hb.knotS * 0.25);
    headbandGroup.add(knot);

    // Twin fluttering tails streaming backward in the wind!
    const headbandTails = [];
    const tw = isRealHead ? 0.042 : 0.065;
    for (const s of [-1, 1]) {
      const tailPivot = new THREE.Group();
      tailPivot.position.set(s * hb.knotS * 0.4, 0, -hb.rz - hb.knotS * 0.4);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(tw, tw * 0.35, hb.tailLen), hbMat);
      tailMesh.position.set(s * tw * 0.7, -0.01, -hb.tailLen * 0.5);
      tailMesh.rotation.y = s * 0.22;
      tailPivot.add(tailMesh);
      headbandGroup.add(tailPivot);
      headbandTails.push(tailPivot);
    }
    headAnchor.add(headbandGroup);

    return { group, inner, joints, wingL, wingR, baton, headbandGroup, headbandTails, runnerId, nativeAnimate };
  }

  /**
   * 100% REAL Original 小咪精緻版 — Q版可愛身形 + 粉嫩運動會可愛服裝 + 零穿模真實關節動畫!
   */
  function createXiaomiRefereeMesh() {
    if (OM.createXiaoMiFine) {
      const xm = OM.createXiaoMiFine();
      const group = new THREE.Group();
      xm.root.scale.setScalar(1.12);
      group.add(xm.root);
      if (xm.setExpr) xm.setExpr('happy');

      // 1. Q版（Chibi 2.5頭身）超可愛比例：小巧身形＋圓滾滾大頭（保留 100% 原版精細五官與雙包頭！）
      if (xm.pelvisPivot) {
        xm.pelvisPivot.scale.set(0.94, 0.68, 0.94);
        xm.pelvisPivot.position.y *= 0.68;
      }
      if (xm.headPivot) {
        // Counter-scale Y so her Chibi head stays 100% round & adorable above the compact Q-body!
        xm.headPivot.scale.set(1.38, 1.38 / (0.86 * 0.68), 1.38);
        xm.headPivot.position.y += 0.03;
      }

      // 2. 白皙透亮美少女膚色 ＋ 純白珍珠系可愛機甲裝扮！
      const headRoot = xm.headPivot;
      const isInsideHead = (obj) => {
        let cur = obj;
        while (cur) { if (cur === headRoot) return true; cur = cur.parent; }
        return false;
      };
      const seenMats = new Set();
      xm.root.traverse((child) => {
        if (!child.isMesh) return;
        const inHead = isInsideHead(child);
        const nameLow = (child.name || '').toLowerCase();

        // 美肌柔光材質強化：消除草地反光綠影，呈現白皙紅潤美少女膚質＋純白珍珠機甲光澤！
        if (child.material && !seenMats.has(child.material)) {
          seenMats.add(child.material);
          if (child.material.roughness > 0.65 && child.material.metalness < 0.1) {
            // Skin / Matte -> Soft luminous rosy-fair bishoujo skin!
            child.material.emissive = new THREE.Color(0xffe4e6);
            child.material.emissiveIntensity = 0.14;
          } else if (!inHead && child.material.metalness >= 0.1) {
            // Armor / Mecha -> Glossy Pearl-White Cute Mecha sheen!
            child.material.roughness = 0.22;
            child.material.metalness = 0.18;
            child.material.emissive = new THREE.Color(0xf8fafc);
            child.material.emissiveIntensity = 0.12;
          }
        }

        const colAttr = child.geometry && child.geometry.attributes && child.geometry.attributes.color;
        if (!colAttr) return;
        const arr = colAttr.array;

        if (inHead) {
          // 透亮白皙櫻花蜜桃美少女肌（只提亮膚色像素，保留精緻大眼、腮紅與櫻花粉秀髮！）
          for (let i = 0; i < arr.length; i += 3) {
            const r = arr[i], g = arr[i + 1], b = arr[i + 2];
            // Detect peach skin tones (warm high-R, medium-high G & B)
            if (r > 0.72 && g > 0.50 && b > 0.42 && (r - b) > 0.04 && (r - b) < 0.34 && g >= b) {
              arr[i]     = Math.min(1.0, r * 1.04 + 0.04);
              arr[i + 1] = Math.min(0.95, g * 1.07 + 0.04);
              arr[i + 2] = Math.min(0.93, b * 1.09 + 0.05);
            }
          }
          colAttr.needsUpdate = true;
        } else {
          // 身體全部換上「純白珍珠機甲 × 櫻花粉能量條 × 透亮白皙四肢肌膚」！
          for (let i = 0; i < arr.length; i += 3) {
            const r = arr[i], g = arr[i + 1], b = arr[i + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            // Brighten limb skin tones too
            if (r > 0.72 && g > 0.50 && b > 0.42 && (r - b) > 0.04 && (r - b) < 0.34 && g >= b) {
              arr[i]     = Math.min(1.0, r * 1.04 + 0.04);
              arr[i + 1] = Math.min(0.95, g * 1.07 + 0.04);
              arr[i + 2] = Math.min(0.93, b * 1.09 + 0.05);
            } else if (lum < 0.42) {
              // All dark cloth / dark armor -> Pure Pearl-White Cute Mecha Plate!
              if (nameLow.includes('skirt')) {
                // Pure pearl-white mecha pleated skirt with soft icy-white sheen!
                arr[i] = 0.99; arr[i + 1] = 0.99; arr[i + 2] = 1.0;
              } else {
                // Glossy pearl-white mecha armor!
                arr[i] = 0.97; arr[i + 1] = 0.98; arr[i + 2] = 1.0;
              }
            }
          }
          colAttr.needsUpdate = true;
        }
      });

      // 2.5 專屬「純白可愛機甲配飾」：白色機甲貓耳耳機 ＋ 白色迷你光翼 ＋ 柔光美肌補光燈！
      const pearlWhiteMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, emissive: 0xf1f5f9, emissiveIntensity: 0.18, roughness: 0.18, metalness: 0.22,
      });
      const pinkGlowMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.55, roughness: 0.2,
      });
      const cyanGlowMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.6, roughness: 0.2,
      });

      // Cute White Mecha Cat-Ear Headset on headPivot!
      if (xm.headPivot) {
        const headset = new THREE.Group();
        headset.position.set(0, 0.30, 0.02);
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 18, Math.PI), pearlWhiteMat);
        headset.add(arc);
        for (const s of [-1, 1]) {
          // Cute white mecha cat-ear fin
          const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.14, 4), pearlWhiteMat);
          earOuter.position.set(s * 0.15, 0.23, 0);
          earOuter.rotation.z = -s * 0.28;
          const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 4), pinkGlowMat);
          earInner.position.set(s * 0.15, 0.22, 0.024);
          earInner.rotation.z = -s * 0.28;
          headset.add(earOuter, earInner);
        }
        xm.headPivot.add(headset);
      }

      // Cute Pearl-White Mini Mecha Wings + Glowing Energy Core on chestPivot!
      if (xm.chestPivot) {
        const wingGroup = new THREE.Group();
        wingGroup.position.set(0, 0.06, -0.14);
        for (const s of [-1, 1]) {
          const wMain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.03), pearlWhiteMat);
          wMain.position.set(s * 0.22, 0.06, -0.02);
          wMain.rotation.z = s * 0.32;
          wMain.rotation.y = -s * 0.25;
          const wSub = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.025), cyanGlowMat);
          wSub.position.set(s * 0.20, -0.02, -0.02);
          wSub.rotation.z = s * 0.12;
          wSub.rotation.y = -s * 0.25;
          wingGroup.add(wMain, wSub);
        }
        xm.chestPivot.add(wingGroup);

        // Soft warm beauty fill light right in front of 小咪's face so her skin always glows radiantly!
        const beautyLight = new THREE.PointLight(0xfff1f2, 0.75, 4.5);
        beautyLight.position.set(0, 0.35, 1.1);
        xm.chestPivot.add(beautyLight);
      }

      // 3. 可愛金色裁判哨子項鍊（掛在胸前！）
      if (xm.chestPivot) {
        const whistleGroup = new THREE.Group();
        whistleGroup.position.set(0, 0.08, 0.14);
        const cord = new THREE.Mesh(
          new THREE.TorusGeometry(0.065, 0.01, 6, 14, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })
        );
        cord.rotation.z = Math.PI;
        cord.position.y = 0.05;
        const whistle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10),
          new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.55, roughness: 0.25 })
        );
        whistle.rotation.z = Math.PI / 2;
        whistle.position.y = -0.015;
        whistleGroup.add(cord, whistle);
        xm.chestPivot.add(whistleGroup);
      }

      // 4. 飄逸絲綢動態裁判旗（多段網格真實隨風波浪飄動，絕不再像硬梆梆的棒子！）
      const rightArmPivot = (xm.armR && xm.armR.arm) ? xm.armR.arm : (xm.armR && xm.armR.isObject3D ? xm.armR : new THREE.Group());
      const flagParent = (xm.armR && xm.armR.wrist) ? xm.armR.wrist : rightArmPivot;
      const flagWrap = new THREE.Group();
      flagWrap.position.set(0, -0.08, 0.02);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.018, 0.88, 8),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.45, roughness: 0.25 })
      );
      pole.position.y = -0.38;
      flagWrap.add(pole);

      // Cute sporty star & gold-trim flag CanvasTexture!
      const fc = document.createElement('canvas');
      fc.width = 256; fc.height = 160;
      const fctx = fc.getContext('2d');
      const fg = fctx.createLinearGradient(0, 0, 256, 160);
      fg.addColorStop(0, '#fb7185');
      fg.addColorStop(1, '#e11d48');
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 256, 160);
      // Cute white & gold racing stripes + bright star emblem
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 14, 256, 12);
      fctx.fillRect(0, 134, 256, 12);
      fctx.fillStyle = '#fde047';
      fctx.font = 'bold 74px sans-serif';
      fctx.textAlign = 'center';
      fctx.textBaseline = 'middle';
      fctx.fillText('★', 128, 84);
      const flagTex = new THREE.CanvasTexture(fc);
      flagTex.colorSpace = THREE.SRGBColorSpace;

      const flagGeo = new THREE.PlaneGeometry(0.58, 0.36, 14, 6);
      // Shift plane so x=0 is pinned right along the flagpole!
      flagGeo.translate(0.29, 0, 0);
      const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
      const flag = new THREE.Mesh(
        flagGeo,
        new THREE.MeshStandardMaterial({
          map: flagTex,
          roughness: 0.38,
          side: THREE.DoubleSide,
          emissive: 0xe11d48,
          emissiveIntensity: 0.14,
        })
      );
      flag.position.set(0.015, -0.64, 0);
      flagWrap.add(flag);

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.068, 0),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
      );
      star.position.set(0, -0.84, 0);
      flagWrap.add(star);
      if (flagParent && typeof flagParent.add === 'function') flagParent.add(flagWrap);

      // Curl right fingers gently to hold the flag pole
      if (xm.armR && Array.isArray(xm.armR.fingers)) {
        xm.armR.fingers.forEach((f) => {
          if (f.base) f.base.rotation.x = -0.55;
          if (f.tip) f.tip.rotation.x = -0.45;
        });
      }

      // 5. 全身真實關節自然律動（右手 +Z 朝外側高舉、左手 -Z 朝外側展開，100% 零骨折、零穿頭！）
      const animateReferee = (time, mode = 'cheer') => {
        const isAnnounce = mode === 'announce';
        const spd = isAnnounce ? 6.8 : 4.8;
        const s = Math.sin(time * spd);
        const c = Math.cos(time * spd);

        // 5.5 裁判旗真實布料隨風飄揚波浪模擬 (Live 3D Cloth Ripple!)
        const fPos = flagGeo.attributes.position;
        for (let vi = 0; vi < fPos.count; vi++) {
          const bx = flagBasePos[vi * 3];
          const by = flagBasePos[vi * 3 + 1];
          const ratio = Math.max(0, bx / 0.58); // 0 at pole (pinned), 1 at outer fluttering edge!
          const waveZ = Math.sin(bx * 12.5 - time * 11.5 + by * 3.5) * 0.095 * ratio;
          const waveY = Math.cos(bx * 9.0 - time * 9.0) * 0.032 * ratio;
          fPos.setXYZ(vi, bx - ratio * ratio * 0.03, by + waveY, waveZ);
        }
        fPos.needsUpdate = true;
        flagGeo.computeVertexNormals();

        // Right Arm (side = +1): POSITIVE rotation.z swings OUTWARD (+X) and UPWARD (+Y), completely clear of head!
        if (xm.armR) {
          if (xm.armR.clav) xm.armR.clav.rotation.z = 0.12 + s * 0.04;
          if (xm.armR.arm) {
            xm.armR.arm.rotation.z = (isAnnounce ? 2.15 : 1.92) + s * 0.16;
            xm.armR.arm.rotation.x = -0.32 + c * 0.08;
            xm.armR.arm.rotation.y = 0;
          }
          if (xm.armR.elbow) {
            xm.armR.elbow.rotation.z = -0.18 + c * 0.12;
            xm.armR.elbow.rotation.x = -0.18;
          }
          if (xm.armR.wrist) xm.armR.wrist.rotation.z = s * 0.22;
        }

        // Left Arm (side = -1): NEGATIVE rotation.z opens OUTWARD (-X), cute cheering pose!
        if (xm.armL) {
          if (xm.armL.clav) xm.armL.clav.rotation.z = -0.08;
          if (xm.armL.arm) {
            xm.armL.arm.rotation.z = (isAnnounce ? -0.82 : -0.58) - s * 0.10;
            xm.armL.arm.rotation.x = -0.28 + c * 0.10;
            xm.armL.arm.rotation.y = 0;
          }
          if (xm.armL.elbow) {
            xm.armL.elbow.rotation.z = 0.28;
            xm.armL.elbow.rotation.x = -0.45 + s * 0.12;
          }
          if (xm.armL.wrist) xm.armL.wrist.rotation.z = -s * 0.12;
        }

        // Torso, Skirt & Back Bow lively cute bounce!
        if (xm.pelvisPivot) xm.pelvisPivot.rotation.z = Math.sin(time * 3.0) * 0.05;
        if (xm.spine1Pivot) xm.spine1Pivot.rotation.z = Math.sin(time * 3.0 + 0.4) * 0.04;
        if (xm.chestPivot) xm.chestPivot.rotation.x = Math.sin(time * 4.0) * 0.04;
        if (xm.skirtPivot) xm.skirtPivot.rotation.z = -Math.sin(time * 3.0) * 0.08;
        if (xm.backBowPivot) xm.backBowPivot.rotation.x = Math.sin(time * 5.8) * 0.12;

        // Cute big Q-Head tilt & cheerful nod!
        const hp = xm.headPivot || xm.headGroup || xm.neckPivot;
        if (hp && hp.rotation) {
          hp.rotation.y = Math.sin(time * 2.4) * (isAnnounce ? 0.22 : 0.28);
          hp.rotation.z = Math.sin(time * 3.8) * 0.11;
          hp.rotation.x = Math.sin(time * 5.2) * 0.06;
        }

        // Bouncy anime twin-tails swaying in rhythm!
        if (xm.ponyL && xm.ponyR) {
          const sway = Math.sin(time * 6.4) * 0.16;
          xm.ponyL.rotation.z = 0.08 + sway;
          xm.ponyR.rotation.z = -0.08 - sway;
        }

        // Lively animated anime expressions (cycles sparkling open eyes, crescent happy eyes & cheering mouth!)
        if (xm.setEyeState && xm.setMouthState) {
          const cycle = Math.floor(time * 1.6) % 4;
          if (cycle === 0) {
            xm.setEyeState('open');
            xm.setMouthState('happy');
          } else if (cycle === 1) {
            xm.setEyeState('happy');
            xm.setMouthState('happy');
          } else if (cycle === 2) {
            xm.setEyeState('open');
            xm.setMouthState('smile');
          } else {
            xm.setEyeState('happy');
            xm.setMouthState('smile');
          }
        }

        // Gentle cheerful knee bounce!
        const bounce = Math.abs(Math.sin(time * 4.0));
        if (xm.legL && xm.legL.knee) xm.legL.knee.rotation.x = bounce * 0.12;
        if (xm.legR && xm.legR.knee) xm.legR.knee.rotation.x = bounce * 0.12;
      };

      return { group, rightArmPivot, xiaomi: xm, animateReferee };
    }
    const g = new THREE.Group();
    return { group: g, rightArmPivot: new THREE.Group() };
  }

  UR.RUNNER_ROSTER = RUNNER_ROSTER;
  UR.createRunnerMesh = createRunnerMesh;
  UR.createXiaomiRefereeMesh = createXiaomiRefereeMesh;
})(window);
