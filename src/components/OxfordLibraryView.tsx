import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  FileText,
  Flame,
  Gamepad2,
  Globe,
  Handshake,
  Layers,
  LayoutGrid,
  List,
  Mail,
  Mic,
  MicOff,
  RotateCcw,
  RotateCw,
  Search,
  Shield,
  Target,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  OFFICE_TOPIC_MAP,
  OXFORD_3000_VOCAB,
  OXFORD_DECK_DUCK_IMAGES,
  OXFORD_OFFICE_DECKS,
  OxfordLevel,
  getPrimaryPosKey,
} from '../data/oxford3000';
import {
  OfficeTopicId,
  PlayerProgress,
  TopicModule,
  VisualIconKey,
  VocabItem,
} from '../types/game';
import {
  audioEngine,
  createSpeechRecognition,
  evaluateSpokenResponse,
  SpeechEvalResult,
} from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { VocabRecallRating } from '../utils/storage';
import { CartoonArrowIcon } from './LobbyMascots';
import {
  JournalCornerVines,
  JournalFileTabs,
  StorybookDividerTitle,
} from './StorybookOrnaments';

interface OxfordLibraryViewProps {
  progress: PlayerProgress;
  onBackToMap: () => void;
  onBackToTitle: () => void;
  onToggleMute: () => void;
  onToggleMastered: (wordId: string) => void;
  onRateWord?: (wordId: string, rating: VocabRecallRating) => void;
  onOpenTopicDeck: (topic: TopicModule) => void;
  onOpenCustomDeck: (title: string, vocab: VocabItem[]) => void;
  onOpenArena: (topicId?: string) => void;
}

const ITEMS_PER_PAGE = 24;
const CEFR_FILTERS: ('ALL' | OxfordLevel)[] = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];
const POS_FILTERS: { id: string; label: string }[] = [
  { id: 'ALL', label: 'Mọi từ loại' },
  { id: 'noun', label: 'Danh từ' },
  { id: 'verb', label: 'Động từ' },
  { id: 'adj', label: 'Tính từ' },
  { id: 'adv', label: 'Trạng từ' },
  { id: 'grammar', label: 'Khác & Ngữ pháp' },
];

