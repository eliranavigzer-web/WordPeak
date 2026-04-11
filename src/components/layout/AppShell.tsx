/**
 * AppShell — main layout wrapper for authenticated pages.
 *
 * Structure:
 *   ┌──────────────────────┐
 *   │       TopBar          │  ← App name / level badge / avatar
 *   ├──────────────────────┤
 *   │                      │
 *   │       Content         │  ← Scrollable, page-specific
 *   │       (children)      │
 *   │                      │
 *   ├──────────────────────┤
 *   │      BottomNav        │  ← Fixed tabs
 *   └──────────────────────┘
 *
 * The content area has bottom padding to account for the fixed BottomNav.
 */

import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { CEFR_LEVEL_INFO } from '@/types/learning';
import { Settings } from 'lucide-react';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  children: ReactNode;
  /** Hide the top bar (e.g. for immersive game screens). */
  hideHeader?: boolean;
  /** Hide the bottom nav (e.g. for onboarding). */
  hideNav?: boolean;
}

export function AppShell({
  children,
  hideHeader = false,
  hideNav = false,
}: AppShellProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useAuthStore((s) => s.profile);

  const levelInfo = profile ? CEFR_LEVEL_INFO[profile.current_level] : null;

  return (
    <div className="flex flex-col min-h-screen bg-bg">
      {/* ── Top bar ─────────────────────────────────── */}
      {!hideHeader && (
        <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
          <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
            {/* App name */}
            <h1 className="text-lg font-bold font-display text-primary truncate">
              {t('app.name')}
            </h1>

            {/* Right side: level badge + XP + settings */}
            <div className="flex items-center gap-2">
              {profile && levelInfo && (
                <>
                  {/* XP counter */}
                  <span className="text-sm font-semibold text-text-secondary">
                    {profile.total_xp.toLocaleString()} {t('common.xp')}
                  </span>

                  {/* Level badge */}
                  <span
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: levelInfo.color }}
                  >
                    {profile.current_level}
                  </span>
                </>
              )}

              {/* Settings button */}
              <button
                onClick={() => navigate('/settings')}
                className="p-2 rounded-full transition-colors"
                style={{
                  backgroundColor: 'var(--color-primary-light)',
                  color: 'var(--color-primary)',
                }}
                aria-label={t('nav.settings')}
              >
                <Settings size={20} />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* ── Page content ────────────────────────────── */}
      <main
        className={[
          'flex-1 w-full max-w-lg mx-auto px-4',
          // Top padding when header is visible
          hideHeader ? 'pt-4' : 'pt-4',
          // Bottom padding to clear the fixed BottomNav (h-16 + safe area)
          hideNav ? 'pb-6' : 'pb-24',
        ].join(' ')}
      >
        {children}
      </main>

      {/* ── Bottom navigation ───────────────────────── */}
      {!hideNav && <BottomNav />}
    </div>
  );
}
