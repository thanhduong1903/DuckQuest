import { GameThemeId, LevelId } from '../types/game';

export interface GameThemeSpec {
  id: GameThemeId;
  nameVi: string;
  shortNameVi: string;
  taglineVi: string;
  isDark?: boolean;
  canvasBg: string;
  headerBg: string;
  journalPageBg: string;
  journalShellBorder: string;
  panelBg: string;
  panelSoftBg: string;
  panelBorder: string;
  innerCard: string;
  cardSurface: string;
  cardText: string;
  mutedText: string;
  subtleText: string;
  mintBand: string;
  pinkBand: string;
  lavenderBand: string;
  tanBand: string;
  promptBoxBg: string;
  btnPrimary: string;
  btnSecondary: string;
  btnDashed: string;
  btnBackCircle: string;
  accentText: string;
  progressFill: string;
  optionBase: string;
  dockBg: string;
}

const UNIFIED_CARTOON_LIGHT: GameThemeSpec = {
  id: 'game_lobby',
  nameVi: 'Sảnh Hoạt Hình (Sáng)',
  shortNameVi: 'Sáng',
  taglineVi: 'Nền tím oải hương, bảng chàm đậm & thẻ kem viền mực 2D',
  canvasBg: 'bg-lobby-lavender text-[#181424]',
  headerBg:
    'bg-[#2E2A56] text-white border-b-[3px] border-[#181424] shadow-[0_4px_0_rgba(24,20,36,0.22)]',
  journalPageBg: 'bg-lobby-board text-white',
  journalShellBorder:
    'border-[3px] border-[#181424] shadow-[0_10px_0_#181424]',
  panelBg: 'bg-white text-[#181424]',
  panelSoftBg: 'bg-[#F6F1E5] text-[#181424]',
  panelBorder: 'border-[3px] border-[#181424] shadow-[0_4px_0_#181424]',
  innerCard: 'journal-inner-card',
  cardSurface:
    'bg-[#F6F1E5] text-[#181424] border-[3px] border-[#181424] shadow-[0_6px_0_#181424]',
  cardText: 'text-[#181424]',
  mutedText: 'text-[#322C4A]',
  subtleText: 'text-[#554F73]',
  mintBand: 'bg-[#45D68E] text-[#112A1E]',
  pinkBand: 'bg-[#F8D3DA] text-[#181424]',
  lavenderBand: 'bg-[#CFC8F3] text-[#181424]',
  tanBand: 'bg-[#F6F1E5] text-[#181424]',
  promptBoxBg: 'bg-[#24204A] text-white',
  btnPrimary:
    'lobby-btn-emerald text-[#0E2419]',
  btnSecondary:
    'lobby-btn-cream text-[#181424]',
  btnDashed:
    'btn-game-3d bg-white hover:bg-[#EAE5F5] text-[#181424] border-2 border-dashed border-[#181424]/70',
  btnBackCircle:
    'lobby-btn-cream text-[#181424]',
  accentText: 'text-[#178A52]',
  dockBg: 'bg-[#2E2A56] text-white border-[3px] border-[#181424] shadow-[0_4px_0_#181424]',
  progressFill: 'bg-[#45D68E]',
  optionBase:
    'btn-game-3d bg-white border-[2.5px] border-[#181424] hover:bg-[#E3FAEE] text-[#181424] shadow-[0_3px_0_#181424]',
};

const UNIFIED_CARTOON_DARK: GameThemeSpec = {
  id: 'night_study',
  nameVi: 'Sảnh Ban Đêm (Tối)',
  shortNameVi: 'Tối',
  taglineVi: 'Nền chàm đêm dịu mắt, thẻ tối viền tím sáng & nút xanh ngọc',
  isDark: true,
  canvasBg: 'bg-night-desk text-[#F2EFFA]',
  headerBg:
    'bg-[#191A2E] text-[#F2EFFA] border-b-[3px] border-[#4E517A] shadow-[0_4px_0_#0D0C18]',
  journalPageBg: 'bg-lobby-board-dark text-[#F2EFFA]',
  journalShellBorder:
    'border-[3px] border-[#4E517A] shadow-[0_10px_0_#0D0C18]',
  panelBg: 'bg-[#292B48] text-[#F2EFFA]',
  panelSoftBg: 'bg-[#22243E] text-[#F2EFFA]',
  panelBorder: 'border-[3px] border-[#4E517A] shadow-[0_4px_0_#0D0C18]',
  innerCard: 'journal-inner-card',
  cardSurface:
    'bg-[#292B48] text-[#F2EFFA] border-[3px] border-[#4E517A] shadow-[0_6px_0_#0D0C18]',
  cardText: 'text-[#F2EFFA]',
  mutedText: 'text-[#D6D0F0]',
  subtleText: 'text-[#ACA6CF]',
  mintBand: 'bg-[#35B576] text-[#0E2419]',
  pinkBand: 'bg-[#59364A] text-[#FDEAF0]',
  lavenderBand: 'bg-[#3D376B] text-[#F2EFFA]',
  tanBand: 'bg-[#323456] text-[#F2EFFA]',
  promptBoxBg: 'bg-[#161526] text-[#F2EFFA]',
  btnPrimary:
    'lobby-btn-emerald text-[#0E2419]',
  btnSecondary:
    'btn-game-3d bg-[#323456] hover:bg-[#3C3F66] text-[#F2EFFA] border-[2.5px] border-[#5E6294] shadow-[0_3px_0_#0D0C18]',
  btnDashed:
    'btn-game-3d bg-[#292B48] hover:bg-[#323456] text-[#F2EFFA] border-2 border-dashed border-[#7D82B8]',
  btnBackCircle:
    'btn-game-3d bg-[#323456] hover:bg-[#3C3F66] text-white border-[2.5px] border-[#5E6294] shadow-[0_3px_0_#0D0C18]',
  accentText: 'text-[#52E09A]',
  dockBg: 'bg-[#191A2E] text-[#F2EFFA] border-[3px] border-[#4E517A] shadow-[0_4px_0_#0D0C18]',
  progressFill: 'bg-[#52E09A]',
  optionBase:
    'btn-game-3d bg-[#2E3050] border-[2.5px] border-[#4E517A] hover:bg-[#383B61] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18]',
};

