import { PERIODIC_TESTS, TOPICS } from '../data/curriculum';
import { OXFORD_3000_VOCAB } from '../data/oxford3000/index';
import { SHADOWING_DRILLS } from '../data/shadowingScripts';
import {
  LevelId,
  PlayerProgress,
  SkillType,
  TopicModule,
} from '../types/game';

export const LEVEL_SEQUENCE: LevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const SKILL_PASS_PERCENT = 75;
export const STAGE_SHADOWING_REQUIRED = 3;
export const STAGE_VOCAB_REQUIRED = 30;
export const EXAM_MIN_SKILL_PERCENT = 50;

export const SKILL_ORDER_FULL: SkillType[] = [
  'vocabulary',
  'listening',
  'speaking',
  'reading',
  'writing',
];

export const EXAM_FOUR_SKILLS: SkillType[] = [
  'listening',
  'speaking',
  'reading',
  'writing',
];

export function getNextLevelInSequence(current: LevelId): LevelId | null {
  const idx = LEVEL_SEQUENCE.indexOf(current);
  if (idx === -1 || idx + 1 >= LEVEL_SEQUENCE.length) return null;
  return LEVEL_SEQUENCE[idx + 1];
}

export function getPrevLevelInSequence(current: LevelId): LevelId | null {
  const idx = LEVEL_SEQUENCE.indexOf(current);
  if (idx <= 0) return null;
  return LEVEL_SEQUENCE[idx - 1];
}

export function getTopicRequiredSkills(topic: TopicModule): SkillType[] {
  return SKILL_ORDER_FULL.filter((sk) => topic.exercises[sk].length > 0);
}

export interface TopicReadiness {
  topic: TopicModule;
  requiredSkills: SkillType[];
  completedSkills: SkillType[];
  nextPendingSkill: SkillType | null;
  isCompleted: boolean;
}

export interface LevelStageReadiness {
  levelId: LevelId;
  isLevelUnlocked: boolean;
  topics: TopicReadiness[];
  completedTopicsCount: number;
  totalTopicsCount: number;
  completedSkillsCount: number;
  totalSkillsCount: number;
  allTopicsCompleted: boolean;
  shadowingCompletedCount: number;
  shadowingRequiredCount: number;
  allShadowingCompleted: boolean;
  levelVocabMasteredCount: number;
  levelVocabRequiredCount: number;
  allVocabMastered: boolean;
  hasPassedTest: boolean;
  canTakePeriodicTest: boolean;
  nextRecommendedTopic: TopicModule | null;
  nextRecommendedSkill: SkillType | null;
}

