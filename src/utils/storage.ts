import {
  ActiveBoosts,
  CustomVocabDeck,
  DailyAntiFarmState,
  EquippedCosmetics,
  LevelId,
  MistakeRecord,
  PlayerProgress,
  QuestionItem,
  SessionResult,
  SkillType,
  StudyNote,
  StudyNoteCategory,
  VocabMiniGameId,
  VocabSrsEntry,
} from '../types/game';
import { TOPICS } from '../data/curriculum';
import {
  DUCK_SHOP_ITEM_MAP,
  evaluateShopItemUnlock,
  XP_PER_DUCK_COIN,
} from '../data/duckShopCatalog';
import { GRAMMAR_LESSONS } from '../data/grammarLessons';
import { SHADOWING_DRILLS } from '../data/shadowingScripts';
import {
  ensureTodayDailyMissions,
  updateDailyMissionsOnSession,
  updateDailyMissionsOnVocabMaster,
} from './dailyMissions';
import {
  getLevelStageReadiness,
  getNextLevelInSequence,
  LEVEL_SEQUENCE,
  normalizeSequentialUnlockedLevels,
  SKILL_PASS_PERCENT,
} from './progression';
import { getAllKnownVocab } from './vocabGamesEngine';

const LEGACY_STORAGE_KEY = 'officequest_progress_v1';
const STORAGE_KEY_PREFIX = 'officequest_progress_v2_';
export const PLACEMENT_COOLDOWN_DAYS = 7;

let activeStorageUid: string | null = null;

export function setActiveStorageUid(uid: string | null): void {
  activeStorageUid = uid && uid.trim().length > 0 ? uid.trim() : null;
}

export function getActiveStorageUid(): string | null {
  return activeStorageUid;
}

export function getStorageKeyForUid(uid: string): string {
  return `${STORAGE_KEY_PREFIX}${uid}`;
}

export function hasStoredProgressForUid(uid: string): boolean {
  if (typeof window === 'undefined' || !uid) return false;
  try {
    return window.localStorage.getItem(getStorageKeyForUid(uid)) !== null;
  } catch {
    return false;
  }
}

export function createDefaultDailyAntiFarm(
  dateIso: string = getTodayIso()
): DailyAntiFarmState {
  return {
    dateIso,
    creditedVocabMasterIds: [],
    creditedSrsWordIds: [],
    reviewSkillCounts: {},
  };
}

export function sanitizeDailyAntiFarm(
  raw: unknown,
  today: string = getTodayIso()
): DailyAntiFarmState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createDefaultDailyAntiFarm(today);
  }
  const obj = raw as Partial<DailyAntiFarmState>;
  const dateIso =
    typeof obj.dateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateIso)
      ? obj.dateIso
      : today;
  if (dateIso !== today) {
    return createDefaultDailyAntiFarm(today);
  }
  const creditedVocabMasterIds = Array.from(
    new Set(
      (Array.isArray(obj.creditedVocabMasterIds) ? obj.creditedVocabMasterIds : []).filter(
        (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80
      )
    )
  ).slice(0, 200);
  const creditedSrsWordIds = Array.from(
    new Set(
      (Array.isArray(obj.creditedSrsWordIds) ? obj.creditedSrsWordIds : []).filter(
        (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80
      )
    )
  ).slice(0, 300);
  const reviewSkillCounts: Record<string, number> = {};
  if (obj.reviewSkillCounts && typeof obj.reviewSkillCounts === 'object' && !Array.isArray(obj.reviewSkillCounts)) {
    Object.entries(obj.reviewSkillCounts)
      .slice(0, 100)
      .forEach(([k, v]) => {
        if (typeof k === 'string' && k.length > 0 && k.length <= 96 && typeof v === 'number' && Number.isFinite(v)) {
          reviewSkillCounts[k] = Math.max(0, Math.min(50, Math.round(v)));
        }
      });
  }
  return {
    dateIso: today,
    creditedVocabMasterIds,
    creditedSrsWordIds,
    reviewSkillCounts,
  };
}

export function hasAnyPeriodicTestReady(progress: PlayerProgress): boolean {
  const levels = progress.unlockedLevels?.length ? progress.unlockedLevels : (['A1'] as LevelId[]);
  return levels.some((lvl) => getLevelStageReadiness(progress, lvl).canTakePeriodicTest);
}

function computeStreakOnActivity(
  prev: Pick<PlayerProgress, 'lastPlayedDate' | 'streakDays' | 'longestStreakDays' | 'completedDates'>,
  today: string,
  yesterday: string
): {
  streakDays: number;
  longestStreakDays: number;
  completedDates: string[];
} {
  let streakDays: number;
  if (prev.lastPlayedDate === today) {
    streakDays = Math.max(1, prev.streakDays);
  } else if (prev.lastPlayedDate === yesterday) {
    streakDays = Math.max(1, prev.streakDays) + 1;
  } else {
    streakDays = 1;
  }
  const completedSetDates = new Set<string>(prev.completedDates ?? []);
  completedSetDates.add(today);
  const completedDates = Array.from(completedSetDates).sort().slice(-30);
  const longestStreakDays = Math.max(prev.longestStreakDays ?? 0, streakDays);
  return { streakDays, longestStreakDays, completedDates };
}

function addDaysIsoFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function formatLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return formatLocalDateIso(new Date());
}

export function getDaysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatLocalDateIso(d);
}

export function getYesterdayIso(): string {
  return getDaysAgoIso(1);
}

export function hasCompletedLessonToday(progress: PlayerProgress): boolean {
  return progress.lastPlayedDate === getTodayIso();
}

export function createDefaultActiveBoosts(): ActiveBoosts {
  return {
    xpBoostSessions: 0,
    extraHeartSessions: 0,
    missionBonusClaims: 0,
  };
}

export function convertXpToDuckCoins(
  prev: Pick<PlayerProgress, 'duckCoins' | 'xpCoinRemainder'>,
  xpGained: number,
  bonusCoins = 0
): { nextDuckCoins: number; nextRemainder: number; coinsEarned: number } {
  const safeXp = Math.max(0, Math.round(xpGained));
  const safeBonus = Math.max(0, Math.round(bonusCoins));
  const totalPool = Math.max(0, prev.xpCoinRemainder ?? 0) + safeXp;
  const fromXp = Math.floor(totalPool / XP_PER_DUCK_COIN);
  const nextRemainder = totalPool % XP_PER_DUCK_COIN;
  const coinsEarned = fromXp + safeBonus;
  return {
    nextDuckCoins: Math.max(0, (prev.duckCoins ?? 0) + coinsEarned),
    nextRemainder,
    coinsEarned,
  };
}

export function sanitizeStudySecondsMap(
  raw: unknown
): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([dateKey, val]) => {
      return (
        typeof dateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val > 0
      );
    })
    .map(([dateKey, val]) => [
      dateKey,
      Math.max(0, Math.min(86400, Math.round(val as number))),
    ] as [string, number])
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-365);
  return Object.fromEntries(entries);
}

export function mergeStudySecondsForDate(
  prevMap: Record<string, number> | undefined,
  dateIso: string,
  addSec: number
): Record<string, number> {
  const safeAdd = Math.max(0, Math.min(14400, Math.round(addSec)));
  const cleaned = sanitizeStudySecondsMap(prevMap);
  if (safeAdd <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    return cleaned;
  }
  const current = cleaned[dateIso] ?? 0;
  cleaned[dateIso] = Math.min(86400, current + safeAdd);
  return sanitizeStudySecondsMap(cleaned);
}

export function recordStudySeconds(
  prev: PlayerProgress,
  durationSec: number,
  dateIso: string = getTodayIso()
): PlayerProgress {
  const safeAdd = Math.max(0, Math.min(14400, Math.round(durationSec)));
  if (safeAdd <= 0) return prev;
  const nextStudyMap = mergeStudySecondsForDate(
    prev.studySecondsByDate,
    dateIso,
    safeAdd
  );
  const updated: PlayerProgress = {
    ...prev,
    studySecondsByDate: nextStudyMap,
  };
  saveProgress(updated);
  return updated;
}

export function createDefaultProgress(): PlayerProgress {
  const today = getTodayIso();
  return {
    xp: 0,
    duckCoins: 0,
    xpCoinRemainder: 0,
    ownedItemIds: [],
    itemCounts: {},
    equippedCosmetics: {},
    activeBoosts: createDefaultActiveBoosts(),
    streakDays: 0,
    longestStreakDays: 0,
    lastPlayedDate: '',
    lastDailyResetDate: today,
    completedDates: [],
    studySecondsByDate: {},
    dailyXp: 0,
    dailyGoalXp: 150,
    dailyMissions: ensureTodayDailyMissions(undefined, today, 0, {
      allowPeriodicTest: false,
    }),
    dailyAntiFarm: createDefaultDailyAntiFarm(today),
    unlockedLevels: ['A1'],
    freeExploreUnlocked: false,
    moduleProgress: {},
    masteredWordIds: [],
    completedGrammarIds: [],
    completedSkillStudioIds: [],
    mistakeNotebook: [],
    studyNotes: [],
    customVocabDecks: [],
    vocabSrs: {},
    vocabGameBestScores: {},
    testHistory: [],
    soundMuted: false,
    theme: 'game_lobby',
  };
}

