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
}

const VALID_ID = /^[a-zA-Z0-9_-]{1,128}$/;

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
  }

  if (ctx.collection === 'users') {
    if (payload.uid !== ctx.auth.uid) return 'PERMISSION_DENIED';
    if (typeof payload.displayName !== 'string' || payload.displayName.length === 0 || payload.displayName.length > 100) {
      return 'PERMISSION_DENIED';
    }
  }

  return 'ALLOW';
}
