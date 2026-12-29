'use client';

import { Heart } from 'lucide-react';

interface FloatingHeartsProps {
  className?: string;
  density?: 'subtle' | 'medium';
}

const HEARTS = [
  { left: '10%', delay: '0s', duration: '4.4s', size: 14 },
  { left: '26%', delay: '1.1s', duration: '5.1s', size: 11 },
  { left: '52%', delay: '0.6s', duration: '4.8s', size: 15 },
  { left: '74%', delay: '1.9s', duration: '4.2s', size: 12 },
  { left: '88%', delay: '0.3s', duration: '5.3s', size: 13 },
];

export function FloatingHearts({ className = '', density = 'subtle' }: FloatingHeartsProps) {
  const items = density === 'subtle' ? HEARTS.slice(0, 4) : HEARTS;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden select-none ${className}`}
    >
      {items.map((h, i) => (
        <div
          key={i}
          className="animate-float-heart absolute bottom-2 text-[#FF6B81]/50"
          style={{
            left: h.left,
            animationDelay: h.delay,
            animationDuration: h.duration,
          }}
        >
          <Heart
            size={h.size}
            className="fill-[#FF6B81]/35 text-[#E63946]/45"
          />
        </div>
      ))}
    </div>
  );
}
