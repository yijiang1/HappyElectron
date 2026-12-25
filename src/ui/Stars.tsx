import React from 'react';
import { Star } from 'lucide-react';

/** Three star slots. Each filled one pops as it appears. */
export const Stars: React.FC<{ count: number; size?: number }> = ({ count, size = 18 }) => (
  <span className="stars" role="img" aria-label={`${count} of 3 stars`}>
    {[0, 1, 2].map((i) => (
      <Star key={i} size={size} className={i < count ? 'star on' : 'star'} style={{ '--i': i } as React.CSSProperties} aria-hidden="true" />
    ))}
  </span>
);
