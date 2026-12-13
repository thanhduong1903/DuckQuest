import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ActiveBoosts,
  CustomVocabDeck,
  DailyAntiFarmState,
  EquippedCosmetics,
  GameThemeId,
  LevelId,
  MistakeRecord,
  ModuleProgress,
  OtterCharacterId,
  PlayerProgress,
  SkillType,
  StudyNote,
  StudyNoteCategory,
  TestAttempt,
  UserProfileRecord,
  VocabMiniGameId,
  VocabSrsEntry,
} from '../types/game';
import { XP_PER_DUCK_COIN } from '../data/duckShopCatalog';
import { isValidOtterCharacterId } from '../data/otterCharacters';
import { ensureTodayDailyMissions } from './dailyMissions';
import { normalizeSequentialUnlockedLevels } from './progression';
import {
  clearStoredProgressForUid,
  consumeLegacyV1ProgressOnce,
  createDefaultProgress,
  getTodayIso,
  getYesterdayIso,
  hasAnyPeriodicTestReady,
  hasStoredProgressForUid,
  sanitizeDailyAntiFarm,
  sanitizeStudySecondsMap,
} from './storage';

export type CloudSyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

const ALLOWED_THEMES: ReadonlySet<GameThemeId> = new Set([
  'game_lobby',
  'arcade',
  'pixel_rpg',
  'tabletop',
  'night_study',
]);

const ALLOWED_NOTE_CATEGORIES: ReadonlySet<StudyNoteCategory> = new Set([
  'vocab',
  'grammar',
  'phrase',
  'tip',
  'other',
]);

const ALLOWED_LEVELS: ReadonlySet<LevelId> = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);

const ALLOWED_LEARNER_PROGRESS_KEYS: ReadonlySet<string> = new Set([
  'ownerId',
  'xp',
  'duckCoins',
  'xpCoinRemainder',
  'ownedItemIds',
  'itemCounts',
  'equippedCosmetics',
  'activeBoosts',
  'streakDays',
  'longestStreakDays',
  'lastPlayedDate',
  'lastDailyResetDate',
  'completedDates',
  'studySecondsByDate',
  'dailyXp',
  'dailyGoalXp',
  'dailyMissions',
  'dailyAntiFarm',
  'unlockedLevels',
  'freeExploreUnlocked',
  'moduleProgress',
  'masteredWordIds',
  'shadowedPhraseIds',
  'completedGrammarIds',
  'completedSkillStudioIds',
  'mistakeNotebook',
  'studyNotes',
  'placementLevel',
  'placementScorePercent',
  'placementCompletedIso',
  'customVocabDecks',
  'vocabSrs',
  'vocabGameBestScores',
  'testHistory',
  'soundMuted',
  'theme',
  'createdAt',
  'updatedAt',
]);

function isFirestoreTimestamp(value: unknown): value is Timestamp {
  return (
    value instanceof Timestamp ||
    (typeof value === 'object' &&
      value !== null &&
      typeof (value as { seconds?: unknown }).seconds === 'number' &&
      typeof (value as { nanoseconds?: unknown }).nanoseconds === 'number' &&
      typeof (value as { toDate?: unknown }).toDate === 'function')
  );
}

function needsLegacySchemaRewrite(
  rawCloudRecord: Record<string, unknown>,
  uid: string
): boolean {
  const hasUnknownKeys = Object.keys(rawCloudRecord).some(
    (k) => !ALLOWED_LEARNER_PROGRESS_KEYS.has(k)
  );
  const hasValidCreatedAt = isFirestoreTimestamp(rawCloudRecord.createdAt);
  const hasValidOwnerId = rawCloudRecord.ownerId === uid;
  return hasUnknownKeys || !hasValidCreatedAt || !hasValidOwnerId;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function toSafeInt(val: unknown, min: number, max: number, fallback = min): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  const n = Math.trunc(Math.max(min, Math.min(max, Math.round(val))));
  return n === 0 ? 0 : n;
}

function toSafeString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.slice(0, maxLen);
}

