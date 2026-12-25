import l1Data from '../data/l1Prompts.json';
import type {
  GameAwards,
  L1RevealItem,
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
  L4RevealItem,
  L4RoundResult,
  L4Submission,
  L5Answer,
  L5Card,
  L5CardResult,
  Player,
  PowerCard,
} from '../types/game';
import { pickRandom } from './bangla';

export const L1_CORRECT_VOTE_POINTS = 100;
export const L1_FOOLED_WRITER_POINTS = 75;
export const L2_CORRECT_POINTS = 100;
export const L2_WRONG_POINTS = -50;
export const L3_CORRECT_POINTS = 100;
export const L4_CORRECT_POINTS = 100;
export const L4_FOOLED_WRITER_POINTS = 50;
export const L5_CORRECT_POINTS = 50;
export const L5_WRONG_POINTS = -25;
export const STREAK_STEP_BONUS = 25;
export const STREAK_MAX_BONUS = 100;

export function calculateStreakBonus(streakAfterCorrect: number): number {
  if (streakAfterCorrect < 2) return 0;
  return Math.min(STREAK_MAX_BONUS, (streakAfterCorrect - 1) * STREAK_STEP_BONUS);
}

export function clampScore(score: number): number {
  return Math.max(0, score);
}

function resolveWithPowerCard(
  rawCorrect: boolean,
  usedPowerCard: PowerCard,
  correctPoints: number,
  wrongPoints: number,
  currentStreak: number
): {
  finalCorrect: boolean;
  basePoints: number;
  streakBonus: number;
  totalPoints: number;
  streakAfter: number;
} {
  const finalCorrect = usedPowerCard === 'reverse' ? !rawCorrect : rawCorrect;

  if (finalCorrect) {
    const streakAfter = currentStreak + 1;
    const streakBonus = calculateStreakBonus(streakAfter);
    return {
      finalCorrect: true,
      basePoints: correctPoints,
      streakBonus,
      totalPoints: correctPoints + streakBonus,
      streakAfter,
    };
  }

  // Wrong or timeout
  if (usedPowerCard === 'shield') {
    return {
      finalCorrect: false,
      basePoints: 0,
      streakBonus: 0,
      totalPoints: 0,
      streakAfter: currentStreak,
    };
  }

  return {
    finalCorrect: false,
    basePoints: wrongPoints,
    streakBonus: 0,
    totalPoints: wrongPoints,
    streakAfter: 0,
  };
}