export function getLevelStageReadiness(
  progress: PlayerProgress,
  levelId: LevelId
): LevelStageReadiness {
  const isLevelUnlocked = progress.unlockedLevels.includes(levelId);
  const levelTopics = TOPICS.filter((t) => t.levelId === levelId);

  const topics: TopicReadiness[] = levelTopics.map((topic) => {
    const requiredSkills = getTopicRequiredSkills(topic);
    const doneList = progress.moduleProgress[topic.id]?.completedSkills ?? [];
    const completedSkills = requiredSkills.filter((sk) => doneList.includes(sk));
    const nextPendingSkill =
      requiredSkills.find((sk) => !completedSkills.includes(sk)) ?? null;
    const isCompleted =
      requiredSkills.length > 0 && completedSkills.length === requiredSkills.length;

    return {
      topic,
      requiredSkills,
      completedSkills,
      nextPendingSkill,
      isCompleted,
    };
  });

  const completedTopicsCount = topics.filter((t) => t.isCompleted).length;
  const totalTopicsCount = topics.length;
  const completedSkillsCount = topics.reduce(
    (sum, t) => sum + t.completedSkills.length,
    0
  );
  const totalSkillsCount = topics.reduce(
    (sum, t) => sum + t.requiredSkills.length,
    0
  );
  const allTopicsCompleted =
    totalTopicsCount > 0 && completedTopicsCount === totalTopicsCount;

  const shadowedSet = new Set(progress.shadowedPhraseIds ?? []);
  const levelDrills = SHADOWING_DRILLS.filter((d) => d.levelId === levelId);
  const shadowingCompletedCount = levelDrills.filter((d) =>
    shadowedSet.has(d.id)
  ).length;
  const shadowingRequiredCount = Math.min(
    STAGE_SHADOWING_REQUIRED,
    levelDrills.length
  );
  const allShadowingCompleted = shadowingCompletedCount >= shadowingRequiredCount;

  const masteredSet = new Set(progress.masteredWordIds ?? []);
  const levelVocabIds = new Set<string>([
    ...levelTopics.flatMap((t) => t.vocab.map((v) => v.id)),
    ...OXFORD_3000_VOCAB.filter((w) => w.cefrLevel === levelId).map((w) => w.id),
  ]);
  let levelVocabMasteredCount = 0;
  levelVocabIds.forEach((id) => {
    if (masteredSet.has(id)) levelVocabMasteredCount += 1;
  });
  const levelVocabRequiredCount = STAGE_VOCAB_REQUIRED;
  const allVocabMastered = levelVocabMasteredCount >= levelVocabRequiredCount;

  const levelTest = PERIODIC_TESTS.find((t) => t.levelId === levelId);
  const hasPassedTest = progress.testHistory.some(
    (attempt) =>
      attempt.passed &&
      (attempt.levelId === levelId ||
        (levelTest ? attempt.testId === levelTest.id : false))
  );

  const firstPendingTopic = topics.find((t) => !t.isCompleted) ?? null;

  return {
    levelId,
    isLevelUnlocked,
    topics,
    completedTopicsCount,
    totalTopicsCount,
    completedSkillsCount,
    totalSkillsCount,
    allTopicsCompleted,
    shadowingCompletedCount,
    shadowingRequiredCount,
    allShadowingCompleted,
    levelVocabMasteredCount,
    levelVocabRequiredCount,
    allVocabMastered,
    hasPassedTest,
    canTakePeriodicTest:
      isLevelUnlocked &&
      allTopicsCompleted &&
      allShadowingCompleted &&
      allVocabMastered,
    nextRecommendedTopic: firstPendingTopic?.topic ?? null,
    nextRecommendedSkill: firstPendingTopic?.nextPendingSkill ?? null,
  };
}

/**
 * Ensures unlockedLevels strictly follow sequential A1 -> A2 -> B1 -> B2 -> C1 progression:
 * A1 is always unlocked. Level[i+1] is unlocked only if Level[i] is unlocked and its Periodic Test was passed.
 */
export function normalizeSequentialUnlockedLevels(
  testHistory: PlayerProgress['testHistory']
): LevelId[] {
  const unlocked: LevelId[] = ['A1'];

  for (let i = 0; i < LEVEL_SEQUENCE.length - 1; i++) {
    const currLevel = LEVEL_SEQUENCE[i];
    const nextLevel = LEVEL_SEQUENCE[i + 1];
    const levelTest = PERIODIC_TESTS.find((t) => t.levelId === currLevel);
    const passedCurrent = testHistory.some(
      (attempt) =>
        attempt.passed &&
        (attempt.levelId === currLevel ||
          (levelTest ? attempt.testId === levelTest.id : false))
    );

    if (passedCurrent) {
      unlocked.push(nextLevel);
    } else {
      break;
    }
  }

  return unlocked;
}

export function getHighestUnlockedLevel(unlockedLevels: LevelId[]): LevelId {
  for (let i = LEVEL_SEQUENCE.length - 1; i >= 0; i--) {
    if (unlockedLevels.includes(LEVEL_SEQUENCE[i])) {
      return LEVEL_SEQUENCE[i];
    }
  }
  return 'A1';
}
