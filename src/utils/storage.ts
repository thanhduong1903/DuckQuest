import {
  ActiveBoosts,
  CustomVocabDeck,
  EquippedCosmetics,
  LevelId,
  PlayerProgress,
  SessionResult,
  SkillType,
  VocabMiniGameId,
  VocabSrsEntry,
} from '../types/game';
import { DUCK_SHOP_ITEM_MAP, XP_PER_DUCK_COIN } from '../data/duckShopCatalog';
import {
  ensureTodayDailyMissions,
  updateDailyMissionsOnSession,
  updateDailyMissionsOnVocabMaster,
} from './dailyMissions';
import {
  getLevelStageReadiness,
  getNextLevelInSequence,
  normalizeSequentialUnlockedLevels,
  SKILL_PASS_PERCENT,
} from './progression';

const STORAGE_KEY = 'officequest_progress_v1';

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
    dailyXp: 0,
    dailyGoalXp: 150,
    dailyMissions: ensureTodayDailyMissions(undefined, today, 0),
    unlockedLevels: ['A1'],
    freeExploreUnlocked: false,
    moduleProgress: {},
    masteredWordIds: [],
    customVocabDecks: [],
    vocabSrs: {},
    vocabGameBestScores: {},
    testHistory: [],
    soundMuted: false,
    theme: 'game_lobby',
  };
}

