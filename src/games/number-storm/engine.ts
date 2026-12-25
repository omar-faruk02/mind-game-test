import { NUMBER_STORM_CONFIG, type NumberStormConfig } from './config';
import type {
  NsPlayedEntry,
  NsPlayer,
  NsRankingRow,
  NsRoundOutcome,
  NsTitles,
  PowerId,
  SurpriseType,
} from './types';

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createDeck(
  playerCount: number,
  config: NumberStormConfig = NUMBER_STORM_CONFIG,
  rng: () => number = Math.random
): number[] {
  const total = playerCount * config.cardsPerPlayer;
  const deck = Array.from({ length: total }, (_, idx) => idx + 1);
  return shuffleArray(deck, rng);
}

export function dealHands(
  playerIds: string[],
  config: NumberStormConfig = NUMBER_STORM_CONFIG,
  rng: () => number = Math.random
): Record<string, number[]> {
  const deck = createDeck(playerIds.length, config, rng);
  const hands: Record<string, number[]> = {};
  playerIds.forEach((id) => {
    hands[id] = [];
  });
  deck.forEach((card, idx) => {
    const targetId = playerIds[idx % playerIds.length];
    hands[targetId].push(card);
  });
  // Sort ascending so hands are crisp & readable in the fan
  for (const id of playerIds) {
    hands[id].sort((a, b) => a - b);
  }
  return hands;
}

export function assignSurpriseSchedule(
  config: NumberStormConfig = NUMBER_STORM_CONFIG,
  rng: () => number = Math.random
): Record<number, SurpriseType> {
  const schedule: Record<number, SurpriseType> = {};
  if (!config.features.surpriseRounds) return schedule;

  const availableTypes: SurpriseType[] = [];
  if (config.features.reverseRound) availableTypes.push('reverse');
  if (config.features.doubleRound) availableTypes.push('double');
  if (config.features.blindRound) availableTypes.push('blind');

  const typesToPlace = availableTypes.slice(0, config.surpriseRoundCount);
  const rounds = Array.from({ length: config.totalRounds }, (_, i) => i + 1);
  const pickedRounds = shuffleArray(rounds, rng).slice(0, typesToPlace.length);

  pickedRounds.forEach((roundNum, idx) => {
    schedule[roundNum] = typesToPlace[idx];
  });
  return schedule;
}

export function getAvailablePowers(config: NumberStormConfig = NUMBER_STORM_CONFIG): PowerId[] {
  if (!config.features.powerPick) return [];
  const list: PowerId[] = [];
  if (config.features.spyPower) list.push('spy');
  if (config.features.boostPower) list.push('boost');
  if (config.features.stealPower) list.push('steal');
  return list;
}

export function getCardColorTheme(card: number, maxCard: number): {
  bg: string;
  border: string;
  text: string;
  badge: string;
} {
  const ratio = maxCard > 0 ? card / maxCard : 0;
  if (ratio <= 0.25) {
    return {
      bg: 'from-[#1E293B] to-[#0F172A]',
      border: '#64748B',
      text: '#E2E8F0',
      badge: '#94A3B8',
    };
  }
  if (ratio <= 0.5) {
    return {
      bg: 'from-[#1E3A5F] to-[#0F172A]',
      border: '#38BDF8',
      text: '#E0F2FE',
      badge: '#38BDF8',
    };
  }
  if (ratio <= 0.75) {
    return {
      bg: 'from-[#3B1F6A] to-[#171230]',
      border: '#8B5CF6',
      text: '#F3E8FF',
      badge: '#A78BFA',
    };
  }
  return {
    bg: 'from-[#5B2E0D] to-[#271406]',
    border: '#F59E0B',
    text: '#FEF3C7',
    badge: '#FBBF24',
  };
}