export const DEFAULT_PROGRESS: PlayerProgress = createDefaultProgress();

function parseAndNormalizeStoredProgress(
  raw: string,
  persistTargetUid?: string | null
): PlayerProgress {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const hasAnyCompletedActivity =
      (parsed.xp ?? 0) > 0 ||
      (parsed.testHistory?.length ?? 0) > 0 ||
      Object.keys(parsed.moduleProgress ?? {}).length > 0 ||
      (parsed.completedGrammarIds?.length ?? 0) > 0 ||
      (parsed.completedDates?.length ?? 0) > 0;

    const twoDaysAgo = getDaysAgoIso(2);
    let lastPlayedDate = parsed.lastPlayedDate ?? '';
    let streak = parsed.streakDays ?? 0;
    const itemCounts: Record<string, number> = { ...(parsed.itemCounts ?? {}) };
    let consumedFreeze = false;

    if (!hasAnyCompletedActivity) {
      streak = 0;
      lastPlayedDate = '';
    } else if (lastPlayedDate !== today && lastPlayedDate !== yesterday) {
      if (
        lastPlayedDate === twoDaysAgo &&
        streak > 0 &&
        (itemCounts.item_streak_freeze ?? 0) > 0
      ) {
        // Auto-trigger Streak Freeze shield for a single missed day
        itemCounts.item_streak_freeze = Math.max(0, (itemCounts.item_streak_freeze ?? 0) - 1);
        lastPlayedDate = yesterday;
        consumedFreeze = true;
      } else {
        // Missed at least one full day since last completed lesson
        streak = 0;
      }
    }

    const lastReset = parsed.lastDailyResetDate ?? lastPlayedDate;
    const dailyXp = lastReset === today ? (parsed.dailyXp ?? 0) : 0;

    const completedDates = Array.isArray(parsed.completedDates)
      ? parsed.completedDates
      : lastPlayedDate && hasAnyCompletedActivity
      ? [lastPlayedDate]
      : [];

    const longestStreakDays = Math.max(parsed.longestStreakDays ?? 0, streak);
    const dailyMissions = ensureTodayDailyMissions(
      parsed.dailyMissions,
      today,
      dailyXp
    );

    const testHistory = Array.isArray(parsed.testHistory) ? parsed.testHistory : [];
    const placementLevel =
      parsed.placementLevel && ['A1', 'A2', 'B1', 'B2', 'C1'].includes(parsed.placementLevel)
        ? parsed.placementLevel
        : undefined;
    const normalizedUnlocked = normalizeSequentialUnlockedLevels(testHistory, placementLevel);

    const parsedXp = Math.max(0, parsed.xp ?? 0);
    const hasDuckCoinsField = typeof parsed.duckCoins === 'number' && Number.isFinite(parsed.duckCoins);
    const duckCoins = hasDuckCoinsField
      ? Math.max(0, Math.round(parsed.duckCoins!))
      : Math.floor(parsedXp / XP_PER_DUCK_COIN);
    const xpCoinRemainder =
      typeof parsed.xpCoinRemainder === 'number' && Number.isFinite(parsed.xpCoinRemainder)
        ? Math.max(0, Math.min(XP_PER_DUCK_COIN - 1, Math.round(parsed.xpCoinRemainder)))
        : hasDuckCoinsField
        ? 0
        : parsedXp % XP_PER_DUCK_COIN;

    const activeBoosts: ActiveBoosts = {
      xpBoostSessions: Math.max(0, parsed.activeBoosts?.xpBoostSessions ?? 0),
      extraHeartSessions: Math.max(0, parsed.activeBoosts?.extraHeartSessions ?? 0),
      missionBonusClaims: Math.max(0, parsed.activeBoosts?.missionBonusClaims ?? 0),
    };

    const normalized: PlayerProgress = {
      ...createDefaultProgress(),
      ...parsed,
      duckCoins,
      xpCoinRemainder,
      ownedItemIds: Array.isArray(parsed.ownedItemIds)
        ? Array.from(new Set(parsed.ownedItemIds.filter((x): x is string => typeof x === 'string')))
        : [],
      itemCounts,
      equippedCosmetics: parsed.equippedCosmetics ?? {},
      activeBoosts,
      streakDays: streak,
      longestStreakDays,
      lastPlayedDate,
      lastDailyResetDate: today,
      completedDates,
      studySecondsByDate: sanitizeStudySecondsMap(parsed.studySecondsByDate),
      dailyXp,
      dailyMissions,
      dailyAntiFarm: sanitizeDailyAntiFarm(parsed.dailyAntiFarm, today),
      freeExploreUnlocked: false,
      completedGrammarIds: Array.isArray(parsed.completedGrammarIds)
        ? Array.from(
            new Set(
              parsed.completedGrammarIds.filter((x): x is string => typeof x === 'string')
            )
          ).slice(0, 100)
        : [],
      completedSkillStudioIds: Array.isArray(parsed.completedSkillStudioIds)
        ? Array.from(
            new Set(
              parsed.completedSkillStudioIds.filter((x): x is string => typeof x === 'string')
            )
          ).slice(0, 120)
        : [],
      mistakeNotebook: Array.isArray(parsed.mistakeNotebook)
        ? parsed.mistakeNotebook.filter((m): m is MistakeRecord => Boolean(m && m.id && m.answerText)).slice(0, 60)
        : [],
      studyNotes: Array.isArray(parsed.studyNotes)
        ? parsed.studyNotes
            .filter((n): n is StudyNote => Boolean(n && typeof n.id === 'string' && (n.title || n.content)))
            .slice(0, 100)
        : [],
      placementLevel,
      customVocabDecks: Array.isArray(parsed.customVocabDecks)
        ? parsed.customVocabDecks
        : [],
      vocabSrs: parsed.vocabSrs ?? {},
      vocabGameBestScores: parsed.vocabGameBestScores ?? {},
      testHistory,
      unlockedLevels: normalizedUnlocked,
    };

    // Re-evaluate readiness-aware daily missions once full normalized progress is constructed
    normalized.dailyMissions = ensureTodayDailyMissions(
      normalized.dailyMissions,
      today,
      dailyXp,
      { allowPeriodicTest: hasAnyPeriodicTestReady(normalized) }
    );

    if (
      consumedFreeze ||
      !hasDuckCoinsField ||
      !parsed.theme ||
      parsed.theme === 'arcade' ||
      parsed.theme === 'pixel_rpg' ||
      parsed.theme === 'tabletop'
    ) {
      if (
        !parsed.theme ||
        parsed.theme === 'arcade' ||
        parsed.theme === 'pixel_rpg' ||
        parsed.theme === 'tabletop'
      ) {
        normalized.theme = 'game_lobby';
      }
      if (persistTargetUid) {
        saveProgress(normalized, persistTargetUid);
      }
    }

    return normalized;
}

export function loadProgress(uidOverride?: string | null): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  const targetUid = uidOverride !== undefined ? uidOverride : activeStorageUid;
  if (!targetUid) return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(getStorageKeyForUid(targetUid));
    if (!raw) return createDefaultProgress();
    return parseAndNormalizeStoredProgress(raw, targetUid);
  } catch {
    return createDefaultProgress();
  }
}

export function consumeLegacyV1ProgressOnce(): PlayerProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    // Remove legacy shared key immediately so it can never leak into a second Google account
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const parsed = parseAndNormalizeStoredProgress(raw, null);
    const hasMeaningfulProgress =
      parsed.xp > 0 ||
      parsed.testHistory.length > 0 ||
      Object.keys(parsed.moduleProgress).length > 0 ||
      (parsed.completedGrammarIds?.length ?? 0) > 0 ||
      parsed.masteredWordIds.length > 0 ||
      (parsed.completedDates?.length ?? 0) > 0;
    return hasMeaningfulProgress ? parsed : null;
  } catch {
    return null;
  }
}

