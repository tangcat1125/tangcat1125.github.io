// ============================================================================
// 《怪物的英文大作戰》｜由 Antigravity Neon 與 貓老師 共同開發
// Co-developed by Antigravity Neon & Cat Teacher (貓老師)
// ============================================================================
// === 康軒／南一／翰林三～六年級分級詞庫與高隨機抽題器 (shared/vocab-loader.js) ===

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const LS_ASKED_KEY = 'monster_asked_words_history_v2';

export function getGlobalAskedWords() {
  try {
    const arr = JSON.parse(localStorage.getItem(LS_ASKED_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function markWordAsked(word) {
  if (!word) return;
  const k = String(word).toLowerCase();
  const arr = getGlobalAskedWords().filter((x) => x !== k);
  arr.push(k);
  // 記住最近 180 個已出過的單字（跨頁、跨村莊、跨重整皆生效，徹底消滅單字重複！）
  if (arr.length > 180) arr.splice(0, arr.length - 180);
  try { localStorage.setItem(LS_ASKED_KEY, JSON.stringify(arr)); } catch {}
}

export async function loadGradeVocab(grade = 3) {
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  let base = [];
  try {
    // 加上版本參數 ?v=330，確保 GitHub Pages 與瀏覽器立刻載入最新 330 字遞增詞庫，不讀到舊 60 字快取！
    const res = await fetch(`../data/vocab/grade${g}.json?v=20261201f`, { cache: 'no-cache' });
    if (res.ok) base = await res.json();
  } catch {}
  if (!base.length) {
    try {
      const res = await fetch('../data/words.json');
      if (res.ok) base = await res.json();
    } catch {}
  }
  // 合併純靜態環境下老師透過 localStorage 自訂的新詞彙
  try {
    const custom = JSON.parse(localStorage.getItem(`monster_custom_vocab_g${g}`) || '[]');
    if (Array.isArray(custom) && custom.length) {
      const seen = new Set(custom.map((w) => w.word.toLowerCase()));
      return [...custom, ...base.filter((w) => !seen.has(w.word.toLowerCase()))];
    }
  } catch {}
  return base;
}

/**
 * 取得指定關卡（0-based, 共 6 關）的專屬獨立核心單字組（絕不與他關重疊）
 * - 第 1 關 (0)：難度 1 前半
 * - 第 2 關 (1)：難度 1 後半
 * - 第 3 關 (2)：難度 2 前半
 * - 第 4 關 (3)：難度 2 後半
 * - 第 5 關 (4)：難度 3 前半
 * - 第 6 關 (5)：難度 3 後半
 */
export function getChapterCoreWords(allWords, chapterIndex = 0) {
  const chap = Math.max(0, Math.min(5, Number(chapterIndex) || 0));

  // 優先使用新版 330 字遞增詞庫的精準 chapter 欄位（30 → 50 → 55 → 60 → 65 → 70 字）
  const explicit = allWords.filter((w) => w.chapter !== undefined && Number(w.chapter) === chap);
  if (explicit.length > 0) return explicit;

  // 相容舊版或老師自訂未指定 chapter 的單字
  const diff = chap <= 1 ? 1 : chap <= 3 ? 2 : 3;
  const isSecondHalf = chap % 2 === 1;
  const tierWords = allWords.filter((w) => (w.difficulty || 1) === diff);
  const mid = Math.ceil(tierWords.length / 2);
  const primary = isSecondHalf ? tierWords.slice(mid) : tierWords.slice(0, mid);
  return primary.length ? primary : tierWords;
}

/**
 * 依關卡編號（0-based, 共 6 關）取得本關專屬低重複單字池：
 * 1. 嚴格排除「前一關與更早關卡（0 .. chap - 1）」已過關的所有字詞卡！
 * 2. 先洗牌排入本關專屬核心單字，接著補入後續未學關卡單字形成大容量不重複牌堆，
 *    並將 recentWords（近期已出過的單字）排到最後或排除，大幅降低字詞重複率！
 */
export function getChapterWordPool(allWords, chapterIndex = 0, wrongWordNames = [], recentWords = []) {
  const chap = Math.max(0, Math.min(5, Number(chapterIndex) || 0));

  // 收集所有「前面關卡（0 .. chap - 1）」的單字，嚴格排除！
  const prevWordsSet = new Set();
  for (let c = 0; c < chap; c++) {
    getChapterCoreWords(allWords, c).forEach((w) => prevWordsSet.add(w.word.toLowerCase()));
  }

  // 合併「本次遊玩＋跨頁歷史（最近 180 題）」已出過單字，完全沒出現過的新單字永遠排在最前面！
  const globalAsked = getGlobalAskedWords();
  const recentSet = new Set([...globalAsked, ...recentWords].map((s) => String(s).toLowerCase()));
  const primary = getChapterCoreWords(allWords, chap).filter(
    (w) => !prevWordsSet.has(w.word.toLowerCase())
  );
  const primarySet = new Set(primary.map((w) => w.word.toLowerCase()));

  // 大容量不重複擴充池：本關核心詞（30~70 字）全部考完後，無縫銜接後續未學關卡新詞！
  const extendedNew = allWords.filter((w) => {
    const k = w.word.toLowerCase();
    return !prevWordsSet.has(k) && !primarySet.has(k);
  });

  const freshPrimary = shuffleArray(primary.filter((w) => !recentSet.has(w.word.toLowerCase())));
  const freshExtended = shuffleArray(extendedNew.filter((w) => !recentSet.has(w.word.toLowerCase())));

  // 若全部 180+ 題都已考過，依「最久沒出現」的順序冷卻重排，絕不連續撞題！
  const rankMap = new Map();
  globalAsked.forEach((w, idx) => rankMap.set(w, idx));
  const cooledDown = [
    ...primary.filter((w) => recentSet.has(w.word.toLowerCase())),
    ...extendedNew.filter((w) => recentSet.has(w.word.toLowerCase())),
  ].sort((a, b) => (rankMap.get(a.word.toLowerCase()) ?? -1) - (rankMap.get(b.word.toLowerCase()) ?? -1));

  const combined = [...freshPrimary, ...freshExtended, ...cooledDown];
  const seen = new Set();
  const unique = [];
  for (const item of combined) {
    const key = item.word.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique.length ? unique : shuffleArray(allWords);
}

/**
 * 動態產生不重複的 4 選 1 選項（避免每次干擾選項都一樣）
 */
export function buildFreshChoices(targetWordObj, allWords = [], count = 4) {
  const target = targetWordObj.word;
  const targetLower = target.toLowerCase();
  const others = shuffleArray(
    allWords.map((w) => w.word).filter((w) => w && w.toLowerCase() !== targetLower)
  );
  const picked = [target, ...others.slice(0, count - 1)];
  return shuffleArray(picked);
}

// === 地龍進化後進階干擾：生成相近拼字選項（讓玩家必須仔細辨識拼字與發音） ===
function _levenshtein(a, b) {
  const m = a.length, n = b.length;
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

function _makeLookAlike(word) {
  const lower = word.toLowerCase();
  const candidates = [];
  const swaps = [
    ['ea', 'ee'], ['ee', 'ea'], ['ie', 'ei'], ['ei', 'ie'],
    ['ai', 'ay'], ['oa', 'ou'], ['oo', 'ou'], ['ch', 'sh'], ['sh', 'ch'],
    ['th', 'ph'], ['ck', 'ke'], ['er', 'or'], ['or', 'ar'], ['ar', 'er'],
    ['a', 'e'], ['e', 'i'], ['i', 'e'], ['o', 'u'], ['u', 'o'],
    ['b', 'd'], ['p', 'b'], ['m', 'n'], ['n', 'm'], ['l', 'r'], ['r', 'l'],
    ['c', 'k'], ['s', 'z'], ['t', 'd'],
  ];
  for (const [from, to] of swaps) {
    const idx = lower.indexOf(from);
    if (idx >= 0) {
      const mutated = lower.slice(0, idx) + to + lower.slice(idx + from.length);
      if (mutated !== lower && mutated.length >= 2) candidates.push(mutated);
    }
  }
  if (lower.length >= 4) {
    // 交換相鄰兩字母
    const mid = Math.floor(lower.length / 2);
    if (lower[mid] !== lower[mid - 1]) {
      candidates.push(lower.slice(0, mid - 1) + lower[mid] + lower[mid - 1] + lower.slice(mid + 1));
    }
    // 結尾微調
    if (lower.endsWith('s')) candidates.push(lower.slice(0, -1));
    else candidates.push(`${lower}e`);
  }
  return shuffleArray([...new Set(candidates)]);
}

/**
 * 產生「相近字干擾選項」：優先挑選詞庫內拼字最相近的真實單字＋擬真相近拼字，
 * 用於主角進化成地龍（evoIndex >= 3）後增加選字辨識難度！
 */
export function buildConfusableChoices(targetWordObj, allWords = [], count = 4) {
  const target = targetWordObj.word;
  const targetLower = target.toLowerCase();
  const picked = [target];
  const used = new Set([targetLower]);

  // 1. 先從詞庫挑選「同首字母或編輯距離最接近」的真實單字（最多 2 個）
  const realNearby = allWords
    .map((w) => w.word)
    .filter((w) => w && w.toLowerCase() !== targetLower)
    .map((w) => {
      const wl = w.toLowerCase();
      const sameFirst = wl[0] === targetLower[0] ? -1.5 : 0;
      const lenDiff = Math.abs(wl.length - targetLower.length) * 0.4;
      return { w, score: _levenshtein(targetLower, wl) + sameFirst + lenDiff };
    })
    .sort((a, b) => a.score - b.score);

  for (const item of realNearby) {
    if (picked.length >= 2) break; // 先取 1 個真實相近詞
    if (!used.has(item.w.toLowerCase())) {
      used.add(item.w.toLowerCase());
      picked.push(item.w);
    }
  }

  // 2. 補入高擬真相近拼字干擾項（例如 spring -> sping / spreng）
  const lookAlikes = _makeLookAlike(target);
  for (const fake of lookAlikes) {
    if (picked.length >= count) break;
    if (!used.has(fake.toLowerCase())) {
      used.add(fake.toLowerCase());
      // 若原字首字大寫（如 Taiwan），保留首字大寫風格
      const styled = target[0] === target[0].toUpperCase() && target[0] !== target[0].toLowerCase()
        ? fake[0].toUpperCase() + fake.slice(1)
        : fake;
      picked.push(styled);
    }
  }

  // 3. 若仍不足 4 個，用 backupOptions 補齊
  for (const opt of (targetWordObj.backupOptions || [])) {
    if (picked.length >= count) break;
    if (!used.has(opt.toLowerCase())) {
      used.add(opt.toLowerCase());
      picked.push(opt);
    }
  }

  return shuffleArray(picked);
}

/**
 * 村長家 70% 出村考核抽題器：混合「曾答錯字 + 上一關複習 + 下一關預習」共 count 題
 */
export function buildElderQuizDeck(allWords, prevChapIdx, nextChapIdx, wrongLog = [], count = 5) {
  const wrongNames = wrongLog.map((x) => x.word || x);
  const prevPool = getChapterWordPool(allWords, prevChapIdx, wrongNames);
  const nextPool = getChapterWordPool(allWords, nextChapIdx, []);

  const wrongSet = new Set(wrongNames.map((s) => String(s).toLowerCase()));
  const weakItems = shuffleArray(allWords.filter((w) => wrongSet.has(w.word.toLowerCase()))).slice(0, 2);

  const combined = [
    ...weakItems,
    ...shuffleArray(prevPool).slice(0, 3),
    ...shuffleArray(nextPool).slice(0, 3),
  ];

  const seen = new Set();
  const deck = [];
  for (const w of combined) {
    if (!seen.has(w.word)) {
      seen.add(w.word);
      deck.push(w);
    }
    if (deck.length >= count) break;
  }
  return shuffleArray(deck);
}
