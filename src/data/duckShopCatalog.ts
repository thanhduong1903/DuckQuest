import {
  DuckShopCategory,
  DuckShopItem,
  PlayerProgress,
  ShopItemRarity,
} from '../types/game';
import { getCareerRank } from '../utils/gameTheme';
import { LEVEL_SEQUENCE } from '../utils/progression';

/**
 * Conversion rate: every 5 XP earned from learning sessions, mini-games,
 * shadowing drills, SRS reviews, or daily missions automatically converts into 1 Otter-Coin (Xu Rái cá).
 */
export const XP_PER_DUCK_COIN = 5;

export const SHOP_RARITY_ORDER: ShopItemRarity[] = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export interface ShopRarityMeta {
  id: ShopItemRarity;
  shortVi: string;
  titleVi: string;
  badgeClass: string;
  cardBorderClass: string;
  headerBgClass: string;
}

export const SHOP_RARITY_META: Record<ShopItemRarity, ShopRarityMeta> = {
  D: {
    id: 'D',
    shortVi: 'Hạng D',
    titleVi: 'Phổ thông · Tân binh',
    badgeClass: 'bg-[#E8E6F2] text-[#2F2A45] border-[#181424]',
    cardBorderClass: 'border-[#181424]',
    headerBgClass: 'bg-[#E8E6F2]',
  },
  C: {
    id: 'C',
    shortVi: 'Hạng C',
    titleVi: 'Cơ bản · Chăm chỉ',
    badgeClass: 'bg-[#C7F5DC] text-[#0E3A24] border-[#181424]',
    cardBorderClass: 'border-[#181424]',
    headerBgClass: 'bg-[#D7FCE7]',
  },
  B: {
    id: 'B',
    shortVi: 'Hạng B',
    titleVi: 'Nâng cao · Thành thạo',
    badgeClass: 'bg-[#BAE6FD] text-[#0C3554] border-[#181424]',
    cardBorderClass: 'border-[#0284C7]',
    headerBgClass: 'bg-[#E0F2FE]',
  },
  A: {
    id: 'A',
    shortVi: 'Hạng A',
    titleVi: 'Chuyên gia · Tinh nhuệ',
    badgeClass: 'bg-[#DDD6FE] text-[#2E1065] border-[#181424]',
    cardBorderClass: 'border-[#7C3AED]',
    headerBgClass: 'bg-[#EDE9FE]',
  },
  S: {
    id: 'S',
    shortVi: 'Hạng S',
    titleVi: 'Cao cấp · Thủ lĩnh',
    badgeClass: 'bg-[#FFCA58] text-[#181424] border-[#181424]',
    cardBorderClass: 'border-[#D97706]',
    headerBgClass: 'bg-[#FEF3C7]',
  },
  SS: {
    id: 'SS',
    shortVi: 'Hạng SS',
    titleVi: 'Tuyệt phẩm · Tinh hoa',
    badgeClass: 'bg-[#FF85A1] text-[#3B0819] border-[#181424]',
    cardBorderClass: 'border-[#E11D48]',
    headerBgClass: 'bg-[#FFE4E6]',
  },
  SSS: {
    id: 'SSS',
    shortVi: 'Hạng SSS',
    titleVi: 'Huyền thoại · Tối thượng',
    badgeClass: 'bg-gradient-to-r from-[#FFCA58] via-[#FFE380] to-[#38BDF8] text-[#181424] border-[#181424]',
    cardBorderClass: 'border-[#181424]',
    headerBgClass: 'bg-gradient-to-r from-[#FEF3C7] via-[#FDF4FF] to-[#E0F2FE]',
  },
};

export const DUCK_SHOP_CATEGORIES: {
  id: 'all' | DuckShopCategory;
  labelVi: string;
  shortVi: string;
}[] = [
  { id: 'all', labelVi: 'Tất cả vật phẩm', shortVi: 'Tất cả' },
  { id: 'booster', labelVi: 'Hỗ trợ học tập', shortVi: 'Hỗ trợ' },
  { id: 'accessory', labelVi: 'Phụ kiện Rái cá', shortVi: 'Phụ kiện' },
  { id: 'title', labelVi: 'Danh hiệu Công sở', shortVi: 'Danh hiệu' },
  { id: 'frame', labelVi: 'Khung Huy hiệu', shortVi: 'Khung' },
];

