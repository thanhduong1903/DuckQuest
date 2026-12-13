import { TOPICS } from '../data/curriculum';
import { GRAMMAR_LESSONS } from '../data/grammarLessons';
import {
  GrammarQuizQuestion,
  LevelId,
  MistakeRecord,
  PlayerProgress,
  VocabItem,
} from '../types/game';
import { getHighestUnlockedLevel } from './progression';
import {
  getAllKnownVocab,
  getDueVocabItems,
  getWeakVocabItems,
} from './vocabGamesEngine';

export type SmartReviewItem =
  | {
      id: string;
      kind: 'vocab_recall';
      levelId: LevelId;
      labelVi: string;
      wordItem: VocabItem;
      hintMask: string;
    }
  | {
      id: string;
      kind: 'mistake_recall';
      levelId: LevelId;
      labelVi: string;
      mistake: MistakeRecord;
    }
  | {
      id: string;
      kind: 'grammar_fix';
      levelId: LevelId;
      labelVi: string;
      lessonTitleVi: string;
      formulaEn: string;
      question: GrammarQuizQuestion;
    }
  | {
      id: string;
      kind: 'micro_dictation';
      levelId: LevelId;
      labelVi: string;
      audioScript: string;
      speakerRole?: string;
      template: string;
      expectedPhrase: string;
      meaningVi: string;
    };

export function getDueMistakes(notebook: MistakeRecord[] = []): MistakeRecord[] {
  const nowMs = Date.now();
  return notebook
    .filter((m) => {
      if (m.masteredStreak >= 2) return false;
      const dueMs = m.nextReviewIso ? Date.parse(m.nextReviewIso) : 0;
      return dueMs === 0 || dueMs <= nowMs;
    })
    .sort((a, b) => b.wrongCount - a.wrongCount);
}

export function getUnresolvedMistakes(notebook: MistakeRecord[] = []): MistakeRecord[] {
  return notebook.filter((m) => m.masteredStreak < 2);
}

export function buildWordHintMask(word: string): string {
  const parts = word.trim().split(/\s+/);
  return parts
    .map((p) => {
      if (p.length <= 1) return p;
      if (p.length <= 3) return `${p[0]}${'_'.repeat(p.length - 1)}`;
      return `${p[0]}${'_'.repeat(p.length - 2)}${p[p.length - 1]}`;
    })
    .join(' ');
}

export function normalizeRecallAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'()]/g, '')
    .replace(/\s+/g, ' ');
}