export function resolveCardPasses(
  orderedPlayerIds: string[],
  hands: Record<string, number[]>,
  passes: Record<string, number[]>,
  passCount: number = NUMBER_STORM_CONFIG.passCardCount,
  rng: () => number = Math.random
): {
  newHands: Record<string, number[]>;
  passedOut: Record<string, number[]>;
  receivedIn: Record<string, number[]>;
} {
  const newHands: Record<string, number[]> = {};
  const passedOut: Record<string, number[]> = {};
  const receivedIn: Record<string, number[]> = {};

  for (const id of orderedPlayerIds) {
    receivedIn[id] = [];
  }

  orderedPlayerIds.forEach((id, idx) => {
    const hand = [...(hands[id] ?? [])];
    const requested = (passes[id] ?? []).filter((c) => hand.includes(c));
    const uniqueReq = Array.from(new Set(requested)).slice(0, passCount);

    // Fill missing cards randomly on timeout
    while (uniqueReq.length < Math.min(passCount, hand.length)) {
      const remaining = hand.filter((c) => !uniqueReq.includes(c));
      if (remaining.length === 0) break;
      const pick = remaining[Math.floor(rng() * remaining.length)];
      uniqueReq.push(pick);
    }

    passedOut[id] = uniqueReq;
    newHands[id] = hand.filter((c) => !uniqueReq.includes(c));

    const nextId = orderedPlayerIds[(idx + 1) % orderedPlayerIds.length];
    receivedIn[nextId] = [...uniqueReq];
  });

  for (const id of orderedPlayerIds) {
    newHands[id] = [...newHands[id], ...receivedIn[id]].sort((a, b) => a - b);
  }

  return { newHands, passedOut, receivedIn };
}

export function resolveAutoPowerPick(
  existing: PowerId[],
  config: NumberStormConfig = NUMBER_STORM_CONFIG,
  rng: () => number = Math.random
): PowerId[] {
  const pool = getAvailablePowers(config);
  const count = Math.min(config.powerPickCount, pool.length);
  const picked = Array.from(new Set(existing.filter((p) => pool.includes(p)))).slice(0, count);
  while (picked.length < count) {
    const left = pool.filter((p) => !picked.includes(p));
    if (left.length === 0) break;
    picked.push(left[Math.floor(rng() * left.length)]);
  }
  return picked;
}

export function pickRandomCard(hand: number[], rng: () => number = Math.random): number {
  if (hand.length === 0) return 1;
  return hand[Math.floor(rng() * hand.length)];
}

export function pickRandomSpyCard(
  targetHand: number[],
  rng: () => number = Math.random
): number | null {
  if (targetHand.length === 0) return null;
  return targetHand[Math.floor(rng() * targetHand.length)];
}

/**
 * Pure round resolution:
 * - Boost adds +10 (or -10 in reverse round).
 * - If effective values tie, the BETTER original card wins (higher in normal/double/blind, lower in reverse).
 * - Steal: ONLY the 2nd-place player can steal the winner's dan.
 *   With 2 players, steal works ONLY if |winnerEffective - secondEffective| <= 5 (config.stealTwoPlayerMaxDiff).
 *   If multiple players use steal, only the 2nd-place player matters.
 */
