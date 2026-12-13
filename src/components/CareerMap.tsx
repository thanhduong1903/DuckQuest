import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  ListChecks,
  Lock,
  Mic,
  Moon,
  PenTool,
  Play,
  Search,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { LEVELS, PERIODIC_TESTS, SKILL_META, TOPICS } from '../data/curriculum';
import { getEquippedTitleLabel, getFrameStyleClasses } from '../data/duckShopCatalog';
import { GRAMMAR_LESSONS, getGrammarLessonsByLevel } from '../data/grammarLessons';
import { OFFICE_TOPICS_META, OXFORD_3000_VOCAB } from '../data/oxford3000';
import { SHADOWING_DRILLS } from '../data/shadowingScripts';
import { getTotalSkillStudioCount } from '../data/skillsStudioData';
import {
  getAllKnownVocab,
  getDueVocabItems,
  getWeakVocabItems,
} from '../utils/vocabGamesEngine';
import {
  DailyMission,
  GameThemeId,
  LevelId,
  PeriodicTest,
  PlayerProgress,
  SkillType,
  TopicModule,
} from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { ensureTodayDailyMissions } from '../utils/dailyMissions';
import { GAME_THEMES, getCareerRank } from '../utils/gameTheme';
import {
  EXAM_FOUR_SKILLS,
  EXAM_MIN_SKILL_PERCENT,
  STAGE_TOPICS_REQUIRED,
  getHighestUnlockedLevel,
  getLevelStageReadiness,
  getPrevLevelInSequence,
  SKILL_PASS_PERCENT,
} from '../utils/progression';
import {
  getRecommendedNextStep,
  RecommendedNextStep,
} from '../utils/recommendedNextStep';
import { getDueMistakes } from '../utils/smartReviewEngine';
import { getTodayIso, hasAnyPeriodicTestReady } from '../utils/storage';
import { AnimatedNumber, AnimatedXpBar } from './AnimatedXpBar';
import { DailyMissionsPanel } from './DailyMissionsPanel';
import {
  CloudAccountButton,
  CloudAccountViewModel,
} from './CloudAccountButton';
import { CartoonArrowIcon, DuckCoinIcon } from './LobbyMascots';
import { StudioSkillTab } from './SkillsLabView';
import {
  JournalCornerVines,
  JournalFileTabs,
  SparkleStarIcon,
  StorybookDividerTitle,
  WaxSealBadge,
} from './StorybookOrnaments';
import { TopicDetailModal } from './TopicDetailModal';

interface CareerMapProps {
  progress: PlayerProgress;
  account?: CloudAccountViewModel | null;
  authReady?: boolean;
  isSigningIn?: boolean;
  isResettingData?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onSyncNow?: () => void;
  onResetAllData?: () => void;
  selectedLevel: LevelId;
  onSelectLevel: (level: LevelId) => void;
  onBackToTitle: () => void;
  onToggleMute: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
  onOpenVocabDeck: (topic: TopicModule) => void;
  onOpenVocabArena: (topicId?: string) => void;
  onOpenOxfordLibrary: () => void;
  onOpenGrammar?: () => void;
  onOpenShadowing: (topicId?: string) => void;
  onOpenSmartReview?: () => void;
  onOpenSkillsStudio?: (skill?: StudioSkillTab) => void;
  onOpenPlacement?: () => void;
  onStartQuickSprint?: () => void;
  onLaunchRecommended?: (step: RecommendedNextStep) => void;
  onOpenShop?: () => void;
  onStartSkill: (topic: TopicModule, skill: SkillType) => void;
  onStartPeriodicTest: (test: PeriodicTest) => void;
  onClaimMission: (missionId: string) => void;
  onToggleMastered?: (wordId: string) => void;
  onOpenAnalytics: () => void;
}

const SKILL_ORDER: SkillType[] = ['vocabulary', 'listening', 'speaking', 'reading', 'writing'];
const THEME_IDS: GameThemeId[] = ['game_lobby', 'night_study'];

const SKILL_TILE_COLORS: Record<SkillType, { boxBg: string; iconColor: string }> = {
  vocabulary: { boxBg: 'bg-[#45D68E]', iconColor: 'text-[#112A1E]' },
  listening: { boxBg: 'bg-[#FFCA58]', iconColor: 'text-[#181424]' },
  speaking: { boxBg: 'bg-[#85D7FF]', iconColor: 'text-[#112638]' },
  reading: { boxBg: 'bg-[#CFC8F3]', iconColor: 'text-[#181424]' },
  writing: { boxBg: 'bg-[#FF758F]', iconColor: 'text-[#3A0C18]' },
};

function renderSkillIcon(skill: SkillType, className = 'w-4 h-4 shrink-0') {
  switch (skill) {
    case 'vocabulary':
      return <Layers className={className} />;
    case 'listening':
      return <Headphones className={className} />;
    case 'speaking':
      return <Mic className={className} />;
    case 'reading':
      return <BookOpen className={className} />;
    case 'writing':
      return <PenTool className={className} />;
  }
}

