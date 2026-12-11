import { OfficeTopicId, VisualIconKey } from '../../types/game';

export type OxfordLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/**
 * Compact tuple for Oxford 3000 & C1 Workplace vocabulary entries:
 * [0] word
 * [1] posTag (e.g. 'n.', 'v.', 'adj.', 'n., v.')
 * [2] level ('A1' | 'A2' | 'B1' | 'B2' | 'C1')
 * [3] category (OfficeTopicId)
 * [4] meaningVi
 * [5] exampleEn (office-context sentence)
 * [6] exampleVi (Vietnamese translation)
 */
export type OxfordTuple = readonly [
  word: string,
  posTag: string,
  level: OxfordLevel,
  category: OfficeTopicId,
  meaningVi: string,
  exampleEn: string,
  exampleVi: string,
];

export interface OfficeTopicMeta {
  id: OfficeTopicId;
  order: number;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  usageContextVi: string;
  visualKey: VisualIconKey;
  bandBg: string;
  iconBg: string;
  iconColor: string;
}

export const OFFICE_TOPICS_META: OfficeTopicMeta[] = [
  {
    id: 'office_communication',
    order: 1,
    titleVi: 'Giao tiếp, Email & Cuộc họp',
    titleEn: 'Meetings, Emails & Communication',
    subtitleVi: 'Trao đổi với đồng nghiệp, viết email, phát biểu, phản hồi và điều phối họp nhóm.',
    usageContextVi: 'Họp stand-up, viết mail xác nhận, gọi điện trao đổi & thuyết trình.',
    visualKey: 'mail',
    bandBg: 'bg-[#45D68E]',
    iconBg: 'bg-[#2E2A56]',
    iconColor: 'text-[#52E09A]',
  },
  {
    id: 'office_management',
    order: 2,
    titleVi: 'Quản lý Dự án, Kế hoạch & Quy trình',
    titleEn: 'Projects, Planning & Operations',
    subtitleVi: 'Lập kế hoạch, theo dõi tiến độ, phân bổ nhiệm vụ, xử lý sự cố và tối ưu quy trình.',
    usageContextVi: 'Quản trị công việc, kiểm soát chất lượng & hoàn thành KPI đúng hạn.',
    visualKey: 'target',
    bandBg: 'bg-[#CFC8F3]',
    iconBg: 'bg-[#3D376B]',
    iconColor: 'text-[#FFCA58]',
  },
  {
    id: 'office_hr',
    order: 3,
    titleVi: 'Nhân sự, Tuyển dụng & Văn hóa Công sở',
    titleEn: 'HR, Careers & Workplace Culture',
    subtitleVi: 'Chức danh, tuyển dụng, đào tạo, thái độ làm việc, phúc lợi và gắn kết đội ngũ.',
    usageContextVi: 'Phỏng vấn, đánh giá năng lực, onboarding & phối hợp phòng ban.',
    visualKey: 'handshake',
    bandBg: 'bg-[#FF9BB3]',
    iconBg: 'bg-[#6A233A]',
    iconColor: 'text-[#FFD1DC]',
  },
  {
    id: 'office_business',
    order: 4,
    titleVi: 'Kinh doanh, Tài chính & Khách hàng',
    titleEn: 'Business, Finance & Clients',
    subtitleVi: 'Ngân sách, doanh thu, báo giá, hợp đồng, bán hàng, marketing và chăm sóc khách hàng.',
    usageContextVi: 'Đàm phán hợp đồng, lập dự toán, chốt đơn & báo cáo tài chính.',
    visualKey: 'chart',
    bandBg: 'bg-[#FFCA58]',
    iconBg: 'bg-[#2E2A56]',
    iconColor: 'text-[#FFCA58]',
  },
  {
    id: 'office_tech',
    order: 5,
    titleVi: 'Công nghệ, Dữ liệu & Thiết bị Văn phòng',
    titleEn: 'Tech, Data & Office Equipment',
    subtitleVi: 'Máy tính, phần mềm, tệp tin, mạng nội bộ, số liệu, in ấn và công cụ số.',
    usageContextVi: 'Làm việc trên máy tính, phân tích số liệu & xử lý sự cố kỹ thuật.',
    visualKey: 'briefcase',
    bandBg: 'bg-[#85D7FF]',
    iconBg: 'bg-[#1D3E5E]',
    iconColor: 'text-[#85D7FF]',
  },
  {
    id: 'office_docs',
    order: 6,
    titleVi: 'Tài liệu, Báo cáo & Tư duy Phản biện',
    titleEn: 'Reports, Logic & Critical Thinking',
    subtitleVi: 'Phân tích lập luận, trình bày dẫn chứng, soạn báo cáo, tóm tắt và đánh giá đề xuất.',
    usageContextVi: 'Viết báo cáo chuyên môn, phản biện ý tưởng & đọc tài liệu dài.',
    visualKey: 'contract',
    bandBg: 'bg-[#CFC8F3]',
    iconBg: 'bg-[#2E2A56]',
    iconColor: 'text-[#CFC8F3]',
  },
  {
    id: 'office_time_travel',
    order: 7,
    titleVi: 'Thời gian, Lịch trình & Công tác',
    titleEn: 'Time, Scheduling & Business Travel',
    subtitleVi: 'Ngày tháng, deadline, lịch hẹn, phương tiện đi lại, khách sạn và chuyến công tác.',
    usageContextVi: 'Đặt lịch họp, quản lý thời hạn, di chuyển & công tác xa.',
    visualKey: 'calendar',
    bandBg: 'bg-[#52E09A]',
    iconBg: 'bg-[#175B3A]',
    iconColor: 'text-[#FFE380]',
  },
  {
    id: 'office_daily_life',
    order: 8,
    titleVi: 'Đời sống Công sở, Sức khỏe & Giao tiếp Thường nhật',
    titleEn: 'Workplace Wellness & Daily Life',
    subtitleVi: 'Bữa trưa, cà phê, trang phục đi làm, sức khỏe, tâm trạng và sự vật xung quanh.',
    usageContextVi: 'Small talk giờ nghỉ trưa, chăm sóc sức khỏe & đời sống hằng ngày.',
    visualKey: 'coffee',
    bandBg: 'bg-[#FFE380]',
    iconBg: 'bg-[#4A3219]',
    iconColor: 'text-[#FFCA58]',
  },
  {
    id: 'office_society_law',
    order: 9,
    titleVi: 'Pháp lý, Quy định, An toàn & Toàn cầu',
    titleEn: 'Compliance, Policy & Global Context',
    subtitleVi: 'Luật lao động, chính sách công ty, an toàn, bảo mật, cộng đồng và thị trường quốc tế.',
    usageContextVi: 'Tuân thủ quy chế, an toàn lao động, bảo mật & đối ngoại.',
    visualKey: 'shield',
    bandBg: 'bg-[#B3AEF0]',
    iconBg: 'bg-[#2E2A56]',
    iconColor: 'text-[#85D7FF]',
  },
  {
    id: 'office_grammar_core',
    order: 10,
    titleVi: 'Từ nối, Giới từ, Số đếm & Cấu trúc Cốt lõi',
    titleEn: 'Core Connectors, Numbers & Grammar',
    subtitleVi: 'Đại từ, liên từ, giới từ, trợ động từ và số đếm nền tảng cho mọi câu tiếng Anh.',
    usageContextVi: 'Ghép câu mạch lạc khi nói và viết email công sở mỗi ngày.',
    visualKey: 'globe',
    bandBg: 'bg-[#F6F1E5]',
    iconBg: 'bg-[#2E2A56]',
    iconColor: 'text-[#52E09A]',
  },
];

export const OFFICE_TOPIC_MAP: Record<OfficeTopicId, OfficeTopicMeta> = OFFICE_TOPICS_META.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<OfficeTopicId, OfficeTopicMeta>
);
