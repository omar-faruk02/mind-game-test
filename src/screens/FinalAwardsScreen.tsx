import { Eye, RotateCcw, Trophy, Zap } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { GameAwards, Player } from '../types/game';

interface FinalAwardsScreenProps {
  players: Player[];
  awards: GameAwards;
  onRematch: () => void;
  onOverdriveLoop: () => void;
  onGoHome: () => void;
}

export function FinalAwardsScreen({
  players,
  awards,
  onRematch,
  onOverdriveLoop,
  onGoHome,
}: FinalAwardsScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const sorted = [...players].sort((a, b) => b.score - a.score || b.totalFooled - a.totalFooled);
  const winner = sorted[0];

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div className="text-center pt-2">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center mb-3">
          <Trophy className="w-9 h-9" />
        </div>
        <div className="text-xs font-medium text-[#F59E0B]">
          {isEn ? 'Champion' : 'চ্যাম্পিয়ন'}
        </div>
        <h2 className="mt-1 text-3xl font-bold text-white">{winner?.name ?? '—'}</h2>
        <div className="mt-1 text-lg font-semibold text-[#8B5CF6] tabular-nums">
          {fmtNum(winner?.score ?? 0)} {isEn ? 'pts' : 'পয়েন্ট'}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.06] flex flex-col gap-1.5">
          <div className="text-xs font-medium text-[#EF4444]">
            {isEn ? 'Biggest Bluffer' : 'সবচেয়ে বড় চাপাবাজ'}
          </div>
          <div className="text-lg font-bold text-white truncate">
            {awards.topBluffer?.name ?? '—'}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {isEn
              ? `Fooled ${fmtNum(awards.topBluffer?.totalFooled ?? 0)} players`
              : `${fmtNum(awards.topBluffer?.totalFooled ?? 0)} জনকে বোকা বানিয়েছে`}
          </div>
        </div>

        <div className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.06] flex flex-col gap-1.5">
          <div className="flex items-center gap-1 text-xs font-medium text-[#22C55E]">
            <Eye className="w-3.5 h-3.5" />
            <span>{isEn ? 'Top Detective' : 'সেরা গোয়েন্দা'}</span>
          </div>
          <div className="text-lg font-bold text-white truncate">
            {awards.topDetective?.name ?? '—'}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {isEn
              ? `${fmtNum(awards.topDetective?.totalCorrectVotes ?? 0)} correct votes`
              : `${fmtNum(awards.topDetective?.totalCorrectVotes ?? 0)} টা সঠিক ভোট`}
          </div>
        </div>
      </div>

      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
        {sorted.map((p, idx) => (
          <div key={p.id} className="py-3 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-slate-400 font-semibold tabular-nums w-5">
                {fmtNum(idx + 1)}.
              </span>
              <span className="font-semibold text-white truncate">{p.name}</span>
            </div>
            <span className="font-bold text-white tabular-nums">{fmtNum(p.score)}</span>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-2 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onOverdriveLoop}
          className="w-full min-h-[54px] rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111827] font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Zap className="w-5 h-5 fill-current" />
          <span>
            {isEn ? 'Loop / Overdrive (20% faster)' : 'লুপ / ওভারড্রাইভ (২০% দ্রুত)'}
          </span>
        </button>

        <button
          type="button"
          onClick={onRematch}
          className="w-full min-h-[52px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <RotateCcw className="w-5 h-5" />
          <span>{isEn ? 'Rematch (Reset scores)' : 'রি-ম্যাচ (স্কোর রিসেট)'}</span>
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="w-full min-h-[48px] rounded-2xl text-slate-400 hover:text-white font-medium text-sm transition"
        >
          {isEn ? 'Back to Home' : 'হোমে ফিরে যাও'}
        </button>
      </div>
    </div>
  );
}
