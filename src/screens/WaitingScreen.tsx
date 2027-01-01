import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface WaitingScreenProps {
  title: string;
  subtitle: string;
  submittedCount: number;
  skippedCount: number;
  actionLabel: string;
  onAction: () => void;
}

export function WaitingScreen({
  title,
  subtitle,
  submittedCount,
  skippedCount,
  actionLabel,
  onAction,
}: WaitingScreenProps) {
  const { isEn, fmtNum } = useLanguage();

  return (
    <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
      <div className="my-auto flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 rounded-3xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-3xl font-bold text-white leading-tight">{title}</h2>
        <p className="text-base text-slate-300 max-w-[300px] leading-relaxed">{subtitle}</p>

        <div className="mt-2 text-sm text-slate-400 flex items-center gap-2 tabular-nums">
          <span>
            {isEn
              ? `Submitted: ${fmtNum(submittedCount)}`
              : `জমা হয়েছে: ${fmtNum(submittedCount)} টি`}
          </span>
          {skippedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#F59E0B]">
                {isEn
                  ? `Skipped: ${fmtNum(skippedCount)}`
                  : `বাদ: ${fmtNum(skippedCount)} টি`}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={onAction}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