export function saveProgress(
  progress: PlayerProgress,
  uidOverride?: string | null
): void {
  if (typeof window === 'undefined') return;
  const targetUid = uidOverride !== undefined ? uidOverride : activeStorageUid;
  if (!targetUid) return;
  try {
    window.localStorage.setItem(
      getStorageKeyForUid(targetUid),
      JSON.stringify(progress)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredProgressForUid(uidOverride?: string | null): void {
  if (typeof window === 'undefined') return;
  const targetUid = uidOverride !== undefined ? uidOverride : activeStorageUid;
  try {
    if (targetUid) {
      window.localStorage.removeItem(getStorageKeyForUid(targetUid));
    }
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore storage access errors
  }
}

export function getNextLevel(current: LevelId): LevelId | null {
  return getNextLevelInSequence(current);
}

export function applySessionOutcome(
  prev: PlayerProgress,
  result: SessionResult
): {
  updated: PlayerProgress;
  unlockedLevel: LevelId | null;
  finalXpEarned: number;
  coinsEarned: number;
  xpBoostApplied: boolean;
  xpPolicyLabelVi?: string;
} {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };
  const nextCreditedVocabIds = new Set<string>(antiFarm.creditedVocabMasterIds);

  const isRegularTopicSkill =
    result.config.mode === 'skill_practice' &&
    !result.config.isMistakeReview &&
    !result.config.isQuickSprint &&
    Boolean(result.config.topicId) &&
    Boolean(result.config.skill);

  const nextModuleProgress = { ...prev.moduleProgress };
  let adjustedRawXp = Math.max(0, Math.round(result.xpEarned));
  let xpPolicyLabelVi: string | undefined;

  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const masteredSet = new Set<string>(prev.masteredWordIds);
  let newlyMasteredForMission = 0;

  if (isRegularTopicSkill && result.config.topicId && result.config.skill) {
    const topicId = result.config.topicId;
    const skill = result.config.skill;
    const existing = nextModuleProgress[topicId] ?? {
      completedSkills: [],
      bestScores: {},
    };
    const prevBest = existing.bestScores[skill] ?? 0;
    const wasAlreadyCompleted = existing.completedSkills.includes(skill);
    const beatPersonalBest = result.scorePercent > prevBest;
    const completedSet = new Set<SkillType>(existing.completedSkills);
    if (result.scorePercent >= SKILL_PASS_PERCENT) {
      completedSet.add(skill);
    }

    nextModuleProgress[topicId] = {
      completedSkills: Array.from(completedSet),
      bestScores: {
        ...existing.bestScores,
        [skill]: Math.max(prevBest, result.scorePercent),
      },
    };

    // Anti-farm replay scaling: 100% XP on first completion or personal best; 35% XP (max 2 runs/day/skill) on replays
    if (wasAlreadyCompleted && !beatPersonalBest) {
      const reviewKey = `skill:${topicId}:${skill}`;
      const priorRuns = nextReviewCounts[reviewKey] ?? 0;
      if (priorRuns < 2) {
        adjustedRawXp = adjustedRawXp > 0 ? Math.max(5, Math.round(adjustedRawXp * 0.35)) : 0;
        nextReviewCounts[reviewKey] = priorRuns + 1;
        xpPolicyLabelVi = `Chế độ Ôn tập củng cố (35% XP · lượt ${priorRuns + 1}/2 hôm nay)`;
      } else {
        adjustedRawXp = 0;
        xpPolicyLabelVi = 'Đã đạt giới hạn XP ôn lại kỹ năng này hôm nay (vẫn luyện tập không giới hạn)';
      }
    } else if (!wasAlreadyCompleted && result.scorePercent >= SKILL_PASS_PERCENT) {
      xpPolicyLabelVi = 'Hoàn thành kỹ năng lần đầu (+100% XP)';
    } else if (wasAlreadyCompleted && beatPersonalBest) {
      xpPolicyLabelVi = 'Phá kỷ lục điểm cao mới (+100% XP)';
    }

    // Auto-enroll topic vocabulary into Ebbinghaus SRS when passing a topic's vocabulary practice
    if (skill === 'vocabulary' && result.scorePercent >= SKILL_PASS_PERCENT) {
      const topicObj = TOPICS.find((t) => t.id === topicId);
      const nowIso = new Date().toISOString();
      if (topicObj) {
        topicObj.vocab.forEach((v) => {
          const cur = nextSrs[v.id];
          if (!cur) {
            nextSrs[v.id] = {
              box: 2,
              mistakes: 0,
              correctStreak: 1,
              lastReviewedIso: nowIso,
              nextReviewIso: addDaysIsoFromNow(1),
            };
          } else if (cur.box < 2) {
            nextSrs[v.id] = {
              ...cur,
              box: 2,
              correctStreak: cur.correctStreak + 1,
              lastReviewedIso: nowIso,
              nextReviewIso: addDaysIsoFromNow(1),
            };
          } else if (result.scorePercent >= 85 && cur.box === 2) {
            nextSrs[v.id] = {
              ...cur,
              box: 3,
              correctStreak: cur.correctStreak + 1,
              lastReviewedIso: nowIso,
              nextReviewIso: addDaysIsoFromNow(3),
            };
            if (!masteredSet.has(v.id)) {
              masteredSet.add(v.id);
              if (!nextCreditedVocabIds.has(v.id)) {
                nextCreditedVocabIds.add(v.id);
                newlyMasteredForMission += 1;
              }
            }
          }
        });
      }
    }
  } else if (result.config.isMistakeReview) {
    const reviewKey = 'mistake_review';
    const priorRuns = nextReviewCounts[reviewKey] ?? 0;
    const cappedBase = Math.min(adjustedRawXp, 45);
    if (priorRuns < 3) {
      adjustedRawXp = cappedBase;
      nextReviewCounts[reviewKey] = priorRuns + 1;
      xpPolicyLabelVi = 'Ôn tập khắc phục lỗi sai (+100% thưởng ôn lỗi)';
    } else {
      adjustedRawXp = cappedBase > 0 ? Math.max(5, Math.round(cappedBase * 0.35)) : 0;
      nextReviewCounts[reviewKey] = priorRuns + 1;
      xpPolicyLabelVi = 'Ôn tập lỗi sai bổ sung (35% XP)';
    }
  } else if (result.config.isQuickSprint) {
    const reviewKey = 'quick_sprint';
    const priorRuns = nextReviewCounts[reviewKey] ?? 0;
    if (priorRuns < 2) {
      nextReviewCounts[reviewKey] = priorRuns + 1;
      xpPolicyLabelVi = 'Chặng nhanh 5 phút (+100% XP)';
    } else if (priorRuns < 4) {
      adjustedRawXp = adjustedRawXp > 0 ? Math.max(5, Math.round(adjustedRawXp * 0.35)) : 0;
      nextReviewCounts[reviewKey] = priorRuns + 1;
      xpPolicyLabelVi = 'Chặng nhanh ôn tập (35% XP)';
    } else {
      adjustedRawXp = 0;
      xpPolicyLabelVi = 'Đã đạt giới hạn XP Chặng nhanh hôm nay';
    }
  }

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && adjustedRawXp > 0;
  const finalXpEarned = xpBoostApplied ? adjustedRawXp * 2 : adjustedRawXp;
  const usedExtraHearts =
    result.config.mode === 'skill_practice' &&
    (result.config.startingHearts ?? 3) > 3 &&
    prevBoosts.extraHeartSessions > 0;

  const nextBoosts: ActiveBoosts = {
    xpBoostSessions: xpBoostApplied
      ? Math.max(0, prevBoosts.xpBoostSessions - 1)
      : prevBoosts.xpBoostSessions,
    extraHeartSessions: usedExtraHearts
      ? Math.max(0, prevBoosts.extraHeartSessions - 1)
      : prevBoosts.extraHeartSessions,
    missionBonusClaims: prevBoosts.missionBonusClaims,
  };

  const { nextDuckCoins, nextRemainder, coinsEarned } = convertXpToDuckCoins(
    prev,
    finalXpEarned
  );

  let unlockedLevel: LevelId | null = null;
  const nextUnlocked = new Set<LevelId>(
    prev.unlockedLevels.length ? prev.unlockedLevels : ['A1']
  );

  const nextTestHistory = [...prev.testHistory];
  if (result.config.mode === 'periodic_test' && result.config.testId) {
    nextTestHistory.unshift({
      id: `${result.config.testId}_${Date.now()}`,
      testId: result.config.testId,
      levelId: result.config.levelId,
      dateIso: new Date().toISOString(),
      scorePercent: result.scorePercent,
      passed: result.passed,
      xpEarned: finalXpEarned,
      skillBreakdown: result.skillBreakdown,
    });

    if (result.passed) {
      const nextLv = getNextLevel(result.config.levelId);
      if (nextLv && !nextUnlocked.has(nextLv)) {
        nextUnlocked.add(nextLv);
        unlockedLevel = nextLv;
      }
    }
  }

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + finalXpEarned;

  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );
  let updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    { ...result, xpEarned: finalXpEarned },
    updatedDailyXp
  );
  if (newlyMasteredForMission > 0) {
    updatedMissions = updateDailyMissionsOnVocabMaster(
      updatedMissions,
      newlyMasteredForMission
    );
  }

  const normalizedLevels = normalizeSequentialUnlockedLevels(
    nextTestHistory,
    prev.placementLevel
  );

  // Sync Ebbinghaus Mistake Notebook from session missed/reviewed questions
  const nextNotebook = syncMistakesFromSession(prev.mistakeNotebook ?? [], result);

  const nextAntiFarm: DailyAntiFarmState = {
    dateIso: today,
    creditedVocabMasterIds: Array.from(nextCreditedVocabIds).slice(0, 200),
    creditedSrsWordIds: antiFarm.creditedSrsWordIds,
    reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
  };

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + finalXpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    dailyMissions: updatedMissions,
    dailyAntiFarm: nextAntiFarm,
    streakDays: newStreak,
    longestStreakDays,
    lastPlayedDate: today,
    lastDailyResetDate: today,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(15, result.durationSec || 0)
    ),
    freeExploreUnlocked: false,
    unlockedLevels: normalizedLevels,
    moduleProgress: nextModuleProgress,
    masteredWordIds: Array.from(masteredSet),
    vocabSrs: nextSrs,
    mistakeNotebook: nextNotebook,
    testHistory: nextTestHistory.slice(0, 30),
  };

  saveProgress(updated);
  return {
    updated,
    unlockedLevel,
    finalXpEarned,
    coinsEarned,
    xpBoostApplied,
    xpPolicyLabelVi,
  };
}

