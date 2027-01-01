import { CloudRain, Crown, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import type { NsRankingRow, NsTitles } from '../types';
import { ConfettiBurst } from './ConfettiBurst';

interface ResultScreenProps {
  rows: NsRankingRow[];
  titles: NsTitles;
  canControl?: boolean;
  onRematch: () => void;
  onHome: () => void;
}

export function ResultScreen({
  rows,
  titles,
  canControl = true,
  onRematch,
  onHome,
}: ResultScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const winners = rows.filter((r) => r.rank === 1);
  const joinNames = (list: NsRankingRow[]) =>
    list.length > 0 ? list.map((x) => x.name).join(', ') : '—';

  return (
    <div className="relative flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <ConfettiBurst />

      <div className="text-center pt-2">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center mb-2">
          <Trophy className="w-9 h-9" />
        </div>
        <div className="text-xs font-semibold text-[#F59E0B]">
          {winners.length > 1
            ? isEn
              ? 'Joint Champions!'
              : 'যৌথ চ্যাম্পিয়ন!'
            : isEn
              ? 'King of Tricks!'
              : 'দানের রাজা!'}
        </div>
        <h2 className="mt-1 text-3xl font-extrabold text-white">{joinNames(winners)}</h2>
        <div className="mt-1 text-base font-bold text-[#8B5CF6] tabular-nums">
          {isEn
            ? `Total ${fmtNum(winners[0]?.totalDan ?? 0)} tricks`
            : `মোট ${fmtNum(winners[0]?.totalDan ?? 0)} দান`}
        </div>
      </div>

      {/* End titles */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#1F2937] rounded-2xl p-3 border border-[#F59E0B]/30 text-center flex flex-col items-center gap-1">
          <Crown className="w-4 h-4 text-[#F59E0B]" />
          <div className="text-[11px] font-semibold text-[#F59E0B]">
            {isEn ? 'King of Tricks' : 'দানের রাজা'}
          </div>
          <div className="text-xs font-bold text-white truncate max-w-full">
            {joinNames(titles.kingOfDan)}
          </div>
        </div>
        <div className="bg-[#1F2937] rounded-2xl p-3 border border-[#38BDF8]/30 text-center flex flex-col items-center gap-1">
          <CloudRain className="w-4 h-4 text-[#38BDF8]" />
          <div className="text-[11px] font-semibold text-[#38BDF8]">
            {isEn ? 'Bad Luck' : 'কপাল পোড়া'}
          </div>
          <div className="text-xs font-bold text-white truncate max-w-full">
            {joinNames(titles.unlucky)}
          </div>
        </div>
        <div className="bg-[#1F2937] rounded-2xl p-3 border border-[#EC4899]/30 text-center flex flex-col items-center gap-1">
          <Sparkles className="w-4 h-4 text-[#EC4899]" />
          <div className="text-[11px] font-semibold text-[#EC4899]">
            {isEn ? 'Best Thief' : 'সেরা চোর'}
          </div>
          <div className="text-xs font-bold text-white truncate max-w-full">
            {titles.bestThief.length > 0
              ? joinNames(titles.bestThief)
              : isEn
                ? 'No one'
                : 'কেউ না'}
          </div>
        </div>
      </div>

      {/* Detailed Ranking */}
      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
        {rows.map((r) => (
          <div key={r.playerId} className="py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center tabular-nums shrink-0 ${
                  r.rank === 1 ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 'bg-[#111827] text-slate-400'
                }`}
              >
                {fmtNum(r.rank)}
              </span>
              <span
                className="w-7 h-7 rounded-lg text-xs font-bold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: r.avatarColor }}
              >
                {r.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{r.name}</div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {isEn ? `Tricks ${fmtNum(r.baseDan)}` : `দান ${fmtNum(r.baseDan)}`}
                  {r.prediction !== null &&
                    (isEn ? ` · Bid:${fmtNum(r.prediction)}` : ` · প্রে:${fmtNum(r.prediction)}`)}
                  {r.predictionBonus > 0 && (
                    <span className="text-[#22C55E] font-bold"> (+{fmtNum(r.predictionBonus)})</span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-xl font-extrabold text-white tabular-nums shrink-0">
              {fmtNum(r.totalDan)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-2 flex flex-col gap-2.5">
        {canControl ? (
          <button
            type="button"
            onClick={onRematch}
            className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{isEn ? 'Play Again (Number Storm)' : 'আবার খেলো (নাম্বার ঝড়)'}</span>
          </button>
        ) : (
          <div className="w-full min-h-[50px] rounded-2xl bg-[#1F2937] text-slate-300 text-sm flex items-center justify-center">
            {isEn ? 'Host can start a new match...' : 'হোস্ট নতুন ম্যাচ শুরু করতে পারবে...'}
          </div>
        )}
        <button
          type="button"
          onClick={onHome}
          className="w-full min-h-[48px] rounded-2xl text-slate-300 hover:text-white text-sm font-medium transition"
        >
          {isEn ? 'Back to Home' : 'হোমে ফিরে যাও'}
        </button>
      </div>
    </div>
  );
}
