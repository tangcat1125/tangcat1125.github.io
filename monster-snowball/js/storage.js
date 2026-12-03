/**
 * Learning Record Storage & JSON Export/Import Manager
 * Tracks class, grade, team names, up to 5 members per team, accuracy, streaks & wrong questions.
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});
  const { DEV_META } = SG;

const STORAGE_KEY = 'monster_snowball_math_records_v1';
const SETUP_KEY = 'monster_snowball_math_last_setup_v1';

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecord(record) {
  const list = loadRecords();
  const entry = {
    id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    appVersion: DEV_META.version,
    creators: DEV_META.authorTag,
    ...record,
  };
  list.unshift(entry);
  // Keep latest 100 records in localStorage
  const trimmed = list.slice(0, 100);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (err) {
    console.warn('無法儲存至 localStorage:', err);
  }
  return entry;
}

function clearRecords() {
  localStorage.removeItem(STORAGE_KEY);
}

function saveLastSetup(setup) {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {
    // ignore
  }
}

function loadLastSetup() {
  try {
    const raw = localStorage.getItem(SETUP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function exportRecordsToFile() {
  const records = loadRecords();
  const payload = {
    app: DEV_META.title,
    version: DEV_META.version,
    developedBy: DEV_META.authorTag,
    signature: DEV_META.buildSignature,
    exportedAt: new Date().toISOString(),
    records,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `怪獸雪球大賽_學習紀錄_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importRecordsFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = Array.isArray(parsed) ? parsed : parsed.records;
        if (!Array.isArray(incoming)) {
          reject(new Error('檔案格式不正確，找不到學習紀錄陣列。'));
          return;
        }
        const existing = loadRecords();
        const map = new Map();
        for (const r of [...incoming, ...existing]) {
          if (r && r.id) map.set(r.id, r);
        }
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged.slice(0, 200)));
        resolve({ imported: incoming.length, total: merged.length });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('讀取檔案失敗'));
    reader.readAsText(file, 'utf-8');
  });
}

  SG.loadRecords = loadRecords;
  SG.saveRecord = saveRecord;
  SG.clearRecords = clearRecords;
  SG.saveLastSetup = saveLastSetup;
  SG.loadLastSetup = loadLastSetup;
  SG.exportRecordsToFile = exportRecordsToFile;
  SG.importRecordsFromFile = importRecordsFromFile;
})(window);