export function toggleMasteredWordWithSrs(
  prev: PlayerProgress,
  wordId: string
): { updated: PlayerProgress; isAdding: boolean; creditedMission: boolean } {
  const today = getTodayIso();
  const exists = prev.masteredWordIds.includes(wordId);
  const isAdding = !exists;
  const masteredWordIds = exists
    ? prev.masteredWordIds.filter((id) => id !== wordId)
    : [...prev.masteredWordIds, wordId];

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const creditedSet = new Set<string>(antiFarm.creditedVocabMasterIds);
  const creditedMission = isAdding && !creditedSet.has(wordId);
  if (creditedMission) {
    creditedSet.add(wordId);
  }

  // Sync manual "Đã thuộc" action with Ebbinghaus SRS schedule
  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const nowIso = new Date().toISOString();
  const existingSrs = nextSrs[wordId];
  if (isAdding) {
    const nextBox = Math.max(3, existingSrs?.box ?? 3);
    nextSrs[wordId] = {
      box: nextBox,
      mistakes: existingSrs?.mistakes ?? 0,
      correctStreak: Math.max(1, existingSrs?.correctStreak ?? 1),
      lastReviewedIso: nowIso,
      nextReviewIso: addDaysIsoFromNow(nextBox >= 4 ? 7 : 3),
    };
  } else if (existingSrs) {
    nextSrs[wordId] = {
      ...existingSrs,
      box: Math.min(2, existingSrs.box),
      lastReviewedIso: nowIso,
      nextReviewIso: nowIso,
    };
  }

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );
  const nextMissions = creditedMission
    ? updateDailyMissionsOnVocabMaster(baseMissions, 1)
    : baseMissions;

  const updated: PlayerProgress = {
    ...prev,
    masteredWordIds,
    vocabSrs: nextSrs,
    dailyMissions: nextMissions,
    dailyAntiFarm: {
      ...antiFarm,
      creditedVocabMasterIds: Array.from(creditedSet).slice(0, 200),
    },
  };
  saveProgress(updated);
  return { updated, isAdding, creditedMission };
}

export function claimMissionReward(
  prev: PlayerProgress,
  missionId: string
): PlayerProgress {
  const today = getTodayIso();
  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const missionState = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );

  const targetMission = missionState.missions.find((m) => m.id === missionId);
  if (
    !targetMission ||
    targetMission.claimed ||
    targetMission.progress < targetMission.target
  ) {
    return prev;
  }

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const baseCoinsFromMission = Math.floor(targetMission.rewardXp / XP_PER_DUCK_COIN);
  const hasMissionBonus = prevBoosts.missionBonusClaims > 0;
  const bonusCoins = hasMissionBonus ? Math.max(1, Math.ceil(baseCoinsFromMission * 0.5)) : 0;
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(
    prev,
    targetMission.rewardXp,
    bonusCoins
  );

  const nextBoosts: ActiveBoosts = hasMissionBonus
    ? { ...prevBoosts, missionBonusClaims: Math.max(0, prevBoosts.missionBonusClaims - 1) }
    : prevBoosts;

  const nextDailyXp = dailyXpBase + targetMission.rewardXp;
  const nextMissions = missionState.missions.map((m) => {
    if (m.id === missionId) {
      return { ...m, claimed: true };
    }
    if (m.category === 'daily_xp') {
      return { ...m, progress: Math.min(m.target, nextDailyXp) };
    }
    return m;
  });

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + targetMission.rewardXp,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: nextDailyXp,
    lastDailyResetDate: today,
    dailyMissions: {
      dateIso: today,
      missions: nextMissions,
    },
  };

  saveProgress(updated);
  return updated;
}

export function applyVocabMiniGameOutcome(
  prev: PlayerProgress,
  params: {
    gameId: VocabMiniGameId;
    levelId?: LevelId;
    xpEarned: number;
    scorePercent: number;
    wordOutcomes: { wordId: string; correct: boolean }[];
    durationSec?: number;
  }
): PlayerProgress {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const nextCreditedVocabIds = new Set<string>(antiFarm.creditedVocabMasterIds);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };

  // Update Spaced Repetition (SRS) box for each reviewed word + log missed words into Mistake Notebook
  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const nowIso = new Date().toISOString();
  const masteredSet = new Set<string>(prev.masteredWordIds);
  let newlyMasteredCredited = 0;

  const boxIntervalDays: Record<number, number> = {
    1: 0,
    2: 1,
    3: 3,
    4: 7,
  };

  const allVocabById = new Map(
    getAllKnownVocab(prev.customVocabDecks).map((v) => [v.id, v])
  );
  const mistakeMap = new Map<string, MistakeRecord>();
  (prev.mistakeNotebook ?? []).forEach((m) => {
    if (m && m.id) mistakeMap.set(m.id, m);
  });

  params.wordOutcomes.forEach(({ wordId, correct }) => {
    const existing = nextSrs[wordId] ?? {
      box: 1,
      mistakes: 0,
      correctStreak: 0,
      lastReviewedIso: nowIso,
    };
    if (correct) {
      const nextBox = Math.min(4, existing.box + 1);
      const nextStreakCount = existing.correctStreak + 1;
      nextSrs[wordId] = {
        box: nextBox,
        mistakes: existing.mistakes,
        correctStreak: nextStreakCount,
        lastReviewedIso: nowIso,
        nextReviewIso: addDaysIsoFromNow(boxIntervalDays[nextBox] ?? 3),
      };
      if (nextBox >= 3 && !masteredSet.has(wordId)) {
        masteredSet.add(wordId);
        if (!nextCreditedVocabIds.has(wordId)) {
          nextCreditedVocabIds.add(wordId);
          newlyMasteredCredited += 1;
        }
      }
    } else {
      nextSrs[wordId] = {
        box: 1,
        mistakes: existing.mistakes + 1,
        correctStreak: 0,
        lastReviewedIso: nowIso,
        nextReviewIso: nowIso,
      };
      const vocabItem = allVocabById.get(wordId);
      if (vocabItem) {
        const mistakeId = `vocab_mg_${wordId}`;
        const prevMistake = mistakeMap.get(mistakeId);
        mistakeMap.set(mistakeId, {
          id: mistakeId,
          skill: 'vocabulary',
          levelId: vocabItem.cefrLevel ?? params.levelId ?? 'A1',
          titleVi: 'Mini-Game Từ vựng',
          promptVi: `Nhớ nghĩa & chính tả của từ "${vocabItem.meaningVi}"`,
          questionEn: vocabItem.exampleEn,
          answerText: vocabItem.word,
          explanationVi: `${vocabItem.word} (${vocabItem.ipa}) = ${vocabItem.meaningVi}. ${vocabItem.tipVi || ''}`.trim().slice(0, 360),
          wrongCount: (prevMistake?.wrongCount ?? 0) + 1,
          masteredStreak: 0,
          lastWrongIso: nowIso,
          nextReviewIso: nowIso,
        });
      }
    }
  });

  const nextMistakeNotebook = Array.from(mistakeMap.values())
    .sort((a, b) => {
      const aActive = a.masteredStreak < 2 ? 0 : 1;
      const bActive = b.masteredStreak < 2 ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return b.lastWrongIso.localeCompare(a.lastWrongIso);
    })
    .slice(0, 60);

  // Anti-farm daily mini-game XP scaling: runs 1..3 = 100%, runs 4..5 = 35%, 6+ = 0 XP
  const gameKey = `minigame:${params.gameId}`;
  const priorRuns = nextReviewCounts[gameKey] ?? 0;
  let scaledRawXp = Math.max(0, Math.round(params.xpEarned));
  if (priorRuns >= 5) {
    scaledRawXp = 0;
  } else if (priorRuns >= 3) {
    scaledRawXp = scaledRawXp > 0 ? Math.max(5, Math.round(scaledRawXp * 0.35)) : 0;
  }
  nextReviewCounts[gameKey] = priorRuns + 1;

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && scaledRawXp > 0;
  const effectiveXp = xpBoostApplied ? scaledRawXp * 2 : scaledRawXp;
  const nextBoosts: ActiveBoosts = xpBoostApplied
    ? { ...prevBoosts, xpBoostSessions: Math.max(0, prevBoosts.xpBoostSessions - 1) }
    : prevBoosts;
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(prev, effectiveXp);

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + effectiveXp;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );

  // Sync vocabulary session + daily_xp + high_accuracy missions
  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: params.levelId ?? 'A1',
      skill: 'vocabulary',
      titleVi: 'Trò chơi Từ vựng',
      subtitleVi: params.gameId,
      questions: [],
    },
    correctCount: params.wordOutcomes.filter((w) => w.correct).length,
    totalCount: Math.max(1, params.wordOutcomes.length),
    scorePercent: params.scorePercent,
    xpEarned: effectiveXp,
    maxCombo: 1,
    durationSec: params.durationSec ?? 30,
    passed: params.scorePercent >= 60,
    skillBreakdown: {
      vocabulary: { correct: 1, total: 1 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      writing: { correct: 0, total: 0 },
    },
  };

  const afterSessionMissions = updateDailyMissionsOnSession(
    baseMissions,
    syntheticResult,
    updatedDailyXp
  );
  const updatedMissions =
    newlyMasteredCredited > 0
      ? updateDailyMissionsOnVocabMaster(afterSessionMissions, newlyMasteredCredited)
      : afterSessionMissions;

  const prevBest = prev.vocabGameBestScores?.[params.gameId] ?? 0;

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + effectiveXp,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(15, params.durationSec ?? 30)
    ),
    dailyMissions: updatedMissions,
    dailyAntiFarm: {
      dateIso: today,
      creditedVocabMasterIds: Array.from(nextCreditedVocabIds).slice(0, 200),
      creditedSrsWordIds: antiFarm.creditedSrsWordIds,
      reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
    },
    masteredWordIds: Array.from(masteredSet),
    vocabSrs: nextSrs,
    mistakeNotebook: nextMistakeNotebook,
    vocabGameBestScores: {
      ...(prev.vocabGameBestScores ?? {}),
      [params.gameId]: Math.max(prevBest, params.scorePercent),
    },
  };

  saveProgress(updated);
  return updated;
}

