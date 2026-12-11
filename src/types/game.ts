export type GameThemeId = 'game_lobby' | 'arcade' | 'pixel_rpg' | 'tabletop' | 'night_study';

export type GameScreen =
  | 'TITLE_MENU'
  | 'CAREER_MAP'
  | 'VOCAB_DECK'
  | 'VOCAB_ARENA'
  | 'OXFORD_LIBRARY'
  | 'SHADOWING_STUDIO'
  | 'DUCK_SHOP'
  | 'PLAYING'
  | 'ROUND_SUMMARY';

export type OfficeTopicId =
  | 'office_communication'
  | 'office_management'
  | 'office_hr'
  | 'office_business'
  | 'office_tech'
  | 'office_docs'
  | 'office_time_travel'
  | 'office_daily_life'
  | 'office_society_law'
  | 'office_grammar_core';

export type VocabMiniGameId =
  | 'memory_match'
  | 'word_scramble'
  | 'speed_sorting'
  | 'boss_fight'
  | 'mini_crossword';

export type SkillType =
  | 'vocabulary'
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'writing';

export type LevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type VisualIconKey =
  | 'handshake'
  | 'coffee'
  | 'calendar'
  | 'mail'
  | 'chart'
  | 'mic'
  | 'briefcase'
  | 'contract'
  | 'globe'
  | 'shield'
  | 'clock'
  | 'target';

export interface VocabItem {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  tipVi: string;
  visualKey: VisualIconKey;
  imageUrl?: string;
  cefrLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  officeCategory?: OfficeTopicId;
}

export type QuestionKind =
  | 'mcq'
  | 'listening_mcq'
  | 'listening_dictation'
  | 'speaking_roleplay'
  | 'reading_memo'
  | 'writing_forge';

export interface GlossaryTerm {
  term: string;
  meaningVi: string;
  ipa: string;
}

export interface QuestionItem {
  id: string;
  skill: SkillType;
  kind: QuestionKind;
  promptVi: string;
  imageUrl?: string;
  visualKey?: VisualIconKey;
  visualWord?: string;
  // For MCQ, Listening MCQ, Reading Memo
  questionEn?: string;
  options?: string[];
  correctIndex?: number;
  // For Listening
  audioScript?: string;
  speakerRole?: string;
  // For Listening Dictation
  dictationTemplate?: string; // e.g. "Please ___ the ___ by Friday."
  dictationBlanks?: string[];
  dictationBank?: string[];
  // For Speaking Roleplay
  scenarioVi?: string;
  targetPhrase?: string;
  pronunciationTipVi?: string;
  // For Reading Memo
  documentTitle?: string;
  documentSender?: string;
  documentBody?: string;
  glossary?: GlossaryTerm[];
  // For Writing Forge
  writingPromptVi?: string;
  targetSentence?: string;
  wordTiles?: string[];
  // Shared Explanation
  explanationVi: string;
}

export interface TopicModule {
  id: string;
  levelId: LevelId;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  roleTitleVi: string;
  imageUrl: string;
  vocab: VocabItem[];
  exercises: Record<SkillType, QuestionItem[]>;
}

export interface LevelMeta {
  id: LevelId;
  order: number;
  nameEn: string;
  nameVi: string;
  rankVi: string;
  descriptionVi: string;
  accentHex: string;
}

export interface PeriodicTest {
  id: string;
  levelId: LevelId;
  titleVi: string;
  subtitleVi: string;
  passingScore: number; // percentage e.g. 70
  timeLimitSec: number;
  questions: QuestionItem[];
}

export interface TestAttempt {
  id: string;
  testId: string;
  levelId: LevelId;
  dateIso: string;
  scorePercent: number;
  passed: boolean;
  xpEarned: number;
  skillBreakdown: Record<SkillType, { correct: number; total: number }>;
}

export interface ModuleProgress {
  completedSkills: SkillType[];
  bestScores: Partial<Record<SkillType, number>>;
}

