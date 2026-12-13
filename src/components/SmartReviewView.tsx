import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookMarked,
  Brain,
  Check,
  CheckCircle2,
  Eye,
  Filter,
  HelpCircle,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SKILL_META } from '../data/curriculum';
import { MistakeRecord, PlayerProgress } from '../types/game';
import { audioEngine, pickVoiceForSpeaker } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import {
  buildSmartWarmupQueue,
  getDueMistakes,
  getUnresolvedMistakes,
  normalizeRecallAnswer,
  SmartReviewItem,
} from '../utils/smartReviewEngine';
import { CartoonArrowIcon, DuckCoinIcon } from './LobbyMascots';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';

interface SmartReviewViewProps {
  progress: PlayerProgress;
  onBack: () => void;
  onToggleMute: () => void;
  onCompleteWarmup: (params: {
    xpEarned: number;
    wordOutcomes: { wordId: string; correct: boolean }[];
    mistakeOutcomes: { mistakeId: string; correct: boolean }[];
    durationSec: number;
  }) => { xpEarned: number; coinsEarned: number };
  onResolveMistake: (mistakeId: string, correct: boolean) => void;
  onDeleteMistake: (mistakeId: string) => void;
}

type StudioTab = 'warmup' | 'notebook';
type NotebookFilter = 'due' | 'all' | 'mastered';

const LISTENING_SPEEDS = [0.8, 1.0, 1.15] as const;

