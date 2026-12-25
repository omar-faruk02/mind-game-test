import { ArrowRight, Flame } from 'lucide-react';
import type { L1RevealItem } from '../types/game';
import { toBnNum } from '../utils/bangla';

interface L1RevealScreenProps {
  items: L1RevealItem[];
  index: number;
  onNext: () => void;
}

export function L1RevealScreen({ items, index, onNext }: L1RevealScreenProps) {
  const item = items[index];
  if (!item) return null;

  const isLast = index >= items.length - 1;
  const isTruth = item.submission.secretOrder === 'truth';

  return (
    <div key={item.submission.playerId} className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>রিভিল ও রোস্ট</span>
        <span className="tabular-nums">
          {toBnNum(index + 1)}/{toBnNum(items.length)} কার্ড
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-3">
        <div className="text-xs text-slate-400">
          <span className="font-semibold text-white">{item.writerName}</span>
          <span aria-hidden="true"> · </span>
          <span>{item.submission.promptText}</span>
        </div>

        {item.submission.skipped ? (
          <div className="py-4 text-center text-slate-400 text-base">
            সময়ের মধ্যে কিছু লেখা হয়নি — এই কার্ড স্কিপ!
          </div>
        ) : (
          <>
            <p className="text-xl font-bold text-white leading-snug">
              “{item.submission.line}”
            </p>

            <div
              className={`mt-1 py-3 px-4 rounded-xl flex items-center justify-between font-bold text-lg ${
                isTruth
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                  : 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/40'
              }`}
            >
              <span>{isTruth ? 'আসলে সত্যি!' : 'পুরোই ব্ল্যাফ!'}</span>
              <span className="text-sm tabular-nums">
                {item.writerPoints > 0 ? `+${toBnNum(item.writerPoints)}` : '০'} পয়েন্ট
              </span>
            </div>
          </>
        )}

        <p className="text-sm text-[#F59E0B] font-medium leading-relaxed pt-1">
          {item.roast}
        </p>
      </div>

      {item.voterResults.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-slate-400 px-1">কে কী ভোট দিয়েছে</div>
          <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
            {item.voterResults.map((vr) => (
              <div
                key={vr.voterId}
                className="py-3 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{vr.voterName}</div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <span>ভোট: {vr.guess === 'truth' ? 'সত্যি' : 'ব্ল্যাফ'}</span>
                    <span aria-hidden="true">·</span>
                    <span className={vr.correct ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                      {vr.correct ? 'সঠিক' : 'বোকা বনেছে'}
                    </span>
                    {vr.streakBonus > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                          <Flame className="w-3 h-3" />+{toBnNum(vr.streakBonus)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div
                  className={`font-bold tabular-nums shrink-0 ${
                    vr.totalPoints > 0 ? 'text-[#22C55E]' : 'text-slate-500'
                  }`}
                >
                  {vr.totalPoints > 0 ? `+${toBnNum(vr.totalPoints)}` : '০'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>{isLast ? 'স্কোরবোর্ড দেখো' : 'পরের কার্ড দেখো'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