export function scoreL1Round(
  players: Player[],
  submissions: L1Submission[],
  votes: L1VoteEntry[]
): L1RoundResult {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const workingStreaks: Record<string, number> = {};
  const playerDeltas: Record<string, number> = {};
  const playerFooledAdded: Record<string, number> = {};
  const playerCorrectAdded: Record<string, number> = {};

  for (const p of players) {
    workingStreaks[p.id] = p.streak;
    playerDeltas[p.id] = 0;
    playerFooledAdded[p.id] = 0;
    playerCorrectAdded[p.id] = 0;
  }

  const items: L1RevealItem[] = submissions.map((submission) => {
    const writer = playerMap.get(submission.playerId);
    const writerName = writer?.name ?? 'প্লেয়ার';

    if (submission.skipped || !submission.line.trim()) {
      return {
        submission,
        writerName,
        writerFooledCount: 0,
        writerPoints: 0,
        roast: pickRandom(l1Data.roasts.skipped),
        voterResults: [],
      };
    }

    const relevantVotes = votes.filter(
      (v) => v.targetId === submission.playerId && v.voterId !== submission.playerId
    );

    let writerFooledCount = 0;
    const voterResults = relevantVotes.map((vote) => {
      const voter = playerMap.get(vote.voterId);
      const correct = vote.guess === submission.secretOrder;

      let basePoints = 0;
      let streakBonus = 0;
      if (correct) {
        workingStreaks[vote.voterId] = (workingStreaks[vote.voterId] ?? 0) + 1;
        basePoints = L1_CORRECT_VOTE_POINTS;
        streakBonus = calculateStreakBonus(workingStreaks[vote.voterId]);
        playerCorrectAdded[vote.voterId] = (playerCorrectAdded[vote.voterId] ?? 0) + 1;
      } else {
        workingStreaks[vote.voterId] = 0;
        writerFooledCount += 1;
      }

      const totalPoints = basePoints + streakBonus;
      playerDeltas[vote.voterId] = (playerDeltas[vote.voterId] ?? 0) + totalPoints;

      return {
        voterId: vote.voterId,
        voterName: voter?.name ?? 'প্লেয়ার',
        guess: vote.guess,
        correct,
        basePoints,
        streakBonus,
        streakAfter: workingStreaks[vote.voterId],
        totalPoints,
      };
    });

    const writerPoints = writerFooledCount * L1_FOOLED_WRITER_POINTS;
    playerDeltas[submission.playerId] = (playerDeltas[submission.playerId] ?? 0) + writerPoints;
    playerFooledAdded[submission.playerId] =
      (playerFooledAdded[submission.playerId] ?? 0) + writerFooledCount;

    let roast: string;
    if (voterResults.length > 0 && writerFooledCount === voterResults.length) {
      roast = pickRandom(l1Data.roasts.fooledAll);
    } else if (writerFooledCount === 0) {
      roast = pickRandom(l1Data.roasts.caughtAll);
    } else {
      roast = pickRandom(l1Data.roasts.mixed);
    }

    return {
      submission,
      writerName,
      writerFooledCount,
      writerPoints,
      roast,
      voterResults,
    };
  });

  return {
    items,
    playerDeltas,
    playerNewStreaks: workingStreaks,
    playerFooledAdded,
    playerCorrectAdded,
  };
}

export function applyL1RoundResult(players: Player[], result: L1RoundResult): Player[] {
  return players.map((p) => {
    const delta = result.playerDeltas[p.id] ?? 0;
    return {
      ...p,
      score: clampScore(p.score + delta),
      streak: result.playerNewStreaks[p.id] ?? p.streak,
      totalFooled: p.totalFooled + (result.playerFooledAdded[p.id] ?? 0),
      totalCorrectVotes: p.totalCorrectVotes + (result.playerCorrectAdded[p.id] ?? 0),
      lastDelta: delta,
    };
  });
}

export function scoreL2Question(
  players: Player[],
  question: L2Question,
  answers: L2Answer[]
): { result: L2QuestionResult; updatedPlayers: Player[] } {
  const answerMap = new Map(answers.map((a) => [a.playerId, a.selectedIndex]));
  const rows: L2QuestionResult['rows'] = [];

  const updatedPlayers = players.map((p) => {
    const selectedIndex = answerMap.has(p.id) ? (answerMap.get(p.id) ?? null) : null;
    const correct = selectedIndex === question.correctIndex;
    const resolved = resolveWithPowerCard(
      correct,
      'none',
      L2_CORRECT_POINTS,
      L2_WRONG_POINTS,
      p.streak
    );

    rows.push({
      playerId: p.id,
      playerName: p.name,
      selectedIndex,
      correct: resolved.finalCorrect,
      basePoints: resolved.basePoints,
      streakBonus: resolved.streakBonus,
      totalPoints: resolved.totalPoints,
      streakAfter: resolved.streakAfter,
    });

    return {
      ...p,
      score: clampScore(p.score + resolved.totalPoints),
      streak: resolved.streakAfter,
      totalCorrectVotes: p.totalCorrectVotes + (resolved.finalCorrect ? 1 : 0),
      lastDelta: p.lastDelta + resolved.totalPoints,
    };
  });

  return { result: { question, rows }, updatedPlayers };
}

