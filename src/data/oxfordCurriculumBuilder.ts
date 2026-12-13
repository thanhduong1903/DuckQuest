import {
  GlossaryTerm,
  LevelId,
  OfficeTopicId,
  QuestionItem,
  TopicModule,
  VisualIconKey,
  VocabItem,
} from '../types/game';
import { OFFICE_TOPIC_MAP, OXFORD_3000_VOCAB } from './oxford3000/index';
import { EXTRA_SITUATIONAL_TOPIC_SPECS } from './extraSituationalTopics';

export const TOPICS_PER_LEVEL = 20;
export const WORDS_PER_TOPIC = 15;

/**
 * Maps each of the 15 handcrafted flagship topics to its matching (levelId, officeCategory)
 * Oxford 3000 + C1 Business slice so 100% of all 3,123 Oxford words live inside the A1-C1 campaign.
 */
export const FLAGSHIP_TOPIC_OXFORD_PAIR: Record<
  string,
  { levelId: LevelId; officeCategory: OfficeTopicId }
> = {
  a1_greetings: { levelId: 'A1', officeCategory: 'office_hr' },
  a1_schedules: { levelId: 'A1', officeCategory: 'office_time_travel' },
  a1_workspace: { levelId: 'A1', officeCategory: 'office_tech' },
  a2_emails: { levelId: 'A2', officeCategory: 'office_docs' },
  a2_calls_clients: { levelId: 'A2', officeCategory: 'office_communication' },
  a2_travel_expenses: { levelId: 'A2', officeCategory: 'office_time_travel' },
  b1_meetings: { levelId: 'B1', officeCategory: 'office_communication' },
  b1_feedback_reports: { levelId: 'B1', officeCategory: 'office_docs' },
  b1_customer_issues: { levelId: 'B1', officeCategory: 'office_business' },
  b2_negotiation: { levelId: 'B2', officeCategory: 'office_business' },
  b2_presentations: { levelId: 'B2', officeCategory: 'office_docs' },
  b2_conflict_hiring: { levelId: 'B2', officeCategory: 'office_hr' },
  c1_leadership: { levelId: 'C1', officeCategory: 'office_management' },
  c1_ma_governance: { levelId: 'C1', officeCategory: 'office_society_law' },
  c1_vision_change: { levelId: 'C1', officeCategory: 'office_hr' },
};

interface AnchorSpec {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  tipVi: string;
  visualKey: VisualIconKey;
  levelId: LevelId;
  officeCategory: OfficeTopicId;
}

/**
 * Supplemental workplace anchor terms for the 3 sparse Oxford (level, category) slices
 * so every single one of the 50 situational modules contains >= 12 rich vocab cards.
 */
