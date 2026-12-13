import React from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Headphones,
  Layers,
  Map,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SKILL_META } from '../data/curriculum';
import { GameThemeId, QuestionItem, SessionResult, SkillType } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import {
  EXAM_FOUR_SKILLS,
  EXAM_MIN_SKILL_PERCENT,
  SKILL_PASS_PERCENT,
} from '../utils/progression';
import { DuckCoinIcon } from './LobbyMascots';
import { JournalCornerVines, StorybookDividerTitle, WaxSealBadge } from './StorybookOrnaments';

interface PauseModalProps {
  themeId: GameThemeId;
  soundMuted: boolean;
  onResume: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onExitToMap: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  themeId,
  soundMuted,
  onResume,
  onToggleMute,
  onRestart,
  onExitToMap,
}) => {
  const theme = GAME_THEMES[themeId ?? 'game_lobby'];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181424]/65 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Tạm dừng trò chơi"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16 }}
        className={`relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-[24px] sm:rounded-[28px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-5 sm:space-y-6 text-white my-auto`}
      >
        <JournalCornerVines />

        <div className="space-y-1.5 text-center">
          <StorybookDividerTitle title="TẠM DỪNG" />
          <p className="text-sm text-[#D6D0F0]">
            Tiến độ của phiên chơi hiện tại vẫn được giữ nguyên.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onResume();
            }}
            className={`w-full h-12 rounded-2xl font-cartoon font-bold text-base flex items-center justify-center gap-2 cursor-pointer ${theme.btnPrimary}`}
          >
            <Play className="w-4 h-4" />
            <span>Tiếp tục chơi</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`w-full h-11 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
          >
            {soundMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-[#787196]" />
                <span>Âm thanh: Đang tắt</span>
              </>
            ) : (
              <>
                <Volume2 className={`w-4 h-4 ${theme.accentText}`} />
                <span>Âm thanh: Đang bật</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onRestart();
            }}
            className={`w-full h-11 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi lại từ đầu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onExitToMap();
            }}
            className={`w-full h-11 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnDashed}`}
          >
            <Map className="w-4 h-4" />
            <span>Về bản đồ chiến dịch</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

interface RoundSummaryViewProps {
  themeId: GameThemeId;
  result: SessionResult;
  onReplay: () => void;
  onReviewMissed?: (questions: QuestionItem[]) => void;
  onOpenShop?: () => void;
  onBackToMap: () => void;
}

const ALL_SKILLS: SkillType[] = ['vocabulary', 'listening', 'speaking', 'reading', 'writing'];

function renderSummarySkillIcon(skill: SkillType) {
  switch (skill) {
    case 'listening':
      return <Headphones className="w-4 h-4 shrink-0" />;
    case 'speaking':
      return <Mic className="w-4 h-4 shrink-0" />;
    case 'reading':
      return <BookOpen className="w-4 h-4 shrink-0" />;
    case 'writing':
      return <PenTool className="w-4 h-4 shrink-0" />;
    case 'vocabulary':
    default:
      return <Layers className="w-4 h-4 shrink-0" />;
  }
}

function getCorrectAnswerText(q: QuestionItem): string {
  if (q.options && typeof q.correctIndex === 'number' && q.options[q.correctIndex]) {
    return q.options[q.correctIndex];
  }
  if (q.dictationBlanks && q.dictationBlanks.length > 0) {
    return q.dictationBlanks.join(' · ');
  }
  if (q.targetSentence) return q.targetSentence;
  if (q.targetPhrase) return q.targetPhrase;
  return '';
}

function getSpeakableAnswerText(q: QuestionItem): string {
  if (q.audioScript) return q.audioScript;
  if (q.targetSentence) return q.targetSentence;
  if (q.targetPhrase) return q.targetPhrase;
  if (q.options && typeof q.correctIndex === 'number' && q.options[q.correctIndex]) {
    return q.options[q.correctIndex];
  }
  return q.questionEn ?? '';
}

