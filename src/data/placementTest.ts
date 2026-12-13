import { LevelId, SkillType } from '../types/game';

export interface PlacementQuestion {
  id: string;
  targetLevel: LevelId;
  skill: SkillType;
  promptVi: string;
  questionEn: string;
  audioScript?: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // A1 (2 questions)
  {
    id: 'pl_a1_1',
    targetLevel: 'A1',
    skill: 'vocabulary',
    promptVi: 'Chọn từ đúng để hoàn thành câu giao tiếp ngày đầu đi làm:',
    questionEn: 'Please wear your building ______ inside the office.',
    options: ['badge', 'calendar', 'printer', 'lunch'],
    correctIndex: 0,
    explanationVi: 'Building badge = thẻ nhân viên ra vào tòa nhà.',
  },
  {
    id: 'pl_a1_2',
    targetLevel: 'A1',
    skill: 'writing',
    promptVi: 'Chọn câu đúng ngữ pháp công sở cơ bản:',
    questionEn: 'Which sentence is grammatically correct?',
    options: [
      'Our team meeting is on 2:00 PM at Room B.',
      'Our team meeting is at 2:00 PM in Room B.',
      'Our team meeting are at 2:00 PM in Room B.',
      'Our team meeting at 2:00 PM on Room B.',
    ],
    correctIndex: 1,
    explanationVi: 'Giờ cụ thể dùng giới từ "at" và phòng họp dùng "in Room B".',
  },
  // A2 (2 questions)
  {
    id: 'pl_a2_1',
    targetLevel: 'A2',
    skill: 'listening',
    promptVi: 'Nghe thông báo dời lịch hẹn và chọn khung giờ mới:',
    questionEn: 'When is the interview rescheduled to?',
    audioScript:
      'Hello Anna, our Director has an urgent flight tomorrow. Could we move your interview to Thursday at two PM via Zoom?',
    options: [
      'Wednesday at 10:00 AM',
      'Thursday at 2:00 PM',
      'Friday at 2:00 PM',
      'Tomorrow at 4:00 PM',
    ],
    correctIndex: 1,
    explanationVi: 'Người nói đề nghị chuyển lịch sang "Thursday at two PM".',
  },
  {
    id: 'pl_a2_2',
    targetLevel: 'A2',
    skill: 'reading',
    promptVi: 'Đọc câu thông báo tài chính và chọn ý đúng:',
    questionEn:
      'Notice: "Employees must upload travel receipts within five working days; late paper receipts cannot be reimbursed." What does this mean?',
    options: [
      'Staff can submit paper receipts after one month',
      'Receipts uploaded after 5 working days will not be paid back',
      'Only managers can upload travel receipts',
      'Taxi receipts do not need to be uploaded',
    ],
    correctIndex: 1,
    explanationVi: 'Reimburse = hoàn tiền; nộp quá 5 ngày làm việc sẽ không được thanh toán lại.',
  },
  // B1 (3 questions)
  {
    id: 'pl_b1_1',
    targetLevel: 'B1',
    skill: 'writing',
    promptVi: 'Chọn câu trả lời email đối tác đúng ngữ pháp:',
    questionEn: 'I am looking forward to ______ your feedback by Friday.',
    options: ['receive', 'receiving', 'received', 'be receive'],
    correctIndex: 1,
    explanationVi: 'Cấu trúc "look forward to + V-ing" (mong đợi điều gì).',
  },
  {
    id: 'pl_b1_2',
    targetLevel: 'B1',
    skill: 'listening',
    promptVi: 'Nghe trao đổi ngân sách Marketing & Tài chính và chọn đáp án đúng:',
    questionEn: 'How will the Marketing team stay under the $10,000 budget cap?',
    audioScript:
      'We are capped at ten thousand for Q3 events. If you trim booth decoration costs by two thousand, I can sign off today. — Fair enough, we will reuse last year’s display banners.',
    options: [
      'Cancel the event completely',
      'Cut lead-capture advertising',
      'Reuse display banners from last year',
      'Delay the trade show until Q4',
    ],
    correctIndex: 2,
    explanationVi: 'Trưởng nhóm Marketing quyết định dùng lại banner năm ngoái để tiết kiệm 2.000 đô.',
  },
  {
    id: 'pl_b1_3',
    targetLevel: 'B1',
    skill: 'reading',
    promptVi: 'Đọc trích đoạn email khách hàng và suy luận:',
    questionEn:
      '"Could your team split the order and send 40% via air freight tomorrow while the remaining 60% arrives by sea next week?" Why does the client propose this?',
    options: [
      'Air freight is cheaper than sea freight',
      'They need partial stock urgently so next week’s store launch is not delayed',
      'They want to cancel 60% of the shipment',
      'Their warehouse cannot store 100% of the goods at once',
    ],
    correctIndex: 1,
    explanationVi: 'Tách đơn giao trước 40% giúp họ kịp mở bán chiến dịch vào tuần tới.',
  },
  // B2 (3 questions)
  {
    id: 'pl_b2_1',
    targetLevel: 'B2',
    skill: 'writing',
    promptVi: 'Chọn cách từ chối khéo (Scope Creep) chuẩn văn phong B2:',
    questionEn: 'Which response politely declines an out-of-scope request from a client?',
    options: [
      'No, read the contract again before asking us.',
      'We cannot do free work because we are too busy.',
      'While we see the value in these reports, they fall outside our Phase 1 scope; we would be glad to estimate them for Phase 2.',
      'Despite of your request, we will ignore those reports.',
    ],
    correctIndex: 2,
    explanationVi: 'Nêu thiện chí -> chỉ ra phạm vi Phase 1 -> đề xuất Phase 2 là chuẩn mực đàm phán B2.',
  },
  {
    id: 'pl_b2_2',
    targetLevel: 'B2',
    skill: 'vocabulary',
    promptVi: 'Chọn từ vựng phù hợp trong báo cáo hiệu suất SaaS:',
    questionEn:
      'Investing in dedicated account managers yields stronger ______ than scaling ad spend indiscriminately.',
    options: [
      'unit economics',
      'paper jams',
      'office supplies',
      'visitor books',
    ],
    correctIndex: 0,
    explanationVi: 'Unit economics = hiệu quả kinh tế trên từng đơn vị khách hàng.',
  },
  {
    id: 'pl_b2_3',
    targetLevel: 'B2',
    skill: 'listening',
    promptVi: 'Nghe cuộc họp rút kinh nghiệm sự cố kỹ thuật (Post-mortem):',
    questionEn: 'What delayed the recovery by ten minutes?',
    audioScript:
      'Alerting fired within ninety seconds, but waiting for manual sign-off delayed rollback by ten minutes. Going forward, we are enabling auto-rollback.',
    options: [
      'Alerts did not trigger at all',
      'Waiting for manual approval before executing rollback',
      'The engineering team was on holiday',
      'Flash-sale traffic continued growing',
    ],
    correctIndex: 1,
    explanationVi: 'Cảnh báo chạy sau 90 giây nhưng phải chờ duyệt thủ công ("manual sign-off") gây trễ 10 phút.',
  },
  // C1 (2 questions)
  {
    id: 'pl_c1_1',
    targetLevel: 'C1',
    skill: 'writing',
    promptVi: 'Chọn câu viết chuẩn đảo ngữ điều hành C1:',
    questionEn: 'Which sentence is grammatically accurate and natural for an executive brief?',
    options: [
      'Not only the retention team reduced churn, but also grew revenue.',
      'Not only did the retention team reduce churn, but they also drove expansion revenue.',
      'Should you need further logs, please contact with our lead.',
      'Although capex is tight, but we must invest immediately.',
    ],
    correctIndex: 1,
    explanationVi: '"Not only" đầu câu bắt buộc đảo ngữ "Not only did the retention team reduce...".',
  },
  {
    id: 'pl_c1_2',
    targetLevel: 'C1',
    skill: 'reading',
    promptVi: 'Đọc điều khoản hợp đồng đám mây và chọn đánh giá đúng:',
    questionEn:
      '"Section 9.4 permits unilateral modification of sub-processor lists with only 7 days’ notice." What risk does Legal highlight?',
    options: [
      'Seven days is insufficient to conduct security due diligence or exit penalty-free',
      'Sub-processors charge extra fees every seven days',
      'Seven days is too long for email delivery',
      'The clause permanently bans any sub-processors',
    ],
    correctIndex: 0,
    explanationVi: 'Thông báo đơn phương 7 ngày không đủ thời gian thẩm định bảo mật hoặc chấm dứt hợp đồng không bị phạt.',
  },
];