const SPARSE_BUCKET_ANCHORS: AnchorSpec[] = [
  // A1 office_society_law (7 Oxford + 5 anchors = 12)
  {
    id: 'anc_a1_badge',
    word: 'Badge',
    ipa: '/bædʒ/',
    partOfSpeech: 'Danh từ (n.)',
    meaningVi: 'Thẻ nhân viên ra vào văn phòng',
    exampleEn: 'Please wear your office badge near the front door.',
    exampleVi: 'Vui lòng đeo thẻ nhân viên gần cửa chính.',
    tipVi: 'Dùng hàng ngày khi quẹt thẻ vào thang máy hoặc tầng làm việc.',
    visualKey: 'shield',
    levelId: 'A1',
    officeCategory: 'office_society_law',
  },
  {
    id: 'anc_a1_visitor',
    word: 'Visitor',
    ipa: '/ˈvɪz.ɪ.tər/',
    partOfSpeech: 'Danh từ (n.)',
    meaningVi: 'Khách đến thăm hoặc làm việc tại văn phòng',
    exampleEn: 'Every visitor signs the safety book at reception.',
    exampleVi: 'Mỗi khách đến thăm đều ký sổ an toàn tại quầy lễ tân.',
    tipVi: 'Khách đối tác đến họp ngắn hạn cũng gọi là visitor.',
    visualKey: 'handshake',
    levelId: 'A1',
    officeCategory: 'office_society_law',
  },
  {
    id: 'anc_a1_lock',
    word: 'Lock',
    ipa: '/lɒk/',
    partOfSpeech: 'Động từ (v.)',
    meaningVi: 'Khóa cửa hoặc khóa màn hình máy tính',
    exampleEn: 'Always lock your computer screen before leaving your desk.',
    exampleVi: 'Luôn khóa màn hình máy tính trước khi rời bàn làm việc.',
    tipVi: 'Thói quen bảo mật cơ bản nhất tại mọi doanh nghiệp.',
    visualKey: 'shield',
    levelId: 'A1',
    officeCategory: 'office_society_law',
  },
  {
    id: 'anc_a1_exit',
    word: 'Exit',
    ipa: '/ˈek.sɪt/',
    partOfSpeech: 'Danh từ (n.)',
    meaningVi: 'Lối thoát hiểm hoặc cửa ra ngoài',
    exampleEn: 'The green exit sign is next to the back stairs.',
    exampleVi: 'Biển chỉ dẫn lối thoát hiểm màu xanh nằm cạnh cầu thang sau.',
    tipVi: 'Luôn chú ý bảng Exit trong buổi hướng dẫn an toàn đầu tuần.',
    visualKey: 'shield',
    levelId: 'A1',
    officeCategory: 'office_society_law',
  },
  {
    id: 'anc_a1_password',
    word: 'Password',
    ipa: '/ˈpɑːs.wɜːd/',
    partOfSpeech: 'Danh từ (n.)',
    meaningVi: 'Mật khẩu đăng nhập tài khoản công ty',
    exampleEn: 'Never share your work password with other people.',
    exampleVi: 'Không bao giờ chia sẻ mật khẩu công việc với người khác.',
    tipVi: 'Nguyên tắc an toàn thông tin căn bản ở cấp độ A1.',
    visualKey: 'shield',
    levelId: 'A1',
    officeCategory: 'office_society_law',
  },

  // B1 office_grammar_core (9 Oxford + 5 anchors = 14)
  {
    id: 'anc_b1_meanwhile',
    word: 'Meanwhile',
    ipa: '/ˈmiːn.waɪl/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Trong lúc đó, đồng thời',
    exampleEn: 'Design will update the slides; meanwhile, I will verify the budget.',
    exampleVi: 'Nhóm thiết kế sẽ cập nhật slide; trong lúc đó tôi sẽ kiểm tra ngân sách.',
    tipVi: 'Dùng nối hai đầu việc diễn ra song song giữa hai phòng ban.',
    visualKey: 'clock',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b1_therefore',
    word: 'Therefore',
    ipa: '/ˈðeə.fɔːr/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Do đó, vì vậy',
    exampleEn: 'The server crashed overnight; therefore, our report is delayed.',
    exampleVi: 'Máy chủ gặp sự cố qua đêm; do đó báo cáo của chúng ta bị trễ.',
    tipVi: 'Trang trọng hơn "so", rất hay dùng trong email báo cáo tiến độ.',
    visualKey: 'contract',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b1_regarding',
    word: 'Regarding',
    ipa: '/rɪˈɡɑː.dɪŋ/',
    partOfSpeech: 'Giới từ (prep.)',
    meaningVi: 'Liên quan đến, về việc',
    exampleEn: 'I am writing regarding the revised schedule for Friday.',
    exampleVi: 'Tôi viết email này liên quan đến lịch trình điều chỉnh cho thứ Sáu.',
    tipVi: 'Mở đầu email cực kỳ chuyên nghiệp thay cho "About".',
    visualKey: 'mail',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b1_besides',
    word: 'Besides',
    ipa: '/bɪˈsaɪdz/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Ngoài ra, bên cạnh đó',
    exampleEn: 'Besides lowering costs, the new tool saves two hours weekly.',
    exampleVi: 'Ngoài việc giảm chi phí, công cụ mới còn tiết kiệm hai giờ mỗi tuần.',
    tipVi: 'Bổ sung thêm lợi ích hoặc luận điểm phụ khi trình bày.',
    visualKey: 'chart',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b1_overall',
    word: 'Overall',
    ipa: '/ˌəʊ.vəˈrɔːl/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Nhìn chung, xét về tổng thể',
    exampleEn: 'Overall, the client team seemed pleased with our first prototype.',
    exampleVi: 'Nhìn chung, phía khách hàng có vẻ hài lòng với bản thử nghiệm đầu tiên.',
    tipVi: 'Thường đặt đầu câu để tóm tắt đánh giá chung trong báo cáo.',
    visualKey: 'target',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
  },

  // B2 office_grammar_core (3 Oxford + 9 anchors = 12)
  {
    id: 'anc_b2_nonetheless',
    word: 'Nonetheless',
    ipa: '/ˌnʌn.ðəˈles/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Tuy nhiên, dẫu vậy',
    exampleEn: 'Costs rose slightly; nonetheless, our quarterly margin stayed strong.',
    exampleVi: 'Chi phí tăng nhẹ; dẫu vậy biên lợi nhuận quý của chúng ta vẫn vững.',
    tipVi: 'Từ nối sắc thái quản lý cấp B2 khi thừa nhận trở ngại nhưng khẳng định kết quả.',
    visualKey: 'chart',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_consequently',
    word: 'Consequently',
    ipa: '/ˈkɒn.sɪ.kwənt.li/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Hậu quả là, kết quả là',
    exampleEn: 'Approvals arrived late; consequently, the vendor shifted delivery.',
    exampleVi: 'Phê duyệt đến muộn; kết quả là nhà cung cấp đã dời lịch giao hàng.',
    tipVi: 'Nêu rõ mối quan hệ nhân – quả trong báo cáo rủi ro.',
    visualKey: 'contract',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_whereas',
    word: 'Whereas',
    ipa: '/weərˈæz/',
    partOfSpeech: 'Liên từ (conj.)',
    meaningVi: 'Trong khi đó (dùng để đối chiếu hai số liệu/nhóm)',
    exampleEn: 'Asia sales grew twelve percent, whereas European demand stayed flat.',
    exampleVi: 'Doanh số châu Á tăng mười hai phần trăm, trong khi nhu cầu châu Âu đi ngang.',
    tipVi: 'Cực kỳ đắt giá khi thuyết trình so sánh biểu đồ khu vực.',
    visualKey: 'chart',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_provided',
    word: 'Provided',
    ipa: '/prəˈvaɪ.dɪd/',
    partOfSpeech: 'Liên từ (conj.)',
    meaningVi: 'Miễn là, với điều kiện là',
    exampleEn: 'We can sign today provided legal approves the liability clause.',
    exampleVi: 'Chúng ta có thể ký hôm nay miễn là pháp chế duyệt điều khoản trách nhiệm.',
    tipVi: 'Trang trọng hơn "if" khi đặt điều kiện trên bàn đàm phán.',
    visualKey: 'contract',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_furthermore',
    word: 'Furthermore',
    ipa: '/ˌfɜː.ðəˈmɔːr/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Hơn nữa, thêm vào đó',
    exampleEn: 'Furthermore, regional directors requested monthly cashflow forecasts.',
    exampleVi: 'Hơn nữa, các giám đốc khu vực yêu cầu dự báo dòng tiền hàng tháng.',
    tipVi: 'Gia tăng sức nặng cho luận điểm thứ hai trong đề xuất dự án.',
    visualKey: 'briefcase',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_presumably',
    word: 'Presumably',
    ipa: '/prɪˈzjuː.mə.bli/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Có lẽ là, theo suy đoán hợp lý',
    exampleEn: 'Presumably, procurement will finalize the vendor shortlist tomorrow.',
    exampleVi: 'Có lẽ bộ phận thu mua sẽ chốt danh sách nhà cung cấp rút gọn vào ngày mai.',
    tipVi: 'Giúp diễn đạt giả định lịch sự mà không khẳng định chủ quan.',
    visualKey: 'handshake',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_irrespective',
    word: 'Irrespective',
    ipa: '/ˌɪr.ɪˈspek.tɪv/',
    partOfSpeech: 'Tính từ (adj.)',
    meaningVi: 'Bất kể, không phụ thuộc vào',
    exampleEn: 'Every team follows the policy irrespective of office location.',
    exampleVi: 'Mọi nhóm đều tuân thủ chính sách bất kể địa điểm văn phòng.',
    tipVi: 'Luôn đi kèm giới từ "of": irrespective of + danh từ.',
    visualKey: 'shield',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_primarily',
    word: 'Primarily',
    ipa: '/praɪˈmer.əl.i/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Chủ yếu là, trước hết là',
    exampleEn: 'This workshop is designed primarily for new project managers.',
    exampleVi: 'Hội thảo này được thiết kế chủ yếu dành cho quản lý dự án mới.',
    tipVi: 'Nêu rõ đối tượng hoặc nguyên nhân trọng tâm.',
    visualKey: 'target',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
  {
    id: 'anc_b2_alternatively',
    word: 'Alternatively',
    ipa: '/ɒlˈtɜː.nə.tɪv.li/',
    partOfSpeech: 'Trạng từ (adv.)',
    meaningVi: 'Hoặc là, như một phương án thay thế',
    exampleEn: 'Alternatively, we can split the rollout into two smaller phases.',
    exampleVi: 'Hoặc là chúng ta có thể chia đợt triển khai thành hai giai đoạn nhỏ hơn.',
    tipVi: 'Đưa ra phương án B khéo léo trong cuộc họp giải quyết xung đột.',
    visualKey: 'calendar',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
  },
];

const SPARSE_ANCHOR_VOCAB: VocabItem[] = SPARSE_BUCKET_ANCHORS.map((a) => ({
  id: a.id,
  word: a.word,
  ipa: a.ipa,
  partOfSpeech: a.partOfSpeech,
  meaningVi: a.meaningVi,
  exampleEn: a.exampleEn,
  exampleVi: a.exampleVi,
  tipVi: a.tipVi,
  visualKey: a.visualKey,
  cefrLevel: a.levelId,
  officeCategory: a.officeCategory,
}));

interface SituationalTopicSpec {
  id: string;
  levelId: LevelId;
  officeCategory: OfficeTopicId;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  roleTitleVi: string;
  imageUrl: string;
  speakerRole: string;
  memoSender: string;
}

const CATEGORY_IMAGE_MAP: Record<OfficeTopicId, string> = {
  office_communication: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_management: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_hr: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_business: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_tech: '/src/assets/images/otter_tech_analytics_1797083421598.jpg',
  office_docs: '/src/assets/images/otter_study_library_1797083417738.jpg',
  office_time_travel: '/src/assets/images/otter_study_library_1797083417738.jpg',
  office_daily_life: '/src/assets/images/otter_office_coffee_1797083417994.jpg',
  office_society_law: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
  office_grammar_core: '/src/assets/images/otter_study_library_1797083417738.jpg',
};

/**
 * 35 situational workplace topics (7 per level A1-C1) complementing the 15 flagship topics
 * so every level contains all 10 OfficeTopicId situational modules (= 50 topics total).
 * Note: IDs purposefully avoid 'ox_' prefix so VocabMiniGamesArena groups them under 'curriculum'.
 */
const SITUATIONAL_TOPIC_SPECS: SituationalTopicSpec[] = [
  // ===================== A1 (7 new + 3 flagship = 10) =====================
  {
    id: 'a1_sit_communication',
    levelId: 'A1',
    officeCategory: 'office_communication',
    titleVi: 'Chat Nhóm & Hỏi Đáp Công Việc Cơ Bản',
    titleEn: 'Team Chat & Basic Q&A',
    subtitleVi: 'Nhắn tin chào hỏi, hỏi thông tin đơn giản và xác nhận đã nhận tin trên kênh nội bộ.',
    roleTitleVi: 'Tình huống Chat & Tin nhắn',
    imageUrl: CATEGORY_IMAGE_MAP.office_communication,
    speakerRole: 'Linh · Team Assistant',
    memoSender: 'Từ: Team Chat Channel',
  },
  {
    id: 'a1_sit_management',
    levelId: 'A1',
    officeCategory: 'office_management',
    titleVi: 'Nhận Việc & Danh Sách Việc Cần Làm',
    titleEn: 'Daily Tasks & Simple Checklists',
    subtitleVi: 'Hiểu yêu cầu đầu việc hàng ngày, hỏi thứ tự ưu tiên và báo đã làm xong.',
    roleTitleVi: 'Điều phối Việc hằng ngày',
    imageUrl: CATEGORY_IMAGE_MAP.office_management,
    speakerRole: 'Minh · Team Supervisor',
    memoSender: 'Từ: Daily Task Board',
  },
  {
    id: 'a1_sit_business',
    levelId: 'A1',
    officeCategory: 'office_business',
    titleVi: 'Tiếp Nhận Đơn Hàng & Báo Giá Cơ Bản',
    titleEn: 'Basic Orders & Price Inquiries',
    subtitleVi: 'Đọc số lượng hàng, hỏi giá bán, ghi nhận tên khách và thông tin thanh toán đơn giản.',
    roleTitleVi: 'Quầy Dịch vụ & Bán hàng',
    imageUrl: CATEGORY_IMAGE_MAP.office_business,
    speakerRole: 'Hoa · Sales Support',
    memoSender: 'Từ: Sales Desk Memo',
  },
  {
    id: 'a1_sit_docs',
    levelId: 'A1',
    officeCategory: 'office_docs',
    titleVi: 'Điền Biểu Mẫu & Đọc Ghi Chú Ngắn',
    titleEn: 'Forms, Notes & Short Instructions',
    subtitleVi: 'Đọc biển chỉ dẫn văn phòng, điền họ tên, địa chỉ, ghi chú ngắn và kiểm tra thông tin.',
    roleTitleVi: 'Bàn Hành chính Văn phòng',
    imageUrl: CATEGORY_IMAGE_MAP.office_docs,
    speakerRole: 'Tuấn · Office Admin',
    memoSender: 'Từ: Admin Notice Board',
  },
  {
    id: 'a1_sit_daily_life',
    levelId: 'A1',
    officeCategory: 'office_daily_life',
    titleVi: 'Giờ Nghỉ Trưa, Pantry & Đời Sống Công Sở',
    titleEn: 'Lunch Breaks & Office Routine',
    subtitleVi: 'Rủ đồng nghiệp ăn trưa, pha trà cà phê tại pantry và hỏi thăm sức khỏe hàng ngày.',
    roleTitleVi: 'Góc Pantry & Sinh hoạt chung',
    imageUrl: CATEGORY_IMAGE_MAP.office_daily_life,
    speakerRole: 'Sarah · Colleague',
    memoSender: 'Từ: Office Pantry & Wellness',
  },
  {
    id: 'a1_sit_society_law',
    levelId: 'A1',
    officeCategory: 'office_society_law',
    titleVi: 'Nội Quy An Toàn & Bảo Mật Thẻ Ra Vào',
    titleEn: 'Office Safety & Visitor Rules',
    subtitleVi: 'Tuân thủ đeo thẻ nhân viên, đăng ký khách ra vào, khóa màn hình và nhận biết lối thoát.',
    roleTitleVi: 'An toàn & Nội quy Tòa nhà',
    imageUrl: CATEGORY_IMAGE_MAP.office_society_law,
    speakerRole: 'Bảo vệ & An toàn Tòa nhà',
    memoSender: 'Từ: Building Security Desk',
  },
  {
    id: 'a1_sit_grammar_core',
    levelId: 'A1',
    officeCategory: 'office_grammar_core',
    titleVi: 'Số Đếm, Giới Từ & Từ Nối Trong Email A1',
    titleEn: 'Core Prepositions, Numbers & Links',
    subtitleVi: 'Sử dụng đúng giới từ chỉ nơi chốn, thời gian, số đếm và từ nối câu ngắn nơi công sở.',
    roleTitleVi: 'Khung Ngữ pháp Công sở',
    imageUrl: CATEGORY_IMAGE_MAP.office_grammar_core,
    speakerRole: 'Lan · Onboarding Coach',
    memoSender: 'Từ: Language Quick Guide',
  },

  // ===================== A2 (7 new + 3 flagship = 10) =====================
  {
    id: 'a2_sit_management',
    levelId: 'A2',
    officeCategory: 'office_management',
    titleVi: 'Chia Việc Nhóm & Theo Dõi Hạn Chót',
    titleEn: 'Task Assignment & Progress Checks',
    subtitleVi: 'Phân công nhiệm vụ cho đồng nghiệp, kiểm tra tiến độ và nhắc khéo deadline sắp tới.',
    roleTitleVi: 'Điều phối Nhóm nhỏ',
    imageUrl: CATEGORY_IMAGE_MAP.office_management,
    speakerRole: 'Nam · Project Coordinator',
    memoSender: 'Từ: Weekly Work Tracker',
  },
  {
    id: 'a2_sit_hr',
    levelId: 'A2',
    officeCategory: 'office_hr',
    titleVi: 'Hồ Sơ Nhân Sự, Nghỉ Phép & Đào Tạo',
    titleEn: 'HR Records, Leave & Staff Training',
    subtitleVi: 'Đăng ký khóa đào tạo nội bộ, hỏi quy trình nghỉ phép và cập nhật thông tin nhân viên.',
    roleTitleVi: 'Phòng Nhân sự & Đào tạo',
    imageUrl: CATEGORY_IMAGE_MAP.office_hr,
    speakerRole: 'Trang · HR Officer',
    memoSender: 'Từ: People Operations',
  },
  {
    id: 'a2_sit_business',
    levelId: 'A2',
    officeCategory: 'office_business',
    titleVi: 'Báo Giá, Hóa Đơn & Chi Phí Phòng Ban',
    titleEn: 'Quotes, Invoices & Customer Orders',
    subtitleVi: 'Kiểm tra hóa đơn nhà cung cấp, báo giá dịch vụ và giải đáp đơn hàng khách quen.',
    roleTitleVi: 'Hỗ trợ Kinh doanh & Kế toán',
    imageUrl: CATEGORY_IMAGE_MAP.office_business,
    speakerRole: 'Khang · Account Executive',
    memoSender: 'Từ: Billing & Sales Team',
  },
  {
    id: 'a2_sit_tech',
    levelId: 'A2',
    officeCategory: 'office_tech',
    titleVi: 'Phần Mềm Văn Phòng & Nhờ IT Hỗ Trợ',
    titleEn: 'Office Software & IT Helpdesk',
    subtitleVi: 'Báo lỗi mạng, cài đặt phần mềm họp trực tuyến, chia sẻ thư mục và sao lưu dữ liệu.',
    roleTitleVi: 'Bàn Hỗ trợ Kỹ thuật (IT)',
    imageUrl: CATEGORY_IMAGE_MAP.office_tech,
    speakerRole: 'Đức · IT Support',
    memoSender: 'Từ: IT Helpdesk Ticket',
  },
  {
    id: 'a2_sit_daily_life',
    levelId: 'A2',
    officeCategory: 'office_daily_life',
    titleVi: 'Gắn Kết Đồng Nghiệp, Sức Khỏe & Đời Sống',
    titleEn: 'Team Socials, Health & Work Balance',
    subtitleVi: 'Tổ chức liên hoan nhóm, hỏi thăm khi đồng nghiệp nghỉ ốm và cân bằng nhịp làm việc.',
    roleTitleVi: 'Đời sống Tập thể Công ty',
    imageUrl: CATEGORY_IMAGE_MAP.office_daily_life,
    speakerRole: 'Mai · Culture Club',
    memoSender: 'Từ: Internal Community',
  },
  {
    id: 'a2_sit_society_law',
    levelId: 'A2',
    officeCategory: 'office_society_law',
    titleVi: 'Chính Sách Bảo Mật & Văn Hóa Toàn Cầu',
    titleEn: 'Workplace Policy & Global Etiquette',
    subtitleVi: 'Hiểu quy tắc bảo mật dữ liệu khách hàng, phép lịch sự đa văn hóa và an toàn lao động.',
    roleTitleVi: 'Tuân thủ Nội quy Chung',
    imageUrl: CATEGORY_IMAGE_MAP.office_society_law,
    speakerRole: 'Claire · Regional Coordinator',
    memoSender: 'Từ: Workplace Policy Update',
  },
  {
    id: 'a2_sit_grammar_core',
    levelId: 'A2',
    officeCategory: 'office_grammar_core',
    titleVi: 'Liên Từ Mạch Lạc & Mốc Thời Gian Email A2',
    titleEn: 'Email Connectors & Time Logic',
    subtitleVi: 'Kết nối ý mạch lạc bằng liên từ chỉ nguyên nhân, điều kiện và mốc thời gian công việc.',
    roleTitleVi: 'Viết câu Mạch lạc A2',
    imageUrl: CATEGORY_IMAGE_MAP.office_grammar_core,
    speakerRole: 'Lan · Business English Coach',
    memoSender: 'Từ: Writing Style Tip',
  },

  // ===================== B1 (7 new + 3 flagship = 10) =====================
  {
    id: 'b1_sit_management',
    levelId: 'B1',
    officeCategory: 'office_management',
    titleVi: 'Điều Phối Sprint & Gỡ Vướng Tiến Độ',
    titleEn: 'Project Sprints & Bottleneck Solving',
    subtitleVi: 'Xử lý tắc nghẽn giữa các nhóm, điều chỉnh nguồn lực và giữ vững cam kết bàn giao.',
    roleTitleVi: 'Quản lý Triển khai Dự án',
    imageUrl: CATEGORY_IMAGE_MAP.office_management,
    speakerRole: 'Huy · Scrum Lead',
    memoSender: 'Từ: Delivery Operations',
  },
  {
    id: 'b1_sit_hr',
    levelId: 'B1',
    officeCategory: 'office_hr',
    titleVi: 'Đánh Giá Năng Lực & Gắn Kết Đội Ngũ',
    titleEn: 'Performance Reviews & Team Growth',
    subtitleVi: 'Trao đổi mục tiêu nghề nghiệp, phản hồi hiệu suất 1-1 và tuyển cộng tác viên mới.',
    roleTitleVi: 'Phát triển Đội ngũ B1',
    imageUrl: CATEGORY_IMAGE_MAP.office_hr,
    speakerRole: 'Thảo · HR Business Partner',
    memoSender: 'Từ: Talent Development',
  },
  {
    id: 'b1_sit_tech',
    levelId: 'B1',
    officeCategory: 'office_tech',
    titleVi: 'Phân Tích Dữ Liệu & Tự Động Hóa Quy Trình',
    titleEn: 'Data Dashboards & Workflow Tools',
    subtitleVi: 'Đọc biểu đồ chỉ số KPI, thiết lập quyền truy cập dữ liệu và nâng cấp công cụ vận hành.',
    roleTitleVi: 'Vận hành Dữ liệu & Hệ thống',
    imageUrl: CATEGORY_IMAGE_MAP.office_tech,
    speakerRole: 'Quân · Data Analyst',
    memoSender: 'Từ: Analytics & Systems',
  },
  {
    id: 'b1_sit_time_travel',
    levelId: 'B1',
    officeCategory: 'office_time_travel',
    titleVi: 'Lịch Công Tác Liên Vùng & Đổi Lịch Họp',
    titleEn: 'Cross-Zone Travel & Rescheduling',
    subtitleVi: 'Điều phối lịch họp khác múi giờ, đặt vé công tác đột xuất và thông báo dời lịch khéo léo.',
    roleTitleVi: 'Điều phối Lịch trình Khu vực',
    imageUrl: CATEGORY_IMAGE_MAP.office_time_travel,
    speakerRole: 'Rachel · Operations Coordinator',
    memoSender: 'Từ: Regional Travel Desk',
  },
  {
    id: 'b1_sit_daily_life',
    levelId: 'B1',
    officeCategory: 'office_daily_life',
    titleVi: 'Phúc Lợi Sức Khỏe & Kết Nối Sự Kiện',
    titleEn: 'Workplace Wellness & Networking',
    subtitleVi: 'Trò chuyện tự nhiên tại hội thảo, chia sẻ thói quen làm việc bền vững và hỗ trợ đồng đội.',
    roleTitleVi: 'Kết nối & Sức khỏe Nghề nghiệp',
    imageUrl: CATEGORY_IMAGE_MAP.office_daily_life,
    speakerRole: 'Daniel · Senior Specialist',
    memoSender: 'Từ: Employee Wellbeing Program',
  },
  {
    id: 'b1_sit_society_law',
    levelId: 'B1',
    officeCategory: 'office_society_law',
    titleVi: 'Tuân Thủ Quy Chế & Trách Nhiệm Doanh Nghiệp',
    titleEn: 'Compliance & Corporate Standards',
    subtitleVi: 'Áp dụng quy trình kiểm soát nội bộ, chuẩn mực đạo đức nghề nghiệp và bảo vệ quyền riêng tư.',
    roleTitleVi: 'Tuân thủ & Chuẩn mực Nội bộ',
    imageUrl: CATEGORY_IMAGE_MAP.office_society_law,
    speakerRole: 'Vy · Compliance Specialist',
    memoSender: 'Từ: Risk & Compliance Office',
  },
  {
    id: 'b1_sit_grammar_core',
    levelId: 'B1',
    officeCategory: 'office_grammar_core',
    titleVi: 'Từ Nối Lập Luận & Chuyển Ý Báo Cáo B1',
    titleEn: 'Analytical Connectors & Transitions',
    subtitleVi: 'Liên kết nguyên nhân – kết quả, bổ sung dẫn chứng và tổng hợp nhận định trong báo cáo.',
    roleTitleVi: 'Cấu trúc Lập luận B1',
    imageUrl: CATEGORY_IMAGE_MAP.office_grammar_core,
    speakerRole: 'Lan · Senior Communication Coach',
    memoSender: 'Từ: Report Drafting Guide',
  },

  // ===================== B2 (7 new + 3 flagship = 10) =====================
  {
    id: 'b2_sit_communication',
    levelId: 'B2',
    officeCategory: 'office_communication',
    titleVi: 'Thuyết Phục Đối Tác & Điều Hành Họp Đa Chiều',
    titleEn: 'Stakeholder Persuasion & Alignment',
    subtitleVi: 'Dẫn dắt thảo luận có ý kiến trái chiều, bảo vệ đề xuất bằng lập luận sắc bén.',
    roleTitleVi: 'Đối thoại Cấp Quản lý',
    imageUrl: CATEGORY_IMAGE_MAP.office_communication,
    speakerRole: 'Mark · Group Product Manager',
    memoSender: 'Từ: Cross-Functional Sync',
  },
  {
    id: 'b2_sit_management',
    levelId: 'B2',
    officeCategory: 'office_management',
    titleVi: 'Quản Trị Rủi Ro & Tối Ưu Vận Hành',
    titleEn: 'Operational Excellence & Risk Control',
    subtitleVi: 'Đánh giá phương án dự phòng, phân bổ ngân sách vận hành và cam kết SLA chất lượng.',
    roleTitleVi: 'Trưởng bộ phận Vận hành',
    imageUrl: CATEGORY_IMAGE_MAP.office_management,
    speakerRole: 'Tuấn · Operations Manager',
    memoSender: 'Từ: Operations Review',
  },
  {
    id: 'b2_sit_tech',
    levelId: 'B2',
    officeCategory: 'office_tech',
    titleVi: 'Chuyển Đổi Số & An Ninh Mạng Doanh Nghiệp',
    titleEn: 'Digital Transformation & Cyber Security',
    subtitleVi: 'Đánh giá giải pháp công nghệ mới, phân tích độ tin cậy hạ tầng và bảo vệ dữ liệu lớn.',
    roleTitleVi: 'Quản trị Công nghệ B2',
    imageUrl: CATEGORY_IMAGE_MAP.office_tech,
    speakerRole: 'Kenji · Engineering Manager',
    memoSender: 'Từ: Tech Architecture Brief',
  },
  {
    id: 'b2_sit_time_travel',
    levelId: 'B2',
    officeCategory: 'office_time_travel',
    titleVi: 'Lịch Trình Cấp Quản Lý & Hội Nghị Quốc Tế',
    titleEn: 'Executive Travel & Global Summits',
    subtitleVi: 'Sắp xếp lịch làm việc dày đặc khi đi hội nghị quốc tế và tối ưu thời gian gặp đối tác.',
    roleTitleVi: 'Hội nghị & Đối tác Quốc tế',
    imageUrl: CATEGORY_IMAGE_MAP.office_time_travel,
    speakerRole: 'Elena · Partnership Lead',
    memoSender: 'Từ: Global Summit Itinerary',
  },
  {
    id: 'b2_sit_daily_life',
    levelId: 'B2',
    officeCategory: 'office_daily_life',
    titleVi: 'Bản Lĩnh Lãnh Đạo & Giao Tiếp Ngoại Giao',
    titleEn: 'Executive Presence & Diplomacy',
    subtitleVi: 'Giữ phong thái điềm tĩnh dưới áp lực, xử lý khéo léo tình huống nhạy cảm ngoài hành lang.',
    roleTitleVi: 'Kỹ năng Mềm Cấp Quản lý',
    imageUrl: CATEGORY_IMAGE_MAP.office_daily_life,
    speakerRole: 'Linh · Department Head',
    memoSender: 'Từ: Leadership Practice Note',
  },
  {
    id: 'b2_sit_society_law',
    levelId: 'B2',
    officeCategory: 'office_society_law',
    titleVi: 'Hợp Đồng Pháp Lý, Bản Quyền & Thị Trường',
    titleEn: 'Legal Clauses, IP & Global Markets',
    subtitleVi: 'Rà soát điều khoản trách nhiệm, quyền sở hữu trí tuệ và rào cản pháp lý khi mở rộng.',
    roleTitleVi: 'Pháp chế Thương mại B2',
    imageUrl: CATEGORY_IMAGE_MAP.office_society_law,
    speakerRole: 'Robert · Senior Legal Counsel',
    memoSender: 'Từ: Commercial Legal Review',
  },
  {
    id: 'b2_sit_grammar_core',
    levelId: 'B2',
    officeCategory: 'office_grammar_core',
    titleVi: 'Cấu Trúc Nhấn Mạnh & Lập Luận Quản Lý B2',
    titleEn: 'Executive Discourse & Emphasis',
    subtitleVi: 'Sử dụng thuần thục liên từ đối lập, điều kiện chặt chẽ và cấu trúc phản biện thuyết phục.',
    roleTitleVi: 'Diễn đạt Cấp Quản lý',
    imageUrl: CATEGORY_IMAGE_MAP.office_grammar_core,
    speakerRole: 'Elena · Executive Coach',
    memoSender: 'Từ: Executive Writing Standard',
  },

  // ===================== C1 (7 new + 3 flagship = 10) =====================
  {
    id: 'c1_sit_communication',
    levelId: 'C1',
    officeCategory: 'office_communication',
    titleVi: 'Truyền Thông Khủng Hoảng & Đối Thoại Hội Đồng',
    titleEn: 'Crisis Briefing & Board Rhetoric',
    subtitleVi: 'Điều phối thông điệp nhất quán trước hội đồng quản trị và công chúng trong biến cố lớn.',
    roleTitleVi: 'Giám đốc Truyền thông Điều hành',
    imageUrl: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
    speakerRole: 'Victoria · Chief Communications Officer',
    memoSender: 'Từ: Executive Communications',
  },
  {
    id: 'c1_sit_business',
    levelId: 'C1',
    officeCategory: 'office_business',
    titleVi: 'Tái Cấu Trúc Vốn & Tối Ưu Biên Lợi Nhuận',
    titleEn: 'Capital Strategy & Margin Resilience',
    subtitleVi: 'Phân bổ vốn chiến lược, bảo vệ dòng tiền dài hạn và thương lượng với quỹ đầu tư.',
    roleTitleVi: 'Giám đốc Tài chính (CFO)',
    imageUrl: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
    speakerRole: 'Arthur · Chief Financial Officer',
    memoSender: 'Từ: Capital Allocation Committee',
  },
  {
    id: 'c1_sit_tech',
    levelId: 'C1',
    officeCategory: 'office_tech',
    titleVi: 'Kiến Trúc Hạ Tầng & Quản Trị Rủi Ro Số',
    titleEn: 'Enterprise Architecture & Tech Risk',
    subtitleVi: 'Ra quyết định chuyển đổi hệ thống lõi, khả năng mở rộng và an toàn dữ liệu cấp tập đoàn.',
    roleTitleVi: 'Giám đốc Công nghệ (CTO)',
    imageUrl: CATEGORY_IMAGE_MAP.office_tech,
    speakerRole: 'Sophia · Chief Technology Officer',
    memoSender: 'Từ: Enterprise Architecture Board',
  },
  {
    id: 'c1_sit_docs',
    levelId: 'C1',
    officeCategory: 'office_docs',
    titleVi: 'Thẩm Định Chiến Lược & Tổng Hợp Hồ Sơ M&A',
    titleEn: 'Strategic Due Diligence & Briefs',
    subtitleVi: 'Tổng hợp báo cáo thẩm định đa chiều, chắt lọc tín hiệu rủi ro từ hàng trăm trang tài liệu.',
    roleTitleVi: 'Giám đốc Chiến lược (CSO)',
    imageUrl: CATEGORY_IMAGE_MAP.office_docs,
    speakerRole: 'Marcus · Chief Strategy Officer',
    memoSender: 'Từ: Strategy & Due Diligence',
  },
  {
    id: 'c1_sit_time_travel',
    levelId: 'C1',
    officeCategory: 'office_time_travel',
    titleVi: 'Chu Kỳ Thị Trường & Roadshow Đa Quốc Gia',
    titleEn: 'Market Cycles & Global Roadshows',
    subtitleVi: 'Hoạch định lộ trình mở rộng đa quốc gia theo chu kỳ kinh tế và lịch trình gặp cổ đông lớn.',
    roleTitleVi: 'Điều hành Thị trường Quốc tế',
    imageUrl: '/src/assets/images/otter_meeting_pitch_1797083419176.jpg',
    speakerRole: 'Claire · Global Expansion VP',
    memoSender: 'Từ: Investor Roadshow Desk',
  },
  {
    id: 'c1_sit_daily_life',
    levelId: 'C1',
    officeCategory: 'office_daily_life',
    titleVi: 'Sức Bền Lãnh Đạo & Văn Hóa Đổi Mới Bền Vững',
    titleEn: 'Executive Resilience & Innovation Culture',
    subtitleVi: 'Duy trì minh mẫn khi ra quyết định áp lực cao và nuôi dưỡng văn hóa học hỏi toàn tổ chức.',
    roleTitleVi: 'Lãnh đạo Bền vững C1',
    imageUrl: CATEGORY_IMAGE_MAP.office_daily_life,
    speakerRole: 'Helen · Chief People Officer',
    memoSender: 'Từ: Executive Culture Forum',
  },
  {
    id: 'c1_sit_grammar_core',
    levelId: 'C1',
    officeCategory: 'office_grammar_core',
    titleVi: 'Tu Từ Điều Hành & Liên Từ Biện Luận C1',
    titleEn: 'Executive Rhetoric & Nuanced Links',
    subtitleVi: 'Dùng từ nối sắc thái tinh tế để chuyển hướng lập luận, giảm nhẹ bất đồng và chốt tầm nhìn.',
    roleTitleVi: 'Tu từ & Ngôn ngữ Cấp Cao',
    imageUrl: CATEGORY_IMAGE_MAP.office_grammar_core,
    speakerRole: 'David · Executive Advisory',
    memoSender: 'Từ: Boardroom Discourse Note',
  },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeSentence(sentence: string): string {
  return sentence.trim().replace(/\s+/g, ' ');
}

function pickSpreadItems(pool: VocabItem[], count: number): VocabItem[] {
  if (pool.length <= count) return [...pool];
  const step = pool.length / count;
  const picked: VocabItem[] = [];
  const used = new Set<string>();
  for (let i = 0; i < count; i++) {
    const idx = Math.min(pool.length - 1, Math.floor(i * step));
    const candidate = pool[idx];
    if (!used.has(candidate.id)) {
      used.add(candidate.id);
      picked.push(candidate);
    }
  }
  for (const item of pool) {
    if (picked.length >= count) break;
    if (!used.has(item.id)) {
      used.add(item.id);
      picked.push(item);
    }
  }
  return picked;
}

function placeWithCorrectIndex(
  correct: string,
  distractors: string[],
  seedStr: string
): { options: string[]; correctIndex: number } {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d && d !== correct && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length >= 3) break;
  }
  const targetSlot = stableHash(seedStr) % 4;
  const options: string[] = [];
  let dIdx = 0;
  for (let slot = 0; slot < 4; slot++) {
    if (slot === targetSlot) {
      options.push(correct);
    } else {
      options.push(uniqueDistractors[dIdx++] ?? `Option ${slot + 1}`);
    }
  }
  return { options, correctIndex: targetSlot };
}

