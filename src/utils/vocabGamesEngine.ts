import { OXFORD_3000_VOCAB } from '../data/oxford3000';
import { TOPICS } from '../data/curriculum';
import { READING_GLOSSARY_VOCAB } from '../data/skillsStudioData';
import { CustomVocabDeck, VisualIconKey, VocabItem, VocabSrsEntry } from '../types/game';

/**
 * Flatten all built-in vocabulary items across A1-C1 topics.
 */
export function getAllCurriculumVocab(): VocabItem[] {
  const seen = new Set<string>();
  const out: VocabItem[] = [];
  for (const t of TOPICS) {
    for (const v of t.vocab) {
      if (!seen.has(v.id)) {
        seen.add(v.id);
        out.push(v);
      }
    }
  }
  return out;
}

/**
 * Flatten all vocabulary across A1-C1 curriculum, Oxford 3000, Reading Studio, and custom decks.
 */
export function getAllKnownVocab(customDecks: CustomVocabDeck[] = []): VocabItem[] {
  const seen = new Set<string>();
  const out: VocabItem[] = [];
  const pushUnique = (item: VocabItem) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  };
  TOPICS.forEach((t) => t.vocab.forEach(pushUnique));
  OXFORD_3000_VOCAB.forEach(pushUnique);
  READING_GLOSSARY_VOCAB.forEach(pushUnique);
  customDecks.forEach((d) => d.vocab.forEach(pushUnique));
  return out;
}

/**
 * Return words currently due for spaced-repetition review (nextReviewIso <= now or weak box 1).
 */
export function getDueVocabItems(
  srs: Record<string, VocabSrsEntry> = {},
  pool: VocabItem[]
): VocabItem[] {
  const nowMs = Date.now();
  const due: { item: VocabItem; urgency: number }[] = [];
  for (const item of pool) {
    const entry = srs[item.id];
    if (!entry) continue;
    const dueMs = entry.nextReviewIso ? Date.parse(entry.nextReviewIso) : 0;
    const isDue = entry.box <= 1 || (dueMs > 0 && dueMs <= nowMs);
    if (isDue) {
      const urgency = (5 - entry.box) * 100 + entry.mistakes * 20;
      due.push({ item, urgency });
    }
  }
  due.sort((a, b) => b.urgency - a.urgency);
  return due.map((d) => d.item);
}

/**
 * Return words where the learner previously made mistakes or had low confidence.
 */
export function getWeakVocabItems(
  srs: Record<string, VocabSrsEntry> = {},
  pool: VocabItem[]
): VocabItem[] {
  const weak: { item: VocabItem; score: number }[] = [];
  for (const item of pool) {
    const entry = srs[item.id];
    if (!entry) continue;
    if (entry.mistakes > 0 || (entry.box === 1 && entry.correctStreak === 0)) {
      weak.push({ item, score: entry.mistakes * 10 - entry.correctStreak });
    }
  }
  weak.sort((a, b) => b.score - a.score);
  return weak.map((w) => w.item);
}

/**
 * Prioritize words by Spaced Repetition (SRS):
 * overdue/weak words come first, shuffling within equal priority tiers
 * so large decks (e.g. Oxford 3000) surface fresh words every round.
 */
export function prioritizeWordsBySrs(
  words: VocabItem[],
  srs: Record<string, VocabSrsEntry> = {}
): VocabItem[] {
  const nowMs = Date.now();
  const withJitter = words.map((item) => {
    const entry = srs[item.id];
    let tierScore = 6;
    if (entry) {
      const dueMs = entry.nextReviewIso ? Date.parse(entry.nextReviewIso) : 0;
      const isDue = dueMs > 0 && dueMs <= nowMs;
      tierScore = entry.box * 10 - entry.mistakes * 4 - (isDue ? 12 : 0);
    }
    return { item, tierScore, rand: Math.random() };
  });
  withJitter.sort((a, b) =>
    a.tierScore !== b.tierScore ? a.tierScore - b.tierScore : a.rand - b.rand
  );
  return withJitter.map((w) => w.item);
}

// ============================================================
// 1. CUSTOM VOCABULARY FILE IMPORTER (CSV / TSV / TXT / JSON)
// ============================================================

