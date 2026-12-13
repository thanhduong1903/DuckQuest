# Security Specification — OfficeQuest Firestore Rules

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, updated, or deleted by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and its `uid` field must match `userId` and remain immutable.
2. One-time Otter Character & Name Onboarding Terminal Lock:
   - While `onboardingCompleted == false`, `learnerName` and `otterCharacterId` must be empty strings `""` and `onboardingCompletedAt` must be absent.
   - Completing onboarding transitions `onboardingCompleted` from `false` (or legacy absent) to `true`, sets `learnerName` (2–40 chars), `otterCharacterId` (enum of 4 valid otter characters), `displayName`, and `onboardingCompletedAt == request.time`.
   - Once `onboardingCompleted == true`, `onboardingCompleted`, `onboardingCompletedAt`, `learnerName`, `displayName`, and `otterCharacterId` become strictly immutable — subsequent updates may only refresh `photoUrl` and `updatedAt`.
3. A `LearnerProgress` document at `/learnerProgress/{userId}` can only be read, created, updated, or deleted by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and its `ownerId` field must match `userId` and remain immutable.
4. Collection `list` queries are disabled (`allow list: if false`) on both `/users` and `/learnerProgress` because each document is accessed strictly by single-document UID path (`get`).
5. `createdAt` must equal `request.time` on creation and remain immutable on updates; `updatedAt` must equal `request.time` on both creation and updates.
6. `freeExploreUnlocked` is locked to `false` to preserve sequential `A1 -> C1` curriculum progression.
7. All arrays and maps (`completedDates`, `studySecondsByDate`, `dailyAntiFarm`, `unlockedLevels`, `masteredWordIds`, `shadowedPhraseIds`, `completedGrammarIds`, `completedSkillStudioIds`, `mistakeNotebook`, `studyNotes`, `customVocabDecks`, `vocabSrs`, `testHistory`, `moduleProgress`, `vocabGameBestScores`) have strict `.size()` upper bounds and element checks; all strings enforce `.size()` bounds.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: `auth = null` attempting `get` or `set` on `/users/userA` or `/learnerProgress/userA` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `auth = { uid: 'userA', token: { email_verified: false } }` writing `/users/userA` -> `PERMISSION_DENIED`.
3. **Cross-user read**: `auth = userB` attempting `get` on `/users/userA` or `/learnerProgress/userA` -> `PERMISSION_DENIED`.
4. **Collection scraping (`list`)**: `auth = userA` querying `collection('learnerProgress')` or `collection('users')` -> `PERMISSION_DENIED`.
5. **Identity spoofing on create**: `auth = userA` creating `/users/userA` with `uid: 'userB'` or `/learnerProgress/userA` with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
6. **Shadow / ghost field injection**: `auth = userA` writing `/users/userA` with extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`.
7. **Re-onboarding / mutating locked character or name**: `auth = userA` updating `/users/userA` when `existing().onboardingCompleted == true` to change `learnerName`, `otterCharacterId`, or reset `onboardingCompleted: false` -> `PERMISSION_DENIED`.
8. **Invalid otter character or blank learner name on onboarding**: `auth = userA` completing onboarding with `otterCharacterId: 'invalid_duck'` or `learnerName: 'A'` (< 2 chars) or `learnerName` > 40 chars -> `PERMISSION_DENIED`.
9. **Spoofed timestamps**: `auth = userA` setting `onboardingCompletedAt` or `updatedAt` to a client-supplied timestamp instead of `request.time`, or modifying `createdAt` -> `PERMISSION_DENIED`.
10. **Path ID poisoning**: Writing `/users/../../admin` or >128 char doc ID -> `PERMISSION_DENIED`.
11. **Sequential bypass tampering**: `auth = userA` setting `freeExploreUnlocked: true` or invalid level `'Z9'` in `unlockedLevels` -> `PERMISSION_DENIED`.
12. **Oversized strings / Denial-of-Wallet arrays / Invalid enums**: `displayName` > 100 chars, `completedDates.size() > 31`, `xp: -50`, or `theme: 'unknown_theme'` -> `PERMISSION_DENIED`.
