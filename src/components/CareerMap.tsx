import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  Compass,
  Flame,
  Headphones,
  Layers,
  Lock,
  Mic,
  PenTool,
  Play,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS, PERIODIC_TESTS, SKILL_META, TOPICS } from '../data/curriculum';
import { getEquippedTitleLabel, getFrameStyleClasses } from '../data/duckShopCatalog';
import { OFFICE_TOPICS_META, OXFORD_3000_VOCAB } from '../data/oxford3000';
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
  getHighestUnlockedLevel,
  getLevelStageReadiness,
  getPrevLevelInSequence,
  SKILL_PASS_PERCENT,
} from '../utils/progression';
import { getTodayIso } from '../utils/storage';
import { DailyMissionsPanel } from './DailyMissionsPanel';
import {
  CloudAccountButton,
  CloudAccountViewModel,
} from './CloudAccountButton';
import { CartoonArrowIcon, DuckCoinIcon } from './LobbyMascots';
import {
  JournalCornerVines,
  JournalFileTabs,
  SparkleStarIcon,
  StorybookDividerTitle,
  WaxSealBadge,
} from './StorybookOrnaments';

interface CareerMapProps {
  progress: PlayerProgress;
  account?: CloudAccountViewModel | null;
  authReady?: boolean;
  isSigningIn?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onSyncNow?: () => void;
  selectedLevel: LevelId;
  onSelectLevel: (level: LevelId) => void;
  onBackToTitle: () => void;
  onToggleMute: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
  onOpenVocabDeck: (topic: TopicModule) => void;
  onOpenVocabArena: (topicId?: string) => void;
  onOpenOxfordLibrary: () => void;
  onOpenShadowing: (topicId?: string) => void;
  onOpenShop?: () => void;
  onStartSkill: (topic: TopicModule, skill: SkillType) => void;
  onStartPeriodicTest: (test: PeriodicTest) => void;
  onClaimMission: (missionId: string) => void;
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

function renderSkillIcon(skill: SkillType, className = 'w-5 h-5 shrink-0') {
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
  onSignIn,
  onSignOut,
  onSyncNow,
  selectedLevel,
  onSelectLevel,
  onBackToTitle,
  onToggleMute,
  onSelectTheme,
  onOpenVocabDeck,
  onOpenVocabArena,
  onOpenOxfordLibrary,
  onOpenShadowing,
  onOpenShop,
  onStartSkill,
  onStartPeriodicTest,
  onClaimMission,
  onOpenAnalytics,
}) => {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [focusedSkill, setFocusedSkill] = useState<SkillType>('vocabulary');
  const [topicFilter, setTopicFilter] = useState<'all' | 'pending' | 'done'>('all');

  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const rank = getCareerRank(progress.xp);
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
  const filteredLevelTopics = levelTopics.filter((t) => {
    const done = (progress.moduleProgress[t.id]?.completedSkills?.length ?? 0) >= 5;
    if (topicFilter === 'pending') return !done;
    if (topicFilter === 'done') return done;
    return true;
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
  const allKnownVocab = getAllKnownVocab(progress.customVocabDecks);
  const dueSrsWords = getDueVocabItems(progress.vocabSrs, allKnownVocab);
  const weakSrsWords = getWeakVocabItems(progress.vocabSrs, allKnownVocab);
  const reviewPool = dueSrsWords.length > 0 ? dueSrsWords : weakSrsWords;
  const reviewedCount = Object.keys(progress.vocabSrs ?? {}).length;

  const bestTestAttempt = levelTest
    ? progress.testHistory
        .filter((a) => a.testId === levelTest.id)
        .sort((a, b) => b.scorePercent - a.scorePercent)[0]
    : undefined;

  const dailyPct = Math.min(
    100,
    Math.round((progress.dailyXp / Math.max(1, progress.dailyGoalXp)) * 100)
  );

  const todayMissionState = ensureTodayDailyMissions(
    progress.dailyMissions,
    getTodayIso(),
    progress.dailyXp
  );
  const completedMissionsCount = todayMissionState.missions.filter(
    (m) => m.progress >= m.target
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
      imageUrl: '/src/assets/images/lobby_card_oxford_1796618870895.jpg',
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

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      {/* Unified Royal Indigo Sticky HUD Header */}
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-1.5 sm:gap-3">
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

          <div className="flex items-center gap-1.5 sm:gap-4 text-xs sm:text-sm min-w-0 text-white">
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

            <span aria-hidden="true" className="text-white/25 hidden sm:inline">|</span>

            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[#D6D0F0] text-xs sm:text-sm font-bold whitespace-nowrap hidden md:inline">
                Mục tiêu ngày
              </span>
              <div className="w-12 sm:w-28 h-3 bg-[#1F1C3D] border-2 border-[#181424] rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-[#45D68E] transition-all duration-200"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[11px] sm:text-xs text-white font-bold whitespace-nowrap">
                {progress.dailyXp}/{progress.dailyGoalXp}
              </span>
            </div>

            <span aria-hidden="true" className="text-white/25 hidden md:inline">|</span>

            <div className="hidden md:flex items-center gap-1.5 shrink-0">
              <Trophy className="w-4 h-4 text-[#FFCA58]" />
              <span className="font-mono-num font-bold text-[#52E09A]">
                {progress.xp} XP
              </span>
            </div>

            {onOpenShop && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onOpenShop();
                }}
                aria-label={`Mở Cửa hàng Vịt (${duckCoins} Duck-Coin)`}
                className="btn-game-3d h-9 px-2.5 sm:px-3 rounded-xl bg-[#FFCA58] hover:bg-[#FFD87A] text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center gap-1.5 font-extrabold text-xs shrink-0 cursor-pointer"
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
                isDark={activeThemeId === 'night_study'}
                compact
                onSignIn={onSignIn}
                onSignOut={onSignOut}
                onSyncNow={onSyncNow}
              />
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onOpenAnalytics();
              }}
              aria-label="Hồ sơ năng lực"
              className={`h-10 px-2.5 sm:px-3.5 rounded-xl ${theme.btnSecondary} flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer`}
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

      {/* Main Campaign Container on Lavender Canvas */}
      <main className="flex-1 px-3 sm:px-8 pt-4 sm:pt-6">
        <div className="max-w-[1240px] mx-auto">
          {/* Top Greeting & Free Explore Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 mb-4">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl font-mono-num font-bold text-base sm:text-lg flex items-center justify-center border-[3px] border-[#181424] shadow-[0_4px_0_#181424] shrink-0 ${frameStyleClass}`}
              >
                Lv.{rank.tierNum}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[#322C4A] dark:text-[#D6D0F0] font-bold leading-snug break-words">
                  Bản đồ Chiến dịch ·{' '}
                  {equippedTitle ? (
                    <span className="text-[#B45309] dark:text-[#FFCA58] font-extrabold">
                      {equippedTitle}
                    </span>
                  ) : (
                    <span className={theme.accentText}>{theme.nameVi}</span>
                  )}
                  {(activeXpBoosts > 0 || activeHeartBoosts > 0 || streakShields > 0) && (
                    <span className="ml-2 font-mono-num text-[11px] text-[#178A52] dark:text-[#52E09A]">
                      {activeXpBoosts > 0 ? `· x2 XP (${activeXpBoosts})` : ''}
                      {activeHeartBoosts > 0 ? ` · 5 Tim (${activeHeartBoosts})` : ''}
                      {streakShields > 0 ? ` · Khiên (${streakShields})` : ''}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-0.5">
                  <h1 className="font-cartoon text-xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                    <span className="marker-highlight">{rank.titleVi}</span>
                  </h1>
                  <div className="flex items-center gap-2">
                    <div className="w-20 sm:w-24 h-3 bg-white dark:bg-[#292B48] rounded-full overflow-hidden border-2 border-[#181424] dark:border-[#4E517A]">
                      <div
                        className={`h-full ${theme.progressFill}`}
                        style={{ width: `${rank.pctToNext}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs text-[#181424] dark:text-[#F2EFFA] font-bold whitespace-nowrap">
                      {progress.xp}/{rank.nextThreshold} XP
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
              {/* Mobile/Tablet Theme Switcher */}
              <div className="flex lg:hidden items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#292B48] border-[3px] border-[#181424] dark:border-[#4E517A] flex-1 sm:flex-initial justify-between">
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
                      className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex-1 sm:flex-initial cursor-pointer ${
                        active
                          ? `${theme.mintBand} border-2 border-[#181424]`
                          : 'text-[#554F73] dark:text-[#ACA6CF] hover:text-[#181424] dark:hover:text-white'
                      }`}
                    >
                      {GAME_THEMES[tid].shortNameVi}
                    </button>
                  );
                })}
              </div>

              <div className="min-h-[42px] px-4 py-2 rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] bg-[#F6F1E5] dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 sm:whitespace-nowrap shrink-0 w-full sm:w-auto shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18]">
                <Compass className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                <span>
                  Lộ trình tuần tự · Đang mở{' '}
                  <strong className="font-mono-num">{highestUnlockedLevel}</strong> (
                  {progress.unlockedLevels.length}/{LEVELS.length})
                </span>
              </div>
            </div>
          </div>

          {/* Chunky Cartoon Folder File Tabs along Top of Royal Indigo Board */}
          <JournalFileTabs
            tabs={[
              {
                id: 'quests',
                label: 'CHẶNG HỌC',
                colorClass: theme.mintBand,
                active: true,
                onClick: () => {},
              },
              {
                id: 'skills',
                label: 'KỸ NĂNG',
                colorClass: theme.lavenderBand,
                onClick: () => {
                  const fallbackReadiness = getLevelStageReadiness(
                    progress,
                    highestUnlockedLevel
                  );
                  const topicToStart = isLevelUnlocked
                    ? stageReadiness.nextRecommendedTopic ?? levelTopics[0]
                    : fallbackReadiness.nextRecommendedTopic ??
                      TOPICS.find((t) => t.levelId === highestUnlockedLevel);
                  if (topicToStart) {
                    if (!isLevelUnlocked) {
                      onSelectLevel(highestUnlockedLevel);
                    }
                    onStartSkill(topicToStart, focusedSkill);
                  }
                },
              },
              {
                id: 'oxford',
                label: 'OXFORD 3000',
                colorClass: theme.lavenderBand,
                onClick: onOpenOxfordLibrary,
              },
              {
                id: 'vocab',
                label: '5 GAME TỪ VỰNG',
                colorClass: theme.lavenderBand,
                onClick: () =>
                  onOpenVocabArena(
                    isLevelUnlocked
                      ? levelTopics[0]?.id
                      : TOPICS.find((t) => t.levelId === highestUnlockedLevel)?.id
                  ),
              },
              {
                id: 'shadowing',
                label: 'SHADOWING',
                colorClass: theme.lavenderBand,
                onClick: () =>
                  onOpenShadowing(
                    isLevelUnlocked
                      ? levelTopics[0]?.id
                      : TOPICS.find((t) => t.levelId === highestUnlockedLevel)?.id
                  ),
              },
              {
                id: 'shop',
                label: 'CỬA HÀNG',
                colorClass: 'bg-[#FFCA58] text-[#181424]',
                onClick: () => onOpenShop?.(),
              },
              {
                id: 'status',
                label: 'HỒ SƠ',
                colorClass: theme.tanBand,
                onClick: onOpenAnalytics,
              },
              {
                id: 'home',
                label: 'TRANG CHỦ',
                colorClass: theme.tanBand,
                onClick: onBackToTitle,
              },
            ]}
          />

          {/* Main Royal Indigo Board Panel */}
          <div className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-6 lg:p-7 space-y-6`}>
            <JournalCornerVines />

            {/* TODAY FOCUS STRIP */}
            <section
              aria-label="Việc cần làm hôm nay"
              className="rounded-2xl journal-inner-card p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch"
            >
              {/* 1. SRS Review Focus */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 pb-2.5 md:pb-0 border-b-2 md:border-b-0 md:pr-3 md:border-r-2 border-[#181424]/15 dark:border-[#4E517A] min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#FFCA58] border-2 border-[#181424] flex items-center justify-center shrink-0">
                    <Brain className="w-4 h-4 text-[#181424]" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#554F73] dark:text-[#ACA6CF]">
                      Việc cần làm · SRS
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] truncate">
                      {reviewPool.length > 0
                        ? `${reviewPool.length} từ cần ôn ngay`
                        : `${reviewedCount} từ đang nhớ vững`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    reviewPool.length > 0
                      ? openSrsReviewDeck()
                      : onOpenVocabArena(levelTopics[0]?.id)
                  }
                  className={`w-full xl:w-auto min-h-[38px] px-3 rounded-xl ${theme.btnPrimary} font-cartoon text-xs font-bold flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  {reviewPool.length > 0 ? 'Ôn ngay' : 'Luyện từ'}
                </button>
              </div>

              {/* 2. Daily Mission & Goal Focus */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 pb-2.5 md:pb-0 border-b-2 md:border-b-0 md:px-1 md:border-r-2 border-[#181424]/15 dark:border-[#4E517A] min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-9 h-9 rounded-xl ${theme.mintBand} border-2 border-[#181424] flex items-center justify-center shrink-0`}>
                    <Target className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#554F73] dark:text-[#ACA6CF]">
                      Nhiệm vụ hôm nay
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] truncate">
                      {completedMissionsCount}/{todayMissionState.missions.length} xong · {dailyPct}% XP
                    </div>
                  </div>
                </div>
                {firstUnfinishedMission && (
                  <button
                    type="button"
                    onClick={() => handleQuickMissionAction(firstUnfinishedMission)}
                    className={`w-full xl:w-auto min-h-[38px] px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer`}
                  >
                    Làm tiếp
                  </button>
                )}
              </div>

              {/* 3. Oxford 3000 Office Library Focus */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 md:pl-1 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-9 h-9 rounded-xl ${theme.lavenderBand} border-2 border-[#181424] flex items-center justify-center shrink-0`}>
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#554F73] dark:text-[#ACA6CF]">
                      Kho Oxford 3000
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] truncate font-mono-num">
                      {oxfordMasteredCount}/{OXFORD_3000_VOCAB.length} đã thuộc
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    onOpenOxfordLibrary();
                  }}
                  className={`w-full xl:w-auto min-h-[38px] px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  Mở kho
                </button>
              </div>
            </section>

            {/* HORIZONTAL LEVEL SELECTOR STRIP (A1 - C1) */}
            <section aria-label="Lộ trình chặng cấp độ A1 đến C1" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StorybookDividerTitle title="LỘ TRÌNH CHẶNG (A1 – C1)" />
                <span className="text-xs font-semibold text-[#D6D0F0]">
                  Chặng đang chọn:{' '}
                  <strong className="text-[#52E09A]">
                    {activeLevelMeta.id} · {activeLevelMeta.nameVi}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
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
                      className={`p-3 rounded-2xl border-[3px] text-left flex flex-col justify-between gap-2 transition-all duration-150 cursor-pointer ${
                        lvl.id === 'C1' ? 'col-span-2 sm:col-span-1' : ''
                      } ${
                        active
                          ? 'bg-[#45D68E] text-[#112A1E] border-[#181424] shadow-[0_5px_0_#181424]'
                          : 'journal-inner-card hover:brightness-98'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg border-2 border-[#181424] font-mono-num text-xs font-bold ${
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
                        <div className={`font-cartoon text-xs sm:text-sm font-bold leading-snug break-words ${active ? '' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                          {lvl.nameVi}
                        </div>
                        <div className={`text-[11px] font-semibold leading-snug break-words mt-0.5 ${active ? 'opacity-85' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                          {lvl.rankVi}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* TWO-COLUMN SPREAD: LEFT = MISSIONS + SRS + OXFORD | RIGHT = SKILLS + TOPICS + TEST */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 pt-4 border-t-2 border-white/15 lg:divide-x-2 lg:divide-white/15">
              {/* LEFT COLUMN */}
              <div className="lg:col-span-5 lg:pr-5 space-y-5 min-w-0">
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
                      sublabel={`Cấp bậc ${rank.tierNum}/5 · ${progress.xp} XP`}
                      tone={rank.tierNum >= 4 ? 'gold' : rank.tierNum >= 2 ? 'sage' : 'crimson'}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        onOpenAnalytics();
                      }}
                      className={`h-8 px-2.5 rounded-xl ${theme.btnDashed} text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Xem biểu đồ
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={openSrsReviewDeck}
                        className={`min-h-[40px] px-3 py-2 rounded-xl font-cartoon font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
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
                        className={`btn-game-3d min-h-[40px] px-3 py-2 rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] hover:brightness-95 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>Mini-Game Từ yếu</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
                      Mở Thẻ Lật 3D hoặc chơi Mini-Game từ vựng để hệ thống ghi nhận mức nhớ và tự động nhắc bạn ôn đúng lúc.
                    </p>
                  )}
                </section>

                {/* Featured Oxford 3000 Office Library Card */}
                <section
                  aria-label="Kho từ vựng Oxford 3000 Văn phòng"
                  className="rounded-2xl journal-inner-card p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#45D68E] border-2 border-[#181424] flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4 text-[#112A1E]" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                          Kho Oxford 3000 Văn Phòng
                        </h3>
                        <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] font-medium">
                          {OFFICE_TOPICS_META.length} chủ đề công sở · A1–C1
                        </p>
                      </div>
                    </div>
                    <span className={`font-mono-num text-xs font-bold ${theme.accentText} whitespace-nowrap shrink-0`}>
                      {oxfordMasteredCount}/{OXFORD_3000_VOCAB.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onOpenOxfordLibrary();
                    }}
                    className={`w-full min-h-[42px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                  >
                    <BookOpen className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                    <span>Mở Kho Từ Vựng ({OXFORD_3000_VOCAB.length} từ)</span>
                  </button>
                </section>
              </div>

              {/* RIGHT COLUMN: 5 SKILL TILES + TOPIC CARDS + PERIODIC TEST */}
              <div className="lg:col-span-7 lg:pl-4 space-y-6 min-w-0">
                <section aria-label="Bảng Kỹ năng Công sở" className="space-y-3.5">
                  <StorybookDividerTitle title="KỸ NĂNG TRỌNG TÂM" />

                  <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                    {SKILL_ORDER.map((skill) => {
                      const isSelected = focusedSkill === skill;
                      const style = SKILL_TILE_COLORS[skill];
                      return (
                        <motion.button
                          key={skill}
                          type="button"
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            audioEngine.playTap();
                            setFocusedSkill(skill);
                          }}
                          className="flex flex-col items-center gap-1.5 cursor-pointer group min-w-0"
                        >
                          <div
                            className={`relative w-full aspect-square max-w-[56px] sm:max-w-[70px] rounded-2xl border-[3px] border-[#181424] p-1 sm:p-1.5 transition-all ${
                              isSelected
                                ? 'bg-[#FFCA58] shadow-[0_5px_0_#181424] -translate-y-0.5'
                                : 'bg-white dark:bg-[#292B48] group-hover:bg-[#F6F1E5] shadow-[0_3px_0_#181424]'
                            }`}
                          >
                            <div
                              className={`w-full h-full rounded-xl ${style.boxBg} border-2 border-[#181424] flex items-center justify-center`}
                            >
                              {renderSkillIcon(skill, `w-5 h-5 sm:w-6 sm:h-6 ${style.iconColor}`)}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] sm:text-xs text-center leading-tight w-full break-words ${
                              isSelected
                                ? 'font-cartoon font-bold text-[#FFCA58]'
                                : 'font-semibold text-[#D6D0F0]'
                            }`}
                          >
                            {SKILL_META[skill].shortVi}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Skill Spotlight Description Box */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={focusedSkill}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="rounded-2xl journal-inner-card p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-8 h-8 rounded-lg ${SKILL_TILE_COLORS[focusedSkill].boxBg} border-2 border-[#181424] flex items-center justify-center`}>
                            {renderSkillIcon(focusedSkill, `w-4 h-4 ${SKILL_TILE_COLORS[focusedSkill].iconColor}`)}
                          </span>
                          <span className="font-cartoon text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                            {SKILL_META[focusedSkill].labelVi}
                          </span>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                          Chặng {activeLevelMeta.id} · {activeLevelMeta.nameEn}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        {SKILL_META[focusedSkill].descriptionVi} — {activeLevelMeta.descriptionVi}
                      </p>

                      <div className="pt-2 border-t-2 border-[#181424]/15 dark:border-[#4E517A] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                          {isLevelUnlocked
                            ? `Mở khóa: ${activeLevelMeta.nameVi}`
                            : 'Chưa mở khóa chặng này'}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {focusedSkill === 'speaking' && (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playTap();
                                onOpenShadowing(
                                  isLevelUnlocked
                                    ? levelTopics[0]?.id
                                    : TOPICS.find((t) => t.levelId === highestUnlockedLevel)?.id
                                );
                              }}
                              className={`h-9 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                            >
                              <Mic className={`w-3.5 h-3.5 ${theme.accentText}`} />
                              <span>Phòng Shadowing</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!isLevelUnlocked || !levelTopics[0]}
                            onClick={() => {
                              if (levelTopics[0]) {
                                audioEngine.playTap();
                                onStartSkill(levelTopics[0], focusedSkill);
                              }
                            }}
                            className={`h-9 px-4 rounded-xl font-cartoon text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                          >
                            Luyện {SKILL_META[focusedSkill].shortVi} ngay
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </section>

                {/* Active Stage Topics */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedLevel}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-6"
                  >
                    <section aria-label="Chủ đề thực hành" className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-0.5">
                          <StorybookDividerTitle title={`CHỦ ĐỀ ${activeLevelMeta.id} (${levelTopics.length} TÌNH HUỐNG)`} />
                          <p className="text-xs font-semibold text-[#D6D0F0]">
                            {doneTopicsCount}/{levelTopics.length} chủ đề hoàn thành ·{' '}
                            <span className="font-mono-num text-[#52E09A]">{levelVocabTotal}</span> từ vựng công sở {activeLevelMeta.id}
                          </p>
                        </div>

                        <div
                          role="tablist"
                          aria-label="Lọc chủ đề theo tiến độ"
                          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#221E43] border-2 border-[#181424] self-start sm:self-auto"
                        >
                          {(
                            [
                              { id: 'all', label: `Tất cả (${levelTopics.length})` },
                              { id: 'pending', label: `Chưa xong (${pendingTopicsCount})` },
                              { id: 'done', label: `Đã xong (${doneTopicsCount})` },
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
                                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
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

                      {!isLevelUnlocked && (
                        <div className={`text-xs sm:text-sm ${theme.pinkBand} border-[3px] border-[#181424] rounded-2xl px-4 py-3 font-semibold shadow-[0_3px_0_#181424] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}>
                          <div className="flex items-start gap-2">
                            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                              Chặng <strong>{selectedLevel}</strong> đang khóa. Bạn cần hoàn thành đầy đủ các chủ đề, Shadowing, từ vựng của chặng{' '}
                              <strong>{prevLevelId ?? 'trước'}</strong> và vượt qua Bài kiểm tra Định kỳ{' '}
                              <strong>{prevLevelId ?? ''}</strong> (&ge; {prevLevelTest?.passingScore ?? 75}%) để mở khóa tiếp.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              onSelectLevel(highestUnlockedLevel);
                            }}
                            className={`min-h-[36px] px-3.5 rounded-xl font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer ${theme.btnPrimary}`}
                          >
                            Về chặng {highestUnlockedLevel}
                          </button>
                        </div>
                      )}

                      {filteredLevelTopics.length === 0 ? (
                        <div className="rounded-2xl journal-inner-card p-5 text-center space-y-2.5">
                          <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                            {topicFilter === 'pending'
                              ? `Tuyệt vời! Bạn đã hoàn thành toàn bộ ${levelTopics.length} chủ đề ở chặng ${selectedLevel}.`
                              : `Chưa có chủ đề nào hoàn thành cả 5 kỹ năng ở chặng ${selectedLevel}.`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setTopicFilter('all');
                            }}
                            className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                          >
                            Xem tất cả {levelTopics.length} chủ đề
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {filteredLevelTopics.map((topic, tIdx) => {
                            const modProg = progress.moduleProgress[topic.id];
                            const completedCount = modProg?.completedSkills?.length ?? 0;
                            const isFullyMastered = completedCount >= 5;
                            const topicOrder = levelTopics.findIndex((x) => x.id === topic.id) + 1;

                            return (
                              <motion.article
                                key={topic.id}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.16, delay: Math.min(tIdx, 5) * 0.03 }}
                                className={`rounded-2xl journal-inner-card overflow-hidden ${
                                  !isLevelUnlocked ? 'opacity-70' : ''
                                }`}
                              >
                                <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3.5 sm:gap-4 border-b-2 border-[#181424]/15 dark:border-[#4E517A] bg-[#F6F1E5] dark:bg-[#22243E]">
                                  <div className="w-full sm:w-36 aspect-[16/10] sm:aspect-auto sm:h-28 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] bg-white shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] overflow-hidden shrink-0">
                                    {!brokenImages[topic.id] ? (
                                      <img
                                        src={topic.imageUrl}
                                        alt={topic.titleVi}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setBrokenImages((prev) => ({ ...prev, [topic.id]: true }))
                                        }
                                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.05]"
                                      />
                                    ) : (
                                      <div className="h-full w-full flex items-center justify-center text-[#554F73] dark:text-[#ACA6CF] text-xs font-bold p-2 text-center">
                                        {topic.titleEn}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex-1 flex flex-col justify-between gap-2.5 min-w-0">
                                    <div>
                                      <div className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-bold ${theme.accentText}`}>
                                        <span className="min-w-0 break-words leading-snug">
                                          {String(topicOrder).padStart(2, '0')}. {topic.roleTitleVi} · {topic.titleEn}
                                        </span>
                                      <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA] whitespace-nowrap shrink-0">
                                        ★ {completedCount}/5
                                      </span>
                                    </div>
                                    <h3 className="font-cartoon text-lg sm:text-xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug mt-0.5 break-words">
                                      {topic.titleVi}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed mt-1 break-words">
                                      {topic.subtitleVi}
                                    </p>
                                  </div>

                                  {isFullyMastered && (
                                    <div className="pt-0.5">
                                      <WaxSealBadge
                                        label="Hoàn thành 5/5 kỹ năng"
                                        sublabel="Đã đóng dấu tinh thông chủ đề"
                                        tone="sage"
                                      />
                                    </div>
                                  )}

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <button
                                      type="button"
                                      disabled={!isLevelUnlocked}
                                      onClick={() => {
                                        audioEngine.playFlip();
                                        onOpenVocabDeck(topic);
                                      }}
                                      className={`min-h-[44px] py-2 px-3 rounded-xl ${theme.btnDashed} disabled:opacity-50 disabled:cursor-not-allowed font-bold text-xs flex items-center justify-between gap-2 cursor-pointer`}
                                    >
                                      <span className="flex items-center gap-1.5 min-w-0 text-left leading-snug">
                                        <Layers className={`w-3.5 h-3.5 ${theme.accentText} shrink-0`} />
                                        <span>Thẻ Lật 3D ({topic.vocab.length} từ)</span>
                                      </span>
                                      <span className={`${theme.accentText} whitespace-nowrap shrink-0`}>&rarr;</span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={!isLevelUnlocked}
                                      onClick={() => {
                                        audioEngine.playTap();
                                        onOpenVocabArena(topic.id);
                                      }}
                                      className={`btn-game-3d min-h-[44px] py-2 px-3 rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] hover:brightness-95 font-bold text-xs flex items-center justify-center gap-1.5 text-center leading-snug cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed`}
                                    >
                                      <Play className="w-3.5 h-3.5 shrink-0" />
                                      <span>5 Mini-Game Từ vựng</span>
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* 5 Skill Launch Buttons */}
                              <div className="p-3 sm:p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {SKILL_ORDER.map((skill) => {
                                  const isDone = modProg?.completedSkills?.includes(skill);
                                  const best = modProg?.bestScores?.[skill];
                                  const count = topic.exercises[skill].length;
                                  if (count === 0) return null;

                                  return (
                                    <button
                                      key={skill}
                                      type="button"
                                      disabled={!isLevelUnlocked}
                                      onClick={() => {
                                        audioEngine.playTap();
                                        onStartSkill(topic, skill);
                                      }}
                                      className={`btn-game-3d min-h-[54px] px-2.5 py-2 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-left flex flex-col justify-between gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] ${
                                        skill === 'writing' ? 'col-span-2 sm:col-span-1' : ''
                                      } ${
                                        isDone
                                          ? `${theme.mintBand}`
                                          : focusedSkill === skill
                                          ? 'bg-[#FFE380] text-[#181424]'
                                          : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323457] text-[#181424] dark:text-[#F2EFFA]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1 w-full">
                                        <span className="shrink-0">
                                          {renderSkillIcon(skill, 'w-3.5 h-3.5')}
                                        </span>
                                        <span className="flex items-center gap-1 shrink-0">
                                          {best !== undefined && (
                                            <span className="font-mono-num text-[11px] font-bold opacity-80">
                                              {best}%
                                            </span>
                                          )}
                                          {isDone ? (
                                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                                          ) : (
                                            <Play className="w-3 h-3 opacity-65" />
                                          )}
                                        </span>
                                      </div>
                                      <div className="text-xs font-bold leading-tight break-words w-full">
                                        {SKILL_META[skill].shortVi}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.article>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Periodic Assessment Area Box (4 Skills + Sequential Mastery Gate) */}
                    {levelTest && (
                      <section className="space-y-3">
                        <StorybookDividerTitle title="KIỂM TRA ĐỊNH KỲ (NGHE · NÓI · ĐỌC · VIẾT)" />

                        <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className={`flex flex-wrap items-center gap-2 text-xs font-bold ${theme.accentText}`}>
                                <Compass className="w-4 h-4 shrink-0" />
                                <span>Cửa ải Thăng cấp {levelTest.levelId}</span>
                                <span aria-hidden="true" className="opacity-40">·</span>
                                <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                  {levelTest.questions.length} thử thách · Đạt &ge; {levelTest.passingScore}% (&ge; {EXAM_MIN_SKILL_PERCENT}%/kỹ năng)
                                </span>
                              </div>
                              <h3 className="font-cartoon text-lg sm:text-xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                                {levelTest.titleVi}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                                {levelTest.subtitleVi}
                              </p>

                              {/* 4-Skill Exam Breakdown Pills */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {EXAM_FOUR_SKILLS.map((sk) => {
                                  const count = levelTest.questions.filter((q) => q.skill === sk).length;
                                  if (count === 0) return null;
                                  return (
                                    <span
                                      key={sk}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border-2 border-[#181424] text-[11px] font-bold ${SKILL_TILE_COLORS[sk].boxBg} ${SKILL_TILE_COLORS[sk].iconColor}`}
                                    >
                                      {renderSkillIcon(sk, 'w-3.5 h-3.5')}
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
                                    : !stageReadiness.allTopicsCompleted
                                    ? `Cần xong ${stageReadiness.totalSkillsCount - stageReadiness.completedSkillsCount} kỹ năng`
                                    : !stageReadiness.allShadowingCompleted
                                    ? `Cần ${stageReadiness.shadowingRequiredCount - stageReadiness.shadowingCompletedCount} bài Shadowing`
                                    : `Cần thuộc thêm ${stageReadiness.levelVocabRequiredCount - stageReadiness.levelVocabMasteredCount} từ ${levelTest.levelId}`}
                                </span>
                              </button>

                              {isLevelUnlocked &&
                              !stageReadiness.allTopicsCompleted &&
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
                                  className={`w-full sm:w-auto min-h-[40px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <Play className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Học tiếp: {SKILL_META[stageReadiness.nextRecommendedSkill].shortVi}
                                  </span>
                                </button>
                              ) : isLevelUnlocked && !stageReadiness.allShadowingCompleted ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    onOpenShadowing(levelTopics[0]?.id);
                                  }}
                                  className={`w-full sm:w-auto min-h-[40px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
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
                                  className={`w-full sm:w-auto min-h-[40px] px-4 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                                >
                                  <Layers className="w-3.5 h-3.5 shrink-0" />
                                  <span>Ôn từ vựng chặng {levelTest.levelId}</span>
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* Sequential Prerequisite Checklist for this Stage */}
                          <div className="pt-3 border-t-2 border-[#181424]/15 dark:border-[#4E517A] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                              <span>
                                Điều kiện mở Bài thi Chặng {levelTest.levelId}: 100% Chủ đề (&ge; {SKILL_PASS_PERCENT}%/kỹ năng) · Shadowing · Từ vựng
                              </span>
                              <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                {stageReadiness.completedTopicsCount}/{stageReadiness.totalTopicsCount} chủ đề · {stageReadiness.completedSkillsCount}/{stageReadiness.totalSkillsCount} kỹ năng
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {stageReadiness.topics.map((tr, trIdx) => (
                                <div
                                  key={tr.topic.id}
                                  className={`rounded-xl px-3 py-2 border-2 flex items-center justify-between gap-2 text-xs font-semibold ${
                                    tr.isCompleted
                                      ? `${theme.mintBand} border-[#181424]`
                                      : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/25 dark:border-[#4E517A] text-[#322C4A] dark:text-[#D6D0F0]'
                                  }`}
                                >
                                  <span className="truncate">
                                    {String(trIdx + 1).padStart(2, '0')}. {tr.topic.titleVi}
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono-num font-bold whitespace-nowrap shrink-0">
                                    {tr.completedSkills.length}/{tr.requiredSkills.length}
                                    {tr.isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                                    Luyện Shadowing chặng {levelTest.levelId}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono-num font-bold">
                                    {Math.min(stageReadiness.shadowingCompletedCount, stageReadiness.shadowingRequiredCount)}/{stageReadiness.shadowingRequiredCount} bài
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
                                    {Math.min(stageReadiness.levelVocabMasteredCount, stageReadiness.levelVocabRequiredCount)}/{stageReadiness.levelVocabRequiredCount} từ
                                  </span>
                                  {stageReadiness.allVocabMastered ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : isLevelUnlocked ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        audioEngine.playTap();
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
    </div>
  );
};
