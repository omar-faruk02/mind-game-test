import { useCallback, useRef, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { HoldToReveal } from '../components/HoldToReveal';
import { TimerBar } from '../components/TimerBar';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeL4WordSet, translateL4Word } from '../data/i18nContent';
import type { L4WordSet } from '../types/game';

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
  const { lang, isEn, fmtNum } = useLanguage();
  const [stage, setStage] = useState<'peek' | 'write'>('peek');
  const [hasPeeked, setHasPeeked] = useState(false);
  const [hint, setHint] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const lockedRef = useRef(false);
  const hintRef = useRef('');

  const localSet = localizeL4WordSet(wordSet, lang);
  const displaySecret = translateL4Word(secretWord, wordSet.id, lang);

  const isSameAsSecret = useCallback(
    (cleaned: string) => {
      const low = cleaned.toLowerCase();
      return (
        low === secretWord.trim().toLowerCase() || low === displaySecret.trim().toLowerCase()
      );
    },
    [secretWord, displaySecret]
  );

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
          setErrorMsg(
            isEn
              ? 'Give a single-word hint (no spaces)!'
              : 'শুধু এক শব্দের হিন্ট দাও (স্পেস ছাড়া)!'
          );
          return;
        }
        if (isSameAsSecret(cleaned)) {
          setErrorMsg(
            isEn
              ? 'You cannot write the secret word itself! Pick another hint.'
              : 'নিজের আসল শব্দটাই লেখা যাবে না! অন্য হিন্ট দাও।'
          );
          return;
        }
      }

      const invalidOnExpire = !cleaned || /\s/.test(cleaned) || isSameAsSecret(cleaned);

      lockedRef.current = true;
      onLockHint(invalidOnExpire ? '' : cleaned, invalidOnExpire);
    },
    [onLockHint, isEn, isSameAsSecret]
  );

  if (stage === 'peek') {
    return (
      <div className="flex-1 flex flex-col justify-between py-4 gap-5 animate-screen-in">
        <div className="text-center">
          <div className="text-xs font-medium text-slate-400 tabular-nums">
            {isEn ? 'Double Bluff' : 'ডাবল ব্ল্যাফ'} · {fmtNum(playerIndex + 1)}/
            {fmtNum(totalPlayers)} {isEn ? 'players' : 'জন'}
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
            {isEn
              ? `Topic: ${localSet.topic} — hold to reveal your secret word.`
              : `বিষয়: ${localSet.topic} — তোমার গোপন শব্দটা চেপে ধরে দেখো।`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {localSet.words.map((w) => (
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
          buttonLabel={isEn ? 'Hold to see your word' : 'চেপে ধরে নিজের শব্দ দেখো'}
        >
          <div className="text-center flex flex-col gap-2">
            <div className="text-xs font-medium text-slate-400">
              {isEn ? 'Your secret word' : 'তোমার গোপন শব্দ'}
            </div>
            <div className="py-3 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/50 text-3xl font-bold text-white">
              {displaySecret}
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
          <span>
            {hasPeeked
              ? isEn
                ? 'Write a one-word hint'
                : 'এক শব্দের হিন্ট লেখো'
              : isEn
                ? 'Hold to see your word first'
                : 'আগে চেপে ধরে শব্দ দেখো'}
          </span>
          {hasPeeked && <ArrowRight className="w-5 h-5" />}
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold text-white">
          {isEn ? `${playerName}’s Hint` : `${playerName}-এর হিন্ট`}
        </span>
        <span>
          {isEn ? 'Topic: ' : 'বিষয়: '}
          {localSet.topic}
        </span>
      </div>

      <TimerBar
        durationSec={durationSec}
        running
        resetKey={`l4-write-${playerId}`}
        onTickLastFive={onTickLastFive}
        onExpire={() => lockOnce(true)}
      />

      <div className="grid grid-cols-2 gap-2">
        {localSet.words.map((w) => (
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
        buttonLabel={isEn ? 'Forgot your word? Hold to peek' : 'শব্দ ভুলে গেলে চেপে ধরো'}
        hiddenHint={isEn ? 'Secret word is hidden' : 'গোপন শব্দ লুকানো আছে'}
      >
        <div className="text-center text-2xl font-bold text-white">{displaySecret}</div>
      </HoldToReveal>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="l4-hint-input" className="text-xs font-medium text-slate-400 px-1">
          {isEn
            ? 'Write a one-word hint (not the secret word)'
            : 'এক শব্দের হিন্ট লেখো (আসল শব্দটা নয়)'}
        </label>
        <input
          id="l4-hint-input"
          type="text"
          value={hint}
          maxLength={24}
          onChange={(e) => updateHint(e.target.value)}
          placeholder={isEn ? 'e.g. spicy, red, morning...' : 'যেমন: ঝাল, লাল, সকাল...'}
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
          <span>
            {hint.trim()
              ? isEn
                ? 'Lock Hint'
                : 'হিন্ট লক করো'
              : isEn
                ? 'Skip & Lock'
                : 'স্কিপ করে লক করো'}
          </span>
        </button>
      </div>
    </div>
  );
}
