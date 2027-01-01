import { Check, Crown, Eye, EyeOff, Flame, Shuffle, Zap } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { NUMBER_STORM_CONFIG } from '../config';
import {
  getPowerMeta,
  getSurpriseMeta,
  type NsReaction,
  type NsRoundOutcome,
  type SurpriseType,
} from '../types';
import { NumberCard } from './NumberCard';

export interface TablePlayerView {
  id: string;
  name: string;
  avatarColor: string;
  dan: number;
  prediction?: number | null;
  locked?: boolean;
  isHost?: boolean;
  isMe?: boolean;
}

interface GameTableProps {
  players: TablePlayerView[];
  roundNumber: number;
  surprise: SurpriseType;
  maxCard: number;
  revealOutcome?: NsRoundOutcome | null;
  reactions?: NsReaction[];
  centerNote?: string;
  isSpyTargetMode?: boolean;
  onSelectSpyTarget?: (playerId: string) => void;
}

export function GameTable({
  players,
  roundNumber,
  surprise,
  maxCard,
  revealOutcome = null,
  reactions = [],
  centerNote,
  isSpyTargetMode = false,
  onSelectSpyTarget,
}: GameTableProps) {
  const { lang, isEn, fmtNum } = useLanguage();
  const sMeta = getSurpriseMeta(surprise, lang);
  const nowMs = Date.now();

  const localizeReaction = (r: NsReaction): string => {
    if (r.kind !== 'line') return r.content;
    const bnIdx = NUMBER_STORM_CONFIG.reactionLines.indexOf(r.content);
    if (bnIdx !== -1) {
      return isEn
        ? NUMBER_STORM_CONFIG.reactionLinesEn[bnIdx] ?? r.content
        : NUMBER_STORM_CONFIG.reactionLines[bnIdx];
    }
    const enIdx = NUMBER_STORM_CONFIG.reactionLinesEn.indexOf(r.content);
    if (enIdx !== -1) {
      return isEn
        ? NUMBER_STORM_CONFIG.reactionLinesEn[enIdx]
        : NUMBER_STORM_CONFIG.reactionLines[enIdx];
    }
    return r.content;
  };

  const formatOutcomeNote = (outcome: NsRoundOutcome): string => {
    if (!isEn) return outcome.noteBangla;
    const nameOf = (id?: string | null) =>
      (id && players.find((p) => p.id === id)?.name) || 'Player';
    const danLabel = `${fmtNum(outcome.danValue)} ${outcome.danValue === 1 ? 'trick' : 'tricks'}`;
    if (outcome.stolenByPlayerId) {
      return `${nameOf(outcome.stolenByPlayerId)} STOLE ${danLabel} from ${nameOf(outcome.rawWinnerId)}!`;
    }
    let note = `${nameOf(outcome.finalWinnerId)} wins ${danLabel}!`;
    if (outcome.tieBreakUsed) {
      note += ' (Won tie-break by original card)';
    }
    if (outcome.stealBlockedReason === 'diff_too_big') {
      note += ` · Steal failed (gap > ${fmtNum(NUMBER_STORM_CONFIG.stealTwoPlayerMaxDiff)})`;
    } else if (outcome.stealBlockedReason === 'not_second') {
      note += ' · Steal failed (must finish 2nd)';
    }
    return note;
  };

  const getReactionFor = (playerId: string): NsReaction | null => {
    const found = reactions
      .filter((r) => r.playerId === playerId && nowMs - r.sentAtMs < NUMBER_STORM_CONFIG.reactionDisplayMs)
      .sort((a, b) => b.sentAtMs - a.sentAtMs)[0];
    return found ?? null;
  };

  const renderSurpriseIcon = () => {
    if (surprise === 'reverse') return <Shuffle className="w-3.5 h-3.5" />;
    if (surprise === 'double') return <Zap className="w-3.5 h-3.5" />;
    if (surprise === 'blind') return <EyeOff className="w-3.5 h-3.5" />;
    return <Flame className="w-3.5 h-3.5" />;
  };

  return (
    <div className="relative w-full rounded-3xl p-3 bg-gradient-to-b from-[#0E1729] via-[#132037] to-[#0B1220] border border-white/[0.08] shadow-[inset_0_0_60px_rgba(139,92,246,0.16),0_12px_36px_rgba(0,0,0,0.45)] overflow-hidden">
      {/* Subtle table radial glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${sMeta.accent} 0%, transparent 65%)`,
        }}
      />

      {/* Header bar: round + surprise badge */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
        <div className="text-xs font-semibold text-slate-300 tabular-nums">
          {isEn
            ? `Round ${fmtNum(Math.max(1, roundNumber))}/${fmtNum(NUMBER_STORM_CONFIG.totalRounds)}`
            : `রাউন্ড ${fmtNum(Math.max(1, roundNumber))}/${fmtNum(NUMBER_STORM_CONFIG.totalRounds)}`}
        </div>
        <div
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
          style={{
            backgroundColor: `${sMeta.accent}24`,
            color: sMeta.accent,
            border: `1px solid ${sMeta.accent}55`,
          }}
        >
          {renderSurpriseIcon()}
          <span>{sMeta.badge}</span>
        </div>
      </div>

      {/* Players seated around top arc */}
      <div className="relative z-10 flex flex-wrap items-start justify-center gap-2.5 mb-3">
        {players.map((p) => {
          const reaction = getReactionFor(p.id);
          const isWinner = revealOutcome?.finalWinnerId === p.id;
          const spySelectable = isSpyTargetMode && !p.isMe && onSelectSpyTarget;

          return (
            <button
              key={p.id}
              type="button"
              disabled={!spySelectable}
              onClick={() => spySelectable && onSelectSpyTarget?.(p.id)}
              className={`relative flex flex-col items-center gap-1 min-w-[60px] transition ${
                spySelectable ? 'cursor-pointer active:scale-95' : 'cursor-default'
              }`}
            >
              {/* Floating reaction bubble */}
              {reaction && (
                <div
                  key={reaction.id}
                  className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 z-30 ns-react-float whitespace-nowrap px-2 py-0.5 rounded-full bg-[#111827]/95 border border-white/15 shadow-lg text-xs font-bold text-white"
                >
                  {localizeReaction(reaction)}
                </div>
              )}

              {/* Avatar */}
              <div
                className={`relative w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold text-white text-base shadow-md border-2 transition ${
                  isWinner
                    ? 'border-[#F59E0B] scale-110'
                    : spySelectable
                      ? 'border-[#38BDF8] ring-2 ring-[#38BDF8]/40'
                      : p.locked
                        ? 'border-[#22C55E]'
                        : 'border-white/15'
                }`}
                style={{ backgroundColor: p.avatarColor }}
              >
                {p.name.slice(0, 1)}
                {p.isHost && (
                  <Crown className="absolute -top-2 -left-1.5 w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                )}
                {p.locked && !revealOutcome && (
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#22C55E] text-[#052E16] flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
                {spySelectable && (
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#38BDF8] text-[#082F49] flex items-center justify-center">
                    <Eye className="w-2.5 h-2.5 stroke-[2.5]" />
                  </span>
                )}
              </div>

              {/* Name + dan count */}
              <div className="text-[11px] font-semibold text-slate-200 max-w-[66px] truncate leading-tight">
                {p.isMe ? `${p.name} (${isEn ? 'You' : 'তুমি'})` : p.name}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FBBF24] tabular-nums leading-none">
                <span>
                  {isEn
                    ? `${fmtNum(p.dan)} ${p.dan === 1 ? 'trick' : 'tricks'}`
                    : `${fmtNum(p.dan)} দান`}
                </span>
                {typeof p.prediction === 'number' && (
                  <span className="text-slate-400">
                    · {isEn ? 'Bid' : 'প্রে'}:{fmtNum(p.prediction)}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Center play / reveal zone */}
      <div className="relative z-10 min-h-[126px] rounded-2xl bg-[#0B1120]/65 border border-white/[0.06] px-2 py-3 flex flex-col items-center justify-center gap-2">
        {revealOutcome ? (
          <>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {revealOutcome.plays.map((play, idx) => {
                const pl = players.find((x) => x.id === play.playerId);
                const isWinner = revealOutcome.finalWinnerId === play.playerId;
                const isStolen = revealOutcome.stolenByPlayerId === play.playerId;
                const boostDelta =
                  play.power === 'boost'
                    ? revealOutcome.surprise === 'reverse'
                      ? -NUMBER_STORM_CONFIG.boostValue
                      : NUMBER_STORM_CONFIG.boostValue
                    : 0;

                return (
                  <div
                    key={play.playerId}
                    className="relative flex flex-col items-center gap-1 ns-card-flip"
                    style={{ animationDelay: `${idx * 90}ms` }}
                  >
                    {isWinner && (
                      <div className="pointer-events-none absolute -top-2 z-20 text-xs font-extrabold text-[#F59E0B] ns-dan-fly tabular-nums">
                        +{fmtNum(revealOutcome.danValue)} {isEn ? (revealOutcome.danValue === 1 ? 'trick' : 'tricks') : 'দান'}
                      </div>
                    )}
                    <NumberCard
                      value={play.card}
                      maxCard={maxCard}
                      boostDelta={boostDelta}
                      winner={isWinner}
                      stolen={isStolen}
                      size="sm"
                    />
                    <span className="text-[10px] font-semibold text-slate-300 max-w-[60px] truncate">
                      {pl?.name ?? (isEn ? 'Player' : 'প্লেয়ার')}
                    </span>
                    {play.power && (() => {
                      const pm = getPowerMeta(play.power, lang);
                      return (
                        <span
                          className="text-[9px] font-bold leading-none"
                          style={{ color: pm.color }}
                        >
                          {pm.name}
                        </span>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
            <p className="text-xs font-semibold text-center text-[#FCD34D] px-2 pt-1 leading-snug">
              {formatOutcomeNote(revealOutcome)}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex items-center justify-center gap-1.5">
              {players.map((p, idx) =>
                p.locked ? (
                  <div
                    key={p.id}
                    className="ns-fly-table"
                    style={{ animationDelay: `${idx * 40}ms` }}
                  >
                    <NumberCard value={1} maxCard={maxCard} faceDown size="xs" />
                  </div>
                ) : null
              )}
              {players.every((p) => !p.locked) && (
                <div className="text-xs text-slate-400">
                  {centerNote ||
                    (isEn
                      ? 'Drop and lock your card — everyone flips together!'
                      : 'কার্ড ফেলে লক করো — সবাই একসাথে ফ্লিপ হবে!')}
                </div>
              )}
            </div>
            {players.some((p) => p.locked) && centerNote && (
              <div className="text-[11px] text-slate-400">{centerNote}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