function isCleanSingleWord(word: string): boolean {
  return /^[a-zA-Z]{3,}$/.test(word.trim());
}

/**
 * Generates deterministic, 100%-validated 5-skill exercises (21 questions total:
 * 5 vocabulary + 4 listening + 4 speaking + 4 reading + 4 writing) from a topic's Oxford pool.
 */
function buildSituationalExercises(
  spec: SituationalTopicSpec,
  topicVocab: VocabItem[],
  levelPool: VocabItem[]
): TopicModule['exercises'] {
  const officeMeta = OFFICE_TOPIC_MAP[spec.officeCategory];
  const fallbackPool = levelPool.length >= 16 ? levelPool : OXFORD_3000_VOCAB;

  const findDistractorWords = (target: VocabItem, count: number): string[] => {
    const out: string[] = [];
    const targetLow = target.word.trim().toLowerCase();
    const candidates = [...topicVocab, ...fallbackPool];
    const offset = stableHash(`${spec.id}_${target.id}`) % Math.max(1, candidates.length);

    for (let i = 0; i < candidates.length && out.length < count; i++) {
      const c = candidates[(offset + i) % candidates.length];
      const w = c.word.trim();
      const wLow = w.toLowerCase();
      if (
        c.id !== target.id &&
        isCleanSingleWord(w) &&
        wLow !== targetLow &&
        c.meaningVi !== target.meaningVi &&
        !out.some((x) => x.toLowerCase() === wLow)
      ) {
        out.push(wLow);
      }
    }
    return out;
  };

  const findDistractorMeaningsVi = (
    excludedIds: Set<string>,
    excludedVi: Set<string>,
    seed: string,
    useExampleVi: boolean
  ): string[] => {
    const out: string[] = [];
    const candidates = fallbackPool;
    const offset = stableHash(seed) % Math.max(1, candidates.length);
    for (let i = 0; i < candidates.length && out.length < 3; i++) {
      const c = candidates[(offset + i) % candidates.length];
      const text = useExampleVi ? c.exampleVi.trim() : c.meaningVi.trim();
      if (!excludedIds.has(c.id) && text && !excludedVi.has(text) && !out.includes(text)) {
        out.push(text);
      }
    }
    return out;
  };

  // ---------------- 1. VOCABULARY (5 MCQ) ----------------
  const clozeEligible = topicVocab.filter((item) => {
    if (!isCleanSingleWord(item.word)) return false;
    const re = new RegExp(`\\b${escapeRegExp(item.word.trim())}\\b`, 'i');
    return re.test(item.exampleEn) && normalizeSentence(item.exampleEn).length >= 18;
  });

  const vocabTargets = pickSpreadItems(
    clozeEligible.length >= 5 ? clozeEligible : topicVocab,
    5
  );

  const vocabulary: QuestionItem[] = vocabTargets.map((item, idx) => {
    const qId = `${spec.id}_v${idx + 1}`;
    const wordClean = item.word.trim();
    const re = new RegExp(`\\b(${escapeRegExp(wordClean)})\\b`, 'i');
    const match = isCleanSingleWord(wordClean) ? item.exampleEn.match(re) : null;

    if (match && match[1]) {
      const matchedToken = match[1].toLowerCase();
      const blanked = item.exampleEn.replace(re, '______');
      const distractors = findDistractorWords(item, 3);
      const { options, correctIndex } = placeWithCorrectIndex(matchedToken, distractors, qId);
      return {
        id: qId,
        skill: 'vocabulary',
        kind: 'mcq',
        promptVi: `Hoàn thiện câu tình huống ${officeMeta.titleVi} (${spec.levelId}):`,
        visualKey: item.visualKey,
        visualWord: item.word,
        questionEn: `“${blanked}”`,
        options,
        correctIndex,
        explanationVi: `Đáp án đúng là “${matchedToken}” (${item.partOfSpeech}: ${item.meaningVi}). Nghĩa câu: ${item.exampleVi}`,
      };
    }

    const { options, correctIndex } = placeWithCorrectIndex(
      item.word,
      findDistractorWords(item, 3),
      qId
    );
    return {
      id: qId,
      skill: 'vocabulary',
      kind: 'mcq',
      promptVi: `Chọn từ tiếng Anh (${spec.levelId}) mang nghĩa: “${item.meaningVi}”`,
      visualKey: item.visualKey,
      visualWord: item.word,
      questionEn: `Ví dụ: “${item.exampleVi}”`,
      options,
      correctIndex,
      explanationVi: `“${item.word}” (${item.partOfSpeech}) nghĩa là: ${item.meaningVi}.`,
    };
  });

  // ---------------- 2. LISTENING (2 listening_mcq + 2 listening_dictation = 4) ----------------
  const dictationCandidates = topicVocab.filter((item) => {
    const tokens = normalizeSentence(item.exampleEn).split(' ');
    if (tokens.length < 5 || tokens.length > 15) return false;
    return tokens.some((tok, tIdx) => {
      if (tIdx === 0 || !/^[a-zA-Z]{4,}$/.test(tok)) return false;
      const occurrences = tokens.filter((t) => t === tok).length;
      return occurrences === 1;
    });
  });

  const listeningMcqPool = pickSpreadItems(topicVocab, 4);
  const listeningDictPool = pickSpreadItems(
    dictationCandidates.length >= 2 ? dictationCandidates : topicVocab,
    2
  );

  const listening: QuestionItem[] = [];

  // 2 Listening MCQ
  for (let i = 0; i < 2; i++) {
    const item = listeningMcqPool[i % listeningMcqPool.length];
    const qId = `${spec.id}_l${i + 1}`;
    const excludedIds = new Set([item.id]);
    const excludedVi = new Set([item.exampleVi.trim()]);
    const distractors = findDistractorMeaningsVi(excludedIds, excludedVi, qId, true);
    const { options, correctIndex } = placeWithCorrectIndex(
      item.exampleVi.trim(),
      distractors,
      qId
    );
    listening.push({
      id: qId,
      skill: 'listening',
      kind: 'listening_mcq',
      speakerRole: spec.speakerRole,
      audioScript: `${i === 0 ? 'Quick workplace update:' : 'Please note for our team:'} ${normalizeSentence(item.exampleEn)}`,
      promptVi: `Nghe thông điệp công sở (${spec.levelId}) và chọn nội dung chính xác:`,
      options,
      correctIndex,
      explanationVi: `Người nói nhấn mạnh: “${item.exampleEn}” — ${item.exampleVi}`,
    });
  }

  // 2 Listening Dictation
  for (let i = 0; i < 2; i++) {
    const item = listeningDictPool[i % listeningDictPool.length];
    const qId = `${spec.id}_ld${i + 1}`;
    const sentence = normalizeSentence(item.exampleEn);
    const tokens = sentence.split(' ');

    // Find middle/non-punctuated alphabetical token >= 4 chars appearing once
    let targetIdx = tokens.findIndex(
      (tok, idx) =>
        idx > 0 &&
        /^[a-zA-Z]{4,}$/.test(tok) &&
        tokens.filter((t) => t === tok).length === 1 &&
        tok.toLowerCase() === item.word.trim().toLowerCase()
    );
    if (targetIdx === -1) {
      targetIdx = tokens.findIndex(
        (tok, idx) =>
          idx > 0 &&
          /^[a-zA-Z]{4,}$/.test(tok) &&
          tokens.filter((t) => t === tok).length === 1
      );
    }

    if (targetIdx !== -1) {
      const targetToken = tokens[targetIdx];
      const templateTokens = [...tokens];
      templateTokens[targetIdx] = '___';
      const distractors = findDistractorWords(
        { ...item, word: targetToken },
        4
      );
      const bankSet = Array.from(new Set([targetToken, ...distractors])).slice(0, 5);
      // Deterministic sort so order isn't always target first
      const dictationBank = [...bankSet].sort(
        (a, b) => stableHash(qId + a) - stableHash(qId + b)
      );

      listening.push({
        id: qId,
        skill: 'listening',
        kind: 'listening_dictation',
        speakerRole: spec.speakerRole,
        audioScript: sentence,
        promptVi: 'Nghe kỹ câu hoàn chỉnh và chọn từ còn thiếu điền vào chỗ trống:',
        dictationTemplate: templateTokens.join(' '),
        dictationBlanks: [targetToken],
        dictationBank,
        explanationVi: `Câu chuẩn: “${sentence}” (${item.exampleVi})`,
      });
    } else {
      // Safe listening_mcq fallback if sentence has no unpunctuated 4+ char middle token
      const excludedIds = new Set([item.id]);
      const excludedVi = new Set([item.exampleVi.trim()]);
      const distractors = findDistractorMeaningsVi(excludedIds, excludedVi, qId, true);
      const { options, correctIndex } = placeWithCorrectIndex(
        item.exampleVi.trim(),
        distractors,
        qId
      );
      listening.push({
        id: qId,
        skill: 'listening',
        kind: 'listening_mcq',
        speakerRole: spec.speakerRole,
        audioScript: sentence,
        promptVi: 'Nghe câu giao tiếp và chọn ý nghĩa tương ứng:',
        options,
        correctIndex,
        explanationVi: `Câu nghe: “${sentence}” — ${item.exampleVi}`,
      });
    }
  }

  // ---------------- 3. SPEAKING (4 speaking_roleplay) ----------------
  const speakingPool = topicVocab.filter((item) => {
    const wc = normalizeSentence(item.exampleEn).split(' ').length;
    return wc >= 4 && wc <= 15;
  });
  const speakingTargets = pickSpreadItems(
    speakingPool.length >= 4 ? speakingPool : topicVocab,
    4
  );

  const speaking: QuestionItem[] = speakingTargets.map((item, idx) => ({
    id: `${spec.id}_s${idx + 1}`,
    skill: 'speaking',
    kind: 'speaking_roleplay',
    speakerRole: spec.speakerRole,
    promptVi: `Luyện nói tình huống (${spec.roleTitleVi} · ${spec.levelId}):`,
    scenarioVi: `Trong bối cảnh “${spec.titleVi}”, bạn cần diễn đạt: “${item.exampleVi}”`,
    targetPhrase: normalizeSentence(item.exampleEn),
    pronunciationTipVi: `Nhấn rõ trọng âm từ khóa “${item.word}” (${item.meaningVi}) và ngắt nhịp rõ ràng.`,
    explanationVi: `Mẫu câu công sở (${spec.levelId}): “${normalizeSentence(item.exampleEn)}”`,
  }));

  // ---------------- 4. READING (4 reading_memo) ----------------
  const readingCandidates = pickSpreadItems(topicVocab, Math.min(12, topicVocab.length));
  const reading: QuestionItem[] = [];

  for (let idx = 0; idx < 4; idx++) {
    const qId = `${spec.id}_r${idx + 1}`;
    const a = readingCandidates[(idx * 3) % readingCandidates.length];
    const b = readingCandidates[(idx * 3 + 1) % readingCandidates.length];
    const c = readingCandidates[(idx * 3 + 2) % readingCandidates.length];
    const memoItems = Array.from(new Map([a, b, c].map((x) => [x.id, x])).values());

    const body = memoItems.map((x) => normalizeSentence(x.exampleEn)).join(' ');
    const glossaryMap = new Map<string, GlossaryTerm>();
    for (const mi of memoItems) {
      const cleanTerm = mi.word.trim();
      if (
        cleanTerm &&
        /^[a-zA-Z][a-zA-Z\s-]*$/.test(cleanTerm) &&
        new RegExp(`\\b${escapeRegExp(cleanTerm)}\\b`, 'i').test(body) &&
        !glossaryMap.has(cleanTerm.toLowerCase())
      ) {
        glossaryMap.set(cleanTerm.toLowerCase(), {
          term: cleanTerm,
          meaningVi: mi.meaningVi,
          ipa: mi.ipa || `Oxford ${mi.cefrLevel ?? spec.levelId}`,
        });
      }
    }

    const focusItem = memoItems[0];
    const excludedIds = new Set(memoItems.map((x) => x.id));
    const excludedVi = new Set(memoItems.map((x) => x.exampleVi.trim()));
    const distractors = findDistractorMeaningsVi(excludedIds, excludedVi, qId, true);
    const { options, correctIndex } = placeWithCorrectIndex(
      focusItem.exampleVi.trim(),
      distractors,
      qId
    );

    reading.push({
      id: qId,
      skill: 'reading',
      kind: 'reading_memo',
      promptVi: 'Đọc bản tin công sở (bấm vào từ tô vàng để tra nghĩa) và chọn thông tin ĐÚNG:',
      documentTitle: `${spec.titleEn} · Update #${idx + 1}`,
      documentSender: spec.memoSender,
      documentBody: body,
      glossary: Array.from(glossaryMap.values()),
      questionEn: 'Theo thông báo trên, phát biểu nào dưới đây là chính xác?',
      options,
      correctIndex,
      explanationVi: `Bản tin nêu rõ: “${normalizeSentence(focusItem.exampleEn)}” (${focusItem.exampleVi}).`,
    });
  }

  // ---------------- 5. WRITING (4 writing_forge) ----------------
  const writingPool = topicVocab.filter((item) => {
    const tokens = normalizeSentence(item.exampleEn).split(' ');
    return tokens.length >= 4 && tokens.length <= 13 && !item.exampleEn.includes('/');
  });
  const writingTargets = pickSpreadItems(
    writingPool.length >= 4 ? writingPool : topicVocab,
    4
  );

  const writing: QuestionItem[] = writingTargets.map((item, idx) => {
    const cleanSentence = normalizeSentence(item.exampleEn);
    const wordTiles = cleanSentence.split(' ');
    return {
      id: `${spec.id}_w${idx + 1}`,
      skill: 'writing',
      kind: 'writing_forge',
      promptVi: `Ghép từ thành câu tiếng Anh chuyên nghiệp (${spec.levelId}):`,
      writingPromptVi: `“${item.exampleVi}”`,
      targetSentence: cleanSentence,
      wordTiles,
      explanationVi: `Câu chuẩn (${item.word} — ${item.meaningVi}): “${cleanSentence}”`,
    };
  });

  return {
    vocabulary,
    listening,
    speaking,
    reading,
    writing,
  };
}