export function addCustomVocabDeck(
  prev: PlayerProgress,
  deck: CustomVocabDeck
): PlayerProgress {
  const updated: PlayerProgress = {
    ...prev,
    customVocabDecks: [deck, ...(prev.customVocabDecks ?? [])],
  };
  saveProgress(updated);
  return updated;
}

export function deleteCustomVocabDeck(
  prev: PlayerProgress,
  deckId: string
): PlayerProgress {
  const updated: PlayerProgress = {
    ...prev,
    customVocabDecks: (prev.customVocabDecks ?? []).filter((d) => d.id !== deckId),
  };
  saveProgress(updated);
  return updated;
}

export type VocabRecallRating = 'again' | 'hard' | 'good' | 'easy';

export function applyVocabSrsRating(
  prev: PlayerProgress,
  wordId: string,
  rating: VocabRecallRating,
  durationSec = 8,
  options?: { skipXp?: boolean }
): { updated: PlayerProgress; newlyMastered: boolean; xpAwarded: number } {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const now = new Date();
  const nowIso = now.toISOString();
  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const rawExisting = nextSrs[wordId];
  const existing = rawExisting ?? {
    box: 1,
    mistakes: 0,
    correctStreak: 0,
    lastReviewedIso: nowIso,
  };

  // Only due cards (or first-time reviews) earn SRS XP, max once per word per day
  const isDueOrNew =
    !rawExisting ||
    !rawExisting.nextReviewIso ||
    Date.parse(rawExisting.nextReviewIso) <= now.getTime();

  let nextBox = existing.box;
  let mistakes = existing.mistakes;
  let correctStreak = existing.correctStreak;
  let intervalDays = 0;

  if (rating === 'again') {
    nextBox = 1;
    mistakes += 1;
    correctStreak = 0;
    intervalDays = 0;
  } else if (rating === 'hard') {
    nextBox = Math.max(1, existing.box);
    correctStreak += 1;
    intervalDays = 1;
  } else if (rating === 'good') {
    nextBox = Math.min(4, Math.max(2, existing.box + 1));
    correctStreak += 1;
    intervalDays = nextBox >= 4 ? 7 : nextBox === 3 ? 3 : 1;
  } else {
    nextBox = 4;
    correctStreak += 1;
    intervalDays = 14;
  }

  const nextDate = new Date(now);
  nextDate.setDate(nextDate.getDate() + intervalDays);

  nextSrs[wordId] = {
    box: nextBox,
    mistakes,
    correctStreak,
    lastReviewedIso: nowIso,
    nextReviewIso: nextDate.toISOString(),
  };

  const masteredSet = new Set<string>(prev.masteredWordIds);
  const wasMastered = masteredSet.has(wordId);
  if (nextBox >= 3 || rating === 'easy') {
    masteredSet.add(wordId);
  } else if (rating === 'again') {
    masteredSet.delete(wordId);
  }
  const newlyMastered = !wasMastered && masteredSet.has(wordId);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const creditedSrsSet = new Set<string>(antiFarm.creditedSrsWordIds);
  const creditedVocabSet = new Set<string>(antiFarm.creditedVocabMasterIds);

  const canAwardSrsXp =
    !options?.skipXp &&
    rating !== 'again' &&
    isDueOrNew &&
    !creditedSrsSet.has(wordId);
  const xpGain = canAwardSrsXp ? 5 : 0;
  if (canAwardSrsXp) {
    creditedSrsSet.add(wordId);
  }

  const creditVocabMission = newlyMastered && !creditedVocabSet.has(wordId);
  if (creditVocabMission) {
    creditedVocabSet.add(wordId);
  }

  const { streakDays, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(prev, xpGain);
  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpGain;

  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );
  let nextMissions = creditVocabMission
    ? updateDailyMissionsOnVocabMaster(baseMissions, 1)
    : baseMissions;
  nextMissions = {
    ...nextMissions,
    missions: nextMissions.missions.map((m) =>
      m.category === 'daily_xp'
        ? { ...m, progress: Math.min(m.target, updatedDailyXp) }
        : m
    ),
  };

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpGain,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      durationSec
    ),
    dailyMissions: nextMissions,
    dailyAntiFarm: {
      dateIso: today,
      creditedVocabMasterIds: Array.from(creditedVocabSet).slice(0, 200),
      creditedSrsWordIds: Array.from(creditedSrsSet).slice(0, 300),
      reviewSkillCounts: antiFarm.reviewSkillCounts,
    },
    masteredWordIds: Array.from(masteredSet),
    vocabSrs: nextSrs,
  };

  saveProgress(updated);
  return { updated, newlyMastered, xpAwarded: xpGain };
}

export function updateDailyGoalXp(
  prev: PlayerProgress,
  dailyGoalXp: number
): PlayerProgress {
  const safeGoal = Math.max(50, Math.min(1000, dailyGoalXp));
  const updated: PlayerProgress = {
    ...prev,
    dailyGoalXp: safeGoal,
  };
  saveProgress(updated);
  return updated;
}

export function applyShadowingOutcome(
  prev: PlayerProgress,
  drillId: string,
  scorePercent: number,
  durationSec = 25
): { updated: PlayerProgress; xpEarned: number; newlyMastered: boolean } {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  const prevShadowed = new Set<string>(prev.shadowedPhraseIds ?? []);
  const wasMastered = prevShadowed.has(drillId);
  const passed = scorePercent >= 60;
  if (passed) {
    prevShadowed.add(drillId);
  }
  const newlyMastered = !wasMastered && prevShadowed.has(drillId);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };
  const replayKey = `shadow:${drillId}`;
  const priorReplays = nextReviewCounts[replayKey] ?? 0;

  let baseXpEarned = 0;
  if (newlyMastered) {
    baseXpEarned = scorePercent >= 80 ? 20 : 15;
  } else if (passed) {
    if (priorReplays < 2) {
      baseXpEarned = Math.max(5, Math.round((scorePercent >= 80 ? 20 : 15) * 0.35));
      nextReviewCounts[replayKey] = priorReplays + 1;
    } else {
      baseXpEarned = 0;
    }
  } else {
    baseXpEarned = 0;
  }

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && baseXpEarned > 0;
  const xpEarned = xpBoostApplied ? baseXpEarned * 2 : baseXpEarned;
  const nextBoosts: ActiveBoosts = xpBoostApplied
    ? { ...prevBoosts, xpBoostSessions: Math.max(0, prevBoosts.xpBoostSessions - 1) }
    : prevBoosts;
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(prev, xpEarned);

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpEarned;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );

  const drillLevelId =
    SHADOWING_DRILLS.find((d) => d.id === drillId)?.levelId ?? 'A1';
  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: drillLevelId,
      skill: 'speaking',
      titleVi: 'Luyện Shadowing',
      subtitleVi: drillId,
      questions: [],
    },
    correctCount: passed ? 1 : 0,
    totalCount: 1,
    scorePercent,
    xpEarned,
    maxCombo: 1,
    durationSec,
    passed,
    skillBreakdown: {
      vocabulary: { correct: 0, total: 0 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: passed ? 1 : 0, total: 1 },
      reading: { correct: 0, total: 0 },
      writing: { correct: 0, total: 0 },
    },
  };

  const updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    syntheticResult,
    updatedDailyXp
  );

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(10, durationSec)
    ),
    dailyMissions: updatedMissions,
    dailyAntiFarm: {
      ...antiFarm,
      reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
    },
    shadowedPhraseIds: Array.from(prevShadowed),
  };

  saveProgress(updated);
  return { updated, xpEarned, newlyMastered };
}