export const RoundSummaryView: React.FC<RoundSummaryViewProps> = ({
  themeId,
  result,
  onReplay,
  onReviewMissed,
  onOpenShop,
  onBackToMap,
}) => {
  const theme = GAME_THEMES[themeId ?? 'game_lobby'];
  const isPeriodic = result.config.mode === 'periodic_test';
  const missedQuestions = result.missedQuestions ?? [];
  const isLevelExcellence = Boolean(result.levelLessonsMastered);
  const showWaxSeal =
    result.passed ||
    Boolean(result.newlyUnlockedLevel) ||
    isLevelExcellence ||
    (result.config.isMistakeReview && result.scorePercent === 100);

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex items-center justify-center p-3 sm:p-8`}>
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className={`relative w-full max-w-2xl rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-9 space-y-5 sm:space-y-7 text-white`}
      >
        <JournalCornerVines />

        <div className="text-center space-y-2">
          <motion.div
            initial={{ scale: 0.6, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl border-[3px] border-[#181424] shadow-[0_4px_0_#181424] mb-1 ${
              result.passed ? 'bg-[#FFCA58] text-[#181424]' : theme.pinkBand
            }`}
          >
            {result.passed ? <Award className="w-8 h-8" /> : <Sparkles className="w-8 h-8" />}
          </motion.div>

          <div className="text-xs sm:text-sm font-bold text-[#52E09A]">
            {result.config.levelId} · {result.config.titleVi}
          </div>

          <h1 className="font-cartoon text-2xl sm:text-3xl font-bold text-white text-cartoon-outline">
            {isLevelExcellence
              ? `Hoàn thành xuất sắc cấp độ ${result.config.levelId}!`
              : result.config.isMistakeReview && result.scorePercent === 100
              ? 'Đã khắc phục 100% lỗi sai!'
              : isPeriodic
              ? result.passed
                ? 'Vượt ải Kiểm tra Định kỳ!'
                : 'Chưa đạt điểm chuẩn kỳ này'
              : result.passed
              ? 'Nhiệm vụ hoàn thành xuất sắc!'
              : 'Hoàn thành lượt luyện tập'}
          </h1>

          {isLevelExcellence && !result.newlyUnlockedLevel && (
            <div className="inline-flex items-center gap-2 text-sm text-[#FFCA58] font-bold pt-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Bạn đã hoàn thành trọn vẹn toàn bộ bài học trong cấp độ {result.config.levelId}!
              </span>
            </div>
          )}

          {result.newlyUnlockedLevel && (
            <div className="inline-flex items-center gap-2 text-sm text-[#52E09A] font-bold pt-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đã hoàn thành chặng {result.config.levelId} và mở khóa Chặng {result.newlyUnlockedLevel}!</span>
            </div>
          )}

          {isPeriodic && !result.passed && (
            <p className="text-xs sm:text-sm text-[#F8D3DA] font-semibold pt-1">
              {result.failedSkillFloor && result.weakExamSkills?.length
                ? `Tổng điểm đạt ${result.scorePercent}% nhưng kỹ năng ${result.weakExamSkills
                    .map((sk) => SKILL_META[sk].shortVi)
                    .join(', ')} dưới ngưỡng tối thiểu ${EXAM_MIN_SKILL_PERCENT}%. Cần vững đều cả 4 kỹ năng để mở khóa chặng tiếp theo.`
                : `Cần đạt tối thiểu ${result.config.passingScore ?? 75}% tổng điểm và từ ${EXAM_MIN_SKILL_PERCENT}% trở lên ở mỗi kỹ năng để mở khóa chặng tiếp theo.`}
            </p>
          )}

          {!isPeriodic && !result.passed && (
            <p className="text-xs sm:text-sm text-[#F8D3DA] font-semibold pt-1">
              {result.endedByOutOfHearts
                ? 'Phiên luyện tập tạm dừng khi hết Tim. Hãy ôn lại các câu chưa vững bên dưới hoặc lật lại bộ từ vựng rồi chinh phục lại nhé!'
                : `Cần đạt tối thiểu ${result.config.passingScore ?? SKILL_PASS_PERCENT}% để hoàn thành kỹ năng này. Hãy ôn lại các câu chưa vững bên dưới nhé!`}
            </p>
          )}

          {showWaxSeal && (
            <div className="pt-2 flex justify-center">
              <div className="rounded-2xl bg-white dark:bg-[#292B48] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] px-4 py-2">
                <WaxSealBadge
                  tone={isPeriodic || result.newlyUnlockedLevel || isLevelExcellence ? 'gold' : 'sage'}
                  label={
                    result.newlyUnlockedLevel
                      ? `Dấu ấn Thăng cấp ${result.newlyUnlockedLevel}`
                      : isLevelExcellence
                      ? `Huy chương Toàn cấp ${result.config.levelId}`
                      : isPeriodic
                      ? `Chứng nhận Định kỳ ${result.config.levelId}`
                      : 'Dấu ấn Hoàn thành Xuất sắc'
                  }
                  sublabel={`Độ chính xác ${result.scorePercent}% · +${result.xpEarned} XP`}
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div
            className={`rounded-2xl ${theme.mintBand} border-[3px] border-[#181424] shadow-[0_4px_0_#181424] p-4 text-center`}
          >
            <div className="text-xs font-bold">Chính xác</div>
            <div className="font-mono-num text-2xl font-bold mt-1">{result.scorePercent}%</div>
          </div>
          <div className="rounded-2xl journal-inner-card p-4 text-center">
            <div className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-bold">Số câu đúng</div>
            <div className="font-mono-num text-2xl font-bold text-[#181424] dark:text-[#F2EFFA] mt-1">
              {result.correctCount}/{result.totalCount}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FFE380] dark:bg-[#4E4222] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] p-4 text-center text-[#181424] dark:text-[#F2EFFA]">
            <div className="text-xs font-bold opacity-85">
              {result.xpBoostApplied ? 'Điểm XP (x2)' : 'Điểm XP'}
            </div>
            <div className="font-mono-num text-2xl font-bold mt-0.5">
              +{result.xpEarned}
            </div>
            {(result.coinsEarned ?? 0) > 0 && (
              <div className="mt-1 inline-flex items-center justify-center gap-1 font-mono-num text-xs font-extrabold text-[#92400E] dark:text-[#FFCA58]">
                <DuckCoinIcon className="w-4 h-4" />
                <span>+{result.coinsEarned} Coin</span>
              </div>
            )}
          </div>
          <div
            className={`rounded-2xl ${theme.lavenderBand} border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] p-4 text-center`}
          >
            <div className="text-xs font-bold">Combo tối đa</div>
            <div className="font-mono-num text-2xl font-bold mt-1">x{result.maxCombo}</div>
          </div>
        </div>

        {result.xpPolicyLabelVi && (
          <div className="rounded-xl bg-[#221E43]/85 border-2 border-[#4E517A] px-4 py-2.5 text-center text-xs sm:text-sm font-semibold text-[#FFCA58]">
            {result.xpPolicyLabelVi}
          </div>
        )}

        <div className="rounded-2xl journal-inner-card p-5 space-y-3">
          <StorybookDividerTitle
            title={isPeriodic ? 'BẢNG ĐIỂM 4 KỸ NĂNG (NGHE · NÓI · ĐỌC · VIẾT)' : 'PHÂN TÍCH KỸ NĂNG'}
            variant="card"
          />
          <div className={isPeriodic ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-2.5'}>
            {(isPeriodic ? EXAM_FOUR_SKILLS : ALL_SKILLS).map((sk) => {
              const stat = result.skillBreakdown[sk] ?? { correct: 0, total: 0 };
              if (!isPeriodic && stat.total === 0) return null;
              const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
              const isBelowExamFloor = isPeriodic && stat.total > 0 && pct < EXAM_MIN_SKILL_PERCENT;
              return (
                <div
                  key={sk}
                  className={
                    isPeriodic
                      ? 'rounded-xl journal-soft-panel p-3 space-y-1.5'
                      : 'space-y-1'
                  }
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 text-[#322C4A] dark:text-[#D6D0F0] font-bold">
                      {renderSummarySkillIcon(sk)}
                      <span>{SKILL_META[sk].labelVi}</span>
                      {isBelowExamFloor && (
                        <span className="text-[11px] font-bold text-[#C92A4C] dark:text-[#FF8DA3]">
                          (Dưới {EXAM_MIN_SKILL_PERCENT}%)
                        </span>
                      )}
                    </span>
                    <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA] font-bold">
                      {stat.correct}/{stat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 bg-dotted-track border-2 border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className={`h-full ${
                        isBelowExamFloor
                          ? 'bg-[#FF758F]'
                          : pct >= SKILL_PASS_PERCENT
                          ? 'bg-[#45D68E]'
                          : 'bg-[#FFCA58]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Post-Lesson Mistake Reinforcement List */}
        {missedQuestions.length > 0 && (
          <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
            <StorybookDividerTitle title={`CỦNG CỐ CÂU CHƯA VỮNG (${missedQuestions.length})`} variant="card" />
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {missedQuestions.map((q) => {
                const answerText = getCorrectAnswerText(q);
                const speakText = getSpeakableAnswerText(q);
                return (
                  <div
                    key={q.id}
                    className="rounded-xl journal-soft-panel p-3 space-y-1.5 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                        {q.promptVi}
                      </div>
                      {speakText && (
                        <button
                          type="button"
                          onClick={() => audioEngine.speakEnglish(speakText, 0.95)}
                          aria-label="Nghe đáp án đúng"
                          className="h-7 w-7 rounded-lg bg-white dark:bg-[#292B48] border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#EAE5F5]"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A]" />
                        </button>
                      )}
                    </div>
                    {q.questionEn && (
                      <div className="text-xs font-semibold text-[#322C4A] dark:text-[#D6D0F0]">
                        {q.questionEn}
                      </div>
                    )}
                    {answerText && (
                      <div className="text-xs font-bold text-[#178A52] dark:text-[#52E09A]">
                        Đáp án đúng: {answerText}
                      </div>
                    )}
                    <div className="text-xs text-[#554F73] dark:text-[#ACA6CF] leading-relaxed">
                      {q.explanationVi}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 pt-1">
          {missedQuestions.length > 0 && onReviewMissed && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playCorrect(1);
                onReviewMissed(missedQuestions);
              }}
              className="btn-game-3d w-full sm:w-auto min-h-[48px] px-5 sm:px-6 py-2 rounded-2xl bg-[#FFCA58] hover:bg-[#f2bd49] text-[#181424] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 text-center sm:whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Ôn lại {missedQuestions.length} câu sai ngay</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onReplay();
            }}
            className={`w-full sm:w-auto min-h-[48px] px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 sm:whitespace-nowrap cursor-pointer ${theme.btnSecondary}`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Chơi lại</span>
          </button>

          {onOpenShop && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onOpenShop();
              }}
              className="btn-game-3d w-full sm:w-auto min-h-[48px] px-5 rounded-2xl bg-[#FFCA58] hover:bg-[#FFD87A] text-[#181424] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 sm:whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Cửa hàng Rái cá</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onBackToMap();
            }}
            className={`w-full sm:w-auto min-h-[48px] px-7 rounded-2xl font-cartoon font-bold text-sm flex items-center justify-center gap-2 sm:whitespace-nowrap cursor-pointer ${theme.btnPrimary}`}
          >
            <Map className="w-4 h-4 shrink-0" />
            <span>Về bản đồ chiến dịch</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
