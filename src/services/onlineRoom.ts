import { signInAnonymously, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import l1Data from '../data/l1Prompts.json';
import l2Data from '../data/l2Questions.json';
import l4Data from '../data/l4WordSets.json';
import l5Data from '../data/l5Cards.json';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { L1Prompt, Player, PowerCard, TruthOrBluff } from '../types/game';
import { generateRoomCode, normalizeName } from '../utils/bangla';
import { createRng, hashString, seededShuffle } from '../utils/seededRandom';

export type OnlinePhase =
  | 'lobby'
  | 'level_intro'
  | 'power_pick'
  | 'secret'
  | 'vote'
  | 'reveal'
  | 'leaderboard'
  | 'final';

export interface OnlineRoomDoc {
  code: string;
  hostUid: string;
  mode: 'online';
  status: 'lobby' | 'playing' | 'finished';
  gameRound: number;
  level: 1 | 2 | 3 | 4 | 5;
  step: number;
  phase: OnlinePhase;
  phaseEndsAt: Timestamp | null;
  roundSeed: number;
  overdrive: boolean;
  playerCount: number;
  playerNames: string[];
  scoredStepKey: string;
  l2QuestionIds?: string[];
  l3TargetIds?: string[];
  l4WordSetId?: string;
  l5CardIds?: string[];
  l5InvertIndices?: number[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OnlinePlayerDoc extends Player {
  uid: string;
  joinedFromLevel: number;
  isActive: boolean;
  joinedAt?: Timestamp;
  lastSeen?: Timestamp;
}

export interface OnlineSecretDoc {
  uid: string;
  gameRound: number;
  level: number;
  l1PromptId?: string;
  l1PromptText?: string;
  l1Order?: 'none' | TruthOrBluff;
  l4SecretWord?: string;
  updatedAt?: Timestamp;
}

export type SubmissionKind =
  | 'l1_line'
  | 'l1_vote'
  | 'l2_ans'
  | 'l3_ans'
  | 'l4_hint'
  | 'l4_guess'
  | 'l5_ans';

export interface OnlineSubmissionDoc {
  ownerUid: string;
  gameRound: number;
  level: number;
  step: number;
  kind: SubmissionKind;
  text?: string;
  choiceIndex?: number;
  choiceBool?: boolean;
  hasChoiceBool?: boolean;
  skipped: boolean;
  votesMap?: Record<string, string>;
  usedPowerCard: PowerCard;
  powerTargetUid?: string;
  createdAt?: Timestamp;
}

const SESSION_KEY = 'mindtrap_online_session';

export function saveOnlineSession(roomCode: string, name: string): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ roomCode, name }));
  } catch {
    // ignore storage errors
  }
}

export function loadOnlineSession(): { roomCode: string; name: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { roomCode?: string; name?: string };
    if (parsed.roomCode && /^[A-Z0-9]{6}$/.test(parsed.roomCode)) {
      return { roomCode: parsed.roomCode, name: parsed.name ?? '' };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearOnlineSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function isAuthDisabledError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation' ||
    msg.includes('operation-not-allowed') ||
    msg.includes('admin-restricted-operation')
  );
}

