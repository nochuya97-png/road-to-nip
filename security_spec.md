# Security Specification — Road to NIP Cloud Sync

## 1. Data Invariants
1. Only authenticated, email-verified users (`request.auth != null && request.auth.token.email_verified == true`) may read or write `/studyStates/{userId}`.
2. A user can ONLY access their own document (`userId == request.auth.uid` and `ownerId == request.auth.uid`), with NO cross-user listing (`allow list: if false;`) and NO PII stored in Firestore.
3. Path variable `{userId}` must pass `isValidId(userId)` (`<= 128` chars, `^[a-zA-Z0-9_-]+$`).
4. Every string, list, and map field enforces explicit type and strict upper bounds (`theme` in `['light', 'dark']`, `vibe.size() <= 32`, `doneMaterials.size() <= 300`, `toHistory.size() <= 20`, `mistakeIds.size() <= 3000`, `fcMastered.size() <= 500`, `subStats.keys().size() <= 150`, `bookmarks.keys().size() <= 1000`, `speedBest >= 0 && speedBest <= 10000`).
5. `ownerId` and `createdAt` are immutable after create; `createdAt` and `updatedAt` MUST match `request.time` via `serverTimestamp()`.
6. Updates are restricted via `affectedKeys().hasOnly([...])` to prevent ghost/shadow fields (`isAdmin`, `role`, etc.).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/studyStates/user123`.
2. Authenticated read/write to another user's `/studyStates/otherUser`.
3. Collection-wide `list` query on `/studyStates`.
4. Unverified email (`email_verified: false`) trying to create/update `/studyStates/{uid}`.
5. Identity spoofing on create: `ownerId: "victimUid"` inside `/studyStates/{attackerUid}`.
6. Ghost/shadow field injection: adding `{ isAdmin: true }` or `{ role: "admin" }`.
7. Invalid `theme` string (e.g. `theme: "hacked"` or 1MB string).
8. Oversized array denial-of-wallet (`doneMaterials` > 300 or `mistakeIds` > 3000, or wrong element type at index 0).
9. Backdated/spoofed client timestamp (`createdAt: new Date(0)` instead of `request.time`).
10. Mutating immutable `ownerId` or `createdAt` during `update`.
11. Invalid `userId` path variable (e.g. `user$bad` or > 128 chars).
12. Accessing any undeclared collection (caught by global deny-all `match /{document=**}`).
