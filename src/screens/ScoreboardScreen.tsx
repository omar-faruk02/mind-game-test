import { ArrowRight, Flame, Trophy } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { Player } from '../types/game';

interface ScoreboardScreenProps {
  players: Player[];
  levelLabel: string;
  subtitle?: string;
  primaryLabel: string;
  primaryIsAward?: boolean;
  onPrimary: () => void;
}

export function ScoreboardScreen({
  players,
  levelLabel,
  subtitle,
  primaryLabel,
  primaryIsAward = false,
  onPrimary,
}: ScoreboardScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const sorted = [...players].sort((a, b) => b.score - a.score || b.totalFooled - a.totalFooled);

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <div className="text-xs font-medium text-[#8B5CF6]">{levelLabel}</div>
        <h2 className="mt-1 text-2xl font-bold text-white">{isEn ? 'Scoreboard' : 'স্কোরবোর্ড'}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>

      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.07] px-4">
        {sorted.map((p, idx) => (
          <div key={p.id} className="py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm tabular-nums shrink-0 ${
                  idx === 0
                    ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                    : 'bg-[#111827] text-slate-400'
                }`}
              >
                {fmtNum(idx + 1)}
              </span>
              <div className="min-w-0">
                <div className="text-base font-bold text-white truncate">{p.name}</div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5 tabular-nums">
                  <span
                    className={
                      p.lastDelta > 0
                        ? 'text-[#22C55E]'
                        : p.lastDelta < 0
                          ? 'text-[#EF4444]'
                          : 'text-slate-400'
                    }
                  >
                    {p.lastDelta > 0
                      ? isEn
                        ? `+${fmtNum(p.lastDelta)} this level`
                        : `+${fmtNum(p.lastDelta)} এই লেভেলে`
                      : p.lastDelta < 0
                        ? isEn
                          ? `−${fmtNum(Math.abs(p.lastDelta))} this level`
                          : `−${fmtNum(Math.abs(p.lastDelta))} এই লেভেলে`
                        : isEn
                          ? '0 this level'
                          : '০ এই লেভেলে'}
                  </span>
                  {p.streak >= 2 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F59E0B] inline-flex items-center gap-0.5">
                        <Flame className="w-3 h-3" /> {isEn ? 'Streak' : 'স্ট্রিক'} {fmtNum(p.streak)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="text-2xl font-bold text-white tabular-nums shrink-0">
              {fmtNum(p.score)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-2 flex flex-col gap-3">
        <button
          type="button"
          onClick={onPrimary}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          {primaryIsAward ? <Trophy className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
          <span>{primaryLabel}</span>
        </button>
      </div>
    </div>
  );
}