export function scoreL3Question(
  players: Player[],
  question: L3Question,
  answers: L3Answer[]
): { result: L3QuestionResult; updatedPlayers: Player[] } {
  const answerMap = new Map(answers.map((a) => [a.playerId, a.selectedIndex]));
  const rows: L3QuestionResult['rows'] = [];

  const updatedPlayers = players.map((p) => {
    if (p.id === question.targetPlayerId) {
      return p;
    }

    const selectedIndex = answerMap.has(p.id) ? (answerMap.get(p.id) ?? null) : null;
    const correct = selectedIndex === question.correctIndex;
    const resolved = resolveWithPowerCard(correct, 'none', L3_CORRECT_POINTS, 0, p.streak);

    rows.push({
      playerId: p.id,
      playerName: p.name,
      selectedIndex,
      correct: resolved.finalCorrect,
      basePoints: resolved.basePoints,
      streakBonus: resolved.streakBonus,
      totalPoints: resolved.totalPoints,
      streakAfter: resolved.streakAfter,
    });

    return {
      ...p,
      score: clampScore(p.score + resolved.totalPoints),
      streak: resolved.streakAfter,
      totalCorrectVotes: p.totalCorrectVotes + (resolved.finalCorrect ? 1 : 0),
      lastDelta: p.lastDelta + resolved.totalPoints,
    };
  });

  return { result: { question, rows }, updatedPlayers };
}

export function scoreL4Round(
  players: Player[],
  submissions: L4Submission[],
  guesses: L4GuessEntry[]
): L4RoundResult {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const workingStreaks: Record<string, number> = {};
  const playerDeltas: Record<string, number> = {};
  const playerFooledAdded: Record<string, number> = {};
  const playerCorrectAdded: Record<string, number> = {};
  const usedPowerSet = new Set<string>();

  for (const p of players) {
    workingStreaks[p.id] = p.streak;
    playerDeltas[p.id] = 0;
    playerFooledAdded[p.id] = 0;
    playerCorrectAdded[p.id] = 0;
  }

  const items: L4RevealItem[] = submissions.map((submission) => {
    const writer = playerMap.get(submission.playerId);
    const writerName = writer?.name ?? 'প্লেয়ার';

    if (submission.skipped || !submission.hint.trim()) {
      return {
        submission,
        writerName,
        wrongGuesserCount: 0,
        allWrongException: false,
        writerPoints: 0,
        guesserResults: [],
      };
    }

    const relevantGuesses = guesses.filter(
      (g) => g.targetId === submission.playerId && g.guesserId !== submission.playerId
    );

    let wrongGuesserCount = 0;
    const guesserResults = relevantGuesses.map((g) => {
      const guesser = playerMap.get(g.guesserId);
      const rawCorrect = g.guessedWord === submission.secretWord;
      const usedCard: PowerCard = g.usedPowerCard !== 'none' ? g.usedPowerCard : 'none';
      if (usedCard !== 'none') {
        usedPowerSet.add(g.guesserId);
      }

      const resolved = resolveWithPowerCard(
        rawCorrect,
        usedCard,
        L4_CORRECT_POINTS,
        0,
        workingStreaks[g.guesserId] ?? 0
      );

      workingStreaks[g.guesserId] = resolved.streakAfter;
      playerDeltas[g.guesserId] = (playerDeltas[g.guesserId] ?? 0) + resolved.totalPoints;

      if (resolved.finalCorrect) {
        playerCorrectAdded[g.guesserId] = (playerCorrectAdded[g.guesserId] ?? 0) + 1;
      } else {
        wrongGuesserCount += 1;
      }

      return {
        guesserId: g.guesserId,
        guesserName: guesser?.name ?? 'প্লেয়ার',
        guessedWord: g.guessedWord,
        rawCorrect,
        finalCorrect: resolved.finalCorrect,
        usedPowerCard: usedCard,
        basePoints: resolved.basePoints,
        streakBonus: resolved.streakBonus,
        totalPoints: resolved.totalPoints,
        streakAfter: resolved.streakAfter,
      };
    });

    // Rule: 0 if EVERY guesser is wrong — with 2 players this exception does NOT apply
    const allWrongException =
      players.length > 2 &&
      guesserResults.length > 0 &&
      wrongGuesserCount === guesserResults.length;

    const writerPoints = allWrongException ? 0 : wrongGuesserCount * L4_FOOLED_WRITER_POINTS;
    playerDeltas[submission.playerId] = (playerDeltas[submission.playerId] ?? 0) + writerPoints;
    if (!allWrongException) {
      playerFooledAdded[submission.playerId] =
        (playerFooledAdded[submission.playerId] ?? 0) + wrongGuesserCount;
    }

    return {
      submission,
      writerName,
      wrongGuesserCount,
      allWrongException,
      writerPoints,
      guesserResults,
    };
  });

  return {
    items,
    playerDeltas,
    playerNewStreaks: workingStreaks,
    playerFooledAdded,
    playerCorrectAdded,
    usedPowerPlayerIds: Array.from(usedPowerSet),
  };
}

