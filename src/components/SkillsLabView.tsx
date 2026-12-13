import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Eye,
  Headphones,
  Highlighter,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../data/curriculum';
import { SHADOWING_DRILLS } from '../data/shadowingScripts';
import {
  getListeningLabsByLevel,
  getReadingLabsByLevel,
  getTotalSkillStudioCount,
  getWritingLabsByLevel,
  ListeningStudioLab,
  ReadingCollectionId,
  ReadingStudioGlossary,
  ReadingStudioLab,
  WritingStudioLab,
} from '../data/skillsStudioData';
import { LevelId, MistakeRecord, PlayerProgress, SkillType } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { CartoonArrowIcon, DuckCoinIcon } from './LobbyMascots';
import { ShadowingWorkspace } from './ShadowingStudioView';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';

export type StudioSkillTab = 'listening' | 'speaking' | 'reading' | 'writing';

interface SkillsLabViewProps {
  progress: PlayerProgress;
  initialLevel: LevelId;
  initialSkill?: StudioSkillTab;
  initialTopicId?: string;
  onBack: () => void;
  onToggleMute: () => void;
  onSaveWordToSrs: (wordId: string) => boolean;
  onRecordMistake: (
    record: Omit<MistakeRecord, 'wrongCount' | 'masteredStreak' | 'lastWrongIso' | 'nextReviewIso'>
  ) => void;
  onCompleteLab: (params: {
    labId: string;
    levelId: LevelId;
    skill: SkillType;
    scorePercent: number;
    durationSec: number;
  }) => { xpEarned: number; coinsEarned: number; newlyCompleted: boolean };
  onCompleteShadowingDrill: (drillId: string, scorePercent: number) => { xpEarned: number };
}

const SPEEDS = [0.8, 1.0, 1.15] as const;

