import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Map,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { GameThemeId } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { HeroOtterMascot } from './LobbyMascots';

interface LoginScreenProps {
  themeId: GameThemeId;
  isSigningIn: boolean;
  authError?: string | null;
  onSignIn: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
}

const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({
  themeId,
  isSigningIn,
  authError,
  onSignIn,
  onSelectTheme,
}) => {
  const activeThemeId: GameThemeId =
    themeId === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const isDark = activeThemeId === 'night_study';

  const outerBgClass = isDark ? 'bg-night-desk' : 'bg-lobby-lavender';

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
          d="M-80 140 Q 420 -40, 1080 280 T 1540 160"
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

      <div className="relative z-10 w-full max-w-[1060px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 flex flex-col gap-4">
        {/* Clean Single-Row Top Bar */}
        <header className="flex items-center justify-between gap-4 px-0.5">
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`w-10 h-10 rounded-2xl border-[2.5px] flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] shadow-[0_3px_0_#0D0C18]'
                  : 'bg-[#3A356E] border-[#181424] shadow-[0_3px_0_#181424]'
              }`}
            >
              <Map className="w-5 h-5 text-[#52E09A]" />
            </div>
            <span
              className={`font-cartoon text-lg sm:text-xl font-bold tracking-wide whitespace-nowrap ${
                isDark ? 'text-[#F2EFFA]' : 'text-[#181424]'
              }`}
            >
              OfficeQuest
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playFlip();
              onSelectTheme(isDark ? 'game_lobby' : 'night_study');
            }}
            aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className={`btn-game-3d min-h-[42px] px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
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
        </header>

        {/* Main Royal Indigo Auth Stage */}
        <main
          aria-label="Đăng nhập OfficeQuest"
          className={`relative rounded-[24px] sm:rounded-[30px] ${theme.journalPageBg} ${theme.journalShellBorder} overflow-hidden p-5 sm:p-8 lg:p-10`}
        >
          {/* Decorative Inner Curved Highlight */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 900 600"
              preserveAspectRatio="none"
              className="w-full h-full"
            >
              <path
                d="M 470 -40 Q 350 300, 490 640 L 940 640 L 940 -40 Z"
                fill={isDark ? '#2A2C4A' : '#403A77'}
                opacity="0.56"
              />
            </svg>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            {/* LEFT COLUMN: Welcome Copy + Clear 3-Step Flow + Primary Login Action */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-3.5 text-center lg:text-left">
                <p className="text-xs font-bold text-[#FFCA58] tracking-wide">
                  Học viện Tiếng Anh Công sở A1 – C1 · Đồng bộ đám mây
                </p>

                <h1 className="font-cartoon text-3xl sm:text-4xl font-bold text-white leading-[1.15] text-balance">
                  Bắt đầu hành trình cùng Rái cá OfficeQuest
                </h1>

                <p className="text-sm sm:text-[15px] text-[#DDD8F5] leading-relaxed max-w-lg mx-auto lg:mx-0">
                  Đăng nhập tài khoản để lưu trọn vẹn tiến độ Nghe · Nói · Đọc · Viết, Sổ ghi chép và kho Oxford 3000 trên mọi thiết bị.
                </p>
              </div>

              {/* Unboxed 3-Step Flow Preview */}
              <ol className="space-y-3 border-y border-white/15 py-4 text-left">
                <li className="flex items-start gap-3">
                  <span className="font-mono-num text-xs font-extrabold w-6 h-6 rounded-lg bg-[#52E09A] text-[#0E2419] border-2 border-[#181424] flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div className="text-xs sm:text-sm text-[#EDE9FB] leading-snug">
                    <strong className="text-white">Đăng nhập an toàn bằng Google</strong> — khôi phục ngay hồ sơ và chuỗi ngày học.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num text-xs font-extrabold w-6 h-6 rounded-lg bg-[#FFCA58] text-[#181424] border-2 border-[#181424] flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div className="text-xs sm:text-sm text-[#EDE9FB] leading-snug">
                    <strong className="text-white">Chọn nhân vật Rái cá &amp; đặt tên (1 lần duy nhất)</strong> — những lần sau vào thẳng phòng học.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num text-xs font-extrabold w-6 h-6 rounded-lg bg-[#CFC8F3] text-[#181424] border-2 border-[#181424] flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div className="text-xs sm:text-sm text-[#EDE9FB] leading-snug">
                    <strong className="text-white">Luyện thực chiến A1 – C1</strong> — tự động đồng bộ bài học, xu thưởng và sổ tay ghi nhớ.
                  </div>
                </li>
              </ol>

              {/* Primary Google Sign-In CTA */}
              <div className="space-y-3">
                {authError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#4E2331] border-2 border-[#FF8FA3] px-3.5 py-2.5 text-xs font-semibold text-[#FDEAF0] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-[#FF8FA3] shrink-0 mt-0.5" />
                    <span className="leading-snug">{authError}</span>
                  </div>
                )}

                <motion.button
                  type="button"
                  disabled={isSigningIn}
                  whileHover={isSigningIn ? undefined : { scale: 1.015 }}
                  whileTap={isSigningIn ? undefined : { scale: 0.985 }}
                  onClick={() => {
                    audioEngine.playTap();
                    onSignIn();
                  }}
                  className="lobby-btn-emerald w-full min-h-[56px] px-5 py-3 rounded-2xl font-cartoon text-base sm:text-lg font-bold text-[#0E2419] cursor-pointer flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-wait"
                >
                  {isSigningIn ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>Đang kết nối tài khoản Google...</span>
                    </>
                  ) : (
                    <>
                      <span className="w-8 h-8 rounded-xl bg-white border-2 border-[#181424] flex items-center justify-center shrink-0">
                        <GoogleGIcon className="w-4 h-4" />
                      </span>
                      <span>Đăng nhập bằng Google để bắt đầu</span>
                    </>
                  )}
                </motion.button>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-[11px] font-semibold text-[#C9C3E8]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#52E09A]" />
                    Dữ liệu riêng tư theo tài khoản
                  </span>
                  <span aria-hidden="true" className="opacity-40 hidden sm:inline">·</span>
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-[#FFCA58]" />
                    Học tiếp mọi lúc trên điện thoại &amp; máy tính
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Warm Otter Office Showcase */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4">
              <div className={`${theme.innerCard} rounded-2xl p-3 flex-1 flex flex-col justify-between gap-3`}>
                <div className="relative flex-1 min-h-[220px] sm:min-h-[260px] rounded-xl overflow-hidden bg-[#1D193D] border-2 border-[#181424]/20">
                  <img
                    src="/src/assets/images/otter_office_coffee_1797083417994.jpg"
                    alt="Cộng đồng Rái cá học tiếng Anh công sở tại OfficeQuest"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141126]/85 via-[#141126]/20 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                    <div className="text-left">
                      <div className="text-[11px] font-bold text-[#FFCA58]">
                        4 nhân vật Rái cá chờ bạn lựa chọn
                      </div>
                      <div className="font-cartoon text-lg sm:text-xl font-bold text-white leading-tight mt-0.5">
                        Milo · Sunny · Lumi · Mocha
                      </div>
                    </div>

                    <motion.div
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                      className="shrink-0 -mb-2"
                    >
                      <HeroOtterMascot className="w-16 h-16 sm:w-20 sm:h-20" characterId="river_classic" />
                    </motion.div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="rounded-xl journal-soft-panel px-2 py-2.5">
                    <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#181424] dark:text-[#52E09A]">
                      A1 – C1
                    </div>
                    <div className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                      Lộ trình chuẩn
                    </div>
                  </div>
                  <div className="rounded-xl journal-soft-panel px-2 py-2.5">
                    <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#181424] dark:text-[#FFCA58]">
                      3.000+
                    </div>
                    <div className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                      Từ vựng SRS
                    </div>
                  </div>
                  <div className="rounded-xl journal-soft-panel px-2 py-2.5">
                    <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#181424] dark:text-[#CFC8F3] inline-flex items-center justify-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      4 Kỹ năng
                    </div>
                    <div className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                      Nghe·Nói·Đọc·Viết
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center lg:justify-end gap-2 text-xs font-semibold text-[#DDD8F5]">
                <CheckCircle2 className="w-4 h-4 text-[#52E09A] shrink-0" />
                <span>Miễn phí học toàn bộ lộ trình · Không cần tạo mật khẩu mới</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
