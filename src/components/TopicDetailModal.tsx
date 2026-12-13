import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Headphones,
  Layers,
  Lock,
  Mic,
  PenTool,
  Play,
  RotateCw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { SKILL_META } from '../data/curriculum';
import {
  GameThemeId,
  LevelId,
  ModuleProgress,
  SkillType,
  TopicModule,
} from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { WaxSealBadge } from './StorybookOrnaments';

interface TopicDetailModalProps {
  topic: TopicModule;
  topicOrder: number;
  levelNameVi: string;
  modProg?: ModuleProgress;
  isLevelUnlocked: boolean;
  highestUnlockedLevel: LevelId;
  prevLevelId?: LevelId;
  prevLevelPassingScore?: number;
  stageTopicsRequired: number;
  themeId: GameThemeId;
  masteredWordIds: string[];
  onClose: () => void;
  onStartSkill: (topic: TopicModule, skill: SkillType) => void;
  onOpenVocabDeck: (topic: TopicModule) => void;
  onOpenVocabArena: (topicId: string) => void;
  onOpenShadowing?: (topicId: string) => void;
  onToggleMastered?: (wordId: string) => void;
  onGoToUnlockedLevel: () => void;
}

const SKILL_ORDER: SkillType[] = ['vocabulary', 'listening', 'speaking', 'reading', 'writing'];
const INITIAL_VOCAB_COUNT = 9;

const SKILL_TILE_COLORS: Record<SkillType, { boxBg: string; iconColor: string }> = {
  vocabulary: { boxBg: 'bg-[#45D68E]', iconColor: 'text-[#112A1E]' },
  listening: { boxBg: 'bg-[#FFCA58]', iconColor: 'text-[#181424]' },
  speaking: { boxBg: 'bg-[#85D7FF]', iconColor: 'text-[#112638]' },
  reading: { boxBg: 'bg-[#CFC8F3]', iconColor: 'text-[#181424]' },
  writing: { boxBg: 'bg-[#FF758F]', iconColor: 'text-[#3A0C18]' },
};

function renderSkillIcon(skill: SkillType, className = 'w-4 h-4 shrink-0') {
  switch (skill) {
    case 'vocabulary':
      return <Layers className={className} />;
    case 'listening':
      return <Headphones className={className} />;
    case 'speaking':
      return <Mic className={className} />;
    case 'reading':
      return <BookOpen className={className} />;
    case 'writing':
      return <PenTool className={className} />;
  }
}