export const CareerMap: React.FC<CareerMapProps> = ({
  progress,
  account = null,
  authReady = true,
  isSigningIn = false,
  isResettingData = false,
  onSignIn,
  onSignOut,
  onSyncNow,
  onResetAllData,
  selectedLevel,
  onSelectLevel,
  onBackToTitle,
  onToggleMute,
  onSelectTheme,
  onOpenVocabDeck,
  onOpenVocabArena,
  onOpenOxfordLibrary,
  onOpenGrammar,
  onOpenShadowing,
  onOpenSmartReview,
  onOpenSkillsStudio,
  onOpenPlacement,
  onStartQuickSprint,
  onLaunchRecommended,
  onOpenShop,
  onStartSkill,
  onStartPeriodicTest,
  onClaimMission,
  onToggleMastered,
  onOpenAnalytics,
}) => {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [topicFilter, setTopicFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [topicSearch, setTopicSearch] = useState('');
  const [mobileSection, setMobileSection] = useState<'lessons' | 'tools'>('lessons');
  const [activeDetailTopic, setActiveDetailTopic] = useState<TopicModule | null>(null);

  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const isDark = activeThemeId === 'night_study';
  const theme = GAME_THEMES[activeThemeId];
  const rank = getCareerRank(progress.xp, progress.unlockedLevels);
  const duckCoins = progress.duckCoins ?? 0;
  const equippedTitle = getEquippedTitleLabel(progress.equippedCosmetics?.titleId);
  const frameStyleClass = getFrameStyleClasses(progress.equippedCosmetics?.frameId);
  const activeXpBoosts = progress.activeBoosts?.xpBoostSessions ?? 0;
  const activeHeartBoosts = progress.activeBoosts?.extraHeartSessions ?? 0;
  const activeMissionBonuses = progress.activeBoosts?.missionBonusClaims ?? 0;
  const streakShields = progress.itemCounts?.item_streak_freeze ?? 0;

  const highestUnlockedLevel = getHighestUnlockedLevel(progress.unlockedLevels);
  const activeLevelMeta = LEVELS.find((l) => l.id === selectedLevel) ?? LEVELS[0];
  const levelTopics = TOPICS.filter((t) => t.levelId === selectedLevel);
  const levelVocabTotal = levelTopics.reduce((sum, t) => sum + t.vocab.length, 0);
  const doneTopicsCount = levelTopics.filter(
    (t) => (progress.moduleProgress[t.id]?.completedSkills?.length ?? 0) >= 5
  ).length;
  const pendingTopicsCount = levelTopics.length - doneTopicsCount;
  const normalizedSearch = topicSearch.trim().toLowerCase();
  const filteredLevelTopics = levelTopics.filter((t) => {
    const done = (progress.moduleProgress[t.id]?.completedSkills?.length ?? 0) >= 5;
    if (topicFilter === 'pending' && done) return false;
    if (topicFilter === 'done' && !done) return false;
    if (!normalizedSearch) return true;
    const inMeta =
      t.titleVi.toLowerCase().includes(normalizedSearch) ||
      t.titleEn.toLowerCase().includes(normalizedSearch) ||
      t.subtitleVi.toLowerCase().includes(normalizedSearch) ||
      t.roleTitleVi.toLowerCase().includes(normalizedSearch);
    if (inMeta) return true;
    return t.vocab.some(
      (v) =>
        v.word.toLowerCase().includes(normalizedSearch) ||
        v.meaningVi.toLowerCase().includes(normalizedSearch)
    );
  });
  const levelTest = PERIODIC_TESTS.find((t) => t.levelId === selectedLevel);
  const prevLevelId = getPrevLevelInSequence(selectedLevel);
  const prevLevelTest = prevLevelId
    ? PERIODIC_TESTS.find((t) => t.levelId === prevLevelId)
    : undefined;

  const stageReadiness = getLevelStageReadiness(progress, selectedLevel);
  const isLevelUnlocked = stageReadiness.isLevelUnlocked;

  const masteredSet = new Set(progress.masteredWordIds);
  const oxfordMasteredCount = OXFORD_3000_VOCAB.filter((w) => masteredSet.has(w.id)).length;
  const completedGrammarSet = new Set(progress.completedGrammarIds ?? []);
  const totalGrammarDone = GRAMMAR_LESSONS.filter((g) => completedGrammarSet.has(g.id)).length;
  const levelGrammarLessons = getGrammarLessonsByLevel(selectedLevel);
  const levelGrammarDone = levelGrammarLessons.filter((g) => completedGrammarSet.has(g.id)).length;
  const allKnownVocab = getAllKnownVocab(progress.customVocabDecks);
  const dueSrsWords = getDueVocabItems(progress.vocabSrs, allKnownVocab);
  const weakSrsWords = getWeakVocabItems(progress.vocabSrs, allKnownVocab);
  const reviewPool = dueSrsWords.length > 0 ? dueSrsWords : weakSrsWords;
  const reviewedCount = Object.keys(progress.vocabSrs ?? {}).length;
  const dueMistakesCount = getDueMistakes(progress.mistakeNotebook).length;
  const completedStudioCount = (progress.completedSkillStudioIds ?? []).length;
  const shadowedCount = (progress.shadowedPhraseIds ?? []).length;
  const totalFourSkillStudio = getTotalSkillStudioCount() + SHADOWING_DRILLS.length;
  const completedFourSkillStudio = completedStudioCount + shadowedCount;
  const recommendedStep = getRecommendedNextStep(progress, selectedLevel);

  const bestTestAttempt = levelTest
    ? progress.testHistory
        .filter((a) => a.testId === levelTest.id)
        .sort((a, b) => b.scorePercent - a.scorePercent)[0]
    : undefined;

  const dailyGoalXpSafe = Math.max(1, progress.dailyGoalXp);
  const dailyGoalReached = progress.dailyXp >= dailyGoalXpSafe;
  const dailyPct = Math.min(
    100,
    Math.round((progress.dailyXp / dailyGoalXpSafe) * 100)
  );

  const todayMissionState = ensureTodayDailyMissions(
    progress.dailyMissions,
    getTodayIso(),
    progress.dailyXp,
    { allowPeriodicTest: hasAnyPeriodicTestReady(progress) }
  );
  const claimableMissionsCount = todayMissionState.missions.filter(
    (m) => m.progress >= m.target && !m.claimed
  ).length;
  const firstUnfinishedMission =
    todayMissionState.missions.find((m) => m.progress < m.target) ??
    todayMissionState.missions[0];

  const handleQuickMissionAction = (mission: DailyMission) => {
    const targetLevel = isLevelUnlocked ? selectedLevel : highestUnlockedLevel;
    const targetReadiness = getLevelStageReadiness(progress, targetLevel);
    const candidateTopics = TOPICS.filter((t) => t.levelId === targetLevel);
    const targetTopic =
      targetReadiness.nextRecommendedTopic ?? candidateTopics[0] ?? TOPICS[0];

    if (!isLevelUnlocked) {
      onSelectLevel(targetTopic.levelId);
    }

    if (mission.category === 'vocab_master') {
      onOpenVocabDeck(targetTopic);
      return;
    }

    if (mission.category === 'periodic_test') {
      if (targetReadiness.canTakePeriodicTest) {
        const targetTest =
          PERIODIC_TESTS.find((t) => t.levelId === targetTopic.levelId) ?? PERIODIC_TESTS[0];
        onStartPeriodicTest(targetTest);
        return;
      }
      const nextSkill = targetReadiness.nextRecommendedSkill ?? 'vocabulary';
      onStartSkill(targetTopic, nextSkill);
      return;
    }

    const skillToStart: SkillType = mission.skill ?? 'vocabulary';
    onStartSkill(targetTopic, skillToStart);
  };

  const openSrsReviewDeck = () => {
    audioEngine.playFlip();
    onOpenVocabDeck({
      id: 'srs_review_today',
      levelId: selectedLevel,
      titleVi: 'Ôn tập Từ vựng Đến hạn (SRS)',
      titleEn: 'Spaced Repetition Review',
      subtitleVi: `${reviewPool.length} từ cần củng cố hôm nay`,
      roleTitleVi: 'Sổ tay Nhắc lại Ngắt quãng',
      imageUrl: '/src/assets/images/otter_study_library_1797083417738.jpg',
      vocab: reviewPool,
      exercises: {
        vocabulary: [],
        listening: [],
        speaking: [],
        reading: [],
        writing: [],
      },
    });
  };

  const activeDetailOrder = activeDetailTopic
    ? TOPICS.filter((t) => t.levelId === activeDetailTopic.levelId).findIndex(
        (x) => x.id === activeDetailTopic.id
      ) + 1
    : 1;
  const activeDetailLevelMeta = activeDetailTopic
    ? LEVELS.find((l) => l.id === activeDetailTopic.levelId) ?? activeLevelMeta
    : activeLevelMeta;
  const activeDetailUnlocked = activeDetailTopic
    ? getLevelStageReadiness(progress, activeDetailTopic.levelId).isLevelUnlocked
    : isLevelUnlocked;
  const activeDetailPrevLevel = activeDetailTopic
    ? getPrevLevelInSequence(activeDetailTopic.levelId)
    : prevLevelId;
  const activeDetailPrevTest = activeDetailPrevLevel
    ? PERIODIC_TESTS.find((t) => t.levelId === activeDetailPrevLevel)
    : undefined;

  return (
    <div
      className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-24 sm:pb-12 pb-safe`}
    >
      {/* Unified Royal Indigo Sticky HUD Header (Compact & Clean on Mobile) */}
      <header className={`${theme.headerBg} px-3 sm:px-8 py-2 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onBackToTitle();
              }}
              aria-label="Quay lại Trang chủ"
              className="btn-game-3d h-10 w-10 rounded-full bg-[#3A356E] hover:bg-[#494387] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>
            <div className="font-cartoon text-base sm:text-xl font-bold text-white text-cartoon-outline whitespace-nowrap truncate tracking-wide">
              OFFICEQUEST
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm min-w-0 text-white">
            {/* Streak */}
            <div className="flex items-center gap-1 shrink-0">
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  progress.streakDays > 0
                    ? 'text-[#FF9838] fill-[#FFCA58]'
                    : 'text-[#ACA6CF]'
                }`}
              />
              <span className="font-mono-num font-bold text-[#FFCA58]">
                {progress.streakDays}
              </span>
              <span className="text-[#D6D0F0] hidden sm:inline">ngày</span>
            </div>

            {/* Desktop/Tablet Daily XP Bar (moved to Greeting bar on phones for zero header crowding) */}
            <span aria-hidden="true" className="text-white/25 hidden sm:inline">|</span>

            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="text-[#D6D0F0] text-xs sm:text-sm font-bold whitespace-nowrap hidden md:inline">
                Mục tiêu ngày
              </span>
              <div className="w-24 sm:w-28 shrink-0">
                <AnimatedXpBar
                  percent={dailyPct}
                  celebrateActive={dailyGoalReached}
                  celebrateKey={`map-daily-${progress.dailyXp}-${dailyGoalXpSafe}`}
                  fillTone={dailyGoalReached ? 'celebration' : 'emerald'}
                  heightClassName="h-3"
                  trackClassName="bg-[#1F1C3D] border-2 border-[#181424]"
                  ariaLabel="Mục tiêu XP hằng ngày"
                  ariaValueNow={progress.dailyXp}
                  ariaValueMax={dailyGoalXpSafe}
                />
              </div>
              <span
                className={`font-mono-num text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 ${
                  dailyGoalReached ? 'text-[#FFCA58]' : 'text-white'
                }`}
              >
                {dailyGoalReached && (
                  <motion.span
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                    className="inline-flex"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#52E09A]" />
                  </motion.span>
                )}
                <AnimatedNumber value={progress.dailyXp} />/{dailyGoalXpSafe}
              </span>
            </div>

            <span aria-hidden="true" className="text-white/25 hidden md:inline">|</span>

            <div className="hidden md:flex items-center gap-1.5 shrink-0">
              <Trophy className="w-4 h-4 text-[#FFCA58]" />
              <span className="font-mono-num font-bold text-[#52E09A]">
                <AnimatedNumber value={progress.xp} localeFormat /> XP
              </span>
            </div>

            {onOpenShop && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onOpenShop();
                }}
                aria-label={`Mở Cửa hàng Rái cá (${duckCoins} Xu Rái cá)`}
                className="btn-game-3d h-9 px-2.5 sm:px-3 rounded-xl bg-[#FFCA58] hover:bg-[#FFD87A] text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center gap-1 font-extrabold text-xs shrink-0 cursor-pointer"
              >
                <DuckCoinIcon className="w-4 h-4" />
                <span className="font-mono-num">{duckCoins.toLocaleString('vi-VN')}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-[#221E43] border-2 border-[#181424]">
              {THEME_IDS.map((tid) => {
                const active = activeThemeId === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      audioEngine.playFlip();
                      onSelectTheme(tid);
                    }}
                    className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424]'
                        : 'text-[#D6D0F0] hover:text-white'
                    }`}
                  >
                    {GAME_THEMES[tid].shortNameVi}
                  </button>
                );
              })}
            </div>

            {onSignIn && onSignOut && (
              <CloudAccountButton
                account={account}
                authReady={authReady}
                isSigningIn={isSigningIn}
                isResettingData={isResettingData}
                isDark={isDark}
                compact
                onSignIn={onSignIn}
                onSignOut={onSignOut}
                onSyncNow={onSyncNow}
                onResetAllData={onResetAllData}
              />
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onOpenAnalytics();
              }}
              aria-label="Hồ sơ năng lực"
              className={`h-10 w-10 sm:w-auto sm:px-3.5 rounded-xl ${theme.btnSecondary} flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <BarChart3 className={`w-4 h-4 ${theme.accentText}`} />
              <span className="hidden sm:inline">Hồ sơ</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`h-10 w-10 rounded-xl ${theme.btnSecondary} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#787196] dark:text-[#ACA6CF]" />
              ) : (
                <Volume2 className={`w-4 h-4 ${theme.accentText}`} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Campaign Container on Lavender / Night Canvas */}
      <main className="flex-1 px-3 sm:px-8 pt-3.5 sm:pt-6">
        <div className="max-w-[1240px] mx-auto">
          {/* Compact Top Greeting & Progress Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3.5 sm:mb-4">
            <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <motion.div
                  key={`rank-badge-${rank.tierNum}`}
                  initial={{ scale: 0.85, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl font-mono-num font-bold text-sm sm:text-lg flex items-center justify-center border-[3px] border-[#181424] shadow-[0_3px_0_#181424] shrink-0 ${frameStyleClass}`}
                >
                  Lv.{rank.tierNum}
                </motion.div>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] sm:text-xs text-[#322C4A] dark:text-[#D6D0F0] font-bold leading-snug truncate">
                    {equippedTitle ? (
                      <span className="text-[#B45309] dark:text-[#FFCA58] font-extrabold">
                        {equippedTitle}
                      </span>
                    ) : (
                      <span>Chặng đang mở: {highestUnlockedLevel} ({progress.unlockedLevels.length}/{LEVELS.length})</span>
                    )}
                    {(activeXpBoosts > 0 || activeHeartBoosts > 0 || streakShields > 0) && (
                      <span className="ml-1.5 font-mono-num text-[#178A52] dark:text-[#52E09A]">
                        {activeXpBoosts > 0 ? `· x2 XP` : ''}
                        {activeHeartBoosts > 0 ? ` · 5 Tim` : ''}
                        {streakShields > 0 ? ` · Khiên` : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5">
                    <h1 className="font-cartoon text-lg sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-tight">
                      <span className="marker-highlight">{rank.titleVi}</span>
                    </h1>

                    <div className="hidden sm:flex items-center gap-2">
                      <div className="w-24 sm:w-28 shrink-0">
                        <AnimatedXpBar
                          percent={rank.pctToNext}
                          celebrateActive={rank.waitingForLevelUnlock || rank.isMaxRank}
                          celebrateKey={`map-rank-${rank.tierNum}-${progress.xp}`}
                          fillTone={
                            rank.waitingForLevelUnlock || rank.isMaxRank ? 'gold' : 'emerald'
                          }
                          heightClassName="h-3"
                          trackClassName="bg-white dark:bg-[#292B48] border-2 border-[#181424] dark:border-[#4E517A]"
                          ariaLabel="Tiến độ cấp bậc XP"
                          ariaValueNow={rank.pctToNext}
                          ariaValueMax={100}
                        />
                      </div>
                      <span className="font-mono-num text-xs text-[#181424] dark:text-[#F2EFFA] font-bold whitespace-nowrap">
                        {rank.isMaxRank ? (
                          <>
                            <AnimatedNumber value={progress.xp} localeFormat /> XP · Tối đa
                          </>
                        ) : rank.waitingForLevelUnlock && rank.nextRequiredLevel ? (
                          <>
                            <AnimatedNumber value={progress.xp} localeFormat /> XP · Mở{' '}
                            {rank.nextRequiredLevel}
                          </>
                        ) : (
                          <>
                            <AnimatedNumber value={progress.xp} localeFormat />/
                            {rank.nextThreshold.toLocaleString('vi-VN')} XP
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Compact Mobile/Tablet Theme Toggle Button */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.playFlip();
                  onSelectTheme(isDark ? 'game_lobby' : 'night_study');
                }}
                aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                className={`lg:hidden btn-game-3d h-10 w-10 rounded-xl border-[2.5px] flex items-center justify-center shrink-0 cursor-pointer ${
                  isDark
                    ? 'bg-[#292B48] border-[#4E517A] text-[#FFCA58] shadow-[0_3px_0_#0D0C18]'
                    : 'bg-[#F6F1E5] border-[#181424] text-[#3A356E] shadow-[0_3px_0_#181424]'
                }`}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            {/* Mobile-only Compact Daily XP & Career XP Bar */}
            <div className="sm:hidden flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-white/80 dark:bg-[#252746] border-2 border-[#181424] dark:border-[#4E517A]">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] whitespace-nowrap">
                  Mục tiêu ngày
                </span>
                <div className="flex-1 max-w-[130px]">
                  <AnimatedXpBar
                    percent={dailyPct}
                    celebrateActive={dailyGoalReached}
                    celebrateKey={`map-daily-sm-${progress.dailyXp}-${dailyGoalXpSafe}`}
                    fillTone={dailyGoalReached ? 'celebration' : 'emerald'}
                    heightClassName="h-2.5"
                    trackClassName="bg-[#EAE5F5] dark:bg-[#181930] border border-[#181424]/30 dark:border-[#4E517A]"
                    ariaLabel="Mục tiêu XP hằng ngày"
                    ariaValueNow={progress.dailyXp}
                    ariaValueMax={dailyGoalXpSafe}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-extrabold text-[#181424] dark:text-[#F2EFFA] whitespace-nowrap">
                  <AnimatedNumber value={progress.dailyXp} />/{dailyGoalXpSafe}
                </span>
              </div>
              <span className="font-mono-num text-[11px] font-extrabold text-[#178A52] dark:text-[#52E09A] whitespace-nowrap shrink-0">
                <AnimatedNumber value={progress.xp} localeFormat /> XP
              </span>
            </div>

            {/* Desktop Sequential Progress Indicator */}
            <div className="hidden md:flex min-h-[42px] px-4 py-2 rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] bg-[#F6F1E5] dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] text-xs sm:text-sm font-bold items-center gap-2 whitespace-nowrap shrink-0 shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18]">
              <Compass className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
              <span>
                Đang mở <strong className="font-mono-num">{highestUnlockedLevel}</strong> (
                {progress.unlockedLevels.length}/{LEVELS.length} chặng)
              </span>
            </div>
          </div>

          {/* Clean Top Folder File Tabs */}
          <JournalFileTabs
            tabs={[
              {
                id: 'quests',
                label: 'LỘ TRÌNH CHẶNG',
                colorClass: theme.mintBand,
                active: true,
                onClick: () => {},
              },
              {
                id: 'smart_review',
                label: 'ÔN THÔNG MINH',
                colorClass: 'bg-[#FFCA58] text-[#181424]',
                onClick: () => onOpenSmartReview?.(),
              },
              {
                id: 'skills_studio',
                label: 'NGHE · NÓI · ĐỌC · VIẾT',
                colorClass: theme.mintBand,
                onClick: () => onOpenSkillsStudio?.('listening'),
              },
              {
                id: 'grammar',
                label: 'NGỮ PHÁP',
                colorClass: 'bg-[#85D7FF] text-[#112638]',
                onClick: () => onOpenGrammar?.(),
              },
              {
                id: 'oxford',
                label: 'OXFORD 3000',
                colorClass: theme.lavenderBand,
                onClick: onOpenOxfordLibrary,
              },
              {
                id: 'vocab',
                label: 'MINI-GAME TỪ VỰNG',
                colorClass: theme.lavenderBand,
                onClick: () =>
                  onOpenVocabArena(
                    isLevelUnlocked
                      ? levelTopics[0]?.id
                      : TOPICS.find((t) => t.levelId === highestUnlockedLevel)?.id
                  ),
              },
            ]}
          />

          {/* Main Royal Indigo Board Panel */}
          <div
            className={`relative rounded-[22px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-3.5 sm:p-6 lg:p-7 space-y-5 sm:space-y-6`}
          >
            <JournalCornerVines />

            {/* STREAMLINED TODAY FOCUS STRIP */}
            <section
              aria-label="Việc cần làm hôm nay"
              className="rounded-2xl journal-inner-card p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              {/* Primary Smart Next Step */}
              <div className="flex items-center justify-between gap-3 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl ${theme.mintBand} border-2 border-[#181424] flex items-center justify-center shrink-0`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
                      <span>Gợi ý học hôm nay</span>
                      {recommendedStep.pillarSummary && (
                        <span className="font-mono-num text-[#178A52] dark:text-[#52E09A]">
                          · Mở thi {recommendedStep.levelId}: {recommendedStep.pillarSummary.completedCount}/{recommendedStep.pillarSummary.totalPillars} trụ cột
                        </span>
                      )}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] truncate">
                      {recommendedStep.titleVi}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    if (onLaunchRecommended) {
                      onLaunchRecommended(recommendedStep);
                    } else if (firstUnfinishedMission) {
                      handleQuickMissionAction(firstUnfinishedMission);
                    }
                  }}
                  className={`min-h-[42px] px-3.5 sm:px-4 rounded-xl ${theme.btnPrimary} font-cartoon text-xs sm:text-sm font-bold flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  {recommendedStep.ctaLabelVi}
                </button>
              </div>

              {/* Compact Secondary Quick Actions */}
              <div className="flex items-center gap-2 pt-2.5 lg:pt-0 border-t-2 lg:border-t-0 lg:border-l-2 border-[#181424]/15 dark:border-[#4E517A] lg:pl-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    if (onOpenSmartReview) {
                      onOpenSmartReview();
                    } else if (reviewPool.length > 0) {
                      openSrsReviewDeck();
                    }
                  }}
                  className={`flex-1 lg:flex-initial min-h-[40px] px-2.5 sm:px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer`}
                >
                  <Brain className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FFCA58] shrink-0" />
                  <span>
                    Ôn 5p
                    {dueMistakesCount + reviewPool.length > 0
                      ? ` (${dueMistakesCount + reviewPool.length})`
                      : ''}
                  </span>
                </button>

                {onStartQuickSprint && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onStartQuickSprint();
                    }}
                    className={`flex-1 lg:flex-initial min-h-[40px] px-2.5 sm:px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer`}
                  >
                    <Zap className="w-3.5 h-3.5 text-[#4D468E] dark:text-[#CFC8F3] shrink-0" />
                    <span>Chạy 5 câu</span>
                  </button>
                )}

                {onOpenPlacement && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onOpenPlacement();
                    }}
                    className={`min-h-[40px] px-2.5 sm:px-3 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center justify-center whitespace-nowrap cursor-pointer`}
                  >
                    {progress.placementLevel ? `Đầu vào ${progress.placementLevel}` : 'Xếp lớp'}
                  </button>
                )}
              </div>
            </section>

            {/* HORIZONTAL LEVEL SELECTOR STRIP (Single Compact Scroll Row on Mobile, 5-Col Grid on Desktop) */}
            <section aria-label="Lộ trình chặng cấp độ A1 đến C1" className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StorybookDividerTitle title="CHỌN CHẶNG CẤP ĐỘ (A1 – C1)" />
                <span className="text-xs font-semibold text-[#D6D0F0]">
                  Đang xem:{' '}
                  <strong className="text-[#52E09A]">
                    {activeLevelMeta.id} · {activeLevelMeta.nameVi}
                  </strong>
                </span>
              </div>

              <div className="flex sm:grid sm:grid-cols-5 gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar snap-x pb-1 -mx-0.5 px-0.5">
                {LEVELS.map((lvl) => {
                  const lvlReadiness = getLevelStageReadiness(progress, lvl.id);
                  const unlocked = lvlReadiness.isLevelUnlocked;
                  const active = selectedLevel === lvl.id;
                  const passedTest = lvlReadiness.hasPassedTest;

                  return (
                    <motion.button
                      key={lvl.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        audioEngine.playTap();
                        onSelectLevel(lvl.id);
                      }}
                      className={`min-w-[126px] sm:min-w-0 snap-start p-2.5 sm:p-3 rounded-2xl border-[2.5px] sm:border-[3px] text-left flex flex-col justify-between gap-1.5 sm:gap-2 transition-all duration-150 cursor-pointer shrink-0 sm:shrink ${
                        active
                          ? 'bg-[#45D68E] text-[#112A1E] border-[#181424] shadow-[0_4px_0_#181424]'
                          : 'journal-inner-card hover:brightness-98'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span
                          className={`px-2 py-0.5 rounded-lg border-2 border-[#181424] font-mono-num text-xs font-bold ${
                            active
                              ? 'bg-white text-[#181424]'
                              : passedTest
                              ? 'bg-[#45D68E] text-[#112A1E]'
                              : 'bg-[#EAE5F5] dark:bg-[#22243E] text-[#181424] dark:text-[#F2EFFA]'
                          }`}
                        >
                          {lvl.id}
                        </span>

                        <div className="flex items-center gap-1">
                          {passedTest ? (
                            <span className="w-5 h-5 rounded-full bg-white border-2 border-[#181424] flex items-center justify-center text-[#178A52]">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          ) : !unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-[#554F73] dark:text-[#ACA6CF]" />
                          ) : null}
                          <SparkleStarIcon active={active || passedTest} className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div
                          className={`font-cartoon text-xs sm:text-sm font-bold leading-snug truncate ${
                            active ? '' : 'text-[#181424] dark:text-[#F2EFFA]'
                          }`}
                        >
                          {lvl.nameVi}
                        </div>
                        <div
                          className={`text-[11px] font-semibold truncate mt-0.5 hidden sm:block ${
                            active ? 'opacity-85' : 'text-[#554F73] dark:text-[#ACA6CF]'
                          }`}
                        >
                          {lvl.rankVi}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* MOBILE SECTION SWITCHER (< lg): Keeps Lessons Front-and-Center on Phones */}
            <div
              role="tablist"
              aria-label="Chuyển đổi danh sách bài học và công cụ"
              className="lg:hidden grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileSection === 'lessons'}
                onClick={() => {
                  audioEngine.playTap();
                  setMobileSection('lessons');
                }}
                className={`min-h-[44px] px-3 rounded-xl font-cartoon text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mobileSection === 'lessons'
                    ? 'bg-[#45D68E] text-[#112A1E] border-2 border-[#181424]'
                    : 'text-[#D6D0F0] hover:text-white'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Bài học ({doneTopicsCount}/{levelTopics.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mobileSection === 'tools'}
                onClick={() => {
                  audioEngine.playTap();
                  setMobileSection('tools');
                }}
                className={`min-h-[44px] px-3 rounded-xl font-cartoon text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mobileSection === 'tools'
                    ? 'bg-[#FFCA58] text-[#181424] border-2 border-[#181424]'
                    : 'text-[#D6D0F0] hover:text-white'
                }`}
              >
                <ListChecks className="w-4 h-4 shrink-0" />
                <span>Nhiệm vụ &amp; Công cụ</span>
                {claimableMissionsCount > 0 && (
                  <span className="font-mono-num text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#FF758F] text-[#3A0C18] border border-[#181424]">
                    +{claimableMissionsCount}
                  </span>
                )}
              </button>
            </div>

            {/* TWO-COLUMN SPREAD: Desktop = Missions/Tools Left (4) + Clean Lesson Overview Grid Right (8) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 pt-2 lg:pt-4 lg:border-t-2 lg:border-white/15 lg:divide-x-2 lg:divide-white/15">
              {/* LEFT SIDEBAR: Missions, SRS, 4-Skill Studio, Grammar/Oxford */}
              <div
                className={`lg:col-span-4 lg:pr-5 space-y-4 sm:space-y-5 min-w-0 ${
                  mobileSection === 'tools' ? 'block' : 'hidden lg:block'
                }`}
              >
                <DailyMissionsPanel
                  missionState={todayMissionState}
                  themeId={activeThemeId}
                  hasMissionBonus={activeMissionBonuses > 0}
                  onClaimReward={onClaimMission}
                  onQuickAction={handleQuickMissionAction}
                />

                {/* Career Seal & Post-Study Spaced Repetition Card */}
                <section
                  aria-label="Huy hiệu sự nghiệp và Ôn tập SRS"
                  className="rounded-2xl journal-inner-card p-4 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#181424]/15 dark:border-[#4E517A]">
                    <WaxSealBadge
                      label={rank.titleVi}
                      sublabel={
                        rank.waitingForLevelUnlock && rank.nextRequiredLevel
                          ? `Cấp ${rank.tierNum}/5 · Chờ mở ${rank.nextRequiredLevel}`
                          : `Cấp bậc ${rank.tierNum}/5 · ${progress.xp.toLocaleString('vi-VN')} XP`
                      }
                      tone={rank.tierNum >= 4 ? 'gold' : rank.tierNum >= 2 ? 'sage' : 'crimson'}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        onOpenAnalytics();
                      }}
                      className={`min-h-[36px] px-2.5 rounded-xl ${theme.btnDashed} text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Biểu đồ
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#FFCA58] border-2 border-[#181424] flex items-center justify-center shrink-0">
                      <Brain className="w-4 h-4 text-[#181424]" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-cartoon text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                        Ôn tập Sau Khi Học (SRS)
                      </h3>
                      <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] font-medium">
                        {reviewPool.length > 0
                          ? `${dueSrsWords.length} từ đến hạn · ${weakSrsWords.length} từ hay nhầm`
                          : reviewedCount > 0
                          ? `Đã lên lịch ôn ${reviewedCount} từ vựng`
                          : 'Nhắc lại ngắt quãng giúp nhớ lâu gấp 3x'}
                      </p>
                    </div>
                  </div>

                  {reviewPool.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={openSrsReviewDeck}
                        className={`min-h-[42px] px-2.5 py-2 rounded-xl font-cartoon font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>Ôn Thẻ ({reviewPool.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenVocabArena(dueSrsWords.length > 0 ? 'srs_due' : 'srs_weak');
                        }}
                        className={`btn-game-3d min-h-[42px] px-2.5 py-2 rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] hover:brightness-95 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>Mini-Game</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
                      Mở Thẻ Lật 3D hoặc chơi Mini-Game từ vựng để hệ thống tự động nhắc bạn ôn đúng lúc.
                    </p>
                  )}
                </section>

                {/* Unified 4-Skill Studio Card: Nghe · Nói (Shadowing) · Đọc · Viết */}
                {onOpenSkillsStudio && (
                  <section
                    aria-label="Phòng Luyện Nghe Nói Đọc Viết Thực chiến"
                    className="rounded-2xl journal-inner-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#CFC8F3] border-2 border-[#181424] flex items-center justify-center shrink-0">
                          <Headphones className="w-4 h-4 text-[#181424]" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-cartoon text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                            Studio 4 Kỹ năng
                          </h3>
                          <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] font-medium">
                            Hội thoại, Shadowing, Đọc &amp; Viết Email
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-bold ${theme.accentText} whitespace-nowrap shrink-0`}
                      >
                        {completedFourSkillStudio}/{totalFourSkillStudio}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenSkillsStudio('listening');
                        }}
                        className="min-h-[42px] px-2.5 rounded-xl bg-[#FFCA58] text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Nghe</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenSkillsStudio('speaking');
                        }}
                        className="min-h-[42px] px-2.5 rounded-xl bg-[#85D7FF] text-[#112638] border-2 border-[#181424] shadow-[0_2px_0_#181424] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Nói · Shadowing</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenSkillsStudio('reading');
                        }}
                        className={`min-h-[42px] px-2.5 rounded-xl ${theme.lavenderBand} border-2 border-[#181424] shadow-[0_2px_0_#181424] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Đọc</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenSkillsStudio('writing');
                        }}
                        className={`min-h-[42px] px-2.5 rounded-xl ${theme.mintBand} border-2 border-[#181424] shadow-[0_2px_0_#181424] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Viết</span>
                      </button>
                    </div>
                  </section>
                )}

                {/* Consolidated Support Library Card: Grammar Studio & Oxford 3000 */}
                <section
                  aria-label="Kho Ngữ pháp Công sở và Từ vựng Oxford 3000"
                  className="rounded-2xl journal-inner-card p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-cartoon text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                      Tài liệu Nền tảng (A1–C1)
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {onOpenGrammar && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenGrammar();
                        }}
                        className="btn-game-3d p-3 rounded-xl bg-[#85D7FF] hover:bg-[#9CE0FF] text-[#112638] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] text-left flex flex-col justify-between gap-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <GraduationCap className="w-4 h-4 shrink-0" />
                          <span className="font-mono-num text-[11px] font-extrabold">
                            {totalGrammarDone}/{GRAMMAR_LESSONS.length}
                          </span>
                        </div>
                        <div className="font-cartoon text-xs font-bold leading-snug">
                          Ngữ pháp ({selectedLevel}: {levelGrammarDone}/{levelGrammarLessons.length})
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        onOpenOxfordLibrary();
                      }}
                      className={`btn-game-3d p-3 rounded-xl border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] text-left flex flex-col justify-between gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <BookOpen className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                        <span className={`font-mono-num text-[11px] font-extrabold ${theme.accentText}`}>
                          {oxfordMasteredCount}/{OXFORD_3000_VOCAB.length}
                        </span>
                      </div>
                      <div className="font-cartoon text-xs font-bold leading-snug text-[#181424] dark:text-[#F2EFFA]">
                        Oxford 3000 ({OFFICE_TOPICS_META.length} chủ đề)
                      </div>
                    </button>
                  </div>
                </section>
              </div>

              {/* RIGHT MAIN COLUMN: Clean Bird's-Eye Lesson Overview Grid + Periodic Test */}
              <div
                className={`lg:col-span-8 lg:pl-4 space-y-6 min-w-0 ${
                  mobileSection === 'lessons' ? 'block' : 'hidden lg:block'
                }`}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedLevel}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-6"
                  >
                    <section aria-label="Danh sách bài học theo chủ đề" className="space-y-3.5">
                      {/* Header + Progress Filter */}
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                        <div className="space-y-0.5">
                          <StorybookDividerTitle
                            title={`CHỦ ĐỀ ${activeLevelMeta.id} (${levelTopics.length} BÀI HỌC)`}
                            className="sm:justify-start"
                          />
                          <p className="text-xs font-semibold text-[#D6D0F0] text-center sm:text-left">
                            {doneTopicsCount}/{levelTopics.length} bài hoàn thành ·{' '}
                            <span className="font-mono-num text-[#52E09A]">{levelVocabTotal}</span>{' '}
                            từ vựng · Bấm vào bài để mở chi tiết
                          </p>
                        </div>

                        <div
                          role="tablist"
                          aria-label="Lọc chủ đề theo tiến độ"
                          className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#221E43] border-2 border-[#181424] w-full sm:w-auto"
                        >
                          {(
                            [
                              { id: 'all', label: `Tất cả (${levelTopics.length})` },
                              { id: 'pending', label: `Chưa xong (${pendingTopicsCount})` },
                              { id: 'done', label: `Xong (${doneTopicsCount})` },
                            ] as const
                          ).map((tab) => {
                            const active = topicFilter === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => {
                                  audioEngine.playTap();
                                  setTopicFilter(tab.id);
                                }}
                                className={`min-h-[36px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424]'
                                    : 'text-[#D6D0F0] hover:text-white'
                                }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Quick Search Bar */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={topicSearch}
                          onChange={(e) => setTopicSearch(e.target.value)}
                          placeholder={`Tìm bài học hoặc từ vựng ${selectedLevel} (VD: email, meeting, budget)...`}
                          className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                        />
                        {topicSearch && (
                          <button
                            type="button"
                            onClick={() => setTopicSearch('')}
                            aria-label="Xóa từ khóa tìm kiếm"
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#EAE5F5] dark:bg-[#323457] text-[#181424] dark:text-[#F2EFFA] flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Locked Stage Banner */}
                      {!isLevelUnlocked && (
                        <div
                          className={`text-xs sm:text-sm ${theme.pinkBand} border-[2.5px] border-[#181424] rounded-2xl px-3.5 py-3 font-semibold shadow-[0_3px_0_#181424] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
                        >
                          <div className="flex items-start gap-2">
                            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                              Chặng <strong>{selectedLevel}</strong> đang khóa. Hoàn thành mốc{' '}
                              {STAGE_TOPICS_REQUIRED} chủ đề &amp; vượt Bài kiểm tra Định kỳ{' '}
                              <strong>{prevLevelId ?? 'trước'}</strong> (&ge;{' '}
                              {prevLevelTest?.passingScore ?? 75}%) để mở.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              onSelectLevel(highestUnlockedLevel);
                            }}
                            className={`min-h-[40px] px-3.5 rounded-xl font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer ${theme.btnPrimary}`}
                          >
                            Về chặng {highestUnlockedLevel}
                          </button>
                        </div>
                      )}

                      {/* STREAMLINED OVERVIEW LESSON CARDS (Click to Open Detail Modal) */}
                      {filteredLevelTopics.length === 0 ? (
                        <div className="rounded-2xl journal-inner-card p-5 text-center space-y-2.5">
                          <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                            {normalizedSearch
                              ? `Không tìm thấy bài học hay từ vựng nào khớp với “${topicSearch.trim()}” ở chặng ${selectedLevel}.`
                              : topicFilter === 'pending'
                              ? `Tuyệt vời! Bạn đã hoàn thành toàn bộ ${levelTopics.length} bài học ở chặng ${selectedLevel}.`
                              : `Chưa có bài học nào hoàn thành cả 5 kỹ năng ở chặng ${selectedLevel}.`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setTopicFilter('all');
                              setTopicSearch('');
                            }}
                            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                          >
                            Xem tất cả {levelTopics.length} bài học
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                          {filteredLevelTopics.map((topic, tIdx) => {
                            const modProg = progress.moduleProgress[topic.id];
                            const completedSkills = modProg?.completedSkills ?? [];
                            const availableSkills = SKILL_ORDER.filter(
                              (sk) => topic.exercises[sk].length > 0
                            );
                            const completedCount = availableSkills.filter((sk) =>
                              completedSkills.includes(sk)
                            ).length;
                            const totalSkills = Math.max(1, availableSkills.length);
                            const isFullyMastered = completedCount >= totalSkills;
                            const isInProgress = completedCount > 0 && !isFullyMastered;
                            const topicOrder = levelTopics.findIndex((x) => x.id === topic.id) + 1;

                            return (
                              <motion.button
                                key={topic.id}
                                type="button"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.14,
                                  delay: Math.min(tIdx, 8) * 0.02,
                                }}
                                onClick={() => {
                                  audioEngine.playTap();
                                  setActiveDetailTopic(topic);
                                }}
                                className={`group w-full rounded-2xl journal-inner-card p-3 text-left flex items-center gap-3 transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA58] ${
                                  !isLevelUnlocked ? 'opacity-75' : ''
                                } ${
                                  isFullyMastered
                                    ? 'ring-2 ring-[#45D68E]/60'
                                    : isInProgress
                                    ? 'ring-1 ring-[#FFCA58]/50'
                                    : ''
                                }`}
                              >
                                {/* Compact Square Thumbnail with Order Badge */}
                                <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl border-2 border-[#181424] dark:border-[#4E517A] bg-[#1D193D] overflow-hidden shrink-0">
                                  {!brokenImages[topic.id] ? (
                                    <img
                                      src={topic.imageUrl}
                                      alt={topic.titleVi}
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setBrokenImages((prev) => ({ ...prev, [topic.id]: true }))
                                      }
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="h-full w-full flex items-center justify-center text-[#D6D0F0] text-[10px] font-bold p-1 text-center">
                                      {String(topicOrder).padStart(2, '0')}
                                    </div>
                                  )}

                                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#181424]/85 text-white font-mono-num text-[10px] font-bold leading-none">
                                    {String(topicOrder).padStart(2, '0')}
                                  </span>

                                  {isFullyMastered && (
                                    <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#45D68E] text-[#112A1E] border border-[#181424] flex items-center justify-center">
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  )}
                                </div>

                                {/* Clean Scannable Title + 5-Skill Mini Bar */}
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div>
                                    <div className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF] truncate">
                                      {topic.roleTitleVi}
                                    </div>
                                    <h3 className="font-cartoon text-sm sm:text-[15px] font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug line-clamp-2">
                                      {topic.titleVi}
                                    </h3>
                                  </div>

                                  {/* 5-Segment Compact Skill Indicator + Count */}
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="flex items-center gap-1 flex-1 max-w-[110px]"
                                      aria-hidden="true"
                                    >
                                      {availableSkills.map((sk) => {
                                        const done = completedSkills.includes(sk);
                                        return (
                                          <span
                                            key={sk}
                                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                                              done
                                                ? 'bg-[#45D68E]'
                                                : 'bg-[#181424]/15 dark:bg-white/15'
                                            }`}
                                          />
                                        );
                                      })}
                                    </div>
                                    <span
                                      className={`font-mono-num text-[11px] font-bold whitespace-nowrap ${
                                        isFullyMastered
                                          ? 'text-[#178A52] dark:text-[#52E09A]'
                                          : isInProgress
                                          ? 'text-[#B45309] dark:text-[#FFCA58]'
                                          : 'text-[#554F73] dark:text-[#ACA6CF]'
                                      }`}
                                    >
                                      {completedCount}/{totalSkills} kỹ năng
                                    </span>
                                  </div>
                                </div>

                                {/* Right Affordance Icon */}
                                <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg bg-[#EAE5F5]/80 dark:bg-[#323457] text-[#181424] dark:text-[#F2EFFA] group-hover:bg-[#45D68E] group-hover:text-[#112A1E] transition-colors">
                                  {!isLevelUnlocked ? (
                                    <Lock className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                                  )}
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Periodic Assessment Area Box (4 Skills + Sequential Mastery Gate) */}
                    {levelTest && (
                      <section className="space-y-3">
                        <StorybookDividerTitle title="KIỂM TRA ĐỊNH KỲ (4 KỸ NĂNG)" />

                        <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div
                                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold ${theme.accentText}`}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Compass className="w-4 h-4 shrink-0" />
                                  <span>Cửa ải Thăng cấp {levelTest.levelId}</span>
                                </span>
                                <span aria-hidden="true" className="opacity-40">
                                  ·
                                </span>
                                <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                  {levelTest.questions.length} câu · Đạt &ge;{' '}
                                  {levelTest.passingScore}% (&ge; {EXAM_MIN_SKILL_PERCENT}%/kỹ năng)
                                </span>
                              </div>
                              <h3 className="font-cartoon text-base sm:text-xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                                {levelTest.titleVi}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                                {levelTest.subtitleVi}
                              </p>

                              {/* Clean Inline 4-Skill Breakdown */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {EXAM_FOUR_SKILLS.map((sk) => {
                                  const count = levelTest.questions.filter(
                                    (q) => q.skill === sk
                                  ).length;
                                  if (count === 0) return null;
                                  return (
                                    <span
                                      key={sk}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border-2 border-[#181424] text-[11px] font-bold ${SKILL_TILE_COLORS[sk].boxBg} ${SKILL_TILE_COLORS[sk].iconColor}`}
                                    >
                                      {renderSkillIcon(sk, 'w-3 h-3')}
                                      <span>
                                        {SKILL_META[sk].shortVi} ({count})
                                      </span>
                                    </span>
                                  );
                                })}
                              </div>

                              {bestTestAttempt && (
                                <p className="text-xs font-bold text-[#181424] dark:text-[#F2EFFA] font-mono-num pt-1">
                                  Kỷ lục: {bestTestAttempt.scorePercent}% (
                                  {bestTestAttempt.passed ? 'Đã vượt ải' : 'Cần luyện thêm'})
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col sm:items-end gap-2 shrink-0 w-full sm:w-auto">
                              <button
                                type="button"
                                disabled={!stageReadiness.canTakePeriodicTest}
                                onClick={() => {
                                  audioEngine.playCorrect(1);
                                  onStartPeriodicTest(levelTest);
                                }}
                                className={`w-full sm:w-auto min-h-[48px] px-5 py-2 rounded-2xl font-cartoon font-bold text-sm flex items-center justify-center gap-2 text-center sm:whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                              >
                                {stageReadiness.canTakePeriodicTest ? (
                                  <Award className="w-5 h-5 shrink-0" />
                                ) : (
                                  <Lock className="w-4 h-4 shrink-0" />
                                )}
                                <span>
                                  {stageReadiness.canTakePeriodicTest
                                    ? 'Bắt đầu Thi 4 Kỹ năng'
                                    : !isLevelUnlocked
                                    ? `Đang khóa chặng ${levelTest.levelId}`
                                    : !stageReadiness.topicsMilestoneMet
                                    ? `Cần xong ${stageReadiness.completedTopicsCount}/${stageReadiness.requiredTopicsCount} chủ đề`
                                    : !stageReadiness.allGrammarCompleted
                                    ? `Cần ${
                                        stageReadiness.grammarRequiredCount -
                                        stageReadiness.grammarCompletedCount
                                      } bài Ngữ pháp`
                                    : !stageReadiness.allShadowingCompleted
                                    ? `Cần ${
                                        stageReadiness.shadowingRequiredCount -
                                        stageReadiness.shadowingCompletedCount
                                      } bài Shadowing`
                                    : `Cần thuộc thêm ${
                                        stageReadiness.levelVocabRequiredCount -
                                        stageReadiness.levelVocabMasteredCount
                                      } từ ${levelTest.levelId}`}
                                </span>
                              </button>

                              {isLevelUnlocked &&
                              !stageReadiness.topicsMilestoneMet &&
                              stageReadiness.nextRecommendedTopic &&
                              stageReadiness.nextRecommendedSkill ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    onStartSkill(
                                      stageReadiness.nextRecommendedTopic!,
                                      stageReadiness.nextRecommendedSkill!
                                    );
                                  }}
                                  className={`w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <Play className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Học tiếp:{' '}
                                    {SKILL_META[stageReadiness.nextRecommendedSkill].shortVi}
                                  </span>
                                </button>
                              ) : isLevelUnlocked &&
                                !stageReadiness.allGrammarCompleted &&
                                onOpenGrammar ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    onOpenGrammar();
                                  }}
                                  className={`w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                                  <span>Mở Ngữ pháp chặng {levelTest.levelId}</span>
                                </button>
                              ) : isLevelUnlocked && !stageReadiness.allShadowingCompleted ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    onOpenShadowing(levelTopics[0]?.id);
                                  }}
                                  className={`w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <Mic className="w-3.5 h-3.5 shrink-0" />
                                  <span>Mở Shadowing chặng {levelTest.levelId}</span>
                                </button>
                              ) : isLevelUnlocked && !stageReadiness.allVocabMastered ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playFlip();
                                    if (levelTopics[0]) {
                                      onOpenVocabDeck(levelTopics[0]);
                                    } else {
                                      onOpenOxfordLibrary();
                                    }
                                  }}
                                  className={`w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <Layers className="w-3.5 h-3.5 shrink-0" />
                                  <span>Ôn từ vựng chặng {levelTest.levelId}</span>
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* 4-Pillar Prerequisite Checklist */}
                          <div className="pt-3 border-t-2 border-[#181424]/15 dark:border-[#4E517A] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                              <span>
                                Điều kiện mở Thi {levelTest.levelId} (&ge; {SKILL_PASS_PERCENT}%/kỹ
                                năng)
                              </span>
                              <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                {stageReadiness.completedTopicsCount}/
                                {stageReadiness.totalTopicsCount} chủ đề (mốc{' '}
                                {stageReadiness.requiredTopicsCount})
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {/* Pillar 1: Topics */}
                              <div
                                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 text-xs font-semibold ${
                                  stageReadiness.topicsMilestoneMet
                                    ? `${theme.mintBand} border-[#181424]`
                                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/25 dark:border-[#4E517A] text-[#322C4A] dark:text-[#D6D0F0]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5 min-w-0">
                                  <Target className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    Chủ đề công sở {levelTest.levelId}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono-num font-bold">
                                    {Math.min(
                                      stageReadiness.completedTopicsCount,
                                      stageReadiness.requiredTopicsCount
                                    )}
                                    /{stageReadiness.requiredTopicsCount}
                                  </span>
                                  {stageReadiness.topicsMilestoneMet ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : isLevelUnlocked &&
                                    stageReadiness.nextRecommendedTopic &&
                                    stageReadiness.nextRecommendedSkill ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        audioEngine.playTap();
                                        onStartSkill(
                                          stageReadiness.nextRecommendedTopic!,
                                          stageReadiness.nextRecommendedSkill!
                                        );
                                      }}
                                      className="underline font-bold cursor-pointer"
                                    >
                                      Học
                                    </button>
                                  ) : null}
                                </span>
                              </div>

                              {/* Pillar 2: Grammar */}
                              <div
                                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 text-xs font-semibold ${
                                  stageReadiness.allGrammarCompleted
                                    ? `${theme.mintBand} border-[#181424]`
                                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/25 dark:border-[#4E517A] text-[#322C4A] dark:text-[#D6D0F0]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5 min-w-0">
                                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    Ngữ pháp {levelTest.levelId}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono-num font-bold">
                                    {Math.min(
                                      stageReadiness.grammarCompletedCount,
                                      stageReadiness.grammarRequiredCount
                                    )}
                                    /{stageReadiness.grammarRequiredCount}
                                  </span>
                                  {stageReadiness.allGrammarCompleted ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : isLevelUnlocked && onOpenGrammar ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        audioEngine.playTap();
                                        onOpenGrammar();
                                      }}
                                      className="underline font-bold cursor-pointer"
                                    >
                                      Mở
                                    </button>
                                  ) : null}
                                </span>
                              </div>

                              {/* Pillar 3: Shadowing */}
                              <div
                                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 text-xs font-semibold ${
                                  stageReadiness.allShadowingCompleted
                                    ? `${theme.mintBand} border-[#181424]`
                                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/25 dark:border-[#4E517A] text-[#322C4A] dark:text-[#D6D0F0]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5 min-w-0">
                                  <Mic className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    Nói &amp; Shadowing {levelTest.levelId}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono-num font-bold">
                                    {Math.min(
                                      stageReadiness.shadowingCompletedCount,
                                      stageReadiness.shadowingRequiredCount
                                    )}
                                    /{stageReadiness.shadowingRequiredCount}
                                  </span>
                                  {stageReadiness.allShadowingCompleted ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : isLevelUnlocked ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        audioEngine.playTap();
                                        onOpenShadowing(levelTopics[0]?.id);
                                      }}
                                      className="underline font-bold cursor-pointer"
                                    >
                                      Mở
                                    </button>
                                  ) : null}
                                </span>
                              </div>

                              {/* Pillar 4: Vocabulary */}
                              <div
                                className={`rounded-xl px-3 py-2.5 border-2 flex items-center justify-between gap-2 text-xs font-semibold ${
                                  stageReadiness.allVocabMastered
                                    ? `${theme.mintBand} border-[#181424]`
                                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/25 dark:border-[#4E517A] text-[#322C4A] dark:text-[#D6D0F0]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5 min-w-0">
                                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    Từ vựng {levelTest.levelId} đã thuộc
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono-num font-bold">
                                    {Math.min(
                                      stageReadiness.levelVocabMasteredCount,
                                      stageReadiness.levelVocabRequiredCount
                                    )}
                                    /{stageReadiness.levelVocabRequiredCount}
                                  </span>
                                  {stageReadiness.allVocabMastered ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : isLevelUnlocked ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        audioEngine.playFlip();
                                        onOpenOxfordLibrary();
                                      }}
                                      className="underline font-bold cursor-pointer"
                                    >
                                      Oxford
                                    </button>
                                  ) : null}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Dedicated Lesson Detail Bottom Sheet / Modal */}
      <AnimatePresence>
        {activeDetailTopic && (
          <TopicDetailModal
            key={activeDetailTopic.id}
            topic={activeDetailTopic}
            topicOrder={activeDetailOrder}
            levelNameVi={activeDetailLevelMeta.nameVi}
            modProg={progress.moduleProgress[activeDetailTopic.id]}
            isLevelUnlocked={activeDetailUnlocked}
            highestUnlockedLevel={highestUnlockedLevel}
            prevLevelId={activeDetailPrevLevel ?? undefined}
            prevLevelPassingScore={activeDetailPrevTest?.passingScore}
            stageTopicsRequired={STAGE_TOPICS_REQUIRED}
            themeId={activeThemeId}
            masteredWordIds={progress.masteredWordIds}
            onClose={() => setActiveDetailTopic(null)}
            onStartSkill={onStartSkill}
            onOpenVocabDeck={onOpenVocabDeck}
            onOpenVocabArena={(topicId) => onOpenVocabArena(topicId)}
            onOpenShadowing={(topicId) => onOpenShadowing(topicId)}
            onToggleMastered={onToggleMastered}
            onGoToUnlockedLevel={() => onSelectLevel(highestUnlockedLevel)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
