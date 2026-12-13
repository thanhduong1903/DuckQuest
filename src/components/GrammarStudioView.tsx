import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListChecks,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  SpellCheck2,
  TableProperties,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  GRAMMAR_CATEGORY_TABS,
  GRAMMAR_LESSONS,
  GRAMMAR_LEVEL_SUMMARY,
  GrammarCategory,
  getGrammarCategory,
  getGrammarLessonsByLevel,
} from '../data/grammarLessons';
import {
  IRREGULAR_PATTERN_META,
  IrregularPattern,
  IrregularVerbEntry,
  OFFICE_IRREGULAR_VERBS,
} from '../data/irregularVerbs';
import { LEVELS } from '../data/curriculum';
import { GrammarLesson, LevelId, PlayerProgress } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { JournalCornerVines } from './StorybookOrnaments';

interface GrammarStudioViewProps {
  progress: PlayerProgress;
  initialLevel: LevelId;
  onBack: () => void;
  onToggleMute: () => void;
  onCompleteLesson: (
    lessonId: string,
    scorePercent: number
  ) => { xpEarned: number; coinsEarned: number; newlyCompleted: boolean };
}

function renderHighlightedSentence(sentence: string, highlight: string): React.ReactNode {
  if (!highlight.trim()) return sentence;
  const parts = highlight
    .split('...')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return sentence;

  const escaped = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const tokens = sentence.split(regex);

  return tokens.map((tok, i) => {
    const isHit = parts.some((p) => p.toLowerCase() === tok.toLowerCase());
    if (!isHit) return <React.Fragment key={i}>{tok}</React.Fragment>;
    return (
      <mark
        key={i}
        className="px-1.5 py-0.5 rounded-md bg-[#FFCA58] text-[#181424] font-extrabold border border-[#181424]/40"
      >
        {tok}
      </mark>
    );
  });
}

function renderBlankSentence(sentence: string): React.ReactNode {
  if (!sentence.includes('______')) return sentence;
  const parts = sentence.split('______');
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <span className="inline-block mx-1 px-3 py-0.5 rounded-lg bg-[#FFCA58] text-[#181424] border-2 border-[#181424] font-extrabold tracking-wide">
          ______
        </span>
      )}
    </React.Fragment>
  ));
}

function normalizeGrammarInput(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/\s+/g, ' ');
}

function buildCompletedSentence(sentence: string, fillText: string): string {
  if (!sentence.includes('______')) return sentence;
  return sentence.replace('______', fillText.trim());
}

interface InlineLessonPracticeState {
  typedByQ: Record<string, string>;
  selectedOptByQ: Record<string, number>;
  checkedByQ: Record<string, { isCorrect: boolean }>;
  showHintsByQ: Record<string, boolean>;
  reward?: {
    correct: number;
    total: number;
    percent: number;
    passed: boolean;
    xpEarned: number;
    coinsEarned: number;
    newlyCompleted: boolean;
  };
}

