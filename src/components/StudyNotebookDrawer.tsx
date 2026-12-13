import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, PanInfo, useDragControls } from 'motion/react';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  NotebookPen,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  GameThemeId,
  LevelId,
  StudyNote,
  StudyNoteCategory,
} from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';

interface StudyNotebookDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notes: StudyNote[];
  themeId: GameThemeId;
  defaultLevelId: LevelId;
  currentContextLabel: string;
  isCloudSignedIn: boolean;
  onAddNote: (input: {
    title: string;
    content: string;
    category: StudyNoteCategory;
    levelId?: LevelId;
    sourceContext?: string;
    pinned?: boolean;
  }) => void;
  onUpdateNote: (
    noteId: string,
    patch: Partial<Pick<StudyNote, 'title' | 'content' | 'category' | 'levelId' | 'pinned'>>
  ) => void;
  onTogglePinNote: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
}

const CATEGORY_META: Record<
  StudyNoteCategory,
  { labelVi: string; badgeCls: string }
> = {
  vocab: {
    labelVi: 'Từ vựng',
    badgeCls: 'bg-[#D6F9E6] text-[#112A1E] border-[#181424]',
  },
  grammar: {
    labelVi: 'Ngữ pháp',
    badgeCls: 'bg-[#DCEEFF] text-[#142B4D] border-[#181424]',
  },
  phrase: {
    labelVi: 'Mẫu câu',
    badgeCls: 'bg-[#FFE380] text-[#181424] border-[#181424]',
  },
  tip: {
    labelVi: 'Mẹo nhớ',
    badgeCls: 'bg-[#E9DCFF] text-[#2B1854] border-[#181424]',
  },
  other: {
    labelVi: 'Khác',
    badgeCls: 'bg-[#EAE5F5] text-[#2A2444] border-[#181424]',
  },
};

const ALL_CATEGORIES: StudyNoteCategory[] = ['vocab', 'grammar', 'phrase', 'tip', 'other'];
const ALL_LEVELS: LevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const QUICK_TEMPLATES: {
  labelVi: string;
  category: StudyNoteCategory;
  title: string;
  content: string;
}[] = [
  {
    labelVi: 'Từ vựng dễ nhầm',
    category: 'vocab',
    title: 'deadline / schedule',
    content: '- deadline: hạn chót (meet the deadline)\n- schedule: lịch trình (ahead of schedule)',
  },
  {
    labelVi: 'Công thức Ngữ pháp',
    category: 'grammar',
    title: 'Cấu trúc đề nghị lịch sự',
    content: 'Could you please + V-inf ...?\nVí dụ: Could you please send me the report by 3 PM?',
  },
  {
    labelVi: 'Mẫu câu Email / Họp',
    category: 'phrase',
    title: 'Mở đầu email cập nhật tiến độ',
    content: 'I am writing to give you a quick update on...\n(Tôi viết thư để cập nhật nhanh về...)',
  },
];

