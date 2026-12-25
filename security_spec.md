# MindTrap Duel — Security Specification

## 1. Data Invariants
1. Room codes must strictly match `^[A-Z0-9]{6}$`.
2. Only signed-in Firebase users (Anonymous Auth) who are members of `rooms/{code}/players/{uid}` can read room state, players, or allowed secrets/submissions.
3. A room can hold at most 5 players (`playerCount <= 5`).
4. Players can edit ONLY their own player profile fields (`name`, `locked`, `powerCard`, `lastSeen`, `isActive`). Non-hosts can NEVER modify `score`, `streak`, `totalFooled`, `totalCorrectVotes`, `lastDelta`, or `powerCardUsed`.
5. Only the current host (`room.hostUid == request.auth.uid`) can advance `phase`, `level`, `step`, `status`, `phaseEndsAt`, `roundSeed`, `gameRound`, and `scoredStepKey`.
6. Host transfer is allowed only when the current host explicitly transfers OR when the host document is stale (`lastSeen` older than 45 seconds).
7. `secrets/{secretId}` documents can be read ONLY by the owner (`resource.data.uid == request.auth.uid`) until `room.phase` is `reveal`, `leaderboard`, or `final`.
8. `submissions/{subId}` documents can be read by the owner anytime; by other room members for `l1_line` / `l4_hint` during `vote`; and by all room members once `room.phase` is `reveal`, `leaderboard`, or `final`.
9. Every timestamp field written on create/update must equal `request.time`.
10. Every string and array field has strict `.size()` boundaries.

## 2. Dirty Dozen Attack Payloads (must all fail with PERMISSION_DENIED)
1. **Non-member reading room**: User C (not in `players`) attempts `getDoc('/rooms/ABC123')`.
2. **Non-host changing phase**: Player B sends `updateDoc('/rooms/ABC123', { phase: 'reveal', updatedAt: serverTimestamp() })`.
3. **Score cheating by non-host**: Player B sends `updateDoc('/rooms/ABC123/players/uidB', { score: 9999, lastSeen: serverTimestamp() })`.
4. **Editing another player's doc**: Player B sends `updateDoc('/rooms/ABC123/players/uidA', { locked: true, lastSeen: serverTimestamp() })`.
5. **Peeking at another player's L1 secret during `secret` phase**: Player B sends `getDoc('/rooms/ABC123/secrets/1_1_uidA')` while `room.phase == 'secret'`.
6. **Peeking at another player's L1 vote during `vote` phase**: Player B sends `getDoc('/rooms/ABC123/submissions/1_1_0_l1_vote_uidA')` while `room.phase == 'vote'`.
7. **Spoofing submission owner**: Player B sends `setDoc('/rooms/ABC123/submissions/...', { ownerUid: 'uidA', ... })`.
8. **Shadow ghost field**: Player B sends `updateDoc('/rooms/ABC123/players/uidB', { locked: true, isAdmin: true, lastSeen: serverTimestamp() })`.
9. **Oversized line text**: Player A sends `text` of length `250` (> max 80 chars) on `l1_line`.
10. **ID poisoning**: User attempts to create `/rooms/INVALID_LONG_CODE_1234567890`.
11. **Fake client timestamp**: User sets `createdAt: Timestamp.fromMillis(1000)` instead of `serverTimestamp()`.
12. **Joining a full room (> 5 players)**: 6th player attempts `create` when `room.playerCount >= 5`.
