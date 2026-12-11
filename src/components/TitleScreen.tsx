import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Map,
  Mic,
  Moon,
  ShoppingBag,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../data/curriculum';
import { getEquippedTitleLabel } from '../data/duckShopCatalog';
import { OXFORD_3000_VOCAB } from '../data/oxford3000';
import { GameThemeId, PlayerProgress } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES, getCareerRank } from '../utils/gameTheme';
import { hasCompletedLessonToday } from '../utils/storage';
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
  onSignIn?: () => void;
  onSignOut?: () => void;
  onSyncNow?: () => void;
  onStart: () => void;
  onOpenVocabArena: () => void;
  onOpenOxfordLibrary: () => void;
  onOpenShadowing?: () => void;
  onOpenShop?: () => void;
  onOpenAnalytics?: () => void;
  onUpdateDailyGoal?: (goalXp: number) => void;
  onToggleMute: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
}

interface LobbyModeSlide {
  id: 'campaign' | 'shadowing' | 'oxford' | 'minigames' | 'shop' | 'analytics';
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
  onSignIn,
  onSignOut,
  onSyncNow,
  onStart,
  onOpenVocabArena,
  onOpenOxfordLibrary,
  onOpenShadowing,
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
  const rank = getCareerRank(progress.xp);
  const customTitle = getEquippedTitleLabel(progress.equippedCosmetics?.titleId);
  const duckCoins = progress.duckCoins ?? 0;
  const completedToday = hasCompletedLessonToday(progress);

  const highestUnlocked =
    LEVELS.slice()
      .reverse()
      .find((l) => progress.unlockedLevels.includes(l.id)) ?? LEVELS[0];

  const dailyPct = Math.min(
    100,
    Math.round((progress.dailyXp / Math.max(1, progress.dailyGoalXp)) * 100)
  );
  const remainingDailyXp = Math.max(0, progress.dailyGoalXp - progress.dailyXp);

