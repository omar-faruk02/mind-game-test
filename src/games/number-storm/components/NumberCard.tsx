import { useLanguage } from '../../../contexts/LanguageContext';
import { getCardColorTheme } from '../engine';

interface NumberCardProps {
  value: number;
  maxCard: number;
  faceDown?: boolean;
  selected?: boolean;
  boostDelta?: number;
  winner?: boolean;
  stolen?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  rotationDeg?: number;
  onClick?: () => void;
  disabled?: boolean;
  style?: React.CSSProperties;
}

const SIZE_MAP = {
  xs: 'w-12 h-16 rounded-xl text-xl',
  sm: 'w-[58px] h-[80px] rounded-2xl text-2xl',
  md: 'w-[70px] h-[98px] rounded-2xl text-3xl',
  lg: 'w-[86px] h-[120px] rounded-2xl text-4xl',
};

export function NumberCard({
  value,
  maxCard,
  faceDown = false,
  selected = false,
  boostDelta = 0,
  winner = false,
  stolen = false,
  size = 'sm',
  className = '',
  rotationDeg = 0,
  onClick,
  disabled = false,
  style,
}: NumberCardProps) {
  const { fmtNum } = useLanguage();
  const theme = getCardColorTheme(value, maxCard);
  const baseTransform = `rotate(${rotationDeg}deg) ${selected ? 'translateY(-14px) scale(1.06)' : ''}`;

  const content = faceDown ? (
    <div
      className={`relative ${SIZE_MAP[size]} border-2 border-[#8B5CF6]/70 bg-gradient-to-br from-[#2E1065] via-[#1E1B4B] to-[#0F172A] shadow-lg overflow-hidden flex items-center justify-center`}
    >
      <svg viewBox="0 0 60 84" className="w-full h-full opacity-55" aria-hidden="true">
        <rect x="6" y="6" width="48" height="72" rx="8" fill="none" stroke="#8B5CF6" strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M30 16 L46 42 L30 68 L14 42 Z" fill="none" stroke="#A78BFA" strokeWidth="2" />
        <circle cx="30" cy="42" r="7" fill="#8B5CF6" fillOpacity="0.45" />
        <path d="M30 28 L34 42 L30 56 L26 42 Z" fill="#F59E0B" fillOpacity="0.8" />
      </svg>
      <span className="absolute text-lg font-bold text-[#DDD6FE]">?</span>
    </div>
  ) : (
    <div
      className={`relative ${SIZE_MAP[size]} bg-gradient-to-b ${theme.bg} border-2 shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center select-none ${
        winner ? 'ns-winner-glow' : ''
      }`}
      style={{
        borderColor: stolen ? '#EC4899' : winner ? '#F59E0B' : selected ? '#22C55E' : theme.border,
      }}
    >
      <span
        className="absolute top-1 left-1.5 text-[10px] font-bold leading-none opacity-85 tabular-nums"
        style={{ color: theme.badge }}
      >
        {fmtNum(value)}
      </span>
      <span
        className="font-extrabold leading-none tabular-nums drop-shadow"
        style={{ color: theme.text }}
      >
        {fmtNum(value)}
      </span>
      <span
        className="absolute bottom-1 right-1.5 text-[10px] font-bold leading-none opacity-85 tabular-nums"
        style={{ color: theme.badge }}
      >
        {fmtNum(value)}
      </span>

      {boostDelta !== 0 && (
        <span
          className="absolute -top-2.5 -right-2 px-1.5 py-0.5 rounded-md bg-[#F59E0B] text-[#111827] text-[10px] font-extrabold leading-none tabular-nums shadow"
        >
          {boostDelta > 0 ? `+${fmtNum(boostDelta)}` : `−${fmtNum(Math.abs(boostDelta))}`}
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`relative transition-transform duration-150 focus:outline-none active:scale-95 disabled:opacity-50 ${className}`}
        style={{ transform: baseTransform, ...style }}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`relative transition-transform duration-200 ${className}`}
      style={{ transform: baseTransform, ...style }}
    >
      {content}
    </div>
  );
}
