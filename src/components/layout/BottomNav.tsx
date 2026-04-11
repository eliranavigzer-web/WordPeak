/**
 * BottomNav — mobile-first bottom navigation bar.
 *
 * Fixed to the bottom of the viewport. Shows 5 tabs:
 * Dashboard, Learn, Games, Rewards, Settings.
 *
 * Uses lucide-react icons and i18n for labels.
 * The active tab is highlighted with the theme's primary color.
 */

import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home,
  BookOpen,
  Library,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';

// ─── Tab definitions ──────────────────────────────────────────────

interface NavTab {
  /** i18n key within the "nav" namespace. */
  labelKey: string;
  /** Route path to navigate to. */
  path: string;
  /** Lucide icon component. */
  icon: LucideIcon;
}

const tabs: NavTab[] = [
  { labelKey: 'nav.dashboard', path: '/', icon: Home },
  { labelKey: 'nav.learn', path: '/learn', icon: BookOpen },
  { labelKey: 'nav.vault', path: '/vault', icon: Library },
  { labelKey: 'nav.rewards', path: '/rewards', icon: Trophy },
  { labelKey: 'nav.social', path: '/social', icon: Users },
];

// ─── Component ────────────────────────────────────────────────────

export function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 bg-surface border-t border-border shadow-md"
      aria-label="Main navigation"
    >
      {/* Safe-area padding for phones with home indicator */}
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto pb-[env(safe-area-inset-bottom)]">
        {tabs.map((tab) => {
          const isActive = tab.path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(tab.path);

          const Icon = tab.icon;

          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={[
                'flex flex-col items-center justify-center',
                'w-full h-full',
                'text-xs font-medium',
                'transition-colors duration-150',
                'focus-visible:outline-2 focus-visible:outline-offset-(-2) focus-visible:outline-border-focus',
                isActive
                  ? 'text-primary'
                  : 'text-text-secondary hover:text-text-base',
              ].join(' ')}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={[
                  'mb-0.5 transition-transform duration-150',
                  isActive ? 'scale-110' : '',
                ].join(' ')}
                size={22}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span>{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
