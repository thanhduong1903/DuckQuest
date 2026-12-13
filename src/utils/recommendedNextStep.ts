import { PERIODIC_TESTS, SKILL_META, TOPICS } from '../data/curriculum';
import { getTotalSkillStudioCount } from '../data/skillsStudioData';
import {
  ActiveSessionConfig,
  LevelId,
  PlayerProgress,
  QuestionItem,
  SkillType,
} from '../types/game';
import {
  getHighestUnlockedLevel,
  getLevelStageReadiness,
  SKILL_PASS_PERCENT,
} from './progression';
import { getDueMistakes } from './smartReviewEngine';
import { getAllKnownVocab, getDueVocabItems } from './vocabGamesEngine';

export type NextStepActionKind =
  | 'placement_check'
  | 'smart_review'
  | 'periodic_test'
  | 'skill_practice'
  | 'grammar_studio'
  | 'shadowing'
  | 'vocab_deck'
  | 'skills_studio'
  | 'quick_sprint';

export interface RecommendedPillarSummary {
  completedCount: number;
  totalPillars: number;
  missingPillarsVi: string[];
}

export interface RecommendedNextStep {
  kind: NextStepActionKind;
  badgeVi: string;
  titleVi: string;
  subtitleVi: string;
  ctaLabelVi: string;
  levelId: LevelId;
  topicId?: string;
  skill?: SkillType;
  pillarSummary?: RecommendedPillarSummary;
}

