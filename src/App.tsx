import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import l1Data from './data/l1Prompts.json';
import l2Data from './data/l2Questions.json';
import l3Data from './data/l3Decoys.json';
import l4Data from './data/l4WordSets.json';
import l5Data from './data/l5Cards.json';
import { auth, testConnection } from './lib/firebase';
import {
  checkSeatExists,
  clearOnlineSession,
  leaveOnlineRoom,
  loadOnlineSession,
} from './services/onlineRoom';
import { Shell } from './components/Shell';
import { OfflineBanner } from './components/OfflineBanner';
import { HomeScreen } from './screens/HomeScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { ModeSelectScreen } from './screens/ModeSelectScreen';
import { OfflineSetupScreen } from './screens/OfflineSetupScreen';
import { OnlineSetupScreen } from './screens/OnlineSetupScreen';
import { OnlineGameScreen } from './screens/OnlineGameScreen';
import { LevelIntroScreen } from './screens/LevelIntroScreen';
import { PassPhoneScreen } from './screens/PassPhoneScreen';
import { L1SecretActionScreen } from './screens/L1SecretActionScreen';
import { WaitingScreen } from './screens/WaitingScreen';
import { L1VoteScreen } from './screens/L1VoteScreen';
import { L1RevealScreen } from './screens/L1RevealScreen';
import { PowerCardPickScreen } from './screens/PowerCardPickScreen';
import { L2PlayScreen } from './screens/L2PlayScreen';
import { L3PlayScreen } from './screens/L3PlayScreen';
import { QuickQuizRevealScreen } from './screens/QuickQuizRevealScreen';
import { L4HintScreen } from './screens/L4HintScreen';
import { L4GuessScreen } from './screens/L4GuessScreen';
import { L4RevealScreen } from './screens/L4RevealScreen';
import { L5PlayScreen } from './screens/L5PlayScreen';
import { L5RevealScreen } from './screens/L5RevealScreen';
import { ScoreboardScreen } from './screens/ScoreboardScreen';
import { FinalAwardsScreen } from './screens/FinalAwardsScreen';
import { NumberStormHub } from './games/number-storm/NumberStormHub';
import { isNumberStormRoom } from './games/number-storm/service';
import type {
  L1Prompt,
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
  L4WordSet,
  L5Answer,
  L5Card,
  L5CardResult,
  Player,
  PowerCard,
  ScreenName,
  TruthOrBluff,
} from './types/game';
import { getSavedMuted, playSound, saveMuted, vibrate } from './utils/audio';
import { shuffle } from './utils/bangla';
import { useLanguage } from './contexts/LanguageContext';
import {
  getL1PromptText,
  localizeL2Question,
  translateL3Option,
} from './data/i18nContent';
import {
  applyL1RoundResult,
  applyL4RoundResult,
  computeAwards,
  scoreL1Round,
  scoreL2Question,
  scoreL3Question,
  scoreL4Round,
  scoreL5Card,
} from './utils/scoring';

const BASE_L1_TIMER_SEC = 60;
const BASE_L2_TIMER_SEC = 30;
const BASE_L3_TIMER_SEC = 35;
const BASE_L4_TIMER_SEC = 45;
const BASE_L5_TIMERS = [40, 38, 36, 34, 32, 30];

interface L1TurnAssignment {
  playerId: string;
  prompt: L1Prompt;
  secretOrder: TruthOrBluff;
}