export const DEFAULT_PROGRESS: PlayerProgress = createDefaultProgress();

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const today = getTodayIso();
    const yesterday = getYesterdayIso();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const hasAnyCompletedActivity =
      (parsed.xp ?? 0) > 0 ||
      (parsed.testHistory?.length ?? 0) > 0 ||
      Object.keys(parsed.moduleProgress ?? {}).length > 0 ||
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
    const normalizedUnlocked = normalizeSequentialUnlockedLevels(testHistory);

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
      dailyXp,
      dailyMissions,
      freeExploreUnlocked: false,
      customVocabDecks: Array.isArray(parsed.customVocabDecks)
        ? parsed.customVocabDecks
        : [],
      vocabSrs: parsed.vocabSrs ?? {},
      vocabGameBestScores: parsed.vocabGameBestScores ?? {},
      testHistory,
      unlockedLevels: normalizedUnlocked,
    };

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
      saveProgress(normalized);
    }

    return normalized;
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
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
} {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  let newStreak: number;
  if (prev.lastPlayedDate === today) {
    newStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastPlayedDate === yesterday) {
    newStreak = Math.max(1, prev.streakDays) + 1;
  } else {
    newStreak = 1;
  }

  const completedSetDates = new Set<string>(prev.completedDates ?? []);
  completedSetDates.add(today);
  const completedDates = Array.from(completedSetDates).sort().slice(-30);

  const longestStreakDays = Math.max(prev.longestStreakDays ?? 0, newStreak);

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && result.xpEarned > 0;
  const finalXpEarned = xpBoostApplied ? result.xpEarned * 2 : result.xpEarned;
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

  const nextModuleProgress = { ...prev.moduleProgress };
  if (result.config.mode === 'skill_practice' && result.config.topicId && result.config.skill) {
    const existing = nextModuleProgress[result.config.topicId] ?? {
      completedSkills: [],
      bestScores: {},
    };
    const skill = result.config.skill;
    const prevBest = existing.bestScores[skill] ?? 0;
    const completedSet = new Set<SkillType>(existing.completedSkills);
    if (result.scorePercent >= SKILL_PASS_PERCENT) {
      completedSet.add(skill);
    }
    nextModuleProgress[result.config.topicId] = {
      completedSkills: Array.from(completedSet),
      bestScores: {
        ...existing.bestScores,
        [skill]: Math.max(prevBest, result.scorePercent),
      },
    };
  }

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

    const stageReadiness = getLevelStageReadiness(
      { ...prev, moduleProgress: nextModuleProgress },
      result.config.levelId
    );
    if (result.passed && stageReadiness.canTakePeriodicTest) {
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
    dailyXpBase
  );
  const updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    { ...result, xpEarned: finalXpEarned },
    updatedDailyXp
  );

  const updated: PlayerProgress = {
    ...prev,
    xp: prev.xp + finalXpEarned,
    duckCoins: nextDuckCoins,
    xpCoinRemainder: nextRemainder,
    activeBoosts: nextBoosts,
    dailyXp: updatedDailyXp,
    dailyMissions: updatedMissions,
    streakDays: newStreak,
    longestStreakDays,
    lastPlayedDate: today,
    lastDailyResetDate: today,
    completedDates,
    freeExploreUnlocked: false,
    unlockedLevels: normalizeSequentialUnlockedLevels(nextTestHistory).filter((lv) =>
      nextUnlocked.has(lv)
    ),
    moduleProgress: nextModuleProgress,
    testHistory: nextTestHistory.slice(0, 30),
  };

  saveProgress(updated);
  return { updated, unlockedLevel, finalXpEarned, coinsEarned, xpBoostApplied };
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
    dailyXpBase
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
    xpEarned: number;
    scorePercent: number;
    wordOutcomes: { wordId: string; correct: boolean }[];
  }
): PlayerProgress {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  let newStreak: number;
  if (prev.lastPlayedDate === today) {
    newStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastPlayedDate === yesterday) {
    newStreak = Math.max(1, prev.streakDays) + 1;
  } else {
    newStreak = 1;
  }

  const completedSetDates = new Set<string>(prev.completedDates ?? []);
  completedSetDates.add(today);
  const completedDates = Array.from(completedSetDates).sort().slice(-30);
  const longestStreakDays = Math.max(prev.longestStreakDays ?? 0, newStreak);

  // Update Spaced Repetition (SRS) box for each reviewed word
  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const nowIso = new Date().toISOString();
  const masteredSet = new Set<string>(prev.masteredWordIds);

  const boxIntervalDays: Record<number, number> = {
    1: 0,
    2: 1,
    3: 3,
    4: 7,
  };

  const addDaysIso = (days: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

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
        nextReviewIso: addDaysIso(boxIntervalDays[nextBox] ?? 3),
      };
      if (nextBox >= 3) {
        masteredSet.add(wordId);
      }
    } else {
      nextSrs[wordId] = {
        box: 1,
        mistakes: existing.mistakes + 1,
        correctStreak: 0,
        lastReviewedIso: nowIso,
        nextReviewIso: nowIso,
      };
    }
  });

  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0 && params.xpEarned > 0;
  const effectiveXp = xpBoostApplied ? params.xpEarned * 2 : params.xpEarned;
  const nextBoosts: ActiveBoosts = xpBoostApplied
    ? { ...prevBoosts, xpBoostSessions: Math.max(0, prevBoosts.xpBoostSessions - 1) }
    : prevBoosts;
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(prev, effectiveXp);

  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + effectiveXp;
  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase
  );

  // Sync vocabulary session + daily_xp + high_accuracy missions
  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: 'A1',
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
    durationSec: 30,
    passed: params.scorePercent >= 60,
    skillBreakdown: {
      vocabulary: { correct: 1, total: 1 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      writing: { correct: 0, total: 0 },
    },
  };

  const updatedMissions = updateDailyMissionsOnSession(
    baseMissions,
    syntheticResult,
    updatedDailyXp
  );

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
    dailyMissions: updatedMissions,
    masteredWordIds: Array.from(masteredSet),
    vocabSrs: nextSrs,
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
  rating: VocabRecallRating
): { updated: PlayerProgress; newlyMastered: boolean } {
  const today = getTodayIso();
  const now = new Date();
  const nowIso = now.toISOString();
  const nextSrs: Record<string, VocabSrsEntry> = { ...(prev.vocabSrs ?? {}) };
  const existing = nextSrs[wordId] ?? {
    box: 1,
    mistakes: 0,
    correctStreak: 0,
    lastReviewedIso: nowIso,
  };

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

  const xpGain = rating === 'again' ? 2 : 5;
  const { nextDuckCoins, nextRemainder } = convertXpToDuckCoins(prev, xpGain);
  const dailyXpBase = prev.lastDailyResetDate === today ? prev.dailyXp : 0;
  const updatedDailyXp = dailyXpBase + xpGain;

  const baseMissions = ensureTodayDailyMissions(
    prev.dailyMissions,
    today,
    dailyXpBase
  );
  let nextMissions = newlyMastered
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
    dailyMissions: nextMissions,
    masteredWordIds: Array.from(masteredSet),
    vocabSrs: nextSrs,
  };

  saveProgress(updated);
  return { updated, newlyMastered };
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
  scorePercent: number
): { updated: PlayerProgress; xpEarned: number; newlyMastered: boolean } {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  let newStreak: number;
  if (prev.lastPlayedDate === today) {
    newStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastPlayedDate === yesterday) {
    newStreak = Math.max(1, prev.streakDays) + 1;
  } else {
    newStreak = 1;
  }

  const completedSetDates = new Set<string>(prev.completedDates ?? []);
  completedSetDates.add(today);
  const completedDates = Array.from(completedSetDates).sort().slice(-30);
  const longestStreakDays = Math.max(prev.longestStreakDays ?? 0, newStreak);

  const prevShadowed = new Set<string>(prev.shadowedPhraseIds ?? []);
  const wasMastered = prevShadowed.has(drillId);
  if (scorePercent >= 60) {
    prevShadowed.add(drillId);
  }
  const newlyMastered = !wasMastered && prevShadowed.has(drillId);

  const baseXpEarned = scorePercent >= 80 ? 20 : scorePercent >= 60 ? 15 : 8;
  const prevBoosts = prev.activeBoosts ?? createDefaultActiveBoosts();
  const xpBoostApplied = prevBoosts.xpBoostSessions > 0;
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
    dailyXpBase
  );

  const syntheticResult: SessionResult = {
    config: {
      mode: 'skill_practice',
      levelId: 'A1',
      skill: 'speaking',
      titleVi: 'Luyện Shadowing',
      subtitleVi: drillId,
      questions: [],
    },
    correctCount: scorePercent >= 60 ? 1 : 0,
    totalCount: 1,
    scorePercent,
    xpEarned,
    maxCombo: 1,
    durationSec: 25,
    passed: scorePercent >= 60,
    skillBreakdown: {
      vocabulary: { correct: 0, total: 0 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: scorePercent >= 60 ? 1 : 0, total: 1 },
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
    dailyMissions: updatedMissions,
    shadowedPhraseIds: Array.from(prevShadowed),
  };

  saveProgress(updated);
  return { updated, xpEarned, newlyMastered };
}

export function purchaseDuckShopItem(
  prev: PlayerProgress,
  itemId: string
): { updated: PlayerProgress; ok: boolean; reason?: 'not_found' | 'already_owned' | 'insufficient_coins' | 'max_stack' } {
  const item = DUCK_SHOP_ITEM_MAP[itemId];
  if (!item) return { updated: prev, ok: false, reason: 'not_found' };

  const currentCoins = prev.duckCoins ?? 0;
  const ownedSet = new Set<string>(prev.ownedItemIds ?? []);

  if (!item.consumable && ownedSet.has(item.id)) {
    return { updated: prev, ok: false, reason: 'already_owned' };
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

