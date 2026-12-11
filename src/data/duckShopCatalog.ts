import { DuckShopCategory, DuckShopItem } from '../types/game';

/**
 * Conversion rate: every 5 XP earned from learning sessions, mini-games,
 * shadowing drills, SRS reviews, or daily missions automatically converts into 1 Duck-Coin.
 */
export const XP_PER_DUCK_COIN = 5;

export const DUCK_SHOP_CATEGORIES: {
  id: 'all' | DuckShopCategory;
  labelVi: string;
  shortVi: string;
}[] = [
  { id: 'all', labelVi: 'Tất cả vật phẩm', shortVi: 'Tất cả' },
  { id: 'booster', labelVi: 'Hỗ trợ học tập', shortVi: 'Hỗ trợ' },
  { id: 'accessory', labelVi: 'Phụ kiện Vịt', shortVi: 'Phụ kiện' },
  { id: 'title', labelVi: 'Danh hiệu Công sở', shortVi: 'Danh hiệu' },
  { id: 'frame', labelVi: 'Khung Huy hiệu', shortVi: 'Khung' },
];

export const DUCK_SHOP_ITEMS: DuckShopItem[] = [
  // ===================== 1. LEARNING POWER-UPS (CONSUMABLES) =====================
  {
    id: 'item_xp_boost',
    category: 'booster',
    nameVi: 'Cà Phê Tăng Tốc x2 XP',
    taglineVi: 'Nhân đôi XP & Duck-Coin trong 3 lượt học',
    descriptionVi:
      'Tự động nhân 2 điểm kinh nghiệm và tốc độ tích lũy Duck-Coin cho 3 lượt luyện kỹ năng, mini-game hoặc Shadowing kế tiếp.',
    price: 35,
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#FFCA58',
    recommended: true,
  },
  {
    id: 'item_streak_freeze',
    category: 'booster',
    nameVi: 'Khiên Bảo Vệ Chuỗi',
    taglineVi: 'Giữ nguyên chuỗi ngày học nếu bận 1 ngày',
    descriptionVi:
      'Tự động kích hoạt khi bạn lỡ nghỉ 1 ngày đột xuất vì tăng ca hoặc công tác, giúp chuỗi ngày học không bị đặt lại về 0.',
    price: 40,
    consumable: true,
    maxStack: 10,
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#85D7FF',
    recommended: true,
  },
  {
    id: 'item_extra_hearts',
    category: 'booster',
    nameVi: 'Trà Thảo Mộc +2 Tim',
    taglineVi: 'Bắt đầu với 5 Tim tập trung (2 lượt)',
    descriptionVi:
      'Nâng số Tim tập trung từ 3 lên 5 tim trong 2 lượt luyện kỹ năng tiếp theo để bạn tự tin thử sức câu hỏi khó.',
    price: 25,
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#FF758F] text-[#3A0C18]',
    accentHex: '#FF758F',
  },
  {
    id: 'item_mission_bonus',
    category: 'booster',
    nameVi: 'Thẻ Thưởng Nhiệm Vụ +50%',
    taglineVi: 'Cộng thêm 50% Duck-Coin khi nhận nhiệm vụ',
    descriptionVi:
      'Tự động tăng 50% lượng Duck-Coin quy đổi khi bạn bấm nhận thưởng 2 nhiệm vụ hằng ngày tiếp theo.',
    price: 30,
    consumable: true,
    maxStack: 20,
    badgeColor: 'bg-[#52E09A] text-[#0E2419]',
    accentHex: '#52E09A',
  },

  // ===================== 2. MASCOT ACCESSORIES =====================
  {
    id: 'acc_headset_pro',
    category: 'accessory',
    slot: 'hat',
    nameVi: 'Tai Nghe Họp Quốc Tế',
    taglineVi: 'Phụ kiện đội đầu · Sẵn sàng họp Zoom',
    descriptionVi:
      'Bộ tai nghe kèm micro chống ồn chuyên nghiệp cho Vịt Công Sở trong các buổi luyện Nghe & Shadowing.',
    price: 50,
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#38BDF8',
    recommended: true,
  },
  {
    id: 'acc_hat_fedora',
    category: 'accessory',
    slot: 'hat',
    nameVi: 'Mũ Thám Tử Công Sở',
    taglineVi: 'Phụ kiện đội đầu · Phong thái cổ điển',
    descriptionVi:
      'Chiếc mũ phớt nâu lịch lãm giúp Vịt Công Sở trông sắc sảo như một chuyên gia phân tích dự án.',
    price: 65,
    badgeColor: 'bg-[#E9C9A6] text-[#2D1E10]',
    accentHex: '#B47B4E',
  },
  {
    id: 'acc_grad_cap',
    category: 'accessory',
    slot: 'hat',
    nameVi: 'Mũ Cử Nhân Ngoại Ngữ',
    taglineVi: 'Phụ kiện đội đầu · Tinh thần học thuật',
    descriptionVi:
      'Chiếc mũ tốt nghiệp tua vàng dành cho những học viên kiên trì chinh phục kho 3.000 từ Oxford.',
    price: 85,
    badgeColor: 'bg-[#CFC8F3] text-[#181424]',
    accentHex: '#7C6FE6',
  },
  {
    id: 'acc_crown_exec',
    category: 'accessory',
    slot: 'hat',
    nameVi: 'Vương Miện Giám Đốc',
    taglineVi: 'Phụ kiện đội đầu · Đẳng cấp Executive',
    descriptionVi:
      'Biểu tượng vàng ròng đính ngọc lục bảo dành cho những nhà lãnh đạo tiếng Anh công sở xuất sắc.',
    price: 120,
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'acc_bowtie_ruby',
    category: 'accessory',
    slot: 'neck',
    nameVi: 'Nơ Đỏ Đàm Phán',
    taglineVi: 'Phụ kiện cổ · Điểm nhấn tự tin',
    descriptionVi:
      'Thay chiếc cà vạt xanh mặc định bằng chiếc nơ đỏ nổi bật mỗi khi bước vào bàn thuyết trình.',
    price: 45,
    badgeColor: 'bg-[#FF758F] text-[#3A0C18]',
    accentHex: '#E11D48',
  },
  {
    id: 'acc_scarf_emerald',
    category: 'accessory',
    slot: 'neck',
    nameVi: 'Khăn Ngọc Lục Bảo',
    taglineVi: 'Phụ kiện cổ · Thanh lịch tối giản',
    descriptionVi:
      'Khăn quàng cổ xanh ngọc thêu viền vàng ấm áp, tạo phong thái tinh tế tại sảnh chào mừng.',
    price: 60,
    badgeColor: 'bg-[#45D68E] text-[#112A1E]',
    accentHex: '#10B981',
  },
  {
    id: 'acc_glasses_gold',
    category: 'accessory',
    slot: 'neck',
    nameVi: 'Kính Vàng & Cà Vạt Hoàng Kim',
    taglineVi: 'Bộ phụ kiện · Phong cách C-Level',
    descriptionVi:
      'Cặp kính gọng vàng sáng bóng kết hợp cà vạt sọc vàng tạo diện mạo chuyên gia chiến lược.',
    price: 95,
    badgeColor: 'bg-[#FFE380] text-[#181424]',
    accentHex: '#EAB308',
  },

  // ===================== 3. OFFICE TITLES =====================
  {
    id: 'title_deadline_ninja',
    category: 'title',
    slot: 'title',
    titleLabelVi: 'Chiến Thần Deadline',
    nameVi: 'Danh hiệu: Chiến Thần Deadline',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Khẳng định tốc độ xử lý email, báo cáo và hoàn thành bài học đúng hạn không trượt phát nào.',
    price: 40,
    badgeColor: 'bg-[#FFE380] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'title_polyglot_duck',
    category: 'title',
    slot: 'title',
    titleLabelVi: 'Vịt Đa Ngôn Ngữ',
    nameVi: 'Danh hiệu: Vịt Đa Ngôn Ngữ',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Danh hiệu vui nhộn dành cho người học chăm chỉ chinh phục cả Nghe, Nói, Đọc, Viết & Shadowing.',
    price: 75,
    badgeColor: 'bg-[#52E09A] text-[#0E2419]',
    accentHex: '#10B981',
  },
  {
    id: 'title_boardroom_ace',
    category: 'title',
    slot: 'title',
    titleLabelVi: 'Bậc Thầy Phòng Họp',
    nameVi: 'Danh hiệu: Bậc Thầy Phòng Họp',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Tôn vinh bản lĩnh phát biểu mạch lạc, bảo vệ quan điểm và điều phối cuộc họp tiếng Anh.',
    price: 90,
    badgeColor: 'bg-[#CFC8F3] text-[#181424]',
    accentHex: '#8B5CF6',
  },
  {
    id: 'title_global_leader',
    category: 'title',
    slot: 'title',
    titleLabelVi: 'Lãnh Đạo Toàn Cầu',
    nameVi: 'Danh hiệu: Lãnh Đạo Toàn Cầu',
    taglineVi: 'Hiển thị nổi bật tại Sảnh & Bản đồ',
    descriptionVi:
      'Danh hiệu đỉnh cao thể hiện tầm nhìn chiến lược và khả năng giao tiếp quốc tế cấp C1.',
    price: 150,
    badgeColor: 'bg-[#FF9BB3] text-[#3A0C18]',
    accentHex: '#E11D48',
  },

  // ===================== 4. BADGE FRAMES =====================
  {
    id: 'frame_emerald_pro',
    category: 'frame',
    slot: 'frame',
    nameVi: 'Khung Ngọc Bích Thăng Tiến',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Viền ngọc lục bảo phát sáng bao quanh cấp bậc của bạn ở Bản đồ Chiến dịch và Phòng thử đồ.',
    price: 55,
    badgeColor: 'bg-[#45D68E] text-[#112A1E]',
    accentHex: '#10B981',
  },
  {
    id: 'frame_gold_royal',
    category: 'frame',
    slot: 'frame',
    nameVi: 'Khung Vàng Hoàng Kim',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Khung ánh vàng sang trọng với điểm nhấn kim cương dành cho học viên chăm chỉ.',
    price: 80,
    badgeColor: 'bg-[#FFCA58] text-[#181424]',
    accentHex: '#F59E0B',
  },
  {
    id: 'frame_indigo_star',
    category: 'frame',
    slot: 'frame',
    nameVi: 'Khung Sao Đêm Công Nghệ',
    taglineVi: 'Trang trí huy hiệu cấp bậc của bạn',
    descriptionVi:
      'Khung tím oải hương viền ánh lam mang cảm hứng phòng làm việc tương lai.',
    price: 70,
    badgeColor: 'bg-[#85D7FF] text-[#112638]',
    accentHex: '#6366F1',
  },
];

export const DUCK_SHOP_ITEM_MAP: Record<string, DuckShopItem> = DUCK_SHOP_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, DuckShopItem>
);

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
    default:
      return 'bg-[#FFCA58] text-[#181424]';
  }
}

export function previewCoinsFromXp(xp: number): number {
  if (xp <= 0) return 0;
  return Math.floor(xp / XP_PER_DUCK_COIN);
}
