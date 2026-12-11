import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Heart,
  HelpCircle,
  Info,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActiveSessionConfig,
  GameThemeId,
  GlossaryTerm,
  QuestionItem,
  SessionResult,
  SkillType,
} from '../types/game';
import { SKILL_META } from '../data/curriculum';
import {
  audioEngine,
  createSpeechRecognition,
  createVoiceRecorder,
  evaluateSpokenResponse,
  pickVoiceForSpeaker,
  SpeechEvalResult,
} from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import {
  EXAM_FOUR_SKILLS,
  EXAM_MIN_SKILL_PERCENT,
  SKILL_PASS_PERCENT,
} from '../utils/progression';
import { CartoonArrowIcon } from './LobbyMascots';
import {
  JournalCornerVines,
  SparkleStarIcon,
  StorybookDividerTitle,
} from './StorybookOrnaments';
import { VocabSceneIllustration } from './VocabSceneIllustration';

interface ActiveGameStageProps {
  config: ActiveSessionConfig;
  themeId: GameThemeId;
  soundMuted: boolean;
  isPaused: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onComplete: (result: SessionResult) => void;
}

interface FloatingPopup {
  id: number;
  text: string;
}

interface ConfettiPiece {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  leftPct: number;
}

const CONFETTI_COLORS = ['#FFCA58', '#52E09A', '#CFC8F3', '#FF758F', '#FFFFFF'];
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function shuffleWords(words: string[], seedStr: string): string[] {
  const arr = [...words];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 9973;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 73 + 19) % 9973;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length >= 3 && arr.join(' ') === words.join(' ')) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