export function applyL4RoundResult(players: Player[], result: L4RoundResult): Player[] {
  const usedSet = new Set(result.usedPowerPlayerIds);
  return players.map((p) => {
    const delta = result.playerDeltas[p.id] ?? 0;
    return {
      ...p,
      score: clampScore(p.score + delta),
      streak: result.playerNewStreaks[p.id] ?? p.streak,
      totalFooled: p.totalFooled + (result.playerFooledAdded[p.id] ?? 0),
      totalCorrectVotes: p.totalCorrectVotes + (result.playerCorrectAdded[p.id] ?? 0),
      powerCardUsed: p.powerCardUsed || usedSet.has(p.id),
      lastDelta: delta,
    };
  });
}

export function scoreL5Card(
  players: Player[],
  card: L5Card,
  answers: L5Answer[]
): { result: L5CardResult; updatedPlayers: Player[] } {
  const expectedAnswer = card.inverted ? !card.isTrue : card.isTrue;
  const answerMap = new Map(answers.map((a) => [a.playerId, a]));
  const rows: L5CardResult['rows'] = [];

  const updatedPlayers = players.map((p) => {
    const entry = answerMap.get(p.id);
    const choice = entry?.choice ?? null;
    const usedCard: PowerCard = entry?.usedPowerCard ?? 'none';
    const rawCorrect = choice !== null && choice === expectedAnswer;

    const resolved = resolveWithPowerCard(
      rawCorrect,
      usedCard,
      L5_CORRECT_POINTS,
      L5_WRONG_POINTS,
      p.streak
    );

    rows.push({
      playerId: p.id,
      playerName: p.name,
      choice,
      rawCorrect,
      finalCorrect: resolved.finalCorrect,
      usedPowerCard: usedCard,
      basePoints: resolved.basePoints,
      streakBonus: resolved.streakBonus,
      totalPoints: resolved.totalPoints,
      streakAfter: resolved.streakAfter,
    });

    return {
      ...p,
      score: clampScore(p.score + resolved.totalPoints),
      streak: resolved.streakAfter,
      totalCorrectVotes: p.totalCorrectVotes + (resolved.finalCorrect ? 1 : 0),
      powerCardUsed: p.powerCardUsed || usedCard !== 'none',
      lastDelta: p.lastDelta + resolved.totalPoints,
    };
  });

  return {
    result: { card, expectedAnswer, rows },
    updatedPlayers,
  };
}

export function computeAwards(players: Player[]): GameAwards {
  if (players.length === 0) {
    return { topBluffer: null, topDetective: null };
  }

  const byFooled = [...players].sort(
    (a, b) => b.totalFooled - a.totalFooled || b.score - a.score
  );
  const byCorrect = [...players].sort(
    (a, b) => b.totalCorrectVotes - a.totalCorrectVotes || b.score - a.score
  );

  return {
    topBluffer: byFooled[0] ?? null,
    topDetective: byCorrect[0] ?? null,
  };
}
