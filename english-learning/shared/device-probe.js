// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 自主硬體與瀏覽器能力檢測模組 (shared/device-probe.js) ===
// 自動檢測 WebGL / GPU 軟體渲染 / CPU 核心數 / 記憶體 / 語音辨識(STT) / 語音合成(TTS) / 安全連線
// 並產出「給老師的明確診斷說明」，協助決定進入 3D 完整版或低配順暢版 index2.html

export function probeDeviceCapabilities() {
  const issues = [];
  const infos = [];

  // 1. WebGL 與 GPU 渲染器檢測
  let hasWebGL = false;
  let isSoftwareGPU = false;
  let gpuRenderer = '未知顯示卡';
  let maxTexSize = 0;

  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    if (gl) {
      hasWebGL = true;
      maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        gpuRenderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '未知顯示卡');
      }
      if (/swiftshader|llvmpipe|softpipe|basic render driver|software rasterizer|mesa offscreen/i.test(gpuRenderer)) {
        isSoftwareGPU = true;
      }
    }
  } catch {
    hasWebGL = false;
  }

  if (!hasWebGL) {
    issues.push({
      level: 'critical',
      code: 'NO_WEBGL',
      title: '無法啟用 WebGL 3D 繪圖',
      detail: '此裝置或瀏覽器已停用／不支援 WebGL，3D 畫面將無法顯示，請直接使用「低配順暢版（index2.html）」。',
    });
  } else if (isSoftwareGPU) {
    issues.push({
      level: 'warn',
      code: 'SOFTWARE_GPU',
      title: '僅偵測到軟體模擬 3D 渲染',
      detail: `目前顯示器為「${gpuRenderer}」，執行 3D 場景會非常卡頓，建議老師改用「低配順暢版（index2.html）」。`,
    });
  } else if (maxTexSize > 0 && maxTexSize < 4096) {
    issues.push({
      level: 'warn',
      code: 'LOW_GPU',
      title: '顯示卡貼圖規格偏低',
      detail: `最大貼圖尺寸僅 ${maxTexSize}px，建議切換「低配順暢版（index2.html）」以維持流暢度。`,
    });
  } else {
    infos.push(`✅ WebGL 3D 加速正常（${gpuRenderer}）`);
  }

  // 2. CPU 核心數與裝置記憶體
  const cores = Number(navigator.hardwareConcurrency || 0);
  const ramGb = Number(navigator.deviceMemory || 0);
  const isLowCPU = cores > 0 && cores <= 2;
  const isLowRAM = ramGb > 0 && ramGb <= 2;

  if (isLowCPU || isLowRAM) {
    issues.push({
      level: 'warn',
      code: 'LOW_HARDWARE',
      title: '裝置運算資源偏低（舊型電腦／平板）',
      detail: `偵測到 CPU ${cores || '?'} 核心 / 記憶體約 ${ramGb || '?'} GB，建議使用「低配順暢版（index2.html）」避免 3D 掉幀。`,
    });
  } else {
    infos.push(`✅ 裝置運算資源充足（CPU ${cores || '未知'} 核心${ramGb ? ` / RAM ${ramGb}GB` : ''}）`);
  }

  // 3. 語音辨識（Web Speech API STT）與安全環境檢測
  const hasSTT = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const isSecure = Boolean(window.isSecureContext);
  const hasTTS = Boolean('speechSynthesis' in window);

  if (!isSecure && window.location.protocol !== 'file:') {
    issues.push({
      level: 'warn',
      code: 'INSECURE_CONTEXT',
      title: '非 HTTPS 安全連線（瀏覽器將封鎖麥克風）',
      detail: '目前透過一般 http:// 區網開啟，瀏覽器會禁止麥克風語音辨識；請改用「🔊 聽音點選模式」或改以 localhost / HTTPS 開啟。',
    });
  }

  if (!hasSTT) {
    issues.push({
      level: 'warn',
      code: 'NO_STT',
      title: '瀏覽器不支援口語辨識（STT）',
      detail: '此瀏覽器（常見於舊版平板、Firefox 或未啟用語音服務的 Chromebook）無法執行英語口說辨識，系統已建議自動切換為「🔊 聽音點選模式（隱藏單字）」。',
    });
  } else if (isSecure) {
    infos.push('✅ 支援英語口語辨識（Web Speech API STT）');
  }

  if (!hasTTS) {
    issues.push({
      level: 'warn',
      code: 'NO_TTS',
      title: '瀏覽器不支援自動朗讀發音（TTS）',
      detail: '此裝置無法自動唸出英文單字，建議搭配螢幕拼字或老師現場領讀。',
    });
  } else {
    infos.push('✅ 支援英文單字語音朗讀（TTS）');
  }

  const isLowSpec = !hasWebGL || isSoftwareGPU || isLowCPU || isLowRAM || (maxTexSize > 0 && maxTexSize < 4096);
  const sttUnavailable = !hasSTT || !isSecure;
  const needsTeacherNotice = isLowSpec || sttUnavailable || !hasTTS;

  return {
    ok: !needsTeacherNotice,
    isLowSpec,
    sttUnavailable,
    needsTeacherNotice,
    hasWebGL,
    isSoftwareGPU,
    gpuRenderer,
    cores,
    ramGb,
    hasSTT,
    hasTTS,
    isSecure,
    issues,
    infos,
  };
}
