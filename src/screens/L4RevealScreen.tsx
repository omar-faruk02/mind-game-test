import { ArrowLeftRight, ArrowRight, Flame, Shield } from 'lucide-react';
import type { L4RevealItem } from '../types/game';
import { toBnNum } from '../utils/bangla';

interface L4RevealScreenProps {
  items: L4RevealItem[];
  index: number;
  onNext: () => void;
}

export function L4RevealScreen({ items, index, onNext }: L4RevealScreenProps) {
  const item = items[index];
  if (!item) return null;

  const isLast = index >= items.length - 1;

  return (
    <div key={item.submission.playerId} className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>ডাবল ব্ল্যাফ রিভিল</span>
        <span className="tabular-nums">
          {toBnNum(index + 1)}/{toBnNum(items.length)} কার্ড
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-3">
        <div className="text-xs text-slate-400">{item.writerName}-এর কার্ড</div>

        {item.submission.skipped ? (
          <div className="py-4 text-center text-slate-400 text-base">
            বৈধ হিন্ট দেয়নি — এই কার্ড বাদ পড়েছে!
          </div>
        ) : (
          <>
            <div className="text-lg text-slate-300">
              হিন্ট: <strong className="text-white text-xl">“{item.submission.hint}”</strong>
            </div>

            <div className="py-3 px-4 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-300">আসল শব্দ</div>
                <div className="text-2xl font-bold text-white">{item.submission.secretWord}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-300">লেখকের পয়েন্ট</div>
                <div
                  className={`text-xl font-bold tabular-nums ${
                    item.writerPoints > 0 ? 'text-[#22C55E]' : 'text-slate-400'
                  }`}
                >
                  {item.writerPoints > 0 ? `+${toBnNum(item.writerPoints)}` : '০'}
                </div>
              </div>
            </div>

            {item.allWrongException && (
              <div className="text-xs font-medium text-[#F59E0B] leading-relaxed">
                সবাই ভুল করেছে! নিয়ম অনুযায়ী এই রাউন্ডে লেখক ০ পয়েন্ট পেল।
              </div>
            )}
          </>
        )}
      </div>

      {item.guesserResults.length > 0 && (
        <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
          {item.guesserResults.map((gr) => (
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
                  <span>অনুমান: {gr.guessedWord}</span>
                  <span aria-hidden="true">·</span>
                  <span className={gr.finalCorrect ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                    {gr.usedPowerCard === 'reverse'
                      ? gr.finalCorrect
                        ? 'রিভার্সে সঠিক!'
                        : 'রিভার্সে ভুল!'
                      : gr.usedPowerCard === 'shield' && !gr.rawCorrect
                        ? 'শিল্ডে বেঁচেছে'
                        : gr.finalCorrect
                          ? 'সঠিক'
                          : 'ভুল'}
                  </span>
                  {gr.streakBonus > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                        <Flame className="w-3 h-3" />+{toBnNum(gr.streakBonus)}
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
                {gr.totalPoints > 0 ? `+${toBnNum(gr.totalPoints)}` : '০'}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>{isLast ? 'স্কোরবোর্ড দেখো' : 'পরের কার্ড'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
