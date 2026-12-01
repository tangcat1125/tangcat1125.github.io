// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 學生匿名檔案、存檔管理與老師 Admin 分析引擎 (shared/save-manager.js) ===

const LS_SAVES_KEY = 'monster_english_battle_saves_v2';
const LS_PROFILE_KEY = 'monster_student_profile_v1';
const LS_ADMIN_PWD_KEY = 'monster_admin_password_v1';
const LS_PLAY_MODE_KEY = 'monster_play_mode_v1';

// 老師於首頁選擇的作答模式：'voice'（口語辨識） | 'listening'（聽音點選，不顯示英文單字）
// 手機載具首次進入時預設為「聽音點選模式」（收音較穩且不需外接麥克風），仍可隨時切換口語辨識！
export function getPlayMode() {
  const m = localStorage.getItem(LS_PLAY_MODE_KEY);
  if (m === 'listening' || m === 'voice') return m;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
    (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  return isMobile ? 'listening' : 'voice';
}
export function setPlayMode(mode) {
  const clean = mode === 'listening' ? 'listening' : 'voice';
  localStorage.setItem(LS_PLAY_MODE_KEY, clean);
  return clean;
}

function getLocalAdminPwd() {
  return localStorage.getItem(LS_ADMIN_PWD_KEY) || 'admin';
}

export async function changeAdminPassword(oldPassword, newPassword) {
  const cleanNew = String(newPassword || '').trim();
  if (cleanNew.length < 3) return { ok: false, error: '新密碼至少需要 3 個字元' };
  try {
    const res = await fetch('/api/admin/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPassword, newPassword: cleanNew }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      localStorage.setItem(LS_ADMIN_PWD_KEY, cleanNew);
      return { ok: true };
    }
    return { ok: false, error: json.error || '修改失敗' };
  } catch {
    if (oldPassword !== getLocalAdminPwd()) return { ok: false, error: '原密碼錯誤' };
    localStorage.setItem(LS_ADMIN_PWD_KEY, cleanNew);
    return { ok: true };
  }
}

// === 1. 學生身分設定（年級、班級、座號、匿名英文名） ===
export function getStudentProfile() {
  try {
    const raw = localStorage.getItem(LS_PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        grade: [3, 4, 5, 6].includes(Number(p.grade)) ? Number(p.grade) : 3,
        className: String(p.className || '301').trim() || '301',
        seat: Number(p.seat) || 1,
        alias: String(p.alias || 'Sunny').trim() || 'Sunny',
      };
    }
  } catch {}
  return { grade: 3, className: '301', seat: 1, alias: 'Sunny' };
}

export function setStudentProfile(profile) {
  const clean = {
    grade: [3, 4, 5, 6].includes(Number(profile.grade)) ? Number(profile.grade) : 3,
    className: String(profile.className || '301').trim() || '301',
    seat: Math.max(1, Math.min(50, Number(profile.seat) || 1)),
    alias: String(profile.alias || 'Sunny').trim() || 'Sunny',
  };
  localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(clean));
  return clean;
}