export function sanitizeProgressForFirestore(
  uid: string,
  progress: PlayerProgress
): Record<string, unknown> {
  const today = getTodayIso();
  const baseMissions = ensureTodayDailyMissions(
    progress.dailyMissions,
    today,
    toSafeInt(progress.dailyXp, 0, 100000, 0),
    { allowPeriodicTest: hasAnyPeriodicTestReady(progress) }
  );
  const safeDailyAntiFarm = sanitizeDailyAntiFarm(progress.dailyAntiFarm, today);

  const safeTheme: GameThemeId = ALLOWED_THEMES.has(progress.theme)
    ? progress.theme
    : 'game_lobby';

  const safeTestHistory: TestAttempt[] = Array.isArray(progress.testHistory)
    ? progress.testHistory
        .filter((t): t is TestAttempt => Boolean(t && typeof t === 'object' && !Array.isArray(t)))
        .slice(0, 30)
    : [];

  const safePlacementLevel: LevelId | '' =
    progress.placementLevel &&
    ['A1', 'A2', 'B1', 'B2', 'C1'].includes(progress.placementLevel)
      ? progress.placementLevel
      : '';
  const safePlacementScorePercent = toSafeInt(progress.placementScorePercent, 0, 100, 0);
  const safePlacementCompletedIso = toSafeString(progress.placementCompletedIso, 40, '');

  const unlockedFromTests = normalizeSequentialUnlockedLevels(
    safeTestHistory,
    safePlacementLevel || undefined
  );
  const safeUnlockedLevels: LevelId[] = unlockedFromTests.length
    ? unlockedFromTests
    : ['A1'];

  const safeCompletedDates = Array.from(
    new Set(
      (Array.isArray(progress.completedDates) ? progress.completedDates : [])
        .filter((d): d is string => typeof d === 'string' && d.length <= 16)
    )
  )
    .sort()
    .slice(-30);

  const safeStudySecondsByDate = sanitizeStudySecondsMap(progress.studySecondsByDate);

  const safeMasteredWordIds = Array.from(
    new Set(
      (Array.isArray(progress.masteredWordIds) ? progress.masteredWordIds : []).filter(
        (id): id is string => typeof id === 'string'
      )
    )
  ).slice(0, 4000);

  const safeShadowedPhraseIds = Array.from(
    new Set(
      (Array.isArray(progress.shadowedPhraseIds)
        ? progress.shadowedPhraseIds
        : []
      ).filter((id): id is string => typeof id === 'string')
    )
  ).slice(0, 200);

  const safeCompletedGrammarIds = Array.from(
    new Set(
      (Array.isArray(progress.completedGrammarIds)
        ? progress.completedGrammarIds
        : []
      ).filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)
    )
  ).slice(0, 100);

  const safeCompletedSkillStudioIds = Array.from(
    new Set(
      (Array.isArray(progress.completedSkillStudioIds)
        ? progress.completedSkillStudioIds
        : []
      ).filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)
    )
  ).slice(0, 120);

  const safeMistakeNotebook: MistakeRecord[] = (
    Array.isArray(progress.mistakeNotebook) ? progress.mistakeNotebook : []
  )
    .filter((m): m is MistakeRecord => Boolean(m && typeof m.id === 'string' && typeof m.answerText === 'string'))
    .slice(0, 60)
    .map((m) => ({
      id: toSafeString(m.id, 80),
      skill: m.skill,
      levelId: m.levelId,
      topicId: m.topicId ? toSafeString(m.topicId, 64) : undefined,
      titleVi: toSafeString(m.titleVi, 120),
      promptVi: toSafeString(m.promptVi, 260),
      questionEn: m.questionEn ? toSafeString(m.questionEn, 260) : undefined,
      answerText: toSafeString(m.answerText, 220),
      explanationVi: toSafeString(m.explanationVi, 360),
      wrongCount: toSafeInt(m.wrongCount, 1, 999, 1),
      masteredStreak: toSafeInt(m.masteredStreak, 0, 20, 0),
      lastWrongIso: toSafeString(m.lastWrongIso, 40),
      nextReviewIso: toSafeString(m.nextReviewIso, 40),
    }));

  const safeStudyNotes: StudyNote[] = (
    Array.isArray(progress.studyNotes) ? progress.studyNotes : []
  )
    .filter(
      (n): n is StudyNote =>
        Boolean(
          n &&
            typeof n.id === 'string' &&
            n.id.trim().length > 0 &&
            (typeof n.title === 'string' || typeof n.content === 'string')
        )
    )
    .slice(0, 100)
    .map((n) => ({
      id: toSafeString(n.id, 64),
      title: toSafeString(n.title, 100),
      content: toSafeString(n.content, 1000),
      category: ALLOWED_NOTE_CATEGORIES.has(n.category) ? n.category : 'other',
      levelId: n.levelId && ALLOWED_LEVELS.has(n.levelId) ? n.levelId : undefined,
      sourceContext: n.sourceContext ? toSafeString(n.sourceContext, 100) : undefined,
      pinned: Boolean(n.pinned),
      createdAtIso: toSafeString(n.createdAtIso, 40),
      updatedAtIso: toSafeString(n.updatedAtIso, 40),
    }));

  const safeCustomDecks: CustomVocabDeck[] = Array.isArray(progress.customVocabDecks)
    ? progress.customVocabDecks
        .filter((d): d is CustomVocabDeck => Boolean(d && typeof d === 'object' && !Array.isArray(d)))
        .slice(0, 25)
    : [];

  const safeModuleEntries = Object.entries(progress.moduleProgress ?? {}).slice(0, 100);
  const safeModuleProgress: Record<string, ModuleProgress> = {};
  for (const [k, v] of safeModuleEntries) {
    if (v && typeof v === 'object') {
      safeModuleProgress[k] = {
        completedSkills: Array.isArray(v.completedSkills) ? v.completedSkills : [],
        bestScores: v.bestScores ?? {},
      };
    }
  }

  const safeVocabSrsEntries = Object.entries(progress.vocabSrs ?? {}).slice(0, 4000);
  const safeVocabSrs: Record<string, VocabSrsEntry> = {};
  for (const [k, v] of safeVocabSrsEntries) {
    if (v && typeof v === 'object') {
      safeVocabSrs[k] = v;
    }
  }

  const safeGameScores: Partial<Record<VocabMiniGameId, number>> = {};
  for (const [k, v] of Object.entries(progress.vocabGameBestScores ?? {}).slice(0, 10)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      safeGameScores[k as VocabMiniGameId] = toSafeInt(v, 0, 100000, 0);
    }
  }

  const safeOwnedItemIds = Array.from(
    new Set(
      (Array.isArray(progress.ownedItemIds) ? progress.ownedItemIds : []).filter(
        (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64
      )
    )
  ).slice(0, 100);

  const safeItemCounts: Record<string, number> = {};
  for (const [k, v] of Object.entries(progress.itemCounts ?? {}).slice(0, 30)) {
    if (typeof k === 'string' && k.length > 0 && k.length <= 64 && typeof v === 'number' && Number.isFinite(v)) {
      safeItemCounts[k] = toSafeInt(v, 0, 100, 0);
    }
  }

  const safeEquippedCosmetics: EquippedCosmetics = {};
  const equippedRaw = progress.equippedCosmetics ?? {};
  if (typeof equippedRaw.hatId === 'string' && equippedRaw.hatId.length > 0) {
    safeEquippedCosmetics.hatId = toSafeString(equippedRaw.hatId, 64);
  }
  if (typeof equippedRaw.neckId === 'string' && equippedRaw.neckId.length > 0) {
    safeEquippedCosmetics.neckId = toSafeString(equippedRaw.neckId, 64);
  }
  if (typeof equippedRaw.titleId === 'string' && equippedRaw.titleId.length > 0) {
    safeEquippedCosmetics.titleId = toSafeString(equippedRaw.titleId, 64);
  }
  if (typeof equippedRaw.frameId === 'string' && equippedRaw.frameId.length > 0) {
    safeEquippedCosmetics.frameId = toSafeString(equippedRaw.frameId, 64);
  }

  const safeActiveBoosts: ActiveBoosts = {
    xpBoostSessions: toSafeInt(progress.activeBoosts?.xpBoostSessions, 0, 100, 0),
    extraHeartSessions: toSafeInt(progress.activeBoosts?.extraHeartSessions, 0, 100, 0),
    missionBonusClaims: toSafeInt(progress.activeBoosts?.missionBonusClaims, 0, 100, 0),
  };

  const safeXp = toSafeInt(progress.xp, 0, 10000000, 0);
  const safeDuckCoins = toSafeInt(
    progress.duckCoins ?? Math.floor(safeXp / XP_PER_DUCK_COIN),
    0,
    10000000,
    0
  );
  const safeXpCoinRemainder = toSafeInt(
    progress.xpCoinRemainder ?? safeXp % XP_PER_DUCK_COIN,
    0,
    100,
    0
  );

  const payload = {
    ownerId: toSafeString(uid, 128),
    xp: safeXp,
    duckCoins: safeDuckCoins,
    xpCoinRemainder: safeXpCoinRemainder,
    ownedItemIds: safeOwnedItemIds,
    itemCounts: safeItemCounts,
    equippedCosmetics: safeEquippedCosmetics,
    activeBoosts: safeActiveBoosts,
    streakDays: toSafeInt(progress.streakDays, 0, 10000, 0),
    longestStreakDays: toSafeInt(progress.longestStreakDays, 0, 10000, 0),
    lastPlayedDate: toSafeString(progress.lastPlayedDate, 16, ''),
    lastDailyResetDate: toSafeString(progress.lastDailyResetDate, 16, today),
    completedDates: safeCompletedDates,
    studySecondsByDate: safeStudySecondsByDate,
    dailyXp: toSafeInt(progress.dailyXp, 0, 100000, 0),
    dailyGoalXp: toSafeInt(progress.dailyGoalXp, 50, 1000, 150),
    dailyMissions: {
      dateIso: toSafeString(baseMissions.dateIso, 16, today),
      missions: baseMissions.missions.slice(0, 10),
    },
    dailyAntiFarm: safeDailyAntiFarm,
    unlockedLevels: safeUnlockedLevels,
    freeExploreUnlocked: false,
    moduleProgress: safeModuleProgress,
    masteredWordIds: safeMasteredWordIds,
    shadowedPhraseIds: safeShadowedPhraseIds,
    completedGrammarIds: safeCompletedGrammarIds,
    completedSkillStudioIds: safeCompletedSkillStudioIds,
    mistakeNotebook: safeMistakeNotebook,
    studyNotes: safeStudyNotes,
    placementLevel: safePlacementLevel,
    placementScorePercent: safePlacementScorePercent,
    placementCompletedIso: safePlacementCompletedIso,
    customVocabDecks: safeCustomDecks,
    vocabSrs: safeVocabSrs,
    vocabGameBestScores: safeGameScores,
    testHistory: safeTestHistory,
    soundMuted: Boolean(progress.soundMuted),
    theme: safeTheme,
  };

  return stripUndefinedDeep(payload);
}

