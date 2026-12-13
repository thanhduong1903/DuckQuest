import {
  DailyMission,
  DailyMissionState,
  SessionResult,
} from '../types/game';

interface MissionTemplate {
  id: string;
  titleVi: string;
  category: DailyMission['category'];
  skill?: DailyMission['skill'];
  minAccuracy?: number;
  target: number;
  rewardXp: number;
}

const MISSION_POOL: MissionTemplate[] = [
  {
    id: 'm_reading_2',
    titleVi: 'Hoàn thành 2 bài Đọc hiểu',
    category: 'skill_session',
    skill: 'reading',
    target: 2,
    rewardXp: 40,
  },
  {
    id: 'm_listening_2',
    titleVi: 'Hoàn thành 2 bài Nghe hiểu',
    category: 'skill_session',
    skill: 'listening',
    target: 2,
    rewardXp: 40,
  },
  {
    id: 'm_speaking_1',
    titleVi: 'Hoàn thành 1 bài Luyện nói',
    category: 'skill_session',
    skill: 'speaking',
    target: 1,
    rewardXp: 30,
  },
  {
    id: 'm_writing_2',
    titleVi: 'Hoàn thành 2 bài Luyện viết',
    category: 'skill_session',
    skill: 'writing',
    target: 2,
    rewardXp: 40,
  },
  {
    id: 'm_vocab_2',
    titleVi: 'Hoàn thành 2 thử thách Từ vựng',
    category: 'skill_session',
    skill: 'vocabulary',
    target: 2,
    rewardXp: 35,
  },
  {
    id: 'm_any_2',
    titleVi: 'Hoàn thành 2 bài luyện kỹ năng bất kỳ',
    category: 'skill_session',
    target: 2,
    rewardXp: 35,
  },
  {
    id: 'm_accuracy_80',
    titleVi: 'Đạt từ 80% trở lên ở 1 bài học',
    category: 'high_accuracy',
    minAccuracy: 80,
    target: 1,
    rewardXp: 45,
  },
  {
    id: 'm_vocab_master_3',
    titleVi: 'Đánh dấu thuộc 3 từ vựng mới',
    category: 'vocab_master',
    target: 3,
    rewardXp: 35,
  },
  {
    id: 'm_daily_xp_80',
    titleVi: 'Tích lũy 80 XP trong ngày hôm nay',
    category: 'daily_xp',
    target: 80,
    rewardXp: 40,
  },
  {
    id: 'm_periodic_1',
    titleVi: 'Hoàn thành 1 bài Kiểm tra Định kỳ',
    category: 'periodic_test',
    target: 1,
    rewardXp: 60,
  },
];

function hashDateSeed(dateIso: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateIso.length; i++) {
    h ^= dateIso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface DailyMissionOptions {
  allowPeriodicTest?: boolean;
}

export function generateDailyMissionsForDate(
  dateIso: string,
  currentDailyXp: number = 0,
  options?: DailyMissionOptions
): DailyMissionState {
  const allowPeriodicTest = options?.allowPeriodicTest ?? false;
  let seed = hashDateSeed(dateIso);
  const pool = MISSION_POOL.filter(
    (item) => allowPeriodicTest || item.category !== 'periodic_test'
  );

  // Deterministic Fisher-Yates shuffle seeded by dateIso
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Pick 3 varied missions: prioritize distinct categories so the 3 daily goals feel diverse
  const chosen: MissionTemplate[] = [];
  const usedCategories = new Set<string>();

  for (const item of pool) {
    if (chosen.length >= 3) break;
    if (!usedCategories.has(item.category)) {
      chosen.push(item);
      usedCategories.add(item.category);
    }
  }

  for (const item of pool) {
    if (chosen.length >= 3) break;
    if (!chosen.some((c) => c.id === item.id)) {
      chosen.push(item);
    }
  }

  const missions: DailyMission[] = chosen.map((tpl) => ({
    id: tpl.id,
    titleVi: tpl.titleVi,
    category: tpl.category,
    skill: tpl.skill,
    minAccuracy: tpl.minAccuracy,
    target: tpl.target,
    progress:
      tpl.category === 'daily_xp'
        ? Math.min(tpl.target, currentDailyXp)
        : 0,
    rewardXp: tpl.rewardXp,
    claimed: false,
  }));

  return {
    dateIso,
    missions,
  };
}

export function ensureTodayDailyMissions(
  existing: DailyMissionState | undefined,
  todayIso: string,
  currentDailyXp: number,
  options?: DailyMissionOptions
): DailyMissionState {
  const allowPeriodicTest = options?.allowPeriodicTest ?? false;
  if (
    existing &&
    existing.dateIso === todayIso &&
    Array.isArray(existing.missions) &&
    existing.missions.length === 3
  ) {
    // If learner already got an unstarted periodic_test mission before unlocking any stage exam, swap it out cleanly
    const hasBlockedPeriodic =
      !allowPeriodicTest &&
      existing.missions.some(
        (m) => m.category === 'periodic_test' && m.progress === 0 && !m.claimed
      );
    if (!hasBlockedPeriodic) {
      return existing;
    }

    const freshFallback = generateDailyMissionsForDate(todayIso, currentDailyXp, {
      allowPeriodicTest: false,
    }).missions;
    const usedIds = new Set(
      existing.missions
        .filter((m) => m.category !== 'periodic_test')
        .map((m) => m.id)
    );
    const replacement =
      freshFallback.find((m) => !usedIds.has(m.id)) ??
      freshFallback[0];

    return {
      dateIso: todayIso,
      missions: existing.missions.map((m) =>
        m.category === 'periodic_test' && m.progress === 0 && !m.claimed && replacement
          ? replacement
          : m
      ),
    };
  }
  return generateDailyMissionsForDate(todayIso, currentDailyXp, {
    allowPeriodicTest,
  });
}

export function updateDailyMissionsOnSession(
  state: DailyMissionState,
  result: SessionResult,
  updatedDailyXp: number
): DailyMissionState {
  const updatedMissions = state.missions.map((m) => {
    let nextProgress = m.progress;

    if (m.category === 'skill_session' && result.config.mode === 'skill_practice') {
      if (!m.skill || m.skill === result.config.skill) {
        nextProgress = Math.min(m.target, m.progress + 1);
      }
    } else if (m.category === 'periodic_test' && result.config.mode === 'periodic_test') {
      nextProgress = Math.min(m.target, m.progress + 1);
    } else if (
      m.category === 'high_accuracy' &&
      result.scorePercent >= (m.minAccuracy ?? 80)
    ) {
      nextProgress = Math.min(m.target, m.progress + 1);
    } else if (m.category === 'daily_xp') {
      nextProgress = Math.min(m.target, updatedDailyXp);
    }

    return {
      ...m,
      progress: nextProgress,
    };
  });

  return {
    ...state,
    missions: updatedMissions,
  };
}

export function updateDailyMissionsOnVocabMaster(
  state: DailyMissionState,
  delta: number
): DailyMissionState {
  if (delta <= 0) return state;
  const updatedMissions = state.missions.map((m) => {
    if (m.category !== 'vocab_master') return m;
    return {
      ...m,
      progress: Math.min(m.target, m.progress + delta),
    };
  });
  return {
    ...state,
    missions: updatedMissions,
  };
}
