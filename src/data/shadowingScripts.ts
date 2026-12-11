import { LevelId } from '../types/game';
import { TtsVoiceName } from '../utils/audioEngine';

export interface ShadowingChunk {
  text: string;
  stressWords: string[];
}

export interface ShadowingDrill {
  id: string;
  levelId: LevelId;
  topicId: string;
  titleVi: string;
  contextVi: string;
  speakerRole: string;
  defaultVoice: TtsVoiceName;
  englishText: string;
  chunks: ShadowingChunk[];
  vietnameseVi: string;
  focusTipVi: string;
}

export const SHADOWING_DRILLS: ShadowingDrill[] = [
  // ================= A1 =================
  {
    id: 'sh_a1_1',
    levelId: 'A1',
    topicId: 'a1_greetings',
    titleVi: 'Chào hỏi ngày đầu nhận việc',
    contextVi: 'Giới thiệu bản thân thân thiện với đồng nghiệp cùng phòng sáng thứ Hai.',
    speakerRole: 'Kore · Colleague',
    defaultVoice: 'Kore',
    englishText:
      'Hi, nice to meet you! I am joining the marketing department today. Let us catch up over coffee later.',
    chunks: [
      { text: 'Hi, nice to meet you!', stressWords: ['Hi,', 'nice', 'meet'] },
      {
        text: 'I am joining the marketing department today.',
        stressWords: ['joining', 'marketing', 'department', 'today.'],
      },
      { text: 'Let us catch up over coffee later.', stressWords: ['catch', 'coffee', 'later.'] },
    ],
    vietnameseVi:
      'Chào bạn, rất vui được gặp bạn! Hôm nay tôi bắt đầu làm việc ở phòng marketing. Lát nữa mình vừa uống cà phê vừa trò chuyện nhé.',
    focusTipVi:
      'Nối âm nhẹ “nice to meet you” và “catch up over”, giữ ngữ điệu lên nhẹ ở cuối câu chào.',
  },
  {
    id: 'sh_a1_2',
    levelId: 'A1',
    topicId: 'a1_greetings',
    titleVi: 'Hỏi số máy nhánh & lịch hướng dẫn',
    contextVi: 'Trao đổi với điều phối viên văn phòng để biết số nội bộ và giờ onboarding.',
    speakerRole: 'Puck · Office Buddy',
    defaultVoice: 'Puck',
    englishText:
      'You can reach me at extension four zero two. My onboarding session starts at nine o’clock.',
    chunks: [
      {
        text: 'You can reach me at extension four zero two.',
        stressWords: ['reach', 'extension', 'four', 'zero', 'two.'],
      },
      {
        text: 'My onboarding session starts at nine o’clock.',
        stressWords: ['onboarding', 'starts', 'nine'],
      },
    ],
    vietnameseVi:
      'Bạn có thể liên hệ tôi qua số máy nhánh 402. Buổi hướng dẫn hội nhập của tôi bắt đầu lúc 9 giờ.',
    focusTipVi:
      'Đọc tách rõ từng chữ số “four — zero — two” và nhấn trọng âm vào âm đầu của “ON-boarding”.',
  },
  {
    id: 'sh_a1_3',
    levelId: 'A1',
    topicId: 'a1_schedules',
    titleVi: 'Báo đi muộn & xin dời lịch họp',
    contextVi: 'Gọi nhanh cho quản lý khi gặp kẹt xe và đề nghị dời cuộc họp.',
    speakerRole: 'Charon · Manager',
    defaultVoice: 'Charon',
    englishText:
      'Sorry, I am running ten minutes late due to traffic. Can we reschedule the meeting for tomorrow?',
    chunks: [
      {
        text: 'Sorry, I am running ten minutes late',
        stressWords: ['Sorry,', 'running', 'ten', 'late'],
      },
      { text: 'due to traffic.', stressWords: ['traffic.'] },
      {
        text: 'Can we reschedule the meeting for tomorrow?',
        stressWords: ['reschedule', 'meeting', 'tomorrow?'],
      },
    ],
    vietnameseVi:
      'Xin lỗi anh/chị, em đến trễ 10 phút vì kẹt xe. Chúng ta có thể dời cuộc họp sang ngày mai được không ạ?',
    focusTipVi:
      'Ngắt hơi nhẹ sau “late”, hạ giọng ở “traffic” và lên giọng lịch sự ở cuối câu hỏi Yes/No “tomorrow?”.',
  },

  // ================= A2 =================
  {
    id: 'sh_a2_1',
    levelId: 'A2',
    topicId: 'a2_emails',
    titleVi: 'Gọi điện nhắc việc (Follow-up)',
    contextVi: 'Gọi lại cho đối tác để theo dõi email báo giá đã gửi hôm trước.',
    speakerRole: 'Zephyr · Account Exec',
    defaultVoice: 'Zephyr',
    englishText:
      'Hi Alex, I am calling to follow up on the email I sent yesterday. Please let me know if you need more details.',
    chunks: [
      { text: 'Hi Alex,', stressWords: ['Alex,'] },
      {
        text: 'I am calling to follow up on the email I sent yesterday.',
        stressWords: ['calling', 'follow', 'email', 'yesterday.'],
      },
      {
        text: 'Please let me know if you need more details.',
        stressWords: ['know', 'need', 'details.'],
      },
    ],
    vietnameseVi:
      'Chào Alex, tôi gọi để nhắc lại email tôi đã gửi hôm qua. Hãy cho tôi biết nếu bạn cần thêm thông tin chi tiết nhé.',
    focusTipVi:
      'Đọc liền mạch cụm “follow up on” như một nhịp đơn, tránh ngắt rời từng từ.',
  },
  {
    id: 'sh_a2_2',
    levelId: 'A2',
    topicId: 'a2_emails',
    titleVi: 'Xác nhận đính kèm & mức ưu tiên',
    contextVi: 'Thông báo với trưởng nhóm về tệp hợp đồng vừa gửi và đồng nghiệp được CC.',
    speakerRole: 'Kore · Coordinator',
    defaultVoice: 'Kore',
    englishText:
      'Please find the updated schedule attached below. I have looped in Hoa from Legal because this is our top priority.',
    chunks: [
      {
        text: 'Please find the updated schedule attached below.',
        stressWords: ['updated', 'schedule', 'attached'],
      },
      {
        text: 'I have looped in Hoa from Legal',
        stressWords: ['looped', 'Hoa', 'Legal'],
      },
      {
        text: 'because this is our top priority.',
        stressWords: ['top', 'priority.'],
      },
    ],
    vietnameseVi:
      'Vui lòng xem lịch cập nhật đính kèm bên dưới. Tôi đã thêm Hoa bên Pháp chế vào chuỗi trao đổi vì đây là ưu tiên hàng đầu.',
    focusTipVi:
      'Phát âm rõ đuôi /t/ ở “updated” và “attached”, nhấn mạnh cụm “top pri-OR-i-ty”.',
  },
  {
    id: 'sh_a2_3',
    levelId: 'A2',
    topicId: 'a2_emails',
    titleVi: 'Cam kết hoàn thành trước Deadline',
    contextVi: 'Trấn an khách hàng về tiến độ xử lý hồ sơ trong tuần.',
    speakerRole: 'Puck · Support Lead',
    defaultVoice: 'Puck',
    englishText:
      'Thank you for sending the signed invoice ASAP. We will review the files and meet the deadline before Friday.',
    chunks: [
      {
        text: 'Thank you for sending the signed invoice ASAP.',
        stressWords: ['Thank', 'signed', 'invoice', 'ASAP.'],
      },
      {
        text: 'We will review the files',
        stressWords: ['review', 'files'],
      },
      {
        text: 'and meet the deadline before Friday.',
        stressWords: ['meet', 'deadline', 'Friday.'],
      },
    ],
    vietnameseVi:
      'Cảm ơn bạn đã gửi hóa đơn đã ký sớm nhất có thể. Chúng tôi sẽ rà soát hồ sơ và hoàn thành đúng hạn trước thứ Sáu.',
    focusTipVi:
      'Đọc “ASAP” tách chữ cái /eɪ-es-eɪ-piː/ rõ ràng và giữ nhịp chắc chắn ở “meet the deadline”.',
  },

  // ================= B1 =================
  {
    id: 'sh_b1_1',
    levelId: 'B1',
    topicId: 'b1_meetings',
    titleVi: 'Báo cáo tiến độ Stand-up hàng ngày',
    contextVi: 'Cập nhật nhanh tình hình dự án trong buổi họp giao ban buổi sáng.',
    speakerRole: 'Charon · Project Lead',
    defaultVoice: 'Charon',
    englishText:
      'We are currently on track for launch, though manual approval is causing a minor bottleneck in our workflow.',
    chunks: [
      {
        text: 'We are currently on track for launch,',
        stressWords: ['currently', 'track', 'launch,'],
      },
      {
        text: 'though manual approval is causing a minor bottleneck',
        stressWords: ['manual', 'approval', 'minor', 'bottleneck'],
      },
      { text: 'in our workflow.', stressWords: ['workflow.'] },
    ],
    vietnameseVi:
      'Hiện tại chúng tôi đang đúng tiến độ ra mắt, dù khâu phê duyệt thủ công đang gây một điểm nghẽn nhỏ trong quy trình.',
    focusTipVi:
      'Hơi lên nhẹ ở “launch,” để báo hiệu vế tương phản “though...”, nhấn rõ “BOT-tle-neck”.',
  },
  {
    id: 'sh_b1_2',
    levelId: 'B1',
    topicId: 'b1_meetings',
    titleVi: 'Điều phối cuộc họp bám sát Agenda',
    contextVi: 'Khéo léo kéo cuộc họp quay lại đúng chương trình khi thảo luận bị lan man.',
    speakerRole: 'Zephyr · Scrum Master',
    defaultVoice: 'Zephyr',
    englishText:
      'To stick to the agenda, let us focus on Q3 logistics first and leave pricing questions for the end.',
    chunks: [
      {
        text: 'To stick to the agenda,',
        stressWords: ['stick', 'agenda,'],
      },
      {
        text: 'let us focus on Q3 logistics first',
        stressWords: ['focus', 'Q3', 'logistics', 'first'],
      },
      {
        text: 'and leave pricing questions for the end.',
        stressWords: ['pricing', 'questions', 'end.'],
      },
    ],
    vietnameseVi:
      'Để bám sát chương trình họp, hãy tập trung vào vận hành quý 3 trước và để câu hỏi về giá vào cuối buổi nhé.',
    focusTipVi:
      'Giữ tông giọng lịch sự nhưng dứt khoát; ngắt nửa nhịp sau “agenda,” trước khi đưa đề xuất.',
  },
  {
    id: 'sh_b1_3',
    levelId: 'B1',
    topicId: 'b1_meetings',
    titleVi: 'Chốt đầu việc (Action Items) cuối buổi họp',
    contextVi: 'Tổng kết người phụ trách từng đầu việc trước khi kết thúc cuộc họp.',
    speakerRole: 'Kore · Product Owner',
    defaultVoice: 'Kore',
    englishText:
      'Before we wrap up, let us review the action items. Minh owns the design notes and will share them before five.',
    chunks: [
      { text: 'Before we wrap up,', stressWords: ['wrap', 'up,'] },
      {
        text: 'let us review the action items.',
        stressWords: ['review', 'action', 'items.'],
      },
      {
        text: 'Minh owns the design notes and will share them before five.',
        stressWords: ['Minh', 'owns', 'notes', 'share', 'five.'],
      },
    ],
    vietnameseVi:
      'Trước khi kết thúc, hãy rà soát lại các đầu việc. Minh phụ trách ghi chú thiết kế và sẽ chia sẻ trước 5 giờ.',
    focusTipVi:
      'Nhấn mạnh vào động từ “owns” và mốc thời gian “before five” để người tham gia nắm rõ trách nhiệm.',
  },

  // ================= B2 =================
  {
    id: 'sh_b2_1',
    levelId: 'B2',
    topicId: 'b2_negotiation',
    titleVi: 'Đề xuất nhượng bộ hai bên cùng có lợi',
    contextVi: 'Thương lượng giá với khách hàng doanh nghiệp khi họ yêu cầu chiết khấu.',
    speakerRole: 'Fenrir · Sales Director',
    defaultVoice: 'Fenrir',
    englishText:
      'We understand your budget target. We can meet halfway by offering a five percent discount in exchange for an annual commitment.',
    chunks: [
      {
        text: 'We understand your budget target.',
        stressWords: ['understand', 'budget', 'target.'],
      },
      {
        text: 'We can meet halfway by offering a five percent discount',
        stressWords: ['meet', 'halfway', 'five', 'discount'],
      },
      {
        text: 'in exchange for an annual commitment.',
        stressWords: ['exchange', 'annual', 'commitment.'],
      },
    ],
    vietnameseVi:
      'Chúng tôi hiểu mục tiêu ngân sách của anh/chị. Chúng ta có thể nhượng bộ đôi bên bằng mức giảm 5% đổi lại cam kết hợp đồng năm.',
    focusTipVi:
      'Giữ nhịp bình tĩnh, dừng nhẹ trước “in exchange for” để làm nổi bật điều kiện trao đổi công bằng.',
  },
  {
    id: 'sh_b2_2',
    levelId: 'B2',
    topicId: 'b2_negotiation',
    titleVi: 'Chốt thông điệp cốt lõi khi thuyết trình',
    contextVi: 'Tóm gọn giá trị nổi bật nhất của giải pháp trước ban lãnh đạo đối tác.',
    speakerRole: 'Zephyr · Solution Lead',
    defaultVoice: 'Zephyr',
    englishText:
      'The key takeaway from today’s demo is that our platform cuts onboarding time by thirty percent without extra engineering effort.',
    chunks: [
      {
        text: 'The key takeaway from today’s demo',
        stressWords: ['key', 'takeaway', 'demo'],
      },
      {
        text: 'is that our platform cuts onboarding time by thirty percent',
        stressWords: ['platform', 'cuts', 'thirty', 'percent'],
      },
      {
        text: 'without extra engineering effort.',
        stressWords: ['without', 'extra', 'effort.'],
      },
    ],
    vietnameseVi:
      'Điểm cốt lõi từ buổi demo hôm nay là nền tảng của chúng tôi giảm 30% thời gian hội nhập mà không tốn thêm nhân lực kỹ thuật.',
    focusTipVi:
      'Nhấn mạnh vào “key TAKE-a-way” và đọc rành mạch số liệu “THIR-ty per-CENT”.',
  },
  {
    id: 'sh_b2_3',
    levelId: 'B2',
    topicId: 'b2_negotiation',
    titleVi: 'Phản hồi đề xuất bằng lợi thế quy mô',
    contextVi: 'Đưa ra counteroffer dựa trên sản lượng đặt hàng lớn của công ty.',
    speakerRole: 'Charon · Procurement VP',
    defaultVoice: 'Charon',
    englishText:
      'Our strong order volume gives us leverage to propose a fair counteroffer with priority support included.',
    chunks: [
      {
        text: 'Our strong order volume gives us leverage',
        stressWords: ['strong', 'volume', 'leverage'],
      },
      {
        text: 'to propose a fair counteroffer',
        stressWords: ['propose', 'fair', 'counteroffer'],
      },
      {
        text: 'with priority support included.',
        stressWords: ['priority', 'support', 'included.'],
      },
    ],
    vietnameseVi:
      'Sản lượng đơn hàng lớn tạo cho chúng tôi đòn bẩy để đưa ra đề xuất phản hồi công bằng kèm gói hỗ trợ ưu tiên.',
    focusTipVi:
      'Phát âm chuẩn “LEV-er-age” (/ˈlev.ər.ɪdʒ/) và tách rõ hai thành phần của “COUN-ter-of-fer”.',
  },

  // ================= C1 =================
  {
    id: 'sh_c1_1',
    levelId: 'C1',
    topicId: 'c1_leadership',
    titleVi: 'Kích hoạt kế hoạch dự phòng trước Hội đồng',
    contextVi: 'Trình bày phương án ứng phó sự cố chuỗi cung ứng một cách bản lĩnh và minh bạch.',
    speakerRole: 'Charon · COO',
    defaultVoice: 'Charon',
    englishText:
      'We are activating our contingency plan immediately to mitigate disruption and ensure full transparency with every regional partner.',
    chunks: [
      {
        text: 'We are activating our contingency plan immediately',
        stressWords: ['activating', 'contingency', 'immediately'],
      },
      {
        text: 'to mitigate disruption and ensure full transparency',
        stressWords: ['mitigate', 'disruption', 'transparency'],
      },
      {
        text: 'with every regional partner.',
        stressWords: ['every', 'regional', 'partner.'],
      },
    ],
    vietnameseVi:
      'Chúng tôi đang kích hoạt ngay kế hoạch dự phòng nhằm giảm thiểu gián đoạn và bảo đảm minh bạch hoàn toàn với mọi đối tác khu vực.',
    focusTipVi:
      'Giữ tốc độ vừa phải nhưng uy lực; nhấn đúng trọng âm “con-TIN-gen-cy”, “MIT-i-gate” và “trans-PAR-en-cy”.',
  },
  {
    id: 'sh_c1_2',
    levelId: 'C1',
    topicId: 'c1_leadership',
    titleVi: 'Đồng bộ chiến lược & tái phân bổ nguồn lực',
    contextVi: 'Phát biểu định hướng cấp điều hành về ưu tiên tăng trưởng dài hạn.',
    speakerRole: 'Kore · Chief Strategy Officer',
    defaultVoice: 'Kore',
    englishText:
      'Achieving strategic alignment across product and compliance allows us to mitigate regulatory friction while scaling enterprise growth.',
    chunks: [
      {
        text: 'Achieving strategic alignment across product and compliance',
        stressWords: ['strategic', 'alignment', 'product', 'compliance'],
      },
      {
        text: 'allows us to mitigate regulatory friction',
        stressWords: ['mitigate', 'regulatory', 'friction'],
      },
      {
        text: 'while scaling enterprise growth.',
        stressWords: ['scaling', 'enterprise', 'growth.'],
      },
    ],
    vietnameseVi:
      'Việc đồng bộ chiến lược giữa khối sản phẩm và tuân thủ giúp chúng ta giảm vướng mắc pháp lý trong khi mở rộng tăng trưởng doanh nghiệp.',
    focusTipVi:
      'Ngắt nhịp tự nhiên sau chủ ngữ dài “...compliance” trước khi vào động từ “allows us to...”.',
  },
  {
    id: 'sh_c1_3',
    levelId: 'C1',
    topicId: 'c1_leadership',
    titleVi: 'Bảo vệ niềm tin cổ đông trong biến động',
    contextVi: 'Thông điệp lãnh đạo khẳng định cam kết minh bạch và chuẩn bị kỹ lưỡng.',
    speakerRole: 'Fenrir · Board Chair',
    defaultVoice: 'Fenrir',
    englishText:
      'Consistent transparency alongside a well-rehearsed contingency plan is how we protect long-term stakeholder trust.',
    chunks: [
      {
        text: 'Consistent transparency',
        stressWords: ['Consistent', 'transparency'],
      },
      {
        text: 'alongside a well-rehearsed contingency plan',
        stressWords: ['well-rehearsed', 'contingency', 'plan'],
      },
      {
        text: 'is how we protect long-term stakeholder trust.',
        stressWords: ['protect', 'long-term', 'stakeholder', 'trust.'],
      },
    ],
    vietnameseVi:
      'Sự minh bạch nhất quán song hành cùng kế hoạch dự phòng được diễn tập kỹ lưỡng chính là cách chúng ta bảo vệ niềm tin dài hạn của các bên liên quan.',
    focusTipVi:
      'Nhấn trầm, chắc ở “well-re-HEARSED” và kéo nhẹ trọng lực vào cụm cuối “stakeholder trust”.',
  },
  // ================= EXTRA DRILLS MAPPED TO EXPANDED TOPICS =================
  {
    id: 'sh_a1_4',
    levelId: 'A1',
    topicId: 'a1_workspace',
    titleVi: 'Nhờ hỗ trợ IT khi lỗi Wi-Fi / mật khẩu',
    contextVi: 'Gọi cho bàn hỗ trợ kỹ thuật khi không đăng nhập được mạng công ty.',
    speakerRole: 'Lan · IT Helpdesk',
    defaultVoice: 'Kore',
    englishText:
      'Excuse me, my laptop cannot connect to the office Wi-Fi. Could you help me reset my password?',
    chunks: [
      { text: 'Excuse me,', stressWords: ['Excuse'] },
      {
        text: 'my laptop cannot connect to the office Wi-Fi.',
        stressWords: ['laptop', 'cannot', 'connect', 'Wi-Fi.'],
      },
      {
        text: 'Could you help me reset my password?',
        stressWords: ['help', 'reset', 'password?'],
      },
    ],
    vietnameseVi:
      'Xin lỗi, laptop của tôi không kết nối được Wi-Fi văn phòng. Bạn có thể giúp tôi đặt lại mật khẩu được không?',
    focusTipVi:
      'Đọc rõ cụm “can-not con-NECT” và lên giọng lịch sự ở cuối câu đề nghị “password?”.',
  },
  {
    id: 'sh_a2_4',
    levelId: 'A2',
    topicId: 'a2_calls_clients',
    titleVi: 'Tiếp nhận cuộc gọi & chuyển máy cho đồng nghiệp',
    contextVi: 'Nghe điện thoại bàn khi khách hàng cần gặp người phụ trách đang họp.',
    speakerRole: 'Zephyr · Front Desk',
    defaultVoice: 'Zephyr',
    englishText:
      'Thank you for calling OfficeQuest. Minh is in a meeting right now, so may I take a message for him?',
    chunks: [
      { text: 'Thank you for calling OfficeQuest.', stressWords: ['Thank', 'calling'] },
      {
        text: 'Minh is in a meeting right now,',
        stressWords: ['Minh', 'meeting', 'now,'],
      },
      {
        text: 'so may I take a message for him?',
        stressWords: ['take', 'message'],
      },
    ],
    vietnameseVi:
      'Cảm ơn anh/chị đã gọi tới OfficeQuest. Minh hiện đang trong cuộc họp, em có thể ghi lại lời nhắn cho anh ấy được không ạ?',
    focusTipVi:
      'Giữ giọng tươi sáng ở lời chào và nối nhẹ “take a message” tự nhiên.',
  },
  {
    id: 'sh_b1_4',
    levelId: 'B1',
    topicId: 'b1_customer_issues',
    titleVi: 'Xin lỗi khách hàng & cam kết xử lý trong ngày',
    contextVi: 'Trấn an khách hàng doanh nghiệp khi hệ thống xuất hóa đơn gặp chậm trễ.',
    speakerRole: 'Puck · Customer Success',
    defaultVoice: 'Puck',
    englishText:
      'We sincerely apologize for the delay on your invoice. Our team has prioritized a fix and will update you by four PM.',
    chunks: [
      {
        text: 'We sincerely apologize for the delay on your invoice.',
        stressWords: ['sincerely', 'apologize', 'delay', 'invoice.'],
      },
      {
        text: 'Our team has prioritized a fix',
        stressWords: ['team', 'prioritized', 'fix'],
      },
      {
        text: 'and will update you by four PM.',
        stressWords: ['update', 'four'],
      },
    ],
    vietnameseVi:
      'Chúng tôi thành thật xin lỗi về sự chậm trễ hóa đơn của anh/chị. Đội ngũ đã ưu tiên xử lý và sẽ cập nhật trước 4 giờ chiều nay.',
    focusTipVi:
      'Thể hiện sự đồng cảm ở “sin-CERE-ly a-POL-o-gize” rồi chuyển sang giọng chắc chắn khi cam kết giờ cụ thể.',
  },
  {
    id: 'sh_b2_4',
    levelId: 'B2',
    topicId: 'b2_presentations',
    titleVi: 'Dẫn số liệu thuyết trình thuyết phục ban lãnh đạo',
    contextVi: 'Chuyển từ phần đặt vấn đề sang biểu đồ tăng trưởng thực tế.',
    speakerRole: 'Fenrir · Product Director',
    defaultVoice: 'Fenrir',
    englishText:
      'As the quarterly chart illustrates, automating client onboarding boosted retention by eighteen percent while cutting support load.',
    chunks: [
      {
        text: 'As the quarterly chart illustrates,',
        stressWords: ['quarterly', 'chart', 'illustrates,'],
      },
      {
        text: 'automating client onboarding boosted retention by eighteen percent',
        stressWords: ['automating', 'boosted', 'retention', 'eighteen', 'percent'],
      },
      {
        text: 'while cutting support load.',
        stressWords: ['cutting', 'support', 'load.'],
      },
    ],
    vietnameseVi:
      'Như biểu đồ quý minh họa, việc tự động hóa hội nhập khách hàng đã tăng tỷ lệ giữ chân thêm 18% đồng thời giảm tải cho bộ phận hỗ trợ.',
    focusTipVi:
      'Ngắt nhẹ sau “il-LUS-trates,” và nhấn rõ con số “eigh-TEEN per-CENT”.',
  },
  {
    id: 'sh_c1_4',
    levelId: 'C1',
    topicId: 'c1_ma_governance',
    titleVi: 'Thẩm định rủi ro & điều khoản bồi thường trước ký kết',
    contextVi: 'Báo cáo kết quả rà soát pháp lý trong thương vụ hợp tác chiến lược.',
    speakerRole: 'Charon · General Counsel',
    defaultVoice: 'Charon',
    englishText:
      'Notwithstanding compelling revenue synergies, we recommend tightening the liability cap before executing the final agreement.',
    chunks: [
      {
        text: 'Notwithstanding compelling revenue synergies,',
        stressWords: ['Notwithstanding', 'compelling', 'synergies,'],
      },
      {
        text: 'we recommend tightening the liability cap',
        stressWords: ['recommend', 'tightening', 'liability', 'cap'],
      },
      {
        text: 'before executing the final agreement.',
        stressWords: ['executing', 'final', 'agreement.'],
      },
    ],
    vietnameseVi:
      'Bất chấp những cộng hưởng doanh thu hấp dẫn, chúng tôi khuyến nghị siết chặt mức trần trách nhiệm pháp lý trước khi ký hợp đồng chính thức.',
    focusTipVi:
      'Nhấn chuẩn trọng âm “Not-with-STAND-ing”, “SYN-er-gies” và “li-a-BIL-i-ty”.',
  },
];
