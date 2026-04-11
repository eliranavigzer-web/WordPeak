/**
 * ActivitySelector — post-reading screen that randomly offers
 * 2-3 activities from the full pool:
 *   Quiz, Matching, True/False, Scramble, Hangman
 *
 * Every lesson gets a different combination, keeping things fresh.
 * Uses the active theme's gradient for styling and framer-motion
 * for entrance animations.
 */

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { BrainCircuit, Puzzle, Scale, Shuffle, Keyboard } from 'lucide-react';
import type { LessonStep } from '@/stores/lessonStore';
import type { LessonContent } from '@/features/learning/hooks/useGenerateContent';

// ─── All possible activities ────────────────────────────────────

interface ActivityDef {
  step: LessonStep;
  icon: typeof BrainCircuit;
  titleKey: string;
  descKey: string;
}

const ALL_ACTIVITIES: ActivityDef[] = [
  {
    step: 'quiz',
    icon: BrainCircuit,
    titleKey: 'activity.quizTitle',
    descKey: 'activity.quizDesc',
  },
  {
    step: 'matching',
    icon: Puzzle,
    titleKey: 'activity.matchTitle',
    descKey: 'activity.matchDesc',
  },
  {
    step: 'true_false',
    icon: Scale,
    titleKey: 'activity.trueFalseTitle',
    descKey: 'activity.trueFalseDesc',
  },
  {
    step: 'scramble',
    icon: Shuffle,
    titleKey: 'activity.scrambleTitle',
    descKey: 'activity.scrambleDesc',
  },
  {
    step: 'hangman',
    icon: Keyboard,
    titleKey: 'activity.hangmanTitle',
    descKey: 'activity.hangmanDesc',
  },
];

// ─── Helpers ────────────────────────────────────────────────────

/** Fisher-Yates shuffle (returns new array). */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Returns which activities are available based on the
 * generated lesson content (some may not have data).
 */
function getAvailableActivities(lesson: LessonContent | null): ActivityDef[] {
  if (!lesson) return ALL_ACTIVITIES.slice(0, 2); // fallback

  return ALL_ACTIVITIES.filter((a) => {
    switch (a.step) {
      case 'quiz':
        return (lesson.activities.quiz?.length ?? 0) > 0;
      case 'matching':
        return (lesson.activities.matching?.length ?? 0) > 0;
      case 'true_false':
        return (lesson.activities.true_false?.length ?? 0) > 0;
      case 'scramble':
        return (lesson.activities.scramble_sentences?.length ?? 0) > 0;
      case 'hangman':
        return (lesson.activities.hangman_words?.length ?? 0) > 0;
      default:
        return false;
    }
  });
}

// ─── Props ────────────────────────────────────────────────────────

interface ActivitySelectorProps {
  onSelect: (activity: LessonStep) => void;
  /** The lesson content, used to determine which activities have data */
  lesson?: LessonContent | null;
}

// ─── Component ────────────────────────────────────────────────────

export function ActivitySelector({ onSelect, lesson }: ActivitySelectorProps) {
  const { t } = useTranslation();

  // Pick 2-3 random activities from those that have data
  const activities = useMemo(() => {
    const available = getAvailableActivities(lesson ?? null);
    const count = Math.min(available.length, Math.random() < 0.5 ? 2 : 3);
    return shuffle(available).slice(0, count);
  }, [lesson]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center gap-6"
    >
      {/* Heading */}
      <div className="text-center">
        <h2 className="text-xl font-bold font-display text-text-base mb-1">
          {t('activity.chooseTitle')}
        </h2>
        <p className="text-sm text-text-secondary">
          {t('activity.chooseSubtitle')}
        </p>
      </div>

      {/* Activity cards */}
      <div
        className={[
          'grid gap-4 w-full max-w-md',
          activities.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3',
        ].join(' ')}
      >
        {activities.map((activity, idx) => {
          const Icon = activity.icon;

          return (
            <motion.div
              key={activity.step}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + idx * 0.1 }}
            >
              <Card
                as="button"
                hoverable
                padding="lg"
                className="w-full text-center"
                onClick={() => onSelect(activity.step)}
              >
                {/* Icon circle with theme gradient */}
                <div
                  className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4"
                  style={{ background: 'var(--gradient-main)' }}
                >
                  <Icon size={28} className="text-text-on-primary" />
                </div>

                <h3 className="text-base font-bold font-display text-text-base mb-1">
                  {t(activity.titleKey)}
                </h3>

                <p className="text-xs text-text-secondary leading-relaxed">
                  {t(activity.descKey)}
                </p>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
