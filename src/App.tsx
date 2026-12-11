/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ActiveGameStage } from './components/ActiveGameStage';
import { CareerMap } from './components/CareerMap';
import { CloudAccountViewModel } from './components/CloudAccountButton';
import { DuckShopView } from './components/DuckShopView';
import { PauseModal, RoundSummaryView } from './components/GameModals';
import { OxfordLibraryView } from './components/OxfordLibraryView';
import { ProgressAnalyticsModal } from './components/ProgressAnalyticsModal';
import { ConfettiVariant, ScreenConfettiOverlay } from './components/ScreenConfettiOverlay';
import { ShadowingStudioView } from './components/ShadowingStudioView';
import { TitleScreen } from './components/TitleScreen';
import { VocabDeckView } from './components/VocabDeckView';
import { VocabMiniGamesArena } from './components/VocabMiniGamesArena';
import { SKILL_META, TOPICS } from './data/curriculum';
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
  PeriodicTest,
  PlayerProgress,
  QuestionItem,
  SessionResult,
  SkillType,
  TopicModule,
  VocabItem,
  VocabMiniGameId,
} from './types/game';
import { audioEngine } from './utils/audioEngine';
import {
  ensureTodayDailyMissions,
  updateDailyMissionsOnVocabMaster,
} from './utils/dailyMissions';
import {
  getHighestUnlockedLevel,
  getLevelStageReadiness,
  SKILL_PASS_PERCENT,
} from './utils/progression';
import { auth } from './firebase';
import {
  loadAndSyncOnSignIn,
  persistProgressToCloud,
  sanitizeProgressForFirestore,
  signInWithGoogle,
  signOutFromCloud,
} from './utils/cloudProgress';
import {
  addCustomVocabDeck,
  applySessionOutcome,
  applyShadowingOutcome,
  applyVocabMiniGameOutcome,
  applyVocabSrsRating,
  claimMissionReward,
  createDefaultProgress,
  deleteCustomVocabDeck,
  getTodayIso,
  loadProgress,
  purchaseDuckShopItem,
  saveProgress,
  toggleEquipCosmeticItem,
  updateDailyGoalXp,
  VocabRecallRating,
} from './utils/storage';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [selectedLevel, setSelectedLevel] = useState<LevelId>(() => {
    const p = loadProgress();
    return getHighestUnlockedLevel(p.unlockedLevels);
  });

  const [activeTopic, setActiveTopic] = useState<TopicModule | null>(null);
  const [deckReturnScreen, setDeckReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [arenaInitialTopicId, setArenaInitialTopicId] = useState<string | undefined>(undefined);
  const [arenaInitialCustomId, setArenaInitialCustomId] = useState<string | undefined>(undefined);
  const [shadowingInitialTopicId, setShadowingInitialTopicId] = useState<string | undefined>(undefined);
  const [shadowingReturnScreen, setShadowingReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [shopReturnScreen, setShopReturnScreen] = useState<GameScreen>('CAREER_MAP');
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState<{
    key: number;
    variant: ConfettiVariant;
  } | null>(null);

  const [account, setAccount] = useState<CloudAccountViewModel | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const cloudUserRef = useRef<User | null>(null);
  const hasCloudDocRef = useRef(false);
  const lastSyncedSigRef = useRef('');
  const isHydratingCloudRef = useRef(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const formatCloudErrorVi = useCallback((err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('Quota exceeded') || raw.includes('resource-exhausted')) {
      return 'Đã đạt giới hạn lượt ghi miễn phí hôm nay (đặt lại vào ngày mai). Tiến độ vẫn được lưu trên máy.';
    }
    return 'Không thể đồng bộ đám mây lúc này. Dữ liệu vẫn được giữ an toàn trên máy.';
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        cloudUserRef.current = null;
        hasCloudDocRef.current = false;
        lastSyncedSigRef.current = '';
        setAccount(null);
        setAuthReady(true);
        return;
      }

      cloudUserRef.current = user;
      isHydratingCloudRef.current = true;
      setAccount({
        uid: user.uid,
        displayName: user.displayName || 'Học viên OfficeQuest',
        photoUrl: user.photoURL || '',
        email: user.email || '',
        syncStatus: 'syncing',
      });

      try {
        const res = await loadAndSyncOnSignIn(user, progressRef.current);
        hasCloudDocRef.current = res.hasCloudDoc;
        lastSyncedSigRef.current = res.snapshotSignature;
        saveProgress(res.progress);
        setProgress(res.progress);
        setSelectedLevel((curr) =>
          res.progress.unlockedLevels.includes(curr)
            ? curr
            : getHighestUnlockedLevel(res.progress.unlockedLevels)
        );
        setAccount((prev) =>
          prev && prev.uid === user.uid
            ? { ...prev, syncStatus: 'synced', errorMessage: undefined }
            : prev
        );
      } catch (err) {
        setAccount((prev) =>
          prev && prev.uid === user.uid
            ? { ...prev, syncStatus: 'error', errorMessage: formatCloudErrorVi(err) }
            : prev
        );
      } finally {
        isHydratingCloudRef.current = false;
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [formatCloudErrorVi]);

  // Debounced cloud sync whenever progress changes while signed in
  useEffect(() => {
    const user = cloudUserRef.current;
    if (!authReady || !user || isHydratingCloudRef.current) return;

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
  }, [progress, authReady, account?.uid, formatCloudErrorVi]);

  const handleSignInGoogle = useCallback(async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        console.error('Google Sign-In error:', err);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    const activeUser = cloudUserRef.current;
    if (activeUser) {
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
  }, []);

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

  const triggerScreenConfetti = useCallback((variant: ConfettiVariant) => {
    setConfettiBurst({
      key: Date.now() + Math.floor(Math.random() * 1000),
      variant,
    });
  }, []);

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
      const set = new Set(progress.masteredWordIds);
      const isAdding = !set.has(wordId);
      if (isAdding) {
        set.add(wordId);
      } else {
        set.delete(wordId);
      }

      const today = getTodayIso();
      const baseMissions = ensureTodayDailyMissions(
        progress.dailyMissions,
        today,
        progress.lastDailyResetDate === today ? progress.dailyXp : 0
      );
      const nextMissions = isAdding
        ? updateDailyMissionsOnVocabMaster(baseMissions, 1)
        : baseMissions;

      const updated: PlayerProgress = {
        ...progress,
        masteredWordIds: Array.from(set),
        dailyMissions: nextMissions,
      };
      saveProgress(updated);
      setProgress(updated);

      if (isAdding) {
        triggerScreenConfetti('word');
      }
    },
    [progress, triggerScreenConfetti]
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
        imageUrl: '/src/assets/images/lobby_card_challenge_1796618871468.jpg',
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
      const {
        updated,
        unlockedLevel,
        finalXpEarned,
        coinsEarned,
        xpBoostApplied,
      } = applySessionOutcome(progress, result);
      setProgress(updated);

      if (result.config.mode === 'skill_practice' && result.config.topicId) {
        const topic = TOPICS.find((t) => t.id === result.config.topicId);
        if (topic) {
          const requiredSkills = (
            ['vocabulary', 'listening', 'speaking', 'reading', 'writing'] as SkillType[]
          ).filter((sk) => topic.exercises[sk].length > 0);
          const prevDone = progress.moduleProgress[topic.id]?.completedSkills ?? [];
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
        newlyUnlockedLevel: unlockedLevel,
      });
      setIsPaused(false);
      setScreen('ROUND_SUMMARY');
    },
    [progress, triggerScreenConfetti]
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
      setScreen('SHADOWING_STUDIO');
    },
    []
  );

  const handleOpenShop = useCallback((returnTo: GameScreen = 'CAREER_MAP') => {
    setShopReturnScreen(returnTo);
    setScreen('DUCK_SHOP');
  }, []);

  const handleBuyShopItem = useCallback(
    (itemId: string) => {
      const res = purchaseDuckShopItem(progressRef.current, itemId);
      if (res.ok) {
        setProgress(res.updated);
        audioEngine.playVictory(true);
        triggerScreenConfetti('word');
      }
      return { ok: res.ok, reason: res.reason };
    },
    [triggerScreenConfetti]
  );

  const handleToggleEquipItem = useCallback((itemId: string) => {
    setProgress((prev) => toggleEquipCosmeticItem(prev, itemId));
  }, []);

  const handleCompleteShadowingDrill = useCallback(
    (drillId: string, scorePercent: number) => {
      const { updated, xpEarned, newlyMastered } = applyShadowingOutcome(
        progress,
        drillId,
        scorePercent
      );
      setProgress(updated);
      if (newlyMastered) {
        triggerScreenConfetti('word');
      }
      return { xpEarned };
    },
    [progress, triggerScreenConfetti]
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
      const next = applyVocabMiniGameOutcome(progress, params);
      setProgress(next);
      if (next.masteredWordIds.length > progress.masteredWordIds.length) {
        triggerScreenConfetti('word');
      }
    },
    [progress, triggerScreenConfetti]
  );

  const handleRateVocabSrs = useCallback(
    (wordId: string, rating: VocabRecallRating) => {
      const { updated, newlyMastered } = applyVocabSrsRating(progress, wordId, rating);
      setProgress(updated);
      if (newlyMastered) {
        triggerScreenConfetti('word');
      }
    },
    [progress, triggerScreenConfetti]
  );

  const handleCompleteRecallQuiz = useCallback(
    (wordOutcomes: { wordId: string; correct: boolean }[], xpEarned: number) => {
      const total = Math.max(1, wordOutcomes.length);
      const correctCount = wordOutcomes.filter((o) => o.correct).length;
      const scorePercent = Math.round((correctCount / total) * 100);
      const next = applyVocabMiniGameOutcome(progress, {
        gameId: 'boss_fight',
        xpEarned,
        scorePercent,
        wordOutcomes,
      });
      setProgress(next);
      if (next.masteredWordIds.length > progress.masteredWordIds.length) {
        triggerScreenConfetti('word');
      }
    },
    [progress, triggerScreenConfetti]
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
          imageUrl: '/src/assets/images/lobby_card_oxford_1796618870895.jpg',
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
              onSignIn={handleSignInGoogle}
              onSignOut={handleSignOutGoogle}
              onSyncNow={handleSyncNow}
              onStart={() => setScreen('CAREER_MAP')}
              onOpenVocabArena={() => handleOpenArena()}
              onOpenOxfordLibrary={() => setScreen('OXFORD_LIBRARY')}
              onOpenShadowing={() => handleOpenShadowing(undefined, 'TITLE_MENU')}
              onOpenShop={() => handleOpenShop('TITLE_MENU')}
              onOpenAnalytics={() => setShowAnalytics(true)}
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
              onSignIn={handleSignInGoogle}
              onSignOut={handleSignOutGoogle}
              onSyncNow={handleSyncNow}
              selectedLevel={selectedLevel}
              onSelectLevel={setSelectedLevel}
              onBackToTitle={() => {
                setProgress(loadProgress());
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
              onOpenShadowing={(topicId) => handleOpenShadowing(topicId, 'CAREER_MAP')}
              onOpenShop={() => handleOpenShop('CAREER_MAP')}
              onStartSkill={handleStartSkill}
              onStartPeriodicTest={handleStartPeriodicTest}
              onClaimMission={handleClaimMission}
              onOpenAnalytics={() => setShowAnalytics(true)}
            />
          </motion.div>
        )}

        {screen === 'DUCK_SHOP' && (
          <motion.div key="screen-shop" {...screenTransition}>
            <DuckShopView
              progress={progress}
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
              isPaused={isPaused}
              onToggleMute={handleToggleMute}
              onPause={() => setIsPaused(true)}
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
          onComplete={(doneKey) =>
            setConfettiBurst((curr) => (curr?.key === doneKey ? null : curr))
          }
        />
      )}
    </MotionConfig>
  );
}