export const SAMPLE_CSV_TEMPLATE = [
  'word,meaningVi,ipa,partOfSpeech,exampleEn,exampleVi,tipVi',
  'Stakeholder,Các bên liên quan,/ˈsteɪk.həʊl.dər/,Danh từ,We need approval from key stakeholders.,Chúng ta cần sự phê duyệt từ các bên liên quan chính.,Dùng phổ biến trong quản lý dự án và báo cáo.',
  'Deliverable,Sản phẩm bàn giao,/dɪˈlɪv.ər.ə.bəl/,Danh từ,All deliverables are due on Friday.,Tất cả hạng mục bàn giao đến hạn vào thứ Sáu.,Thường dùng ở dạng số nhiều deliverables.',
  'Touch base,Liên hệ trao đổi nhanh,/tʌtʃ beɪs/,Cụm động từ,Let us touch base next Tuesday morning.,Hãy trao đổi nhanh vào sáng thứ Ba tới nhé.,Cách nói tự nhiên và thân thiện trong công việc.',
  'Streamline,Tinh giản / tối ưu hóa quy trình,/ˈstriːm.laɪn/,Động từ,This tool helps streamline our workflow.,Công cụ này giúp tối ưu hóa quy trình làm việc.,Rất hay xuất hiện trong email cải tiến vận hành.',
  'Reimburse,Hoàn trả chi phí,/ˌriː.ɪmˈbɜːs/,Động từ,The company will reimburse your travel costs.,Công ty sẽ hoàn lại chi phí công tác cho bạn.,Dùng khi đề nghị thanh toán công tác phí.',
].join('\n');

