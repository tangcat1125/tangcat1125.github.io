// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === Web Speech API 寬鬆語音辨識引擎（支援 70%-80% 模糊相似度容錯＋手機即時搶答辨識＋收音期間自動靜音）(shared/speech-engine.js) ===
import { sfx, stopSpeaking } from './audio-sfx.js';

const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

export class VoiceController {
  constructor() {
    this.recognition = null;
    this.isRecording = false;
    this.timerId = null;
    this.rafId = null;
    this.latestTranscripts = [];
    this.resolved = false;
  }

  get supported() {
    return !!SpeechRecognitionAPI;
  }

  start({ lang = 'en-US', maxMs = 6000, onInterim, onTick, onFinish, onError, quickMatchFn = null }) {
    if (!this.supported) {
      onError?.('此瀏覽器不支援語音辨識，建議點右上角切換「🔊 聽音選字模式」。');
      return;
    }
    this.stop(false);
    stopSpeaking();

    const rec = new SpeechRecognitionAPI();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 6;

    this.recognition = rec;
    this.isRecording = true;
    this.latestTranscripts = [];
    this.resolved = false;

    // 口說辨識開始：立即靜音所有背景音樂，確保麥克風只收學生正確發音！
    sfx.suspendBGMForVoice('stt');

    const startTime = performance.now();
    const tick = () => {
      if (!this.isRecording) return;
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, (elapsed / maxMs) * 100);
      onTick?.(pct);
      if (elapsed < maxMs) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);

    this.timerId = setTimeout(() => {
      if (this.isRecording) {
        this.stop(true, onFinish);
      }
    }, maxMs);

    rec.onresult = (event) => {
      const alts = [];
      let displayStr = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) isFinal = true;
        for (let j = 0; j < res.length; j++) {
          const txt = res[j].transcript.trim();
          if (txt) alts.push(txt);
        }
        displayStr += res[0].transcript;
      }
      if (alts.length > 0) this.latestTranscripts = alts;
      onInterim?.(displayStr.trim());

      // 手機／桌機即時搶答判定：一旦 interim 即時字幕已命中目標單字，不必傻等 6 秒，立刻判定成功！
      if (!this.resolved && quickMatchFn && alts.length > 0 && quickMatchFn(alts)) {
        this.resolved = true;
        this._cleanup();
        onFinish?.(alts);
        return;
      }

      if (isFinal && !this.resolved) {
        this.resolved = true;
        this._cleanup();
        onFinish?.(this.latestTranscripts);
      }
    };

    rec.onerror = (e) => {
      if (this.resolved) return;
      this.resolved = true;
      this._cleanup();
      const map = {
        'no-speech': '沒聽到聲音喔，請靠近一點再按一次！',
        'audio-capture': '找不到麥克風，請確認裝置權限或切換「點選作答」。',
        'not-allowed': '尚未允許麥克風權限，請允許權限或改用「點選作答」。',
        'network': '語音辨識網路連線不穩，請再試一次或切換「點選作答」。',
      };
      onError?.(map[e.error] || `收音中斷（${e.error}），請再試一次！`);
    };

    rec.onend = () => {
      if (!this.resolved && this.isRecording) {
        this.resolved = true;
        this._cleanup();
        onFinish?.(this.latestTranscripts);
      }
    };

    const doStart = () => {
      if (!this.isRecording || this.resolved) return;
      try {
        rec.start();
      } catch {
        this._cleanup();
        onError?.('無法啟動麥克風，請確認權限或切換「🔊 聽音選字模式」。');
      }
    };
    // 手機瀏覽器先等 130ms 讓 TTS 釋放音訊焦點，大幅提高 Android／iOS 麥克風收音成功率！
    if (IS_MOBILE) setTimeout(doStart, 130);
    else doStart();
  }

  stop(shouldEvaluate = false, onFinish = null) {
    if (!this.isRecording) return;
    const saved = [...this.latestTranscripts];
    this.resolved = true;
    this._cleanup();
    if (shouldEvaluate && onFinish) {
      onFinish(saved);
    }
  }

  _cleanup() {
    this.isRecording = false;
    if (this.timerId) clearTimeout(this.timerId);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.timerId = null;
    this.rafId = null;
    if (this.recognition) {
      try { this.recognition.stop(); } catch {}
      this.recognition = null;
    }
    // 口說辨識結束：恢復背景音樂
    sfx.resumeBGMForVoice('stt');
  }
}

export function normalizeText(str) {
  return String(str || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

// 編輯距離（Levenshtein）計算字串相似度（0.0 ~ 1.0）
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

// 簡易發音骨架（忽略母音微小差異與重複子音，包容小學生口音與快念）
function phoneticSkeleton(s) {
  return s
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/v/g, 'f')
    .replace(/z/g, 's')
    .replace(/[aeiouy]+/g, 'a')
    .replace(/(.)\1+/g, '$1');
}

export function computeWordSimilarity(rawInput, rawTarget) {
  const a = normalizeText(rawInput);
  const b = normalizeText(rawTarget);
  if (!a || !b) return 0;
  if (a === b || a.includes(b)) return 1.0;

  // 若念太快帶入前後字詞，也拆詞逐一比對取最高分
  const tokens = String(rawInput || '')
    .toLowerCase()
    .split(/[\s,.;!?]+/)
    .map(normalizeText)
    .filter(Boolean);
  tokens.push(a);

  let best = 0;
  const bSkel = phoneticSkeleton(b);
  for (const tok of tokens) {
    if (tok === b || tok.includes(b)) return 1.0;
    const maxLen = Math.max(tok.length, b.length);
    const charSim = 1 - levenshtein(tok, b) / maxLen;

    const tokSkel = phoneticSkeleton(tok);
    const skelMax = Math.max(tokSkel.length, bSkel.length) || 1;
    const phSim = 1 - levenshtein(tokSkel, bSkel) / skelMax;

    best = Math.max(best, charSim, phSim * 0.96);
  }
  return best;
}

/**
 * 寬鬆判題：前三關放寬至 70%（0.70）即過關，後續關卡 78%（0.78）
 */
export function checkAnswerMatch(transcripts, keywords, threshold = 0.70) {
  const cleanKws = keywords.map(normalizeText).filter(Boolean);
  for (const t of transcripts) {
    for (const kw of cleanKws) {
      if (computeWordSimilarity(t, kw) >= threshold) return true;
    }
  }
  return false;
}