export async function ensureAnonymousAuth(): Promise<User> {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export function makeServerTimestampAfter(seconds: number, serverOffsetMs: number): Timestamp {
  const targetMs = Date.now() + serverOffsetMs + Math.round(seconds * 1000);
  return Timestamp.fromMillis(targetMs);
}

export async function createOnlineRoom(displayName: string): Promise<string> {
  const user = await ensureAnonymousAuth();
  const cleanName = normalizeName(displayName).slice(0, 18);
  if (!cleanName) throw new Error('EMPTY_NAME');

  const code = generateRoomCode();
  const roomPath = `rooms/${code}`;
  const roomRef = doc(db, 'rooms', code);
  const playerRef = doc(db, 'rooms', code, 'players', user.uid);

  const l2Pool = seededShuffle(l2Data.questions, Date.now()).slice(0, 3).map((q) => q.id);
  const l4Set = seededShuffle(l4Data.sets, Date.now() + 7)[0];
  const l5Cards = seededShuffle(l5Data.cards, Date.now() + 13).slice(0, 6).map((c) => c.id);
  const invertIndices = seededShuffle([1, 2, 3, 4, 5], Date.now() + 19).slice(0, 2);

  try {
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(roomRef);
      if (existing.exists()) {
        throw new Error('CODE_COLLISION');
      }

      tx.set(roomRef, {
        code,
        hostUid: user.uid,
        mode: 'online',
        status: 'lobby',
        gameRound: 1,
        level: 1,
        step: 0,
        phase: 'lobby',
        phaseEndsAt: null,
        roundSeed: Math.floor(Math.random() * 100000000) + 1,
        overdrive: false,
        playerCount: 1,
        playerNames: [cleanName.toLowerCase()],
        scoredStepKey: '',
        l2QuestionIds: l2Pool,
        l3TargetIds: [],
        l4WordSetId: l4Set.id,
        l5CardIds: l5Cards,
        l5InvertIndices: invertIndices,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(playerRef, {
        uid: user.uid,
        name: cleanName,
        score: 0,
        streak: 0,
        totalFooled: 0,
        totalCorrectVotes: 0,
        lastDelta: 0,
        locked: false,
        powerCard: 'none',
        powerCardUsed: false,
        joinedFromLevel: 1,
        isActive: true,
        joinedAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
      });
    });
    saveOnlineSession(code, cleanName);
    return code;
  } catch (error) {
    if (error instanceof Error && error.message === 'CODE_COLLISION') {
      return createOnlineRoom(displayName);
    }
    handleFirestoreError(error, OperationType.WRITE, roomPath);
  }
}

export async function joinOnlineRoom(
  rawCode: string,
  displayName: string
): Promise<'joined' | 'reconnected'> {
  const user = await ensureAnonymousAuth();
  const code = rawCode.trim().toUpperCase();
  const cleanName = normalizeName(displayName).slice(0, 18);

  if (code.length !== 6 || !/^[A-Z0-9]{6}$/.test(code)) {
    throw new Error('INVALID_CODE');
  }
  if (!cleanName) throw new Error('EMPTY_NAME');

  const roomRef = doc(db, 'rooms', code);
  const playerRef = doc(db, 'rooms', code, 'players', user.uid);

  try {
    const result = await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error('ROOM_NOT_FOUND');
      }
      const room = roomSnap.data() as OnlineRoomDoc;
      const playerSnap = await tx.get(playerRef);

      // Reconnect restores the exact same seat
      if (playerSnap.exists()) {
        tx.update(playerRef, {
          isActive: true,
          lastSeen: serverTimestamp(),
        });
        return 'reconnected' as const;
      }

      if (room.playerCount >= 5) {
        throw new Error('ROOM_FULL');
      }

      const lower = cleanName.toLowerCase();
      if ((room.playerNames ?? []).includes(lower)) {
        throw new Error('DUPLICATE_NAME');
      }

      // Late join plays from the next level if game already started
      const joinedFromLevel = room.status === 'lobby' ? 1 : Math.min(6, room.level + 1);

      tx.set(playerRef, {
        uid: user.uid,
        name: cleanName,
        score: 0,
        streak: 0,
        totalFooled: 0,
        totalCorrectVotes: 0,
        lastDelta: 0,
        locked: false,
        powerCard: 'none',
        powerCardUsed: false,
        joinedFromLevel,
        isActive: true,
        joinedAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
      });

      tx.update(roomRef, {
        playerCount: room.playerCount + 1,
        playerNames: [...(room.playerNames ?? []), lower],
        updatedAt: serverTimestamp(),
      });

      return 'joined' as const;
    });

    saveOnlineSession(code, cleanName);
    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      ['ROOM_NOT_FOUND', 'ROOM_FULL', 'DUPLICATE_NAME', 'INVALID_CODE', 'EMPTY_NAME'].includes(
        error.message
      )
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `rooms/${code}`);
  }
}