export function buildSmartWarmupQueue(
  progress: PlayerProgress,
  sessionSeed = 0
): SmartReviewItem[] {
  const items: SmartReviewItem[] = [];
  const activeLevel = getHighestUnlockedLevel(progress.unlockedLevels);
  const allVocab = getAllKnownVocab(progress.customVocabDecks);
  const dueWords = getDueVocabItems(progress.vocabSrs, allVocab);
  const weakWords = getWeakVocabItems(progress.vocabSrs, allVocab);
  const levelTopics = TOPICS.filter((t) => t.levelId === activeLevel);
  const levelVocab = levelTopics.flatMap((t) => t.vocab);

  const safeSeed = Math.max(0, Math.floor(sessionSeed));

  // 1. Pick up to 2 Active Recall vocab words (due -> weak -> current level), rotating on retries
  const vocabPool: VocabItem[] = [];
  const seenWordIds = new Set<string>();
  [...dueWords, ...weakWords, ...levelVocab].forEach((v) => {
    if (!seenWordIds.has(v.id) && v.word.length >= 3) {
      seenWordIds.add(v.id);
      vocabPool.push(v);
    }
  });

  if (vocabPool.length > 0) {
    const startIdx =
      dueWords.length >= 2
        ? (safeSeed * 2) % Math.max(1, dueWords.length)
        : (safeSeed * 2) % vocabPool.length;
    const pickedVocab: VocabItem[] = [];
    for (let offset = 0; offset < vocabPool.length && pickedVocab.length < 2; offset++) {
      pickedVocab.push(vocabPool[(startIdx + offset) % vocabPool.length]);
    }
    pickedVocab.forEach((v) => {
      items.push({
        id: `sr_vocab_${v.id}_${safeSeed}`,
        kind: 'vocab_recall',
        levelId: v.cefrLevel ?? activeLevel,
        labelVi: 'Nhớ chủ động · Tự gõ từ vựng',
        wordItem: v,
        hintMask: buildWordHintMask(v.word),
      });
    });
  }

  // 2. Pick up to 2 due mistakes from Mistake Notebook
  const dueMistakes = getDueMistakes(progress.mistakeNotebook);
  const fallbackMistakes =
    dueMistakes.length > 0
      ? dueMistakes
      : getUnresolvedMistakes(progress.mistakeNotebook);
  if (fallbackMistakes.length > 0) {
    const mistakeStart = (safeSeed * 2) % fallbackMistakes.length;
    const pickedMistakes: MistakeRecord[] = [];
    for (
      let offset = 0;
      offset < fallbackMistakes.length && pickedMistakes.length < 2;
      offset++
    ) {
      pickedMistakes.push(fallbackMistakes[(mistakeStart + offset) % fallbackMistakes.length]);
    }
    pickedMistakes.forEach((m) => {
      items.push({
        id: `sr_mistake_${m.id}_${safeSeed}`,
        kind: 'mistake_recall',
        levelId: m.levelId,
        labelVi: `Sổ tay lỗi sai · Sai ${m.wrongCount} lần`,
        mistake: m,
      });
    });
  }

  // 3. Pick 1 Grammar Fix from current level or completed grammar lessons, rotating both lesson and exercise
  const grammarPool = GRAMMAR_LESSONS.filter(
    (g) =>
      g.levelId === activeLevel ||
      (progress.completedGrammarIds ?? []).includes(g.id)
  );
  const poolToUse = grammarPool.length > 0 ? grammarPool : GRAMMAR_LESSONS;
  const dayOffset = new Date().getDate();
  const chosenLesson =
    poolToUse[(dayOffset + safeSeed) % Math.max(1, poolToUse.length)] ??
    GRAMMAR_LESSONS[0];
  if (chosenLesson && chosenLesson.exercises.length > 0) {
    const exerciseIdx =
      (safeSeed + Math.floor((dayOffset + progress.xp) / 7)) %
      chosenLesson.exercises.length;
    const q = chosenLesson.exercises[exerciseIdx] ?? chosenLesson.exercises[0];
    items.push({
      id: `sr_grammar_${chosenLesson.id}_${q.id}_${safeSeed}`,
      kind: 'grammar_fix',
      levelId: chosenLesson.levelId,
      labelVi: 'Nhắc lại Ngữ pháp công sở',
      lessonTitleVi: chosenLesson.titleVi,
      formulaEn: chosenLesson.formulaEn,
      question: q,
    });
  }

  // 4. Pick 1 Micro-Dictation listening phrase from current level topics, rotating cleanly per session
  const dictationCandidates = levelTopics
    .flatMap((t) => t.exercises.listening)
    .filter((q) => q.kind === 'listening_dictation' && q.audioScript && q.dictationBlanks?.length);
  const pickedDict =
    dictationCandidates[
      (new Date().getMinutes() + safeSeed * 3 + progress.xp) %
        Math.max(1, dictationCandidates.length)
    ];
  if (pickedDict && pickedDict.audioScript && pickedDict.dictationBlanks?.[0]) {
    items.push({
      id: `sr_dict_${pickedDict.id}_${safeSeed}`,
      kind: 'micro_dictation',
      levelId: activeLevel,
      labelVi: 'Nghe chép chính tả phản xạ',
      audioScript: pickedDict.audioScript,
      speakerRole: pickedDict.speakerRole,
      template: pickedDict.dictationTemplate ?? pickedDict.audioScript,
      expectedPhrase: pickedDict.dictationBlanks[0],
      meaningVi: pickedDict.explanationVi,
    });
  }

  return items;
}