export default function App() {
  const { lang, isEn, fmtNum } = useLanguage();
  const [screen, setScreen] = useState<ScreenName>('home');
  const [muted, setMuted] = useState<boolean>(() => getSavedMuted());
  const [players, setPlayers] = useState<Player[]>([]);
  const [savedNames, setSavedNames] = useState<string[]>([]);
  const [overdrive, setOverdrive] = useState(false);
  const [currentLevel, setCurrentLevel] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Live Online room state
  const [onlineRoomCode, setOnlineRoomCode] = useState<string>('');
  const [urlRoomPrefill, setUrlRoomPrefill] = useState<string>('');
  const [reconnectInfo, setReconnectInfo] = useState<{ roomCode: string; name: string } | null>(null);

  useEffect(() => {
    testConnection();

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room')?.trim().toUpperCase() ?? '';
    if (/^[A-Z0-9]{6}$/.test(roomParam)) {
      setUrlRoomPrefill(roomParam);
      setScreen('online-setup');
    }

    const saved = loadOnlineSession();
    if (saved) {
      checkSeatExists(saved.roomCode).then((exists) => {
        if (exists) {
          setReconnectInfo(saved);
        } else {
          clearOnlineSession();
        }
      });
    }
  }, []);

  // Non-repeating pools within a room/session
  const usedL1IdsRef = useRef<Set<string>>(new Set());
  const usedL2IdsRef = useRef<Set<string>>(new Set());
  const usedL4IdsRef = useRef<Set<string>>(new Set());
  const usedL5IdsRef = useRef<Set<string>>(new Set());

  // L1 state
  const [assignments, setAssignments] = useState<L1TurnAssignment[]>([]);
  const [passMode, setPassMode] = useState<'secret' | 'vote'>('secret');
  const [turnIndex, setTurnIndex] = useState(0);
  const [submissions, setSubmissions] = useState<L1Submission[]>([]);
  const [votes, setVotes] = useState<L1VoteEntry[]>([]);
  const [roundResult, setRoundResult] = useState<L1RoundResult | null>(null);
  const [revealIndex, setRevealIndex] = useState(0);

  // L2 state
  const [l2Questions, setL2Questions] = useState<L2Question[]>([]);
  const [l2QIndex, setL2QIndex] = useState(0);
  const [l2Answers, setL2Answers] = useState<L2Answer[]>([]);
  const [l2Result, setL2Result] = useState<L2QuestionResult | null>(null);

  // L3 state
  const [l3Questions, setL3Questions] = useState<L3Question[]>([]);
  const [l3QIndex, setL3QIndex] = useState(0);
  const [l3Answers, setL3Answers] = useState<L3Answer[]>([]);
  const [l3Result, setL3Result] = useState<L3QuestionResult | null>(null);

  // Power card pick state
  const [powerIndex, setPowerIndex] = useState(0);

  // L4 state
  const [l4WordSet, setL4WordSet] = useState<L4WordSet | null>(null);
  const [l4SecretWords, setL4SecretWords] = useState<Record<string, string>>({});
  const [l4Submissions, setL4Submissions] = useState<L4Submission[]>([]);
  const [l4Guesses, setL4Guesses] = useState<L4GuessEntry[]>([]);
  const [l4Result, setL4Result] = useState<L4RoundResult | null>(null);
  const [l4RevealIndex, setL4RevealIndex] = useState(0);

  // L5 state
  const [l5Cards, setL5Cards] = useState<L5Card[]>([]);
  const [l5CIndex, setL5CIndex] = useState(0);
  const [l5Answers, setL5Answers] = useState<L5Answer[]>([]);
  const [l5Result, setL5Result] = useState<L5CardResult | null>(null);

  // Exit confirmation modal
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const scaleTimer = useCallback(
    (base: number) => (overdrive ? Math.max(2, Number((base * 0.8).toFixed(1))) : base),
    [overdrive]
  );

  const l1TimerSec = Math.round(scaleTimer(BASE_L1_TIMER_SEC));
  const l2TimerSec = scaleTimer(BASE_L2_TIMER_SEC);
  const l3TimerSec = scaleTimer(BASE_L3_TIMER_SEC);
  const l4TimerSec = Math.round(scaleTimer(BASE_L4_TIMER_SEC));

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      saveMuted(next);
      return next;
    });
  }, []);

  const tapFeedback = useCallback(() => {
    playSound('tap', muted);
    vibrate(12);
  }, [muted]);

  const pickFreshFromPool = <T extends { id: string }>(
    all: T[],
    usedRef: React.MutableRefObject<Set<string>>,
    count: number
  ): T[] => {
    let pool = all.filter((item) => !usedRef.current.has(item.id));
    if (pool.length < count) {
      usedRef.current.clear();
      pool = [...all];
    }
    const chosen = shuffle(pool).slice(0, count);
    for (const item of chosen) usedRef.current.add(item.id);
    return chosen;
  };

  // --- LEVEL 1 ---
  const startL1 = useCallback(
    (activePlayers: Player[]) => {
      const prompts = pickFreshFromPool(l1Data.prompts as L1Prompt[], usedL1IdsRef, activePlayers.length);
      const nextAssignments: L1TurnAssignment[] = activePlayers.map((p, idx) => ({
        playerId: p.id,
        prompt: prompts[idx],
        secretOrder: Math.random() < 0.5 ? 'truth' : 'bluff',
      }));
      setCurrentLevel(1);
      setAssignments(nextAssignments);
      setSubmissions([]);
      setVotes([]);
      setRoundResult(null);
      setRevealIndex(0);
      setTurnIndex(0);
      setPassMode('secret');
      setScreen('level-intro');
    },
    []
  );

  // --- LEVEL 2 ---
  const startL2 = useCallback(() => {
    const qs = pickFreshFromPool(l2Data.questions as L2Question[], usedL2IdsRef, 3);
    setCurrentLevel(2);
    setPlayers((prev) => prev.map((p) => ({ ...p, lastDelta: 0 })));
    setL2Questions(qs);
    setL2QIndex(0);
    setL2Answers([]);
    setL2Result(null);
    setTurnIndex(0);
    setScreen('level-intro');
  }, []);

  // --- LEVEL 3 ---
  const buildL3Questions = useCallback((): L3Question[] => {
    const validL1 = submissions.filter((s) => !s.skipped && s.line.trim().length > 0);
    if (validL1.length === 0) return [];
    const nameMap = new Map(players.map((p) => [p.id, p.name]));
    const targets = shuffle(validL1).slice(0, Math.min(3, validL1.length));
    const decoyPool = shuffle(l3Data.decoys as string[]);
    let decoyCursor = 0;

    return targets.map((sub, idx) => {
      const realLine = sub.line.trim();
      const decoys: string[] = [];
      const seen = new Set<string>([realLine.toLowerCase()]);

      while (decoys.length < 3 && decoyCursor < decoyPool.length) {
        const candidate = decoyPool[decoyCursor++].trim();
        if (!seen.has(candidate.toLowerCase())) {
          seen.add(candidate.toLowerCase());
          decoys.push(candidate);
        }
      }

      const mixed = shuffle([realLine, ...decoys]);
      const correctIndex = mixed.indexOf(realLine);

      return {
        id: `l3_${idx}_${sub.playerId}`,
        targetPlayerId: sub.playerId,
        targetPlayerName: nameMap.get(sub.playerId) ?? 'প্লেয়ার',
        options: mixed,
        correctIndex,
      };
    });
  }, [players, submissions]);

  const startL3 = useCallback(() => {
    const qs = buildL3Questions();
    setCurrentLevel(3);
    setPlayers((prev) => prev.map((p) => ({ ...p, lastDelta: 0 })));
    setL3Questions(qs);
    setL3QIndex(0);
    setL3Answers([]);
    setL3Result(null);
    setTurnIndex(0);
    setScreen('level-intro');
  }, [buildL3Questions]);

  // --- POWER CARD PICK -> LEVEL 4 ---
  const startPowerPick = useCallback(() => {
    setPlayers((prev) =>
      prev.map((p) => ({ ...p, powerCard: 'none', powerCardUsed: false, lastDelta: 0 }))
    );
    setPowerIndex(0);
    setScreen('power-pick');
  }, []);

  const startL4 = useCallback(() => {
    const [chosenSet] = pickFreshFromPool(l4Data.sets as L4WordSet[], usedL4IdsRef, 1);
    const shuffledWords = shuffle(chosenSet.words);
    const secretMap: Record<string, string> = {};
    players.forEach((p, idx) => {
      secretMap[p.id] = shuffledWords[idx % shuffledWords.length];
    });
    setCurrentLevel(4);
    setL4WordSet(chosenSet);
    setL4SecretWords(secretMap);
    setL4Submissions([]);
    setL4Guesses([]);
    setL4Result(null);
    setL4RevealIndex(0);
    setTurnIndex(0);
    setScreen('level-intro');
  }, [players]);

  // --- LEVEL 5 ---
  const startL5 = useCallback(() => {
    const chosen = pickFreshFromPool(
      l5Data.cards as { id: string; statement: string; isTrue: boolean }[],
      usedL5IdsRef,
      6
    );
    // Guarantee 2 inverted "উল্টো!" cards (or 3 randomly) spread across cards 2-6
    const invertIndices = new Set<number>(shuffle([1, 2, 3, 4, 5]).slice(0, 2));
    const cards: L5Card[] = chosen.map((c, idx) => ({
      ...c,
      inverted: invertIndices.has(idx),
      timerSec: scaleTimer(BASE_L5_TIMERS[idx] ?? 30),
    }));
    setCurrentLevel(5);
    setPlayers((prev) => prev.map((p) => ({ ...p, lastDelta: 0 })));
    setL5Cards(cards);
    setL5CIndex(0);
    setL5Answers([]);
    setL5Result(null);
    setTurnIndex(0);
    setScreen('level-intro');
  }, [scaleTimer]);

  const handleStartOfflineGame = useCallback(
    (names: string[]) => {
      tapFeedback();
      setSavedNames(names);
      setOverdrive(false);
      usedL1IdsRef.current.clear();
      usedL2IdsRef.current.clear();
      usedL4IdsRef.current.clear();
      usedL5IdsRef.current.clear();
      const newPlayers: Player[] = names.map((name, idx) => ({
        id: `p_${idx}_${Date.now()}`,
        name,
        score: 0,
        streak: 0,
        totalFooled: 0,
        totalCorrectVotes: 0,
        lastDelta: 0,
        powerCard: 'none',
        powerCardUsed: false,
        isHost: idx === 0,
      }));
      setPlayers(newPlayers);
      startL1(newPlayers);
    },
    [startL1, tapFeedback]
  );

  // --- L1 HANDLERS ---
  const handleLockLine = useCallback(
    (line: string, skipped: boolean) => {
      const currentPlayer = players[turnIndex];
      const assignment = assignments[turnIndex];
      if (!currentPlayer || !assignment) return;

      playSound(skipped ? 'error' : 'lock', muted);
      vibrate(skipped ? [30, 40, 30] : 20);

      const newSub: L1Submission = {
        playerId: currentPlayer.id,
        promptId: assignment.prompt.id,
        promptText: assignment.prompt.text,
        secretOrder: assignment.secretOrder,
        line,
        skipped,
      };
      setSubmissions((prev) => [...prev, newSub]);

      if (turnIndex < players.length - 1) {
        setTurnIndex(turnIndex + 1);
        setPassMode('secret');
        setScreen('pass-phone');
      } else {
        setScreen('waiting');
      }
    },
    [assignments, muted, players, turnIndex]
  );

  const l1VoterQueue = useMemo(() => {
    const validSubs = submissions.filter((s) => !s.skipped && s.line.trim().length > 0);
    return players.filter((p) => validSubs.some((s) => s.playerId !== p.id));
  }, [players, submissions]);

  const finishL1ToReveal = useCallback(
    (finalVotes: L1VoteEntry[]) => {
      const result = scoreL1Round(players, submissions, finalVotes);
      setRoundResult(result);
      setPlayers((prev) => applyL1RoundResult(prev, result));
      setRevealIndex(0);
      playSound('win', muted);
      vibrate([25, 30, 25]);
      setScreen('reveal');
    },
    [muted, players, submissions]
  );

  const handleStartL1Voting = useCallback(() => {
    tapFeedback();
    if (l1VoterQueue.length === 0) {
      finishL1ToReveal([]);
      return;
    }
    setTurnIndex(0);
    setPassMode('vote');
    setScreen('pass-phone');
  }, [finishL1ToReveal, l1VoterQueue.length, tapFeedback]);

  const handleSubmitL1Votes = useCallback(
    (entries: L1VoteEntry[]) => {
      playSound('lock', muted);
      vibrate(20);
      const nextVotes = [...votes, ...entries];
      setVotes(nextVotes);

      if (turnIndex < l1VoterQueue.length - 1) {
        setTurnIndex(turnIndex + 1);
        setPassMode('vote');
        setScreen('pass-phone');
      } else {
        finishL1ToReveal(nextVotes);
      }
    },
    [finishL1ToReveal, l1VoterQueue.length, muted, turnIndex, votes]
  );

  const handleNextL1Reveal = useCallback(() => {
    if (!roundResult) return;
    if (revealIndex < roundResult.items.length - 1) {
      const nextItem = roundResult.items[revealIndex + 1];
      playSound(nextItem.submission.secretOrder === 'truth' ? 'correct' : 'reveal', muted);
      vibrate(15);
      setRevealIndex(revealIndex + 1);
    } else {
      tapFeedback();
      setScreen('scoreboard');
    }
  }, [muted, revealIndex, roundResult, tapFeedback]);

  // --- L2 HANDLERS ---
  const handleL2Answer = useCallback(
    (selectedIndex: number | null) => {
      const currentQ = l2Questions[l2QIndex];
      const currentP = players[turnIndex];
      if (!currentQ || !currentP) return;

      playSound(selectedIndex === null ? 'error' : 'lock', muted);
      vibrate(selectedIndex === null ? [25, 30, 25] : 15);

      const nextAnswers = [...l2Answers, { playerId: currentP.id, selectedIndex }];
      if (turnIndex < players.length - 1) {
        setL2Answers(nextAnswers);
        setTurnIndex(turnIndex + 1);
      } else {
        const { result, updatedPlayers } = scoreL2Question(players, currentQ, nextAnswers);
        setPlayers(updatedPlayers);
        setL2Result(result);
        setL2Answers([]);
        playSound('reveal', muted);
        setScreen('l2-reveal');
      }
    },
    [l2Answers, l2QIndex, l2Questions, muted, players, turnIndex]
  );

  const handleNextL2 = useCallback(() => {
    tapFeedback();
    if (l2QIndex < l2Questions.length - 1) {
      setL2QIndex(l2QIndex + 1);
      setTurnIndex(0);
      setScreen('l2-play');
    } else {
      setScreen('scoreboard');
    }
  }, [l2QIndex, l2Questions.length, tapFeedback]);

  // --- L3 HANDLERS ---
  const currentL3Question = l3Questions[l3QIndex];
  const l3Responders = useMemo(() => {
    if (!currentL3Question) return [];
    return players.filter((p) => p.id !== currentL3Question.targetPlayerId);
  }, [currentL3Question, players]);

  const handleL3Answer = useCallback(
    (selectedIndex: number | null) => {
      const currentQ = l3Questions[l3QIndex];
      const currentP = l3Responders[turnIndex];
      if (!currentQ || !currentP) return;

      playSound(selectedIndex === null ? 'error' : 'lock', muted);
      vibrate(selectedIndex === null ? [25, 30, 25] : 15);

      const nextAnswers = [...l3Answers, { playerId: currentP.id, selectedIndex }];
      if (turnIndex < l3Responders.length - 1) {
        setL3Answers(nextAnswers);
        setTurnIndex(turnIndex + 1);
      } else {
        const { result, updatedPlayers } = scoreL3Question(players, currentQ, nextAnswers);
        setPlayers(updatedPlayers);
        setL3Result(result);
        setL3Answers([]);
        playSound('reveal', muted);
        setScreen('l3-reveal');
      }
    },
    [l3Answers, l3QIndex, l3Questions, l3Responders, muted, players, turnIndex]
  );

  const handleNextL3 = useCallback(() => {
    tapFeedback();
    if (l3QIndex < l3Questions.length - 1) {
      setL3QIndex(l3QIndex + 1);
      setTurnIndex(0);
      setScreen('l3-play');
    } else {
      setScreen('scoreboard');
    }
  }, [l3QIndex, l3Questions.length, tapFeedback]);

  // --- POWER CARD PICK ---
  const handlePickPowerCard = useCallback(
    (card: 'shield' | 'reverse') => {
      const targetPlayer = players[powerIndex];
      if (!targetPlayer) return;
      playSound('lock', muted);
      vibrate(18);
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === targetPlayer.id ? { ...p, powerCard: card, powerCardUsed: false } : p
        )
      );
      if (powerIndex < players.length - 1) {
        setPowerIndex(powerIndex + 1);
      } else {
        startL4();
      }
    },
    [muted, players, powerIndex, startL4]
  );

  // --- L4 HANDLERS ---
  const l4GuesserQueue = useMemo(() => {
    const valid = l4Submissions.filter((s) => !s.skipped && s.hint.trim().length > 0);
    return players.filter((p) => valid.some((s) => s.playerId !== p.id));
  }, [l4Submissions, players]);

  const finishL4ToReveal = useCallback(
    (finalGuesses: L4GuessEntry[]) => {
      const result = scoreL4Round(players, l4Submissions, finalGuesses);
      setL4Result(result);
      setPlayers((prev) => applyL4RoundResult(prev, result));
      setL4RevealIndex(0);
      playSound('win', muted);
      vibrate([25, 30, 25]);
      setScreen('l4-reveal');
    },
    [l4Submissions, muted, players]
  );

  const handleL4LockHint = useCallback(
    (hint: string, skipped: boolean) => {
      const currentP = players[turnIndex];
      if (!currentP) return;
      playSound(skipped ? 'error' : 'lock', muted);
      vibrate(skipped ? [25, 30, 25] : 18);

      const nextSub: L4Submission = {
        playerId: currentP.id,
        secretWord: l4SecretWords[currentP.id] ?? '',
        hint,
        skipped,
      };
      const updated = [...l4Submissions, nextSub];
      setL4Submissions(updated);

      if (turnIndex < players.length - 1) {
        setTurnIndex(turnIndex + 1);
      } else {
        const valid = updated.filter((s) => !s.skipped && s.hint.trim().length > 0);
        const queue = players.filter((p) => valid.some((s) => s.playerId !== p.id));
        if (queue.length === 0) {
          const result = scoreL4Round(players, updated, []);
          setL4Result(result);
          setPlayers((prev) => applyL4RoundResult(prev, result));
          setL4RevealIndex(0);
          setScreen('l4-reveal');
        } else {
          setTurnIndex(0);
          setScreen('l4-guess');
        }
      }
    },
    [l4SecretWords, l4Submissions, muted, players, turnIndex]
  );

  const handleL4SubmitGuesses = useCallback(
    (entries: L4GuessEntry[]) => {
      playSound('lock', muted);
      vibrate(18);
      const nextGuesses = [...l4Guesses, ...entries];
      setL4Guesses(nextGuesses);

      if (turnIndex < l4GuesserQueue.length - 1) {
        setTurnIndex(turnIndex + 1);
      } else {
        finishL4ToReveal(nextGuesses);
      }
    },
    [finishL4ToReveal, l4GuesserQueue.length, l4Guesses, muted, turnIndex]
  );

  const handleNextL4Reveal = useCallback(() => {
    if (!l4Result) return;
    if (l4RevealIndex < l4Result.items.length - 1) {
      playSound('reveal', muted);
      vibrate(12);
      setL4RevealIndex(l4RevealIndex + 1);
    } else {
      tapFeedback();
      setScreen('scoreboard');
    }
  }, [l4Result, l4RevealIndex, muted, tapFeedback]);

  // --- L5 HANDLERS ---
  const handleL5Answer = useCallback(
    (choice: boolean | null, usedPowerCard: PowerCard) => {
      const currentCard = l5Cards[l5CIndex];
      const currentP = players[turnIndex];
      if (!currentCard || !currentP) return;

      playSound(choice === null ? 'error' : 'lock', muted);
      vibrate(choice === null ? [20, 30, 20] : 12);

      const nextAnswers = [...l5Answers, { playerId: currentP.id, choice, usedPowerCard }];
      if (turnIndex < players.length - 1) {
        setL5Answers(nextAnswers);
        setTurnIndex(turnIndex + 1);
      } else {
        const { result, updatedPlayers } = scoreL5Card(players, currentCard, nextAnswers);
        setPlayers(updatedPlayers);
        setL5Result(result);
        setL5Answers([]);
        playSound('reveal', muted);
        setScreen('l5-reveal');
      }
    },
    [l5Answers, l5CIndex, l5Cards, muted, players, turnIndex]
  );

  const handleNextL5 = useCallback(() => {
    tapFeedback();
    if (l5CIndex < l5Cards.length - 1) {
      setL5CIndex(l5CIndex + 1);
      setTurnIndex(0);
      setScreen('l5-play');
    } else {
      setScreen('scoreboard');
    }
  }, [l5CIndex, l5Cards.length, tapFeedback]);

  // --- SCOREBOARD NEXT ---
  const handleScoreboardNext = useCallback(() => {
    tapFeedback();
    if (currentLevel === 1) startL2();
    else if (currentLevel === 2) startL3();
    else if (currentLevel === 3) startPowerPick();
    else if (currentLevel === 4) startL5();
    else {
      playSound('win', muted);
      vibrate([30, 40, 30]);
      setScreen('final-awards');
    }
  }, [currentLevel, muted, startL2, startL3, startL5, startPowerPick, tapFeedback]);

  // --- REMATCH / OVERDRIVE LOOP ---
  const handleRematch = useCallback(() => {
    tapFeedback();
    setOverdrive(false);
    const resetPlayers = players.map((p) => ({
      ...p,
      score: 0,
      streak: 0,
      totalFooled: 0,
      totalCorrectVotes: 0,
      lastDelta: 0,
      powerCard: 'none' as const,
      powerCardUsed: false,
    }));
    setPlayers(resetPlayers);
    startL1(resetPlayers);
  }, [players, startL1, tapFeedback]);

  const handleOverdriveLoop = useCallback(() => {
    tapFeedback();
    setOverdrive(true);
    const continuedPlayers = players.map((p) => ({
      ...p,
      lastDelta: 0,
      powerCard: 'none' as const,
      powerCardUsed: false,
    }));
    setPlayers(continuedPlayers);
    startL1(continuedPlayers);
  }, [players, startL1, tapFeedback]);

  const handleBack = useCallback(() => {
    tapFeedback();
    if (screen === 'how-to-play' || screen === 'mode-select') {
      setScreen('home');
      return;
    }
    if (screen === 'offline-setup' || screen === 'online-setup') {
      setScreen('mode-select');
      return;
    }
    if (screen === 'final-awards') {
      setScreen('home');
      return;
    }
    setConfirmExitOpen(true);
  }, [screen, tapFeedback]);

  const headerTitleMap: Record<ScreenName, string> = {
    home: 'MindTrap Duel',
    'how-to-play': isEn ? 'How to Play' : 'কিভাবে খেলবে',
    'mode-select': isEn ? 'Select Mode' : 'মোড বাছো',
    'offline-setup': isEn ? 'Offline Setup' : 'অফলাইন সেটআপ',
    'online-setup': isEn ? 'Online Room' : 'অনলাইন রুম',
    lobby: onlineRoomCode
      ? isEn
        ? `Room · ${onlineRoomCode}`
        : `রুম · ${onlineRoomCode}`
      : isEn
        ? 'Online Room'
        : 'অনলাইন রুম',
    'level-intro': isEn ? `Level ${fmtNum(currentLevel)}` : `লেভেল ${fmtNum(currentLevel)}`,
    'pass-phone': 'MindTrap Duel',
    'secret-action': isEn ? 'Level 1' : 'লেভেল ১',
    waiting: 'MindTrap Duel',
    vote: isEn ? 'Voting' : 'ভোট পর্ব',
    reveal: isEn ? 'Reveal' : 'রিভিল',
    scoreboard: isEn
      ? `Level ${fmtNum(currentLevel)} Done`
      : `লেভেল ${fmtNum(currentLevel)} শেষ`,
    'power-pick': isEn ? 'Power Card' : 'পাওয়ার কার্ড',
    'l2-play': isEn ? 'Level 2 · Reverse Logic' : 'লেভেল ২ · উল্টো লজিক',
    'l2-reveal': isEn ? 'Level 2 Reveal' : 'লেভেল ২ রিভিল',
    'l3-play': isEn ? 'Level 3 · Receipt Memory' : 'লেভেল ৩ · রিসিট মেমোরি',
    'l3-reveal': isEn ? 'Level 3 Reveal' : 'লেভেল ৩ রিভিল',
    'l4-hint': isEn ? 'Level 4 · Double Bluff' : 'লেভেল ৪ · ডাবল ব্ল্যাফ',
    'l4-guess': isEn ? 'Level 4 Guess' : 'লেভেল ৪ অনুমান',
    'l4-reveal': isEn ? 'Level 4 Reveal' : 'লেভেল ৪ রিভিল',
    'l5-play': isEn ? 'Level 5 · Overdrive' : 'লেভেল ৫ · ওভারড্রাইভ',
    'l5-reveal': isEn ? 'Level 5 Reveal' : 'লেভেল ৫ রিভিল',
    'final-awards': isEn ? 'Final Awards' : 'ফাইনাল অ্যাওয়ার্ড',
    'number-storm': isEn ? 'Number Storm' : 'নাম্বার ঝড়',
  };

  const activeSecretPlayer = players[turnIndex];
  const activeAssignment = assignments[turnIndex];
  const activeVoter = l1VoterQueue[turnIndex];

  const validL1Count = submissions.filter((s) => !s.skipped && s.line.trim()).length;
  const skippedL1Count = submissions.length - validL1Count;

  const currentL1VoteTargets = useMemo(() => {
    if (!activeVoter) return [];
    const nameMap = new Map(players.map((p) => [p.id, p.name]));
    return submissions
      .filter((s) => !s.skipped && s.line.trim() && s.playerId !== activeVoter.id)
      .map((submission) => ({
        submission,
        writerName: nameMap.get(submission.playerId) ?? 'প্লেয়ার',
      }));
  }, [activeVoter, players, submissions]);

  const activeL4Guesser = l4GuesserQueue[turnIndex];
  const currentL4Targets = useMemo(() => {
    if (!activeL4Guesser) return [];
    const nameMap = new Map(players.map((p) => [p.id, p.name]));
    return l4Submissions
      .filter((s) => !s.skipped && s.hint.trim() && s.playerId !== activeL4Guesser.id)
      .map((submission) => ({
        submission,
        writerName: nameMap.get(submission.playerId) ?? 'প্লেয়ার',
      }));
  }, [activeL4Guesser, l4Submissions, players]);

  const awards = useMemo(() => computeAwards(players), [players]);

  const levelIntroConfig = {
    1: {
      title: isEn ? 'Truth or Bluff' : 'সত্যি না চাপাবাজি',
      description: isEn
        ? 'Everyone secretly gets a prompt and an order — tell the truth or bluff! Write one line, then read faces to spot the bluffers.'
        : 'প্রতিজন গোপনে একটা প্রশ্ন আর অর্ডার পাবে — সত্যি বলো অথবা ব্ল্যাফ মারো! এক লাইনে লিখে সবার মুখ দেখে ধরো কে চাপা মারছে।',
      timerSec: l1TimerSec,
      pointsHint: isEn
        ? 'Correct vote +100 · Each fooled player +75'
        : 'সঠিক ভোট +১০০ · প্রতিজন বোকা বানালে +৭৫',
      onStart: () => {
        tapFeedback();
        setTurnIndex(0);
        setPassMode('secret');
        setScreen('pass-phone');
      },
    },
    2: {
      title: isEn ? 'Reverse Logic' : 'উল্টো লজিক',
      description: isEn
        ? '3 rapid-fire questions with inverted rules — pick the wrong answer or the one not mentioned!'
        : '৩টা ঝটপট প্রশ্ন! প্রতিটায় নিয়মটা উল্টো করে লেখা থাকবে — যেটা ভুল বা প্রশ্নে নেই সেটাই বাছতে হবে।',
      timerSec: l2TimerSec,
      pointsHint: isEn ? 'Right +100 · Wrong or timeout −50' : 'সঠিক +১০০ · ভুল বা টাইম শেষ −৫০',
      onStart: () => {
        tapFeedback();
        setTurnIndex(0);
        setScreen('l2-play');
      },
    },
    3: {
      title: isEn ? 'Receipt Memory' : 'রিসিট মেমোরি',
      description:
        l3Questions.length > 0
          ? isEn
            ? 'Remember who wrote which line in L1! 3 decoys are mixed in. The writer skips their own question.'
            : 'L1-এ কে কোন লাইনটা লিখেছিল মনে করো! আসলটার সাথে ৩টা নকল লাইন থাকবে। যার লাইন, সে উত্তর দেবে না।'
          : isEn
            ? 'No valid lines were written in L1, skipping straight to Power Card selection!'
            : 'L1-এ কোনো বৈধ লাইন পাওয়া যায়নি, তাই সরাসরি পাওয়ার কার্ড বাছাই পর্বে যাচ্ছি!',
      timerSec: l3TimerSec,
      pointsHint: isEn ? 'Right +100 · Wrong 0 (streak reset)' : 'সঠিক +১০০ · ভুল ০ (স্ট্রিক রিসেট)',
      onStart: () => {
        tapFeedback();
        if (l3Questions.length === 0) {
          startPowerPick();
        } else {
          setTurnIndex(0);
          setScreen('l3-play');
        }
      },
    },
    4: {
      title: isEn ? 'Double Bluff' : 'ডাবল ব্ল্যাফ',
      description: isEn
        ? 'Everyone secretly gets 1 of 4 words. Write a clever one-word hint (if everyone misses, writer gets 0 — 2-player games are exempt)!'
        : '৪টা শব্দের মধ্যে প্রত্যেকে গোপনে একটা পাবে। এক শব্দের এমন হিন্ট লেখো যাতে সবাই একটু কনফিউজ হয় (সবাই ভুল করলে ০, ২ জন হলে ছাড় আছে)!',
      timerSec: l4TimerSec,
      pointsHint: isEn
        ? 'Right guess +100 · Each wrong guess +50 for writer'
        : 'সঠিক অনুমান +১০০ · প্রতিজন ভুল করলে লেখকের +৫০',
      onStart: () => {
        tapFeedback();
        setTurnIndex(0);
        setScreen('l4-hint');
      },
    },
    5: {
      title: isEn ? 'Overdrive' : 'ওভারড্রাইভ',
      description: isEn
        ? 'Final sprint! 6 True/False cards. On “Flipped!” tap the opposite answer. Timers drop from 40s to 30s!'
        : 'শেষ লড়াই! ৬টা সত্যি/মিথ্যা কার্ড। “উল্টো!” দেখলে আসল উত্তরের বিপরীতটা দেবে। সময় ৪০ সে. থেকে ৩০ সেকেন্ডে নামবে!',
      timerSec: scaleTimer(40),
      pointsHint: isEn ? 'Right +50 · Wrong or timeout −25' : 'সঠিক +৫০ · ভুল বা টাইম শেষ −২৫',
      onStart: () => {
        tapFeedback();
        setTurnIndex(0);
        setScreen('l5-play');
      },
    },
  }[currentLevel];

  const scoreboardNextLabel =
    currentLevel === 1
      ? isEn
        ? 'Level 2 · Reverse Logic'
        : 'লেভেল ২ · উল্টো লজিক'
      : currentLevel === 2
        ? isEn
          ? 'Level 3 · Receipt Memory'
          : 'লেভেল ৩ · রিসিট মেমোরি'
        : currentLevel === 3
          ? isEn
            ? 'Pick Power Card'
            : 'পাওয়ার কার্ড বাছো'
          : currentLevel === 4
            ? isEn
              ? 'Level 5 · Overdrive'
              : 'লেভেল ৫ · ওভারড্রাইভ'
            : isEn
              ? 'View Final Awards'
              : 'ফাইনাল অ্যাওয়ার্ড দেখো';

  return (
    <Shell
      hideHeader={screen === 'home'}
      showBack={screen !== 'home'}
      onBack={handleBack}
      title={headerTitleMap[screen]}
      muted={muted}
      onToggleMute={toggleMute}
      overdriveActive={
        overdrive &&
        [
          'level-intro',
          'pass-phone',
          'secret-action',
          'vote',
          'l2-play',
          'l3-play',
          'l4-hint',
          'l4-guess',
          'l5-play',
        ].includes(screen)
      }
    >
      {screen === 'home' && (
        <HomeScreen
          muted={muted}
          onToggleMute={toggleMute}
          onStart={() => {
            tapFeedback();
            setScreen('mode-select');
          }}
          onStartNumberStorm={() => {
            tapFeedback();
            setOnlineRoomCode('');
            setScreen('number-storm');
          }}
          onHowToPlay={() => {
            tapFeedback();
            setScreen('how-to-play');
          }}
        />
      )}

      {screen === 'number-storm' && (
        <NumberStormHub
          muted={muted}
          initialRoomCode={onlineRoomCode}
          initialOnlineName={reconnectInfo?.name || ''}
          onExitToAppHome={() => {
            setOnlineRoomCode('');
            setScreen('home');
          }}
        />
      )}

      {screen === 'how-to-play' && (
        <HowToPlayScreen
          onPlayNow={() => {
            tapFeedback();
            setScreen('mode-select');
          }}
        />
      )}

      {screen === 'mode-select' && (
        <ModeSelectScreen
          onSelectOffline={() => {
            tapFeedback();
            setScreen('offline-setup');
          }}
          onSelectOnline={() => {
            tapFeedback();
            setScreen('online-setup');
          }}
        />
      )}

      {screen === 'offline-setup' && (
        <OfflineSetupScreen
          initialNames={savedNames}
          onStartGame={handleStartOfflineGame}
          onError={() => {
            playSound('error', muted);
            vibrate([30, 30, 30]);
          }}
        />
      )}

      {screen === 'online-setup' && (
        <OnlineSetupScreen
          initialRoomCode={urlRoomPrefill || reconnectInfo?.roomCode || ''}
          initialName={reconnectInfo?.name || ''}
          canReconnectCode={reconnectInfo?.roomCode ?? null}
          onEnteredRoom={async (code) => {
            tapFeedback();
            setOnlineRoomCode(code);
            const isNs = await isNumberStormRoom(code);
            setScreen(isNs ? 'number-storm' : 'lobby');
          }}
          onSwitchOffline={() => {
            tapFeedback();
            setScreen('offline-setup');
          }}
          onError={() => {
            playSound('error', muted);
            vibrate([30, 30, 30]);
          }}
        />
      )}

      {screen === 'lobby' && onlineRoomCode && (
        <OnlineGameScreen
          roomCode={onlineRoomCode}
          muted={muted}
          onExitToHome={() => {
            setOnlineRoomCode('');
            setReconnectInfo(null);
            setScreen('home');
          }}
        />
      )}

      {screen === 'level-intro' && (
        <LevelIntroScreen
          levelNumber={currentLevel}
          title={levelIntroConfig.title}
          description={levelIntroConfig.description}
          timerSec={levelIntroConfig.timerSec}
          pointsHint={levelIntroConfig.pointsHint}
          overdriveActive={overdrive}
          onStartLevel={levelIntroConfig.onStart}
        />
      )}

      {screen === 'pass-phone' && passMode === 'secret' && activeSecretPlayer && activeAssignment && (
        <PassPhoneScreen
          playerName={activeSecretPlayer.name}
          currentIndex={turnIndex}
          totalPlayers={players.length}
          mode="secret"
          promptText={getL1PromptText(activeAssignment.prompt.id, activeAssignment.prompt.text, lang)}
          secretOrder={activeAssignment.secretOrder}
          muted={muted}
          onContinue={() => {
            tapFeedback();
            setScreen('secret-action');
          }}
        />
      )}

      {screen === 'pass-phone' && passMode === 'vote' && activeVoter && (
        <PassPhoneScreen
          playerName={activeVoter.name}
          currentIndex={turnIndex}
          totalPlayers={l1VoterQueue.length}
          mode="vote"
          muted={muted}
          onContinue={() => {
            tapFeedback();
            setScreen('vote');
          }}
        />
      )}

      {screen === 'secret-action' && activeSecretPlayer && activeAssignment && (
        <L1SecretActionScreen
          key={activeSecretPlayer.id}
          playerId={activeSecretPlayer.id}
          playerName={activeSecretPlayer.name}
          promptText={getL1PromptText(activeAssignment.prompt.id, activeAssignment.prompt.text, lang)}
          secretOrder={activeAssignment.secretOrder}
          durationSec={l1TimerSec}
          muted={muted}
          onTickLastFive={() => playSound('tick', muted)}
          onLockLine={handleLockLine}
        />
      )}

      {screen === 'waiting' && (
        <WaitingScreen
          title={
            validL1Count > 0
              ? isEn
                ? 'Everyone locked in!'
                : 'সবাই লক করে ফেলেছে!'
              : isEn
                ? 'All lines were skipped'
                : 'সবগুলো লাইন বাদ পড়েছে'
          }
          subtitle={
            validL1Count > 0
              ? isEn
                ? 'Now pass the phone around and secretly vote on every line.'
                : 'এবার একজন একজন করে বাকি সবার লাইনে গোপনে ভোট দাও।'
              : isEn
                ? 'No lines were written in time, so let’s jump straight to the reveal.'
                : 'সময়ের মধ্যে কেউ লাইন লেখেনি, তাই সরাসরি রিভিলে চলো।'
          }
          submittedCount={validL1Count}
          skippedCount={skippedL1Count}
          actionLabel={
            validL1Count > 0
              ? isEn
                ? 'Start Voting'
                : 'ভোট শুরু করো'
              : isEn
                ? 'View Reveal'
                : 'রিভিল দেখো'
          }
          onAction={handleStartL1Voting}
        />
      )}

      {screen === 'vote' && activeVoter && (
        <L1VoteScreen
          key={activeVoter.id}
          voterId={activeVoter.id}
          voterName={activeVoter.name}
          targets={currentL1VoteTargets}
          onSubmitVotes={handleSubmitL1Votes}
        />
      )}

      {screen === 'reveal' && roundResult && (
        <L1RevealScreen
          items={roundResult.items}
          index={revealIndex}
          onNext={handleNextL1Reveal}
        />
      )}

      {screen === 'l2-play' && l2Questions[l2QIndex] && players[turnIndex] && (
        <L2PlayScreen
          key={`${l2Questions[l2QIndex].id}-${players[turnIndex].id}`}
          question={l2Questions[l2QIndex]}
          questionIndex={l2QIndex}
          totalQuestions={l2Questions.length}
          playerName={players[turnIndex].name}
          playerIndex={turnIndex}
          totalPlayers={players.length}
          durationSec={l2TimerSec}
          onTickLastFive={() => playSound('tick', muted)}
          onAnswer={handleL2Answer}
        />
      )}

      {screen === 'l2-reveal' && l2Result && (() => {
        const localQ = localizeL2Question(l2Result.question, lang);
        return (
          <QuickQuizRevealScreen
            levelLabel={isEn ? 'Reverse Logic Reveal' : 'উল্টো লজিক রিভিল'}
            questionIndex={l2QIndex}
            totalQuestions={l2Questions.length}
            subRule={localQ.rule}
            promptHeading={localQ.prompt}
            correctOptionText={localQ.options[localQ.correctIndex]}
            rows={l2Result.rows}
            options={localQ.options}
            isLastQuestion={l2QIndex >= l2Questions.length - 1}
            onNext={handleNextL2}
          />
        );
      })()}

      {screen === 'l3-play' && currentL3Question && l3Responders[turnIndex] && (
        <L3PlayScreen
          key={`${currentL3Question.id}-${l3Responders[turnIndex].id}`}
          question={currentL3Question}
          questionIndex={l3QIndex}
          totalQuestions={l3Questions.length}
          playerName={l3Responders[turnIndex].name}
          playerIndex={turnIndex}
          totalResponders={l3Responders.length}
          durationSec={l3TimerSec}
          onTickLastFive={() => playSound('tick', muted)}
          onAnswer={handleL3Answer}
        />
      )}

      {screen === 'l3-reveal' && l3Result && (() => {
        const localOpts = l3Result.question.options.map((opt) => translateL3Option(opt, lang));
        return (
          <QuickQuizRevealScreen
            levelLabel={isEn ? 'Receipt Memory Reveal' : 'রিসিট মেমোরি রিভিল'}
            questionIndex={l3QIndex}
            totalQuestions={l3Questions.length}
            promptHeading={
              isEn
                ? `Which line did ${l3Result.question.targetPlayerName} write in L1?`
                : `L1-এ ${l3Result.question.targetPlayerName} কোন লাইনটা লিখেছিল?`
            }
            correctOptionText={localOpts[l3Result.question.correctIndex]}
            rows={l3Result.rows}
            options={localOpts}
            skippedWriterName={l3Result.question.targetPlayerName}
            isLastQuestion={l3QIndex >= l3Questions.length - 1}
            onNext={handleNextL3}
          />
        );
      })()}

      {screen === 'power-pick' && players[powerIndex] && (
        <PowerCardPickScreen
          key={`power-${players[powerIndex].id}`}
          playerName={players[powerIndex].name}
          currentIndex={powerIndex}
          totalPlayers={players.length}
          onPick={handlePickPowerCard}
        />
      )}

      {screen === 'l4-hint' && l4WordSet && players[turnIndex] && (
        <L4HintScreen
          key={`l4-hint-${players[turnIndex].id}`}
          playerId={players[turnIndex].id}
          playerName={players[turnIndex].name}
          playerIndex={turnIndex}
          totalPlayers={players.length}
          wordSet={l4WordSet}
          secretWord={l4SecretWords[players[turnIndex].id] ?? ''}
          durationSec={l4TimerSec}
          muted={muted}
          onTickLastFive={() => playSound('tick', muted)}
          onLockHint={handleL4LockHint}
        />
      )}

      {screen === 'l4-guess' && l4WordSet && activeL4Guesser && (
        <L4GuessScreen
          key={`l4-guess-${activeL4Guesser.id}`}
          guesserId={activeL4Guesser.id}
          guesserName={activeL4Guesser.name}
          guesserIndex={turnIndex}
          totalGuessers={l4GuesserQueue.length}
          wordSet={l4WordSet}
          targets={currentL4Targets}
          availablePowerCard={
            !activeL4Guesser.powerCardUsed ? activeL4Guesser.powerCard : 'none'
          }
          onSubmitGuesses={handleL4SubmitGuesses}
        />
      )}

      {screen === 'l4-reveal' && l4Result && (
        <L4RevealScreen
          items={l4Result.items}
          index={l4RevealIndex}
          wordSetId={l4WordSet?.id}
          onNext={handleNextL4Reveal}
        />
      )}

      {screen === 'l5-play' && l5Cards[l5CIndex] && players[turnIndex] && (
        <L5PlayScreen
          key={`${l5Cards[l5CIndex].id}-${players[turnIndex].id}`}
          card={l5Cards[l5CIndex]}
          cardIndex={l5CIndex}
          totalCards={l5Cards.length}
          playerName={players[turnIndex].name}
          playerIndex={turnIndex}
          totalPlayers={players.length}
          availablePowerCard={
            !players[turnIndex].powerCardUsed ? players[turnIndex].powerCard : 'none'
          }
          onTickLastFive={() => playSound('tick', muted)}
          onAnswer={handleL5Answer}
        />
      )}

      {screen === 'l5-reveal' && l5Result && (
        <L5RevealScreen
          result={l5Result}
          cardIndex={l5CIndex}
          totalCards={l5Cards.length}
          onNext={handleNextL5}
        />
      )}

      {screen === 'scoreboard' && (
        <ScoreboardScreen
          players={players}
          levelLabel={
            isEn ? `Level ${fmtNum(currentLevel)} Complete` : `লেভেল ${fmtNum(currentLevel)} শেষ`
          }
          subtitle={
            currentLevel === 5
              ? isEn
                ? 'All levels done! Time to see the champion & awards.'
                : 'সবগুলো লেভেল শেষ! এবার চ্যাম্পিয়ন ও অ্যাওয়ার্ড দেখার পালা।'
              : isEn
                ? 'Keep your streak alive — the next level heats up!'
                : 'স্ট্রিক ধরে রাখো — পরের লেভেলে আরও বেশি মজা!'
          }
          primaryLabel={scoreboardNextLabel}
          primaryIsAward={currentLevel === 5}
          onPrimary={handleScoreboardNext}
        />
      )}

      {screen === 'final-awards' && (
        <FinalAwardsScreen
          players={players}
          awards={awards}
          onRematch={handleRematch}
          onOverdriveLoop={handleOverdriveLoop}
          onGoHome={() => {
            tapFeedback();
            setScreen('home');
          }}
        />
      )}

      {confirmExitOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[400px] bg-[#1F2937] rounded-3xl p-5 border border-white/[0.08] flex flex-col gap-4 animate-pop-in">
            <div>
              <h3 className="text-xl font-bold text-white">
                {isEn ? 'Leave this game?' : 'খেলা থেকে বের হবে?'}
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                {isEn
                  ? 'Going back home will clear the current match score.'
                  : 'হোমে ফিরে গেলে এই গেমের স্কোর মুছে যাবে।'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  tapFeedback();
                  setConfirmExitOpen(false);
                }}
                className="min-h-[48px] rounded-xl bg-[#111827] text-slate-200 font-semibold text-sm active:scale-[0.98] transition"
              >
                {isEn ? 'Keep Playing' : 'খেলা চালিয়ে যাও'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  tapFeedback();
                  setConfirmExitOpen(false);
                  if ((screen === 'lobby' || screen === 'number-storm') && onlineRoomCode && auth.currentUser?.uid) {
                    await leaveOnlineRoom(onlineRoomCode, auth.currentUser.uid);
                    setOnlineRoomCode('');
                    setReconnectInfo(null);
                  }
                  setScreen('home');
                }}
                className="min-h-[48px] rounded-xl bg-[#EF4444] text-white font-semibold text-sm active:scale-[0.98] transition"
              >
                {isEn ? 'Exit' : 'বের হও'}
              </button>
            </div>
          </div>
        </div>
      )}
      <OfflineBanner />
    </Shell>
  );
}
