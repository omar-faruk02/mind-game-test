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
import { db } from '../../lib/firebase';
import {
  createOnlineRoom,
  joinOnlineRoom,
  type OnlinePlayerDoc,
} from '../../services/onlineRoom';
import { NUMBER_STORM_CONFIG } from './config';
import {
  assignSurpriseSchedule,
  dealHands,
  getAvailablePowers,
  pickRandomCard,
  pickRandomSpyCard,
  resolveAutoPowerPick,
  resolveCardPasses,
  resolveRound,
} from './engine';
import type {
  NsPhase,
  NsReaction,
  NsRoundOutcome,
  PowerId,
  SurpriseType,
} from './types';

export interface NsStateDoc {
  gameRound: number;
  phase: NsPhase;
  roundNumber: number;
  phaseEndsAt: Timestamp | null;
  playerOrder: string[];
  surpriseSchedule: Record<string, SurpriseType>;
  scores: Record<string, number>;
  steals: Record<string, number>;
  predictions: Record<string, number | null>;
  lastOutcome: NsRoundOutcome | null;
  resolvedStepKey: string;
  lockedUids: string[];
  updatedAt?: Timestamp;
}

export interface NsHandDoc {
  uid: string;
  gameRound: number;
  hand: number[];
  passedOut?: number[];
  receivedIn?: number[];
  pickedPowers?: PowerId[];
  usedPowers?: PowerId[];
  lastSpyReveal?: {
    targetId: string;
    targetName: string;
    card: number;
    round: number;
  } | null;
  updatedAt?: Timestamp;
}

export interface NsMoveDoc {
  ownerUid: string;
  gameRound: number;
  kind: 'pass' | 'power_pick' | 'predict' | 'spy' | 'play';
  stepKey: string;
  passCards?: number[];
  powers?: PowerId[];
  prediction?: number;
  card?: number;
  power?: PowerId | null;
  spyTargetId?: string | null;
  timedOut?: boolean;
  createdAt?: Timestamp;
}

export interface NsReactionDoc {
  uid: string;
  content: string;
  kind: 'emoji' | 'line';
  sentAt?: Timestamp;
}

export function nsStepKey(gameRound: number, phase: string, roundNumber = 0): string {
  return `r${gameRound}_${phase}_${roundNumber}`;
}

export function makeEndsAt(seconds: number, serverOffsetMs: number): Timestamp {
  return Timestamp.fromMillis(Date.now() + serverOffsetMs + Math.round(seconds * 1000));
}

export async function isNumberStormRoom(code: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'rooms', code, 'nsState', 'main'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function createNumberStormRoom(displayName: string): Promise<string> {
  const code = await createOnlineRoom(displayName);
  await setDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
    gameRound: 1,
    phase: 'lobby',
    roundNumber: 0,
    phaseEndsAt: null,
    playerOrder: [],
    surpriseSchedule: {},
    scores: {},
    steals: {},
    predictions: {},
    lastOutcome: null,
    resolvedStepKey: '',
    lockedUids: [],
    updatedAt: serverTimestamp(),
  });
  return code;
}

export async function joinNumberStormRoom(
  code: string,
  displayName: string
): Promise<'joined' | 'reconnected'> {
  return joinOnlineRoom(code, displayName);
}

export function subscribeNsState(
  code: string,
  onData: (state: NsStateDoc | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'rooms', code, 'nsState', 'main'), (snap) => {
    onData(snap.exists() ? (snap.data() as NsStateDoc) : null);
  });
}

export function subscribeOwnNsHand(
  code: string,
  uid: string,
  onData: (hand: NsHandDoc | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'rooms', code, 'nsHands', uid), (snap) => {
    onData(snap.exists() ? (snap.data() as NsHandDoc) : null);
  });
}

export function subscribeNsReactions(
  code: string,
  onData: (list: NsReaction[]) => void
): Unsubscribe {
  return onSnapshot(query(collection(db, 'rooms', code, 'nsReactions'), limit(5)), (snap) => {
    const list: NsReaction[] = snap.docs
      .map((d) => {
        const data = d.data() as NsReactionDoc;
        const sentAtMs = data.sentAt?.toMillis() ?? Date.now();
        return {
          id: `${data.uid}_${sentAtMs}`,
          playerId: data.uid,
          content: data.content,
          kind: data.kind,
          sentAtMs,
        };
      });
    onData(list);
  });
}

