import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Loader2,
  Lock,
  RotateCcw,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import l2Data from '../data/l2Questions.json';
import l3Data from '../data/l3Decoys.json';
import l4Data from '../data/l4WordSets.json';
import l5Data from '../data/l5Cards.json';
import { HoldToReveal } from '../components/HoldToReveal';
import { ServerTimerBar } from '../components/ServerTimerBar';
import { LobbyScreen } from './LobbyScreen';
import { FinalAwardsScreen } from './FinalAwardsScreen';
import {
  clearOnlineSession,
  deriveOwnL1Secret,
  deriveOwnL4SecretWord,
  fetchOwnSecret,
  fetchRoundSecrets,
  fetchSubmissionsByKind,
  hostCommitStepScores,
  hostResetLastDelta,
  hostResetLocks,
  hostStartGameRound,
  hostUpdateRoom,
  leaveOnlineRoom,
  makeServerTimestampAfter,
  setPlayerLocked,
  setPlayerPowerCard,
  subscribeToPlayers,
  subscribeToRoom,
  tryClaimHostIfStale,
  updateHeartbeat,
  writeOwnSecret,
  writeSubmission,
  type OnlinePlayerDoc,
  type OnlineRoomDoc,
  type OnlineSecretDoc,
  type OnlineSubmissionDoc,
} from '../services/onlineRoom';
import type {
  L1RoundResult,
  L1Submission,
  L1VoteEntry,
  L2Answer,
  L2Question,
  L2QuestionResult,
  L3Answer,
  L3Question,
  L3QuestionResult,
  L4GuessEntry,
  L4RoundResult,
  L4Submission,
  L5Answer,
  L5Card,
  L5CardResult,
  Player,
  PowerCard,
  TruthOrBluff,
} from '../types/game';
import { auth } from '../lib/firebase';
import { playSound, vibrate } from '../utils/audio';
import { seededShuffle } from '../utils/seededRandom';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getL1PromptText,
  getL5Statement,
  localizeL2Question,
  localizeL4WordSet,
  translateL3Option,
  translateL4Word,
  translateRoastText,
} from '../data/i18nContent';
import {
  applyL1RoundResult,
  applyL4RoundResult,
  computeAwards,
  scoreL1Round,
  scoreL2Question,
  scoreL3Question,
  scoreL4Round,
  scoreL5Card,
} from '../utils/scoring';

const BASE_L1_TIMER = 60;
const BASE_VOTE_TIMER = 45;
const BASE_L2_TIMER = 30;
const BASE_L3_TIMER = 35;
const BASE_L4_TIMER = 45;
const BASE_L5_TIMERS = [40, 38, 36, 34, 32, 30];

interface OnlineGameScreenProps {
  roomCode: string;
  muted: boolean;
  onExitToHome: () => void;
}

