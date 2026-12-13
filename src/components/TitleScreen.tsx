import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  GraduationCap,
  Headphones,
  Map,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../data/curriculum';
import { getEquippedTitleLabel } from '../data/duckShopCatalog';
import { GRAMMAR_LESSONS } from '../data/grammarLessons';
import { OXFORD_3000_VOCAB } from '../data/oxford3000';
import { SHADOWING_DRILLS } from '../data/shadowingScripts';
import { getTotalSkillStudioCount } from '../data/skillsStudioData';
import { GameThemeId, PlayerProgress } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES, getCareerRank } from '../utils/gameTheme';
import {
  getRecommendedNextStep,
  RecommendedNextStep,
} from '../utils/recommendedNextStep';
import { getDueMistakes } from '../utils/smartReviewEngine';
import { StudioSkillTab } from './SkillsLabView';
import { AnimatedNumber, AnimatedXpBar } from './AnimatedXpBar';
import {
  CloudAccountButton,
  CloudAccountViewModel,
} from './CloudAccountButton';
import {
  CartoonPushPin,
  DetectiveDuoMascots,
  DuckCoinIcon,
  HeroGooseMascot,
} from './LobbyMascots';

interface TitleScreenProps {
  progress: PlayerProgress;
  account?: CloudAccountViewModel | null;
  authReady?: boolean;
  isSigningIn?: boolean;
  isResettingData?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onSyncNow?: () => void;
  onResetAllData?: () => void;
  onStart: () => void;
  onOpenVocabArena: () => void;
  onOpenOxfordLibrary: () => void;
  onOpenGrammar?: () => void;
  onOpenSmartReview?: () => void;
  onOpenSkillsStudio?: (skill?: StudioSkillTab) => void;
  onOpenPlacement?: () => void;
  onLaunchRecommended?: (step: RecommendedNextStep) => void;
  onOpenShop?: () => void;
  onOpenAnalytics?: () => void;
  onUpdateDailyGoal?: (goalXp: number) => void;
  onToggleMute: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
}

interface LobbyModeSlide {
  id:
    | 'campaign'
    | 'smart_review'
    | 'skills_studio'
    | 'grammar'
    | 'oxford'
    | 'minigames';
  tag: string;
  title: string;
  ctaLabel: string;
  subtitle: string;
  imageUrl: string;
  onLaunch: () => void;
}

