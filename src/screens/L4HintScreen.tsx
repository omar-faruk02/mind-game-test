import { useCallback, useRef, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { HoldToReveal } from '../components/HoldToReveal';
import { TimerBar } from '../components/TimerBar';
import type { L4WordSet } from '../types/game';
import { toBnNum } from '../utils/bangla';

interface L4HintScreenProps {
  playerId: string;
  playerName: string;
  playerIndex: number;
  totalPlayers: number;
  wordSet: L4WordSet;
  secretWord: string;
  durationSec: number;
  muted: boolean;
  onTickLastFive: () => void;
  onLockHint: (hint: string, skipped: boolean) => void;
}

export function L4HintScreen({
  playerId,
  playerName,
  playerIndex,
  totalPlayers,
  wordSet,
  secretWord,
  durationSec,
  muted,
  onTickLastFive,
  onLockHint,
}: L4HintScreenProps) {
  const [stage, setStage] = useState<'peek' | 'write'>('peek');
  const [hasPeeked, setHasPeeked] = useState(false);
  const [hint, setHint] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const lockedRef = useRef(false);
  const hintRef = useRef('');

  const updateHint = (val: string) => {
    setErrorMsg('');
    const next = val.slice(0, 24);
    hintRef.current = next;
    setHint(next);
  };

  const lockOnce = useCallback(
    (forceExpire = false) => {
      if (lockedRef.current) return;
      const cleaned = hintRef.current.trim();

      if (!forceExpire && cleaned) {
        if (/\s/.test(cleaned)) {
          setErrorMsg('শুধু এক শব্দের হিন্ট দাও (স্পেস ছাড়া)!');
          return;
        }
        if (cleaned.toLowerCase() === secretWord.trim().toLowerCase()) {
          setErrorMsg('নিজের আসল শব্দটাই লেখা যাবে না! অন্য হিন্ট দাও।');
          return;
        }
      }

      const invalidOnExpire =
        !cleaned ||
        /\s/.test(cleaned) ||
        cleaned.toLowerCase() === secretWord.trim().toLowerCase();

      lockedRef.current = true;
      onLockHint(invalidOnExpire ? '' : cleaned, invalidOnExpire);
    },
    [onLockHint, secretWord]
  );

  if (stage === 'peek') {
    return (
      <div className="flex-1 flex flex-col justify-between py-4 gap-5 animate-screen-in">
        <div className="text-center">
          <div className="text-xs font-medium text-slate-400 tabular-nums">
            ডাবল ব্ল্যাফ · {toBnNum(playerIndex + 1)}/{toBnNum(totalPlayers)} জন
          </div>
          <h2 className="mt-2 text-3xl font-bold text-white leading-snug">
            ফোনটা <span className="text-[#8B5CF6]">{playerName}</span>-কে দাও
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            বিষয়: {wordSet.topic} — তোমার গোপন শব্দটা চেপে ধরে দেখো।
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {wordSet.words.map((w) => (
            <div
              key={w}
              className="py-3 px-3 rounded-xl bg-[#1F2937] text-center text-base font-semibold text-slate-200 border border-white/[0.06]"
            >
              {w}
            </div>
          ))}
        </div>

        <HoldToReveal
          key={`l4-peek-${playerId}`}
          muted={muted}
          onFirstReveal={() => setHasPeeked(true)}
          buttonLabel="চেপে ধরে নিজের শব্দ দেখো"
        >
          <div className="text-center flex flex-col gap-2">
            <div className="text-xs font-medium text-slate-400">তোমার গোপন শব্দ</div>
            <div className="py-3 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/50 text-3xl font-bold text-white">
              {secretWord}
            </div>
          </div>
        </HoldToReveal>

        <button
          type="button"
          disabled={!hasPeeked}
          onClick={() => setStage('write')}
          className={`w-full min-h-[54px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition ${
            hasPeeked
              ? 'bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] active:scale-[0.98]'
              : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
          }`}
        >
          <span>{hasPeeked ? 'এক শব্দের হিন্ট লেখো' : 'আগে চেপে ধরে শব্দ দেখো'}</span>
          {hasPeeked && <ArrowRight className="w-5 h-5" />}
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold text-white">{playerName}-এর হিন্ট</span>
        <span>বিষয়: {wordSet.topic}</span>
      </div>

      <TimerBar
        durationSec={durationSec}
        running
        resetKey={`l4-write-${playerId}`}
        onTickLastFive={onTickLastFive}
        onExpire={() => lockOnce(true)}
      />

      <div className="grid grid-cols-2 gap-2">
        {wordSet.words.map((w) => (
          <div
            key={w}
            className="py-2.5 px-3 rounded-xl bg-[#1F2937] text-center text-sm font-medium text-slate-300"
          >
            {w}
          </div>
        ))}
      </div>

      <HoldToReveal
        key={`l4-remind-${playerId}`}
        compact
        muted={muted}
        buttonLabel="শব্দ ভুলে গেলে চেপে ধরো"
        hiddenHint="গোপন শব্দ লুকানো আছে"
      >
        <div className="text-center text-2xl font-bold text-white">{secretWord}</div>
      </HoldToReveal>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="l4-hint-input" className="text-xs font-medium text-slate-400 px-1">
          এক শব্দের হিন্ট লেখো (আসল শব্দটা নয়)
        </label>
        <input
          id="l4-hint-input"
          type="text"
          value={hint}
          maxLength={24}
          onChange={(e) => updateHint(e.target.value)}
          placeholder="যেমন: ঝাল, লাল, সকাল..."
          className="w-full min-h-[54px] px-4 rounded-2xl bg-[#1F2937] text-white placeholder-slate-500 text-lg outline-none border border-white/[0.08] focus:border-[#8B5CF6]"
        />
        {errorMsg && (
          <p className="text-xs font-medium text-[#FCA5A5] px-1 pt-0.5">{errorMsg}</p>
        )}
      </div>

      <div className="mt-auto pt-2">
        <button
          type="button"
          onClick={() => lockOnce(false)}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Lock className="w-5 h-5" />
          <span>{hint.trim() ? 'হিন্ট লক করো' : 'স্কিপ করে লক করো'}</span>
        </button>
      </div>
    </div>
  );
}