export function getRecommendedNextStep(
  progress: PlayerProgress,
  selectedLevel?: LevelId
): RecommendedNextStep {
  const highestLevel = getHighestUnlockedLevel(progress.unlockedLevels);
  const targetLevel =
    selectedLevel && progress.unlockedLevels.includes(selectedLevel)
      ? selectedLevel
      : highestLevel;

  const readiness = getLevelStageReadiness(progress, targetLevel);
  const missingPillarsVi: string[] = [];
  if (!readiness.topicsMilestoneMet) {
    missingPillarsVi.push(
      `Chủ đề (${readiness.completedTopicsCount}/${readiness.requiredTopicsCount})`
    );
  }
  if (!readiness.allGrammarCompleted) {
    missingPillarsVi.push(
      `Ngữ pháp (${readiness.grammarCompletedCount}/${readiness.grammarRequiredCount})`
    );
  }
  if (!readiness.allShadowingCompleted) {
    missingPillarsVi.push(
      `Shadowing (${readiness.shadowingCompletedCount}/${readiness.shadowingRequiredCount})`
    );
  }
  if (!readiness.allVocabMastered) {
    missingPillarsVi.push(
      `Từ vựng SRS (${readiness.levelVocabMasteredCount}/${readiness.levelVocabRequiredCount})`
    );
  }
  const pillarSummary: RecommendedPillarSummary = {
    completedCount: 4 - missingPillarsVi.length,
    totalPillars: 4,
    missingPillarsVi,
  };

  // 1. Fresh learner without placement -> offer 3-minute placement test
  if (progress.xp === 0 && !progress.placementCompletedIso) {
    return {
      kind: 'placement_check',
      badgeVi: 'Gợi ý khởi đầu · 3 phút',
      titleVi: 'Kiểm tra xếp lớp nhanh (A1 – C1)',
      subtitleVi:
        'Làm 12 câu trắc nghiệm nhanh để mở khóa đúng trình độ tiếng Anh công sở của bạn ngay từ đầu.',
      ctaLabelVi: 'Test xếp lớp 3 phút',
      levelId: 'A1',
      pillarSummary,
    };
  }

  // 2. Due Mistake Notebook or Due Vocab SRS -> Smart 5-min Interleaved Warm-up
  const dueMistakes = getDueMistakes(progress.mistakeNotebook);
  const dueVocab = getDueVocabItems(
    progress.vocabSrs,
    getAllKnownVocab(progress.customVocabDecks)
  );
  if (dueMistakes.length >= 2 || dueVocab.length >= 3) {
    return {
      kind: 'smart_review',
      badgeVi: 'Ưu tiên ghi nhớ · 5 phút',
      titleVi: `Ôn tập Thông minh (${dueMistakes.length} lỗi · ${dueVocab.length} từ đến hạn)`,
      subtitleVi:
        'Củng cố trí nhớ chủ động trước khi sang bài mới theo lịch nhắc lại Ebbinghaus.',
      ctaLabelVi: 'Ôn thông minh 5 phút',
      levelId: targetLevel,
      pillarSummary,
    };
  }

  // 3. Ready for Periodic Exam in active level
  if (readiness.canTakePeriodicTest && !readiness.hasPassedTest) {
    return {
      kind: 'periodic_test',
      badgeVi: `Đủ 4/4 trụ cột chặng ${targetLevel}`,
      titleVi: `Thi 4 kỹ năng mở khóa chặng tiếp theo`,
      subtitleVi: `Bạn đã hoàn tất cả 4 trụ cột của chặng ${targetLevel}. Vượt bài thi tổng hợp để thăng cấp.`,
      ctaLabelVi: `Thi vượt cấp ${targetLevel}`,
      levelId: targetLevel,
      pillarSummary,
    };
  }

  // 4. Four-Pillar Adaptive Coach for the active stage
  if (!readiness.canTakePeriodicTest) {
    // Pillar 1: Core Topics milestone
    if (
      !readiness.topicsMilestoneMet &&
      readiness.nextRecommendedTopic &&
      readiness.nextRecommendedSkill
    ) {
      const sk = readiness.nextRecommendedSkill;
      return {
        kind: 'skill_practice',
        badgeVi: `Trụ cột 1/4 · Chủ đề chặng ${targetLevel}`,
        titleVi: `${readiness.nextRecommendedTopic.titleVi} — ${SKILL_META[sk].shortVi}`,
        subtitleVi: `Hoàn thành kỹ năng ${SKILL_META[sk].labelVi} (${readiness.completedTopicsCount}/${readiness.requiredTopicsCount} chủ đề đạt mốc mở bài thi ${targetLevel}).`,
        ctaLabelVi: `Học ${SKILL_META[sk].shortVi} ngay`,
        levelId: targetLevel,
        topicId: readiness.nextRecommendedTopic.id,
        skill: sk,
        pillarSummary,
      };
    }

    // Pillar 2: Grammar Studio milestone
    if (!readiness.allGrammarCompleted) {
      const remaining = Math.max(
        1,
        readiness.grammarRequiredCount - readiness.grammarCompletedCount
      );
      return {
        kind: 'grammar_studio',
        badgeVi: `Trụ cột 2/4 · Ngữ pháp chặng ${targetLevel}`,
        titleVi: `Hoàn thiện Ngữ pháp ${targetLevel} (${readiness.grammarCompletedCount}/${readiness.grammarRequiredCount})`,
        subtitleVi: `Còn ${remaining} điểm ngữ pháp công sở cần hoàn tất để đủ điều kiện thi vượt cấp ${targetLevel}.`,
        ctaLabelVi: `Học Ngữ pháp ${targetLevel}`,
        levelId: targetLevel,
        pillarSummary,
      };
    }

    // Pillar 3: Shadowing milestone
    if (!readiness.allShadowingCompleted) {
      const remaining = Math.max(
        1,
        readiness.shadowingRequiredCount - readiness.shadowingCompletedCount
      );
      return {
        kind: 'shadowing',
        badgeVi: `Trụ cột 3/4 · Phản xạ nói ${targetLevel}`,
        titleVi: `Luyện Shadowing ${targetLevel} (${readiness.shadowingCompletedCount}/${readiness.shadowingRequiredCount})`,
        subtitleVi: `Hoàn thành thêm ${remaining} bài nói nhại giọng để đạt chuẩn phát âm và mở khóa bài thi ${targetLevel}.`,
        ctaLabelVi: `Luyện nói Shadowing`,
        levelId: targetLevel,
        pillarSummary,
      };
    }

    // Pillar 4: Vocabulary SRS mastery milestone
    if (!readiness.allVocabMastered) {
      const remaining = Math.max(
        1,
        readiness.levelVocabRequiredCount - readiness.levelVocabMasteredCount
      );
      const levelTopics = TOPICS.filter((t) => t.levelId === targetLevel);
      const masteredSet = new Set(progress.masteredWordIds);
      const bestTopicForVocab =
        levelTopics.find((t) => t.vocab.some((v) => !masteredSet.has(v.id))) ??
        levelTopics[0];
      return {
        kind: 'vocab_deck',
        badgeVi: `Trụ cột 4/4 · Từ vựng SRS ${targetLevel}`,
        titleVi: `Làm chủ Từ vựng ${targetLevel} (${readiness.levelVocabMasteredCount}/${readiness.levelVocabRequiredCount} từ)`,
        subtitleVi: `Ghi nhớ thêm ${remaining} từ cốt lõi qua Thẻ lật 3D hoặc Mini-Game để chốt điều kiện thi ${targetLevel}.`,
        ctaLabelVi: `Ôn thẻ Từ vựng ${targetLevel}`,
        levelId: targetLevel,
        topicId: bestTopicForVocab?.id,
        pillarSummary,
      };
    }
  }

  // 5. Remaining optional topic skills in current level (after exam unlocked or passed)
  if (readiness.nextRecommendedTopic && readiness.nextRecommendedSkill) {
    const sk = readiness.nextRecommendedSkill;
    return {
      kind: 'skill_practice',
      badgeVi: `Chặng ${targetLevel} · Lộ trình chính`,
      titleVi: `${readiness.nextRecommendedTopic.titleVi} — ${SKILL_META[sk].shortVi}`,
      subtitleVi: `Hoàn thành kỹ năng ${SKILL_META[sk].labelVi} để làm chủ trọn vẹn chặng ${targetLevel}.`,
      ctaLabelVi: `Học ${SKILL_META[sk].shortVi} ngay`,
      levelId: targetLevel,
      topicId: readiness.nextRecommendedTopic.id,
      skill: sk,
      pillarSummary,
    };
  }

  // 6. Skills Studio Listening/Speaking/Reading/Writing practice
  const completedStudio = (progress.completedSkillStudioIds ?? []).length;
  if (completedStudio < getTotalSkillStudioCount()) {
    return {
      kind: 'skills_studio',
      badgeVi: 'Phòng Nghe · Nói · Đọc · Viết thực chiến',
      titleVi: `Luyện Hội thoại, Shadowing, Email & Báo cáo ${targetLevel}`,
      subtitleVi: `Đã hoàn thành ${completedStudio}/${getTotalSkillStudioCount()} bài Studio chuyên sâu.`,
      ctaLabelVi: 'Mở Studio 4 kỹ năng',
      levelId: targetLevel,
      pillarSummary,
    };
  }

  // 7. Quick 5-min sprint fallback
  return {
    kind: 'quick_sprint',
    badgeVi: 'Giữ chuỗi 5 phút mỗi ngày',
    titleVi: `Chặng nhanh 5 phút (${targetLevel})`,
    subtitleVi: '5 thử thách tổng hợp giúp giữ chuỗi ngày học & tích EXP nhanh.',
    ctaLabelVi: 'Chạy 5 phút ngay',
    levelId: targetLevel,
    pillarSummary,
  };
}

