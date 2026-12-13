import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Check,
  Delete,
  Flame,
  Grid3X3,
  Heart,
  HelpCircle,
  Layers,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TOPICS } from '../data/curriculum';
import {
  OXFORD_3000_VOCAB,
  OXFORD_OFFICE_DECKS,
} from '../data/oxford3000';
import {
  CustomVocabDeck,
  GameThemeId,
  PlayerProgress,
  VocabItem,
  VocabMiniGameId,
  VocabSrsEntry,
} from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import {
  buildCrosswordPuzzle,
  buildSpeedSortingRound,
  CrosswordEntry,
  getAllCurriculumVocab,
  getAllKnownVocab,
  getDueVocabItems,
  getWeakVocabItems,
  prioritizeWordsBySrs,
} from '../utils/vocabGamesEngine';
import { CartoonArrowIcon } from './LobbyMascots';
import {
  JournalCornerVines,
  JournalFileTabs,
  SparkleStarIcon,
  StorybookDividerTitle,
} from './StorybookOrnaments';
import { VocabImportModal } from './VocabImportModal';
import { VocabSceneIllustration } from './VocabSceneIllustration';

interface VocabMiniGamesArenaProps {
  progress: PlayerProgress;
  initialTopicId?: string;
  initialCustomDeckId?: string;
  onBackToMap: () => void;
  onBackToTitle: () => void;
  onOpenOxfordLibrary: () => void;
  onToggleMute: () => void;
  onSaveCustomDeck: (deck: CustomVocabDeck) => void;
  onDeleteCustomDeck: (deckId: string) => void;
  onOpenVocabDeck: (deckTitle: string, vocab: VocabItem[]) => void;
  onCompleteMiniGame: (params: {
    gameId: VocabMiniGameId;
    xpEarned: number;
    scorePercent: number;
    wordOutcomes: { wordId: string; correct: boolean }[];
  }) => void;
}

