import { useRef, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Lock, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeL4WordSet, translateL4Word } from '../data/i18nContent';
import type { L4GuessEntry, L4Submission, L4WordSet, PowerCard } from '../types/game';

interface L4GuessScreenProps {
  guesserId: string;
  guesserName: string;
  guesserIndex: number;
  totalGuessers: number;
  wordSet: L4WordSet;
  targets: {
    submission: L4Submission;
    writerName: string;
  }[];
  availablePowerCard: PowerCard;
  onSubmitGuesses: (entries: L4GuessEntry[]) => void;
}

export function L4GuessScreen({
  guesserId,
  guesserName,
  guesserIndex,
  totalGuessers,
  wordSet,
  targets,
  availablePowerCard,
  onSubmitGuesses,
}: L4GuessScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const [ready, setReady] = useState(false);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [armedTargetId, setArmedTargetId] = useState<string | null>(null);
  const lockedRef = useRef(false);

  const localSet = localizeL4WordSet(wordSet, lang);
  const cardLabel =
    availablePowerCard === 'shield'
      ? isEn
        ? 'Shield'
        : 'শিল্ড'
      : isEn
        ? 'Reverse'
        : 'রিভার্স';

  if (!ready) {
    return (
      <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
        <div className="my-auto text-center flex flex-col items-center gap-3">
          <div className="text-xs font-medium text-[#8B5CF6] tabular-nums">
            {isEn ? 'Hint Guessing' : 'হিন্ট অনুমান'} · {fmtNum(guesserIndex + 1)}/
            {fmtNum(totalGuessers)} {isEn ? 'players' : 'জন'}
          </div>
          <h2 className="text-3xl font-bold text-white leading-snug">
            {isEn ? (
              <>
                Pass the phone to <span className="text-[#8B5CF6]">{guesserName}</span>
              </>
            ) : (
              <>
                ফোনটা <span className="text-[#8B5CF6]">{guesserName}</span>-কে দাও
              </>
            )}
          </h2>
          <p className="text-sm text-slate-400 max-w-[290px] leading-relaxed">
            {isEn
              ? 'Read everyone’s one-word hint and guess their secret word!'
              : 'বাকিদের এক শব্দের হিন্ট পড়ে ধরো তারা কোন শব্দটা পেয়েছিল!'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReady(true)}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>
            {isEn ? `I’m ${guesserName}, ready to guess` : `আমি ${guesserName}, অনুমান করবো`}
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  const allPicked = targets.every((t) => Boolean(choices[t.submission.playerId]));

  const togglePowerOnTarget = (targetId: string) => {
    setArmedTargetId((prev) => (prev === targetId ? null : targetId));
  };

  const handleLock = () => {
    if (!allPicked || lockedRef.current) return;
    lockedRef.current = true;
    const entries: L4GuessEntry[] = targets.map((t) => ({
      guesserId,
      targetId: t.submission.playerId,
      guessedWord: choices[t.submission.playerId],
      usedPowerCard: armedTargetId === t.submission.playerId ? availablePowerCard : 'none',
    }));
    onSubmitGuesses(entries);
  };

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div>
        <div className="text-xs font-medium text-[#8B5CF6]">
          {isEn ? 'Double Bluff' : 'ডাবল ব্ল্যাফ'} · {guesserName}
        </div>
        <h2 className="mt-1 text-2xl font-bold text-white">
          {isEn ? 'Guess the word from the hint' : 'হিন্ট দেখে শব্দটা ধরো'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn ? 'Topic: ' : 'বিষয়: '}
          {localSet.topic} ({fmtNum(Object.keys(choices).length)}/{fmtNum(targets.length)})
          {availablePowerCard !== 'none'
            ? isEn
              ? ` · Card: ${cardLabel} (1×)`
              : ` · কার্ড: ${cardLabel} (১বার)`
            : ''}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {targets.map(({ submission, writerName }) => {
          const picked = choices[submission.playerId];
          const isArmed = armedTargetId === submission.playerId;

          return (
            <div
              key={submission.playerId}
              className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.06] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">
                    {isEn ? `${writerName}’s hint` : `${writerName}-এর হিন্ট`}
                  </div>
                  <div className="text-2xl font-bold text-white mt-0.5">“{submission.hint}”</div>
                </div>

                {availablePowerCard !== 'none' && (
                  <button
                    type="button"
                    onClick={() => togglePowerOnTarget(submission.playerId)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border shrink-0 transition active:scale-95 ${
                      isArmed
                        ? availablePowerCard === 'shield'
                          ? 'bg-[#22C55E] text-[#052E16] border-[#22C55E]'
                          : 'bg-[#F59E0B] text-[#111827] border-[#F59E0B]'
                        : 'bg-[#111827] text-slate-300 border-white/[0.12]'
                    }`}
                  >
                    {availablePowerCard === 'shield' ? (
                      <Shield className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    )}
                    <span>{isArmed ? (isEn ? 'Active' : 'চালু আছে') : cardLabel}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {wordSet.words.map((word) => {
                  const selected = picked === word;
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() =>
                        setChoices((prev) => ({ ...prev, [submission.playerId]: word }))
                      }
                      className={`min-h-[48px] px-3 rounded-xl text-sm font-semibold border flex items-center justify-center gap-1.5 transition active:scale-[0.97] ${
                        selected
                          ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                          : 'bg-[#111827] text-slate-200 border-white/[0.08] hover:border-[#8B5CF6]/60'
                      }`}
                    >
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                      <span className="truncate">{translateL4Word(word, wordSet.id, lang)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-3">
        <button
          type="button"
          disabled={!allPicked}
          onClick={handleLock}
          className={`w-full min-h-[54px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition ${
            allPicked
              ? 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white active:scale-[0.98]'
              : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
          }`}
        >
          <Lock className="w-5 h-5" />
          <span>
            {allPicked
              ? isEn
                ? 'Lock Guesses'
                : 'অনুমান লক করো'
              : isEn
                ? 'Pick an answer for everyone'
                : 'সবগুলোর উত্তর বাছো'}
          </span>
        </button>
      </div>
    </div>
  );
}
