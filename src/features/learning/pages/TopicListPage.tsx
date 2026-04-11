/**
 * TopicListPage — browseable grid of all learning topics.
 *
 * Topics are filtered by the user's current CEFR level from their
 * profile so they only see topics within their range. Topics above
 * their max_level are hidden; topics whose min_level is above their
 * current level appear as locked (visible but not playable).
 *
 * Wrapped in AppShell for consistent top-bar + bottom-nav layout.
 *
 * If the user arrives from a completed lesson, `location.state.toast`
 * carries a success message that is displayed via the global toast system.
 */

import { useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { levelToIndex } from '@/constants/levels';
import { topics } from '@/constants/topics';
import { AppShell } from '@/components/layout/AppShell';
import { TopicCard } from '@/features/learning/components/TopicCard';

// ─── Component ───────────────────────────────────────────────────

export default function TopicListPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);

  const profile = useAuthStore((s) => s.profile);
  const userLevel = profile?.current_level ?? 'A0';
  const userIdx = levelToIndex(userLevel);

  // ── Show toast from lesson completion ────────────
  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      addToast(state.toast, 'success', 4000);

      // Clear the router state so the toast doesn't re-fire on
      // back/forward navigation or page refresh.
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, addToast, navigate, location.pathname]);

  /**
   * Partition topics into unlocked vs locked.
   *
   * - Unlocked: user's level is >= topic.min_level
   * - Locked:   user's level is < topic.min_level but within visible range
   * - Hidden:   topic.min_level is more than 2 bands above the user (too far ahead)
   *
   * We show locked topics so the user can see what's coming, but we
   * hide topics that are way beyond their reach to keep the UI clean.
   */
  const { unlockedTopics, lockedTopics } = useMemo(() => {
    const unlocked: typeof topics = [];
    const locked: typeof topics = [];

    for (const topic of topics) {
      const minIdx = levelToIndex(topic.min_level);
      const maxIdx = levelToIndex(topic.max_level);

      // User is within the topic's playable range
      if (userIdx >= minIdx && userIdx <= maxIdx) {
        unlocked.push(topic);
      }
      // User hasn't reached the topic yet, but it's close enough to tease
      else if (userIdx < minIdx && minIdx - userIdx <= 2) {
        locked.push(topic);
      }
      // Also show topics the user has "outgrown" — they can revisit
      else if (userIdx > maxIdx) {
        unlocked.push(topic);
      }
    }

    return { unlockedTopics: unlocked, lockedTopics: locked };
  }, [userIdx]);

  return (
    <AppShell>
      {/* ── Page header ───────────────────────────── */}
      <div className="mt-4 mb-6">
        <h1 className="text-2xl font-bold font-display text-text-base">
          {t('learning.topics')}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          {t('learning.topicsSubtitle')}
        </p>
      </div>

      {/* ── Unlocked topics grid ──────────────────── */}
      {unlockedTopics.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {unlockedTopics.map((topic) => (
            <TopicCard key={topic.id} topic={topic} unlocked />
          ))}
        </div>
      )}

      {/* ── Locked (coming soon) topics ───────────── */}
      {lockedTopics.length > 0 && (
        <>
          <h2 className="text-lg font-bold font-display text-text-base mb-3">
            {t('learning.comingSoon')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {lockedTopics.map((topic) => (
              <TopicCard key={topic.id} topic={topic} unlocked={false} />
            ))}
          </div>
        </>
      )}

      {/* ── Empty state ───────────────────────────── */}
      {unlockedTopics.length === 0 && lockedTopics.length === 0 && (
        <div className="text-center py-12">
          <p className="text-text-secondary text-lg">
            {t('learning.noTopics')}
          </p>
        </div>
      )}

      {/* Bottom spacer for the fixed bottom nav */}
      <div className="h-4" />
    </AppShell>
  );
}
