import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ActiveBoosts,
  CustomVocabDeck,
  EquippedCosmetics,
  GameThemeId,
  LevelId,
  ModuleProgress,
  PlayerProgress,
  SkillType,
  TestAttempt,
  VocabMiniGameId,
  VocabSrsEntry,
} from '../types/game';
import { XP_PER_DUCK_COIN } from '../data/duckShopCatalog';
import { ensureTodayDailyMissions } from './dailyMissions';
import { normalizeSequentialUnlockedLevels } from './progression';
import { createDefaultProgress, getTodayIso, getYesterdayIso } from './storage';

export type CloudSyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

const ALLOWED_THEMES: ReadonlySet<GameThemeId> = new Set([
  'game_lobby',
  'arcade',
  'pixel_rpg',
  'tabletop',
  'night_study',
]);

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
  return Math.max(min, Math.min(max, Math.round(val)));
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
    toSafeInt(progress.dailyXp, 0, 100000, 0)
  );

  const safeTheme: GameThemeId = ALLOWED_THEMES.has(progress.theme)
    ? progress.theme
    : 'game_lobby';

  const safeTestHistory: TestAttempt[] = Array.isArray(progress.testHistory)
    ? progress.testHistory.slice(0, 30)
    : [];

  const unlockedFromTests = normalizeSequentialUnlockedLevels(safeTestHistory);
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

  const safeCustomDecks: CustomVocabDeck[] = Array.isArray(progress.customVocabDecks)
    ? progress.customVocabDecks.slice(0, 25)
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
    dailyXp: toSafeInt(progress.dailyXp, 0, 100000, 0),
    dailyGoalXp: toSafeInt(progress.dailyGoalXp, 50, 1000, 150),
    dailyMissions: {
      dateIso: toSafeString(baseMissions.dateIso, 16, today),
      missions: baseMissions.missions.slice(0, 10),
    },
    unlockedLevels: safeUnlockedLevels,
    freeExploreUnlocked: false,
    moduleProgress: safeModuleProgress,
    masteredWordIds: safeMasteredWordIds,
    shadowedPhraseIds: safeShadowedPhraseIds,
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

  const baseDailyMissions = ensureTodayDailyMissions(
    cloudRaw.dailyMissions ?? local.dailyMissions,
    today,
    dailyXp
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
    dailyXp,
    dailyGoalXp: local.xp > 0 ? local.dailyGoalXp : (cloudRaw.dailyGoalXp ?? local.dailyGoalXp),
    dailyMissions: baseDailyMissions,
    unlockedLevels: normalizeSequentialUnlockedLevels(mergedTests),
    freeExploreUnlocked: false,
    moduleProgress: mergedModules,
    masteredWordIds: Array.from(
      new Set([...(cloudRaw.masteredWordIds ?? []), ...(local.masteredWordIds ?? [])])
    ).slice(0, 4000),
    shadowedPhraseIds: Array.from(
      new Set([...(cloudRaw.shadowedPhraseIds ?? []), ...(local.shadowedPhraseIds ?? [])])
    ).slice(0, 200),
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

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = toSafeString(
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
        displayName: safeDisplayName,
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const existing = snap.data();
  if (existing.displayName !== safeDisplayName || existing.photoUrl !== safePhotoUrl) {
    try {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        photoUrl: safePhotoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function loadAndSyncOnSignIn(
  user: User,
  localProgress: PlayerProgress
): Promise<{ progress: PlayerProgress; hasCloudDoc: boolean; snapshotSignature: string }> {
  await ensureUserProfile(user);

  const path = `learnerProgress/${user.uid}`;
  const ref = doc(db, 'learnerProgress', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const initialSanitized = sanitizeProgressForFirestore(user.uid, localProgress);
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
      progress: mergeLearnerProgress(localProgress, null),
      hasCloudDoc: true,
      snapshotSignature: JSON.stringify(initialSanitized),
    };
  }

  const cloudData = snap.data() as Partial<PlayerProgress>;
  const merged = mergeLearnerProgress(localProgress, cloudData);
  const sanitizedMerged = sanitizeProgressForFirestore(user.uid, merged);

  // Only write back if local progress enriched cloud data
  const cloudNormalized = sanitizeProgressForFirestore(
    user.uid,
    mergeLearnerProgress(createDefaultProgress(), cloudData)
  );
  const mergedSig = JSON.stringify(sanitizedMerged);
  const cloudSig = JSON.stringify(cloudNormalized);

  if (mergedSig !== cloudSig || cloudData.duckCoins === undefined) {
    const { ownerId: _ownerId, ...mutableFields } = sanitizedMerged;
    try {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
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