const DAILY_GOALS = [100, 150, 250, 400];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  account = null,
  authReady = true,
  isSigningIn = false,
  isResettingData = false,
  onSignIn,
  onSignOut,
  onSyncNow,
  onResetAllData,
  onStart,
  onOpenVocabArena,
  onOpenOxfordLibrary,
  onOpenGrammar,
  onOpenSmartReview,
  onOpenSkillsStudio,
  onOpenPlacement,
  onLaunchRecommended,
  onOpenShop,
  onOpenAnalytics,
  onUpdateDailyGoal,
  onToggleMute,
  onSelectTheme,
}) => {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const activeThemeId: GameThemeId =
    progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const isDark = activeThemeId === 'night_study';
  const rank = getCareerRank(progress.xp, progress.unlockedLevels);
  const customTitle = getEquippedTitleLabel(progress.equippedCosmetics?.titleId);
  const duckCoins = progress.duckCoins ?? 0;
  const completedGrammarCount = (progress.completedGrammarIds ?? []).length;
  const completedStudioCount = (progress.completedSkillStudioIds ?? []).length;
  const shadowedCount = (progress.shadowedPhraseIds ?? []).length;
  const totalFourSkillStudio = getTotalSkillStudioCount() + SHADOWING_DRILLS.length;
  const completedFourSkillStudio = completedStudioCount + shadowedCount;
  const dueMistakeCount = getDueMistakes(progress.mistakeNotebook).length;
  const recommendedStep = getRecommendedNextStep(progress);
  const dailyGoalXpSafe = Math.max(1, progress.dailyGoalXp);
  const dailyGoalReached = progress.dailyXp >= dailyGoalXpSafe;

  const highestUnlocked =
    LEVELS.slice()
      .reverse()
      .find((l) => progress.unlockedLevels.includes(l.id)) ?? LEVELS[0];

  const dailyPct = Math.min(
    100,
    Math.round((progress.dailyXp / dailyGoalXpSafe) * 100)
  );
  const remainingDailyXp = Math.max(0, dailyGoalXpSafe - progress.dailyXp);

  const slides: LobbyModeSlide[] = [
    {
      id: 'campaign',
      tag: `Chặng ${highestUnlocked.id} · Lộ trình chính`,
      title: 'Chiến dịch A1 – C1',
      ctaLabel: progress.xp > 0 ? `Tiếp tục chặng ${highestUnlocked.id}` : 'Bắt đầu chặng A1',
      subtitle: 'Học tuần tự từng chặng Nghe, Nói, Đọc, Viết & thi vượt cấp',
      imageUrl: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
      onLaunch: onStart,
    },
    {
      id: 'smart_review',
      tag: `${dueMistakeCount} lỗi cần ôn · 5 phút đầu giờ`,
      title: 'Ôn tập Thông minh & Sổ tay Lỗi sai',
      ctaLabel: 'Mở Phòng Ôn 5 phút',
      subtitle: 'Ghi nhớ chủ động xen kẽ Từ vựng, Lỗi sai Ebbinghaus, Ngữ pháp & Nghe chép',
      imageUrl: '/src/assets/images/otter_tech_analytics_1797083421598.jpg',
      onLaunch: () => (onOpenSmartReview ? onOpenSmartReview() : onStart()),
    },
    {
      id: 'skills_studio',
      tag: `${completedFourSkillStudio}/${totalFourSkillStudio} bài A1 – C1`,
      title: 'Studio Nghe · Nói · Đọc · Viết',
      ctaLabel: 'Mở Studio 4 kỹ năng',
      subtitle: 'Hội thoại đa giọng, Shadowing phát âm, Đọc tài liệu & Viết email có chấm cấu trúc',
      imageUrl: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
      onLaunch: () => (onOpenSkillsStudio ? onOpenSkillsStudio('listening') : onStart()),
    },
    {
      id: 'grammar',
      tag: `${completedGrammarCount}/${GRAMMAR_LESSONS.length} chuyên đề + 100+ ĐTBQT`,
      title: 'Ngữ pháp Công sở',
      ctaLabel: 'Học Ngữ pháp',
      subtitle: '25 cấu trúc ngữ pháp chuẩn email, báo cáo, bảng tra ĐTBQT & bài tập thực hành',
      imageUrl: '/src/assets/images/otter_study_library_1797083417738.jpg',
      onLaunch: () => (onOpenGrammar ? onOpenGrammar() : onStart()),
    },
    {
      id: 'oxford',
      tag: `${OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} mục từ chuẩn`,
      title: 'Kho Oxford 3000',
      ctaLabel: 'Tra cứu Oxford 3000',
      subtitle: 'Từ vựng văn phòng thiết yếu có phiên âm, ví dụ & lịch ôn SRS',
      imageUrl: '/src/assets/images/otter_study_library_1797083417738.jpg',
      onLaunch: onOpenOxfordLibrary,
    },
    {
      id: 'minigames',
      tag: '5 chế độ ôn luyện',
      title: 'Đấu trường Từ vựng',
      ctaLabel: 'Chơi Mini-Game',
      subtitle: 'Ghép cặp tốc độ, Đấu Boss, Nghe phản xạ, Xếp chữ & Ô chữ',
      imageUrl: '/src/assets/images/otter_minigames_board_1797083417647.jpg',
      onLaunch: onOpenVocabArena,
    },
  ];

  const currentSlide = slides[activeSlideIdx];

  const handleStepSlide = useCallback(
    (delta: number) => {
      audioEngine.playFlip();
      setActiveSlideIdx((idx) => (idx + delta + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT') return;

      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        handleStepSlide(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleStepSlide(1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        audioEngine.playCorrect(2);
        currentSlide.onLaunch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSlide, handleStepSlide]);

  const outerBgClass = isDark ? 'bg-night-desk' : 'bg-lobby-lavender';

  const quickTiles = [
    {
      id: 'smart_review' as const,
      slideIndex: 1,
      title: 'Ôn thông minh 5 phút',
      desc: `${dueMistakeCount} lỗi cần ôn · Ghi nhớ chủ động`,
      icon: Brain,
      iconBg: 'bg-[#FFCA58] text-[#181424]',
      onClick: () => (onOpenSmartReview ? onOpenSmartReview() : onStart()),
    },
    {
      id: 'skills_studio' as const,
      slideIndex: 2,
      title: 'Nghe · Nói · Đọc · Viết',
      desc: `${completedFourSkillStudio}/${totalFourSkillStudio} bài thực chiến & Shadowing`,
      icon: Headphones,
      iconBg: 'bg-[#52E09A] text-[#0E2419]',
      onClick: () => (onOpenSkillsStudio ? onOpenSkillsStudio('listening') : onStart()),
    },
    {
      id: 'grammar' as const,
      slideIndex: 3,
      title: 'Ngữ pháp Công sở',
      desc: `${completedGrammarCount}/${GRAMMAR_LESSONS.length} bài · 100+ ĐTBQT & bài tập`,
      icon: GraduationCap,
      iconBg: 'bg-[#85D7FF] text-[#112638]',
      onClick: () => (onOpenGrammar ? onOpenGrammar() : onStart()),
    },
    {
      id: 'oxford' as const,
      slideIndex: 4,
      title: 'Kho Oxford 3000',
      desc: `${OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} từ công sở · SRS`,
      icon: BookOpen,
      iconBg: 'bg-[#CFC8F3] text-[#181424]',
      onClick: onOpenOxfordLibrary,
    },
  ];

  return (
    <div
      className={`relative min-h-[100dvh] w-full overflow-x-hidden ${outerBgClass} flex flex-col justify-center transition-colors duration-200`}
    >
      {/* Subtle Ambient Curves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-25"
      >
        <path
          d="M-80 120 Q 420 -60, 1080 280 T 1540 160"
          fill="none"
          stroke="white"
          strokeWidth="12"
          strokeOpacity="0.22"
        />
        <path
          d="M680 940 Q 980 560, 1490 420"
          fill="none"
          stroke="white"
          strokeWidth="10"
          strokeOpacity="0.16"
        />
      </svg>

      <div className="relative z-10 w-full max-w-[1140px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 pb-24 sm:py-6 flex flex-col gap-3 sm:gap-4">
        {/* TOP BAR: Clean 1-row Brand & Telemetry + Quick Preferences */}
        <header className="flex items-center justify-between gap-2 px-0.5 sm:px-1">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-[2.5px] flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] shadow-[0_3px_0_#0D0C18]'
                  : 'bg-[#3A356E] border-[#181424] shadow-[0_3px_0_#181424]'
              }`}
            >
              <Map className="w-5 h-5 text-[#52E09A]" />
            </div>
            <div className="min-w-0">
              <div
                className={`font-cartoon text-base sm:text-xl font-bold tracking-wide leading-none truncate ${
                  isDark ? 'text-[#F2EFFA]' : 'text-[#181424]'
                }`}
              >
                OfficeQuest
              </div>
              <p
                className={`text-[11px] sm:text-xs font-semibold mt-0.5 truncate ${
                  isDark ? 'text-[#ACA6CF]' : 'text-[#3C3766]'
                }`}
              >
                Tiếng Anh công sở A1 – C1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Desktop Unboxed Progress Telemetry */}
            <div
              className={`hidden md:flex items-center gap-2.5 text-xs sm:text-sm font-bold mr-1 ${
                isDark ? 'text-[#D6D0F0]' : 'text-[#24204A]'
              }`}
            >
              <span className="inline-flex items-center gap-1 font-mono-num">
                <Flame className="w-4 h-4 fill-[#FF9838] text-[#D96B16]" />
                {progress.streakDays} ngày
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span className="font-mono-num">Cấp {highestUnlocked.id}</span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span
                className={`font-mono-num ${
                  isDark ? 'text-[#52E09A]' : 'text-[#0F6E40]'
                }`}
              >
                {progress.xp.toLocaleString('vi-VN')} XP
              </span>
            </div>

            {onOpenShop && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onOpenShop();
                }}
                aria-label={`Mở Cửa hàng Rái cá, hiện có ${duckCoins} Xu Rái cá`}
                className="btn-game-3d min-h-[40px] px-2.5 sm:px-3 rounded-xl border-[2.5px] bg-[#FFCA58] hover:bg-[#FFD87A] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] flex items-center gap-1 sm:gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                <DuckCoinIcon className="w-4 h-4" />
                <span className="font-mono-num">{duckCoins.toLocaleString('vi-VN')}</span>
                <span className="hidden lg:inline">Cửa hàng</span>
              </button>
            )}

            {onOpenAnalytics && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onOpenAnalytics();
                }}
                aria-label="Hồ sơ năng lực"
                className={`btn-game-3d min-h-[40px] w-10 sm:w-auto sm:px-3 rounded-xl border-[2.5px] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18] hover:bg-[#323557]'
                    : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] hover:bg-white'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-[#4D468E] dark:text-[#CFC8F3]" />
                <span className="hidden lg:inline">Hồ sơ</span>
              </button>
            )}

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
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`btn-game-3d min-h-[40px] w-10 sm:w-auto sm:px-3 rounded-xl border-[2.5px] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18] hover:bg-[#323557]'
                  : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] hover:bg-white'
              }`}
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#D94E67]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
              )}
              <span className="hidden sm:inline">{progress.soundMuted ? 'Tắt âm' : 'Âm thanh'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playFlip();
                onSelectTheme(isDark ? 'game_lobby' : 'night_study');
              }}
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className={`btn-game-3d min-h-[40px] w-10 sm:w-auto sm:px-3 rounded-xl border-[2.5px] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18] hover:bg-[#323557]'
                  : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] hover:bg-white'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#FFCA58]" />
              ) : (
                <Moon className="w-4 h-4 text-[#3A356E]" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Ban ngày' : 'Ban đêm'}</span>
            </button>
          </div>
        </header>

        {/* Mobile/Tablet Unboxed Telemetry Line */}
        <div
          className={`flex md:hidden items-center justify-center gap-2.5 text-xs font-bold px-2 ${
            isDark ? 'text-[#D6D0F0]' : 'text-[#24204A]'
          }`}
        >
          <span className="inline-flex items-center gap-1 font-mono-num">
            <Flame className="w-3.5 h-3.5 fill-[#FF9838] text-[#D96B16]" />
            {progress.streakDays} ngày
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span className="font-mono-num">Cấp {highestUnlocked.id}</span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span
            className={`font-mono-num ${
              isDark ? 'text-[#52E09A]' : 'text-[#0F6E40]'
            }`}
          >
            {progress.xp.toLocaleString('vi-VN')} XP
          </span>
        </div>

        {/* MAIN ROYAL INDIGO LOBBY PANEL */}
        <main
          aria-label="Sảnh chào mừng OfficeQuest"
          className={`relative rounded-[24px] sm:rounded-[30px] ${theme.journalPageBg} ${theme.journalShellBorder} overflow-visible p-4 sm:p-7 lg:p-8`}
        >
          {/* Subtle Inner Curved Highlight */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 900 600"
              preserveAspectRatio="none"
              className="w-full h-full"
            >
              <path
                d="M 480 -40 Q 340 300, 500 640 L 940 640 L 940 -40 Z"
                fill={isDark ? '#2A2C4A' : '#403A77'}
                opacity="0.58"
              />
              <path
                d="M 495 -40 Q 355 300, 515 640"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.08"
                strokeWidth="3"
              />
            </svg>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* LEFT COLUMN: Welcome Copy + Hero Otter + Primary CTA + Daily Goal */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="space-y-2.5 text-center lg:text-left">
                <p className="text-xs font-bold text-[#FFCA58] tracking-wide">
                  {customTitle ? `${customTitle} · ` : ''}
                  Lv.{rank.tierNum} {rank.titleVi} · Chặng hiện tại: {highestUnlocked.id}
                </p>

                <div className="max-w-[340px] mx-auto lg:mx-0 space-y-1">
                  <AnimatedXpBar
                    percent={rank.pctToNext}
                    celebrateActive={rank.waitingForLevelUnlock || rank.isMaxRank}
                    celebrateKey={`title-rank-${rank.tierNum}-${progress.xp}`}
                    fillTone={rank.waitingForLevelUnlock || rank.isMaxRank ? 'gold' : 'emerald'}
                    heightClassName="h-2"
                    trackClassName="bg-[#1D193D] border border-white/20"
                    ariaLabel="Tiến độ cấp bậc sự nghiệp"
                    ariaValueNow={rank.pctToNext}
                    ariaValueMax={100}
                  />
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#DDD8F5] font-mono-num">
                    <span>
                      <AnimatedNumber value={progress.xp} localeFormat /> XP
                    </span>
                    <span>
                      {rank.isMaxRank
                        ? 'Cấp bậc tối đa'
                        : rank.waitingForLevelUnlock && rank.nextRequiredLevel
                        ? `Đủ XP · Mở ${rank.nextRequiredLevel} lên Lv.${rank.tierNum + 1}`
                        : `Mốc Lv.${rank.tierNum + 1}: ${rank.nextThreshold.toLocaleString('vi-VN')} XP`}
                    </span>
                  </div>
                </div>

                <h1 className="font-cartoon text-2xl sm:text-3xl lg:text-[32px] font-bold text-white leading-[1.18]">
                  {account?.learnerName
                    ? progress.xp > 0
                      ? `Chào ${account.learnerName}, sẵn sàng bứt tốc hôm nay`
                      : `Chào ${account.learnerName}, làm chủ tiếng Anh A1 – C1`
                    : progress.xp > 0
                    ? 'Sẵn sàng bứt tốc tiếng Anh công sở hôm nay'
                    : 'Làm chủ tiếng Anh công sở từ A1 đến C1'}
                </h1>

                <p className="text-sm text-[#DDD8F5] leading-relaxed max-w-md mx-auto lg:mx-0">
                  Luyện tập trung Nghe · Nói (Shadowing) · Đọc · Viết cùng 25 chuyên đề Ngữ pháp công sở và kho Oxford 3000.
                </p>
              </div>

              {/* Dominant Focal Anchor: Otter Mascot + Emerald CTA */}
              <div className="flex flex-col items-center w-full max-w-[380px] mx-auto lg:mx-0">
                <motion.div
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="-mb-3.5 relative z-10"
                >
                  <HeroGooseMascot
                    className="w-24 h-20 sm:w-28 sm:h-24"
                    equipped={progress.equippedCosmetics}
                    characterId={account?.otterCharacterId}
                  />
                </motion.div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    audioEngine.playCorrect(2);
                    onStart();
                  }}
                  className="lobby-btn-emerald relative z-20 w-full min-h-[58px] px-5 py-3 rounded-2xl font-cartoon text-lg sm:text-xl font-bold tracking-wide text-[#0E2419] cursor-pointer flex items-center justify-center gap-2.5"
                >
                  <span>
                    {progress.xp > 0
                      ? `Tiếp tục chặng ${highestUnlocked.id}`
                      : 'Bắt đầu hành trình A1'}
                  </span>
                  <ArrowRight className="w-5 h-5 shrink-0 stroke-[2.6]" />
                </motion.button>

                {/* Recommended Next Step + Placement shortcut */}
                <div className="w-full space-y-1.5 pt-2.5 px-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {onLaunchRecommended && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onLaunchRecommended(recommendedStep);
                        }}
                        className="inline-flex items-center gap-1.5 font-bold text-[#FFCA58] hover:underline cursor-pointer text-left"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Học gì hôm nay: {recommendedStep.ctaLabelVi} &rarr;</span>
                      </button>
                    )}
                    {onOpenPlacement && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenPlacement();
                        }}
                        className="inline-flex items-center gap-1 font-bold text-[#D6D0F0] hover:text-white hover:underline cursor-pointer ml-auto"
                      >
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {progress.placementLevel
                            ? `Xếp lớp (${progress.placementLevel})`
                            : 'Test xếp lớp 3 phút'}
                        </span>
                      </button>
                    )}
                  </div>
                  {recommendedStep.pillarSummary && (
                    <div className="text-[11px] font-semibold text-[#CFC8F3] text-left">
                      Tiến độ mở bài thi {recommendedStep.levelId}:{' '}
                      <span className="font-mono-num text-[#52E09A] font-bold">
                        {recommendedStep.pillarSummary.completedCount}/{recommendedStep.pillarSummary.totalPillars} trụ cột
                      </span>
                      {recommendedStep.pillarSummary.missingPillarsVi.length > 0 && (
                        <span>
                          {' '}· Còn thiếu: {recommendedStep.pillarSummary.missingPillarsVi.join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Daily Goal Progress Card */}
              <motion.div
                key={`daily-goal-card-${dailyGoalReached ? 'done' : 'open'}`}
                initial={dailyGoalReached ? { scale: 0.98 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                className="journal-soft-panel rounded-2xl p-3.5 sm:p-4 max-w-[380px] w-full mx-auto lg:mx-0"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#322C4A] dark:text-[#D6D0F0]">
                    Mục tiêu hôm nay
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#181424] dark:text-[#F2EFFA] inline-flex items-center gap-1">
                    {dailyGoalReached && (
                      <motion.span
                        initial={{ scale: 0.5, rotate: -15 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                        className="inline-flex"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A]" />
                      </motion.span>
                    )}
                    <AnimatedNumber value={progress.dailyXp} localeFormat /> / {dailyGoalXpSafe} XP
                  </span>
                </div>

                <AnimatedXpBar
                  percent={dailyPct}
                  celebrateActive={dailyGoalReached}
                  celebrateKey={`title-daily-${progress.dailyXp}-${dailyGoalXpSafe}`}
                  fillTone={dailyGoalReached ? 'celebration' : 'emerald'}
                  heightClassName="h-3"
                  trackClassName={
                    isDark
                      ? 'bg-[#161526] border border-[#4E517A]'
                      : 'bg-[#E5DEC9] border border-[#181424]/25'
                  }
                  ariaLabel="Tiến độ XP hằng ngày"
                  ariaValueNow={progress.dailyXp}
                  ariaValueMax={dailyGoalXpSafe}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                  <span
                    className={`text-[11px] font-bold ${
                      dailyGoalReached
                        ? 'text-[#178A52] dark:text-[#52E09A]'
                        : 'text-[#554F73] dark:text-[#ACA6CF]'
                    }`}
                  >
                    {dailyGoalReached
                      ? 'Hoàn thành 100% mục tiêu ngày!'
                      : `${dailyPct}% · Còn ${remainingDailyXp} XP đạt mốc`}
                  </span>

                  {onUpdateDailyGoal && (
                    <div className="flex items-center gap-1">
                      {DAILY_GOALS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            onUpdateDailyGoal(g);
                          }}
                          className={`min-h-[26px] px-2 rounded-lg font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                            progress.dailyGoalXp === g
                              ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424]'
                              : isDark
                              ? 'bg-[#292B48] text-[#D6D0F0] hover:bg-[#323557]'
                              : 'bg-[#E5DEC9] text-[#322C4A] hover:bg-[#D8D0B8]'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* RIGHT COLUMN: Featured Mode Spotlight + 2x2 Quick-Launch Deck */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              {/* Spotlight Preview Card with Detective Duo Mascots perched cleanly on top-right */}
              <div className="relative pt-2 lg:pt-4">
                <div className="hidden sm:block absolute -top-9 right-5 z-30 pointer-events-none">
                  <DetectiveDuoMascots className="w-36 h-24" />
                </div>

                <div className={`${theme.innerCard} relative rounded-2xl p-2.5 sm:p-3`}>
                  <CartoonPushPin className="w-7 h-7 sm:w-8 sm:h-8 absolute -top-3 -left-2 sm:-top-3.5 sm:-left-2.5 z-30" />

                  <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[250px] w-full rounded-xl overflow-hidden bg-[#1D193D] border-2 border-[#181424]/20">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentSlide.id}
                        initial={{ opacity: 0.35, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.35 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0"
                      >
                        <img
                          src={currentSlide.imageUrl}
                          alt={currentSlide.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#141126]/92 via-[#141126]/35 to-transparent" />
                      </motion.div>
                    </AnimatePresence>

                    {/* Prev / Next Controls */}
                    <button
                      type="button"
                      onClick={() => handleStepSlide(-1)}
                      aria-label="Chế độ trước"
                      className="btn-game-3d absolute left-2 sm:left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 stroke-[2.6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStepSlide(1)}
                      aria-label="Chế độ tiếp theo"
                      className="btn-game-3d absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 stroke-[2.6]" />
                    </button>

                    {/* Desktop/Tablet Overlay Info + Launch CTA */}
                    <div className="hidden sm:flex absolute inset-x-0 bottom-0 z-20 p-4 flex-row items-end justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#FFCA58] tracking-wide">
                          {currentSlide.tag}
                        </div>
                        <h2 className="font-cartoon text-2xl font-bold text-white leading-tight mt-0.5">
                          {currentSlide.title}
                        </h2>
                        <p className="text-xs text-[#E4E0F7] line-clamp-1 mt-0.5">
                          {currentSlide.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playCorrect(2);
                          currentSlide.onLaunch();
                        }}
                        className="btn-game-3d min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#52E09A] hover:bg-[#64E8A7] text-[#0E2419] border-2 border-[#181424] shadow-[0_3px_0_#181424] font-cartoon text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-end"
                      >
                        <span>{currentSlide.ctaLabel}</span>
                        <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* Mobile Clean Caption Block below Image (Zero text collision over artwork) */}
                  <div className="sm:hidden pt-3 px-1 space-y-2.5">
                    <div>
                      <div className="text-[11px] font-bold text-[#B45309] dark:text-[#FFCA58]">
                        {currentSlide.tag}
                      </div>
                      <h2 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug mt-0.5">
                        {currentSlide.title}
                      </h2>
                      <p className="text-xs text-[#554F73] dark:text-[#D6D0F0] line-clamp-2 mt-0.5 leading-relaxed">
                        {currentSlide.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playCorrect(2);
                        currentSlide.onLaunch();
                      }}
                      className="btn-game-3d w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#52E09A] hover:bg-[#64E8A7] text-[#0E2419] border-2 border-[#181424] shadow-[0_3px_0_#181424] font-cartoon text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{currentSlide.ctaLabel}</span>
                      <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>

                  {/* Indicator Dots + Shortcut Hint */}
                  <div className="flex items-center justify-between gap-3 pt-2.5 px-1">
                    <div className="flex items-center gap-1.5">
                      {slides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-label={`Xem ${s.title}`}
                          onClick={() => {
                            audioEngine.playFlip();
                            setActiveSlideIdx(idx);
                          }}
                          className={`h-2.5 rounded-full border border-[#181424] transition-all cursor-pointer ${
                            idx === activeSlideIdx
                              ? 'w-7 bg-[#52E09A]'
                              : isDark
                              ? 'w-2.5 bg-[#4E517A] hover:bg-[#7D82B8]'
                              : 'w-2.5 bg-[#D4CEE8] hover:bg-[#B2A9D6]'
                          }`}
                        />
                      ))}
                    </div>

                    <span
                      className={`text-[11px] font-semibold font-mono-num hidden sm:inline ${
                        isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                      }`}
                    >
                      Mũi tên đổi chế độ · Enter bắt đầu
                    </span>
                  </div>
                </div>
              </div>

              {/* 2x2 Direct Quick-Access Mode Deck (Balanced 2x2 Grid on both Mobile & Desktop) */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {quickTiles.map((tile) => {
                  const Icon = tile.icon;
                  const isHighlighted = activeSlideIdx === tile.slideIndex;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onMouseEnter={() => setActiveSlideIdx(tile.slideIndex)}
                      onFocus={() => setActiveSlideIdx(tile.slideIndex)}
                      onClick={() => {
                        audioEngine.playTap();
                        tile.onClick();
                      }}
                      className={`${theme.btnSecondary} min-h-[104px] sm:min-h-[66px] p-3 sm:px-3.5 sm:py-2.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between sm:justify-start gap-2 sm:gap-3 text-left cursor-pointer group transition-transform ${
                        isHighlighted ? 'ring-2 ring-[#52E09A]/80' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between w-full sm:w-auto shrink-0">
                        <span
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#181424] flex items-center justify-center shrink-0 ${tile.iconBg}`}
                        >
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 sm:hidden transition-transform group-hover:translate-x-0.5 ${
                            isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                          }`}
                        />
                      </div>

                      <span className="min-w-0 flex-1 w-full">
                        <span className="block font-cartoon text-xs sm:text-base font-bold leading-snug line-clamp-2 sm:truncate">
                          {tile.title}
                        </span>
                        <span
                          className={`block text-[10px] sm:text-[11px] font-semibold line-clamp-1 mt-0.5 ${
                            isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                          }`}
                        >
                          {tile.desc}
                        </span>
                      </span>

                      <ChevronRight
                        className={`hidden sm:block w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
