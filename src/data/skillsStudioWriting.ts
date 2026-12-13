import { LevelId } from '../types/game';

export interface WritingComposerTask {
  scenarioVi: string;
  recipientEn: string;
  toneVi: string;
  minWords: number;
  requiredKeywords: string[];
  structureFrame: {
    opening: string;
    body: string;
    closing: string;
  };
  tipsVi: string;
  modelAnswer: string;
}

export interface RegisterUpgradeTask {
  casualEn: string;
  contextVi: string;
  targetMarkers: string[];
  modelPoliteEn: string;
  explanationVi: string;
}

export interface ErrorCorrectionTask {
  faultyEn: string;
  contextVi: string;
  correctedKeywords: string[];
  modelFixedEn: string;
  explanationVi: string;
}

export interface WritingStudioLab {
  id: string;
  levelId: LevelId;
  titleVi: string;
  composer: WritingComposerTask;
  registerUpgrade: RegisterUpgradeTask;
  errorFix: ErrorCorrectionTask;
}

export const WRITING_STUDIO_LABS: WritingStudioLab[] = [
  // ================= A1 =================
  {
    id: 'write_a1_sick_leave',
    levelId: 'A1',
    titleVi: 'Viết email xin nghỉ ốm 1 ngày & bàn giao việc',
    composer: {
      scenarioVi: 'Sáng nay bạn bị sốt nhẹ không thể đến công ty. Hãy viết email ngắn cho quản lý (Ms. Sarah) xin nghỉ 1 ngày và báo đã gửi file báo cáo qua email.',
      recipientEn: 'sarah.lead@brightoffice.vn',
      toneVi: 'Ngắn gọn, lịch sự, rõ ngày nghỉ',
      minWords: 28,
      requiredKeywords: ['fever', 'today', 'report', 'email'],
      structureFrame: {
        opening: 'Dear Ms. Sarah, / I am writing to inform you that...',
        body: 'I have a fever today and cannot come to the office. I already sent the weekly report by email.',
        closing: 'Thank you for your understanding. / Best regards, [Your Name]',
      },
      tipsVi: 'Nhắc đủ 4 ý: chào sếp, lý do (fever today), tình trạng công việc (report sent by email), và lời cảm ơn.',
      modelAnswer:
        'Dear Ms. Sarah, I have a fever today, so I would like to take one day of sick leave. I already finished the weekly report and sent it to your email. Thank you for your understanding. Best regards, Linh.',
    },
    registerUpgrade: {
      casualEn: 'Hey, I am sick today. I do not come to work.',
      contextVi: 'Nâng cấp câu chat quá cộc lốc thành lời nhắn chuyên nghiệp gửi quản lý:',
      targetMarkers: ['unable', 'today', 'office'],
      modelPoliteEn: 'Good morning, I am unwell today and will be unable to come to the office.',
      explanationVi: 'Thay "I do not come" bằng "will be unable to come" / "would like to take sick leave" giúp câu trang trọng và đúng ngữ pháp.',
    },
    errorFix: {
      faultyEn: 'I very tired today because I have headache, so I no go office.',
      contextVi: 'Sửa lỗi thiếu động từ to-be, thiếu mạo từ "a" trước headache và lỗi phủ định "no go":',
      correctedKeywords: ['am', 'a headache', 'cannot'],
      modelFixedEn: 'I am very tired today because I have a headache, so I cannot go to the office.',
      explanationVi: 'Tính từ tired cần "am" ("I am tired"), "headache" cần mạo từ "a headache", và dùng "cannot go to the office" thay cho "no go".',
    },
  },
  {
    id: 'write_a1_meeting_confirm',
    levelId: 'A1',
    titleVi: 'Xác nhận lịch họp & gửi tài liệu chuẩn bị',
    composer: {
      scenarioVi: 'Trưởng nhóm David mời bạn họp lúc 2:00 PM tại Phòng B. Hãy trả lời xác nhận tham gia đúng giờ và đính kèm slide thuyết trình.',
      recipientEn: 'david.team@brightoffice.vn',
      toneVi: 'Thân thiện, đúng mực công sở',
      minWords: 26,
      requiredKeywords: ['confirm', '2:00', 'Room B', 'attached'],
      structureFrame: {
        opening: 'Hi David, / Thank you for the invitation.',
        body: 'I am writing to confirm that I will join the meeting at 2:00 PM in Room B. Please find my slides attached.',
        closing: 'See you later. / Best regards, [Your Name]',
      },
      tipsVi: 'Dùng cấu trúc "confirm that..." và "Please find ... attached" rất phổ biến trong email văn phòng.',
      modelAnswer:
        'Hi David, thank you for your email. I would like to confirm that I will attend our meeting at 2:00 PM in Room B. Please find my presentation slides attached. Best regards, Minh.',
    },
    registerUpgrade: {
      casualEn: 'Ok I come at 2pm. Here is my file.',
      contextVi: 'Chuyển câu trả lời quá suồng sã sang mẫu phản hồi email chuẩn:',
      targetMarkers: ['confirm', '2:00', 'attached'],
      modelPoliteEn: 'Thank you for the invite. I confirm my attendance at 2:00 PM, and my file is attached.',
      explanationVi: 'Dùng "confirm my attendance" và "is attached" thay cho "Ok I come / Here is".',
    },
    errorFix: {
      faultyEn: 'I will join the meeting on 2:00 PM at Room B tomorrow morning.',
      contextVi: 'Sửa lỗi giới từ chỉ giờ ("on 2:00 PM" -> "at 2:00 PM") và địa điểm phòng ("in Room B"):',
      correctedKeywords: ['at 2:00', 'in Room B'],
      modelFixedEn: 'I will join the meeting at 2:00 PM in Room B tomorrow.',
      explanationVi: 'Giờ cụ thể luôn dùng giới từ "at" (at 2:00 PM) và không nói "PM" đi kèm "morning".',
    },
  },

  // ================= A2 =================
  {
    id: 'write_a2_order_followup',
    levelId: 'A2',
    titleVi: 'Hỏi tiến độ giao hàng từ nhà cung cấp',
    composer: {
      scenarioVi: 'Đơn hàng văn phòng phẩm (#PO-402) hẹn giao hôm qua nhưng vẫn chưa tới. Viết email hỏi nhà cung cấp (Mr. Kevin) cập nhật tình trạng và ngày giao mới.',
      recipientEn: 'kevin@suppliespro.com',
      toneVi: 'Lịch sự nhưng rõ ràng về mốc thời gian',
      minWords: 34,
      requiredKeywords: ['order', 'delivery', 'update', 'when'],
      structureFrame: {
        opening: 'Dear Mr. Kevin, / I hope you are doing well.',
        body: 'I am following up on our stationery order #PO-402. Could you please share an update on the delivery and let us know when it will arrive?',
        closing: 'Thank you for your quick help. / Sincerely, [Your Name]',
      },
      tipsVi: 'Dùng cụm "following up on..." và câu hỏi lịch sự "Could you please let us know when...".',
      modelAnswer:
        'Dear Mr. Kevin, I hope you are doing well. I am following up on order #PO-402, which was scheduled for yesterday. Could you please send an update on the delivery status and let us know when it will arrive? Thank you, Huy.',
    },
    registerUpgrade: {
      casualEn: 'Where is our order? You are late already!',
      contextVi: 'Nâng cấp câu hỏi gắt gỏng thành email hỏi tiến độ chuyên nghiệp:',
      targetMarkers: ['following up', 'status', 'when'],
      modelPoliteEn: 'I am following up on our order. Could you please check the delivery status and confirm when it will arrive?',
      explanationVi: 'Tránh trách móc trực diện "You are late!"; hãy hỏi trạng thái và ngày dự kiến để giữ quan hệ đối tác.',
    },
    errorFix: {
      faultyEn: 'Could you please tell me when will the package arrive to our office?',
      contextVi: 'Sửa lỗi đảo ngữ trong câu hỏi gián tiếp ("when will the package" -> "when the package will") và bỏ "to" trước arrive:',
      correctedKeywords: ['the package will', 'at our office'],
      modelFixedEn: 'Could you please tell me when the package will arrive at our office?',
      explanationVi: 'Sau "tell me when...", giữ trật tự Chủ ngữ + Động từ ("when the package will arrive"), và dùng "arrive at" thay vì "arrive to".',
    },
  },
  {
    id: 'write_a2_reschedule_meeting',
    levelId: 'A2',
    titleVi: 'Xin dời lịch họp sang chiều thứ Năm',
    composer: {
      scenarioVi: 'Bạn có lịch khám đột xuất vào sáng mai nên không kịp họp lúc 10:00 AM với chị Anna. Hãy viết tin nhắn/email xin lỗi và đề xuất chuyển sang 3:00 PM thứ Năm.',
      recipientEn: 'anna.pm@brightoffice.vn',
      toneVi: 'Thành khẩn, chủ động đề xuất giờ thay thế',
      minWords: 32,
      requiredKeywords: ['apologize', 'reschedule', 'Thursday', '3:00'],
      structureFrame: {
        opening: 'Hi Anna, / I apologize for the short notice.',
        body: 'Unfortunately, I have an unexpected appointment tomorrow morning. Could we reschedule our meeting to Thursday at 3:00 PM?',
        closing: 'Please let me know if that works for you. / Best, [Your Name]',
      },
      tipsVi: 'Khi xin đổi lịch, luôn xin lỗi vì báo gấp ("for the short notice") và đưa sẵn khung giờ mới.',
      modelAnswer:
        'Hi Anna, I apologize for the short notice, but I have an urgent appointment tomorrow morning. Could we reschedule our check-in to Thursday at 3:00 PM? Please let me know if this time works for you. Best regards, Trang.',
    },
    registerUpgrade: {
      casualEn: 'Sorry I cannot meet tomorrow. Let us do Thursday 3pm.',
      contextVi: 'Viết lại câu xin đổi lịch cho lịch sự và chuyên nghiệp hơn:',
      targetMarkers: ['apologize', 'reschedule', 'work'],
      modelPoliteEn: 'I apologize for the inconvenience. Would it be possible to reschedule to Thursday at 3:00 PM if that works for you?',
      explanationVi: 'Thêm "Would it be possible to reschedule..." và hỏi lại sự thuận tiện ("if that works for you").',
    },
    errorFix: {
      faultyEn: 'I very sorry because I must go to hospital tomorrow morning, can we change meeting?',
      contextVi: 'Sửa lỗi thiếu "am", dùng "because" không tự nhiên bằng xin lỗi + đề nghị, và thiếu mạo từ "the":',
      correctedKeywords: ['am', 'the meeting'],
      modelFixedEn: 'I am very sorry that I have a medical appointment tomorrow morning. Could we reschedule the meeting?',
      explanationVi: 'Phải có động từ to-be "I am sorry" và mạo từ trước danh từ đếm được số ít ("the meeting").',
    },
  },

  // ================= B1 =================
  {
    id: 'write_b1_project_delay_alert',
    levelId: 'B1',
    titleVi: 'Báo cáo rủi ro trễ tiến độ & Đề xuất phương án bù',
    composer: {
      scenarioVi: 'API thanh toán của đối tác phản hồi chậm khiến tính năng xuất hóa đơn có nguy cơ trễ 2 ngày. Hãy báo cho Giám đốc sản phẩm (Ms. Rachel) nguyên nhân, mức ảnh hưởng và giải pháp khắc phục.',
      recipientEn: 'rachel.product@brightoffice.vn',
      toneVi: 'Minh bạch, chủ động giải pháp (solution-oriented)',
      minWords: 45,
      requiredKeywords: ['delay', 'impact', 'solution', 'Friday'],
      structureFrame: {
        opening: 'Hi Rachel, / I am writing to share an early update on the invoice export timeline.',
        body: 'Due to slower responses from the partner payment API, we expect a two-day delay. To minimize the impact, our solution is to test with mock data first and release the final patch by Friday.',
        closing: 'I will keep you posted daily. / Best regards, [Your Name]',
      },
      tipsVi: 'Sếp luôn đánh giá cao việc báo sớm + đi kèm phương án giảm thiểu rủi ro thay vì chỉ báo lỗi.',
      modelAnswer:
        'Hi Rachel, I am writing to flag a potential two-day delay on the invoice feature because the partner API is returning slow responses. To limit the impact on QA, our solution is to run staging checks using sample data today and deliver the final release by Friday afternoon. Best regards, Tuan.',
    },
    registerUpgrade: {
      casualEn: 'The partner API is broken so we will be late two days. Nothing we can do.',
      contextVi: 'Chuyển báo cáo tiêu cực thành thông điệp chuyên nghiệp hướng tới giải pháp:',
      targetMarkers: ['due to', 'mitigate', 'target'],
      modelPoliteEn: 'Due to third-party API instability, we anticipate a two-day slip. To mitigate this, we target completing QA prep in parallel.',
      explanationVi: 'Dùng "Due to...", "anticipate a two-day slip" và "To mitigate this..." thể hiện bản lĩnh quản lý rủi ro B1-B2.',
    },
    errorFix: {
      faultyEn: 'Although the partner API was slow, but our team still finished the test cases on time.',
      contextVi: 'Sửa lỗi sai kinh điển của người Việt: dùng cả "Although" và "but" trong cùng một câu:',
      correctedKeywords: ['Although', 'our team'],
      modelFixedEn: 'Although the partner API was slow, our team still finished the test cases on time.',
      explanationVi: 'Trong tiếng Anh, đã dùng "Although / Even though" thì tuyệt đối KHÔNG dùng thêm "but" ở vế sau.',
    },
  },
  {
    id: 'write_b1_client_feedback_summary',
    levelId: 'B1',
    titleVi: 'Tổng kết biên bản họp & Phân công hành động với khách hàng',
    composer: {
      scenarioVi: 'Sau buổi họp kick-off với đối tác Nordic Retail, hãy viết email tóm tắt 2 việc cần làm, người phụ trách và hạn chót (deadline) trước thứ Sáu.',
      recipientEn: 'team@nordicretail.com',
      toneVi: 'Rõ ràng, mạch lạc, định hướng hành động',
      minWords: 45,
      requiredKeywords: ['thank you', 'summary', 'action', 'deadline'],
      structureFrame: {
        opening: 'Dear Nordic Retail team, / Thank you for a productive kick-off meeting today.',
        body: 'Here is a brief summary of our next steps: Action 1 is finalizing the product list (Owner: Linh, deadline: Wednesday). Action 2 is sharing brand assets by Friday.',
        closing: 'Please let us know if anything needs adjustment. / Best regards, [Your Name]',
      },
      tipsVi: 'Email recap họp cần nêu rõ: Ai làm gì (Owner) và Bao giờ xong (Deadline).',
      modelAnswer:
        'Dear Nordic Retail team, thank you for joining today’s kick-off call. Below is a quick summary of our agreed action items: first, Linh will confirm the packaging specs with a deadline of Wednesday; second, your team will share the final logo files by Friday. Best regards, Huy.',
    },
    registerUpgrade: {
      casualEn: 'Thanks for the talk. Remember to send logos on Friday!',
      contextVi: 'Nâng cấp lời nhắc khách hàng gửi tài liệu thành văn phong lịch sự, khéo léo:',
      targetMarkers: ['recap', 'kindly', 'by Friday'],
      modelPoliteEn: 'Thank you for a great session. As a quick recap, could you kindly share the logo assets by Friday so we stay on schedule?',
      explanationVi: 'Thay mệnh lệnh "Remember to..." bằng "could you kindly... so we stay on schedule?".',
    },
    errorFix: {
      faultyEn: 'I am look forward to receive your feedback before Friday afternoon.',
      contextVi: 'Sửa lỗi cấu trúc kinh điển "look forward to + V-ing":',
      correctedKeywords: ['looking forward to receiving'],
      modelFixedEn: 'I am looking forward to receiving your feedback before Friday afternoon.',
      explanationVi: '"to" trong "look forward to" là giới từ, nên động từ theo sau bắt buộc chia V-ing ("receiving").',
    },
  },

  // ================= B2 =================
  {
    id: 'write_b2_pushback_scope',
    levelId: 'B2',
    titleVi: 'Từ chối khéo yêu cầu phát sinh ngoài phạm vi (Scope Creep)',
    composer: {
      scenarioVi: 'Khách hàng yêu cầu làm thêm 3 báo cáo tùy chỉnh miễn phí sát ngày nghiệm thu. Hãy từ chối khéo dựa trên phạm vi hợp đồng hiện tại, nhưng vẫn giữ thiện chí bằng cách đề xuất đưa vào Giai đoạn 2.',
      recipientEn: 'client.director@partner.io',
      toneVi: 'Ngoại giao, kiên định ranh giới hợp đồng, giữ quan hệ',
      minWords: 55,
      requiredKeywords: ['appreciate', 'scope', 'Phase 2', 'estimate'],
      structureFrame: {
        opening: 'Dear Alex, / Thank you for sharing your ideas on the additional custom reports.',
        body: 'We appreciate how valuable these views are. However, adding them now falls outside our current project scope and could risk next week’s launch. We would be glad to include them in Phase 2 and prepare a separate estimate.',
        closing: 'Let us align on this during Thursday’s sync. / Warm regards, [Your Name]',
      },
      tipsVi: 'Công thức từ chối khéo B2: Ghi nhận giá trị ("appreciate") -> Nêu ranh giới & rủi ro ("outside current scope") -> Đề xuất phương án thay thế ("Phase 2 + estimate").',
      modelAnswer:
        'Dear Alex, thank you for highlighting the need for three additional custom reports. While we appreciate their value for your executive reviews, building them now falls outside our agreed Phase 1 scope and would jeopardize our Tuesday go-live. Instead, we can prioritize them for Phase 2 and send over a timeline and cost estimate tomorrow. Best regards, Minh.',
    },
    registerUpgrade: {
      casualEn: 'No, that is not in the contract. You have to pay extra if you want it.',
      contextVi: 'Biến câu từ chối thẳng thừng thành văn phong ngoại giao B2:',
      targetMarkers: ['outside', 'scope', 'pleased to'],
      modelPoliteEn: 'While this request falls outside the current scope, we would be pleased to scope it as an add-on once Phase 1 goes live.',
      explanationVi: 'Dùng "While this falls outside..." và "we would be pleased to..." giữ sự tôn trọng tối đa cho khách hàng.',
    },
    errorFix: {
      faultyEn: 'We suggested you to launch Phase 1 first before adding new custom reports.',
      contextVi: 'Sửa lỗi sai cấu trúc động từ "suggest" (không dùng suggest + sb + to V):',
      correctedKeywords: ['suggest', 'launching'],
      modelFixedEn: 'We suggest launching Phase 1 first before adding new custom reports.',
      explanationVi: 'Động từ "suggest" đi với V-ing ("suggest launching") hoặc mệnh đề "suggest that you launch", không dùng "suggest someone to do".',
    },
  },
  {
    id: 'write_b2_cross_team_alignment',
    levelId: 'B2',
    titleVi: 'Đề xuất điều chỉnh quy trình liên phòng ban',
    composer: {
      scenarioVi: 'Đội Sales hay chốt yêu cầu gấp mà chưa qua Product kiểm tra khả thi. Viết email đề xuất buổi họp đồng bộ 30 phút hàng tuần và một biểu mẫu tiếp nhận chung.',
      recipientEn: 'sales-leads@brightoffice.vn',
      toneVi: 'Hợp tác, khách quan, tập trung quy trình chung',
      minWords: 55,
      requiredKeywords: ['collaboration', 'process', 'intake', 'propose'],
      structureFrame: {
        opening: 'Hi Sales team, / Thanks for driving strong enterprise pipeline this quarter.',
        body: 'To strengthen collaboration and avoid last-minute surprises, I propose introducing a shared intake form and a 30-minute weekly review process before committing delivery dates.',
        closing: 'Looking forward to your thoughts on this streamlined workflow. / Best, [Your Name]',
      },
      tipsVi: 'Khen đóng góp trước ("strong pipeline") rồi mới đề xuất cải tiến quy trình ("propose introducing...").',
      modelAnswer:
        'Hi Sales team, thank you for building such strong client momentum this quarter. To strengthen cross-team collaboration and ensure realistic timelines, I would like to propose a lightweight intake process: a brief feasibility form reviewed during a 30-minute Tuesday sync before final quotes go out. Please share any feedback before we pilot this next week. Best, An.',
    },
    registerUpgrade: {
      casualEn: 'Sales keeps promising things without asking Product, so we get stressed.',
      contextVi: 'Diễn đạt vấn đề phối hợp một cách khách quan, không đổ lỗi cá nhân:',
      targetMarkers: ['visibility', 'alignment', 'prior to'],
      modelPoliteEn: 'Improving early visibility and cross-team alignment prior to client commitments will help both teams deliver smoothly.',
      explanationVi: 'Tập trung vào hệ thống ("early visibility", "alignment") thay vì chỉ trích bộ phận khác.',
    },
    errorFix: {
      faultyEn: 'Despite of the tight deadline, both teams worked effectively together.',
      contextVi: 'Sửa lỗi thừa giới từ "of" sau "Despite":',
      correctedKeywords: ['Despite the tight'],
      modelFixedEn: 'Despite the tight deadline, both teams worked effectively together.',
      explanationVi: 'Chỉ dùng "Despite + Noun" hoặc "In spite of + Noun", không bao giờ ghép "Despite of".',
    },
  },

  // ================= C1 =================
  {
    id: 'write_c1_executive_brief',
    levelId: 'C1',
    titleVi: 'Viết Executive Summary kiến nghị tái phân bổ ngân sách Q4',
    composer: {
      scenarioVi: 'Viết bản tóm tắt điều hành (Executive Brief) gửi Ban giám đốc kiến nghị chuyển 20% ngân sách quảng cáo đại trà sang chương trình giữ chân khách hàng lớn, dựa trên tỷ lệ ROI cao hơn.',
      recipientEn: 'exec-board@brightoffice.vn',
      toneVi: 'Súc tích, chiến lược, dựa trên dữ liệu tài chính (C1)',
      minWords: 65,
      requiredKeywords: ['recommend', 'reallocate', 'retention', 'ROI'],
      structureFrame: {
        opening: 'Executive Summary: Following Q3 unit-economics review, I recommend a targeted Q4 budget shift.',
        body: 'Specifically, we propose to reallocate 20% of broad paid-media spend into enterprise retention initiatives, which currently yield 2.4x higher ROI and shorten payback periods.',
        closing: 'Pending Board endorsement, we will phase this transition effective November 1. / Respectfully, [Your Name]',
      },
      tipsVi: 'Cấp lãnh đạo đọc lướt rất nhanh: đưa kết luận/khuyến nghị lên câu đầu tiên (Bottom Line Up Front), sau đó chứng minh bằng số liệu.',
      modelAnswer:
        'Executive Summary: Based on Q3 commercial performance, I recommend that we reallocate 20% of broad acquisition spend toward enterprise retention programs in Q4. Retention initiatives delivered 2.4x stronger ROI and compressed sales cycles by three weeks. Pending Board approval on Friday, Finance and CS will execute the transition while safeguarding core pipeline velocity. Respectfully, Quang.',
    },
    registerUpgrade: {
      casualEn: 'I think we should spend less on ads and more on keeping big customers because it makes more money.',
      contextVi: 'Nâng cấp nhận định thông thường lên văn phong báo cáo Ban điều hành C1:',
      targetMarkers: ['reallocate', 'yield', 'unit economics'],
      modelPoliteEn: 'Reallocating capital from broad acquisition toward enterprise retention is projected to yield superior unit economics.',
      explanationVi: 'Sử dụng cụm động từ chính xác ("Reallocating capital", "projected to yield", "unit economics") tạo độ tin cậy cấp điều hành.',
    },
    errorFix: {
      faultyEn: 'Not only the retention team reduced churn, but they also increased expansion revenue.',
      contextVi: 'Sửa lỗi đảo ngữ bắt buộc khi "Not only" đứng đầu câu:',
      correctedKeywords: ['Not only did'],
      modelFixedEn: 'Not only did the retention team reduce churn, but they also increased expansion revenue.',
      explanationVi: 'Khi cấu trúc nhấn mạnh "Not only" đứng đầu câu, vế đầu phải đảo trợ động từ lên trước chủ ngữ ("Not only did the retention team reduce...").',
    },
  },
  {
    id: 'write_c1_stakeholder_escalation',
    levelId: 'C1',
    titleVi: 'Thư leo thang xử lý vi phạm SLA nghiêm trọng với đối tác cấp cao',
    composer: {
      scenarioVi: 'Hệ thống đám mây của nhà cung cấp gián đoạn 3 lần trong tháng, vượt ngưỡng cam kết SLA 99.9%. Viết thư chính thức gửi Phó Chủ tịch Đối tác yêu cầu điều tra nguyên nhân gốc rễ (RCA) và gói bù đắp hợp đồng.',
      recipientEn: 'vp.partnerships@apexcloud.io',
      toneVi: 'Nghiêm nghị, chuẩn mực pháp lý-thương mại, đòi hỏi cam kết cụ thể',
      minWords: 65,
      requiredKeywords: ['breach', 'SLA', 'root-cause', 'remediation'],
      structureFrame: {
        opening: 'Dear Mr. Henderson, / I am escalating three recurring service outages that resulted in a formal breach of our 99.9% SLA threshold.',
        body: 'Given the disruption to our client operations, we require a formal root-cause analysis (RCA) within five business days alongside a concrete remediation plan and contractual service credits.',
        closing: 'Let us schedule an executive review early next week. / Sincerely, [Your Name]',
      },
      tipsVi: 'Trong thư escalation C1, cần tách rõ dữ kiện vi phạm ("recurring outages", "breach") và 2 yêu cầu có hạn chót rõ ràng (RCA + Remediation/Credits).',
      modelAnswer:
        'Dear Mr. Henderson, I am writing to formally escalate three service interruptions this month, which constitute a material breach of the 99.9% uptime SLA in our Master Services Agreement. To restore confidence, we require a comprehensive root-cause analysis within five business days, followed by an engineering remediation roadmap and applicable service credits. Please confirm availability for an executive call Tuesday morning. Sincerely, Linh Tran.',
    },
    registerUpgrade: {
      casualEn: 'Your server crashed three times! Fix it fast and give us a refund or we quit.',
      contextVi: 'Nâng tầm lời phàn nàn cảm tính thành thư escalation thương mại C1:',
      targetMarkers: ['escalate', 'remediation', 'accordance'],
      modelPoliteEn: 'We must escalate these recurring outages and request a formal remediation plan plus service credits in accordance with our SLA.',
      explanationVi: 'Thể hiện vị thế thương lượng ngang hàng thông qua viện dẫn điều khoản ("in accordance with our SLA") và giải pháp khắc phục ("remediation plan").',
    },
    errorFix: {
      faultyEn: 'Should you need further logs, please do not hesitate to contact with our engineering lead.',
      contextVi: 'Sửa lỗi thừa giới từ "with" sau ngoại động từ "contact":',
      correctedKeywords: ['contact our'],
      modelFixedEn: 'Should you need further logs, please do not hesitate to contact our engineering lead.',
      explanationVi: '"Contact" là ngoại động từ đi thẳng với tân ngữ ("contact our engineering lead"), không dùng "contact with".',
    },
  },
];
