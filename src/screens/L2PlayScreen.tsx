import { useCallback, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { TimerBar } from '../components/TimerBar';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeL2Question } from '../data/i18nContent';
import type { L2Question } from '../types/game';

interface L2PlayScreenProps {
  question: L2Question;
  questionIndex: number;
  totalQuestions: number;
  playerName: string;
  playerIndex: number;
  totalPlayers: number;
  durationSec: number;
  onTickLastFive: () => void;
  onAnswer: (selectedIndex: number | null) => void;
}

export function L2PlayScreen({
  question,
  questionIndex,
  totalQuestions,
  playerName,
  playerIndex,
  totalPlayers,
  durationSec,
  onTickLastFive,
  onAnswer,
}: L2PlayScreenProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const [started, setStarted] = useState(false);
  const answeredRef = useRef(false);

  const localQ = localizeL2Question(question, lang);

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
            {isEn ? 'Question' : 'প্রশ্ন'} {fmtNum(questionIndex + 1)}/{fmtNum(totalQuestions)} ·{' '}
            {fmtNum(playerIndex + 1)}/{fmtNum(totalPlayers)} {isEn ? 'players' : 'জন'}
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
          <p className="text-sm text-slate-400 max-w-[280px] leading-relaxed">
            {isEn
              ? `Tapping the button starts your ${fmtNum(durationSec)}-second timer. Read the rule carefully!`
              : `বাটনে ট্যাপ করলেই ${fmtNum(durationSec)} সেকেন্ডের টাইমার শুরু হবে। নিয়মটা ভালো করে পড়ে উত্তর দিও!`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStarted(true)}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>{isEn ? 'Show Question' : 'প্রশ্ন দেখো'}</span>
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
          {isEn ? 'Question' : 'প্রশ্ন'} {fmtNum(questionIndex + 1)}/{fmtNum(totalQuestions)}
        </span>
      </div>

      <TimerBar
        durationSec={durationSec}
        running
        resetKey={`${question.id}-${playerIndex}`}
        onTickLastFive={onTickLastFive}
        onExpire={() => submitOnce(null)}
      />

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-[#EF4444]/40 text-center">
        <div className="text-sm font-bold text-[#EF4444]">{localQ.rule}</div>
        <h3 className="mt-2 text-2xl font-bold text-white leading-snug">{localQ.prompt}</h3>
      </div>

      <div className="grid grid-cols-1 gap-3 mt-1">
        {localQ.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => submitOnce(idx)}
            className="w-full min-h-[56px] px-4 rounded-2xl bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] text-white font-semibold text-lg text-left flex items-center gap-3 active:scale-[0.98] transition"
          >
            <span className="w-8 h-8 rounded-xl bg-[#111827] text-[#8B5CF6] text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
              {fmtNum(idx + 1)}
            </span>
            <span className="flex-1 min-w-0">{opt}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
