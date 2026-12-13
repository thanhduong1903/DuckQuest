import { LevelId, VocabItem } from '../types/game';
import {
  LISTENING_STUDIO_LABS,
  ListeningStudioLab,
} from './skillsStudioListening';
import {
  READING_STUDIO_LABS,
  ReadingStudioLab,
} from './skillsStudioReading';
import {
  WRITING_STUDIO_LABS,
  WritingStudioLab,
} from './skillsStudioWriting';

export type {
  ListeningDictationTask,
  ListeningMcqTask,
  ListeningNoteTask,
  ListeningStudioLab,
  ListeningStudioLine,
} from './skillsStudioListening';
export type {
  ReadingCollectionId,
  ReadingQuestionKind,
  ReadingStudioGlossary,
  ReadingStudioLab,
  ReadingStudioQuestion,
} from './skillsStudioReading';
export type {
  ErrorCorrectionTask,
  RegisterUpgradeTask,
  WritingComposerTask,
  WritingStudioLab,
} from './skillsStudioWriting';

export {
  LISTENING_STUDIO_LABS,
  READING_STUDIO_LABS,
  WRITING_STUDIO_LABS,
};

export function getReadingLabsByLevel(levelId: LevelId): ReadingStudioLab[] {
  return READING_STUDIO_LABS.filter((l) => l.levelId === levelId);
}

export function getListeningLabsByLevel(levelId: LevelId): ListeningStudioLab[] {
  return LISTENING_STUDIO_LABS.filter((l) => l.levelId === levelId);
}

export function getWritingLabsByLevel(levelId: LevelId): WritingStudioLab[] {
  return WRITING_STUDIO_LABS.filter((l) => l.levelId === levelId);
}

export function getTotalSkillStudioCount(): number {
  return (
    READING_STUDIO_LABS.length +
    LISTENING_STUDIO_LABS.length +
    WRITING_STUDIO_LABS.length
  );
}

export const READING_GLOSSARY_VOCAB: VocabItem[] = READING_STUDIO_LABS.flatMap(
  (lab) =>
    lab.glossary.map((g) => ({
      id: g.id,
      word: g.term,
      ipa: g.ipa,
      partOfSpeech: 'phrase',
      meaningVi: g.meaningVi,
      exampleEn: g.exampleEn,
      exampleVi: g.exampleVi,
      tipVi: `Từ khóa từ bài đọc ${lab.levelId}: ${lab.titleVi}`,
      visualKey: 'mail' as const,
      cefrLevel: lab.levelId,
    }))
);
