import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Fingerprint } from 'lucide-react';
import { playSound, vibrate } from '../utils/audio';

interface HoldToRevealProps {
  children: ReactNode;
  muted: boolean;
  onFirstReveal?: () => void;
  buttonLabel?: string;
  hiddenHint?: string;
  compact?: boolean;
}

export function HoldToReveal({
  children,
  muted,
  onFirstReveal,
  buttonLabel = 'চেপে ধরে সিক্রেট দেখো',
  hiddenHint = 'আঙুল সরালেই সাথে সাথে লুকিয়ে যাবে',
  compact = false,
}: HoldToRevealProps) {
  const [revealed, setRevealed] = useState(false);

  const hideNow = useCallback(() => {
    setRevealed(false);
  }, []);

  const revealNow = useCallback(() => {
    setRevealed((prev) => {
      if (!prev) {
        playSound('reveal', muted);
        vibrate(15);
        onFirstReveal?.();
      }
      return true;
    });
  }, [muted, onFirstReveal]);

  // Immediately hide secret when screen locks, tab switches, or window loses focus
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) hideNow();
    };
    window.addEventListener('blur', hideNow);
    window.addEventListener('pagehide', hideNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', hideNow);
      window.removeEventListener('pagehide', hideNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hideNow]);

  return (
    <div className="w-full flex flex-col gap-3">
      <div
        className={`w-full rounded-2xl bg-[#1F2937] border transition-all duration-150 ${
          revealed
            ? 'border-[#8B5CF6]/70 shadow-[0_0_24px_rgba(139,92,246,0.18)]'
            : 'border-white/[0.08]'
        } ${compact ? 'p-4' : 'p-5 min-h-[168px]'} flex flex-col items-center justify-center`}
      >
        {revealed ? (
          <div className="w-full animate-pop-in">{children}</div>
        ) : (
          <div className="flex flex-col items-center text-center gap-2 py-2">
            <div className="w-12 h-12 rounded-2xl bg-[#111827] flex items-center justify-center text-slate-400">
              <EyeOff className="w-6 h-6" />
            </div>
            <p className="text-base font-medium text-slate-300">সিক্রেট লুকানো আছে</p>
            <p className="text-xs text-slate-400">{hiddenHint}</p>
          </div>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore capture error on older browsers
          }
          revealNow();
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          hideNow();
        }}
        onPointerCancel={hideNow}
        onPointerLeave={hideNow}
        onContextMenu={(e) => e.preventDefault()}
        className={`no-select touch-none w-full min-h-[56px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2.5 transition-transform duration-100 select-none ${
          revealed
            ? 'bg-[#8B5CF6] text-white scale-[0.985]'
            : 'bg-[#1F2937] text-white border border-[#8B5CF6]/60 hover:bg-[#273244] active:scale-[0.985]'
        }`}
      >
        {revealed ? <Eye className="w-5 h-5" /> : <Fingerprint className="w-5 h-5 text-[#8B5CF6]" />}
        <span>{revealed ? 'এখন ছেড়ে দিলে লুকাবে' : buttonLabel}</span>
      </button>
    </div>
  );
}