export function subscribeHostNsMoves(
  code: string,
  stepKey: string,
  onData: (moves: NsMoveDoc[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'rooms', code, 'nsMoves'),
    where('stepKey', '==', stepKey),
    limit(12)
  );
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => d.data() as NsMoveDoc));
  });
}

export async function sendNsReaction(
  code: string,
  uid: string,
  content: string,
  kind: 'emoji' | 'line'
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'rooms', code, 'nsReactions', uid), {
      uid,
      content: content.slice(0, 40),
      kind,
      sentAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function submitNsMove(
  code: string,
  uid: string,
  payload: Omit<NsMoveDoc, 'ownerUid' | 'createdAt'>
): Promise<void> {
  const moveId = `${payload.stepKey}_${payload.kind}_${uid}`;
  try {
    await setDoc(doc(db, 'rooms', code, 'nsMoves', moveId), {
      ownerUid: uid,
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('submitNsMove error:', err);
  }
}

export async function hostStartNsGame(
  code: string,
  players: OnlinePlayerDoc[],
  nextGameRound: number,
  serverOffsetMs: number
): Promise<void> {
  const cfg = NUMBER_STORM_CONFIG;
  const order = players.map((p) => p.uid);
  const dealt = dealHands(order, cfg);
  const schedule = assignSurpriseSchedule(cfg);
  const scheduleStr: Record<string, SurpriseType> = {};
  for (const [k, v] of Object.entries(schedule)) {
    scheduleStr[String(k)] = v;
  }

  const scores: Record<string, number> = {};
  const steals: Record<string, number> = {};
  const predictions: Record<string, number | null> = {};
  order.forEach((uid) => {
    scores[uid] = 0;
    steals[uid] = 0;
    predictions[uid] = null;
  });

  await runTransaction(db, async (tx) => {
    for (const uid of order) {
      tx.set(doc(db, 'rooms', code, 'nsHands', uid), {
        uid,
        gameRound: nextGameRound,
        hand: dealt[uid],
        passedOut: [],
        receivedIn: [],
        pickedPowers: [],
        usedPowers: [],
        lastSpyReveal: null,
        updatedAt: serverTimestamp(),
      });
    }

    const firstPhase: NsPhase = cfg.features.cardPass
      ? 'pass'
      : cfg.features.powerPick
        ? 'power_pick'
        : cfg.features.prediction
          ? 'predict'
          : 'round_intro';

    const firstTimer =
      firstPhase === 'pass'
        ? makeEndsAt(cfg.timers.passSec, serverOffsetMs)
        : firstPhase === 'power_pick'
          ? makeEndsAt(cfg.timers.powerPickSec, serverOffsetMs)
          : firstPhase === 'predict'
            ? makeEndsAt(cfg.timers.predictionSec, serverOffsetMs)
            : null;

    tx.update(doc(db, 'rooms', code, 'nsState', 'main'), {
      gameRound: nextGameRound,
      phase: 'dealing',
      roundNumber: firstPhase === 'round_intro' ? 1 : 0,
      phaseEndsAt: makeEndsAt(1.8, serverOffsetMs),
      playerOrder: order,
      surpriseSchedule: scheduleStr,
      scores,
      steals,
      predictions,
      lastOutcome: null,
      resolvedStepKey: '',
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });

    // Save target phase transition via a short follow-up call outside tx
    void firstTimer;
  });

  await updateDoc(doc(db, 'rooms', code), {
    status: 'playing',
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function hostAdvanceFromDealing(
  code: string,
  serverOffsetMs: number
): Promise<void> {
  const cfg = NUMBER_STORM_CONFIG;
  const nextPhase: NsPhase = cfg.features.cardPass
    ? 'pass'
    : cfg.features.powerPick
      ? 'power_pick'
      : cfg.features.prediction
        ? 'predict'
        : 'round_intro';
  const endsAt = !cfg.features.timersEnabled
    ? null
    : nextPhase === 'pass'
      ? makeEndsAt(cfg.timers.passSec, serverOffsetMs)
      : nextPhase === 'power_pick'
        ? makeEndsAt(cfg.timers.powerPickSec, serverOffsetMs)
        : nextPhase === 'predict'
          ? makeEndsAt(cfg.timers.predictionSec, serverOffsetMs)
          : null;

  await updateDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
    phase: nextPhase,
    roundNumber: nextPhase === 'round_intro' ? 1 : 0,
    phaseEndsAt: endsAt,
    lockedUids: [],
    updatedAt: serverTimestamp(),
  });
}

export async function hostUpdateLockedUids(
  code: string,
  lockedUids: string[]
): Promise<void> {
  await updateDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
    lockedUids,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function hostResolvePassPhase(
  code: string,
  state: NsStateDoc,
  moves: NsMoveDoc[],
  serverOffsetMs: number
): Promise<void> {
  const stepKey = nsStepKey(state.gameRound, 'pass', 0);
  if (state.resolvedStepKey === stepKey) return;
  const cfg = NUMBER_STORM_CONFIG;

  const handsSnap = await getDocs(query(collection(db, 'rooms', code, 'nsHands'), limit(6)));
  const handsMap: Record<string, number[]> = {};
  handsSnap.docs.forEach((d) => {
    const h = d.data() as NsHandDoc;
    handsMap[h.uid] = h.hand ?? [];
  });

  const passes: Record<string, number[]> = {};
  moves
    .filter((m) => m.kind === 'pass')
    .forEach((m) => {
      passes[m.ownerUid] = m.passCards ?? [];
    });

  const { newHands, passedOut, receivedIn } = resolveCardPasses(
    state.playerOrder,
    handsMap,
    passes,
    cfg.passCardCount
  );

  const nextPhase: NsPhase = cfg.features.powerPick
    ? 'power_pick'
    : cfg.features.prediction
      ? 'predict'
      : 'round_intro';
  const endsAt = !cfg.features.timersEnabled
    ? null
    : nextPhase === 'power_pick'
      ? makeEndsAt(cfg.timers.powerPickSec, serverOffsetMs)
      : nextPhase === 'predict'
        ? makeEndsAt(cfg.timers.predictionSec, serverOffsetMs)
        : null;

  await runTransaction(db, async (tx) => {
    const sRef = doc(db, 'rooms', code, 'nsState', 'main');
    const cur = (await tx.get(sRef)).data() as NsStateDoc;
    if (cur.resolvedStepKey === stepKey) return;

    for (const uid of state.playerOrder) {
      tx.update(doc(db, 'rooms', code, 'nsHands', uid), {
        hand: newHands[uid],
        passedOut: passedOut[uid],
        receivedIn: receivedIn[uid],
        updatedAt: serverTimestamp(),
      });
    }

    tx.update(sRef, {
      phase: nextPhase,
      roundNumber: nextPhase === 'round_intro' ? 1 : 0,
      phaseEndsAt: endsAt,
      resolvedStepKey: stepKey,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostResolvePowerPick(
  code: string,
  state: NsStateDoc,
  moves: NsMoveDoc[],
  serverOffsetMs: number
): Promise<void> {
  const stepKey = nsStepKey(state.gameRound, 'power_pick', 0);
  if (state.resolvedStepKey === stepKey) return;
  const cfg = NUMBER_STORM_CONFIG;

  const moveMap = new Map(moves.filter((m) => m.kind === 'power_pick').map((m) => [m.ownerUid, m]));
  const avail = getAvailablePowers(cfg);

  const nextPhase: NsPhase = cfg.features.prediction ? 'predict' : 'round_intro';
  const endsAt =
    cfg.features.timersEnabled && nextPhase === 'predict'
      ? makeEndsAt(cfg.timers.predictionSec, serverOffsetMs)
      : null;

  await runTransaction(db, async (tx) => {
    const sRef = doc(db, 'rooms', code, 'nsState', 'main');
    const cur = (await tx.get(sRef)).data() as NsStateDoc;
    if (cur.resolvedStepKey === stepKey) return;

    for (const uid of state.playerOrder) {
      const m = moveMap.get(uid);
      const picked =
        avail.length > 0 ? resolveAutoPowerPick(m?.powers ?? [], cfg) : [];
      tx.update(doc(db, 'rooms', code, 'nsHands', uid), {
        pickedPowers: picked,
        usedPowers: [],
        updatedAt: serverTimestamp(),
      });
    }

    tx.update(sRef, {
      phase: nextPhase,
      roundNumber: nextPhase === 'round_intro' ? 1 : 0,
      phaseEndsAt: endsAt,
      resolvedStepKey: stepKey,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostResolvePrediction(
  code: string,
  state: NsStateDoc,
  moves: NsMoveDoc[]
): Promise<void> {
  const stepKey = nsStepKey(state.gameRound, 'predict', 0);
  if (state.resolvedStepKey === stepKey) return;
  const moveMap = new Map(moves.filter((m) => m.kind === 'predict').map((m) => [m.ownerUid, m]));

  const predictions: Record<string, number | null> = {};
  for (const uid of state.playerOrder) {
    const val = moveMap.get(uid)?.prediction;
    predictions[uid] =
      typeof val === 'number' && val >= 0 && val <= NUMBER_STORM_CONFIG.totalRounds
        ? val
        : Math.floor(Math.random() * 5);
  }

  await runTransaction(db, async (tx) => {
    const sRef = doc(db, 'rooms', code, 'nsState', 'main');
    const cur = (await tx.get(sRef)).data() as NsStateDoc;
    if (cur.resolvedStepKey === stepKey) return;

    tx.update(sRef, {
      predictions,
      phase: 'round_intro',
      roundNumber: 1,
      phaseEndsAt: null,
      resolvedStepKey: stepKey,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostStartRoundPlay(
  code: string,
  roundNumber: number,
  serverOffsetMs: number
): Promise<void> {
  await updateDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
    phase: 'play',
    roundNumber,
    phaseEndsAt: NUMBER_STORM_CONFIG.features.timersEnabled
      ? makeEndsAt(NUMBER_STORM_CONFIG.timers.roundPlaySec, serverOffsetMs)
      : null,
    lockedUids: [],
    updatedAt: serverTimestamp(),
  });
}

export async function hostFulfillSpyRequest(
  code: string,
  roundNumber: number,
  spierUid: string,
  targetUid: string,
  targetName: string
): Promise<void> {
  const spierRef = doc(db, 'rooms', code, 'nsHands', spierUid);
  const targetRef = doc(db, 'rooms', code, 'nsHands', targetUid);

  await runTransaction(db, async (tx) => {
    const spierSnap = await tx.get(spierRef);
    const targetSnap = await tx.get(targetRef);
    if (!spierSnap.exists() || !targetSnap.exists()) return;
    const spier = spierSnap.data() as NsHandDoc;
    const target = targetSnap.data() as NsHandDoc;

    // Prevent double fulfilling same round or unauthorized reuse
    if (spier.lastSpyReveal?.round === roundNumber) return;
    if (!(spier.pickedPowers ?? []).includes('spy')) return;
    if ((spier.usedPowers ?? []).includes('spy')) return;

    const card = pickRandomSpyCard(target.hand ?? []);
    if (card === null) return;

    tx.update(spierRef, {
      usedPowers: [...(spier.usedPowers ?? []), 'spy'],
      lastSpyReveal: {
        targetId: targetUid,
        targetName,
        card,
        round: roundNumber,
      },
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostResolveRoundPlay(
  code: string,
  state: NsStateDoc,
  players: OnlinePlayerDoc[],
  moves: NsMoveDoc[],
  serverOffsetMs: number
): Promise<void> {
  const stepKey = nsStepKey(state.gameRound, 'play', state.roundNumber);
  if (state.resolvedStepKey === stepKey) return;

  const handsSnap = await getDocs(query(collection(db, 'rooms', code, 'nsHands'), limit(6)));
  const handsMap = new Map<string, NsHandDoc>();
  handsSnap.docs.forEach((d) => {
    const h = d.data() as NsHandDoc;
    handsMap.set(h.uid, h);
  });

  const playMap = new Map(moves.filter((m) => m.kind === 'play').map((m) => [m.ownerUid, m]));
  const nameMap: Record<string, { name: string }> = {};
  players.forEach((p) => {
    nameMap[p.uid] = { name: p.name };
  });

  const rawPlays = state.playerOrder.map((uid) => {
    const handDoc = handsMap.get(uid);
    const hand = handDoc?.hand ?? [];
    const move = playMap.get(uid);
    let card = move?.card;
    let timedOut = false;
    if (typeof card !== 'number' || !hand.includes(card)) {
      card = pickRandomCard(hand);
      timedOut = true;
    }

    let power: PowerId | null = move?.power ?? null;
    const picked = handDoc?.pickedPowers ?? [];
    const used = handDoc?.usedPowers ?? [];
    // Validate power ownership (note: spy is already marked used when fulfilled)
    if (power && power !== 'spy') {
      if (!picked.includes(power) || used.includes(power)) {
        power = null;
      }
    } else if (power === 'spy') {
      power = handDoc?.lastSpyReveal?.round === state.roundNumber ? 'spy' : null;
    }

    return {
      playerId: uid,
      card,
      power,
      spyTargetId: move?.spyTargetId ?? null,
      timedOut,
    };
  });

  const surprise = (state.surpriseSchedule?.[String(state.roundNumber)] ?? 'normal') as SurpriseType;
  const outcome = resolveRound(state.roundNumber, surprise, rawPlays, nameMap, NUMBER_STORM_CONFIG);

  const nextScores = { ...(state.scores ?? {}) };
  nextScores[outcome.finalWinnerId] = (nextScores[outcome.finalWinnerId] ?? 0) + outcome.danValue;
  const nextSteals = { ...(state.steals ?? {}) };
  if (outcome.stolenByPlayerId) {
    nextSteals[outcome.stolenByPlayerId] = (nextSteals[outcome.stolenByPlayerId] ?? 0) + 1;
  }

  await runTransaction(db, async (tx) => {
    const sRef = doc(db, 'rooms', code, 'nsState', 'main');
    const cur = (await tx.get(sRef)).data() as NsStateDoc;
    if (cur.resolvedStepKey === stepKey) return;

    for (const p of rawPlays) {
      const hDoc = handsMap.get(p.playerId);
      if (!hDoc) continue;
      const nextHand = (hDoc.hand ?? []).filter((c) => c !== p.card);
      const nextUsed =
        p.power && p.power !== 'spy' && !(hDoc.usedPowers ?? []).includes(p.power)
          ? [...(hDoc.usedPowers ?? []), p.power]
          : (hDoc.usedPowers ?? []);
      tx.update(doc(db, 'rooms', code, 'nsHands', p.playerId), {
        hand: nextHand,
        usedPowers: nextUsed,
        updatedAt: serverTimestamp(),
      });
    }

    tx.update(sRef, {
      scores: nextScores,
      steals: nextSteals,
      lastOutcome: outcome,
      phase: 'reveal',
      phaseEndsAt: NUMBER_STORM_CONFIG.features.timersEnabled
        ? makeEndsAt(NUMBER_STORM_CONFIG.timers.revealSec + 1, serverOffsetMs)
        : null,
      resolvedStepKey: stepKey,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
  });
}

export async function hostNextAfterReveal(
  code: string,
  state: NsStateDoc
): Promise<void> {
  if (state.roundNumber >= NUMBER_STORM_CONFIG.totalRounds) {
    await updateDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
      phase: 'finished',
      phaseEndsAt: null,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'rooms', code), {
      status: 'finished',
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  } else {
    await updateDoc(doc(db, 'rooms', code, 'nsState', 'main'), {
      phase: 'round_intro',
      roundNumber: state.roundNumber + 1,
      phaseEndsAt: null,
      lockedUids: [],
      updatedAt: serverTimestamp(),
    });
  }
}