export function OnlineGameScreen({
  roomCode,
  muted,
  onExitToHome,
}: OnlineGameScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const myUid = auth.currentUser?.uid ?? '';
  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [players, setPlayers] = useState<OnlinePlayerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);

  // Per-phase local drafts (never written on keystroke!)
  const [mySecret, setMySecret] = useState<OnlineSecretDoc | null>(null);
  const [draftText, setDraftText] = useState('');
  const [draftHintError, setDraftHintError] = useState('');
  const [draftVotes, setDraftVotes] = useState<Record<string, string>>({});
  const [armedPowerTarget, setArmedPowerTarget] = useState<string | null>(null);
  const [l5UsePower, setL5UsePower] = useState(false);
  const [selectedPowerDraft, setSelectedPowerDraft] = useState<'none' | 'shield' | 'reverse'>('none');

  // Fetched data for voting & reveal
  const [voteTargets, setVoteTargets] = useState<OnlineSubmissionDoc[]>([]);
  const [l1Reveal, setL1Reveal] = useState<L1RoundResult | null>(null);
  const [l2Reveal, setL2Reveal] = useState<L2QuestionResult | null>(null);
  const [l3Reveal, setL3Reveal] = useState<L3QuestionResult | null>(null);
  const [l4Reveal, setL4Reveal] = useState<L4RoundResult | null>(null);
  const [l5Reveal, setL5Reveal] = useState<L5CardResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const scoredKeyRef = useRef<string>('');
  const revealLoadedKeyRef = useRef<string>('');
  const playersRef = useRef<OnlinePlayerDoc[]>([]);
  const roomRef = useRef<OnlineRoomDoc | null>(null);
  const secretWriteKeyRef = useRef<string>('');
  const advanceGuardRef = useRef<string>('');

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  // Subscribe to room & players (only 2 live listeners!)
  useEffect(() => {
    if (!myUid) return;
    setLoading(true);
    setSyncError('');

    const unsubRoom = subscribeToRoom(
      roomCode,
      (nextRoom) => {
        if (!nextRoom) {
          clearOnlineSession();
          setSyncError(
            isEn
              ? 'This room no longer exists or was closed.'
              : 'রুমটা আর নেই বা বন্ধ হয়ে গেছে।'
          );
          setLoading(false);
          return;
        }
        if (nextRoom.updatedAt) {
          const offset = nextRoom.updatedAt.toMillis() - Date.now();
          if (Math.abs(offset) < 120000) {
            setServerOffsetMs(offset);
          }
        }
        setRoom(nextRoom);
        setLoading(false);
      },
      () => {
        setSyncError(isEn ? 'Could not connect to the room.' : 'রুমের সাথে কানেক্ট করা যায়নি।');
        setLoading(false);
      }
    );

    const unsubPlayers = subscribeToPlayers(
      roomCode,
      (list) => setPlayers(list),
      () =>
        setSyncError(
          isEn ? 'Failed to load player list.' : 'প্লেয়ারদের তথ্য লোড করতে সমস্যা হয়েছে।'
        )
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomCode, myUid, isEn]);

  // Low-frequency heartbeat (every 20s) + host stale watchdog (every 15s)
  useEffect(() => {
    if (!myUid) return;
    updateHeartbeat(roomCode, myUid);
    const hb = window.setInterval(() => {
      if (!document.hidden) {
        updateHeartbeat(roomCode, myUid);
      }
    }, 20000);

    const wd = window.setInterval(() => {
      const r = roomRef.current;
      const ps = playersRef.current;
      if (r && ps.length > 1) {
        tryClaimHostIfStale(roomCode, myUid, ps, r, serverOffsetMs);
      }
    }, 15000);

    return () => {
      window.clearInterval(hb);
      window.clearInterval(wd);
    };
  }, [roomCode, myUid, serverOffsetMs]);

  const myPlayer = useMemo(
    () => players.find((p) => p.uid === myUid) ?? null,
    [players, myUid]
  );

  const isHost = Boolean(room && room.hostUid === myUid);

  // Active players for current level (late joiners play from next level)
  const activePlayers = useMemo(() => {
    if (!room) return [];
    return players.filter((p) => (p.joinedFromLevel ?? 1) <= room.level);
  }, [players, room]);

  const isLateJoinWaiting = Boolean(
    room && myPlayer && room.status === 'playing' && myPlayer.joinedFromLevel > room.level
  );

  const scaleTimer = useCallback(
    (base: number) => (room?.overdrive ? Math.max(2, Number((base * 0.8).toFixed(1))) : base),
    [room?.overdrive]
  );

  const currentL2Question: L2Question | null = useMemo(() => {
    if (!room || room.level !== 2) return null;
    const qId = room.l2QuestionIds?.[room.step];
    return (l2Data.questions as L2Question[]).find((q) => q.id === qId) ?? null;
  }, [room]);

  const currentL3Question: L3Question | null = useMemo(() => {
    if (!room || room.level !== 3) return null;
    const targetUid = room.l3TargetIds?.[room.step];
    if (!targetUid) return null;
    const targetPlayer = players.find((p) => p.uid === targetUid);
    const realSub = voteTargets.find((s) => s.ownerUid === targetUid);
    const realLine = realSub?.text?.trim() ?? '';
    if (!realLine) return null;

    const decoys = seededShuffle(l3Data.decoys as string[], room.roundSeed + room.step * 31)
      .filter((d) => d.trim().toLowerCase() !== realLine.toLowerCase())
      .slice(0, 3);
    const options = seededShuffle([realLine, ...decoys], room.roundSeed + room.step * 43);

    return {
      id: `l3_${room.step}_${targetUid}`,
      targetPlayerId: targetUid,
      targetPlayerName: targetPlayer?.name ?? 'প্লেয়ার',
      options,
      correctIndex: options.indexOf(realLine),
    };
  }, [players, room, voteTargets]);

  const currentL4WordSet = useMemo(() => {
    if (!room) return l4Data.sets[0];
    return l4Data.sets.find((s) => s.id === room.l4WordSetId) ?? l4Data.sets[0];
  }, [room]);

  const currentL5Card: L5Card | null = useMemo(() => {
    if (!room || room.level !== 5) return null;
    const id = room.l5CardIds?.[room.step];
    const base = l5Data.cards.find((c) => c.id === id);
    if (!base) return null;
    const inverted = (room.l5InvertIndices ?? []).includes(room.step);
    return {
      ...base,
      inverted,
      timerSec: scaleTimer(BASE_L5_TIMERS[room.step] ?? 30),
    };
  }, [room, scaleTimer]);

  // Reset local drafts on phase/step change
  const phaseKey = room ? `${room.gameRound}_${room.level}_${room.step}_${room.phase}` : '';
  useEffect(() => {
    setDraftText('');
    setDraftHintError('');
    setDraftVotes({});
    setArmedPowerTarget(null);
    setL5UsePower(false);
    setSelectedPowerDraft('none');
    setSubmitting(false);
    advanceGuardRef.current = '';
  }, [phaseKey]);

  // Ensure own secret exists during L1/L4 secret phase
  useEffect(() => {
    if (!room || !myPlayer || isLateJoinWaiting) return;
    if (room.phase !== 'secret' || (room.level !== 1 && room.level !== 4)) return;
    const key = `${room.gameRound}_${room.level}_${myUid}`;
    if (secretWriteKeyRef.current === key) return;
    secretWriteKeyRef.current = key;

    (async () => {
      const existing = await fetchOwnSecret(roomCode, room.gameRound, room.level as 1 | 4, myUid);
      if (existing) {
        setMySecret(existing);
        return;
      }
      if (room.level === 1) {
        const { prompt, order } = deriveOwnL1Secret(room, myUid, activePlayers);
        const payload: OnlineSecretDoc = {
          uid: myUid,
          gameRound: room.gameRound,
          level: 1,
          l1PromptId: prompt.id,
          l1PromptText: prompt.text,
          l1Order: order,
        };
        await writeOwnSecret(roomCode, room.gameRound, 1, myUid, payload);
        setMySecret(payload);
      } else {
        const word = deriveOwnL4SecretWord(room, myUid);
        const payload: OnlineSecretDoc = {
          uid: myUid,
          gameRound: room.gameRound,
          level: 4,
          l4SecretWord: word,
        };
        await writeOwnSecret(roomCode, room.gameRound, 4, myUid, payload);
        setMySecret(payload);
      }
    })();
  }, [activePlayers, isLateJoinWaiting, myPlayer, myUid, room, roomCode]);

  // Load lines/hints when entering vote phase or L3 secret phase
  useEffect(() => {
    if (!room) return;
    if (room.phase === 'vote' && room.level === 1) {
      fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_line')
        .then((subs) => setVoteTargets(subs.filter((s) => !s.skipped && s.text?.trim())))
        .catch(() => {});
    } else if (room.phase === 'vote' && room.level === 4) {
      fetchSubmissionsByKind(roomCode, room.gameRound, 4, 0, 'l4_hint')
        .then((subs) => setVoteTargets(subs.filter((s) => !s.skipped && s.text?.trim())))
        .catch(() => {});
    } else if (room.phase === 'secret' && room.level === 3) {
      fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_line')
        .then((subs) => setVoteTargets(subs))
        .catch(() => {});
    }
  }, [phaseKey, room, roomCode]);

  // Reveal loader + Host idempotent transaction scorer
  useEffect(() => {
    if (!room || room.phase !== 'reveal') return;
    const stepKey = `${room.gameRound}_${room.level}_${room.step}`;
    if (revealLoadedKeyRef.current === stepKey) return;

    (async () => {
      const currentPlayers = playersRef.current
        .filter((p) => (p.joinedFromLevel ?? 1) <= room.level)
        .map((p) => ({ ...p, id: p.id || p.uid }));

      if (room.level === 1) {
        const [secrets, lines, votes] = await Promise.all([
          fetchRoundSecrets(roomCode, room.gameRound, 1),
          fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_line'),
          fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_vote'),
        ]);
        const secretMap = new Map(secrets.map((s) => [s.uid, s]));
        const lineMap = new Map(lines.map((l) => [l.ownerUid, l]));

        const l1Subs: L1Submission[] = currentPlayers.map((p) => {
          const sec = secretMap.get(p.uid);
          const ln = lineMap.get(p.uid);
          const text = ln?.text?.trim() ?? '';
          return {
            playerId: p.uid,
            promptId: sec?.l1PromptId ?? '',
            promptText: sec?.l1PromptText ?? 'প্রশ্ন',
            secretOrder: (sec?.l1Order === 'truth' || sec?.l1Order === 'bluff'
              ? sec.l1Order
              : 'truth') as TruthOrBluff,
            line: text,
            skipped: !ln || ln.skipped || !text,
          };
        });

        const l1Votes: L1VoteEntry[] = [];
        for (const v of votes) {
          for (const [targetId, guess] of Object.entries(v.votesMap ?? {})) {
            if (guess === 'truth' || guess === 'bluff') {
              l1Votes.push({ voterId: v.ownerUid, targetId, guess });
            }
          }
        }

        const result = scoreL1Round(currentPlayers, l1Subs, l1Votes);
        setL1Reveal(result);
        revealLoadedKeyRef.current = stepKey;

        if (isHost && room.scoredStepKey !== stepKey && scoredKeyRef.current !== stepKey) {
          scoredKeyRef.current = stepKey;
          const updated = applyL1RoundResult(currentPlayers, result);
          await hostCommitStepScores(roomCode, stepKey, updated);
        }
      } else if (room.level === 2 && currentL2Question) {
        const ansSubs = await fetchSubmissionsByKind(roomCode, room.gameRound, 2, room.step, 'l2_ans');
        const answers: L2Answer[] = ansSubs.map((a) => ({
          playerId: a.ownerUid,
          selectedIndex: a.skipped || a.choiceIndex === -1 ? null : (a.choiceIndex ?? null),
        }));
        const { result, updatedPlayers } = scoreL2Question(currentPlayers, currentL2Question, answers);
        setL2Reveal(result);
        revealLoadedKeyRef.current = stepKey;
        if (isHost && room.scoredStepKey !== stepKey && scoredKeyRef.current !== stepKey) {
          scoredKeyRef.current = stepKey;
          await hostCommitStepScores(roomCode, stepKey, updatedPlayers);
        }
      } else if (room.level === 3) {
        const [lines, ansSubs] = await Promise.all([
          fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_line'),
          fetchSubmissionsByKind(roomCode, room.gameRound, 3, room.step, 'l3_ans'),
        ]);
        const targetUid = room.l3TargetIds?.[room.step];
        const targetPlayer = playersRef.current.find((p) => p.uid === targetUid);
        const realSub = lines.find((s) => s.ownerUid === targetUid);
        const realLine = realSub?.text?.trim() ?? '';
        if (targetUid && realLine) {
          const decoys = seededShuffle(l3Data.decoys as string[], room.roundSeed + room.step * 31)
            .filter((d) => d.trim().toLowerCase() !== realLine.toLowerCase())
            .slice(0, 3);
          const options = seededShuffle([realLine, ...decoys], room.roundSeed + room.step * 43);
          const q: L3Question = {
            id: `l3_${room.step}_${targetUid}`,
            targetPlayerId: targetUid,
            targetPlayerName: targetPlayer?.name ?? 'প্লেয়ার',
            options,
            correctIndex: options.indexOf(realLine),
          };
          const answers: L3Answer[] = ansSubs.map((a) => ({
            playerId: a.ownerUid,
            selectedIndex: a.skipped || a.choiceIndex === -1 ? null : (a.choiceIndex ?? null),
          }));
          const { result, updatedPlayers } = scoreL3Question(currentPlayers, q, answers);
          setL3Reveal(result);
          revealLoadedKeyRef.current = stepKey;
          if (isHost && room.scoredStepKey !== stepKey && scoredKeyRef.current !== stepKey) {
            scoredKeyRef.current = stepKey;
            await hostCommitStepScores(roomCode, stepKey, updatedPlayers);
          }
        }
      } else if (room.level === 4) {
        const [secrets, hints, guesses] = await Promise.all([
          fetchRoundSecrets(roomCode, room.gameRound, 4),
          fetchSubmissionsByKind(roomCode, room.gameRound, 4, 0, 'l4_hint'),
          fetchSubmissionsByKind(roomCode, room.gameRound, 4, 0, 'l4_guess'),
        ]);
        const secretMap = new Map(secrets.map((s) => [s.uid, s]));
        const hintMap = new Map(hints.map((h) => [h.ownerUid, h]));

        const subs: L4Submission[] = currentPlayers.map((p) => {
          const sec = secretMap.get(p.uid);
          const hn = hintMap.get(p.uid);
          const text = hn?.text?.trim() ?? '';
          return {
            playerId: p.uid,
            secretWord: sec?.l4SecretWord ?? '',
            hint: text,
            skipped: !hn || hn.skipped || !text,
          };
        });

        const guessEntries: L4GuessEntry[] = [];
        for (const g of guesses) {
          for (const [targetId, word] of Object.entries(g.votesMap ?? {})) {
            guessEntries.push({
              guesserId: g.ownerUid,
              targetId,
              guessedWord: word,
              usedPowerCard: g.powerTargetUid === targetId ? g.usedPowerCard : 'none',
            });
          }
        }

        const result = scoreL4Round(currentPlayers, subs, guessEntries);
        setL4Reveal(result);
        revealLoadedKeyRef.current = stepKey;
        if (isHost && room.scoredStepKey !== stepKey && scoredKeyRef.current !== stepKey) {
          scoredKeyRef.current = stepKey;
          const updated = applyL4RoundResult(currentPlayers, result);
          await hostCommitStepScores(roomCode, stepKey, updated);
        }
      } else if (room.level === 5 && currentL5Card) {
        const ansSubs = await fetchSubmissionsByKind(roomCode, room.gameRound, 5, room.step, 'l5_ans');
        const answers: L5Answer[] = ansSubs.map((a) => ({
          playerId: a.ownerUid,
          choice: a.hasChoiceBool && !a.skipped ? Boolean(a.choiceBool) : null,
          usedPowerCard: a.usedPowerCard ?? 'none',
        }));
        const { result, updatedPlayers } = scoreL5Card(currentPlayers, currentL5Card, answers);
        setL5Reveal(result);
        revealLoadedKeyRef.current = stepKey;
        if (isHost && room.scoredStepKey !== stepKey && scoredKeyRef.current !== stepKey) {
          scoredKeyRef.current = stepKey;
          await hostCommitStepScores(roomCode, stepKey, updatedPlayers);
        }
      }
    })().catch((err) => console.error('Reveal load error:', err));
  }, [currentL2Question, currentL5Card, isHost, phaseKey, room, roomCode]);

  // Host advance helper when ALL active players locked OR timer expired
  const hostAdvancePhase = useCallback(async () => {
    const r = roomRef.current;
    if (!r || r.hostUid !== myUid) return;
    const key = `${r.gameRound}_${r.level}_${r.step}_${r.phase}`;
    if (advanceGuardRef.current === key) return;
    advanceGuardRef.current = key;

    const currentPlayers = playersRef.current;
    await hostResetLocks(roomCode, currentPlayers);

    if (r.phase === 'power_pick') {
      await hostUpdateRoom(roomCode, {
        level: 4,
        step: 0,
        phase: 'level_intro',
        phaseEndsAt: null,
      });
    } else if (r.phase === 'secret' && r.level === 1) {
      await hostUpdateRoom(roomCode, {
        phase: 'vote',
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_VOTE_TIMER), serverOffsetMs),
      });
    } else if (r.phase === 'secret' && r.level === 4) {
      await hostUpdateRoom(roomCode, {
        phase: 'vote',
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_VOTE_TIMER), serverOffsetMs),
      });
    } else {
      // Transition to reveal (scores committed by reveal effect with scoredStepKey guard)
      await hostUpdateRoom(roomCode, {
        phase: 'reveal',
        phaseEndsAt: null,
      });
    }
  }, [myUid, roomCode, scaleTimer, serverOffsetMs]);

  // Check if all active players locked
  useEffect(() => {
    if (!isHost || !room) return;
    if (!['secret', 'vote', 'power_pick'].includes(room.phase)) return;
    if (activePlayers.length === 0) return;

    // For L3, the writer of the target line doesn't answer
    const expected =
      room.level === 3 && room.phase === 'secret'
        ? activePlayers.filter((p) => p.uid !== room.l3TargetIds?.[room.step])
        : activePlayers;

    if (expected.length > 0 && expected.every((p) => p.locked)) {
      hostAdvancePhase();
    }
  }, [activePlayers, hostAdvancePhase, isHost, room]);

  // --- HOST TRANSITIONS ---
  const handleHostStartLevel = async () => {
    if (!room || !isHost) return;
    playSound('tap', muted);
    vibrate(12);
    await hostResetLocks(roomCode, players);

    if (room.level === 1) {
      await hostUpdateRoom(roomCode, {
        phase: 'secret',
        step: 0,
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L1_TIMER), serverOffsetMs),
      });
    } else if (room.level === 2) {
      await hostUpdateRoom(roomCode, {
        phase: 'secret',
        step: 0,
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L2_TIMER), serverOffsetMs),
      });
    } else if (room.level === 3) {
      if ((room.l3TargetIds ?? []).length === 0) {
        await hostUpdateRoom(roomCode, { phase: 'power_pick', phaseEndsAt: null });
      } else {
        await hostUpdateRoom(roomCode, {
          phase: 'secret',
          step: 0,
          phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L3_TIMER), serverOffsetMs),
        });
      }
    } else if (room.level === 4) {
      await hostUpdateRoom(roomCode, {
        phase: 'secret',
        step: 0,
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L4_TIMER), serverOffsetMs),
      });
    } else if (room.level === 5) {
      await hostUpdateRoom(roomCode, {
        phase: 'secret',
        step: 0,
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L5_TIMERS[0]), serverOffsetMs),
      });
    }
  };

  const handleHostNextFromReveal = async () => {
    if (!room || !isHost) return;
    playSound('tap', muted);
    await hostResetLocks(roomCode, players);

    if (room.level === 2 && room.step < 2) {
      await hostUpdateRoom(roomCode, {
        step: room.step + 1,
        phase: 'secret',
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L2_TIMER), serverOffsetMs),
      });
    } else if (room.level === 3 && room.step < (room.l3TargetIds?.length ?? 0) - 1) {
      await hostUpdateRoom(roomCode, {
        step: room.step + 1,
        phase: 'secret',
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L3_TIMER), serverOffsetMs),
      });
    } else if (room.level === 5 && room.step < 5) {
      const nextStep = room.step + 1;
      await hostUpdateRoom(roomCode, {
        step: nextStep,
        phase: 'secret',
        phaseEndsAt: makeServerTimestampAfter(scaleTimer(BASE_L5_TIMERS[nextStep] ?? 30), serverOffsetMs),
      });
    } else {
      await hostUpdateRoom(roomCode, { phase: 'leaderboard', phaseEndsAt: null });
    }
  };

  const handleHostNextFromLeaderboard = async () => {
    if (!room || !isHost) return;
    playSound('tap', muted);
    await hostResetLastDelta(roomCode, players);

    if (room.level === 1) {
      // Pick up to 3 valid L1 writers for L3 Receipt Memory now!
      const lines = await fetchSubmissionsByKind(roomCode, room.gameRound, 1, 0, 'l1_line');
      const validIds = seededShuffle(
        lines.filter((s) => !s.skipped && s.text?.trim()).map((s) => s.ownerUid),
        room.roundSeed + 99
      ).slice(0, 3);

      await hostUpdateRoom(roomCode, {
        level: 2,
        step: 0,
        phase: 'level_intro',
        l3TargetIds: validIds,
        phaseEndsAt: null,
      });
    } else if (room.level === 2) {
      await hostUpdateRoom(roomCode, {
        level: 3,
        step: 0,
        phase: 'level_intro',
        phaseEndsAt: null,
      });
    } else if (room.level === 3) {
      await hostUpdateRoom(roomCode, {
        phase: 'power_pick',
        phaseEndsAt: null,
      });
    } else if (room.level === 4) {
      await hostUpdateRoom(roomCode, {
        level: 5,
        step: 0,
        phase: 'level_intro',
        phaseEndsAt: null,
      });
    } else {
      await hostUpdateRoom(roomCode, {
        status: 'finished',
        phase: 'final',
        phaseEndsAt: null,
      });
    }
  };

  const handleLeave = async () => {
    playSound('tap', muted);
    if (myUid) {
      await leaveOnlineRoom(roomCode, myUid);
    }
    onExitToHome();
  };

  // --- PLAYER ACTIONS ---
  const submitL1Line = async () => {
    if (!room || !myPlayer || submitting) return;
    setSubmitting(true);
    const clean = draftText.trim().slice(0, 80);
    await writeSubmission(roomCode, myUid, room.gameRound, 1, 0, 'l1_line', {
      text: clean,
      skipped: clean.length === 0,
    });
    await setPlayerLocked(roomCode, myUid, true);
    playSound('lock', muted);
    vibrate(18);
  };

  const submitL1Votes = async () => {
    if (!room || !myPlayer || submitting) return;
    setSubmitting(true);
    await writeSubmission(roomCode, myUid, room.gameRound, 1, 0, 'l1_vote', {
      skipped: false,
      votesMap: draftVotes,
    });
    await setPlayerLocked(roomCode, myUid, true);
    playSound('lock', muted);
    vibrate(18);
  };

  const submitQuizAnswer = async (level: 2 | 3, choiceIndex: number | null) => {
    if (!room || !myPlayer || submitting) return;
    setSubmitting(true);
    await writeSubmission(
      roomCode,
      myUid,
      room.gameRound,
      level,
      room.step,
      level === 2 ? 'l2_ans' : 'l3_ans',
      {
        choiceIndex: choiceIndex ?? -1,
        skipped: choiceIndex === null,
      }
    );
    await setPlayerLocked(roomCode, myUid, true);
    playSound(choiceIndex === null ? 'error' : 'lock', muted);
    vibrate(15);
  };

  const submitPowerPick = async () => {
    if (!myPlayer || selectedPowerDraft === 'none' || submitting) return;
    setSubmitting(true);
    await setPlayerPowerCard(roomCode, myUid, selectedPowerDraft);
    playSound('lock', muted);
    vibrate(18);
  };

  const submitL4Hint = async (forceSkip = false) => {
    if (!room || !myPlayer || submitting) return;
    const clean = draftText.trim();
    const secretWord = mySecret?.l4SecretWord ?? '';
    const displaySecret = translateL4Word(secretWord, currentL4WordSet.id, lang);
    const sameAsSecret = (v: string) =>
      v.toLowerCase() === secretWord.trim().toLowerCase() ||
      v.toLowerCase() === displaySecret.trim().toLowerCase();

    if (!forceSkip && clean) {
      if (/\s/.test(clean)) {
        setDraftHintError(
          isEn
            ? 'Give a single-word hint (no spaces)!'
            : 'শুধু এক শব্দের হিন্ট দাও (স্পেস ছাড়া)!'
        );
        return;
      }
      if (sameAsSecret(clean)) {
        setDraftHintError(
          isEn
            ? 'You cannot write the secret word itself!'
            : 'নিজের আসল শব্দটাই লেখা যাবে না!'
        );
        return;
      }
    }
    setSubmitting(true);
    const invalid = !clean || /\s/.test(clean) || sameAsSecret(clean);
    await writeSubmission(roomCode, myUid, room.gameRound, 4, 0, 'l4_hint', {
      text: invalid ? '' : clean,
      skipped: invalid,
    });
    await setPlayerLocked(roomCode, myUid, true);
    playSound(invalid ? 'error' : 'lock', muted);
    vibrate(18);
  };

  const submitL4Guesses = async () => {
    if (!room || !myPlayer || submitting) return;
    setSubmitting(true);
    const card: PowerCard =
      armedPowerTarget && !myPlayer.powerCardUsed ? myPlayer.powerCard : 'none';
    await writeSubmission(roomCode, myUid, room.gameRound, 4, 0, 'l4_guess', {
      skipped: false,
      votesMap: draftVotes,
      usedPowerCard: card,
      powerTargetUid: armedPowerTarget ?? '',
    });
    await setPlayerLocked(roomCode, myUid, true);
    playSound('lock', muted);
    vibrate(18);
  };

  const submitL5Answer = async (choice: boolean | null) => {
    if (!room || !myPlayer || submitting) return;
    setSubmitting(true);
    const card: PowerCard = l5UsePower && !myPlayer.powerCardUsed ? myPlayer.powerCard : 'none';
    await writeSubmission(roomCode, myUid, room.gameRound, 5, room.step, 'l5_ans', {
      choiceBool: choice ?? false,
      hasChoiceBool: choice !== null,
      skipped: choice === null,
      usedPowerCard: card,
    });
    await setPlayerLocked(roomCode, myUid, true);
    playSound(choice === null ? 'error' : 'lock', muted);
    vibrate(14);
  };

  const endsAtMs = room?.phaseEndsAt?.toMillis() ?? null;

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-7 h-7 animate-spin text-[#8B5CF6]" />
        <p className="text-sm">{isEn ? 'Connecting to room...' : 'রুমের সাথে কানেক্ট হচ্ছে...'}</p>
      </div>
    );
  }

  if (syncError || !room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-2">
        <p className="text-base text-[#FCA5A5]">
          {syncError || (isEn ? 'Could not load room.' : 'রুম লোড করা যায়নি।')}
        </p>
        <button
          type="button"
          onClick={handleLeave}
          className="min-h-[50px] px-6 rounded-2xl bg-[#8B5CF6] text-white font-semibold"
        >
          {isEn ? 'Back to Home' : 'হোমে ফিরে যাও'}
        </button>
      </div>
    );
  }

  // --- LOBBY ---
  if (room.phase === 'lobby') {
    return (
      <LobbyScreen
        roomCode={roomCode}
        players={players}
        hostUid={room.hostUid}
        myUid={myUid}
        onStartGame={() =>
          hostStartGameRound(roomCode, players, room.gameRound, false, true)
        }
        onLeave={handleLeave}
      />
    );
  }

  // --- LATE JOINER WAITING SCREEN ---
  if (isLateJoinWaiting && room.phase !== 'final' && room.phase !== 'leaderboard') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-2 animate-screen-in">
        <div className="w-14 h-14 rounded-2xl bg-[#8B5CF6]/15 text-[#8B5CF6] flex items-center justify-center">
          <Clock className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-white">
          {isEn ? 'Joining next level!' : 'পরের লেভেল থেকে খেলবে!'}
        </h2>
        <p className="text-sm text-slate-300 max-w-[290px] leading-relaxed">
          {isEn
            ? `Level ${fmtNum(room.level)} is in progress. You’ll join everyone starting Level ${fmtNum(myPlayer?.joinedFromLevel ?? room.level + 1)}.`
            : `লেভেল ${fmtNum(room.level)} চলছে। তুমি পরের লেভেল (${fmtNum(myPlayer?.joinedFromLevel ?? room.level + 1)}) থেকে সবার সাথে যুক্ত হবে।`}
        </p>
      </div>
    );
  }

  // --- FINAL AWARDS ---
  if (room.phase === 'final') {
    const awards = computeAwards(players);
    return (
      <div className="flex-1 flex flex-col gap-3">
        <FinalAwardsScreen
          players={players}
          awards={awards}
          onRematch={() => {
            if (isHost) {
              hostStartGameRound(roomCode, players, room.gameRound + 1, false, true);
            }
          }}
          onOverdriveLoop={() => {
            if (isHost) {
              hostStartGameRound(roomCode, players, room.gameRound + 1, true, false);
            }
          }}
          onGoHome={handleLeave}
        />
        {!isHost && (
          <p className="text-xs text-center text-slate-400 pb-2">
            {isEn
              ? 'Only the host can start a rematch or overdrive loop.'
              : 'হোস্ট রি-ম্যাচ বা ওভারড্রাইভ লুপ শুরু করতে পারবে।'}
          </p>
        )}
      </div>
    );
  }

  // --- LEVEL INTRO ---
  if (room.phase === 'level_intro') {
    const titles: Record<number, { title: string; desc: string; pts: string }> = {
      1: {
        title: isEn ? 'Truth or Bluff' : 'সত্যি না চাপাবাজি',
        desc: isEn
          ? 'Check your secret order and write a one-line truth or bluff. Everyone plays together!'
          : 'সিক্রেট অর্ডার দেখে এক লাইনে সত্যি বা ব্ল্যাফ লেখো। সবাই একসাথে খেলছে!',
        pts: isEn ? 'Correct +100 · Fool someone +75/player' : 'সঠিক ভোট +১০০ · বোকা বানালে +৭৫/জন',
      },
      2: {
        title: isEn ? 'Reverse Logic' : 'উল্টো লজিক',
        desc: isEn
          ? '3 rapid questions, 30s each. Inverted rules — pick the wrong one!'
          : '৩টা ঝটপট প্রশ্ন, ৩০ সেকেন্ড করে। নিয়ম উল্টো — ভুলটা ধরো!',
        pts: isEn ? 'Right +100 · Wrong/timeout −50' : 'সঠিক +১০০ · ভুল/টাইম শেষ −৫০',
      },
      3: {
        title: isEn ? 'Receipt Memory' : 'রিসিট মেমোরি',
        desc: isEn
          ? 'Remember who wrote which L1 line! The writer sits out their own question.'
          : 'L1-এ কে কোন লাইন লিখেছিল মনে রাখো! লেখক ওই প্রশ্নে ভোট দেবে না।',
        pts: isEn ? 'Right +100 · Wrong 0' : 'সঠিক +১০০ · ভুল ০',
      },
      4: {
        title: isEn ? 'Double Bluff' : 'ডাবল ব্ল্যাফ',
        desc: isEn
          ? 'Write a one-word hint for your secret word. Others guess which word you got.'
          : 'নিজের গোপন শব্দ দেখে এক শব্দের হিন্ট লেখো। বাকিরা অনুমান করবে।',
        pts: isEn ? 'Right +100 · Miss +50/player for writer' : 'সঠিক +১০০ · ভুল করালে +৫০/জন',
      },
      5: {
        title: isEn ? 'Overdrive' : 'ওভারড্রাইভ',
        desc: isEn
          ? '6 fast True/False cards. On “Flipped!” pick the opposite answer!'
          : '৬টা সুপার ফাস্ট সত্যি/মিথ্যা কার্ড। “উল্টো!” দেখলে বিপরীত উত্তর!',
        pts: isEn ? 'Right +50 · Wrong/timeout −25' : 'সঠিক +৫০ · ভুল/টাইম শেষ −২৫',
      },
    };
    const info = titles[room.level];
    return (
      <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
        <div className="my-auto text-center flex flex-col items-center gap-3">
          <div className="text-sm font-semibold text-[#8B5CF6]">
            {isEn ? `Level ${fmtNum(room.level)} · of 5` : `লেভেল ${fmtNum(room.level)} · ৫ এর মধ্যে`}
          </div>
          <h2 className="text-4xl font-bold text-white">{info.title}</h2>
          <p className="text-base text-slate-300 max-w-[300px] leading-relaxed">{info.desc}</p>
          <div className="text-xs font-medium text-[#22C55E] pt-1">{info.pts}</div>
          {room.overdrive && (
            <div className="text-xs font-semibold text-[#F59E0B] inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />{' '}
              {isEn ? 'Overdrive · 20% faster timers' : 'ওভারড্রাইভ · টাইমার ২০% দ্রুত'}
            </div>
          )}
        </div>
        {isHost ? (
          <button
            type="button"
            onClick={handleHostStartLevel}
            className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg active:scale-[0.98] transition"
          >
            {isEn ? `Start Level ${fmtNum(room.level)}` : `লেভেল ${fmtNum(room.level)} শুরু করো`}
          </button>
        ) : (
          <div className="w-full min-h-[54px] rounded-2xl bg-[#1F2937] text-slate-300 text-sm font-medium flex items-center justify-center">
            {isEn ? 'Waiting for host to start...' : 'হোস্ট শুরু করার অপেক্ষায়...'}
          </div>
        )}
      </div>
    );
  }

  // --- WAITING AFTER LOCK ---
  const lockedCount = activePlayers.filter((p) => p.locked).length;
  const LockedWaitCard = (label: string) => (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 animate-screen-in">
      <div className="w-16 h-16 rounded-3xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
        <CheckCircle2 className="w-9 h-9" />
      </div>
      <h3 className="text-2xl font-bold text-white">{label}</h3>
      <p className="text-sm text-slate-400 tabular-nums">
        {isEn
          ? `Locked in: ${fmtNum(lockedCount)}/${fmtNum(activePlayers.length)}`
          : `লক করেছে: ${fmtNum(lockedCount)}/${fmtNum(activePlayers.length)} জন`}
      </p>
      <div className="w-full max-w-[300px]">
        <ServerTimerBar
          endsAtMs={endsAtMs}
          totalSec={scaleTimer(
            room.phase === 'vote'
              ? BASE_VOTE_TIMER
              : room.level === 1
                ? BASE_L1_TIMER
                : room.level === 2
                  ? BASE_L2_TIMER
                  : room.level === 3
                    ? BASE_L3_TIMER
                    : room.level === 4
                      ? BASE_L4_TIMER
                      : (BASE_L5_TIMERS[room.step] ?? 30)
          )}
          serverOffsetMs={serverOffsetMs}
          onExpire={isHost ? hostAdvancePhase : undefined}
        />
      </div>
    </div>
  );

  // --- POWER PICK ---
  if (room.phase === 'power_pick') {
    if (myPlayer?.locked) {
      return LockedWaitCard(isEn ? 'Power card locked!' : 'তোমার পাওয়ার কার্ড লক হয়েছে!');
    }
    return (
      <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {isEn ? 'Pick a power card' : 'একটা পাওয়ার কার্ড বাছো'}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {isEn
              ? 'Use once in L4 or L5 before reveal.'
              : 'L4 বা L5-এ ১বার, রিভিলের আগে ব্যবহার করা যাবে।'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedPowerDraft('shield')}
          className={`w-full text-left rounded-2xl p-5 border flex items-start gap-4 transition ${
            selectedPowerDraft === 'shield'
              ? 'bg-[#22C55E]/15 border-[#22C55E]'
              : 'bg-[#1F2937] border-white/[0.08]'
          }`}
        >
          <Shield className="w-7 h-7 text-[#22C55E] shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-bold text-white">{isEn ? 'Shield' : 'শিল্ড'}</div>
            <p className="text-sm text-slate-300 mt-1">
              {isEn
                ? 'Protects points and streak even if you miss!'
                : 'ভুল হলেও পয়েন্ট কাটে না, স্ট্রিকও থাকে!'}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSelectedPowerDraft('reverse')}
          className={`w-full text-left rounded-2xl p-5 border flex items-start gap-4 transition ${
            selectedPowerDraft === 'reverse'
              ? 'bg-[#F59E0B]/15 border-[#F59E0B]'
              : 'bg-[#1F2937] border-white/[0.08]'
          }`}
        >
          <ArrowLeftRight className="w-7 h-7 text-[#F59E0B] shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-bold text-white">{isEn ? 'Reverse' : 'রিভার্স'}</div>
            <p className="text-sm text-slate-300 mt-1">
              {isEn
                ? 'Flips your result — wrong becomes right, right becomes wrong!'
                : 'ভুল উত্তর সঠিক হবে, সঠিকটা ভুল!'}
            </p>
          </div>
        </button>
        <button
          type="button"
          disabled={selectedPowerDraft === 'none' || submitting}
          onClick={submitPowerPick}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
        >
          {isEn ? 'Lock In' : 'লক করো'}
        </button>
      </div>
    );
  }

  // --- SECRET PHASE ---
  if (room.phase === 'secret') {
    if (myPlayer?.locked) {
      return LockedWaitCard(
        isEn ? 'Locked in! Waiting for others...' : 'লক হয়ে গেছে! বাকিদের অপেক্ষায়...'
      );
    }

    if (room.level === 1) {
      const order = mySecret?.l1Order === 'bluff' ? 'bluff' : 'truth';
      const promptDisplay = mySecret
        ? getL1PromptText(mySecret.l1PromptId, mySecret.l1PromptText ?? '', lang)
        : isEn
          ? 'Loading...'
          : 'লোড হচ্ছে...';
      return (
        <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={scaleTimer(BASE_L1_TIMER)}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playSound('tick', muted)}
            onExpire={() => {
              submitL1Line();
              if (isHost) window.setTimeout(hostAdvancePhase, 800);
            }}
          />
          <div className="bg-[#1F2937] rounded-2xl p-4">
            <div className="text-xs text-slate-400">{isEn ? 'Your prompt' : 'তোমার প্রশ্ন'}</div>
            <p className="mt-1 text-lg font-semibold text-white">{promptDisplay}</p>
          </div>
          <HoldToReveal
            muted={muted}
            compact
            buttonLabel={isEn ? 'Hold to reveal order' : 'চেপে ধরে অর্ডার দেখো'}
          >
            <div
              className={`py-2.5 rounded-xl text-center font-bold text-xl ${
                order === 'truth' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#EF4444]/15 text-[#EF4444]'
              }`}
            >
              {order === 'truth'
                ? isEn
                  ? 'Tell the Truth!'
                  : 'সত্যি বলো!'
                : isEn
                  ? 'Bluff!'
                  : 'ব্ল্যাফ মারো!'}
            </div>
          </HoldToReveal>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs text-slate-400 px-1 tabular-nums">
              <span>{isEn ? 'One-line answer' : 'এক লাইনে উত্তর'}</span>
              <span>
                {fmtNum(draftText.length)}/{fmtNum(80)}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={80}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value.slice(0, 80))}
              placeholder={isEn ? 'Type here...' : 'এখানে লেখো...'}
              className="w-full p-4 rounded-2xl bg-[#1F2937] text-white outline-none border border-white/[0.08] focus:border-[#8B5CF6] resize-none"
            />
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={submitL1Line}
            className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-semibold flex items-center justify-center gap-2"
          >
            <Lock className="w-5 h-5" />
            <span>
              {draftText.trim()
                ? isEn
                  ? 'Lock Answer'
                  : 'উত্তর লক করো'
                : isEn
                  ? 'Skip & Lock'
                  : 'স্কিপ করে লক করো'}
            </span>
          </button>
        </div>
      );
    }

    if (room.level === 2 && currentL2Question) {
      const localQ = localizeL2Question(currentL2Question, lang);
      return (
        <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={scaleTimer(BASE_L2_TIMER)}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playSound('tick', muted)}
            onExpire={() => {
              submitQuizAnswer(2, null);
              if (isHost) window.setTimeout(hostAdvancePhase, 800);
            }}
          />
          <div className="bg-[#1F2937] rounded-2xl p-5 border border-[#EF4444]/40 text-center">
            <div className="text-sm font-bold text-[#EF4444]">{localQ.rule}</div>
            <h3 className="mt-2 text-2xl font-bold text-white">{localQ.prompt}</h3>
          </div>
          <div className="flex flex-col gap-3">
            {localQ.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => submitQuizAnswer(2, idx)}
                className="w-full min-h-[56px] px-4 rounded-2xl bg-[#1F2937] border border-white/[0.08] text-white font-semibold text-lg text-left flex items-center gap-3 active:scale-[0.98]"
              >
                <span className="w-8 h-8 rounded-xl bg-[#111827] text-[#8B5CF6] text-sm font-bold flex items-center justify-center tabular-nums">
                  {fmtNum(idx + 1)}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (room.level === 3) {
      const targetUid = room.l3TargetIds?.[room.step];
      if (targetUid === myUid) {
        return LockedWaitCard(
          isEn
            ? 'This is your own line — others are guessing!'
            : 'এটা তোমার নিজের লাইন — অন্যরা অনুমান করছে!'
        );
      }
      if (!currentL3Question) {
        return (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            {isEn ? 'Preparing question...' : 'প্রশ্ন তৈরি হচ্ছে...'}
          </div>
        );
      }
      return (
        <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={scaleTimer(BASE_L3_TIMER)}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playSound('tick', muted)}
            onExpire={() => {
              submitQuizAnswer(3, null);
              if (isHost) window.setTimeout(hostAdvancePhase, 800);
            }}
          />
          <div className="bg-[#1F2937] rounded-2xl p-4 text-center">
            <h3 className="text-xl font-bold text-white">
              {isEn ? (
                <>
                  Which line did{' '}
                  <span className="text-[#8B5CF6]">{currentL3Question.targetPlayerName}</span> write
                  in L1?
                </>
              ) : (
                <>
                  L1-এ <span className="text-[#8B5CF6]">{currentL3Question.targetPlayerName}</span>{' '}
                  কোন লাইন লিখেছিল?
                </>
              )}
            </h3>
          </div>
          <div className="flex flex-col gap-2.5">
            {currentL3Question.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => submitQuizAnswer(3, idx)}
                className="w-full min-h-[56px] p-4 rounded-2xl bg-[#1F2937] border border-white/[0.08] text-white text-left leading-snug active:scale-[0.98]"
              >
                “{translateL3Option(opt, lang)}”
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (room.level === 4) {
      const localL4Set = localizeL4WordSet(currentL4WordSet, lang);
      const displaySecret = mySecret?.l4SecretWord
        ? translateL4Word(mySecret.l4SecretWord, currentL4WordSet.id, lang)
        : '...';
      return (
        <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={scaleTimer(BASE_L4_TIMER)}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playSound('tick', muted)}
            onExpire={() => {
              submitL4Hint(true);
              if (isHost) window.setTimeout(hostAdvancePhase, 800);
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            {localL4Set.words.map((w) => (
              <div key={w} className="py-2.5 rounded-xl bg-[#1F2937] text-center text-sm font-semibold text-slate-200">
                {w}
              </div>
            ))}
          </div>
          <HoldToReveal
            muted={muted}
            compact
            buttonLabel={isEn ? 'Hold to see your word' : 'চেপে ধরে নিজের শব্দ দেখো'}
          >
            <div className="text-center text-2xl font-bold text-white">{displaySecret}</div>
          </HoldToReveal>
          <input
            type="text"
            value={draftText}
            maxLength={24}
            onChange={(e) => {
              setDraftHintError('');
              setDraftText(e.target.value);
            }}
            placeholder={isEn ? 'Write a one-word hint' : 'এক শব্দের হিন্ট লেখো'}
            className="w-full min-h-[54px] px-4 rounded-2xl bg-[#1F2937] text-white text-lg border border-white/[0.08] focus:border-[#8B5CF6] outline-none"
          />
          {draftHintError && <p className="text-xs text-[#FCA5A5]">{draftHintError}</p>}
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitL4Hint(false)}
            className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-semibold"
          >
            {isEn ? 'Lock Hint' : 'হিন্ট লক করো'}
          </button>
        </div>
      );
    }

    if (room.level === 5 && currentL5Card) {
      const availCard: PowerCard =
        myPlayer && !myPlayer.powerCardUsed ? myPlayer.powerCard : 'none';
      const cardLabel =
        availCard === 'shield' ? (isEn ? 'Shield' : 'শিল্ড') : isEn ? 'Reverse' : 'রিভার্স';
      const displayStatement = getL5Statement(currentL5Card.id, currentL5Card.statement, lang);
      return (
        <div className="flex-1 flex flex-col justify-between gap-4 animate-screen-in pb-4">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={currentL5Card.timerSec}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playSound('tick', muted)}
            onExpire={() => {
              submitL5Answer(null);
              if (isHost) window.setTimeout(hostAdvancePhase, 600);
            }}
          />
          <div
            className={`rounded-3xl p-6 border text-center flex flex-col items-center justify-center gap-3 min-h-[190px] ${
              currentL5Card.inverted
                ? 'bg-[#EF4444]/10 border-[#EF4444]/60'
                : 'bg-[#1F2937] border-white/[0.08]'
            }`}
          >
            {currentL5Card.inverted && (
              <div className="inline-flex items-center gap-1.5 text-lg font-bold text-[#EF4444]">
                <RotateCcw className="w-5 h-5" />
                <span>{isEn ? 'Flipped! Pick the opposite' : 'উল্টো! বিপরীত উত্তর দাও'}</span>
              </div>
            )}
            <h3 className="text-2xl font-bold text-white leading-snug">{displayStatement}</h3>
          </div>
          {availCard !== 'none' && (
            <button
              type="button"
              onClick={() => setL5UsePower((v) => !v)}
              className={`min-h-[48px] rounded-2xl border text-sm font-semibold flex items-center justify-center gap-2 ${
                l5UsePower
                  ? availCard === 'shield'
                    ? 'bg-[#22C55E] text-[#052E16] border-[#22C55E]'
                    : 'bg-[#F59E0B] text-[#111827] border-[#F59E0B]'
                  : 'bg-[#1F2937] text-slate-200 border-white/[0.12]'
              }`}
            >
              {availCard === 'shield' ? <Shield className="w-4 h-4" /> : <ArrowLeftRight className="w-4 h-4" />}
              <span>
                {l5UsePower
                  ? isEn
                    ? `${cardLabel} armed on this card`
                    : 'এই কার্ডে চালু আছে'
                  : isEn
                    ? `Use ${cardLabel}`
                    : `${cardLabel} ব্যবহার করো`}
              </span>
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitL5Answer(true)}
              className="min-h-[72px] rounded-2xl bg-[#22C55E] text-[#052E16] font-bold text-xl"
            >
              {isEn ? 'True' : 'সত্যি'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitL5Answer(false)}
              className="min-h-[72px] rounded-2xl bg-[#EF4444] text-white font-bold text-xl"
            >
              {isEn ? 'False' : 'মিথ্যা'}
            </button>
          </div>
        </div>
      );
    }
  }

  // --- VOTE PHASE (L1 & L4) ---
  if (room.phase === 'vote') {
    if (myPlayer?.locked) {
      return LockedWaitCard(
        isEn ? 'Vote locked! Waiting for everyone...' : 'ভোট লক হয়েছে! সবার অপেক্ষায়...'
      );
    }
    const targets = voteTargets.filter((t) => t.ownerUid !== myUid);
    const nameMap = new Map(players.map((p) => [p.uid, p.name]));
    const allPicked = targets.length > 0 && targets.every((t) => Boolean(draftVotes[t.ownerUid]));
    const availCard: PowerCard =
      room.level === 4 && myPlayer && !myPlayer.powerCardUsed ? myPlayer.powerCard : 'none';
    const cardLabel =
      availCard === 'shield' ? (isEn ? 'Shield' : 'শিল্ড') : isEn ? 'Reverse' : 'রিভার্স';

    return (
      <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
        <ServerTimerBar
          endsAtMs={endsAtMs}
          totalSec={scaleTimer(BASE_VOTE_TIMER)}
          serverOffsetMs={serverOffsetMs}
          onExpire={() => {
            if (room.level === 1) submitL1Votes();
            else submitL4Guesses();
            if (isHost) window.setTimeout(hostAdvancePhase, 800);
          }}
        />
        <div className="flex flex-col gap-3">
          {targets.map((t) => {
            const picked = draftVotes[t.ownerUid];
            return (
              <div key={t.ownerUid} className="bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-400">
                      {nameMap.get(t.ownerUid) ?? (isEn ? 'Player' : 'প্লেয়ার')}
                    </div>
                    <p className="text-lg font-bold text-white">“{t.text}”</p>
                  </div>
                  {availCard !== 'none' && (
                    <button
                      type="button"
                      onClick={() =>
                        setArmedPowerTarget((prev) => (prev === t.ownerUid ? null : t.ownerUid))
                      }
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border ${
                        armedPowerTarget === t.ownerUid
                          ? 'bg-[#F59E0B] text-[#111827] border-[#F59E0B]'
                          : 'bg-[#111827] text-slate-300 border-white/[0.12]'
                      }`}
                    >
                      {armedPowerTarget === t.ownerUid ? (isEn ? 'Active' : 'চালু') : cardLabel}
                    </button>
                  )}
                </div>

                {room.level === 1 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftVotes((p) => ({ ...p, [t.ownerUid]: 'truth' }))}
                      className={`min-h-[48px] rounded-xl font-semibold border ${
                        picked === 'truth'
                          ? 'bg-[#22C55E] text-[#052E16] border-[#22C55E]'
                          : 'bg-[#111827] text-[#22C55E] border-[#22C55E]/35'
                      }`}
                    >
                      {isEn ? 'Truth' : 'সত্যি'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftVotes((p) => ({ ...p, [t.ownerUid]: 'bluff' }))}
                      className={`min-h-[48px] rounded-xl font-semibold border ${
                        picked === 'bluff'
                          ? 'bg-[#EF4444] text-white border-[#EF4444]'
                          : 'bg-[#111827] text-[#EF4444] border-[#EF4444]/35'
                      }`}
                    >
                      {isEn ? 'Bluff' : 'ব্ল্যাফ'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {currentL4WordSet.words.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setDraftVotes((p) => ({ ...p, [t.ownerUid]: w }))}
                        className={`min-h-[48px] rounded-xl text-sm font-semibold border flex items-center justify-center gap-1 ${
                          picked === w
                            ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                            : 'bg-[#111827] text-slate-200 border-white/[0.08]'
                        }`}
                      >
                        {picked === w && <Check className="w-4 h-4" />}
                        <span>{translateL4Word(w, currentL4WordSet.id, lang)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={(targets.length > 0 && !allPicked) || submitting}
          onClick={() => (room.level === 1 ? submitL1Votes() : submitL4Guesses())}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
        >
          {targets.length === 0
            ? isEn
              ? 'Continue'
              : 'এগিয়ে যাও'
            : isEn
              ? 'Lock Votes'
              : 'ভোট লক করো'}
        </button>
      </div>
    );
  }

  // --- REVEAL PHASE ---
  if (room.phase === 'reveal') {
    const renderFooter = () =>
      isHost ? (
        <button
          type="button"
          onClick={handleHostNextFromReveal}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-semibold flex items-center justify-center gap-2"
        >
          <span>{isEn ? 'Continue' : 'এগিয়ে যাও'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      ) : (
        <div className="mt-auto w-full min-h-[50px] rounded-2xl bg-[#1F2937] text-slate-400 text-sm flex items-center justify-center">
          {isEn ? 'Host will move to next step...' : 'হোস্ট পরের ধাপে নেবে...'}
        </div>
      );

    if (room.level === 1 && l1Reveal) {
      return (
        <div className="flex-1 flex flex-col gap-3 animate-card-reveal pb-4">
          <h3 className="text-xl font-bold text-white">
            {isEn ? 'L1 Reveal & Roast' : 'L1 রিভিল ও রোস্ট'}
          </h3>
          {l1Reveal.items.map((item) => (
            <div key={item.submission.playerId} className="bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{item.writerName}</span>
                <span
                  className={`text-xs font-bold ${
                    item.submission.secretOrder === 'truth' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                  }`}
                >
                  {item.submission.skipped
                    ? isEn
                      ? 'Skipped'
                      : 'স্কিপ'
                    : item.submission.secretOrder === 'truth'
                      ? isEn
                        ? 'Truth'
                        : 'সত্যি'
                      : isEn
                        ? 'Bluff'
                        : 'ব্ল্যাফ'}
                </span>
              </div>
              {!item.submission.skipped && (
                <p className="text-sm text-slate-200">“{item.submission.line}”</p>
              )}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#F59E0B]">{translateRoastText(item.roast, lang)}</span>
                {item.writerPoints > 0 && (
                  <span className="font-bold text-[#22C55E] tabular-nums shrink-0">
                    +{fmtNum(item.writerPoints)}
                  </span>
                )}
              </div>
              {item.voterResults.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/[0.06]">
                  {item.voterResults.map((vr) => (
                    <span
                      key={vr.voterId}
                      className={`text-xs px-2 py-0.5 rounded-lg tabular-nums ${
                        vr.correct
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#EF4444]/15 text-[#EF4444]'
                      }`}
                    >
                      {vr.voterName}: {vr.totalPoints > 0 ? `+${fmtNum(vr.totalPoints)}` : fmtNum(0)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {renderFooter()}
        </div>
      );
    }

    if (room.level === 4 && l4Reveal) {
      return (
        <div className="flex-1 flex flex-col gap-3 animate-card-reveal pb-4">
          <h3 className="text-xl font-bold text-white">
            {isEn ? 'L4 Double Bluff Reveal' : 'L4 ডাবল ব্ল্যাফ রিভিল'}
          </h3>
          {l4Reveal.items.map((item) => (
            <div key={item.submission.playerId} className="bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{item.writerName}</span>
                <span className="text-sm font-bold text-[#22C55E] tabular-nums">
                  {item.writerPoints > 0 ? `+${fmtNum(item.writerPoints)}` : fmtNum(0)}
                </span>
              </div>
              <div className="text-xs text-slate-300">
                {isEn ? 'Word: ' : 'শব্দ: '}
                <strong>{translateL4Word(item.submission.secretWord, currentL4WordSet.id, lang)}</strong> ·{' '}
                {isEn ? 'Hint: ' : 'হিন্ট: '}“{item.submission.hint || '—'}”
              </div>
              {item.allWrongException && (
                <div className="text-xs text-[#F59E0B]">
                  {isEn ? 'Everyone missed — so 0 pts!' : 'সবাই ভুল করেছে — তাই ০!'}
                </div>
              )}
            </div>
          ))}
          {renderFooter()}
        </div>
      );
    }

    const simpleRows =
      room.level === 2
        ? l2Reveal?.rows
        : room.level === 3
          ? l3Reveal?.rows
          : l5Reveal?.rows;

    const correctBanner = (() => {
      if (room.level === 2 && l2Reveal) {
        const localQ = localizeL2Question(l2Reveal.question, lang);
        return {
          heading: localQ.prompt,
          note: localQ.rule,
          answer: localQ.options[localQ.correctIndex],
        };
      }
      if (room.level === 3 && l3Reveal) {
        const rawAns = l3Reveal.question.options[l3Reveal.question.correctIndex];
        return {
          heading: isEn
            ? `What did ${l3Reveal.question.targetPlayerName} write in L1?`
            : `L1-এ ${l3Reveal.question.targetPlayerName} কী লিখেছিল?`,
          note: isEn
            ? `${l3Reveal.question.targetPlayerName} sat out`
            : `${l3Reveal.question.targetPlayerName} ভোট দেয়নি`,
          answer: translateL3Option(rawAns, lang),
        };
      }
      if (room.level === 5 && l5Reveal) {
        return {
          heading: getL5Statement(l5Reveal.card.id, l5Reveal.card.statement, lang),
          note: l5Reveal.card.inverted
            ? isEn
              ? 'Flipped card!'
              : 'উল্টো কার্ড ছিল!'
            : isEn
              ? 'Straight True/False'
              : 'সোজা সত্যি/মিথ্যা',
          answer: l5Reveal.expectedAnswer
            ? isEn
              ? 'True'
              : 'সত্যি'
            : isEn
              ? 'False'
              : 'মিথ্যা',
        };
      }
      return null;
    })();

    return (
      <div className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
        <h3 className="text-xl font-bold text-white">{isEn ? 'Results' : 'ফলাফল'}</h3>
        {correctBanner && (
          <div className="bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-1.5 border border-white/[0.06]">
            <div className="text-xs font-semibold text-[#F59E0B]">{correctBanner.note}</div>
            <div className="text-base font-bold text-white">{correctBanner.heading}</div>
            <div className="text-sm font-bold text-[#22C55E]">
              {isEn ? 'Correct: ' : 'সঠিক: '}
              {correctBanner.answer}
            </div>
          </div>
        )}
        <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
          {(simpleRows ?? []).map((r) => (
            <div key={r.playerId} className="py-3.5 flex items-center justify-between text-sm">
              <span className="font-semibold text-white">{r.playerName}</span>
              <span
                className={`font-bold tabular-nums ${
                  r.totalPoints > 0 ? 'text-[#22C55E]' : r.totalPoints < 0 ? 'text-[#EF4444]' : 'text-slate-400'
                }`}
              >
                {r.totalPoints > 0
                  ? `+${fmtNum(r.totalPoints)}`
                  : r.totalPoints < 0
                    ? `−${fmtNum(Math.abs(r.totalPoints))}`
                    : fmtNum(0)}
              </span>
            </div>
          ))}
        </div>
        {renderFooter()}
      </div>
    );
  }

  // --- LEADERBOARD ---
  const sorted = [...players].sort((a, b) => b.score - a.score || b.totalFooled - a.totalFooled);
  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div>
        <div className="text-xs font-medium text-[#8B5CF6]">
          {isEn ? `Level ${fmtNum(room.level)} Complete` : `লেভেল ${fmtNum(room.level)} শেষ`}
        </div>
        <h2 className="mt-1 text-2xl font-bold text-white">
          {isEn ? 'Live Scoreboard' : 'লাইভ স্কোরবোর্ড'}
        </h2>
      </div>
      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.07] px-4">
        {sorted.map((p, idx) => (
          <div key={p.uid} className="py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#111827] text-slate-300 font-bold text-sm flex items-center justify-center tabular-nums">
                {fmtNum(idx + 1)}
              </span>
              <div className="min-w-0">
                <div className="font-bold text-white truncate flex items-center gap-1.5">
                  <span>{p.name}</span>
                  {p.uid === room.hostUid && <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />}
                </div>
                <div className="text-xs flex items-center gap-1.5 tabular-nums">
                  <span
                    className={
                      p.lastDelta > 0
                        ? 'text-[#22C55E]'
                        : p.lastDelta < 0
                          ? 'text-[#EF4444]'
                          : 'text-slate-400'
                    }
                  >
                    {p.lastDelta > 0
                      ? isEn
                        ? `+${fmtNum(p.lastDelta)} this level`
                        : `+${fmtNum(p.lastDelta)} এই লেভেলে`
                      : p.lastDelta < 0
                        ? isEn
                          ? `−${fmtNum(Math.abs(p.lastDelta))} this level`
                          : `−${fmtNum(Math.abs(p.lastDelta))} এই লেভেলে`
                        : isEn
                          ? '0 this level'
                          : '০ এই লেভেলে'}
                  </span>
                  {p.streak >= 2 && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-[#F59E0B] inline-flex items-center gap-0.5">
                        <Flame className="w-3 h-3" /> {isEn ? 'Streak' : 'স্ট্রিক'} {fmtNum(p.streak)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="text-xl font-bold text-white tabular-nums">{fmtNum(p.score)}</div>
          </div>
        ))}
      </div>
      {isHost ? (
        <button
          type="button"
          onClick={handleHostNextFromLeaderboard}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-semibold flex items-center justify-center gap-2"
        >
          {room.level === 5 ? <Trophy className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
          <span>
            {room.level === 5
              ? isEn
                ? 'Show Final Awards'
                : 'ফাইনাল অ্যাওয়ার্ড দেখাও'
              : isEn
                ? 'Next Level'
                : 'পরের লেভেলে যাও'}
          </span>
        </button>
      ) : (
        <div className="mt-auto w-full min-h-[50px] rounded-2xl bg-[#1F2937] text-slate-400 text-sm flex items-center justify-center">
          {isEn
            ? 'Waiting for host to start next level...'
            : 'হোস্ট পরের লেভেল শুরু করার অপেক্ষায়...'}
        </div>
      )}
    </div>
  );
}
