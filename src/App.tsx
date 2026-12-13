/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AlertCircle, Loader2, LogOut, NotebookPen, RefreshCw, Trash2 } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ActiveGameStage } from './components/ActiveGameStage';
import { CareerMap } from './components/CareerMap';
import { CloudAccountViewModel } from './components/CloudAccountButton';
import { DuckShopView } from './components/DuckShopView';
import { PauseModal, RoundSummaryView } from './components/GameModals';
import { GrammarStudioView } from './components/GrammarStudioView';
import { HeroOtterMascot } from './components/LobbyMascots';
import { LoginScreen } from './components/LoginScreen';
import { OtterOnboardingScreen } from './components/OtterOnboardingScreen';
import { OxfordLibraryView } from './components/OxfordLibraryView';
import { PlacementCheckView } from './components/PlacementCheckView';
import { ProgressAnalyticsModal } from './components/ProgressAnalyticsModal';
import {
  CelebrationBannerInfo,
  ConfettiVariant,
  ScreenConfettiOverlay,
} from './components/ScreenConfettiOverlay';
import { ShadowingStudioView } from './components/ShadowingStudioView';
import { SkillsLabView, StudioSkillTab } from './components/SkillsLabView';
import { SmartReviewView } from './components/SmartReviewView';
import { StudyNotebookDrawer } from './components/StudyNotebookDrawer';
import { TitleScreen } from './components/TitleScreen';
import { VocabDeckView } from './components/VocabDeckView';
import { VocabMiniGamesArena } from './components/VocabMiniGamesArena';
import { SKILL_META, TOPICS } from './data/curriculum';
import { GRAMMAR_LESSONS } from './data/grammarLessons';
import { SHADOWING_DRILLS } from './data/shadowingScripts';
import {
  OXFORD_FULL_TOPIC_MODULE,
  OXFORD_OFFICE_TOPIC_MODULES,
} from './data/oxford3000';
import {
  ActiveSessionConfig,
  CustomVocabDeck,
  GameScreen,
  GameThemeId,
  LevelId,
  MistakeRecord,
  OtterCharacterId,
  PeriodicTest,
  PlayerProgress,
  QuestionItem,
  SessionResult,
  SkillType,
  StudyNote,
  StudyNoteCategory,
  TopicModule,
  VocabItem,
  VocabMiniGameId,
} from './types/game';
import { audioEngine } from './utils/audioEngine';
import {
  getHighestUnlockedLevel,
  getLevelStageReadiness,
  SKILL_PASS_PERCENT,
} from './utils/progression';
import {
  buildQuickSprintSession,
  RecommendedNextStep,
} from './utils/recommendedNextStep';
import { auth } from './firebase';
import {
  completeLearnerOnboarding,
  deleteAllLearnerCloudData,
  loadAndSyncOnSignIn,
  persistProgressToCloud,
  sanitizeProgressForFirestore,
  signInWithGoogle,
  signOutFromCloud,
} from './utils/cloudProgress';
import {
  addCustomVocabDeck,
  addStudyNote,
  applyGrammarLessonOutcome,
  applyPlacementOutcome,
  applySessionOutcome,
  applyShadowingOutcome,
  applySkillStudioOutcome,
  applySmartReviewOutcome,
  applyVocabMiniGameOutcome,
  applyVocabSrsRating,
  claimMissionReward,
  createDefaultProgress,
  deleteCustomVocabDeck,
  deleteStudyNote,
  loadProgress,
  purchaseDuckShopItem,
  recordStudySeconds,
  removeMistakeRecord,
  resolveMistakeRecord,
  saveProgress,
  saveWordToSrsFromReader,
  setActiveStorageUid,
  toggleEquipCosmeticItem,
  toggleMasteredWordWithSrs,
  togglePinStudyNote,
  updateDailyGoalXp,
  updateStudyNote,
  upsertMistakeRecord,
  VocabRecallRating,
} from './utils/storage';