export const GAME_THEMES: Record<GameThemeId, GameThemeSpec> = {
  game_lobby: UNIFIED_CARTOON_LIGHT,
  arcade: UNIFIED_CARTOON_LIGHT,
  pixel_rpg: UNIFIED_CARTOON_LIGHT,
  tabletop: UNIFIED_CARTOON_LIGHT,
  night_study: UNIFIED_CARTOON_DARK,
};

export interface CareerRankInfo {
  titleVi: string;
  tierNum: number;
  requiredLevel: LevelId;
  nextThreshold: number;
  pctToNext: number;
  nextRankTitleVi: string | null;
  nextRequiredLevel: LevelId | null;
  waitingForLevelUnlock: boolean;
  isMaxRank: boolean;
}

const CAREER_TIERS: {
  tierNum: number;
  minXp: number;
  requiredLevel: LevelId;
  titleVi: string;
}[] = [
  { tierNum: 1, minXp: 0, requiredLevel: 'A1', titleVi: 'Thực tập sinh' },
  { tierNum: 2, minXp: 500, requiredLevel: 'A2', titleVi: 'Nhân viên chính thức' },
  { tierNum: 3, minXp: 1500, requiredLevel: 'B1', titleVi: 'Chuyên viên cao cấp' },
  { tierNum: 4, minXp: 3500, requiredLevel: 'B2', titleVi: 'Trưởng nhóm dự án' },
  { tierNum: 5, minXp: 6000, requiredLevel: 'C1', titleVi: 'Giám đốc điều hành' },
];

export function getCareerRank(
  xp: number,
  unlockedLevels: LevelId[]
): CareerRankInfo {
  const safeLevels = unlockedLevels.length > 0 ? unlockedLevels : (['A1'] as LevelId[]);

  let idx = 0;
  for (let i = 1; i < CAREER_TIERS.length; i++) {
    const tier = CAREER_TIERS[i];
    if (xp >= tier.minXp && safeLevels.includes(tier.requiredLevel)) {
      idx = i;
    } else {
      break;
    }
  }

  const curr = CAREER_TIERS[idx];
  const next = CAREER_TIERS[idx + 1] ?? null;

  if (!next) {
    return {
      titleVi: curr.titleVi,
      tierNum: curr.tierNum,
      requiredLevel: curr.requiredLevel,
      nextThreshold: curr.minXp,
      pctToNext: 100,
      nextRankTitleVi: null,
      nextRequiredLevel: null,
      waitingForLevelUnlock: false,
      isMaxRank: true,
    };
  }

  const hasEnoughXpForNext = xp >= next.minXp;
  const hasLevelForNext = safeLevels.includes(next.requiredLevel);
  const waitingForLevelUnlock = hasEnoughXpForNext && !hasLevelForNext;

  const span = Math.max(1, next.minXp - curr.minXp);
  const pctToNext = hasEnoughXpForNext
    ? 100
    : Math.max(0, Math.min(100, Math.round(((xp - curr.minXp) / span) * 100)));

  return {
    titleVi: curr.titleVi,
    tierNum: curr.tierNum,
    requiredLevel: curr.requiredLevel,
    nextThreshold: next.minXp,
    pctToNext,
    nextRankTitleVi: next.titleVi,
    nextRequiredLevel: next.requiredLevel,
    waitingForLevelUnlock,
    isMaxRank: false,
  };
}
