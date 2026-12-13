/**
 * Contract verification tests matching security_spec.md ("Dirty Dozen" invariants)
 * against firebase-blueprint.json & firestore.rules constraints.
 */
import blueprint from './firebase-blueprint.json';

export interface RuleSimulationContext {
  auth: { uid: string; emailVerified: boolean } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  collection: 'users' | 'learnerProgress';
  docId: string;
  payload?: Record<string, unknown>;
  existing?: Record<string, unknown>;
}

const VALID_ID = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_OTTERS = new Set(['river_classic', 'golden_honey', 'mist_silver', 'espresso_scholar']);

export function evaluateOfficeQuestRuleContract(ctx: RuleSimulationContext): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!ctx.auth || !ctx.auth.emailVerified) return 'PERMISSION_DENIED';
  if (ctx.operation === 'list') return 'PERMISSION_DENIED';
  if (!VALID_ID.test(ctx.docId) || ctx.auth.uid !== ctx.docId) return 'PERMISSION_DENIED';
  if (ctx.operation === 'get' || ctx.operation === 'delete') return 'ALLOW';

  const entity =
    ctx.collection === 'users'
      ? blueprint.entities.UserProfile
      : blueprint.entities.LearnerProgress;

  const payload = ctx.payload ?? {};
  const required = entity.required ?? [];
  const allowedKeys = new Set(Object.keys(entity.properties));

  if (!required.every((k) => k in payload)) return 'PERMISSION_DENIED';
  if (Object.keys(payload).some((k) => !allowedKeys.has(k))) return 'PERMISSION_DENIED';

  if (ctx.collection === 'learnerProgress') {
    if (payload.ownerId !== ctx.auth.uid) return 'PERMISSION_DENIED';
    if (payload.freeExploreUnlocked !== false) return 'PERMISSION_DENIED';
    if (typeof payload.xp !== 'number' || payload.xp < 0 || !Number.isInteger(payload.xp)) {
      return 'PERMISSION_DENIED';
    }
    const validThemes = blueprint.entities.LearnerProgress.properties.theme.enum ?? [];
    if (!validThemes.includes(String(payload.theme))) return 'PERMISSION_DENIED';
    const validPlacement = blueprint.entities.LearnerProgress.properties.placementLevel.enum ?? [];
    if (!validPlacement.includes(String(payload.placementLevel))) return 'PERMISSION_DENIED';
    if (
      typeof payload.placementScorePercent !== 'number' ||
      !Number.isInteger(payload.placementScorePercent) ||
      payload.placementScorePercent < 0 ||
      payload.placementScorePercent > 100
    ) {
      return 'PERMISSION_DENIED';
    }
    if (!Array.isArray(payload.completedSkillStudioIds) || payload.completedSkillStudioIds.length > 120) {
      return 'PERMISSION_DENIED';
    }
    if (!Array.isArray(payload.mistakeNotebook) || payload.mistakeNotebook.length > 60) {
      return 'PERMISSION_DENIED';
    }
    if (!Array.isArray(payload.studyNotes) || payload.studyNotes.length > 100) {
      return 'PERMISSION_DENIED';
    }
    if (
      typeof payload.studySecondsByDate !== 'object' ||
      payload.studySecondsByDate === null ||
      Array.isArray(payload.studySecondsByDate) ||
      Object.keys(payload.studySecondsByDate).length > 365
    ) {
      return 'PERMISSION_DENIED';
    }
    if ('dailyAntiFarm' in payload) {
      const af = payload.dailyAntiFarm as Record<string, unknown> | null;
      if (
        !af ||
        typeof af !== 'object' ||
        Array.isArray(af) ||
        typeof af.dateIso !== 'string' ||
        af.dateIso.length > 16 ||
        !Array.isArray(af.creditedVocabMasterIds) ||
        af.creditedVocabMasterIds.length > 200 ||
        !Array.isArray(af.creditedSrsWordIds) ||
        af.creditedSrsWordIds.length > 300 ||
        typeof af.reviewSkillCounts !== 'object' ||
        af.reviewSkillCounts === null ||
        Array.isArray(af.reviewSkillCounts) ||
        Object.keys(af.reviewSkillCounts as Record<string, unknown>).length > 100
      ) {
        return 'PERMISSION_DENIED';
      }
    }
  }

  if (ctx.collection === 'users') {
    if (payload.uid !== ctx.auth.uid) return 'PERMISSION_DENIED';
    if (typeof payload.displayName !== 'string' || payload.displayName.length === 0 || payload.displayName.length > 100) {
      return 'PERMISSION_DENIED';
    }
    if (typeof payload.onboardingCompleted !== 'boolean') {
      return 'PERMISSION_DENIED';
    }
    if (payload.onboardingCompleted) {
      if (
        typeof payload.learnerName !== 'string' ||
        payload.learnerName.length < 2 ||
        payload.learnerName.length > 40
      ) {
        return 'PERMISSION_DENIED';
      }
      if (
        typeof payload.otterCharacterId !== 'string' ||
        !VALID_OTTERS.has(payload.otterCharacterId)
      ) {
        return 'PERMISSION_DENIED';
      }
      if (!('onboardingCompletedAt' in payload)) {
        return 'PERMISSION_DENIED';
      }
    } else {
      if (payload.learnerName !== '' || payload.otterCharacterId !== '' || 'onboardingCompletedAt' in payload) {
        return 'PERMISSION_DENIED';
      }
    }

    // Terminal lock check on update
    if (ctx.operation === 'update' && ctx.existing?.onboardingCompleted === true) {
      if (
        payload.onboardingCompleted !== true ||
        payload.learnerName !== ctx.existing.learnerName ||
        payload.otterCharacterId !== ctx.existing.otterCharacterId ||
        payload.displayName !== ctx.existing.displayName
      ) {
        return 'PERMISSION_DENIED';
      }
    }
  }

  return 'ALLOW';
}