export type DailyMissionCategory =
  | 'skill_session'
  | 'vocab_master'
  | 'daily_xp'
  | 'high_accuracy'
  | 'periodic_test';

export interface DailyMission {
  id: string;
  titleVi: string;
  category: DailyMissionCategory;
  skill?: SkillType;
  minAccuracy?: number;
  target: number;
  progress: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DailyMissionState {
  dateIso: string;
  missions: DailyMission[];
}

export interface VocabSrsEntry {
  box: number; // 1 (new/weak) .. 4 (mastered)
  mistakes: number;
  correctStreak: number;
  lastReviewedIso: string;
  nextReviewIso?: string;
}

export interface CustomVocabDeck {
  id: string;
  titleVi: string;
  createdAtIso: string;
  vocab: VocabItem[];
}

export type DuckShopCategory = 'booster' | 'accessory' | 'title' | 'frame';

export type CosmeticSlot = 'hat' | 'neck' | 'title' | 'frame';

export interface DuckShopItem {
  id: string;
  category: DuckShopCategory;
  nameVi: string;
  taglineVi: string;
  descriptionVi: string;
  price: number;
  consumable?: boolean;
  maxStack?: number;
  slot?: CosmeticSlot;
  titleLabelVi?: string;
  badgeColor: string;
  accentHex: string;
  recommended?: boolean;
}

export interface EquippedCosmetics {
  hatId?: string;
  neckId?: string;
  titleId?: string;
  frameId?: string;
}

export interface ActiveBoosts {
  xpBoostSessions: number;
  extraHeartSessions: number;
  missionBonusClaims: number;
}

export interface PlayerProgress {
  xp: number;
  duckCoins?: number;
  xpCoinRemainder?: number;
  ownedItemIds?: string[];
  itemCounts?: Record<string, number>;
  equippedCosmetics?: EquippedCosmetics;
  activeBoosts?: ActiveBoosts;
  streakDays: number;
  longestStreakDays?: number;
  lastPlayedDate: string; // YYYY-MM-DD of last completed lesson, '' if none
  lastDailyResetDate?: string; // YYYY-MM-DD of last daily XP reset
  completedDates?: string[]; // YYYY-MM-DD dates with >= 1 completed lesson
  dailyXp: number;
  dailyGoalXp: number;
  dailyMissions?: DailyMissionState;
  unlockedLevels: LevelId[];
  freeExploreUnlocked: boolean;
  moduleProgress: Record<string, ModuleProgress>;
  masteredWordIds: string[];
  shadowedPhraseIds?: string[];
  customVocabDecks?: CustomVocabDeck[];
  vocabSrs?: Record<string, VocabSrsEntry>;
  vocabGameBestScores?: Partial<Record<VocabMiniGameId, number>>;
  testHistory: TestAttempt[];
  soundMuted: boolean;
  theme: GameThemeId;
}

export interface ActiveSessionConfig {
  mode: 'skill_practice' | 'periodic_test';
  levelId: LevelId;
  topicId?: string;
  skill?: SkillType;
  testId?: string;
  titleVi: string;
  subtitleVi: string;
  imageUrl?: string;
  questions: QuestionItem[];
  timeLimitSec?: number;
  passingScore?: number;
  isMistakeReview?: boolean;
  startingHearts?: number;
}

export interface SessionResult {
  config: ActiveSessionConfig;
  correctCount: number;
  totalCount: number;
  scorePercent: number;
  xpEarned: number;
  coinsEarned?: number;
  xpBoostApplied?: boolean;
  maxCombo: number;
  durationSec: number;
  passed: boolean;
  failedSkillFloor?: boolean;
  weakExamSkills?: SkillType[];
  newlyUnlockedLevel?: LevelId | null;
  skillBreakdown: Record<SkillType, { correct: number; total: number }>;
  missedQuestions?: QuestionItem[];
}
