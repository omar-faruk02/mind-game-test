export type PowerId = 'spy' | 'boost' | 'steal';

export type SurpriseType = 'normal' | 'reverse' | 'double' | 'blind';

export type NsPhase =
  | 'lobby'
  | 'dealing'
  | 'pass'
  | 'power_pick'
  | 'predict'
  | 'round_intro'
  | 'play'
  | 'reveal'
  | 'finished';

export interface NsPlayer {
  id: string;
  name: string;
  avatarColor: string;
  seatIndex: number;
  dan: number;
  steals: number;
  prediction: number | null;
  predictionHit: boolean;
  predictionBonusAwarded: number;
  pickedPowers: PowerId[];
  usedPowers: PowerId[];
  hand: number[];
  passedOut?: number[];
  receivedIn?: number[];
  locked?: boolean;
  lastSpyReveal?: {
    targetId: string;
    targetName: string;
    card: number;
    round: number;
  } | null;
}

export interface NsPlayedEntry {
  playerId: string;
  card: number;
  power: PowerId | null;
  spyTargetId?: string | null;
  effectiveValue: number;
  timedOut?: boolean;
}

export interface NsRoundOutcome {
  roundNumber: number;
  surprise: SurpriseType;
  danValue: number;
  plays: NsPlayedEntry[];
  rawWinnerId: string;
  secondPlaceId: string | null;
  finalWinnerId: string;
  stolenByPlayerId: string | null;
  stealAttemptedByIds: string[];
  stealBlockedReason?: 'not_second' | 'diff_too_big' | null;
  tieBreakUsed: boolean;
  noteBangla: string;
}

export interface NsReaction {
  id: string;
  playerId: string;
  content: string;
  kind: 'emoji' | 'line';
  sentAtMs: number;
}

export interface NsRankingRow {
  playerId: string;
  name: string;
  avatarColor: string;
  rank: number;
  baseDan: number;
  prediction: number | null;
  predictionHit: boolean;
  predictionBonus: number;
  totalDan: number;
  predictionDiff: number;
  steals: number;
}

export interface NsTitles {
  kingOfDan: NsRankingRow[];
  unlucky: NsRankingRow[];
  bestThief: NsRankingRow[];
}

export const POWER_META: Record<
  PowerId,
  { name: string; shortDesc: string; color: string }
> = {
  spy: {
    name: 'গুপ্তচর',
    shortDesc: 'খেলার আগে একজনের ১টা র‍্যান্ডম কার্ড দেখো (শুধু তুমি দেখবে)',
    color: '#38BDF8',
  },
  boost: {
    name: 'বুস্ট',
    shortDesc: 'এই রাউন্ডে কার্ডে +১০ (উল্টো ঝড়ে −১০)। টাই হলে আসল কার্ড জিতবে',
    color: '#F59E0B',
  },
  steal: {
    name: 'চুরি',
    shortDesc: 'দ্বিতীয় হলে বিজয়ীর দান চুরি! (২ জনে পার্থক্য ≤ ৫ হতে হবে)',
    color: '#EC4899',
  },
};

export const SURPRISE_META: Record<
  SurpriseType,
  { title: string; subtitle: string; accent: string; badge: string }
> = {
  normal: {
    title: 'সাধারণ রাউন্ড',
    subtitle: 'সবচেয়ে বড় নাম্বার জিতবে ১ দান',
    accent: '#8B5CF6',
    badge: 'সাধারণ',
  },
  reverse: {
    title: 'উল্টো ঝড়!',
    subtitle: 'সবচেয়ে ছোট নাম্বার জিতবে!',
    accent: '#38BDF8',
    badge: 'উল্টো ঝড়',
  },
  double: {
    title: 'ডাবল দান!',
    subtitle: 'এই রাউন্ডের বিজয়ী পাবে ২ দান!',
    accent: '#F59E0B',
    badge: '×২ দান',
  },
  blind: {
    title: 'অন্ধ রাউন্ড!',
    subtitle: 'নিজের কার্ড উল্টো — আন্দাজে একটা ফেলো!',
    accent: '#EF4444',
    badge: 'অন্ধ',
  },
};

export const POWER_META_EN: Record<
  PowerId,
  { name: string; shortDesc: string; color: string }
> = {
  spy: {
    name: 'Spy',
    shortDesc: "Peek at 1 random card from a rival before playing (only you see it)",
    color: '#38BDF8',
  },
  boost: {
    name: 'Boost',
    shortDesc: 'Adds +10 to your card this round (−10 in Reverse Storm). Ties go to raw card',
    color: '#F59E0B',
  },
  steal: {
    name: 'Steal',
    shortDesc: "Finish 2nd to steal the winner's tricks! (In 2P, gap must be ≤ 5)",
    color: '#EC4899',
  },
};

export const SURPRISE_META_EN: Record<
  SurpriseType,
  { title: string; subtitle: string; accent: string; badge: string }
> = {
  normal: {
    title: 'Normal Round',
    subtitle: 'Highest number wins 1 trick',
    accent: '#8B5CF6',
    badge: 'Normal',
  },
  reverse: {
    title: 'Reverse Storm!',
    subtitle: 'Lowest number wins this round!',
    accent: '#38BDF8',
    badge: 'Reverse',
  },
  double: {
    title: 'Double Tricks!',
    subtitle: 'Winner of this round takes 2 tricks!',
    accent: '#F59E0B',
    badge: '×2 Tricks',
  },
  blind: {
    title: 'Blind Round!',
    subtitle: 'Your cards are face down — play one by instinct!',
    accent: '#EF4444',
    badge: 'Blind',
  },
};

export function getPowerMeta(id: PowerId, lang: 'bn' | 'en') {
  return lang === 'en' ? POWER_META_EN[id] : POWER_META[id];
}

export function getSurpriseMeta(type: SurpriseType, lang: 'bn' | 'en') {
  return lang === 'en' ? SURPRISE_META_EN[type] : SURPRISE_META[type];
}

