/**
 * Learning Record Storage & JSON Export/Import Manager
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});
  const { DEV_META } = UR;

  const STORAGE_KEY = 'monster_unit_relay_records_v1';
  const SETUP_KEY = 'monster_unit_relay_setup_v1';

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveRecord(record) {
    const list = loadRecords();
    const entry = {
      id: `ur_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      appVersion: DEV_META.version,
      creators: DEV_META.authorTag,
      ...record,
    };
    list.unshift(entry);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 100))); } catch {}
    return entry;
  }

  function clearRecords() { localStorage.removeItem(STORAGE_KEY); }
  function saveLastSetup(setup) { try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)); } catch {} }
  function loadLastSetup() { try { const r = localStorage.getItem(SETUP_KEY); return r ? JSON.parse(r) : null; } catch { return null; } }

  function exportRecordsToFile() {
    const payload = {
      app: DEV_META.title,
      version: DEV_META.version,
      developedBy: DEV_META.authorTag,
      signature: DEV_META.buildSignature,
      exportedAt: new Date().toISOString(),
      records: loadRecords(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `怪獸接力大賽_單位換算學習紀錄_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importRecordsFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const incoming = Array.isArray(parsed) ? parsed : parsed.records;
          if (!Array.isArray(incoming)) return reject(new Error('檔案格式不正確'));
          const map = new Map();
          for (const r of [...incoming, ...loadRecords()]) if (r && r.id) map.set(r.id, r);
          const merged = Array.from(map.values()).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged.slice(0, 200)));
          resolve({ imported: incoming.length, total: merged.length });
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error('讀取檔案失敗'));
      reader.readAsText(file, 'utf-8');
    });
  }

  UR.loadRecords = loadRecords;
  UR.saveRecord = saveRecord;
  UR.clearRecords = clearRecords;
  UR.saveLastSetup = saveLastSetup;
  UR.loadLastSetup = loadLastSetup;
  UR.exportRecordsToFile = exportRecordsToFile;
  UR.importRecordsFromFile = importRecordsFromFile;
})(window);
