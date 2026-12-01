// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 自然光影、天穹漸層與烏雲閃電暴風系統 (shared/lighting.js) ===
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export function setupNaturalLighting(scene, renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // 自然漸層天穹（支援日間 / 暴風 / 左右各半藍天黑暗漸層對抗模式）
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x38bdf8) },
    uHorizonColor: { value: new THREE.Color(0xe0f2fe) },
    uBottomColor: { value: new THREE.Color(0x86efac) },
    uSplitMode: { value: 0.0 },
    uDarkTop: { value: new THREE.Color(0x1e1142) },
    uDarkHorizon: { value: new THREE.Color(0x5e228f) },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(110, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        uniform float uSplitMode;
        uniform vec3 uDarkTop;
        uniform vec3 uDarkHorizon;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 dayCol = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
          if (uSplitMode > 0.5) {
            vec3 darkCol = h >= 0.0
              ? mix(uDarkHorizon, uDarkTop, pow(clamp(h, 0.0, 1.0), 0.52))
              : mix(uDarkHorizon, vec3(0.10, 0.07, 0.18), clamp(-h * 3.0, 0.0, 1.0));
            // 左側 (x < 0) 黑暗、右側 (x > 0) 藍天，中間平滑漸層！
            float side = smoothstep(-0.34, 0.34, dir.x);
            gl_FragColor = vec4(mix(darkCol, dayCol, side), 1.0);
          } else {
            gl_FragColor = vec4(dayCol, 1.0);
          }
        }
      `,
    })
  );
  scene.add(skyDome);

  scene.fog = new THREE.FogExp2(0xd4f0ff, 0.011);

  // 自然環境光 + 主太陽 + 補光
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x4d7c0f, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
  sunLight.position.set(14, 24, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 75;
  const d = 24;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.5);
  rimLight.position.set(-12, 10, -14);
  scene.add(rimLight);

  // === 立體烏雲層（暴風 / 暗黑龍降臨時浮現，不會讓背景死黑） ===
  const stormGroup = new THREE.Group();
  stormGroup.visible = false;
  scene.add(stormGroup);

  const stormClouds = [];
  const cloudMatDark = new THREE.MeshStandardMaterial({ color: 0x312e4a, roughness: 0.92, metalness: 0.05 });
  const cloudMatMid  = new THREE.MeshStandardMaterial({ color: 0x473b66, roughness: 0.9,  metalness: 0.05 });

  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const angle = (i / 16) * Math.PI * 2;
    const dist = 12 + (i % 3) * 8;
    const mat = i % 2 === 0 ? cloudMatDark : cloudMatMid;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.8, 4.2), mat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 3.4), mat);
    b2.position.set(1.6, 0.9, 0.4);
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 3.0), mat);
    b3.position.set(-1.8, 0.6, -0.5);
    cg.add(b1, b2, b3);
    cg.position.set(Math.cos(angle) * dist, 11.5 + (i % 4) * 1.4, Math.sin(angle) * dist - 4);
    stormGroup.add(cg);
    stormClouds.push({ mesh: cg, speed: 0.35 + (i % 3) * 0.15 });
  }

  // === 3D 閃電光束與瞬間照亮光源 ===
  const lightningLight = new THREE.DirectionalLight(0xe0e7ff, 0);
  lightningLight.position.set(-6, 26, 6);
  scene.add(lightningLight);

  const boltMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const boltGroup = new THREE.Group();
  boltGroup.visible = false;
  scene.add(boltGroup);

  function rebuildLightningBolt(x, z) {
    while (boltGroup.children.length > 0) boltGroup.remove(boltGroup.children[0]);
    let cx = x, cy = 14, cz = z;
    for (let s = 0; s < 6; s++) {
      const nx = cx + (Math.random() - 0.5) * 1.8;
      const ny = cy - 2.3;
      const nz = cz + (Math.random() - 0.5) * 1.2;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), boltMat);
      seg.position.set((cx + nx) / 2, (cy + ny) / 2, (cz + nz) / 2);
      seg.rotation.z = Math.atan2(nx - cx, cy - ny);
      boltGroup.add(seg);
      cx = nx; cy = ny; cz = nz;
    }
  }

  // 暗黑龍紫紅閃鱗點光源組
  const darkAuraLights = [
    new THREE.PointLight(0xd946ef, 0, 22, 1.2),
    new THREE.PointLight(0xf43f5e, 0, 20, 1.2),
    new THREE.PointLight(0xa855f7, 0, 24, 1.2),
  ];
  darkAuraLights.forEach((l) => scene.add(l));

  let mood = 'day'; // 'day' | 'storm' | 'dark_boss'
  let lightningTimer = 0.8;
  let lightningFlash = 0;

  function setMood(nextMood) {
    mood = nextMood;
    skyUniforms.uSplitMode.value = (mood === 'split_vs') ? 1.0 : 0.0;
    if (mood === 'day' || mood === 'split_vs') {
      skyUniforms.uTopColor.value.setHex(0x38bdf8);
      skyUniforms.uHorizonColor.value.setHex(0xe0f2fe);
      skyUniforms.uBottomColor.value.setHex(0x86efac);
      scene.fog.color.setHex(mood === 'split_vs' ? 0xb4c6e7 : 0xd4f0ff);
      scene.fog.density = 0.011;
      hemiLight.color.setHex(0xe0f2fe);
      hemiLight.groundColor.setHex(0x4d7c0f);
      hemiLight.intensity = mood === 'split_vs' ? 0.88 : 0.95;
      sunLight.color.setHex(0xfff7ed);
      sunLight.intensity = mood === 'split_vs' ? 1.35 : 1.55;
      rimLight.color.setHex(mood === 'split_vs' ? 0xd946ef : 0x93c5fd);
      rimLight.intensity = mood === 'split_vs' ? 0.78 : 0.5;
      stormGroup.visible = false;
      boltGroup.visible = false;
      lightningLight.intensity = 0;
      darkAuraLights.forEach((l) => (l.intensity = 0));
    } else if (mood === 'storm' || mood === 'dark_boss') {
      // 烏雲暴風暗夜天空（保留深紫藍天色與清晰輪廓，不再全黑看不見！）
      const isBoss = mood === 'dark_boss';
      skyUniforms.uTopColor.value.setHex(isBoss ? 0x160b2e : 0x1e1b4b);
      skyUniforms.uHorizonColor.value.setHex(isBoss ? 0x3b185f : 0x4c1d95);
      skyUniforms.uBottomColor.value.setHex(0x1e293b);
      scene.fog.color.setHex(isBoss ? 0x24113d : 0x2e1a47);
      scene.fog.density = 0.015;
      hemiLight.color.setHex(0xc084fc);
      hemiLight.groundColor.setHex(0x2e1065);
      hemiLight.intensity = 0.82;
      sunLight.color.setHex(0xe9d5ff);
      sunLight.intensity = 0.88;
      rimLight.color.setHex(0xf472b6);
      rimLight.intensity = 1.25;
      stormGroup.visible = true;
    }
  }

  function triggerLightning(x = (Math.random() - 0.5) * 16, z = -8 - Math.random() * 10) {
    rebuildLightningBolt(x, z);
    boltGroup.visible = true;
    lightningFlash = 1.0;
  }

  function update(t, darkCenter = new THREE.Vector3(0, 2.5, -4.0), dt = 0.016) {
    if (mood === 'storm' || mood === 'dark_boss') {
      // 烏雲翻滾飄移
      stormClouds.forEach((c) => {
        c.mesh.position.x += dt * c.speed;
        if (c.mesh.position.x > 26) c.mesh.position.x = -26;
      });

      // 隨機閃電劈下
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        triggerLightning();
        lightningTimer = 1.6 + Math.random() * 2.2;
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt * 5.2);
        lightningLight.intensity = lightningFlash * 4.2;
        if (lightningFlash < 0.25) boltGroup.visible = false;
      } else {
        lightningLight.intensity = 0;
      }

      // 紫紅光點繞暗黑龍閃動，照亮紫黑鱗片
      const baseInt = mood === 'dark_boss' ? 9.0 : 6.5;
      darkAuraLights[0].position.set(
        darkCenter.x + Math.cos(t * 2.4) * 3.6,
        darkCenter.y + 1.2 + Math.sin(t * 3.7) * 0.9,
        darkCenter.z + Math.sin(t * 2.4) * 3.0 + 1.4
      );
      darkAuraLights[0].intensity = baseInt * (0.7 + 0.5 * Math.abs(Math.sin(t * 6.2)));

      darkAuraLights[1].position.set(
        darkCenter.x - Math.cos(t * 2.0 + 1.2) * 3.2,
        darkCenter.y + 0.6 + Math.cos(t * 4.1) * 1.0,
        darkCenter.z + Math.sin(t * 2.0 + 1.2) * 3.2 + 1.2
      );
      darkAuraLights[1].intensity = baseInt * (0.6 + 0.65 * Math.abs(Math.sin(t * 8.1 + 1.8)));

      darkAuraLights[2].position.set(
        darkCenter.x,
        darkCenter.y + 2.4,
        darkCenter.z + 2.8
      );
      darkAuraLights[2].intensity = baseInt * 0.8;
    }
  }

  return { skyDome, skyUniforms, hemiLight, sunLight, rimLight, darkAuraLights, setMood, triggerLightning, update };
}
