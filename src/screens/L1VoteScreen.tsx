import { useRef, useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getL1PromptText } from '../data/i18nContent';
import type { L1Submission, L1VoteEntry, TruthOrBluff } from '../types/game';

interface L1VoteScreenProps {
  voterId: string;
  voterName: string;
  targets: {
    submission: L1Submission;
    writerName: string;
  }[];
  onSubmitVotes: (votes: L1VoteEntry[]) => void;
}

export function L1VoteScreen({
  voterId,
  voterName,
  targets,
  onSubmitVotes,
}: L1VoteScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const [choices, setChoices] = useState<Record<string, TruthOrBluff>>({});
  const lockedRef = useRef(false);

  const allVoted = targets.every((t) => Boolean(choices[t.submission.playerId]));

  const handleSelect = (targetId: string, guess: TruthOrBluff) => {
    setChoices((prev) => ({ ...prev, [targetId]: guess }));
  };

  const handleLock = () => {
    if (!allVoted || lockedRef.current) return;
    lockedRef.current = true;
    const entries: L1VoteEntry[] = targets.map((t) => ({
      voterId,
      targetId: t.submission.playerId,
      guess: choices[t.submission.playerId],
    }));
    onSubmitVotes(entries);
  };

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div>
        <div className="text-xs font-medium text-[#8B5CF6]">
          {isEn ? `Secret Vote · ${voterName}` : `গোপন ভোট · ${voterName}`}
        </div>
        <h2 className="mt-1 text-2xl font-bold text-white">
          {isEn ? 'Who’s telling the truth, who’s bluffing?' : 'কে সত্যি বলছে, কে চাপা?'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn
            ? `Read every line and pick Truth or Bluff (${fmtNum(Object.keys(choices).length)}/${fmtNum(targets.length)}).`
            : `সবার লাইন পড়ে সত্যি বা ব্ল্যাফ বেছে নাও (${fmtNum(Object.keys(choices).length)}/${fmtNum(targets.length)})।`}
        </p>
      </div>

      <div className="flex flex-col gap-3.5">
        {targets.map(({ submission, writerName }) => {
          const picked = choices[submission.playerId];
          const displayPrompt = getL1PromptText(submission.promptId, submission.promptText, lang);
          return (
            <div
              key={submission.playerId}
              className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.06] flex flex-col gap-3"
            >
              <div>
                <div className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-200">{writerName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{displayPrompt}</span>
                </div>
                <p className="mt-2 text-lg font-semibold text-white leading-snug">
                  “{submission.line}”
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelect(submission.playerId, 'truth')}
                  className={`min-h-[48px] rounded-xl font-semibold text-base flex items-center justify-center gap-1.5 border transition active:scale-[0.97] ${
                    picked === 'truth'
                      ? 'bg-[#22C55E] text-[#052E16] border-[#22C55E]'
                      : 'bg-[#111827] text-[#22C55E] border-[#22C55E]/35 hover:bg-[#22C55E]/10'
                  }`}
                >
                  {picked === 'truth' && <Check className="w-4 h-4 stroke-[3]" />}
                  <span>{isEn ? 'Truth' : 'সত্যি'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect(submission.playerId, 'bluff')}
                  className={`min-h-[48px] rounded-xl font-semibold text-base flex items-center justify-center gap-1.5 border transition active:scale-[0.97] ${
                    picked === 'bluff'
                      ? 'bg-[#EF4444] text-white border-[#EF4444]'
                      : 'bg-[#111827] text-[#EF4444] border-[#EF4444]/35 hover:bg-[#EF4444]/10'
                  }`}
                >
                  {picked === 'bluff' && <Check className="w-4 h-4 stroke-[3]" />}
                  <span>{isEn ? 'Bluff' : 'ব্ল্যাফ'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-3">
        <button
          type="button"
          disabled={!allVoted}
          onClick={handleLock}
          className={`w-full min-h-[54px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition ${
            allVoted
              ? 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white active:scale-[0.98]'
              : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
          }`}
        >
          <Lock className="w-5 h-5" />
          <span>
            {allVoted
              ? isEn
                ? 'Lock Votes'
                : 'ভোট লক করো'
              : isEn
                ? 'Vote on every line'
                : 'সবার লাইনে ভোট দাও'}
          </span>
        </button>
      </div>
    </div>
  );
}
