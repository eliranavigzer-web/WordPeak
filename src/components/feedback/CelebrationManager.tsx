/**
 * CelebrationManager — global component that watches the
 * gamification store's pendingCelebrations queue and renders
 * confetti + achievement popup for each new unlock.
 *
 * Mount once in Providers or App — it handles its own state.
 */

import { useGamificationStore } from '@/stores/gamificationStore';
import { ConfettiOverlay } from './ConfettiOverlay';
import { AchievementPopup } from './AchievementPopup';

export function CelebrationManager() {
  const pendingCelebrations = useGamificationStore((s) => s.pendingCelebrations);
  const dismissCelebration = useGamificationStore((s) => s.dismissCelebration);

  const current = pendingCelebrations[0] ?? null;

  return (
    <>
      <ConfettiOverlay fire={current !== null} />
      <AchievementPopup achievement={current} onDismiss={dismissCelebration} />
    </>
  );
}