// === 2. 個別學生能力分析與「給老師的教學思考與回饋建議」（僅老師 Admin 後台可見） ===
export function buildAbilityAnalysis(vocabLog, characterStats, studentProfile = getStudentProfile()) {
  const correctList = vocabLog.correct || [];
  const wrongList = vocabLog.wrong || [];
  const totalAttempts = correctList.length + wrongList.length;
  const accuracy = totalAttempts > 0 ? Math.round((correctList.length / totalAttempts) * 100) : 0;

  const wrongFreq = {};
  wrongList.forEach((item) => {
    const w = item.word || item;
    wrongFreq[w] = (wrongFreq[w] || 0) + 1;
  });
  const weakWords = Object.entries(wrongFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, wrongCount: count }));

  let grade = 'B（穩健進步中）';
  let teacherInsight = '學生整體發音穩定，建議老師在課堂暖身時抽唸其弱點單字，鞏固長期記憶。';

  if (accuracy >= 90 && totalAttempts >= 5) {
    grade = 'S（高度精熟）';
    teacherInsight = '口說辨識與字彙精熟度極高！建議老師可引導該生跨年級挑戰高一年級詞庫，或擔任小組發音小老師。';
  } else if (accuracy >= 75) {
    grade = 'A（表現優良）';
    teacherInsight = '大部分單字能自然唸對；可針對答錯 2 次以上的字彙檢視是否為長母音或尾音（如 -s / -d）發音偏弱。';
  } else if (accuracy < 60 && totalAttempts > 0) {
    grade = 'C（需發音鷹架支持）';
    teacherInsight = '答錯率偏高，建議老師檢視是否為害羞不敢大聲唸、唸太快或自然發音拼讀不熟，建議先讓學生在村長家反覆聽讀再挑戰。';
  }

  if (weakWords.length > 0) {
    const topStr = weakWords.slice(0, 3).map((x) => x.word).join(', ');
    teacherInsight += `（高頻卡關字：${topStr}）`;
  }

  return {
    analyzedAt: new Date().toISOString(),
    gradeLevel: studentProfile.grade,
    className: studentProfile.className,
    seat: studentProfile.seat,
    alias: studentProfile.alias,
    totalAttempts,
    correctCount: correctList.length,
    wrongCount: wrongList.length,
    accuracyPercent: accuracy,
    grade,
    evolutionForm: characterStats.formName || '藍色史萊姆',
    chapterReached: (characterStats.chapterIndex ?? characterStats.stageIndex ?? 0) + 1,
    weakWords,
    teacherInsight,
    recommendation: teacherInsight,
  };
}

function makeTimestampId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

export async function saveGameProgress({ vocabLog, characterStats, studentProfile = getStudentProfile() }) {
  const savedAt = new Date().toISOString();
  const statsPayload = { ...characterStats, savedAt };
  const abilityAnalysis = buildAbilityAnalysis(vocabLog, statsPayload, studentProfile);

  const bundle = {
    student_profile: studentProfile,
    vocab_log: vocabLog,
    character_stats: statsPayload,
    ability_analysis: abilityAnalysis,
  };

  let saveId = `G${studentProfile.grade}_${studentProfile.className}_${String(studentProfile.seat).padStart(2, '0')}_${studentProfile.alias}/${makeTimestampId()}`;
  let savedToDisk = false;
  let folderPath = `localStorage://${saveId}`;

  try {
    const res = await fetch('/api/saves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.ok) {
        saveId = json.id;
        folderPath = json.folder;
        savedToDisk = true;
      }
    }
  } catch {}

  const localList = getLocalSaves();
  localList.unshift({ id: saveId, folder: folderPath, savedAt, savedToDisk, ...bundle });
  localStorage.setItem(LS_SAVES_KEY, JSON.stringify(localList.slice(0, 60)));

  return { ok: true, id: saveId, folder: folderPath, savedToDisk };
}

function getLocalSaves() {
  try { return JSON.parse(localStorage.getItem(LS_SAVES_KEY) || '[]'); } catch { return []; }
}

/**
 * 學生公開存檔清單（刻意不回傳 ability_analysis 排名與評分，僅供學生續關使用）
 */
export async function listPublicSaves() {
  const merged = new Map();
  try {
    const res = await fetch('/api/saves');
    if (res.ok) {
      const json = await res.json();
      if (json.ok && Array.isArray(json.saves)) {
        json.saves.forEach((s) => merged.set(s.id, { ...s, source: 'save data 資料夾' }));
      }
    }
  } catch {}

  getLocalSaves().forEach((s) => {
    if (!merged.has(s.id)) {
      merged.set(s.id, {
        id: s.id,
        folder: s.folder,
        savedAt: s.savedAt,
        student_profile: s.student_profile,
        character_stats: s.character_stats,
        vocab_log: s.vocab_log,
        source: '瀏覽器本機快取',
      });
    }
  });

  return Array.from(merged.values()).sort((a, b) => String(b.savedAt || b.id).localeCompare(String(a.savedAt || a.id)));
}

