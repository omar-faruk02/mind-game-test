import { ArrowLeftRight, ArrowRight, Flame, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { translateL4Word } from '../data/i18nContent';
import type { L4RevealItem } from '../types/game';

interface L4RevealScreenProps {
  items: L4RevealItem[];
  index: number;
  wordSetId?: string;
  onNext: () => void;
}

export function L4RevealScreen({ items, index, wordSetId, onNext }: L4RevealScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const item = items[index];
  if (!item) return null;

  const isLast = index >= items.length - 1;
  const dispSecret = wordSetId
    ? translateL4Word(item.submission.secretWord, wordSetId, lang)
    : item.submission.secretWord;

  return (
    <div key={item.submission.playerId} className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{isEn ? 'Double Bluff Reveal' : 'ডাবল ব্ল্যাফ রিভিল'}</span>
        <span className="tabular-nums">
          {fmtNum(index + 1)}/{fmtNum(items.length)} {isEn ? 'cards' : 'কার্ড'}
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-3">
        <div className="text-xs text-slate-400">
          {isEn ? `${item.writerName}’s card` : `${item.writerName}-এর কার্ড`}
        </div>

        {item.submission.skipped ? (
          <div className="py-4 text-center text-slate-400 text-base">
            {isEn
              ? 'No valid hint given — this card was skipped!'
              : 'বৈধ হিন্ট দেয়নি — এই কার্ড বাদ পড়েছে!'}
          </div>
        ) : (
          <>
            <div className="text-lg text-slate-300">
              {isEn ? 'Hint: ' : 'হিন্ট: '}
              <strong className="text-white text-xl">“{item.submission.hint}”</strong>
            </div>

            <div className="py-3 px-4 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-300">
                  {isEn ? 'Secret word' : 'আসল শব্দ'}
                </div>
                <div className="text-2xl font-bold text-white">{dispSecret}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-300">
                  {isEn ? 'Writer points' : 'লেখকের পয়েন্ট'}
                </div>
                <div
                  className={`text-xl font-bold tabular-nums ${
                    item.writerPoints > 0 ? 'text-[#22C55E]' : 'text-slate-400'
                  }`}
                >
                  {item.writerPoints > 0 ? `+${fmtNum(item.writerPoints)}` : fmtNum(0)}
                </div>
              </div>
            </div>

            {item.allWrongException && (
              <div className="text-xs font-medium text-[#F59E0B] leading-relaxed">
                {isEn
                  ? 'Everyone guessed wrong! Writer gets 0 points this round.'
                  : 'সবাই ভুল করেছে! নিয়ম অনুযায়ী এই রাউন্ডে লেখক ০ পয়েন্ট পেল।'}
              </div>
            )}
          </>
        )}
      </div>

      {item.guesserResults.length > 0 && (
        <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
          {item.guesserResults.map((gr) => {
            const dispGuess = wordSetId
              ? translateL4Word(gr.guessedWord, wordSetId, lang)
              : gr.guessedWord;
            return (
              <div
                key={gr.guesserId}
                className="py-3.5 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <span className="truncate">{gr.guesserName}</span>
                    {gr.usedPowerCard === 'shield' && (
                      <Shield className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                    )}
                    {gr.usedPowerCard === 'reverse' && (
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <span>
                      {isEn ? 'Guess: ' : 'অনুমান: '}
                      {dispGuess}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={gr.finalCorrect ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                      {gr.usedPowerCard === 'reverse'
                        ? gr.finalCorrect
                          ? isEn
                            ? 'Reversed right!'
                            : 'রিভার্সে সঠিক!'
                          : isEn
                            ? 'Reversed wrong!'
                            : 'রিভার্সে ভুল!'
                        : gr.usedPowerCard === 'shield' && !gr.rawCorrect
                          ? isEn
                            ? 'Shield saved'
                            : 'শিল্ডে বেঁচেছে'
                          : gr.finalCorrect
                            ? isEn
                              ? 'Right'
                              : 'সঠিক'
                            : isEn
                              ? 'Wrong'
                              : 'ভুল'}
                    </span>
                    {gr.streakBonus > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                          <Flame className="w-3 h-3" />+{fmtNum(gr.streakBonus)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div
                  className={`font-bold tabular-nums shrink-0 ${
                    gr.totalPoints > 0 ? 'text-[#22C55E]' : 'text-slate-500'
                  }`}
                >
                  {gr.totalPoints > 0 ? `+${fmtNum(gr.totalPoints)}` : fmtNum(0)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>
            {isLast
              ? isEn
                ? 'View Scoreboard'
                : 'স্কোরবোর্ড দেখো'
              : isEn
                ? 'Next Card'
                : 'পরের কার্ড'}
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
