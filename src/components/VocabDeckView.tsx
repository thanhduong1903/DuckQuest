import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { OXFORD_3000_VOCAB } from '../data/oxford3000';
import { OFFICE_TOPIC_MAP } from '../data/oxford3000/categories';
import { GameThemeId, TopicModule, VocabItem, VocabSrsEntry } from '../types/game';
import {
  audioEngine,
  createSpeechRecognition,
  evaluateSpokenResponse,
  SpeechEvalResult,
  TTS_VOICES,
  TtsVoiceName,
} from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { VocabRecallRating } from '../utils/storage';
import { prioritizeWordsBySrs } from '../utils/vocabGamesEngine';
import { CartoonArrowIcon } from './LobbyMascots';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';
import { VocabSceneIllustration } from './VocabSceneIllustration';

interface VocabDeckViewProps {
  topic: TopicModule;
  themeId: GameThemeId;
  masteredWordIds: string[];
  vocabSrs?: Record<string, VocabSrsEntry>;
  onToggleMastered: (wordId: string) => void;
  onRateWord?: (wordId: string, rating: VocabRecallRating) => void;
  onCompleteRecallQuiz?: (
    outcomes: { wordId: string; correct: boolean }[],
    xpEarned: number
  ) => void;
  onBack: () => void;
  onOpenMiniGames: () => void;
  onStartVocabChallenge: () => void;
}

type DeckMode = 'flashcard' | 'recall_quiz';

interface RecallQuestion {
  item: VocabItem;
  kind: 'en_to_vi' | 'vi_to_en';
  options: string[];
  correctIndex: number;
}

function buildRecallQuiz(
  deck: VocabItem[],
  srs: Record<string, VocabSrsEntry> = {}
): RecallQuestion[] {
  const prioritized = prioritizeWordsBySrs(deck, srs);
  const targets = prioritized.slice(0, Math.min(8, prioritized.length));
  const distractorPool = deck.length >= 8 ? deck : [...deck, ...OXFORD_3000_VOCAB.slice(0, 60)];

  return targets.map((item, idx) => {
    const kind: 'en_to_vi' | 'vi_to_en' = idx % 2 === 0 ? 'en_to_vi' : 'vi_to_en';
    const others = distractorPool
      .filter((d) => d.id !== item.id)
      .sort(() => Math.random() - 0.5);

    const correctLabel = kind === 'en_to_vi' ? item.meaningVi : item.word;
    const wrongLabels: string[] = [];
    for (const candidate of others) {
      const label = kind === 'en_to_vi' ? candidate.meaningVi : candidate.word;
      if (label && label !== correctLabel && !wrongLabels.includes(label)) {
        wrongLabels.push(label);
      }
      if (wrongLabels.length >= 3) break;
    }

    const options = [correctLabel, ...wrongLabels].sort(() => Math.random() - 0.5);
    const correctIndex = options.indexOf(correctLabel);
    return { item, kind, options, correctIndex };
  });
}