/**
 * 老師 Admin 專用：驗證密碼並取得全班排名、相對學習效應與個別教學分析
 */
export async function fetchAdminAnalytics(password, { grade = '', className = '' } = {}) {
  try {
    const res = await fetch('/api/admin/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, grade, className }),
    });
    const json = await res.json();
    if (res.ok && json.ok) return { ok: true, analytics: json.analytics };
    if (res.status === 403) return { ok: false, error: json.error || 'Admin 密碼錯誤！' };
  } catch {
    // 純靜態環境（GitHub Pages）本機驗證與分析備援
    if (password !== getLocalAdminPwd()) {
      return { ok: false, error: 'Admin 密碼錯誤！' };
    }
    const local = getLocalSaves();
    const studentsMap = new Map();
    const wrongFreq = {};
    local.forEach((r) => {
      const p = r.student_profile || { grade: 3, className: '未分班', seat: 0, alias: 'Anon' };
      if (grade && String(p.grade) !== String(grade)) return;
      if (className && String(p.className) !== String(className)) return;
      const key = `G${p.grade}_${p.className}_${p.seat}_${p.alias}`;
      if (!studentsMap.has(key)) studentsMap.set(key, []);
      studentsMap.get(key).push(r);
    });
    const students = [];
    for (const [key, list] of studentsMap.entries()) {
      const sorted = [...list].sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt)));
      const first = sorted[0], latest = sorted[sorted.length - 1];
      const p = latest.student_profile || {};
      const aa = latest.ability_analysis || buildAbilityAnalysis(latest.vocab_log || {}, latest.character_stats || {}, p);
      const aa0 = first.ability_analysis || aa;
      (latest.vocab_log?.wrong || []).forEach((w) => {
        const k = w.word || w;
        wrongFreq[k] = (wrongFreq[k] || 0) + 1;
      });
      students.push({
        studentKey: key,
        grade: p.grade || 3,
        className: p.className || '未分班',
        seat: p.seat || 0,
        alias: p.alias || 'Anon',
        saveCount: sorted.length,
        formName: latest.character_stats?.formName || '藍色史萊姆',
        chapterReached: (latest.character_stats?.chapterIndex ?? 0) + 1,
        correctCount: (latest.vocab_log?.correct || []).length,
        wrongCount: (latest.vocab_log?.wrong || []).length,
        accuracyPercent: aa.accuracyPercent || 0,
        progressDelta: sorted.length > 1 ? (aa.accuracyPercent - aa0.accuracyPercent) : 0,
        gradeLabel: aa.grade,
        weakWords: aa.weakWords || [],
        teacherInsight: aa.teacherInsight || aa.recommendation,
      });
    }
    const avg = students.length ? Math.round((students.reduce((s, x) => s + x.accuracyPercent, 0) / students.length) * 10) / 10 : 0;
    students.forEach((s) => { s.relativeToClassAvg = Math.round((s.accuracyPercent - avg) * 10) / 10; });
    students.sort((a, b) => b.accuracyPercent - a.accuracyPercent || b.correctCount - a.correctCount);
    students.forEach((s, i) => { s.rank = i + 1; });
    const topWrongWords = Object.entries(wrongFreq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count }));
    return { ok: true, analytics: { totalStudents: students.length, classAvgAccuracy: avg, topWrongWords, students } };
  }
  return { ok: false, error: '無法讀取分析資料' };
}