interface MiniGameCardMeta {
  id: VocabMiniGameId;
  titleVi: string;
  subtitleVi: string;
  tagVi: string;
  boxBg: string;
  iconColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MINI_GAMES: MiniGameCardMeta[] = [
  {
    id: 'memory_match',
    titleVi: 'Lật thẻ Ghép đôi',
    subtitleVi: 'Tìm cặp Từ tiếng Anh ↔ Nghĩa tiếng Việt & nghe phát âm chuẩn.',
    tagVi: 'Dual-Coding',
    boxBg: 'bg-[#45D68E]',
    iconColor: 'text-[#112A1E]',
    icon: Layers,
  },
  {
    id: 'word_scramble',
    titleVi: 'Ghép chữ Giải mã',
    subtitleVi: 'Nhìn tranh gợi ý & ghép các mảnh chữ cái thành từ hoàn chỉnh.',
    tagVi: 'Chính tả sâu',
    boxBg: 'bg-[#FFCA58]',
    iconColor: 'text-[#181424]',
    icon: Shuffle,
  },
  {
    id: 'speed_sorting',
    titleVi: 'Phân loại Thần tốc',
    subtitleVi: 'Phản xạ nhanh phân loại từ vựng vào 2 rổ ngữ cảnh công sở.',
    tagVi: 'Phản xạ 8s',
    boxBg: 'bg-[#85D7FF]',
    iconColor: 'text-[#102A43]',
    icon: Zap,
  },
  {
    id: 'boss_fight',
    titleVi: 'Đấu Trùm Ôn tập',
    subtitleVi: 'Chiến đấu với Trùm Deadline bằng Spaced Repetition nhắc lại từ yếu.',
    tagVi: 'Boss + SRS',
    boxBg: 'bg-[#FF758F]',
    iconColor: 'text-white',
    icon: Swords,
  },
  {
    id: 'mini_crossword',
    titleVi: 'Ô chữ Nhật ký',
    subtitleVi: 'Giải ô chữ giao nhau hàng ngang – dọc theo tình huống đi làm.',
    tagVi: 'Ngữ nghĩa',
    boxBg: 'bg-[#CFC8F3]',
    iconColor: 'text-[#181424]',
    icon: Grid3X3,
  },
];

type DeckGroupFilter = 'srs' | 'oxford' | 'curriculum' | 'custom';

interface DeckOption {
  id: string;
  group: DeckGroupFilter;
  label: string;
  sublabel: string;
  vocab: VocabItem[];
  isCustom?: boolean;
}

interface GameSummary {
  gameId: VocabMiniGameId;
  titleVi: string;
  xpEarned: number;
  scorePercent: number;
  detailLine: string;
  wordOutcomes: { wordId: string; correct: boolean }[];
}

export const VocabMiniGamesArena: React.FC<VocabMiniGamesArenaProps> = ({
  progress,
  initialTopicId,
  initialCustomDeckId,
  onBackToMap,
  onBackToTitle,
  onOpenOxfordLibrary,
  onToggleMute,
  onOpenVocabDeck,
  onSaveCustomDeck,
  onDeleteCustomDeck,
  onCompleteMiniGame,
}) => {
  const theme = GAME_THEMES[progress.theme ?? 'game_lobby'];
  const allCurriculumVocab = useMemo(() => getAllCurriculumVocab(), []);
  const allKnownVocab = useMemo(
    () => getAllKnownVocab(progress.customVocabDecks),
    [progress.customVocabDecks]
  );
  const dueSrsVocab = useMemo(
    () => getDueVocabItems(progress.vocabSrs, allKnownVocab),
    [progress.vocabSrs, allKnownVocab]
  );
  const weakSrsVocab = useMemo(
    () => getWeakVocabItems(progress.vocabSrs, allKnownVocab),
    [progress.vocabSrs, allKnownVocab]
  );

  const deckOptions: DeckOption[] = useMemo(() => {
    const srsList: DeckOption[] = [];
    if (dueSrsVocab.length > 0) {
      srsList.push({
        id: 'srs_due',
        group: 'srs',
        label: 'Từ đến hạn ôn tập hôm nay',
        sublabel: `${dueSrsVocab.length} từ cần nhắc lại theo lịch SRS`,
        vocab: dueSrsVocab,
      });
    }
    if (weakSrsVocab.length > 0) {
      srsList.push({
        id: 'srs_weak',
        group: 'srs',
        label: 'Từ hay nhầm cần củng cố',
        sublabel: `${weakSrsVocab.length} từ từng sai hoặc chưa vững`,
        vocab: weakSrsVocab,
      });
    }

    const customList: DeckOption[] = (progress.customVocabDecks ?? []).map((d) => ({
      id: d.id,
      group: 'custom',
      label: d.titleVi,
      sublabel: `Bộ tự nhập · ${d.vocab.length} từ`,
      vocab: d.vocab,
      isCustom: true,
    }));

    const oxfordList: DeckOption[] = [
      {
        id: 'ox_all_3000',
        group: 'oxford',
        label: `Toàn bộ Oxford 3000 Văn phòng`,
        sublabel: `${OXFORD_3000_VOCAB.length.toLocaleString('vi-VN')} từ A1–C1 tổng hợp`,
        vocab: OXFORD_3000_VOCAB,
      },
      ...OXFORD_OFFICE_DECKS.map((d) => ({
        id: d.id,
        group: 'oxford' as const,
        label: `#${d.meta.order} ${d.meta.titleVi}`,
        sublabel: `${d.vocab.length} từ · ${d.meta.titleEn}`,
        vocab: d.vocab,
      })),
    ];

    const curriculumList: DeckOption[] = [
      {
        id: 'all_curriculum',
        group: 'curriculum',
        label: 'Tổng hợp Lộ trình A1 – C1',
        sublabel: `${allCurriculumVocab.length} từ công sở cốt lõi`,
        vocab: allCurriculumVocab,
      },
      ...TOPICS.map((t) => ({
        id: t.id,
        group: 'curriculum' as const,
        label: `${t.levelId}: ${t.titleVi}`,
        sublabel: `${t.vocab.length} từ · ${t.titleEn}`,
        vocab: t.vocab,
      })),
    ];

    return [...srsList, ...customList, ...oxfordList, ...curriculumList];
  }, [progress.customVocabDecks, allCurriculumVocab, dueSrsVocab, weakSrsVocab]);

  const [selectedDeckId, setSelectedDeckId] = useState<string>(() => {
    if (initialCustomDeckId) return initialCustomDeckId;
    if (initialTopicId) return initialTopicId;
    return 'ox_all_3000';
  });

  const [deckGroup, setDeckGroup] = useState<DeckGroupFilter>(() => {
    if (initialCustomDeckId) return 'custom';
    if (initialTopicId === 'srs_due' || initialTopicId === 'srs_weak') return 'srs';
    if (initialTopicId && !initialTopicId.startsWith('ox_')) return 'curriculum';
    return 'oxford';
  });

  const activeDeck = useMemo(
    () => deckOptions.find((d) => d.id === selectedDeckId) ?? deckOptions[0],
    [deckOptions, selectedDeckId]
  );

  const visibleDeckOptions = useMemo(
    () => deckOptions.filter((d) => d.group === deckGroup),
    [deckOptions, deckGroup]
  );

  const [activeGame, setActiveGame] = useState<VocabMiniGameId | null>(null);
  const [gameRunKey, setGameRunKey] = useState(0);
  const [summary, setSummary] = useState<GameSummary | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const handleFinishGame = useCallback(
    (res: GameSummary) => {
      audioEngine.playVictory(res.scorePercent >= 60);
      setSummary(res);
      onCompleteMiniGame({
        gameId: res.gameId,
        xpEarned: res.xpEarned,
        scorePercent: res.scorePercent,
        wordOutcomes: res.wordOutcomes,
      });
    },
    [onCompleteMiniGame]
  );

  const launchGame = (id: VocabMiniGameId) => {
    audioEngine.playTap();
    setSummary(null);
    setActiveGame(id);
    setGameRunKey((k) => k + 1);
  };

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      {/* Header HUD */}
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1160px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playTap();
                if (activeGame) {
                  setActiveGame(null);
                  setSummary(null);
                } else {
                  onBackToMap();
                }
              }}
              aria-label={activeGame ? 'Về sảnh trò chơi' : 'Về bản đồ chiến dịch'}
              className={`h-10 w-10 rounded-full ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-cartoon text-sm sm:text-xl font-bold text-white text-cartoon-crisp leading-tight truncate sm:whitespace-normal">
                {activeGame
                  ? MINI_GAMES.find((g) => g.id === activeGame)?.titleVi
                  : 'Đấu trường Từ vựng'}
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#52E09A] leading-snug truncate sm:whitespace-normal">
                {activeDeck.label}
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
        <div className="max-w-[1160px] mx-auto">
          {!activeGame && (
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
                  colorClass: theme.tanBand,
                  onClick: onOpenOxfordLibrary,
                },
                {
                  id: 'arena',
                  label: 'TRÒ CHƠI TỪ VỰNG',
                  colorClass: theme.lavenderBand,
                  active: true,
                  onClick: () => {},
                },
                {
                  id: 'home',
                  label: 'TRANG CHỦ',
                  colorClass: theme.tanBand,
                  onClick: onBackToTitle,
                },
              ]}
            />
          )}

          {/* Main Journal Container */}
          <div className={`relative rounded-[20px] sm:rounded-[26px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7`}>
            <JournalCornerVines />

            <AnimatePresence mode="wait">
            {/* HUB SELECTION VIEW */}
            {!activeGame && (
              <motion.div
                key="arena-hub"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="space-y-6"
              >
                {/* Deck Selection & Custom Importer */}
                <section className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <StorybookDividerTitle title="CHỌN BỘ TỪ VỰNG" />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          onOpenVocabDeck(activeDeck.label, activeDeck.vocab);
                        }}
                        className={`min-h-[40px] px-3.5 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
                      >
                        <Layers className={`w-4 h-4 ${theme.accentText}`} />
                        <span>Xem Thẻ lật 3D ({activeDeck.vocab.length} từ)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setShowImportModal(true);
                        }}
                        className={`min-h-[40px] px-4 rounded-xl ${theme.btnPrimary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>Nhập file từ vựng của bạn</span>
                      </button>
                    </div>
                  </div>

                  {/* Deck Source Group Tabs */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#221E43] dark:bg-[#191A2E] border-[2.5px] border-[#181424] dark:border-[#4E517A] w-full sm:w-max">
                    {(
                      [
                        {
                          id: 'srs',
                          label: `Ôn tập SRS (${(dueSrsVocab.length > 0 ? 1 : 0) + (weakSrsVocab.length > 0 ? 1 : 0)})`,
                        },
                        { id: 'oxford', label: 'Oxford 3000 Văn phòng (11)' },
                        { id: 'curriculum', label: `Chiến dịch A1–C1 (${TOPICS.length + 1})` },
                        {
                          id: 'custom',
                          label: `Bộ tự nhập (${progress.customVocabDecks?.length ?? 0})`,
                        },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setDeckGroup(g.id);
                        }}
                        className={`min-h-[40px] sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold leading-tight text-center transition-colors cursor-pointer ${
                          deckGroup === g.id
                            ? 'bg-[#45D68E] text-[#112A1E] border border-[#181424] shadow-sm'
                            : 'text-[#D6D0F0] hover:text-white'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>

                  {visibleDeckOptions.length === 0 ? (
                    deckGroup === 'srs' ? (
                      <div className="rounded-2xl journal-inner-card border-dashed p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        <span>
                          Hiện chưa có từ nào đến hạn ôn tập hoặc hay nhầm. Hãy học Thẻ Lật 3D hoặc chơi một lượt Mini-Game để hệ thống tự động lập lịch SRS!
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setDeckGroup('oxford');
                            setSelectedDeckId('ox_all_3000');
                          }}
                          className={`min-h-[38px] px-4 rounded-xl ${theme.btnPrimary} text-xs font-bold whitespace-nowrap cursor-pointer`}
                        >
                          Chọn Oxford 3000
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl journal-inner-card border-dashed p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        <span>Bạn chưa nhập bộ từ vựng cá nhân nào. Hãy tải tệp CSV/TXT/JSON hoặc dán danh sách từ!</span>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setShowImportModal(true);
                          }}
                          className={`min-h-[38px] px-4 rounded-xl ${theme.btnPrimary} text-xs font-bold whitespace-nowrap cursor-pointer`}
                        >
                          Nhập file ngay
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {visibleDeckOptions.map((opt) => {
                        const isSelected = opt.id === activeDeck.id;
                        return (
                          <div
                            key={opt.id}
                            className={`rounded-xl p-3 flex items-start justify-between gap-2 transition-colors ${
                              isSelected
                                ? `${theme.mintBand} border-[3px] border-[#181424] shadow-[0_4px_0_#181424]`
                                : 'journal-inner-card hover:bg-[#F6F1E5] dark:hover:bg-[#323456]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playTap();
                                setSelectedDeckId(opt.id);
                              }}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <div className={`text-xs sm:text-sm font-bold leading-snug break-words ${isSelected ? 'text-[#112A1E]' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                                {opt.label}
                              </div>
                              <div className={`text-[11px] font-medium leading-snug break-words mt-0.5 ${isSelected ? 'text-[#112A1E]/85' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                                {opt.sublabel}
                              </div>
                            </button>

                            {opt.isCustom && (
                              <button
                                type="button"
                                aria-label={`Xóa bộ từ ${opt.label}`}
                                onClick={() => {
                                  audioEngine.playTap();
                                  onDeleteCustomDeck(opt.id);
                                  if (selectedDeckId === opt.id) {
                                    setSelectedDeckId('ox_all_3000');
                                    setDeckGroup('oxford');
                                  }
                                }}
                                className="p-1.5 rounded-lg text-[#9E1C36] dark:text-[#FF8FA3] hover:bg-[#F8D3DA] dark:hover:bg-[#59364A] shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* 5 Mini-Games Grid */}
                <section className="space-y-3.5 pt-3 border-t-2 border-white/15">
                  <StorybookDividerTitle title="5 HOẠT ĐỘNG VỪA CHƠI VỪA NHỚ TỪ" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {MINI_GAMES.map((game, idx) => {
                      const IconComp = game.icon;
                      const best = progress.vocabGameBestScores?.[game.id];

                      return (
                        <motion.article
                          key={game.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18, delay: idx * 0.04 }}
                          whileHover={{ y: -3 }}
                          className="rounded-2xl journal-inner-card p-4 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div
                                className={`w-12 h-12 rounded-xl ${game.boxBg} border-[2.5px] border-[#181424] shadow-[0_3px_0_#181424] flex items-center justify-center shrink-0`}
                              >
                                <IconComp className={`w-6 h-6 ${game.iconColor}`} />
                              </div>
                              <div className="text-right">
                                <span className={`text-[11px] font-bold ${theme.accentText}`}>
                                  {game.tagVi}
                                </span>
                                {best !== undefined && (
                                  <div className="font-mono-num text-xs font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5">
                                    Kỷ lục: {best}%
                                  </div>
                                )}
                              </div>
                            </div>

                            <div>
                              <h3 className="font-cartoon text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
                                {game.titleVi}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] leading-relaxed mt-1">
                                {game.subtitleVi}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => launchGame(game.id)}
                            className={`w-full min-h-[44px] px-4 rounded-xl ${theme.btnPrimary} text-sm font-bold flex items-center justify-center gap-2 cursor-pointer`}
                          >
                            <Play className="w-4 h-4" />
                            <span>Chơi ngay</span>
                          </button>
                        </motion.article>
                      );
                    })}
                  </div>
                </section>
              </motion.div>
            )}

            {/* SUMMARY AFTER COMPLETING ANY MINI-GAME */}
            {activeGame && summary && (
              <motion.div
                key={`arena-summary-${activeGame}-${gameRunKey}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.16 }}
                className="max-w-xl mx-auto py-4 space-y-6 text-center"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FFCA58] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] text-[#181424]">
                  <Award className="w-8 h-8" />
                </div>

                <div className="space-y-1.5">
                  <StorybookDividerTitle title={summary.titleVi} />
                  <p className="text-sm sm:text-base font-bold text-[#EBE7F9]">
                    {summary.detailLine}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={`rounded-2xl ${theme.mintBand} border-[3px] border-[#181424] shadow-[0_4px_0_#181424] p-4`}>
                    <div className="text-xs font-bold">Độ chính xác</div>
                    <div className="font-mono-num text-2xl font-bold mt-1">
                      {summary.scorePercent}%
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FFE380] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] p-4 text-[#181424]">
                    <div className="text-xs font-bold">Thưởng XP</div>
                    <div className="font-mono-num text-2xl font-bold mt-1">
                      +{summary.xpEarned} XP
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => launchGame(activeGame)}
                    className={`min-h-[46px] px-6 rounded-xl ${theme.btnPrimary} text-sm font-bold flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Chơi lại ván mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setSummary(null);
                      setActiveGame(null);
                    }}
                    className={`min-h-[46px] px-6 rounded-xl ${theme.btnSecondary} text-sm font-bold flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    <span>Chọn trò chơi khác</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* ACTIVE MINI-GAME STAGES */}
            {activeGame && !summary && (
              <motion.div
                key={`arena-play-${activeGame}-${gameRunKey}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
              >
                {activeGame === 'memory_match' && (
                  <MemoryMatchGame
                    key={`mm_${gameRunKey}`}
                    deck={activeDeck.vocab}
                    fallbackPool={allCurriculumVocab}
                    themeId={progress.theme ?? 'arcade'}
                    onFinish={handleFinishGame}
                  />
                )}

                {activeGame === 'word_scramble' && (
                  <WordScrambleGame
                    key={`ws_${gameRunKey}`}
                    deck={activeDeck.vocab}
                    vocabSrs={progress.vocabSrs}
                    themeId={progress.theme ?? 'arcade'}
                    onFinish={handleFinishGame}
                  />
                )}

                {activeGame === 'speed_sorting' && (
                  <SpeedSortingGame
                    key={`ss_${gameRunKey}`}
                    deck={activeDeck.vocab}
                    fallbackPool={allCurriculumVocab}
                    themeId={progress.theme ?? 'arcade'}
                    onFinish={handleFinishGame}
                  />
                )}

                {activeGame === 'boss_fight' && (
                  <BossFightGame
                    key={`bf_${gameRunKey}`}
                    deck={activeDeck.vocab}
                    fallbackPool={allCurriculumVocab}
                    vocabSrs={progress.vocabSrs}
                    themeId={progress.theme ?? 'arcade'}
                    onFinish={handleFinishGame}
                  />
                )}

                {activeGame === 'mini_crossword' && (
                  <MiniCrosswordGame
                    key={`mc_${gameRunKey}`}
                    deck={activeDeck.vocab}
                    fallbackPool={allCurriculumVocab}
                    themeId={progress.theme ?? 'arcade'}
                    onFinish={handleFinishGame}
                  />
                )}
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {showImportModal && (
          <motion.div
            key="vocab-import-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            <VocabImportModal
              themeId={progress.theme ?? 'arcade'}
              onClose={() => setShowImportModal(false)}
              onSaveDeck={(newDeck) => {
                onSaveCustomDeck(newDeck);
                setDeckGroup('custom');
                setSelectedDeckId(newDeck.id);
                setShowImportModal(false);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// =========================================================================
// MINI-GAME 1: MEMORY MATCH (LẬT THẺ GHÉP ĐÔI + ÂM THANH)
// =========================================================================

interface MemoryCard {
  uid: string;
  pairId: string;
  kind: 'word' | 'meaning';
  title: string;
  sub: string;
  speakText: string;
}

const MemoryMatchGame: React.FC<{
  deck: VocabItem[];
  fallbackPool: VocabItem[];
  themeId: GameThemeId;
  onFinish: (s: GameSummary) => void;
}> = ({ deck, fallbackPool, themeId, onFinish }) => {
  const theme = GAME_THEMES[themeId];
  const pairs = useMemo(() => {
    const pool = [...deck];
    for (const f of fallbackPool) {
      if (pool.length >= 6) break;
      if (!pool.some((p) => p.id === f.id)) pool.push(f);
    }
    return [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(6, pool.length));
  }, [deck, fallbackPool]);

  const cards = useMemo<MemoryCard[]>(() => {
    const arr: MemoryCard[] = [];
    pairs.forEach((p) => {
      arr.push({
        uid: `${p.id}_w`,
        pairId: p.id,
        kind: 'word',
        title: p.word,
        sub: p.ipa && p.ipa !== '/.../' ? p.ipa : p.cefrLevel ? `Oxford ${p.cefrLevel}` : '',
        speakText: p.word,
      });
      arr.push({
        uid: `${p.id}_m`,
        pairId: p.id,
        kind: 'meaning',
        title: p.meaningVi,
        sub: p.partOfSpeech,
        speakText: p.word,
      });
    });
    return arr.sort(() => Math.random() - 0.5);
  }, [pairs]);

  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakesMap, setMistakesMap] = useState<Record<string, boolean>>({});
  const lockRef = useRef(false);

  const handleFlip = (card: MemoryCard) => {
    if (lockRef.current) return;
    if (flippedUids.includes(card.uid) || matchedPairIds.includes(card.pairId)) return;

    audioEngine.playFlip();
    if (card.kind === 'word') {
      audioEngine.speakEnglish(card.speakText, 1.0);
    }

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      lockRef.current = true;
      setTurns((t) => t + 1);

      const first = cards.find((c) => c.uid === nextFlipped[0])!;
      const second = cards.find((c) => c.uid === nextFlipped[1])!;

      if (first.pairId === second.pairId) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        audioEngine.playCorrect(nextCombo);
        audioEngine.speakEnglish(first.speakText, 0.95);

        const nextMatched = [...matchedPairIds, first.pairId];
        window.setTimeout(() => {
          setMatchedPairIds(nextMatched);
          setFlippedUids([]);
          lockRef.current = false;

          if (nextMatched.length === pairs.length) {
            const totalTurns = turns + 1;
            const accuracy = Math.min(
              100,
              Math.max(50, Math.round((pairs.length / Math.max(1, totalTurns)) * 100))
            );
            const xp = pairs.length * 15 + Math.max(0, 30 - (totalTurns - pairs.length) * 3);
            onFinish({
              gameId: 'memory_match',
              titleVi: 'Lật thẻ Ghép đôi',
              xpEarned: xp,
              scorePercent: accuracy,
              detailLine: `Hoàn thành ${pairs.length} cặp thẻ sau ${totalTurns} lượt lật!`,
              wordOutcomes: pairs.map((p) => ({
                wordId: p.id,
                correct: !mistakesMap[p.id],
              })),
            });
          }
        }, 380);
      } else {
        setCombo(0);
        setMistakesMap((prev) => ({
          ...prev,
          [first.pairId]: true,
          [second.pairId]: true,
        }));
        window.setTimeout(() => {
          audioEngine.playWrong();
          setFlippedUids([]);
          lockRef.current = false;
        }, 680);
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StorybookDividerTitle title="LẬT THẺ GHÉP ĐÔI" />
        <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-num font-bold text-[#EBE7F9]">
          <span>Đã ghép: {matchedPairIds.length}/{pairs.length}</span>
          <span aria-hidden="true" className="opacity-45">·</span>
          <span>Lượt: {turns}</span>
          {combo > 1 && (
            <>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="text-[#FFCA58]">Combo x{combo}</span>
            </>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[#D6D0F0] text-center">
        Lật các cặp thẻ tương ứng giữa <strong className="text-white">Từ tiếng Anh</strong> và <strong className="text-white">Nghĩa tiếng Việt</strong>. Hệ thống sẽ phát âm chuẩn mỗi khi ghép đúng!
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {cards.map((card) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isOpen = isMatched || flippedUids.includes(card.uid);

          return (
            <div key={card.uid} className="perspective-1400">
              <motion.button
                type="button"
                initial={false}
                animate={{
                  rotateY: isOpen ? 180 : 0,
                  scale: isMatched ? 0.98 : 1,
                }}
                whileHover={!isOpen ? { y: -3 } : undefined}
                whileTap={!isOpen ? { scale: 0.96 } : undefined}
                transition={{
                  rotateY: {
                    type: 'spring',
                    stiffness: 230,
                    damping: 22,
                    mass: 0.85,
                  },
                  scale: { duration: 0.18 },
                  y: { duration: 0.16 },
                }}
                onClick={() => handleFlip(card)}
                className="relative w-full min-h-[120px] sm:min-h-[132px] grid cursor-pointer select-none flip-card-3d"
              >
                {/* FRONT COVER (Unflipped) */}
                <div className="flip-face-front col-start-1 row-start-1 rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] p-3 flex flex-col items-center justify-center text-center gap-1.5 bg-[#F6F1E5] dark:bg-[#323456] hover:bg-white dark:hover:bg-[#3C3F66] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18]">
                  <div className="flex flex-col items-center gap-1 text-[#554F73] dark:text-[#D6D0F0]">
                    <SparkleStarIcon className="w-6 h-6" />
                    <span className="font-cartoon text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
                      Chạm lật
                    </span>
                  </div>
                </div>

                {/* BACK FACE (Revealed Word / Meaning) */}
                <div
                  className={`flip-face-back col-start-1 row-start-1 relative overflow-hidden rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] p-3 flex flex-col items-center justify-center text-center gap-1.5 ${
                    isMatched
                      ? `${theme.mintBand} shadow-[0_2px_0_#181424]`
                      : 'bg-white dark:bg-[#292B48] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18]'
                  }`}
                >
                  {isOpen && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 dark:via-white/12 to-transparent animate-flip-sheen"
                    />
                  )}
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border-2 border-[#181424] ${
                      card.kind === 'word' ? 'bg-[#FFCA58]' : 'bg-[#CFC8F3]'
                    } text-[#181424]`}
                  >
                    {card.kind === 'word' ? 'English' : 'Nghĩa'}
                  </span>
                  <div className={`font-bold text-xs sm:text-sm leading-snug break-words w-full ${isMatched ? 'text-[#112A1E]' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                    {card.title}
                  </div>
                  <div className={`font-mono-num text-[11px] break-all w-full ${isMatched ? 'text-[#112A1E]/85' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                    {card.sub}
                  </div>
                </div>
              </motion.button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// =========================================================================
// MINI-GAME 2: WORD SCRAMBLE & ALCHEMY (GHÉP CHỮ GIẢI MÃ)
// =========================================================================

const WordScrambleGame: React.FC<{
  deck: VocabItem[];
  vocabSrs?: Record<string, VocabSrsEntry>;
  themeId: GameThemeId;
  onFinish: (s: GameSummary) => void;
}> = ({ deck, vocabSrs, themeId, onFinish }) => {
  const theme = GAME_THEMES[themeId];
  const rounds = useMemo(
    () => prioritizeWordsBySrs(deck, vocabSrs).slice(0, Math.min(5, deck.length)),
    [deck, vocabSrs]
  );

  const [idx, setIdx] = useState(0);
  const current = rounds[idx];

  const targetLetters = useMemo(
    () => current.word.toUpperCase().replace(/[^A-Z]/g, '').split(''),
    [current]
  );

  const wordSegments = useMemo(
    () =>
      current.word
        .toUpperCase()
        .split(/\s+/)
        .map((seg) => seg.replace(/[^A-Z]/g, '').length)
        .filter((len) => len > 0),
    [current]
  );

  const [bankTiles, setBankTiles] = useState<{ id: number; ch: string }[]>([]);
  const [placedSlots, setPlacedSlots] = useState<({ id: number; ch: string } | null)[]>([]);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [usedHint, setUsedHint] = useState(false);
  const [outcomes, setOutcomes] = useState<{ wordId: string; correct: boolean }[]>([]);
  const [xp, setXp] = useState(0);

  const initRound = useCallback((letters: string[]) => {
    const shuffled = letters
      .map((ch, i) => ({ id: i, ch }))
      .sort(() => Math.random() - 0.5);
    if (
      shuffled.length >= 2 &&
      shuffled.map((t) => t.ch).join('') === letters.join('')
    ) {
      [shuffled[0], shuffled[shuffled.length - 1]] = [
        shuffled[shuffled.length - 1],
        shuffled[0],
      ];
    }
    setBankTiles(shuffled);
    setPlacedSlots(letters.map(() => null));
    setStatus('playing');
    setUsedHint(false);
  }, []);

  useEffect(() => {
    initRound(targetLetters);
  }, [idx, targetLetters, initRound]);

  const evaluateWord = (slots: ({ id: number; ch: string } | null)[]) => {
    if (slots.some((s) => s === null)) return;
    const built = slots.map((s) => s!.ch).join('');
    const target = targetLetters.join('');
    if (built === target) {
      setStatus('correct');
      audioEngine.playCorrect(1);
      audioEngine.speakEnglish(current.word, 1.0);
      setXp((x) => x + (usedHint ? 15 : 25));
      setOutcomes((prev) => [...prev, { wordId: current.id, correct: !usedHint }]);
    } else {
      setStatus('wrong');
      audioEngine.playWrong();
      setOutcomes((prev) => [...prev, { wordId: current.id, correct: false }]);
    }
  };

  const handlePickTile = (tile: { id: number; ch: string }) => {
    if (status !== 'playing') return;
    const emptyIdx = placedSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    audioEngine.playTap();
    const nextPlaced = [...placedSlots];
    nextPlaced[emptyIdx] = tile;
    setPlacedSlots(nextPlaced);
    setBankTiles((prev) => prev.filter((t) => t.id !== tile.id));

    if (nextPlaced.every((s) => s !== null)) {
      evaluateWord(nextPlaced);
    }
  };

  const handleReturnSlot = (slotIdx: number) => {
    if (status !== 'playing') return;
    const tile = placedSlots[slotIdx];
    if (!tile) return;
    audioEngine.playTap();
    const nextPlaced = [...placedSlots];
    nextPlaced[slotIdx] = null;
    setPlacedSlots(nextPlaced);
    setBankTiles((prev) => [...prev, tile]);
  };

  const handleHintLetter = () => {
    if (status !== 'playing') return;
    const emptyIdx = placedSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const expectedCh = targetLetters[emptyIdx];
    const matchTile = bankTiles.find((t) => t.ch === expectedCh);
    if (!matchTile) return;
    setUsedHint(true);
    handlePickTile(matchTile);
  };

  const handleNext = () => {
    audioEngine.playTap();
    if (idx + 1 >= rounds.length) {
      const correctCnt = outcomes.filter((o) => o.correct).length;
      const pct = Math.round((correctCnt / Math.max(1, rounds.length)) * 100);
      onFinish({
        gameId: 'word_scramble',
        titleVi: 'Ghép chữ Giải mã',
        xpEarned: Math.max(15, xp),
        scorePercent: pct,
        detailLine: `Bạn đã giải mã đúng ${correctCnt}/${rounds.length} từ vựng!`,
        wordOutcomes: outcomes,
      });
    } else {
      setIdx((i) => i + 1);
    }
  };

  useEffect(() => {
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
      if (status !== 'playing') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleNext();
        }
        return;
      }
      if (e.key === 'Backspace') {
        const lastFilledIdx = [...placedSlots].reduce(
          (acc, slot, i) => (slot !== null ? i : acc),
          -1
        );
        if (lastFilledIdx >= 0) {
          e.preventDefault();
          handleReturnSlot(lastFilledIdx);
        }
        return;
      }
      if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
        const upper = e.key.toUpperCase();
        const tile = bankTiles.find((t) => t.ch.toUpperCase() === upper);
        if (tile) {
          e.preventDefault();
          handlePickTile(tile);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Render slots grouped by word spaces
  let globalSlotOffset = 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StorybookDividerTitle title="GHÉP CHỮ GIẢI MÃ" />
        <span className="font-mono-num text-xs sm:text-sm font-bold text-[#FFCA58]">
          Từ {idx + 1} / {rounds.length}
        </span>
      </div>

      {/* Clue Card */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center rounded-2xl journal-inner-card p-4">
        <div className="sm:col-span-2">
          <VocabSceneIllustration
            imageUrl={current.imageUrl}
            visualKey={current.visualKey}
            word={current.word}
            className="w-full max-w-[220px] mx-auto sm:max-w-none"
          />
        </div>
        <div className="sm:col-span-3 space-y-2.5">
          <div className={`text-xs font-bold ${theme.accentText}`}>
            {current.partOfSpeech}
            {current.ipa && current.ipa !== '/.../' && (
              <>
                {' · '}
                <span className="font-mono-num text-[#554F73] dark:text-[#ACA6CF]">{current.ipa}</span>
              </>
            )}
            {current.cefrLevel && (
              <>
                {' · '}
                <span className="font-mono-num text-[#554F73] dark:text-[#ACA6CF]">{current.cefrLevel}</span>
              </>
            )}
          </div>
          <div className="font-cartoon text-xl sm:text-2xl font-bold text-[#181424] dark:text-[#F2EFFA]">
            {current.meaningVi}
          </div>
          <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
            {current.exampleVi}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => audioEngine.speakEnglish(current.word, 1.0)}
              className={`min-h-[38px] px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
            >
              <Volume2 className={`w-3.5 h-3.5 ${theme.accentText}`} />
              <span>Nghe gợi ý</span>
            </button>
            <button
              type="button"
              disabled={status !== 'playing'}
              onClick={handleHintLetter}
              className={`min-h-[38px] px-3 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45`}
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FFCA58]" />
              <span>Gợi ý 1 chữ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Letter Answer Slots */}
      <div className="rounded-2xl journal-inner-card p-4 flex flex-wrap items-center justify-center gap-3">
        {wordSegments.map((segLen, segIdx) => {
          const start = globalSlotOffset;
          globalSlotOffset += segLen;
          return (
            <div key={segIdx} className="flex flex-wrap items-center justify-center gap-1.5">
              {Array.from({ length: segLen }).map((_, localIdx) => {
                const slotIdx = start + localIdx;
                const tile = placedSlots[slotIdx];
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    disabled={!tile || status !== 'playing'}
                    onClick={() => handleReturnSlot(slotIdx)}
                    className={`rounded-xl border-[2.5px] border-[#181424] dark:border-[#4E517A] font-mono-num font-bold flex items-center justify-center transition-all ${
                      segLen >= 10
                        ? 'w-7 h-9 sm:w-10 sm:h-11 text-xs sm:text-base'
                        : 'w-9 h-10 sm:w-11 sm:h-12 text-sm sm:text-lg'
                    } ${
                      status === 'correct'
                        ? 'bg-[#45D68E] text-[#112A1E]'
                        : status === 'wrong'
                        ? 'bg-[#F8D3DA] text-[#9E1C36]'
                        : tile
                        ? 'bg-[#FFCA58] text-[#181424] shadow-[0_2px_0_#181424] cursor-pointer'
                        : 'bg-[#F6F1E5] dark:bg-[#22243E] border-dashed text-[#554F73] dark:text-[#ACA6CF]'
                    }`}
                  >
                    {tile ? tile.ch : ''}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Scrambled Letter Bank */}
      {status === 'playing' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {bankTiles.map((tile) => (
            <motion.button
              key={tile.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => handlePickTile(tile)}
              className="btn-game-3d w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white dark:bg-[#292B48] hover:bg-[#FFCA58] dark:hover:bg-[#FFCA58] dark:hover:text-[#181424] border-[2.5px] border-[#181424] dark:border-[#4E517A] shadow-[0_3px_0_#181424] dark:shadow-[0_3px_0_#0D0C18] font-mono-num text-sm sm:text-base font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer"
            >
              {tile.ch}
            </motion.button>
          ))}
        </div>
      )}

      {/* Feedback & Next (Sticky Bottom Dock) */}
      {status !== 'playing' && (
        <div
          className={`sticky bottom-3 z-20 rounded-2xl border-[3px] border-[#181424] shadow-[0_6px_20px_rgba(12,10,24,0.34)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            status === 'correct' ? theme.mintBand : theme.pinkBand
          }`}
        >
          <div>
            <div className="font-bold text-sm sm:text-base">
              {status === 'correct'
                ? `Chính xác! "${current.word}"`
                : `Đáp án đúng là "${current.word}"`}
            </div>
            <p className="text-xs sm:text-sm opacity-90 mt-0.5">{current.tipVi}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {status === 'wrong' && (
              <button
                type="button"
                onClick={() => initRound(targetLetters)}
                className={`min-h-[42px] px-4 rounded-xl ${theme.btnSecondary} text-xs font-bold cursor-pointer`}
              >
                Thử lại
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className={`min-h-[42px] px-5 rounded-xl ${theme.btnPrimary} text-sm font-bold cursor-pointer`}
            >
              {idx + 1 >= rounds.length ? 'Tổng kết' : 'Từ tiếp theo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// =========================================================================
// MINI-GAME 3: SPEED SORTING (PHÂN LOẠI THẦN TỐC)
// =========================================================================

const ROUND_TIME_MS = 8000;

const SpeedSortingGame: React.FC<{
  deck: VocabItem[];
  fallbackPool: VocabItem[];
  themeId: GameThemeId;
  onFinish: (s: GameSummary) => void;
}> = ({ deck, fallbackPool, themeId, onFinish }) => {
  const theme = GAME_THEMES[themeId];
  const round = useMemo(
    () => buildSpeedSortingRound(deck, fallbackPool),
    [deck, fallbackPool]
  );

  const [cardIdx, setCardIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(ROUND_TIME_MS);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const outcomesRef = useRef<{ wordId: string; correct: boolean }[]>([]);

  const currentCard = round.cards[cardIdx];

  const handleSort = useCallback(
    (chosen: 'A' | 'B' | 'TIMEOUT') => {
      if (feedback || !currentCard) return;
      const isOk = chosen === currentCard.targetBucket;
      outcomesRef.current.push({ wordId: currentCard.item.id, correct: isOk });

      let nextCorrect = correctCount;
      let nextXp = xp;

      if (isOk) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        const gained = 18 + Math.min(12, nextCombo * 2);
        nextXp = xp + gained;
        setXp(nextXp);
        audioEngine.playCorrect(nextCombo);
        audioEngine.speakEnglish(currentCard.item.word, 1.05);
        setFeedback({ ok: true, msg: `Chuẩn! +${gained} XP` });
      } else {
        setCombo(0);
        audioEngine.playWrong();
        const rightLabel =
          currentCard.targetBucket === 'A' ? round.bucketALabel : round.bucketBLabel;
        setFeedback({
          ok: false,
          msg:
            chosen === 'TIMEOUT'
              ? `Hết giờ! Thuộc nhóm "${rightLabel}"`
              : `Thuộc nhóm "${rightLabel}"`,
        });
      }

      window.setTimeout(() => {
        setFeedback(null);
        if (cardIdx + 1 >= round.cards.length) {
          const pct = Math.round((nextCorrect / round.cards.length) * 100);
          onFinish({
            gameId: 'speed_sorting',
            titleVi: 'Phân loại Thần tốc',
            xpEarned: Math.max(15, nextXp),
            scorePercent: pct,
            detailLine: `Bạn phân loại chính xác ${nextCorrect}/${round.cards.length} thẻ từ vựng!`,
            wordOutcomes: outcomesRef.current,
          });
        } else {
          setCardIdx((i) => i + 1);
          setTimeLeftMs(ROUND_TIME_MS);
        }
      }, 720);
    },
    [feedback, currentCard, correctCount, xp, combo, round, cardIdx, onFinish]
  );

  useEffect(() => {
    if (feedback) return;
    const timer = window.setInterval(() => {
      setTimeLeftMs((prev) => {
        if (prev <= 100) {
          handleSort('TIMEOUT');
          return 0;
        }
        return prev - 100;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [feedback, cardIdx, handleSort]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === 'ArrowLeft') handleSort('A');
      if (e.key === '2' || e.key === 'ArrowRight') handleSort('B');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSort]);

  const timePct = Math.max(0, Math.round((timeLeftMs / ROUND_TIME_MS) * 100));

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StorybookDividerTitle title="PHÂN LOẠI THẦN TỐC" />
        <div className="flex items-center gap-2 font-mono-num text-xs sm:text-sm font-bold text-[#EBE7F9]">
          <span>Thẻ {cardIdx + 1}/{round.cards.length}</span>
          {combo > 1 && <span className="text-[#FFCA58]">· Combo x{combo}</span>}
        </div>
      </div>

      {/* Countdown Energy Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-bold text-[#D6D0F0]">
          <span className="flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-[#52E09A]" />
            Đồng hồ phản xạ
          </span>
          <span className="font-mono-num text-[#FFCA58]">{(timeLeftMs / 1000).toFixed(1)}s</span>
        </div>
        <div className="h-3.5 bg-dotted-track border-[2.5px] border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${
              timePct <= 30 ? 'bg-[#FF6B7D]' : 'bg-[#45D68E]'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      {/* Active Falling Card */}
      <motion.div
        key={currentCard.item.id + cardIdx}
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.16 }}
        className={`rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_5px_0_#181424] dark:shadow-[0_5px_0_#0D0C18] p-5 sm:p-6 text-center space-y-2 ${
          feedback
            ? feedback.ok
              ? theme.mintBand
              : theme.pinkBand
            : 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA]'
        }`}
      >
        <div className={`text-xs font-bold ${feedback ? 'opacity-80' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
          {currentCard.item.partOfSpeech}
          {currentCard.item.ipa && currentCard.item.ipa !== '/.../' && (
            <>
              {' · '}
              <span className="font-mono-num">{currentCard.item.ipa}</span>
            </>
          )}
          {currentCard.item.cefrLevel && (
            <>
              {' · '}
              <span className="font-mono-num">{currentCard.item.cefrLevel}</span>
            </>
          )}
        </div>
        <div className="font-cartoon text-2xl sm:text-3xl font-bold">
          {currentCard.item.word}
        </div>
        <div className={`text-sm sm:text-base font-semibold ${feedback ? 'opacity-90' : 'text-[#322C4A] dark:text-[#D6D0F0]'}`}>
          {currentCard.item.meaningVi}
        </div>
        {feedback && (
          <div className="pt-2 font-bold text-sm">{feedback.msg}</div>
        )}
      </motion.div>

      {/* Two Sorting Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={Boolean(feedback)}
          onClick={() => handleSort('A')}
          className="btn-game-3d min-h-[84px] p-4 rounded-2xl bg-[#FFE380] hover:bg-[#FFCA58] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] text-[#181424] text-left space-y-1.5 cursor-pointer disabled:opacity-60"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-cartoon text-base font-bold leading-snug break-words min-w-0">
              {round.bucketALabel}
            </span>
            <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-white text-[#181424] border-2 border-[#181424] whitespace-nowrap shrink-0">
              1 / ←
            </span>
          </div>
          <p className="text-xs opacity-85 leading-snug break-words">{round.bucketADesc}</p>
        </button>

        <button
          type="button"
          disabled={Boolean(feedback)}
          onClick={() => handleSort('B')}
          className="btn-game-3d min-h-[84px] p-4 rounded-2xl bg-[#CFC8F3] hover:bg-[#B8AEED] border-[3px] border-[#181424] shadow-[0_4px_0_#181424] text-[#181424] text-left space-y-1.5 cursor-pointer disabled:opacity-60"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-cartoon text-base font-bold leading-snug break-words min-w-0">
              {round.bucketBLabel}
            </span>
            <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-white text-[#181424] border-2 border-[#181424] whitespace-nowrap shrink-0">
              2 / →
            </span>
          </div>
          <p className="text-xs opacity-85 leading-snug break-words">{round.bucketBDesc}</p>
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// MINI-GAME 4: BOSS FIGHT + SPACED REPETITION (ĐẤU TRÙM ÔN TẬP)
// =========================================================================

interface BossQuestion {
  item: VocabItem;
  mode: 'meaning_to_word' | 'audio_to_meaning' | 'cloze';
  promptVi: string;
  displayEn?: string;
  options: string[];
  correctIdx: number;
}

function buildBossQuestion(
  item: VocabItem,
  pool: VocabItem[],
  turnIndex: number
): BossQuestion {
  const distractors = pool
    .filter((w) => w.id !== item.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const modes: BossQuestion['mode'][] = ['meaning_to_word', 'audio_to_meaning', 'cloze'];
  const mode = modes[turnIndex % modes.length];

  if (mode === 'audio_to_meaning') {
    const rawOpts = [item.meaningVi, ...distractors.map((d) => d.meaningVi)];
    const shuffled = [...rawOpts].sort(() => Math.random() - 0.5);
    return {
      item,
      mode,
      promptVi: 'Nghe phát âm và chọn đúng nghĩa tiếng Việt để tung đòn:',
      options: shuffled,
      correctIdx: shuffled.indexOf(item.meaningVi),
    };
  }

  if (mode === 'cloze') {
    const escaped = item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    const masked = regex.test(item.exampleEn)
      ? item.exampleEn.replace(regex, '......')
      : `${item.meaningVi}: ......`;
    const rawOpts = [item.word, ...distractors.map((d) => d.word)];
    const shuffled = [...rawOpts].sort(() => Math.random() - 0.5);
    return {
      item,
      mode,
      promptVi: 'Điền từ còn thiếu vào câu công sở:',
      displayEn: masked,
      options: shuffled,
      correctIdx: shuffled.indexOf(item.word),
    };
  }

  const rawOpts = [item.word, ...distractors.map((d) => d.word)];
  const shuffled = [...rawOpts].sort(() => Math.random() - 0.5);
  return {
    item,
    mode: 'meaning_to_word',
    promptVi: `Từ tiếng Anh nào có nghĩa là: "${item.meaningVi}"?`,
    options: shuffled,
    correctIdx: shuffled.indexOf(item.word),
  };
}

const BossFightGame: React.FC<{
  deck: VocabItem[];
  fallbackPool: VocabItem[];
  vocabSrs?: Record<string, VocabSrsEntry>;
  themeId: GameThemeId;
  onFinish: (s: GameSummary) => void;
}> = ({ deck, fallbackPool, vocabSrs, themeId, onFinish }) => {
  const theme = GAME_THEMES[themeId];
  const distractorPool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...deck, ...fallbackPool].forEach((w) => map.set(w.id, w));
    return Array.from(map.values());
  }, [deck, fallbackPool]);

  const [queue, setQueue] = useState<VocabItem[]>(() => {
    const ordered = prioritizeWordsBySrs(deck, vocabSrs);
    return ordered.length >= 4 ? ordered : distractorPool.slice(0, 6);
  });

  const [turn, setTurn] = useState(0);
  const [bossHp, setBossHp] = useState(100);
  const [hearts, setHearts] = useState(3);
  const [combo, setCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [bossShake, setBossShake] = useState(false);
  const [chosenIdx, setChosenIdx] = useState<number | null>(null);
  const [outcomes, setOutcomes] = useState<{ wordId: string; correct: boolean }[]>([]);

  const activeWord = queue[0];
  const question = useMemo(
    () => buildBossQuestion(activeWord, distractorPool, turn),
    [activeWord, distractorPool, turn]
  );

  useEffect(() => {
    if (question.mode === 'audio_to_meaning' && chosenIdx === null) {
      audioEngine.speakEnglish(question.item.word, 1.0);
    }
  }, [question, chosenIdx]);

  const handleAnswer = (idx: number) => {
    if (chosenIdx !== null) return;
    setChosenIdx(idx);
    const isRight = idx === question.correctIdx;
    const nextOutcomes = [...outcomes, { wordId: activeWord.id, correct: isRight }];
    setOutcomes(nextOutcomes);

    let nextBossHp = bossHp;
    let nextHearts = hearts;
    let nextXp = xp;

    if (isRight) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const dmg = 20 + Math.min(10, (nextCombo - 1) * 5);
      nextBossHp = Math.max(0, bossHp - dmg);
      setBossHp(nextBossHp);
      setBossShake(true);
      nextXp = xp + 25;
      setXp(nextXp);
      audioEngine.playCorrect(nextCombo);
      audioEngine.speakEnglish(activeWord.word, 1.0);
    } else {
      setCombo(0);
      nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      audioEngine.playWrong();
    }

    window.setTimeout(() => {
      setBossShake(false);
      setChosenIdx(null);

      if (nextBossHp <= 0 || nextHearts <= 0) {
        const rightCount = nextOutcomes.filter((o) => o.correct).length;
        const pct = Math.round((rightCount / Math.max(1, nextOutcomes.length)) * 100);
        onFinish({
          gameId: 'boss_fight',
          titleVi: 'Đấu Trùm Ôn tập',
          xpEarned: nextBossHp <= 0 ? nextXp + 40 : Math.max(15, nextXp),
          scorePercent: pct,
          detailLine:
            nextBossHp <= 0
              ? 'Chiến thắng! Bạn đã đánh bại Trùm Deadline Khẩn!'
              : 'Hết tim tập trung — các từ sai đã được ghi vào hàng chờ ôn tập!',
          wordOutcomes: nextOutcomes,
        });
        return;
      }

      // True in-fight Spaced Repetition: missed words re-enter queue in 2 turns!
      const [, ...rest] = queue;
      if (!isRight) {
        const insertAt = Math.min(2, rest.length);
        rest.splice(insertAt, 0, activeWord);
        setQueue(rest);
      } else {
        setQueue(rest.length > 0 ? rest : prioritizeWordsBySrs(deck, vocabSrs));
      }
      setTurn((t) => t + 1);
    }, 950);
  };

  useEffect(() => {
    if (chosenIdx !== null) return;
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
      if (digit >= 1 && digit <= question.options.length) {
        e.preventDefault();
        handleAnswer(digit - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        audioEngine.speakEnglish(question.item.word, 1.0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StorybookDividerTitle title="ĐẤU TRÙM ÔN TẬP (SRS)" />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`Còn ${hearts} tim`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < hearts ? 'text-[#FF6B7D] fill-[#FF6B7D]' : 'text-white/25'
                }`}
              />
            ))}
          </div>
          {combo > 1 && (
            <span className="font-mono-num text-xs font-bold text-[#FFCA58]">
              Combo x{combo}
            </span>
          )}
        </div>
      </div>

      {/* Boss Card */}
      <div
        className={`rounded-2xl bg-[#24204A] dark:bg-[#191A2E] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_5px_0_#181424] dark:shadow-[0_5px_0_#0D0C18] p-4 sm:p-5 text-white flex flex-col sm:flex-row items-center gap-4 ${
          bossShake ? 'animate-shake' : ''
        }`}
      >
        {/* Cartoon Boss Avatar */}
        <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0" aria-hidden="true">
          <rect x="4" y="4" width="72" height="72" rx="16" fill="#FF758F" stroke="#181424" strokeWidth="3.5" />
          <circle cx="40" cy="40" r="21" fill="#F6F1E5" stroke="#181424" strokeWidth="3" />
          <path d="M25 22 L32 10 L40 19 L48 10 L55 22 Z" fill="#FFCA58" stroke="#181424" strokeWidth="2.5" />
          <circle cx="33" cy="39" r="3.2" fill="#181424" />
          <circle cx="47" cy="39" r="3.2" fill="#181424" />
          <path d="M32 49 Q40 44 48 49" fill="none" stroke="#FF6B7D" strokeWidth="3" strokeLinecap="round" />
        </svg>

        <div className="flex-1 w-full space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-cartoon text-base sm:text-lg font-bold text-[#FFCA58]">
              Trùm Deadline Khẩn
            </span>
            <span className="font-mono-num text-xs font-bold text-white">HP {bossHp}/100</span>
          </div>
          <div className="h-3.5 bg-[#181424] border-2 border-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FF6B7D] transition-all duration-300"
              style={{ width: `${bossHp}%` }}
            />
          </div>
          <p className="text-xs text-[#D6D0F0]">
            Từ trả lời sai sẽ tự động quay lại sau 2 lượt để giúp bạn ghi nhớ sâu!
          </p>
        </div>
      </div>

      {/* Question Prompt */}
      <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-xs font-bold ${theme.accentText}`}>{question.promptVi}</span>
          <button
            type="button"
            onClick={() => audioEngine.speakEnglish(question.item.word, 1.0)}
            className={`min-h-[36px] px-3 rounded-lg ${theme.btnSecondary} text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
          >
            <Volume2 className={`w-3.5 h-3.5 ${theme.accentText}`} />
            <span>Nghe từ</span>
          </button>
        </div>

        {question.displayEn && (
          <div className="rounded-xl bg-[#24204A] dark:bg-[#191A2E] text-white border-2 border-[#181424] p-3.5 text-sm sm:text-base font-bold text-center">
            {question.displayEn}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {question.options.map((opt, idx) => {
            const isChosen = chosenIdx === idx;
            const isRight = idx === question.correctIdx;
            let cls =
              'bg-[#F6F1E5] dark:bg-[#22243E] hover:bg-[#E3FAEE] dark:hover:bg-[#323456] border-[2.5px] border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA] shadow-[0_2px_0_#181424]';
            if (chosenIdx !== null) {
              if (isRight) {
                cls = 'bg-[#45D68E] border-[2.5px] border-[#181424] text-[#112A1E] font-bold shadow-[0_2px_0_#181424]';
              } else if (isChosen) {
                cls = 'bg-[#F8D3DA] dark:bg-[#59364A] border-[2.5px] border-[#181424] dark:border-[#FF6B7D] text-[#9E1C36] dark:text-[#FDEAF0]';
              } else {
                cls = 'bg-white/60 dark:bg-[#292B48]/60 border-2 border-[#181424]/30 dark:border-[#4E517A] text-[#554F73] dark:text-[#ACA6CF]';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={chosenIdx !== null}
                onClick={() => handleAnswer(idx)}
                className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold leading-snug break-words flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span className="w-6 h-6 rounded-md bg-[#EAE5F5] dark:bg-[#191A2E] text-[#181424] dark:text-[#FFCA58] border-2 border-[#181424] font-mono-num text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// MINI-GAME 5: MINI-CROSSWORD (Ô CHỮ NHẬT KÝ)
// =========================================================================

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const MiniCrosswordGame: React.FC<{
  deck: VocabItem[];
  fallbackPool: VocabItem[];
  themeId: GameThemeId;
  onFinish: (s: GameSummary) => void;
}> = ({ deck, fallbackPool, themeId, onFinish }) => {
  const theme = GAME_THEMES[themeId];
  const puzzle = useMemo(
    () => buildCrosswordPuzzle(deck, fallbackPool),
    [deck, fallbackPool]
  );

  const [userGrid, setUserGrid] = useState<string[][]>(() =>
    Array.from({ length: puzzle.rows }, () => Array<string>(puzzle.cols).fill(''))
  );
  const [activeEntryIdx, setActiveEntryIdx] = useState(0);
  const [cursorOffset, setCursorOffset] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solved, setSolved] = useState(false);

  const activeEntry: CrosswordEntry | undefined = puzzle.entries[activeEntryIdx];

  // Number badge map on starting cells
  const cellNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    puzzle.entries.forEach((e) => {
      const k = `${e.row},${e.col}`;
      if (!map.has(k)) map.set(k, e.number);
    });
    return map;
  }, [puzzle]);

  const activeCellsSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeEntry) return set;
    for (let i = 0; i < activeEntry.answer.length; i++) {
      const r = activeEntry.direction === 'across' ? activeEntry.row : activeEntry.row + i;
      const c = activeEntry.direction === 'across' ? activeEntry.col + i : activeEntry.col;
      set.add(`${r},${c}`);
    }
    return set;
  }, [activeEntry]);

  const cursorCoord = useMemo(() => {
    if (!activeEntry) return null;
    const clamped = Math.min(cursorOffset, activeEntry.answer.length - 1);
    return {
      r: activeEntry.direction === 'across' ? activeEntry.row : activeEntry.row + clamped,
      c: activeEntry.direction === 'across' ? activeEntry.col + clamped : activeEntry.col,
    };
  }, [activeEntry, cursorOffset]);

  const checkSolved = useCallback(
    (grid: string[][]) => {
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          const target = puzzle.solutionGrid[r][c];
          if (target !== null && grid[r][c] !== target) {
            return false;
          }
        }
      }
      return true;
    },
    [puzzle]
  );

  const handleTypeLetter = useCallback(
    (letter: string) => {
      if (solved || !activeEntry || !cursorCoord) return;
      audioEngine.playTap();
      const upper = letter.toUpperCase();
      setUserGrid((prev) => {
        const next = prev.map((row) => [...row]);
        next[cursorCoord.r][cursorCoord.c] = upper;
        if (checkSolved(next)) {
          setSolved(true);
          const pct = Math.max(60, 100 - hintsUsed * 8);
          const xp = Math.max(30, puzzle.entries.length * 20 - hintsUsed * 5);
          window.setTimeout(() => {
            onFinish({
              gameId: 'mini_crossword',
              titleVi: 'Ô chữ Nhật ký',
              xpEarned: xp,
              scorePercent: pct,
              detailLine: `Bạn đã giải trọn vẹn bảng ô chữ ${puzzle.entries.length} từ!`,
              wordOutcomes: puzzle.entries.map((e) => ({
                wordId: e.vocabId,
                correct: true,
              })),
            });
          }, 550);
        }
        return next;
      });
      setCursorOffset((off) => Math.min(activeEntry.answer.length - 1, off + 1));
    },
    [solved, activeEntry, cursorCoord, checkSolved, hintsUsed, onFinish, puzzle.entries]
  );

  const handleBackspace = useCallback(() => {
    if (solved || !activeEntry || !cursorCoord) return;
    audioEngine.playTap();
    setUserGrid((prev) => {
      const next = prev.map((row) => [...row]);
      if (next[cursorCoord.r][cursorCoord.c] !== '') {
        next[cursorCoord.r][cursorCoord.c] = '';
      } else if (cursorOffset > 0) {
        const prevOff = cursorOffset - 1;
        const pr = activeEntry.direction === 'across' ? activeEntry.row : activeEntry.row + prevOff;
        const pc = activeEntry.direction === 'across' ? activeEntry.col + prevOff : activeEntry.col;
        next[pr][pc] = '';
        setCursorOffset(prevOff);
      }
      return next;
    });
  }, [solved, activeEntry, cursorCoord, cursorOffset]);

  const handleRevealHint = () => {
    if (solved || !activeEntry || !cursorCoord) return;
    const expected = puzzle.solutionGrid[cursorCoord.r][cursorCoord.c];
    if (!expected) return;
    setHintsUsed((h) => h + 1);
    handleTypeLetter(expected);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleTypeLetter(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTypeLetter, handleBackspace]);

  const handleCellClick = (r: number, c: number) => {
    if (puzzle.solutionGrid[r][c] === null) return;
    audioEngine.playTap();
    // Find matching entry containing (r, c)
    const matching = puzzle.entries
      .map((entry, idx) => ({ entry, idx }))
      .filter(({ entry }) => {
        if (entry.direction === 'across') {
          return r === entry.row && c >= entry.col && c < entry.col + entry.answer.length;
        }
        return c === entry.col && r >= entry.row && r < entry.row + entry.answer.length;
      });

    if (matching.length === 0) return;
    // Toggle between across/down if cell belongs to both and is already active
    const pick =
      matching.length > 1 && matching[0].idx === activeEntryIdx
        ? matching[1]
        : matching[0];

    setActiveEntryIdx(pick.idx);
    const off =
      pick.entry.direction === 'across' ? c - pick.entry.col : r - pick.entry.row;
    setCursorOffset(off);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StorybookDividerTitle title="Ô CHỮ NHẬT KÝ" />
        <span className="font-mono-num text-xs font-bold text-[#D6D0F0]">
          {puzzle.entries.length} từ giao nhau · Gợi ý đã dùng: {hintsUsed}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Crossword Grid */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-4 min-w-0">
          <div className="w-full overflow-x-auto pb-2">
            <div className="mx-auto w-max">
              <div
                className="inline-grid gap-0.5 sm:gap-1 p-2 sm:p-2.5 rounded-2xl bg-[#221E43] dark:bg-[#191A2E] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_5px_0_#181424] dark:shadow-[0_5px_0_#0D0C18]"
                style={{
                  gridTemplateColumns: `repeat(${puzzle.cols}, ${
                    puzzle.cols > 11 ? 'clamp(22px, 5.6vw, 34px)' : 'clamp(24px, 6.4vw, 38px)'
                  })`,
                }}
              >
                {puzzle.solutionGrid.map((row, r) =>
                  row.map((cell, c) => {
                    if (cell === null) {
                      return <div key={`${r}_${c}`} className="w-full aspect-square" />;
                    }
                    const key = `${r},${c}`;
                    const num = cellNumberMap.get(key);
                    const isInActive = activeCellsSet.has(key);
                    const isCursor = cursorCoord?.r === r && cursorCoord?.c === c;
                    const val = userGrid[r][c];
                    const isCellRight = solved || (val !== '' && val === cell);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleCellClick(r, c)}
                        className={`relative w-full aspect-square rounded-md border-2 font-mono-num text-xs sm:text-sm font-bold flex items-center justify-center transition-colors cursor-pointer ${
                          isCursor
                            ? 'bg-[#FFCA58] border-[#181424] text-[#181424] ring-2 ring-white'
                            : isCellRight && solved
                            ? 'bg-[#45D68E] border-[#181424] text-[#112A1E]'
                            : isInActive
                            ? 'bg-[#FFE380] border-[#181424] text-[#181424]'
                            : 'bg-white dark:bg-[#292B48] border-[#181424] dark:border-[#4E517A] text-[#181424] dark:text-[#F2EFFA]'
                        }`}
                      >
                        {num && (
                          <span className={`absolute top-[1px] left-[2px] text-[8px] sm:text-[9px] leading-none font-mono-num ${isCursor || isInActive || (isCellRight && solved) ? 'text-[#181424]/75' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                            {num}
                          </span>
                        )}
                        <span className={num ? 'pt-1.5' : ''}>{val}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Active Clue & Helper Bar */}
          {activeEntry && (
            <div className="w-full rounded-2xl journal-inner-card p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-bold ${theme.accentText}`}>
                  Số {activeEntry.number} · {activeEntry.direction === 'across' ? 'Hàng ngang' : 'Hàng dọc'} ·{' '}
                  {activeEntry.answer.length} chữ cái
                  {activeEntry.wordCount > 1 ? ` (${activeEntry.wordCount} từ)` : ''}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => audioEngine.speakEnglish(activeEntry.displayWord, 0.95)}
                    className={`min-h-[36px] px-2.5 rounded-lg ${theme.btnSecondary} text-xs font-bold flex items-center gap-1 cursor-pointer`}
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${theme.accentText}`} />
                    <span>Nghe</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealHint}
                    className={`min-h-[36px] px-2.5 rounded-lg ${theme.btnDashed} text-xs font-bold flex items-center gap-1 cursor-pointer`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FFCA58]" />
                    <span>Gợi ý ô</span>
                  </button>
                </div>
              </div>
              <p className="text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">{activeEntry.clueVi}</p>
            </div>
          )}

          {/* Compact On-Screen A-Z Keypad for Touch Devices */}
          <div className="w-full space-y-1.5">
            {KEYBOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center justify-center gap-0.5 sm:gap-1.5">
                {row.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => handleTypeLetter(ch)}
                    className="h-10 sm:h-11 flex-1 min-w-0 max-w-[34px] px-0 rounded-lg bg-white dark:bg-[#292B48] hover:bg-[#FFCA58] dark:hover:bg-[#FFCA58] dark:hover:text-[#181424] border-2 border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] dark:shadow-[0_2px_0_#0D0C18] font-mono-num text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer active:translate-y-[1px]"
                  >
                    {ch}
                  </button>
                ))}
                {rIdx === 2 && (
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Xóa chữ"
                    className="h-10 sm:h-11 px-2.5 sm:px-3 rounded-lg bg-[#F8D3DA] dark:bg-[#59364A] border-2 border-[#181424] dark:border-[#4E517A] shadow-[0_2px_0_#181424] text-[#9E1C36] dark:text-[#FDEAF0] flex items-center justify-center cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Clues List */}
        <div className="lg:col-span-5 rounded-2xl journal-inner-card p-4 space-y-3">
          <div className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA] flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${theme.accentText}`} />
            <span>Danh sách Gợi ý</span>
          </div>

          <div className="space-y-2">
            {puzzle.entries.map((entry, idx) => {
              const isSelected = idx === activeEntryIdx;
              const isWordFilled = Array.from({ length: entry.answer.length }).every((_, i) => {
                const r = entry.direction === 'across' ? entry.row : entry.row + i;
                const c = entry.direction === 'across' ? entry.col + i : entry.col;
                return userGrid[r]?.[c] === entry.answer[i];
              });

              return (
                <button
                  key={`${entry.number}_${entry.direction}`}
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setActiveEntryIdx(idx);
                    setCursorOffset(0);
                  }}
                  className={`w-full p-2.5 rounded-xl border-2 text-left text-xs sm:text-sm transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                    isWordFilled
                      ? `${theme.mintBand} border-[#181424]`
                      : isSelected
                      ? 'bg-[#FFE380] border-[#181424] text-[#181424]'
                      : 'journal-soft-panel hover:bg-[#EAE5F5] dark:hover:bg-[#323456]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`font-bold ${isSelected || isWordFilled ? '' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                      {entry.number}. {entry.direction === 'across' ? 'Ngang' : 'Dọc'}{' '}
                      <span className={`font-mono-num text-[11px] ${isSelected || isWordFilled ? 'opacity-75' : 'text-[#554F73] dark:text-[#ACA6CF]'}`}>
                        ({entry.answer.length} chữ)
                      </span>
                    </div>
                    <div className={`mt-0.5 ${isSelected || isWordFilled ? 'opacity-90' : 'text-[#322C4A] dark:text-[#D6D0F0]'}`}>{entry.clueVi}</div>
                  </div>
                  {isWordFilled && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
