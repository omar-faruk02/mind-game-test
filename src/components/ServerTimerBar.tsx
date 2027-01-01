import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface ServerTimerBarProps {
  endsAtMs: number | null;
  totalSec: number;
  serverOffsetMs: number;
  onExpire?: () => void;
  onTickLastFive?: (sec: number) => void;
}

export function ServerTimerBar({
  endsAtMs,
  totalSec,
  serverOffsetMs,
  onExpire,
  onTickLastFive,
}: ServerTimerBarProps) {
  const { isEn, fmtNum } = useLanguage();
  const [remaining, setRemaining] = useState(() => {
    if (!endsAtMs) return totalSec;
    return Math.max(0, (endsAtMs - (Date.now() + serverOffsetMs)) / 1000);
  });

  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTickLastFive);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onTickRef.current = onTickLastFive;
  }, [onTickLastFive]);

  useEffect(() => {
    if (!endsAtMs) {
      setRemaining(totalSec);
      return;
    }

    let firedExpire = false;
    let lastTicked = Math.ceil(totalSec);

    const id = window.setInterval(() => {
      const serverNow = Date.now() + serverOffsetMs;
      const next = Math.max(0, (endsAtMs - serverNow) / 1000);
      setRemaining(next);

      const secCeil = Math.ceil(next);
      if (secCeil <= 5 && secCeil > 0 && secCeil < lastTicked) {
        lastTicked = secCeil;
        onTickRef.current?.(secCeil);
      }

      if (next <= 0 && !firedExpire) {
        firedExpire = true;
        window.clearInterval(id);
        onExpireRef.current?.();
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [endsAtMs, serverOffsetMs, totalSec]);

  const pct = totalSec > 0 ? Math.max(0, Math.min(100, (remaining / totalSec) * 100)) : 0;
  const secondsDisplay = remaining <= 3 && remaining > 0 ? remaining.toFixed(1) : Math.ceil(remaining);
  const urgent = remaining <= Math.min(5, totalSec * 0.45);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-slate-400">
          {isEn ? 'Time left' : 'বাকি সময়'}
        </span>
        <span
          className={`text-sm font-bold tabular-nums ${
            urgent ? 'text-[#EF4444] animate-timer-urgent' : 'text-[#F59E0B]'
          }`}
        >
          {fmtNum(secondsDisplay)} {isEn ? 'sec' : 'সেকেন্ড'}
        </span>
      </div>
      <div className="w-full h-2.5 bg-[#1F2937] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-colors duration-150 ${
            urgent ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
