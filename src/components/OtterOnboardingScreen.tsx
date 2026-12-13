import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  Lock,
  LogOut,
  Map,
  Moon,
  Sun,
} from 'lucide-react';
import { getOtterCharacter, OTTER_CHARACTERS } from '../data/otterCharacters';
import { GameThemeId, OtterCharacterId } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import {
  LEARNER_NAME_MAX_LEN,
  LEARNER_NAME_MIN_LEN,
  sanitizeLearnerName,
} from '../utils/cloudProgress';
import { GAME_THEMES } from '../utils/gameTheme';
import { HeroOtterMascot } from './LobbyMascots';

interface OtterOnboardingScreenProps {
  themeId: GameThemeId;
  suggestedName?: string;
  accountEmail?: string;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onComplete: (payload: {
    learnerName: string;
    otterCharacterId: OtterCharacterId;
  }) => void;
  onSignOut: () => void;
  onSelectTheme: (theme: GameThemeId) => void;
}

export const OtterOnboardingScreen: React.FC<OtterOnboardingScreenProps> = ({
  themeId,
  suggestedName = '',
  accountEmail = '',
  isSubmitting,
  errorMessage,
  onComplete,
  onSignOut,
  onSelectTheme,
}) => {
  const activeThemeId: GameThemeId =
    themeId === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const isDark = activeThemeId === 'night_study';
  const outerBgClass = isDark ? 'bg-night-desk' : 'bg-lobby-lavender';

  const initialName =
    suggestedName && suggestedName !== 'Học viên OfficeQuest'
      ? sanitizeLearnerName(suggestedName)
      : '';

  const [selectedOtterId, setSelectedOtterId] =
    useState<OtterCharacterId>('river_classic');
  const [nameInput, setNameInput] = useState<string>(initialName);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedOtter = getOtterCharacter(selectedOtterId);
  const cleanName = sanitizeLearnerName(nameInput);
  const isNameValid =
    cleanName.length >= LEARNER_NAME_MIN_LEN &&
    cleanName.length <= LEARNER_NAME_MAX_LEN;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (cleanName.length < LEARNER_NAME_MIN_LEN) {
      audioEngine.playWrong();
      setLocalError(`Vui lòng nhập tên có ít nhất ${LEARNER_NAME_MIN_LEN} ký tự.`);
      return;
    }
    if (cleanName.length > LEARNER_NAME_MAX_LEN) {
      audioEngine.playWrong();
      setLocalError(`Tên hiển thị tối đa ${LEARNER_NAME_MAX_LEN} ký tự.`);
      return;
    }
    setLocalError(null);
    audioEngine.playCorrect(2);
    onComplete({
      learnerName: cleanName,
      otterCharacterId: selectedOtterId,
    });
  };

  const displayError = localError || errorMessage;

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
      </svg>

      <div className="relative z-10 w-full max-w-[1080px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 flex flex-col gap-3.5 sm:gap-4">
        {/* Clean Single-Row Top Bar */}
        <header className="flex items-center justify-between gap-3 px-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playFlip();
                onSelectTheme(isDark ? 'game_lobby' : 'night_study');
              }}
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className={`btn-game-3d min-h-[40px] px-2.5 sm:px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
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

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                audioEngine.playTap();
                onSignOut();
              }}
              className={`btn-game-3d min-h-[40px] px-2.5 sm:px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                isDark
                  ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18] hover:bg-[#323557]'
                  : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] hover:bg-white'
              }`}
            >
              <LogOut className="w-4 h-4 text-[#D94E67]" />
              <span>Đổi tài khoản</span>
            </button>
          </div>
        </header>

        {/* Main Onboarding Studio Panel */}
        <main
          aria-label="Thiết lập nhân vật Rái cá và tên học viên"
          className={`relative rounded-[24px] sm:rounded-[30px] ${theme.journalPageBg} ${theme.journalShellBorder} overflow-hidden p-4 sm:p-7 lg:p-8`}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 900 600"
              preserveAspectRatio="none"
              className="w-full h-full"
            >
              <path
                d="M 420 -40 Q 320 300, 450 640 L 940 640 L 940 -40 Z"
                fill={isDark ? '#2A2C4A' : '#403A77'}
                opacity="0.54"
              />
            </svg>
          </div>

          <form
            onSubmit={handleSubmit}
            className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
          >
            {/* LEFT STAGE: Live Selected Otter Preview & Greeting */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5 text-center lg:text-left">
                <p className="text-xs font-bold text-[#FFCA58] tracking-wide">
                  Thiết lập hồ sơ lần đầu{accountEmail ? ` · ${accountEmail}` : ''}
                </p>
                <h1 className="font-cartoon text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
                  Chọn Rái cá đồng hành &amp; nhập tên của bạn
                </h1>
                <p className="text-xs sm:text-sm text-[#DDD8F5] leading-relaxed">
                  Chỉ cần thiết lập 1 lần duy nhất — những lần đăng nhập sau bạn sẽ vào thẳng phòng học.
                </p>
              </div>

              {/* Interactive Live Otter Preview Card */}
              <div className={`${theme.innerCard} rounded-2xl p-5 flex-1 flex flex-col items-center justify-center text-center gap-3`}>
                {/* Live Greeting Speech Bubble */}
                <div className="w-full rounded-xl journal-soft-panel px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                  &ldquo;Chào mừng{' '}
                  <span className="text-[#178A52] dark:text-[#52E09A]">
                    {cleanName || 'bạn mới'}
                  </span>
                  ! Mình là {selectedOtter.nickname}, sẵn sàng cùng bạn chinh phục A1 – C1!&rdquo;
                </div>

                {/* Animated Otter Character Stage */}
                <div className="relative py-2 flex items-center justify-center">
                  <div
                    className={`w-36 h-36 sm:w-44 sm:h-44 rounded-full ${selectedOtter.accentBg}/30 border-[3px] border-dashed border-[#181424]/25 dark:border-[#6B6EA3]/60 flex items-center justify-center`}
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedOtter.id}
                        initial={{ opacity: 0, scale: 0.82, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.86, y: -10 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      >
                        <motion.div
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          <HeroOtterMascot
                            className="w-32 h-32 sm:w-40 sm:h-40"
                            characterId={selectedOtter.id}
                          />
                        </motion.div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Selected Character Details (Clean Unboxed Typography) */}
                <div className="space-y-1">
                  <div className="font-cartoon text-xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                    {selectedOtter.nickname} · {selectedOtter.nameVi}
                  </div>
                  <div className="text-xs font-bold text-[#4D468E] dark:text-[#FFCA58]">
                    {selectedOtter.roleVi}
                  </div>
                  <p className="text-xs text-[#554F73] dark:text-[#D6D0F0] leading-relaxed max-w-xs mx-auto">
                    {selectedOtter.traitVi}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Step 1 Character Picker + Step 2 Name Input + Confirm */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              {/* Step 1: Otter Character Picker */}
              <section aria-labelledby="step-otter-heading" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="step-otter-heading"
                    className="font-cartoon text-base sm:text-lg font-bold text-white"
                  >
                    1. Chọn nhân vật Rái cá của bạn
                  </h2>
                  <span className="text-xs font-semibold text-[#DDD8F5]">
                    {selectedOtter.nickname} đang được chọn
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {OTTER_CHARACTERS.map((char) => {
                    const isSelected = selectedOtterId === char.id;
                    return (
                      <motion.button
                        key={char.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          audioEngine.playTap();
                          setSelectedOtterId(char.id);
                        }}
                        aria-pressed={isSelected}
                        className={`relative rounded-2xl p-3 sm:p-3.5 text-left transition-all cursor-pointer flex items-center gap-2.5 sm:gap-3 border-[3px] ${
                          isSelected
                            ? 'bg-[#FFE380] dark:bg-[#4A3D1C] text-[#181424] dark:text-[#F2EFFA] border-[#181424] dark:border-[#FFCA58] shadow-[0_4px_0_#181424]'
                            : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] hover:bg-[#F6F1E5] dark:hover:bg-[#323456]'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${char.accentBg}/45 border-2 border-[#181424]/30 flex items-center justify-center shrink-0 overflow-hidden`}
                        >
                          <HeroOtterMascot
                            className="w-12 h-12 sm:w-14 sm:h-14 translate-y-1"
                            characterId={char.id}
                          />
                        </div>

                        <div className="min-w-0 flex-1 pr-4">
                          <div className="font-cartoon text-sm sm:text-base font-bold leading-tight truncate">
                            {char.nickname}
                          </div>
                          <div className="text-[11px] font-bold opacity-85 truncate mt-0.5">
                            {char.nameVi}
                          </div>
                          <div className="text-[10px] font-semibold opacity-70 truncate">
                            {char.roleVi}
                          </div>
                        </div>

                        {isSelected && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#45D68E] text-[#0E2419] border-2 border-[#181424] flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </section>

              {/* Step 2: Learner Name Input */}
              <section aria-labelledby="step-name-heading" className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    id="step-name-heading"
                    htmlFor="learner-name-input"
                    className="font-cartoon text-base sm:text-lg font-bold text-white"
                  >
                    2. Nhập tên hiển thị của bạn
                  </label>
                  <span className="font-mono-num text-xs font-bold text-[#DDD8F5] tabular-nums">
                    {cleanName.length}/{LEARNER_NAME_MAX_LEN}
                  </span>
                </div>

                <input
                  id="learner-name-input"
                  type="text"
                  autoComplete="name"
                  maxLength={LEARNER_NAME_MAX_LEN}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="VD: Minh Anh, Hoàng Nam, Linh..."
                  className="w-full min-h-[50px] px-4 rounded-2xl bg-white dark:bg-[#1E2038] border-[3px] border-[#181424] dark:border-[#6B6EA3] text-base font-bold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-4 focus:ring-[#FFCA58]/70 shadow-[0_3px_0_#181424]"
                />

                <p className="text-xs font-semibold text-[#DDD8F5] flex items-start gap-1.5 leading-snug pt-0.5">
                  <Lock className="w-3.5 h-3.5 text-[#FFCA58] shrink-0 mt-0.5" />
                  <span>
                    Nhân vật Rái cá và tên của bạn sẽ được lưu cố định vào cơ sở dữ liệu ngay sau khi xác nhận (chỉ chọn 1 lần duy nhất).
                  </span>
                </p>
              </section>

              {/* Error Feedback + Primary Submit CTA */}
              <div className="space-y-2.5 pt-1">
                {displayError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#4E2331] border-2 border-[#FF8FA3] px-3.5 py-2.5 text-xs font-semibold text-[#FDEAF0] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-[#FF8FA3] shrink-0 mt-0.5" />
                    <span className="leading-snug">{displayError}</span>
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={isSubmitting || !isNameValid}
                  whileHover={!isSubmitting && isNameValid ? { scale: 1.015 } : undefined}
                  whileTap={!isSubmitting && isNameValid ? { scale: 0.985 } : undefined}
                  className="lobby-btn-emerald w-full min-h-[56px] px-5 py-3 rounded-2xl font-cartoon text-base sm:text-lg font-bold text-[#0E2419] cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>Đang lưu nhân vật &amp; hồ sơ...</span>
                    </>
                  ) : (
                    <>
                      <span>Xác nhận &amp; Vào học ngay</span>
                      <ArrowRight className="w-5 h-5 stroke-[2.6]" />
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
};
