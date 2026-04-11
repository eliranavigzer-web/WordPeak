/**
 * ConfettiOverlay — fires a burst of confetti when triggered.
 *
 * Uses `canvas-confetti` for the particle effects. Renders nothing
 * in the DOM — it only imperatively fires confetti when `fire` is true.
 */

import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

interface ConfettiOverlayProps {
  /** When true, fires a confetti burst. Reset to false after. */
  fire: boolean;
}

export function ConfettiOverlay({ fire }: ConfettiOverlayProps) {
  const hasFired = useRef(false);

  useEffect(() => {
    if (fire && !hasFired.current) {
      hasFired.current = true;

      // Center burst
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { x: 0.5, y: 0.6 },
        colors: ['#FFD700', '#FF6B6B', '#4ECDC4', '#A78BFA', '#F472B6'],
        zIndex: 9999,
      });

      // Side cannons for extra energy
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.65 },
          colors: ['#FFD700', '#FF6B6B', '#4ECDC4'],
          zIndex: 9999,
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.65 },
          colors: ['#A78BFA', '#F472B6', '#FFD700'],
          zIndex: 9999,
        });
      }, 200);
    }

    if (!fire) {
      hasFired.current = false;
    }
  }, [fire]);

  return null;
}
