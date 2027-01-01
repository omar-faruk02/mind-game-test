import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Eye, Flame, Loader2, Lock, Sparkles, Zap } from 'lucide-react';
import { ServerTimerBar } from '../../../components/ServerTimerBar';
import { auth } from '../../../lib/firebase';
import { LobbyScreen } from '../../../screens/LobbyScreen';
import {
  clearOnlineSession,
  leaveOnlineRoom,
  subscribeToPlayers,
  subscribeToRoom,
  tryClaimHostIfStale,
  updateHeartbeat,
  type OnlinePlayerDoc,
  type OnlineRoomDoc,
} from '../../../services/onlineRoom';
import { useLanguage } from '../../../contexts/LanguageContext';
import { NUMBER_STORM_CONFIG } from '../config';
import { computeFinalRankings, getAvailablePowers, pickRandomCard } from '../engine';
import {
  hostAdvanceFromDealing,
  hostFulfillSpyRequest,
  hostNextAfterReveal,
  hostResolvePassPhase,
  hostResolvePowerPick,
  hostResolvePrediction,
  hostResolveRoundPlay,
  hostStartNsGame,
  hostStartRoundPlay,
  hostUpdateLockedUids,
  nsStepKey,
  sendNsReaction,
  submitNsMove,
  subscribeHostNsMoves,
  subscribeNsReactions,
  subscribeNsState,
  subscribeOwnNsHand,
  type NsHandDoc,
  type NsMoveDoc,
  type NsStateDoc,
} from '../service';
import { nsVibrate, playNsSound } from '../sounds';
import { getPowerMeta, type NsPlayer, type NsReaction, type PowerId, type SurpriseType } from '../types';
import { CardFan } from '../components/CardFan';
import { GameTable } from '../components/GameTable';
import { NumberCard } from '../components/NumberCard';
import { ReactionBar } from '../components/ReactionBar';
import { ResultScreen } from '../components/ResultScreen';
import { SurpriseBanner } from '../components/SurpriseBanner';

interface NumberStormOnlineProps {
  roomCode: string;
  muted: boolean;
  onExitHome: () => void;
}