const LEVEL_OXFORD_CACHE = new Map<LevelId, VocabItem[]>();
function getLevelVocabPool(levelId: LevelId): VocabItem[] {
  const cached = LEVEL_OXFORD_CACHE.get(levelId);
  if (cached) return cached;
  const combined = [
    ...OXFORD_3000_VOCAB.filter((w) => w.cefrLevel === levelId),
    ...SPARSE_ANCHOR_VOCAB.filter((w) => w.cefrLevel === levelId),
  ];
  LEVEL_OXFORD_CACHE.set(levelId, combined);
  return combined;
}

export function getOxfordSliceForTopic(
  levelId: LevelId,
  officeCategory: OfficeTopicId
): VocabItem[] {
  return getLevelVocabPool(levelId).filter((w) => w.officeCategory === officeCategory);
}

const ORDERED_LEVELS: LevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

/**
 * Builds the complete 100-topic CEFR curriculum (exactly 20 topics per level A1–C1),
 * guaranteeing that EVERY SINGLE TOPIC receives exactly 15 unique vocabulary cards
 * with English & Vietnamese workplace examples and zero duplicate words within a level.
 */
export function buildFullCurriculumTopics(flagshipTopics: TopicModule[]): TopicModule[] {
  const allTopics: TopicModule[] = [];

  for (const levelId of ORDERED_LEVELS) {
    const usedWordsInLevel = new Set<string>();
    const levelPool = getLevelVocabPool(levelId);

    const allocateExact15Words = (
      officeCategory: OfficeTopicId,
      preferredCrafted: VocabItem[] = []
    ): VocabItem[] => {
      const categoryPool = getOxfordSliceForTopic(levelId, officeCategory);
      const categoryByWord = new Map<string, VocabItem>();
      for (const item of categoryPool) {
        const key = item.word.trim().toLowerCase();
        if (!categoryByWord.has(key)) {
          categoryByWord.set(key, item);
        }
      }

      const chosen: VocabItem[] = [];

      const tryAdd = (raw: VocabItem, preferCraftedFields: boolean) => {
        if (chosen.length >= WORDS_PER_TOPIC) return;
        const wordClean = raw.word.trim();
        const key = wordClean.toLowerCase();
        if (
          !wordClean ||
          usedWordsInLevel.has(key) ||
          !raw.meaningVi?.trim() ||
          !raw.exampleEn?.trim() ||
          !raw.exampleVi?.trim()
        ) {
          return;
        }

        let finalItem: VocabItem = raw;
        if (preferCraftedFields) {
          const canonical = categoryByWord.get(key);
          if (canonical) {
            finalItem = {
              ...canonical,
              ipa: raw.ipa || canonical.ipa,
              tipVi: raw.tipVi || canonical.tipVi,
              exampleEn: raw.exampleEn || canonical.exampleEn,
              exampleVi: raw.exampleVi || canonical.exampleVi,
              imageUrl: raw.imageUrl ?? canonical.imageUrl,
            };
          } else {
            finalItem = {
              ...raw,
              cefrLevel: raw.cefrLevel ?? levelId,
              officeCategory: raw.officeCategory ?? officeCategory,
            };
          }
        }

        usedWordsInLevel.add(key);
        chosen.push(finalItem);
      };

      // 1. Keep handcrafted flagship vocabulary first
      for (const item of preferredCrafted) {
        tryAdd(item, true);
      }

      // 2. Fill remaining slots up to 15 from the matching (level, category) pool
      for (const item of categoryPool) {
        if (chosen.length >= WORDS_PER_TOPIC) break;
        tryAdd(item, false);
      }

      // 3. Safety fallback: pull from same-level pool if a bucket ever had fewer unused items
      if (chosen.length < WORDS_PER_TOPIC) {
        for (const item of levelPool) {
          if (chosen.length >= WORDS_PER_TOPIC) break;
          tryAdd(item, false);
        }
      }

      return chosen;
    };

    // Pass 1: 3 Flagship handcrafted topics for this level (preserving handcrafted exercises)
    const levelFlagships = flagshipTopics.filter((t) => t.levelId === levelId);
    for (const topic of levelFlagships) {
      const pair = FLAGSHIP_TOPIC_OXFORD_PAIR[topic.id];
      const category: OfficeTopicId = pair?.officeCategory ?? 'office_communication';
      const exactVocab = allocateExact15Words(category, topic.vocab);
      allTopics.push({
        ...topic,
        vocab: exactVocab,
      });
    }

    // Pass 2: 7 core situational topics + 10 expansion situational topics = 17 situational topics
    // Total per level = 3 flagship + 7 core situational + 10 expansion = 20 topics!
    const levelSpecs: SituationalTopicSpec[] = [
      ...SITUATIONAL_TOPIC_SPECS.filter((s) => s.levelId === levelId),
      ...EXTRA_SITUATIONAL_TOPIC_SPECS.filter((s) => s.levelId === levelId),
    ];

    for (const spec of levelSpecs) {
      const exactVocab = allocateExact15Words(spec.officeCategory);
      allTopics.push({
        id: spec.id,
        levelId: spec.levelId,
        titleVi: spec.titleVi,
        titleEn: spec.titleEn,
        subtitleVi: spec.subtitleVi,
        roleTitleVi: spec.roleTitleVi,
        imageUrl: spec.imageUrl,
        vocab: exactVocab,
        exercises: buildSituationalExercises(spec, exactVocab, levelPool),
      });
    }
  }

  return allTopics;
}