export const DUCK_SHOP_ITEMS: DuckShopItem[] = [
  // ===================== TIER D (60 – 95 Coin) =====================
  {
    id: 'item_extra_hearts',
    category: 'booster',
    rarity: 'D',
    nameVi: 'Trà Thảo Mộc +2 Tim',
    taglineVi: 'Bắt đầu với 5 Tim tập trung (2 lượt)',
    descriptionVi:
      'Nâng số Tim tập trung từ 3 lên 5 tim trong 2 lượt luyện kỹ năng tiếp theo để bạn tự tin thử sức câu hỏi khó.',
    price: 60,
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#FF758F] text-[#3A0C18]',
    accentHex: '#FF758F',
  },
  {
    id: 'item_mission_bonus',
    category: 'booster',
    rarity: 'D',
    nameVi: 'Thẻ Thưởng Nhiệm Vụ +50%',
    taglineVi: 'Cộng thêm 50% Xu Rái cá khi nhận nhiệm vụ',
    descriptionVi:
      'Tự động tăng 50% lượng Xu Rái cá quy đổi khi bạn bấm nhận thưởng 2 nhiệm vụ hằng ngày tiếp theo.',
    price: 80,
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#52E09A] text-[#0E2419]',
    accentHex: '#52E09A',
  },
  {
    id: 'acc_bowtie_ruby',
    category: 'accessory',
    rarity: 'D',
    slot: 'neck',
    nameVi: 'Nơ Đỏ Đàm Phán',
    taglineVi: 'Phụ kiện cổ · Điểm nhấn tự tin',
    descriptionVi:
      'Thay chiếc cà vạt xanh mặc định bằng chiếc nơ đỏ nổi bật mỗi khi bước vào bàn thuyết trình.',
    price: 95,
    unlockReq: {
      minSkillsCompleted: 2,
      labelVi: 'Hoàn thành tối thiểu 2 kỹ năng bất kỳ',
    },
    badgeColor: 'bg-[#FF758F] text-[#3A0C18]',
    accentHex: '#E11D48',
  },

  // ===================== TIER C (120 – 190 Coin) =====================
  {
    id: 'item_xp_boost',
    category: 'booster',
    rarity: 'C',
    nameVi: 'Cà Phê Tăng Tốc x2 XP',
    taglineVi: 'Nhân đôi XP & Xu Rái cá trong 3 lượt học',
    descriptionVi:
      'Tự động nhân 2 điểm kinh nghiệm và tốc độ tích lũy Xu Rái cá cho 3 lượt luyện kỹ năng, mini-game hoặc Shadowing kế tiếp.',
    price: 120,
    unlockReq: {
      minSkillsCompleted: 3,
      labelVi: 'Hoàn thành tối thiểu 3 kỹ năng bất kỳ',
    },
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#FFCA58',
    recommended: true,
  },
  {
    id: 'item_streak_freeze',
    category: 'booster',
    rarity: 'C',
    nameVi: 'Khiên Bảo Vệ Chuỗi',
    taglineVi: 'Giữ nguyên chuỗi ngày học nếu bận 1 ngày',
    descriptionVi:
      'Tự động kích hoạt khi bạn lỡ nghỉ 1 ngày đột xuất vì tăng ca hoặc công tác, giúp chuỗi ngày học không bị đặt lại về 0.',
    price: 150,
    unlockReq: {
      minStreakDays: 2,
      labelVi: 'Đạt chuỗi 2 ngày học liên tiếp',
    },
    consumable: true,
    maxStack: 10,
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#85D7FF',
    recommended: true,
  },
  {
    id: 'title_deadline_ninja',
    category: 'title',
    rarity: 'C',
    slot: 'title',
    titleLabelVi: 'Chiến Thần Deadline',
    nameVi: 'Danh hiệu: Chiến Thần Deadline',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Khẳng định tốc độ xử lý email, báo cáo và hoàn thành bài học đúng hạn không trượt phát nào.',
    price: 160,
    unlockReq: {
      minSkillsCompleted: 5,
      labelVi: 'Hoàn thành tối thiểu 5 kỹ năng',
    },
    badgeColor: 'bg-[#FFE380] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'acc_headset_pro',
    category: 'accessory',
    rarity: 'C',
    slot: 'hat',
    nameVi: 'Tai Nghe Họp Quốc Tế',
    taglineVi: 'Phụ kiện đội đầu · Sẵn sàng họp Zoom',
    descriptionVi:
      'Bộ tai nghe kèm micro chống ồn chuyên nghiệp cho Rái cá Công sở trong các buổi luyện Nghe & Shadowing.',
    price: 190,
    unlockReq: {
      minShadowingCount: 2,
      labelVi: 'Luyện đạt tối thiểu 2 bài Shadowing',
    },
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#38BDF8',
    recommended: true,
  },

  // ===================== TIER B (240 – 360 Coin) =====================
  {
    id: 'frame_emerald_pro',
    category: 'frame',
    rarity: 'B',
    slot: 'frame',
    nameVi: 'Khung Ngọc Bích Thăng Tiến',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Viền ngọc lục bảo phát sáng bao quanh cấp bậc của bạn ở Bản đồ Chiến dịch và Phòng thử đồ.',
    price: 240,
    unlockReq: {
      minSkillsCompleted: 12,
      minGrammarCount: 1,
      labelVi: 'Hoàn thành 12 kỹ năng & 1 bài Ngữ pháp',
    },
    badgeColor: 'bg-[#45D68E] text-[#112A1E]',
    accentHex: '#10B981',
  },
  {
    id: 'acc_scarf_emerald',
    category: 'accessory',
    rarity: 'B',
    slot: 'neck',
    nameVi: 'Khăn Ngọc Lục Bảo',
    taglineVi: 'Phụ kiện cổ · Thanh lịch tối giản',
    descriptionVi:
      'Khăn quàng cổ xanh ngọc thêu viền vàng ấm áp, tạo phong thái tinh tế tại sảnh chào mừng.',
    price: 280,
    unlockReq: {
      minMasteredWords: 15,
      labelVi: 'Thuộc ít nhất 15 từ vựng công sở',
    },
    badgeColor: 'bg-[#45D68E] text-[#112A1E]',
    accentHex: '#10B981',
  },
  {
    id: 'acc_hat_fedora',
    category: 'accessory',
    rarity: 'B',
    slot: 'hat',
    nameVi: 'Mũ Thám Tử Công Sở',
    taglineVi: 'Phụ kiện đội đầu · Phong thái cổ điển',
    descriptionVi:
      'Chiếc mũ phớt nâu lịch lãm giúp Rái cá Công sở trông sắc sảo như một chuyên gia phân tích dự án.',
    price: 320,
    unlockReq: {
      minSkillsCompleted: 15,
      minGrammarCount: 2,
      labelVi: 'Hoàn thành 15 kỹ năng & 2 bài Ngữ pháp',
    },
    badgeColor: 'bg-[#E9C9A6] text-[#2D1E10]',
    accentHex: '#B47B4E',
  },
  {
    id: 'frame_indigo_star',
    category: 'frame',
    rarity: 'B',
    slot: 'frame',
    nameVi: 'Khung Sao Đêm Công Nghệ',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Khung tím oải hương viền ánh lam mang cảm hứng phòng làm việc tương lai.',
    price: 360,
    unlockReq: {
      minSkillsCompleted: 20,
      minShadowingCount: 3,
      labelVi: 'Hoàn thành 20 kỹ năng & 3 bài Shadowing',
    },
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#6366F1',
  },

  // ===================== TIER A (450 – 650 Coin) =====================
  {
    id: 'title_polyglot_duck',
    category: 'title',
    rarity: 'A',
    slot: 'title',
    titleLabelVi: 'Rái cá Đa Ngôn Ngữ',
    nameVi: 'Danh hiệu: Rái cá Đa Ngôn Ngữ',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Danh hiệu dành cho người học chăm chỉ chinh phục cả Nghe, Nói, Đọc, Viết & Shadowing.',
    price: 450,
    unlockReq: {
      requiredLevel: 'A2',
      minShadowingCount: 4,
      labelVi: 'Mở khóa chặng A2 & đạt 4 bài Shadowing',
    },
    badgeColor: 'bg-[#52E09A] text-[#0E2419]',
    accentHex: '#10B981',
  },
  {
    id: 'acc_grad_cap',
    category: 'accessory',
    rarity: 'A',
    slot: 'hat',
    nameVi: 'Mũ Cử Nhân Ngoại Ngữ',
    taglineVi: 'Phụ kiện đội đầu · Tinh thần học thuật',
    descriptionVi:
      'Chiếc mũ tốt nghiệp tua vàng dành cho những học viên kiên trì chinh phục kho 3.000 từ Oxford.',
    price: 520,
    unlockReq: {
      requiredLevel: 'A2',
      minMasteredWords: 45,
      labelVi: 'Mở khóa chặng A2 & thuộc 45 từ vựng',
    },
    badgeColor: 'bg-[#CFC8F3] text-[#181424]',
    accentHex: '#7C6FE6',
  },
  {
    id: 'frame_gold_royal',
    category: 'frame',
    rarity: 'A',
    slot: 'frame',
    nameVi: 'Khung Vàng Hoàng Kim',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Khung ánh vàng sang trọng với điểm nhấn kim cương dành cho học viên chăm chỉ.',
    price: 600,
    unlockReq: {
      minCareerRank: 2,
      requiredLevel: 'A2',
      labelVi: 'Đạt Lv.2 Nhân viên chính thức (mở chặng A2)',
    },
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'title_boardroom_ace',
    category: 'title',
    rarity: 'A',
    slot: 'title',
    titleLabelVi: 'Bậc Thầy Phòng Họp',
    nameVi: 'Danh hiệu: Bậc Thầy Phòng Họp',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Tôn vinh bản lĩnh phát biểu mạch lạc, bảo vệ quan điểm và điều phối cuộc họp tiếng Anh.',
    price: 650,
    unlockReq: {
      minCareerRank: 2,
      minGrammarCount: 6,
      labelVi: 'Đạt Lv.2+ & hoàn thành 6 bài Ngữ pháp',
    },
    badgeColor: 'bg-[#CFC8F3] text-[#181424]',
    accentHex: '#8B5CF6',
  },

  // ===================== TIER S (850 – 1,100 Coin) =====================
  {
    id: 'acc_glasses_gold',
    category: 'accessory',
    rarity: 'S',
    slot: 'neck',
    nameVi: 'Kính Vàng & Cà Vạt Hoàng Kim',
    taglineVi: 'Bộ phụ kiện · Phong cách C-Level',
    descriptionVi:
      'Cặp kính gọng vàng sáng bóng kết hợp cà vạt sọc vàng tạo diện mạo chuyên gia chiến lược.',
    price: 850,
    unlockReq: {
      requiredLevel: 'B1',
      minCareerRank: 3,
      labelVi: 'Mở khóa chặng B1 & đạt Lv.3 Chuyên viên cao cấp',
    },
    badgeColor: 'bg-[#FFE380] text-[#181424]',
    accentHex: '#EAB308',
  },
  {
    id: 'acc_crown_exec',
    category: 'accessory',
    rarity: 'S',
    slot: 'hat',
    nameVi: 'Vương Miện Giám Đốc',
    taglineVi: 'Phụ kiện đội đầu · Đẳng cấp Executive',
    descriptionVi:
      'Biểu tượng vàng ròng đính ngọc lục bảo dành cho những nhà lãnh đạo tiếng Anh công sở xuất sắc.',
    price: 1100,
    unlockReq: {
      requiredLevel: 'B1',
      minMasteredWords: 90,
      labelVi: 'Mở khóa chặng B1 & thuộc 90 từ vựng',
    },
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#F59E0B',
  },

  // ===================== TIER SS (1,350 – 1,550 Coin) =====================
  {
    id: 'frame_diamond_ss',
    category: 'frame',
    rarity: 'SS',
    slot: 'frame',
    nameVi: 'Khung Kim Cương Đế Vương',
    taglineVi: 'Khung huy hiệu ánh lam kim cương hiếm có',
    descriptionVi:
      'Phiên bản khung danh giá bậc SS dành cho học viên chinh phục thành công loạt kỳ thi thăng bậc.',
    price: 1350,
    unlockReq: {
      requiredLevel: 'B2',
      minPassedTests: 3,
      labelVi: 'Mở khóa chặng B2 & đỗ 3 chặng thi định kỳ',
    },
    badgeColor: 'bg-[#FF9BB3] text-[#3A0C18]',
    accentHex: '#EC4899',
  },
  {
    id: 'title_global_leader',
    category: 'title',
    rarity: 'SS',
    slot: 'title',
    titleLabelVi: 'Lãnh Đạo Toàn Cầu',
    nameVi: 'Danh hiệu: Lãnh Đạo Toàn Cầu',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Danh hiệu tinh hoa thể hiện tầm nhìn chiến lược và khả năng điều hành giao tiếp quốc tế.',
    price: 1550,
    unlockReq: {
      requiredLevel: 'B2',
      minCareerRank: 4,
      labelVi: 'Mở khóa chặng B2 & đạt Lv.4 Trưởng nhóm dự án',
    },
    badgeColor: 'bg-[#FF9BB3] text-[#3A0C18]',
    accentHex: '#E11D48',
  },

  // ===================== TIER SSS (1,850 – 2,200 Coin) =====================
  {
    id: 'acc_halo_celestial',
    category: 'accessory',
    rarity: 'SSS',
    slot: 'hat',
    nameVi: 'Vòng Hào Quang & Nguyệt Quế SSS',
    taglineVi: 'Phụ kiện đội đầu tối thượng · Biểu tượng C1',
    descriptionVi:
      'Vòng hào quang ánh dương lơ lửng kết hợp vương miện nguyệt quế vàng ròng chỉ dành cho bậc thầy C1.',
    price: 1850,
    unlockReq: {
      requiredLevel: 'C1',
      minCareerRank: 5,
      minMasteredWords: 150,
      minShadowingCount: 10,
      labelVi: 'Đạt Lv.5 Giám đốc điều hành (C1), thuộc 150 từ & 10 bài Shadowing',
    },
    badgeColor: 'bg-[#FFE380] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'title_legend_sss',
    category: 'title',
    rarity: 'SSS',
    slot: 'title',
    titleLabelVi: 'Huyền Thoại Công Sở',
    nameVi: 'Danh hiệu: Huyền Thoại Công Sở',
    taglineVi: 'Danh hiệu SSS tối thượng tại Sảnh & Bản đồ',
    descriptionVi:
      'Danh hiệu cao quý nhất chứng minh bạn đã làm chủ toàn diện hệ sinh thái tiếng Anh công sở.',
    price: 2200,
    unlockReq: {
      requiredLevel: 'C1',
      minCareerRank: 5,
      minPassedTests: 4,
      minGrammarCount: 15,
      labelVi: 'Đạt Lv.5 Giám đốc điều hành (C1), đỗ 4 chặng thi & 15 bài Ngữ pháp',
    },
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#D97706',
  },
];

