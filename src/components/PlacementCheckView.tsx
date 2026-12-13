import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Clock,
  Compass,
  Lock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS, SKILL_META } from '../data/curriculum';
import {
  evaluatePlacementAnswers,
  PLACEMENT_QUESTIONS,
  PlacementEvalSummary,
} from '../data/placementTest';
import { LevelId, PlayerProgress } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { getPlacementCooldownStatus, PLACEMENT_COOLDOWN_DAYS } from '../utils/storage';
import { CartoonArrowIcon, DuckCoinIcon } from './LobbyMascots';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';

interface PlacementCheckViewProps {
  progress: PlayerProgress;
  onBack: () => void;
  onToggleMute: () => void;
  onApplyPlacement: (params: {
    levelId: LevelId;
    scorePercent: number;
    durationSec: number;
  }) => {
    xpEarned: number;
    coinsEarned: number;
    effectiveLevel: LevelId;
    upgraded: boolean;
    blockedByCooldown: boolean;
  };
}

export const PlacementCheckView: React.FC<PlacementCheckViewProps> = ({
  progress,
  onBack,
  onToggleMute,
  onApplyPlacement,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];

  const cooldown = getPlacementCooldownStatus(progress);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<PlacementEvalSummary | null>(null);
  const [reward, setReward] = useState<{
    xp: number;
    coins: number;
    effectiveLevel: LevelId;
    upgraded: boolean;
  } | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const startedAtRef = useRef<number>(Date.now());

  const q = PLACEMENT_QUESTIONS[qIdx];

  useEffect(() => {
    audioEngine.stopSpeech();
  }, [qIdx]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  const handleSelectOption = (optIdx: number) => {
    audioEngine.playTap();
    const nextAnswers = { ...answers, [q.id]: optIdx };
    setAnswers(nextAnswers);

    if (qIdx + 1 >= PLACEMENT_QUESTIONS.length) {
      const result = evaluatePlacementAnswers(nextAnswers);
      const durationSec = Math.max(30, Math.round((Date.now() - startedAtRef.current) / 1000));
      const res = onApplyPlacement({
        levelId: result.recommendedLevel,
        scorePercent: result.scorePercent,
        durationSec,
      });
      setSummary(result);
      setReward({
        xp: res.xpEarned,
        coins: res.coinsEarned,
        effectiveLevel: res.effectiveLevel,
        upgraded: res.upgraded,
      });
      audioEngine.playVictory(true);
    } else {
      setQIdx((i) => i + 1);
    }
  };

  useEffect(() => {
    if (summary || !q || !cooldown.canTake) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const digit = Number(e.key);
      if (digit >= 1 && digit <= q.options.length) {
        e.preventDefault();
        handleSelectOption(digit - 1);
      } else if (e.key === ' ' && q.audioScript) {
        e.preventDefault();
        audioEngine.speakEnglish(q.audioScript, playbackSpeed);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const effectiveLevelId = reward?.effectiveLevel ?? summary?.recommendedLevel ?? 'A1';
  const recommendedMeta = summary
    ? LEVELS.find((l) => l.id === effectiveLevelId) ?? LEVELS[0]
    : null;
  const currentPlacementMeta = progress.placementLevel
    ? LEVELS.find((l) => l.id === progress.placementLevel) ?? LEVELS[0]
    : LEVELS[0];

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      <header className={`${theme.headerBg} px-3 sm:px-8 py-3 sticky top-0 z-30`}>
        <div className="max-w-[920px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                audioEngine.stopSpeech();
                onBack();
              }}
              aria-label="Quay lại"
              className={`h-10 w-10 rounded-xl ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#52E09A] uppercase tracking-wide truncate">
                Đánh giá đầu vào · 3–5 phút
              </div>
              <h1 className="font-cartoon text-base sm:text-xl font-bold text-white truncate">
                Kiểm tra Xếp lớp Nhanh (A1 – C1)
              </h1>
            </div>
          </div>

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
      </header>

      <main className="flex-1 px-3 sm:px-8 pt-6">
        <div className="max-w-[920px] mx-auto">
          <div className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-5`}>
            <JournalCornerVines />

            {!summary && !cooldown.canTake ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative z-10 rounded-2xl journal-inner-card p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto"
              >
                <div className="w-16 h-16 rounded-2xl bg-[#CFC8F3] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] flex items-center justify-center mx-auto">
                  <Lock className="w-8 h-8 text-[#181424]" />
                </div>

                <div className="space-y-2">
                  <div className={`text-xs font-bold uppercase tracking-wide ${theme.accentText}`}>
                    Chu kỳ Kiểm tra Xếp lớp · {PLACEMENT_COOLDOWN_DAYS} ngày/lần
                  </div>
                  <h2 className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                    Trình độ xếp lớp hiện tại: {currentPlacementMeta.id} · {currentPlacementMeta.nameVi}
                  </h2>
                  <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
                    Để đảm bảo đánh giá đúng tiến bộ thực chất và tránh cày điểm ảo, bạn có thể làm lại bài Kiểm tra Xếp lớp sau mỗi <strong>{PLACEMENT_COOLDOWN_DAYS} ngày</strong>. Kết quả lần sau chỉ <strong>nâng cấp</strong> chứ không bao giờ làm tụt cấp độ bạn đã mở khóa.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#221E43] text-white border-2 border-[#181424] text-sm font-bold">
                  <Clock className="w-4 h-4 text-[#FFCA58] shrink-0" />
                  <span>
                    Mở lại sau{' '}
                    <span className="font-mono-num text-[#52E09A]">
                      {cooldown.daysLeft > 0
                        ? cooldown.hoursLeft > 0
                          ? `${cooldown.daysLeft} ngày ${cooldown.hoursLeft} giờ`
                          : `${cooldown.daysLeft} ngày`
                        : `${Math.max(1, cooldown.hoursLeft)} giờ`}
                    </span>
                  </span>
                </div>

                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onBack();
                    }}
                    className={`min-h-[46px] px-6 rounded-xl font-cartoon font-bold text-sm flex items-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                  >
                    <Compass className="w-4 h-4" />
                    <span>Quay về Bản đồ học tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : summary && recommendedMeta ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative z-10 rounded-2xl journal-inner-card p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto"
              >
                <div className="w-16 h-16 rounded-2xl bg-[#FFCA58] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] flex items-center justify-center mx-auto">
                  <Award className="w-9 h-9 text-[#181424]" />
                </div>

                <div className="space-y-1.5">
                  <div className={`text-xs font-bold uppercase tracking-wide ${theme.accentText}`}>
                    Kết quả xếp lớp · Chính xác {summary.correctCount}/{summary.totalCount} ({summary.scorePercent}%)
                  </div>
                  <h2 className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                    Chặng khởi đầu phù hợp: {recommendedMeta.id} · {recommendedMeta.nameVi}
                  </h2>
                  <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                    {reward?.upgraded
                      ? `Chúc mừng! Hệ thống đã nâng cấp và mở khóa sẵn lộ trình tới cấp độ ${recommendedMeta.id}.`
                      : `Hệ thống giữ nguyên cấp độ cao nhất bạn đã đạt (${recommendedMeta.id}) theo chính sách chỉ nâng cấp, không tụt cấp.`}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  <div className={`rounded-xl p-3.5 border-2 border-[#181424] ${theme.mintBand}`}>
                    <div className="text-xs font-bold uppercase opacity-80 mb-1">Điểm mạnh nổi bật</div>
                    <div className="text-sm font-bold">
                      {summary.strongSkills.length > 0
                        ? summary.strongSkills.map((sk) => SKILL_META[sk].shortVi).join(', ')
                        : 'Đang xây dựng nền tảng đều các kỹ năng'}
                    </div>
                  </div>
                  <div className="rounded-xl p-3.5 border-2 border-[#181424] bg-[#FFE380] text-[#181424]">
                    <div className="text-xs font-bold uppercase opacity-80 mb-1">Nên ưu tiên rèn thêm</div>
                    <div className="text-sm font-bold">
                      {summary.weakSkills.length > 0
                        ? summary.weakSkills.map((sk) => SKILL_META[sk].shortVi).join(', ')
                        : 'Sẵn sàng bứt phá toàn diện!'}
                    </div>
                  </div>
                </div>

                {reward && (
                  <div className="space-y-1.5">
                    {reward.xp > 0 ? (
                      <div className="inline-flex items-center gap-4 px-4 py-2 rounded-xl bg-[#221E43] text-white border-2 border-[#181424] font-mono-num text-sm font-bold">
                        <span className="text-[#52E09A]">+{reward.xp} XP</span>
                        <span className="inline-flex items-center gap-1 text-[#FFCA58]">
                          <DuckCoinIcon className="w-4 h-4" />+{reward.coins} Xu Rái cá
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                        XP thưởng xếp lớp chỉ cộng lần đầu hoặc khi thăng lên chặng CEFR mới.
                      </p>
                    )}
                    <p className="text-xs font-medium text-[#554F73] dark:text-[#ACA6CF]">
                      Bạn có thể đánh giá lại trình độ sau {PLACEMENT_COOLDOWN_DAYS} ngày nữa.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onBack();
                    }}
                    className={`min-h-[46px] px-6 rounded-xl font-cartoon font-bold text-sm flex items-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                  >
                    <Compass className="w-4 h-4" />
                    <span>Vào chặng {recommendedMeta.id} ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <StorybookDividerTitle title={`CÂU ${qIdx + 1}/${PLACEMENT_QUESTIONS.length} · MỨC ${q.targetLevel}`} />
                    <p className="text-xs font-semibold text-[#D6D0F0] mt-0.5">
                      Kỹ năng: {SKILL_META[q.skill].labelVi}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-1 max-w-xs min-w-[140px]">
                    <div className="flex-1 h-3 bg-dotted-track border-2 border-[#181424] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#45D68E] transition-all duration-200"
                        style={{
                          width: `${Math.round(((qIdx + 1) / PLACEMENT_QUESTIONS.length) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono-num text-xs font-bold text-white">
                      {qIdx + 1}/{PLACEMENT_QUESTIONS.length}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl journal-inner-card p-4 sm:p-6 space-y-4">
                  <div className={`rounded-2xl ${theme.promptBoxBg} border-[2.5px] border-[#181424] p-4 sm:p-5 space-y-2`}>
                    <p className="text-xs font-bold text-[#FFCA58]">{q.promptVi}</p>
                    <p className="text-base sm:text-xl font-bold text-white leading-relaxed">
                      {q.questionEn}
                    </p>
                  </div>

                  {q.audioScript && (
                    <div className="rounded-xl bg-[#221E43] border-2 border-[#181424] p-3.5 text-white flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#D6D0F0]">
                        Nghe đoạn hội thoại ngắn để trả lời:
                      </span>
                      <div className="flex items-center gap-2">
                        {([0.8, 1.0] as const).map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => {
                              setPlaybackSpeed(spd);
                              audioEngine.speakEnglish(q.audioScript!, spd);
                            }}
                            className={`min-h-[34px] px-2.5 rounded-lg border font-mono-num text-xs font-bold cursor-pointer ${
                              playbackSpeed === spd
                                ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                                : 'bg-[#323456] text-white border-white/25'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => audioEngine.speakEnglish(q.audioScript!, playbackSpeed)}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>Nghe hội thoại</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div
                    className={`grid grid-cols-1 gap-2.5 ${
                      q.options.every((opt) => opt.length <= 38) ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        className={`min-h-[50px] px-4 py-3 rounded-xl text-left text-sm sm:text-base font-semibold flex items-center gap-3 cursor-pointer ${theme.optionBase}`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#EAE5F5] dark:bg-[#323456] border-2 border-[#181424] font-mono-num text-xs font-bold flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
