import { LevelId } from '../types/game';
import { TtsVoiceName } from '../utils/audioEngine';

export interface ListeningStudioLine {
  speaker: string;
  roleVi: string;
  voice: TtsVoiceName;
  text: string;
}

export interface ListeningNoteTask {
  id: string;
  labelVi: string;
  prefixEn: string;
  answer: string;
  hintVi: string;
}

export interface ListeningDictationTask {
  id: string;
  templateEn: string;
  missingPhrase: string;
  hintVi: string;
}

export interface ListeningMcqTask {
  id: string;
  promptVi: string;
  questionEn: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface ListeningStudioLab {
  id: string;
  levelId: LevelId;
  scenarioVi: string;
  titleVi: string;
  lines: ListeningStudioLine[];
  noteTasks: ListeningNoteTask[];
  dictationTask: ListeningDictationTask;
  mcqTask: ListeningMcqTask;
}

export const LISTENING_STUDIO_LABS: ListeningStudioLab[] = [
  // ================= A1 =================
  {
    id: 'list_a1_visitor_checkin',
    levelId: 'A1',
    scenarioVi: 'Quầy lễ tân · Đón khách hẹn gặp giám đốc dự án',
    titleVi: 'Đón tiếp khách đối tác tại lễ tân',
    lines: [
      {
        speaker: 'Sarah',
        roleVi: 'Lễ tân (Nữ)',
        voice: 'Kore',
        text: 'Good morning! Welcome to BrightOffice. How may I help you today?',
      },
      {
        speaker: 'David',
        roleVi: 'Khách hàng (Nam)',
        voice: 'Charon',
        text: 'Hello, my name is David Miller. I have a ten o clock appointment with Ms. Lan from Sales.',
      },
      {
        speaker: 'Sarah',
        roleVi: 'Lễ tân (Nữ)',
        voice: 'Kore',
        text: 'Let me check. Yes, please sign the visitor book and wait in Lounge Two. She will come down in five minutes.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_a1_1_1',
        labelVi: 'Giờ hẹn của khách (chữ hoặc số)',
        prefixEn: 'Appointment time:',
        answer: '10:00',
        hintVi: 'Gợi ý: ten o clock hoặc 10:00',
      },
      {
        id: 'ln_a1_1_2',
        labelVi: 'Khu vực chờ được hướng dẫn',
        prefixEn: 'Waiting area: Lounge',
        answer: 'Two',
        hintVi: 'Một chữ tiếng Anh chỉ số phòng',
      },
    ],
    dictationTask: {
      id: 'ld_a1_1',
      templateEn: 'Please sign the ___ and wait in Lounge Two.',
      missingPhrase: 'visitor book',
      hintVi: 'Sổ đăng ký khách ra vào (2 từ)',
    },
    mcqTask: {
      id: 'lm_a1_1',
      promptVi: 'Ms. Lan làm ở phòng ban nào?',
      questionEn: 'Which department does Ms. Lan work in?',
      options: ['Human Resources', 'IT Support', 'Sales', 'Marketing'],
      correctIndex: 2,
      explanationVi: 'David nói rõ: "appointment with Ms. Lan from Sales".',
    },
  },
  {
    id: 'list_a1_lunch_schedule',
    levelId: 'A1',
    scenarioVi: 'Trao đổi nhanh tại bàn làm việc về lịch họp chiều',
    titleVi: 'Xác nhận giờ họp & đặt cà phê cho nhóm',
    lines: [
      {
        speaker: 'Puck',
        roleVi: 'Đồng nghiệp (Nam)',
        voice: 'Puck',
        text: 'Hi Linh, are we still meeting at two thirty in Room C?',
      },
      {
        speaker: 'Zephyr',
        roleVi: 'Trợ lý nhóm (Nữ)',
        voice: 'Zephyr',
        text: 'Yes, two thirty sharp. Can you bring eight bottles of water and the printed agenda?',
      },
      {
        speaker: 'Puck',
        roleVi: 'Đồng nghiệp (Nam)',
        voice: 'Puck',
        text: 'Sure, I will pick them up after lunch and set up the laptop ten minutes early.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_a1_2_1',
        labelVi: 'Số chai nước cần chuẩn bị',
        prefixEn: 'Water bottles needed:',
        answer: 'eight',
        hintVi: 'Số lượng bằng chữ (eight) hoặc số (8)',
      },
      {
        id: 'ln_a1_2_2',
        labelVi: 'Phòng họp diễn ra cuộc họp',
        prefixEn: 'Meeting location: Room',
        answer: 'C',
        hintVi: 'Một chữ cái in hoa',
      },
    ],
    dictationTask: {
      id: 'ld_a1_2',
      templateEn: 'Can you bring eight bottles of water and the ___?',
      missingPhrase: 'printed agenda',
      hintVi: 'Bản chương trình họp đã in (2 từ)',
    },
    mcqTask: {
      id: 'lm_a1_2',
      promptVi: 'Đồng nghiệp nam sẽ chuẩn bị laptop trước giờ họp bao lâu?',
      questionEn: 'How early will he set up the laptop?',
      options: ['5 minutes', '10 minutes', '15 minutes', '30 minutes'],
      correctIndex: 1,
      explanationVi: 'Anh ấy nói: "set up the laptop ten minutes early".',
    },
  },

  // ================= A2 =================
  {
    id: 'list_a2_reschedule_call',
    levelId: 'A2',
    scenarioVi: 'Cuộc gọi điện thoại dời lịch phỏng vấn ứng viên',
    titleVi: 'Dời lịch hẹn qua điện thoại chuyên nghiệp',
    lines: [
      {
        speaker: 'Charon',
        roleVi: 'Quản lý tuyển dụng (Nam)',
        voice: 'Charon',
        text: 'Hi Anna, this is Mark from BrightOffice HR. I am calling about your interview scheduled for tomorrow morning.',
      },
      {
        speaker: 'Kore',
        roleVi: 'Ứng viên (Nữ)',
        voice: 'Kore',
        text: 'Hello Mark! Is everything okay with the ten o clock time slot?',
      },
      {
        speaker: 'Charon',
        roleVi: 'Quản lý tuyển dụng (Nam)',
        voice: 'Charon',
        text: 'Actually, our Director has an urgent client flight. Could we move it to Thursday at two PM via Zoom instead?',
      },
    ],
    noteTasks: [
      {
        id: 'ln_a2_1_1',
        labelVi: 'Ngày hẹn mới được đề xuất',
        prefixEn: 'New day proposed:',
        answer: 'Thursday',
        hintVi: 'Một ngày trong tuần bằng tiếng Anh',
      },
      {
        id: 'ln_a2_1_2',
        labelVi: 'Hình thức phỏng vấn mới',
        prefixEn: 'Interview format: via',
        answer: 'Zoom',
        hintVi: 'Tên nền tảng gọi video',
      },
    ],
    dictationTask: {
      id: 'ld_a2_1',
      templateEn: 'I am calling about your interview ___ tomorrow morning.',
      missingPhrase: 'scheduled for',
      hintVi: 'Được lên lịch vào lúc... (2 từ)',
    },
    mcqTask: {
      id: 'lm_a2_1',
      promptVi: 'Lý do cuộc phỏng vấn cần đổi sang thứ Năm là gì?',
      questionEn: 'Why does HR need to reschedule the interview?',
      options: [
        'Anna asked to change the time',
        'The office internet is down',
        'The Director has an urgent client trip',
        'The HR office is closed tomorrow',
      ],
      correctIndex: 2,
      explanationVi: 'Mark giải thích Giám đốc có chuyến bay gấp gặp khách hàng ("urgent client flight").',
    },
  },
  {
    id: 'list_a2_printer_issue',
    levelId: 'A2',
    scenarioVi: 'Gọi bộ phận IT xử lý lỗi máy in trước buổi thuyết trình',
    titleVi: 'Báo sự cố thiết bị văn phòng cho IT Helpdesk',
    lines: [
      {
        speaker: 'Zephyr',
        roleVi: 'Nhân viên Sales (Nữ)',
        voice: 'Zephyr',
        text: 'Hi IT desk, the main printer on Floor Four shows a paper jam warning and will not print.',
      },
      {
        speaker: 'Fenrir',
        roleVi: 'Kỹ thuật IT (Nam)',
        voice: 'Fenrir',
        text: 'Got it. Which tray is blinking red, and do you need those documents urgently?',
      },
      {
        speaker: 'Zephyr',
        roleVi: 'Nhân viên Sales (Nữ)',
        voice: 'Zephyr',
        text: 'Tray Two is blinking. Yes, I need thirty brochures before the vendor briefing at eleven.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_a2_2_1',
        labelVi: 'Vị trí tầng của máy in bị lỗi',
        prefixEn: 'Floor:',
        answer: 'Four',
        hintVi: 'Số tầng bằng chữ hoặc số',
      },
      {
        id: 'ln_a2_2_2',
        labelVi: 'Số lượng tài liệu cần in gấp',
        prefixEn: 'Brochures needed:',
        answer: 'thirty',
        hintVi: '30 (thirty hoặc 30)',
      },
    ],
    dictationTask: {
      id: 'ld_a2_2',
      templateEn: 'The main printer shows a ___ warning and will not print.',
      missingPhrase: 'paper jam',
      hintVi: 'Lỗi kẹt giấy máy in (2 từ)',
    },
    mcqTask: {
      id: 'lm_a2_2',
      promptVi: 'Nhân viên Sales cần tài liệu trước mấy giờ?',
      questionEn: 'By when does she need the printed brochures?',
      options: ['9:00 AM', '10:30 AM', '11:00 AM', '2:00 PM'],
      correctIndex: 2,
      explanationVi: 'Cô ấy nói: "before the vendor briefing at eleven".',
    },
  },

  // ================= B1 =================
  {
    id: 'list_b1_budget_sync',
    levelId: 'B1',
    scenarioVi: 'Họp rà soát ngân sách sự kiện giữa Marketing & Tài chính',
    titleVi: 'Thống nhất cắt giảm chi phí sự kiện Quý 3',
    lines: [
      {
        speaker: 'Kore',
        roleVi: 'Trưởng nhóm Marketing (Nữ)',
        voice: 'Kore',
        text: 'Thanks for reviewing our trade show budget, Tom. Can we approve the full twelve thousand dollars this week?',
      },
      {
        speaker: 'Charon',
        roleVi: 'Quản lý Tài chính (Nam)',
        voice: 'Charon',
        text: 'We are currently capped at ten thousand for Q3 events. However, if you trim booth decoration costs by two thousand, I can sign off today.',
      },
      {
        speaker: 'Kore',
        roleVi: 'Trưởng nhóm Marketing (Nữ)',
        voice: 'Kore',
        text: 'Fair enough. We will reuse last year’s display banners and keep the full budget for lead-capture ads.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_b1_1_1',
        labelVi: 'Hạn mức ngân sách tối đa Q3 (USD)',
        prefixEn: 'Approved Q3 cap ($):',
        answer: 'ten thousand',
        hintVi: 'ten thousand hoặc 10000',
      },
      {
        id: 'ln_b1_1_2',
        labelVi: 'Hạng mục Marketing giữ nguyên ngân sách',
        prefixEn: 'Protected item:',
        answer: 'lead-capture ads',
        hintVi: 'Cụm từ cuối đoạn thoại của Kore',
      },
    ],
    dictationTask: {
      id: 'ld_b1_1',
      templateEn: 'If you ___ booth decoration costs by two thousand, I can sign off today.',
      missingPhrase: 'trim',
      hintVi: 'Cắt giảm gọn bớt (1 động từ)',
    },
    mcqTask: {
      id: 'lm_b1_1',
      promptVi: 'Marketing làm cách nào để tiết kiệm 2.000 đô trang trí gian hàng?',
      questionEn: 'How will Marketing save $2,000 on booth decoration?',
      options: [
        'Cancel the trade show completely',
        'Reuse display banners from last year',
        'Cut lead-capture advertising',
        'Share the booth with Finance',
      ],
      correctIndex: 1,
      explanationVi: 'Kore chọn tái sử dụng bộ banner trưng bày của năm ngoái ("reuse last year’s display banners").',
    },
  },
  {
    id: 'list_b1_sprint_handoff',
    levelId: 'B1',
    scenarioVi: 'Họp giao ban kỹ thuật (Daily Standup) về tiến độ API',
    titleVi: 'Báo cáo vướng mắc & Bàn giao kiểm thử (QA)',
    lines: [
      {
        speaker: 'Puck',
        roleVi: 'Kỹ sư Backend (Nam)',
        voice: 'Puck',
        text: 'Quick update from Backend: the payment webhook passed staging tests, so QA can start regression checks after noon.',
      },
      {
        speaker: 'Zephyr',
        roleVi: 'Trưởng nhóm QA (Nữ)',
        voice: 'Zephyr',
        text: 'Great news. Are there any remaining blockers on the invoice PDF export?',
      },
      {
        speaker: 'Puck',
        roleVi: 'Kỹ sư Backend (Nam)',
        voice: 'Puck',
        text: 'Yes, we are waiting for Design to confirm the updated tax layout before pushing the final build tomorrow morning.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_b1_2_1',
        labelVi: 'Thời điểm QA bắt đầu kiểm thử hồi quy',
        prefixEn: 'QA starts checks:',
        answer: 'after noon',
        hintVi: 'Sau buổi trưa (2 từ)',
      },
      {
        id: 'ln_b1_2_2',
        labelVi: 'Đội ngũ đang giữ chốt cho phần xuất hóa đơn PDF',
        prefixEn: 'Waiting on team:',
        answer: 'Design',
        hintVi: 'Tên bộ phận thiết kế (1 từ)',
      },
    ],
    dictationTask: {
      id: 'ld_b1_2',
      templateEn: 'The payment webhook passed ___, so QA can start checks.',
      missingPhrase: 'staging tests',
      hintVi: 'Kiểm thử môi trường staging (2 từ)',
    },
    mcqTask: {
      id: 'lm_b1_2',
      promptVi: 'Khi nào bản build hoàn chỉnh cho hóa đơn PDF dự kiến được đẩy lên?',
      questionEn: 'When is the final invoice PDF build expected to be pushed?',
      options: [
        'Before noon today',
        'Tonight at midnight',
        'Tomorrow morning',
        'Next Monday',
      ],
      correctIndex: 2,
      explanationVi: 'Puck nói rõ: "before pushing the final build tomorrow morning".',
    },
  },

  // ================= B2 =================
  {
    id: 'list_b2_vendor_negotiation',
    levelId: 'B2',
    scenarioVi: 'Đàm phán gia hạn hợp đồng phần mềm doanh nghiệp',
    titleVi: 'Thương lượng mức trần tăng giá gia hạn',
    lines: [
      {
        speaker: 'Fenrir',
        roleVi: 'Đại diện nhà cung cấp (Nam)',
        voice: 'Fenrir',
        text: 'Given new AI analytics modules, our standard enterprise renewal carries a twelve percent uplift this year.',
      },
      {
        speaker: 'Kore',
        roleVi: 'Giám đốc Mua hàng (Nữ)',
        voice: 'Kore',
        text: 'Twelve percent exceeds our budget ceiling. We can commit to a two-year renewal today if you cap the annual uplift at five percent and waive onboarding fees for twenty new seats.',
      },
      {
        speaker: 'Fenrir',
        roleVi: 'Đại diện nhà cung cấp (Nam)',
        voice: 'Fenrir',
        text: 'A two-year lock-in helps us forecast. Let me get VP approval on the five percent cap and send a revised quote by five PM.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_b2_1_1',
        labelVi: 'Thời hạn hợp đồng khách hàng đề xuất khóa',
        prefixEn: 'Proposed term length:',
        answer: 'two-year',
        hintVi: '2 năm (two-year hoặc 2 years)',
      },
      {
        id: 'ln_b2_1_2',
        labelVi: 'Mức trần tăng giá tối đa khách hàng chấp nhận',
        prefixEn: 'Requested uplift cap:',
        answer: 'five percent',
        hintVi: '5% (five percent hoặc 5%)',
      },
    ],
    dictationTask: {
      id: 'ld_b2_1',
      templateEn: 'We can commit if you ___ onboarding fees for twenty new seats.',
      missingPhrase: 'waive',
      hintVi: 'Miễn bỏ phí (1 động từ trang trọng)',
    },
    mcqTask: {
      id: 'lm_b2_1',
      promptVi: 'Tại sao nhà cung cấp cân nhắc chấp nhận mức trần tăng giá 5%?',
      questionEn: 'Why is the vendor open to the 5% cap counteroffer?',
      options: [
        'They plan to remove the AI analytics modules',
        'A two-year commitment improves their revenue forecasting',
        'Their VP already pre-signed the discount last month',
        'Only five seats are being renewed',
      ],
      correctIndex: 1,
      explanationVi: 'Fenrir nói: "A two-year lock-in helps us forecast".',
    },
  },
  {
    id: 'list_b2_incident_review',
    levelId: 'B2',
    scenarioVi: 'Họp rút kinh nghiệm sự cố gián đoạn cổng thanh toán',
    titleVi: 'Đánh giá nguyên nhân gốc rễ (Root Cause Review)',
    lines: [
      {
        speaker: 'Charon',
        roleVi: 'Kỹ sư độ tin cậy (Nam)',
        voice: 'Charon',
        text: 'Yesterday’s 18-minute checkout outage was triggered by an unindexed database query during flash-sale traffic.',
      },
      {
        speaker: 'Zephyr',
        roleVi: 'Giám đốc Sản phẩm (Nữ)',
        voice: 'Zephyr',
        text: 'Understood. How quickly did our automated rollback respond once latency crossed the threshold?',
      },
      {
        speaker: 'Charon',
        roleVi: 'Kỹ sư độ tin cậy (Nam)',
        voice: 'Charon',
        text: 'Alerting fired within ninety seconds, but manual sign-off delayed rollback by ten minutes. Going forward, we are enabling auto-rollback for tier-one checkout services.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_b2_2_1',
        labelVi: 'Thời lượng gián đoạn hệ thống thanh toán',
        prefixEn: 'Outage duration:',
        answer: '18-minute',
        hintVi: '18 phút (18-minute hoặc 18 minutes)',
      },
      {
        id: 'ln_b2_2_2',
        labelVi: 'Thời gian cảnh báo tự động phát hiện lỗi',
        prefixEn: 'Alerting response time:',
        answer: 'ninety seconds',
        hintVi: '90 giây (ninety seconds hoặc 90 seconds)',
      },
    ],
    dictationTask: {
      id: 'ld_b2_2',
      templateEn: 'Going forward, we are enabling ___ for tier-one checkout services.',
      missingPhrase: 'auto-rollback',
      hintVi: 'Cơ chế tự hoàn tác phiên bản (auto-rollback)',
    },
    mcqTask: {
      id: 'lm_b2_2',
      promptVi: 'Điều gì khiến quá trình khắc phục sự cố bị chậm mất 10 phút?',
      questionEn: 'What caused the 10-minute delay during recovery?',
      options: [
        'Monitoring alerts failed to fire',
        'Waiting for manual sign-off before rolling back',
        'Flash-sale traffic stopped early',
        'The database backup was corrupted',
      ],
      correctIndex: 1,
      explanationVi: 'Charon nêu: "manual sign-off delayed rollback by ten minutes".',
    },
  },

  // ================= C1 =================
  {
    id: 'list_c1_board_pitch',
    levelId: 'C1',
    scenarioVi: 'Thuyết trình trước Ban điều hành về chiến lược AI nội bộ',
    titleVi: 'Bảo vệ phương án đầu tư hạ tầng dữ liệu trước CFO',
    lines: [
      {
        speaker: 'Kore',
        roleVi: 'Giám đốc Dữ liệu (Nữ)',
        voice: 'Kore',
        text: 'Investing four hundred thousand in unified data governance eliminates duplicated vendor licenses and cuts compliance audit prep by sixty percent.',
      },
      {
        speaker: 'Fenrir',
        roleVi: 'Giám đốc Tài chính CFO (Nam)',
        voice: 'Fenrir',
        text: 'The long-term rationale is compelling, yet our Q2 free cash flow target remains tight. What is the payback horizon if we phase deployment?',
      },
      {
        speaker: 'Kore',
        roleVi: 'Giám đốc Dữ liệu (Nữ)',
        voice: 'Kore',
        text: 'If we stage Phase One across Finance and Legal only, upfront capex drops by half and we reach full breakeven within eleven months.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_c1_1_1',
        labelVi: 'Mức giảm thời gian chuẩn bị kiểm toán tuân thủ',
        prefixEn: 'Audit prep reduction:',
        answer: 'sixty percent',
        hintVi: '60% (sixty percent hoặc 60%)',
      },
      {
        id: 'ln_c1_1_2',
        labelVi: 'Thời gian hoàn vốn nếu triển khai Giai đoạn 1 theo lộ trình',
        prefixEn: 'Phased breakeven horizon:',
        answer: 'eleven months',
        hintVi: '11 tháng (eleven months hoặc 11 months)',
      },
    ],
    dictationTask: {
      id: 'ld_c1_1',
      templateEn: 'If we stage Phase One across Finance and Legal only, ___ drops by half.',
      missingPhrase: 'upfront capex',
      hintVi: 'Vốn đầu tư ban đầu (2 từ)',
    },
    mcqTask: {
      id: 'lm_c1_1',
      promptVi: 'Mối bận tâm chính của CFO khi nghe đề xuất ban đầu là gì?',
      questionEn: 'What was the CFO’s primary reservation?',
      options: [
        'Doubting whether compliance audits matter',
        'Protecting Q2 free cash flow targets against large upfront spending',
        'Preferring to hire external auditors indefinitely',
        'Disagreeing with Legal’s data standards',
      ],
      correctIndex: 1,
      explanationVi: 'CFO đồng tình lý lẽ dài hạn nhưng nhấn mạnh mục tiêu dòng tiền tự do Quý 2 còn eo hẹp ("Q2 free cash flow target remains tight").',
    },
  },
  {
    id: 'list_c1_crisis_comms',
    levelId: 'C1',
    scenarioVi: 'Họp khẩn xử lý khủng hoảng truyền thông chuỗi cung ứng',
    titleVi: 'Thống nhất thông điệp điều hành với đối tác chiến lược',
    lines: [
      {
        speaker: 'Charon',
        roleVi: 'Giám đốc Vận hành COO (Nam)',
        voice: 'Charon',
        text: 'Before releasing any public statement on the port strike, let us ensure we do not overpromise delivery dates we cannot substantiate.',
      },
      {
        speaker: 'Zephyr',
        roleVi: 'Giám đốc Truyền thông (Nữ)',
        voice: 'Zephyr',
        text: 'Agreed. Our draft frames the disruption transparently while highlighting the dual-hub contingency routes already activated in Da Nang.',
      },
      {
        speaker: 'Charon',
        roleVi: 'Giám đốc Vận hành COO (Nam)',
        voice: 'Charon',
        text: 'Solid framing. Send the briefing note to tier-one enterprise accounts one hour prior to our press release so they hear it from us directly.',
      },
    ],
    noteTasks: [
      {
        id: 'ln_c1_2_1',
        labelVi: 'Địa điểm đặt trung tâm dự phòng đã kích hoạt',
        prefixEn: 'Contingency hub location:',
        answer: 'Da Nang',
        hintVi: 'Tên thành phố miền Trung',
      },
      {
        id: 'ln_c1_2_2',
        labelVi: 'Khoảng thời gian gửi thư riêng cho khách VIP trước thông cáo báo chí',
        prefixEn: 'Advance notice for tier-one accounts:',
        answer: 'one hour',
        hintVi: '1 giờ (one hour hoặc 1 hour)',
      },
    ],
    dictationTask: {
      id: 'ld_c1_2',
      templateEn: 'Ensure we do not overpromise delivery dates we cannot ___.',
      missingPhrase: 'substantiate',
      hintVi: 'Chứng minh / đảm bảo thực tế được (1 động từ C1)',
    },
    mcqTask: {
      id: 'lm_c1_2',
      promptVi: 'Vì sao COO yêu cầu báo riêng cho khách hàng lớn trước khi ra thông cáo báo chí?',
      questionEn: 'Why does the COO insist on briefing tier-one accounts one hour beforehand?',
      options: [
        'To ask them for extra shipping funds',
        'So key clients learn directly from the company rather than the media',
        'Because Da Nang port refuses press coverage',
        'To delay the press release indefinitely',
      ],
      correctIndex: 1,
      explanationVi: 'COO nói: "so they hear it from us directly" để giữ niềm tin với khách hàng chiến lược.',
    },
  },
];