export function mergeLearnerProgress(
  local: PlayerProgress,
  cloudRaw: Partial<PlayerProgress> | null | undefined
): PlayerProgress {
  const defaults = createDefaultProgress();
  if (!cloudRaw) return local;

  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  const mergedCompletedDates = Array.from(
    new Set([...(local.completedDates ?? []), ...(cloudRaw.completedDates ?? [])])
  )
    .filter((d) => typeof d === 'string' && d.length > 0)
    .sort()
    .slice(-30);

  const localStudyMap = sanitizeStudySecondsMap(local.studySecondsByDate);
  const cloudStudyMap = sanitizeStudySecondsMap(cloudRaw.studySecondsByDate);
  const mergedStudySecondsRaw: Record<string, number> = { ...cloudStudyMap };
  Object.entries(localStudyMap).forEach(([dateKey, sec]) => {
    mergedStudySecondsRaw[dateKey] = Math.max(mergedStudySecondsRaw[dateKey] ?? 0, sec);
  });
  const mergedStudySecondsByDate = sanitizeStudySecondsMap(mergedStudySecondsRaw);

  const lastPlayedDate = [local.lastPlayedDate ?? '', cloudRaw.lastPlayedDate ?? '']
    .filter(Boolean)
    .sort()
    .pop() ?? '';

  let streakDays = Math.max(local.streakDays ?? 0, cloudRaw.streakDays ?? 0);
  if (lastPlayedDate !== today && lastPlayedDate !== yesterday) {
    streakDays = 0;
  }

  const longestStreakDays = Math.max(
    local.longestStreakDays ?? 0,
    cloudRaw.longestStreakDays ?? 0,
    streakDays
  );

  const localDailyXp = local.lastDailyResetDate === today ? local.dailyXp : 0;
  const cloudDailyXp = cloudRaw.lastDailyResetDate === today ? (cloudRaw.dailyXp ?? 0) : 0;
  const dailyXp = Math.max(localDailyXp, cloudDailyXp);

  // Merge moduleProgress per topic
  const mergedModules: Record<string, ModuleProgress> = {};
  const allTopicIds = new Set([
    ...Object.keys(local.moduleProgress ?? {}),
    ...Object.keys(cloudRaw.moduleProgress ?? {}),
  ]);
  allTopicIds.forEach((topicId) => {
    const a = local.moduleProgress?.[topicId];
    const b = cloudRaw.moduleProgress?.[topicId];
    const completedSkills = Array.from(
      new Set<SkillType>([...(a?.completedSkills ?? []), ...(b?.completedSkills ?? [])])
    );
    const bestScores: Partial<Record<SkillType, number>> = {};
    const skills: SkillType[] = ['vocabulary', 'listening', 'speaking', 'reading', 'writing'];
    skills.forEach((sk) => {
      const score = Math.max(a?.bestScores?.[sk] ?? 0, b?.bestScores?.[sk] ?? 0);
      if (score > 0) bestScores[sk] = score;
    });
    mergedModules[topicId] = { completedSkills, bestScores };
  });

  // Deduplicate testHistory
  const testMap = new Map<string, TestAttempt>();
  [...(cloudRaw.testHistory ?? []), ...(local.testHistory ?? [])].forEach((attempt) => {
    if (attempt && attempt.id) {
      testMap.set(attempt.id, attempt);
    }
  });
  const mergedTests = Array.from(testMap.values())
    .sort((a, b) => (b.dateIso > a.dateIso ? 1 : -1))
    .slice(0, 30);

  // Merge SRS entries keeping newest review
  const mergedSrs: Record<string, VocabSrsEntry> = { ...(cloudRaw.vocabSrs ?? {}) };
  Object.entries(local.vocabSrs ?? {}).forEach(([wordId, entry]) => {
    const existing = mergedSrs[wordId];
    if (!existing || entry.lastReviewedIso > existing.lastReviewedIso) {
      mergedSrs[wordId] = entry;
    }
  });

  // Merge custom decks by id
  const deckMap = new Map<string, CustomVocabDeck>();
  [...(cloudRaw.customVocabDecks ?? []), ...(local.customVocabDecks ?? [])].forEach((d) => {
    if (d && d.id) deckMap.set(d.id, d);
  });

  // Merge mini-game best scores
  const mergedGameScores: Partial<Record<VocabMiniGameId, number>> = {
    ...(cloudRaw.vocabGameBestScores ?? {}),
  };
  Object.entries(local.vocabGameBestScores ?? {}).forEach(([gameId, score]) => {
    const key = gameId as VocabMiniGameId;
    mergedGameScores[key] = Math.max(mergedGameScores[key] ?? 0, score ?? 0);
  });

  const localAntiFarm = sanitizeDailyAntiFarm(local.dailyAntiFarm, today);
  const cloudAntiFarm = sanitizeDailyAntiFarm(cloudRaw.dailyAntiFarm, today);
  const mergedReviewCounts: Record<string, number> = {
    ...cloudAntiFarm.reviewSkillCounts,
  };
  Object.entries(localAntiFarm.reviewSkillCounts).forEach(([k, v]) => {
    mergedReviewCounts[k] = Math.max(mergedReviewCounts[k] ?? 0, v);
  });
  const mergedDailyAntiFarm: DailyAntiFarmState = {
    dateIso: today,
    creditedVocabMasterIds: Array.from(
      new Set([
        ...cloudAntiFarm.creditedVocabMasterIds,
        ...localAntiFarm.creditedVocabMasterIds,
      ])
    ).slice(0, 200),
    creditedSrsWordIds: Array.from(
      new Set([
        ...cloudAntiFarm.creditedSrsWordIds,
        ...localAntiFarm.creditedSrsWordIds,
      ])
    ).slice(0, 300),
    reviewSkillCounts: Object.fromEntries(
      Object.entries(mergedReviewCounts).slice(0, 100)
    ),
  };

  const baseDailyMissions = ensureTodayDailyMissions(
    cloudRaw.dailyMissions ?? local.dailyMissions,
    today,
    dailyXp,
    { allowPeriodicTest: hasAnyPeriodicTestReady(local) }
  );
  // Keep higher mission progress if both are from today
  if (local.dailyMissions?.dateIso === today && cloudRaw.dailyMissions?.dateIso === today) {
    baseDailyMissions.missions = baseDailyMissions.missions.map((m) => {
      const lm = local.dailyMissions?.missions.find((x) => x.id === m.id);
      if (!lm) return m;
      return {
        ...m,
        progress: Math.max(m.progress, lm.progress),
        claimed: m.claimed || lm.claimed,
      };
    });
  }

  const mergedXp = Math.max(local.xp, cloudRaw.xp ?? 0);
  const mergedOwnedItemIds = Array.from(
    new Set([...(cloudRaw.ownedItemIds ?? []), ...(local.ownedItemIds ?? [])])
  ).slice(0, 100);

  const mergedItemCounts: Record<string, number> = { ...(cloudRaw.itemCounts ?? {}) };
  Object.entries(local.itemCounts ?? {}).forEach(([itemId, count]) => {
    mergedItemCounts[itemId] = Math.max(mergedItemCounts[itemId] ?? 0, count ?? 0);
  });

  const mergedActiveBoosts: ActiveBoosts = {
    xpBoostSessions: Math.max(
      local.activeBoosts?.xpBoostSessions ?? 0,
      cloudRaw.activeBoosts?.xpBoostSessions ?? 0
    ),
    extraHeartSessions: Math.max(
      local.activeBoosts?.extraHeartSessions ?? 0,
      cloudRaw.activeBoosts?.extraHeartSessions ?? 0
    ),
    missionBonusClaims: Math.max(
      local.activeBoosts?.missionBonusClaims ?? 0,
      cloudRaw.activeBoosts?.missionBonusClaims ?? 0
    ),
  };

  const hasLocalEquipped = Object.values(local.equippedCosmetics ?? {}).some(Boolean);
  const mergedEquippedCosmetics: EquippedCosmetics = hasLocalEquipped
    ? { ...(cloudRaw.equippedCosmetics ?? {}), ...(local.equippedCosmetics ?? {}) }
    : { ...(cloudRaw.equippedCosmetics ?? {}) };

  const localCoins = local.duckCoins ?? Math.floor((local.xp ?? 0) / XP_PER_DUCK_COIN);
  const mergedDuckCoins =
    cloudRaw.duckCoins === undefined
      ? Math.max(localCoins, Math.floor((cloudRaw.xp ?? 0) / XP_PER_DUCK_COIN))
      : local.xp === 0 && (local.ownedItemIds?.length ?? 0) === 0
      ? cloudRaw.duckCoins
      : Math.max(localCoins, cloudRaw.duckCoins);

  const mergedXpCoinRemainder =
    cloudRaw.xpCoinRemainder === undefined
      ? local.xpCoinRemainder ?? mergedXp % XP_PER_DUCK_COIN
      : Math.max(local.xpCoinRemainder ?? 0, cloudRaw.xpCoinRemainder) % XP_PER_DUCK_COIN;

  const placementOrder: LevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const localPlacement =
    local.placementLevel && placementOrder.includes(local.placementLevel)
      ? local.placementLevel
      : undefined;
  const cloudPlacementRaw = (cloudRaw.placementLevel as string | undefined) ?? '';
  const cloudPlacement =
    cloudPlacementRaw && placementOrder.includes(cloudPlacementRaw as LevelId)
      ? (cloudPlacementRaw as LevelId)
      : undefined;
  const mergedPlacementLevel: LevelId | undefined =
    localPlacement && cloudPlacement
      ? placementOrder.indexOf(localPlacement) >= placementOrder.indexOf(cloudPlacement)
        ? localPlacement
        : cloudPlacement
      : localPlacement ?? cloudPlacement;

  const mistakeMap = new Map<string, MistakeRecord>();
  [...(cloudRaw.mistakeNotebook ?? []), ...(local.mistakeNotebook ?? [])].forEach((m) => {
    if (!m || !m.id) return;
    const prev = mistakeMap.get(m.id);
    if (!prev || m.lastWrongIso > prev.lastWrongIso) {
      mistakeMap.set(m.id, m);
    }
  });
  const mergedMistakeNotebook = Array.from(mistakeMap.values()).slice(0, 60);

  const noteMap = new Map<string, StudyNote>();
  [...(cloudRaw.studyNotes ?? []), ...(local.studyNotes ?? [])].forEach((n) => {
    if (!n || !n.id) return;
    const prev = noteMap.get(n.id);
    if (!prev || (n.updatedAtIso ?? '') > (prev.updatedAtIso ?? '')) {
      noteMap.set(n.id, n);
    }
  });
  const mergedStudyNotes = Array.from(noteMap.values())
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.updatedAtIso ?? '').localeCompare(a.updatedAtIso ?? '');
    })
    .slice(0, 100);

  return {
    ...defaults,
    xp: mergedXp,
    duckCoins: mergedDuckCoins,
    xpCoinRemainder: mergedXpCoinRemainder,
    ownedItemIds: mergedOwnedItemIds,
    itemCounts: mergedItemCounts,
    equippedCosmetics: mergedEquippedCosmetics,
    activeBoosts: mergedActiveBoosts,
    streakDays,
    longestStreakDays,
    lastPlayedDate,
    lastDailyResetDate: today,
    completedDates: mergedCompletedDates,
    studySecondsByDate: mergedStudySecondsByDate,
    dailyXp,
    dailyGoalXp: local.xp > 0 ? local.dailyGoalXp : (cloudRaw.dailyGoalXp ?? local.dailyGoalXp),
    dailyMissions: baseDailyMissions,
    dailyAntiFarm: mergedDailyAntiFarm,
    unlockedLevels: normalizeSequentialUnlockedLevels(mergedTests, mergedPlacementLevel),
    freeExploreUnlocked: false,
    moduleProgress: mergedModules,
    masteredWordIds: Array.from(
      new Set([...(cloudRaw.masteredWordIds ?? []), ...(local.masteredWordIds ?? [])])
    ).slice(0, 4000),
    shadowedPhraseIds: Array.from(
      new Set([...(cloudRaw.shadowedPhraseIds ?? []), ...(local.shadowedPhraseIds ?? [])])
    ).slice(0, 200),
    completedGrammarIds: Array.from(
      new Set([...(cloudRaw.completedGrammarIds ?? []), ...(local.completedGrammarIds ?? [])])
    ).slice(0, 100),
    completedSkillStudioIds: Array.from(
      new Set([
        ...(cloudRaw.completedSkillStudioIds ?? []),
        ...(local.completedSkillStudioIds ?? []),
      ])
    ).slice(0, 120),
    mistakeNotebook: mergedMistakeNotebook,
    studyNotes: mergedStudyNotes,
    placementLevel: mergedPlacementLevel,
    placementScorePercent: Math.max(
      local.placementScorePercent ?? 0,
      cloudRaw.placementScorePercent ?? 0
    ) || undefined,
    placementCompletedIso:
      [local.placementCompletedIso ?? '', cloudRaw.placementCompletedIso ?? '']
        .filter(Boolean)
        .sort()
        .pop() || undefined,
    customVocabDecks: Array.from(deckMap.values()).slice(0, 25),
    vocabSrs: mergedSrs,
    vocabGameBestScores: mergedGameScores,
    testHistory: mergedTests,
    soundMuted: local.soundMuted,
    theme: local.theme || cloudRaw.theme || 'game_lobby',
  };
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