export async function leaveOnlineRoom(code: string, uid: string): Promise<void> {
  const roomRef = doc(db, 'rooms', code);
  const playerRef = doc(db, 'rooms', code, 'players', uid);

  try {
    const playersSnap = await getDocs(query(collection(db, 'rooms', code, 'players'), limit(5)));
    const remaining = playersSnap.docs
      .map((d) => {
        const data = d.data() as Omit<OnlinePlayerDoc, 'id'>;
        return { ...data, id: data.uid || d.id } as OnlinePlayerDoc;
      })
      .filter((p) => p.uid !== uid)
      .sort((a, b) => (a.joinedAt?.toMillis() ?? 0) - (b.joinedAt?.toMillis() ?? 0));

    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;
      const playerSnap = await tx.get(playerRef);
      if (!playerSnap.exists()) return;

      const room = roomSnap.data() as OnlineRoomDoc;
      const myData = playerSnap.data() as OnlinePlayerDoc;
      const myLower = myData.name.toLowerCase();
      const nextNames = (room.playerNames ?? []).filter((n) => n !== myLower);

      tx.delete(playerRef);

      const updatePayload: Record<string, unknown> = {
        playerCount: Math.max(0, room.playerCount - 1),
        playerNames: nextNames,
        updatedAt: serverTimestamp(),
      };

      if (room.hostUid === uid && remaining.length > 0) {
        updatePayload.hostUid = remaining[0].uid;
      }

      tx.update(roomRef, updatePayload);
    });
  } catch (error) {
    console.warn('leaveOnlineRoom warning:', error);
  } finally {
    clearOnlineSession();
  }
}

export function subscribeToRoom(
  code: string,
  onData: (room: OnlineRoomDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `rooms/${code}`;
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as OnlineRoomDoc);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeToPlayers(
  code: string,
  onData: (players: OnlinePlayerDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `rooms/${code}/players`;
  const q = query(collection(db, path), limit(5));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Omit<OnlinePlayerDoc, 'id'>;
          return { ...data, id: data.uid || d.id } as OnlinePlayerDoc;
        })
        .sort((a, b) => (a.joinedAt?.toMillis() ?? 0) - (b.joinedAt?.toMillis() ?? 0));
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function updateHeartbeat(code: string, uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', uid), {
      lastSeen: serverTimestamp(),
      isActive: true,
    });
  } catch {
    // ignore transient offline heartbeat errors
  }
}

