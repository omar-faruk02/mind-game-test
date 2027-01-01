import { ArrowRight, Flame } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { L2QuestionResult, L3QuestionResult } from '../types/game';

interface QuickQuizRevealScreenProps {
  levelLabel: string;
  questionIndex: number;
  totalQuestions: number;
  promptHeading: string;
  subRule?: string;
  correctOptionText: string;
  rows: L2QuestionResult['rows'] | L3QuestionResult['rows'];
  options: string[];
  skippedWriterName?: string;
  isLastQuestion: boolean;
  nextLabel?: string;
  onNext: () => void;
}

export function QuickQuizRevealScreen({
  levelLabel,
  questionIndex,
  totalQuestions,
  promptHeading,
  subRule,
  correctOptionText,
  rows,
  options,
  skippedWriterName,
  isLastQuestion,
  nextLabel,
  onNext,
}: QuickQuizRevealScreenProps) {
  const { isEn, fmtNum } = useLanguage();

  return (
    <div className="flex-1 flex flex-col gap-4 animate-card-reveal pb-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{levelLabel}</span>
        <span className="tabular-nums">
          {fmtNum(questionIndex + 1)}/{fmtNum(totalQuestions)} {isEn ? 'questions' : 'প্রশ্ন'}
        </span>
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-5 border border-white/[0.08] flex flex-col gap-2">
        {subRule && <div className="text-xs font-semibold text-[#EF4444]">{subRule}</div>}
        <h3 className="text-xl font-bold text-white leading-snug">{promptHeading}</h3>
        <div className="mt-2 py-3 px-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-bold text-base">
          {isEn ? 'Correct answer: ' : 'সঠিক উত্তর: '}
          {correctOptionText}
        </div>
        {skippedWriterName && (
          <div className="text-xs text-slate-400 pt-1">
            {isEn
              ? `${skippedWriterName} skipped because this is their own line.`
              : `${skippedWriterName} নিজের লাইন বলে উত্তর দেয়নি।`}
          </div>
        )}
      </div>

      <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
        {rows.map((r) => (
          <div key={r.playerId} className="py-3.5 flex items-center justify-between gap-2 text-sm">
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">{r.playerName}</div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <span className="truncate max-w-[160px]">
                  {r.selectedIndex === null
                    ? isEn
                      ? 'Time’s up'
                      : 'টাইম শেষ'
                    : options[r.selectedIndex]}
                </span>
                <span aria-hidden="true">·</span>
                <span className={r.correct ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {r.correct ? (isEn ? 'Right' : 'সঠিক') : isEn ? 'Wrong' : 'ভুল'}
                </span>
                {r.streakBonus > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F59E0B] inline-flex items-center gap-0.5 tabular-nums">
                      <Flame className="w-3 h-3" />+{fmtNum(r.streakBonus)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div
              className={`font-bold tabular-nums shrink-0 ${
                r.totalPoints > 0
                  ? 'text-[#22C55E]'
                  : r.totalPoints < 0
                    ? 'text-[#EF4444]'
                    : 'text-slate-500'
              }`}
            >
              {r.totalPoints > 0
                ? `+${fmtNum(r.totalPoints)}`
                : r.totalPoints < 0
                  ? `−${fmtNum(Math.abs(r.totalPoints))}`
                  : fmtNum(0)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>
            {nextLabel ??
              (isLastQuestion
                ? isEn
                  ? 'View Scoreboard'
                  : 'স্কোরবোর্ড দেখো'
                : isEn
                  ? 'Next Question'
                  : 'পরের প্রশ্ন')}
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