export function applyGrammarLessonOutcome(
  prev: PlayerProgress,
  lessonId: string,
  scorePercent: number,
  durationSec = 45
): {
  updated: PlayerProgress;
  xpEarned: number;
  coinsEarned: number;
  newlyCompleted: boolean;
} {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  const passed = scorePercent >= 75;
  const prevGrammar = new Set<string>(prev.completedGrammarIds ?? []);
  const wasCompleted = prevGrammar.has(lessonId);
  if (passed) {
    prevGrammar.add(lessonId);
  }
  const newlyCompleted = !wasCompleted && prevGrammar.has(lessonId);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };
  const replayKey = `grammar:${lessonId}`;
  const priorReplays = nextReviewCounts[replayKey] ?? 0;

  let baseXpEarned = 0;
  if (newlyCompleted) {
    baseXpEarned = 35;
  } else if (passed) {
    if (priorReplays < 2) {
      baseXpEarned = 12; // ~35% of 35 XP
      nextReviewCounts[replayKey] = priorReplays + 1;
    } else {
      baseXpEarned = 0;
    }
  } else {
    baseXpEarned = 0;
  }

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && baseXpEarned > 0;
  const xpEarned = xpBoostApplied ? baseXpEarned * 2 : baseXpEarned;
  const nextBoosts: ActiveBoosts = xpBoostApplied
    ? { ...prevBoosts, xpBoostSessions: Math.max(0, prevBoosts.xpBoostSessions - 1) }
    : prevBoosts;
  const { nextDuckCoins, nextRemainder, coinsEarned } = convertXpToDuckCoins(prev, xpEarned);

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpEarned;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );

  const grammarLevelId =
    GRAMMAR_LESSONS.find((g) => g.id === lessonId)?.levelId ?? 'A1';
  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: grammarLevelId,
      skill: 'writing',
      titleVi: 'Ngữ pháp Công sở',
      subtitleVi: lessonId,
      questions: [],
    },
    correctCount: passed ? 3 : 1,
    totalCount: 4,
    scorePercent,
    xpEarned,
    maxCombo: passed ? 3 : 1,
    durationSec,
    passed,
    skillBreakdown: {
      vocabulary: { correct: 0, total: 0 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      writing: { correct: passed ? 3 : 1, total: 4 },
    },
  };

  const updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    syntheticResult,
    updatedDailyXp
  );

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(15, durationSec)
    ),
    dailyMissions: updatedMissions,
    dailyAntiFarm: {
      ...antiFarm,
      reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
    },
    completedGrammarIds: Array.from(prevGrammar).slice(0, 100),
  };

  saveProgress(updated);
  return { updated, xpEarned, coinsEarned, newlyCompleted };
}

export function purchaseDuckShopItem(
  prev: PlayerProgress,
  itemId: string
): {
  updated: PlayerProgress;
  ok: boolean;
  reason?: 'not_found' | 'already_owned' | 'insufficient_coins' | 'max_stack' | 'locked';
  missingReqLabel?: string;
} {
  const item = DUCK_SHOP_ITEM_MAP[itemId];
  if (!item) return { updated: prev, ok: false, reason: 'not_found' };

  const currentCoins = prev.duckCoins ?? 0;
  const ownedSet = new Set<string>(prev.ownedItemIds ?? []);

  if (!item.consumable && ownedSet.has(item.id)) {
    return { updated: prev, ok: false, reason: 'already_owned' };
  }

  const unlockEval = evaluateShopItemUnlock(prev, item);
  if (!unlockEval.unlocked) {
    return {
      updated: prev,
      ok: false,
      reason: 'locked',
      missingReqLabel: unlockEval.unmetReasonsVi[0] ?? item.unlockReq?.labelVi,
    };
  }

  const nextCounts: Record<string, number> = { ...(prev.itemCounts ?? {}) };
  const nextBoosts: ActiveBoosts = {
    ...(prev.activeBoosts ?? createDefaultActiveBoosts()),
  };

  if (item.consumable) {
    const currentStack =
      item.id === 'item_xp_boost'
        ? nextBoosts.xpBoostSessions
        : item.id === 'item_extra_hearts'
        ? nextBoosts.extraHeartSessions
        : item.id === 'item_mission_bonus'
        ? nextBoosts.missionBonusClaims
        : nextCounts[item.id] ?? 0;

    if (item.maxStack && currentStack >= item.maxStack) {
      return { updated: prev, ok: false, reason: 'max_stack' };
    }
  }

  if (currentCoins < item.price) {
    return { updated: prev, ok: false, reason: 'insufficient_coins' };
  }

  const nextEquipped: EquippedCosmetics = { ...(prev.equippedCosmetics ?? {}) };

  if (item.consumable) {
    if (item.id === 'item_xp_boost') {
      nextBoosts.xpBoostSessions = Math.min(20, nextBoosts.xpBoostSessions + 3);
    } else if (item.id === 'item_extra_hearts') {
      nextBoosts.extraHeartSessions = Math.min(20, nextBoosts.extraHeartSessions + 2);
    } else if (item.id === 'item_mission_bonus') {
      nextBoosts.missionBonusClaims = Math.min(20, nextBoosts.missionBonusClaims + 2);
    } else {
      nextCounts[item.id] = Math.min(item.maxStack ?? 10, (nextCounts[item.id] ?? 0) + 1);
    }
  } else {
    ownedSet.add(item.id);
    if (item.slot === 'hat') nextEquipped.hatId = item.id;
    else if (item.slot === 'neck') nextEquipped.neckId = item.id;
    else if (item.slot === 'title') nextEquipped.titleId = item.id;
    else if (item.slot === 'frame') nextEquipped.frameId = item.id;
  }

  const updated: PlayerProgress = {
    ...prev,
    duckCoins: currentCoins - item.price,
    ownedItemIds: Array.from(ownedSet),
    itemCounts: nextCounts,
    equippedCosmetics: nextEquipped,
    activeBoosts: nextBoosts,
  };

  saveProgress(updated);
  return { updated, ok: true };
}

export function toggleEquipCosmeticItem(
  prev: PlayerProgress,
  itemId: string
): PlayerProgress {
  const item = DUCK_SHOP_ITEM_MAP[itemId];
  if (!item || item.consumable || !item.slot) return prev;
  const owned = new Set<string>(prev.ownedItemIds ?? []);
  if (!owned.has(itemId)) return prev;

  const nextEquipped: EquippedCosmetics = { ...(prev.equippedCosmetics ?? {}) };
  if (item.slot === 'hat') {
    nextEquipped.hatId = nextEquipped.hatId === itemId ? undefined : itemId;
  } else if (item.slot === 'neck') {
    nextEquipped.neckId = nextEquipped.neckId === itemId ? undefined : itemId;
  } else if (item.slot === 'title') {
    nextEquipped.titleId = nextEquipped.titleId === itemId ? undefined : itemId;
  } else if (item.slot === 'frame') {
    nextEquipped.frameId = nextEquipped.frameId === itemId ? undefined : itemId;
  }

  const updated: PlayerProgress = {
    ...prev,
    equippedCosmetics: nextEquipped,
  };
  saveProgress(updated);
  return updated;
}

function extractAnswerTextFromQuestion(q: QuestionItem): string {
  if (q.options && typeof q.correctIndex === 'number' && q.options[q.correctIndex]) {
    return q.options[q.correctIndex];
  }
  if (q.dictationBlanks && q.dictationBlanks.length > 0) {
    return q.dictationBlanks.join(' · ');
  }
  if (q.targetSentence) return q.targetSentence;
  if (q.targetPhrase) return q.targetPhrase;
  return q.questionEn ?? '';
}

function addHoursIso(hours: number): string {
  const d = new Date();
  d.setTime(d.getTime() + hours * 3600 * 1000);
  return d.toISOString();
}

