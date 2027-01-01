import { useState } from 'react';
import { ArrowRight, Smartphone } from 'lucide-react';
import { HoldToReveal } from '../components/HoldToReveal';
import { useLanguage } from '../contexts/LanguageContext';
import type { TruthOrBluff } from '../types/game';

interface PassPhoneScreenProps {
  playerName: string;
  currentIndex: number;
  totalPlayers: number;
  mode: 'secret' | 'vote';
  promptText?: string;
  secretOrder?: TruthOrBluff;
  muted: boolean;
  onContinue: () => void;
}

export function PassPhoneScreen({
  playerName,
  currentIndex,
  totalPlayers,
  mode,
  promptText,
  secretOrder,
  muted,
  onContinue,
}: PassPhoneScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const [hasPeeked, setHasPeeked] = useState(false);

  return (
    <div className="flex-1 flex flex-col justify-between py-4 gap-5 animate-screen-in">
      <div className="text-center">
        <div className="text-xs font-medium text-slate-400 tabular-nums">
          {mode === 'secret'
            ? isEn
              ? 'Secret Turn'
              : 'সিক্রেট পালা'
            : isEn
              ? 'Voting Turn'
              : 'ভোটের পালা'}{' '}
          · {fmtNum(currentIndex + 1)}/{fmtNum(totalPlayers)} {isEn ? 'players' : 'জন'}
        </div>
        <h2 className="mt-2 text-3xl font-bold text-white leading-snug">
          {isEn ? (
            <>
              Pass the phone to <span className="text-[#8B5CF6]">{playerName}</span>
            </>
          ) : (
            <>
              ফোনটা <span className="text-[#8B5CF6]">{playerName}</span>-কে দাও
            </>
          )}
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          {mode === 'secret'
            ? isEn
              ? 'Only you should look at the screen — no peeking!'
              : 'শুধু তুমিই স্ক্রিন দেখবে, অন্য কেউ তাকাবে না!'
            : isEn
              ? 'Now secretly vote on everyone else’s line.'
              : 'এবার বাকিদের লাইনে গোপনে ভোট দাও।'}
        </p>
      </div>

      {mode === 'secret' && promptText && secretOrder ? (
        <HoldToReveal
          key={`${playerName}-${currentIndex}`}
          muted={muted}
          onFirstReveal={() => setHasPeeked(true)}
          buttonLabel={isEn ? 'Hold to reveal secret' : 'চেপে ধরে সিক্রেট দেখো'}
        >
          <div className="flex flex-col items-center text-center gap-3">
            <div className="text-xs font-medium text-slate-400">
              {isEn ? 'Your order' : 'তোমার অর্ডার'}
            </div>
            <div
              className={`w-full py-3 rounded-xl font-bold text-2xl tracking-wide ${
                secretOrder === 'truth'
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                  : 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/40'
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
            <div className="pt-1 text-xs font-medium text-slate-400">
              {isEn ? 'Your prompt' : 'তোমার প্রশ্ন'}
            </div>
            <p className="text-lg font-semibold text-white leading-snug">{promptText}</p>
          </div>
        </HoldToReveal>
      ) : (
        <div className="bg-[#1F2937] rounded-2xl p-8 flex flex-col items-center text-center gap-3 border border-white/[0.06] my-auto">
          <div className="w-16 h-16 rounded-2xl bg-[#8B5CF6]/15 text-[#8B5CF6] flex items-center justify-center">
            <Smartphone className="w-8 h-8" />
          </div>
          <p className="text-base text-slate-200 font-medium">
            {isEn
              ? 'Tap the button below once you have the phone.'
              : 'ফোন হাতে নিলে নিচের বাটনে ট্যাপ করো।'}
          </p>
          <p className="text-xs text-slate-400">
            {isEn
              ? 'You will vote Truth or Bluff on everyone else’s line.'
              : 'তুমি নিজের লাইন বাদে বাকি সবার লাইনে সত্যি / ব্ল্যাফ ভোট দেবে।'}
          </p>
        </div>
      )}

      <div className="pt-1">
        {mode === 'secret' ? (
          <button
            type="button"
            disabled={!hasPeeked}
            onClick={onContinue}
            className={`w-full min-h-[54px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition ${
              hasPeeked
                ? 'bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] active:scale-[0.98]'
                : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>
              {hasPeeked
                ? isEn
                  ? 'Go write your line'
                  : 'লাইন লিখতে যাও'
                : isEn
                  ? 'Hold to reveal your secret first'
                  : 'আগে চেপে ধরে সিক্রেট দেখো'}
            </span>
            {hasPeeked && <ArrowRight className="w-5 h-5" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={onContinue}
            className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <span>
              {isEn ? `I’m ${playerName}, ready to vote` : `আমি ${playerName}, ভোট দেব`}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