export const DUCK_SHOP_ITEM_MAP: Record<string, DuckShopItem> = DUCK_SHOP_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, DuckShopItem>
);

export interface ShopUnlockEvaluation {
  unlocked: boolean;
  unmetReasonsVi: string[];
  progressChecks: { labelVi: string; met: boolean }[];
}

export function evaluateShopItemUnlock(
  progress: PlayerProgress,
  item: DuckShopItem
): ShopUnlockEvaluation {
  const req = item.unlockReq;
  if (!req) {
    return {
      unlocked: true,
      unmetReasonsVi: [],
      progressChecks: [],
    };
  }

  const rank = getCareerRank(progress.xp, progress.unlockedLevels ?? ['A1']);
  const completedSkillsCount = Object.values(progress.moduleProgress ?? {}).reduce(
    (sum, mod) => sum + (mod?.completedSkills?.length ?? 0),
    0
  );
  const masteredWordsCount = (progress.masteredWordIds ?? []).length;
  const shadowingCount = (progress.shadowedPhraseIds ?? []).length;
  const grammarCount = (progress.completedGrammarIds ?? []).length;
  const passedTestsCount = new Set(
    (progress.testHistory ?? []).filter((t) => t.passed).map((t) => t.levelId)
  ).size;
  const bestStreak = Math.max(progress.streakDays ?? 0, progress.longestStreakDays ?? 0);

  const highestUnlockedIdx = Math.max(
    0,
    ...(progress.unlockedLevels ?? ['A1']).map((lv) => LEVEL_SEQUENCE.indexOf(lv))
  );

  const progressChecks: { labelVi: string; met: boolean }[] = [];
  const unmetReasonsVi: string[] = [];

  if (req.requiredLevel) {
    const reqIdx = LEVEL_SEQUENCE.indexOf(req.requiredLevel);
    const met = highestUnlockedIdx >= reqIdx;
    const txt = `Chặng ${req.requiredLevel}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) unmetReasonsVi.push(`Cần mở khóa chặng ${req.requiredLevel}`);
  }

  if (req.minCareerRank) {
    const met = rank.tierNum >= req.minCareerRank;
    const txt = `Cấp bậc Lv.${rank.tierNum}/${req.minCareerRank}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) unmetReasonsVi.push(`Cần đạt cấp bậc Lv.${req.minCareerRank}`);
  }

  if (req.minSkillsCompleted) {
    const met = completedSkillsCount >= req.minSkillsCompleted;
    const txt = `Kỹ năng ${Math.min(completedSkillsCount, req.minSkillsCompleted)}/${req.minSkillsCompleted}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Hoàn thành ${req.minSkillsCompleted} kỹ năng (${completedSkillsCount}/${req.minSkillsCompleted})`
      );
    }
  }

  if (req.minMasteredWords) {
    const met = masteredWordsCount >= req.minMasteredWords;
    const txt = `Từ vựng ${Math.min(masteredWordsCount, req.minMasteredWords)}/${req.minMasteredWords}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Thuộc ${req.minMasteredWords} từ vựng (${masteredWordsCount}/${req.minMasteredWords})`
      );
    }
  }

  if (req.minShadowingCount) {
    const met = shadowingCount >= req.minShadowingCount;
    const txt = `Shadowing ${Math.min(shadowingCount, req.minShadowingCount)}/${req.minShadowingCount}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Đạt ${req.minShadowingCount} bài Shadowing (${shadowingCount}/${req.minShadowingCount})`
      );
    }
  }

  if (req.minGrammarCount) {
    const met = grammarCount >= req.minGrammarCount;
    const txt = `Ngữ pháp ${Math.min(grammarCount, req.minGrammarCount)}/${req.minGrammarCount}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Xong ${req.minGrammarCount} bài Ngữ pháp (${grammarCount}/${req.minGrammarCount})`
      );
    }
  }

  if (req.minPassedTests) {
    const met = passedTestsCount >= req.minPassedTests;
    const txt = `Bài thi ${Math.min(passedTestsCount, req.minPassedTests)}/${req.minPassedTests}`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Đỗ ${req.minPassedTests} bài thi (${passedTestsCount}/${req.minPassedTests})`
      );
    }
  }

  if (req.minStreakDays) {
    const met = bestStreak >= req.minStreakDays;
    const txt = `Chuỗi ${Math.min(bestStreak, req.minStreakDays)}/${req.minStreakDays} ngày`;
    progressChecks.push({ labelVi: txt, met });
    if (!met) {
      unmetReasonsVi.push(
        `Chuỗi ${req.minStreakDays} ngày học (${bestStreak}/${req.minStreakDays})`
      );
    }
  }

  return {
    unlocked: unmetReasonsVi.length === 0,
    unmetReasonsVi,
    progressChecks,
  };
}

export function getEquippedTitleLabel(titleId?: string): string | null {
  if (!titleId) return null;
  return DUCK_SHOP_ITEM_MAP[titleId]?.titleLabelVi ?? null;
}

export function getFrameStyleClasses(frameId?: string): string {
  switch (frameId) {
    case 'frame_emerald_pro':
      return 'bg-gradient-to-br from-[#52E09A] to-[#178A52] text-[#0E2419] ring-[3px] ring-[#52E09A]/60';
    case 'frame_gold_royal':
      return 'bg-gradient-to-br from-[#FFE380] via-[#FFCA58] to-[#F59E0B] text-[#181424] ring-[3px] ring-[#FFCA58]/70';
    case 'frame_indigo_star':
      return 'bg-gradient-to-br from-[#85D7FF] via-[#A78BFA] to-[#4F46E5] text-white ring-[3px] ring-[#85D7FF]/65';
    case 'frame_diamond_ss':
      return 'bg-gradient-to-br from-[#E0F2FE] via-[#67E8F9] to-[#EC4899] text-[#181424] ring-[3px] ring-[#67E8F9]/80';
    default:
      return 'bg-[#FFCA58] text-[#181424]';
  }
}

export function previewCoinsFromXp(xp: number): number {
  if (xp <= 0) return 0;
  return Math.floor(xp / XP_PER_DUCK_COIN);
}
