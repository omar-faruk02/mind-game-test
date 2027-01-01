import { ArrowLeftRight, ArrowRight, Flame, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getL5Statement } from '../data/i18nContent';
import type { L5CardResult } from '../types/game';

interface L5RevealScreenProps {
  result: L5CardResult;
  cardIndex: number;
  totalCards: number;
  onNext: () => void;
}

export function L5RevealScreen({
  result,
  cardIndex,
  totalCards,
  onNext,
}: L5RevealScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const isLast = cardIndex >= totalCards - 1;
  const displayStatement = getL5Statement(result.card.id, result.card.statement, lang);

  return (
    <div className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{isEn ? 'Overdrive Reveal' : 'ওভারড্রাইভ রিভিল'}</span>
        <span className="tabular-nums">
          {fmtNum(cardIndex + 1)}/{fmtNum(totalCards)} {isEn ? 'cards' : 'কার্ড'}
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-2.5">
        {result.card.inverted && (
          <div className="text-xs font-bold text-[#EF4444]">
            {isEn ? 'Flipped card!' : 'উল্টো কার্ড ছিল!'}
          </div>
        )}
        <h3 className="text-lg font-bold text-white leading-snug">{displayStatement}</h3>
        <div className="text-xs text-slate-400">
          {isEn ? 'The fact is actually: ' : 'তথ্যটা আসলে: '}
          <strong className="text-slate-200">
            {result.card.isTrue ? (isEn ? 'True' : 'সত্যি') : isEn ? 'False' : 'মিথ্যা'}
          </strong>
        </div>
        <div className="mt-1 py-2.5 px-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-bold text-base">
          {isEn ? 'Correct tap: ' : 'সঠিক চাপ: '}
          {result.expectedAnswer ? (isEn ? 'True' : 'সত্যি') : isEn ? 'False' : 'মিথ্যা'}
        </div>
      </div>

      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
        {result.rows.map((r) => (
          <div key={r.playerId} className="py-3.5 flex items-center justify-between gap-2 text-sm">
            <div className="min-w-0">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <span className="truncate">{r.playerName}</span>
                {r.usedPowerCard === 'shield' && (
                  <Shield className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                )}
                {r.usedPowerCard === 'reverse' && (
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                )}
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <span>
                  {r.choice === null
                    ? isEn
                      ? 'Time’s up'
                      : 'টাইম শেষ'
                    : r.choice
                      ? isEn
                        ? 'True'
                        : 'সত্যি'
                      : isEn
                        ? 'False'
                        : 'মিথ্যা'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={r.finalCorrect ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {r.usedPowerCard === 'reverse'
                    ? r.finalCorrect
                      ? isEn
                        ? 'Reversed right!'
                        : 'রিভার্সে সঠিক!'
                      : isEn
                        ? 'Reversed wrong!'
                        : 'রিভার্সে ভুল!'
                    : r.usedPowerCard === 'shield' && !r.rawCorrect
                      ? isEn
                        ? 'Shield saved'
                        : 'শিল্ডে বেঁচেছে'
                      : r.finalCorrect
                        ? isEn
                          ? 'Right'
                          : 'সঠিক'
                        : isEn
                          ? 'Wrong'
                          : 'ভুল'}
                </span>
                {r.streakBonus > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                      <Flame className="w-3 h-3" />+{fmtNum(r.streakBonus)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div
              className={`font-bold tabular-nums shrink-0 ${
                r.totalPoints > 0
                  ? 'text-[#22C55E]'
                  : r.totalPoints < 0
                    ? 'text-[#EF4444]'
                    : 'text-slate-500'
              }`}
            >
              {r.totalPoints > 0
                ? `+${fmtNum(r.totalPoints)}`
                : r.totalPoints < 0
                  ? `−${fmtNum(Math.abs(r.totalPoints))}`
                  : fmtNum(0)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>
            {isLast
              ? isEn
                ? 'Final Scoreboard'
                : 'ফাইনাল স্কোরবোর্ড'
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
