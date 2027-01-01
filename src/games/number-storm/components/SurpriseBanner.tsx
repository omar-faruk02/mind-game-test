import { EyeOff, Shuffle, Zap } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { getSurpriseMeta, type SurpriseType } from '../types';

interface SurpriseBannerProps {
  roundNumber: number;
  surprise: SurpriseType;
  onContinue: () => void;
  waitingLabel?: string;
}

export function SurpriseBanner({
  roundNumber,
  surprise,
  onContinue,
  waitingLabel,
}: SurpriseBannerProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const meta = getSurpriseMeta(surprise, lang);
  const isSurprise = surprise !== 'normal';

  const renderIcon = () => {
    if (surprise === 'reverse') return <Shuffle className="w-12 h-12" />;
    if (surprise === 'double') return <Zap className="w-12 h-12 fill-current" />;
    if (surprise === 'blind') return <EyeOff className="w-12 h-12" />;
    return <span className="text-4xl font-extrabold tabular-nums">{fmtNum(roundNumber)}</span>;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center bg-[#0B1120]/95 backdrop-blur-sm"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 42%, ${meta.accent}35 0%, transparent 62%)`,
      }}
    >
      <div className="ns-banner-in flex flex-col items-center gap-4 max-w-[320px]">
        <div
          className="text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full"
          style={{
            backgroundColor: `${meta.accent}26`,
            color: meta.accent,
            border: `1px solid ${meta.accent}66`,
          }}
        >
          {isSurprise
            ? isEn
              ? 'Surprise Round!'
              : 'সারপ্রাইজ রাউন্ড!'
            : isEn
              ? `Round ${fmtNum(roundNumber)}`
              : `রাউন্ড ${fmtNum(roundNumber)}`}
        </div>

        <div
          className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl border-2"
          style={{
            backgroundColor: `${meta.accent}20`,
            borderColor: meta.accent,
            color: meta.accent,
          }}
        >
          {renderIcon()}
        </div>

        <h2 className="text-4xl font-extrabold text-white leading-tight">{meta.title}</h2>
        <p className="text-base text-slate-200 leading-relaxed">{meta.subtitle}</p>

        {waitingLabel ? (
          <div className="mt-4 w-full min-h-[52px] rounded-2xl bg-[#1F2937] text-slate-300 text-sm font-medium flex items-center justify-center px-5">
            {waitingLabel}
          </div>
        ) : (
          <button
            type="button"
            onClick={onContinue}
            className="mt-4 w-full min-h-[56px] px-8 rounded-2xl text-[#111827] font-bold text-lg shadow-xl active:scale-95 transition"
            style={{ backgroundColor: isSurprise ? meta.accent : '#8B5CF6', color: isSurprise && surprise !== 'blind' ? '#111827' : '#FFFFFF' }}
          >
            {isSurprise
              ? isEn
                ? 'Play!'
                : 'খেলো!'
              : isEn
                ? `Start Round ${fmtNum(roundNumber)}`
                : `রাউন্ড ${fmtNum(roundNumber)} শুরু`}
          </button>
        )}
      </div>
    </div>
  );
}
