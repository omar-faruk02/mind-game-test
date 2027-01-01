import { useState } from 'react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { NUMBER_STORM_CONFIG } from '../config';

interface ReactionBarProps {
  onSend: (content: string, kind: 'emoji' | 'line') => void;
  disabled?: boolean;
}

export function ReactionBar({ onSend, disabled = false }: ReactionBarProps) {
  const { isEn } = useLanguage();
  const [cooling, setCooling] = useState(false);

  if (!NUMBER_STORM_CONFIG.features.reactions) return null;

  const trigger = (content: string, kind: 'emoji' | 'line') => {
    if (disabled || cooling) return;
    setCooling(true);
    onSend(content, kind);
    window.setTimeout(() => setCooling(false), NUMBER_STORM_CONFIG.reactionCooldownMs);
  };

  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <div className="flex items-center justify-between gap-1.5">
        {NUMBER_STORM_CONFIG.reactionEmojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={disabled || cooling}
            onClick={() => trigger(emoji, 'emoji')}
            className="flex-1 min-h-[42px] rounded-xl bg-[#1F2937] hover:bg-[#273244] disabled:opacity-45 text-xl flex items-center justify-center active:scale-90 transition border border-white/[0.06]"
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-select">
        {NUMBER_STORM_CONFIG.reactionLines.map((line, idx) => (
          <button
            key={line}
            type="button"
            disabled={disabled || cooling}
            onClick={() => trigger(line, 'line')}
            className="shrink-0 px-3 min-h-[36px] rounded-xl bg-[#1F2937]/90 hover:bg-[#273244] disabled:opacity-45 text-xs font-medium text-slate-200 border border-white/[0.06] active:scale-95 transition"
          >
            {isEn ? NUMBER_STORM_CONFIG.reactionLinesEn[idx] ?? line : line}
          </button>
        ))}
      </div>
    </div>
  );
}
