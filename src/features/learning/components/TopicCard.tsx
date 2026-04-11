/**
 * TopicCard — a visually engaging card representing a learning topic.
 *
 * Displays the topic icon (resolved from a Lucide lookup map), emoji,
 * title, description, level badge, and a "Start" CTA button.
 *
 * All colors use CSS-variable theme tokens so the card automatically
 * adapts across Kawaii / Gaming / Princess / Space / Sports themes.
 */

import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useProgressStore } from '@/stores/progressStore';
import type { Topic } from '@/constants/topics';
import {
  Smartphone,
  Palmtree,
  UtensilsCrossed,
  ShoppingBag,
  Gamepad2,
  Music,
  GraduationCap,
  Clapperboard,
  Users,
  Dumbbell,
  Video,
  Plane,
  Briefcase,
  Rocket,
  Laugh,
  Heart,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';

// ─── Icon lookup map ─────────────────────────────────────────────

const iconMap: Record<string, LucideIcon> = {
  Smartphone,
  Palmtree,
  UtensilsCrossed,
  ShoppingBag,
  Gamepad2,
  Music,
  GraduationCap,
  Clapperboard,
  Users,
  Dumbbell,
  Video,
  Plane,
  Briefcase,
  Rocket,
  Laugh,
  Heart,
  BookOpen,
};

// ─── Props ───────────────────────────────────────────────────────

interface TopicCardProps {
  topic: Topic;
  /** Whether the topic is unlocked for the user's current level. */
  unlocked?: boolean;
}

// ─── Component ───────────────────────────────────────────────────

export function TopicCard({ topic, unlocked = true }: TopicCardProps) {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();

  const isHebrew = i18n.language === 'he';
  const title = isHebrew ? topic.title_he : topic.title_en;
  const description = isHebrew ? topic.description_he : topic.description_en;
  const completionCount = useProgressStore((s) => s.completionCounts[topic.slug] ?? 0);

  const Icon = iconMap[topic.icon] ?? BookOpen;

  function handleClick() {
    if (!unlocked) return;
    navigate(`/learn/${topic.slug}/story`);
  }

  return (
    <button
      onClick={handleClick}
      disabled={!unlocked}
      className={[
        'group relative flex flex-col text-start w-full',
        'bg-surface rounded-lg border border-border',
        'shadow-sm overflow-hidden',
        'transition-all duration-200 ease-out',
        unlocked
          ? 'hover:-translate-y-0.5 hover:shadow-lg hover:border-border-focus cursor-pointer'
          : 'opacity-60 cursor-not-allowed',
      ].join(' ')}
    >
      {/* ── Gradient header strip ─────────────────── */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ background: 'var(--gradient-main)' }}
      >
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-white/20 backdrop-blur-sm shrink-0">
          <Icon size={22} className="text-text-on-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold font-display text-text-on-primary truncate">
            <span className="me-1.5">{topic.emoji}</span>
            {title}
          </h3>
        </div>
        {/* Level badge */}
        <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/25 text-text-on-primary backdrop-blur-sm">
          {topic.min_level}–{topic.max_level}
        </span>
      </div>

      {/* ── Card body ─────────────────────────────── */}
      <div className="flex flex-col flex-1 px-4 py-3">
        <p className="text-sm text-text-secondary leading-relaxed line-clamp-2 mb-3">
          {description}
        </p>

        {/* Meta row */}
        <div className="flex items-center gap-3 text-xs text-text-secondary mb-3 mt-auto">
          <span>{topic.total_lessons} {t('learning.lessons')}</span>
          <span className="w-1 h-1 rounded-full bg-border" />
          <span>~{topic.estimated_minutes} {isHebrew ? 'דק׳' : 'min'}</span>
          {completionCount > 0 && (
            <>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span className="text-green-600 font-medium">
                ✓ {completionCount} {isHebrew ? 'הושלמו' : 'done'}
              </span>
            </>
          )}
        </div>

        {/* CTA button */}
        {unlocked ? (
          <Button
            variant="primary"
            size="sm"
            fullWidth
            tabIndex={-1}
            className="pointer-events-none group-hover:shadow-md"
          >
            {t('learning.start')}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            fullWidth
            disabled
            tabIndex={-1}
            iconStart={<span>🔒</span>}
          >
            {t('learning.locked')}
          </Button>
        )}
      </div>
    </button>
  );
}
