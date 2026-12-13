import React, { useState } from 'react';
import { Star } from 'lucide-react';

export default function StarRating({
  rating = 0,
  onChange,
  max = 5,
  size = 20,
  readonly = false,
  className = '',
}) {
  const [hovered, setHovered] = useState(0);

  const interactive = !readonly && typeof onChange === 'function';

  return (
    <div className={`inline-flex items-center gap-0.5 ${className}`}>
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1;
        const filled = interactive
          ? starValue <= (hovered || rating)
          : starValue <= rating;

        return (
          <button
            key={starValue}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(starValue)}
            onMouseEnter={() => interactive && setHovered(starValue)}
            onMouseLeave={() => interactive && setHovered(0)}
            className={`transition-colors duration-150 ${
              interactive ? 'cursor-pointer' : 'cursor-default'
            }`}
            aria-label={`${starValue} star${starValue > 1 ? 's' : ''}`}
          >
            <Star
              size={size}
              className={
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-none text-gray-300'
              }
            />
          </button>
        );
      })}
    </div>
  );
}
export { StarRating };
