import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Download,
  FileSpreadsheet,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { CustomVocabDeck, GameThemeId } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { parseVocabImportText, SAMPLE_CSV_TEMPLATE } from '../utils/vocabGamesEngine';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';

interface VocabImportModalProps {
  themeId: GameThemeId;
  onClose: () => void;
  onSaveDeck: (deck: CustomVocabDeck) => void;
}

const DEFAULT_SAMPLE_INPUT = `Stakeholder | Các bên liên quan | /ˈsteɪk.həʊl.dər/ | Danh từ | We need approval from key stakeholders.
Deliverable | Sản phẩm bàn giao | /dɪˈlɪv.ər.ə.bəl/ | Danh từ | All deliverables are due on Friday.
Touch base | Liên hệ trao đổi nhanh | /tʌtʃ beɪs/ | Cụm động từ | Let us touch base next Tuesday morning.
Streamline | Tinh giản quy trình | /ˈstriːm.laɪn/ | Động từ | This tool helps streamline our workflow.`;

export const VocabImportModal: React.FC<VocabImportModalProps> = ({
  themeId,
  onClose,
  onSaveDeck,
}) => {
  const theme = GAME_THEMES[themeId ?? 'game_lobby'];
  const [deckTitle, setDeckTitle] = useState('Bộ từ vựng Công sở Tự nhập');
  const [rawText, setRawText] = useState(DEFAULT_SAMPLE_INPUT);
  const [fileName, setFileName] = useState<string | null>(null);

  const parsed = useMemo(() => parseVocabImportText(rawText), [rawText]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!deckTitle || deckTitle === 'Bộ từ vựng Công sở Tự nhập') {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      if (cleanName) setDeckTitle(cleanName);
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadSample = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV_TEMPLATE], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'officequest_vocab_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    if (parsed.items.length === 0) return;
    audioEngine.playVictory(true);
    const deck: CustomVocabDeck = {
      id: `custom_deck_${Date.now()}`,
      titleVi: deckTitle.trim() || `Bộ từ vựng (${parsed.items.length} từ)`,
      createdAtIso: new Date().toISOString(),
      vocab: parsed.items,
    };
    onSaveDeck(deck);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181424]/65 backdrop-blur-[3px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Nhập bộ từ vựng của bạn"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16 }}
        className={`relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-[24px] sm:rounded-[28px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-4 sm:space-y-5 my-auto text-white`}
      >
        <JournalCornerVines />

        <div className="flex items-start justify-between gap-3 border-b-2 border-white/15 pb-3.5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#52E09A]">
              Hỗ trợ .CSV · .TSV · .TXT · .JSON
            </p>
            <h2 className="font-cartoon text-xl sm:text-2xl font-bold text-white text-cartoon-outline mt-0.5">
              Nhập Bộ Từ Vựng Của Bạn
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
            aria-label="Đóng"
            className={`h-11 w-11 rounded-full ${theme.btnBackCircle} flex items-center justify-center shrink-0 cursor-pointer`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#EBE7F9]">Tên bộ từ vựng</span>
            <input
              type="text"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              placeholder="Ví dụ: Từ vựng Dự án IT, Kế toán..."
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#292B48] border-[3px] border-[#181424] dark:border-[#4E517A] text-sm font-semibold text-[#181424] dark:text-[#F2EFFA] placeholder:text-[#787196] focus:outline-none focus:ring-2 focus:ring-[#52E09A]"
            />
          </label>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2">
            <label
              className={`w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl ${theme.btnSecondary} text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer`}
            >
              <Upload className={`w-4 h-4 ${theme.accentText} shrink-0`} />
              <span className="min-w-0 break-all text-left">
                {fileName ? `Đã chọn: ${fileName}` : 'Tải file từ máy (.csv / .txt / .json)'}
              </span>
              <input
                type="file"
                accept=".csv,.tsv,.txt,.json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleDownloadSample}
              className={`w-full sm:w-auto min-h-[44px] px-3.5 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải file CSV mẫu</span>
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#EBE7F9]">
              Hoặc dán trực tiếp mỗi dòng 1 từ theo mẫu: <code className="font-mono-num text-[#FFCA58]">từ tiếng Anh | nghĩa tiếng Việt | /ipa/ | loại từ | câu ví dụ</code>
            </span>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-white dark:bg-[#292B48] border-[3px] border-[#181424] dark:border-[#4E517A] font-mono-num text-xs sm:text-sm text-[#181424] dark:text-[#F2EFFA] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#52E09A]"
            />
          </label>
        </div>

        {/* Live Preview */}
        <div className="rounded-2xl journal-inner-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StorybookDividerTitle title="XEM TRƯỚC DỮ LIỆU" variant="card" />
            <span className={`font-mono-num text-xs font-bold ${theme.accentText} flex items-center gap-1`}>
              <FileSpreadsheet className="w-4 h-4" />
              {parsed.items.length} từ hợp lệ
            </span>
          </div>

          {parsed.warnings.length > 0 && (
            <p className="text-xs text-[#C8324B] dark:text-[#FF8FA3] font-medium">
              {parsed.warnings[0]}
            </p>
          )}

          {parsed.items.length > 0 ? (
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {parsed.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl journal-soft-panel px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-[#181424] dark:text-[#F2EFFA]">{item.word}</span>
                    <span className="font-mono-num text-[#554F73] dark:text-[#ACA6CF]">{item.ipa}</span>
                  </div>
                  <span className="text-[#322C4A] dark:text-[#D6D0F0] font-medium break-words leading-snug">
                    {item.meaningVi}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#554F73] dark:text-[#ACA6CF]">
              Chưa nhận diện được từ vựng nào. Hãy kiểm tra lại định dạng dấu <code>|</code> hoặc dấu phẩy <code>,</code>.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
            className={`min-h-[44px] px-5 rounded-xl ${theme.btnSecondary} text-sm font-bold cursor-pointer`}
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={parsed.items.length === 0}
            onClick={handleSave}
            className={`min-h-[46px] px-6 rounded-xl ${theme.btnPrimary} font-cartoon text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed`}
          >
            {parsed.items.length > 0 ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>Lưu &amp; Chơi ngay ({parsed.items.length} từ)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
