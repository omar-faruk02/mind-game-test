import { useRef } from 'react';
import { NumberCard } from './NumberCard';

interface CardFanProps {
  cards: number[];
  maxCard: number;
  faceDown?: boolean;
  selectedCards: number[];
  onCardTap: (card: number) => void;
  onCardSwipePlay?: (card: number) => void;
  disabled?: boolean;
  dealAnimate?: boolean;
}

/**
 * Responsive curved fan displaying up to 10 cards clearly on a 360px phone.
 * Splits into two gentle arcs when > 5 cards so every single number stays readable.
 */
export function CardFan({
  cards,
  maxCard,
  faceDown = false,
  selectedCards,
  onCardTap,
  onCardSwipePlay,
  disabled = false,
  dealAnimate = false,
}: CardFanProps) {
  const touchStartRef = useRef<{ card: number; y: number } | null>(null);

  const row1 = cards.length > 5 ? cards.slice(0, Math.ceil(cards.length / 2)) : cards;
  const row2 = cards.length > 5 ? cards.slice(Math.ceil(cards.length / 2)) : [];

  const renderRow = (row: number[], rowOffset: number, rowShiftY: number) => {
    const mid = (row.length - 1) / 2;
    return (
      <div
        className="flex items-end justify-center gap-1.5 sm:gap-2 px-1"
        style={{ transform: `translateY(${rowShiftY}px)` }}
      >
        {row.map((card, idx) => {
          const dist = idx - mid;
          const deg = dist * (row.length <= 3 ? 4 : 3.2);
          const arcY = Math.abs(dist) * 3.5;
          const isSelected = selectedCards.includes(card);
          return (
            <div
              key={`${rowOffset}_${idx}_${faceDown ? 'b' : card}`}
              className={dealAnimate ? 'ns-deal-in' : ''}
              style={{
                animationDelay: dealAnimate ? `${(rowOffset + idx) * 45}ms` : undefined,
                marginTop: `${arcY}px`,
                zIndex: isSelected ? 20 : idx + 1,
              }}
              onTouchStart={(e) => {
                if (disabled || !onCardSwipePlay) return;
                touchStartRef.current = { card, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                if (disabled || !onCardSwipePlay || !touchStartRef.current) return;
                const dy = touchStartRef.current.y - e.changedTouches[0].clientY;
                if (touchStartRef.current.card === card && dy > 42) {
                  onCardSwipePlay(card);
                }
                touchStartRef.current = null;
              }}
            >
              <NumberCard
                value={card}
                maxCard={maxCard}
                faceDown={faceDown}
                selected={isSelected}
                rotationDeg={isSelected ? 0 : deg}
                size={cards.length > 6 ? 'sm' : 'md'}
                onClick={() => onCardTap(card)}
                disabled={disabled}
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center justify-end gap-2 pt-4 pb-1 no-select">
      {renderRow(row1, 0, row2.length > 0 ? 4 : 0)}
      {row2.length > 0 && renderRow(row2, row1.length, 0)}
    </div>
  );
}