export interface PlacementEvalSummary {
  recommendedLevel: LevelId;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  strongSkills: SkillType[];
  weakSkills: SkillType[];
}

export function evaluatePlacementAnswers(
  answers: Record<string, number>
): PlacementEvalSummary {
  let correctCount = 0;
  const byLevel: Record<LevelId, { ok: number; total: number }> = {
    A1: { ok: 0, total: 0 },
    A2: { ok: 0, total: 0 },
    B1: { ok: 0, total: 0 },
    B2: { ok: 0, total: 0 },
    C1: { ok: 0, total: 0 },
  };
  const bySkill: Record<SkillType, { ok: number; total: number }> = {
    vocabulary: { ok: 0, total: 0 },
    listening: { ok: 0, total: 0 },
    speaking: { ok: 0, total: 0 },
    reading: { ok: 0, total: 0 },
    writing: { ok: 0, total: 0 },
  };

  PLACEMENT_QUESTIONS.forEach((q) => {
    const ok = answers[q.id] === q.correctIndex;
    byLevel[q.targetLevel].total += 1;
    bySkill[q.skill].total += 1;
    if (ok) {
      correctCount += 1;
      byLevel[q.targetLevel].ok += 1;
      bySkill[q.skill].ok += 1;
    }
  });

  const totalCount = PLACEMENT_QUESTIONS.length;
  const scorePercent = Math.round((correctCount / totalCount) * 100);

  // Sequential mastery threshold: advance recommended level only when earlier tiers pass
  let recommendedLevel: LevelId = 'A1';
  if (byLevel.A1.ok >= 2 && scorePercent >= 30) {
    recommendedLevel = 'A2';
  }
  if (recommendedLevel === 'A2' && byLevel.A2.ok >= 2 && scorePercent >= 50) {
    recommendedLevel = 'B1';
  }
  if (recommendedLevel === 'B1' && byLevel.B1.ok >= 2 && scorePercent >= 67) {
    recommendedLevel = 'B2';
  }
  if (recommendedLevel === 'B2' && byLevel.B2.ok >= 2 && byLevel.C1.ok >= 2 && scorePercent >= 85) {
    recommendedLevel = 'C1';
  }

  const evaluatedSkills = (['vocabulary', 'listening', 'reading', 'writing'] as SkillType[]).filter(
    (sk) => bySkill[sk].total > 0
  );
  const strongSkills = evaluatedSkills.filter(
    (sk) => bySkill[sk].ok / bySkill[sk].total >= 0.65
  );
  const weakSkills = evaluatedSkills.filter(
    (sk) => bySkill[sk].ok / bySkill[sk].total < 0.65
  );

  return {
    recommendedLevel,
    scorePercent,
    correctCount,
    totalCount,
    strongSkills,
    weakSkills,
  };
}
