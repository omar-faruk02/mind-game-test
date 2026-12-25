export type GameMode = 'offline' | 'online';

export type ScreenName =
  | 'home'
  | 'how-to-play'
  | 'mode-select'
  | 'offline-setup'
  | 'online-setup'
  | 'lobby'
  | 'level-intro'
  | 'pass-phone'
  | 'secret-action'
  | 'waiting'
  | 'vote'
  | 'reveal'
  | 'scoreboard'
  | 'power-pick'
  | 'l2-play'
  | 'l2-reveal'
  | 'l3-play'
  | 'l3-reveal'
  | 'l4-hint'
  | 'l4-guess'
  | 'l4-reveal'
  | 'l5-play'
  | 'l5-reveal'
  | 'final-awards'
  | 'number-storm';

export type TruthOrBluff = 'truth' | 'bluff';

export type PowerCard = 'none' | 'shield' | 'reverse';

export interface Player {
  id: string;
  name: string;
  score: number;
  streak: number;
  totalFooled: number;
  totalCorrectVotes: number;
  lastDelta: number;
  powerCard: PowerCard;
  powerCardUsed: boolean;
  isHost?: boolean;
  locked?: boolean;
}

export interface L1Prompt {
  id: string;
  text: string;
}

export interface L1Submission {
  playerId: string;
  promptId: string;
  promptText: string;
  secretOrder: TruthOrBluff;
  line: string;
  skipped: boolean;
}

export interface L1VoteEntry {
  voterId: string;
  targetId: string;
  guess: TruthOrBluff;
}

export interface L1RevealItem {
  submission: L1Submission;
  writerName: string;
  writerFooledCount: number;
  writerPoints: number;
  roast: string;
  voterResults: {
    voterId: string;
    voterName: string;
    guess: TruthOrBluff;
    correct: boolean;
    basePoints: number;
    streakBonus: number;
    streakAfter: number;
    totalPoints: number;
  }[];
}

export interface L1RoundResult {
  items: L1RevealItem[];
  playerDeltas: Record<string, number>;
  playerNewStreaks: Record<string, number>;
  playerFooledAdded: Record<string, number>;
  playerCorrectAdded: Record<string, number>;
}

export interface L2Question {
  id: string;
  rule: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface L2Answer {
  playerId: string;
  selectedIndex: number | null; // null = timeout
}

export interface L2QuestionResult {
  question: L2Question;
  rows: {
    playerId: string;
    playerName: string;
    selectedIndex: number | null;
    correct: boolean;
    basePoints: number;
    streakBonus: number;
    totalPoints: number;
    streakAfter: number;
  }[];
}

export interface L3Question {
  id: string;
  targetPlayerId: string;
  targetPlayerName: string;
  options: string[];
  correctIndex: number;
}

export interface L3Answer {
  playerId: string;
  selectedIndex: number | null;
}

export interface L3QuestionResult {
  question: L3Question;
  rows: {
    playerId: string;
    playerName: string;
    selectedIndex: number | null;
    correct: boolean;
    basePoints: number;
    streakBonus: number;
    totalPoints: number;
    streakAfter: number;
  }[];
}

export interface L4WordSet {
  id: string;
  topic: string;
  words: string[];
}

export interface L4Submission {
  playerId: string;
  secretWord: string;
  hint: string;
  skipped: boolean;
}

export interface L4GuessEntry {
  guesserId: string;
  targetId: string;
  guessedWord: string;
  usedPowerCard: PowerCard;
}

export interface L4RevealItem {
  submission: L4Submission;
  writerName: string;
  wrongGuesserCount: number;
  allWrongException: boolean;
  writerPoints: number;
  guesserResults: {
    guesserId: string;
    guesserName: string;
    guessedWord: string;
    rawCorrect: boolean;
    finalCorrect: boolean;
    usedPowerCard: PowerCard;
    basePoints: number;
    streakBonus: number;
    totalPoints: number;
    streakAfter: number;
  }[];
}

export interface L4RoundResult {
  items: L4RevealItem[];
  playerDeltas: Record<string, number>;
  playerNewStreaks: Record<string, number>;
  playerFooledAdded: Record<string, number>;
  playerCorrectAdded: Record<string, number>;
  usedPowerPlayerIds: string[];
}

export interface L5Card {
  id: string;
  statement: string;
  isTrue: boolean;
  inverted: boolean;
  timerSec: number;
}

export interface L5Answer {
  playerId: string;
  choice: boolean | null; // null = timeout
  usedPowerCard: PowerCard;
}

export interface L5CardResult {
  card: L5Card;
  expectedAnswer: boolean;
  rows: {
    playerId: string;
    playerName: string;
    choice: boolean | null;
    rawCorrect: boolean;
    finalCorrect: boolean;
    usedPowerCard: PowerCard;
    basePoints: number;
    streakBonus: number;
    totalPoints: number;
    streakAfter: number;
  }[];
}

export interface GameAwards {
  topBluffer: Player | null;
  topDetective: Player | null;
}