export const GrammarStudioView: React.FC<GrammarStudioViewProps> = ({
  progress,
  initialLevel,
  onBack,
  onToggleMute,
  onCompleteLesson,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];

  const [studioView, setStudioView] = useState<'lesson' | 'cheat_sheet' | 'irregular_verbs'>('lesson');
  const [selectedLevel, setSelectedLevel] = useState<LevelId>(initialLevel);
  const [cheatLevelFilter, setCheatLevelFilter] = useState<'ALL' | LevelId>('ALL');
  const [cheatCategory, setCheatCategory] = useState<GrammarCategory>('all');
  const [cheatCompact, setCheatCompact] = useState(false);
  const [copiedFormulaId, setCopiedFormulaId] = useState<string | null>(null);
  const [verbPatternFilter, setVerbPatternFilter] = useState<'ALL' | IrregularPattern>('ALL');
  const [verbLevelFilter, setVerbLevelFilter] = useState<'ALL' | LevelId>('ALL');
  const [hideVerbForms, setHideVerbForms] = useState(false);
  const [revealedVerbs, setRevealedVerbs] = useState<Record<string, boolean>>({});
  const [copiedVerbKey, setCopiedVerbKey] = useState<string | null>(null);
  const [speakingVerbKey, setSpeakingVerbKey] = useState<string | null>(null);
  const [showVerbLookupModal, setShowVerbLookupModal] = useState(false);
  const [modalVerbQuery, setModalVerbQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const first = getGrammarLessonsByLevel(initialLevel)[0] ?? GRAMMAR_LESSONS[0];
    return first.id;
  });
  const [mode, setMode] = useState<'study' | 'practice'>('study');
  const [showPracticeFormulaPeek, setShowPracticeFormulaPeek] = useState(false);
  const [practiceTypedBlank, setPracticeTypedBlank] = useState('');
  const [practiceUseTyping, setPracticeUseTyping] = useState(true);
  const [inlinePracticeByLesson, setInlinePracticeByLesson] = useState<
    Record<string, InlineLessonPracticeState>
  >({});
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [speakingInlineQId, setSpeakingInlineQId] = useState<string | null>(null);
  const [speakingCheatId, setSpeakingCheatId] = useState<string | null>(null);
  const [brokenImg, setBrokenImg] = useState(false);

  // Practice quiz state
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizSummary, setQuizSummary] = useState<{
    correct: number;
    total: number;
    percent: number;
    passed: boolean;
    xpEarned: number;
    coinsEarned: number;
    newlyCompleted: boolean;
  } | null>(null);

  const completedSet = useMemo(
    () => new Set(progress.completedGrammarIds ?? []),
    [progress.completedGrammarIds]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const visibleLessons: GrammarLesson[] = useMemo(() => {
    if (normalizedSearch) {
      return GRAMMAR_LESSONS.filter(
        (g) =>
          g.titleVi.toLowerCase().includes(normalizedSearch) ||
          g.titleEn.toLowerCase().includes(normalizedSearch) ||
          g.summaryVi.toLowerCase().includes(normalizedSearch) ||
          g.formulaEn.toLowerCase().includes(normalizedSearch) ||
          g.formulaVi.toLowerCase().includes(normalizedSearch) ||
          g.officeContextVi.toLowerCase().includes(normalizedSearch) ||
          (g.signalWords ?? []).some((sw) => sw.toLowerCase().includes(normalizedSearch))
      );
    }
    return getGrammarLessonsByLevel(selectedLevel);
  }, [normalizedSearch, selectedLevel]);

  const cheatSheetLessons: GrammarLesson[] = useMemo(() => {
    return GRAMMAR_LESSONS.filter((g) => {
      if (cheatLevelFilter !== 'ALL' && g.levelId !== cheatLevelFilter) return false;
      if (cheatCategory !== 'all' && getGrammarCategory(g.id) !== cheatCategory) return false;
      if (!normalizedSearch) return true;
      return (
        g.titleVi.toLowerCase().includes(normalizedSearch) ||
        g.titleEn.toLowerCase().includes(normalizedSearch) ||
        g.summaryVi.toLowerCase().includes(normalizedSearch) ||
        g.formulaEn.toLowerCase().includes(normalizedSearch) ||
        g.formulaVi.toLowerCase().includes(normalizedSearch) ||
        g.officeContextVi.toLowerCase().includes(normalizedSearch) ||
        g.quickTipVi.toLowerCase().includes(normalizedSearch) ||
        (g.signalWords ?? []).some((sw) => sw.toLowerCase().includes(normalizedSearch)) ||
        g.examples.some(
          (ex) =>
            ex.en.toLowerCase().includes(normalizedSearch) ||
            ex.vi.toLowerCase().includes(normalizedSearch)
        )
      );
    });
  }, [cheatLevelFilter, cheatCategory, normalizedSearch]);

  const filteredIrregularVerbs: IrregularVerbEntry[] = useMemo(() => {
    return OFFICE_IRREGULAR_VERBS.filter((verb) => {
      if (verbPatternFilter !== 'ALL' && verb.pattern !== verbPatternFilter) return false;
      if (verbLevelFilter !== 'ALL' && verb.levelId !== verbLevelFilter) return false;
      if (!normalizedSearch) return true;
      return (
        verb.v1.toLowerCase().includes(normalizedSearch) ||
        verb.v2.toLowerCase().includes(normalizedSearch) ||
        verb.v3.toLowerCase().includes(normalizedSearch) ||
        verb.meaningVi.toLowerCase().includes(normalizedSearch) ||
        verb.exampleEn.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [verbPatternFilter, verbLevelFilter, normalizedSearch]);

  const modalFilteredVerbs: IrregularVerbEntry[] = useMemo(() => {
    const q = modalVerbQuery.trim().toLowerCase();
    if (!q) return OFFICE_IRREGULAR_VERBS;
    return OFFICE_IRREGULAR_VERBS.filter(
      (verb) =>
        verb.v1.toLowerCase().includes(q) ||
        verb.v2.toLowerCase().includes(q) ||
        verb.v3.toLowerCase().includes(q) ||
        verb.meaningVi.toLowerCase().includes(q)
    );
  }, [modalVerbQuery]);

  const activeLesson: GrammarLesson = useMemo(() => {
    return (
      GRAMMAR_LESSONS.find((g) => g.id === activeLessonId) ??
      visibleLessons[0] ??
      GRAMMAR_LESSONS[0]
    );
  }, [activeLessonId, visibleLessons]);

  useEffect(() => {
    setBrokenImg(false);
  }, [activeLesson.imageUrl]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  const resetPracticeState = () => {
    setQIdx(0);
    setSelectedOpt(null);
    setSubmitted(false);
    setCorrectCount(0);
    setQuizSummary(null);
    setShowPracticeFormulaPeek(false);
    setPracticeTypedBlank('');
  };

  const handleSelectLevel = (lvl: LevelId) => {
    audioEngine.playTap();
    setSelectedLevel(lvl);
    setSearchQuery('');
    const first = getGrammarLessonsByLevel(lvl)[0];
    if (first) {
      setActiveLessonId(first.id);
      setMode('study');
      resetPracticeState();
    }
  };

  const handleSelectLesson = (lesson: GrammarLesson, targetMode: 'study' | 'practice' = 'study') => {
    audioEngine.playTap();
    audioEngine.stopSpeech();
    setSpeakingIdx(null);
    setSpeakingCheatId(null);
    setActiveLessonId(lesson.id);
    if (lesson.levelId !== selectedLevel) {
      setSelectedLevel(lesson.levelId);
    }
    setStudioView('lesson');
    setMode(targetMode);
    resetPracticeState();
  };

  const handleSpeakExample = (text: string, idx: number, rate = 1.0) => {
    audioEngine.speakEnglish(
      text,
      rate,
      () => setSpeakingIdx(idx),
      () => setSpeakingIdx((curr) => (curr === idx ? null : curr))
    );
  };

  const handleSpeakCheatExample = (lessonId: string, text: string) => {
    audioEngine.speakEnglish(
      text,
      1.0,
      () => setSpeakingCheatId(lessonId),
      () => setSpeakingCheatId((curr) => (curr === lessonId ? null : curr))
    );
  };

  const handleCopyFormula = async (lesson: GrammarLesson) => {
    audioEngine.playTap();
    const copyText = `${lesson.titleVi}\nCông thức: ${lesson.formulaEn}\nGhi nhớ: ${lesson.formulaVi}`;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopiedFormulaId(lesson.id);
      window.setTimeout(() => {
        setCopiedFormulaId((curr) => (curr === lesson.id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted context; ignore silently
    }
  };

  const handleSpeakVerbForms = (verb: IrregularVerbEntry, includeExample = false) => {
    const key = `${verb.v1}_${includeExample ? 'ex' : 'forms'}`;
    const spokenText = includeExample
      ? verb.exampleEn
      : `${verb.v1}, ${verb.v2.replace('/', ' or ')}, ${verb.v3}`;
    audioEngine.speakEnglish(
      spokenText,
      0.95,
      () => setSpeakingVerbKey(key),
      () => setSpeakingVerbKey((curr) => (curr === key ? null : curr))
    );
  };

  const handleCopyVerb = async (verb: IrregularVerbEntry) => {
    audioEngine.playTap();
    const copyText = `${verb.v1} — ${verb.v2} — ${verb.v3} (${verb.meaningVi})`;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopiedVerbKey(verb.v1);
      window.setTimeout(() => {
        setCopiedVerbKey((curr) => (curr === verb.v1 ? null : curr));
      }, 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const currentQuestion = activeLesson.exercises[qIdx];

  const activeInlineState: InlineLessonPracticeState = inlinePracticeByLesson[activeLesson.id] ?? {
    typedByQ: {},
    selectedOptByQ: {},
    checkedByQ: {},
    showHintsByQ: {},
  };

  const handleUpdateInlineTyped = (qId: string, val: string) => {
    setInlinePracticeByLesson((prev) => {
      const curr = prev[activeLesson.id] ?? {
        typedByQ: {},
        selectedOptByQ: {},
        checkedByQ: {},
        showHintsByQ: {},
      };
      if (curr.checkedByQ[qId]) return prev;
      return {
        ...prev,
        [activeLesson.id]: {
          ...curr,
          typedByQ: { ...curr.typedByQ, [qId]: val },
        },
      };
    });
  };

  const handleToggleInlineHints = (qId: string) => {
    audioEngine.playTap();
    setInlinePracticeByLesson((prev) => {
      const curr = prev[activeLesson.id] ?? {
        typedByQ: {},
        selectedOptByQ: {},
        checkedByQ: {},
        showHintsByQ: {},
      };
      return {
        ...prev,
        [activeLesson.id]: {
          ...curr,
          showHintsByQ: { ...curr.showHintsByQ, [qId]: !curr.showHintsByQ[qId] },
        },
      };
    });
  };

  const finalizeInlineIfReady = (
    lesson: GrammarLesson,
    nextCheckedByQ: Record<string, { isCorrect: boolean }>,
    existingReward?: InlineLessonPracticeState['reward']
  ): InlineLessonPracticeState['reward'] | undefined => {
    if (existingReward) return existingReward;
    const total = lesson.exercises.length;
    if (Object.keys(nextCheckedByQ).length < total) return undefined;
    const correct = lesson.exercises.reduce(
      (sum, ex) => sum + (nextCheckedByQ[ex.id]?.isCorrect ? 1 : 0),
      0
    );
    const percent = Math.round((correct / Math.max(1, total)) * 100);
    const passed = percent >= 75;
    const reward = onCompleteLesson(lesson.id, percent);
    if (passed && !reward.newlyCompleted) {
      audioEngine.playModuleComplete(0.12);
    }
    return {
      correct,
      total,
      percent,
      passed,
      xpEarned: reward.xpEarned,
      coinsEarned: reward.coinsEarned,
      newlyCompleted: reward.newlyCompleted,
    };
  };

  const handleCheckInlineFillBlank = (qId: string, expectedAnswer: string) => {
    const lesson = activeLesson;
    const curr = inlinePracticeByLesson[lesson.id] ?? {
      typedByQ: {},
      selectedOptByQ: {},
      checkedByQ: {},
      showHintsByQ: {},
    };
    if (curr.checkedByQ[qId]) return;
    const typed = curr.typedByQ[qId] ?? '';
    if (!typed.trim()) return;

    const isCorrect = normalizeGrammarInput(typed) === normalizeGrammarInput(expectedAnswer);
    if (isCorrect) {
      audioEngine.playCorrect(Object.keys(curr.checkedByQ).length + 1);
    } else {
      audioEngine.playWrong();
    }

    const nextChecked = { ...curr.checkedByQ, [qId]: { isCorrect } };
    const reward = finalizeInlineIfReady(lesson, nextChecked, curr.reward);
    setInlinePracticeByLesson((prev) => ({
      ...prev,
      [lesson.id]: {
        ...curr,
        checkedByQ: nextChecked,
        reward,
      },
    }));
  };

  const handleChooseInlineOption = (qId: string, optIdx: number, correctIndex: number) => {
    const lesson = activeLesson;
    const curr = inlinePracticeByLesson[lesson.id] ?? {
      typedByQ: {},
      selectedOptByQ: {},
      checkedByQ: {},
      showHintsByQ: {},
    };
    if (curr.checkedByQ[qId]) return;

    const isCorrect = optIdx === correctIndex;
    if (isCorrect) {
      audioEngine.playCorrect(Object.keys(curr.checkedByQ).length + 1);
    } else {
      audioEngine.playWrong();
    }

    const nextChecked = { ...curr.checkedByQ, [qId]: { isCorrect } };
    const reward = finalizeInlineIfReady(lesson, nextChecked, curr.reward);
    setInlinePracticeByLesson((prev) => ({
      ...prev,
      [lesson.id]: {
        ...curr,
        selectedOptByQ: { ...curr.selectedOptByQ, [qId]: optIdx },
        checkedByQ: nextChecked,
        reward,
      },
    }));
  };

  const handleResetInlinePractice = (lessonId: string) => {
    audioEngine.playTap();
    setInlinePracticeByLesson((prev) => {
      const next = { ...prev };
      delete next[lessonId];
      return next;
    });
  };

  const handleSpeakInlineSentence = (qId: string, sentence: string) => {
    audioEngine.speakEnglish(
      sentence,
      0.95,
      () => setSpeakingInlineQId(qId),
      () => setSpeakingInlineQId((curr) => (curr === qId ? null : curr))
    );
  };

  const handleChooseOption = (optIdx: number) => {
    if (submitted || !currentQuestion) return;
    setSelectedOpt(optIdx);
    setSubmitted(true);
    const isRight = optIdx === currentQuestion.correctIndex;
    if (isRight) {
      setCorrectCount((c) => c + 1);
      audioEngine.playCorrect(qIdx + 1);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleCheckPracticeTypedBlank = () => {
    if (submitted || !currentQuestion || currentQuestion.kind !== 'fill_blank') return;
    if (!practiceTypedBlank.trim()) return;
    const expected = currentQuestion.options[currentQuestion.correctIndex] ?? '';
    const isRight = normalizeGrammarInput(practiceTypedBlank) === normalizeGrammarInput(expected);
    setSelectedOpt(isRight ? currentQuestion.correctIndex : -1);
    setSubmitted(true);
    if (isRight) {
      setCorrectCount((c) => c + 1);
      audioEngine.playCorrect(qIdx + 1);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleNextQuestion = () => {
    if (!submitted) return;
    if (qIdx + 1 < activeLesson.exercises.length) {
      audioEngine.playTap();
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
      setSubmitted(false);
      setPracticeTypedBlank('');
      return;
    }

    const total = activeLesson.exercises.length;
    const percent = Math.round((correctCount / Math.max(1, total)) * 100);
    const passed = percent >= 75;
    const reward = onCompleteLesson(activeLesson.id, percent);
    if (passed && !reward.newlyCompleted) {
      audioEngine.playModuleComplete(0.12);
    } else if (!passed) {
      audioEngine.playTap();
    }
    setQuizSummary({
      correct: correctCount,
      total,
      percent,
      passed,
      xpEarned: reward.xpEarned,
      coinsEarned: reward.coinsEarned,
      newlyCompleted: reward.newlyCompleted,
    });
  };

  const nextLessonInCatalog = useMemo(() => {
    const idx = GRAMMAR_LESSONS.findIndex((g) => g.id === activeLesson.id);
    if (idx === -1 || idx + 1 >= GRAMMAR_LESSONS.length) return null;
    return GRAMMAR_LESSONS[idx + 1];
  }, [activeLesson.id]);

  // Keyboard shortcuts during Practice mode
  useEffect(() => {
    if (showVerbLookupModal) {
      const onEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowVerbLookupModal(false);
        }
      };
      window.addEventListener('keydown', onEsc);
      return () => window.removeEventListener('keydown', onEsc);
    }
    if (mode !== 'practice' || quizSummary || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!submitted && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          e.preventDefault();
          handleChooseOption(idx);
        }
      } else if (submitted && e.key === 'Enter') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const completedTotalCount = GRAMMAR_LESSONS.filter((g) => completedSet.has(g.id)).length;
  const duckCoins = progress.duckCoins ?? 0;

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      {/* Sticky Royal Indigo HUD Header */}
      <header className={`${theme.headerBg} px-3 sm:px-8 py-2.5 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playTap();
                onBack();
              }}
              className="btn-game-3d min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 border-2 border-[#181424] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Quay lại</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFCA58] shrink-0" />
                <h1 className="font-cartoon text-base sm:text-lg font-bold text-white truncate">
                  Phòng Ngữ pháp Công sở
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-[#D6D0F0] font-semibold truncate">
                25 chuyên đề trọng điểm A1–C1 · Công thức, Sửa lỗi & Luyện tập
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#221E43] border-2 border-[#181424] text-xs font-bold text-[#52E09A]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-num">
                {completedTotalCount}/{GRAMMAR_LESSONS.length} bài
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFCA58] border-2 border-[#181424] text-xs font-extrabold text-[#181424]">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-num">{duckCoins.toLocaleString('vi-VN')}</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border-2 border-[#181424] text-white flex items-center justify-center cursor-pointer"
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div
          className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-6 space-y-5`}
        >
          <JournalCornerVines />

          {/* Top Studio Mode Switcher + Search Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Chế độ Grammar Studio"
                className="inline-flex p-1 rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioView === 'lesson'}
                  onClick={() => {
                    audioEngine.playTap();
                    setStudioView('lesson');
                  }}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    studioView === 'lesson'
                      ? 'bg-[#FFCA58] text-[#181424]'
                      : 'text-[#EBE7F9] hover:bg-white/10'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Học theo bài</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioView === 'cheat_sheet'}
                  onClick={() => {
                    audioEngine.playTap();
                    audioEngine.stopSpeech();
                    setSpeakingIdx(null);
                    setStudioView('cheat_sheet');
                  }}
                  className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    studioView === 'cheat_sheet'
                      ? 'bg-[#52E09A] text-[#0E2419]'
                      : 'text-[#EBE7F9] hover:bg-white/10'
                  }`}
                >
                  <TableProperties className="w-4 h-4 shrink-0" />
                  <span>Công thức ({GRAMMAR_LESSONS.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioView === 'irregular_verbs'}
                  onClick={() => {
                    audioEngine.playTap();
                    audioEngine.stopSpeech();
                    setSpeakingIdx(null);
                    setStudioView('irregular_verbs');
                  }}
                  className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    studioView === 'irregular_verbs'
                      ? 'bg-[#85D7FF] text-[#112638]'
                      : 'text-[#EBE7F9] hover:bg-white/10'
                  }`}
                >
                  <SpellCheck2 className="w-4 h-4 shrink-0" />
                  <span>Bất quy tắc ({OFFICE_IRREGULAR_VERBS.length})</span>
                </button>
              </div>

              {studioView === 'lesson' && (
                <div
                  role="tablist"
                  aria-label="Chọn bậc ngữ pháp CEFR"
                  className="grid grid-cols-5 gap-1.5"
                >
                  {LEVELS.map((lvl) => {
                    const lvlLessons = getGrammarLessonsByLevel(lvl.id);
                    const lvlDone = lvlLessons.filter((g) => completedSet.has(g.id)).length;
                    const isActive = !normalizedSearch && selectedLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleSelectLevel(lvl.id)}
                        className={`btn-game-3d min-h-[44px] px-2.5 sm:px-3 py-1 rounded-xl border-[2.5px] border-[#181424] flex flex-col items-center justify-center cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#FFCA58] text-[#181424] shadow-[0_3px_0_#181424]'
                            : 'bg-[#221E43] text-[#EBE7F9] hover:bg-[#322C5B] shadow-[0_2px_0_#181424]'
                        }`}
                      >
                        <span className="font-cartoon text-xs sm:text-sm font-extrabold leading-none">
                          {lvl.id}
                        </span>
                        <span
                          className={`font-mono-num text-[10px] font-bold mt-0.5 ${
                            isActive ? 'text-[#181424]/80' : 'text-[#52E09A]'
                          }`}
                        >
                          {lvlDone}/{lvlLessons.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="relative flex-1 xl:max-w-sm">
              <Search className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  studioView === 'irregular_verbs'
                    ? 'Tìm động từ V1, V2, V3 hoặc nghĩa (VD: sent, written, gửi...)'
                    : studioView === 'cheat_sheet'
                    ? 'Tra cứu công thức, dấu hiệu (VD: had + V3, despite, should...)'
                    : 'Tìm chuyên đề (VD: bị động, đảo ngữ, if, thì...)'
                }
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#EAE5F5] dark:bg-[#323457] text-[#181424] dark:text-[#F2EFFA] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {studioView === 'irregular_verbs' ? (
            <section
              aria-label="Bảng tra cứu động từ bất quy tắc công sở"
              className="space-y-4"
            >
              {/* Banner + Pattern & Level Filters */}
              <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] p-4 shadow-[0_3px_0_#181424] space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <div className="text-xs font-extrabold text-[#85D7FF] flex items-center gap-1.5">
                      <SpellCheck2 className="w-4 h-4 shrink-0" />
                      <span>
                        Bảng {OFFICE_IRREGULAR_VERBS.length} Động từ Bất quy tắc Công sở Phổ biến nhất
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#EBE7F9] mt-0.5">
                      Phân nhóm theo 4 quy luật biến đổi (AAA · ABB · ABA · ABC) giúp nhớ nhanh để chia thì Quá khứ, Hoàn thành &amp; Bị động.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setHideVerbForms((prev) => !prev);
                      setRevealedVerbs({});
                    }}
                    className={`btn-game-3d min-h-[38px] px-3.5 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer ${
                      hideVerbForms
                        ? 'bg-[#FFCA58] text-[#181424]'
                        : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                  >
                    {hideVerbForms ? (
                      <>
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>Hiện lại V2 / V3</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Ẩn V2 / V3 để tự nhẩm</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2 border-t border-white/15">
                  {/* Pattern Filter Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setVerbPatternFilter('ALL');
                      }}
                      className={`min-h-[34px] px-3 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                        verbPatternFilter === 'ALL'
                          ? 'bg-[#85D7FF] text-[#112638]'
                          : 'bg-[#322C5B] text-[#EBE7F9] hover:bg-[#3F3872]'
                      }`}
                    >
                      Tất cả nhóm ({OFFICE_IRREGULAR_VERBS.length})
                    </button>
                    {(['AAA', 'ABB', 'ABA', 'ABC'] as IrregularPattern[]).map((pat) => {
                      const patCount = OFFICE_IRREGULAR_VERBS.filter((v) => v.pattern === pat).length;
                      const isActive = verbPatternFilter === pat;
                      return (
                        <button
                          key={pat}
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setVerbPatternFilter(pat);
                          }}
                          title={IRREGULAR_PATTERN_META[pat].ruleVi}
                          className={`min-h-[34px] px-3 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                            isActive
                              ? IRREGULAR_PATTERN_META[pat].badgeClass
                              : 'bg-[#2C2752] text-[#D6D0F0] hover:bg-[#3A346B]'
                          }`}
                        >
                          {IRREGULAR_PATTERN_META[pat].labelVi} ({patCount})
                        </button>
                      );
                    })}
                  </div>

                  {/* CEFR Level Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setVerbLevelFilter('ALL');
                      }}
                      className={`min-h-[34px] px-2.5 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                        verbLevelFilter === 'ALL'
                          ? 'bg-[#FFCA58] text-[#181424]'
                          : 'bg-[#322C5B] text-[#EBE7F9] hover:bg-[#3F3872]'
                      }`}
                    >
                      Mọi bậc
                    </button>
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setVerbLevelFilter(lvl.id);
                        }}
                        className={`min-h-[34px] px-2.5 rounded-lg border-2 border-[#181424] font-mono-num text-xs font-bold cursor-pointer transition-colors ${
                          verbLevelFilter === lvl.id
                            ? 'bg-[#FFCA58] text-[#181424]'
                            : 'bg-[#322C5B] text-[#EBE7F9] hover:bg-[#3F3872]'
                        }`}
                      >
                        {lvl.id}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Count & Reset Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-[#EBE7F9]">
                <span>
                  Đang hiển thị{' '}
                  <strong className="font-mono-num text-[#85D7FF]">
                    {filteredIrregularVerbs.length}
                  </strong>{' '}
                  / {OFFICE_IRREGULAR_VERBS.length} động từ
                  {verbPatternFilter !== 'ALL' && ` · ${IRREGULAR_PATTERN_META[verbPatternFilter].ruleVi}`}
                </span>
                {(verbPatternFilter !== 'ALL' || verbLevelFilter !== 'ALL' || normalizedSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setVerbPatternFilter('ALL');
                      setVerbLevelFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="underline hover:text-[#FFCA58] cursor-pointer"
                  >
                    Đặt lại bộ lọc
                  </button>
                )}
              </div>

              {filteredIrregularVerbs.length === 0 ? (
                <div className="rounded-2xl journal-inner-card p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                    Không tìm thấy động từ bất quy tắc nào khớp với từ khóa hoặc bộ lọc.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setVerbPatternFilter('ALL');
                      setVerbLevelFilter('ALL');
                      setSearchQuery('');
                    }}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                  >
                    Xem tất cả {OFFICE_IRREGULAR_VERBS.length} động từ
                  </button>
                </div>
              ) : (
                <>
                  {/* Desktop Tabular View */}
                  <div className="hidden md:block rounded-2xl bg-[#F6F1E5] dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#221E43] text-white text-xs font-extrabold border-b-[2.5px] border-[#181424]">
                            <th className="py-3 px-3.5 font-mono-num w-12 text-center">#</th>
                            <th className="py-3 px-3">Nguyên mẫu (V1)</th>
                            <th className="py-3 px-3">Quá khứ (V2)</th>
                            <th className="py-3 px-3">Phân từ 2 (V3)</th>
                            <th className="py-3 px-3">Nghĩa công sở</th>
                            <th className="py-3 px-3">Ví dụ văn phòng</th>
                            <th className="py-3 px-3.5 text-right w-32">Nghe / Chép</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#181424]/15 dark:divide-[#4E517A]">
                          {filteredIrregularVerbs.map((verb, idx) => {
                            const isRevealed = !hideVerbForms || Boolean(revealedVerbs[verb.v1]);
                            const isSpeakingForms = speakingVerbKey === `${verb.v1}_forms`;
                            const isSpeakingEx = speakingVerbKey === `${verb.v1}_ex`;
                            const isCopied = copiedVerbKey === verb.v1;

                            return (
                              <tr
                                key={verb.v1}
                                className="hover:bg-white/75 dark:hover:bg-[#2B2D4E] transition-colors align-top"
                              >
                                <td className="py-3 px-3.5 font-mono-num text-xs font-bold text-[#554F73] dark:text-[#ACA6CF] text-center">
                                  {idx + 1}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-mono-num text-sm font-extrabold text-[#181424] dark:text-[#F2EFFA]">
                                    {verb.v1}
                                  </div>
                                  <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] mt-0.5">
                                    {verb.levelId} · {verb.pattern}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  {isRevealed ? (
                                    <span className="font-mono-num text-sm font-extrabold text-[#4D468E] dark:text-[#FFCA58]">
                                      {verb.v2}
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedVerbs((prev) => ({ ...prev, [verb.v1]: true }))
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#221E43] text-[#FFCA58] text-xs font-bold cursor-pointer hover:brightness-110"
                                    >
                                      Xem V2
                                    </button>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  {isRevealed ? (
                                    <span className="font-mono-num text-sm font-extrabold text-[#167A4B] dark:text-[#52E09A]">
                                      {verb.v3}
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedVerbs((prev) => ({ ...prev, [verb.v1]: true }))
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#221E43] text-[#52E09A] text-xs font-bold cursor-pointer hover:brightness-110"
                                    >
                                      Xem V3
                                    </button>
                                  )}
                                </td>
                                <td className="py-3 px-3 text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] max-w-[200px]">
                                  {verb.meaningVi}
                                </td>
                                <td className="py-3 px-3 max-w-[300px]">
                                  <p className="text-xs font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                                    {verb.exampleEn}
                                  </p>
                                  <p className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5 leading-snug">
                                    {verb.exampleVi}
                                  </p>
                                </td>
                                <td className="py-3 px-3.5 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      title="Nghe V1 - V2 - V3"
                                      onClick={() => handleSpeakVerbForms(verb, false)}
                                      className={`w-8 h-8 rounded-lg border-2 border-[#181424] flex items-center justify-center cursor-pointer ${
                                        isSpeakingForms
                                          ? 'bg-[#45D68E] text-[#112A1E]'
                                          : 'bg-white dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#FFCA58]'
                                      }`}
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Nghe câu ví dụ"
                                      onClick={() => handleSpeakVerbForms(verb, true)}
                                      className={`h-8 px-2 rounded-lg border-2 border-[#181424] text-[11px] font-bold flex items-center justify-center cursor-pointer ${
                                        isSpeakingEx
                                          ? 'bg-[#45D68E] text-[#112A1E]'
                                          : 'bg-white dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#85D7FF]'
                                      }`}
                                    >
                                      Câu
                                    </button>
                                    <button
                                      type="button"
                                      title="Chép V1 - V2 - V3"
                                      onClick={() => handleCopyVerb(verb)}
                                      className="w-8 h-8 rounded-lg border-2 border-[#181424] bg-white dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#FFCA58] flex items-center justify-center cursor-pointer"
                                    >
                                      {isCopied ? (
                                        <Check className="w-3.5 h-3.5 text-[#167A4B]" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Compact Cards */}
                  <div className="md:hidden space-y-2.5">
                    {filteredIrregularVerbs.map((verb, idx) => {
                      const isRevealed = !hideVerbForms || Boolean(revealedVerbs[verb.v1]);
                      const isSpeakingForms = speakingVerbKey === `${verb.v1}_forms`;
                      return (
                        <article
                          key={verb.v1}
                          className="rounded-2xl bg-[#F6F1E5] dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
                                #{idx + 1} · {verb.levelId} · {verb.pattern}
                              </div>
                              <div className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                                {verb.meaningVi}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSpeakVerbForms(verb, false)}
                              className={`min-h-[34px] px-2.5 rounded-lg border-2 border-[#181424] text-xs font-bold flex items-center gap-1 cursor-pointer ${
                                isSpeakingForms
                                  ? 'bg-[#45D68E] text-[#112A1E]'
                                  : 'bg-white dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA]'
                              }`}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Đọc</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div className="rounded-xl bg-white dark:bg-[#1B1C33] border border-[#181424]/25 p-2">
                              <div className="text-[10px] font-bold text-[#554F73] dark:text-[#ACA6CF]">V1</div>
                              <div className="font-mono-num text-xs font-extrabold text-[#181424] dark:text-white mt-0.5">
                                {verb.v1}
                              </div>
                            </div>
                            <div className="rounded-xl bg-white dark:bg-[#1B1C33] border border-[#181424]/25 p-2">
                              <div className="text-[10px] font-bold text-[#554F73] dark:text-[#ACA6CF]">V2</div>
                              {isRevealed ? (
                                <div className="font-mono-num text-xs font-extrabold text-[#4D468E] dark:text-[#FFCA58] mt-0.5">
                                  {verb.v2}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedVerbs((prev) => ({ ...prev, [verb.v1]: true }))
                                  }
                                  className="text-[11px] font-bold text-[#4D468E] dark:text-[#FFCA58] underline mt-0.5 cursor-pointer"
                                >
                                  Mở
                                </button>
                              )}
                            </div>
                            <div className="rounded-xl bg-white dark:bg-[#1B1C33] border border-[#181424]/25 p-2">
                              <div className="text-[10px] font-bold text-[#554F73] dark:text-[#ACA6CF]">V3</div>
                              {isRevealed ? (
                                <div className="font-mono-num text-xs font-extrabold text-[#167A4B] dark:text-[#52E09A] mt-0.5">
                                  {verb.v3}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedVerbs((prev) => ({ ...prev, [verb.v1]: true }))
                                  }
                                  className="text-[11px] font-bold text-[#167A4B] dark:text-[#52E09A] underline mt-0.5 cursor-pointer"
                                >
                                  Mở
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-[#322C4A] dark:text-[#D6D0F0] pt-1 border-t border-[#181424]/15">
                            <p className="font-semibold text-[#181424] dark:text-[#F2EFFA]">{verb.exampleEn}</p>
                            <p className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5">{verb.exampleVi}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          ) : studioView === 'cheat_sheet' ? (
            <section
              aria-label="Bảng tra cứu công thức và tóm tắt ngữ pháp công sở"
              className="space-y-4"
            >
              {/* Quick Reference Banner + Filter Bar */}
              <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] p-4 shadow-[0_3px_0_#181424] space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#52E09A] flex items-center gap-1.5">
                      <BookMarked className="w-4 h-4 shrink-0" />
                      <span>Sổ tay Tra cứu Công thức &amp; Tóm tắt Ngữ pháp A1–C1</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#EBE7F9] mt-0.5">
                      Ôn nhanh công thức, dấu hiệu nhận biết và lỗi cần tránh trước khi làm bài tập.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setCheatCompact((c) => !c);
                    }}
                    className="btn-game-3d min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border-2 border-[#181424] text-white text-xs font-bold whitespace-nowrap self-start sm:self-auto cursor-pointer"
                  >
                    {cheatCompact ? 'Mở rộng Ví dụ & Lỗi sai' : 'Thu gọn Chỉ xem Công thức'}
                  </button>
                </div>

                {/* Level & Topic Group Filters */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2 border-t border-white/15">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setCheatLevelFilter('ALL');
                      }}
                      className={`min-h-[34px] px-3 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                        cheatLevelFilter === 'ALL'
                          ? 'bg-[#FFCA58] text-[#181424]'
                          : 'bg-[#322C5B] text-[#EBE7F9] hover:bg-[#3F3872]'
                      }`}
                    >
                      Tất cả bậc
                    </button>
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setCheatLevelFilter(lvl.id);
                        }}
                        className={`min-h-[34px] px-3 rounded-lg border-2 border-[#181424] font-mono-num text-xs font-bold cursor-pointer transition-colors ${
                          cheatLevelFilter === lvl.id
                            ? 'bg-[#FFCA58] text-[#181424]'
                            : 'bg-[#322C5B] text-[#EBE7F9] hover:bg-[#3F3872]'
                        }`}
                      >
                        {lvl.id}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {GRAMMAR_CATEGORY_TABS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setCheatCategory(cat.id);
                        }}
                        className={`min-h-[34px] px-3 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                          cheatCategory === cat.id
                            ? 'bg-[#52E09A] text-[#0E2419]'
                            : 'bg-[#2C2752] text-[#D6D0F0] hover:bg-[#3A346B]'
                        }`}
                      >
                        {cat.labelVi}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick Summary Count */}
              <div className="flex items-center justify-between px-1 text-xs font-bold text-[#EBE7F9]">
                <span>
                  Hiển thị <strong className="font-mono-num text-[#FFCA58]">{cheatSheetLessons.length}</strong> / {GRAMMAR_LESSONS.length} cấu trúc ngữ pháp
                </span>
                {(cheatLevelFilter !== 'ALL' || cheatCategory !== 'all' || normalizedSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCheatLevelFilter('ALL');
                      setCheatCategory('all');
                      setSearchQuery('');
                    }}
                    className="underline hover:text-[#FFCA58] cursor-pointer"
                  >
                    Đặt lại bộ lọc
                  </button>
                )}
              </div>

              {cheatSheetLessons.length === 0 ? (
                <div className="rounded-2xl journal-inner-card p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                    Không tìm thấy cấu trúc ngữ pháp nào khớp với bộ lọc hiện tại.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCheatLevelFilter('ALL');
                      setCheatCategory('all');
                      setSearchQuery('');
                    }}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                  >
                    Xem toàn bộ 25 công thức
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {cheatSheetLessons.map((lesson) => {
                    const isDone = completedSet.has(lesson.id);
                    const isCopied = copiedFormulaId === lesson.id;
                    const primaryExample = lesson.examples[0];
                    const isSpeakingCheat = speakingCheatId === lesson.id;

                    return (
                      <article
                        key={lesson.id}
                        className="rounded-2xl bg-[#F6F1E5] dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5">
                          {/* Clean Unboxed Metadata Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                                <span className="font-mono-num font-extrabold text-[#4D468E] dark:text-[#FFCA58]">
                                  {lesson.levelId} · Bài {lesson.orderInLevel}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{lesson.officeContextVi}</span>
                                {isDone && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#167A4B] dark:text-[#52E09A] font-extrabold">
                                      Đã đạt
                                    </span>
                                  </>
                                )}
                              </div>
                              <h3 className="font-cartoon text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug mt-0.5">
                                {lesson.titleVi}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopyFormula(lesson)}
                              title="Sao chép công thức"
                              className="min-h-[34px] px-2.5 rounded-lg border-2 border-[#181424] bg-white dark:bg-[#2E3054] hover:bg-[#FFCA58] text-[#181424] dark:text-[#F2EFFA] hover:text-[#181424] text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#167A4B]" />
                                  <span>Đã chép</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Chép</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Core Formula Box */}
                          <div className="rounded-xl bg-[#221E43] border-2 border-[#181424] px-3 py-2.5 space-y-1">
                            <div className="font-mono-num text-xs sm:text-sm font-extrabold text-[#FFCA58] leading-relaxed">
                              {lesson.formulaEn}
                            </div>
                            <p className="text-xs text-[#EBE7F9] leading-relaxed">
                              {lesson.formulaVi}
                            </p>
                          </div>

                          {/* Signal Words & Quick Rule */}
                          <div className="space-y-1 text-xs text-[#322C4A] dark:text-[#D6D0F0]">
                            <div>
                              <strong className="text-[#181424] dark:text-white">Cách dùng chính:</strong>{' '}
                              {lesson.whenToUseVi[0]}
                            </div>
                            {lesson.signalWords && lesson.signalWords.length > 0 && (
                              <div>
                                <strong className="text-[#181424] dark:text-white">Dấu hiệu:</strong>{' '}
                                <span className="font-mono-num font-bold text-[#4D468E] dark:text-[#85D7FF]">
                                  {lesson.signalWords.join(' · ')}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Expanded: Example + Mistake Fix */}
                          {!cheatCompact && (
                            <div className="pt-2 border-t border-[#181424]/15 dark:border-[#4E517A] space-y-2">
                              {primaryExample && (
                                <div className="rounded-xl bg-white dark:bg-[#1B1C33] border border-[#181424]/20 dark:border-[#4E517A] p-2.5 flex items-start justify-between gap-2">
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                                      {renderHighlightedSentence(primaryExample.en, primaryExample.highlight)}
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-[#554F73] dark:text-[#ACA6CF]">
                                      {primaryExample.vi}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeakCheatExample(lesson.id, primaryExample.en)}
                                    aria-label={`Nghe ví dụ bài ${lesson.titleVi}`}
                                    className={`w-8 h-8 rounded-lg border-2 border-[#181424] flex items-center justify-center shrink-0 cursor-pointer ${
                                      isSpeakingCheat
                                        ? 'bg-[#45D68E] text-[#112A1E]'
                                        : 'bg-[#F6F1E5] dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA]'
                                    }`}
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}

                              <div className="rounded-xl bg-white/80 dark:bg-[#1B1C33] border border-[#181424]/15 dark:border-[#4E517A] p-2.5 text-[11px] sm:text-xs space-y-1">
                                <div className="flex items-start gap-1.5 text-[#B42318] dark:text-[#FF958C]">
                                  <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span className="line-through">{lesson.commonMistake.wrongEn}</span>
                                </div>
                                <div className="flex items-start gap-1.5 text-[#167A4B] dark:text-[#6EE7B7] font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{lesson.commonMistake.rightEn}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Quick Jump Actions */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSelectLesson(lesson, 'study')}
                            className={`btn-game-3d min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                          >
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            <span>Học chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectLesson(lesson, 'practice')}
                            className={`btn-game-3d min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
                          >
                            <Play className="w-3.5 h-3.5 shrink-0" />
                            <span>Làm {lesson.exercises.length} câu</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Level Focus Banner */}
              {!normalizedSearch && (
                <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white shadow-[0_3px_0_#181424]">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#FFCA58]">
                      Bậc {selectedLevel} · {GRAMMAR_LEVEL_SUMMARY[selectedLevel].badgeVi}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#EBE7F9]">
                      Trọng tâm: {GRAMMAR_LEVEL_SUMMARY[selectedLevel].focusVi}
                    </p>
                  </div>
                  <div className="text-xs font-bold text-[#52E09A] whitespace-nowrap">
                    Hoàn thành &ge; 75% quiz: +35 XP &amp; Xu Rái cá
                  </div>
                </div>
              )}

              {/* Main 2-Column Grammar Studio */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Lesson List */}
            <aside className="lg:col-span-4 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-cartoon text-sm font-bold text-white uppercase tracking-wide">
                  {normalizedSearch
                    ? `Kết quả tìm kiếm (${visibleLessons.length})`
                    : `Danh sách bài học ${selectedLevel} (${visibleLessons.length} bài)`}
                </h2>
              </div>

              {visibleLessons.length === 0 ? (
                <div className="rounded-2xl journal-inner-card p-5 text-center space-y-2">
                  <p className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                    Không tìm thấy bài ngữ pháp khớp với “{searchQuery.trim()}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                  >
                    Xem tất cả bài {selectedLevel}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleLessons.map((lesson) => {
                    const isSelected = lesson.id === activeLesson.id;
                    const isDone = completedSet.has(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => handleSelectLesson(lesson)}
                        className={`w-full text-left rounded-2xl p-3 border-[2.5px] border-[#181424] transition-all cursor-pointer flex items-start gap-2.5 ${
                          isSelected
                            ? 'bg-[#FFCA58] text-[#181424] shadow-[0_4px_0_#181424] -translate-y-0.5'
                            : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-white dark:hover:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] shadow-[0_3px_0_#181424]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-xl border-2 border-[#181424] flex items-center justify-center font-mono-num text-xs font-extrabold shrink-0 ${
                            isDone
                              ? 'bg-[#45D68E] text-[#112A1E]'
                              : isSelected
                              ? 'bg-[#181424] text-[#FFCA58]'
                              : 'bg-[#4D468E] text-white'
                          }`}
                        >
                          {isDone ? (
                            <Check className="w-4 h-4 stroke-[3]" />
                          ) : (
                            `${lesson.levelId}${lesson.orderInLevel}`
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-cartoon text-sm font-bold leading-snug break-words">
                            {lesson.titleVi}
                          </div>
                          <div
                            className={`text-[11px] font-semibold mt-0.5 line-clamp-1 ${
                              isSelected
                                ? 'text-[#181424]/80'
                                : 'text-[#554F73] dark:text-[#ACA6CF]'
                            }`}
                          >
                            {lesson.officeContextVi}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* RIGHT: Active Grammar Lesson Stage */}
            <section className="lg:col-span-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeLesson.id}_${mode}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-[22px] journal-inner-card overflow-hidden"
                >
                  {/* Lesson Header with Office Otter Artwork */}
                  <div className="p-4 sm:p-5 bg-[#F6F1E5] dark:bg-[#22243E] border-b-[2.5px] border-[#181424] dark:border-[#4E517A] flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-40 aspect-[4/3] sm:aspect-auto sm:h-28 rounded-xl overflow-hidden border-[2.5px] border-[#181424] bg-white shadow-[0_3px_0_#181424] shrink-0">
                      {!brokenImg ? (
                        <img
                          src={activeLesson.imageUrl}
                          alt={`Minh họa rái cá công sở cho bài ${activeLesson.titleVi}`}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenImg(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#554F73] p-2 text-center">
                          {activeLesson.titleEn}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                          <span className="px-2 py-0.5 rounded-lg bg-[#4D468E] text-white border border-[#181424]">
                            {activeLesson.levelId} · Bài {activeLesson.orderInLevel}/5
                          </span>
                          <span className="text-[#554F73] dark:text-[#ACA6CF]">
                            {activeLesson.titleEn}
                          </span>
                          {completedSet.has(activeLesson.id) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#45D68E] text-[#112A1E] border border-[#181424]">
                              <Check className="w-3 h-3 stroke-[3]" />
                              Đã nắm vững
                            </span>
                          )}
                        </div>
                        <h2 className="font-cartoon text-xl sm:text-2xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug mt-1">
                          {activeLesson.titleVi}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] mt-1">
                          {activeLesson.summaryVi}
                        </p>
                      </div>

                      {/* Study / Practice Mode Switcher */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setMode('study');
                          }}
                          className={`btn-game-3d min-h-[40px] px-3 rounded-xl border-2 border-[#181424] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            mode === 'study'
                              ? 'bg-[#4D468E] text-white shadow-[0_3px_0_#181424]'
                              : 'bg-white dark:bg-[#2B2D4E] text-[#181424] dark:text-[#F2EFFA]'
                          }`}
                        >
                          <BookOpen className="w-4 h-4 shrink-0" />
                          <span>Lý thuyết &amp; Ví dụ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            audioEngine.stopSpeech();
                            setSpeakingIdx(null);
                            if (mode !== 'practice') {
                              resetPracticeState();
                              setMode('practice');
                            }
                          }}
                          className={`btn-game-3d min-h-[40px] px-3 rounded-xl border-2 border-[#181424] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            mode === 'practice'
                              ? 'bg-[#45D68E] text-[#112A1E] shadow-[0_3px_0_#181424]'
                              : 'bg-[#FFCA58] text-[#181424] shadow-[0_3px_0_#181424]'
                          }`}
                        >
                          <Play className="w-4 h-4 shrink-0" />
                          <span>Luyện tập ({activeLesson.exercises.length} câu)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* MODE 1: STUDY (FORMULA, USAGE, AUDIO EXAMPLES, MISTAKE FIXER) */}
                  {mode === 'study' && (
                    <div className="p-4 sm:p-5 space-y-5">
                      {/* Formula Box */}
                      <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] p-4 shadow-[0_4px_0_#181424] space-y-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#FFCA58]">
                          <Sparkles className="w-4 h-4 shrink-0" />
                          <span>Công thức chuẩn công sở</span>
                        </div>
                        <div className="font-mono-num text-sm sm:text-base font-extrabold text-white bg-white/10 border border-white/20 rounded-xl px-3.5 py-2.5 leading-relaxed">
                          {activeLesson.formulaEn}
                        </div>
                        <p className="text-xs sm:text-sm text-[#EBE7F9] font-medium leading-relaxed">
                          {activeLesson.formulaVi}
                        </p>
                      </div>

                      {/* When to Use + Signal Words */}
                      <div className="rounded-2xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424]/20 dark:border-[#4E517A] p-4 space-y-3">
                        <h3 className="font-cartoon text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                          Khi nào dùng trong công việc?
                        </h3>
                        <ul className="space-y-2">
                          {activeLesson.whenToUseVi.map((rule, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed"
                            >
                              <span className="w-5 h-5 rounded-md bg-[#45D68E] text-[#112A1E] border border-[#181424] font-mono-num text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                        {activeLesson.signalWords && activeLesson.signalWords.length > 0 && (
                          <div className="pt-2 border-t border-[#181424]/15 dark:border-[#4E517A] flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-extrabold uppercase text-[#554F73] dark:text-[#ACA6CF] mr-1">
                              Dấu hiệu hay gặp:
                            </span>
                            {activeLesson.signalWords.map((sw) => (
                              <span
                                key={sw}
                                className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#2E3054] border border-[#181424]/30 text-xs font-bold text-[#4D468E] dark:text-[#FFCA58]"
                              >
                                {sw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Audio Workplace Examples */}
                      <div className="space-y-2.5">
                        <h3 className="font-cartoon text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                          Ví dụ thực chiến tại văn phòng (Bấm để nghe phát âm)
                        </h3>
                        <div className="space-y-2.5">
                          {activeLesson.examples.map((ex, idx) => {
                            const isSpeaking = speakingIdx === idx;
                            return (
                              <div
                                key={idx}
                                className="rounded-2xl bg-white dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] p-3.5 shadow-[0_3px_0_#181424] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#4D468E] dark:text-[#52E09A]">
                                    {ex.contextVi}
                                  </div>
                                  <p className="text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-relaxed">
                                    {renderHighlightedSentence(ex.en, ex.highlight)}
                                  </p>
                                  <p className="text-xs sm:text-sm text-[#554F73] dark:text-[#C5BFE3]">
                                    {ex.vi}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleSpeakExample(ex.en, idx, 1.0)}
                                    className={`btn-game-3d min-h-[36px] px-3 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                      isSpeaking
                                        ? 'bg-[#45D68E] text-[#112A1E]'
                                        : 'bg-[#F6F1E5] dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5]'
                                    }`}
                                  >
                                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Nghe</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeakExample(ex.en, idx, 0.75)}
                                    className="btn-game-3d min-h-[36px] px-2.5 rounded-xl border-2 border-[#181424] bg-white dark:bg-[#2E3054] text-[11px] font-bold text-[#554F73] dark:text-[#D6D0F0] cursor-pointer"
                                  >
                                    0.75x
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Common Mistake vs Right Fix */}
                      <div className="rounded-2xl border-[2.5px] border-[#181424] overflow-hidden shadow-[0_3px_0_#181424]">
                        <div className="px-4 py-2 bg-[#181424] text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#FFCA58] shrink-0" />
                          <span>Lỗi hay gặp khi viết tiếng Anh công sở</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-[#181424]/20">
                          <div className="p-3.5 bg-[#FFF1F0] dark:bg-[#3A2229] space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#C93B31] dark:text-[#FF958C]">
                              <XCircle className="w-4 h-4 shrink-0" />
                              <span>Tránh viết sai</span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] line-through decoration-[#E54D42]/80 decoration-2">
                              {activeLesson.commonMistake.wrongEn}
                            </p>
                          </div>
                          <div className="p-3.5 bg-[#ECFDF5] dark:bg-[#1C382D] space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#167A4B] dark:text-[#6EE7B7]">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>Cách viết chuẩn</span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                              {activeLesson.commonMistake.rightEn}
                            </p>
                          </div>
                        </div>
                        <div className="px-4 py-2.5 bg-[#FFF9E6] dark:bg-[#292B48] border-t-2 border-[#181424]/15 text-xs sm:text-sm font-semibold text-[#322C4A] dark:text-[#E2DDF7]">
                          {activeLesson.commonMistake.noteVi}
                        </div>
                      </div>

                      {/* Pro Quick Tip */}
                      <div className="rounded-2xl bg-[#EDE9FE] dark:bg-[#292B48] border-2 border-[#181424] dark:border-[#4E517A] p-3.5 flex items-start gap-3">
                        <span className="w-8 h-8 rounded-xl bg-[#FFCA58] border-2 border-[#181424] flex items-center justify-center shrink-0">
                          <Lightbulb className="w-4 h-4 text-[#181424]" />
                        </span>
                        <div className="text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] leading-relaxed">
                          <strong className="font-extrabold">Mẹo nhớ nhanh:</strong>{' '}
                          {activeLesson.quickTipVi}
                        </div>
                      </div>

                      {/* INLINE INTERACTIVE EXERCISES RIGHT BELOW THE LESSON */}
                      <section
                        aria-label="Bài tập củng cố ngay sau bài học"
                        className="rounded-2xl border-[2.5px] border-[#181424] bg-[#F6F1E5] dark:bg-[#1E2038] shadow-[0_4px_0_#181424] overflow-hidden"
                      >
                        <div className="bg-[#221E43] px-4 py-3 border-b-[2.5px] border-[#181424] flex flex-wrap items-center justify-between gap-2.5 text-white">
                          <div className="flex items-center gap-2 min-w-0">
                            <ListChecks className="w-5 h-5 text-[#52E09A] shrink-0" />
                            <div>
                              <h3 className="font-cartoon text-sm sm:text-base font-bold leading-snug">
                                Bài tập Củng cố Ngay Sau Bài Học ({activeLesson.exercises.length} câu)
                              </h3>
                              <p className="text-[11px] sm:text-xs text-[#D6D0F0]">
                                Kết hợp Điền vào chỗ trống &amp; Trắc nghiệm · Đạt &ge; 75% để hoàn thành bài học
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num text-xs font-extrabold text-[#FFCA58] mr-1">
                              {Object.keys(activeInlineState.checkedByQ).length}/{activeLesson.exercises.length} câu
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playTap();
                                setModalVerbQuery('');
                                setShowVerbLookupModal(true);
                              }}
                              className="min-h-[32px] px-2.5 rounded-lg border-2 border-[#181424] bg-[#85D7FF] hover:bg-[#9CE0FF] text-[#112638] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <SpellCheck2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Bảng V2/V3</span>
                            </button>
                            {Object.keys(activeInlineState.checkedByQ).length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleResetInlinePractice(activeLesson.id)}
                                className="min-h-[32px] px-2.5 rounded-lg border-2 border-[#181424] bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                <span>Làm lại</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="p-3.5 sm:p-4 space-y-3.5">
                          {activeLesson.exercises.map((q, qIndex) => {
                            const checked = activeInlineState.checkedByQ[q.id];
                            const isFillBlank = q.kind === 'fill_blank' && q.sentenceEn.includes('______');
                            const expectedAnswer = q.options[q.correctIndex] ?? '';
                            const typedValue = activeInlineState.typedByQ[q.id] ?? '';
                            const showHints = Boolean(activeInlineState.showHintsByQ[q.id]);
                            const chosenOpt = activeInlineState.selectedOptByQ[q.id];
                            const sentenceParts = isFillBlank ? q.sentenceEn.split('______') : [];
                            const isSpeakingInline = speakingInlineQId === q.id;

                            return (
                              <div
                                key={q.id}
                                className="rounded-2xl bg-white dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] p-3.5 sm:p-4 shadow-[0_2px_0_#181424] space-y-3"
                              >
                                {/* Question Header */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 text-xs font-extrabold">
                                    <span
                                      className={`px-2 py-0.5 rounded-md border border-[#181424] font-mono-num ${
                                        checked
                                          ? checked.isCorrect
                                            ? 'bg-[#45D68E] text-[#112A1E]'
                                            : 'bg-[#FF8A80] text-[#3B0D0C]'
                                          : 'bg-[#221E43] text-[#FFCA58]'
                                      }`}
                                    >
                                      Câu {qIndex + 1}
                                    </span>
                                    <span className="text-[#4D468E] dark:text-[#85D7FF]">
                                      {isFillBlank
                                        ? 'Điền vào chỗ trống'
                                        : q.kind === 'error_fix'
                                        ? 'Trắc nghiệm · Sửa lỗi'
                                        : 'Trắc nghiệm · Chọn câu chuẩn'}
                                    </span>
                                  </div>

                                  {checked && (
                                    <span
                                      className={`text-xs font-extrabold inline-flex items-center gap-1 ${
                                        checked.isCorrect
                                          ? 'text-[#167A4B] dark:text-[#52E09A]'
                                          : 'text-[#B42318] dark:text-[#FF958C]'
                                      }`}
                                    >
                                      {checked.isCorrect ? (
                                        <>
                                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                                          <span>Chính xác!</span>
                                        </>
                                      ) : (
                                        <>
                                          <XCircle className="w-4 h-4 shrink-0" />
                                          <span>Chưa đúng</span>
                                        </>
                                      )}
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs sm:text-sm font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                                  {q.promptVi}
                                </p>

                                {/* TYPE A: INTERACTIVE FILL-IN-THE-BLANK */}
                                {isFillBlank ? (
                                  <div className="space-y-3">
                                    <div className="rounded-xl bg-[#F6F1E5] dark:bg-[#1B1C33] border-2 border-[#181424]/20 dark:border-[#4E517A] p-3 text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA] leading-loose">
                                      {sentenceParts.map((part, pIdx) => (
                                        <React.Fragment key={pIdx}>
                                          {part}
                                          {pIdx < sentenceParts.length - 1 && (
                                            <input
                                              type="text"
                                              disabled={Boolean(checked)}
                                              value={typedValue}
                                              onChange={(e) => handleUpdateInlineTyped(q.id, e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                  e.preventDefault();
                                                  handleCheckInlineFillBlank(q.id, expectedAnswer);
                                                }
                                              }}
                                              placeholder="nhập đáp án..."
                                              aria-label={`Điền vào chỗ trống câu ${qIndex + 1}`}
                                              className={`inline-block mx-1.5 px-2.5 py-0.5 rounded-lg border-2 font-mono-num text-xs sm:text-sm font-extrabold min-w-[140px] max-w-[240px] align-baseline focus:outline-none transition-colors ${
                                                checked
                                                  ? checked.isCorrect
                                                    ? 'bg-[#D6F9E6] border-[#167A4B] text-[#112A1E]'
                                                    : 'bg-[#FFE5E2] border-[#B42318] text-[#3B0D0C]'
                                                  : 'bg-white dark:bg-[#2E3054] border-[#181424] text-[#181424] dark:text-white focus:ring-2 focus:ring-[#FFCA58]'
                                              }`}
                                            />
                                          )}
                                        </React.Fragment>
                                      ))}
                                    </div>

                                    {!checked && (
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleInlineHints(q.id)}
                                          className="min-h-[34px] px-3 rounded-lg border-2 border-[#181424]/30 dark:border-[#4E517A] bg-[#F6F1E5] dark:bg-[#2E3054] hover:bg-[#EAE5F5] text-xs font-bold text-[#4D468E] dark:text-[#FFCA58] flex items-center gap-1.5 cursor-pointer"
                                        >
                                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                                          <span>{showHints ? 'Ẩn gợi ý từ' : 'Gợi ý 4 lựa chọn'}</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={!typedValue.trim()}
                                          onClick={() => handleCheckInlineFillBlank(q.id, expectedAnswer)}
                                          className={`btn-game-3d min-h-[38px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                                        >
                                          <Check className="w-4 h-4 shrink-0" />
                                          <span>Kiểm tra</span>
                                        </button>
                                      </div>
                                    )}

                                    {!checked && showHints && (
                                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                        <span className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] mr-1">
                                          Chọn nhanh để điền:
                                        </span>
                                        {q.options.map((opt, oIdx) => (
                                          <button
                                            key={oIdx}
                                            type="button"
                                            onClick={() => {
                                              audioEngine.playTap();
                                              handleUpdateInlineTyped(q.id, opt);
                                            }}
                                            className={`min-h-[32px] px-2.5 rounded-lg border-2 border-[#181424] text-xs font-bold cursor-pointer transition-colors ${
                                              normalizeGrammarInput(typedValue) === normalizeGrammarInput(opt)
                                                ? 'bg-[#FFCA58] text-[#181424]'
                                                : 'bg-[#F6F1E5] dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#FFCA58]/40'
                                            }`}
                                          >
                                            {opt}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  /* TYPE B: INTERACTIVE MULTIPLE-CHOICE */
                                  <div className="space-y-2.5">
                                    <div className="rounded-xl bg-[#F6F1E5] dark:bg-[#1B1C33] border-2 border-[#181424]/20 dark:border-[#4E517A] p-3 text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                                      {q.sentenceEn}
                                    </div>
                                    <div
                                      className={`grid grid-cols-1 gap-2 ${
                                        q.options.every((opt) => opt.length <= 36) ? 'sm:grid-cols-2' : ''
                                      }`}
                                    >
                                      {q.options.map((opt, optIdx) => {
                                        const isChosen = chosenOpt === optIdx;
                                        const isRightOpt = optIdx === q.correctIndex;
                                        let cls =
                                          'bg-[#F6F1E5] dark:bg-[#2B2D4E] hover:bg-[#EAE5F5] dark:hover:bg-[#353861] text-[#181424] dark:text-[#F2EFFA]';
                                        if (checked) {
                                          if (isRightOpt) {
                                            cls = 'bg-[#45D68E] text-[#112A1E]';
                                          } else if (isChosen) {
                                            cls = 'bg-[#FF8A80] text-[#3B0D0C]';
                                          } else {
                                            cls =
                                              'bg-[#F6F1E5]/60 dark:bg-[#2B2D4E]/60 text-[#554F73] dark:text-[#9690BA] opacity-75';
                                          }
                                        }
                                        return (
                                          <button
                                            key={optIdx}
                                            type="button"
                                            disabled={Boolean(checked)}
                                            onClick={() =>
                                              handleChooseInlineOption(q.id, optIdx, q.correctIndex)
                                            }
                                            className={`w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#181424] text-left text-xs sm:text-sm font-bold flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                                          >
                                            <span className="w-6 h-6 rounded-md bg-[#181424] text-white font-mono-num text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                              {String.fromCharCode(65 + optIdx)}
                                            </span>
                                            <span className="flex-1 leading-snug">{opt}</span>
                                            {checked && isRightOpt && (
                                              <CheckCircle2 className="w-4 h-4 text-[#112A1E] shrink-0" />
                                            )}
                                            {checked && isChosen && !isRightOpt && (
                                              <XCircle className="w-4 h-4 text-[#3B0D0C] shrink-0" />
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* Checked Explanation & Audio */}
                                {checked && (
                                  <div
                                    className={`rounded-xl border-2 border-[#181424]/40 p-3 text-xs sm:text-sm space-y-1.5 ${
                                      checked.isCorrect
                                        ? 'bg-[#D6F9E6] text-[#112A1E]'
                                        : 'bg-[#FFE5E2] text-[#3B0D0C]'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div>
                                        {!checked.isCorrect && isFillBlank && (
                                          <span>
                                            Đáp án đúng:{' '}
                                            <strong className="font-mono-num underline">
                                              {expectedAnswer}
                                            </strong>
                                          </span>
                                        )}
                                      </div>
                                      {isFillBlank && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSpeakInlineSentence(
                                              q.id,
                                              buildCompletedSentence(q.sentenceEn, expectedAnswer)
                                            )
                                          }
                                          className={`min-h-[28px] px-2.5 rounded-lg border border-[#181424] text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                            isSpeakingInline
                                              ? 'bg-[#45D68E] text-[#112A1E]'
                                              : 'bg-white text-[#181424]'
                                          }`}
                                        >
                                          <Volume2 className="w-3.5 h-3.5" />
                                          <span>Nghe câu đúng</span>
                                        </button>
                                      )}
                                    </div>
                                    <p className="font-semibold leading-relaxed">{q.explanationVi}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {/* Inline Completion Reward Card */}
                          {activeInlineState.reward && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`rounded-2xl border-[2.5px] border-[#181424] p-4 shadow-[0_3px_0_#181424] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                activeInlineState.reward.passed
                                  ? 'bg-[#D6F9E6] text-[#112A1E]'
                                  : 'bg-[#FFF9E6] text-[#181424]'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="font-cartoon text-base sm:text-lg font-bold">
                                  {activeInlineState.reward.passed
                                    ? 'Hoàn thành xuất sắc bài học!'
                                    : 'Đã xong lượt luyện! Ôn lại công thức để đạt từ 75% nhé.'}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                                  <span className="font-mono-num">
                                    Đúng {activeInlineState.reward.correct}/{activeInlineState.reward.total} ({activeInlineState.reward.percent}%)
                                  </span>
                                  <span>·</span>
                                  <span className="text-[#4D468E]">+{activeInlineState.reward.xpEarned} XP</span>
                                  {activeInlineState.reward.coinsEarned > 0 && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#9A5B00]">+{activeInlineState.reward.coinsEarned} Xu Rái cá</span>
                                    </>
                                  )}
                                  {activeInlineState.reward.newlyCompleted && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#167A4B]">Đã đánh dấu Hoàn thành!</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleResetInlinePractice(activeLesson.id)}
                                  className="btn-game-3d min-h-[38px] px-3.5 rounded-xl bg-white border-2 border-[#181424] text-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Làm lại</span>
                                </button>
                                {nextLessonInCatalog && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectLesson(nextLessonInCatalog, 'study')}
                                    className={`btn-game-3d min-h-[38px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
                                  >
                                    <span>Bài tiếp: {nextLessonInCatalog.levelId} #{nextLessonInCatalog.orderInLevel}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </section>

                      {/* Alternative Focus Quiz CTA */}
                      <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                          Muốn thi tập trung từng câu với phím tắt 1–4?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            audioEngine.stopSpeech();
                            setSpeakingIdx(null);
                            resetPracticeState();
                            setMode('practice');
                          }}
                          className={`btn-game-3d w-full sm:w-auto min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <Play className="w-4 h-4 shrink-0" />
                          <span>Mở chế độ Thi từng câu ({activeLesson.exercises.length} câu)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* MODE 2: INTERACTIVE 4-QUESTION PRACTICE QUIZ */}
                  {mode === 'practice' && !quizSummary && currentQuestion && (
                    <div className="p-4 sm:p-5 space-y-4">
                      {/* Progress bar + question kind + Quick Formula Peek Toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-1.5">
                          {activeLesson.exercises.map((q, idx) => (
                            <span
                              key={q.id}
                              className={`h-2.5 w-8 sm:w-10 rounded-full border-2 border-[#181424] transition-colors ${
                                idx < qIdx
                                  ? 'bg-[#45D68E]'
                                  : idx === qIdx
                                  ? 'bg-[#FFCA58]'
                                  : 'bg-[#E5E0F5] dark:bg-[#2B2D4E]'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-xs font-extrabold text-[#4D468E] dark:text-[#FFCA58]">
                            Câu {qIdx + 1}/{activeLesson.exercises.length} ·{' '}
                            {currentQuestion.kind === 'fill_blank'
                              ? 'Điền cấu trúc'
                              : currentQuestion.kind === 'error_fix'
                              ? 'Sửa lỗi ngữ pháp'
                              : 'Chọn câu chuẩn'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setShowPracticeFormulaPeek((v) => !v);
                            }}
                            aria-expanded={showPracticeFormulaPeek}
                            className={`min-h-[34px] px-3 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              showPracticeFormulaPeek
                                ? 'bg-[#FFCA58] text-[#181424]'
                                : 'bg-[#F6F1E5] dark:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5]'
                            }`}
                          >
                            <BookMarked className="w-3.5 h-3.5 shrink-0" />
                            <span>Công thức nhanh</span>
                            {showPracticeFormulaPeek ? (
                              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setModalVerbQuery('');
                              setShowVerbLookupModal(true);
                            }}
                            className="min-h-[34px] px-3 rounded-xl border-2 border-[#181424] bg-[#85D7FF] hover:bg-[#9CE0FF] text-[#112638] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <SpellCheck2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Bảng V2/V3</span>
                          </button>
                        </div>
                      </div>

                      {/* Collapsible Quick Formula Peek Drawer */}
                      <AnimatePresence initial={false}>
                        {showPracticeFormulaPeek && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.16 }}
                            className="overflow-hidden"
                          >
                            <div className="rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] p-3.5 text-white space-y-2 shadow-[0_3px_0_#181424]">
                              <div className="font-mono-num text-xs sm:text-sm font-extrabold text-[#FFCA58] leading-relaxed">
                                {activeLesson.formulaEn}
                              </div>
                              <p className="text-xs text-[#EBE7F9] leading-relaxed">
                                {activeLesson.formulaVi}
                              </p>
                              {activeLesson.signalWords && activeLesson.signalWords.length > 0 && (
                                <div className="text-[11px] text-[#52E09A] font-semibold">
                                  Dấu hiệu: {activeLesson.signalWords.join(' · ')}
                                </div>
                              )}
                              <div className="text-[11px] text-[#DDD8F5] pt-1 border-t border-white/15">
                                <strong className="text-[#FFCA58]">Mẹo:</strong> {activeLesson.quickTipVi}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Question Prompt Box */}
                      <div
                        className={`rounded-2xl ${theme.promptBoxBg} border-[3px] border-[#181424] p-4 sm:p-5 text-white shadow-[0_4px_0_#181424] space-y-2.5`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs sm:text-sm font-semibold text-[#EBE7F9]">
                            {currentQuestion.promptVi}
                          </p>
                          {currentQuestion.kind === 'fill_blank' && currentQuestion.sentenceEn.includes('______') && !submitted && (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playTap();
                                setPracticeUseTyping((v) => !v);
                              }}
                              className="min-h-[30px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold text-[#FFCA58] flex items-center gap-1 cursor-pointer"
                            >
                              <PenTool className="w-3 h-3 shrink-0" />
                              <span>{practiceUseTyping ? 'Đổi sang Chọn 4 đáp án' : 'Đổi sang Tự gõ điền từ'}</span>
                            </button>
                          )}
                        </div>

                        {currentQuestion.kind === 'fill_blank' && currentQuestion.sentenceEn.includes('______') && practiceUseTyping ? (
                          <div className="text-base sm:text-xl font-bold leading-loose">
                            {currentQuestion.sentenceEn.split('______').map((part, pIdx, arr) => (
                              <React.Fragment key={pIdx}>
                                {part}
                                {pIdx < arr.length - 1 && (
                                  <input
                                    type="text"
                                    disabled={submitted}
                                    value={practiceTypedBlank}
                                    onChange={(e) => setPracticeTypedBlank(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && !submitted) {
                                        e.preventDefault();
                                        handleCheckPracticeTypedBlank();
                                      }
                                    }}
                                    placeholder="gõ đáp án..."
                                    aria-label="Điền vào chỗ trống"
                                    className={`inline-block mx-1.5 px-3 py-0.5 rounded-lg border-2 font-mono-num text-sm sm:text-base font-extrabold min-w-[150px] max-w-[260px] focus:outline-none ${
                                      submitted
                                        ? selectedOpt === currentQuestion.correctIndex
                                          ? 'bg-[#D6F9E6] border-[#45D68E] text-[#112A1E]'
                                          : 'bg-[#FFE5E2] border-[#FF8A80] text-[#3B0D0C]'
                                        : 'bg-white border-[#181424] text-[#181424] focus:ring-2 focus:ring-[#FFCA58]'
                                    }`}
                                  />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        ) : (
                          <div className="text-base sm:text-xl font-bold leading-relaxed">
                            {renderBlankSentence(currentQuestion.sentenceEn)}
                          </div>
                        )}
                      </div>

                      {/* Typed Check CTA or 4 Answer Options */}
                      {currentQuestion.kind === 'fill_blank' && currentQuestion.sentenceEn.includes('______') && practiceUseTyping ? (
                        !submitted && (
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <span className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                              Nhấn Enter hoặc Kiểm tra để chấm điểm
                            </span>
                            <button
                              type="button"
                              disabled={!practiceTypedBlank.trim()}
                              onClick={handleCheckPracticeTypedBlank}
                              className={`btn-game-3d min-h-[44px] px-5 rounded-xl font-cartoon text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                            >
                              <Check className="w-4 h-4 shrink-0" />
                              <span>Kiểm tra đáp án</span>
                            </button>
                          </div>
                        )
                      ) : (
                        <div
                          className={`grid gap-2.5 ${
                            currentQuestion.options.length <= 4 &&
                            currentQuestion.options.every((o) => o.length <= 36)
                              ? 'grid-cols-1 sm:grid-cols-2'
                              : 'grid-cols-1'
                          }`}
                        >
                          {currentQuestion.options.map((opt, idx) => {
                            const isChosen = selectedOpt === idx;
                            const isCorrectOpt = idx === currentQuestion.correctIndex;
                            let styleClass =
                              'bg-white dark:bg-[#22243E] hover:bg-[#F6F1E5] dark:hover:bg-[#2E3054] text-[#181424] dark:text-[#F2EFFA]';
                            if (submitted) {
                              if (isCorrectOpt) {
                                styleClass = 'bg-[#45D68E] text-[#112A1E]';
                              } else if (isChosen) {
                                styleClass = 'bg-[#FF8A80] text-[#3B0D0C]';
                              } else {
                                styleClass =
                                  'bg-white/60 dark:bg-[#22243E]/60 text-[#554F73] dark:text-[#9690BA] opacity-70';
                              }
                            }
                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={submitted}
                                onClick={() => handleChooseOption(idx)}
                                className={`btn-game-3d w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] text-left flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                              >
                                <span className="w-7 h-7 rounded-lg bg-[#181424] text-white font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="text-sm sm:text-base font-bold leading-snug flex-1 min-w-0 break-words">
                                  {opt}
                                </span>
                                {submitted && isCorrectOpt && (
                                  <CheckCircle2 className="w-5 h-5 text-[#112A1E] shrink-0" />
                                )}
                                {submitted && isChosen && !isCorrectOpt && (
                                  <XCircle className="w-5 h-5 text-[#3B0D0C] shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Sticky Explanation & Next Button */}
                      {submitted && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`sticky bottom-3 z-20 rounded-2xl border-[2.5px] border-[#181424] p-3.5 sm:p-4 shadow-[0_4px_18px_rgba(12,10,24,0.28)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            selectedOpt === currentQuestion.correctIndex
                              ? 'bg-[#D6F9E6] text-[#112A1E]'
                              : 'bg-[#FFE5E2] text-[#3B0D0C]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            {selectedOpt === currentQuestion.correctIndex ? (
                              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            )}
                            <div className="space-y-0.5 text-xs sm:text-sm min-w-0">
                              <div className="font-extrabold">
                                {selectedOpt === currentQuestion.correctIndex
                                  ? 'Chính xác tuyệt đối!'
                                  : 'Chưa đúng rồi — xem giải thích nhanh nhé:'}
                              </div>
                              {selectedOpt !== currentQuestion.correctIndex && currentQuestion.kind === 'fill_blank' && practiceUseTyping && (
                                <div className="font-bold">
                                  Đáp án đúng:{' '}
                                  <span className="font-mono-num underline">
                                    {currentQuestion.options[currentQuestion.correctIndex]}
                                  </span>
                                </div>
                              )}
                              <p className="font-semibold leading-snug">
                                {currentQuestion.explanationVi}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleNextQuestion}
                            className={`btn-game-3d min-h-[44px] px-5 rounded-xl font-cartoon text-sm font-bold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
                              selectedOpt === currentQuestion.correctIndex
                                ? theme.btnPrimary
                                : 'bg-[#FFCA58] hover:bg-[#FFD678] text-[#181424] border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424]'
                            }`}
                          >
                            <span>
                              {qIdx + 1 < activeLesson.exercises.length
                                ? 'Câu tiếp theo'
                                : 'Xem kết quả bài học'}
                            </span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* MODE 2 SUMMARY */}
                  {mode === 'practice' && quizSummary && (
                    <div className="p-5 sm:p-6 text-center space-y-5">
                      <div
                        className={`w-16 h-16 mx-auto rounded-2xl border-[3px] border-[#181424] shadow-[0_4px_0_#181424] flex items-center justify-center ${
                          quizSummary.passed ? 'bg-[#45D68E] text-[#112A1E]' : 'bg-[#FFCA58] text-[#181424]'
                        }`}
                      >
                        {quizSummary.passed ? (
                          <GraduationCap className="w-8 h-8" />
                        ) : (
                          <RotateCcw className="w-8 h-8" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-cartoon text-2xl font-bold text-[#181424] dark:text-[#F2EFFA]">
                          {quizSummary.passed
                            ? 'Xuất sắc! Bạn đã nắm vững chuyên đề này!'
                            : 'Gần đạt rồi! Xem lại công thức và thử lại nhé!'}
                        </h3>
                        <p className="text-sm font-semibold text-[#554F73] dark:text-[#C5BFE3]">
                          Đúng{' '}
                          <strong className="font-mono-num text-[#181424] dark:text-white">
                            {quizSummary.correct}/{quizSummary.total}
                          </strong>{' '}
                          câu ({quizSummary.percent}%) · Chuẩn đạt &ge; 75%
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <div className="px-4 py-2 rounded-xl bg-[#4D468E] text-white border-2 border-[#181424] shadow-[0_3px_0_#181424] font-mono-num text-sm font-extrabold">
                          +{quizSummary.xpEarned} XP
                        </div>
                        {quizSummary.coinsEarned > 0 && (
                          <div className="px-4 py-2 rounded-xl bg-[#FFCA58] text-[#181424] border-2 border-[#181424] shadow-[0_3px_0_#181424] font-mono-num text-sm font-extrabold flex items-center gap-1.5">
                            <Coins className="w-4 h-4 shrink-0" />
                            <span>+{quizSummary.coinsEarned} Xu Rái cá</span>
                          </div>
                        )}
                        {quizSummary.newlyCompleted && (
                          <div className="px-4 py-2 rounded-xl bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] shadow-[0_3px_0_#181424] text-sm font-extrabold">
                            Đã mở dấu Hoàn thành!
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setMode('study');
                            resetPracticeState();
                          }}
                          className={`btn-game-3d min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <BookOpen className="w-4 h-4 shrink-0" />
                          <span>Ôn lại công thức</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            resetPracticeState();
                          }}
                          className={`btn-game-3d min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <RotateCcw className="w-4 h-4 shrink-0" />
                          <span>Làm lại bài tập</span>
                        </button>
                        {nextLessonInCatalog && (
                          <button
                            type="button"
                            onClick={() => handleSelectLesson(nextLessonInCatalog)}
                            className={`btn-game-3d min-h-[44px] px-5 rounded-xl font-cartoon text-sm font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
                          >
                            <span>Bài tiếp: {nextLessonInCatalog.levelId} · #{nextLessonInCatalog.orderInLevel}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </section>
          </div>
            </>
          )}
        </div>
      </main>

      {/* Quick In-Quiz Irregular Verb Lookup Modal */}
      <AnimatePresence>
        {showVerbLookupModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowVerbLookupModal(false)}
            className="fixed inset-0 z-50 bg-[#141126]/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Tra cứu nhanh Động từ Bất quy tắc"
              className="w-full max-w-2xl max-h-[82dvh] rounded-[24px] bg-[#F6F1E5] dark:bg-[#22243E] border-[3px] border-[#181424] shadow-[0_8px_0_#181424] flex flex-col overflow-hidden"
            >
              <div className="bg-[#221E43] px-4 py-3.5 border-b-[2.5px] border-[#181424] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-white min-w-0">
                  <SpellCheck2 className="w-5 h-5 text-[#85D7FF] shrink-0" />
                  <h3 className="font-cartoon text-base sm:text-lg font-bold truncate">
                    Tra nhanh V1 – V2 – V3 ({OFFICE_IRREGULAR_VERBS.length} động từ)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVerbLookupModal(false)}
                  aria-label="Đóng bảng tra cứu"
                  className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border-2 border-[#181424] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 border-b border-[#181424]/15 dark:border-[#4E517A]">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={modalVerbQuery}
                    onChange={(e) => setModalVerbQuery(e.target.value)}
                    placeholder="Gõ động từ hoặc nghĩa (VD: write, written, gửi, undertake...)"
                    className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424] dark:border-[#4E517A] text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] focus:outline-none focus:ring-2 focus:ring-[#85D7FF]"
                  />
                  {modalVerbQuery && (
                    <button
                      type="button"
                      onClick={() => setModalVerbQuery('')}
                      aria-label="Xóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#EAE5F5] dark:bg-[#323457] text-[#181424] dark:text-[#F2EFFA] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
                {modalFilteredVerbs.length === 0 ? (
                  <p className="text-center py-8 text-xs sm:text-sm font-bold text-[#554F73] dark:text-[#ACA6CF]">
                    Không thấy động từ khớp với “{modalVerbQuery}”.
                  </p>
                ) : (
                  modalFilteredVerbs.map((verb) => (
                    <div
                      key={verb.v1}
                      className="rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424]/20 dark:border-[#4E517A] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num text-xs sm:text-sm font-extrabold flex flex-wrap items-center gap-1.5">
                          <span className="text-[#181424] dark:text-white">{verb.v1}</span>
                          <span className="text-[#554F73]/50 dark:text-[#ACA6CF]/50">&rarr;</span>
                          <span className="text-[#4D468E] dark:text-[#FFCA58]">{verb.v2}</span>
                          <span className="text-[#554F73]/50 dark:text-[#ACA6CF]/50">&rarr;</span>
                          <span className="text-[#167A4B] dark:text-[#52E09A]">{verb.v3}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF] mt-0.5">
                          {verb.meaningVi}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSpeakVerbForms(verb, false)}
                        className="min-h-[32px] px-2.5 rounded-lg border-2 border-[#181424] bg-[#F6F1E5] dark:bg-[#2E3054] hover:bg-[#FFCA58] text-[#181424] dark:text-[#F2EFFA] hover:text-[#181424] text-xs font-bold flex items-center gap-1 self-start sm:self-auto shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