function renderQuestionPromptWithGoldBlank(text: string) {
  const blankRegex = /(_{3,}|\.{4,})/g;
  const parts = text.split(blankRegex);
  if (parts.length === 1) {
    return <span>{text}</span>;
  }

  return (
    <span>
      {parts.map((part, idx) => {
        if (blankRegex.test(part)) {
          blankRegex.lastIndex = 0;
          return (
            <span
              key={idx}
              className="inline-flex items-center justify-center min-w-[78px] px-3.5 py-0.5 mx-1.5 rounded-full bg-[#FFCA58] border-2 border-[#181424] text-[#181424] font-mono-num font-bold text-sm sm:text-base shadow-[0_2px_0_#181424] align-baseline"
            >
              ......
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

export const ActiveGameStage: React.FC<ActiveGameStageProps> = ({
  config,
  themeId,
  soundMuted,
  isPaused,
  onToggleMute,
  onPause,
  onComplete,
}) => {
  const theme = GAME_THEMES[themeId ?? 'game_lobby'];

  const maxHearts = config.startingHearts ?? 3;
  const [qIndex, setQIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hearts, setHearts] = useState(maxHearts);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(config.timeLimitSec ?? 0);
  const [showInfoTip, setShowInfoTip] = useState(false);
  const [sceneImgError, setSceneImgError] = useState(false);

  useEffect(() => {
    setSceneImgError(false);
  }, [config.imageUrl]);

  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shakeTrigger, setShakeTrigger] = useState(false);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [dictationFilled, setDictationFilled] = useState<(string | null)[]>([]);
  const [availableTiles, setAvailableTiles] = useState<{ id: number; text: string }[]>([]);
  const [placedTiles, setPlacedTiles] = useState<{ id: number; text: string }[]>([]);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<GlossaryTerm | null>(null);

  const recController = useMemo(() => createSpeechRecognition(), []);
  const voiceRecorder = useMemo(() => createVoiceRecorder(), []);
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [speechResult, setSpeechResult] = useState<SpeechEvalResult | null>(null);
  const [recordedSpeechUrl, setRecordedSpeechUrl] = useState<string | null>(null);
  const [isPlayingSelfSpeech, setIsPlayingSelfSpeech] = useState(false);
  const [speechProgressRatio, setSpeechProgressRatio] = useState(0);
  const [micErrorMsg, setMicErrorMsg] = useState<string | null>(null);
  const [guidedSpeakingMode, setGuidedSpeakingMode] = useState(!recController.supported);
  const selfAudioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const scoredQuestionsRef = useRef<Set<number>>(new Set());
  const missedQuestionsRef = useRef<QuestionItem[]>([]);
  const breakdownRef = useRef<Record<SkillType, { correct: number; total: number }>>({
    vocabulary: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    speaking: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    writing: { correct: 0, total: 0 },
  });

  const currentQuestion: QuestionItem = config.questions[qIndex];

  const resetCurrentQuestionInputs = useCallback(
    (q: QuestionItem) => {
      setSubmitted(false);
      setIsCorrect(false);
      setShakeTrigger(false);
      setSelectedOption(null);
      setActiveGlossary(null);
      setLiveTranscript('');
      setSpeechResult(null);
      setSpeechProgressRatio(0);
      setIsPlayingSelfSpeech(false);
      if (selfAudioPlayerRef.current) {
        selfAudioPlayerRef.current.pause();
        selfAudioPlayerRef.current = null;
      }
      setRecordedSpeechUrl((prevUrl) => {
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        return null;
      });
      voiceRecorder.cancel();
      setMicErrorMsg(null);
      setIsRecording(false);
      setGuidedSpeakingMode(!recController.supported);
      audioEngine.stopSpeech();

      if (q.kind === 'listening_dictation' && q.dictationBlanks) {
        setDictationFilled(q.dictationBlanks.map(() => null));
      } else {
        setDictationFilled([]);
      }

      if (q.kind === 'writing_forge' && q.wordTiles) {
        const shuffled = shuffleWords(q.wordTiles, q.id);
        setAvailableTiles(shuffled.map((text, idx) => ({ id: idx, text })));
        setPlacedTiles([]);
      } else {
        setAvailableTiles([]);
        setPlacedTiles([]);
      }
    },
    [recController.supported, voiceRecorder]
  );

  useEffect(() => {
    setShowInfoTip(false);
    resetCurrentQuestionInputs(config.questions[qIndex]);

    const q = config.questions[qIndex];
    const roleVoice = pickVoiceForSpeaker(q.speakerRole);
    if (q.audioScript) audioEngine.prefetchEnglish(q.audioScript, roleVoice);
    if (q.targetPhrase) audioEngine.prefetchEnglish(q.targetPhrase, roleVoice);

    return () => {
      recController.stop();
      voiceRecorder.cancel();
      if (selfAudioPlayerRef.current) {
        selfAudioPlayerRef.current.pause();
        selfAudioPlayerRef.current = null;
      }
      audioEngine.stopSpeech();
    };
  }, [qIndex, config.questions, recController, resetCurrentQuestionInputs, voiceRecorder]);

  const spawnCelebration = useCallback((xpGained: number, nextCombo: number) => {
    const popId = Date.now() + Math.random();
    const label = nextCombo >= 2 ? `+${xpGained} XP · COMBO x${nextCombo}!` : `+${xpGained} XP!`;
    setPopups((prev) => [...prev, { id: popId, text: label }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== popId));
    }, 950);

    const pieces: ConfettiPiece[] = Array.from({ length: 14 }).map((_, i) => ({
      id: popId + i,
      tx: `${(i - 7) * 18 + ((i % 3) - 1) * 12}px`,
      ty: `${70 + (i % 4) * 22}px`,
      rot: `${(i % 2 === 0 ? 1 : -1) * (140 + i * 25)}deg`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      leftPct: 30 + ((i * 7) % 42),
    }));
    setConfetti(pieces);
    window.setTimeout(() => {
      setConfetti([]);
    }, 880);
  }, []);

  const finishSession = useCallback(
    (finalCorrect: number, finalXp: number, finalMaxCombo: number) => {
      recController.stop();
      audioEngine.stopSpeech();
      const totalCount = config.questions.length;
      const scorePercent =
        totalCount > 0 ? Math.round((finalCorrect / totalCount) * 100) : 0;
      const passingScore = config.passingScore ?? SKILL_PASS_PERCENT;

      const weakExamSkills =
        config.mode === 'periodic_test'
          ? EXAM_FOUR_SKILLS.filter((sk) => {
              const stat = breakdownRef.current[sk];
              return (
                stat &&
                stat.total > 0 &&
                Math.round((stat.correct / stat.total) * 100) < EXAM_MIN_SKILL_PERCENT
              );
            })
          : [];
      const failedSkillFloor =
        config.mode === 'periodic_test' &&
        scorePercent >= passingScore &&
        weakExamSkills.length > 0;
      const passed = scorePercent >= passingScore && weakExamSkills.length === 0;

      audioEngine.playVictory(passed);

      onComplete({
        config,
        correctCount: finalCorrect,
        totalCount,
        scorePercent,
        xpEarned: finalXp,
        maxCombo: finalMaxCombo,
        durationSec: elapsedSec,
        passed,
        failedSkillFloor,
        weakExamSkills,
        skillBreakdown: breakdownRef.current,
        missedQuestions: [...missedQuestionsRef.current],
      });
    },
    [config, elapsedSec, onComplete, recController]
  );

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (config.mode === 'periodic_test' && config.timeLimitSec) {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            window.clearInterval(timer);
            finishSession(correctCount, sessionXp, maxCombo);
            return 0;
          }
          if (prev <= 11) {
            audioEngine.playTick();
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, config.mode, config.timeLimitSec, correctCount, sessionXp, maxCombo, finishSession]);

  const recordOutcome = useCallback(
    (correct: boolean) => {
      setSubmitted(true);
      setIsCorrect(correct);

      const alreadyScored = scoredQuestionsRef.current.has(qIndex);
      if (!alreadyScored) {
        scoredQuestionsRef.current.add(qIndex);
        const skill = currentQuestion.skill;
        breakdownRef.current[skill].total += 1;

        if (correct) {
          breakdownRef.current[skill].correct += 1;
          const nextCombo = combo + 1;
          const nextMax = Math.max(maxCombo, nextCombo);
          const gained = 20 + Math.min(20, (nextCombo - 1) * 5);
          setCombo(nextCombo);
          setMaxCombo(nextMax);
          setCorrectCount((c) => c + 1);
          setSessionXp((x) => x + gained);
          audioEngine.playCorrect(nextCombo);
          spawnCelebration(gained, nextCombo);
        } else {
          if (!missedQuestionsRef.current.some((q) => q.id === currentQuestion.id)) {
            missedQuestionsRef.current.push(currentQuestion);
          }
          setCombo(0);
          setHearts((h) => Math.max(0, h - 1));
          setSessionXp((x) => x + 5);
          setShakeTrigger(true);
          audioEngine.playWrong();
        }
      } else {
        if (correct) {
          audioEngine.playCorrect(1);
        } else {
          setShakeTrigger(true);
          audioEngine.playWrong();
        }
      }
    },
    [qIndex, combo, currentQuestion, maxCombo, spawnCelebration]
  );

  const handleRetryQuestion = () => {
    audioEngine.playTap();
    resetCurrentQuestionInputs(currentQuestion);
  };

  const handleNext = useCallback(() => {
    audioEngine.playTap();
    if (qIndex + 1 >= config.questions.length) {
      const heartBonus = config.mode === 'skill_practice' ? hearts * 5 : 0;
      finishSession(correctCount, sessionXp + heartBonus, maxCombo);
    } else {
      setQIndex((i) => i + 1);
    }
  }, [
    qIndex,
    config.questions.length,
    config.mode,
    hearts,
    finishSession,
    correctCount,
    sessionXp,
    maxCombo,
  ]);

  const handleSkipQuestion = useCallback(() => {
    audioEngine.playTap();
    if (!scoredQuestionsRef.current.has(qIndex)) {
      scoredQuestionsRef.current.add(qIndex);
      breakdownRef.current[currentQuestion.skill].total += 1;
      if (!missedQuestionsRef.current.some((q) => q.id === currentQuestion.id)) {
        missedQuestionsRef.current.push(currentQuestion);
      }
      setCombo(0);
    }
    handleNext();
  }, [qIndex, currentQuestion, handleNext]);

  const playQuestionAudio = useCallback(
    (text: string, rate: number = 1.0) => {
      const voice = pickVoiceForSpeaker(currentQuestion.speakerRole);
      setSpeechProgressRatio(0);
      audioEngine.speakEnglish(
        text,
        rate,
        () => setIsSpeakingAudio(true),
        () => {
          setIsSpeakingAudio(false);
          setSpeechProgressRatio(0);
        },
        voice,
        (ratio) => setSpeechProgressRatio(ratio)
      );
    },
    [currentQuestion.speakerRole]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onPause();
        return;
      }

      if (submitted && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
        return;
      }

      if (
        !submitted &&
        (currentQuestion.kind === 'mcq' ||
          currentQuestion.kind === 'listening_mcq' ||
          currentQuestion.kind === 'reading_memo') &&
        currentQuestion.options
      ) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= currentQuestion.options.length) {
          e.preventDefault();
          const chosen = num - 1;
          setSelectedOption(chosen);
          recordOutcome(chosen === currentQuestion.correctIndex);
          return;
        }
      }

      if (e.key === ' ' && !isRecording) {
        const textToSpeak = currentQuestion.audioScript || currentQuestion.targetPhrase;
        if (textToSpeak) {
          e.preventDefault();
          playQuestionAudio(textToSpeak, 1.0);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isPaused,
    submitted,
    currentQuestion,
    isRecording,
    onPause,
    handleNext,
    recordOutcome,
    playQuestionAudio,
  ]);

  const handleSelectOption = (idx: number) => {
    if (submitted) return;
    setSelectedOption(idx);
    recordOutcome(idx === currentQuestion.correctIndex);
  };

  const handleDictationWordClick = (word: string) => {
    if (submitted) return;
    const emptyIdx = dictationFilled.findIndex((val) => val === null);
    if (emptyIdx === -1) return;
    audioEngine.playTap();
    setDictationFilled((prev) => {
      const next = [...prev];
      next[emptyIdx] = word;
      return next;
    });
  };

  const handleClearDictationSlot = (slotIdx: number) => {
    if (submitted) return;
    if (dictationFilled[slotIdx] === null) return;
    audioEngine.playTap();
    setDictationFilled((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  };

  const handleCheckDictation = () => {
    if (!currentQuestion.dictationBlanks) return;
    const allMatch = currentQuestion.dictationBlanks.every(
      (expected, idx) =>
        (dictationFilled[idx] ?? '').toLowerCase() === expected.toLowerCase()
    );
    recordOutcome(allMatch);
  };

  const handlePlaceTile = (tile: { id: number; text: string }) => {
    if (submitted) return;
    audioEngine.playTap();
    setAvailableTiles((prev) => prev.filter((t) => t.id !== tile.id));
    setPlacedTiles((prev) => [...prev, tile]);
  };

  const handleRemovePlacedTile = (tile: { id: number; text: string }) => {
    if (submitted) return;
    audioEngine.playTap();
    setPlacedTiles((prev) => prev.filter((t) => t.id !== tile.id));
    setAvailableTiles((prev) => [...prev, tile]);
  };

  const handleCheckWriting = () => {
    const built = placedTiles
      .map((t) => t.text)
      .join(' ')
      .replace(/\s+([,.?!])/g, '$1')
      .trim()
      .toLowerCase();
    const target = (currentQuestion.targetSentence ?? '')
      .replace(/\s+([,.?!])/g, '$1')
      .trim()
      .toLowerCase();
    recordOutcome(built === target);
  };

  const handleStartMic = async () => {
    if (submitted || isRecording) return;
    setMicErrorMsg(null);
    setLiveTranscript('');
    setSpeechResult(null);
    setRecordedSpeechUrl((prevUrl) => {
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      return null;
    });
    audioEngine.stopSpeech();
    if (voiceRecorder.supported) {
      await voiceRecorder.start();
    }
    audioEngine.playMicStart();
    setIsRecording(true);

    recController.start(
      async (transcript, isFinal) => {
        setLiveTranscript(transcript);
        if (isFinal && currentQuestion.targetPhrase) {
          const evalRes = evaluateSpokenResponse(currentQuestion.targetPhrase, transcript);
          setSpeechResult(evalRes);
          setIsRecording(false);
          audioEngine.playMicStop();
          const url = await voiceRecorder.stop();
          if (url) setRecordedSpeechUrl(url);
          recordOutcome(evalRes.score >= 60);
        }
      },
      (errReason) => {
        setIsRecording(false);
        voiceRecorder.cancel();
        audioEngine.playMicStop();
        if (errReason === 'not-allowed' || errReason === 'service-not-allowed') {
          setMicErrorMsg(
            'Trình duyệt chưa cấp quyền Micro. Bạn có thể chuyển sang chế độ Luyện nói hướng dẫn bên dưới.'
          );
        } else {
          setMicErrorMsg(
            'Không nhận được giọng nói rõ ràng. Hãy thử lại hoặc dùng chế độ Luyện nói hướng dẫn.'
          );
        }
        setGuidedSpeakingMode(true);
      },
      () => {
        setIsRecording(false);
      }
    );
  };

  const handleStopMicAndEval = async () => {
    recController.stop();
    setIsRecording(false);
    audioEngine.playMicStop();
    const url = await voiceRecorder.stop();
    if (url) setRecordedSpeechUrl(url);
    if (liveTranscript.trim() && currentQuestion.targetPhrase) {
      const evalRes = evaluateSpokenResponse(currentQuestion.targetPhrase, liveTranscript);
      setSpeechResult(evalRes);
      recordOutcome(evalRes.score >= 60);
    }
  };

  const handlePlaySelfRecording = () => {
    if (!recordedSpeechUrl) return;
    audioEngine.stopSpeech();
    if (selfAudioPlayerRef.current) {
      selfAudioPlayerRef.current.pause();
    }
    const audio = new Audio(recordedSpeechUrl);
    selfAudioPlayerRef.current = audio;
    setIsPlayingSelfSpeech(true);
    audio.onended = () => {
      setIsPlayingSelfSpeech(false);
      selfAudioPlayerRef.current = null;
    };
    audio.onerror = () => {
      setIsPlayingSelfSpeech(false);
      selfAudioPlayerRef.current = null;
    };
    audio.play().catch(() => setIsPlayingSelfSpeech(false));
  };

  const renderAnnotatedDocument = (body: string, glossary: GlossaryTerm[] = []) => {
    if (!glossary.length) {
      return <p className="text-[#181424] dark:text-[#F2EFFA] leading-relaxed">{body}</p>;
    }

    const pattern = new RegExp(
      `(${glossary.map((g) => g.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
      'gi'
    );
    const parts = body.split(pattern);

    return (
      <p className="text-[#181424] dark:text-[#F2EFFA] text-base sm:text-[17px] leading-relaxed">
        {parts.map((part, idx) => {
          const matched = glossary.find((g) => g.term.toLowerCase() === part.toLowerCase());
          if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                audioEngine.playTap();
                setActiveGlossary(matched);
                playQuestionAudio(matched.term, 0.95);
              }}
              className="inline border-b-2 border-[#181424] dark:border-[#FFCA58] bg-[#FFE380] dark:bg-[#FFCA58]/30 hover:bg-[#FFCA58] dark:hover:bg-[#FFCA58]/50 px-1 rounded text-[#181424] dark:text-white font-bold transition-colors cursor-pointer"
            >
              {part}
            </button>
          );
        })}
      </p>
    );
  };

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const hasVisualClue =
    Boolean(currentQuestion.imageUrl) || Boolean(currentQuestion.visualKey);

  const progressPct = Math.round(
    ((qIndex + (submitted ? 1 : 0)) / config.questions.length) * 100
  );

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-safe`}>
      {/* Cartoon Lobby HUD Header */}
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3.5 sticky top-0 z-20`}>
        <div className="max-w-[980px] mx-auto flex items-center justify-between gap-1.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onPause();
              }}
              aria-label="Tạm dừng"
              className={`h-10 w-10 rounded-xl ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>

            <div className="min-w-0 hidden md:block">
              <div className="text-xs font-bold truncate text-[#52E09A]">
                {config.levelId} ·{' '}
                {config.mode === 'periodic_test'
                  ? 'Thử thách Thăng cấp'
                  : config.skill
                  ? SKILL_META[config.skill].labelVi
                  : 'Luyện tập'}
              </div>
              <div className="font-cartoon text-sm font-bold text-white text-cartoon-crisp truncate max-w-[200px]">
                {config.titleVi}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-[56px] max-w-xs sm:max-w-sm">
            <div className="flex-1 h-3.5 sm:h-4 bg-dotted-track border-[2.5px] border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#45D68E] border-r-2 border-[#181424] dark:border-[#4E517A] transition-all duration-200"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
            <span className="font-mono-num text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">
              {qIndex + 1}/{config.questions.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {config.mode === 'skill_practice' && (
              <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Còn ${hearts} tim tập trung`}>
                {Array.from({ length: maxHearts }, (_, i) => i).map((i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-150 ${
                      i < hearts
                        ? 'text-[#FF6B7D] fill-[#FF6B7D] scale-100'
                        : 'text-white/25 scale-90'
                    }`}
                  />
                ))}
              </div>
            )}

            {combo > 1 && (
              <motion.div
                key={combo}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-0.5 sm:gap-1 text-[#FFCA58] font-mono-num text-xs sm:text-sm font-bold"
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFCA58] fill-[#FFCA58]" />
                <span>x{combo}</span>
              </motion.div>
            )}

            {config.mode === 'periodic_test' && config.timeLimitSec && (
              <div
                className={`flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold ${
                  remainingSec <= 30 ? 'text-[#FF6B7D]' : 'text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{formatSec(remainingSec)}</span>
              </div>
            )}

            <div className="font-mono-num text-xs sm:text-sm font-bold text-[#52E09A] whitespace-nowrap hidden sm:block">
              +{sessionXp} XP
            </div>

            {!submitted && (
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="min-h-[40px] text-xs sm:text-sm font-bold text-[#D6D0F0] hover:text-white hover:underline px-1.5 whitespace-nowrap cursor-pointer"
              >
                Bỏ qua
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`h-10 w-10 rounded-xl ${theme.btnSecondary} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Active Encounter Stage */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-3 sm:px-8 py-4 sm:py-6">
        {/* Floating XP & Confetti */}
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden">
          {popups.map((p) => (
            <div
              key={p.id}
              className="animate-xp-burst font-mono-num text-xl sm:text-2xl font-bold text-[#181424] bg-[#FFCA58] border-[3px] border-[#181424] px-4 py-1.5 rounded-full shadow-[0_4px_0_#181424]"
            >
              {p.text}
            </div>
          ))}
          {confetti.map((c) => (
            <span
              key={c.id}
              className="absolute top-1/3 w-2.5 h-2.5 rounded-sm animate-confetti border border-[#181424]/40"
              style={
                {
                  left: `${c.leftPct}%`,
                  backgroundColor: c.color,
                  '--tx': c.tx,
                  '--ty': c.ty,
                  '--rot': c.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-2xl"
          >
            <div
              className={`relative rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-4 sm:space-y-5 text-white ${
                shakeTrigger ? 'animate-shake' : ''
              }`}
            >
              <JournalCornerVines />

              {/* Centered Header + Info Toggle */}
              <div className="flex items-start justify-between gap-2 pb-1">
                <div className="w-8 shrink-0" aria-hidden="true" />
                <div className="flex-1 min-w-0 space-y-1 text-center">
                  <StorybookDividerTitle title={SKILL_META[currentQuestion.skill].labelVi} />
                  <div className="text-xs text-[#EBE7F9] font-mono-num font-bold">
                    Thử thách {qIndex + 1} / {config.questions.length}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setShowInfoTip((s) => !s);
                  }}
                  aria-label="Xem hướng dẫn nhanh"
                  className="w-8 h-8 rounded-full bg-white dark:bg-[#292B48] border-2 border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA] flex items-center justify-center hover:bg-[#EAE5F5] dark:hover:bg-[#323456] shadow-[0_2px_0_#181424] shrink-0 cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>

              {config.mode === 'periodic_test' && (
                <div
                  aria-label="Tiến độ 4 phần thi Nghe Nói Đọc Viết"
                  className="grid grid-cols-4 gap-1.5 sm:gap-2"
                >
                  {(['listening', 'speaking', 'reading', 'writing'] as SkillType[]).map((sk) => {
                    const indices = config.questions
                      .map((q, idx) => (q.skill === sk ? idx : -1))
                      .filter((idx) => idx >= 0);
                    const isActiveSection = currentQuestion.skill === sk;
                    const isSectionDone =
                      indices.length > 0 && indices.every((idx) => idx < qIndex || (idx === qIndex && submitted));

                    return (
                      <div
                        key={sk}
                        className={`rounded-xl px-2 py-1.5 border-2 text-center text-[11px] sm:text-xs font-bold transition-colors ${
                          isActiveSection
                            ? 'bg-[#FFCA58] text-[#181424] border-[#181424] shadow-[0_2px_0_#181424]'
                            : isSectionDone
                            ? 'bg-[#45D68E] text-[#112A1E] border-[#181424]'
                            : 'bg-[#221E43] text-[#D6D0F0] border-white/20'
                        }`}
                      >
                        {SKILL_META[sk].shortVi}
                      </div>
                    );
                  })}
                </div>
              )}

              {showInfoTip && (
                <div className={`rounded-xl ${theme.mintBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] px-4 py-2.5 text-xs sm:text-sm font-semibold`}>
                  Phím tắt: nhấn <strong>1–4</strong> để chọn nhanh đáp án, <strong>Space</strong> để nghe phát âm, <strong>Enter</strong> để tiếp tục.
                </div>
              )}

              {/* Prompt Box with Playful Curve Accents */}
              <div
                className={`relative rounded-2xl ${theme.promptBoxBg} border-[3px] border-[#181424] dark:border-[#4E517A] text-white p-4 sm:p-5 overflow-hidden shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18]`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 140"
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M-20 40 C 80 10, 180 90, 420 25"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <path
                    d="M-20 110 C 110 55, 250 135, 420 75"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <circle cx="345" cy="105" r="42" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                </svg>

                {config.imageUrl && !sceneImgError && !(hasVisualClue && currentQuestion.kind === 'mcq') ? (
                  <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4">
                    <div className="w-28 h-[84px] sm:w-32 sm:h-24 rounded-xl overflow-hidden border-[2.5px] border-[#181424] bg-white shadow-[0_3px_0_#181424] shrink-0">
                      <img
                        src={config.imageUrl}
                        alt={`Minh họa chú vịt công sở cho bài ${config.titleVi}`}
                        referrerPolicy="no-referrer"
                        onError={() => setSceneImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                      <p className="text-xs sm:text-sm font-semibold text-[#EBE7F9]">
                        {currentQuestion.promptVi}
                      </p>
                      {currentQuestion.questionEn && (
                        <div className="text-base sm:text-xl font-bold leading-relaxed text-white">
                          {renderQuestionPromptWithGoldBlank(currentQuestion.questionEn)}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 space-y-2.5 text-center">
                    <p className="text-xs sm:text-sm font-semibold text-[#EBE7F9]">
                      {currentQuestion.promptVi}
                    </p>
                    {currentQuestion.questionEn && !(hasVisualClue && currentQuestion.kind === 'mcq') && (
                      <div className="text-lg sm:text-xl font-bold leading-relaxed text-white">
                        {renderQuestionPromptWithGoldBlank(currentQuestion.questionEn)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* VISUAL VOCABULARY CLUE ILLUSTRATION */}
              {hasVisualClue && currentQuestion.kind === 'mcq' && (
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5 sm:gap-4 items-center">
                  <div className="sm:col-span-2">
                    <VocabSceneIllustration
                      imageUrl={currentQuestion.imageUrl}
                      visualKey={currentQuestion.visualKey ?? 'briefcase'}
                      word={currentQuestion.visualWord ?? 'vocabulary'}
                      className="w-full max-w-[240px] mx-auto sm:max-w-none"
                    />
                  </div>
                  {currentQuestion.questionEn && (
                    <div className="sm:col-span-3 rounded-2xl journal-inner-card p-3.5 sm:p-4 text-sm sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                      {renderQuestionPromptWithGoldBlank(currentQuestion.questionEn)}
                    </div>
                  )}
                </div>
              )}

              {/* LISTENING PLAYER */}
              {(currentQuestion.kind === 'listening_mcq' ||
                currentQuestion.kind === 'listening_dictation') &&
                currentQuestion.audioScript && (
                  <div className="rounded-2xl bg-[#221E43] dark:bg-[#191A2E] border-[3px] border-[#181424] dark:border-[#4E517A] text-white p-4 sm:p-5 space-y-3.5 shadow-[0_4px_0_#181424]">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="text-xs sm:text-sm text-[#FFCA58] font-bold">
                        Người nói: {currentQuestion.speakerRole ?? 'Colleague'}
                      </div>

                      <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => playQuestionAudio(currentQuestion.audioScript!, 1.0)}
                          className="btn-game-3d min-h-[44px] px-4 rounded-xl bg-[#45D68E] hover:bg-[#52E09A] text-[#112A1E] border-2 border-[#181424] shadow-[0_3px_0_#181424] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4 shrink-0" />
                          <span>Nghe (1.0x)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => playQuestionAudio(currentQuestion.audioScript!, 0.72)}
                          className="btn-game-3d min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border-2 border-white/30 font-semibold text-xs flex items-center justify-center whitespace-nowrap cursor-pointer"
                        >
                          Chậm (0.7x)
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 h-7 px-1">
                      {Array.from({ length: 18 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`flex-1 rounded-full transition-opacity ${
                            isSpeakingAudio
                              ? 'h-5 bg-[#FFCA58] animate-wave'
                              : 'h-2 bg-white/25'
                          }`}
                          style={
                            isSpeakingAudio
                              ? { animationDelay: `${(idx % 6) * 90}ms` }
                              : undefined
                          }
                        />
                      ))}
                    </div>

                    {submitted && (
                      <div className="pt-2.5 border-t border-white/15 text-xs sm:text-sm text-[#EBE7F9]">
                        <span className="text-[#FFCA58] font-semibold">Lời thoại: </span>
                        &ldquo;{currentQuestion.audioScript}&rdquo;
                      </div>
                    )}
                  </div>
                )}

              {/* READING MEMO DOCUMENT */}
              {currentQuestion.kind === 'reading_memo' && currentQuestion.documentBody && (
                <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#181424]/15 dark:border-[#4E517A]/50">
                    <div>
                      <div className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                        {currentQuestion.documentTitle}
                      </div>
                      <div className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-medium">
                        {currentQuestion.documentSender}
                      </div>
                    </div>
                    <span className={`text-xs ${theme.accentText} font-bold flex items-center gap-1`}>
                      <HelpCircle className="w-3.5 h-3.5" />
                      Chạm từ tô vàng để tra nghĩa
                    </span>
                  </div>

                  {renderAnnotatedDocument(currentQuestion.documentBody, currentQuestion.glossary)}

                  {activeGlossary && (
                    <div className="rounded-xl bg-[#FFE380] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] px-3.5 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2 animate-card-pop">
                      <div>
                        <strong className="text-[#181424]">{activeGlossary.term}</strong>{' '}
                        <span className="font-mono-num text-xs text-[#322C4A]">
                          {activeGlossary.ipa}
                        </span>{' '}
                        <span aria-hidden="true" className="mx-1 opacity-50">·</span>
                        <span className="text-[#181424] font-semibold">{activeGlossary.meaningVi}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveGlossary(null)}
                        aria-label="Đóng chú thích"
                        className="text-[#322C4A] hover:text-[#181424] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MCQ / LISTENING MCQ / READING MCQ OPTIONS */}
              {(currentQuestion.kind === 'mcq' ||
                currentQuestion.kind === 'listening_mcq' ||
                currentQuestion.kind === 'reading_memo') && (
                <div className="grid grid-cols-1 gap-2.5">
                  {currentQuestion.options?.map((opt, idx) => {
                    const isChosen = selectedOption === idx;
                    const isRightOpt = idx === currentQuestion.correctIndex;
                    const letter = OPTION_LETTERS[idx] ?? String(idx + 1);

                    let rowClass = theme.optionBase;
                    let badgeClass = 'bg-[#EAE5F5] dark:bg-[#323456] border-2 border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA]';

                    if (submitted) {
                      if (isRightOpt) {
                        rowClass =
                          'bg-[#45D68E] border-[2.5px] border-[#181424] dark:border-[#0D0C18] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] text-[#112A1E] font-bold';
                        badgeClass =
                          'bg-white border-2 border-[#181424] text-[#181424]';
                      } else if (isChosen && !isRightOpt) {
                        rowClass =
                          'bg-[#F8D3DA] dark:bg-[#59364A] border-[2.5px] border-[#181424] dark:border-[#FF6B7D] shadow-[0_3px_0_#181424] text-[#9E1C36] dark:text-[#FDEAF0]';
                        badgeClass =
                          'bg-[#FF6B7D] border-2 border-[#181424] text-white';
                      } else {
                        rowClass =
                          'bg-white/65 dark:bg-[#292B48]/60 border-2 border-[#181424]/30 dark:border-[#4E517A]/60 text-[#554F73] dark:text-[#ACA6CF]';
                        badgeClass =
                          'bg-[#EAE5F5]/75 dark:bg-[#22243E] border-2 border-[#181424]/25 dark:border-[#4E517A]/60 text-[#554F73] dark:text-[#ACA6CF]';
                      }
                    }

                    return (
                      <motion.button
                        key={idx}
                        type="button"
                        disabled={submitted}
                        whileHover={!submitted ? { x: 2 } : undefined}
                        whileTap={!submitted ? { scale: 0.99 } : undefined}
                        onClick={() => handleSelectOption(idx)}
                        className={`min-h-[54px] w-full px-3.5 py-2.5 rounded-xl text-left transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${rowClass}`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            className={`font-mono-num w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${badgeClass}`}
                          >
                            {letter}
                          </span>
                          <span className="text-sm sm:text-base font-semibold leading-snug break-words min-w-0">
                            {opt}
                          </span>
                        </div>

                        {submitted && isRightOpt && (
                          <SparkleStarIcon active className="w-5 h-5 shrink-0" />
                        )}
                        {submitted && isChosen && !isRightOpt && (
                          <span className="w-6 h-6 rounded-full bg-[#FF6B7D] border-2 border-[#181424] flex items-center justify-center text-white shrink-0">
                            <X className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* LISTENING DICTATION MECHANIC */}
              {currentQuestion.kind === 'listening_dictation' &&
                currentQuestion.dictationTemplate && (
                  <div className="space-y-4">
                    <div className="rounded-2xl journal-inner-card p-4 sm:p-5 text-base sm:text-lg leading-loose text-[#181424] dark:text-[#F2EFFA] font-semibold">
                      {currentQuestion.dictationTemplate.split('___').map((segment, idx, arr) => {
                        const filledWord = dictationFilled[idx];
                        const expectedWord = currentQuestion.dictationBlanks?.[idx] ?? '';
                        const isBlankCorrect =
                          submitted &&
                          (filledWord ?? '').toLowerCase() === expectedWord.toLowerCase();

                        return (
                          <React.Fragment key={idx}>
                            <span>{segment}</span>
                            {idx < arr.length - 1 && (
                              <button
                                type="button"
                                disabled={submitted || !filledWord}
                                onClick={() => handleClearDictationSlot(idx)}
                                className={`inline-flex items-center justify-center min-w-[92px] min-h-[36px] py-1 px-3.5 mx-1 rounded-full border-2 border-[#181424] dark:border-[#4E517A] text-sm font-bold align-middle transition-colors ${
                                  submitted
                                    ? isBlankCorrect
                                      ? 'bg-[#45D68E] text-[#112A1E]'
                                      : 'bg-[#F8D3DA] text-[#9E1C36]'
                                    : filledWord
                                    ? 'bg-[#FFCA58] text-[#181424] cursor-pointer shadow-[0_2px_0_#181424]'
                                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-dashed text-[#554F73] dark:text-[#ACA6CF]'
                                }`}
                              >
                                {filledWord ?? '......'}
                              </button>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {currentQuestion.dictationBank?.map((word) => {
                        const alreadyUsed = dictationFilled.includes(word);
                        return (
                          <motion.button
                            key={word}
                            type="button"
                            disabled={submitted || alreadyUsed}
                            whileTap={!alreadyUsed ? { scale: 0.94 } : undefined}
                            onClick={() => handleDictationWordClick(word)}
                            className={`btn-game-3d min-h-[44px] py-2 px-4 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-sm font-bold leading-snug break-words transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                              alreadyUsed
                                ? 'bg-[#221E43] dark:bg-[#191A2E] text-[#ACA6CF]'
                                : 'bg-white dark:bg-[#292B48] hover:bg-[#FFE380] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18]'
                            }`}
                          >
                            {word}
                          </motion.button>
                        );
                      })}
                    </div>

                    {!submitted && (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={dictationFilled.some((w) => w === null)}
                          onClick={handleCheckDictation}
                          className={`h-11 px-6 rounded-xl font-bold text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${theme.btnPrimary}`}
                        >
                          Kiểm tra đáp án
                        </button>
                        <button
                          type="button"
                          onClick={handleRetryQuestion}
                          className={`h-11 px-5 rounded-xl font-bold text-sm flex items-center gap-1.5 cursor-pointer ${theme.btnDashed}`}
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Làm lại</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

              {/* SPEAKING ROLEPLAY MECHANIC (with Shadowing Speed & Self-Playback) */}
              {currentQuestion.kind === 'speaking_roleplay' && currentQuestion.targetPhrase && (
                <div className="space-y-4">
                  {currentQuestion.scenarioVi && (
                    <div className={`rounded-xl ${theme.mintBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] px-4 py-3 text-sm font-semibold`}>
                      {currentQuestion.scenarioVi}
                    </div>
                  )}

                  <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-bold">
                        Mẫu câu Shadowing cần nói:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => playQuestionAudio(currentQuestion.targetPhrase!, 0.75)}
                          className={`h-9 px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
                        >
                          <span>Chậm 0.75x</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => playQuestionAudio(currentQuestion.targetPhrase!, 1.0)}
                          className={`h-9 px-3.5 rounded-xl ${theme.btnPrimary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Nghe mẫu 1.0x</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-lg sm:text-xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-relaxed flex flex-wrap gap-x-1.5 gap-y-1">
                      {currentQuestion.targetPhrase
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((word, idx, arr) => {
                          const activeWord =
                            isSpeakingAudio &&
                            Math.min(arr.length - 1, Math.floor(speechProgressRatio * arr.length)) === idx;
                          return (
                            <span
                              key={idx}
                              className={`px-1 rounded transition-colors ${
                                activeWord ? 'bg-[#FFCA58] text-[#181424]' : ''
                              }`}
                            >
                              {word}
                            </span>
                          );
                        })}
                    </p>

                    {currentQuestion.pronunciationTipVi && (
                      <p className={`text-xs sm:text-sm ${theme.accentText} font-semibold`}>
                        Mẹo phát âm &amp; Shadowing: {currentQuestion.pronunciationTipVi}
                      </p>
                    )}
                  </div>

                  {micErrorMsg && (
                    <div className={`rounded-xl ${theme.pinkBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] px-4 py-2.5 text-xs sm:text-sm font-medium`}>
                      {micErrorMsg}
                    </div>
                  )}

                  {!guidedSpeakingMode ? (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                        {!isRecording ? (
                          <button
                            type="button"
                            disabled={submitted}
                            onClick={handleStartMic}
                            className={`w-full sm:w-auto min-h-[48px] px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 ${theme.btnPrimary}`}
                          >
                            <Mic className="w-4 h-4 shrink-0" />
                            <span>Bấm để nói tiếng Anh</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStopMicAndEval}
                            className="btn-game-3d w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#FF6B7D] hover:bg-[#F25569] text-white border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] font-bold text-sm flex items-center justify-center gap-2.5 cursor-pointer"
                          >
                            <MicOff className="w-4 h-4 shrink-0" />
                            <span>Đang nghe... Bấm để chấm điểm</span>
                          </button>
                        )}

                        {recordedSpeechUrl && (
                          <button
                            type="button"
                            onClick={handlePlaySelfRecording}
                            className={`btn-game-3d w-full sm:w-auto min-h-[46px] px-4 rounded-xl border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                              isPlayingSelfSpeech
                                ? 'bg-[#FFCA58] text-[#181424]'
                                : 'bg-[#85D7FF] text-[#112638]'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                            <span>
                              {isPlayingSelfSpeech ? 'Đang phát...' : 'Nghe lại giọng mình'}
                            </span>
                          </button>
                        )}

                        {!submitted && (
                          <button
                            type="button"
                            onClick={() => setGuidedSpeakingMode(true)}
                            className={`w-full sm:w-auto min-h-[46px] px-4 rounded-xl ${theme.btnDashed} text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer`}
                          >
                            Không tiện bật Micro?
                          </button>
                        )}
                      </div>

                      {liveTranscript && (
                        <div className="rounded-xl journal-inner-card px-4 py-3 text-sm text-[#181424] dark:text-[#F2EFFA]">
                          <span className="text-[#554F73] dark:text-[#ACA6CF]">Hệ thống nghe được: </span>
                          <strong>&ldquo;{liveTranscript}&rdquo;</strong>
                        </div>
                      )}

                      {speechResult && (
                        <div className="rounded-xl journal-inner-card p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                              Độ khớp phát âm
                            </span>
                            <span
                              className={`font-mono-num text-sm font-bold ${
                                speechResult.score >= 60 ? theme.accentText : 'text-[#FF6B7D]'
                              }`}
                            >
                              {speechResult.score}%
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {speechResult.wordMatches.map((wm, idx) => (
                              <span
                                key={idx}
                                className={`px-2.5 py-1 rounded-lg border-2 border-[#181424] text-sm font-bold ${
                                  wm.matched
                                    ? 'bg-[#45D68E] text-[#112A1E]'
                                    : 'bg-[#FFE380] text-[#181424]'
                                }`}
                              >
                                {wm.word}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    !submitted && (
                      <div className="rounded-2xl journal-inner-card p-4 space-y-3">
                        <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                          Hãy bấm <strong>Chậm 0.75x</strong> hoặc <strong>Nghe mẫu 1.0x</strong> ở trên, nhại theo đúng nhịp điệu (Shadowing) 2–3 lần rồi bấm hoàn thành:
                        </p>
                        <button
                          type="button"
                          onClick={() => recordOutcome(true)}
                          className={`h-11 px-5 rounded-xl ${theme.btnPrimary} font-bold text-sm flex items-center gap-2 cursor-pointer`}
                        >
                          <Check className="w-4 h-4" />
                          <span>Tôi đã luyện Shadowing chuẩn câu này</span>
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* WRITING FORGE MECHANIC */}
              {currentQuestion.kind === 'writing_forge' && (
                <div className="space-y-4">
                  {currentQuestion.writingPromptVi && (
                    <div className="rounded-xl journal-inner-card px-4 py-3 text-sm sm:text-base text-[#322C4A] dark:text-[#D6D0F0]">
                      Nghĩa cần viết:{' '}
                      <strong className="text-[#181424] dark:text-[#F2EFFA]">{currentQuestion.writingPromptVi}</strong>
                    </div>
                  )}

                  <div className="min-h-[80px] rounded-2xl bg-[#221E43] dark:bg-[#191A2E] border-2 border-dashed border-white/35 dark:border-[#5E6294] p-3.5 flex flex-wrap items-center gap-2">
                    {placedTiles.length === 0 ? (
                      <span className="text-sm text-[#D6D0F0] dark:text-[#ACA6CF]">
                        Chạm vào các mảnh từ bên dưới theo đúng thứ tự để ghép câu...
                      </span>
                    ) : (
                      placedTiles.map((tile) => (
                        <motion.button
                          key={tile.id}
                          layout
                          type="button"
                          disabled={submitted}
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.14 }}
                          onClick={() => handleRemovePlacedTile(tile)}
                          className="btn-game-3d min-h-[40px] py-1.5 px-3.5 rounded-xl bg-[#FFCA58] text-[#181424] border-2 border-[#181424] shadow-[0_2px_0_#181424] font-bold text-sm leading-snug break-words hover:bg-[#FFD678] cursor-pointer disabled:cursor-default"
                        >
                          {tile.text}
                        </motion.button>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {availableTiles.map((tile) => (
                      <motion.button
                        key={tile.id}
                        layout
                        type="button"
                        disabled={submitted}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => handlePlaceTile(tile)}
                        className="btn-game-3d min-h-[44px] py-2 px-4 rounded-xl bg-white dark:bg-[#292B48] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] hover:bg-[#FFE380] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA] font-bold text-sm leading-snug break-words cursor-pointer"
                      >
                        {tile.text}
                      </motion.button>
                    ))}
                  </div>

                  {!submitted && (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={availableTiles.length > 0}
                        onClick={handleCheckWriting}
                        className={`h-11 px-6 rounded-xl font-bold text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${theme.btnPrimary}`}
                      >
                        Kiểm tra câu
                      </button>

                      {placedTiles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setAvailableTiles((prev) => [...prev, ...placedTiles]);
                            setPlacedTiles([]);
                          }}
                          className={`h-11 px-4 rounded-xl ${theme.btnDashed} font-bold text-sm flex items-center gap-1.5 cursor-pointer`}
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Xếp lại</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Post-Answer Explanation */}
              {submitted && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className={`rounded-2xl p-4 border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] space-y-2 ${
                    isCorrect ? theme.mintBand : theme.pinkBand
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
                    {isCorrect ? (
                      <>
                        <SparkleStarIcon active className="w-5 h-5 shrink-0" />
                        <span>Chính xác! Tuyệt vời</span>
                      </>
                    ) : (
                      <>
                        <span className="w-6 h-6 rounded-full bg-[#FF6B7D] border-2 border-[#181424] flex items-center justify-center text-white shrink-0">
                          <X className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                        <span>Chưa khớp — Ghi nhớ giải thích nhé</span>
                      </>
                    )}
                  </div>

                  {!isCorrect && currentQuestion.targetSentence && (
                    <p className="text-sm font-bold">
                      Đáp án chuẩn: &ldquo;{currentQuestion.targetSentence}&rdquo;
                    </p>
                  )}

                  <p className="text-sm leading-relaxed opacity-95">
                    {currentQuestion.explanationVi}
                  </p>
                </motion.div>
              )}
            </div>

            {submitted && (
              <div className="pt-4 sm:pt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3.5">
                <button
                  type="button"
                  onClick={handleNext}
                  className={`w-full sm:w-auto min-h-[48px] px-8 rounded-full font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${theme.btnPrimary}`}
                >
                  <span>
                    {qIndex + 1 >= config.questions.length ? 'Xem tổng kết' : 'Tiếp tục'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleRetryQuestion}
                  className={`w-full sm:w-auto min-h-[48px] px-7 rounded-full font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${theme.btnDashed}`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Làm lại</span>
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
