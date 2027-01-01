import { useCallback, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { HoldToReveal } from '../components/HoldToReveal';
import { TimerBar } from '../components/TimerBar';
import { useLanguage } from '../contexts/LanguageContext';
import type { TruthOrBluff } from '../types/game';

interface L1SecretActionScreenProps {
  playerId: string;
  playerName: string;
  promptText: string;
  secretOrder: TruthOrBluff;
  durationSec: number;
  muted: boolean;
  onTickLastFive: () => void;
  onLockLine: (line: string, skipped: boolean) => void;
}

const MAX_CHARS = 80;

export function L1SecretActionScreen({
  playerId,
  playerName,
  promptText,
  secretOrder,
  durationSec,
  muted,
  onTickLastFive,
  onLockLine,
}: L1SecretActionScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const [text, setText] = useState('');
  const lockedRef = useRef(false);
  const textRef = useRef('');

  const updateText = (val: string) => {
    const trimmedMax = val.slice(0, MAX_CHARS);
    textRef.current = trimmedMax;
    setText(trimmedMax);
  };

  const lockOnce = useCallback(
    (forceValue?: string) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      const cleaned = (forceValue ?? textRef.current).trim().slice(0, MAX_CHARS);
      onLockLine(cleaned, cleaned.length === 0);
    },
    [onLockLine]
  );

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white truncate">
          {isEn ? `${playerName}’s turn` : `${playerName}-এর পালা`}
        </div>
        <div className="text-xs text-slate-400">
          {isEn ? 'Level 1 · Truth or Bluff' : 'লেভেল ১ · সত্যি না চাপাবাজি'}
        </div>
      </div>

      <TimerBar
        durationSec={durationSec}
        running
        resetKey={playerId}
        onTickLastFive={() => onTickLastFive()}
        onExpire={() => lockOnce()}
      />

      <div className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.06]">
        <div className="text-xs font-medium text-slate-400">{isEn ? 'Prompt' : 'প্রশ্ন'}</div>
        <p className="mt-1 text-lg font-semibold text-white leading-snug">{promptText}</p>
      </div>

      <HoldToReveal
        key={`peek-${playerId}`}
        compact
        muted={muted}
        buttonLabel={isEn ? 'Forgot your order? Hold to peek' : 'অর্ডার ভুলে গেলে চেপে ধরে দেখো'}
        hiddenHint={isEn ? 'Order is hidden' : 'অর্ডার লুকানো আছে'}
      >
        <div className="text-center">
          <div
            className={`py-2.5 rounded-xl font-bold text-xl ${
              secretOrder === 'truth'
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : 'bg-[#EF4444]/15 text-[#EF4444]'
            }`}
          >
            {secretOrder === 'truth'
              ? isEn
                ? 'Tell the Truth!'
                : 'সত্যি বলো!'
              : isEn
                ? 'Bluff!'
                : 'ব্ল্যাফ মারো!'}
          </div>
        </div>
      </HoldToReveal>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>{isEn ? 'Write a one-line answer' : 'এক লাইনে উত্তর লেখো'}</span>
          <span className="tabular-nums">
            {fmtNum(text.length)}/{fmtNum(MAX_CHARS)}
          </span>
        </div>
        <textarea
          value={text}
          onChange={(e) => updateText(e.target.value)}
          maxLength={MAX_CHARS}
          rows={3}
          placeholder={
            isEn
              ? 'Type here... (leave blank to skip)'
              : 'এখানে লেখো... (খালি থাকলে ভোটে বাদ যাবে)'
          }
          className="w-full p-4 rounded-2xl bg-[#1F2937] text-white placeholder-slate-500 text-base outline-none border border-white/[0.08] focus:border-[#8B5CF6] resize-none leading-relaxed"
        />
      </div>

      <div className="mt-auto pt-2 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => lockOnce(text)}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Lock className="w-5 h-5" />
          <span>
            {text.trim()
              ? isEn
                ? 'Lock Answer'
                : 'উত্তর লক করো'
              : isEn
                ? 'Skip & Lock'
                : 'স্কিপ করে লক করো'}
          </span>
        </button>
      </div>
    </div>
  );
}