function formatNoteTimeVi(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (sameDay) return `Hôm nay ${hh}:${mm}`;
    const dd = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mo} ${hh}:${mm}`;
  } catch {
    return '';
  }
}

export const StudyNotebookDrawer: React.FC<StudyNotebookDrawerProps> = ({
  isOpen,
  onClose,
  notes,
  themeId,
  defaultLevelId,
  currentContextLabel,
  isCloudSignedIn,
  onAddNote,
  onUpdateNote,
  onTogglePinNote,
  onDeleteNote,
}) => {
  const activeThemeId = themeId === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];

  const [composerOpen, setComposerOpen] = useState(notes.length === 0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<StudyNoteCategory>('vocab');
  const [levelId, setLevelId] = useState<LevelId>(defaultLevelId);
  const [pinOnCreate, setPinOnCreate] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<StudyNoteCategory | 'all'>('all');
  const [onlyPinned, setOnlyPinned] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<StudyNoteCategory>('vocab');
  const [editLevel, setEditLevel] = useState<LevelId>('A1');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const dragControls = useDragControls();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setLevelId(defaultLevelId);
  }, [defaultLevelId]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && composerOpen) {
      const t = window.setTimeout(() => {
        titleInputRef.current?.focus();
      }, isMobile ? 260 : 180);
      return () => window.clearTimeout(t);
    }
  }, [isOpen, composerOpen, isMobile]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterCategory !== 'all' && n.category !== filterCategory) return false;
      if (onlyPinned && !n.pinned) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.sourceContext ?? '').toLowerCase().includes(q) ||
        (n.levelId ?? '').toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, filterCategory, onlyPinned]);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => {
      setSavedToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleSaveNewNote = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    audioEngine.playCorrect(1);
    onAddNote({
      title: title.trim(),
      content: content.trim(),
      category,
      levelId,
      sourceContext: currentContextLabel,
      pinned: pinOnCreate,
    });
    setTitle('');
    setContent('');
    setPinOnCreate(false);
    setComposerOpen(false);
    showToast('Đã lưu vào Sổ ghi chép!');
  };

  const startEditNote = (note: StudyNote) => {
    audioEngine.playTap();
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category);
    setEditLevel(note.levelId ?? defaultLevelId);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = () => {
    if (!editingId || (!editTitle.trim() && !editContent.trim())) return;
    audioEngine.playTap();
    onUpdateNote(editingId, {
      title: editTitle.trim(),
      content: editContent.trim(),
      category: editCategory,
      levelId: editLevel,
    });
    setEditingId(null);
    showToast('Đã cập nhật ghi chú');
  };

  const handleCopyNote = async (note: StudyNote) => {
    audioEngine.playTap();
    const text = note.content ? `${note.title}\n${note.content}` : note.title;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(note.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === note.id ? null : curr));
      }, 1500);
    } catch {
      // Clipboard API may be blocked in some contexts
    }
  };

  const handleSpeakNote = (note: StudyNote) => {
    audioEngine.playTap();
    const text = note.title || note.content.slice(0, 140);
    audioEngine.speakEnglish(text, 0.95);
  };

  const handleMobileDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isMobile) return;
    if (info.offset.y > 105 || info.velocity.y > 420) {
      audioEngine.playTap();
      onClose();
    }
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobile) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a')) return;
    dragControls.start(e);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="study-notebook-dialog"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1 }}
          transition={{ duration: 0.34 }}
          className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-center sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Sổ ghi chép học tập"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
            }}
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
            className="fixed inset-0 bg-[#120F24]/65 backdrop-blur-[3px]"
          />

          {/* Mobile Spring Bottom Sheet / Desktop Spring Slide-Over Drawer */}
          <motion.aside
            key={isMobile ? 'notebook-mobile-sheet' : 'notebook-desktop-drawer'}
            initial={
              isMobile
                ? { y: '100%', opacity: 0.92, scale: 0.98 }
                : { x: '100%', opacity: 0.94 }
            }
            animate={
              isMobile
                ? {
                    y: 0,
                    opacity: 1,
                    scale: 1,
                    transition: {
                      type: 'spring',
                      stiffness: 300,
                      damping: 27,
                      mass: 0.88,
                      opacity: { duration: 0.22, ease: 'easeOut' },
                    },
                  }
                : {
                    x: 0,
                    opacity: 1,
                    transition: {
                      type: 'spring',
                      stiffness: 340,
                      damping: 30,
                      mass: 0.85,
                      opacity: { duration: 0.18 },
                    },
                  }
            }
            exit={
              isMobile
                ? {
                    y: '100%',
                    opacity: 0.84,
                    scale: 0.97,
                    transition: {
                      type: 'spring',
                      stiffness: 370,
                      damping: 35,
                      mass: 0.8,
                      opacity: { duration: 0.2, ease: 'easeIn' },
                    },
                  }
                : {
                    x: '100%',
                    opacity: 0.9,
                    transition: {
                      type: 'spring',
                      stiffness: 400,
                      damping: 36,
                      mass: 0.8,
                      opacity: { duration: 0.16 },
                    },
                  }
            }
            drag={isMobile ? 'y' : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.45 }}
            dragSnapToOrigin
            dragTransition={{ bounceStiffness: 340, bounceDamping: 28 }}
            onDragEnd={handleMobileDragEnd}
            className={`relative z-10 w-full sm:max-w-lg h-[90dvh] sm:h-[100dvh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-none border-t-[3px] sm:border-t-0 sm:border-l-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_-12px_36px_rgba(10,8,24,0.48)] sm:shadow-[-8px_0_32px_rgba(10,8,24,0.45)] will-change-transform ${
              activeThemeId === 'night_study'
                ? 'bg-[#1D1E36] text-[#F2EFFA]'
                : 'bg-[#F8F4EC] text-[#181424]'
            }`}
          >
            {/* Drawer Header (Mobile Swipe-Down Handle + Title Bar) */}
            <div
              onPointerDown={handleHeaderPointerDown}
              className={`${theme.headerBg} px-4 pt-2 sm:pt-3.5 pb-3.5 shrink-0 select-none ${
                isMobile ? 'touch-none cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              {/* Mobile Pull Handle */}
              <div
                aria-hidden="true"
                className="sm:hidden flex justify-center pb-2.5"
              >
                <span className="w-11 h-1.5 rounded-full bg-white/45" />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FFCA58] border-[2.5px] border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center shrink-0">
                    <NotebookPen className="w-5 h-5 text-[#181424]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-cartoon text-base sm:text-lg font-bold text-white leading-tight truncate">
                      Sổ ghi chép cá nhân
                    </h2>
                    <p className="text-[11px] font-semibold text-[#52E09A] truncate">
                      {currentContextLabel} · {notes.length}/100 ghi chú
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setComposerOpen((o) => !o);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      composerOpen ? theme.btnSecondary : theme.btnPrimary
                    }`}
                  >
                    {composerOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-4 h-4" />}
                    <span>{composerOpen ? 'Thu gọn' : 'Ghi chú mới'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onClose();
                    }}
                    aria-label="Đóng sổ ghi chép"
                    className={`h-9 w-9 rounded-xl ${theme.btnSecondary} flex items-center justify-center cursor-pointer`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Toast Notification */}
            <AnimatePresence>
              {savedToast && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-[#45D68E] text-[#112A1E] border-2 border-[#181424] text-xs font-bold flex items-center gap-2 shrink-0"
                >
                  <Check className="w-4 h-4 shrink-0 stroke-[3]" />
                  <span>{savedToast}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick-Add Composer */}
            <AnimatePresence initial={false}>
              {composerOpen && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 29,
                    mass: 0.8,
                    opacity: { duration: 0.18 },
                  }}
                  onSubmit={handleSaveNewNote}
                  className="overflow-hidden shrink-0 border-b-2 border-[#181424]/15 dark:border-[#4E517A]"
                >
                  <div className="p-4 space-y-2.5 bg-white/85 dark:bg-[#252746]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#4D468E] dark:text-[#FFCA58] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Ghi nhanh kiến thức cần nhớ</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTap();
                          setPinOnCreate((p) => !p);
                        }}
                        className={`min-h-[28px] px-2.5 rounded-lg border-2 border-[#181424] text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          pinOnCreate
                            ? 'bg-[#FFCA58] text-[#181424]'
                            : 'bg-[#F6F1E5] dark:bg-[#2E3054] text-[#554F73] dark:text-[#D6D0F0]'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        <span>{pinOnCreate ? 'Sẽ ghim lên đầu' : 'Ghim'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {ALL_CATEGORIES.map((cat) => {
                        const active = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setCategory(cat);
                            }}
                            className={`min-h-[30px] px-2.5 rounded-lg border-2 text-[11px] font-bold cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#45D68E] text-[#112A1E] border-[#181424] shadow-[0_2px_0_#181424]'
                                : 'bg-[#F6F1E5] dark:bg-[#1D1E36] text-[#322C4A] dark:text-[#D6D0F0] border-[#181424]/30 dark:border-[#4E517A]'
                            }`}
                          >
                            {CATEGORY_META[cat].labelVi}
                          </button>
                        );
                      })}
                      <select
                        aria-label="Cấp độ ghi chú"
                        value={levelId}
                        onChange={(e) => setLevelId(e.target.value as LevelId)}
                        className="ml-auto min-h-[30px] px-2 rounded-lg border-2 border-[#181424] bg-[#FFE380] text-[#181424] font-mono-num text-[11px] font-extrabold cursor-pointer"
                      >
                        {ALL_LEVELS.map((lv) => (
                          <option key={lv} value={lv}>
                            Mức {lv}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      ref={titleInputRef}
                      type="text"
                      maxLength={100}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Tiêu đề / Từ vựng / Công thức (VD: look forward to + V-ing)..."
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-bold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58]"
                    />

                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveNewNote();
                        }
                      }}
                      placeholder="Nghĩa tiếng Việt, câu ví dụ, mẹo nhớ hoặc lưu ý khi làm bài..."
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-medium text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:ring-2 focus:ring-[#FFCA58] resize-none"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF]">
                        Ctrl+Enter để lưu nhanh
                      </span>
                      <button
                        type="submit"
                        disabled={!title.trim() && !content.trim()}
                        className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-cartoon font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Lưu ghi chú</span>
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Search & Filter Bar */}
            <div className="px-4 pt-3 pb-2.5 space-y-2 shrink-0 border-b border-[#181424]/10 dark:border-[#4E517A]/60">
              <div className="relative">
                <Search className="w-4 h-4 text-[#7A7496] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm ghi chú theo từ khóa, cấp độ, bài học..."
                  className="w-full min-h-[38px] pl-9 pr-8 rounded-xl bg-white dark:bg-[#252746] border-2 border-[#181424]/30 dark:border-[#4E517A] text-xs sm:text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#7A7496] focus:outline-none focus:border-[#181424] dark:focus:border-[#FFCA58]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7496] hover:text-[#181424] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setFilterCategory('all');
                  }}
                  className={`min-h-[30px] px-2.5 rounded-lg border-2 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    filterCategory === 'all'
                      ? 'bg-[#221E43] text-[#FFCA58] border-[#181424]'
                      : 'bg-white dark:bg-[#252746] text-[#322C4A] dark:text-[#D6D0F0] border-[#181424]/25 dark:border-[#4E517A]'
                  }`}
                >
                  Tất cả ({notes.length})
                </button>
                {ALL_CATEGORIES.map((cat) => {
                  const count = notes.filter((n) => n.category === cat).length;
                  const active = filterCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setFilterCategory(cat);
                      }}
                      className={`min-h-[30px] px-2.5 rounded-lg border-2 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#221E43] text-[#FFCA58] border-[#181424]'
                          : 'bg-white dark:bg-[#252746] text-[#322C4A] dark:text-[#D6D0F0] border-[#181424]/25 dark:border-[#4E517A]'
                      }`}
                    >
                      {CATEGORY_META[cat].labelVi}
                      {count > 0 ? ` (${count})` : ''}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTap();
                    setOnlyPinned((p) => !p);
                  }}
                  className={`min-h-[30px] px-2.5 rounded-lg border-2 text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer ${
                    onlyPinned
                      ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                      : 'bg-white dark:bg-[#252746] text-[#322C4A] dark:text-[#D6D0F0] border-[#181424]/25 dark:border-[#4E517A]'
                  }`}
                >
                  <Pin className="w-3 h-3" />
                  <span>Đã ghim</span>
                </button>
              </div>
            </div>

            {/* Notes List */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {filteredNotes.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#252746] border-2 border-dashed border-[#181424]/30 dark:border-[#4E517A] p-5 text-center space-y-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFE380] border-2 border-[#181424] flex items-center justify-center mx-auto">
                    <BookOpen className="w-6 h-6 text-[#181424]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-cartoon text-base font-bold text-[#181424] dark:text-[#F2EFFA]">
                      {notes.length === 0
                        ? 'Sổ ghi chép của bạn đang trống'
                        : 'Không tìm thấy ghi chú phù hợp'}
                    </h3>
                    <p className="text-xs text-[#554F73] dark:text-[#ACA6CF] leading-relaxed">
                      {notes.length === 0
                        ? 'Ghi lại ngay từ vựng khó, công thức ngữ pháp hoặc mẫu câu giao tiếp bạn muốn nhớ lâu trong lúc học!'
                        : 'Hãy thử đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc danh mục.'}
                    </p>
                  </div>

                  {notes.length === 0 && (
                    <div className="space-y-2 pt-1 text-left">
                      <div className="text-[11px] font-bold text-[#4D468E] dark:text-[#FFCA58] text-center">
                        Hoặc chọn nhanh mẫu ghi chép gợi ý:
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {QUICK_TEMPLATES.map((tpl) => (
                          <button
                            key={tpl.labelVi}
                            type="button"
                            onClick={() => {
                              audioEngine.playTap();
                              setCategory(tpl.category);
                              setTitle(tpl.title);
                              setContent(tpl.content);
                              setComposerOpen(true);
                            }}
                            className="p-2.5 rounded-xl bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#FFE380]/50 dark:hover:bg-[#323456] border-2 border-[#181424]/25 dark:border-[#4E517A] text-left transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
                              + {tpl.labelVi}: <span className="font-semibold opacity-80">{tpl.title}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                filteredNotes.map((note) => {
                  const isEditing = editingId === note.id;
                  const meta = CATEGORY_META[note.category] ?? CATEGORY_META.other;

                  return (
                    <div
                      key={note.id}
                      className={`rounded-2xl border-[2.5px] p-3.5 space-y-2 transition-colors ${
                        note.pinned
                          ? 'bg-[#FFFDF2] dark:bg-[#2C2C4A] border-[#181424] dark:border-[#FFCA58] shadow-[0_3px_0_#181424]'
                          : 'bg-white dark:bg-[#252746] border-[#181424]/30 dark:border-[#4E517A] shadow-[0_2px_0_rgba(24,20,36,0.12)]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ALL_CATEGORIES.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setEditCategory(cat)}
                                className={`min-h-[28px] px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                  editCategory === cat
                                    ? 'bg-[#45D68E] text-[#112A1E] border-[#181424]'
                                    : 'bg-[#F6F1E5] dark:bg-[#1B1C33] text-[#322C4A] dark:text-[#D6D0F0] border-[#181424]/25'
                                }`}
                              >
                                {CATEGORY_META[cat].labelVi}
                              </button>
                            ))}
                            <select
                              value={editLevel}
                              onChange={(e) => setEditLevel(e.target.value as LevelId)}
                              className="ml-auto min-h-[28px] px-2 rounded-lg border border-[#181424] bg-[#FFE380] text-[#181424] font-mono-num text-[11px] font-bold"
                            >
                              {ALL_LEVELS.map((lv) => (
                                <option key={lv} value={lv}>
                                  {lv}
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            maxLength={100}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-bold text-[#181424] dark:text-[#F2EFFA]"
                          />
                          <textarea
                            rows={3}
                            maxLength={1000}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-white dark:bg-[#1B1C33] border-2 border-[#181424] dark:border-[#4E517A] text-sm font-medium text-[#181424] dark:text-[#F2EFFA] resize-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${theme.btnSecondary}`}
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${theme.btnPrimary}`}
                            >
                              Lưu thay đổi
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Top Meta Row */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${meta.badgeCls}`}
                              >
                                {meta.labelVi}
                              </span>
                              {note.levelId && (
                                <span className="px-1.5 py-0.5 rounded-md bg-[#221E43] text-[#FFCA58] font-mono-num text-[10px] font-bold">
                                  {note.levelId}
                                </span>
                              )}
                              {note.pinned && (
                                <span className="text-[10px] font-extrabold text-[#B45309] dark:text-[#FFCA58] inline-flex items-center gap-0.5">
                                  <Pin className="w-3 h-3" />
                                  Ghim
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-mono-num font-semibold text-[#7A7496] dark:text-[#ACA6CF] whitespace-nowrap shrink-0">
                              {formatNoteTimeVi(note.updatedAtIso)}
                            </span>
                          </div>

                          {/* Title & Content */}
                          <div className="space-y-1">
                            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#181424] dark:text-[#F2EFFA] leading-snug break-words">
                              {note.title}
                            </h3>
                            {note.content && (
                              <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0] whitespace-pre-wrap leading-relaxed break-words">
                                {note.content}
                              </p>
                            )}
                          </div>

                          {/* Source Context & Action Row */}
                          <div className="pt-1.5 border-t border-[#181424]/10 dark:border-[#4E517A]/60 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-[#7A7496] dark:text-[#ACA6CF] truncate min-w-0">
                              {note.sourceContext ? `Nguồn: ${note.sourceContext}` : 'Ghi chú học tập'}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSpeakNote(note)}
                                title="Nghe phát âm tiếng Anh"
                                aria-label="Nghe phát âm"
                                className="h-8 w-8 rounded-lg bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#D6F9E6] dark:hover:bg-[#323456] text-[#181424] dark:text-[#52E09A] border border-[#181424]/25 flex items-center justify-center cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyNote(note)}
                                title="Sao chép nội dung"
                                aria-label="Sao chép"
                                className="h-8 w-8 rounded-lg bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#D6D0F0] border border-[#181424]/25 flex items-center justify-center cursor-pointer"
                              >
                                {copiedId === note.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playTap();
                                  onTogglePinNote(note.id);
                                }}
                                title={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                                aria-label={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                                className={`h-8 w-8 rounded-lg border border-[#181424]/25 flex items-center justify-center cursor-pointer ${
                                  note.pinned
                                    ? 'bg-[#FFCA58] text-[#181424]'
                                    : 'bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#FFE380]/60 text-[#181424] dark:text-[#D6D0F0]'
                                }`}
                              >
                                {note.pinned ? (
                                  <PinOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Pin className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditNote(note)}
                                title="Chỉnh sửa"
                                aria-label="Chỉnh sửa"
                                className="h-8 w-8 rounded-lg bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#EAE5F5] dark:hover:bg-[#323456] text-[#181424] dark:text-[#D6D0F0] border border-[#181424]/25 flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === note.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    onDeleteNote(note.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="h-8 px-2 rounded-lg bg-[#FF6B7D] text-white border border-[#181424] text-[11px] font-bold cursor-pointer"
                                >
                                  Xác nhận xóa
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    audioEngine.playTap();
                                    setConfirmDeleteId(note.id);
                                  }}
                                  title="Xóa ghi chú"
                                  aria-label="Xóa ghi chú"
                                  className="h-8 w-8 rounded-lg bg-[#F6F1E5] dark:bg-[#1B1C33] hover:bg-[#F8D3DA] text-[#9E1C36] dark:text-[#FF8FA3] border border-[#181424]/25 flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Status */}
            <div className="px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:py-2.5 border-t-2 border-[#181424]/15 dark:border-[#4E517A] bg-white/90 dark:bg-[#191A2E] flex items-center justify-between gap-2 text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF] shrink-0">
              <span>
                {isCloudSignedIn
                  ? 'Tự động lưu & đồng bộ đám mây'
                  : 'Đang lưu an toàn trên máy (đăng nhập để đồng bộ)'}
              </span>
              <span className="font-mono-num hidden sm:inline">Phím tắt: Alt+N</span>
              <span className="sm:hidden text-[10px] opacity-75">Vuốt thanh trên để đóng</span>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
