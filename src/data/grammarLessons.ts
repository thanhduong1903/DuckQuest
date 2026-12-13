import { GrammarLesson, LevelId } from '../types/game';
import { GRAMMAR_LESSONS_A1_B1 } from './grammarLessonsA1B1';
import { GRAMMAR_LESSONS_B2_C1 } from './grammarLessonsB2C1';

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  ...GRAMMAR_LESSONS_A1_B1,
  ...GRAMMAR_LESSONS_B2_C1,
];

export const GRAMMAR_LEVEL_SUMMARY: Record<
  LevelId,
  { badgeVi: string; focusVi: string }
> = {
  A1: {
    badgeVi: 'Nền tảng Giao tiếp',
    focusVi: 'Thì cơ bản, giới từ lịch họp, nhờ vả lịch sự & lượng từ',
  },
  A2: {
    badgeVi: 'Email & Kế hoạch',
    focusVi: 'Quá khứ, tương lai cam kết, so sánh báo giá, quy định & điều kiện 1',
  },
  B1: {
    badgeVi: 'Họp & Báo cáo',
    focusVi: 'Hiện tại hoàn thành, bị động, mệnh đề quan hệ, tường thuật & V-ing/to V',
  },
  B2: {
    badgeVi: 'Quản lý & Đàm phán',
    focusVi: 'Điều kiện 2–3, suy luận quá khứ, liên từ báo cáo, câu chẻ & tương lai hoàn thành',
  },
  C1: {
    badgeVi: 'Chiến lược & Hội đồng',
    focusVi: 'Đảo ngữ điều hành, điều kiện không If, thức giả định, phân từ & ngoại giao C1',
  },
};

export function getGrammarLessonsByLevel(levelId: LevelId): GrammarLesson[] {
  return GRAMMAR_LESSONS.filter((g) => g.levelId === levelId).sort(
    (a, b) => a.orderInLevel - b.orderInLevel
  );
}

export type GrammarCategory =
  | 'all'
  | 'tenses'
  | 'conditionals'
  | 'communication'
  | 'clauses';

export const GRAMMAR_CATEGORY_TABS: {
  id: GrammarCategory;
  labelVi: string;
}[] = [
  { id: 'all', labelVi: 'Tất cả' },
  { id: 'tenses', labelVi: 'Các thì & Mốc giờ' },
  { id: 'conditionals', labelVi: 'Điều kiện & Giả định' },
  { id: 'communication', labelVi: 'Giao tiếp & Modals' },
  { id: 'clauses', labelVi: 'Mệnh đề & Câu C1' },
];

const LESSON_CATEGORY_MAP: Record<string, Exclude<GrammarCategory, 'all'>> = {
  gr_a1_present_simple: 'tenses',
  gr_a1_present_continuous: 'tenses',
  gr_a1_prepositions_time_place: 'tenses',
  gr_a1_can_could_requests: 'communication',
  gr_a1_countable_quantifiers: 'communication',
  gr_a2_past_simple: 'tenses',
  gr_a2_future_will_going_to: 'tenses',
  gr_a2_comparatives_superlatives: 'communication',
  gr_a2_modals_obligation: 'communication',
  gr_a2_first_conditional: 'conditionals',
  gr_b1_present_perfect: 'tenses',
  gr_b1_passive_voice: 'clauses',
  gr_b1_relative_clauses: 'clauses',
  gr_b1_reported_speech: 'communication',
  gr_b1_gerund_infinitive: 'clauses',
  gr_b2_second_third_conditionals: 'conditionals',
  gr_b2_modal_deduction_past: 'communication',
  gr_b2_discourse_markers: 'clauses',
  gr_b2_passive_reporting: 'clauses',
  gr_b2_future_perfect: 'tenses',
  gr_c1_inversion: 'clauses',
  gr_c1_mixed_inverted_conditionals: 'conditionals',
  gr_c1_subjunctive_executive: 'conditionals',
  gr_c1_participle_clauses: 'clauses',
  gr_c1_hedging_diplomacy: 'communication',
};

export function getGrammarCategory(
  lessonId: string
): Exclude<GrammarCategory, 'all'> {
  return LESSON_CATEGORY_MAP[lessonId] ?? 'clauses';
}