const AMBIENT_STUDY_SCREENS = new Set<GameScreen>([
  'VOCAB_DECK',
  'VOCAB_ARENA',
  'OXFORD_LIBRARY',
  'SHADOWING_STUDIO',
  'GRAMMAR_STUDIO',
  'SMART_REVIEW',
  'SKILLS_STUDIO',
  'PLACEMENT_CHECK',
]);

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => createDefaultProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [selectedLevel, setSelectedLevel] = useState<LevelId>('A1');

  const [activeTopic, setActiveTopic] = useState<TopicModule | null>(null);
  const [deckReturnScreen, setDeckReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [arenaInitialTopicId, setArenaInitialTopicId] = useState<string | undefined>(undefined);
  const [arenaInitialCustomId, setArenaInitialCustomId] = useState<string | undefined>(undefined);
  const [shadowingInitialTopicId, setShadowingInitialTopicId] = useState<string | undefined>(undefined);
  const [shadowingReturnScreen, setShadowingReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [grammarReturnScreen, setGrammarReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [shopReturnScreen, setShopReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [smartReviewReturnScreen, setSmartReviewReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [skillsStudioReturnScreen, setSkillsStudioReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [skillsStudioInitialSkill, setSkillsStudioInitialSkill] = useState<StudioSkillTab>('listening');
  const [placementReturnScreen, setPlacementReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showNotebook, setShowNotebook] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState<{
    key: number;
    variant: ConfettiVariant;
    banner?: CelebrationBannerInfo;
  } | null>(null);

  const [account, setAccount] = useState<CloudAccountViewModel | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isHydratingProfile, setIsHydratingProfile] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isCompletingOnboarding, setIsCompletingOnboarding] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [isResettingAccountData, setIsResettingAccountData] = useState(false);
  const [confirmErrorReset, setConfirmErrorReset] = useState(false);

  const cloudUserRef = useRef<User | null>(null);
  const hasCloudDocRef = useRef(false);
  const lastSyncedSigRef = useRef('');
  const isHydratingCloudRef = useRef(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const activeStudyStartRef = useRef<number | null>(null);
  const accumulatedStudyMsRef = useRef<number>(0);

  const isLearningAppReady =
    authReady &&
    !isHydratingProfile &&
    !profileLoadError &&
    Boolean(account) &&
    account?.onboardingCompleted === true;

  const isAmbientStudying =
    isLearningAppReady &&
    AMBIENT_STUDY_SCREENS.has(screen) &&
    !showAnalytics &&
    !isPaused;

  const consumeActiveStudySeconds = useCallback(
    (fallbackSec: number): number => {
      const now = Date.now();
      const runningMs =
        activeStudyStartRef.current !== null ? Math.max(0, now - activeStudyStartRef.current) : 0;
      const totalMs = accumulatedStudyMsRef.current + runningMs;
      accumulatedStudyMsRef.current = 0;
      activeStudyStartRef.current =
        AMBIENT_STUDY_SCREENS.has(screen) &&
        !showAnalytics &&
        !isPaused &&
        (typeof document === 'undefined' || document.visibilityState === 'visible')
          ? now
          : null;
      const sec = Math.round(totalMs / 1000);
      return sec >= 3 ? sec : fallbackSec;
    },
    [screen, showAnalytics, isPaused]
  );

  const flushAmbientStudySeconds = useCallback(() => {
    const now = Date.now();
    const runningMs =
      activeStudyStartRef.current !== null ? Math.max(0, now - activeStudyStartRef.current) : 0;
    const totalSec = Math.round((accumulatedStudyMsRef.current + runningMs) / 1000);
    accumulatedStudyMsRef.current = 0;
    activeStudyStartRef.current = null;
    if (totalSec >= 5) {
      setProgress((prev) => recordStudySeconds(prev, totalSec));
    }
  }, []);

  const formatCloudErrorVi = useCallback((err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('Quota exceeded') || raw.includes('resource-exhausted')) {
      return 'Đã đạt giới hạn lượt ghi miễn phí hôm nay (đặt lại vào ngày mai). Tiến độ vẫn được lưu trên máy.';
    }
    return 'Không thể đồng bộ đám mây lúc này. Dữ liệu vẫn được giữ an toàn trên máy.';
  }, []);

  const hydrateSignedInUser = useCallback(
    async (user: User) => {
      cloudUserRef.current = user;
      setActiveStorageUid(user.uid);
      isHydratingCloudRef.current = true;
      setIsHydratingProfile(true);
      setProfileLoadError(null);
      setAuthError(null);
      setOnboardingError(null);
      setAccount({
        uid: user.uid,
        displayName: user.displayName || 'Học viên OfficeQuest',
        photoUrl: user.photoURL || '',
        email: user.email || '',
        syncStatus: 'syncing',
      });

      try {
        // Load strictly this Google UID's isolated local cache (never previous user's memory state)
        const uidLocalProgress = loadProgress(user.uid);
        const res = await loadAndSyncOnSignIn(user, uidLocalProgress);
        if (cloudUserRef.current?.uid !== user.uid) return;
        hasCloudDocRef.current = res.hasCloudDoc;
        lastSyncedSigRef.current = res.snapshotSignature;
        saveProgress(res.progress, user.uid);
        setProgress(res.progress);
        setSelectedLevel(getHighestUnlockedLevel(res.progress.unlockedLevels));
        setAccount({
          uid: user.uid,
          displayName: res.profile.learnerName || res.profile.displayName,
          learnerName: res.profile.learnerName,
          otterCharacterId: res.profile.otterCharacterId,
          onboardingCompleted: res.profile.onboardingCompleted,
          photoUrl: res.profile.photoUrl || user.photoURL || '',
          email: user.email || '',
          syncStatus: 'synced',
          errorMessage: undefined,
        });
      } catch (err) {
        if (cloudUserRef.current?.uid !== user.uid) return;
        const msg = formatCloudErrorVi(err);
        setProfileLoadError(msg);
        setAccount((prev) =>
          prev && prev.uid === user.uid
            ? { ...prev, syncStatus: 'error', errorMessage: msg }
            : prev
        );
      } finally {
        if (cloudUserRef.current?.uid === user.uid) {
          isHydratingCloudRef.current = false;
          setIsHydratingProfile(false);
          setAuthReady(true);
        }
      }
    },
    [formatCloudErrorVi]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        cloudUserRef.current = null;
        setActiveStorageUid(null);
        hasCloudDocRef.current = false;
        lastSyncedSigRef.current = '';
        isHydratingCloudRef.current = false;
        setAccount(null);
        setProgress(createDefaultProgress());
        setSelectedLevel('A1');
        setActiveTopic(null);
        setActiveSession(null);
        setLastResult(null);
        setIsHydratingProfile(false);
        setProfileLoadError(null);
        setOnboardingError(null);
        setConfirmErrorReset(false);
        setIsResettingAccountData(false);
        setShowAnalytics(false);
        setShowNotebook(false);
        setIsPaused(false);
        setScreen('TITLE_MENU');
        setAuthReady(true);
        return;
      }

      await hydrateSignedInUser(user);
    });

    return () => unsubscribe();
  }, [hydrateSignedInUser]);

  // Debounced cloud sync whenever progress changes while signed in
  useEffect(() => {
    const user = cloudUserRef.current;
    if (
      !authReady ||
      !user ||
      isHydratingCloudRef.current ||
      !account?.onboardingCompleted
    ) {
      return;
    }

    const currentSig = JSON.stringify(sanitizeProgressForFirestore(user.uid, progress));
    if (currentSig === lastSyncedSigRef.current) return;

    const timer = window.setTimeout(async () => {
      const activeUser = cloudUserRef.current;
      if (!activeUser || isHydratingCloudRef.current) return;

      setAccount((prev) =>
        prev && prev.uid === activeUser.uid
          ? { ...prev, syncStatus: 'syncing', errorMessage: undefined }
          : prev
      );

      try {
        const res = await persistProgressToCloud(
          activeUser.uid,
          progressRef.current,
          hasCloudDocRef.current
        );
        hasCloudDocRef.current = true;
        lastSyncedSigRef.current = res.snapshotSignature;
        setAccount((prev) =>
          prev && prev.uid === activeUser.uid
            ? { ...prev, syncStatus: 'synced', errorMessage: undefined }
            : prev
        );
      } catch (err) {
        setAccount((prev) =>
          prev && prev.uid === activeUser.uid
            ? { ...prev, syncStatus: 'error', errorMessage: formatCloudErrorVi(err) }
            : prev
        );
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [progress, authReady, account?.uid, account?.onboardingCompleted, formatCloudErrorVi]);

  const handleSignInGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Trình duyệt đã chặn cửa sổ đăng nhập Google. Hãy cho phép popup rồi thử lại.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Không có kết nối mạng. Vui lòng kiểm tra Internet rồi thử lại.');
      } else if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        console.error('Google Sign-In error:', err);
        setAuthError('Đăng nhập Google không thành công lúc này. Vui lòng thử lại.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    const activeUser = cloudUserRef.current;
    if (activeUser && account?.onboardingCompleted) {
      const sig = JSON.stringify(
        sanitizeProgressForFirestore(activeUser.uid, progressRef.current)
      );
      if (sig !== lastSyncedSigRef.current) {
        try {
          await persistProgressToCloud(
            activeUser.uid,
            progressRef.current,
            hasCloudDocRef.current
          );
        } catch {
          // Best-effort flush before sign out
        }
      }
    }
    await signOutFromCloud();
  }, [account?.onboardingCompleted]);

  const handleRetryProfileHydration = useCallback(() => {
    const activeUser = cloudUserRef.current;
    if (!activeUser) return;
    setConfirmErrorReset(false);
    void hydrateSignedInUser(activeUser);
  }, [hydrateSignedInUser]);

  const handleResetAllAccountData = useCallback(async () => {
    const activeUser = cloudUserRef.current;
    if (!activeUser || isResettingAccountData) return;

    setIsResettingAccountData(true);
    isHydratingCloudRef.current = true;
    try {
      await deleteAllLearnerCloudData(activeUser);
      hasCloudDocRef.current = false;
      lastSyncedSigRef.current = '';
      setConfirmErrorReset(false);
      setProfileLoadError(null);
      await signOutFromCloud();
    } catch (err) {
      isHydratingCloudRef.current = false;
      const msg = formatCloudErrorVi(err);
      setProfileLoadError(msg);
      setAccount((prev) =>
        prev && prev.uid === activeUser.uid
          ? { ...prev, syncStatus: 'error', errorMessage: msg }
          : prev
      );
    } finally {
      setIsResettingAccountData(false);
    }
  }, [formatCloudErrorVi, isResettingAccountData]);

  const handleCompleteOnboarding = useCallback(
    async (payload: { learnerName: string; otterCharacterId: OtterCharacterId }) => {
      const activeUser = cloudUserRef.current;
      if (!activeUser) return;

      setIsCompletingOnboarding(true);
      setOnboardingError(null);
      try {
        const savedProfile = await completeLearnerOnboarding(activeUser, payload);
        setAccount((prev) =>
          prev && prev.uid === activeUser.uid
            ? {
                ...prev,
                displayName: savedProfile.learnerName || savedProfile.displayName,
                learnerName: savedProfile.learnerName,
                otterCharacterId: savedProfile.otterCharacterId,
                onboardingCompleted: true,
                syncStatus: 'synced',
                errorMessage: undefined,
              }
            : prev
        );
        setScreen('TITLE_MENU');
        audioEngine.playVictory(true);
        setConfettiBurst({
          key: Date.now() + Math.floor(Math.random() * 1000),
          variant: 'module',
          banner: {
            titleVi: `Chào mừng ${savedProfile.learnerName}!`,
            subtitleVi: 'Nhân vật rái cá đã sẵn sàng đồng hành cùng bạn từ hôm nay',
          },
        });
      } catch (err) {
        const msg =
          err instanceof Error && err.message && !err.message.startsWith('{')
            ? err.message
            : 'Không thể lưu hồ sơ học viên lúc này. Vui lòng thử lại.';
        setOnboardingError(msg);
      } finally {
        setIsCompletingOnboarding(false);
      }
    },
    []
  );

  const handleSyncNow = useCallback(async () => {
    const activeUser = cloudUserRef.current;
    if (!activeUser) return;
    setAccount((prev) =>
      prev && prev.uid === activeUser.uid
        ? { ...prev, syncStatus: 'syncing', errorMessage: undefined }
        : prev
    );
    try {
      const res = await persistProgressToCloud(
        activeUser.uid,
        progressRef.current,
        hasCloudDocRef.current
      );
      hasCloudDocRef.current = true;
      lastSyncedSigRef.current = res.snapshotSignature;
      setAccount((prev) =>
        prev && prev.uid === activeUser.uid
          ? { ...prev, syncStatus: 'synced', errorMessage: undefined }
          : prev
      );
    } catch (err) {
      setAccount((prev) =>
        prev && prev.uid === activeUser.uid
          ? { ...prev, syncStatus: 'error', errorMessage: formatCloudErrorVi(err) }
          : prev
      );
    }
  }, [formatCloudErrorVi]);

  const triggerScreenConfetti = useCallback(
    (variant: ConfettiVariant, banner?: CelebrationBannerInfo) => {
      setConfettiBurst({
        key: Date.now() + Math.floor(Math.random() * 1000),
        variant,
        banner,
      });
    },
    []
  );

  useEffect(() => {
    audioEngine.setMuted(progress.soundMuted);
  }, [progress.soundMuted]);

  useEffect(() => {
    const activeThemeId = progress.theme ?? 'game_lobby';
    document.documentElement.classList.toggle('dark', activeThemeId === 'night_study');
    document.documentElement.classList.toggle('theme-lobby', activeThemeId === 'game_lobby');
  }, [progress.theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);

  useEffect(() => {
    if (!isAmbientStudying) {
      flushAmbientStudySeconds();
      return;
    }

    if (document.visibilityState === 'visible') {
      activeStudyStartRef.current = Date.now();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (activeStudyStartRef.current !== null) {
          accumulatedStudyMsRef.current += Math.max(0, Date.now() - activeStudyStartRef.current);
          activeStudyStartRef.current = null;
        }
        const totalSec = Math.round(accumulatedStudyMsRef.current / 1000);
        if (totalSec >= 5) {
          accumulatedStudyMsRef.current = 0;
          setProgress((prev) => recordStudySeconds(prev, totalSec));
        }
      } else if (isAmbientStudying) {
        activeStudyStartRef.current = Date.now();
      }
    };

    const handlePageHide = () => {
      const runningMs =
        activeStudyStartRef.current !== null ? Math.max(0, Date.now() - activeStudyStartRef.current) : 0;
      const totalSec = Math.round((accumulatedStudyMsRef.current + runningMs) / 1000);
      accumulatedStudyMsRef.current = 0;
      activeStudyStartRef.current = null;
      if (totalSec >= 5) {
        const updated = recordStudySeconds(progressRef.current, totalSec);
        progressRef.current = updated;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      if (activeStudyStartRef.current !== null) {
        accumulatedStudyMsRef.current += Math.max(0, Date.now() - activeStudyStartRef.current);
        activeStudyStartRef.current = null;
      }
      const totalSec = Math.round(accumulatedStudyMsRef.current / 1000);
      if (totalSec >= 5) {
        accumulatedStudyMsRef.current = 0;
        setProgress((prev) => recordStudySeconds(prev, totalSec));
      }
    };
  }, [isAmbientStudying, flushAmbientStudySeconds]);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.soundMuted;
      audioEngine.setMuted(nextMuted);
      if (!nextMuted) audioEngine.playTap();
      const updated = { ...prev, soundMuted: nextMuted };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleSelectTheme = useCallback((theme: GameThemeId) => {
    setProgress((prev) => {
      const updated = { ...prev, theme };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleToggleMasteredWord = useCallback(
    (wordId: string) => {
      const { updated, isAdding } = toggleMasteredWordWithSrs(progressRef.current, wordId);
      setProgress(updated);

      if (isAdding) {
        triggerScreenConfetti('word');
      }
    },
    [triggerScreenConfetti]
  );

  const handleClaimMission = useCallback((missionId: string) => {
    setProgress((prev) => claimMissionReward(prev, missionId));
  }, []);

  const handleStartSkill = useCallback(
    (topic: TopicModule, skill: SkillType) => {
      if (!progress.unlockedLevels.includes(topic.levelId)) return;
      const questions = topic.exercises[skill];
      if (!questions || questions.length === 0) return;

      const startingHearts =
        (progress.activeBoosts?.extraHeartSessions ?? 0) > 0 ? 5 : 3;

      setActiveTopic(topic);
      setActiveSession({
        mode: 'skill_practice',
        levelId: topic.levelId,
        topicId: topic.id,
        skill,
        titleVi: topic.titleVi,
        subtitleVi: SKILL_META[skill].labelVi,
        imageUrl: topic.imageUrl,
        questions,
        passingScore: SKILL_PASS_PERCENT,
        startingHearts,
      });
      setSessionKey((k) => k + 1);
      setIsPaused(false);
      setScreen('PLAYING');
    },
    [progress.unlockedLevels, progress.activeBoosts?.extraHeartSessions]
  );

  const handleStartPeriodicTest = useCallback(
    (test: PeriodicTest) => {
      const readiness = getLevelStageReadiness(progress, test.levelId);
      if (!readiness.canTakePeriodicTest) return;

      setActiveTopic(null);
      setActiveSession({
        mode: 'periodic_test',
        levelId: test.levelId,
        testId: test.id,
        titleVi: test.titleVi,
        subtitleVi: test.subtitleVi,
        imageUrl: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
        questions: test.questions,
        timeLimitSec: test.timeLimitSec,
        passingScore: test.passingScore,
      });
      setSessionKey((k) => k + 1);
      setIsPaused(false);
      setScreen('PLAYING');
    },
    [progress]
  );

  const handleCompleteSession = useCallback(
    (result: SessionResult) => {
      const current = progressRef.current;
      const {
        updated,
        unlockedLevel,
        finalXpEarned,
        coinsEarned,
        xpBoostApplied,
        xpPolicyLabelVi,
      } = applySessionOutcome(current, result);
      setProgress(updated);

      const levelId = result.config.levelId;
      const prevReadiness = getLevelStageReadiness(current, levelId);
      const nextReadiness = getLevelStageReadiness(updated, levelId);
      const justMasteredAllTopicsInLevel =
        !prevReadiness.allTopicsCompleted && nextReadiness.allTopicsCompleted;
      const justGraduatedLevel =
        result.config.mode === 'periodic_test' &&
        result.passed &&
        (Boolean(unlockedLevel) || levelId === 'C1');

      if (justMasteredAllTopicsInLevel) {
        triggerScreenConfetti('fireworks', {
          titleVi: `Hoàn thành xuất sắc cấp độ ${levelId}!`,
          subtitleVi: `Bạn đã chinh phục 100% bài học chủ đề chặng ${levelId}`,
        });
        audioEngine.playLevelCompleteFireworks(0.38);
      } else if (justGraduatedLevel) {
        triggerScreenConfetti('fireworks', {
          titleVi: unlockedLevel
            ? `Thăng cấp ${unlockedLevel} thành công!`
            : `Chinh phục đỉnh cao ${levelId}!`,
          subtitleVi: unlockedLevel
            ? `Xuất sắc vượt ải ${levelId} và mở khóa chặng ${unlockedLevel}`
            : `Hoàn thành xuất sắc toàn bộ chặng ${levelId}`,
        });
        audioEngine.playLevelCompleteFireworks(0.38);
      } else if (result.config.mode === 'skill_practice' && result.config.topicId) {
        const topic = TOPICS.find((t) => t.id === result.config.topicId);
        if (topic) {
          const requiredSkills = (
            ['vocabulary', 'listening', 'speaking', 'reading', 'writing'] as SkillType[]
          ).filter((sk) => topic.exercises[sk].length > 0);
          const prevDone = current.moduleProgress[topic.id]?.completedSkills ?? [];
          const nextDone = updated.moduleProgress[topic.id]?.completedSkills ?? [];
          const wasFullBefore =
            requiredSkills.length > 0 &&
            requiredSkills.every((sk) => prevDone.includes(sk));
          const isFullNow =
            requiredSkills.length > 0 &&
            requiredSkills.every((sk) => nextDone.includes(sk));

          if (!wasFullBefore && isFullNow) {
            triggerScreenConfetti('module');
            audioEngine.playModuleComplete();
          }
        }
      }

      if (unlockedLevel) {
        setSelectedLevel(unlockedLevel);
      }
      setLastResult({
        ...result,
        xpEarned: finalXpEarned,
        coinsEarned,
        xpBoostApplied,
        xpPolicyLabelVi,
        newlyUnlockedLevel: unlockedLevel,
        levelLessonsMastered: justMasteredAllTopicsInLevel || justGraduatedLevel,
      });
      setIsPaused(false);
      setScreen('ROUND_SUMMARY');
    },
    [triggerScreenConfetti]
  );

  const handleReplaySession = useCallback(() => {
    if (!activeSession) return;
    setSessionKey((k) => k + 1);
    setIsPaused(false);
    setScreen('PLAYING');
  }, [activeSession]);

  const handleResetProgress = useCallback(() => {
    const fresh = {
      ...createDefaultProgress(),
      soundMuted: progress.soundMuted,
      theme: progress.theme,
    };
    saveProgress(fresh);
    setProgress(fresh);
    setSelectedLevel('A1');
    setShowAnalytics(false);
    const activeUser = cloudUserRef.current;
    if (activeUser) {
      void persistProgressToCloud(activeUser.uid, fresh, hasCloudDocRef.current)
        .then((res) => {
          hasCloudDocRef.current = true;
          lastSyncedSigRef.current = res.snapshotSignature;
        })
        .catch(() => {
          // Debounced sync effect / error handler will surface state if needed
        });
    }
  }, [progress.soundMuted, progress.theme]);

  const handleOpenArena = useCallback((topicId?: string, customDeckId?: string) => {
    setArenaInitialTopicId(topicId);
    setArenaInitialCustomId(customDeckId);
    setScreen('VOCAB_ARENA');
  }, []);

  const handleOpenShadowing = useCallback(
    (topicId?: string, returnTo: GameScreen = 'CAREER_MAP') => {
      setShadowingInitialTopicId(topicId);
      setShadowingReturnScreen(returnTo);
      setSkillsStudioInitialSkill('speaking');
      setSkillsStudioReturnScreen(returnTo);
      setScreen('SKILLS_STUDIO');
    },
    []
  );

  const handleOpenShop = useCallback((returnTo: GameScreen = 'CAREER_MAP') => {
    setShopReturnScreen(returnTo);
    setScreen('DUCK_SHOP');
  }, []);

  const handleOpenGrammar = useCallback((returnTo: GameScreen = 'CAREER_MAP') => {
    setGrammarReturnScreen(returnTo);
    setScreen('GRAMMAR_STUDIO');
  }, []);

  const handleOpenSmartReview = useCallback((returnTo: GameScreen = 'CAREER_MAP') => {
    setSmartReviewReturnScreen(returnTo);
    setScreen('SMART_REVIEW');
  }, []);

  const handleOpenSkillsStudio = useCallback(
    (
      skill: StudioSkillTab = 'listening',
      returnTo: GameScreen = 'CAREER_MAP'
    ) => {
      if (skill !== 'speaking') {
        setShadowingInitialTopicId(undefined);
      }
      setSkillsStudioInitialSkill(skill);
      setSkillsStudioReturnScreen(returnTo);
      setScreen('SKILLS_STUDIO');
    },
    []
  );

  const handleOpenPlacement = useCallback((returnTo: GameScreen = 'CAREER_MAP') => {
    setPlacementReturnScreen(returnTo);
    setScreen('PLACEMENT_CHECK');
  }, []);

  const handleStartQuickSprint = useCallback(
    (levelOverride?: LevelId) => {
      const sprintConfig = buildQuickSprintSession(
        progressRef.current,
        levelOverride ?? selectedLevel
      );
      if (sprintConfig.questions.length === 0) return;
      setActiveTopic(null);
      setActiveSession(sprintConfig);
      setSessionKey((k) => k + 1);
      setIsPaused(false);
      setScreen('PLAYING');
    },
    [selectedLevel]
  );

  const handleCompleteWarmup = useCallback(
    (params: {
      xpEarned: number;
      wordOutcomes: { wordId: string; correct: boolean }[];
      mistakeOutcomes: { mistakeId: string; correct: boolean }[];
      durationSec: number;
    }) => {
      const durationSec = consumeActiveStudySeconds(params.durationSec);
      const { updated, xpEarned, coinsEarned } = applySmartReviewOutcome(progressRef.current, {
        ...params,
        durationSec,
      });
      setProgress(updated);
      triggerScreenConfetti('word');
      return { xpEarned, coinsEarned };
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleResolveMistake = useCallback((mistakeId: string, correct: boolean) => {
    setProgress((prev) => resolveMistakeRecord(prev, mistakeId, correct));
  }, []);

  const handleDeleteMistake = useCallback((mistakeId: string) => {
    setProgress((prev) => removeMistakeRecord(prev, mistakeId));
  }, []);

  const handleSaveWordFromReader = useCallback((wordId: string) => {
    const res = saveWordToSrsFromReader(progressRef.current, wordId);
    setProgress(res.updated);
    return res.added;
  }, []);

  const handleRecordMistakeFromStudio = useCallback(
    (
      record: Omit<
        MistakeRecord,
        'wrongCount' | 'masteredStreak' | 'lastWrongIso' | 'nextReviewIso'
      >
    ) => {
      setProgress((prev) => upsertMistakeRecord(prev, record));
    },
    []
  );

  const handleCompleteSkillStudioLab = useCallback(
    (params: {
      labId: string;
      levelId: LevelId;
      skill: SkillType;
      scorePercent: number;
      durationSec: number;
    }) => {
      const durationSec = consumeActiveStudySeconds(params.durationSec);
      const res = applySkillStudioOutcome(progressRef.current, {
        ...params,
        durationSec,
      });
      setProgress(res.updated);
      if (res.newlyCompleted) {
        triggerScreenConfetti('module');
        audioEngine.playModuleComplete();
      }
      return {
        xpEarned: res.xpEarned,
        coinsEarned: res.coinsEarned,
        newlyCompleted: res.newlyCompleted,
      };
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleApplyPlacement = useCallback(
    (params: { levelId: LevelId; scorePercent: number; durationSec: number }) => {
      const durationSec = consumeActiveStudySeconds(params.durationSec);
      const res = applyPlacementOutcome(progressRef.current, {
        ...params,
        durationSec,
      });
      setProgress(res.updated);
      setSelectedLevel(res.effectiveLevel);
      if (!res.blockedByCooldown) {
        triggerScreenConfetti('fireworks', {
          titleVi: res.upgraded
            ? `Thăng cấp trình độ ${res.effectiveLevel}!`
            : `Xác nhận trình độ ${res.effectiveLevel}!`,
          subtitleVi: `Đã mở khóa sẵn lộ trình tới chặng ${res.effectiveLevel}`,
        });
        audioEngine.playLevelCompleteFireworks(0.2);
      }
      return {
        xpEarned: res.xpEarned,
        coinsEarned: res.coinsEarned,
        effectiveLevel: res.effectiveLevel,
        upgraded: res.upgraded,
        blockedByCooldown: res.blockedByCooldown,
      };
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleExecuteRecommendedStep = useCallback(
    (step: RecommendedNextStep, returnTo: GameScreen = 'CAREER_MAP') => {
      if (step.kind === 'placement_check') {
        handleOpenPlacement(returnTo);
        return;
      }
      if (step.kind === 'smart_review') {
        handleOpenSmartReview(returnTo);
        return;
      }
      if (step.kind === 'grammar_studio') {
        setSelectedLevel(step.levelId);
        handleOpenGrammar(returnTo);
        return;
      }
      if (step.kind === 'shadowing') {
        setSelectedLevel(step.levelId);
        handleOpenShadowing(step.topicId, returnTo);
        return;
      }
      if (step.kind === 'vocab_deck') {
        const targetTopic =
          (step.topicId ? TOPICS.find((t) => t.id === step.topicId) : undefined) ??
          TOPICS.find((t) => t.levelId === step.levelId);
        if (targetTopic) {
          setSelectedLevel(targetTopic.levelId);
          setActiveTopic(targetTopic);
          setDeckReturnScreen(returnTo);
          setScreen('VOCAB_DECK');
          return;
        }
        setScreen('OXFORD_LIBRARY');
        return;
      }
      if (step.kind === 'skills_studio') {
        setSelectedLevel(step.levelId);
        handleOpenSkillsStudio('reading', returnTo);
        return;
      }
      if (step.kind === 'quick_sprint') {
        handleStartQuickSprint(step.levelId);
        return;
      }
      if (step.kind === 'periodic_test') {
        setSelectedLevel(step.levelId);
        setScreen('CAREER_MAP');
        return;
      }
      if (step.kind === 'skill_practice' && step.topicId && step.skill) {
        const foundTopic = TOPICS.find((t) => t.id === step.topicId);
        if (foundTopic) {
          setSelectedLevel(foundTopic.levelId);
          handleStartSkill(foundTopic, step.skill);
          return;
        }
      }
      setScreen('CAREER_MAP');
    },
    [
      handleOpenGrammar,
      handleOpenPlacement,
      handleOpenShadowing,
      handleOpenSkillsStudio,
      handleOpenSmartReview,
      handleStartQuickSprint,
      handleStartSkill,
    ]
  );

  const handleCompleteGrammarLesson = useCallback(
    (lessonId: string, scorePercent: number) => {
      const current = progressRef.current;
      const durationSec = consumeActiveStudySeconds(45);
      const { updated, xpEarned, coinsEarned, newlyCompleted } =
        applyGrammarLessonOutcome(current, lessonId, scorePercent, durationSec);
      setProgress(updated);

      const lessonLevelId =
        GRAMMAR_LESSONS.find((g) => g.id === lessonId)?.levelId ?? 'A1';
      const prevReadiness = getLevelStageReadiness(current, lessonLevelId);
      const nextReadiness = getLevelStageReadiness(updated, lessonLevelId);
      const wasAllLevelGrammar =
        prevReadiness.grammarTotalCount > 0 &&
        prevReadiness.grammarCompletedCount >= prevReadiness.grammarTotalCount;
      const isAllLevelGrammar =
        nextReadiness.grammarTotalCount > 0 &&
        nextReadiness.grammarCompletedCount >= nextReadiness.grammarTotalCount;

      if (!wasAllLevelGrammar && isAllLevelGrammar) {
        triggerScreenConfetti('fireworks', {
          titleVi: nextReadiness.allTopicsCompleted
            ? `Hoàn thành xuất sắc toàn cấp ${lessonLevelId}!`
            : `Làm chủ 100% Ngữ pháp ${lessonLevelId}!`,
          subtitleVi: nextReadiness.allTopicsCompleted
            ? `Đã hoàn thành trọn vẹn Chủ đề & Ngữ pháp cấp độ ${lessonLevelId}`
            : `Hoàn thành xuất sắc ${nextReadiness.grammarTotalCount}/${nextReadiness.grammarTotalCount} bài Ngữ pháp chặng ${lessonLevelId}`,
        });
        audioEngine.playLevelCompleteFireworks(0.15);
      } else if (newlyCompleted) {
        triggerScreenConfetti('module');
        audioEngine.playModuleComplete();
      }
      return { xpEarned, coinsEarned, newlyCompleted };
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleBuyShopItem = useCallback(
    (itemId: string) => {
      const res = purchaseDuckShopItem(progressRef.current, itemId);
      if (res.ok) {
        setProgress(res.updated);
        audioEngine.playVictory(true);
        triggerScreenConfetti('word');
      }
      return { ok: res.ok, reason: res.reason, missingReqLabel: res.missingReqLabel };
    },
    [triggerScreenConfetti]
  );

  const handleToggleEquipItem = useCallback((itemId: string) => {
    setProgress((prev) => toggleEquipCosmeticItem(prev, itemId));
  }, []);

  const handleCompleteShadowingDrill = useCallback(
    (drillId: string, scorePercent: number) => {
      const current = progressRef.current;
      const durationSec = consumeActiveStudySeconds(25);
      const { updated, xpEarned, newlyMastered } = applyShadowingOutcome(
        current,
        drillId,
        scorePercent,
        durationSec
      );
      setProgress(updated);
      if (newlyMastered) {
        const drillLevelId =
          SHADOWING_DRILLS.find((d) => d.id === drillId)?.levelId ?? 'A1';
        const levelDrills = SHADOWING_DRILLS.filter((d) => d.levelId === drillLevelId);
        const prevShadowSet = new Set(current.shadowedPhraseIds ?? []);
        const nextShadowSet = new Set(updated.shadowedPhraseIds ?? []);
        const wasAllShadow =
          levelDrills.length > 0 && levelDrills.every((d) => prevShadowSet.has(d.id));
        const isAllShadow =
          levelDrills.length > 0 && levelDrills.every((d) => nextShadowSet.has(d.id));

        if (!wasAllShadow && isAllShadow) {
          triggerScreenConfetti('fireworks', {
            titleVi: `Hoàn thành xuất sắc Shadowing ${drillLevelId}!`,
            subtitleVi: `Đã làm chủ 100% bài luyện nói cấp độ ${drillLevelId}`,
          });
          audioEngine.playLevelCompleteFireworks(0.15);
        } else {
          triggerScreenConfetti('word');
        }
      }
      return { xpEarned };
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleSaveCustomDeck = useCallback((deck: CustomVocabDeck) => {
    setProgress((prev) => addCustomVocabDeck(prev, deck));
  }, []);

  const handleDeleteCustomDeck = useCallback((deckId: string) => {
    setProgress((prev) => deleteCustomVocabDeck(prev, deckId));
  }, []);

  const handleCompleteMiniGame = useCallback(
    (params: {
      gameId: VocabMiniGameId;
      xpEarned: number;
      scorePercent: number;
      wordOutcomes: { wordId: string; correct: boolean }[];
    }) => {
      const current = progressRef.current;
      const durationSec = consumeActiveStudySeconds(35);
      const next = applyVocabMiniGameOutcome(current, {
        ...params,
        durationSec,
        levelId: selectedLevel,
      });
      setProgress(next);
      if (next.masteredWordIds.length > current.masteredWordIds.length) {
        triggerScreenConfetti('word');
      }
    },
    [consumeActiveStudySeconds, selectedLevel, triggerScreenConfetti]
  );

  const handleRateVocabSrs = useCallback(
    (wordId: string, rating: VocabRecallRating) => {
      const durationSec = consumeActiveStudySeconds(8);
      const { updated, newlyMastered } = applyVocabSrsRating(
        progressRef.current,
        wordId,
        rating,
        durationSec
      );
      setProgress(updated);
      if (newlyMastered) {
        triggerScreenConfetti('word');
      }
    },
    [consumeActiveStudySeconds, triggerScreenConfetti]
  );

  const handleCompleteRecallQuiz = useCallback(
    (wordOutcomes: { wordId: string; correct: boolean }[], xpEarned: number) => {
      const current = progressRef.current;
      const durationSec = consumeActiveStudySeconds(40);
      const total = Math.max(1, wordOutcomes.length);
      const correctCount = wordOutcomes.filter((o) => o.correct).length;
      const scorePercent = Math.round((correctCount / total) * 100);
      const next = applyVocabMiniGameOutcome(current, {
        gameId: 'boss_fight',
        xpEarned,
        scorePercent,
        wordOutcomes,
        durationSec,
        levelId: activeTopic?.levelId ?? selectedLevel,
      });
      setProgress(next);
      if (next.masteredWordIds.length > current.masteredWordIds.length) {
        triggerScreenConfetti('word');
      }
    },
    [consumeActiveStudySeconds, activeTopic?.levelId, selectedLevel, triggerScreenConfetti]
  );

  const handleReviewMissedQuestions = useCallback(
    (questions: QuestionItem[]) => {
      if (!questions.length || !lastResult) return;
      setActiveSession({
        mode: 'skill_practice',
        levelId: lastResult.config.levelId,
        topicId: lastResult.config.topicId,
        skill: lastResult.config.skill,
        titleVi: `Ôn lại lỗi sai · ${lastResult.config.titleVi}`,
        subtitleVi: `${questions.length} câu cần củng cố`,
        imageUrl: lastResult.config.imageUrl,
        questions,
        passingScore: SKILL_PASS_PERCENT,
        isMistakeReview: true,
      });
      setSessionKey((k) => k + 1);
      setIsPaused(false);
      setScreen('PLAYING');
    },
    [lastResult]
  );

  const handleUpdateDailyGoal = useCallback((goalXp: number) => {
    setProgress((prev) => updateDailyGoalXp(prev, goalXp));
  }, []);

  const handleAddStudyNote = useCallback(
    (input: {
      title: string;
      content: string;
      category: StudyNoteCategory;
      levelId?: LevelId;
      sourceContext?: string;
      pinned?: boolean;
    }) => {
      setProgress((prev) => addStudyNote(prev, input));
    },
    []
  );

  const handleUpdateStudyNote = useCallback(
    (
      noteId: string,
      patch: Partial<Pick<StudyNote, 'title' | 'content' | 'category' | 'levelId' | 'pinned'>>
    ) => {
      setProgress((prev) => updateStudyNote(prev, noteId, patch));
    },
    []
  );

  const handleTogglePinStudyNote = useCallback((noteId: string) => {
    setProgress((prev) => togglePinStudyNote(prev, noteId));
  }, []);

  const handleDeleteStudyNote = useCallback((noteId: string) => {
    setProgress((prev) => deleteStudyNote(prev, noteId));
  }, []);

  // Global Alt+N keyboard shortcut to open/close Study Notebook from anywhere
  useEffect(() => {
    if (!isLearningAppReady) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        audioEngine.playTap();
        setShowNotebook((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLearningAppReady]);

  const currentNoteContext = useMemo(() => {
    if (screen === 'PLAYING' && activeSession) {
      return `${activeSession.levelId} · ${activeSession.titleVi}`;
    }
    if (screen === 'VOCAB_DECK' && activeTopic) {
      return `Thẻ từ vựng · ${activeTopic.titleVi}`;
    }
    if (screen === 'GRAMMAR_STUDIO') return `Phòng Ngữ pháp · ${selectedLevel}`;
    if (screen === 'SKILLS_STUDIO') return `Phòng 4 Kỹ năng · ${selectedLevel}`;
    if (screen === 'SMART_REVIEW') return 'Ôn tập Thông minh';
    if (screen === 'VOCAB_ARENA') return 'Đấu trường Từ vựng';
    if (screen === 'OXFORD_LIBRARY') return 'Thư viện Oxford 3000';
    if (screen === 'PLACEMENT_CHECK') return 'Kiểm tra Xếp lớp';
    if (screen === 'CAREER_MAP') return `Lộ trình ${selectedLevel}`;
    return 'OfficeQuest Studio';
  }, [screen, activeSession, activeTopic, selectedLevel]);

  const currentNoteLevel: LevelId = useMemo(() => {
    if (screen === 'PLAYING' && activeSession) return activeSession.levelId;
    if (screen === 'VOCAB_DECK' && activeTopic) return activeTopic.levelId;
    return selectedLevel;
  }, [screen, activeSession, activeTopic, selectedLevel]);

  const elevateNotebookFab =
    screen === 'PLAYING' ||
    screen === 'SMART_REVIEW' ||
    screen === 'VOCAB_DECK' ||
    screen === 'GRAMMAR_STUDIO' ||
    screen === 'SKILLS_STUDIO' ||
    screen === 'VOCAB_ARENA';

  const handleOpenCustomOrTopicDeck = useCallback(
    (deckTitle: string, vocab: VocabItem[], returnTo: GameScreen = 'VOCAB_ARENA') => {
      const knownTopics: TopicModule[] = [
        ...TOPICS,
        ...OXFORD_OFFICE_TOPIC_MODULES,
        OXFORD_FULL_TOPIC_MODULE,
      ];
      const matchedTopic = knownTopics.find(
        (t) =>
          t.vocab.length === vocab.length &&
          t.vocab.every((v, idx) => vocab[idx]?.id === v.id)
      );
      if (matchedTopic) {
        setActiveTopic(matchedTopic);
      } else {
        setActiveTopic({
          id: `custom_view_${Date.now()}`,
          levelId: 'A1',
          titleVi: deckTitle,
          titleEn: 'Vocabulary Deck',
          subtitleVi: `${vocab.length} từ vựng`,
          roleTitleVi: 'Sổ tay Từ vựng',
          imageUrl: '/src/assets/images/otter_study_library_1797083417738.jpg',
          vocab,
          exercises: {
            vocabulary: [],
            listening: [],
            speaking: [],
            reading: [],
            writing: [],
          },
        });
      }
      setDeckReturnScreen(returnTo);
      setScreen('VOCAB_DECK');
    },
    []
  );

  const activeTheme = progress.theme ?? 'game_lobby';

  const screenTransition = {
    initial: { opacity: 0, y: 10, scale: 0.992 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -8, scale: 0.992 },
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
  };

  const isDarkTheme = activeTheme === 'night_study';

  if (!authReady || isHydratingProfile) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className={`min-h-screen w-full flex flex-col items-center justify-center px-4 text-center ${
            isDarkTheme ? 'bg-night-desk text-[#F2EFFA]' : 'bg-lobby-lavender text-[#181424]'
          }`}
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="mb-3"
          >
            <HeroOtterMascot className="w-28 h-24" />
          </motion.div>
          <div
            className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl border-[2.5px] font-cartoon text-sm sm:text-base font-bold ${
              isDarkTheme
                ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_5px_0_#0D0C18]'
                : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_5px_0_#181424]'
            }`}
          >
            <Loader2 className="w-4 h-4 animate-spin text-[#178A52] dark:text-[#52E09A]" />
            <span>
              {authReady ? 'Đang đồng bộ hồ sơ học tập...' : 'Đang khởi động OfficeQuest...'}
            </span>
          </div>
        </div>
      </MotionConfig>
    );
  }

  if (!account) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginScreen
          themeId={activeTheme}
          isSigningIn={isSigningIn}
          authError={authError}
          onSignIn={handleSignInGoogle}
          onSelectTheme={handleSelectTheme}
        />
      </MotionConfig>
    );
  }

  if (profileLoadError) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className={`min-h-screen w-full flex items-center justify-center px-4 ${
            isDarkTheme ? 'bg-night-desk text-[#F2EFFA]' : 'bg-lobby-lavender text-[#181424]'
          }`}
        >
          <div
            className={`w-full max-w-md rounded-3xl border-[3px] p-6 text-center space-y-4 ${
              isDarkTheme
                ? 'bg-[#292B48] border-[#4E517A] shadow-[0_8px_0_#0D0C18]'
                : 'bg-[#F6F1E5] border-[#181424] shadow-[0_8px_0_#181424]'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FCEBED] border-2 border-[#181424] text-[#9E1C35] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-cartoon text-xl font-bold">Không thể tải hồ sơ học viên</h1>
              <p className={`text-sm ${isDarkTheme ? 'text-[#C9C3E6]' : 'text-[#4E486B]'}`}>
                {profileLoadError}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isResettingAccountData}
                onClick={() => {
                  audioEngine.playTap();
                  handleRetryProfileHydration();
                }}
                className="btn-game-3d w-full sm:flex-1 min-h-[44px] px-4 rounded-xl bg-[#52E09A] hover:bg-[#3FD088] text-[#0E2419] border-2 border-[#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Thử tải lại</span>
              </button>
              <button
                type="button"
                disabled={isResettingAccountData}
                onClick={() => {
                  audioEngine.playTap();
                  void handleSignOutGoogle();
                }}
                className="btn-game-3d w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#F8D3DA] hover:bg-[#F5BFC9] text-[#6B1525] border-2 border-[#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>

            <div
              className={`pt-3 border-t ${
                isDarkTheme ? 'border-[#4E517A]/60' : 'border-[#181424]/15'
              }`}
            >
              {!confirmErrorReset ? (
                <button
                  type="button"
                  disabled={isResettingAccountData}
                  onClick={() => {
                    audioEngine.playTap();
                    setConfirmErrorReset(true);
                  }}
                  className={`w-full min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${
                    isDarkTheme
                      ? 'text-[#FF9AA8] hover:bg-[#4E2331]/70'
                      : 'text-[#9E1C35] hover:bg-[#FCEBED]'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa toàn bộ dữ liệu học viên &amp; đăng nhập lại từ đầu</span>
                </button>
              ) : (
                <div
                  className={`rounded-2xl p-3 space-y-2.5 border text-left ${
                    isDarkTheme
                      ? 'bg-[#3C1E2A] border-[#D94E67]/50 text-[#FDEAF0]'
                      : 'bg-[#FCEBED] border-[#D94E67]/50 text-[#6B1525]'
                  }`}
                >
                  <p className="text-xs font-semibold leading-relaxed">
                    Thao tác này sẽ xóa toàn bộ hồ sơ, nhân vật rái cá và tiến độ học trên Firestore lẫn trên máy, rồi đăng xuất để bạn bắt đầu mới hoàn toàn.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isResettingAccountData}
                      onClick={() => {
                        audioEngine.playTap();
                        setConfirmErrorReset(false);
                      }}
                      className={`flex-1 min-h-[38px] px-3 rounded-xl text-xs font-bold border-2 cursor-pointer disabled:opacity-60 ${
                        isDarkTheme
                          ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA]'
                          : 'bg-white border-[#181424]/40 text-[#181424]'
                      }`}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={isResettingAccountData}
                      onClick={() => {
                        audioEngine.playTap();
                        void handleResetAllAccountData();
                      }}
                      className="btn-game-3d flex-1 min-h-[38px] px-3 rounded-xl text-xs font-bold bg-[#D94E67] hover:bg-[#C23B54] text-white border-2 border-[#181424] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {isResettingAccountData ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isResettingAccountData ? 'Đang xóa...' : 'Xác nhận xóa hết'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </MotionConfig>
    );
  }

  if (!account.onboardingCompleted) {
    return (
      <MotionConfig reducedMotion="user">
        <OtterOnboardingScreen
          themeId={activeTheme}
          suggestedName={account.displayName}
          accountEmail={account.email}
          isSubmitting={isCompletingOnboarding}
          errorMessage={onboardingError}
          onComplete={(payload) => {
            void handleCompleteOnboarding(payload);
          }}
          onSignOut={() => {
            void handleSignOutGoogle();
          }}
          onSelectTheme={handleSelectTheme}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {screen === 'TITLE_MENU' && (
          <motion.div key="screen-title" {...screenTransition}>
            <TitleScreen
              progress={progress}
              account={account}
              authReady={authReady}
              isSigningIn={isSigningIn}
              isResettingData={isResettingAccountData}
              onSignIn={handleSignInGoogle}
              onSignOut={handleSignOutGoogle}
              onSyncNow={handleSyncNow}
              onResetAllData={() => {
                void handleResetAllAccountData();
              }}
              onStart={() => setScreen('CAREER_MAP')}
              onOpenVocabArena={() => handleOpenArena()}
              onOpenOxfordLibrary={() => setScreen('OXFORD_LIBRARY')}
              onOpenGrammar={() => handleOpenGrammar('TITLE_MENU')}
              onOpenSmartReview={() => handleOpenSmartReview('TITLE_MENU')}
              onOpenSkillsStudio={(skill) => handleOpenSkillsStudio(skill, 'TITLE_MENU')}
              onOpenPlacement={() => handleOpenPlacement('TITLE_MENU')}
              onLaunchRecommended={(step) => handleExecuteRecommendedStep(step, 'TITLE_MENU')}
              onOpenShop={() => handleOpenShop('TITLE_MENU')}
              onOpenAnalytics={() => {
                flushAmbientStudySeconds();
                setShowAnalytics(true);
              }}
              onUpdateDailyGoal={handleUpdateDailyGoal}
              onToggleMute={handleToggleMute}
              onSelectTheme={handleSelectTheme}
            />
          </motion.div>
        )}

        {screen === 'CAREER_MAP' && (
          <motion.div key="screen-map" {...screenTransition}>
            <CareerMap
              progress={progress}
              account={account}
              authReady={authReady}
              isSigningIn={isSigningIn}
              isResettingData={isResettingAccountData}
              onSignIn={handleSignInGoogle}
              onSignOut={handleSignOutGoogle}
              onSyncNow={handleSyncNow}
              onResetAllData={() => {
                void handleResetAllAccountData();
              }}
              selectedLevel={selectedLevel}
              onSelectLevel={setSelectedLevel}
              onBackToTitle={() => {
                setScreen('TITLE_MENU');
              }}
              onToggleMute={handleToggleMute}
              onSelectTheme={handleSelectTheme}
              onOpenVocabDeck={(topic) => {
                if (
                  topic.id !== 'srs_review_today' &&
                  !progress.unlockedLevels.includes(topic.levelId)
                ) {
                  return;
                }
                setActiveTopic(topic);
                setDeckReturnScreen('CAREER_MAP');
                setScreen('VOCAB_DECK');
              }}
              onOpenVocabArena={(topicId) => handleOpenArena(topicId)}
              onOpenOxfordLibrary={() => setScreen('OXFORD_LIBRARY')}
              onOpenGrammar={() => handleOpenGrammar('CAREER_MAP')}
              onOpenShadowing={(topicId) => handleOpenShadowing(topicId, 'CAREER_MAP')}
              onOpenSmartReview={() => handleOpenSmartReview('CAREER_MAP')}
              onOpenSkillsStudio={(skill) => handleOpenSkillsStudio(skill, 'CAREER_MAP')}
              onOpenPlacement={() => handleOpenPlacement('CAREER_MAP')}
              onStartQuickSprint={() => handleStartQuickSprint(selectedLevel)}
              onLaunchRecommended={(step) => handleExecuteRecommendedStep(step, 'CAREER_MAP')}
              onOpenShop={() => handleOpenShop('CAREER_MAP')}
              onStartSkill={handleStartSkill}
              onStartPeriodicTest={handleStartPeriodicTest}
              onClaimMission={handleClaimMission}
              onToggleMastered={handleToggleMasteredWord}
              onOpenAnalytics={() => {
                flushAmbientStudySeconds();
                setShowAnalytics(true);
              }}
            />
          </motion.div>
        )}

        {screen === 'SMART_REVIEW' && (
          <motion.div key="screen-smart-review" {...screenTransition}>
            <SmartReviewView
              progress={progress}
              onBack={() => setScreen(smartReviewReturnScreen)}
              onToggleMute={handleToggleMute}
              onCompleteWarmup={handleCompleteWarmup}
              onResolveMistake={handleResolveMistake}
              onDeleteMistake={handleDeleteMistake}
            />
          </motion.div>
        )}

        {screen === 'SKILLS_STUDIO' && (
          <motion.div key="screen-skills-studio" {...screenTransition}>
            <SkillsLabView
              progress={progress}
              initialLevel={selectedLevel}
              initialSkill={skillsStudioInitialSkill}
              initialTopicId={shadowingInitialTopicId}
              onBack={() => setScreen(skillsStudioReturnScreen)}
              onToggleMute={handleToggleMute}
              onSaveWordToSrs={handleSaveWordFromReader}
              onRecordMistake={handleRecordMistakeFromStudio}
              onCompleteLab={handleCompleteSkillStudioLab}
              onCompleteShadowingDrill={handleCompleteShadowingDrill}
            />
          </motion.div>
        )}

        {screen === 'PLACEMENT_CHECK' && (
          <motion.div key="screen-placement" {...screenTransition}>
            <PlacementCheckView
              progress={progress}
              onBack={() => setScreen(placementReturnScreen)}
              onToggleMute={handleToggleMute}
              onApplyPlacement={handleApplyPlacement}
            />
          </motion.div>
        )}

        {screen === 'DUCK_SHOP' && (
          <motion.div key="screen-shop" {...screenTransition}>
            <DuckShopView
              progress={progress}
              characterId={account.otterCharacterId}
              onBack={() => setScreen(shopReturnScreen)}
              onBuyItem={handleBuyShopItem}
              onToggleEquip={handleToggleEquipItem}
              onToggleMute={handleToggleMute}
              onGoEarnXp={() => setScreen('CAREER_MAP')}
            />
          </motion.div>
        )}

        {screen === 'SHADOWING_STUDIO' && (
          <motion.div key="screen-shadowing" {...screenTransition}>
            <ShadowingStudioView
              progress={progress}
              initialLevel={selectedLevel}
              initialTopicId={shadowingInitialTopicId}
              onBack={() => setScreen(shadowingReturnScreen)}
              onToggleMute={handleToggleMute}
              onCompleteDrill={handleCompleteShadowingDrill}
            />
          </motion.div>
        )}

        {screen === 'GRAMMAR_STUDIO' && (
          <motion.div key="screen-grammar" {...screenTransition}>
            <GrammarStudioView
              progress={progress}
              initialLevel={selectedLevel}
              onBack={() => setScreen(grammarReturnScreen)}
              onToggleMute={handleToggleMute}
              onCompleteLesson={handleCompleteGrammarLesson}
            />
          </motion.div>
        )}

        {screen === 'OXFORD_LIBRARY' && (
          <motion.div key="screen-oxford" {...screenTransition}>
            <OxfordLibraryView
              progress={progress}
              onBackToMap={() => setScreen('CAREER_MAP')}
              onBackToTitle={() => setScreen('TITLE_MENU')}
              onToggleMute={handleToggleMute}
              onToggleMastered={handleToggleMasteredWord}
              onRateWord={handleRateVocabSrs}
              onOpenTopicDeck={(topic) => {
                setActiveTopic(topic);
                setDeckReturnScreen('OXFORD_LIBRARY');
                setScreen('VOCAB_DECK');
              }}
              onOpenCustomDeck={(title, vocab) =>
                handleOpenCustomOrTopicDeck(title, vocab, 'OXFORD_LIBRARY')
              }
              onOpenArena={(topicId) => handleOpenArena(topicId)}
            />
          </motion.div>
        )}

        {screen === 'VOCAB_DECK' && activeTopic && (
          <motion.div key={`screen-deck-${activeTopic.id}`} {...screenTransition}>
            <VocabDeckView
              topic={activeTopic}
              themeId={activeTheme}
              masteredWordIds={progress.masteredWordIds}
              vocabSrs={progress.vocabSrs}
              onToggleMastered={handleToggleMasteredWord}
              onRateWord={handleRateVocabSrs}
              onCompleteRecallQuiz={handleCompleteRecallQuiz}
              onBack={() => setScreen(deckReturnScreen)}
              onOpenMiniGames={() =>
                handleOpenArena(
                  TOPICS.some((t) => t.id === activeTopic.id) ||
                    activeTopic.id.startsWith('ox_') ||
                    activeTopic.id === 'srs_review_today'
                    ? activeTopic.id === 'srs_review_today'
                      ? 'srs_due'
                      : activeTopic.id
                    : undefined
                )
              }
              onStartVocabChallenge={() => handleStartSkill(activeTopic, 'vocabulary')}
            />
          </motion.div>
        )}

        {screen === 'VOCAB_ARENA' && (
          <motion.div key="screen-arena" {...screenTransition}>
            <VocabMiniGamesArena
              progress={progress}
              initialTopicId={arenaInitialTopicId}
              initialCustomDeckId={arenaInitialCustomId}
              onBackToMap={() => setScreen('CAREER_MAP')}
              onBackToTitle={() => setScreen('TITLE_MENU')}
              onOpenOxfordLibrary={() => setScreen('OXFORD_LIBRARY')}
              onToggleMute={handleToggleMute}
              onOpenVocabDeck={(title, vocab) =>
                handleOpenCustomOrTopicDeck(title, vocab, 'VOCAB_ARENA')
              }
              onSaveCustomDeck={handleSaveCustomDeck}
              onDeleteCustomDeck={handleDeleteCustomDeck}
              onCompleteMiniGame={handleCompleteMiniGame}
            />
          </motion.div>
        )}

        {screen === 'PLAYING' && activeSession && (
          <motion.div key={`screen-play-${sessionKey}`} {...screenTransition}>
            <ActiveGameStage
              key={`${activeSession.titleVi}_${sessionKey}`}
              config={activeSession}
              themeId={activeTheme}
              soundMuted={progress.soundMuted}
              isPaused={isPaused || showNotebook}
              mistakeNotebook={progress.mistakeNotebook ?? []}
              topicVocab={activeTopic?.vocab ?? []}
              onToggleMute={handleToggleMute}
              onPause={() => setIsPaused(true)}
              onResolveRecoveryMistake={handleResolveMistake}
              onOpenVocabReview={
                activeTopic
                  ? () => {
                      audioEngine.stopSpeech();
                      setIsPaused(false);
                      setDeckReturnScreen('CAREER_MAP');
                      setScreen('VOCAB_DECK');
                    }
                  : undefined
              }
              onComplete={handleCompleteSession}
            />
          </motion.div>
        )}

        {screen === 'ROUND_SUMMARY' && lastResult && (
          <motion.div key="screen-summary" {...screenTransition}>
            <RoundSummaryView
              themeId={activeTheme}
              result={lastResult}
              onReplay={handleReplaySession}
              onReviewMissed={handleReviewMissedQuestions}
              onOpenShop={() => handleOpenShop('CAREER_MAP')}
              onBackToMap={() => setScreen('CAREER_MAP')}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {screen === 'PLAYING' && isPaused && (
          <motion.div
            key="modal-pause"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            <PauseModal
              themeId={activeTheme}
              soundMuted={progress.soundMuted}
              onResume={() => setIsPaused(false)}
              onToggleMute={handleToggleMute}
              onRestart={handleReplaySession}
              onExitToMap={() => {
                audioEngine.stopSpeech();
                setIsPaused(false);
                setScreen('CAREER_MAP');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAnalytics && (
          <motion.div
            key="modal-analytics"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            <ProgressAnalyticsModal
              progress={progress}
              onClose={() => setShowAnalytics(false)}
              onResetProgress={handleResetProgress}
              onUpdateDailyGoal={handleUpdateDailyGoal}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {confettiBurst && (
        <ScreenConfettiOverlay
          key={confettiBurst.key}
          burstKey={confettiBurst.key}
          variant={confettiBurst.variant}
          banner={confettiBurst.banner}
          onComplete={(doneKey) =>
            setConfettiBurst((curr) => (curr?.key === doneKey ? null : curr))
          }
        />
      )}

      {/* Quick-Access Floating Study Notebook Button (dock-safe position) */}
      <AnimatePresence>
        {!showNotebook && !showAnalytics && !isPaused && (
          <motion.button
            key="floating-study-notebook-fab"
            type="button"
            initial={{ opacity: 0, scale: 0.78, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.82, y: 14 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.8 }}
            onClick={() => {
              audioEngine.playTap();
              setShowNotebook(true);
            }}
            title="Mở Sổ ghi chép học tập (Alt+N)"
            aria-label="Mở Sổ ghi chép học tập"
            className={`fixed z-40 right-3 sm:right-5 transition-[bottom,background-color] duration-200 min-h-[44px] px-3 sm:px-3.5 rounded-2xl bg-[#FFCA58] hover:bg-[#FFD77A] text-[#181424] border-[2.5px] border-[#181424] shadow-[0_4px_0_#181424,0_8px_20px_rgba(12,10,24,0.28)] flex items-center gap-2 font-cartoon text-xs sm:text-sm font-bold cursor-pointer ${
              elevateNotebookFab ? 'bottom-24 sm:bottom-24' : 'bottom-5 sm:bottom-6'
            }`}
          >
            <NotebookPen className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Sổ ghi chép</span>
            {(progress.studyNotes?.length ?? 0) > 0 && (
              <span className="font-mono-num text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#221E43] text-[#52E09A] leading-none">
                {progress.studyNotes?.length}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      <StudyNotebookDrawer
        isOpen={showNotebook}
        onClose={() => setShowNotebook(false)}
        notes={progress.studyNotes ?? []}
        themeId={activeTheme}
        defaultLevelId={currentNoteLevel}
        currentContextLabel={currentNoteContext}
        isCloudSignedIn={Boolean(account)}
        onAddNote={handleAddStudyNote}
        onUpdateNote={handleUpdateStudyNote}
        onTogglePinNote={handleTogglePinStudyNote}
        onDeleteNote={handleDeleteStudyNote}
      />
    </MotionConfig>
  );
}
