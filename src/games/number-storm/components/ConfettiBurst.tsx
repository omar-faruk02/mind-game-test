import { NUMBER_STORM_CONFIG } from '../config';

const COLORS = ['#F59E0B', '#8B5CF6', '#22C55E', '#EC4899', '#38BDF8', '#EF4444'];

const PIECES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 4.7 + 2) % 98}%`,
  delay: `${(i % 7) * 280}ms`,
  dur: `${2200 + (i % 5) * 320}ms`,
  color: COLORS[i % COLORS.length],
  size: i % 3 === 0 ? 'w-2.5 h-4' : 'w-2 h-2 rounded-full',
}));

export function ConfettiBurst() {
  if (!NUMBER_STORM_CONFIG.features.confetti) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {PIECES.map((p) => (
        <span
          key={p.id}
          className={`absolute -top-4 ns-confetti-piece ${p.size}`}
          style={{
            left: p.left,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.dur,
          }}
        />
      ))}
    </div>
  );
}
