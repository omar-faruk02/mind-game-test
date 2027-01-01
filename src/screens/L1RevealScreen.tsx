import { ArrowRight, Flame } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getL1PromptText, translateRoastText } from '../data/i18nContent';
import type { L1RevealItem } from '../types/game';

interface L1RevealScreenProps {
  items: L1RevealItem[];
  index: number;
  onNext: () => void;
}

export function L1RevealScreen({ items, index, onNext }: L1RevealScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const item = items[index];
  if (!item) return null;

  const isLast = index >= items.length - 1;
  const isTruth = item.submission.secretOrder === 'truth';
  const displayPrompt = getL1PromptText(item.submission.promptId, item.submission.promptText, lang);
  const displayRoast = translateRoastText(item.roast, lang);

  return (
    <div key={item.submission.playerId} className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{isEn ? 'Reveal & Roast' : 'রিভিল ও রোস্ট'}</span>
        <span className="tabular-nums">
          {fmtNum(index + 1)}/{fmtNum(items.length)} {isEn ? 'cards' : 'কার্ড'}
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-3">
        <div className="text-xs text-slate-400">
          <span className="font-semibold text-white">{item.writerName}</span>
          <span aria-hidden="true"> · </span>
          <span>{displayPrompt}</span>
        </div>

        {item.submission.skipped ? (
          <div className="py-4 text-center text-slate-400 text-base">
            {isEn
              ? 'Nothing written in time — this card is skipped!'
              : 'সময়ের মধ্যে কিছু লেখা হয়নি — এই কার্ড স্কিপ!'}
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
              <span>
                {isTruth
                  ? isEn
                    ? 'Actually Truth!'
                    : 'আসলে সত্যি!'
                  : isEn
                    ? 'Total Bluff!'
                    : 'পুরোই ব্ল্যাফ!'}
              </span>
              <span className="text-sm tabular-nums">
                {item.writerPoints > 0 ? `+${fmtNum(item.writerPoints)}` : fmtNum(0)}{' '}
                {isEn ? 'pts' : 'পয়েন্ট'}
              </span>
            </div>
          </>
        )}

        <p className="text-sm text-[#F59E0B] font-medium leading-relaxed pt-1">
          {displayRoast}
        </p>
      </div>

      {item.voterResults.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-slate-400 px-1">
            {isEn ? 'Who voted what' : 'কে কী ভোট দিয়েছে'}
          </div>
          <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
            {item.voterResults.map((vr) => (
              <div
                key={vr.voterId}
                className="py-3 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{vr.voterName}</div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <span>
                      {isEn ? 'Vote: ' : 'ভোট: '}
                      {vr.guess === 'truth'
                        ? isEn
                          ? 'Truth'
                          : 'সত্যি'
                        : isEn
                          ? 'Bluff'
                          : 'ব্ল্যাফ'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={vr.correct ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                      {vr.correct
                        ? isEn
                          ? 'Correct'
                          : 'সঠিক'
                        : isEn
                          ? 'Fooled'
                          : 'বোকা বনেছে'}
                    </span>
                    {vr.streakBonus > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                          <Flame className="w-3 h-3" />+{fmtNum(vr.streakBonus)}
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
                  {vr.totalPoints > 0 ? `+${fmtNum(vr.totalPoints)}` : fmtNum(0)}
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
          <span>
            {isLast
              ? isEn
                ? 'View Scoreboard'
                : 'স্কোরবোর্ড দেখো'
              : isEn
                ? 'Next Card'
                : 'পরের কার্ড দেখো'}
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
