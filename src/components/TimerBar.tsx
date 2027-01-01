import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface TimerBarProps {
  durationSec: number;
  running: boolean;
  onExpire: () => void;
  onTickLastFive?: (secondsLeft: number) => void;
  resetKey: string | number;
}

export function TimerBar({
  durationSec,
  running,
  onExpire,
  onTickLastFive,
  resetKey,
}: TimerBarProps) {
  const { isEn, fmtNum } = useLanguage();
  const [remaining, setRemaining] = useState(durationSec);
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTickLastFive);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onTickRef.current = onTickLastFive;
  }, [onTickLastFive]);

  useEffect(() => {
    setRemaining(durationSec);
  }, [durationSec, resetKey]);

  useEffect(() => {
    if (!running) return;
    let firedExpire = false;
    let lastTickedSecond = Math.ceil(durationSec);
    const startMs = Date.now();
    const startRemaining = durationSec;

    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      const next = Math.max(0, startRemaining - elapsed);
      setRemaining(next);

      const secCeil = Math.ceil(next);
      if (secCeil <= 5 && secCeil > 0 && secCeil < lastTickedSecond) {
        lastTickedSecond = secCeil;
        onTickRef.current?.(secCeil);
      }

      if (next <= 0 && !firedExpire) {
        firedExpire = true;
        window.clearInterval(id);
        onExpireRef.current();
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [running, resetKey, durationSec]);

  const pct = Math.max(0, Math.min(100, (remaining / durationSec) * 100));
  const secondsDisplay = remaining <= 3 && remaining > 0 ? remaining.toFixed(1) : Math.ceil(remaining);
  const urgent = remaining <= Math.min(5, durationSec * 0.45);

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
