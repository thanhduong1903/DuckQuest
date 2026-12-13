import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Target,
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { GameThemeSpec } from '../utils/gameTheme';
import { formatLocalDateIso } from '../utils/storage';

type PeriodMode = 'week' | 'month' | '6months';

interface StudyTimeChartProps {
  studySecondsByDate?: Record<string, number>;
  completedDates?: string[];
  dailyGoalXp: number;
  theme: GameThemeSpec;
}

interface ChartPoint {
  key: string;
  shortLabel: string;
  subLabel?: string;
  fullLabel: string;
  seconds: number;
  minutes: number;
  isCurrent: boolean;
  legacyActive: boolean;
  activeDaysCount: number;
}

const WEEKDAY_SHORT_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAY_FULL_VI = [
  'Chủ nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

export function formatStudyDurationVi(totalSeconds: number, compact = false): string {
  const safeSec = Math.max(0, Math.round(totalSeconds));
  if (safeSec === 0) return compact ? '0p' : '0 phút';
  if (safeSec < 60) return compact ? `${safeSec}s` : `${safeSec} giây`;

  const hours = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;

  if (hours > 0) {
    if (compact) return mins > 0 ? `${hours}g${mins}p` : `${hours}g`;
    return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
  }
  if (compact) return `${mins}p`;
  return secs > 0 && mins < 10 ? `${mins} phút ${secs} giây` : `${mins} phút`;
}

function getMondayOfWeek(referenceDate: Date, weekOffset: number): Date {
  const d = new Date(referenceDate);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun, 1=Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday + weekOffset * 7);
  return d;
}

