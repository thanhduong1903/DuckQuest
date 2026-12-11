# Security Specification — OfficeQuest Firestore Rules

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, updated, or deleted by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and its `uid` field must match `userId` and remain immutable.
2. A `LearnerProgress` document at `/learnerProgress/{userId}` can only be read, created, updated, or deleted by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and its `ownerId` field must match `userId` and remain immutable.
3. Collection `list` queries are disabled (`allow list: if false`) on both `/users` and `/learnerProgress` because each document is accessed strictly by single-document UID path (`get`).
4. `createdAt` must equal `request.time` on creation and remain immutable on updates; `updatedAt` must equal `request.time` on both creation and updates.
5. `freeExploreUnlocked` is locked to `false` to preserve sequential `A1 -> C1` curriculum progression.
6. All arrays and maps (`completedDates`, `unlockedLevels`, `masteredWordIds`, `shadowedPhraseIds`, `customVocabDecks`, `vocabSrs`, `testHistory`, `moduleProgress`, `vocabGameBestScores`) have strict `.size()` upper bounds and element checks; strings enforce `.size()` bounds.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: `auth = null` attempting `get` or `set` on `/learnerProgress/userA` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `auth = { uid: 'userA', token: { email_verified: false } }` writing `/learnerProgress/userA` -> `PERMISSION_DENIED`.
3. **Cross-user read**: `auth = userB` attempting `get` on `/learnerProgress/userA` -> `PERMISSION_DENIED`.
4. **Collection scraping (`list`)**: `auth = userA` querying `collection('learnerProgress')` or `collection('users')` -> `PERMISSION_DENIED`.
5. **Identity spoofing on create**: `auth = userA` creating `/learnerProgress/userA` with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
6. **Shadow / ghost field injection**: `auth = userA` writing `/learnerProgress/userA` with extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`.
7. **Sequential bypass tampering**: `auth = userA` setting `freeExploreUnlocked: true` or invalid level `'Z9'` in `unlockedLevels` -> `PERMISSION_DENIED`.
8. **Immutable `createdAt` overwrite**: `auth = userA` updating `/learnerProgress/userA` while modifying `createdAt` -> `PERMISSION_DENIED`.
9. **Spoofed past/future `updatedAt`**: `auth = userA` setting `updatedAt` to a client-supplied timestamp instead of `request.time` -> `PERMISSION_DENIED`.
10. **Path ID poisoning**: Writing `/users/../../admin` or >128 char doc ID -> `PERMISSION_DENIED`.
11. **Oversized string / Denial-of-Wallet array**: `displayName` > 100 chars or `completedDates.size() > 31` -> `PERMISSION_DENIED`.
12. **Invalid theme enum / negative XP**: `xp: -50` or `theme: 'unknown_theme'` -> `PERMISSION_DENIED`.