export async function tryClaimHostIfStale(
  code: string,
  myUid: string,
  players: OnlinePlayerDoc[],
  room: OnlineRoomDoc,
  serverOffsetMs: number
): Promise<boolean> {
  if (room.hostUid === myUid) return false;
  const hostPlayer = players.find((p) => p.uid === room.hostUid);
  const nowMs = Date.now() + serverOffsetMs;
  const hostLastSeen = hostPlayer?.lastSeen?.toMillis() ?? 0;
  if (!hostPlayer || nowMs - hostLastSeen < 47000) return false;

  // Only earliest-joined active non-host claims to avoid races
  const candidates = players
    .filter((p) => p.uid !== room.hostUid && nowMs - (p.lastSeen?.toMillis() ?? 0) < 40000)
    .sort((a, b) => (a.joinedAt?.toMillis() ?? 0) - (b.joinedAt?.toMillis() ?? 0));

  if (candidates[0]?.uid !== myUid) return false;

  try {
    await updateDoc(doc(db, 'rooms', code), {
      hostUid: myUid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function hostUpdateRoom(
  code: string,
  patch: Partial<Omit<OnlineRoomDoc, 'code' | 'hostUid' | 'mode' | 'createdAt' | 'playerCount' | 'playerNames'>>
): Promise<void> {
  const path = `rooms/${code}`;
  try {
    await updateDoc(doc(db, 'rooms', code), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPlayerLocked(
  code: string,
  uid: string,
  locked: boolean
): Promise<void> {
  const path = `rooms/${code}/players/${uid}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', uid), {
      locked,
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPlayerPowerCard(
  code: string,
  uid: string,
  powerCard: 'shield' | 'reverse'
): Promise<void> {
  const path = `rooms/${code}/players/${uid}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', uid), {
      powerCard,
      locked: true,
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function hostResetLocks(code: string, players: OnlinePlayerDoc[]): Promise<void> {
  await Promise.all(
    players.map((p) =>
      updateDoc(doc(db, 'rooms', code, 'players', p.uid), {
        locked: false,
      }).catch(() => {})
    )
  );
}

export function deriveOwnL1Secret(
  room: OnlineRoomDoc,
  myUid: string,
  players: OnlinePlayerDoc[]
): { prompt: L1Prompt; order: TruthOrBluff } {
  const sortedUids = players.map((p) => p.uid).sort();
  const mySeat = Math.max(0, sortedUids.indexOf(myUid));
  const shuffledPrompts = seededShuffle(l1Data.prompts as L1Prompt[], room.roundSeed + room.gameRound * 17);
  const prompt = shuffledPrompts[mySeat % shuffledPrompts.length];
  const orderRng = createRng(hashString(`${room.roundSeed}_${room.gameRound}_${myUid}_l1`));
  const order: TruthOrBluff = orderRng() < 0.5 ? 'truth' : 'bluff';
  return { prompt, order };
}

export function deriveOwnL4SecretWord(room: OnlineRoomDoc, myUid: string): string {
  const wordSet = l4Data.sets.find((s) => s.id === room.l4WordSetId) ?? l4Data.sets[0];
  const rng = createRng(hashString(`${room.roundSeed}_${room.gameRound}_${myUid}_l4`));
  const idx = Math.floor(rng() * wordSet.words.length);
  return wordSet.words[idx];
}

export async function writeOwnSecret(
  code: string,
  gameRound: number,
  level: 1 | 4,
  uid: string,
  payload: Partial<OnlineSecretDoc>
): Promise<void> {
  const secretId = `${gameRound}_${level}_${uid}`;
  const path = `rooms/${code}/secrets/${secretId}`;
  try {
    await setDoc(doc(db, path), {
      uid,
      gameRound,
      level,
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchOwnSecret(
  code: string,
  gameRound: number,
  level: 1 | 4,
  uid: string
): Promise<OnlineSecretDoc | null> {
  const secretId = `${gameRound}_${level}_${uid}`;
  const path = `rooms/${code}/secrets/${secretId}`;
  try {
    const snap = await getDoc(doc(db, path));
    return snap.exists() ? (snap.data() as OnlineSecretDoc) : null;
  } catch {
    return null;
  }
}

export async function fetchRoundSecrets(
  code: string,
  gameRound: number,
  level: 1 | 4
): Promise<OnlineSecretDoc[]> {
  const path = `rooms/${code}/secrets`;
  try {
    const q = query(
      collection(db, path),
      where('gameRound', '==', gameRound),
      where('level', '==', level),
      limit(6)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OnlineSecretDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function writeSubmission(
  code: string,
  uid: string,
  gameRound: number,
  level: number,
  step: number,
  kind: SubmissionKind,
  payload: {
    text?: string;
    choiceIndex?: number;
    choiceBool?: boolean;
    hasChoiceBool?: boolean;
    skipped: boolean;
    votesMap?: Record<string, string>;
    usedPowerCard?: PowerCard;
    powerTargetUid?: string;
  }
): Promise<void> {
  const subId = `${gameRound}_${level}_${step}_${kind}_${uid}`;
  const path = `rooms/${code}/submissions/${subId}`;
  try {
    await setDoc(doc(db, path), {
      ownerUid: uid,
      gameRound,
      level,
      step,
      kind,
      text: (payload.text ?? '').slice(0, 80),
      choiceIndex: payload.choiceIndex ?? -1,
      choiceBool: payload.choiceBool ?? false,
      hasChoiceBool: payload.hasChoiceBool ?? false,
      skipped: payload.skipped,
      votesMap: payload.votesMap ?? {},
      usedPowerCard: payload.usedPowerCard ?? 'none',
      powerTargetUid: payload.powerTargetUid ?? '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Allow silent graceful ignore if host just closed the phase window
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      console.warn('Submission arrived after phase window closed:', subId);
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSubmissionsByKind(
  code: string,
  gameRound: number,
  level: number,
  step: number,
  kind: SubmissionKind
): Promise<OnlineSubmissionDoc[]> {
  const path = `rooms/${code}/submissions`;
  try {
    const q = query(
      collection(db, path),
      where('gameRound', '==', gameRound),
      where('level', '==', level),
      where('step', '==', step),
      where('kind', '==', kind),
      limit(6)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OnlineSubmissionDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function hostCommitStepScores(
  code: string,
  stepKey: string,
  updatedPlayers: Player[]
): Promise<boolean> {
  const roomRef = doc(db, 'rooms', code);
  try {
    return await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return false;
      const room = roomSnap.data() as OnlineRoomDoc;
      if (room.scoredStepKey === stepKey) return false; // Never score the same step twice!

      for (const p of updatedPlayers) {
        const playerId = p.id || (p as OnlinePlayerDoc).uid;
        if (!playerId) continue;
        const pRef = doc(db, 'rooms', code, 'players', playerId);
        tx.update(pRef, {
          score: Math.max(0, Math.round(p.score)),
          streak: Math.max(0, Math.round(p.streak)),
          totalFooled: Math.max(0, Math.round(p.totalFooled)),
          totalCorrectVotes: Math.max(0, Math.round(p.totalCorrectVotes)),
          lastDelta: Math.round(p.lastDelta),
          powerCardUsed: Boolean(p.powerCardUsed),
        });
      }

      tx.update(roomRef, {
        scoredStepKey: stepKey,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}`);
  }
}

export async function hostStartGameRound(
  code: string,
  players: OnlinePlayerDoc[],
  nextGameRound: number,
  nextOverdrive: boolean,
  resetScores: boolean
): Promise<void> {
  const roomRef = doc(db, 'rooms', code);
  const seed = Math.floor(Math.random() * 100000000) + 1;
  const l2Ids = seededShuffle(l2Data.questions, seed + 1).slice(0, 3).map((q) => q.id);
  const l4Set = seededShuffle(l4Data.sets, seed + 2)[0];
  const l5Ids = seededShuffle(l5Data.cards, seed + 3).slice(0, 6).map((c) => c.id);
  const invertIdx = seededShuffle([1, 2, 3, 4, 5], seed + 4).slice(0, 2);

  await runTransaction(db, async (tx) => {
    for (const p of players) {
      const pRef = doc(db, 'rooms', code, 'players', p.uid);
      tx.update(pRef, {
        locked: false,
        lastDelta: 0,
        powerCard: 'none',
        powerCardUsed: false,
        ...(resetScores
          ? {
              score: 0,
              streak: 0,
              totalFooled: 0,
              totalCorrectVotes: 0,
            }
          : {}),
      });
    }

    tx.update(roomRef, {
      status: 'playing',
      gameRound: nextGameRound,
      level: 1,
      step: 0,
      phase: 'level_intro',
      phaseEndsAt: null,
      roundSeed: seed,
      overdrive: nextOverdrive,
      scoredStepKey: '',
      l2QuestionIds: l2Ids,
      l3TargetIds: [],
      l4WordSetId: l4Set.id,
      l5CardIds: l5Ids,
      l5InvertIndices: invertIdx,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostResetLastDelta(code: string, players: OnlinePlayerDoc[]): Promise<void> {
  await Promise.all(
    players.map((p) =>
      updateDoc(doc(db, 'rooms', code, 'players', p.uid), {
        lastDelta: 0,
        locked: false,
      }).catch(() => {})
    )
  );
}

export async function checkSeatExists(code: string): Promise<boolean> {
  if (!auth.currentUser) {
    try {
      await ensureAnonymousAuth();
    } catch {
      return false;
    }
  }
  const uid = auth.currentUser?.uid;
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, 'rooms', code, 'players', uid));
    return snap.exists();
  } catch {
    return false;
  }
}