function renderTopicIcon(key: VisualIconKey, className = 'w-5 h-5') {
  switch (key) {
    case 'mail':
      return <Mail className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'handshake':
      return <Handshake className={className} />;
    case 'chart':
      return <TrendingUp className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'contract':
      return <FileText className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'globe':
      return <Globe className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

export const OxfordLibraryView: React.FC<OxfordLibraryViewProps> = ({
  progress,
  onBackToMap,
  onBackToTitle,
  onToggleMute,
  onToggleMastered,
  onRateWord,
  onOpenTopicDeck,
  onOpenCustomDeck,
  onOpenArena,
}) => {
  const theme = GAME_THEMES[progress.theme ?? 'game_lobby'];
  const masteredSet = useMemo(
    () => new Set(progress.masteredWordIds),
    [progress.masteredWordIds]
  );

  const [selectedCategory, setSelectedCategory] = useState<'ALL' | OfficeTopicId>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | OxfordLevel>('ALL');
  const [selectedPos, setSelectedPos] = useState<string>('ALL');
  const [masteryFilter, setMasteryFilter] = useState<
    'ALL' | 'UNMASTERED' | 'NEED_REVIEW' | 'MASTERED'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [speakingWordId, setSpeakingWordId] = useState<string | null>(null);

  // Upgrade #3 states: collapsible topic grid, grid/list view mode, split practice drawer
  const [showTopicsGrid, setShowTopicsGrid] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedPreviewWord, setSelectedPreviewWord] = useState<VocabItem | null>(null);
  const [srsFeedbackNote, setSrsFeedbackNote] = useState<string | null>(null);
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});

  // Shadowing Mic inside Quick Practice Drawer
  const recController = useMemo(() => createSpeechRecognition(), []);
  const [isRecording, setIsRecording] = useState(false);
  const [speechEval, setSpeechEval] = useState<SpeechEvalResult | null>(null);
  const [micNote, setMicNote] = useState<string | null>(null);

  const oxfordMasteredCount = useMemo(
    () => OXFORD_3000_VOCAB.filter((w) => masteredSet.has(w.id)).length,
    [masteredSet]
  );

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OXFORD_3000_VOCAB.filter((item) => {
      if (selectedCategory !== 'ALL' && item.officeCategory !== selectedCategory) return false;
      if (selectedLevel !== 'ALL' && item.cefrLevel !== selectedLevel) return false;
      if (selectedPos !== 'ALL' && getPrimaryPosKey(item.partOfSpeech) !== selectedPos) {
        return false;
      }
      const isMastered = masteredSet.has(item.id);
      const srsEntry = progress.vocabSrs?.[item.id];
      const needsReview = Boolean(
        srsEntry &&
          (srsEntry.mistakes > 0 ||
            srsEntry.box <= 1 ||
            (srsEntry.nextReviewIso && Date.parse(srsEntry.nextReviewIso) <= Date.now()))
      );
      if (masteryFilter === 'MASTERED' && !isMastered) return false;
      if (masteryFilter === 'UNMASTERED' && isMastered) return false;
      if (masteryFilter === 'NEED_REVIEW' && !needsReview) return false;
      if (q) {
        const match =
          item.word.toLowerCase().includes(q) ||
          item.meaningVi.toLowerCase().includes(q) ||
          item.exampleEn.toLowerCase().includes(q) ||
          item.exampleVi.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    selectedCategory,
    selectedLevel,
    selectedPos,
    masteryFilter,
    searchQuery,
    masteredSet,
    progress.vocabSrs,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / ITEMS_PER_PAGE));

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedLevel, selectedPos, masteryFilter, searchQuery]);

  useEffect(() => {
    setFlippedCardIds({});
  }, [page, selectedCategory, selectedLevel, selectedPos, masteryFilter, searchQuery]);

  // Reset mic & rating feedback whenever preview word changes
  useEffect(() => {
    recController.stop();
    setIsRecording(false);
    setSpeechEval(null);
    setMicNote(null);
    setSrsFeedbackNote(null);
  }, [selectedPreviewWord?.id, recController]);

  useEffect(() => {
    return () => {
      recController.stop();
      audioEngine.stopSpeech();
    };
  }, [recController]);

  const currentPageItems = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredWords.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredWords, page, totalPages]);

  const activeCategoryMeta =
    selectedCategory !== 'ALL' ? OFFICE_TOPIC_MAP[selectedCategory] : null;

  const hasActiveFilters =
    selectedCategory !== 'ALL' ||
    selectedLevel !== 'ALL' ||
    selectedPos !== 'ALL' ||
    masteryFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    audioEngine.playTap();
    setSelectedCategory('ALL');
    setSelectedLevel('ALL');
    setSelectedPos('ALL');
    setMasteryFilter('ALL');
    setSearchQuery('');
  };

  const handleOpenFilteredDeck = () => {
    audioEngine.playFlip();
    if (filteredWords.length === 0) return;

    if (
      selectedCategory !== 'ALL' &&
      selectedLevel === 'ALL' &&
      selectedPos === 'ALL' &&
      masteryFilter === 'ALL' &&
      !searchQuery.trim()
    ) {
      const deckMeta = OFFICE_TOPIC_MAP[selectedCategory];
      onOpenTopicDeck({
        id: `ox_topic_${selectedCategory}`,
        levelId: 'B1',
        titleVi: `Oxford 3000 · ${deckMeta.titleVi}`,
        titleEn: deckMeta.titleEn,
        subtitleVi: `${filteredWords.length} từ vựng công sở`,
        roleTitleVi: `Chủ đề Văn phòng #${deckMeta.order}`,
        imageUrl:
          OXFORD_DECK_DUCK_IMAGES[selectedCategory] ??
          '/src/assets/images/otter_study_library_1797083417738.jpg',
        vocab: filteredWords,
        exercises: { vocabulary: [], listening: [], speaking: [], reading: [], writing: [] },
      });
      return;
    }

    const title = activeCategoryMeta
      ? `Oxford 3000 · ${activeCategoryMeta.titleVi} (Đã lọc)`
      : 'Oxford 3000 Văn phòng (Bộ đang lọc)';
    onOpenCustomDeck(title, filteredWords);
  };

  const handleSpeakWord = (item: VocabItem, rate = 1.0) => {
    audioEngine.speakEnglish(
      item.word,
      rate,
      () => setSpeakingWordId(item.id),
      () => setSpeakingWordId((curr) => (curr === item.id ? null : curr))
    );
  };

  const handleDrawerShadowing = (item: VocabItem) => {
    if (isRecording) {
      recController.stop();
      setIsRecording(false);
      audioEngine.playMicStop();
      return;
    }
    if (!recController.supported) {
      setMicNote('Trình duyệt chưa hỗ trợ Micro. Hãy nghe mẫu và đọc nhẩm theo.');
      handleSpeakWord(item, 0.9);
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
          const res = evaluateSpokenResponse(item.word, transcript);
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

  const handleDrawerRateWord = (item: VocabItem, rating: VocabRecallRating) => {
    if (!onRateWord) return;
    if (rating === 'again') {
      audioEngine.playTap();
      setSrsFeedbackNote('Đã xếp vào danh sách cần ôn sớm!');
    } else {
      audioEngine.playCorrect(rating === 'good' ? 2 : 1);
      setSrsFeedbackNote(
        rating === 'good' ? 'Đã ghi nhận: Nhớ vững (nâng lịch SRS)' : 'Đã ghi nhận: Cần ôn lại sớm'
      );
    }
    onRateWord(item.id, rating);
  };

  const masteryPct = Math.round(
    (oxfordMasteredCount / Math.max(1, OXFORD_3000_VOCAB.length)) * 100
  );

  // When searching, auto-compact topic directory into a quick horizontal bar unless user explicitly reopened it
  const compactTopicStrip = !showTopicsGrid || searchQuery.trim().length > 0;

  const renderDrawerBody = (wordItem: VocabItem) => {
    const isMastered = masteredSet.has(wordItem.id);
    const topicMeta = wordItem.officeCategory
      ? OFFICE_TOPIC_MAP[wordItem.officeCategory]
      : undefined;
    const srsEntry = progress.vocabSrs?.[wordItem.id];
    const hasIpa = Boolean(
      wordItem.ipa && wordItem.ipa.trim() !== '' && wordItem.ipa.trim() !== '/.../'
    );

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b-2 border-[#181424]/15 dark:border-[#4E517A]">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
              <span>{wordItem.cefrLevel ?? 'A1'}</span>
              <span aria-hidden="true" className="mx-1.5 opacity-45">·</span>
              <span>{wordItem.partOfSpeech}</span>
              {topicMeta && (
                <>
                  <span aria-hidden="true" className="mx-1.5 opacity-45">·</span>
                  <span className={theme.accentText}>{topicMeta.titleVi}</span>
                </>
              )}
            </div>
            <h2 className="font-cartoon text-2xl sm:text-3xl font-bold text-[#181424] dark:text-[#F2EFFA] mt-1 break-words">
              {wordItem.word}
            </h2>
            {hasIpa && (
              <div className="font-mono-num text-xs sm:text-sm text-[#554F73] dark:text-[#ACA6CF] mt-0.5">
                {wordItem.ipa}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              setSelectedPreviewWord(null);
            }}
            aria-label="Đóng khung luyện từ"
            className="h-9 w-9 rounded-full bg-[#EAE5F5] dark:bg-[#323456] border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#DDD6F0] dark:hover:bg-[#3C3F66]"
          >
            <X className="w-4 h-4 text-[#181424] dark:text-[#F2EFFA]" />
          </button>
        </div>

        {/* Meaning */}
        <div className="rounded-xl journal-soft-panel p-3.5 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#554F73] dark:text-[#ACA6CF]">
            Nghĩa công sở
          </div>
          <div className={`text-base sm:text-lg font-bold ${theme.accentText} leading-snug`}>
            {wordItem.meaningVi}
          </div>
        </div>

        {/* Audio & Shadowing Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSpeakWord(wordItem, 1.0)}
            className={`min-h-[40px] px-3.5 rounded-xl ${theme.btnPrimary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe (1.0x)</span>
          </button>
          <button
            type="button"
            onClick={() => handleSpeakWord(wordItem, 0.7)}
            className={`min-h-[40px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold cursor-pointer`}
          >
            Chậm 0.7x
          </button>
          <button
            type="button"
            onClick={() => handleDrawerShadowing(wordItem)}
            className={`min-h-[40px] px-3.5 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              isRecording
                ? 'bg-[#FF6B7D] text-white'
                : 'bg-white dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
            }`}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className={`w-4 h-4 ${theme.accentText}`} />}
            <span>{isRecording ? 'Đang nghe...' : 'Nói thử'}</span>
          </button>
        </div>

        {speechEval && (
          <div
            className={`rounded-xl border-2 border-[#181424] dark:border-[#4E517A] px-3 py-2 text-xs font-bold ${
              speechEval.score >= 70
                ? 'bg-[#45D68E] text-[#112A1E]'
                : 'bg-[#FFE380] text-[#181424]'
            }`}
          >
            Độ chuẩn phát âm: {speechEval.score}% ·{' '}
            {speechEval.score >= 80
              ? 'Rất chuẩn!'
              : speechEval.score >= 50
              ? 'Khá tốt, thử lại để tròn âm'
              : `Hệ thống nghe: "${speechEval.transcript}"`}
          </div>
        )}

        {micNote && (
          <p className="text-xs font-medium text-[#554F73] dark:text-[#ACA6CF]">{micNote}</p>
        )}

        {/* Context Example */}
        <div className="rounded-xl journal-soft-panel p-3.5 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
              &ldquo;{wordItem.exampleEn}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => audioEngine.speakEnglish(wordItem.exampleEn, 0.95)}
              aria-label="Nghe câu ví dụ"
              className="p-1.5 rounded-lg hover:bg-[#EAE5F5] dark:hover:bg-[#323456] shrink-0 cursor-pointer"
            >
              <Volume2 className={`w-4 h-4 ${theme.accentText}`} />
            </button>
          </div>
          <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
            {wordItem.exampleVi}
          </p>
        </div>

        {/* Office Tip */}
        {wordItem.tipVi && (
          <p className="text-xs text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed">
            <strong className={theme.accentText}>Ngữ cảnh công sở: </strong>
            {wordItem.tipVi}
          </p>
        )}

        {/* SRS Rating Buttons */}
        {onRateWord && (
          <div className="pt-3 border-t-2 border-[#181424]/15 dark:border-[#4E517A] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#322C4A] dark:text-[#D6D0F0]">
              <span>Đánh giá mức nhớ (Lịch SRS):</span>
              {srsEntry && (
                <span className="font-mono-num text-[#554F73] dark:text-[#CFC8F3]">
                  Box {srsEntry.box}/4
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDrawerRateWord(wordItem, 'again')}
                className="min-h-[38px] px-2 rounded-xl bg-[#F8D3DA] hover:brightness-95 border-2 border-[#181424] text-xs font-bold text-[#181424] cursor-pointer"
              >
                Quên rồi
              </button>
              <button
                type="button"
                onClick={() => handleDrawerRateWord(wordItem, 'hard')}
                className="min-h-[38px] px-2 rounded-xl bg-[#FFE380] hover:brightness-95 border-2 border-[#181424] text-xs font-bold text-[#181424] cursor-pointer"
              >
                Cần ôn
              </button>
              <button
                type="button"
                onClick={() => handleDrawerRateWord(wordItem, 'good')}
                className={`min-h-[38px] px-2 rounded-xl ${theme.mintBand} hover:brightness-95 border-2 border-[#181424] text-xs font-bold cursor-pointer`}
              >
                Nhớ vững
              </button>
            </div>
            {srsFeedbackNote && (
              <p className={`text-[11px] font-bold ${theme.accentText}`}>{srsFeedbackNote}</p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (!isMastered) audioEngine.playCorrect(2);
            else audioEngine.playTap();
            onToggleMastered(wordItem.id);
          }}
          className={`btn-game-3d w-full min-h-[42px] px-4 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
            isMastered
              ? `${theme.mintBand}`
              : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isMastered ? 'Đã thuộc từ này' : 'Đánh dấu đã thuộc'}</span>
        </button>
      </div>
    );
  };

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-12 pb-safe`}>
      {/* Compact Header HUD */}
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1260px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playTap();
                onBackToMap();
              }}
              aria-label="Quay lại Bản đồ Chiến dịch"
              className={`h-10 w-10 rounded-full ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-cartoon text-sm sm:text-xl font-bold text-white text-cartoon-crisp leading-tight truncate">
                Kho Từ Vựng Oxford 3000 Văn Phòng
              </div>
              <div className="hidden sm:block text-xs font-semibold text-[#52E09A] truncate">
                Toàn bộ {OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} từ A1–C1 phân theo 10 chủ đề công sở
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 text-sm font-mono-num font-bold text-white">
              <Flame className="w-4 h-4 text-[#FFCA58] fill-[#FFCA58]" />
              <span>{progress.streakDays} ngày</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-mono-num font-bold text-[#FFCA58] bg-[#221E43] dark:bg-[#161526] border-2 border-[#181424] dark:border-[#4E517A] rounded-xl px-2.5 py-1.5 shadow-[0_2px_0_#181424]">
              <Trophy className="w-4 h-4 text-[#52E09A]" />
              <span>{progress.xp} XP</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`h-10 w-10 rounded-xl ${theme.btnSecondary} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-3 sm:px-8 pt-4 sm:pt-6">
        <div className="max-w-[1260px] mx-auto">
          <JournalFileTabs
            tabs={[
              {
                id: 'map',
                label: 'CHẶNG HỌC',
                colorClass: theme.tanBand,
                onClick: onBackToMap,
              },
              {
                id: 'oxford',
                label: 'OXFORD 3000',
                colorClass: theme.mintBand,
                active: true,
                onClick: () => {},
              },
              {
                id: 'arena',
                label: '5 GAME TỪ VỰNG',
                colorClass: theme.lavenderBand,
                onClick: () =>
                  onOpenArena(
                    selectedCategory !== 'ALL' ? `ox_topic_${selectedCategory}` : 'ox_all_3000'
                  ),
              },
              {
                id: 'home',
                label: 'TRANG CHỦ',
                colorClass: theme.tanBand,
                onClick: onBackToTitle,
              },
            ]}
          />

          <div className={`relative rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-6`}>
            <JournalCornerVines />

            {/* Top Overview Banner */}
            <section className="rounded-2xl journal-inner-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0 flex-1">
                <div className={`text-xs font-bold ${theme.accentText}`}>
                  Bộ từ chuẩn Quốc tế · Ngữ cảnh Giao tiếp &amp; Vận hành Công sở
                </div>
                <h1 className="font-cartoon text-xl sm:text-2xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                  Từ điển <span className="marker-highlight">{OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} Từ Oxford 3000</span> theo Chủ đề Văn phòng
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5">
                  <div className="flex items-center gap-2.5 min-w-0 w-full sm:max-w-sm">
                    <div className="flex-1 h-3 bg-dotted-track border-[2.5px] border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${theme.progressFill} transition-all duration-200`}
                        style={{ width: `${masteryPct}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#181424] dark:text-[#F2EFFA] whitespace-nowrap">
                      Đã thuộc {oxfordMasteredCount}/{OXFORD_3000_VOCAB.length} ({masteryPct}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={filteredWords.length === 0}
                  onClick={handleOpenFilteredDeck}
                  className={`min-h-[44px] px-4 rounded-xl ${theme.btnSecondary} disabled:opacity-45 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 text-center sm:whitespace-nowrap cursor-pointer`}
                >
                  <Layers className={`w-4 h-4 ${theme.accentText} shrink-0`} />
                  <span>Học Thẻ 3D ({filteredWords.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    onOpenArena(
                      selectedCategory !== 'ALL' ? `ox_topic_${selectedCategory}` : 'ox_all_3000'
                    );
                  }}
                  className={`min-h-[44px] px-5 rounded-xl ${theme.btnPrimary} text-xs sm:text-sm font-bold flex items-center justify-center gap-2 text-center whitespace-normal sm:whitespace-nowrap cursor-pointer`}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>
                    {activeCategoryMeta
                      ? `Chơi 5 Mini-Game Chủ đề #${activeCategoryMeta.order}`
                      : 'Chơi 5 Mini-Game Oxford'}
                  </span>
                </button>
              </div>
            </section>

            {/* 10 Office Topics Directory (Collapsible or Compact Strip) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StorybookDividerTitle title="10 CHỦ ĐỀ NGỮ CẢNH VĂN PHÒNG" />
                <div className="flex items-center gap-2">
                  {selectedCategory !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setSelectedCategory('ALL');
                      }}
                      className={`min-h-[34px] px-3 rounded-lg ${theme.btnDashed} text-xs font-bold cursor-pointer whitespace-nowrap`}
                    >
                      Tất cả 10 chủ đề
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setShowTopicsGrid((v) => !v);
                    }}
                    className={`min-h-[34px] px-3 rounded-lg ${theme.btnSecondary} text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap`}
                  >
                    {compactTopicStrip ? (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Mở 10 chủ đề</span>
                      </>
                    ) : (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Thu gọn chủ đề</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {compactTopicStrip ? (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setSelectedCategory('ALL');
                    }}
                    className={`min-h-[36px] px-3 rounded-xl border-[2.5px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === 'ALL'
                        ? `${theme.mintBand} border-[#181424] shadow-[0_2px_0_#181424]`
                        : 'bg-white dark:bg-[#292B48] border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                    }`}
                  >
                    Tất cả ({OXFORD_3000_VOCAB.length})
                  </button>
                  {OXFORD_OFFICE_DECKS.map((deck) => {
                    const isActive = selectedCategory === deck.meta.id;
                    return (
                      <button
                        key={deck.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setSelectedCategory((curr) =>
                            curr === deck.meta.id ? 'ALL' : deck.meta.id
                          );
                        }}
                        className={`min-h-[36px] px-3 rounded-xl border-[2.5px] text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                          isActive
                            ? `${theme.mintBand} border-[#181424] shadow-[0_2px_0_#181424]`
                            : 'bg-white dark:bg-[#292B48] border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA] hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                        }`}
                      >
                        <span>#{deck.meta.order} {deck.meta.titleVi}</span>
                        <span className="font-mono-num opacity-75">({deck.vocab.length})</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                  {OXFORD_OFFICE_DECKS.map((deck) => {
                    const isActive = selectedCategory === deck.meta.id;
                    const doneInTopic = deck.vocab.filter((w) => masteredSet.has(w.id)).length;
                    const pct = Math.round((doneInTopic / Math.max(1, deck.vocab.length)) * 100);

                    return (
                      <motion.div
                        key={deck.id}
                        whileHover={{ y: -2 }}
                        className={`rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                          isActive
                            ? `${deck.meta.bandBg} text-[#181424] border-[3px] border-[#181424] shadow-[0_4px_0_#181424]`
                            : 'journal-inner-card hover:bg-[#F6F1E5] dark:hover:bg-[#323456]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setSelectedCategory((curr) =>
                              curr === deck.meta.id ? 'ALL' : deck.meta.id
                            );
                          }}
                          className="text-left space-y-2 cursor-pointer w-full"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl ${deck.meta.iconBg} border-[2.5px] border-[#181424] flex items-center justify-center shrink-0`}
                            >
                              {renderTopicIcon(deck.meta.visualKey, `w-5 h-5 ${deck.meta.iconColor}`)}
                            </div>
                            <div className={`text-right font-mono-num text-xs font-bold ${isActive ? 'text-[#181424]' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                              <div>{deck.vocab.length} từ</div>
                              <div className={`text-[11px] ${isActive ? 'text-[#112A1E]' : theme.accentText}`}>
                                {doneInTopic} thuộc
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className={`text-[11px] font-bold ${isActive ? 'text-[#322C4A]' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                              Chủ đề #{deck.meta.order} · A1:{deck.levelCounts.A1} · A2:{deck.levelCounts.A2} · B1:{deck.levelCounts.B1} · B2:{deck.levelCounts.B2} · C1:{deck.levelCounts.C1}
                            </div>
                            <h3 className={`font-cartoon text-sm sm:text-base font-bold leading-snug mt-0.5 ${isActive ? 'text-[#181424]' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                              {deck.meta.titleVi}
                            </h3>
                            <p className={`text-xs leading-relaxed mt-1 line-clamp-2 ${isActive ? 'text-[#322C4A]' : 'text-[#322C4A] dark:text-[#D6D0F0]'}`}>
                              {deck.meta.usageContextVi}
                            </p>
                          </div>

                          <div className="h-2 bg-dotted-track border-2 border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
                            <div
                              className={`h-full ${theme.progressFill}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>

                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t-2 border-[#181424]/15 dark:border-[#4E517A]">
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playFlip();
                              onOpenTopicDeck({
                                id: deck.id,
                                levelId: 'B1',
                                titleVi: `Oxford 3000 · ${deck.meta.titleVi}`,
                                titleEn: deck.meta.titleEn,
                                subtitleVi: `${deck.vocab.length} từ vựng công sở`,
                                roleTitleVi: `Chủ đề Văn phòng #${deck.meta.order}`,
                                imageUrl:
                                  OXFORD_DECK_DUCK_IMAGES[deck.meta.id] ??
                                  '/src/assets/images/otter_study_library_1797083417738.jpg',
                                vocab: deck.vocab,
                                exercises: {
                                  vocabulary: [],
                                  listening: [],
                                  speaking: [],
                                  reading: [],
                                  writing: [],
                                },
                              });
                            }}
                            className="min-h-[34px] px-2 rounded-lg bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] border-2 border-[#181424] dark:border-[#4E517A] text-[11px] font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer whitespace-nowrap"
                          >
                            Thẻ lật 3D
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              onOpenArena(deck.id);
                            }}
                            className={`min-h-[34px] px-2 rounded-lg ${theme.lavenderBand} hover:brightness-95 border-2 border-[#181424] dark:border-[#4E517A] text-[11px] font-bold cursor-pointer whitespace-nowrap`}
                          >
                            5 Mini-Game
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Search, Filter & View Mode Controls */}
            <section className="space-y-3 pt-3 border-t-2 border-white/15">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-xl">
                  <Search className="w-4 h-4 text-[#554F73] dark:text-[#ACA6CF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm từ tiếng Anh, nghĩa tiếng Việt hoặc ví dụ văn phòng..."
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-[#292B48] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-sm font-medium text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#554F73] dark:placeholder:text-[#ACA6CF] focus:outline-none focus:ring-2 focus:ring-[#52E09A]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#554F73] dark:text-[#ACA6CF] hover:text-[#181424] dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* CEFR Level Filter Buttons */}
                  <div className="w-full sm:w-auto flex items-center gap-1 p-1 rounded-xl bg-[#221E43] dark:bg-[#191A2E] border-[2.5px] border-[#181424] dark:border-[#4E517A] overflow-x-auto no-scrollbar">
                    {CEFR_FILTERS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setSelectedLevel(lvl);
                        }}
                        className={`flex-1 sm:flex-initial min-h-[36px] px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap text-center cursor-pointer ${
                          selectedLevel === lvl
                            ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424] shadow-sm'
                            : 'text-[#D6D0F0] hover:text-white'
                        }`}
                      >
                        {lvl === 'ALL' ? 'Mọi cấp' : lvl}
                      </button>
                    ))}
                  </div>

                  {/* POS Dropdown */}
                  <select
                    aria-label="Lọc theo từ loại"
                    value={selectedPos}
                    onChange={(e) => {
                      audioEngine.playTap();
                      setSelectedPos(e.target.value);
                    }}
                    className="w-full sm:w-auto min-w-0 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#292B48] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer focus:outline-none"
                  >
                    {POS_FILTERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  {/* Mastery Status Filter */}
                  <select
                    aria-label="Lọc theo trạng thái thuộc"
                    value={masteryFilter}
                    onChange={(e) => {
                      audioEngine.playTap();
                      setMasteryFilter(
                        e.target.value as 'ALL' | 'UNMASTERED' | 'NEED_REVIEW' | 'MASTERED'
                      );
                    }}
                    className="w-full sm:w-auto min-w-0 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#292B48] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer focus:outline-none"
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    <option value="UNMASTERED">Chưa thuộc</option>
                    <option value="NEED_REVIEW">Cần ôn / Hay nhầm</option>
                    <option value="MASTERED">Đã thuộc</option>
                  </select>

                  {/* View Mode Switcher: Grid vs Compact List */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#221E43] dark:bg-[#191A2E] border-[2.5px] border-[#181424] dark:border-[#4E517A]">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setViewMode('grid');
                      }}
                      aria-label="Hiển thị dạng thẻ"
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        viewMode === 'grid'
                          ? 'bg-[#FFCA58] text-[#181424] border border-[#181424]'
                          : 'text-[#D6D0F0] hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Thẻ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setViewMode('list');
                      }}
                      aria-label="Hiển thị dạng bảng gọn"
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        viewMode === 'list'
                          ? 'bg-[#FFCA58] text-[#181424] border border-[#181424]'
                          : 'text-[#D6D0F0] hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Danh sách</span>
                    </button>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className={`min-h-[44px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Đặt lại</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#D6D0F0]">
                <span>
                  Hiển thị <strong className="font-mono-num text-[#52E09A]">{filteredWords.length.toLocaleString('vi-VN')}</strong> từ
                  {activeCategoryMeta ? ` thuộc chủ đề "${activeCategoryMeta.titleVi}"` : ''}
                  <span className="hidden sm:inline opacity-80">
                    {viewMode === 'grid'
                      ? ' · Chạm thẻ để lật 3D xem nghĩa & ví dụ · Bấm Luyện từ để luyện nói & SRS'
                      : ' · Chạm vào bất kỳ từ nào để luyện nói & đánh giá SRS'}
                  </span>
                </span>
                <div className="flex items-center gap-2.5">
                  {viewMode === 'grid' && currentPageItems.length > 0 && (() => {
                    const allFlipped = currentPageItems.every((w) => flippedCardIds[w.id]);
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          if (allFlipped) {
                            setFlippedCardIds({});
                          } else {
                            const next: Record<string, boolean> = {};
                            currentPageItems.forEach((w) => {
                              next[w.id] = true;
                            });
                            setFlippedCardIds(next);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#221E43] dark:bg-[#191A2E] hover:bg-[#322C5D] border-2 border-[#181424] dark:border-[#4E517A] text-xs font-bold text-[#FFCA58] cursor-pointer transition-colors"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>{allFlipped ? 'Úp tất cả' : 'Lật tất cả'}</span>
                      </button>
                    );
                  })()}
                  <span className="font-mono-num text-xs text-[#EBE7F9]">
                    Trang {Math.min(page, totalPages)} / {totalPages}
                  </span>
                </div>
              </div>
            </section>

            {/* Word Catalog + Optional Split Desktop Practice Drawer */}
            <div className={selectedPreviewWord ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start' : ''}>
              <div className={selectedPreviewWord ? 'xl:col-span-8 min-w-0' : ''}>
                {currentPageItems.length === 0 ? (
                  <div className="rounded-2xl journal-inner-card p-8 text-center space-y-3">
                    <p className="font-cartoon text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                      Không tìm thấy từ vựng phù hợp bộ lọc hiện tại
                    </p>
                    <p className="text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                      Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ kho Oxford 3000.
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className={`min-h-[42px] px-5 rounded-xl ${theme.btnPrimary} text-sm font-bold cursor-pointer`}
                    >
                      Đặt lại bộ lọc
                    </button>
                  </div>
                ) : viewMode === 'list' ? (
                  /* COMPACT LIST VIEW */
                  <div className="rounded-2xl journal-inner-card divide-y-2 divide-[#181424]/15 dark:divide-[#4E517A] overflow-hidden">
                    {currentPageItems.map((item) => {
                      const isMastered = masteredSet.has(item.id);
                      const isSelected = selectedPreviewWord?.id === item.id;
                      const topicMeta = item.officeCategory
                        ? OFFICE_TOPIC_MAP[item.officeCategory]
                        : undefined;
                      const isSpeaking = speakingWordId === item.id;

                      return (
                        <div
                          key={item.id}
                          className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                            isSelected
                              ? 'bg-[#FFE380]/75 dark:bg-[#4A3D1C]'
                              : isMastered
                              ? 'bg-[#D7F7E6]/75 dark:bg-[#1E3B2E]/75'
                              : 'hover:bg-[#EAE5F5]/65 dark:hover:bg-[#323456]/65'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setSelectedPreviewWord(item);
                            }}
                            className="flex-1 min-w-0 text-left flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 cursor-pointer"
                          >
                            <div className="flex items-center gap-2 sm:min-w-[165px]">
                              <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#EAE5F5] dark:bg-[#323456] border border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA]">
                                {item.cefrLevel ?? 'A1'}
                              </span>
                              <span className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA] truncate">
                                {item.word}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2 text-xs sm:text-sm">
                              <span className={`font-bold ${theme.accentText}`}>
                                {item.meaningVi}
                              </span>
                              <span className="text-[#554F73] dark:text-[#ACA6CF] text-xs">
                                · {item.partOfSpeech}
                                {topicMeta ? ` · ${topicMeta.titleVi}` : ''}
                              </span>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSpeakWord(item)}
                              aria-label={`Phát âm ${item.word}`}
                              className={`h-9 w-9 sm:h-8 sm:w-8 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center cursor-pointer ${
                                isSpeaking
                                  ? 'bg-[#FFCA58] text-[#181424]'
                                  : 'bg-[#F6F1E5] dark:bg-[#22243E] text-[#181424] dark:text-[#F2EFFA]'
                              }`}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!isMastered) audioEngine.playCorrect(2);
                                else audioEngine.playTap();
                                onToggleMastered(item.id);
                              }}
                              aria-label={isMastered ? 'Bỏ đánh dấu đã thuộc' : 'Đánh dấu đã thuộc'}
                              className={`h-9 sm:h-8 px-2.5 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center gap-1 cursor-pointer ${
                                isMastered
                                  ? `${theme.mintBand}`
                                  : 'bg-[#F6F1E5] dark:bg-[#22243E] text-[#181424] dark:text-[#F2EFFA]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span className="hidden md:inline">{isMastered ? 'Đã thuộc' : 'Thuộc'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* GRID CARD VIEW (Smooth 3D Flippable Cards) */
                  <div
                    className={`grid grid-cols-1 md:grid-cols-2 ${
                      selectedPreviewWord ? 'xl:grid-cols-2' : 'lg:grid-cols-3'
                    } gap-3.5`}
                  >
                    {currentPageItems.map((item) => {
                      const isMastered = masteredSet.has(item.id);
                      const isSelected = selectedPreviewWord?.id === item.id;
                      const isFlipped = Boolean(flippedCardIds[item.id]);
                      const topicMeta = item.officeCategory
                        ? OFFICE_TOPIC_MAP[item.officeCategory]
                        : undefined;
                      const isSpeaking = speakingWordId === item.id;

                      const toggleFlip = () => {
                        audioEngine.playTap();
                        setFlippedCardIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }));
                      };

                      const cardSurfaceClass = isSelected
                        ? 'bg-[#FFE380] dark:bg-[#4A3D1C] text-[#181424] dark:text-[#F2EFFA] border-[3px] border-[#181424] dark:border-[#FFCA58] shadow-[0_4px_0_#181424]'
                        : isMastered
                        ? 'bg-[#D7F7E6] dark:bg-[#1E3B2E] text-[#181424] dark:text-[#F2EFFA] border-[3px] border-[#181424] dark:border-[#52E09A] shadow-[0_4px_0_#181424]'
                        : 'journal-inner-card';

                      const backSurfaceClass = isSelected
                        ? 'bg-[#FFF0B3] dark:bg-[#52431F] text-[#181424] dark:text-[#F2EFFA] border-[3px] border-[#181424] dark:border-[#FFCA58] shadow-[0_4px_0_#181424]'
                        : isMastered
                        ? 'bg-[#C4F2DA] dark:bg-[#1A3529] text-[#181424] dark:text-[#F2EFFA] border-[3px] border-[#181424] dark:border-[#52E09A] shadow-[0_4px_0_#181424]'
                        : 'bg-[#FFFDF7] dark:bg-[#232542] text-[#181424] dark:text-[#F2EFFA] border-[3px] border-[#181424] dark:border-[#6B6EA3] shadow-[0_4px_0_#181424]';

                      return (
                        <div key={item.id} className="perspective-1400">
                          <motion.article
                            role="button"
                            tabIndex={0}
                            aria-pressed={isFlipped}
                            aria-label={`${item.word} — ${isFlipped ? 'chạm để úp thẻ' : 'chạm để lật 3D xem nghĩa'}`}
                            onClick={toggleFlip}
                            onKeyDown={(e) => {
                              if (e.target !== e.currentTarget) return;
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleFlip();
                              }
                            }}
                            animate={{ rotateY: isFlipped ? 180 : 0 }}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            transition={{
                              rotateY: { type: 'spring', stiffness: 215, damping: 23, mass: 0.85 },
                              y: { duration: 0.16, ease: 'easeOut' },
                              scale: { duration: 0.12 },
                            }}
                            className="flip-card-3d relative w-full min-h-[268px] cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#FFCA58]/80 rounded-2xl"
                          >
                            {/* FRONT FACE: English Word & Metadata */}
                            <div
                              className={`flip-face-front absolute inset-0 rounded-2xl p-4 flex flex-col justify-between gap-3 ${cardSurfaceClass}`}
                            >
                              <div className="flex items-start justify-between gap-2 text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
                                <span className="leading-snug min-w-0 break-words">
                                  <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                    {item.cefrLevel ?? 'A1'}
                                  </span>
                                  <span aria-hidden="true" className="mx-1.5 opacity-45">·</span>
                                  <span>{item.partOfSpeech}</span>
                                  {topicMeta && (
                                    <>
                                      <span aria-hidden="true" className="mx-1.5 opacity-45">·</span>
                                      <span className={isSelected || isMastered ? 'text-[#112A1E] dark:text-[#52E09A]' : theme.accentText}>
                                        {topicMeta.titleVi}
                                      </span>
                                    </>
                                  )}
                                  {progress.vocabSrs?.[item.id] && (
                                    <>
                                      <span aria-hidden="true" className="mx-1.5 opacity-45">·</span>
                                      <span className="font-mono-num text-[#554F73] dark:text-[#CFC8F3]">
                                        Box {progress.vocabSrs[item.id].box}/4
                                      </span>
                                    </>
                                  )}
                                </span>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeakWord(item);
                                  }}
                                  aria-label={`Phát âm từ ${item.word}`}
                                  className={`h-8 w-8 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    isSpeaking
                                      ? 'bg-[#FFCA58] text-[#181424]'
                                      : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
                                  }`}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-2">
                                <h3 className="font-cartoon text-2xl sm:text-[26px] font-bold text-[#181424] dark:text-[#F2EFFA] leading-tight break-words">
                                  {item.word}
                                </h3>
                                {item.ipa && (
                                  <span className="mt-1 font-mono-num text-xs font-semibold text-[#554F73] dark:text-[#B9B3DF]">
                                    {item.ipa}
                                  </span>
                                )}
                                <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#554F73] dark:text-[#B9B3DF] bg-[#F6F1E5]/90 dark:bg-[#1E2038] border border-[#181424]/20 dark:border-[#4E517A] px-2.5 py-1 rounded-full">
                                  <RotateCw className="w-3 h-3" />
                                  <span>Chạm thẻ lật 3D xem nghĩa</span>
                                </span>
                              </div>

                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="pt-2 border-t-2 border-[#181424]/15 dark:border-[#4E517A] flex items-center justify-between gap-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isMastered) {
                                      audioEngine.playCorrect(2);
                                    } else {
                                      audioEngine.playTap();
                                    }
                                    onToggleMastered(item.id);
                                  }}
                                  className={`btn-game-3d flex-1 min-h-[38px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                    isMastered
                                      ? `${theme.mintBand}`
                                      : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    setSelectedPreviewWord(item);
                                  }}
                                  className={`min-h-[38px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold cursor-pointer`}
                                >
                                  Luyện từ
                                </button>
                              </div>
                            </div>

                            {/* BACK FACE: Vietnamese Meaning & Example */}
                            <div
                              className={`flip-face-back absolute inset-0 rounded-2xl p-4 flex flex-col justify-between gap-2.5 overflow-hidden ${backSurfaceClass}`}
                            >
                              {isFlipped && (
                                <span
                                  aria-hidden="true"
                                  className="animate-flip-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 dark:via-white/15 to-transparent"
                                />
                              )}

                              <div className="space-y-2 relative z-10 min-h-0 flex-1 flex flex-col">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
                                      <span className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                                        {item.word}
                                      </span>
                                      <span aria-hidden="true" className="opacity-45">·</span>
                                      <span>{item.partOfSpeech}</span>
                                    </div>
                                    <div className={`text-base sm:text-lg font-cartoon font-bold ${isSelected || isMastered ? 'text-[#112A1E] dark:text-[#52E09A]' : theme.accentText} leading-snug line-clamp-2`}>
                                      {item.meaningVi}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSpeakWord(item);
                                      }}
                                      aria-label={`Phát âm từ ${item.word}`}
                                      className={`h-8 w-8 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center cursor-pointer transition-colors ${
                                        isSpeaking
                                          ? 'bg-[#FFCA58] text-[#181424]'
                                          : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
                                      }`}
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="rounded-xl journal-soft-panel p-2.5 space-y-1 flex-1 flex flex-col justify-center"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-xs font-semibold text-[#181424] dark:text-[#F2EFFA] leading-snug line-clamp-2">
                                      &ldquo;{item.exampleEn}&rdquo;
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => audioEngine.speakEnglish(item.exampleEn, 0.95)}
                                      aria-label={`Nghe câu ví dụ của ${item.word}`}
                                      className="p-1 rounded hover:bg-[#EAE5F5] dark:hover:bg-[#323456] shrink-0 cursor-pointer"
                                    >
                                      <Volume2 className={`w-3.5 h-3.5 ${theme.accentText}`} />
                                    </button>
                                  </div>
                                  <p className="text-[11px] text-[#322C4A] dark:text-[#D6D0F0] leading-snug line-clamp-2">
                                    {item.exampleVi}
                                  </p>
                                </div>
                              </div>

                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="relative z-10 pt-2 border-t-2 border-[#181424]/15 dark:border-[#4E517A] flex items-center justify-between gap-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isMastered) {
                                      audioEngine.playCorrect(2);
                                    } else {
                                      audioEngine.playTap();
                                    }
                                    onToggleMastered(item.id);
                                  }}
                                  className={`btn-game-3d flex-1 min-h-[38px] px-3 rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                    isMastered
                                      ? `${theme.mintBand}`
                                      : 'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#F2EFFA]'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    setSelectedPreviewWord(item);
                                  }}
                                  className={`min-h-[38px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold cursor-pointer`}
                                >
                                  Luyện từ
                                </button>
                              </div>
                            </div>
                          </motion.article>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Desktop Split Quick-Practice Panel */}
              {selectedPreviewWord && (
                <aside
                  aria-label="Khung luyện tập từ vựng nhanh"
                  className="hidden xl:block xl:col-span-4 sticky top-20 rounded-2xl journal-inner-card p-5"
                >
                  {renderDrawerBody(selectedPreviewWord)}
                </aside>
              )}
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="pt-4 border-t-2 border-white/15 flex flex-wrap items-center justify-center sm:justify-between gap-3">
                <div className="text-xs sm:text-sm font-mono-num font-bold text-[#D6D0F0]">
                  Hiển thị {((page - 1) * ITEMS_PER_PAGE + 1).toLocaleString('vi-VN')} –{' '}
                  {Math.min(page * ITEMS_PER_PAGE, filteredWords.length).toLocaleString('vi-VN')} trên{' '}
                  {filteredWords.length.toLocaleString('vi-VN')} từ
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      audioEngine.playTap();
                      setPage(1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[42px] px-3 rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold cursor-pointer disabled:cursor-not-allowed`}
                  >
                    Đầu
                  </button>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      audioEngine.playTap();
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[42px] px-3.5 rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Trước</span>
                  </button>

                  <span className="font-mono-num text-xs sm:text-sm font-bold text-white px-2">
                    {page} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      audioEngine.playTap();
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[42px] px-3.5 rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed`}
                  >
                    <span>Sau</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      audioEngine.playTap();
                      setPage(totalPages);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[42px] px-3 rounded-xl ${theme.btnSecondary} disabled:opacity-40 text-xs font-bold cursor-pointer disabled:cursor-not-allowed`}
                  >
                    Cuối
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile / Tablet Modal Drawer for Quick Word Practice */}
      <AnimatePresence>
        {selectedPreviewWord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="xl:hidden fixed inset-0 z-50 bg-[#181424]/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSelectedPreviewWord(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-5 pb-safe`}
            >
              <div className="w-10 h-1.5 rounded-full bg-white/30 mx-auto mb-3 sm:hidden" aria-hidden="true" />
              <div className="rounded-2xl journal-inner-card p-4 sm:p-5">
                {renderDrawerBody(selectedPreviewWord)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