function inferVisualKey(word: string, meaning: string): VisualIconKey {
  const txt = `${word} ${meaning}`.toLowerCase();
  if (/(meet|colleague|team|partner|greet|stakeholder|touch base|client)/.test(txt)) return 'handshake';
  if (/(coffee|tea|lunch|break|catch up)/.test(txt)) return 'coffee';
  if (/(schedule|calendar|leave|reschedule|date|agenda|meeting)/.test(txt)) return 'calendar';
  if (/(email|mail|attach|follow|reply|cc|loop|send)/.test(txt)) return 'mail';
  if (/(chart|kpi|metric|report|budget|revenue|growth|bottleneck|deliverable)/.test(txt)) return 'chart';
  if (/(speak|present|pitch|talk|mic|call)/.test(txt)) return 'mic';
  if (/(contract|deal|offer|compromise|negotiate|sign|agreement)/.test(txt)) return 'contract';
  if (/(deadline|late|time|clock|urgent|minute|hour)/.test(txt)) return 'clock';
  if (/(risk|mitigate|protect|security|policy|contingency)/.test(txt)) return 'shield';
  if (/(goal|target|priority|strategy|align|focus)/.test(txt)) return 'target';
  if (/(global|market|branch|remote|travel)/.test(txt)) return 'globe';
  return 'briefcase';
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseVocabImportText(rawText: string): {
  items: VocabItem[];
  warnings: string[];
} {
  const trimmed = rawText.trim();
  const warnings: string[] = [];
  if (!trimmed) {
    return { items: [], warnings: ['Nội dung trống. Hãy dán danh sách từ hoặc chọn tệp.'] };
  }

  // Try JSON format first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.vocab)
        ? parsed.vocab
        : [];
      const items: VocabItem[] = [];
      arr.forEach((entry: Record<string, unknown>, idx: number) => {
        const word = String(entry.word ?? entry.term ?? entry.english ?? '').trim();
        const meaningVi = String(
          entry.meaningVi ?? entry.meaning ?? entry.vietnamese ?? entry.definition ?? ''
        ).trim();
        if (!word || !meaningVi) return;
        const ipa = String(entry.ipa ?? entry.phonetic ?? '').trim() || '/.../';
        const partOfSpeech =
          String(entry.partOfSpeech ?? entry.pos ?? entry.type ?? '').trim() || 'Từ vựng';
        const exampleEn =
          String(entry.exampleEn ?? entry.example ?? '').trim() ||
          `We use "${word}" in our daily office workflow.`;
        const exampleVi =
          String(entry.exampleVi ?? '').trim() || `Nghĩa: ${meaningVi}.`;
        const tipVi =
          String(entry.tipVi ?? entry.note ?? '').trim() ||
          `Ôn tập từ "${word}" qua thẻ lật và 5 trò chơi ghi nhớ.`;

        items.push({
          id: `custom_${Date.now()}_${idx}`,
          word,
          ipa,
          partOfSpeech,
          meaningVi,
          exampleEn,
          exampleVi,
          tipVi,
          visualKey: inferVisualKey(word, meaningVi),
        });
      });

      if (items.length > 0) {
        return { items, warnings };
      }
      warnings.push('Không tìm thấy mục từ vựng hợp lệ trong JSON (cần có "word" và "meaningVi").');
      return { items: [], warnings };
    } catch {
      // Fall through to line-based parser
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: VocabItem[] = [];
  const timestamp = Date.now();

  lines.forEach((line, idx) => {
    // Detect delimiter: tab > pipe > semicolon > comma > " - " / ": "
    let cols: string[] = [];
    if (line.includes('\t')) {
      cols = line.split('\t').map((c) => c.trim());
    } else if (line.includes('|')) {
      cols = line.split('|').map((c) => c.trim());
    } else if (line.includes(';')) {
      cols = splitCsvLine(line, ';');
    } else if (line.includes(',')) {
      cols = splitCsvLine(line, ',');
    } else if (line.includes(' - ')) {
      cols = line.split(' - ').map((c) => c.trim());
    } else if (line.includes(':')) {
      const colonIdx = line.indexOf(':');
      cols = [line.slice(0, colonIdx).trim(), line.slice(colonIdx + 1).trim()];
    }

    if (cols.length < 2) {
      warnings.push(`Dòng ${idx + 1} bỏ qua vì thiếu dấu ngăn cách với nghĩa tiếng Việt.`);
      return;
    }

    const firstLower = cols[0].toLowerCase();
    const secondLower = cols[1].toLowerCase();
    if (
      idx === 0 &&
      (firstLower === 'word' || firstLower === 'từ vựng' || firstLower === 'english') &&
      (secondLower.includes('meaning') || secondLower.includes('nghĩa'))
    ) {
      // Header row
      return;
    }

    const word = cols[0].replace(/^["']|["']$/g, '').trim();
    const meaningVi = cols[1].replace(/^["']|["']$/g, '').trim();
    if (!word || !meaningVi) return;

    const ipa = cols[2]?.replace(/^["']|["']$/g, '').trim() || '/.../';
    const partOfSpeech = cols[3]?.replace(/^["']|["']$/g, '').trim() || 'Từ vựng';
    const exampleEn =
      cols[4]?.replace(/^["']|["']$/g, '').trim() ||
      `We often use "${word}" during team collaboration.`;
    const exampleVi =
      cols[5]?.replace(/^["']|["']$/g, '').trim() || `Ví dụ ngữ cảnh: ${meaningVi}.`;
    const tipVi =
      cols[6]?.replace(/^["']|["']$/g, '').trim() ||
      `Từ vựng tự nhập · hãy luyện phát âm và ghép câu với "${word}".`;

    items.push({
      id: `custom_${timestamp}_${idx}`,
      word,
      ipa,
      partOfSpeech,
      meaningVi,
      exampleEn,
      exampleVi,
      tipVi,
      visualKey: inferVisualKey(word, meaningVi),
    });
  });

  return { items, warnings };
}

// ============================================================
// 2. SPEED SORTING CLASSIFIER
// ============================================================

const PEOPLE_COMM_WORDS = new Set([
  'colleague',
  'catch up',
  'onboarding',
  'follow up',
  'loop in',
  'running late',
  'compromise',
  'counteroffer',
  'transparency',
  'leverage',
]);

export interface SortingRound {
  bucketALabel: string;
  bucketADesc: string;
  bucketBLabel: string;
  bucketBDesc: string;
  cards: { item: VocabItem; targetBucket: 'A' | 'B' }[];
}

export function buildSpeedSortingRound(
  deck: VocabItem[],
  fallbackPool: VocabItem[]
): SortingRound {
  // Shuffle source deck so 300-3000 word decks sample varied vocabulary each round
  const pool = [...deck].sort(() => Math.random() - 0.5);
  const combined: VocabItem[] = pool.slice(0, 8);
  for (const extra of [...fallbackPool].sort(() => Math.random() - 0.5)) {
    if (combined.length >= 8) break;
    if (!combined.some((w) => w.id === extra.id)) {
      combined.push(extra);
    }
  }

  const sample = combined.slice(0, 8);

  // If most cards carry Oxford office categories spanning both people/comm and ops/finance/tech,
  // sort by actual workplace domain first!
  const OFFICE_GROUP_A = new Set([
    'office_communication',
    'office_hr',
    'office_daily_life',
  ]);
  const hasOfficeCats = sample.filter((w) => Boolean(w.officeCategory)).length >= 6;
  if (hasOfficeCats) {
    const groupACount = sample.filter(
      (w) => w.officeCategory && OFFICE_GROUP_A.has(w.officeCategory)
    ).length;
    const groupBCount = sample.length - groupACount;
    if (groupACount >= 2 && groupBCount >= 2) {
      const shuffled = [...sample].sort(() => Math.random() - 0.5);
      return {
        bucketALabel: 'Giao tiếp & Nhân sự',
        bucketADesc: 'Họp, email, nhân sự & đời sống công sở',
        bucketBLabel: 'Vận hành, Tài chính & Dữ liệu',
        bucketBDesc: 'Dự án, báo cáo, công nghệ & lịch trình',
        cards: shuffled.map((item) => ({
          item,
          targetBucket:
            item.officeCategory && OFFICE_GROUP_A.has(item.officeCategory) ? 'A' : 'B',
        })),
      };
    }
  }

  const classifyDomain = (item: VocabItem): 'A' | 'B' => {
    const key = item.word.toLowerCase().trim();
    if (PEOPLE_COMM_WORDS.has(key)) return 'A';
    const pos = item.partOfSpeech.toLowerCase();
    if (pos.includes('động từ') || pos.includes('cụm từ')) return 'A';
    return 'B';
  };

  let countA = sample.filter((w) => classifyDomain(w) === 'A').length;
  let countB = sample.length - countA;

  if (countA >= 2 && countB >= 2) {
    const shuffled = [...sample].sort(() => Math.random() - 0.5);
    return {
      bucketALabel: 'Giao tiếp & Hành động',
      bucketADesc: 'Con người, trao đổi & động từ',
      bucketBLabel: 'Kế hoạch & Tài liệu',
      bucketBDesc: 'Lịch trình, danh từ & quy trình',
      cards: shuffled.map((item) => ({ item, targetBucket: classifyDomain(item) })),
    };
  }

  // Fallback for custom decks where all entries might share one POS: sort by 1-word vs multi-word, or length
  const singleWordCount = sample.filter((w) => !w.word.trim().includes(' ')).length;
  const multiWordCount = sample.length - singleWordCount;
  if (singleWordCount >= 2 && multiWordCount >= 2) {
    const shuffled = [...sample].sort(() => Math.random() - 0.5);
    return {
      bucketALabel: 'Từ đơn (1 từ)',
      bucketADesc: 'Từ vựng cốt lõi 1 chữ',
      bucketBLabel: 'Cụm từ (2+ từ)',
      bucketBDesc: 'Cụm cố định & thành ngữ',
      cards: shuffled.map((item) => ({
        item,
        targetBucket: !item.word.trim().includes(' ') ? 'A' : 'B',
      })),
    };
  }

  // Guaranteed balanced fallback: Short (<= 8 letters) vs Long (> 8 letters)
  const shuffled = [...sample].sort(() => Math.random() - 0.5);
  return {
    bucketALabel: 'Từ ngắn (≤ 8 chữ cái)',
    bucketADesc: 'Từ gọn, dùng nhanh',
    bucketBLabel: 'Từ dài (> 8 chữ cái)',
    bucketBDesc: 'Từ chuyên sâu, ghép âm',
    cards: shuffled.map((item) => ({
      item,
      targetBucket: item.word.replace(/\s+/g, '').length <= 8 ? 'A' : 'B',
    })),
  };
}

// ============================================================
// 3. MINI-CROSSWORD GENERATOR
// ============================================================

export interface CrosswordEntry {
  number: number;
  direction: 'across' | 'down';
  answer: string; // Uppercase A-Z without spaces
  displayWord: string;
  wordCount: number;
  clueVi: string;
  exampleEn: string;
  row: number;
  col: number;
  vocabId: string;
}

export interface CrosswordPuzzle {
  rows: number;
  cols: number;
  solutionGrid: (string | null)[][]; // null = empty void cell
  entries: CrosswordEntry[];
}

function normalizeAnswerLetters(word: string): string {
  return word.toUpperCase().replace(/[^A-Z]/g, '');
}

export function buildCrosswordPuzzle(
  deck: VocabItem[],
  fallbackPool: VocabItem[]
): CrosswordPuzzle {
  const shuffledDeck = [...deck].sort(() => Math.random() - 0.5);
  const candidatesRaw: VocabItem[] = shuffledDeck.slice(0, 24);
  for (const extra of [...fallbackPool].sort(() => Math.random() - 0.5)) {
    if (candidatesRaw.length >= 24) break;
    if (!candidatesRaw.some((w) => w.id === extra.id)) {
      candidatesRaw.push(extra);
    }
  }

  const candidates = candidatesRaw
    .map((item) => ({
      item,
      answer: normalizeAnswerLetters(item.word),
      wordCount: item.word.trim().split(/\s+/).length,
    }))
    .filter((c) => c.answer.length >= 3 && c.answer.length <= 10);

  // Pick up to 6 varied words with medium length so grid stays compact on mobile
  const selected = candidates.slice(0, 7);
  const SIZE = 24;
  const board: (string | null)[][] = Array.from({ length: SIZE }, () =>
    Array<string | null>(SIZE).fill(null)
  );

  interface PlacedWord {
    item: VocabItem;
    answer: string;
    wordCount: number;
    row: number;
    col: number;
    direction: 'across' | 'down';
  }

  const placed: PlacedWord[] = [];

  if (selected.length > 0) {
    // Place first word horizontally in center
    const first = selected[0];
    const startRow = 10;
    const startCol = Math.max(2, Math.floor((SIZE - first.answer.length) / 2));
    for (let i = 0; i < first.answer.length; i++) {
      board[startRow][startCol + i] = first.answer[i];
    }
    placed.push({
      item: first.item,
      answer: first.answer,
      wordCount: first.wordCount,
      row: startRow,
      col: startCol,
      direction: 'across',
    });
  }

  const canPlace = (
    word: string,
    r: number,
    c: number,
    dir: 'across' | 'down'
  ): boolean => {
    if (r < 1 || c < 1) return false;
    if (dir === 'across' && c + word.length >= SIZE - 1) return false;
    if (dir === 'down' && r + word.length >= SIZE - 1) return false;

    // Check cell strictly before and strictly after the word is empty
    if (dir === 'across') {
      if (board[r][c - 1] !== null || board[r][c + word.length] !== null) return false;
    } else {
      if (board[r - 1][c] !== null || board[r + word.length][c] !== null) return false;
    }

    let intersections = 0;
    for (let i = 0; i < word.length; i++) {
      const cr = dir === 'across' ? r : r + i;
      const cc = dir === 'across' ? c + i : c;
      const existing = board[cr][cc];

      if (existing !== null) {
        if (existing !== word[i]) return false;
        intersections++;
      } else {
        // Ensure no parallel adjacent touches that don't intersect
        if (dir === 'across') {
          if (board[cr - 1][cc] !== null || board[cr + 1][cc] !== null) return false;
        } else {
          if (board[cr][cc - 1] !== null || board[cr][cc + 1] !== null) return false;
        }
      }
    }
    return intersections >= 1;
  };

  for (let idx = 1; idx < selected.length && placed.length < 5; idx++) {
    const cand = selected[idx];
    let bestPlacement: { r: number; c: number; dir: 'across' | 'down' } | null = null;

    outer: for (const p of placed) {
      const tryDir: 'across' | 'down' = p.direction === 'across' ? 'down' : 'across';
      for (let pi = 0; pi < p.answer.length; pi++) {
        for (let ci = 0; ci < cand.answer.length; ci++) {
          if (p.answer[pi] !== cand.answer[ci]) continue;
          const r = tryDir === 'down' ? p.row - ci : p.row + pi;
          const c = tryDir === 'down' ? p.col + pi : p.col - ci;
          if (canPlace(cand.answer, r, c, tryDir)) {
            bestPlacement = { r, c, dir: tryDir };
            break outer;
          }
        }
      }
    }

    if (bestPlacement) {
      const { r, c, dir } = bestPlacement;
      for (let i = 0; i < cand.answer.length; i++) {
        const cr = dir === 'across' ? r : r + i;
        const cc = dir === 'across' ? c + i : c;
        board[cr][cc] = cand.answer[i];
      }
      placed.push({
        item: cand.item,
        answer: cand.answer,
        wordCount: cand.wordCount,
        row: r,
        col: c,
        direction: dir,
      });
    }
  }

  // Trim bounding box
  let minR = SIZE;
  let maxR = 0;
  let minC = SIZE;
  let maxC = 0;

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== null) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  const rows = Math.max(1, maxR - minR + 1);
  const cols = Math.max(1, maxC - minC + 1);
  const solutionGrid: (string | null)[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => board[minR + r][minC + c])
  );

  // Assign numbers in reading order (top-to-bottom, left-to-right)
  const normalizedPlaced = placed
    .map((p) => ({
      ...p,
      row: p.row - minR,
      col: p.col - minC,
    }))
    .sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

  const startNumMap = new Map<string, number>();
  let nextNum = 1;
  const entries: CrosswordEntry[] = normalizedPlaced.map((p) => {
    const key = `${p.row},${p.col}`;
    let num = startNumMap.get(key);
    if (!num) {
      num = nextNum++;
      startNumMap.set(key, num);
    }
    return {
      number: num,
      direction: p.direction,
      answer: p.answer,
      displayWord: p.item.word,
      wordCount: p.wordCount,
      clueVi: p.item.meaningVi,
      exampleEn: p.item.exampleEn,
      row: p.row,
      col: p.col,
      vocabId: p.item.id,
    };
  });

  return {
    rows,
    cols,
    solutionGrid,
    entries,
  };
}
