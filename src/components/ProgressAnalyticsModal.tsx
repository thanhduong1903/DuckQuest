import React, { useMemo } from 'react';
import { Award, BookMarked, CalendarDays, Download, Flame, RotateCcw, Target, X } from 'lucide-react';
import { LEVELS, SKILL_META } from '../data/curriculum';
import { OXFORD_3000_VOCAB } from '../data/oxford3000';
import { PlayerProgress, SkillType } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { getAllKnownVocab, getDueVocabItems } from '../utils/vocabGamesEngine';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';
import { StudyTimeChart } from './StudyTimeChart';

interface ProgressAnalyticsModalProps {
  progress: PlayerProgress;
  onClose: () => void;
  onResetProgress: () => void;
  onUpdateDailyGoal?: (goalXp: number) => void;
}

const SKILLS: SkillType[] = ['vocabulary', 'listening', 'speaking', 'reading', 'writing'];
const GOAL_OPTIONS = [100, 150, 250, 400];

function toLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface SkillRadarProps {
  skillAverages: { skill: SkillType; avg: number; count: number }[];
  isDark?: boolean;
}

const SkillRadarChart: React.FC<SkillRadarProps> = ({ skillAverages, isDark = false }) => {
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 76;
  const rings = [0.33, 0.66, 1];
  const count = skillAverages.length;

  const getPoint = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
      angle,
    };
  };

  const dataPoints = skillAverages.map((item, idx) => {
    const ratio = Math.max(0.08, item.avg / 100);
    return getPoint(idx, ratio);
  });

  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const strokeInk = isDark ? '#5E6294' : '#181424';
  const ringFill = isDark ? 'rgba(242, 239, 250, 0.04)' : 'rgba(46, 42, 86, 0.04)';
  const fillPoly = isDark ? 'rgba(82, 224, 154, 0.32)' : 'rgba(69, 214, 142, 0.42)';
  const polyStroke = isDark ? '#52E09A' : '#178A52';

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[220px] sm:max-w-[240px] mx-auto select-none"
      role="img"
      aria-label="Biểu đồ radar 5 kỹ năng"
    >
      {rings.map((ring) => {
        const pts = skillAverages
          .map((_, idx) => {
            const p = getPoint(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill={ring === 1 ? ringFill : 'none'}
            stroke={strokeInk}
            strokeOpacity={ring === 1 ? 0.45 : 0.25}
            strokeWidth={ring === 1 ? 1.5 : 1}
            strokeDasharray={ring === 1 ? undefined : '3 3'}
          />
        );
      })}

      {skillAverages.map((item, idx) => {
        const edge = getPoint(idx, 1);
        return (
          <line
            key={item.skill}
            x1={cx}
            y1={cy}
            x2={edge.x}
            y2={edge.y}
            stroke={strokeInk}
            strokeOpacity={0.25}
            strokeWidth={1}
          />
        );
      })}

      <polygon
        points={polygonPoints}
        fill={fillPoly}
        stroke={polyStroke}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />

      {skillAverages.map((item, idx) => {
        const pt = dataPoints[idx];
        const labelPt = getPoint(idx, 1.3);
        const anchor =
          Math.abs(labelPt.x - cx) < 12 ? 'middle' : labelPt.x > cx ? 'start' : 'end';
        return (
          <g key={item.skill}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={4.5}
              fill="#FFCA58"
              stroke={isDark ? '#0D0C18' : '#181424'}
              strokeWidth={1.8}
            />
            <text
              x={labelPt.x}
              y={labelPt.y - 2}
              textAnchor={anchor}
              fill={isDark ? '#F2EFFA' : '#181424'}
              fontSize="11"
              fontWeight="700"
            >
              {SKILL_META[item.skill].shortVi}
            </text>
            <text
              x={labelPt.x}
              y={labelPt.y + 11}
              textAnchor={anchor}
              fill={isDark ? '#52E09A' : '#178A52'}
              fontSize="10"
              fontWeight="700"
              fontFamily="monospace"
            >
              {item.avg}%
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const ProgressAnalyticsModal: React.FC<ProgressAnalyticsModalProps> = ({
  progress,
  onClose,
  onResetProgress,
  onUpdateDailyGoal,
}) => {
  const [confirmReset, setConfirmReset] = React.useState(false);
  const theme = GAME_THEMES[progress.theme ?? 'game_lobby'];
  const allKnownVocab = getAllKnownVocab(progress.customVocabDecks);
  const totalVocabCount = allKnownVocab.length;
  const masteredSet = new Set(progress.masteredWordIds);
  const oxfordMasteredCount = OXFORD_3000_VOCAB.filter((v) => masteredSet.has(v.id)).length;
  const srsEntries = Object.entries(progress.vocabSrs ?? {});
  const srsDeepCount = srsEntries.filter(([, e]) => e.box >= 3).length;
  const srsDueCount = getDueVocabItems(progress.vocabSrs, allKnownVocab).length;

  const last14Days = useMemo(() => {
    const activeDates = new Set(progress.completedDates ?? []);
    if (progress.lastPlayedDate) {
      activeDates.add(progress.lastPlayedDate);
    }
    const today = new Date();
    const list: { iso: string; dayNum: string; weekdayVi: string; active: boolean; isToday: boolean }[] = [];
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const iso = toLocalDateIso(d);
      list.push({
        iso,
        dayNum: String(d.getDate()),
        weekdayVi: dayLabels[d.getDay()],
        active: activeDates.has(iso),
        isToday: offset === 0,
      });
    }
    return list;
  }, [progress.completedDates, progress.lastPlayedDate]);

  const activeDaysLast14 = last14Days.filter((d) => d.active).length;

  const handleExportCsv = () => {
    audioEngine.playTap();
    const srsMap = progress.vocabSrs ?? {};
    const exportRows = allKnownVocab.filter(
      (v) => masteredSet.has(v.id) || Boolean(srsMap[v.id])
    );
    const listToExport = exportRows.length > 0 ? exportRows : allKnownVocab.slice(0, 50);
    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Word',
      'CEFR',
      'PartOfSpeech',
      'MeaningVi',
      'ExampleEn',
      'ExampleVi',
      'Mastered',
      'SRSBox',
    ].join(',');
    const lines = listToExport.map((v) =>
      [
        escapeCsv(v.word),
        escapeCsv(v.cefrLevel ?? ''),
        escapeCsv(v.partOfSpeech),
        escapeCsv(v.meaningVi),
        escapeCsv(v.exampleEn),
        escapeCsv(v.exampleVi),
        masteredSet.has(v.id) ? 'Yes' : 'No',
        srsMap[v.id]?.box ?? 0,
      ].join(',')
    );
    const csvContent = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `officequest-tu-vung-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const skillAverages = SKILLS.map((skill) => {
    const scores: number[] = [];
    Object.values(progress.moduleProgress).forEach((m) => {
      const s = m.bestScores[skill];
      if (typeof s === 'number') scores.push(s);
    });
    const avg =
      scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;
    return { skill, avg, count: scores.length };
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181424]/65 backdrop-blur-[3px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Báo cáo tiến độ học tập"
    >
      <div
        className={`relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-[24px] sm:rounded-[28px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-7 space-y-5 sm:space-y-6 my-auto animate-card-pop text-white`}
      >
        <JournalCornerVines />

        <div className="flex items-start justify-between gap-3 sm:gap-4 border-b-2 border-white/15 pb-3.5 sm:pb-4">
          <div className="min-w-0">
            <p className="text-xs text-[#52E09A] font-bold">Hồ sơ năng lực tiếng Anh</p>
            <h2 className="font-cartoon text-xl sm:text-2xl font-bold text-white text-cartoon-outline mt-0.5">
              Tiến độ &amp; Kết quả Kiểm tra Định kỳ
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#FFE380] dark:bg-[#4E4222] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] p-4 text-[#181424] dark:text-[#F2EFFA]">
            <div className="flex items-center gap-1.5 text-xs font-bold opacity-85">
              <Flame className="w-3.5 h-3.5 text-[#E04D6B]" />
              <span>Chuỗi ngày</span>
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold mt-1">
              {progress.streakDays} ngày
            </div>
            {(progress.longestStreakDays ?? 0) > 0 && (
              <div className="text-[11px] opacity-80 mt-0.5 font-mono-num">
                Kỷ lục: {progress.longestStreakDays} ngày
              </div>
            )}
          </div>

          <div
            className={`rounded-2xl ${theme.mintBand} border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] p-4`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <BookMarked className="w-3.5 h-3.5" />
              <span>Từ đã thuộc</span>
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold mt-1">
              {progress.masteredWordIds.length}/{totalVocabCount}
            </div>
            <div className="text-[11px] opacity-85 mt-0.5 font-mono-num">
              Oxford 3000: {oxfordMasteredCount}/{OXFORD_3000_VOCAB.length}
            </div>
          </div>

          <div
            className={`rounded-2xl ${theme.lavenderBand} border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] p-4`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Award className="w-3.5 h-3.5" />
              <span>Cấp đã mở</span>
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold mt-1">
              {progress.unlockedLevels.length}/{LEVELS.length}
            </div>
          </div>
        </div>

        {/* SRS Retention Summary & Daily Goal Customizer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl journal-inner-card p-3.5 space-y-2">
            <div className="text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
              Hiệu quả Ghi nhớ SRS
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#322C4A] dark:text-[#D6D0F0] font-medium">
              <span>
                Đã luyện:{' '}
                <strong className="font-mono-num text-[#181424] dark:text-[#F2EFFA]">
                  {srsEntries.length}
                </strong>
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>
                Nhớ sâu:{' '}
                <strong className="font-mono-num text-[#178A52] dark:text-[#52E09A]">
                  {srsDeepCount}
                </strong>
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>
                Cần ôn:{' '}
                <strong className="font-mono-num text-[#C8324B] dark:text-[#FF8FA3]">
                  {srsDueCount}
                </strong>
              </span>
            </div>
          </div>

          {onUpdateDailyGoal && (
            <div className="rounded-2xl journal-inner-card p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
                <Target className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A]" />
                <span>Mục tiêu XP mỗi ngày</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {GOAL_OPTIONS.map((goal) => {
                  const active = progress.dailyGoalXp === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        onUpdateDailyGoal(goal);
                      }}
                      className={`h-8 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] font-mono-num text-xs font-bold cursor-pointer ${
                        active
                          ? `${theme.mintBand}`
                          : 'bg-[#F6F1E5] dark:bg-[#22243E] text-[#322C4A] dark:text-[#D6D0F0] hover:bg-[#EAE5F5]'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Weekly & Monthly Study Time Analytics Chart */}
        <StudyTimeChart
          studySecondsByDate={progress.studySecondsByDate}
          completedDates={progress.completedDates}
          dailyGoalXp={progress.dailyGoalXp}
          theme={theme}
        />

        {/* 14-Day Learning Activity Heatmap */}
        <div className="rounded-2xl journal-inner-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
              <CalendarDays className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
              <span>Nhịp độ học 14 ngày gần nhất</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-[#178A52] dark:text-[#52E09A]">
              {activeDaysLast14}/14 ngày hoạt động
            </span>
          </div>

          <div className="grid grid-cols-7 md:grid-cols-14 gap-1.5">
            {last14Days.map((day) => (
              <div
                key={day.iso}
                title={`${day.iso}${day.active ? ' · Đã hoàn thành bài học' : ' · Chưa học'}`}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-1 border-2 text-center transition-colors ${
                  day.active
                    ? 'bg-[#45D68E] border-[#181424] text-[#112A1E]'
                    : 'bg-[#F6F1E5] dark:bg-[#22243E] border-[#181424]/20 dark:border-[#4E517A] text-[#554F73] dark:text-[#ACA6CF]'
                } ${day.isToday ? 'ring-2 ring-[#FFCA58]' : ''}`}
              >
                <span className="text-[9px] font-bold leading-none opacity-80">
                  {day.weekdayVi}
                </span>
                <span className="font-mono-num text-[11px] font-bold leading-tight mt-0.5">
                  {day.dayNum}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 5-Skill Radar Chart + Bar Breakdown */}
        <div className="space-y-3">
          <StorybookDividerTitle title="BIỂU ĐỒ NĂNG LỰC 5 KỸ NĂNG" />
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-center rounded-2xl journal-inner-card p-4">
            <SkillRadarChart skillAverages={skillAverages} isDark={theme.isDark} />

            <div className="space-y-2.5">
              {skillAverages.map(({ skill, avg, count }) => (
                <div key={skill} className="space-y-1">
                  <div className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-[#322C4A] dark:text-[#D6D0F0] font-bold min-w-0 break-words leading-snug">
                      {SKILL_META[skill].labelVi}{' '}
                      <span className="text-[#554F73] dark:text-[#ACA6CF] font-normal">
                        ({count} chủ đề)
                      </span>
                    </span>
                    <span className="font-mono-num font-bold text-[#181424] dark:text-[#F2EFFA] whitespace-nowrap shrink-0">
                      {avg}%
                    </span>
                  </div>
                  <div className="h-3 bg-dotted-track border-2 border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${theme.progressFill} transition-all duration-200`}
                      style={{ width: `${avg}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <StorybookDividerTitle title="LỊCH SỬ KIỂM TRA" />

          {progress.testHistory.length === 0 ? (
            <div className="rounded-2xl journal-inner-card p-4 text-sm text-[#322C4A] dark:text-[#D6D0F0]">
              Bạn chưa thực hiện bài kiểm tra định kỳ nào. Hãy chọn một chặng trên Bản đồ Chiến dịch và làm bài kiểm tra cuối chặng để đánh giá năng lực!
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {progress.testHistory.map((attempt) => (
                <div
                  key={attempt.id}
                  className="rounded-2xl journal-inner-card px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 text-sm"
                >
                  <div>
                    <div className="font-bold text-[#181424] dark:text-[#F2EFFA]">
                      Kiểm tra Cấp độ {attempt.levelId}
                    </div>
                    <div className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-mono-num">
                      {new Date(attempt.dateIso).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div
                      className={`font-mono-num font-bold ${
                        attempt.passed
                          ? 'text-[#178A52] dark:text-[#52E09A]'
                          : 'text-[#C8324B] dark:text-[#FF8FA3]'
                      }`}
                    >
                      {attempt.scorePercent}% · {attempt.passed ? 'Đạt chuẩn' : 'Cần ôn thêm'}
                    </div>
                    <div className="font-mono-num text-xs text-[#554F73] dark:text-[#ACA6CF]">
                      +{attempt.xpEarned} XP
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t-2 border-white/15">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className={`min-h-[44px] px-4 rounded-xl ${theme.btnDashed} text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại tiến độ</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="btn-game-3d min-h-[44px] px-3.5 rounded-xl bg-[#E04D6B] text-white border-2 border-[#181424] text-xs font-bold cursor-pointer"
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`min-h-[44px] px-3 rounded-xl ${theme.btnSecondary} text-xs font-bold cursor-pointer`}
                >
                  Hủy
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className={`min-h-[44px] px-3.5 rounded-xl ${theme.btnSecondary} text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất sổ tay (.CSV)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
            className={`w-full sm:w-auto min-h-[44px] px-6 rounded-xl font-cartoon font-bold text-sm cursor-pointer ${theme.btnPrimary}`}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
