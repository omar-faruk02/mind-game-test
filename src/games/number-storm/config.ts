export interface NumberStormFeatures {
  cardPass: boolean;
  powerPick: boolean;
  prediction: boolean;
  surpriseRounds: boolean;
  reverseRound: boolean;
  doubleRound: boolean;
  blindRound: boolean;
  spyPower: boolean;
  boostPower: boolean;
  stealPower: boolean;
  reactions: boolean;
  timersEnabled: boolean;
  soundEffects: boolean;
  haptics: boolean;
  confetti: boolean;
}

export interface NumberStormConfig {
  minPlayers: number;
  maxPlayers: number;
  cardsPerPlayer: number;
  totalRounds: number;
  passCardCount: number;
  powerPickCount: number;
  surpriseRoundCount: number;
  boostValue: number;
  predictionBonus: number;
  stealTwoPlayerMaxDiff: number;
  timers: {
    passSec: number;
    powerPickSec: number;
    predictionSec: number;
    roundPlaySec: number;
    revealSec: number;
    spyPreviewSec: number;
  };
  reactionCooldownMs: number;
  reactionDisplayMs: number;
  reactionEmojis: string[];
  reactionLines: string[];
  reactionLinesEn: string[];
  avatarColors: string[];
  features: NumberStormFeatures;
}

export const NUMBER_STORM_CONFIG: NumberStormConfig = {
  minPlayers: 2,
  maxPlayers: 5,
  cardsPerPlayer: 10,
  totalRounds: 10,
  passCardCount: 2,
  powerPickCount: 2,
  surpriseRoundCount: 3,
  boostValue: 10,
  predictionBonus: 2,
  stealTwoPlayerMaxDiff: 5,
  timers: {
    passSec: 20,
    powerPickSec: 20,
    predictionSec: 20,
    roundPlaySec: 15,
    revealSec: 4,
    spyPreviewSec: 5,
  },
  reactionCooldownMs: 2000,
  reactionDisplayMs: 2800,
  reactionEmojis: ['😂', '😡', '😱', '🔥'],
  reactionLines: ['ধরা খাইছো!', 'বাপরে!', 'হায়রে কপাল!', 'এটা আমার দান!'],
  reactionLinesEn: ['Busted!', 'Whoa!', 'What luck!', "That's mine!"],
  avatarColors: ['#8B5CF6', '#22C55E', '#F59E0B', '#EC4899', '#38BDF8'],
  features: {
    cardPass: true,
    powerPick: true,
    prediction: true,
    surpriseRounds: true,
    reverseRound: true,
    doubleRound: true,
    blindRound: true,
    spyPower: true,
    boostPower: true,
    stealPower: true,
    reactions: true,
    timersEnabled: false,
    soundEffects: true,
    haptics: true,
    confetti: true,
  },
};