export const SmartReviewView: React.FC<SmartReviewViewProps> = ({
  progress,
  onBack,
  onToggleMute,
  onCompleteWarmup,
  onResolveMistake,
  onDeleteMistake,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const isDark = activeThemeId === 'night_study';

  const notebook = progress.mistakeNotebook ?? [];
  const dueMistakes = useMemo(() => getDueMistakes(notebook), [notebook]);
  const unresolvedMistakes = useMemo(() => getUnresolvedMistakes(notebook), [notebook]);
  const masteredMistakes = useMemo(
    () => notebook.filter((m) => m.masteredStreak >= 2),
    [notebook]
  );

  const [activeTab, setActiveTab] = useState<StudioTab>('warmup');
  const [notebookFilter, setNotebookFilter] = useState<NotebookFilter>(
    dueMistakes.length > 0 ? 'due' : 'all'
  );

  // Build snapshot queue when warmup starts or resets
  const [queueSeed, setQueueSeed] = useState(0);
  const [mistakeOnlyMode, setMistakeOnlyMode] = useState(false);

  const queue: SmartReviewItem[] = useMemo(() => {
    if (mistakeOnlyMode) {
      const targetList = dueMistakes.length > 0 ? dueMistakes : unresolvedMistakes;
      return targetList.slice(0, 8).map((m) => ({
        id: `sr_drill_${m.id}_${queueSeed}`,
        kind: 'mistake_recall' as const,
        levelId: m.levelId,
        labelVi: `Ôn lỗi sai · Sai ${m.wrongCount} lần`,
        mistake: m,
      }));
    }
    return buildSmartWarmupQueue(progress, queueSeed);
    // Intentionally snapshot queue on seed / mode switch so items don't jump mid-session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueSeed, mistakeOnlyMode]);

  const [stepIdx, setStepIdx] = useState(0);
  const [typedInput, setTypedInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [selectedGrammarIdx, setSelectedGrammarIdx] = useState<number | null>(null);
  const [mistakeRevealed, setMistakeRevealed] = useState(false);
  const [stepSubmitted, setStepSubmitted] = useState(false);
  const [stepCorrect, setStepCorrect] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [wordOutcomes, setWordOutcomes] = useState<{ wordId: string; correct: boolean }[]>([]);
  const [mistakeOutcomes, setMistakeOutcomes] = useState<{ mistakeId: string; correct: boolean }[]>([]);
  const [correctTotal, setCorrectTotal] = useState(0);
  const [finished, setFinished] = useState(false);
  const [rewardInfo, setRewardInfo] = useState<{ xp: number; coins: number } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentItem = queue[stepIdx];

  useEffect(() => {
    setTypedInput('');
    setShowHint(false);
    setSelectedGrammarIdx(null);
    setMistakeRevealed(false);
    setStepSubmitted(false);
    setStepCorrect(false);
    audioEngine.stopSpeech();
    if (
      currentItem &&
      (currentItem.kind === 'vocab_recall' || currentItem.kind === 'micro_dictation')
    ) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [stepIdx, queueSeed, mistakeOnlyMode, currentItem?.id]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  const resetWarmupSession = (drillMistakesOnly = false) => {
    audioEngine.playTap();
    audioEngine.stopSpeech();
    setMistakeOnlyMode(drillMistakesOnly);
    setQueueSeed((s) => s + 1);
    setStepIdx(0);
    setWordOutcomes([]);
    setMistakeOutcomes([]);
    setCorrectTotal(0);
    setFinished(false);
    setRewardInfo(null);
    startedAtRef.current = Date.now();
    setActiveTab('warmup');
  };

  const speakPhrase = (text: string, rate = playbackRate, speakerRole?: string) => {
    audioEngine.speakEnglish(
      text,
      rate,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      pickVoiceForSpeaker(speakerRole)
    );
  };

  const handleCheckVocabRecall = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentItem || currentItem.kind !== 'vocab_recall' || stepSubmitted) return;
    const expected = normalizeRecallAnswer(currentItem.wordItem.word);
    const actual = normalizeRecallAnswer(typedInput);
    const ok = actual.length > 0 && actual === expected;

    setStepSubmitted(true);
    setStepCorrect(ok);
    setWordOutcomes((prev) => [...prev, { wordId: currentItem.wordItem.id, correct: ok }]);
    if (ok) {
      setCorrectTotal((c) => c + 1);
      audioEngine.playMcqCorrectSparkle(2);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleCheckMicroDictation = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentItem || currentItem.kind !== 'micro_dictation' || stepSubmitted) return;
    const expected = normalizeRecallAnswer(currentItem.expectedPhrase);
    const actual = normalizeRecallAnswer(typedInput);
    const ok = actual.length > 0 && actual === expected;

    setStepSubmitted(true);
    setStepCorrect(ok);
    if (ok) {
      setCorrectTotal((c) => c + 1);
      audioEngine.playMcqCorrectSparkle(2);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleSelectGrammar = (optIdx: number) => {
    if (!currentItem || currentItem.kind !== 'grammar_fix' || stepSubmitted) return;
    const ok = optIdx === currentItem.question.correctIndex;
    setSelectedGrammarIdx(optIdx);
    setStepSubmitted(true);
    setStepCorrect(ok);
    if (ok) {
      setCorrectTotal((c) => c + 1);
      audioEngine.playMcqCorrectSparkle(2);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleRateMistake = (remembered: boolean) => {
    if (!currentItem || currentItem.kind !== 'mistake_recall' || stepSubmitted) return;
    setMistakeRevealed(true);
    setStepSubmitted(true);
    setStepCorrect(remembered);
    setMistakeOutcomes((prev) => [
      ...prev,
      { mistakeId: currentItem.mistake.id, correct: remembered },
    ]);
    if (remembered) {
      setCorrectTotal((c) => c + 1);
      audioEngine.playCorrect(2);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleAdvanceStep = () => {
    audioEngine.playTap();
    audioEngine.stopSpeech();
    if (stepIdx + 1 >= queue.length) {
      const durationSec = Math.max(25, Math.round((Date.now() - startedAtRef.current) / 1000));
      const baseXp = Math.max(20, correctTotal * 12 + 15);
      const { xpEarned: finalXp, coinsEarned } = onCompleteWarmup({
        xpEarned: baseXp,
        wordOutcomes,
        mistakeOutcomes,
        durationSec,
      });
      setRewardInfo({ xp: finalXp, coins: coinsEarned });
      setFinished(true);
      audioEngine.playVictory(true);
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  useEffect(() => {
    if (activeTab !== 'warmup' || finished || !currentItem) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Allow Enter to advance when step is already submitted (even if focus is on disabled input)
      if (stepSubmitted && e.key === 'Enter') {
        if (target && target.tagName === 'TEXTAREA') return;
        e.preventDefault();
        handleAdvanceStep();
        return;
      }

      if (inEditable) return;

      if (currentItem.kind === 'grammar_fix' && !stepSubmitted) {
        const digit = Number(e.key);
        if (digit >= 1 && digit <= currentItem.question.options.length) {
          e.preventDefault();
          handleSelectGrammar(digit - 1);
        }
      } else if (currentItem.kind === 'mistake_recall' && !stepSubmitted) {
        if (!mistakeRevealed && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          audioEngine.playFlip();
          setMistakeRevealed(true);
          speakPhrase(currentItem.mistake.answerText, 0.95);
        } else if (mistakeRevealed) {
          if (e.key === '1') {
            e.preventDefault();
            handleRateMistake(false);
          } else if (e.key === '2' || e.key === 'Enter') {
            e.preventDefault();
            handleRateMistake(true);
          }
        }
      } else if (e.key === ' ') {
        if (currentItem.kind === 'micro_dictation') {
          e.preventDefault();
          speakPhrase(currentItem.audioScript, playbackRate, currentItem.speakerRole);
        } else if (currentItem.kind === 'vocab_recall') {
          e.preventDefault();
          speakPhrase(currentItem.wordItem.word, 0.95);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const filteredNotebook: MistakeRecord[] = useMemo(() => {
    if (notebookFilter === 'due') return dueMistakes;
    if (notebookFilter === 'mastered') return masteredMistakes;
    return notebook;
  }, [notebookFilter, dueMistakes, masteredMistakes, notebook]);

  const progressPct =
    queue.length > 0
      ? Math.round(((stepIdx + (stepSubmitted ? 1 : 0)) / queue.length) * 100)
      : 100;

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      {/* Sticky Header */}
      <header className={`${theme.headerBg} px-3 sm:px-8 py-3 sticky top-0 z-30`}>
        <div className="max-w-[1040px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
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
                Phòng Ghi nhớ Chủ động · Ebbinghaus
              </div>
              <h1 className="font-cartoon text-base sm:text-xl font-bold text-white truncate">
                Ôn tập Thông minh &amp; Sổ tay Lỗi sai
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#221E43] border-2 border-[#181424] text-xs font-bold text-[#FFCA58] font-mono-num">
              <Brain className="w-4 h-4" />
              <span>{dueMistakes.length} lỗi cần ôn</span>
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
        </div>
      </header>

      <main className="flex-1 px-3 sm:px-8 pt-5">
        <div className="max-w-[1040px] mx-auto space-y-5">
          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Chế độ ôn tập thông minh"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'warmup'}
              onClick={() => {
                audioEngine.playFlip();
                setActiveTab('warmup');
              }}
              className={`min-h-[44px] px-4 py-2 rounded-2xl border-[2.5px] font-cartoon text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'warmup'
                  ? 'bg-[#45D68E] text-[#112A1E] border-[#181424] shadow-[0_4px_0_#181424]'
                  : `${theme.btnSecondary}`
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {mistakeOnlyMode ? 'Ôn tập Lỗi sai Đến hạn' : 'Ôn tập 5 phút đầu giờ'}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notebook'}
              onClick={() => {
                audioEngine.playFlip();
                setActiveTab('notebook');
              }}
              className={`min-h-[44px] px-4 py-2 rounded-2xl border-[2.5px] font-cartoon text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'notebook'
                  ? 'bg-[#FFCA58] text-[#181424] border-[#181424] shadow-[0_4px_0_#181424]'
                  : `${theme.btnSecondary}`
              }`}
            >
              <BookMarked className="w-4 h-4 shrink-0" />
              <span>
                Sổ tay Lỗi sai ({unresolvedMistakes.length})
              </span>
            </button>
          </div>

          {/* MAIN STUDIO BOARD */}
          <div className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-5`}>
            <JournalCornerVines />

            {activeTab === 'warmup' && (
              <div className="relative z-10 space-y-5">
                {finished ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl journal-inner-card p-6 sm:p-8 text-center space-y-5 max-w-xl mx-auto"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-[#45D68E] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-9 h-9 text-[#112A1E]" />
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                        Hoàn thành Khởi động Trí nhớ!
                      </h2>
                      <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        Bạn đã vượt qua {correctTotal}/{queue.length} thử thách xen kẽ Từ vựng · Lỗi sai · Ngữ pháp · Nghe chép.
                      </p>
                    </div>

                    {rewardInfo && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                          <div className={`rounded-xl p-3 border-2 border-[#181424] ${theme.mintBand}`}>
                            <div className="text-[11px] font-bold uppercase opacity-80">Thưởng EXP</div>
                            <div className="font-mono-num text-xl font-extrabold">+{rewardInfo.xp} XP</div>
                          </div>
                          <div className="rounded-xl p-3 border-2 border-[#181424] bg-[#FFCA58] text-[#181424]">
                            <div className="text-[11px] font-bold uppercase opacity-80">Xu Rái cá</div>
                            <div className="font-mono-num text-xl font-extrabold inline-flex items-center gap-1 justify-center">
                              <DuckCoinIcon className="w-4 h-4" />+{rewardInfo.coins}
                            </div>
                          </div>
                        </div>
                        {rewardInfo.xp === 0 && (
                          <p className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                            Đã đạt giới hạn XP Khởi động hôm nay — lịch trí nhớ SRS &amp; Sổ lỗi sai vẫn được cập nhật đầy đủ!
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => resetWarmupSession(false)}
                        className={`min-h-[46px] px-5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Ôn thêm lượt mới</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onBack();
                        }}
                        className={`min-h-[46px] px-6 rounded-xl font-cartoon font-bold text-sm flex items-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                      >
                        <span>Sẵn sàng học bài mới</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ) : !currentItem ? (
                  <div className="rounded-2xl journal-inner-card p-6 text-center space-y-4">
                    <p className="font-bold text-base text-[#181424] dark:text-[#F2EFFA]">
                      Tuyệt vời! Bạn chưa có mục lỗi sai nào đến hạn trong hàng đợi.
                    </p>
                    <button
                      type="button"
                      onClick={() => resetWarmupSession(false)}
                      className={`min-h-[44px] px-5 rounded-xl font-bold text-sm cursor-pointer ${theme.btnPrimary}`}
                    >
                      Chạy Ôn tập Tổng hợp 5 phút
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Top Progress Bar inside Warmup */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <StorybookDividerTitle title={currentItem.labelVi.toUpperCase()} />
                        <p className="text-xs font-semibold text-[#D6D0F0]">
                          Cấp độ {currentItem.levelId} · Đúng {correctTotal}/{queue.length} câu
                        </p>
                      </div>

                      <div className="flex items-center gap-3 flex-1 max-w-xs min-w-[160px]">
                        <div className="flex-1 h-3.5 bg-dotted-track border-2 border-[#181424] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#45D68E] transition-all duration-200"
                            style={{ width: `${Math.max(10, progressPct)}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-white whitespace-nowrap">
                          {stepIdx + 1}/{queue.length}
                        </span>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentItem.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.16 }}
                        className="rounded-2xl journal-inner-card p-4 sm:p-6 space-y-4"
                      >
                        {/* 1. VOCAB ACTIVE RECALL */}
                        {currentItem.kind === 'vocab_recall' && (
                          <form onSubmit={handleCheckVocabRecall} className="space-y-4">
                            <div className={`rounded-2xl ${theme.promptBoxBg} border-[2.5px] border-[#181424] p-4 sm:p-5 space-y-2`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#FFCA58]">
                                  Nhớ chủ động · Gõ từ tiếng Anh khớp với nghĩa sau
                                </span>
                                <button
                                  type="button"
                                  onClick={() => speakPhrase(currentItem.wordItem.word, 0.95)}
                                  className="min-h-[34px] px-3 rounded-lg bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Nghe gợi ý</span>
                                </button>
                              </div>
                              <div className="text-lg sm:text-2xl font-cartoon font-bold text-white">
                                {currentItem.wordItem.meaningVi}
                              </div>
                              <div className="text-xs text-[#D6D0F0]">
                                Ví dụ ngữ cảnh: &ldquo;
                                {currentItem.wordItem.exampleEn.replace(
                                  new RegExp(currentItem.wordItem.word, 'gi'),
                                  '______'
                                )}
                                &rdquo;
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label
                                  htmlFor="vocab-recall-input"
                                  className="text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]"
                                >
                                  Nhập chính xác từ / cụm từ tiếng Anh (không nhìn gợi ý sẽ nhớ lâu hơn):
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    setShowHint((h) => !h);
                                  }}
                                  className={`min-h-[32px] px-2.5 rounded-lg ${theme.btnDashed} text-xs font-bold flex items-center gap-1 cursor-pointer`}
                                >
                                  <HelpCircle className="w-3.5 h-3.5" />
                                  <span>{showHint ? 'Ẩn gợi ý chữ' : 'Hiện chữ cái đầu'}</span>
                                </button>
                              </div>

                              {showHint && (
                                <div className="font-mono-num text-sm font-bold text-[#178A52] dark:text-[#52E09A] tracking-wider">
                                  Gợi ý: {currentItem.hintMask} · {currentItem.wordItem.ipa}
                                </div>
                              )}

                              <input
                                ref={inputRef}
                                id="vocab-recall-input"
                                type="text"
                                disabled={stepSubmitted}
                                value={typedInput}
                                onChange={(e) => setTypedInput(e.target.value)}
                                placeholder="Gõ đáp án tiếng Anh rồi nhấn Enter..."
                                autoComplete="off"
                                className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-base font-bold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                              />
                            </div>

                            {!stepSubmitted && (
                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="submit"
                                  disabled={!typedInput.trim()}
                                  className={`min-h-[44px] px-6 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                                >
                                  Kiểm tra đáp án
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStepSubmitted(true);
                                    setStepCorrect(false);
                                    setWordOutcomes((prev) => [
                                      ...prev,
                                      { wordId: currentItem.wordItem.id, correct: false },
                                    ]);
                                    audioEngine.playWrong();
                                  }}
                                  className={`min-h-[44px] px-4 rounded-xl font-bold text-xs cursor-pointer ${theme.btnDashed}`}
                                >
                                  Mình quên từ này
                                </button>
                              </div>
                            )}

                            {stepSubmitted && (
                              <div
                                className={`rounded-xl p-4 border-[2.5px] border-[#181424] space-y-1.5 ${
                                  stepCorrect ? theme.mintBand : theme.pinkBand
                                }`}
                              >
                                <div className="font-bold text-sm flex items-center justify-between gap-2">
                                  <span>
                                    {stepCorrect
                                      ? 'Chính xác! Trí nhớ chủ động đang được củng cố.'
                                      : `Đáp án chuẩn: ${currentItem.wordItem.word} (${currentItem.wordItem.ipa})`}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => speakPhrase(currentItem.wordItem.exampleEn, 0.95)}
                                    className="px-2.5 py-1 rounded-lg bg-white/80 text-[#181424] border border-[#181424] text-xs font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Nghe câu mẫu</span>
                                  </button>
                                </div>
                                <p className="text-xs sm:text-sm font-medium">
                                  {currentItem.wordItem.exampleEn} — {currentItem.wordItem.exampleVi}
                                </p>
                              </div>
                            )}
                          </form>
                        )}

                        {/* 2. MISTAKE NOTEBOOK RECALL */}
                        {currentItem.kind === 'mistake_recall' && (
                          <div className="space-y-4">
                            <div className={`rounded-2xl ${theme.promptBoxBg} border-[2.5px] border-[#181424] p-4 sm:p-5 space-y-2`}>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#FFCA58]">
                                <span>
                                  {SKILL_META[currentItem.mistake.skill].labelVi} · {currentItem.mistake.titleVi}
                                </span>
                                <span className="font-mono-num">
                                  Mức nhớ: {currentItem.mistake.masteredStreak}/2
                                </span>
                              </div>
                              <p className="text-sm sm:text-base font-bold text-white">
                                {currentItem.mistake.promptVi}
                              </p>
                              {currentItem.mistake.questionEn && (
                                <p className="text-base sm:text-lg font-bold text-[#52E09A]">
                                  {currentItem.mistake.questionEn}
                                </p>
                              )}
                            </div>

                            {!mistakeRevealed && !stepSubmitted ? (
                              <div className="rounded-xl journal-soft-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-xs sm:text-sm font-semibold text-[#322C4A] dark:text-[#D6D0F0]">
                                  Hãy thử tự nhẩm hoặc nói ra đáp án đúng trước khi bấm xem lời giải!
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playFlip();
                                    setMistakeRevealed(true);
                                    speakPhrase(currentItem.mistake.answerText, 0.95);
                                  }}
                                  className={`min-h-[44px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer ${theme.btnPrimary}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  <span>Lật xem đáp án</span>
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <div className="rounded-xl bg-[#FFE380] border-[2.5px] border-[#181424] p-4 text-[#181424] space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold uppercase tracking-wide opacity-80">
                                      Đáp án chuẩn
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => speakPhrase(currentItem.mistake.answerText, 0.95)}
                                      className="px-2.5 py-1 rounded-lg bg-white border border-[#181424] text-xs font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                      <span>Phát âm</span>
                                    </button>
                                  </div>
                                  <div className="text-base sm:text-lg font-extrabold">
                                    {currentItem.mistake.answerText}
                                  </div>
                                  <p className="text-xs sm:text-sm font-medium opacity-90">
                                    {currentItem.mistake.explanationVi}
                                  </p>
                                </div>

                                {!stepSubmitted && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <button
                                      type="button"
                                      onClick={() => handleRateMistake(false)}
                                      className={`min-h-[46px] px-4 rounded-xl bg-[#F8D3DA] hover:bg-[#F5C0CB] text-[#9E1C36] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer`}
                                    >
                                      <X className="w-4 h-4" />
                                      <span>Mình vẫn nhầm · Giữ lại ôn tiếp</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRateMistake(true)}
                                      className={`min-h-[46px] px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                                    >
                                      <Check className="w-4 h-4" />
                                      <span>Mình đã nhớ vững (+1 mốc Ebbinghaus)</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 3. GRAMMAR FIX */}
                        {currentItem.kind === 'grammar_fix' && (
                          <div className="space-y-4">
                            <div className={`rounded-2xl ${theme.promptBoxBg} border-[2.5px] border-[#181424] p-4 sm:p-5 space-y-2`}>
                              <div className="text-xs font-bold text-[#85D7FF]">
                                {currentItem.lessonTitleVi} · Công thức: {currentItem.formulaEn}
                              </div>
                              <p className="text-xs text-[#D6D0F0]">
                                {currentItem.question.promptVi}
                              </p>
                              <div className="text-base sm:text-xl font-bold text-white">
                                {currentItem.question.sentenceEn}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {currentItem.question.options.map((opt, idx) => {
                                const isRight = idx === currentItem.question.correctIndex;
                                const isChosen = selectedGrammarIdx === idx;
                                let cls = theme.optionBase;
                                if (stepSubmitted) {
                                  if (isRight) {
                                    cls = 'bg-[#45D68E] text-[#112A1E] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] font-bold';
                                  } else if (isChosen) {
                                    cls = 'bg-[#F8D3DA] text-[#9E1C36] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424]';
                                  }
                                }
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    disabled={stepSubmitted}
                                    onClick={() => handleSelectGrammar(idx)}
                                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left text-sm font-bold flex items-center gap-2.5 cursor-pointer disabled:cursor-default ${cls}`}
                                  >
                                    <span className="w-6 h-6 rounded-md bg-[#EAE5F5] dark:bg-[#191A2E] text-[#181424] dark:text-[#FFCA58] border-2 border-[#181424] font-mono-num text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                      {String.fromCharCode(65 + idx)}
                                    </span>
                                    <span className="flex-1 leading-snug">{opt}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {stepSubmitted && (
                              <div
                                className={`rounded-xl p-3.5 border-[2.5px] border-[#181424] text-sm font-medium ${
                                  stepCorrect ? theme.mintBand : theme.pinkBand
                                }`}
                              >
                                {currentItem.question.explanationVi}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 4. MICRO-DICTATION */}
                        {currentItem.kind === 'micro_dictation' && (
                          <form onSubmit={handleCheckMicroDictation} className="space-y-4">
                            <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] p-4 sm:p-5 space-y-3 text-white">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#FFCA58]">
                                  Nghe và gõ lại cụm từ còn thiếu ({currentItem.speakerRole ?? 'Colleague'})
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {LISTENING_SPEEDS.map((spd) => (
                                    <button
                                      key={spd}
                                      type="button"
                                      onClick={() => {
                                        setPlaybackRate(spd);
                                        speakPhrase(currentItem.audioScript, spd, currentItem.speakerRole);
                                      }}
                                      className={`min-h-[34px] px-2.5 rounded-lg border-2 font-mono-num text-xs font-bold cursor-pointer ${
                                        playbackRate === spd && isSpeaking
                                          ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                                          : 'bg-[#323456] text-white border-white/25 hover:bg-[#414470]'
                                      }`}
                                    >
                                      {spd}x
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      speakPhrase(currentItem.audioScript, playbackRate, currentItem.speakerRole)
                                    }
                                    className="min-h-[34px] px-3.5 rounded-lg bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Nghe câu</span>
                                  </button>
                                </div>
                              </div>

                              <p className="text-base sm:text-lg font-bold leading-relaxed">
                                {currentItem.template.replace('___', ' [ ______ ] ')}
                              </p>
                            </div>

                            <input
                              ref={inputRef}
                              type="text"
                              disabled={stepSubmitted}
                              value={typedInput}
                              onChange={(e) => setTypedInput(e.target.value)}
                              placeholder="Gõ từ / cụm từ bạn nghe được trong chỗ trống..."
                              autoComplete="off"
                              className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-base font-bold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                            />

                            {!stepSubmitted && (
                              <button
                                type="submit"
                                disabled={!typedInput.trim()}
                                className={`min-h-[44px] px-6 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-45 ${theme.btnPrimary}`}
                              >
                                Kiểm tra chính tả
                              </button>
                            )}

                            {stepSubmitted && (
                              <div
                                className={`rounded-xl p-3.5 border-[2.5px] border-[#181424] space-y-1 text-sm ${
                                  stepCorrect ? theme.mintBand : theme.pinkBand
                                }`}
                              >
                                <div className="font-bold">
                                  {stepCorrect
                                    ? 'Nghe chuẩn xác!'
                                    : `Cụm từ đúng: "${currentItem.expectedPhrase}"`}
                                </div>
                                <div className="text-xs font-medium">
                                  Câu đầy đủ: &ldquo;{currentItem.audioScript}&rdquo; · {currentItem.meaningVi}
                                </div>
                              </div>
                            )}
                          </form>
                        )}

                        {/* Next Button (Sticky Bottom Dock) */}
                        {stepSubmitted && (
                          <div className="sticky bottom-3 z-20 pt-1">
                            <div className="rounded-2xl bg-[#221E43]/95 dark:bg-[#161526]/95 backdrop-blur-sm border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_6px_22px_rgba(12,10,24,0.35)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <span className="text-xs font-bold text-[#EBE7F9] hidden sm:inline">
                                {stepCorrect
                                  ? 'Tuyệt vời! Nhấn Enter hoặc bấm tiếp tục.'
                                  : 'Đã ghi nhớ điểm cần sửa — nhấn Enter để qua câu tiếp.'}
                              </span>
                              <button
                                type="button"
                                onClick={handleAdvanceStep}
                                className={`w-full sm:w-auto min-h-[44px] px-6 rounded-xl font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                              >
                                <span>
                                  {stepIdx + 1 >= queue.length ? 'Hoàn thành Khởi động' : 'Câu tiếp theo'}
                                </span>
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </>
                )}
              </div>
            )}

            {activeTab === 'notebook' && (
              <div className="relative z-10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <StorybookDividerTitle title="SỔ TAY LỖI SAI TÍCH LŨY (EBBINGHAUS)" />
                    <p className="text-xs text-[#D6D0F0] font-semibold mt-0.5">
                      Hệ thống tự lưu các câu sai trong bài học &amp; yêu cầu nhớ đúng 2 lần cách quãng (+24h và +7 ngày) để đánh dấu khắc phục.
                    </p>
                  </div>

                  {unresolvedMistakes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => resetWarmupSession(true)}
                      className={`min-h-[42px] px-4 rounded-xl font-cartoon font-bold text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${theme.btnPrimary}`}
                    >
                      <Layers className="w-4 h-4" />
                      <span>
                        Ôn tập {dueMistakes.length > 0 ? dueMistakes.length : unresolvedMistakes.length} lỗi ngay
                      </span>
                    </button>
                  )}
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#D6D0F0] inline-flex items-center gap-1 mr-1">
                    <Filter className="w-3.5 h-3.5" />
                    Lọc:
                  </span>
                  {(
                    [
                      { id: 'due', label: `Cần ôn ngay (${dueMistakes.length})` },
                      { id: 'all', label: `Tất cả (${notebook.length})` },
                      { id: 'mastered', label: `Đã khắc phục (${masteredMistakes.length})` },
                    ] as const
                  ).map((f) => {
                    const active = notebookFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setNotebookFilter(f.id);
                        }}
                        className={`min-h-[36px] px-3 rounded-xl border-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#FFCA58] text-[#181424] border-[#181424] shadow-[0_2px_0_#181424]'
                            : 'bg-[#221E43] text-[#D6D0F0] border-white/20 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                {filteredNotebook.length === 0 ? (
                  <div className="rounded-2xl journal-inner-card p-6 text-center space-y-2">
                    <p className="text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                      {notebook.length === 0
                        ? 'Sổ tay lỗi sai đang trống — Mọi câu làm nhầm trong Chiến dịch hoặc Studio sẽ tự động lưu tại đây.'
                        : 'Không có mục nào trong bộ lọc này.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredNotebook.map((m) => {
                      const isMastered = m.masteredStreak >= 2;
                      return (
                        <article
                          key={m.id}
                          className="rounded-2xl journal-inner-card p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs font-bold">
                              <span className={theme.accentText}>
                                {m.levelId} · {SKILL_META[m.skill].shortVi} · {m.titleVi}
                              </span>
                              <span
                                className={`font-mono-num ${
                                  isMastered
                                    ? 'text-[#178A52] dark:text-[#52E09A]'
                                    : 'text-[#B45309] dark:text-[#FFCA58]'
                                }`}
                              >
                                {isMastered ? 'Đã thuộc 2/2' : `Mốc ${m.masteredStreak}/2 · Sai ${m.wrongCount}x`}
                              </span>
                            </div>

                            <p className="text-xs sm:text-sm font-semibold text-[#322C4A] dark:text-[#D6D0F0]">
                              {m.promptVi}
                            </p>

                            {m.questionEn && (
                              <p className="text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                                &ldquo;{m.questionEn}&rdquo;
                              </p>
                            )}

                            <div className="rounded-xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424]/20 dark:border-[#4E517A] p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-extrabold text-[#181424] dark:text-[#F2EFFA]">
                                  {m.answerText}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => speakPhrase(m.answerText, 0.95)}
                                  aria-label={`Nghe phát âm ${m.answerText}`}
                                  className="w-8 h-8 rounded-lg bg-[#45D68E] text-[#112A1E] border border-[#181424] flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>
                              <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
                                {m.explanationVi}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#181424]/15 dark:border-[#4E517A]">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playCorrect(1);
                                  onResolveMistake(m.id, true);
                                }}
                                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${theme.btnPrimary}`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Nhớ (+1)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playTap();
                                  onResolveMistake(m.id, false);
                                }}
                                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold cursor-pointer ${theme.btnDashed}`}
                              >
                                Chưa nhớ
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playTap();
                                onDeleteMistake(m.id);
                              }}
                              aria-label="Xóa khỏi sổ tay lỗi sai"
                              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                                isDark
                                  ? 'text-[#ACA6CF] hover:text-[#FF758F]'
                                  : 'text-[#554F73] hover:text-[#9E1C36]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