export function resolveRound(
  roundNumber: number,
  surprise: SurpriseType,
  rawPlays: Array<{
    playerId: string;
    card: number;
    power: PowerId | null;
    spyTargetId?: string | null;
    timedOut?: boolean;
  }>,
  playersById: Record<string, { name: string }>,
  config: NumberStormConfig = NUMBER_STORM_CONFIG
): NsRoundOutcome {
  const isReverse = surprise === 'reverse';
  const danValue = surprise === 'double' ? 2 : 1;

  const plays: NsPlayedEntry[] = rawPlays.map((p) => {
    const hasBoost = config.features.boostPower && p.power === 'boost';
    const delta = hasBoost ? (isReverse ? -config.boostValue : config.boostValue) : 0;
    return {
      playerId: p.playerId,
      card: p.card,
      power: p.power,
      spyTargetId: p.spyTargetId ?? null,
      effectiveValue: p.card + delta,
      timedOut: p.timedOut ?? false,
    };
  });

  // Sort best-to-worst
  const sorted = [...plays].sort((a, b) => {
    if (a.effectiveValue !== b.effectiveValue) {
      return isReverse
        ? a.effectiveValue - b.effectiveValue
        : b.effectiveValue - a.effectiveValue;
    }
    // Tie-break: better original card wins
    if (a.card !== b.card) {
      return isReverse ? a.card - b.card : b.card - a.card;
    }
    return 0;
  });

  const winner = sorted[0];
  const second = sorted[1] ?? null;
  const tieBreakUsed = Boolean(second && winner.effectiveValue === second.effectiveValue);

  const stealAttemptedByIds = plays
    .filter((p) => config.features.stealPower && p.power === 'steal')
    .map((p) => p.playerId);

  let stolenByPlayerId: string | null = null;
  let stealBlockedReason: 'not_second' | 'diff_too_big' | null = null;

  if (second && stealAttemptedByIds.includes(second.playerId)) {
    const diff = Math.abs(winner.effectiveValue - second.effectiveValue);
    if (plays.length === 2 && diff > config.stealTwoPlayerMaxDiff) {
      stealBlockedReason = 'diff_too_big';
    } else {
      stolenByPlayerId = second.playerId;
    }
  } else if (stealAttemptedByIds.length > 0) {
    stealBlockedReason = 'not_second';
  }

  const finalWinnerId = stolenByPlayerId ?? winner.playerId;
  const rawWinnerName = playersById[winner.playerId]?.name ?? 'প্লেয়ার';
  const finalWinnerName = playersById[finalWinnerId]?.name ?? 'প্লেয়ার';

  let noteBangla = `${finalWinnerName} ${danValue === 2 ? '২ দান' : '১ দান'} জিতেছে!`;
  if (stolenByPlayerId) {
    noteBangla = `চুরি সফল! ${finalWinnerName} ${rawWinnerName}-এর দান কেড়ে নিয়েছে!`;
  } else if (stealBlockedReason === 'diff_too_big' && second) {
    const secName = playersById[second.playerId]?.name ?? 'প্লেয়ার';
    noteBangla = `${secName}-এর চুরি ব্যর্থ (পার্থক্য ${config.stealTwoPlayerMaxDiff}-এর বেশি)! ${rawWinnerName} জিতেছে।`;
  } else if (tieBreakUsed) {
    noteBangla = `টাই ব্রেক! আসল ভালো কার্ডে ${rawWinnerName} জিতেছে!`;
  }

  return {
    roundNumber,
    surprise,
    danValue,
    plays,
    rawWinnerId: winner.playerId,
    secondPlaceId: second?.playerId ?? null,
    finalWinnerId,
    stolenByPlayerId,
    stealAttemptedByIds,
    stealBlockedReason,
    tieBreakUsed,
    noteBangla,
  };
}

export function computeFinalRankings(
  players: NsPlayer[],
  config: NumberStormConfig = NUMBER_STORM_CONFIG
): { rows: NsRankingRow[]; titles: NsTitles } {
  const baseRows: NsRankingRow[] = players.map((p) => {
    const hasPred = config.features.prediction && p.prediction !== null;
    const hit = hasPred && p.prediction === p.dan;
    const bonus = hit ? config.predictionBonus : 0;
    const diff = hasPred && p.prediction !== null ? Math.abs(p.prediction - p.dan) : 99;
    return {
      playerId: p.id,
      name: p.name,
      avatarColor: p.avatarColor,
      rank: 1,
      baseDan: p.dan,
      prediction: p.prediction,
      predictionHit: hit,
      predictionBonus: bonus,
      totalDan: p.dan + bonus,
      predictionDiff: diff,
      steals: p.steals,
    };
  });

  // Sort: most totalDan -> closer prediction -> shared rank if still tied
  baseRows.sort((a, b) => {
    if (b.totalDan !== a.totalDan) return b.totalDan - a.totalDan;
    return a.predictionDiff - b.predictionDiff;
  });

  for (let i = 0; i < baseRows.length; i += 1) {
    if (
      i > 0 &&
      baseRows[i].totalDan === baseRows[i - 1].totalDan &&
      baseRows[i].predictionDiff === baseRows[i - 1].predictionDiff
    ) {
      baseRows[i].rank = baseRows[i - 1].rank;
    } else {
      baseRows[i].rank = i + 1;
    }
  }

  const maxDan = baseRows.length > 0 ? Math.max(...baseRows.map((r) => r.totalDan)) : 0;
  const minDan = baseRows.length > 0 ? Math.min(...baseRows.map((r) => r.totalDan)) : 0;
  const maxSteals = baseRows.length > 0 ? Math.max(...baseRows.map((r) => r.steals)) : 0;

  return {
    rows: baseRows,
    titles: {
      kingOfDan: baseRows.filter((r) => r.totalDan === maxDan),
      unlucky: baseRows.filter((r) => r.totalDan === minDan),
      bestThief: maxSteals > 0 ? baseRows.filter((r) => r.steals === maxSteals) : [],
    },
  };
}
