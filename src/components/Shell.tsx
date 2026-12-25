import type { ReactNode } from 'react';
import { ChevronLeft, Volume2, VolumeX } from 'lucide-react';

interface ShellProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  muted: boolean;
  onToggleMute: () => void;
  hideHeader?: boolean;
  rightLabel?: string;
  overdriveActive?: boolean;
}

export function Shell({
  children,
  title,
  showBack = false,
  onBack,
  muted,
  onToggleMute,
  hideHeader = false,
  rightLabel,
  overdriveActive = false,
}: ShellProps) {
  return (
    <div className="min-h-dvh w-full bg-[#0C111D] text-slate-100 flex justify-center">
      <div className="w-full max-w-[440px] min-h-dvh bg-[#111827] flex flex-col relative shadow-[0_0_80px_rgba(0,0,0,0.6)]">
        {!hideHeader && (
          <header className="sticky top-0 z-30 h-14 px-3 pt-safe flex items-center justify-between gap-2 bg-[#111827]/95 backdrop-blur-sm border-b border-white/[0.06]">
            <div className="w-12 flex items-center justify-start shrink-0">
              {showBack && onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="পেছনে যাও"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] active:scale-95 transition"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              ) : null}
            </div>

            <div className="flex-1 min-w-0 text-center">
              <div className="text-base font-semibold tracking-wide text-slate-100 truncate">
                {title ?? 'MindTrap Duel'}
              </div>
              {overdriveActive && (
                <div className="text-[11px] font-medium text-[#F59E0B] leading-tight">
                  ওভারড্রাইভ · টাইমার ২০% দ্রুত
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-1 min-w-[48px] shrink-0">
              {rightLabel ? (
                <span className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap mr-1">
                  {rightLabel}
                </span>
              ) : null}
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'সাউন্ড চালু করো' : 'সাউন্ড মিউট করো'}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] active:scale-95 transition"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          </header>
        )}

        <main className="flex-1 flex flex-col px-5 pt-4 pb-safe">{children}</main>
      </div>
    </div>
  );
}