export const VocabDeckView: React.FC<VocabDeckViewProps> = ({
  topic,
  themeId,
  masteredWordIds,
  vocabSrs = {},
  onToggleMastered,
  onRateWord,
  onCompleteRecallQuiz,
  onBack,
  onOpenMiniGames,
  onStartVocabChallenge,
}) => {
  const [mode, setMode] = useState<DeckMode>('flashcard');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [autoAdvanceQuiz, setAutoAdvanceQuiz] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('officequest_auto_advance') === '1';
    } catch {
      return false;
    }
  });
  const [voiceName, setVoiceName] = useState<TtsVoiceName>(() => audioEngine.getPreferredVoice());
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Horizontal touch swipe ref for mobile flashcard navigation
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Quick Shadowing Mic state
  const recController = useMemo(() => createSpeechRecognition(), []);
  const [isRecording, setIsRecording] = useState(false);
  const [speechEval, setSpeechEval] = useState<SpeechEvalResult | null>(null);
  const [micNote, setMicNote] = useState<string | null>(null);

  // Active Recall Quiz state
  const [quizQuestions, setQuizQuestions] = useState<RecallQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizOutcomes, setQuizOutcomes] = useState<{ wordId: string; correct: boolean }[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);

  const masteredSet = useMemo(() => new Set(masteredWordIds), [masteredWordIds]);

  const activeDeck = useMemo(() => {
    if (!onlyUnmastered) return topic.vocab;
    return topic.vocab.filter((v) => !masteredSet.has(v.id));
  }, [onlyUnmastered, topic.vocab, masteredSet]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
    setMode('flashcard');
    setSpeechEval(null);
    setMicNote(null);
  }, [topic.id]);

  useEffect(() => {
    if (index >= activeDeck.length && activeDeck.length > 0) {
      setIndex(0);
    }
  }, [activeDeck.length, index]);

  const theme = GAME_THEMES[themeId ?? 'game_lobby'];
  const current = activeDeck[index] ?? activeDeck[0];
  const isMastered = current ? masteredSet.has(current.id) : false;
  const hasValidIpa = Boolean(
    current?.ipa && current.ipa.trim() !== '' && current.ipa.trim() !== '/.../'
  );
  const officeMeta = current?.officeCategory
    ? OFFICE_TOPIC_MAP[current.officeCategory]
    : undefined;
  const currentSrs = current ? vocabSrs[current.id] : undefined;

  const isLargeDeck = activeDeck.length > 20;
  const visibleDotWindow = useMemo(() => {
    if (!isLargeDeck) {
      return activeDeck.map((v, idx) => ({ v, idx }));
    }
    const maxDots = 11;
    const half = Math.floor(maxDots / 2);
    let start = Math.max(0, index - half);
    let end = start + maxDots;
    if (end > activeDeck.length) {
      end = activeDeck.length;
      start = Math.max(0, end - maxDots);
    }
    return activeDeck.slice(start, end).map((v, offset) => ({ v, idx: start + offset }));
  }, [isLargeDeck, activeDeck, index]);

  const handleSpeak = useCallback((text: string, rate: number = 1.0) => {
    audioEngine.speakEnglish(
      text,
      rate,
      () => setSpeaking(true),
      () => setSpeaking(false)
    );
  }, []);

  useEffect(() => {
    setSpeechEval(null);
    setMicNote(null);
    setIsRecording(false);
    recController.stop();
    if (mode === 'flashcard' && current) {
      if (autoSpeak) {
        handleSpeak(current.word, 1.0);
      } else {
        audioEngine.prefetchEnglish(current.word);
      }
      if (current.exampleEn) {
        audioEngine.prefetchEnglish(current.exampleEn);
      }
    }
  }, [index, autoSpeak, mode, current, recController, handleSpeak]);

  useEffect(() => {
    return () => {
      recController.stop();
      audioEngine.stopSpeech();
    };
  }, [recController]);

  const handleStartShadowing = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!current) return;
    if (isRecording) {
      recController.stop();
      setIsRecording(false);
      audioEngine.playMicStop();
      return;
    }
    if (!recController.supported) {
      setMicNote('Trình duyệt này chưa hỗ trợ Micro. Hãy nghe mẫu và nhẩm theo.');
      handleSpeak(current.word, 0.9);
      return;
    }
    setMicNote(null);
    setSpeechEval(null);
    audioEngine.stopSpeech();
    audioEngine.playMicStart();
    setIsRecording(true);

    recController.start(
      (transcript, isFinal) => {
        if (isFinal) {
          const res = evaluateSpokenResponse(current.word, transcript);
          setSpeechEval(res);
          setIsRecording(false);
          audioEngine.playMicStop();
          if (res.score >= 70) {
            audioEngine.playCorrect(1);
          }
        }
      },
      () => {
        setIsRecording(false);
        audioEngine.playMicStop();
        setMicNote('Không thu được giọng nói rõ ràng. Hãy thử lại gần micro hơn.');
      },
      () => {
        setIsRecording(false);
      }
    );
  };

  const handleRateCard = (rating: VocabRecallRating) => {
    if (!current || !onRateWord) return;
    if (rating === 'again') {
      audioEngine.playTap();
    } else {
      audioEngine.playCorrect(rating === 'easy' ? 2 : 1);
    }
    onRateWord(current.id, rating);
    setFlipped(false);
    if (index + 1 < activeDeck.length) {
      setIndex((i) => i + 1);
    } else {
      setIndex(0);
    }
  };

  const goPrevCard = useCallback(() => {
    if (index <= 0) return;
    audioEngine.playTap();
    setFlipped(false);
    setIndex((i) => Math.max(0, i - 1));
  }, [index]);

  const goNextCard = useCallback(() => {
    if (index >= activeDeck.length - 1) return;
    audioEngine.playTap();
    setFlipped(false);
    setIndex((i) => Math.min(activeDeck.length - 1, i + 1));
  }, [index, activeDeck.length]);

  const startRecallQuiz = () => {
    audioEngine.playTap();
    const sourcePool = activeDeck.length > 0 ? activeDeck : topic.vocab;
    const questions = buildRecallQuiz(sourcePool, vocabSrs);
    setQuizQuestions(questions);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizOutcomes([]);
    setQuizFinished(false);
    setMode('recall_quiz');
  };

  const clearQuizAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearQuizAutoAdvance, [clearQuizAutoAdvance]);

  const handleToggleAutoAdvanceQuiz = () => {
    audioEngine.playTap();
    setAutoAdvanceQuiz((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('officequest_auto_advance', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleNextQuizQuestion = useCallback(
    (overrideOutcomes?: { wordId: string; correct: boolean }[]) => {
      clearQuizAutoAdvance();
      audioEngine.playTap();
      const effectiveOutcomes = overrideOutcomes ?? quizOutcomes;
      if (quizIndex + 1 >= quizQuestions.length) {
        const correctCount = effectiveOutcomes.filter((o) => o.correct).length;
        const xpEarned = correctCount * 10 + (correctCount === quizQuestions.length ? 20 : 0);
        setQuizFinished(true);
        audioEngine.playVictory(correctCount >= Math.ceil(quizQuestions.length * 0.6));
        if (onCompleteRecallQuiz) {
          onCompleteRecallQuiz(effectiveOutcomes, xpEarned);
        }
      } else {
        setQuizIndex((i) => i + 1);
        setQuizSelected(null);
      }
    },
    [clearQuizAutoAdvance, quizOutcomes, quizIndex, quizQuestions.length, onCompleteRecallQuiz]
  );

  const handleSelectQuizOption = useCallback(
    (optIdx: number) => {
      if (quizSelected !== null) return;
      const q = quizQuestions[quizIndex];
      if (!q) return;
      setQuizSelected(optIdx);
      const correct = optIdx === q.correctIndex;
      if (correct) {
        audioEngine.playMcqCorrectSparkle(1);
      } else {
        audioEngine.playWrong();
      }
      const nextOutcomes = [...quizOutcomes, { wordId: q.item.id, correct }];
      setQuizOutcomes(nextOutcomes);
      if (correct && autoAdvanceQuiz) {
        clearQuizAutoAdvance();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          handleNextQuizQuestion(nextOutcomes);
        }, 850);
      }
    },
    [
      quizSelected,
      quizQuestions,
      quizIndex,
      quizOutcomes,
      autoAdvanceQuiz,
      clearQuizAutoAdvance,
      handleNextQuizQuestion,
    ]
  );

  useEffect(() => {
    const isTypingInField = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    if (mode === 'flashcard' && current) {
      const onKey = (e: KeyboardEvent) => {
        if (isTypingInField(e.target)) return;
        if (e.key === ' ') {
          e.preventDefault();
          handleSpeak(flipped ? current.exampleEn : current.word, 1.0);
        } else if (e.key === 'f' || e.key === 'F' || e.key === 'Enter') {
          e.preventDefault();
          audioEngine.playFlip();
          setFlipped((f) => !f);
        } else if (e.key === 'ArrowRight') {
          setFlipped(false);
          setIndex((i) => Math.min(activeDeck.length - 1, i + 1));
        } else if (e.key === 'ArrowLeft') {
          setFlipped(false);
          setIndex((i) => Math.max(0, i - 1));
        } else if (e.key === 'Escape') {
          onBack();
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }

    if (mode === 'recall_quiz' && !quizFinished && quizQuestions[quizIndex]) {
      const q = quizQuestions[quizIndex];
      const onQuizKey = (e: KeyboardEvent) => {
        if (isTypingInField(e.target)) return;
        if (e.key === ' ') {
          e.preventDefault();
          handleSpeak(q.item.word, 1.0);
          return;
        }
        if (quizSelected === null) {
          const digit = Number(e.key);
          if (digit >= 1 && digit <= q.options.length) {
            e.preventDefault();
            handleSelectQuizOption(digit - 1);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleNextQuizQuestion();
        }
      };
      window.addEventListener('keydown', onQuizKey);
      return () => window.removeEventListener('keydown', onQuizKey);
    }
  }, [
    mode,
    current,
    flipped,
    activeDeck.length,
    onBack,
    handleSpeak,
    quizFinished,
    quizQuestions,
    quizIndex,
    quizSelected,
    handleSelectQuizOption,
    handleNextQuizQuestion,
  ]);

  const showMobileDock = mode === 'flashcard' && Boolean(current);

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200`}>
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3.5`}>
        <div className="max-w-[960px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeech();
              audioEngine.playTap();
              onBack();
            }}
            aria-label="Quay lại"
            className={`h-10 w-10 rounded-full ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
          >
            <CartoonArrowIcon direction="left" className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0 flex-1">
            <div className="text-[11px] sm:text-xs font-bold leading-snug text-[#52E09A] truncate">
              {topic.levelId} · Bộ thẻ Từ vựng Minh họa
            </div>
            <div className="font-cartoon text-sm sm:text-base font-bold text-white text-cartoon-crisp leading-snug line-clamp-1 sm:line-clamp-none break-words">
              {topic.titleVi}
            </div>
          </div>

          <div className="font-mono-num text-xs sm:text-sm font-bold text-[#FFCA58] bg-[#221E43] dark:bg-[#161526] border-2 border-[#181424] dark:border-[#4E517A] rounded-xl px-2.5 py-1 shadow-[0_2px_0_#181424] whitespace-nowrap shrink-0">
            {mode === 'flashcard'
              ? activeDeck.length > 0
                ? `Thẻ ${index + 1}/${activeDeck.length}`
                : '0 thẻ'
              : `Câu ${Math.min(quizIndex + 1, quizQuestions.length)}/${quizQuestions.length}`}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 flex flex-col items-center justify-center px-3 sm:px-8 py-4 sm:py-6 ${
          showMobileDock ? 'pb-24 sm:pb-6' : 'pb-safe'
        }`}
      >
        <div className="w-full max-w-2xl space-y-4 relative">
          {/* Mode Switch & Retention Controls */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#2E2A56] dark:bg-[#191A2E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  setMode('flashcard');
                }}
                className={`flex-1 sm:flex-initial min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'flashcard'
                    ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424] shadow-sm'
                    : 'text-[#D6D0F0] hover:text-white'
                }`}
              >
                Thẻ Lật 3D
              </button>
              <button
                type="button"
                onClick={startRecallQuiz}
                className={`flex-1 sm:flex-initial min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'recall_quiz'
                    ? 'bg-[#FFCA58] text-[#181424] border border-[#181424] shadow-sm'
                    : 'text-[#D6D0F0] hover:text-white'
                }`}
              >
                <Brain className={`w-3.5 h-3.5 shrink-0 ${mode === 'recall_quiz' ? 'text-[#181424]' : 'text-[#52E09A]'}`} />
                <span>Kiểm tra Nhớ Nhanh</span>
              </button>
            </div>

            {mode === 'flashcard' && (
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setAutoSpeak((v) => !v);
                  }}
                  className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    autoSpeak
                      ? `${theme.mintBand}`
                      : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                  }`}
                >
                  {autoSpeak ? <Volume2 className="w-3.5 h-3.5 shrink-0" /> : <VolumeX className="w-3.5 h-3.5 shrink-0" />}
                  <span>Tự phát âm</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setFlipped(false);
                    setIndex(0);
                    setOnlyUnmastered((v) => !v);
                  }}
                  className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    onlyUnmastered
                      ? 'bg-[#FFCA58] text-[#181424]'
                      : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Chỉ từ chưa thuộc</span>
                </button>

                <select
                  aria-label="Chọn giọng đọc tiếng Anh"
                  value={voiceName}
                  onChange={(e) => {
                    const next = e.target.value as TtsVoiceName;
                    setVoiceName(next);
                    audioEngine.setPreferredVoice(next);
                    if (current) {
                      handleSpeak(current.word, 1.0);
                    }
                  }}
                  className="col-span-2 sm:col-span-1 min-h-[40px] sm:min-h-[36px] px-2.5 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] text-xs font-bold cursor-pointer focus:outline-none"
                >
                  {TTS_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      Giọng: {v.labelVi}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'recall_quiz' ? (
            /* ACTIVE RECALL QUIZ STAGE */
            <div
              className={`rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-5 sm:p-7 space-y-5 relative`}
            >
              <JournalCornerVines />

              {quizFinished ? (
                <div className="text-center space-y-5 py-3">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FFCA58] border-[3px] border-[#181424] shadow-[0_4px_0_#181424]">
                    <CheckCircle2 className="w-8 h-8 text-[#181424]" />
                  </div>
                  <div className="space-y-1.5">
                    <StorybookDividerTitle title="HOÀN THÀNH KIỂM TRA NHỚ NHANH" />
                    <h2 className="font-cartoon text-2xl font-bold text-white text-cartoon-outline">
                      Đúng {quizOutcomes.filter((o) => o.correct).length}/{quizQuestions.length} từ
                    </h2>
                    <p className="text-sm text-[#D6D0F0]">
                      Hệ thống SRS đã cập nhật lịch ôn tập tiếp theo dựa trên kết quả của bạn.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={startRecallQuiz}
                      className={`min-h-[44px] px-5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Kiểm tra lượt mới</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('flashcard')}
                      className={`min-h-[44px] px-5 rounded-xl font-bold text-sm cursor-pointer ${theme.btnSecondary}`}
                    >
                      Quay lại Thẻ Lật 3D
                    </button>
                  </div>
                </div>
              ) : quizQuestions[quizIndex] ? (
                (() => {
                  const q = quizQuestions[quizIndex];
                  const answered = quizSelected !== null;
                  const isRight = quizSelected === q.correctIndex;

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#EBE7F9]">
                        <span>
                          {q.kind === 'en_to_vi'
                            ? 'Chọn nghĩa tiếng Việt đúng nhất (phím 1–4)'
                            : 'Chọn từ tiếng Anh tương ứng (phím 1–4)'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleToggleAutoAdvanceQuiz}
                            title="Tự động chuyển sang câu tiếp khi trả lời đúng"
                            className={`min-h-[30px] px-2.5 rounded-lg border-2 border-[#181424] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                              autoAdvanceQuiz
                                ? 'bg-[#45D68E] text-[#112A1E]'
                                : 'bg-[#221E43] text-[#D6D0F0] hover:text-white'
                            }`}
                          >
                            <Zap className="w-3 h-3 shrink-0" />
                            <span>Qua nhanh: {autoAdvanceQuiz ? 'Bật' : 'Tắt'}</span>
                          </button>
                          <span className="font-mono-num text-[#FFCA58]">
                            {quizIndex + 1}/{quizQuestions.length}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-2xl journal-inner-card p-4 sm:p-5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className={`text-xs font-bold ${theme.accentText}`}>
                            {q.item.partOfSpeech}
                            {q.item.cefrLevel ? ` · ${q.item.cefrLevel}` : ''}
                          </div>
                          <div className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA] mt-1 break-words">
                            {q.kind === 'en_to_vi' ? q.item.word : q.item.meaningVi}
                          </div>
                        </div>

                        {q.kind === 'en_to_vi' && (
                          <button
                            type="button"
                            onClick={() => handleSpeak(q.item.word, 1.0)}
                            aria-label="Nghe phát âm"
                            className={`h-11 w-11 rounded-xl ${theme.btnPrimary} flex items-center justify-center shrink-0 cursor-pointer`}
                          >
                            <Volume2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = quizSelected === oIdx;
                          const isCorrectOpt = oIdx === q.correctIndex;
                          let cls =
                            'bg-white hover:bg-[#E3FAEE] text-[#181424] dark:bg-[#292B48] dark:hover:bg-[#323456] dark:text-[#F2EFFA]';
                          if (answered) {
                            if (isCorrectOpt) {
                              cls = `${theme.mintBand}`;
                            } else if (isSelected) {
                              cls = `${theme.pinkBand}`;
                            } else {
                              cls =
                                'bg-white/60 dark:bg-[#292B48]/60 opacity-55 text-[#554F73] dark:text-[#ACA6CF]';
                            }
                          }
                          return (
                            <button
                              key={`${opt}_${oIdx}`}
                              type="button"
                              disabled={answered}
                              onClick={() => handleSelectQuizOption(oIdx)}
                              className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] text-left text-sm font-bold flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              <span className="w-6 h-6 rounded-md bg-[#EAE5F5] dark:bg-[#191A2E] text-[#181424] dark:text-[#FFCA58] border-2 border-[#181424] font-mono-num text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="flex-1 leading-snug">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {answered && (
                        <div className="sticky bottom-3 z-20 rounded-2xl journal-soft-panel border-[2.5px] border-[#181424] shadow-[0_6px_20px_rgba(12,10,24,0.32)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div
                              className={`text-xs font-bold ${
                                isRight
                                  ? 'text-[#178A52] dark:text-[#52E09A]'
                                  : 'text-[#9E1C36] dark:text-[#FF8FA3]'
                              }`}
                            >
                              {isRight
                                ? autoAdvanceQuiz
                                  ? 'Chính xác! Đang chuyển câu...'
                                  : 'Chính xác!'
                                : `Đáp án đúng: ${q.options[q.correctIndex]}`}
                            </div>
                            <div className="text-xs text-[#181424] dark:text-[#F2EFFA] font-medium">
                              &ldquo;{q.item.exampleEn}&rdquo; — {q.item.exampleVi}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleNextQuizQuestion()}
                            className={`w-full sm:w-auto min-h-[44px] px-5 rounded-xl ${theme.btnPrimary} text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer`}
                          >
                            <span>
                              {quizIndex + 1 >= quizQuestions.length ? 'Xem tổng kết' : 'Câu tiếp'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : null}
            </div>
          ) : !current ? (
            /* ALL WORDS MASTERED EMPTY STATE */
            <div
              className={`rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-8 text-center space-y-4`}
            >
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#45D68E] border-[3px] border-[#181424] shadow-[0_4px_0_#181424]">
                <Check className="w-7 h-7 text-[#112A1E] stroke-[3]" />
              </div>
              <h2 className="font-cartoon text-2xl font-bold text-white text-cartoon-outline">
                Bạn đã thuộc toàn bộ từ trong bộ này!
              </h2>
              <p className="text-sm text-[#D6D0F0]">
                Hãy chuyển sang Kiểm tra Nhớ Nhanh hoặc tắt bộ lọc &ldquo;Chỉ từ chưa thuộc&rdquo; để ôn lại toàn bộ thẻ.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startRecallQuiz}
                  className={`min-h-[42px] px-5 rounded-xl font-bold text-sm cursor-pointer ${theme.btnPrimary}`}
                >
                  Kiểm tra Nhớ Nhanh
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyUnmastered(false)}
                  className={`min-h-[42px] px-5 rounded-xl font-bold text-sm cursor-pointer ${theme.btnSecondary}`}
                >
                  Hiện toàn bộ thẻ
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Card Progress Dots / Windowed Large-Deck Bar */}
              {isLargeDeck ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 h-3 bg-dotted-track border-[2.5px] border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${theme.progressFill} transition-all duration-150`}
                        style={{
                          width: `${Math.round(((index + 1) / Math.max(1, activeDeck.length)) * 100)}%`,
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setFlipped(false);
                        const randomIdx = Math.floor(Math.random() * activeDeck.length);
                        setIndex(randomIdx);
                      }}
                      className={`min-h-[34px] px-3 rounded-lg ${theme.btnSecondary} text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Từ ngẫu nhiên</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    {visibleDotWindow.map(({ v, idx }) => {
                      const done = masteredSet.has(v.id);
                      const active = idx === index;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          aria-label={`Chuyển đến từ ${v.word}`}
                          onClick={() => {
                            audioEngine.playTap();
                            setFlipped(false);
                            setIndex(idx);
                          }}
                          className={`h-2.5 rounded-full border-2 border-[#181424] dark:border-[#4E517A] transition-all duration-150 cursor-pointer ${
                            active
                              ? 'w-8 bg-[#FFCA58]'
                              : done
                              ? 'w-2.5 bg-[#45D68E]'
                              : 'w-2.5 bg-white dark:bg-[#292B48] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  {activeDeck.map((v, idx) => {
                    const done = masteredSet.has(v.id);
                    const active = idx === index;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-label={`Chuyển đến từ ${v.word}`}
                        onClick={() => {
                          audioEngine.playTap();
                          setFlipped(false);
                          setIndex(idx);
                        }}
                        className={`h-3 rounded-full border-2 border-[#181424] dark:border-[#4E517A] transition-all duration-150 cursor-pointer ${
                          active
                            ? 'w-9 bg-[#FFCA58]'
                            : done
                            ? 'w-3 bg-[#45D68E]'
                            : 'w-3 bg-white dark:bg-[#292B48] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              {/* 3D Flip Journal Card with Touch Swipe Left/Right */}
              <div className="relative">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  className="relative"
                >
                  <div
                    className={`relative rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 text-white`}
                  >
                    <JournalCornerVines />

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 sm:pb-4 border-b-2 border-white/15">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#EBE7F9] font-bold min-w-0">
                        {current.cefrLevel && (
                          <>
                            <span className="font-mono-num text-white">
                              {current.cefrLevel}
                            </span>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                          </>
                        )}
                        <span>{current.partOfSpeech}</span>
                        {hasValidIpa && (
                          <>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span className="font-mono-num text-[#EBE7F9] break-all">
                              {current.ipa}
                            </span>
                          </>
                        )}
                        {officeMeta && (
                          <>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span className="text-[#52E09A]">{officeMeta.titleVi}</span>
                          </>
                        )}
                        {currentSrs && (
                          <>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span className="font-mono-num text-[#FFCA58]">
                              SRS Box {currentSrs.box}/4
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isMastered) {
                            audioEngine.playCorrect(2);
                          } else {
                            audioEngine.playTap();
                          }
                          onToggleMastered(current.id);
                        }}
                        className={`btn-game-3d min-h-[38px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isMastered
                            ? `${theme.mintBand}`
                            : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}</span>
                      </button>
                    </div>

                    {/* Animated 3D Flip Stage (perspective directly on parent prevents 3D flattening) */}
                    <div className="perspective-1400 my-4 sm:my-5">
                      <motion.div
                        onClick={() => {
                          audioEngine.playFlip();
                          setFlipped((f) => !f);
                        }}
                        onTouchStart={(e) => {
                          const t = e.changedTouches[0];
                          touchStartRef.current = { x: t.clientX, y: t.clientY };
                        }}
                        onTouchEnd={(e) => {
                          const start = touchStartRef.current;
                          touchStartRef.current = null;
                          if (!start) return;
                          const t = e.changedTouches[0];
                          const dx = t.clientX - start.x;
                          const dy = t.clientY - start.y;
                          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                            if (dx < 0) {
                              goNextCard();
                            } else {
                              goPrevCard();
                            }
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-pressed={flipped}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            audioEngine.playFlip();
                            setFlipped((f) => !f);
                          }
                        }}
                        initial={false}
                        animate={{
                          rotateY: flipped ? 180 : 0,
                          y: flipped ? -2 : 0,
                        }}
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.988 }}
                        transition={{
                          rotateY: {
                            type: 'spring',
                            stiffness: 195,
                            damping: 22,
                            mass: 0.9,
                          },
                          y: { duration: 0.2 },
                          scale: { duration: 0.12 },
                        }}
                        className="relative grid min-h-[290px] sm:min-h-[330px] cursor-pointer select-none flip-card-3d touch-pan-y"
                      >
                        {/* FRONT FACE */}
                        <div
                          className={`flip-face-front col-start-1 row-start-1 relative overflow-hidden w-full journal-inner-card rounded-2xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 items-center ${
                            flipped ? 'pointer-events-none' : ''
                          }`}
                        >
                          {!flipped && (
                            <span
                              key={`sheen-front-${current.id}-${flipped ? '1' : '0'}`}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent animate-flip-sheen"
                            />
                          )}
                        <span
                          aria-hidden="true"
                          className="hidden sm:inline-flex items-center gap-1 absolute top-3 right-3 text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] px-2 py-0.5 rounded-lg journal-soft-panel"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Lật</span>
                        </span>

                        <VocabSceneIllustration
                          imageUrl={current.imageUrl}
                          visualKey={current.visualKey}
                          word={current.word}
                          className="w-full max-w-[200px] mx-auto sm:max-w-none"
                        />

                        <div className="space-y-3 sm:space-y-4">
                          <div>
                            <div
                              className={`text-[11px] sm:text-xs ${theme.accentText} font-bold uppercase tracking-wider`}
                            >
                              {officeMeta ? officeMeta.titleVi : 'Từ vựng công sở'}
                            </div>
                            <h2 className="font-cartoon text-2xl sm:text-4xl font-bold text-[#181424] dark:text-[#F2EFFA] mt-1 break-words">
                              {current.word}
                            </h2>
                            {hasValidIpa && (
                              <div className="font-mono-num text-xs sm:text-sm text-[#554F73] dark:text-[#ACA6CF] mt-1">
                                {current.ipa}
                              </div>
                            )}
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-2 sm:gap-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleSpeak(current.word, 1.0)}
                              className={`min-h-[44px] px-4 rounded-xl ${theme.btnPrimary} text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer`}
                            >
                              <Volume2 className="w-4 h-4" />
                              <span>Nghe chuẩn</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSpeak(current.word, 0.7)}
                              className={`min-h-[44px] px-3 rounded-xl ${theme.btnDashed} text-sm font-bold whitespace-nowrap cursor-pointer`}
                            >
                              0.7x
                            </button>
                            <button
                              type="button"
                              onClick={handleStartShadowing}
                              className={`min-h-[44px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                isRecording
                                  ? 'bg-[#FF6B7D] text-white'
                                  : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
                              }`}
                            >
                              {isRecording ? (
                                <MicOff className="w-4 h-4" />
                              ) : (
                                <Mic className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
                              )}
                              <span>{isRecording ? 'Dừng' : 'Nói thử'}</span>
                            </button>
                          </div>

                          {speechEval && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`rounded-xl border-2 border-[#181424] dark:border-[#4E517A] px-3 py-2 text-xs font-bold ${
                                speechEval.score >= 70
                                  ? 'bg-[#45D68E] text-[#112A1E]'
                                  : 'bg-[#FFE380] text-[#181424]'
                              }`}
                            >
                              Phát âm {speechEval.score}% ·{' '}
                              {speechEval.score >= 80
                                ? 'Rất chuẩn!'
                                : speechEval.score >= 50
                                ? 'Khá tốt, thử lại để tròn âm hơn'
                                : `Bạn vừa đọc: "${speechEval.transcript}"`}
                            </div>
                          )}

                          {micNote && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs font-medium text-[#554F73] dark:text-[#ACA6CF]"
                            >
                              {micNote}
                            </div>
                          )}

                          {speaking && (
                            <div className="flex items-center gap-1.5 h-5" aria-hidden="true">
                              {[0, 1, 2, 3, 4, 5].map((b) => (
                                <span
                                  key={b}
                                  className="w-1.5 h-4 rounded-full bg-[#45D68E] animate-wave"
                                  style={{ animationDelay: `${b * 80}ms` }}
                                />
                              ))}
                              <span className={`text-xs ${theme.accentText} font-bold ml-1`}>
                                Đang phát âm...
                              </span>
                            </div>
                          )}

                          <div className="pt-1 sm:pt-2 flex items-center gap-2 text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                            <RotateCw className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                            <span>Chạm thẻ để lật · Vuốt ngang để đổi thẻ</span>
                          </div>
                        </div>
                      </div>

                        {/* BACK FACE */}
                        <div
                          className={`flip-face-back col-start-1 row-start-1 relative overflow-hidden w-full h-full flex flex-col justify-between gap-4 journal-inner-card rounded-2xl p-4 sm:p-6 ${
                            !flipped ? 'pointer-events-none' : ''
                          }`}
                        >
                          {flipped && (
                            <span
                              key={`sheen-back-${current.id}-${flipped ? '1' : '0'}`}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 dark:via-white/12 to-transparent animate-flip-sheen"
                            />
                          )}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <StorybookDividerTitle title={current.word} variant="card" />
                              </div>
                              <span
                                aria-hidden="true"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] px-2 py-0.5 rounded-lg journal-soft-panel shrink-0"
                              >
                                <RotateCw className="w-3 h-3" />
                                <span>Mặt trước</span>
                              </span>
                            </div>

                            <div className="text-center">
                              {hasValidIpa && (
                                <span className="font-mono-num text-xs text-[#554F73] dark:text-[#ACA6CF] font-semibold">
                                  {current.ipa}
                                </span>
                              )}
                              <h3 className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5">
                                {current.meaningVi}
                              </h3>
                            </div>

                            <div
                              className="rounded-xl journal-soft-panel p-4 space-y-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                                  &ldquo;{current.exampleEn}&rdquo;
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleSpeak(current.exampleEn, 0.95)}
                                  aria-label="Nghe câu ví dụ"
                                  className={`h-9 w-9 rounded-xl ${theme.btnPrimary} flex items-center justify-center shrink-0 cursor-pointer`}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>
                              <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                                {current.exampleVi}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm text-[#181424] dark:text-[#F2EFFA] pt-3 border-t-2 border-[#181424]/15 dark:border-[#4E517A]">
                            <strong className={theme.accentText}>Mẹo sử dụng:</strong> {current.tipVi}
                          </p>
                        </div>
                      </motion.div>
                    </div>

                    {/* Self-Assessment SRS Recall Rating Bar */}
                    {onRateWord && (
                      <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t-2 border-white/15 pt-3.5">
                        <span className="text-xs font-bold text-[#EBE7F9]">
                          Đánh giá mức nhớ (Lịch SRS):
                        </span>
                        <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => handleRateCard('again')}
                            className={`min-h-[38px] px-3 rounded-xl ${theme.pinkBand} hover:brightness-95 border-2 border-[#181424] shadow-[0_2px_0_#181424] text-xs font-bold cursor-pointer whitespace-nowrap`}
                          >
                            Quên rồi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRateCard('hard')}
                            className="min-h-[38px] px-3 rounded-xl bg-[#FFE380] hover:brightness-95 border-2 border-[#181424] shadow-[0_2px_0_#181424] text-xs font-bold text-[#181424] cursor-pointer whitespace-nowrap"
                          >
                            Cần ôn (+1đ)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRateCard('good')}
                            className={`min-h-[38px] px-3 rounded-xl ${theme.mintBand} hover:brightness-95 border-2 border-[#181424] shadow-[0_2px_0_#181424] text-xs font-bold cursor-pointer whitespace-nowrap`}
                          >
                            Nhớ vững
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Bottom Card Controls (desktop + mobile secondary actions) */}
                    <div className="pt-4 border-t-2 border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="hidden sm:flex items-center gap-2 w-full md:w-auto">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={goPrevCard}
                          className={`flex-1 md:flex-none min-h-[44px] px-4 rounded-xl ${theme.btnSecondary} disabled:opacity-40 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed`}
                        >
                          <ArrowLeft className="w-4 h-4 shrink-0" />
                          <span>Trước</span>
                        </button>
                        <button
                          type="button"
                          disabled={index === activeDeck.length - 1}
                          onClick={goNextCard}
                          className={`flex-1 md:flex-none min-h-[44px] px-4 rounded-xl ${theme.btnSecondary} disabled:opacity-40 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed`}
                        >
                          <span>Tiếp</span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.stopSpeech();
                            audioEngine.playTap();
                            onOpenMiniGames();
                          }}
                          className={`w-full sm:flex-1 md:flex-none md:w-auto min-h-[46px] px-4 rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] font-bold text-sm flex items-center justify-center gap-2 text-center cursor-pointer hover:brightness-95`}
                        >
                          <span>Chơi 5 Mini-Game</span>
                        </button>

                        {topic.exercises.vocabulary.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.stopSpeech();
                              audioEngine.playCorrect(1);
                              onStartVocabChallenge();
                            }}
                            className={`w-full sm:flex-1 md:flex-none md:w-auto min-h-[46px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 text-center cursor-pointer ${theme.btnPrimary}`}
                          >
                            <Play className="w-4 h-4 shrink-0" />
                            <span>Vào Thử thách Từ vựng</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              <p className="hidden sm:block text-center text-xs text-[#322C4A] dark:text-[#ACA6CF] font-mono-num">
                F / Enter Lật thẻ 3D · Space Nghe phát âm · Mũi tên Trái/Phải chuyển từ
              </p>
              <p className="sm:hidden text-center text-xs text-[#322C4A] dark:text-[#ACA6CF] font-medium">
                Chạm thẻ để lật · Vuốt trái/phải hoặc dùng thanh bên dưới
              </p>
            </>
          )}
        </div>
      </main>

      {/* Thumb-friendly Fixed Mobile Bottom Action Bar */}
      {showMobileDock && current && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#2E2A56]/95 dark:bg-[#191A2E]/95 backdrop-blur-sm border-t-[3px] border-[#181424] dark:border-[#4E517A] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
            <button
              type="button"
              disabled={index === 0}
              onClick={goPrevCard}
              className={`min-h-[44px] rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => handleSpeak(flipped ? current.exampleEn : current.word, 1.0)}
              className={`min-h-[44px] rounded-xl ${theme.btnPrimary} text-xs font-bold flex items-center justify-center gap-1 cursor-pointer`}
            >
              <Volume2 className="w-4 h-4" />
              <span>Nghe</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playFlip();
                setFlipped((f) => !f);
              }}
              className={`min-h-[44px] rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] dark:shadow-[0_2px_0_#0D0C18] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer`}
            >
              <RotateCw className="w-4 h-4" />
              <span>Lật</span>
            </button>
            <button
              type="button"
              disabled={index === activeDeck.length - 1}
              onClick={goNextCard}
              className={`min-h-[44px] rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed`}
            >
              <span>Tiếp</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