export function syncMistakesFromSession(
  existingList: MistakeRecord[],
  result: SessionResult
): MistakeRecord[] {
  const nowIso = new Date().toISOString();
  const map = new Map<string, MistakeRecord>();
  existingList.forEach((m) => {
    if (m && m.id) map.set(m.id, m);
  });

  const missedIds = new Set((result.missedQuestions ?? []).map((q) => q.id));

  // If this was a Mistake Review / Smart Review session, promote questions answered correctly
  if (result.config.isMistakeReview) {
    result.config.questions.forEach((q) => {
      if (!missedIds.has(q.id)) {
        const existing = map.get(q.id);
        if (existing) {
          const nextStreak = existing.masteredStreak + 1;
          // Ebbinghaus intervals: 1st recall = +24h (1 day), 2nd recall = +72h (resolved)
          map.set(q.id, {
            ...existing,
            masteredStreak: nextStreak,
            nextReviewIso: nextStreak >= 2 ? addHoursIso(7 * 24) : addHoursIso(24),
          });
        }
      }
    });
  }

  // Record or reset missed questions
  (result.missedQuestions ?? []).forEach((q) => {
    const prev = map.get(q.id);
    const answerText = extractAnswerTextFromQuestion(q);
    if (!answerText) return;
    map.set(q.id, {
      id: q.id,
      skill: q.skill,
      levelId: result.config.levelId,
      topicId: result.config.topicId,
      titleVi: result.config.titleVi.slice(0, 120),
      promptVi: q.promptVi.slice(0, 260),
      questionEn: q.questionEn?.slice(0, 260),
      answerText: answerText.slice(0, 220),
      explanationVi: q.explanationVi.slice(0, 360),
      wrongCount: (prev?.wrongCount ?? 0) + 1,
      masteredStreak: 0,
      lastWrongIso: nowIso,
      nextReviewIso: nowIso,
    });
  });

  return Array.from(map.values())
    .sort((a, b) => {
      const aActive = a.masteredStreak < 2 ? 0 : 1;
      const bActive = b.masteredStreak < 2 ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return b.lastWrongIso.localeCompare(a.lastWrongIso);
    })
    .slice(0, 60);
}

export function upsertMistakeRecord(
  prev: PlayerProgress,
  record: Omit<MistakeRecord, 'wrongCount' | 'masteredStreak' | 'lastWrongIso' | 'nextReviewIso'>
): PlayerProgress {
  const nowIso = new Date().toISOString();
  const list = [...(prev.mistakeNotebook ?? [])];
  const idx = list.findIndex((m) => m.id === record.id);
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      ...record,
      wrongCount: list[idx].wrongCount + 1,
      masteredStreak: 0,
      lastWrongIso: nowIso,
      nextReviewIso: nowIso,
    };
  } else {
    list.unshift({
      ...record,
      wrongCount: 1,
      masteredStreak: 0,
      lastWrongIso: nowIso,
      nextReviewIso: nowIso,
    });
  }
  const updated: PlayerProgress = {
    ...prev,
    mistakeNotebook: list.slice(0, 60),
  };
  saveProgress(updated);
  return updated;
}

export function resolveMistakeRecord(
  prev: PlayerProgress,
  mistakeId: string,
  correct: boolean
): PlayerProgress {
  const nowIso = new Date().toISOString();
  const nextList = (prev.mistakeNotebook ?? []).map((m) => {
    if (m.id !== mistakeId) return m;
    if (correct) {
      const nextStreak = m.masteredStreak + 1;
      return {
        ...m,
        masteredStreak: nextStreak,
        nextReviewIso: nextStreak >= 2 ? addHoursIso(7 * 24) : addHoursIso(24),
      };
    }
    return {
      ...m,
      wrongCount: m.wrongCount + 1,
      masteredStreak: 0,
      lastWrongIso: nowIso,
      nextReviewIso: nowIso,
    };
  });
  const updated: PlayerProgress = {
    ...prev,
    mistakeNotebook: nextList,
  };
  saveProgress(updated);
  return updated;
}

export function removeMistakeRecord(
  prev: PlayerProgress,
  mistakeId: string
): PlayerProgress {
  const updated: PlayerProgress = {
    ...prev,
    mistakeNotebook: (prev.mistakeNotebook ?? []).filter((m) => m.id !== mistakeId),
  };
  saveProgress(updated);
  return updated;
}

export function applySmartReviewOutcome(
  prev: PlayerProgress,
  params: {
    xpEarned: number;
    wordOutcomes: { wordId: string; correct: boolean }[];
    mistakeOutcomes: { mistakeId: string; correct: boolean }[];
    durationSec?: number;
  }
): { updated: PlayerProgress; xpEarned: number; coinsEarned: number } {
  let state = prev;
  // Pass skipXp: true so Smart Review awards ONE unified session XP without double-dipping per-word SRS XP
  params.wordOutcomes.forEach(({ wordId, correct }) => {
    state = applyVocabSrsRating(
      state,
      wordId,
      correct ? 'good' : 'again',
      0,
      { skipXp: true }
    ).updated;
  });

  params.mistakeOutcomes.forEach(({ mistakeId, correct }) => {
    state = resolveMistakeRecord(state, mistakeId, correct);
  });

  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(state, today, yesterday);

  const antiFarm = sanitizeDailyAntiFarm(state.dailyAntiFarm, today);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };
  const warmupKey = 'smart_warmup';
  const priorWarmups = nextReviewCounts[warmupKey] ?? 0;

  let safeXp = Math.max(0, Math.round(params.xpEarned));
  if (priorWarmups >= 4) {
    safeXp = 0;
  } else if (priorWarmups >= 2) {
    safeXp = safeXp > 0 ? Math.max(5, Math.round(safeXp * 0.35)) : 0;
  }
  nextReviewCounts[warmupKey] = priorWarmups + 1;

  const { nextDuckCoins, nextRemainder, coinsEarned } = convertXpToDuckCoins(
    state,
    safeXp
  );
  const dailyXpBase = state.lastDailyResetDate === today ? state.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + safeXp;

  const baseMissions = ensureTodayDailyMissions(
    state.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(state) }
  );
  const updatedMissions = {
    ...baseMissions,
    missions: baseMissions.missions.map((m) =>
      m.category === 'daily_xp'
        ? { ...m, progress: Math.min(m.target, updatedDailyXp) }
        : m
    ),
  };

  const updated: PlayerProgress = {
    ...state,
    xp: state.xp + safeXp,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      state.studySecondsByDate,
      today,
      Math.max(20, params.durationSec ?? 60)
    ),
    dailyMissions: updatedMissions,
    dailyAntiFarm: {
      ...antiFarm,
      reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
    },
  };

  saveProgress(updated);
  return { updated, xpEarned: safeXp, coinsEarned };
}

export function saveWordToSrsFromReader(
  prev: PlayerProgress,
  wordId: string
): { updated: PlayerProgress; added: boolean } {
  const existing = prev.vocabSrs ?? {};
  if (existing[wordId]) {
    return { updated: prev, added: false };
  }
  const nowIso = new Date().toISOString();
  const nextSrs: Record<string, VocabSrsEntry> = {
    ...existing,
    [wordId]: {
      box: 1,
      mistakes: 0,
      correctStreak: 0,
      lastReviewedIso: nowIso,
      nextReviewIso: nowIso,
    },
  };
  const updated: PlayerProgress = {
    ...prev,
    vocabSrs: nextSrs,
  };
  saveProgress(updated);
  return { updated, added: true };
}

export function applySkillStudioOutcome(
  prev: PlayerProgress,
  params: {
    labId: string;
    levelId: LevelId;
    skill: SkillType;
    scorePercent: number;
    durationSec?: number;
  }
): {
  updated: PlayerProgress;
  xpEarned: number;
  coinsEarned: number;
  newlyCompleted: boolean;
} {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  const passed = params.scorePercent >= 70;
  const completedSet = new Set<string>(prev.completedSkillStudioIds ?? []);
  const wasCompleted = completedSet.has(params.labId);
  if (passed) {
    completedSet.add(params.labId);
  }
  const newlyCompleted = !wasCompleted && completedSet.has(params.labId);

  const antiFarm = sanitizeDailyAntiFarm(prev.dailyAntiFarm, today);
  const nextReviewCounts: Record<string, number> = { ...antiFarm.reviewSkillCounts };
  const replayKey = `studio:${params.labId}`;
  const priorReplays = nextReviewCounts[replayKey] ?? 0;

  let baseXpEarned = 0;
  if (newlyCompleted) {
    baseXpEarned = 40;
  } else if (passed) {
    if (priorReplays < 2) {
      baseXpEarned = 14; // ~35% of 40 XP
      nextReviewCounts[replayKey] = priorReplays + 1;
    } else {
      baseXpEarned = 0;
    }
  } else {
    baseXpEarned = 0;
  }

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && baseXpEarned > 0;
  const xpEarned = xpBoostApplied ? baseXpEarned * 2 : baseXpEarned;
  const nextBoosts: ActiveBoosts = xpBoostApplied
    ? { ...prevBoosts, xpBoostSessions: Math.max(0, prevBoosts.xpBoostSessions - 1) }
    : prevBoosts;
  const { nextDuckCoins, nextRemainder, coinsEarned } = convertXpToDuckCoins(
    prev,
    xpEarned
  );

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpEarned;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );

  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: params.levelId,
      skill: params.skill,
      titleVi: 'Phòng Luyện Kỹ Năng Thực Chiến',
      subtitleVi: params.labId,
      questions: [],
    },
    correctCount: passed ? 3 : 1,
    totalCount: 4,
    scorePercent: params.scorePercent,
    xpEarned,
    maxCombo: passed ? 3 : 1,
    durationSec: params.durationSec ?? 90,
    passed,
    skillBreakdown: {
      vocabulary: { correct: 0, total: 0 },
      listening: params.skill === 'listening' ? { correct: passed ? 3 : 1, total: 4 } : { correct: 0, total: 0 },
      speaking: { correct: 0, total: 0 },
      reading: params.skill === 'reading' ? { correct: passed ? 3 : 1, total: 4 } : { correct: 0, total: 0 },
      writing: params.skill === 'writing' ? { correct: passed ? 3 : 1, total: 4 } : { correct: 0, total: 0 },
    },
  };

  const updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    syntheticResult,
    updatedDailyXp
  );

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(20, params.durationSec ?? 90)
    ),
    dailyMissions: updatedMissions,
    dailyAntiFarm: {
      ...antiFarm,
      reviewSkillCounts: Object.fromEntries(Object.entries(nextReviewCounts).slice(0, 100)),
    },
    completedSkillStudioIds: Array.from(completedSet).slice(0, 120),
  };

  saveProgress(updated);
  return { updated, xpEarned, coinsEarned, newlyCompleted };
}