export const TopicDetailModal: React.FC<TopicDetailModalProps> = ({
  topic,
  topicOrder,
  levelNameVi,
  modProg,
  isLevelUnlocked,
  highestUnlockedLevel,
  prevLevelId,
  prevLevelPassingScore = 75,
  stageTopicsRequired,
  themeId,
  masteredWordIds,
  onClose,
  onStartSkill,
  onOpenVocabDeck,
  onOpenVocabArena,
  onOpenShadowing,
  onToggleMastered,
  onGoToUnlockedLevel,
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const [showAllVocab, setShowAllVocab] = useState(false);
  const [speakingWordId, setSpeakingWordId] = useState<string | null>(null);
  const [flippedWordIds, setFlippedWordIds] = useState<Record<string, boolean>>({});
  const practiceSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setFlippedWordIds({});
    setShowAllVocab(false);
  }, [topic.id]);

  const theme = GAME_THEMES[themeId === 'night_study' ? 'night_study' : 'game_lobby'];
  const isDark = themeId === 'night_study';

  const availableSkills = SKILL_ORDER.filter((sk) => topic.exercises[sk].length > 0);
  const completedSkills = modProg?.completedSkills ?? [];
  const completedCount = availableSkills.filter((sk) => completedSkills.includes(sk)).length;
  const totalSkills = Math.max(1, availableSkills.length);
  const progressPct = Math.round((completedCount / totalSkills) * 100);
  const isFullyMastered = completedCount >= totalSkills;

  const nextSkill: SkillType =
    availableSkills.find((sk) => !completedSkills.includes(sk)) ??
    availableSkills[0] ??
    'vocabulary';

  const masteredSet = new Set(masteredWordIds);
  const masteredTopicWordsCount = topic.vocab.filter((v) => masteredSet.has(v.id)).length;
  const visibleVocab = showAllVocab
    ? topic.vocab
    : topic.vocab.slice(0, INITIAL_VOCAB_COUNT);
  const hiddenVocabCount = Math.max(0, topic.vocab.length - visibleVocab.length);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioEngine.playTap();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleSpeakWord = (wordId: string, text: string) => {
    setSpeakingWordId(wordId);
    audioEngine.speakEnglish(text, 0.95);
    window.setTimeout(() => {
      setSpeakingWordId((curr) => (curr === wordId ? null : curr));
    }, 950);
  };

  const handleJumpToPractice = () => {
    audioEngine.playTap();
    practiceSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-detail-modal-title"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={() => {
          audioEngine.playTap();
          onClose();
        }}
        className="absolute inset-0 bg-[#120F24]/70 backdrop-blur-[3px]"
      />

      {/* Spacious Responsive Bottom Sheet (Mobile) / Wide Study Dialog (Desktop) */}
      <motion.div
        initial={{ opacity: 0, y: 36, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 28, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 w-full sm:max-w-4xl lg:max-w-5xl max-h-[94dvh] sm:max-h-[92dvh] flex flex-col rounded-t-[26px] sm:rounded-[28px] border-t-[3px] sm:border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_-8px_32px_rgba(12,10,24,0.35)] sm:shadow-[0_12px_0_#181424] overflow-hidden ${
          isDark ? 'bg-[#1D1E36] text-[#F2EFFA]' : 'bg-[#FFFDF7] text-[#181424]'
        }`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-11 h-1.5 rounded-full bg-[#181424]/20 dark:bg-white/20" />
        </div>

        {/* Sticky Modal Header */}
        <div
          className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-3.5 border-b-2 shrink-0 ${
            isDark
              ? 'border-[#383B63] bg-[#252746]'
              : 'border-[#181424]/15 bg-[#F6F1E5]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className={`text-[11px] sm:text-xs font-bold ${theme.accentText} truncate`}>
              Bài {String(topicOrder).padStart(2, '0')} · Chặng {topic.levelId} ({levelNameVi})
            </div>
            <h2
              id="topic-detail-modal-title"
              className="font-cartoon text-base sm:text-xl font-bold leading-snug truncate"
            >
              {topic.titleVi}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
            aria-label="Đóng chi tiết bài học"
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#2E3054] hover:bg-[#3A3D6A] text-[#F2EFFA]'
                : 'bg-white hover:bg-[#EAE5F5] text-[#181424]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 lg:px-7 py-4 sm:py-5 space-y-6">
          {/* Compact Lesson Summary Strip */}
          <div
            className={`rounded-2xl border-2 p-3 sm:p-4 flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-stretch ${
              isDark
                ? 'bg-[#252746] border-[#3E416B]'
                : 'bg-[#F6F1E5] border-[#181424]/20'
            }`}
          >
            <div className="w-full sm:w-36 aspect-[16/9] sm:aspect-auto sm:h-24 rounded-xl border-2 border-[#181424] dark:border-[#4E517A] overflow-hidden bg-[#1D193D] shrink-0">
              {!imgBroken ? (
                <img
                  src={topic.imageUrl}
                  alt={topic.titleVi}
                  referrerPolicy="no-referrer"
                  onError={() => setImgBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs font-bold text-[#D6D0F0]">
                  {topic.titleEn}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                  {topic.roleTitleVi} · {topic.titleEn}
                </div>
                <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed mt-0.5">
                  {topic.subtitleVi}
                </p>
              </div>

              {/* Overall Lesson Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#554F73] dark:text-[#ACA6CF]">
                    Tiến độ bài học
                  </span>
                  <span className="font-mono-num tabular-nums">
                    {completedCount}/{totalSkills} kỹ năng ({progressPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#181424]/15 dark:bg-[#141528] border border-[#181424]/20 dark:border-[#4E517A]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isFullyMastered ? 'bg-[#45D68E]' : 'bg-[#FFCA58]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {isFullyMastered && (
            <div className="flex justify-start">
              <WaxSealBadge
                label="Hoàn thành 5/5 kỹ năng"
                sublabel="Bạn đã tinh thông trọn vẹn chủ đề này"
                tone="sage"
              />
            </div>
          )}

          {/* Locked Stage Notice */}
          {!isLevelUnlocked && (
            <div
              className={`rounded-2xl border-[2.5px] border-[#181424] p-3.5 sm:p-4 space-y-2.5 ${theme.pinkBand}`}
            >
              <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Chặng <strong>{topic.levelId}</strong> đang khóa. Hoàn thành mốc{' '}
                  {stageTopicsRequired} chủ đề, ngữ pháp, Shadowing, từ vựng của chặng{' '}
                  <strong>{prevLevelId ?? 'trước'}</strong> và vượt qua Bài kiểm tra Định kỳ{' '}
                  (&ge; {prevLevelPassingScore}%) để mở khóa bài học này.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                  onGoToUnlockedLevel();
                }}
                className={`min-h-[44px] px-4 rounded-xl font-cartoon text-xs sm:text-sm font-bold cursor-pointer ${theme.btnPrimary}`}
              >
                Về chặng đang mở ({highestUnlockedLevel})
              </button>
            </div>
          )}

          {/* STEP 1 (PRIMARY TOP STAGE): Spacious Vocabulary Study Area */}
          <section aria-label="Học từ vựng của bài" className="space-y-3.5">
            <div className="flex flex-wrap items-end justify-between gap-2.5">
              <div>
                <h3 className="font-cartoon text-base sm:text-lg font-bold">
                  Bước 1 · Học từ vựng ({topic.vocab.length} từ)
                </h3>
                <p className="text-xs sm:text-sm text-[#554F73] dark:text-[#ACA6CF] mt-0.5">
                  Xem phát âm, lật thẻ 3D nhớ nghĩa &amp; câu ví dụ trước khi vào 5 kỹ năng thực hành ·{' '}
                  <span className="font-mono-num tabular-nums font-bold text-[#178A52] dark:text-[#52E09A]">
                    Đã thuộc {masteredTopicWordsCount}/{topic.vocab.length}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleJumpToPractice}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  isDark
                    ? 'bg-[#262847] hover:bg-[#32355C] border-[#4E517A] text-[#D6D0F0]'
                    : 'bg-white hover:bg-[#F6F1E5] border-[#181424]/25 text-[#4D468E]'
                }`}
              >
                <span>Xuống 5 kỹ năng thực hành</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Spacious 3D Flippable Vocabulary Deck */}
            {topic.vocab.length > 0 && (() => {
              const allVisibleFlipped =
                visibleVocab.length > 0 &&
                visibleVocab.every((item) => Boolean(flippedWordIds[item.id]));

              const handleToggleFlipCard = (wordId: string) => {
                audioEngine.playFlip();
                setFlippedWordIds((prev) => ({
                  ...prev,
                  [wordId]: !prev[wordId],
                }));
              };

              const handleToggleFlipAll = () => {
                audioEngine.playFlip();
                setFlippedWordIds((prev) => {
                  const next = { ...prev };
                  const targetState = !allVisibleFlipped;
                  for (const v of visibleVocab) {
                    next[v.id] = targetState;
                  }
                  return next;
                });
              };

              return (
                <div
                  className={`rounded-2xl border-2 p-3.5 sm:p-5 space-y-4 ${
                    isDark
                      ? 'bg-[#232542] border-[#383B63]'
                      : 'bg-[#F8F4EC] border-[#181424]/15'
                  }`}
                >
                  {/* Study Controls Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-[#4D468E] dark:text-[#CFC8F3] shrink-0" />
                      <span>Chạm vào từng thẻ để lật 3D xem nghĩa tiếng Việt &amp; câu ví dụ</span>
                    </span>

                    <button
                      type="button"
                      onClick={handleToggleFlipAll}
                      className="min-h-[34px] px-3 py-1 rounded-xl bg-white dark:bg-[#1D1E36] hover:bg-[#EAE5F5] dark:hover:bg-[#2C2E52] border-2 border-[#181424]/20 dark:border-[#4E517A] text-xs font-bold text-[#4D468E] dark:text-[#CFC8F3] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      {allVisibleFlipped ? 'Úp tất cả thẻ' : 'Lật tất cả thẻ'}
                    </button>
                  </div>

                  {/* Generous 3-Column (Desktop) / 2-Column (Tablet) / 1-Column (Mobile) 3D Flashcards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {visibleVocab.map((item, idx) => {
                      const isMastered = masteredSet.has(item.id);
                      const isSpeaking = speakingWordId === item.id;
                      const isFlipped = Boolean(flippedWordIds[item.id]);

                      return (
                        <div key={item.id} className="perspective-1400">
                          <motion.div
                            role="button"
                            tabIndex={0}
                            aria-pressed={isFlipped}
                            aria-label={`${item.word} — ${isFlipped ? 'chạm để lật lại mặt trước' : 'chạm để lật 3D xem nghĩa'}`}
                            onClick={() => handleToggleFlipCard(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleToggleFlipCard(item.id);
                              }
                            }}
                            initial={false}
                            animate={{
                              rotateY: isFlipped ? 180 : 0,
                              y: isFlipped ? -1 : 0,
                            }}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            transition={{
                              rotateY: {
                                type: 'spring',
                                stiffness: 220,
                                damping: 24,
                                mass: 0.85,
                              },
                              y: { duration: 0.18 },
                              scale: { duration: 0.12 },
                            }}
                            className="relative grid min-h-[148px] sm:min-h-[160px] cursor-pointer select-none flip-card-3d"
                          >
                            {/* FRONT FACE: Spacious Word + IPA + Audio */}
                            <div
                              className={`flip-face-front col-start-1 row-start-1 relative overflow-hidden rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition-shadow ${
                                isFlipped ? 'pointer-events-none' : ''
                              } ${
                                isSpeaking
                                  ? 'bg-[#FFF5D1] dark:bg-[#3A321F] border-[#FFCA58] shadow-[0_4px_0_#D97706]'
                                  : isMastered
                                  ? 'bg-[#E6FBF0] dark:bg-[#1D352B] border-[#178A52]/65 dark:border-[#52E09A]/60 shadow-[0_4px_0_rgba(23,138,82,0.28)]'
                                  : isDark
                                  ? 'bg-[#1D1E36] hover:bg-[#262847] border-[#444875] shadow-[0_4px_0_#0D0C18]'
                                  : 'bg-white hover:bg-[#FAF7F0] border-[#181424]/25 shadow-[0_4px_0_rgba(24,20,36,0.16)]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#787196] dark:text-[#9892BD] font-mono-num tabular-nums">
                                    <span>{String(idx + 1).padStart(2, '0')}</span>
                                    {isMastered && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="inline-flex items-center gap-0.5 text-[#178A52] dark:text-[#52E09A]">
                                          <Check className="w-3 h-3 stroke-[3]" />
                                          <span>Đã thuộc</span>
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <div className="font-cartoon font-bold text-lg sm:text-[19px] leading-snug text-[#181424] dark:text-[#F2EFFA] break-words">
                                    {item.word}
                                  </div>
                                  <div className="text-xs sm:text-[13px] font-mono-num text-[#686187] dark:text-[#ACA6CF]">
                                    {item.ipa && item.ipa.trim() ? item.ipa : item.partOfSpeech}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeakWord(item.id, item.word);
                                  }}
                                  aria-label={`Nghe phát âm ${item.word}`}
                                  className={`h-10 w-10 rounded-xl border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    isSpeaking
                                      ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                                      : isDark
                                      ? 'bg-[#2A2C4E] hover:bg-[#353861] text-[#D6D0F0] border-[#4E517A]'
                                      : 'bg-[#F6F1E5] hover:bg-[#EAE5F5] text-[#4D468E] border-[#181424]/20'
                                  }`}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between text-xs font-bold text-[#787196] dark:text-[#9892BD] pt-2 border-t border-[#181424]/10 dark:border-white/10">
                                <span className="truncate">{item.partOfSpeech}</span>
                                <span className="inline-flex items-center gap-1 text-[#4D468E] dark:text-[#CFC8F3] shrink-0">
                                  <RotateCw className="w-3 h-3" />
                                  <span>Lật xem nghĩa</span>
                                </span>
                              </div>
                            </div>

                            {/* BACK FACE: Full Vietnamese Meaning + Readable Example + Translation */}
                            <div
                              className={`flip-face-back col-start-1 row-start-1 relative overflow-hidden rounded-2xl border-2 p-4 flex flex-col justify-between gap-2.5 ${
                                !isFlipped ? 'pointer-events-none' : ''
                              } ${
                                isDark
                                  ? 'bg-[#2C2F57] border-[#52E09A] text-[#F2EFFA] shadow-[0_4px_0_#0D0C18]'
                                  : 'bg-[#FFFDF5] border-[#4D468E] text-[#181424] shadow-[0_4px_0_#4D468E]'
                              }`}
                            >
                              {isFlipped && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 dark:via-white/15 to-transparent animate-flip-sheen"
                                />
                              )}
                              <div className="flex items-start justify-between gap-2 relative z-10">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="font-bold text-sm sm:text-[15px] text-[#178A52] dark:text-[#52E09A] leading-snug">
                                    {item.meaningVi}
                                  </div>
                                  <p className="text-xs sm:text-[13px] text-[#322C4A] dark:text-[#E5E1F8] leading-relaxed italic">
                                    &ldquo;{item.exampleEn}&rdquo;
                                  </p>
                                  {item.exampleVi && (
                                    <p className="text-[11px] sm:text-xs text-[#615A80] dark:text-[#B9B3DA] leading-snug">
                                      {item.exampleVi}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeakWord(item.id, item.exampleEn);
                                  }}
                                  aria-label={`Nghe câu ví dụ của ${item.word}`}
                                  className={`h-9 w-9 rounded-xl border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    isDark
                                      ? 'bg-[#1D1E36] hover:bg-[#232542] text-[#52E09A] border-[#52E09A]/50'
                                      : 'bg-[#EEF9F3] hover:bg-[#D7F7E6] text-[#178A52] border-[#178A52]/30'
                                  }`}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#686187] dark:text-[#ACA6CF] pt-2 border-t border-[#181424]/10 dark:border-white/10 relative z-10">
                                {onToggleMastered ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleMastered(item.id);
                                    }}
                                    className={`min-h-[28px] px-2.5 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                      isMastered
                                        ? 'bg-[#45D68E] text-[#112A1E] border-[#181424]'
                                        : isDark
                                        ? 'bg-[#1D1E36] hover:bg-[#32355C] text-[#D6D0F0] border-[#4E517A]'
                                        : 'bg-[#F6F1E5] hover:bg-[#EAE5F5] text-[#4D468E] border-[#181424]/25'
                                    }`}
                                  >
                                    <Check className="w-3 h-3 stroke-[3]" />
                                    <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu nhớ'}</span>
                                  </button>
                                ) : (
                                  <span className="truncate font-mono-num">{item.word}</span>
                                )}
                                <span className="inline-flex items-center gap-1 shrink-0">
                                  <RotateCw className="w-3 h-3" />
                                  <span>Mặt trước</span>
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        </div>
                      );
                    })}
                  </div>

                  {topic.vocab.length > INITIAL_VOCAB_COUNT && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setShowAllVocab((v) => !v);
                      }}
                      className={`w-full min-h-[42px] px-4 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-[#1D1E36] hover:bg-[#2A2D4F] border-[#4E517A] text-[#CFC8F3]'
                          : 'bg-white hover:bg-[#EAE5F5] border-[#181424]/20 text-[#4D468E]'
                      }`}
                    >
                      {showAllVocab ? (
                        <>
                          <span>Thu gọn danh sách từ</span>
                          <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <span>
                            Xem thêm {hiddenVocabCount} từ còn lại (tất cả {topic.vocab.length} từ)
                          </span>
                          <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Deep Vocabulary Study Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!isLevelUnlocked}
                onClick={() => {
                  audioEngine.playFlip();
                  onClose();
                  onOpenVocabDeck(topic);
                }}
                className={`min-h-[50px] px-4 py-2.5 rounded-xl ${theme.btnDashed} font-bold text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Layers className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                  <span className="truncate">Mở Thẻ Lật 3D toàn màn hình ({topic.vocab.length} từ)</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
              </button>

              <button
                type="button"
                disabled={!isLevelUnlocked}
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                  onOpenVocabArena(topic.id);
                }}
                className={`btn-game-3d min-h-[50px] px-4 py-2.5 rounded-xl ${theme.lavenderBand} border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] hover:brightness-95 font-bold text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Play className="w-4 h-4 shrink-0" />
                  <span className="truncate">Luyện 5 Mini-Game Từ vựng</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
              </button>
            </div>
          </section>

          {/* STEP 2 (BELOW VOCABULARY): 5 Practice Skills + Shadowing */}
          <section
            ref={practiceSectionRef}
            aria-label="5 kỹ năng thực hành"
            className="pt-5 border-t-2 border-[#181424]/12 dark:border-white/10 space-y-3.5 scroll-mt-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="font-cartoon text-base sm:text-lg font-bold">
                  Bước 2 · 5 Kỹ năng thực hành
                </h3>
                <p className="text-xs sm:text-sm text-[#554F73] dark:text-[#ACA6CF] mt-0.5">
                  Sau khi nắm từ vựng, chọn kỹ năng bên dưới để vào bài tập thực hành
                </p>
              </div>
              <span className="font-mono-num tabular-nums text-xs font-bold text-[#554F73] dark:text-[#ACA6CF]">
                Hoàn thành {completedCount}/{totalSkills}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableSkills.map((skill) => {
                const isDone = completedSkills.includes(skill);
                const best = modProg?.bestScores?.[skill];
                const qCount = topic.exercises[skill].length;
                const style = SKILL_TILE_COLORS[skill];
                const isRecommendedNext = isLevelUnlocked && !isFullyMastered && skill === nextSkill;

                return (
                  <button
                    key={skill}
                    type="button"
                    disabled={!isLevelUnlocked}
                    onClick={() => {
                      audioEngine.playTap();
                      onClose();
                      onStartSkill(topic, skill);
                    }}
                    className={`btn-game-3d min-h-[64px] px-3.5 py-3 rounded-2xl border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] text-left flex items-center gap-3 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isDone
                        ? 'bg-[#E3FAEE] dark:bg-[#1E3B33] text-[#112A1E] dark:text-[#DDFCEB]'
                        : isRecommendedNext
                        ? 'bg-[#FFF4CF] dark:bg-[#383329] text-[#181424] dark:text-[#FFF2C6]'
                        : isDark
                        ? 'bg-[#262847] hover:bg-[#2F3257] text-[#F2EFFA]'
                        : 'bg-white hover:bg-[#F6F1E5] text-[#181424]'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-xl border-2 border-[#181424] flex items-center justify-center shrink-0 ${style.boxBg} ${style.iconColor}`}
                    >
                      {renderSkillIcon(skill, 'w-4 h-4')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-cartoon text-sm font-bold leading-tight truncate">
                          {SKILL_META[skill].shortVi}
                        </span>
                        {isRecommendedNext && (
                          <span className="text-[11px] font-extrabold text-[#B45309] dark:text-[#FFCA58] whitespace-nowrap">
                            · Tiếp theo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold opacity-75 font-mono-num tabular-nums mt-0.5">
                        {qCount} câu hỏi
                        {best !== undefined ? ` · Cao nhất ${best}%` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isDone ? (
                        <span className="w-7 h-7 rounded-full bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="w-7 h-7 rounded-full bg-[#181424]/10 dark:bg-white/10 flex items-center justify-center">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {onOpenShadowing && isLevelUnlocked && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                  onOpenShadowing(topic.id);
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl ${theme.btnSecondary} font-bold text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Mic className="w-4 h-4 shrink-0 text-[#0284C7] dark:text-[#85D7FF]" />
                  <span className="truncate">Luyện nói nhại giọng (Shadowing) cho chủ đề này</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
              </button>
            )}
          </section>
        </div>

        {/* Sticky Bottom CTA Bar (Thumb-Zone Ergonomics) */}
        {isLevelUnlocked && (
          <div
            className={`px-4 sm:px-6 py-3 border-t-2 shrink-0 pb-safe ${
              isDark
                ? 'border-[#383B63] bg-[#252746]'
                : 'border-[#181424]/15 bg-[#F6F1E5]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                audioEngine.playCorrect(1);
                onClose();
                if (isFullyMastered) {
                  onOpenVocabDeck(topic);
                } else {
                  onStartSkill(topic, nextSkill);
                }
              }}
              className={`w-full min-h-[50px] px-5 py-2.5 rounded-2xl font-cartoon text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${theme.btnPrimary}`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {isFullyMastered
                  ? `Ôn lại Thẻ Lật 3D (${topic.vocab.length} từ)`
                  : `Vào thực hành tiếp: ${SKILL_META[nextSkill].shortVi} (${topic.exercises[nextSkill].length} câu)`}
              </span>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