function normalizeAnswerText(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[.,!?;:"'()$%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const NUMBER_EQUIV: Record<string, string[]> = {
  '10:00': ['10', 'ten', 'ten o clock', '10 o clock', '10 00', '10am'],
  eight: ['8'],
  four: ['4'],
  thirty: ['30'],
  'ten thousand': ['10000', '10 000', '10k'],
  'two-year': ['2 year', 'two year', '2 years', 'two years'],
  'five percent': ['5', '5 percent', 'five'],
  '18-minute': ['18', '18 minute', '18 minutes', 'eighteen', 'eighteen minutes'],
  'ninety seconds': ['90', '90s', '90 seconds', 'ninety'],
  'sixty percent': ['60', '60 percent', 'sixty'],
  'eleven months': ['11', '11 months', 'eleven'],
  'one hour': ['1', '1 hour', '1h', 'one'],
};

function matchListeningNote(actual: string, expected: string): boolean {
  const normActual = normalizeAnswerText(actual);
  const normExpected = normalizeAnswerText(expected);
  if (!normActual) return false;
  if (normActual === normExpected || normActual.includes(normExpected)) return true;

  const alts = NUMBER_EQUIV[expected.toLowerCase()] ?? NUMBER_EQUIV[normExpected];
  if (alts) {
    return alts.some((alt) => normActual === normalizeAnswerText(alt));
  }
  return false;
}

export const SkillsLabView: React.FC<SkillsLabViewProps> = ({
  progress,
  initialLevel,
  initialSkill = 'listening',
  initialTopicId,
  onBack,
  onToggleMute,
  onSaveWordToSrs,
  onRecordMistake,
  onCompleteLab,
  onCompleteShadowingDrill,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];

  const [selectedLevel, setSelectedLevel] = useState<LevelId>(initialLevel);
  const [activeSkill, setActiveSkill] = useState<StudioSkillTab>(initialSkill);
  const [readingCollectionFilter, setReadingCollectionFilter] = useState<'all' | ReadingCollectionId>('all');
  const [readingPickerOpen, setReadingPickerOpen] = useState(true);

  const allReadingLabsForLevel = useMemo(() => getReadingLabsByLevel(selectedLevel), [selectedLevel]);
  const readingLabs = useMemo(() => {
    if (readingCollectionFilter === 'all') return allReadingLabsForLevel;
    return allReadingLabsForLevel.filter((lab) => (lab.collectionId ?? 'office') === readingCollectionFilter);
  }, [allReadingLabsForLevel, readingCollectionFilter]);

  const availableReadingCollections = useMemo(() => {
    const counts: Partial<Record<ReadingCollectionId, number>> = {};
    allReadingLabsForLevel.forEach((lab) => {
      const col = lab.collectionId ?? 'office';
      counts[col] = (counts[col] ?? 0) + 1;
    });
    const order: { id: ReadingCollectionId; label: string }[] = [
      { id: 're1', label: 'Reading Explorer 1' },
      { id: 're2', label: 'Reading Explorer 2' },
      { id: 're3', label: 'Reading Explorer 3' },
      { id: 're4', label: 'Reading Explorer 4' },
      { id: 'office', label: 'Công sở' },
    ];
    return order
      .filter((item) => (counts[item.id] ?? 0) > 0)
      .map((item) => ({ ...item, count: counts[item.id] ?? 0 }));
  }, [allReadingLabsForLevel]);

  const listeningLabs = useMemo(() => getListeningLabsByLevel(selectedLevel), [selectedLevel]);
  const writingLabs = useMemo(() => getWritingLabsByLevel(selectedLevel), [selectedLevel]);
  const shadowedCount = (progress.shadowedPhraseIds ?? []).length;

  const [selectedLabIdx, setSelectedLabIdx] = useState(0);
  const completedSet = useMemo(
    () => new Set(progress.completedSkillStudioIds ?? []),
    [progress.completedSkillStudioIds]
  );

  // Reading state
  const [highlighterOn, setHighlighterOn] = useState(false);
  const [highlightedParas, setHighlightedParas] = useState<number[]>([]);
  const [selectedReadingAnswers, setSelectedReadingAnswers] = useState<Record<string, number>>({});
  const [readingSubmitted, setReadingSubmitted] = useState(false);
  const [readingSeconds, setReadingSeconds] = useState(0);
  const [readingTimerActive, setReadingTimerActive] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<ReadingStudioGlossary | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Listening state
  const [listeningSpeed, setListeningSpeed] = useState<number>(1.0);
  const [activeDialogueLine, setActiveDialogueLine] = useState<number>(-1);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [dictationInput, setDictationInput] = useState('');
  const [listeningMcqChoice, setListeningMcqChoice] = useState<number | null>(null);
  const [listeningSubmitted, setListeningSubmitted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Writing state
  const [composerText, setComposerText] = useState('');
  const [showFrame, setShowFrame] = useState(false);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [upgradeText, setUpgradeText] = useState('');
  const [errorFixText, setErrorFixText] = useState('');
  const [writingSubmitted, setWritingSubmitted] = useState(false);

  // Completion reward banner
  const [labReward, setLabReward] = useState<{
    scorePercent: number;
    xpEarned: number;
    coinsEarned: number;
  } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const prevWritingMilestonesRef = useRef<{
    hitCount: number;
    lengthOk: boolean;
    upgradePassed: boolean;
    fixPassed: boolean;
  }>({ hitCount: 0, lengthOk: false, upgradePassed: false, fixPassed: false });

  const currentReading: ReadingStudioLab | undefined = readingLabs[selectedLabIdx] ?? readingLabs[0];
  const currentListening: ListeningStudioLab | undefined =
    listeningLabs[selectedLabIdx] ?? listeningLabs[0];
  const currentWriting: WritingStudioLab | undefined = writingLabs[selectedLabIdx] ?? writingLabs[0];

  const resetLabLocalState = () => {
    audioEngine.stopSpeech();
    setHighlightedParas([]);
    setSelectedReadingAnswers({});
    setReadingSubmitted(false);
    setReadingSeconds(0);
    setReadingTimerActive(activeSkill === 'reading');
    setActiveGlossary(null);
    setSavedNotice(null);

    setActiveDialogueLine(-1);
    setNoteInputs({});
    setDictationInput('');
    setListeningMcqChoice(null);
    setListeningSubmitted(false);
    setShowTranscript(false);

    setComposerText('');
    setShowFrame(false);
    setShowModelAnswer(false);
    setUpgradeText('');
    setErrorFixText('');
    setWritingSubmitted(false);

    setLabReward(null);
    startedAtRef.current = Date.now();
    prevWritingMilestonesRef.current = {
      hitCount: 0,
      lengthOk: false,
      upgradePassed: false,
      fixPassed: false,
    };
  };

  useEffect(() => {
    setReadingCollectionFilter('all');
    setSelectedLabIdx(0);
    resetLabLocalState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLevel, activeSkill]);

  useEffect(() => {
    setSelectedLabIdx(0);
    resetLabLocalState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readingCollectionFilter]);

  useEffect(() => {
    resetLabLocalState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLabIdx]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!readingTimerActive || readingSubmitted || activeSkill !== 'reading') return;
    const timer = window.setInterval(() => {
      setReadingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [readingTimerActive, readingSubmitted, activeSkill]);

  const handleSaveGlossaryToSrs = (g: ReadingStudioGlossary) => {
    audioEngine.playCorrect(1);
    const added = onSaveWordToSrs(g.id);
    setSavedNotice(
      added
        ? `Đã thêm "${g.term}" vào lịch ôn SRS!`
        : `"${g.term}" đã có sẵn trong sổ SRS.`
    );
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const renderParagraphWithGlossary = (
    para: string,
    glossary: ReadingStudioGlossary[]
  ) => {
    if (!glossary.length) return <span>{para}</span>;
    const pattern = new RegExp(
      `(${glossary.map((g) => g.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
      'gi'
    );
    const parts = para.split(pattern);
    return parts.map((part, idx) => {
      const hit = glossary.find((g) => g.term.toLowerCase() === part.toLowerCase());
      if (!hit) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            audioEngine.playTap();
            setActiveGlossary(hit);
            audioEngine.speakEnglish(hit.term, 0.95);
          }}
          className="inline border-b-2 border-[#181424] dark:border-[#FFCA58] bg-[#FFE380] dark:bg-[#FFCA58]/30 hover:bg-[#FFCA58] px-1 rounded font-bold text-[#181424] dark:text-white cursor-pointer"
        >
          {part}
        </button>
      );
    });
  };

  const handleSubmitReading = () => {
    if (!currentReading || readingSubmitted) return;
    let correctCount = 0;
    currentReading.questions.forEach((q) => {
      const chosen = selectedReadingAnswers[q.id];
      const ok = chosen === q.correctIndex;
      if (ok) {
        correctCount += 1;
      } else {
        onRecordMistake({
          id: `studio_${currentReading.id}_${q.id}`,
          skill: 'reading',
          levelId: currentReading.levelId,
          titleVi: currentReading.titleVi,
          promptVi: q.promptVi,
          questionEn: q.questionEn,
          answerText: q.options[q.correctIndex] ?? '',
          explanationVi: q.explanationVi,
        });
      }
    });

    const scorePercent = Math.round(
      (correctCount / Math.max(1, currentReading.questions.length)) * 100
    );
    setReadingSubmitted(true);
    setReadingTimerActive(false);

    const durationSec = Math.max(25, Math.round((Date.now() - startedAtRef.current) / 1000));
    const reward = onCompleteLab({
      labId: currentReading.id,
      levelId: currentReading.levelId,
      skill: 'reading',
      scorePercent,
      durationSec,
    });
    setLabReward({ scorePercent, xpEarned: reward.xpEarned, coinsEarned: reward.coinsEarned });
    if (scorePercent >= 70) {
      audioEngine.playVictory(true);
    } else {
      audioEngine.playWrong();
    }
  };

  const handleSubmitListening = () => {
    if (!currentListening || listeningSubmitted) return;
    let hits = 0;
    const total = currentListening.noteTasks.length + 2;

    currentListening.noteTasks.forEach((nt) => {
      const ok = matchListeningNote(noteInputs[nt.id] ?? '', nt.answer);
      if (ok) hits += 1;
    });

    const dictOk =
      normalizeAnswerText(dictationInput) ===
      normalizeAnswerText(currentListening.dictationTask.missingPhrase);
    if (dictOk) {
      hits += 1;
    } else {
      onRecordMistake({
        id: `studio_${currentListening.id}_dict`,
        skill: 'listening',
        levelId: currentListening.levelId,
        titleVi: currentListening.titleVi,
        promptVi: 'Nghe chép chính tả từ còn thiếu:',
        questionEn: currentListening.dictationTask.templateEn,
        answerText: currentListening.dictationTask.missingPhrase,
        explanationVi: currentListening.dictationTask.hintVi,
      });
    }

    const mcqOk = listeningMcqChoice === currentListening.mcqTask.correctIndex;
    if (mcqOk) {
      hits += 1;
    } else {
      onRecordMistake({
        id: `studio_${currentListening.id}_mcq`,
        skill: 'listening',
        levelId: currentListening.levelId,
        titleVi: currentListening.titleVi,
        promptVi: currentListening.mcqTask.promptVi,
        questionEn: currentListening.mcqTask.questionEn,
        answerText: currentListening.mcqTask.options[currentListening.mcqTask.correctIndex] ?? '',
        explanationVi: currentListening.mcqTask.explanationVi,
      });
    }

    const scorePercent = Math.round((hits / total) * 100);
    setListeningSubmitted(true);
    setShowTranscript(true);

    const durationSec = Math.max(30, Math.round((Date.now() - startedAtRef.current) / 1000));
    const reward = onCompleteLab({
      labId: currentListening.id,
      levelId: currentListening.levelId,
      skill: 'listening',
      scorePercent,
      durationSec,
    });
    setLabReward({ scorePercent, xpEarned: reward.xpEarned, coinsEarned: reward.coinsEarned });
    if (scorePercent >= 70) {
      audioEngine.playVictory(true);
    } else {
      audioEngine.playWrong();
    }
  };

  // Live Writing Metrics & Rule-based Rubric Evaluator
  const writingEval = useMemo(() => {
    if (!currentWriting) return null;
    const text = composerText.trim();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const lowerText = text.toLowerCase();

    const keywordHits = currentWriting.composer.requiredKeywords.map((kw) => ({
      keyword: kw,
      hit: lowerText.includes(kw.toLowerCase()),
    }));
    const hitCount = keywordHits.filter((k) => k.hit).length;

    const hasGreeting = /^(dear|hi|hello|good morning|good afternoon|executive summary)/i.test(
      text
    );
    const hasSignoff = /(regards|sincerely|best|thank you|thanks|respectfully)/i.test(text);
    const hasPunctuation = /[.!?]$/.test(text);

    // Sub-scores
    const composerKeywordRatio =
      hitCount / Math.max(1, currentWriting.composer.requiredKeywords.length);
    const lengthOk = wordCount >= currentWriting.composer.minWords;
    const composerScore = Math.round(
      composerKeywordRatio * 50 +
        (lengthOk ? 25 : Math.round((wordCount / currentWriting.composer.minWords) * 25)) +
        (hasGreeting ? 10 : 0) +
        (hasSignoff ? 10 : 0) +
        (hasPunctuation ? 5 : 0)
    );

    const upgradeLower = upgradeText.toLowerCase();
    const upgradeHits = currentWriting.registerUpgrade.targetMarkers.filter((m) =>
      upgradeLower.includes(m.toLowerCase())
    ).length;
    const upgradePassed =
      upgradeHits >= Math.max(1, currentWriting.registerUpgrade.targetMarkers.length - 1) ||
      (upgradeText.trim().split(/\s+/).length >= 8 && upgradeHits >= 1);

    const fixNorm = normalizeAnswerText(errorFixText);
    const fixHits = currentWriting.errorFix.correctedKeywords.filter((k) =>
      fixNorm.includes(normalizeAnswerText(k))
    ).length;
    const fixPassed = fixHits === currentWriting.errorFix.correctedKeywords.length;

    return {
      wordCount,
      keywordHits,
      hitCount,
      hasGreeting,
      hasSignoff,
      hasPunctuation,
      lengthOk,
      composerScore: Math.min(100, composerScore),
      upgradePassed,
      fixPassed,
    };
  }, [currentWriting, composerText, upgradeText, errorFixText]);

  const handleWritingFieldChange = (
    prevValue: string,
    nextValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    if (nextValue.length > prevValue.length) {
      audioEngine.playWritingKeyPop(nextValue.slice(-1));
    } else if (nextValue.length < prevValue.length) {
      audioEngine.playWritingBackspace();
    }
    setter(nextValue);
  };

  useEffect(() => {
    if (activeSkill !== 'writing' || !writingEval || writingSubmitted) return;
    const prev = prevWritingMilestonesRef.current;

    if (writingEval.hitCount > prev.hitCount) {
      audioEngine.playWritingMilestone('keyword');
    } else if (!prev.lengthOk && writingEval.lengthOk) {
      audioEngine.playWritingMilestone('word_goal');
    } else if (!prev.upgradePassed && writingEval.upgradePassed) {
      audioEngine.playWritingMilestone('keyword');
    } else if (!prev.fixPassed && writingEval.fixPassed) {
      audioEngine.playWritingMilestone('keyword');
    }

    prevWritingMilestonesRef.current = {
      hitCount: writingEval.hitCount,
      lengthOk: writingEval.lengthOk,
      upgradePassed: writingEval.upgradePassed,
      fixPassed: writingEval.fixPassed,
    };
  }, [activeSkill, writingEval, writingSubmitted]);

  const handleSubmitWriting = () => {
    if (!currentWriting || !writingEval || writingSubmitted) return;
    setWritingSubmitted(true);
    setShowModelAnswer(true);

    if (!writingEval.fixPassed) {
      onRecordMistake({
        id: `studio_${currentWriting.id}_fix`,
        skill: 'writing',
        levelId: currentWriting.levelId,
        titleVi: currentWriting.titleVi,
        promptVi: currentWriting.errorFix.contextVi,
        questionEn: currentWriting.errorFix.faultyEn,
        answerText: currentWriting.errorFix.modelFixedEn,
        explanationVi: currentWriting.errorFix.explanationVi,
      });
    }

    const totalScore = Math.round(
      writingEval.composerScore * 0.6 +
        (writingEval.upgradePassed ? 20 : 0) +
        (writingEval.fixPassed ? 20 : 0)
    );
    const durationSec = Math.max(40, Math.round((Date.now() - startedAtRef.current) / 1000));
    const reward = onCompleteLab({
      labId: currentWriting.id,
      levelId: currentWriting.levelId,
      skill: 'writing',
      scorePercent: totalScore,
      durationSec,
    });
    setLabReward({ scorePercent: totalScore, xpEarned: reward.xpEarned, coinsEarned: reward.coinsEarned });
    if (totalScore >= 70) {
      audioEngine.playWritingCorrectFanfare(totalScore >= 90 ? 3 : 1);
    } else {
      audioEngine.playWrong();
    }
  };

  const activeLabsForTab =
    activeSkill === 'reading'
      ? readingLabs
      : activeSkill === 'listening'
      ? listeningLabs
      : writingLabs;

  const estimatedWpm =
    currentReading && readingSeconds >= 5
      ? Math.round((currentReading.wordCount / readingSeconds) * 60)
      : 0;

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-12 pb-safe`}>
      {/* Sticky Header */}
      <header className={`${theme.headerBg} px-3 sm:px-8 py-3 sticky top-0 z-30`}>
        <div className="max-w-[1160px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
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
                Studio 4 Kỹ năng Thực chiến · A1 – C1
              </div>
              <h1 className="font-cartoon text-base sm:text-xl font-bold text-white truncate">
                Phòng Nghe · Nói · Đọc · Viết Thực chiến
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#221E43] border-2 border-[#181424] text-xs font-bold text-[#FFCA58] font-mono-num">
              <CheckCircle2 className="w-4 h-4 text-[#52E09A]" />
              <span>
                {completedSet.size + shadowedCount}/{getTotalSkillStudioCount() + SHADOWING_DRILLS.length} bài hoàn thành
              </span>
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
        <div className="max-w-[1160px] mx-auto space-y-5">
          {/* Top Controls: 4 Skill Tabs (Nghe · Nói · Đọc · Viết) + Level Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div role="tablist" aria-label="Chọn kỹ năng thực hành" className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {(
                [
                  { id: 'listening', label: 'Nghe (Hội thoại)', icon: Headphones, activeCls: 'bg-[#FFCA58] text-[#181424]' },
                  { id: 'speaking', label: 'Nói (Shadowing)', icon: Mic, activeCls: 'bg-[#85D7FF] text-[#112638]' },
                  { id: 'reading', label: 'Đọc (Đa chủ đề)', icon: BookOpen, activeCls: 'bg-[#CFC8F3] text-[#181424]' },
                  { id: 'writing', label: 'Viết (Email & Báo cáo)', icon: PenTool, activeCls: 'bg-[#45D68E] text-[#112A1E]' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeSkill === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      audioEngine.playFlip();
                      setActiveSkill(tab.id);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-2xl border-[2.5px] font-cartoon text-xs sm:text-sm font-bold flex items-center justify-center sm:justify-start gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? `${tab.activeCls} border-[#181424] shadow-[0_4px_0_#181424]`
                        : theme.btnSecondary
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#221E43] border-[2.5px] border-[#181424] self-start lg:self-auto">
              {LEVELS.map((lvl) => {
                const active = selectedLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setSelectedLevel(lvl.id);
                    }}
                    className={`min-h-[34px] px-3 rounded-xl font-mono-num text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424]'
                        : 'text-[#D6D0F0] hover:text-white'
                    }`}
                  >
                    {lvl.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reading Library Selector: Collection Filter + Compact Collapsible Grid */}
          {activeSkill === 'reading' && (
            <div className="rounded-2xl bg-[#221E43]/90 border-[2.5px] border-[#181424] p-3 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setReadingCollectionFilter('all');
                    }}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold border-2 cursor-pointer transition-colors ${
                      readingCollectionFilter === 'all'
                        ? 'bg-[#FFE380] text-[#181424] border-[#181424]'
                        : 'bg-[#2E2A55] text-[#E6E2FA] border-white/15 hover:bg-[#3A356B]'
                    }`}
                  >
                    Tất cả ({allReadingLabsForLevel.length})
                  </button>
                  {availableReadingCollections.map((col) => {
                    const active = readingCollectionFilter === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setReadingCollectionFilter(col.id);
                          setReadingPickerOpen(true);
                        }}
                        className={`min-h-[34px] px-3 rounded-xl text-xs font-bold border-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#45D68E] text-[#112A1E] border-[#181424]'
                            : 'bg-[#2E2A55] text-[#E6E2FA] border-white/15 hover:bg-[#3A356B]'
                        }`}
                      >
                        {col.label} ({col.count})
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setReadingPickerOpen((o) => !o);
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-[#2E2A55] hover:bg-[#3A356B] text-[#FFCA58] border-2 border-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {readingPickerOpen
                      ? 'Thu gọn danh sách'
                      : `Đổi bài đọc (${selectedLabIdx + 1}/${readingLabs.length})`}
                  </span>
                  {readingPickerOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {readingPickerOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[268px] overflow-y-auto pr-1">
                  {readingLabs.map((lab, idx) => {
                    const isSelected = selectedLabIdx === idx;
                    const isDone = completedSet.has(lab.id);
                    return (
                      <button
                        key={lab.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setSelectedLabIdx(idx);
                          if (window.innerWidth < 768) {
                            setReadingPickerOpen(false);
                          }
                        }}
                        className={`p-3 rounded-xl border-[2.5px] text-left flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#FFE380] text-[#181424] border-[#181424] shadow-[0_3px_0_#181424]'
                            : 'journal-inner-card hover:brightness-98'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div
                            className={`text-[10px] font-extrabold uppercase tracking-wide truncate ${
                              isSelected ? 'text-[#322C4A]' : theme.accentText
                            }`}
                          >
                            {lab.collectionLabelVi ?? `Bài ${idx + 1}`}
                            {lab.topicCategoryVi ? ` · ${lab.topicCategoryVi}` : ''}
                          </div>
                          <div
                            className={`font-cartoon text-xs sm:text-sm font-bold leading-snug line-clamp-2 ${
                              isSelected ? 'text-[#181424]' : 'text-[#181424] dark:text-[#F2EFFA]'
                            }`}
                          >
                            {lab.titleVi}
                          </div>
                        </div>
                        {isDone && (
                          <span className="w-6 h-6 rounded-full bg-[#45D68E] border-2 border-[#181424] text-[#112A1E] flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Lab Picker Cards for Listening / Writing (Speaking uses inline drill list) */}
          {activeSkill !== 'speaking' && activeSkill !== 'reading' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeLabsForTab.map((lab, idx) => {
                const isSelected = selectedLabIdx === idx;
                const isDone = completedSet.has(lab.id);
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setSelectedLabIdx(idx);
                    }}
                    className={`p-3.5 rounded-2xl border-[3px] text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#FFE380] text-[#181424] border-[#181424] shadow-[0_4px_0_#181424]'
                        : 'journal-inner-card hover:brightness-98'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-bold uppercase tracking-wide ${
                          isSelected ? 'text-[#322C4A]' : theme.accentText
                        }`}
                      >
                        Bài {idx + 1} · {lab.levelId}
                        {'docTypeVi' in lab ? ` · ${lab.docTypeVi}` : ''}
                      </div>
                      <div
                        className={`font-cartoon text-sm sm:text-base font-bold truncate ${
                          isSelected ? 'text-[#181424]' : 'text-[#181424] dark:text-[#F2EFFA]'
                        }`}
                      >
                        {lab.titleVi}
                      </div>
                    </div>
                    {isDone && (
                      <span className="w-7 h-7 rounded-full bg-[#45D68E] border-2 border-[#181424] text-[#112A1E] flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* MAIN STUDIO WORKSPACE */}
          <div className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-5`}>
            <JournalCornerVines />

            {/* ================= SPEAKING (SHADOWING) WORKSPACE ================= */}
            {activeSkill === 'speaking' && (
              <ShadowingWorkspace
                progress={progress}
                selectedLevel={selectedLevel}
                initialTopicId={initialTopicId}
                onCompleteDrill={onCompleteShadowingDrill}
                onSelectLevel={setSelectedLevel}
              />
            )}

            {/* ================= READING WORKSPACE ================= */}
            {activeSkill === 'reading' && currentReading && (
              <div className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <StorybookDividerTitle title={`${currentReading.docTypeVi.toUpperCase()} · ${currentReading.levelId}`} />
                    <p className="text-xs font-semibold text-[#D6D0F0] mt-0.5">
                      {currentReading.wordCount} từ · Mục tiêu đọc hiểu {currentReading.targetWpm} WPM
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-[#221E43] border-2 border-[#181424] font-mono-num text-xs font-bold text-[#FFCA58] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {Math.floor(readingSeconds / 60)}:
                        {String(readingSeconds % 60).padStart(2, '0')}
                      </span>
                      {estimatedWpm > 0 && (
                        <span className="text-[#52E09A]">· ~{estimatedWpm} WPM</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setHighlighterOn((h) => !h);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        highlighterOn
                          ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                          : 'bg-[#221E43] text-white border-white/25'
                      }`}
                    >
                      <Highlighter className="w-3.5 h-3.5" />
                      <span>{highlighterOn ? 'Đang bật Bút nhớ' : 'Bút tô bằng chứng'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        audioEngine.speakEnglish(currentReading.paragraphs.join(' '), 0.95)
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Nghe toàn bài</span>
                    </button>
                  </div>
                </div>

                {savedNotice && (
                  <div className={`rounded-xl ${theme.mintBand} border-2 border-[#181424] px-4 py-2 text-xs sm:text-sm font-bold`}>
                    {savedNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left: Authentic Document + Glossary */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3.5">
                      <div className="pb-3 border-b-2 border-[#181424]/15 dark:border-[#4E517A] space-y-1.5">
                        {(currentReading.collectionLabelVi || currentReading.topicCategoryVi) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide">
                            {currentReading.collectionLabelVi && (
                              <span className="px-2 py-0.5 rounded-lg bg-[#221E43] text-[#FFCA58] border border-[#181424]">
                                {currentReading.collectionLabelVi}
                              </span>
                            )}
                            {currentReading.topicCategoryVi && (
                              <span className="px-2 py-0.5 rounded-lg bg-[#45D68E]/25 text-[#181424] dark:text-[#52E09A] border border-[#181424]/25 dark:border-[#52E09A]/35">
                                {currentReading.topicCategoryVi}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="font-cartoon text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                          {currentReading.subjectEn}
                        </div>
                        <div className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-medium">
                          Nguồn: <strong>{currentReading.metaFrom}</strong> · {currentReading.metaTime}
                        </div>
                      </div>

                      {currentReading.readingSkillVi && (
                        <div className="rounded-xl bg-[#EAE5F9] dark:bg-[#252345] border-2 border-[#181424]/25 dark:border-[#58538A] p-3 flex items-start gap-2.5">
                          <Compass className="w-4 h-4 text-[#5A3EE8] dark:text-[#FFCA58] shrink-0 mt-0.5" />
                          <div className="space-y-0.5 text-xs">
                            <div className="font-extrabold text-[#181424] dark:text-[#FFCA58]">
                              Kỹ năng đọc: {currentReading.readingSkillVi}
                            </div>
                            {currentReading.readingSkillTipVi && (
                              <p className="text-[#453F63] dark:text-[#DCD7F5] leading-relaxed">
                                {currentReading.readingSkillTipVi}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="space-y-3">
                        {currentReading.paragraphs.map((para, pIdx) => {
                          const isHighlighted = highlightedParas.includes(pIdx);
                          return (
                            <div
                              key={pIdx}
                              onClick={() => {
                                if (!highlighterOn) return;
                                audioEngine.playTap();
                                setHighlightedParas((prev) =>
                                  prev.includes(pIdx)
                                    ? prev.filter((x) => x !== pIdx)
                                    : [...prev, pIdx]
                                );
                              }}
                              className={`p-3 rounded-xl transition-colors text-sm sm:text-base leading-relaxed ${
                                highlighterOn ? 'cursor-pointer' : ''
                              } ${
                                isHighlighted
                                  ? 'bg-[#FFF3B0] text-[#181424] border-2 border-[#181424]/40'
                                  : 'text-[#181424] dark:text-[#F2EFFA]'
                              }`}
                            >
                              <span className="font-mono-num text-[11px] font-bold opacity-60 mr-2">
                                [Đoạn {pIdx + 1}]
                              </span>
                              {renderParagraphWithGlossary(para, currentReading.glossary)}
                            </div>
                          );
                        })}
                      </div>

                      {activeGlossary && (
                        <div className="rounded-xl bg-[#FFE380] border-[2.5px] border-[#181424] p-3.5 text-[#181424] flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-sm font-extrabold">
                              {activeGlossary.term}{' '}
                              <span className="font-mono-num text-xs font-semibold">
                                {activeGlossary.ipa}
                              </span>
                            </div>
                            <div className="text-xs font-bold">{activeGlossary.meaningVi}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveGlossaryToSrs(activeGlossary)}
                            className="min-h-[34px] px-3 rounded-lg bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            {progress.vocabSrs?.[activeGlossary.id] ? (
                              <>
                                <BookmarkCheck className="w-3.5 h-3.5" />
                                <span>Đã có trong SRS</span>
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="w-3.5 h-3.5" />
                                <span>Lưu vào SRS</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Glossary Quick Save Strip */}
                    <div className="rounded-2xl journal-soft-panel p-4 space-y-2.5">
                      <div className="text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                        Từ khóa đắt giá trong bài (Chạm để nghe &amp; lưu vào SRS):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {currentReading.glossary.map((g) => {
                          const inSrs = Boolean(progress.vocabSrs?.[g.id]);
                          return (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => handleSaveGlossaryToSrs(g)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                inSrs
                                  ? 'bg-[#45D68E] text-[#112A1E]'
                                  : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#FFE380]'
                              }`}
                            >
                              {inSrs ? (
                                <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{g.term}</span>
                              <span className="opacity-70 font-normal">· {g.meaningVi}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right: 4 Varied Reading Questions */}
                  <div className="lg:col-span-5 space-y-3.5">
                    {currentReading.questions.map((q, qIdx) => {
                      const chosen = selectedReadingAnswers[q.id];
                      const ok = chosen === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl journal-inner-card p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold">
                            <span className={theme.accentText}>
                              Câu {qIdx + 1} · {q.kindLabelVi}
                            </span>
                            {readingSubmitted && (
                              <span className="font-mono-num text-[11px] text-[#554F73] dark:text-[#ACA6CF]">
                                Bằng chứng: Đoạn {q.evidenceParagraphIndex + 1}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                            {q.promptVi}
                          </p>
                          <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                            {q.questionEn}
                          </p>

                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => {
                              const isChosen = chosen === optIdx;
                              const isRight = optIdx === q.correctIndex;
                              let cls =
                                'bg-white dark:bg-[#22243E] border-2 border-[#181424]/30 dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5]';
                              if (!readingSubmitted && isChosen) {
                                cls =
                                  'bg-[#FFCA58] border-2 border-[#181424] text-[#181424] shadow-[0_2px_0_#181424]';
                              } else if (readingSubmitted) {
                                if (isRight) {
                                  cls =
                                    'bg-[#45D68E] border-2 border-[#181424] text-[#112A1E] font-bold';
                                } else if (isChosen) {
                                  cls =
                                    'bg-[#F8D3DA] border-2 border-[#181424] text-[#9E1C36]';
                                }
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  disabled={readingSubmitted}
                                  onClick={() => {
                                    audioEngine.playTap();
                                    setSelectedReadingAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }));
                                  }}
                                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-semibold cursor-pointer disabled:cursor-default ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {readingSubmitted && (
                            <div
                              className={`rounded-xl p-2.5 border-2 border-[#181424] text-xs font-medium ${
                                ok ? theme.mintBand : theme.pinkBand
                              }`}
                            >
                              {q.explanationVi}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="sticky bottom-3 z-20 rounded-2xl bg-[#221E43]/95 dark:bg-[#161526]/95 backdrop-blur-sm border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_6px_20px_rgba(12,10,24,0.34)] p-3 flex flex-col gap-2">
                      {!readingSubmitted ? (
                        <>
                          <div className="flex items-center justify-between text-xs font-bold text-[#EBE7F9] px-1">
                            <span>Tiến độ trả lời</span>
                            <span className="font-mono-num text-[#FFCA58]">
                              {Object.keys(selectedReadingAnswers).length}/{currentReading.questions.length} câu
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={
                              Object.keys(selectedReadingAnswers).length <
                              currentReading.questions.length
                            }
                            onClick={handleSubmitReading}
                            className={`w-full min-h-[46px] px-5 rounded-xl font-cartoon font-bold text-sm disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed ${theme.btnPrimary}`}
                          >
                            Chấm điểm bài Đọc hiểu
                          </button>
                        </>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={resetLabLocalState}
                            className={`w-full min-h-[44px] px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Làm lại bài này</span>
                          </button>
                          {readingLabs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playFlip();
                                setSelectedLabIdx((idx) => (idx + 1) % readingLabs.length);
                              }}
                              className={`w-full min-h-[44px] px-4 rounded-xl font-cartoon font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnPrimary}`}
                            >
                              <span>Bài đọc tiếp theo</span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= LISTENING WORKSPACE ================= */}
            {activeSkill === 'listening' && currentListening && (
              <div className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <StorybookDividerTitle title={`HỘI THOẠI ĐA GIỌNG NÓI · ${currentListening.levelId}`} />
                    <p className="text-xs font-semibold text-[#D6D0F0] mt-0.5">
                      {currentListening.scenarioVi}
                    </p>
                  </div>
                </div>

                {/* Multi-speaker Dialogue Player */}
                <div className="rounded-2xl bg-[#221E43] border-[3px] border-[#181424] p-4 sm:p-5 text-white space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="font-cartoon text-base sm:text-lg font-bold text-[#FFCA58]">
                        {currentListening.titleVi}
                      </div>
                      <div className="text-xs text-[#D6D0F0]">
                        {activeDialogueLine >= 0
                          ? `Đang phát lượt ${activeDialogueLine + 1}/${currentListening.lines.length}: ${currentListening.lines[activeDialogueLine]?.roleVi}`
                          : `Gồm ${currentListening.lines.length} lượt thoại giữa ${currentListening.lines.map((l) => l.roleVi).filter((v, i, a) => a.indexOf(v) === i).join(' & ')}`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {SPEEDS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setListeningSpeed(spd)}
                          className={`min-h-[38px] px-2.5 rounded-xl border-2 font-mono-num text-xs font-bold cursor-pointer ${
                            listeningSpeed === spd
                              ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                              : 'bg-[#323456] text-white border-white/25'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}

                      {activeDialogueLine >= 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.stopSpeech();
                            setActiveDialogueLine(-1);
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-[#FF6B7D] text-white border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>Dừng phát</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.speakDialogueLines(
                              currentListening.lines.map((l) => ({
                                speaker: l.speaker,
                                voice: l.voice,
                                text: l.text,
                              })),
                              listeningSpeed,
                              (lineIdx) => setActiveDialogueLine(lineIdx),
                              () => setActiveDialogueLine(-1)
                            );
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] shadow-[0_3px_0_#181424] text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Nghe cả đoạn hội thoại ({listeningSpeed}x)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowTranscript((s) => !s)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#323456] text-white border-2 border-white/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showTranscript ? 'Ẩn lời thoại' : 'Xem lời thoại'}</span>
                      </button>
                    </div>
                  </div>

                  {showTranscript && (
                    <div className="pt-3 border-t border-white/15 space-y-2">
                      {currentListening.lines.map((line, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm transition-colors flex items-start justify-between gap-3 ${
                            activeDialogueLine === idx
                              ? 'bg-[#FFCA58] text-[#181424] font-bold'
                              : 'bg-[#191A2E] text-[#EBE7F9]'
                          }`}
                        >
                          <div>
                            <strong className={activeDialogueLine === idx ? 'text-[#181424]' : 'text-[#52E09A]'}>
                              {line.roleVi}:{' '}
                            </strong>
                            <span>{line.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              audioEngine.speakEnglish(line.text, listeningSpeed, undefined, undefined, line.voice)
                            }
                            aria-label={`Nghe riêng câu ${idx + 1}`}
                            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Integrated 3 Tasks: Note-Taking + Free Dictation + MCQ */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Note-taking & Dictation */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3.5">
                      <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                        1. Ghi chú thông tin cuộc họp (Note-Taking)
                      </h3>

                      {currentListening.noteTasks.map((nt) => {
                        const val = noteInputs[nt.id] ?? '';
                        const ok = listeningSubmitted && matchListeningNote(val, nt.answer);
                        return (
                          <div key={nt.id} className="space-y-1.5">
                            <label className="text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                              {nt.labelVi}{' '}
                              <span className="font-normal opacity-75">({nt.hintVi})</span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                                {nt.prefixEn}
                              </span>
                              <input
                                type="text"
                                disabled={listeningSubmitted}
                                value={val}
                                onChange={(e) =>
                                  setNoteInputs((prev) => ({ ...prev, [nt.id]: e.target.value }))
                                }
                                placeholder="Điền thông tin nghe được..."
                                className={`flex-1 min-w-[160px] min-h-[40px] px-3 rounded-xl border-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#FFCA58] ${
                                  listeningSubmitted
                                    ? ok
                                      ? 'bg-[#45D68E] text-[#112A1E] border-[#181424]'
                                      : 'bg-[#F8D3DA] text-[#9E1C36] border-[#181424]'
                                    : 'bg-white dark:bg-[#22243E] text-[#181424] dark:text-[#F2EFFA] border-[#181424] dark:border-[#4E517A]'
                                }`}
                              />
                              {listeningSubmitted && !ok && (
                                <span className="text-xs font-bold text-[#178A52] dark:text-[#52E09A]">
                                  Đáp án: {nt.answer}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                      <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                        2. Nghe chép chính tả từ khóa (Dictation)
                      </h3>
                      <p className="text-sm font-bold text-[#322C4A] dark:text-[#D6D0F0]">
                        {currentListening.dictationTask.templateEn.replace('___', ' [ ______ ] ')}
                      </p>
                      <p className="text-xs text-[#554F73] dark:text-[#ACA6CF]">
                        Gợi ý: {currentListening.dictationTask.hintVi}
                      </p>
                      <input
                        type="text"
                        disabled={listeningSubmitted}
                        value={dictationInput}
                        onChange={(e) => setDictationInput(e.target.value)}
                        placeholder="Gõ chính xác cụm từ còn thiếu..."
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-bold text-[#181424] dark:text-[#F2EFFA] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                      />
                      {listeningSubmitted && (
                        <div
                          className={`rounded-xl p-2.5 border-2 border-[#181424] text-xs font-bold ${
                            normalizeAnswerText(dictationInput) ===
                            normalizeAnswerText(currentListening.dictationTask.missingPhrase)
                              ? theme.mintBand
                              : theme.pinkBand
                          }`}
                        >
                          Đáp án đúng: &ldquo;{currentListening.dictationTask.missingPhrase}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Listening MCQ + Submit */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                      <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                        3. Hiểu ý chính cuộc trao đổi
                      </h3>
                      <p className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                        {currentListening.mcqTask.promptVi}
                      </p>
                      <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                        {currentListening.mcqTask.questionEn}
                      </p>

                      <div className="space-y-2">
                        {currentListening.mcqTask.options.map((opt, idx) => {
                          const isChosen = listeningMcqChoice === idx;
                          const isRight = idx === currentListening.mcqTask.correctIndex;
                          let cls =
                            'bg-white dark:bg-[#22243E] border-2 border-[#181424]/30 dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA]';
                          if (!listeningSubmitted && isChosen) {
                            cls = 'bg-[#FFCA58] border-2 border-[#181424] text-[#181424]';
                          } else if (listeningSubmitted) {
                            if (isRight) {
                              cls = 'bg-[#45D68E] border-2 border-[#181424] text-[#112A1E] font-bold';
                            } else if (isChosen) {
                              cls = 'bg-[#F8D3DA] border-2 border-[#181424] text-[#9E1C36]';
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={listeningSubmitted}
                              onClick={() => {
                                audioEngine.playTap();
                                setListeningMcqChoice(idx);
                              }}
                              className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-semibold cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {listeningSubmitted && (
                        <div className={`rounded-xl p-3 border-2 border-[#181424] text-xs font-medium ${theme.mintBand}`}>
                          {currentListening.mcqTask.explanationVi}
                        </div>
                      )}
                    </div>

                    <div className="sticky bottom-3 z-20 rounded-2xl bg-[#221E43]/95 dark:bg-[#161526]/95 backdrop-blur-sm border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_6px_20px_rgba(12,10,24,0.34)] p-3 flex flex-col gap-2">
                      {!listeningSubmitted ? (
                        <>
                          <div className="flex items-center justify-between text-xs font-bold text-[#EBE7F9] px-1">
                            <span>Ghi chú + Chép + Ý chính</span>
                            <span className="font-mono-num text-[#FFCA58]">
                              {listeningMcqChoice !== null ? 'Sẵn sàng chấm' : 'Chọn ý chính (Mục 3)'}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={listeningMcqChoice === null}
                            onClick={handleSubmitListening}
                            className={`w-full min-h-[46px] px-5 rounded-xl font-cartoon font-bold text-sm disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed ${theme.btnPrimary}`}
                          >
                            Chấm điểm bài Nghe hiểu
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={resetLabLocalState}
                          className={`w-full min-h-[46px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Luyện lại đoạn hội thoại này</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= WRITING WORKSPACE ================= */}
            {activeSkill === 'writing' && currentWriting && writingEval && (
              <div className="relative z-10 space-y-5">
                <div>
                  <StorybookDividerTitle title={`SOẠN THẢO & NÂNG VĂN PHONG · ${currentWriting.levelId}`} />
                  <p className="text-xs font-semibold text-[#D6D0F0] mt-0.5">
                    {currentWriting.titleVi}
                  </p>
                </div>

                {/* 1. Guided Email Composer */}
                <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="font-cartoon text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                        1. Viết Email / Thông báo theo tình huống
                      </h3>
                      <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        {currentWriting.composer.scenarioVi}
                      </p>
                      <div className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                        Gửi tới: <strong>{currentWriting.composer.recipientEn}</strong> · Giọng văn:{' '}
                        <strong>{currentWriting.composer.toneVi}</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFrame((f) => !f)}
                      className={`min-h-[36px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer`}
                    >
                      <span>{showFrame ? 'Ẩn khung sườn' : 'Gợi ý khung sườn 3 phần'}</span>
                      {showFrame ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {showFrame && (
                    <div className="rounded-xl bg-[#221E43] text-[#EBE7F9] p-3.5 text-xs space-y-1.5 border-2 border-[#181424]">
                      <div>
                        <strong className="text-[#52E09A]">Mở đầu: </strong>
                        {currentWriting.composer.structureFrame.opening}
                      </div>
                      <div>
                        <strong className="text-[#FFCA58]">Nội dung chính: </strong>
                        {currentWriting.composer.structureFrame.body}
                      </div>
                      <div>
                        <strong className="text-[#85D7FF]">Kết thư: </strong>
                        {currentWriting.composer.structureFrame.closing}
                      </div>
                    </div>
                  )}

                  {/* Live Keyword Checklist + Word Count */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0] mr-1">
                        Từ khóa cần có:
                      </span>
                      {writingEval.keywordHits.map((item) => (
                        <span
                          key={item.keyword}
                          className={`px-2.5 py-1 rounded-lg border-2 border-[#181424] text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            item.hit
                              ? 'bg-[#45D68E] text-[#112A1E]'
                              : 'bg-white dark:bg-[#22243E] text-[#554F73] dark:text-[#ACA6CF]'
                          }`}
                        >
                          {item.hit && <Check className="w-3 h-3 stroke-[3]" />}
                          <span>{item.keyword}</span>
                        </span>
                      ))}
                    </div>

                    <span
                      className={`font-mono-num text-xs font-bold ${
                        writingEval.lengthOk
                          ? 'text-[#178A52] dark:text-[#52E09A]'
                          : 'text-[#B45309] dark:text-[#FFCA58]'
                      }`}
                    >
                      {writingEval.wordCount}/{currentWriting.composer.minWords} từ
                    </span>
                  </div>

                  <textarea
                    rows={5}
                    disabled={writingSubmitted}
                    value={composerText}
                    onChange={(e) =>
                      handleWritingFieldChange(composerText, e.target.value, setComposerText)
                    }
                    placeholder="Viết email hoàn chỉnh bằng tiếng Anh (gồm lời chào, nội dung đủ từ khóa và lời kết)..."
                    className="w-full p-3.5 rounded-xl bg-white dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-sm sm:text-base font-medium text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                  />

                  <p className="text-xs text-[#554F73] dark:text-[#ACA6CF]">
                    Mẹo thực chiến: {currentWriting.composer.tipsVi}
                  </p>

                  {writingSubmitted && (
                    <div className="space-y-3">
                      <div className={`rounded-xl p-3.5 border-2 border-[#181424] space-y-1.5 text-xs sm:text-sm ${theme.mintBand}`}>
                        <div className="font-bold">
                          Nhận xét cấu trúc email ({writingEval.composerScore}/100 điểm):
                        </div>
                        <ul className="space-y-1">
                          <li>
                            • Lời chào đầu thư (Dear/Hi...): {writingEval.hasGreeting ? 'Đạt' : 'Nên thêm Dear/Hi + tên người nhận ở đầu'}
                          </li>
                          <li>
                            • Từ khóa trọng tâm: {writingEval.hitCount}/{currentWriting.composer.requiredKeywords.length} từ
                          </li>
                          <li>
                            • Độ dài &amp; lời kết (Best regards/Thank you):{' '}
                            {writingEval.lengthOk && writingEval.hasSignoff
                              ? 'Đầy đủ và lịch sự'
                              : 'Nên viết đủ ý và thêm lời kết lịch sự cuối thư'}
                          </li>
                        </ul>
                      </div>

                      {showModelAnswer && (
                        <div className="rounded-xl bg-[#FFE380] border-2 border-[#181424] p-3.5 text-[#181424] space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase">Bài mẫu tham khảo</span>
                            <button
                              type="button"
                              onClick={() =>
                                audioEngine.speakEnglish(currentWriting.composer.modelAnswer, 0.95)
                              }
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#181424] text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Nghe bài mẫu</span>
                            </button>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                            {currentWriting.composer.modelAnswer}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Register Upgrade & 3. Error Spotting */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Register Upgrade */}
                  <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                    <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                      2. Nâng cấp văn phong (Register Upgrade)
                    </h3>
                    <p className="text-xs text-[#554F73] dark:text-[#ACA6CF]">
                      {currentWriting.registerUpgrade.contextVi}
                    </p>
                    <div className="rounded-xl bg-[#F8D3DA] text-[#9E1C36] border-2 border-[#181424] px-3 py-2 text-xs sm:text-sm font-bold">
                      Câu gốc thân mật: &ldquo;{currentWriting.registerUpgrade.casualEn}&rdquo;
                    </div>
                    <textarea
                      rows={3}
                      disabled={writingSubmitted}
                      value={upgradeText}
                      onChange={(e) =>
                        handleWritingFieldChange(upgradeText, e.target.value, setUpgradeText)
                      }
                      placeholder="Viết lại câu lịch sự, chuyên nghiệp hơn..."
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-medium text-[#181424] dark:text-[#F2EFFA] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                    />
                    {writingSubmitted && (
                      <div className={`rounded-xl p-3 border-2 border-[#181424] text-xs space-y-1 ${theme.mintBand}`}>
                        <div className="font-bold">
                          Gợi ý chuẩn: &ldquo;{currentWriting.registerUpgrade.modelPoliteEn}&rdquo;
                        </div>
                        <div>{currentWriting.registerUpgrade.explanationVi}</div>
                      </div>
                    )}
                  </div>

                  {/* Error Fix */}
                  <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
                    <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                      3. Sửa lỗi sai thường gặp (Error Fix)
                    </h3>
                    <p className="text-xs text-[#554F73] dark:text-[#ACA6CF]">
                      {currentWriting.errorFix.contextVi}
                    </p>
                    <div className="rounded-xl bg-[#FFE380] text-[#181424] border-2 border-[#181424] px-3 py-2 text-xs sm:text-sm font-bold">
                      Câu có lỗi: &ldquo;{currentWriting.errorFix.faultyEn}&rdquo;
                    </div>
                    <textarea
                      rows={3}
                      disabled={writingSubmitted}
                      value={errorFixText}
                      onChange={(e) =>
                        handleWritingFieldChange(errorFixText, e.target.value, setErrorFixText)
                      }
                      placeholder="Viết lại cả câu sau khi đã sửa lỗi..."
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-medium text-[#181424] dark:text-[#F2EFFA] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                    />
                    {writingSubmitted && (
                      <div
                        className={`rounded-xl p-3 border-2 border-[#181424] text-xs space-y-1 ${
                          writingEval.fixPassed ? theme.mintBand : theme.pinkBand
                        }`}
                      >
                        <div className="font-bold">
                          Câu sửa chuẩn: &ldquo;{currentWriting.errorFix.modelFixedEn}&rdquo;
                        </div>
                        <div>{currentWriting.errorFix.explanationVi}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sticky bottom-3 z-20 rounded-2xl bg-[#221E43]/95 dark:bg-[#161526]/95 backdrop-blur-sm border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_6px_20px_rgba(12,10,24,0.34)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="text-xs font-bold text-[#EBE7F9] px-1">
                    Email: <span className="font-mono-num text-[#FFCA58]">{writingEval.wordCount}/{currentWriting.composer.minWords} từ</span>
                    {' · '}Từ khóa: <span className="font-mono-num text-[#52E09A]">{writingEval.hitCount}/{currentWriting.composer.requiredKeywords.length}</span>
                  </div>
                  {!writingSubmitted ? (
                    <button
                      type="button"
                      disabled={!composerText.trim()}
                      onClick={handleSubmitWriting}
                      className={`w-full sm:w-auto min-h-[46px] px-6 rounded-xl font-cartoon font-bold text-sm disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed ${theme.btnPrimary}`}
                    >
                      Chấm điểm bài Viết &amp; Xem bài mẫu
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetLabLocalState}
                      className={`w-full sm:w-auto min-h-[46px] px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Viết lại bài thực hành này</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Studio Reward Summary Strip */}
            <AnimatePresence>
              {labReward && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`relative z-10 rounded-2xl p-4 border-[3px] border-[#181424] flex flex-wrap items-center justify-between gap-3 ${
                    labReward.scorePercent >= 70 ? theme.mintBand : 'bg-[#FFE380] text-[#181424]'
                  }`}
                >
                  <div>
                    <div className="font-cartoon text-base sm:text-lg font-bold">
                      Kết quả bài Studio: {labReward.scorePercent}%{' '}
                      {labReward.scorePercent >= 70 ? '· Đạt mốc hoàn thành!' : '· Ôn thêm để đạt ≥70% nhé'}
                    </div>
                    <div className="text-xs font-semibold opacity-90">
                      Các lỗi sai (nếu có) đã được lưu vào Sổ tay Lỗi sai để nhắc bạn ôn lại.
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-mono-num text-sm font-extrabold">
                    <span>+{labReward.xpEarned} XP</span>
                    <span className="inline-flex items-center gap-1">
                      <DuckCoinIcon className="w-4 h-4" />+{labReward.coinsEarned}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
};
