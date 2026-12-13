import { OfficeTopicId, TopicModule, VisualIconKey, VocabItem } from '../../types/game';
import {
  OFFICE_TOPICS_META,
  OFFICE_TOPIC_MAP,
  OfficeTopicMeta,
  OxfordLevel,
  OxfordTuple,
} from './categories';
import { OXFORD_PART_01 } from './part01';
import { OXFORD_PART_02 } from './part02';
import { OXFORD_PART_03 } from './part03';
import { OXFORD_PART_04 } from './part04';
import { OXFORD_PART_05 } from './part05';
import { OXFORD_PART_06 } from './part06';
import { OXFORD_PART_07 } from './part07';
import { OXFORD_PART_08 } from './part08';
import { OXFORD_PART_09 } from './part09';
import { OXFORD_PART_10 } from './part10';
import { OXFORD_PART_11 } from './part11';
import { C1_BUSINESS_TUPLES } from './c1Business';
import { C1_BUSINESS_EXTRA_TUPLES } from './c1BusinessExtra';
import { SUPPLEMENTAL_WORKPLACE_TUPLES } from './supplementalAnchors';

export * from './categories';

const POS_LABEL_MAP: Record<string, string> = {
  'n.': 'Danh từ (n.)',
  'v.': 'Động từ (v.)',
  'adj.': 'Tính từ (adj.)',
  'adv.': 'Trạng từ (adv.)',
  'prep.': 'Giới từ (prep.)',
  'conj.': 'Liên từ (conj.)',
  'pron.': 'Đại từ (pron.)',
  'det.': 'Từ hạn định (det.)',
  'number': 'Số từ (num.)',
  'modal v.': 'Động từ khuyết thiếu (modal)',
  'auxiliary v.': 'Trợ động từ (aux.)',
  'exclam.': 'Thán từ (exclam.)',
  'indefinite article': 'Mạo từ bất định (art.)',
  'definite article': 'Mạo từ xác định (art.)',
  'inf. marker': 'Tiểu từ nguyên mẫu (to)',
  'infinitive marker': 'Tiểu từ nguyên mẫu (to)',
};

export function formatPosVi(posTag: string): string {
  const parts = posTag
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return 'Từ vựng';

  // Use primary POS label for crisp single-line display while preserving multi-POS info
  const primary = parts[0];
  if (POS_LABEL_MAP[primary]) {
    if (parts.length === 1) return POS_LABEL_MAP[primary];
    return `${POS_LABEL_MAP[primary].replace(/\s*\([^)]*\)$/, '')} (${posTag})`;
  }
  return posTag;
}

export function getPrimaryPosKey(partOfSpeech: string): string {
  const low = partOfSpeech.toLowerCase();
  if (low.includes('danh từ') || low.startsWith('n.')) return 'noun';
  if (low.includes('động từ khuyết') || low.includes('trợ động từ')) return 'grammar';
  if (low.includes('động từ') || low.startsWith('v.')) return 'verb';
  if (low.includes('tính từ') || low.startsWith('adj.')) return 'adj';
  if (low.includes('trạng từ') || low.startsWith('adv.')) return 'adv';
  return 'grammar';
}

function inferVisualKey(category: OfficeTopicId, word: string): VisualIconKey {
  const w = word.toLowerCase();
  if (/(mail|email|reply|message|letter|inbox|subject|send|attach)/.test(w)) return 'mail';
  if (/(calendar|schedule|monday|tuesday|wednesday|thursday|friday|saturday|sunday|month|week|year|trip|flight|hotel|travel)/.test(w)) {
    return 'calendar';
  }
  if (/(budget|profit|revenue|chart|price|tax|invoice|sale|cost|salary|pay|finance|data)/.test(w)) {
    return 'chart';
  }
  if (/(contract|agree|deal|sign|legal|policy|rule|report|document)/.test(w)) return 'contract';
  if (/(speak|talk|call|phone|voice|present|speech|mic|ask|tell)/.test(w)) return 'mic';
  if (/(coffee|tea|lunch|drink|eat|food|water|rest|break|meal)/.test(w)) return 'coffee';
  if (/(clock|hour|minute|time|deadline|late|early|soon|delay)/.test(w)) return 'clock';
  if (/(safe|security|protect|shield|privacy|risk|law|insurance)/.test(w)) return 'shield';
  if (/(goal|target|plan|project|focus|strategy|priority|achieve)/.test(w)) return 'target';
  if (/(team|staff|colleague|client|partner|meet|hire|interview|manager)/.test(w)) return 'handshake';
  if (/(world|global|country|abroad|international|region)/.test(w)) return 'globe';
  return OFFICE_TOPIC_MAP[category]?.visualKey ?? 'briefcase';
}