export async function importClassRoster(password, students) {
  try {
    const res = await fetch('/api/admin/import-roster', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, students }),
    });
    const json = await res.json();
    if (res.ok && json.ok) return { ok: true, count: json.count, folders: json.folders };
    return { ok: false, error: json.error || '匯入失敗' };
  } catch {
    if (password !== getLocalAdminPwd()) return { ok: false, error: 'Admin 密碼錯誤！' };
    const localList = getLocalSaves();
    const now = new Date().toISOString();
    students.forEach((st) => {
      const p = {
        grade: Number(st.grade) || 3,
        className: String(st.className || '301').trim(),
        seat: Number(st.seat) || 1,
        alias: String(st.alias || 'Hero').trim(),
      };
      const id = `G${p.grade}_${p.className}_${String(p.seat).padStart(2, '0')}_${p.alias}/0000_init`;
      if (!localList.some((x) => x.id === id)) {
        localList.push({
          id,
          folder: `localStorage://${id}`,
          savedAt: now,
          student_profile: p,
          vocab_log: { correct: [], wrong: [] },
          character_stats: { evoIndex: 0, formName: '藍色史萊姆', hp: 3, maxHp: 3, atk: 1, exp: 0, potions: 0, chapterIndex: 0, savedAt: now },
          ability_analysis: buildAbilityAnalysis({ correct: [], wrong: [] }, { formName: '藍色史萊姆', chapterIndex: 0 }, p),
        });
      }
    });
    localStorage.setItem(LS_SAVES_KEY, JSON.stringify(localList.slice(0, 120)));
    return { ok: true, count: students.length, folders: [] };
  }
}

export async function addAdminVocabWord(password, wordObj) {
  try {
    const res = await fetch('/api/admin/vocab/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, ...wordObj }),
    });
    const json = await res.json();
    if (res.ok && json.ok) return { ok: true, total: json.total, item: json.item };
    return { ok: false, error: json.error || '新增詞彙失敗' };
  } catch {
    if (password !== getLocalAdminPwd()) return { ok: false, error: 'Admin 密碼錯誤！' };
    const key = `monster_custom_vocab_g${wordObj.grade || 3}`;
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const item = {
      id: `custom_${Date.now()}`,
      grade: Number(wordObj.grade) || 3,
      word: String(wordObj.word).trim(),
      meaning: String(wordObj.meaning).trim(),
      phonetic: String(wordObj.phonetic || '').trim(),
      difficulty: Number(wordObj.difficulty) || 1,
      topic: String(wordObj.topic || '老師自訂').trim(),
      acceptKeywords: [String(wordObj.word).trim().toLowerCase()],
      backupOptions: [String(wordObj.word).trim(), 'apple', 'water', 'happy'],
      hint: `【${wordObj.topic || '老師自訂'}】${String(wordObj.word).trim()[0]?.toUpperCase() || ''} 開頭`,
      isCustom: true,
    };
    const next = [item, ...list.filter((x) => x.word.toLowerCase() !== item.word.toLowerCase())];
    localStorage.setItem(key, JSON.stringify(next));
    return { ok: true, total: next.length, item };
  }
}

export async function deleteAdminVocabWord(password, grade, word) {
  try {
    const res = await fetch('/api/admin/vocab/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, grade, word }),
    });
    const json = await res.json();
    return res.ok && json.ok ? { ok: true, total: json.total } : { ok: false, error: json.error || '刪除失敗' };
  } catch {
    const key = `monster_custom_vocab_g${grade}`;
    const list = JSON.parse(localStorage.getItem(key) || '[]').filter((x) => x.word.toLowerCase() !== word.toLowerCase());
    localStorage.setItem(key, JSON.stringify(list));
    return { ok: true, total: list.length };
  }
}

export function setPendingLoadSave(saveObj) {
  sessionStorage.setItem('monster_pending_load_save', JSON.stringify(saveObj));
}

export function consumePendingLoadSave() {
  const raw = sessionStorage.getItem('monster_pending_load_save');
  if (!raw) return null;
  sessionStorage.removeItem('monster_pending_load_save');
  try { return JSON.parse(raw); } catch { return null; }
}
