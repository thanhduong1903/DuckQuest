import React from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Check,
  Flame,
  Gift,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Play,
  Target,
} from 'lucide-react';
import { previewCoinsFromXp } from '../data/duckShopCatalog';
import { DailyMission, DailyMissionState, GameThemeId, SkillType } from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { DuckCoinIcon } from './LobbyMascots';
import { SparkleStarIcon, StorybookDividerTitle } from './StorybookOrnaments';

interface DailyMissionsPanelProps {
  missionState: DailyMissionState;
  themeId: GameThemeId;
  hasMissionBonus?: boolean;
  onClaimReward: (missionId: string) => void;
  onQuickAction: (mission: DailyMission) => void;
}

function getMissionIcon(mission: DailyMission) {
  if (mission.category === 'vocab_master') return <Layers className="w-4 h-4 shrink-0" />;
  if (mission.category === 'periodic_test') return <Award className="w-4 h-4 shrink-0" />;
  if (mission.category === 'daily_xp') return <Flame className="w-4 h-4 shrink-0" />;
  if (mission.category === 'high_accuracy') return <Target className="w-4 h-4 shrink-0" />;

  const sk: SkillType | undefined = mission.skill;
  switch (sk) {
    case 'reading':
      return <BookOpen className="w-4 h-4 shrink-0" />;
    case 'listening':
      return <Headphones className="w-4 h-4 shrink-0" />;
    case 'speaking':
      return <Mic className="w-4 h-4 shrink-0" />;
    case 'writing':
      return <PenTool className="w-4 h-4 shrink-0" />;
    case 'vocabulary':
    default:
      return <Layers className="w-4 h-4 shrink-0" />;
  }
}

export const DailyMissionsPanel: React.FC<DailyMissionsPanelProps> = ({
  missionState,
  themeId,
  hasMissionBonus = false,
  onClaimReward,
  onQuickAction,
}) => {
  const theme = GAME_THEMES[themeId ?? 'game_lobby'];
  const completedCount = missionState.missions.filter(
    (m) => m.progress >= m.target
  ).length;

  return (
    <section aria-label="Nhiệm vụ Hàng ngày" className="space-y-3">
      <div className="flex flex-col items-center gap-1 text-center">
        <StorybookDividerTitle title="NHIỆM VỤ NGÀY" className="w-full" />
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[#D6D0F0]">
          <span className="font-mono-num text-[#52E09A]">
            {completedCount}/3 xong
          </span>
          <span aria-hidden="true" className="opacity-45">·</span>
          <span>Đổi XP → Duck-Coin</span>
          {hasMissionBonus && (
            <>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="text-[#FFCA58] font-extrabold">+50% Coin đang bật</span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {missionState.missions.map((mission, idx) => {
          const isReady = mission.progress >= mission.target;
          const pct = Math.min(
            100,
            Math.round((mission.progress / Math.max(1, mission.target)) * 100)
          );
          const baseCoins = previewCoinsFromXp(mission.rewardXp);
          const totalCoins = hasMissionBonus
            ? baseCoins + Math.max(1, Math.ceil(baseCoins * 0.5))
            : baseCoins;

          return (
            <motion.div
              key={mission.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, delay: idx * 0.04 }}
              className={`rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                mission.claimed
                  ? `${theme.mintBand} border-[3px] border-[#181424] shadow-[0_3px_0_#181424]`
                  : isReady
                  ? 'bg-[#FFE380] dark:bg-[#493E1E] border-[3px] border-[#181424] dark:border-[#FFCA58] shadow-[0_4px_0_#181424] text-[#181424] dark:text-[#F2EFFA]'
                  : 'journal-inner-card hover:brightness-99'
              }`}
            >
              <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
                <span
                  className={`w-9 h-9 rounded-xl border-2 border-[#181424] dark:border-[#4E517A] flex items-center justify-center shrink-0 ${
                    mission.claimed
                      ? 'bg-white text-[#178A52]'
                      : isReady
                      ? 'bg-[#FFCA58] text-[#181424]'
                      : 'bg-[#EAE5F5] dark:bg-[#22243E] text-[#181424] dark:text-[#F2EFFA]'
                  }`}
                >
                  {getMissionIcon(mission)}
                </span>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`text-sm font-bold leading-snug break-words ${
                        mission.claimed ? '' : isReady ? '' : 'text-[#181424] dark:text-[#F2EFFA]'
                      }`}
                    >
                      {mission.titleVi}
                    </div>
                    <SparkleStarIcon active={isReady || mission.claimed} className="w-4 h-4 shrink-0 mt-0.5" />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 bg-dotted-track border-[2px] border-[#181424] dark:border-[#4E517A] rounded-full overflow-hidden min-w-[60px]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className={`h-full ${
                          mission.claimed || isReady ? 'bg-[#178A52]' : theme.progressFill
                        }`}
                      />
                    </div>
                    <span
                      className={`font-mono-num text-[11px] sm:text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 ${
                        mission.claimed ? '' : isReady ? '' : 'text-[#322C4A] dark:text-[#D6D0F0]'
                      }`}
                    >
                      <span>{mission.progress}/{mission.target} · +{mission.rewardXp} XP</span>
                      <span className="inline-flex items-center gap-0.5 text-[#B45309] dark:text-[#FFCA58]">
                        <DuckCoinIcon className="w-3.5 h-3.5" />
                        +{totalCoins}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 w-full sm:w-auto">
                {mission.claimed ? (
                  <div className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3 rounded-xl bg-white border-2 border-[#181424] text-[#178A52] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Đã nhận</span>
                  </div>
                ) : isReady ? (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playVictory(true);
                      onClaimReward(mission.id);
                    }}
                    className={`w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3.5 rounded-xl font-cartoon font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${theme.btnPrimary}`}
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>+{mission.rewardXp} XP</span>
                    <span className="inline-flex items-center gap-0.5 font-mono-num">
                      <DuckCoinIcon className="w-3.5 h-3.5" />
                      +{totalCoins}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      onQuickAction(mission);
                    }}
                    className={`w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${theme.btnDashed}`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Làm ngay</span>
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