const RAW_OXFORD_TUPLES: OxfordTuple[] = [
  ...OXFORD_PART_01,
  ...OXFORD_PART_02,
  ...OXFORD_PART_03,
  ...OXFORD_PART_04,
  ...OXFORD_PART_05,
  ...OXFORD_PART_06,
  ...OXFORD_PART_07,
  ...OXFORD_PART_08,
  ...OXFORD_PART_09,
  ...OXFORD_PART_10,
  ...OXFORD_PART_11,
  ...C1_BUSINESS_TUPLES,
  ...C1_BUSINESS_EXTRA_TUPLES,
  ...SUPPLEMENTAL_WORKPLACE_TUPLES,
];

function slugifyWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'word';
}

export const OXFORD_3000_VOCAB: VocabItem[] = RAW_OXFORD_TUPLES.map((tuple, idx) => {
  const [word, posTag, level, category, meaningVi, exampleEn, exampleVi] = tuple;
  const meta = OFFICE_TOPIC_MAP[category];
  return {
    id: `ox_${slugifyWord(word)}_${idx + 1}`,
    word,
    ipa: '',
    partOfSpeech: formatPosVi(posTag),
    meaningVi,
    exampleEn,
    exampleVi,
    tipVi: `Oxford 3000 (${level}) · Chủ đề: ${meta.titleVi}.`,
    visualKey: inferVisualKey(category, word),
    cefrLevel: level,
    officeCategory: category,
  };
});

export interface OxfordOfficeDeck {
  id: string;
  meta: OfficeTopicMeta;
  vocab: VocabItem[];
  levelCounts: Record<OxfordLevel, number>;
}

export const OXFORD_OFFICE_DECKS: OxfordOfficeDeck[] = OFFICE_TOPICS_META.map((meta) => {
  const vocab = OXFORD_3000_VOCAB.filter((v) => v.officeCategory === meta.id);
  const levelCounts: Record<OxfordLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const item of vocab) {
    const lvl = (item.cefrLevel ?? 'A1') as OxfordLevel;
    if (lvl in levelCounts) {
      levelCounts[lvl] += 1;
    }
  }
  return {
    id: `ox_topic_${meta.id}`,
    meta,
    vocab,
    levelCounts,
  };
});

export const OXFORD_DECK_DUCK_IMAGES: Record<OfficeTopicId, string> = {
  office_communication: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_management: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_hr: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_business: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_tech: '/src/assets/images/otter_tech_analytics_1797083421598.jpg',
  office_docs: '/src/assets/images/otter_study_library_1797083417738.jpg',
  office_time_travel: '/src/assets/images/otter_study_library_1797083417738.jpg',
  office_daily_life: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_society_law: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_grammar_core: '/src/assets/images/otter_study_library_1797083417738.jpg',
};

export const OXFORD_OFFICE_TOPIC_MODULES: TopicModule[] = OXFORD_OFFICE_DECKS.map((deck) => ({
  id: deck.id,
  levelId: 'B1',
  titleVi: `Oxford 3000 · ${deck.meta.titleVi}`,
  titleEn: deck.meta.titleEn,
  subtitleVi: `${deck.vocab.length} từ vựng Oxford 3000 ứng dụng trong ${deck.meta.usageContextVi.toLowerCase()}`,
  roleTitleVi: `Chủ đề Văn phòng #${deck.meta.order}`,
  imageUrl:
    OXFORD_DECK_DUCK_IMAGES[deck.meta.id] ??
    '/src/assets/images/otter_study_library_1797083417738.jpg',
  vocab: deck.vocab,
  exercises: {
    vocabulary: [],
    listening: [],
    speaking: [],
    reading: [],
    writing: [],
  },
}));

export const OXFORD_FULL_TOPIC_MODULE: TopicModule = {
  id: 'ox_all_3000',
  levelId: 'C1',
  titleVi: 'Kho Toàn bộ Oxford & Business C1 (Ngữ cảnh Văn phòng)',
  titleEn: 'Complete Oxford 3000 + C1 Business Edition',
  subtitleVi: `${OXFORD_3000_VOCAB.length} từ vựng cốt lõi A1–C1 chia theo 10 chủ đề công sở.`,
  roleTitleVi: 'Từ điển Oxford 3000',
  imageUrl: '/src/assets/images/otter_study_library_1797083417738.jpg',
  vocab: OXFORD_3000_VOCAB,
  exercises: {
    vocabulary: [],
    listening: [],
    speaking: [],
    reading: [],
    writing: [],
  },
};