export function buildQuickSprintSession(
  progress: PlayerProgress,
  preferredLevel?: LevelId
): ActiveSessionConfig {
  const highestUnlocked = getHighestUnlockedLevel(progress.unlockedLevels);
  const levelId =
    preferredLevel && progress.unlockedLevels.includes(preferredLevel)
      ? preferredLevel
      : highestUnlocked;
  const levelTopics = TOPICS.filter((t) => t.levelId === levelId);

  const pool: QuestionItem[] = [];
  const skillsOrder: SkillType[] = [
    'vocabulary',
    'listening',
    'reading',
    'writing',
    'speaking',
  ];

  // Prioritize skills not yet completed in pending topics
  const pendingTopics = levelTopics.filter(
    (t) => (progress.moduleProgress[t.id]?.completedSkills?.length ?? 0) < 5
  );
  const sourceTopics = pendingTopics.length > 0 ? pendingTopics : levelTopics;

  skillsOrder.forEach((sk) => {
    for (const topic of sourceTopics) {
      const arr = topic.exercises[sk];
      if (arr && arr.length > 0) {
        const pickIdx =
          (progress.xp + topic.id.length) % Math.max(1, arr.length);
        const candidate = arr[pickIdx] ?? arr[0];
        if (!pool.some((q) => q.id === candidate.id)) {
          pool.push(candidate);
          break;
        }
      }
    }
  });

  // Ensure exact 5 varied questions
  if (pool.length < 5) {
    const fallbackAll = sourceTopics.flatMap((t) => [
      ...t.exercises.vocabulary,
      ...t.exercises.listening,
      ...t.exercises.reading,
      ...t.exercises.writing,
    ]);
    for (const q of fallbackAll) {
      if (pool.length >= 5) break;
      if (!pool.some((existing) => existing.id === q.id)) {
        pool.push(q);
      }
    }
  }

  const sprintQuestions = pool.slice(0, 5);
  const testTitle =
    PERIODIC_TESTS.find((t) => t.levelId === levelId)?.levelId ?? levelId;

  return {
    mode: 'skill_practice',
    levelId,
    titleVi: `Học nhanh 5 phút · Chặng ${testTitle}`,
    subtitleVi: '5 câu phản xạ tổng hợp giữ chuỗi',
    imageUrl: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
    questions: sprintQuestions,
    passingScore: SKILL_PASS_PERCENT,
    startingHearts:
      (progress.activeBoosts?.extraHeartSessions ?? 0) > 0 ? 5 : 3,
    isQuickSprint: true,
  };
}
