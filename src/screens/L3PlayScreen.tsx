import { useCallback, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { TimerBar } from '../components/TimerBar';
import { useLanguage } from '../contexts/LanguageContext';
import { translateL3Option } from '../data/i18nContent';
import type { L3Question } from '../types/game';

interface L3PlayScreenProps {
  question: L3Question;
  questionIndex: number;
  totalQuestions: number;
  playerName: string;
  playerIndex: number;
  totalResponders: number;
  durationSec: number;
  onTickLastFive: () => void;
  onAnswer: (selectedIndex: number | null) => void;
}

export function L3PlayScreen({
  question,
  questionIndex,
  totalQuestions,
  playerName,
  playerIndex,
  totalResponders,
  durationSec,
  onTickLastFive,
  onAnswer,
}: L3PlayScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const [started, setStarted] = useState(false);
  const answeredRef = useRef(false);

  const submitOnce = useCallback(
    (idx: number | null) => {
      if (answeredRef.current) return;
      answeredRef.current = true;
      onAnswer(idx);
    },
    [onAnswer]
  );

  if (!started) {
    return (
      <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
        <div className="my-auto text-center flex flex-col items-center gap-3">
          <div className="text-xs font-medium text-[#8B5CF6] tabular-nums">
            {isEn ? 'Receipt' : 'রিসিট'} {fmtNum(questionIndex + 1)}/{fmtNum(totalQuestions)} ·{' '}
            {fmtNum(playerIndex + 1)}/{fmtNum(totalResponders)} {isEn ? 'players' : 'জন'}
          </div>
          <h2 className="text-3xl font-bold text-white leading-snug">
            {isEn ? (
              <>
                Pass the phone to <span className="text-[#8B5CF6]">{playerName}</span>
              </>
            ) : (
              <>
                ফোনটা <span className="text-[#8B5CF6]">{playerName}</span>-কে দাও
              </>
            )}
          </h2>
          <p className="text-sm text-slate-400 max-w-[290px] leading-relaxed">
            {isEn ? (
              <>
                Remember which line{' '}
                <strong className="text-white">{question.targetPlayerName}</strong> wrote in L1! (
                {fmtNum(durationSec)}s)
              </>
            ) : (
              <>
                L1-এ <strong className="text-white">{question.targetPlayerName}</strong> কোন
                লাইনটা লিখেছিল মনে করো! ({fmtNum(durationSec)} সে.)
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStarted(true)}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>{isEn ? 'Show Options' : 'অপশন দেখো'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold text-white">{playerName}</span>
        <span className="tabular-nums">
          {isEn ? 'Receipt' : 'রিসিট'} {fmtNum(questionIndex + 1)}/{fmtNum(totalQuestions)}
        </span>
      </div>

      <TimerBar
        durationSec={durationSec}
        running
        resetKey={`${question.id}-${playerIndex}`}
        onTickLastFive={onTickLastFive}
        onExpire={() => submitOnce(null)}
      />

      <div className="bg-[#1F2937] rounded-2xl p-4 border border-white/[0.08] text-center">
        <h3 className="text-xl font-bold text-white leading-snug">
          {isEn ? (
            <>
              Which line did <span className="text-[#8B5CF6]">{question.targetPlayerName}</span>{' '}
              write in L1?
            </>
          ) : (
            <>
              L1-এ <span className="text-[#8B5CF6]">{question.targetPlayerName}</span> কোন লাইনটা
              লিখেছিল?
            </>
          )}
        </h3>
      </div>

      <div className="flex flex-col gap-2.5">
        {question.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => submitOnce(idx)}
            className="w-full min-h-[56px] p-4 rounded-2xl bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] text-white font-medium text-base text-left leading-snug active:scale-[0.98] transition"
          >
            “{translateL3Option(opt, lang)}”
          </button>
        ))}
      </div>
    </div>
  );
}
