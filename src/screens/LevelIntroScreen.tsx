import { Clock, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface LevelIntroScreenProps {
  levelNumber: number;
  title: string;
  description: string;
  timerSec: number;
  pointsHint: string;
  onStartLevel: () => void;
  overdriveActive?: boolean;
}

export function LevelIntroScreen({
  levelNumber,
  title,
  description,
  timerSec,
  pointsHint,
  onStartLevel,
  overdriveActive = false,
}: LevelIntroScreenProps) {
  const { isEn, fmtNum } = useLanguage();

  return (
    <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
      <div className="my-auto flex flex-col items-center text-center gap-4">
        <div className="text-sm font-semibold text-[#8B5CF6] tracking-wide">
          {isEn
            ? `Level ${fmtNum(levelNumber)} · of 5`
            : `লেভেল ${fmtNum(levelNumber)} · ৫ এর মধ্যে`}
        </div>

        <h2 className="text-4xl font-bold text-white leading-tight">{title}</h2>

        <p className="text-base text-slate-300 leading-relaxed max-w-[320px]">
          {description}
        </p>

        <div className="mt-4 w-full bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-3 text-left">
          <div className="flex items-center gap-3 text-sm text-slate-200">
            <Clock className="w-5 h-5 text-[#F59E0B] shrink-0" />
            <span>
              {isEn ? 'Time per player: ' : 'প্রতিজনের সময়: '}
              <strong className="tabular-nums">
                {fmtNum(timerSec)} {isEn ? 'sec' : 'সেকেন্ড'}
              </strong>
              {overdriveActive ? (isEn ? ' (Overdrive)' : ' (ওভারড্রাইভ)') : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-200">
            <ShieldAlert className="w-5 h-5 text-[#22C55E] shrink-0" />
            <span>{pointsHint}</span>
          </div>
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={onStartLevel}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg active:scale-[0.98] transition shadow-[0_8px_24px_rgba(139,92,246,0.3)]"
        >
          {isEn ? 'Start' : 'শুরু করো'}
        </button>
      </div>
    </div>
  );
}