export function NumberStormOnline({
  roomCode,
  muted,
  onExitHome,
}: NumberStormOnlineProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const cfg = NUMBER_STORM_CONFIG;
  const myUid = auth.currentUser?.uid ?? '';

  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [players, setPlayers] = useState<OnlinePlayerDoc[]>([]);
  const [nsState, setNsState] = useState<NsStateDoc | null>(null);
  const [myHand, setMyHand] = useState<NsHandDoc | null>(null);
  const [reactions, setReactions] = useState<NsReaction[]>([]);
  const [hostMoves, setHostMoves] = useState<NsMoveDoc[]>([]);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Per-phase drafts
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [powerPickDraft, setPowerPickDraft] = useState<PowerId[]>([]);
  const [predictionDraft, setPredictionDraft] = useState<number | null>(null);
  const [roundPowerDraft, setRoundPowerDraft] = useState<PowerId | null>(null);
  const [spyChoosingTarget, setSpyChoosingTarget] = useState(false);
  const [mySubmittedKey, setMySubmittedKey] = useState('');
  const [seenReceivedRound, setSeenReceivedRound] = useState(0);

  const playersRef = useRef(players);
  const roomRef = useRef(room);
  const hostMovesRef = useRef(hostMoves);
  const nsStateRef = useRef(nsState);
  const resolvingRef = useRef('');

  useEffect(() => {
    playersRef.current = players;
  }, [players]);
  useEffect(() => {
    roomRef.current = room;
  }, [room]);
  useEffect(() => {
    hostMovesRef.current = hostMoves;
  }, [hostMoves]);
  useEffect(() => {
    nsStateRef.current = nsState;
  }, [nsState]);

  // Core room, players, nsState, own hand, and reaction listeners
  useEffect(() => {
    if (!myUid) return;
    setLoading(true);
    setErrorMsg('');

    const uRoom = subscribeToRoom(
      roomCode,
      (nextRoom) => {
        if (!nextRoom) {
          clearOnlineSession();
          setErrorMsg('ROOM_CLOSED');
          setLoading(false);
          return;
        }
        if (nextRoom.updatedAt) {
          const offset = nextRoom.updatedAt.toMillis() - Date.now();
          if (Math.abs(offset) < 120000) setServerOffsetMs(offset);
        }
        setRoom(nextRoom);
        setLoading(false);
      },
      () => {
        setErrorMsg('CONNECT_FAIL');
        setLoading(false);
      }
    );
    const uPlayers = subscribeToPlayers(roomCode, setPlayers, () => {});
    const uState = subscribeNsState(roomCode, setNsState);
    const uHand = subscribeOwnNsHand(roomCode, myUid, setMyHand);
    const uReact = subscribeNsReactions(roomCode, (list) => {
      setReactions(list);
    });

    return () => {
      uRoom();
      uPlayers();
      uState();
      uHand();
      uReact();
    };
  }, [myUid, roomCode]);

  // Heartbeat & stale host transfer (reuses MindTrap logic!)
  useEffect(() => {
    if (!myUid) return;
    updateHeartbeat(roomCode, myUid);
    const hb = window.setInterval(() => {
      if (!document.hidden) updateHeartbeat(roomCode, myUid);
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
  }, [myUid, roomCode, serverOffsetMs]);

  const isHost = Boolean(room && room.hostUid === myUid);
  const activeStepKey = nsState
    ? nsStepKey(nsState.gameRound, nsState.phase, nsState.roundNumber)
    : '';

  // Reset local drafts when phase/round changes
  useEffect(() => {
    setSelectedCards([]);
    setPowerPickDraft([]);
    setPredictionDraft(null);
    setRoundPowerDraft(null);
    setSpyChoosingTarget(false);
    resolvingRef.current = '';
    if (nsState?.phase === 'dealing') {
      playNsSound('deal', muted);
    } else if (nsState?.phase === 'reveal') {
      playNsSound(nsState.lastOutcome?.stolenByPlayerId ? 'steal' : 'dan', muted);
      nsVibrate(nsState.lastOutcome?.stolenByPlayerId ? [30, 30, 50] : 25);
    } else if (nsState?.phase === 'round_intro' && nsState.roundNumber > 0) {
      const s = nsState.surpriseSchedule?.[String(nsState.roundNumber)] ?? 'normal';
      if (s !== 'normal') playNsSound('surprise', muted);
    } else if (nsState?.phase === 'finished') {
      playNsSound('win', muted);
      nsVibrate([40, 40, 80]);
    }
  }, [activeStepKey, muted, nsState?.lastOutcome?.stolenByPlayerId, nsState?.phase, nsState?.roundNumber, nsState?.surpriseSchedule]);

  // Host-only live listener for moves of current active step
  useEffect(() => {
    if (!isHost || !nsState) {
      setHostMoves([]);
      return;
    }
    if (!['pass', 'power_pick', 'predict', 'play'].includes(nsState.phase)) {
      setHostMoves([]);
      return;
    }
    return subscribeHostNsMoves(roomCode, activeStepKey, (moves) => {
      setHostMoves(moves);
    });
  }, [activeStepKey, isHost, nsState, roomCode]);

  // Host processes Spy requests + updates lockedUids + auto-advances when all players submit
  const resolveCurrentStep = useCallback(async () => {
    const st = nsStateRef.current;
    if (!st || !isHost) return;
    const key = nsStepKey(st.gameRound, st.phase, st.roundNumber);
    if (resolvingRef.current === key) return;
    resolvingRef.current = key;

    const moves = hostMovesRef.current;
    if (st.phase === 'dealing') {
      await hostAdvanceFromDealing(roomCode, serverOffsetMs);
    } else if (st.phase === 'pass') {
      await hostResolvePassPhase(roomCode, st, moves, serverOffsetMs);
    } else if (st.phase === 'power_pick') {
      await hostResolvePowerPick(roomCode, st, moves, serverOffsetMs);
    } else if (st.phase === 'predict') {
      await hostResolvePrediction(roomCode, st, moves);
    } else if (st.phase === 'play') {
      await hostResolveRoundPlay(roomCode, st, playersRef.current, moves, serverOffsetMs);
    }
  }, [isHost, roomCode, serverOffsetMs]);

  useEffect(() => {
    if (!isHost || !nsState) return;
    if (!['pass', 'power_pick', 'predict', 'play'].includes(nsState.phase)) return;

    // Fulfill any pending spy requests immediately
    if (nsState.phase === 'play') {
      const spyMoves = hostMoves.filter((m) => m.kind === 'spy' && m.spyTargetId);
      spyMoves.forEach((m) => {
        const target = playersRef.current.find((p) => p.uid === m.spyTargetId);
        if (target && m.spyTargetId) {
          hostFulfillSpyRequest(roomCode, nsState.roundNumber, m.ownerUid, m.spyTargetId, target.name);
        }
      });
    }

    const expectedKind = nsState.phase;
    const locked = Array.from(
      new Set(hostMoves.filter((m) => m.kind === expectedKind).map((m) => m.ownerUid))
    );
    const prevLocked = nsState.lockedUids ?? [];
    if (
      locked.length !== prevLocked.length ||
      locked.some((id) => !prevLocked.includes(id))
    ) {
      hostUpdateLockedUids(roomCode, locked);
    }

    if (nsState.playerOrder.length > 0 && nsState.playerOrder.every((id) => locked.includes(id))) {
      resolveCurrentStep();
    }
  }, [hostMoves, isHost, nsState, resolveCurrentStep, roomCode]);

  const handleLeave = async () => {
    if (myUid) await leaveOnlineRoom(roomCode, myUid);
    onExitHome();
  };

  const availPowers = useMemo(() => getAvailablePowers(cfg), [cfg]);
  const maxCard = Math.max(2, (nsState?.playerOrder.length || players.length) * cfg.cardsPerPlayer);
  const currentSurprise: SurpriseType =
    nsState?.surpriseSchedule?.[String(nsState.roundNumber)] ?? 'normal';
  const endsAtMs = nsState?.phaseEndsAt?.toMillis() ?? null;
  const handCards = myHand?.hand ?? [];
  const isLocked =
    mySubmittedKey === activeStepKey || Boolean(nsState?.lockedUids?.includes(myUid));

  const submitPass = async (cards: number[]) => {
    if (!nsState || isLocked) return;
    setMySubmittedKey(activeStepKey);
    playNsSound('play', muted);
    nsVibrate(15);
    await submitNsMove(roomCode, myUid, {
      gameRound: nsState.gameRound,
      kind: 'pass',
      stepKey: activeStepKey,
      passCards: cards,
    });
  };

  const submitPowers = async (powers: PowerId[]) => {
    if (!nsState || isLocked) return;
    setMySubmittedKey(activeStepKey);
    playNsSound('boost', muted);
    nsVibrate(15);
    await submitNsMove(roomCode, myUid, {
      gameRound: nsState.gameRound,
      kind: 'power_pick',
      stepKey: activeStepKey,
      powers,
    });
  };

  const submitPredict = async (val: number) => {
    if (!nsState || isLocked) return;
    setMySubmittedKey(activeStepKey);
    playNsSound('lift', muted);
    nsVibrate(14);
    await submitNsMove(roomCode, myUid, {
      gameRound: nsState.gameRound,
      kind: 'predict',
      stepKey: activeStepKey,
      prediction: val,
    });
  };

  const submitPlay = async (card: number, timedOut = false) => {
    if (!nsState || isLocked) return;
    setMySubmittedKey(activeStepKey);
    playNsSound('play', muted);
    nsVibrate(18);
    const spyUsedThisRound = myHand?.lastSpyReveal?.round === nsState.roundNumber;
    await submitNsMove(roomCode, myUid, {
      gameRound: nsState.gameRound,
      kind: 'play',
      stepKey: activeStepKey,
      card,
      power: spyUsedThisRound ? 'spy' : roundPowerDraft,
      timedOut,
    });
  };

  const triggerSpy = async (targetUid: string) => {
    if (!nsState) return;
    setSpyChoosingTarget(false);
    playNsSound('spy', muted);
    nsVibrate(20);
    await submitNsMove(roomCode, myUid, {
      gameRound: nsState.gameRound,
      kind: 'spy',
      stepKey: activeStepKey,
      spyTargetId: targetUid,
    });
  };

  const tablePlayers = useMemo(
    () =>
      (nsState?.playerOrder.length ? nsState.playerOrder : players.map((p) => p.uid))
        .map((uid, idx) => {
          const p = players.find((x) => x.uid === uid);
          return {
            id: uid,
            name: p?.name ?? (isEn ? 'Player' : 'প্লেয়ার'),
            avatarColor: cfg.avatarColors[idx % cfg.avatarColors.length],
            dan: nsState?.scores?.[uid] ?? 0,
            prediction: nsState?.predictions?.[uid] ?? null,
            locked: nsState?.lockedUids?.includes(uid) ?? false,
            isHost: room?.hostUid === uid,
            isMe: uid === myUid,
          };
        }),
    [cfg.avatarColors, isEn, myUid, nsState, players, room?.hostUid]
  );

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-7 h-7 animate-spin text-[#8B5CF6]" />
        <p className="text-sm">
          {isEn ? 'Connecting to Number Storm room...' : 'নাম্বার ঝড় রুমে কানেক্ট হচ্ছে...'}
        </p>
      </div>
    );
  }

  if (errorMsg || !room || !nsState) {
    const localizedError =
      errorMsg === 'ROOM_CLOSED'
        ? isEn
          ? 'This room was closed or not found.'
          : 'রুমটা বন্ধ হয়ে গেছে বা পাওয়া যায়নি।'
        : errorMsg === 'CONNECT_FAIL'
          ? isEn
            ? 'Could not connect to the room.'
            : 'রুমের সাথে কানেক্ট করা যায়নি।'
          : errorMsg || (isEn ? 'Could not load room.' : 'রুম লোড করা যায়নি।');
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-2">
        <p className="text-base text-[#FCA5A5]">{localizedError}</p>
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

  // --- LOBBY (reuses MindTrap LobbyScreen!) ---
  if (nsState.phase === 'lobby') {
    return (
      <LobbyScreen
        roomCode={roomCode}
        players={players}
        hostUid={room.hostUid}
        myUid={myUid}
        onStartGame={() =>
          hostStartNsGame(roomCode, players, nsState.gameRound, serverOffsetMs)
        }
        onLeave={handleLeave}
      />
    );
  }

  // --- DEALING ---
  if (nsState.phase === 'dealing') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center py-8 animate-screen-in">
        <div className="flex items-center justify-center -space-x-6">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="ns-deal-in" style={{ animationDelay: `${i * 110}ms` }}>
              <NumberCard value={i + 1} maxCard={maxCard} faceDown size="md" rotationDeg={(i - 2) * 8} />
            </div>
          ))}
        </div>
        <h2 className="text-2xl font-extrabold text-white">
          {isEn ? 'Dealing cards...' : 'কার্ড বাঁটা হচ্ছে...'}
        </h2>
        <div className="w-full max-w-[240px]">
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={1.8}
            serverOffsetMs={serverOffsetMs}
            onExpire={isHost ? resolveCurrentStep : undefined}
          />
        </div>
      </div>
    );
  }

  // --- FINISHED ---
  if (nsState.phase === 'finished') {
    const nsPlayers: NsPlayer[] = tablePlayers.map((tp, idx) => ({
      id: tp.id,
      name: tp.name,
      avatarColor: tp.avatarColor,
      seatIndex: idx,
      dan: nsState.scores?.[tp.id] ?? 0,
      steals: nsState.steals?.[tp.id] ?? 0,
      prediction: nsState.predictions?.[tp.id] ?? null,
      predictionHit: false,
      predictionBonusAwarded: 0,
      pickedPowers: [],
      usedPowers: [],
      hand: [],
    }));
    const { rows, titles } = computeFinalRankings(nsPlayers, cfg);
    return (
      <ResultScreen
        rows={rows}
        titles={titles}
        canControl={isHost}
        onRematch={() =>
          isHost && hostStartNsGame(roomCode, players, nsState.gameRound + 1, serverOffsetMs)
        }
        onHome={handleLeave}
      />
    );
  }

  // --- ROUND INTRO / SURPRISE BANNER ---
  if (nsState.phase === 'round_intro') {
    return (
      <SurpriseBanner
        roundNumber={nsState.roundNumber}
        surprise={currentSurprise}
        onContinue={() =>
          isHost && hostStartRoundPlay(roomCode, nsState.roundNumber, serverOffsetMs)
        }
        waitingLabel={
          !isHost
            ? isEn
              ? 'Waiting for host to start the round...'
              : 'হোস্ট রাউন্ড শুরু করার অপেক্ষায়...'
            : undefined
        }
      />
    );
  }

  // --- PASS PHASE ---
  if (nsState.phase === 'pass') {
    const myIdx = nsState.playerOrder.indexOf(myUid);
    const nextUid = nsState.playerOrder[(myIdx + 1) % nsState.playerOrder.length];
    const nextName = players.find((p) => p.uid === nextUid)?.name ?? (isEn ? 'Friend' : 'বন্ধু');

    return (
      <div className="flex-1 flex flex-col justify-between gap-3 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={cfg.timers.passSec}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => {
              if (!isLocked) submitPass(selectedCards);
              if (isHost) window.setTimeout(resolveCurrentStep, 700);
            }}
          />
        )}
        <div className="text-center">
          <h3 className="text-xl font-bold text-white">
            {isEn ? (
              <>
                Pass {fmtNum(cfg.passCardCount)} cards to{' '}
                <span className="text-[#F59E0B]">{nextName}</span>
              </>
            ) : (
              <>
                {fmtNum(cfg.passCardCount)}টা কার্ড{' '}
                <span className="text-[#F59E0B]">{nextName}</span>-কে দাও
              </>
            )}
          </h3>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            {isEn
              ? `Locked: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)} players`
              : `লক হয়েছে: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)} জন`}
          </p>
        </div>

        <CardFan
          cards={handCards}
          maxCard={maxCard}
          selectedCards={selectedCards}
          disabled={isLocked}
          onCardTap={(card) => {
            playNsSound('lift', muted);
            setSelectedCards((prev) => {
              if (prev.includes(card)) return prev.filter((c) => c !== card);
              if (prev.length >= cfg.passCardCount) return [...prev.slice(1), card];
              return [...prev, card];
            });
          }}
          dealAnimate
        />

        {isLocked ? (
          <div className="min-h-[54px] rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] font-semibold text-sm flex items-center justify-center gap-2">
            <Check className="w-4 h-4" />
            <span>
              {isEn
                ? 'Cards sent — waiting for everyone else!'
                : 'কার্ড পাঠানো হয়েছে — বাকিদের অপেক্ষায়!'}
            </span>
          </div>
        ) : (
          <button
            type="button"
            disabled={selectedCards.length !== cfg.passCardCount}
            onClick={() => submitPass(selectedCards)}
            className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold flex items-center justify-center gap-2"
          >
            <Lock className="w-5 h-5" />
            <span>{isEn ? 'Pass Cards' : 'কার্ড পাস করো'}</span>
          </button>
        )}
      </div>
    );
  }

  // --- POWER PICK ---
  if (nsState.phase === 'power_pick') {
    const received = myHand?.receivedIn ?? [];
    return (
      <div className="flex-1 flex flex-col gap-3 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={cfg.timers.powerPickSec}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => {
              if (!isLocked) submitPowers(powerPickDraft);
              if (isHost) window.setTimeout(resolveCurrentStep, 700);
            }}
          />
        )}
        {received.length > 0 && seenReceivedRound !== nsState.gameRound && (
          <div className="bg-[#22C55E]/10 border border-[#22C55E]/35 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="text-xs text-[#86EFAC]">
              {isEn ? 'New cards received: ' : 'নতুন কার্ড পেয়েছো: '}
              <strong className="text-white tabular-nums">
                {received.map((c) => fmtNum(c)).join(', ')}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setSeenReceivedRound(nsState.gameRound)}
              className="text-xs text-[#22C55E] font-bold px-2"
            >
              {isEn ? 'OK' : 'ঠিক আছে'}
            </button>
          </div>
        )}
        <div>
          <h3 className="text-xl font-bold text-white">
            {isEn
              ? `Pick ${fmtNum(cfg.powerPickCount)} powers`
              : `${fmtNum(cfg.powerPickCount)}টা পাওয়ার বাছো`}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            {isEn
              ? `Locked: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)}`
              : `লক: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)} জন`}
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          {availPowers.map((pid) => {
            const meta = getPowerMeta(pid, lang);
            const active = powerPickDraft.includes(pid);
            return (
              <button
                key={pid}
                type="button"
                disabled={isLocked}
                onClick={() => {
                  playNsSound('lift', muted);
                  setPowerPickDraft((prev) => {
                    if (prev.includes(pid)) return prev.filter((x) => x !== pid);
                    if (prev.length >= cfg.powerPickCount) return [...prev.slice(1), pid];
                    return [...prev, pid];
                  });
                }}
                className="w-full text-left rounded-2xl p-4 border transition flex items-start gap-3 disabled:opacity-60"
                style={{
                  backgroundColor: active ? `${meta.color}1C` : '#1F2937',
                  borderColor: active ? meta.color : 'rgba(255,255,255,0.08)',
                }}
              >
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${meta.color}33`, color: meta.color }}
                >
                  {active ? <Check className="w-5 h-5" /> : <Sparkles className="w-4 h-4" />}
                </span>
                <div>
                  <div className="text-base font-bold text-white">{meta.name}</div>
                  <p className="text-xs text-slate-300 mt-0.5">{meta.shortDesc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {isLocked ? (
          <div className="mt-auto min-h-[54px] rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] font-semibold text-sm flex items-center justify-center">
            {isEn
              ? 'Powers locked — waiting for everyone else!'
              : 'পাওয়ার লক হয়েছে — বাকিদের অপেক্ষায়!'}
          </div>
        ) : (
          <button
            type="button"
            disabled={powerPickDraft.length !== cfg.powerPickCount}
            onClick={() => submitPowers(powerPickDraft)}
            className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
          >
            {isEn ? 'Lock In' : 'লক করো'} ({fmtNum(powerPickDraft.length)}/{fmtNum(cfg.powerPickCount)})
          </button>
        )}
      </div>
    );
  }

  // --- PREDICTION ---
  if (nsState.phase === 'predict') {
    return (
      <div className="flex-1 flex flex-col gap-3 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <ServerTimerBar
            endsAtMs={endsAtMs}
            totalSec={cfg.timers.predictionSec}
            serverOffsetMs={serverOffsetMs}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => {
              if (!isLocked) submitPredict(predictionDraft ?? Math.floor(Math.random() * 5));
              if (isHost) window.setTimeout(resolveCurrentStep, 700);
            }}
          />
        )}
        <div className="text-center">
          <h3 className="text-xl font-bold text-white">
            {isEn ? 'How many tricks will you win?' : 'কয়টা দান জিতবে?'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEn
              ? `+${fmtNum(cfg.predictionBonus)} bonus if exact · Locked: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)}`
              : `সঠিক হলে +${fmtNum(cfg.predictionBonus)} দান বোনাস · লক: ${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)}`}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {handCards.map((c) => (
            <NumberCard key={c} value={c} maxCard={maxCard} size="xs" />
          ))}
        </div>
        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: cfg.totalRounds + 1 }, (_, n) => (
            <button
              key={n}
              type="button"
              disabled={isLocked}
              onClick={() => {
                playNsSound('lift', muted);
                setPredictionDraft(n);
              }}
              className={`min-h-[48px] rounded-xl font-extrabold text-base tabular-nums border ${
                predictionDraft === n
                  ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                  : 'bg-[#1F2937] text-slate-200 border-white/[0.08]'
              }`}
            >
              {fmtNum(n)}
            </button>
          ))}
        </div>
        {isLocked ? (
          <div className="mt-auto min-h-[54px] rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] font-semibold text-sm flex items-center justify-center">
            {isEn ? 'Prediction locked!' : 'প্রেডিকশন লক হয়েছে!'}
          </div>
        ) : (
          <button
            type="button"
            disabled={predictionDraft === null}
            onClick={() => predictionDraft !== null && submitPredict(predictionDraft)}
            className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
          >
            {isEn ? 'Lock In' : 'লক করো'}
          </button>
        )}
      </div>
    );
  }

  // --- REVEAL ---
  if (nsState.phase === 'reveal' && nsState.lastOutcome) {
    return (
      <div className="flex-1 flex flex-col gap-3 animate-screen-in pb-3">
        <GameTable
          players={tablePlayers}
          roundNumber={nsState.roundNumber}
          surprise={currentSurprise}
          maxCard={maxCard}
          revealOutcome={nsState.lastOutcome}
          reactions={reactions}
        />
        <ReactionBar
          onSend={(content, kind) => {
            playNsSound('react', muted);
            sendNsReaction(roomCode, myUid, content, kind);
          }}
        />
        {isHost ? (
          <button
            type="button"
            onClick={() => hostNextAfterReveal(roomCode, nsState)}
            className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-bold flex items-center justify-center gap-2"
          >
            <span>
              {nsState.roundNumber >= cfg.totalRounds
                ? isEn
                  ? 'See Final Results'
                  : 'ফাইনাল রেজাল্ট দেখো'
                : isEn
                  ? `Go to Round ${fmtNum(nsState.roundNumber + 1)}`
                  : `রাউন্ড ${fmtNum(nsState.roundNumber + 1)}-এ যাও`}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <div className="mt-auto w-full min-h-[50px] rounded-2xl bg-[#1F2937] text-slate-300 text-sm flex items-center justify-center">
            {isEn ? 'Host will start the next round...' : 'হোস্ট পরের রাউন্ড শুরু করবে...'}
          </div>
        )}
      </div>
    );
  }

  // --- PLAY PHASE ---
  const picked = myHand?.pickedPowers ?? [];
  const used = myHand?.usedPowers ?? [];
  const remainingPowers = picked.filter((p) => !used.includes(p));
  const spyRevealHere =
    myHand?.lastSpyReveal?.round === nsState.roundNumber ? myHand.lastSpyReveal : null;
  const selectedPlayCard = selectedCards[0] ?? null;

  return (
    <div className="flex-1 flex flex-col justify-between gap-2 animate-screen-in pb-2">
      {cfg.features.timersEnabled && (
        <ServerTimerBar
          endsAtMs={endsAtMs}
          totalSec={cfg.timers.roundPlaySec}
          serverOffsetMs={serverOffsetMs}
          onTickLastFive={() => playNsSound('tick', muted)}
          onExpire={() => {
            if (!isLocked) submitPlay(selectedPlayCard ?? pickRandomCard(handCards), true);
            if (isHost) window.setTimeout(resolveCurrentStep, 700);
          }}
        />
      )}

      <GameTable
        players={tablePlayers}
        roundNumber={nsState.roundNumber}
        surprise={currentSurprise}
        maxCard={maxCard}
        reactions={reactions}
        isSpyTargetMode={spyChoosingTarget && !isLocked}
        onSelectSpyTarget={triggerSpy}
        centerNote={
          spyChoosingTarget
            ? isEn
              ? 'Tap any rival avatar above to spy!'
              : 'উপর থেকে যেকোনো একজনের অ্যাভাটারে ট্যাপ করো!'
            : spyRevealHere
              ? isEn
                ? `Spy report: ${spyRevealHere.targetName} holds ${fmtNum(spyRevealHere.card)}!`
                : `গুপ্তচর রিপোর্ট: ${spyRevealHere.targetName}-এর হাতে আছে ${fmtNum(spyRevealHere.card)}!`
              : isLocked
                ? isEn
                  ? `Locked (${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)})`
                  : `লক হয়েছে (${fmtNum(nsState.lockedUids?.length ?? 0)}/${fmtNum(nsState.playerOrder.length)})`
                : isEn
                  ? 'Tap to lift, tap again or swipe up to play'
                  : 'ট্যাপে তোলো, আবার ট্যাপ বা সোয়াইপ-আপে ফেলো'
        }
      />

      {!isLocked && remainingPowers.length > 0 && (
        <div className="flex items-center gap-2">
          {remainingPowers.map((pid) => {
            const meta = getPowerMeta(pid, lang);
            const active = roundPowerDraft === pid || (pid === 'spy' && spyChoosingTarget);
            return (
              <button
                key={pid}
                type="button"
                disabled={Boolean(spyRevealHere)}
                onClick={() => {
                  playNsSound('lift', muted);
                  if (pid === 'spy') {
                    setRoundPowerDraft(null);
                    setSpyChoosingTarget((v) => !v);
                  } else {
                    setSpyChoosingTarget(false);
                    setRoundPowerDraft((prev) => (prev === pid ? null : pid));
                  }
                }}
                className="flex-1 min-h-[42px] rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: active ? meta.color : '#1F2937',
                  borderColor: active ? meta.color : 'rgba(255,255,255,0.1)',
                  color: active ? '#111827' : meta.color,
                }}
              >
                {pid === 'spy' ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : pid === 'boost' ? (
                  <Zap className="w-3.5 h-3.5" />
                ) : (
                  <Flame className="w-3.5 h-3.5" />
                )}
                <span>{meta.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <CardFan
        cards={handCards}
        maxCard={maxCard}
        faceDown={currentSurprise === 'blind'}
        selectedCards={selectedCards}
        disabled={isLocked}
        onCardTap={(card) => {
          if (selectedCards[0] === card) {
            submitPlay(card, false);
          } else {
            playNsSound('lift', muted);
            setSelectedCards([card]);
          }
        }}
        onCardSwipePlay={(card) => submitPlay(card, false)}
      />

      {isLocked ? (
        <div className="min-h-[48px] rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] font-semibold text-sm flex items-center justify-center gap-2">
          <Check className="w-4 h-4" />
          <span>
            {isEn
              ? 'Card locked — waiting for everyone to flip!'
              : 'কার্ড লক হয়েছে — সবাই ফ্লিপ হওয়ার অপেক্ষায়!'}
          </span>
        </div>
      ) : (
        <button
          type="button"
          disabled={selectedPlayCard === null}
          onClick={() => selectedPlayCard !== null && submitPlay(selectedPlayCard, false)}
          className="w-full min-h-[50px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-bold text-base"
        >
          {selectedPlayCard !== null
            ? currentSurprise === 'blind'
              ? isEn
                ? 'Drop Blind Card!'
                : 'অন্ধ কার্ডটা ফেলো!'
              : isEn
                ? `Play Card ${fmtNum(selectedPlayCard)}`
                : `কার্ড ${fmtNum(selectedPlayCard)} ফেলো`
            : isEn
              ? 'Pick a card'
              : 'একটা কার্ড বেছে নাও'}
        </button>
      )}

      <ReactionBar
        onSend={(content, kind) => {
          playNsSound('react', muted);
          sendNsReaction(roomCode, myUid, content, kind);
        }}
      />
    </div>
  );
}