function formatDayMonth(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}`;
}

export const StudyTimeChart: React.FC<StudyTimeChartProps> = ({
  studySecondsByDate = {},
  completedDates = [],
  dailyGoalXp,
  theme,
}) => {
  const [mode, setMode] = useState<PeriodMode>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const dailyTargetMinutes = useMemo(
    () => Math.max(10, Math.min(60, Math.round((dailyGoalXp || 150) / 10))),
    [dailyGoalXp]
  );

  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => formatLocalDateIso(today), [today]);

  const {
    points,
    previousTotalSeconds,
    periodTitle,
    targetMinutesPerBar,
    weeklyBucketsInMonth,
  } = useMemo(() => {
    if (mode === 'week') {
      const monday = getMondayOfWeek(today, weekOffset);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      const list: ChartPoint[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const iso = formatLocalDateIso(d);
        const sec = studySecondsByDate[iso] ?? 0;
        list.push({
          key: iso,
          shortLabel: WEEKDAY_SHORT_VI[i],
          subLabel: formatDayMonth(d),
          fullLabel: `${WEEKDAY_FULL_VI[d.getDay()]}, ${formatDayMonth(d)}/${d.getFullYear()}`,
          seconds: sec,
          minutes: Math.round((sec / 60) * 10) / 10,
          isCurrent: iso === todayIso,
          legacyActive: sec === 0 && completedSet.has(iso),
          activeDaysCount: sec > 0 || completedSet.has(iso) ? 1 : 0,
        });
      }

      const prevMonday = getMondayOfWeek(today, weekOffset - 1);
      let prevTotal = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(prevMonday);
        d.setDate(prevMonday.getDate() + i);
        prevTotal += studySecondsByDate[formatLocalDateIso(d)] ?? 0;
      }

      const title =
        weekOffset === 0
          ? `Tuần này (${formatDayMonth(monday)} – ${formatDayMonth(sunday)})`
          : weekOffset === -1
          ? `Tuần trước (${formatDayMonth(monday)} – ${formatDayMonth(sunday)})`
          : `${formatDayMonth(monday)} – ${formatDayMonth(sunday)}/${sunday.getFullYear()}`;

      return {
        points: list,
        previousTotalSeconds: prevTotal,
        periodTitle: title,
        targetMinutesPerBar: dailyTargetMinutes,
        weeklyBucketsInMonth: [] as { label: string; seconds: number; activeDays: number }[],
      };
    }

    if (mode === 'month') {
      const targetMonthStart = new Date(
        today.getFullYear(),
        today.getMonth() + monthOffset,
        1
      );
      const year = targetMonthStart.getFullYear();
      const monthIndex = targetMonthStart.getMonth();
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

      const list: ChartPoint[] = [];
      const weekBuckets: { label: string; seconds: number; activeDays: number }[] = [
        { label: 'N1–7', seconds: 0, activeDays: 0 },
        { label: 'N8–14', seconds: 0, activeDays: 0 },
        { label: 'N15–21', seconds: 0, activeDays: 0 },
        { label: 'N22–28', seconds: 0, activeDays: 0 },
      ];
      if (daysInMonth > 28) {
        weekBuckets.push({ label: `N29–${daysInMonth}`, seconds: 0, activeDays: 0 });
      }

      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const d = new Date(year, monthIndex, dayNum);
        const iso = formatLocalDateIso(d);
        const sec = studySecondsByDate[iso] ?? 0;
        const bucketIdx = Math.min(weekBuckets.length - 1, Math.floor((dayNum - 1) / 7));
        weekBuckets[bucketIdx].seconds += sec;
        if (sec > 0 || completedSet.has(iso)) {
          weekBuckets[bucketIdx].activeDays += 1;
        }

        list.push({
          key: iso,
          shortLabel: String(dayNum),
          fullLabel: `${WEEKDAY_FULL_VI[d.getDay()]}, ${String(dayNum).padStart(2, '0')}/${String(monthIndex + 1).padStart(2, '0')}/${year}`,
          seconds: sec,
          minutes: Math.round((sec / 60) * 10) / 10,
          isCurrent: iso === todayIso,
          legacyActive: sec === 0 && completedSet.has(iso),
          activeDaysCount: sec > 0 || completedSet.has(iso) ? 1 : 0,
        });
      }

      const prevMonthStart = new Date(year, monthIndex - 1, 1);
      const prevYear = prevMonthStart.getFullYear();
      const prevMonth = prevMonthStart.getMonth();
      const prevDays = new Date(prevYear, prevMonth + 1, 0).getDate();
      let prevTotal = 0;
      for (let dayNum = 1; dayNum <= prevDays; dayNum++) {
        const iso = formatLocalDateIso(new Date(prevYear, prevMonth, dayNum));
        prevTotal += studySecondsByDate[iso] ?? 0;
      }

      return {
        points: list,
        previousTotalSeconds: prevTotal,
        periodTitle: `Tháng ${String(monthIndex + 1).padStart(2, '0')}/${year}`,
        targetMinutesPerBar: dailyTargetMinutes,
        weeklyBucketsInMonth: weekBuckets,
      };
    }

    // 6-month trend
    const list: ChartPoint[] = [];
    for (let offset = -5; offset <= 0; offset++) {
      const mDate = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      const y = mDate.getFullYear();
      const m = mDate.getMonth();
      const daysInM = new Date(y, m + 1, 0).getDate();
      let monthSec = 0;
      let activeDays = 0;
      for (let dayNum = 1; dayNum <= daysInM; dayNum++) {
        const iso = formatLocalDateIso(new Date(y, m, dayNum));
        const sec = studySecondsByDate[iso] ?? 0;
        monthSec += sec;
        if (sec > 0 || completedSet.has(iso)) {
          activeDays += 1;
        }
      }
      list.push({
        key: `${y}-${String(m + 1).padStart(2, '0')}`,
        shortLabel: `Th${m + 1}`,
        subLabel: offset === 0 || m === 0 ? String(y) : undefined,
        fullLabel: `Tháng ${String(m + 1).padStart(2, '0')}/${y}`,
        seconds: monthSec,
        minutes: Math.round((monthSec / 60) * 10) / 10,
        isCurrent: offset === 0,
        legacyActive: monthSec === 0 && activeDays > 0,
        activeDaysCount: activeDays,
      });
    }

    const currentMonthSec = list[list.length - 1]?.seconds ?? 0;
    const prevMonthSec = list[list.length - 2]?.seconds ?? 0;

    return {
      points: list,
      previousTotalSeconds: prevMonthSec,
      periodTitle: '6 tháng gần nhất',
      targetMinutesPerBar: dailyTargetMinutes * 15, // 15 active days benchmark/month
      weeklyBucketsInMonth: [],
      currentMonthSec,
    };
  }, [mode, today, todayIso, weekOffset, monthOffset, studySecondsByDate, completedSet, dailyTargetMinutes]);

  const totalSeconds = useMemo(
    () => points.reduce((sum, p) => sum + p.seconds, 0),
    [points]
  );

  const totalActiveDays = useMemo(
    () => points.reduce((sum, p) => sum + p.activeDaysCount, 0),
    [points]
  );

  const daysMeetingGoal = useMemo(() => {
    if (mode === '6months') return 0;
    return points.filter((p) => p.minutes >= dailyTargetMinutes).length;
  }, [mode, points, dailyTargetMinutes]);

  const peakPoint = useMemo(() => {
    return points.reduce<ChartPoint | null>((best, p) => {
      if (p.seconds <= 0) return best;
      if (!best || p.seconds > best.seconds) return p;
      return best;
    }, null);
  }, [points]);

  const avgSecondsPerActiveDay = useMemo(() => {
    const loggedDays =
      mode === '6months'
        ? points.reduce((sum, p) => sum + (p.seconds > 0 ? Math.max(1, p.activeDaysCount) : 0), 0)
        : points.filter((p) => p.seconds > 0).length;
    if (loggedDays === 0) return 0;
    return Math.round(totalSeconds / loggedDays);
  }, [mode, points, totalSeconds]);

  const deltaStats = useMemo(() => {
    const current = mode === '6months' ? (points[points.length - 1]?.seconds ?? 0) : totalSeconds;
    const prev = previousTotalSeconds;
    if (prev <= 0 && current <= 0) {
      return { kind: 'neutral' as const, label: 'Chưa có dữ liệu đối chiếu' };
    }
    if (prev <= 0 && current > 0) {
      return { kind: 'up' as const, label: 'Bắt đầu ghi nhận kỳ này' };
    }
    const diffPct = Math.round(((current - prev) / prev) * 100);
    const compareUnit = mode === 'week' ? 'tuần trước' : 'tháng trước';
    if (diffPct > 0) {
      return { kind: 'up' as const, label: `+${diffPct}% so với ${compareUnit}` };
    }
    if (diffPct < 0) {
      return { kind: 'down' as const, label: `${diffPct}% so với ${compareUnit}` };
    }
    return { kind: 'neutral' as const, label: `Tương đương ${compareUnit}` };
  }, [mode, points, totalSeconds, previousTotalSeconds]);

  const defaultSelectedIdx = useMemo(() => {
    const currentIdx = points.findIndex((p) => p.isCurrent);
    if (currentIdx >= 0) return currentIdx;
    if (peakPoint) return points.findIndex((p) => p.key === peakPoint.key);
    return points.length - 1;
  }, [points, peakPoint]);

  const activeIdx =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < points.length
      ? selectedIndex
      : defaultSelectedIdx;
  const activePoint = points[activeIdx] ?? null;

  // SVG coordinate dimensions
  const svgW = 620;
  const svgH = 196;
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = mode === 'week' || mode === '6months' ? 40 : 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const rawMaxMin = Math.max(
    targetMinutesPerBar,
    ...points.map((p) => p.minutes),
    mode === '6months' ? 60 : 20
  );
  // Round Y-axis ceiling to a clean tick multiple
  const yStep = rawMaxMin <= 30 ? 10 : rawMaxMin <= 90 ? 20 : rawMaxMin <= 240 ? 60 : 120;
  const yMaxMin = Math.ceil(rawMaxMin / yStep) * yStep;
  const yTicks = [0, Math.round(yMaxMin / 2), yMaxMin];
  const targetY = padT + plotH - Math.min(1, targetMinutesPerBar / yMaxMin) * plotH;

  const isDark = Boolean(theme.isDark);
  const axisStroke = isDark ? 'rgba(242, 239, 250, 0.22)' : 'rgba(24, 20, 36, 0.2)';
  const gridStroke = isDark ? 'rgba(242, 239, 250, 0.1)' : 'rgba(24, 20, 36, 0.1)';
  const textMuted = isDark ? '#ACA6CF' : '#554F73';
  const textMain = isDark ? '#F2EFFA' : '#181424';
  const barGoalColor = isDark ? '#52E09A' : '#26B56E';
  const barRegularColor = isDark ? '#7B74CC' : '#5E56B8';
  const barEmptyColor = isDark ? 'rgba(242, 239, 250, 0.12)' : 'rgba(24, 20, 36, 0.12)';

  const canGoNext =
    (mode === 'week' && weekOffset < 0) || (mode === 'month' && monthOffset < 0);

  return (
    <div className="rounded-2xl journal-inner-card p-4 space-y-3.5">
      {/* Header + Mode Segmented Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
            <Clock className="w-4 h-4 text-[#178A52] dark:text-[#52E09A] shrink-0" />
            <span>Phân tích Thời gian Học tập</span>
          </div>
          <div className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5 flex flex-wrap items-center gap-1.5">
            <span>{periodTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              Mục tiêu: {dailyTargetMinutes} phút/ngày
            </span>
          </div>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAE5F5] dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] self-start sm:self-auto"
          role="tablist"
          aria-label="Chế độ xem biểu đồ thời gian học"
        >
          {(
            [
              { id: 'week', label: 'Tuần' },
              { id: 'month', label: 'Tháng' },
              { id: '6months', label: '6 tháng' },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  audioEngine.playTap();
                  setMode(tab.id);
                  setSelectedIndex(null);
                }}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? `${theme.mintBand} border-2 border-[#181424] dark:border-[#4E517A]`
                    : 'text-[#322C4A] dark:text-[#D6D0F0] hover:bg-white/60 dark:hover:bg-[#2F3256]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Navigation Bar for Week / Month */}
      {mode !== '6months' && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424]/20 dark:border-[#4E517A]">
          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              setSelectedIndex(null);
              if (mode === 'week') setWeekOffset((v) => Math.max(-24, v - 1));
              else setMonthOffset((v) => Math.max(-11, v - 1));
            }}
            aria-label={mode === 'week' ? 'Tuần trước' : 'Tháng trước'}
            className="h-8 px-2.5 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#EAE5F5] dark:hover:bg-[#323557]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-bold text-[#181424] dark:text-[#F2EFFA] min-w-0 truncate">
            <CalendarRange className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A] shrink-0" />
            <span className="truncate font-mono-num">{periodTitle}</span>
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => {
              audioEngine.playTap();
              setSelectedIndex(null);
              if (mode === 'week') setWeekOffset((v) => Math.min(0, v + 1));
              else setMonthOffset((v) => Math.min(0, v + 1));
            }}
            aria-label={mode === 'week' ? 'Tuần sau' : 'Tháng sau'}
            className={`h-8 px-2.5 rounded-lg border-2 border-[#181424] dark:border-[#4E517A] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 ${
              canGoNext
                ? 'bg-white dark:bg-[#292B48] text-[#181424] dark:text-[#F2EFFA] cursor-pointer hover:bg-[#EAE5F5] dark:hover:bg-[#323557]'
                : 'bg-[#EAE5F5]/60 dark:bg-[#22243E]/60 text-[#554F73]/50 dark:text-[#ACA6CF]/40 border-[#181424]/20 cursor-not-allowed'
            }`}
          >
            <span>Sau</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3-Column Performance Summary Strip (Single elevation, hairline dividers) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#181424]/15 dark:divide-white/10 rounded-xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424]/20 dark:border-[#4E517A]">
        <div className="px-3 py-2.5">
          <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
            Tổng thời gian
          </div>
          <div className="font-mono-num text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5">
            {formatStudyDurationVi(totalSeconds)}
          </div>
          <div
            className={`mt-0.5 flex items-center gap-1 text-[11px] font-bold ${
              deltaStats.kind === 'up'
                ? 'text-[#178A52] dark:text-[#52E09A]'
                : deltaStats.kind === 'down'
                ? 'text-[#C8324B] dark:text-[#FF8FA3]'
                : 'text-[#554F73] dark:text-[#ACA6CF]'
            }`}
          >
            {deltaStats.kind === 'up' ? (
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            ) : deltaStats.kind === 'down' ? (
              <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Minus className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{deltaStats.label}</span>
          </div>
        </div>

        <div className="px-3 py-2.5">
          <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
            Trung bình / ngày học
          </div>
          <div className="font-mono-num text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5">
            {avgSecondsPerActiveDay > 0
              ? formatStudyDurationVi(avgSecondsPerActiveDay)
              : '—'}
          </div>
          <div className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5 font-mono-num">
            {totalActiveDays} ngày có hoạt động
          </div>
        </div>

        <div className="px-3 py-2.5">
          <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF]">
            {mode === '6months' ? 'Tháng cao điểm' : 'Đạt mốc mục tiêu'}
          </div>
          <div className="font-mono-num text-base sm:text-lg font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5 flex items-center gap-1.5">
            {mode === '6months' ? (
              peakPoint ? (
                <span>
                  {peakPoint.shortLabel} · {formatStudyDurationVi(peakPoint.seconds, true)}
                </span>
              ) : (
                <span>—</span>
              )
            ) : (
              <>
                <Target className="w-4 h-4 text-[#178A52] dark:text-[#52E09A] shrink-0" />
                <span>
                  {daysMeetingGoal}/{points.length} ngày
                </span>
              </>
            )}
          </div>
          <div className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5 truncate">
            {mode === '6months'
              ? 'Tổng kết 6 tháng gần đây'
              : peakPoint
              ? `Cao nhất: ${peakPoint.shortLabel} (${formatStudyDurationVi(peakPoint.seconds, true)})`
              : `Mốc chuẩn ${dailyTargetMinutes} phút/ngày`}
          </div>
        </div>
      </div>

      {/* Interactive Bar Chart */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[340px] h-auto select-none"
          role="img"
          aria-label={`Biểu đồ thời gian học tập ${periodTitle}`}
        >
          {/* Horizontal gridlines + Y-axis labels */}
          {yTicks.map((tickMin) => {
            const y = padT + plotH - (tickMin / yMaxMin) * plotH;
            return (
              <g key={tickMin}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke={tickMin === 0 ? axisStroke : gridStroke}
                  strokeWidth={tickMin === 0 ? 1.5 : 1}
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={textMuted}
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {tickMin >= 60 && tickMin % 60 === 0 ? `${tickMin / 60}g` : `${tickMin}p`}
                </text>
              </g>
            );
          })}

          {/* Daily Goal / Benchmark Dashed Reference Line */}
          {targetMinutesPerBar <= yMaxMin && (
            <g>
              <line
                x1={padL}
                y1={targetY}
                x2={svgW - padR}
                y2={targetY}
                stroke={isDark ? '#FFCA58' : '#D97706'}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <text
                x={svgW - padR - 2}
                y={Math.max(padT + 9, targetY - 4)}
                textAnchor="end"
                fill={isDark ? '#FFCA58' : '#B45309'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                {mode === '6months'
                  ? `Mốc ${Math.round(targetMinutesPerBar / 60)}g/tháng`
                  : `Mục tiêu ${dailyTargetMinutes}p`}
              </text>
            </g>
          )}

          {/* Bars */}
          {points.map((pt, idx) => {
            const slotW = plotW / points.length;
            const barMaxW = mode === 'month' ? 12 : mode === 'week' ? 38 : 44;
            const barW = Math.min(barMaxW, Math.max(5, slotW * 0.62));
            const cx = padL + slotW * idx + slotW / 2;
            const x = cx - barW / 2;

            const ratio = pt.seconds > 0 ? Math.min(1, pt.minutes / yMaxMin) : 0;
            const barH = pt.seconds > 0 ? Math.max(6, ratio * plotH) : 3;
            const y = padT + plotH - barH;

            const metGoal = pt.minutes >= targetMinutesPerBar;
            const isSelected = idx === activeIdx;
            const fillColor =
              pt.seconds === 0
                ? barEmptyColor
                : metGoal
                ? barGoalColor
                : barRegularColor;

            const showXLabel =
              mode !== 'month' ||
              idx === 0 ||
              idx === 7 ||
              idx === 14 ||
              idx === 21 ||
              idx === 28 ||
              idx === points.length - 1;

            return (
              <g
                key={pt.key}
                role="button"
                tabIndex={0}
                aria-label={`${pt.fullLabel}: ${formatStudyDurationVi(pt.seconds)}`}
                className="cursor-pointer outline-none"
                onClick={() => {
                  audioEngine.playTap();
                  setSelectedIndex(idx);
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIndex(idx);
                  }
                }}
              >
                {/* Invisible wider hit target for easy touch/click */}
                <rect
                  x={padL + slotW * idx}
                  y={padT}
                  width={slotW}
                  height={plotH + padB - 6}
                  fill="transparent"
                />

                {isSelected && (
                  <rect
                    x={x - 3}
                    y={padT}
                    width={barW + 6}
                    height={plotH + 2}
                    rx={6}
                    fill={isDark ? 'rgba(255, 202, 88, 0.08)' : 'rgba(24, 20, 36, 0.05)'}
                  />
                )}

                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={mode === 'month' ? 2.5 : 6}
                  fill={fillColor}
                  stroke={
                    isSelected
                      ? '#FFCA58'
                      : pt.seconds > 0
                      ? isDark
                        ? '#4E517A'
                        : '#181424'
                      : 'none'
                  }
                  strokeWidth={isSelected ? 2.2 : pt.seconds > 0 ? 1.5 : 0}
                />

                {/* Value label above bar on Week & 6-Month modes */}
                {mode !== 'month' && pt.seconds > 0 && (
                  <text
                    x={cx}
                    y={Math.max(padT + 9, y - 5)}
                    textAnchor="middle"
                    fill={textMain}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {formatStudyDurationVi(pt.seconds, true)}
                  </text>
                )}

                {/* Hollow marker if legacy completed date has 0 logged seconds */}
                {pt.legacyActive && (
                  <circle
                    cx={cx}
                    cy={padT + plotH - 6}
                    r={mode === 'month' ? 2.2 : 3.5}
                    fill={isDark ? '#292B48' : '#FFFFFF'}
                    stroke={barGoalColor}
                    strokeWidth={1.6}
                  />
                )}

                {/* X-axis primary label */}
                {showXLabel && (
                  <text
                    x={cx}
                    y={padT + plotH + 15}
                    textAnchor="middle"
                    fill={pt.isCurrent || isSelected ? textMain : textMuted}
                    fontSize={mode === 'month' ? '9.5' : '11'}
                    fontWeight={pt.isCurrent || isSelected ? '700' : '600'}
                  >
                    {mode === 'month' ? `N${pt.shortLabel}` : pt.shortLabel}
                  </text>
                )}

                {/* Secondary date/year label */}
                {pt.subLabel && (
                  <text
                    x={cx}
                    y={padT + plotH + 28}
                    textAnchor="middle"
                    fill={textMuted}
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {pt.subLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Bar Detail Readout + Legend */}
      {activePoint && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-[#181424]/12 dark:border-white/10 text-xs">
          <div className="min-w-0">
            <div className="font-bold text-[#181424] dark:text-[#F2EFFA] truncate">
              {activePoint.fullLabel}
              {activePoint.isCurrent ? ' · Hiện tại' : ''}
            </div>
            <div className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="font-mono-num font-bold text-[#181424] dark:text-[#F2EFFA]">
                {formatStudyDurationVi(activePoint.seconds)}
              </span>
              <span aria-hidden="true">·</span>
              {activePoint.seconds === 0 ? (
                <span>
                  {activePoint.legacyActive
                    ? 'Có hoàn thành bài học trước khi bật đếm phút'
                    : 'Chưa ghi nhận thời gian học'}
                </span>
              ) : activePoint.minutes >= targetMinutesPerBar ? (
                <span className="inline-flex items-center gap-1 text-[#178A52] dark:text-[#52E09A] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {mode === '6months'
                      ? `Đạt chuẩn (${activePoint.activeDaysCount} ngày học)`
                      : 'Đạt mục tiêu ngày'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#5E56B8] dark:text-[#A9A3E8] font-bold">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {mode === '6months'
                      ? `${activePoint.activeDaysCount} ngày hoạt động`
                      : `Còn thiếu ${Math.max(1, Math.round(targetMinutesPerBar - activePoint.minutes))}p để đạt mốc`}
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#554F73] dark:text-[#ACA6CF] shrink-0">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#26B56E] dark:bg-[#52E09A] border border-[#181424]/40" />
              <span>Đạt mốc</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#5E56B8] dark:bg-[#7B74CC] border border-[#181424]/40" />
              <span>Đang tích lũy</span>
            </span>
          </div>
        </div>
      )}

      {/* Weekly Breakdown Strip inside Monthly View */}
      {mode === 'month' && weeklyBucketsInMonth.length > 0 && (
        <div className="pt-2 border-t border-[#181424]/12 dark:border-white/10">
          <div className="text-[11px] font-bold text-[#554F73] dark:text-[#ACA6CF] mb-1.5">
            Phân bổ theo tuần trong tháng
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {weeklyBucketsInMonth.map((bucket) => (
              <div
                key={bucket.label}
                className="rounded-lg bg-[#F6F1E5] dark:bg-[#22243E] border border-[#181424]/20 dark:border-[#4E517A] px-2.5 py-1.5"
              >
                <div className="text-[10px] font-bold text-[#554F73] dark:text-[#ACA6CF] font-mono-num">
                  {bucket.label}
                </div>
                <div className="font-mono-num text-xs font-bold text-[#181424] dark:text-[#F2EFFA] mt-0.5">
                  {formatStudyDurationVi(bucket.seconds, true)}
                </div>
                <div className="text-[10px] text-[#554F73] dark:text-[#ACA6CF] font-mono-num">
                  {bucket.activeDays} ngày học
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totalSeconds === 0 && (
        <p className="text-[11px] text-[#554F73] dark:text-[#ACA6CF] leading-relaxed">
          Thời gian học được tự động ghi nhận khi bạn học từ vựng, ngữ pháp, luyện nói Shadowing hoặc làm bài tập.
        </p>
      )}
    </div>
  );
};