  const slides: LobbyModeSlide[] = [
    {
      id: 'campaign',
      tag: `Chặng ${highestUnlocked.id} · 4 kỹ năng`,
      title: 'Chiến dịch A1 – C1',
      ctaLabel: progress.xp > 0 ? `Tiếp tục chặng ${highestUnlocked.id}` : 'Bắt đầu chặng A1',
      subtitle: 'Học tuần tự từng chặng Nghe, Nói, Đọc, Viết & thi vượt cấp',
      imageUrl: '/src/assets/images/lobby_card_campaign_1796618871184.jpg',
      onLaunch: onStart,
    },
    {
      id: 'shadowing',
      tag: 'Phát âm & Ngữ điệu',
      title: 'Phòng Shadowing',
      ctaLabel: 'Mở phòng Shadowing',
      subtitle: 'Nghe nhại theo nhịp ngắt cụm, chạy chữ karaoke & đối chiếu giọng',
      imageUrl: '/src/assets/images/duck_lesson_meeting_call_1796958898527.jpg',
      onLaunch: () => (onOpenShadowing ? onOpenShadowing() : onStart()),
    },
    {
      id: 'oxford',
      tag: `${OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} mục từ chuẩn`,
      title: 'Kho Oxford 3000',
      ctaLabel: 'Tra cứu Oxford 3000',
      subtitle: 'Từ vựng văn phòng thiết yếu có phiên âm, ví dụ & lịch ôn SRS',
      imageUrl: '/src/assets/images/lobby_card_oxford_1796618870895.jpg',
      onLaunch: onOpenOxfordLibrary,
    },
    {
      id: 'minigames',
      tag: '5 chế độ ôn luyện',
      title: 'Đấu trường Từ vựng',
      ctaLabel: 'Chơi Mini-Game',
      subtitle: 'Ghép cặp tốc độ, Đấu Boss, Nghe phản xạ, Xếp chữ & Ô chữ',
      imageUrl: '/src/assets/images/lobby_card_minigames_1796618872255.jpg',
      onLaunch: onOpenVocabArena,
    },
    {
      id: 'shop',
      tag: `${duckCoins.toLocaleString('vi-VN')} Duck-Coin hiện có`,
      title: 'Cửa hàng Vịt Công Sở',
      ctaLabel: 'Mở Cửa hàng Vịt',
      subtitle: 'Đổi Duck-Coin từ EXP & nhiệm vụ lấy x2 XP, Khiên chuỗi và phụ kiện Vịt',
      imageUrl: '/src/assets/images/duck_lesson_duck_shop_1796958903382.jpg',
      onLaunch: () => (onOpenShop ? onOpenShop() : onStart()),
    },
    {
      id: 'analytics',
      tag: `Chuỗi ${progress.streakDays} ngày`,
      title: 'Hồ sơ Năng lực',
      ctaLabel: 'Xem biểu đồ tiến độ',
      subtitle: 'Theo dõi Radar 5 kỹ năng, từ cần ôn & lịch sử học 14 ngày',
      imageUrl: '/src/assets/images/duck_lesson_tech_analytics_1796958902454.jpg',
      onLaunch: () => (onOpenAnalytics ? onOpenAnalytics() : onStart()),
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
      id: 'shadowing' as const,
      slideIndex: 1,
      title: 'Phòng Shadowing',
      desc: 'Nghe nhại & đối chiếu giọng',
      icon: Mic,
      iconBg: 'bg-[#FFCA58] text-[#181424]',
      onClick: () => (onOpenShadowing ? onOpenShadowing() : onStart()),
    },
    {
      id: 'oxford' as const,
      slideIndex: 2,
      title: 'Kho Oxford 3000',
      desc: `${OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} từ công sở · SRS`,
      icon: BookOpen,
      iconBg: 'bg-[#CFC8F3] text-[#181424]',
      onClick: onOpenOxfordLibrary,
    },
    {
      id: 'minigames' as const,
      slideIndex: 3,
      title: '5 Mini-Game',
      desc: 'Ghép cặp, Đấu Boss & Ô chữ',
      icon: Gamepad2,
      iconBg: 'bg-[#52E09A] text-[#0E2419]',
      onClick: onOpenVocabArena,
    },
    {
      id: 'shop' as const,
      slideIndex: 4,
      title: 'Cửa hàng Vịt',
      desc: `${duckCoins.toLocaleString('vi-VN')} Duck-Coin · Vật phẩm & Phụ kiện`,
      icon: ShoppingBag,
      iconBg: 'bg-[#FFCA58] text-[#181424]',
      onClick: () => (onOpenShop ? onOpenShop() : onStart()),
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

      <div className="relative z-10 w-full max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col gap-4">
        {/* TOP BAR: Clean 1-row Brand & Telemetry + Quick Preferences */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border-[2.5px] flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] shadow-[0_3px_0_#0D0C18]'
                  : 'bg-[#3A356E] border-[#181424] shadow-[0_3px_0_#181424]'
              }`}
            >
              <Map className="w-5 h-5 text-[#52E09A]" />
            </div>
            <div>
              <div
                className={`font-cartoon text-lg sm:text-xl font-bold tracking-wide leading-none ${
                  isDark ? 'text-[#F2EFFA]' : 'text-[#181424]'
                }`}
              >
                OfficeQuest
              </div>
              <p
                className={`text-xs font-semibold mt-0.5 ${
                  isDark ? 'text-[#ACA6CF]' : 'text-[#3C3766]'
                }`}
              >
                Tiếng Anh công sở A1 – C1
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Unboxed Progress Telemetry */}
            <div
              className={`hidden sm:flex items-center gap-2.5 text-xs sm:text-sm font-bold mr-1 ${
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
                aria-label={`Mở Cửa hàng Vịt, hiện có ${duckCoins} Duck-Coin`}
                className="btn-game-3d min-h-[40px] px-3 rounded-xl border-[2.5px] bg-[#FFCA58] hover:bg-[#FFD87A] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] flex items-center gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                <DuckCoinIcon className="w-4 h-4" />
                <span className="font-mono-num">{duckCoins.toLocaleString('vi-VN')}</span>
                <span className="hidden md:inline">Cửa hàng</span>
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
                className={`btn-game-3d min-h-[40px] px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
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
                isDark={isDark}
                onSignIn={onSignIn}
                onSignOut={onSignOut}
                onSyncNow={onSyncNow}
              />
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`btn-game-3d min-h-[40px] px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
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
              <span>{progress.soundMuted ? 'Tắt âm' : 'Âm thanh'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playFlip();
                onSelectTheme(isDark ? 'game_lobby' : 'night_study');
              }}
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className={`btn-game-3d min-h-[40px] px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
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
              <span>{isDark ? 'Ban ngày' : 'Ban đêm'}</span>
            </button>
          </div>
        </header>

        {/* MAIN ROYAL INDIGO LOBBY PANEL */}
        <main
          aria-label="Sảnh chào mừng OfficeQuest"
          className={`relative rounded-[26px] sm:rounded-[30px] ${theme.journalPageBg} ${theme.journalShellBorder} overflow-visible p-5 sm:p-7 lg:p-8`}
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
            {/* LEFT COLUMN: Welcome Copy + Hero Goose + Primary CTA + Daily Goal */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="space-y-2.5 text-center lg:text-left">
                <p className="text-xs font-bold text-[#FFCA58] tracking-wide">
                  {customTitle ? `${customTitle} · ` : ''}
                  {rank.titleVi} · Chặng hiện tại: {highestUnlocked.id}
                </p>

                <h1 className="font-cartoon text-2xl sm:text-3xl lg:text-[32px] font-bold text-white leading-[1.18]">
                  {progress.xp > 0
                    ? 'Sẵn sàng bứt tốc tiếng Anh công sở hôm nay'
                    : 'Làm chủ tiếng Anh công sở từ A1 đến C1'}
                </h1>

                <p className="text-sm text-[#DDD8F5] leading-relaxed max-w-md mx-auto lg:mx-0">
                  Luyện đủ 4 kỹ năng Nghe · Nói · Đọc · Viết qua tình huống họp hành, email, thương lượng và phòng Shadowing.
                </p>
              </div>

              {/* Dominant Focal Anchor: Goose + Emerald CTA */}
              <div className="flex flex-col items-center w-full max-w-[380px] mx-auto lg:mx-0">
                <motion.div
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="-mb-3.5 relative z-10"
                >
                  <HeroGooseMascot
                    className="w-24 h-20 sm:w-28 sm:h-24"
                    equipped={progress.equippedCosmetics}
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
              </div>

              {/* Compact Daily Goal Progress Card */}
              <div className="journal-soft-panel rounded-2xl p-3.5 sm:p-4 max-w-[380px] w-full mx-auto lg:mx-0">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#322C4A] dark:text-[#D6D0F0]">
                    Mục tiêu hôm nay
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#181424] dark:text-[#F2EFFA] inline-flex items-center gap-1">
                    {completedToday && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A]" />
                    )}
                    {progress.dailyXp} / {progress.dailyGoalXp} XP
                  </span>
                </div>

                <div
                  className={`h-2.5 w-full rounded-full overflow-hidden border ${
                    isDark
                      ? 'bg-[#161526] border-[#4E517A]'
                      : 'bg-[#E5DEC9] border-[#181424]/25'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                  <span className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                    {completedToday
                      ? 'Đã đạt mục tiêu ngày!'
                      : `Còn ${remainingDailyXp} XP để đạt mốc`}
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
              </div>
            </div>

            {/* RIGHT COLUMN: Featured Mode Spotlight + 2x2 Quick-Launch Deck */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              {/* Spotlight Preview Card with Detective Duo Mascots perched cleanly on top-right */}
              <div className="relative pt-2 lg:pt-4">
                <div className="hidden sm:block absolute -top-9 right-5 z-30 pointer-events-none">
                  <DetectiveDuoMascots className="w-36 h-24" />
                </div>

                <div className={`${theme.innerCard} relative rounded-2xl p-2.5 sm:p-3`}>
                  <CartoonPushPin className="w-8 h-8 absolute -top-3.5 -left-2.5 z-30" />

                  <div className="relative aspect-[16/9] max-h-[250px] w-full rounded-xl overflow-hidden bg-[#1D193D] border-2 border-[#181424]/20">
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
                        <div className="absolute inset-0 bg-gradient-to-t from-[#141126]/92 via-[#141126]/35 to-transparent" />
                      </motion.div>
                    </AnimatePresence>

                    {/* Prev / Next Controls */}
                    <button
                      type="button"
                      onClick={() => handleStepSlide(-1)}
                      aria-label="Chế độ trước"
                      className="btn-game-3d absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 stroke-[2.6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStepSlide(1)}
                      aria-label="Chế độ tiếp theo"
                      className="btn-game-3d absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 stroke-[2.6]" />
                    </button>

                    {/* Bottom Scrim Overlay Info + Launch CTA */}
                    <div className="absolute inset-x-0 bottom-0 z-20 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#FFCA58] tracking-wide">
                          {currentSlide.tag}
                        </div>
                        <h2 className="font-cartoon text-lg sm:text-2xl font-bold text-white leading-tight mt-0.5">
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
                        className="btn-game-3d min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#52E09A] hover:bg-[#64E8A7] text-[#0E2419] border-2 border-[#181424] shadow-[0_3px_0_#181424] font-cartoon text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-end"
                      >
                        <span>{currentSlide.ctaLabel}</span>
                        <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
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

              {/* 2x2 Direct Quick-Access Mode Deck */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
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
                      className={`${theme.btnSecondary} min-h-[66px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-left cursor-pointer group transition-transform ${
                        isHighlighted ? 'ring-2 ring-[#52E09A]/80' : ''
                      }`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl border-2 border-[#181424] flex items-center justify-center shrink-0 ${tile.iconBg}`}
                      >
                        <Icon className="w-5 h-5 stroke-[2.2]" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block font-cartoon text-sm sm:text-base font-bold leading-tight truncate">
                          {tile.title}
                        </span>
                        <span
                          className={`block text-[11px] font-semibold truncate mt-0.5 ${
                            isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                          }`}
                        >
                          {tile.desc}
                        </span>
                      </span>

                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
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
