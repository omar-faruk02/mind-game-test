import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Eye, Flame, Hand, Lock, Sparkles, Zap } from 'lucide-react';
import { HoldToReveal } from '../../../components/HoldToReveal';
import { TimerBar } from '../../../components/TimerBar';
import { useLanguage } from '../../../contexts/LanguageContext';
import { NUMBER_STORM_CONFIG } from '../config';
import {
  assignSurpriseSchedule,
  computeFinalRankings,
  dealHands,
  getAvailablePowers,
  pickRandomCard,
  pickRandomSpyCard,
  resolveAutoPowerPick,
  resolveCardPasses,
  resolveRound,
} from '../engine';
import { nsVibrate, playNsSound } from '../sounds';
import {
  getPowerMeta,
  type NsPhase,
  type NsPlayer,
  type NsRoundOutcome,
  type PowerId,
  type SurpriseType,
} from '../types';
import { CardFan } from '../components/CardFan';
import { GameTable } from '../components/GameTable';
import { NumberCard } from '../components/NumberCard';
import { ResultScreen } from '../components/ResultScreen';
import { SurpriseBanner } from '../components/SurpriseBanner';

interface NumberStormOfflineProps {
  playerNames: string[];
  muted: boolean;
  onExitHome: () => void;
}

export function NumberStormOffline({
  playerNames,
  muted,
  onExitHome,
}: NumberStormOfflineProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const cfg = NUMBER_STORM_CONFIG;
  const maxCard = playerNames.length * cfg.cardsPerPlayer;

  const initMatch = useCallback(() => {
    const ids = playerNames.map((_, i) => `ns_p${i}`);
    const hands = dealHands(ids, cfg);
    const players: NsPlayer[] = playerNames.map((name, i) => ({
      id: ids[i],
      name,
      avatarColor: cfg.avatarColors[i % cfg.avatarColors.length],
      seatIndex: i,
      dan: 0,
      steals: 0,
      prediction: null,
      predictionHit: false,
      predictionBonusAwarded: 0,
      pickedPowers: [],
      usedPowers: [],
      hand: hands[ids[i]],
      passedOut: [],
      receivedIn: [],
      lastSpyReveal: null,
    }));
    const schedule = assignSurpriseSchedule(cfg);
    return { players, schedule };
  }, [cfg, playerNames]);

  const [players, setPlayers] = useState<NsPlayer[]>(() => initMatch().players);
  const [schedule, setSchedule] = useState<Record<number, SurpriseType>>(
    () => initMatch().schedule
  );
  const [phase, setPhase] = useState<NsPhase>('dealing');
  const [roundNumber, setRoundNumber] = useState(1);
  const [turnIndex, setTurnIndex] = useState(0);
  const [gateOpen, setGateOpen] = useState(true); // Pass-phone HoldToReveal gate

  // Per-turn temporary selections
  const [passDrafts, setPassDrafts] = useState<Record<string, number[]>>({});
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [pickedPowerDraft, setPickedPowerDraft] = useState<PowerId[]>([]);
  const [predictionDraft, setPredictionDraft] = useState<number | null>(null);
  const [roundPowerDraft, setRoundPowerDraft] = useState<PowerId | null>(null);
  const [spyChoosingTarget, setSpyChoosingTarget] = useState(false);
  const [spyResult, setSpyResult] = useState<{ targetName: string; card: number } | null>(null);
  const [roundPlays, setRoundPlays] = useState<
    Array<{ playerId: string; card: number; power: PowerId | null; timedOut?: boolean }>
  >([]);
  const [lastOutcome, setLastOutcome] = useState<NsRoundOutcome | null>(null);
  const [seenReceivedHint, setSeenReceivedHint] = useState(false);

  const playersRef = useRef(players);
  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  // Brief deal animation -> move to first enabled step
  useEffect(() => {
    if (phase !== 'dealing') return;
    playNsSound('deal', muted);
    const t = window.setTimeout(() => {
      const next: NsPhase = cfg.features.cardPass
        ? 'pass'
        : cfg.features.powerPick
          ? 'power_pick'
          : cfg.features.prediction
            ? 'predict'
            : 'round_intro';
      setTurnIndex(0);
      setGateOpen(next !== 'round_intro');
      setPhase(next);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [cfg.features.cardPass, cfg.features.powerPick, cfg.features.prediction, muted, phase]);

  const currentPlayer = players[turnIndex];
  const currentSurprise: SurpriseType = schedule[roundNumber] ?? 'normal';
  const availPowers = useMemo(() => getAvailablePowers(cfg), [cfg]);

  const resetTurnState = () => {
    setSelectedCards([]);
    setPickedPowerDraft([]);
    setPredictionDraft(null);
    setRoundPowerDraft(null);
    setSpyChoosingTarget(false);
    setSpyResult(null);
    setSeenReceivedHint(false);
  };

  const handleRestart = () => {
    const fresh = initMatch();
    setPlayers(fresh.players);
    setSchedule(fresh.schedule);
    setRoundNumber(1);
    setTurnIndex(0);
    setPassDrafts({});
    setRoundPlays([]);
    setLastOutcome(null);
    resetTurnState();
    setPhase('dealing');
  };

  // --- PASS PHASE ---
  const commitPassTurn = (cardsToPass: number[]) => {
    if (!currentPlayer) return;
    const nextDrafts = { ...passDrafts, [currentPlayer.id]: cardsToPass };
    setPassDrafts(nextDrafts);
    playNsSound('play', muted);
    nsVibrate(16);
    resetTurnState();

    if (turnIndex < players.length - 1) {
      setTurnIndex(turnIndex + 1);
      setGateOpen(true);
      return;
    }

    // Apply all card passes simultaneously
    const orderedIds = players.map((p) => p.id);
    const handsMap: Record<string, number[]> = {};
    players.forEach((p) => {
      handsMap[p.id] = p.hand;
    });
    const { newHands, passedOut, receivedIn } = resolveCardPasses(
      orderedIds,
      handsMap,
      nextDrafts,
      cfg.passCardCount
    );
    setPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        hand: newHands[p.id],
        passedOut: passedOut[p.id],
        receivedIn: receivedIn[p.id],
      }))
    );
    playNsSound('flip', muted);

    const nextPhase: NsPhase = cfg.features.powerPick
      ? 'power_pick'
      : cfg.features.prediction
        ? 'predict'
        : 'round_intro';
    setTurnIndex(0);
    setGateOpen(nextPhase !== 'round_intro');
    setPhase(nextPhase);
  };

  // --- POWER PICK ---
  const commitPowerTurn = (picked: PowerId[]) => {
    if (!currentPlayer) return;
    const finalPowers = resolveAutoPowerPick(picked, cfg);
    setPlayers((prev) =>
      prev.map((p) => (p.id === currentPlayer.id ? { ...p, pickedPowers: finalPowers } : p))
    );
    playNsSound('boost', muted);
    nsVibrate(16);
    resetTurnState();

    if (turnIndex < players.length - 1) {
      setTurnIndex(turnIndex + 1);
      setGateOpen(true);
      return;
    }

    const nextPhase: NsPhase = cfg.features.prediction ? 'predict' : 'round_intro';
    setTurnIndex(0);
    setGateOpen(nextPhase !== 'round_intro');
    setPhase(nextPhase);
  };

  // --- PREDICTION ---
  const commitPredictionTurn = (pred: number) => {
    if (!currentPlayer) return;
    setPlayers((prev) =>
      prev.map((p) => (p.id === currentPlayer.id ? { ...p, prediction: pred } : p))
    );
    playNsSound('lift', muted);
    nsVibrate(14);
    resetTurnState();

    if (turnIndex < players.length - 1) {
      setTurnIndex(turnIndex + 1);
      setGateOpen(true);
      return;
    }
    setTurnIndex(0);
    setGateOpen(false);
    setPhase('round_intro');
  };

  // --- PLAY ROUND ---
  const commitCardPlay = (card: number, timedOut = false) => {
    if (!currentPlayer) return;
    const power = roundPowerDraft;
    const nextPlays = [
      ...roundPlays,
      { playerId: currentPlayer.id, card, power, timedOut },
    ];
    setRoundPlays(nextPlays);
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === currentPlayer.id
          ? {
              ...p,
              hand: p.hand.filter((c) => c !== card),
              usedPowers:
                power && !p.usedPowers.includes(power)
                  ? [...p.usedPowers, power]
                  : p.usedPowers,
            }
          : p
      )
    );
    playNsSound('play', muted);
    nsVibrate(18);
    resetTurnState();

    if (turnIndex < players.length - 1) {
      setTurnIndex(turnIndex + 1);
      setGateOpen(true);
      return;
    }

    // All played -> resolve round!
    const nameMap: Record<string, { name: string }> = {};
    playersRef.current.forEach((p) => {
      nameMap[p.id] = { name: p.name };
    });
    const outcome = resolveRound(roundNumber, currentSurprise, nextPlays, nameMap, cfg);
    setLastOutcome(outcome);
    setPlayers((prev) =>
      prev.map((p) => {
        const gained = p.id === outcome.finalWinnerId ? outcome.danValue : 0;
        const stole = p.id === outcome.stolenByPlayerId ? 1 : 0;
        return {
          ...p,
          dan: p.dan + gained,
          steals: p.steals + stole,
        };
      })
    );
    playNsSound(outcome.stolenByPlayerId ? 'steal' : 'dan', muted);
    nsVibrate(outcome.stolenByPlayerId ? [30, 30, 50] : 30);
    setPhase('reveal');
  };

  const handleTapSpyTarget = (targetId: string) => {
    if (!currentPlayer || spyResult) return;
    const target = players.find((p) => p.id === targetId);
    if (!target || target.hand.length === 0) return;
    const card = pickRandomSpyCard(target.hand);
    if (card === null) return;
    setSpyResult({ targetName: target.name, card });
    setSpyChoosingTarget(false);
    setRoundPowerDraft('spy');
    playNsSound('spy', muted);
    nsVibrate(20);
  };

  const handleNextAfterReveal = () => {
    playNsSound('lift', muted);
    if (roundNumber >= cfg.totalRounds) {
      playNsSound('win', muted);
      nsVibrate([40, 40, 80]);
      setPhase('finished');
    } else {
      setRoundNumber((r) => r + 1);
      setRoundPlays([]);
      setLastOutcome(null);
      setTurnIndex(0);
      setPhase('round_intro');
    }
  };

  // --- DEALING SCREEN ---
  if (phase === 'dealing') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center py-8 animate-screen-in">
        <div className="flex items-center justify-center -space-x-6">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="ns-deal-in"
              style={{ animationDelay: `${i * 110}ms` }}
            >
              <NumberCard value={i + 1} maxCard={maxCard} faceDown size="md" rotationDeg={(i - 2) * 8} />
            </div>
          ))}
        </div>
        <h2 className="text-2xl font-extrabold text-white">
          {isEn ? 'Dealing cards...' : 'কার্ড বাঁটা হচ্ছে...'}
        </h2>
        <p className="text-sm text-slate-400">
          {isEn
            ? `${fmtNum(maxCard)} cards total · ${fmtNum(cfg.cardsPerPlayer)} each`
            : `মোট ${fmtNum(maxCard)}টা কার্ড · প্রতিজনের ${fmtNum(cfg.cardsPerPlayer)}টা`}
        </p>
      </div>
    );
  }

  // --- FINISHED SCREEN ---
  if (phase === 'finished') {
    const { rows, titles } = computeFinalRankings(players, cfg);
    return (
      <ResultScreen
        rows={rows}
        titles={titles}
        onRematch={handleRestart}
        onHome={onExitHome}
      />
    );
  }

  // --- SURPRISE / ROUND INTRO BANNER ---
  if (phase === 'round_intro') {
    return (
      <SurpriseBanner
        roundNumber={roundNumber}
        surprise={currentSurprise}
        onContinue={() => {
          playNsSound(currentSurprise === 'normal' ? 'lift' : 'surprise', muted);
          setTurnIndex(0);
          setGateOpen(true);
          setPhase('play');
        }}
      />
    );
  }

  // --- REVEAL TABLE ---
  if (phase === 'reveal' && lastOutcome) {
    return (
      <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
        <GameTable
          players={players.map((p) => ({
            id: p.id,
            name: p.name,
            avatarColor: p.avatarColor,
            dan: p.dan,
            prediction: p.prediction,
          }))}
          roundNumber={roundNumber}
          surprise={currentSurprise}
          maxCard={maxCard}
          revealOutcome={lastOutcome}
        />

        <div className="mt-auto">
          <button
            type="button"
            onClick={handleNextAfterReveal}
            className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <span>
              {roundNumber >= cfg.totalRounds
                ? isEn
                  ? 'See Final Results'
                  : 'ফাইনাল রেজাল্ট দেখো'
                : isEn
                  ? `Go to Round ${fmtNum(roundNumber + 1)}`
                  : `রাউন্ড ${fmtNum(roundNumber + 1)}-এ যাও`}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // --- PASS PHONE + HOLD TO REVEAL GATE ---
  if (gateOpen && currentPlayer) {
    const stepLabel =
      phase === 'pass'
        ? isEn
          ? `Pass Cards (give ${fmtNum(cfg.passCardCount)})`
          : `কার্ড পাস (${fmtNum(cfg.passCardCount)}টা কার্ড দাও)`
        : phase === 'power_pick'
          ? isEn
            ? 'Pick Powers'
            : 'পাওয়ার বাছাই'
          : phase === 'predict'
            ? isEn
              ? 'Trick Prediction'
              : 'দান প্রেডিকশন'
            : isEn
              ? `Round ${fmtNum(roundNumber)} — Play a Card`
              : `রাউন্ড ${fmtNum(roundNumber)} — কার্ড ফেলো`;

    return (
      <div className="flex-1 flex flex-col justify-between py-6 gap-5 animate-screen-in">
        <div className="text-center">
          <div className="text-xs font-semibold text-[#8B5CF6]">{stepLabel}</div>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            {isEn ? (
              <>
                Pass the phone to <span className="text-[#F59E0B]">{currentPlayer.name}</span>
              </>
            ) : (
              <>
                ফোনটা <span className="text-[#F59E0B]">{currentPlayer.name}</span>-কে দাও
              </>
            )}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {isEn
              ? `Turn ${fmtNum(turnIndex + 1)}/${fmtNum(players.length)} · Others look away!`
              : `পালা ${fmtNum(turnIndex + 1)}/${fmtNum(players.length)} · অন্যরা তাকিও না!`}
          </p>
        </div>

        <HoldToReveal muted={muted} buttonLabel={isEn ? 'Hold to confirm' : 'চেপে ধরে নিশ্চিত করো'}>
          <div className="text-center py-2">
            <div className="text-lg font-bold text-[#22C55E]">
              {isEn ? `Ready, ${currentPlayer.name}!` : `রেডি, ${currentPlayer.name}!`}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {phase === 'play' && currentSurprise === 'blind'
                ? isEn
                  ? 'Blind Round — your cards stay face down!'
                  : 'এটা অন্ধ রাউন্ড — তোমার কার্ড উল্টো থাকবে!'
                : isEn
                  ? `You have ${fmtNum(currentPlayer.hand.length)} cards in hand`
                  : `তোমার হাতে ${fmtNum(currentPlayer.hand.length)}টা কার্ড আছে`}
            </p>
          </div>
        </HoldToReveal>

        <button
          type="button"
          onClick={() => {
            playNsSound('lift', muted);
            setGateOpen(false);
          }}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Hand className="w-5 h-5" />
          <span>{isEn ? 'Start My Turn' : 'আমার পালা শুরু করো'}</span>
        </button>
      </div>
    );
  }

  if (!currentPlayer) return null;

  // --- CARD PASS TURN ---
  if (phase === 'pass') {
    const nextPlayer = players[(turnIndex + 1) % players.length];
    return (
      <div className="flex-1 flex flex-col justify-between gap-3 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <TimerBar
            durationSec={cfg.timers.passSec}
            running
            resetKey={`pass_${currentPlayer.id}`}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => commitPassTurn(selectedCards)}
          />
        )}
        <div className="text-center">
          <h3 className="text-xl font-bold text-white">
            {isEn ? (
              <>
                Pass {fmtNum(cfg.passCardCount)} cards to{' '}
                <span className="text-[#F59E0B]">{nextPlayer.name}</span>
              </>
            ) : (
              <>
                {fmtNum(cfg.passCardCount)}টা কার্ড{' '}
                <span className="text-[#F59E0B]">{nextPlayer.name}</span>-কে দাও
              </>
            )}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {isEn
              ? `Selected: ${fmtNum(selectedCards.length)}/${fmtNum(cfg.passCardCount)} (hidden until all pass)`
              : `নির্বাচিত: ${fmtNum(selectedCards.length)}/${fmtNum(cfg.passCardCount)} (পাঠানোর আগ পর্যন্ত লুকানো থাকবে)`}
          </p>
        </div>

        <CardFan
          cards={currentPlayer.hand}
          maxCard={maxCard}
          selectedCards={selectedCards}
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

        <button
          type="button"
          disabled={selectedCards.length !== cfg.passCardCount}
          onClick={() => commitPassTurn(selectedCards)}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold flex items-center justify-center gap-2"
        >
          <Lock className="w-5 h-5" />
          <span>{isEn ? 'Pass Cards' : 'কার্ড পাস করো'}</span>
        </button>
      </div>
    );
  }

  // --- POWER PICK TURN ---
  if (phase === 'power_pick') {
    const received = currentPlayer.receivedIn ?? [];
    return (
      <div className="flex-1 flex flex-col gap-3 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <TimerBar
            durationSec={cfg.timers.powerPickSec}
            running
            resetKey={`pwr_${currentPlayer.id}`}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => commitPowerTurn(pickedPowerDraft)}
          />
        )}

        {received.length > 0 && !seenReceivedHint && (
          <div className="bg-[#22C55E]/10 border border-[#22C55E]/35 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="text-xs text-[#86EFAC]">
              {isEn ? 'New cards received: ' : 'নতুন কার্ড পেয়েছো: '}
              <strong className="text-white tabular-nums">
                {received.map((c) => fmtNum(c)).join(', ')}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setSeenReceivedHint(true)}
              className="text-xs text-[#22C55E] font-bold px-2 py-1"
            >
              {isEn ? 'Got it' : 'বুঝেছি'}
            </button>
          </div>
        )}

        <div>
          <h3 className="text-xl font-bold text-white">
            {isEn
              ? `${currentPlayer.name}, pick ${fmtNum(cfg.powerPickCount)} powers`
              : `${currentPlayer.name}, ${fmtNum(cfg.powerPickCount)}টা পাওয়ার বাছো`}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEn
              ? 'Each power can be used once per match.'
              : 'প্রতিটা পুরো খেলায় ১ বার ব্যবহার করা যাবে।'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {availPowers.map((pid) => {
            const meta = getPowerMeta(pid, lang);
            const active = pickedPowerDraft.includes(pid);
            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  playNsSound('lift', muted);
                  setPickedPowerDraft((prev) => {
                    if (prev.includes(pid)) return prev.filter((x) => x !== pid);
                    if (prev.length >= cfg.powerPickCount) return [...prev.slice(1), pid];
                    return [...prev, pid];
                  });
                }}
                className="w-full text-left rounded-2xl p-4 border transition flex items-start gap-3"
                style={{
                  backgroundColor: active ? `${meta.color}1C` : '#1F2937',
                  borderColor: active ? meta.color : 'rgba(255,255,255,0.08)',
                }}
              >
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: `${meta.color}33`, color: meta.color }}
                >
                  {active ? <Check className="w-5 h-5" /> : <Sparkles className="w-4 h-4" />}
                </span>
                <div>
                  <div className="text-base font-bold text-white">{meta.name}</div>
                  <p className="text-xs text-slate-300 mt-0.5 leading-snug">{meta.shortDesc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={pickedPowerDraft.length !== cfg.powerPickCount}
          onClick={() => commitPowerTurn(pickedPowerDraft)}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
        >
          {isEn ? 'Lock In' : 'লক করো'} ({fmtNum(pickedPowerDraft.length)}/{fmtNum(cfg.powerPickCount)})
        </button>
      </div>
    );
  }

  // --- PREDICTION TURN ---
  if (phase === 'predict') {
    return (
      <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-3">
        {cfg.features.timersEnabled && (
          <TimerBar
            durationSec={cfg.timers.predictionSec}
            running
            resetKey={`pred_${currentPlayer.id}`}
            onTickLastFive={() => playNsSound('tick', muted)}
            onExpire={() => commitPredictionTurn(predictionDraft ?? Math.floor(Math.random() * 5))}
          />
        )}

        <div className="text-center">
          <h3 className="text-xl font-bold text-white">
            {isEn
              ? `${currentPlayer.name}, how many tricks will you win?`
              : `${currentPlayer.name}, কয়টা দান জিতবে?`}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {isEn
              ? `Exact match earns +${fmtNum(cfg.predictionBonus)} bonus tricks!`
              : `একদম সঠিক হলে শেষে +${fmtNum(cfg.predictionBonus)} দান বোনাস!`}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-1.5 px-2">
          {currentPlayer.hand.map((c) => (
            <NumberCard key={c} value={c} maxCard={maxCard} size="xs" />
          ))}
        </div>

        <div className="grid grid-cols-6 gap-2 pt-1">
          {Array.from({ length: cfg.totalRounds + 1 }, (_, n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                playNsSound('lift', muted);
                setPredictionDraft(n);
              }}
              className={`min-h-[48px] rounded-xl font-extrabold text-base tabular-nums border transition ${
                predictionDraft === n
                  ? 'bg-[#8B5CF6] text-white border-[#8B5CF6] scale-105'
                  : 'bg-[#1F2937] text-slate-200 border-white/[0.08]'
              }`}
            >
              {fmtNum(n)}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={predictionDraft === null}
          onClick={() => predictionDraft !== null && commitPredictionTurn(predictionDraft)}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-semibold"
        >
          {isEn ? 'Lock Prediction' : 'প্রেডিকশন লক করো'}
        </button>
      </div>
    );
  }

  // --- PLAY TURN ---
  const remainingPowers = currentPlayer.pickedPowers.filter(
    (p) => !currentPlayer.usedPowers.includes(p)
  );
  const selectedPlayCard = selectedCards[0] ?? null;

  return (
    <div className="flex-1 flex flex-col justify-between gap-2 animate-screen-in pb-2">
      {cfg.features.timersEnabled && (
        <TimerBar
          durationSec={cfg.timers.roundPlaySec}
          running
          resetKey={`play_${roundNumber}_${currentPlayer.id}`}
          onTickLastFive={() => playNsSound('tick', muted)}
          onExpire={() => commitCardPlay(selectedPlayCard ?? pickRandomCard(currentPlayer.hand), true)}
        />
      )}

      <GameTable
        players={players.map((p) => ({
          id: p.id,
          name: p.name,
          avatarColor: p.avatarColor,
          dan: p.dan,
          prediction: p.prediction,
          locked: roundPlays.some((rp) => rp.playerId === p.id),
          isMe: p.id === currentPlayer.id,
        }))}
        roundNumber={roundNumber}
        surprise={currentSurprise}
        maxCard={maxCard}
        isSpyTargetMode={spyChoosingTarget}
        onSelectSpyTarget={handleTapSpyTarget}
        centerNote={
          spyChoosingTarget
            ? isEn
              ? 'Tap any rival avatar above to spy!'
              : 'উপর থেকে যেকোনো একজনের অ্যাভাটারে ট্যাপ করো!'
            : spyResult
              ? isEn
                ? `Spy report: ${spyResult.targetName} holds ${fmtNum(spyResult.card)}!`
                : `গুপ্তচর রিপোর্ট: ${spyResult.targetName}-এর হাতে আছে ${fmtNum(spyResult.card)}!`
              : isEn
                ? 'Tap a card to lift, tap again or swipe up to play'
                : 'কার্ডে ট্যাপ করে তোলো, আবার ট্যাপ বা উপরে সোয়াইপ করে খেলো'
        }
      />

      {/* Power toggle row (max 1 per round) */}
      {remainingPowers.length > 0 && (
        <div className="flex items-center gap-2">
          {remainingPowers.map((pid) => {
            const meta = getPowerMeta(pid, lang);
            const active =
              roundPowerDraft === pid || (pid === 'spy' && (spyChoosingTarget || Boolean(spyResult)));
            return (
              <button
                key={pid}
                type="button"
                disabled={Boolean(spyResult && pid !== 'spy')}
                onClick={() => {
                  playNsSound('lift', muted);
                  if (pid === 'spy') {
                    if (spyResult) return;
                    setRoundPowerDraft(null);
                    setSpyChoosingTarget((v) => !v);
                  } else {
                    setSpyChoosingTarget(false);
                    setRoundPowerDraft((prev) => (prev === pid ? null : pid));
                  }
                }}
                className="flex-1 min-h-[44px] rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition"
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
        cards={currentPlayer.hand}
        maxCard={maxCard}
        faceDown={currentSurprise === 'blind'}
        selectedCards={selectedCards}
        onCardTap={(card) => {
          if (selectedCards[0] === card) {
            commitCardPlay(card, false);
          } else {
            playNsSound('lift', muted);
            setSelectedCards([card]);
          }
        }}
        onCardSwipePlay={(card) => commitCardPlay(card, false)}
      />

      <button
        type="button"
        disabled={selectedPlayCard === null}
        onClick={() => selectedPlayCard !== null && commitCardPlay(selectedPlayCard, false)}
        className="w-full min-h-[52px] rounded-2xl bg-[#8B5CF6] disabled:bg-[#1F2937] disabled:text-slate-500 text-white font-bold text-base"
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
    </div>
  );
}