export const LEARNER_NAME_MIN_LEN = 2;
export const LEARNER_NAME_MAX_LEN = 40;

export function sanitizeLearnerName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, LEARNER_NAME_MAX_LEN);
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeGoogleName = toSafeString(
    user.displayName?.trim() || 'Học viên OfficeQuest',
    100,
    'Học viên OfficeQuest'
  );
  const safePhotoUrl = toSafeString(user.photoURL ?? '', 500, '');

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeGoogleName,
        learnerName: '',
        otterCharacterId: '',
        onboardingCompleted: false,
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      uid: user.uid,
      displayName: safeGoogleName,
      learnerName: '',
      otterCharacterId: '',
      onboardingCompleted: false,
      photoUrl: safePhotoUrl,
    };
  }

  const existing = snap.data() as Record<string, unknown>;
  const hasOnboardingFlag = typeof existing.onboardingCompleted === 'boolean';
  const existingLearnerName =
    typeof existing.learnerName === 'string' ? existing.learnerName.trim() : '';
  const existingOtterId = isValidOtterCharacterId(existing.otterCharacterId)
    ? existing.otterCharacterId
    : '';
  const isCompleted =
    existing.onboardingCompleted === true &&
    existingLearnerName.length >= LEARNER_NAME_MIN_LEN &&
    existingOtterId !== '';

  if (isCompleted) {
    // Only refresh photoUrl after onboarding — locked learnerName & otterCharacterId remain immutable
    if (existing.photoUrl !== safePhotoUrl) {
      try {
        await updateDoc(ref, {
          photoUrl: safePhotoUrl,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    return {
      uid: user.uid,
      displayName: existingLearnerName,
      learnerName: existingLearnerName,
      otterCharacterId: existingOtterId,
      onboardingCompleted: true,
      photoUrl: safePhotoUrl,
    };
  }

  // Not yet onboarded (either new schema with onboardingCompleted: false or legacy doc)
  if (
    hasOnboardingFlag &&
    existing.onboardingCompleted === false &&
    (existing.displayName !== safeGoogleName || existing.photoUrl !== safePhotoUrl)
  ) {
    try {
      await updateDoc(ref, {
        displayName: safeGoogleName,
        photoUrl: safePhotoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    uid: user.uid,
    displayName: safeGoogleName,
    learnerName: '',
    otterCharacterId: '',
    onboardingCompleted: false,
    photoUrl: safePhotoUrl,
  };
}

export async function completeLearnerOnboarding(
  user: User,
  input: { learnerName: string; otterCharacterId: OtterCharacterId }
): Promise<UserProfileRecord> {
  const cleanName = sanitizeLearnerName(input.learnerName);
  if (cleanName.length < LEARNER_NAME_MIN_LEN || cleanName.length > LEARNER_NAME_MAX_LEN) {
    throw new Error('Tên học viên cần từ 2 đến 40 ký tự.');
  }
  if (!isValidOtterCharacterId(input.otterCharacterId)) {
    throw new Error('Nhân vật rái cá không hợp lệ.');
  }

  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safePhotoUrl = toSafeString(user.photoURL ?? '', 500, '');

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const existing = snap.data() as Record<string, unknown>;
    if (
      existing.onboardingCompleted === true &&
      typeof existing.learnerName === 'string' &&
      existing.learnerName.trim().length >= LEARNER_NAME_MIN_LEN &&
      isValidOtterCharacterId(existing.otterCharacterId)
    ) {
      // Already completed once — honor terminal immutability lock
      return {
        uid: user.uid,
        displayName: existing.learnerName.trim(),
        learnerName: existing.learnerName.trim(),
        otterCharacterId: existing.otterCharacterId,
        onboardingCompleted: true,
        photoUrl: typeof existing.photoUrl === 'string' ? existing.photoUrl : safePhotoUrl,
      };
    }

    try {
      await updateDoc(ref, {
        displayName: cleanName,
        learnerName: cleanName,
        otterCharacterId: input.otterCharacterId,
        onboardingCompleted: true,
        onboardingCompletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName: cleanName,
        learnerName: cleanName,
        otterCharacterId: input.otterCharacterId,
        onboardingCompleted: true,
        onboardingCompletedAt: serverTimestamp(),
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return {
    uid: user.uid,
    displayName: cleanName,
    learnerName: cleanName,
    otterCharacterId: input.otterCharacterId,
    onboardingCompleted: true,
    photoUrl: safePhotoUrl,
  };
}

export async function loadAndSyncOnSignIn(
  user: User,
  localProgress: PlayerProgress
): Promise<{
  profile: UserProfileRecord;
  progress: PlayerProgress;
  hasCloudDoc: boolean;
  snapshotSignature: string;
}> {
  const profile = await ensureUserProfile(user);

  const path = `learnerProgress/${user.uid}`;
  const ref = doc(db, 'learnerProgress', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    // Only migrate legacy v1 local cache once if this user has no v2 UID cache and no cloud doc yet
    let seedLocal = localProgress;
    if (!hasStoredProgressForUid(user.uid) && localProgress.xp === 0) {
      const legacy = consumeLegacyV1ProgressOnce();
      if (legacy) {
        seedLocal = legacy;
      }
    }
    const initialSanitized = sanitizeProgressForFirestore(user.uid, seedLocal);
    try {
      await setDoc(ref, {
        ...initialSanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      profile,
      progress: mergeLearnerProgress(seedLocal, null),
      hasCloudDoc: true,
      snapshotSignature: JSON.stringify(initialSanitized),
    };
  }

  const rawCloudRecord = snap.data() as Record<string, unknown>;
  const cloudData = rawCloudRecord as Partial<PlayerProgress>;
  const requiresLegacyRewrite = needsLegacySchemaRewrite(rawCloudRecord, user.uid);
  const hasValidCreatedAt = isFirestoreTimestamp(rawCloudRecord.createdAt);
  const merged = mergeLearnerProgress(localProgress, cloudData);
  // Ensure readiness-aware daily missions are accurate for the fully merged progress
  merged.dailyMissions = ensureTodayDailyMissions(
    merged.dailyMissions,
    getTodayIso(),
    merged.dailyXp,
    { allowPeriodicTest: hasAnyPeriodicTestReady(merged) }
  );
  const sanitizedMerged = sanitizeProgressForFirestore(user.uid, merged);

  // Only write back if local progress enriched cloud data or schema needs backfill/cleanup
  const cloudNormalized = sanitizeProgressForFirestore(
    user.uid,
    mergeLearnerProgress(createDefaultProgress(), cloudData)
  );
  const mergedSig = JSON.stringify(sanitizedMerged);
  const cloudSig = JSON.stringify(cloudNormalized);

  if (
    mergedSig !== cloudSig ||
    requiresLegacyRewrite ||
    cloudData.duckCoins === undefined ||
    cloudData.completedGrammarIds === undefined ||
    cloudData.completedSkillStudioIds === undefined ||
    cloudData.mistakeNotebook === undefined ||
    cloudData.studyNotes === undefined ||
    cloudData.placementLevel === undefined ||
    cloudData.studySecondsByDate === undefined ||
    cloudData.dailyAntiFarm === undefined
  ) {
    try {
      if (requiresLegacyRewrite) {
        // Atomic full-document rewrite strips any deprecated legacy keys & repairs createdAt/ownerId
        await setDoc(ref, {
          ...sanitizedMerged,
          createdAt: hasValidCreatedAt ? rawCloudRecord.createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { ownerId: _ownerId, ...mutableFields } = sanitizedMerged;
        await updateDoc(ref, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.warn('LearnerProgress sync diagnostic (keys only):', {
        requiresLegacyRewrite,
        hasValidCreatedAt,
        existingKeys: Object.keys(rawCloudRecord).sort(),
        unknownKeys: Object.keys(rawCloudRecord).filter(
          (k) => !ALLOWED_LEARNER_PROGRESS_KEYS.has(k)
        ),
      });
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    profile,
    progress: merged,
    hasCloudDoc: true,
    snapshotSignature: mergedSig,
  };
}

export async function persistProgressToCloud(
  uid: string,
  progress: PlayerProgress,
  hasCloudDoc: boolean
): Promise<{ snapshotSignature: string }> {
  const path = `learnerProgress/${uid}`;
  const ref = doc(db, 'learnerProgress', uid);
  const sanitized = sanitizeProgressForFirestore(uid, progress);
  const snapshotSignature = JSON.stringify(sanitized);

  if (hasCloudDoc) {
    const { ownerId: _ownerId, ...mutableFields } = sanitized;
    try {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg = error instanceof Error ? error.message : String(error);
      if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
        // One-time self-healing check in case cloud doc has legacy keys or invalid createdAt/ownerId
        try {
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              ...sanitized,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { snapshotSignature };
          }
          const rawExisting = snap.data() as Record<string, unknown>;
          if (needsLegacySchemaRewrite(rawExisting, uid)) {
            await setDoc(ref, {
              ...sanitized,
              createdAt: isFirestoreTimestamp(rawExisting.createdAt)
                ? rawExisting.createdAt
                : serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { snapshotSignature };
          }
        } catch {
          // Fall through to report original error via handleFirestoreError
        }
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { snapshotSignature };
}

export async function deleteAllLearnerCloudData(user: User): Promise<void> {
  const uid = user.uid;
  const progressPath = `learnerProgress/${uid}`;
  const userPath = `users/${uid}`;

  try {
    await deleteDoc(doc(db, 'learnerProgress', uid));
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code !== 'not-found') {
      handleFirestoreError(error, OperationType.DELETE, progressPath);
    }
  }

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code !== 'not-found') {
      handleFirestoreError(error, OperationType.DELETE, userPath);
    }
  }

  clearStoredProgressForUid(uid);
}
