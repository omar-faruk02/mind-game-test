import { useCallback, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowRight, RotateCcw, Shield } from 'lucide-react';
import { TimerBar } from '../components/TimerBar';
import type { L5Card, PowerCard } from '../types/game';
import { toBnNum } from '../utils/bangla';

interface L5PlayScreenProps {
  card: L5Card;
  cardIndex: number;
  totalCards: number;
  playerName: string;
  playerIndex: number;
  totalPlayers: number;
  availablePowerCard: PowerCard;
  onTickLastFive: () => void;
  onAnswer: (choice: boolean | null, usedPowerCard: PowerCard) => void;
}

export function L5PlayScreen({
  card,
  cardIndex,
  totalCards,
  playerName,
  playerIndex,
  totalPlayers,
  availablePowerCard,
  onTickLastFive,
  onAnswer,
}: L5PlayScreenProps) {
  const [started, setStarted] = useState(false);
  const [usePower, setUsePower] = useState(false);
  const answeredRef = useRef(false);
  const powerRef = useRef<PowerCard>('none');

  const togglePower = () => {
    setUsePower((prev) => {
      const next = !prev;
      powerRef.current = next ? availablePowerCard : 'none';
      return next;
    });
  };

  const submitOnce = useCallback(
    (choice: boolean | null) => {
      if (answeredRef.current) return;
      answeredRef.current = true;
      onAnswer(choice, powerRef.current);
    },
    [onAnswer]
  );

  if (!started) {
    return (
      <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
        <div className="my-auto text-center flex flex-col items-center gap-3">
          <div className="text-xs font-medium text-[#F59E0B] tabular-nums">
            কার্ড {toBnNum(cardIndex + 1)}/{toBnNum(totalCards)} · {toBnNum(playerIndex + 1)}/
            {toBnNum(totalPlayers)} জন
          </div>
          <h2 className="text-3xl font-bold text-white leading-snug">
            ফোনটা <span className="text-[#8B5CF6]">{playerName}</span>-কে দাও
          </h2>
          <p className="text-sm text-slate-400 max-w-[290px] leading-relaxed">
            সময় মাত্র <strong className="text-[#F59E0B] tabular-nums">{toBnNum(card.timerSec)}</strong>{' '}
            সেকেন্ড! “উল্টো!” দেখলে আসল উত্তরের বিপরীতটা দেবে।
          </p>

          {availablePowerCard !== 'none' && (
            <button
              type="button"
              onClick={togglePower}
              className={`mt-3 min-h-[50px] px-5 rounded-2xl border font-semibold text-sm flex items-center gap-2 transition active:scale-[0.98] ${
                usePower
                  ? availablePowerCard === 'shield'
                    ? 'bg-[#22C55E] text-[#052E16] border-[#22C55E]'
                    : 'bg-[#F59E0B] text-[#111827] border-[#F59E0B]'
                  : 'bg-[#1F2937] text-slate-200 border-white/[0.12]'
              }`}
            >
              {availablePowerCard === 'shield' ? (
                <Shield className="w-4 h-4" />
              ) : (
                <ArrowLeftRight className="w-4 h-4" />
              )}
              <span>
                {usePower
                  ? `${availablePowerCard === 'shield' ? 'শিল্ড' : 'রিভার্স'} এই কার্ডে চালু!`
                  : `${availablePowerCard === 'shield' ? 'শিল্ড' : 'রিভার্স'} ব্যবহার করবে?`}
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setStarted(true)}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>কার্ড দেখাও!</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between gap-4 animate-screen-in pb-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-white">{playerName}</span>
          <span className="tabular-nums">
            কার্ড {toBnNum(cardIndex + 1)}/{toBnNum(totalCards)}
          </span>
        </div>

        <TimerBar
          durationSec={card.timerSec}
          running
          resetKey={`${card.id}-${playerIndex}`}
          onTickLastFive={onTickLastFive}
          onExpire={() => submitOnce(null)}
        />
      </div>

      <div
        className={`rounded-3xl p-6 border text-center flex flex-col items-center justify-center gap-3 min-h-[200px] ${
          card.inverted
            ? 'bg-[#EF4444]/10 border-[#EF4444]/60'
            : 'bg-[#1F2937] border-white/[0.08]'
        }`}
      >
        {card.inverted && (
          <div className="inline-flex items-center gap-1.5 text-lg font-bold text-[#EF4444]">
            <RotateCcw className="w-5 h-5" />
            <span>উল্টো! বিপরীত উত্তর দাও</span>
          </div>
        )}
        <h3 className="text-2xl font-bold text-white leading-snug">{card.statement}</h3>
        {usePower && availablePowerCard !== 'none' && (
          <div className="text-xs font-semibold text-[#F59E0B]">
            পাওয়ার কার্ড চালু: {availablePowerCard === 'shield' ? 'শিল্ড' : 'রিভার্স'}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={() => submitOnce(true)}
          className="min-h-[72px] rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] font-bold text-xl active:scale-[0.96] transition"
        >
          সত্যি
        </button>

        <button
          type="button"
          onClick={() => submitOnce(false)}
          className="min-h-[72px] rounded-2xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold text-xl active:scale-[0.96] transition"
        >
          মিথ্যা
        </button>
      </div>
    </div>
  );
}