export interface PlacementCooldownStatus {
  canTake: boolean;
  daysLeft: number;
  hoursLeft: number;
  nextAvailableIso: string | null;
}

export function getPlacementCooldownStatus(
  progress: Pick<PlayerProgress, 'placementCompletedIso'>
): PlacementCooldownStatus {
  if (!progress.placementCompletedIso) {
    return { canTake: true, daysLeft: 0, hoursLeft: 0, nextAvailableIso: null };
  }
  const completedMs = Date.parse(progress.placementCompletedIso);
  if (!Number.isFinite(completedMs)) {
    return { canTake: true, daysLeft: 0, hoursLeft: 0, nextAvailableIso: null };
  }
  const cooldownMs = PLACEMENT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const nextAvailableMs = completedMs + cooldownMs;
  const remainingMs = nextAvailableMs - Date.now();
  if (remainingMs <= 0) {
    return { canTake: true, daysLeft: 0, hoursLeft: 0, nextAvailableIso: null };
  }
  const totalHours = Math.ceil(remainingMs / (60 * 60 * 1000));
  const daysLeft = Math.floor(totalHours / 24);
  const hoursLeft = totalHours % 24;
  return {
    canTake: false,
    daysLeft,
    hoursLeft,
    nextAvailableIso: new Date(nextAvailableMs).toISOString(),
  };
}

export function applyPlacementOutcome(
  prev: PlayerProgress,
  params: {
    levelId: LevelId;
    scorePercent: number;
    durationSec?: number;
  }
): {
  updated: PlayerProgress;
  xpEarned: number;
  coinsEarned: number;
  effectiveLevel: LevelId;
  upgraded: boolean;
  blockedByCooldown: boolean;
} {
  const cooldown = getPlacementCooldownStatus(prev);
  if (!cooldown.canTake) {
    return {
      updated: prev,
      xpEarned: 0,
      coinsEarned: 0,
      effectiveLevel: prev.placementLevel ?? 'A1',
      upgraded: false,
      blockedByCooldown: true,
    };
  }

  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const { streakDays: newStreak, longestStreakDays, completedDates } =
    computeStreakOnActivity(prev, today, yesterday);

  // Monotonic CEFR placement policy: only upgrade, NEVER downgrade or re-lock previously unlocked levels
  const prevIdx = prev.placementLevel
    ? Math.max(0, LEVEL_SEQUENCE.indexOf(prev.placementLevel))
    : -1;
  const newIdx = Math.max(0, LEVEL_SEQUENCE.indexOf(params.levelId));
  const effectiveIdx = Math.max(prevIdx, newIdx);
  const effectiveLevel: LevelId = LEVEL_SEQUENCE[effectiveIdx] ?? params.levelId;
  const isFirstPlacement = !prev.placementCompletedIso;
  const upgraded = isFirstPlacement || newIdx > prevIdx;

  // Award XP only on first placement or when actually advancing to a higher CEFR tier
  const xpEarned = isFirstPlacement ? 50 : upgraded ? 40 : 0;
  const { nextDuckCoins, nextRemainder, coinsEarned } = convertXpToDuckCoins(prev, xpEarned);
  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpEarned;

  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase,
    { allowPeriodicTest: hasAnyPeriodicTestReady(prev) }
  );
  const updatedMissions = {
    ...baseMissions,
    missions: baseMissions.missions.map((m) =>
      m.category === 'daily_xp'
        ? { ...m, progress: Math.min(m.target, updatedDailyXp) }
        : m
    ),
  };

  const unlockedLevels = normalizeSequentialUnlockedLevels(
    prev.testHistory,
    effectiveLevel
  );

  const safeScore = Math.max(0, Math.min(100, Math.round(params.scorePercent)));
  const bestPlacementScore = Math.max(prev.placementScorePercent ?? 0, safeScore);

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    dailyXp: updatedDailyXp,
    lastDailyResetDate: today,
    lastPlayedDate: today,
    streakDays: newStreak,
    longestStreakDays,
    completedDates,
    studySecondsByDate: mergeStudySecondsForDate(
      prev.studySecondsByDate,
      today,
      Math.max(30, params.durationSec ?? 120)
    ),
    dailyMissions: updatedMissions,
    placementLevel: effectiveLevel,
    placementScorePercent: bestPlacementScore,
    placementCompletedIso: new Date().toISOString(),
    unlockedLevels,
  };

  saveProgress(updated);
  return {
    updated,
    xpEarned,
    coinsEarned,
    effectiveLevel,
    upgraded,
    blockedByCooldown: false,
  };
}

export function addStudyNote(
  prev: PlayerProgress,
  input: {
    title: string;
    content: string;
    category: StudyNoteCategory;
    levelId?: LevelId;
    sourceContext?: string;
    pinned?: boolean;
  }
): PlayerProgress {
  const cleanTitle = input.title.trim().slice(0, 100);
  const cleanContent = input.content.trim().slice(0, 1000);
  if (!cleanTitle && !cleanContent) return prev;

  const nowIso = new Date().toISOString();
  const note: StudyNote = {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle || cleanContent.slice(0, 60),
    content: cleanContent,
    category: input.category,
    levelId: input.levelId,
    sourceContext: input.sourceContext?.trim().slice(0, 100) || undefined,
    pinned: Boolean(input.pinned),
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  const nextNotes = [note, ...(prev.studyNotes ?? [])]
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAtIso.localeCompare(a.updatedAtIso);
    })
    .slice(0, 100);

  const updated: PlayerProgress = {
    ...prev,
    studyNotes: nextNotes,
  };
  saveProgress(updated);
  return updated;
}

export function updateStudyNote(
  prev: PlayerProgress,
  noteId: string,
  patch: Partial<Pick<StudyNote, 'title' | 'content' | 'category' | 'levelId' | 'pinned'>>
): PlayerProgress {
  const nowIso = new Date().toISOString();
  const nextNotes = (prev.studyNotes ?? [])
    .map((n) => {
      if (n.id !== noteId) return n;
      const nextTitle =
        patch.title !== undefined ? patch.title.trim().slice(0, 100) : n.title;
      const nextContent =
        patch.content !== undefined ? patch.content.trim().slice(0, 1000) : n.content;
      return {
        ...n,
        title: nextTitle || nextContent.slice(0, 60) || n.title,
        content: nextContent,
        category: patch.category ?? n.category,
        levelId: patch.levelId !== undefined ? patch.levelId : n.levelId,
        pinned: patch.pinned !== undefined ? patch.pinned : n.pinned,
        updatedAtIso: nowIso,
      };
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAtIso.localeCompare(a.updatedAtIso);
    });

  const updated: PlayerProgress = {
    ...prev,
    studyNotes: nextNotes,
  };
  saveProgress(updated);
  return updated;
}

export function togglePinStudyNote(
  prev: PlayerProgress,
  noteId: string
): PlayerProgress {
  const target = (prev.studyNotes ?? []).find((n) => n.id === noteId);
  if (!target) return prev;
  return updateStudyNote(prev, noteId, { pinned: !target.pinned });
}

export function deleteStudyNote(
  prev: PlayerProgress,
  noteId: string
): PlayerProgress {
  const updated: PlayerProgress = {
    ...prev,
    studyNotes: (prev.studyNotes ?? []).filter((n) => n.id !== noteId),
  };
  saveProgress(updated);
  return updated;
}


