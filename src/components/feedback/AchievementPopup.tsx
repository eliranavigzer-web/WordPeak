/**
 * AchievementPopup — high-energy celebration overlay.
 *
 * Slides up from the bottom with framer-motion, shows the
 * achievement icon + title + description, and auto-dismisses
 * after a delay (or on tap).
 *
 * Designed for Hebrew-first RTL layout with English fallback.
 */

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Trophy, X } from 'lucide-react';
import type { AchievementWithStatus } from '@/stores/gamificationStore';

interface AchievementPopupProps {
  achievement: AchievementWithStatus | null;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 5000;

export function AchievementPopup({ achievement, onDismiss }: AchievementPopupProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'he' ? 'he' : 'en';

  // Auto-dismiss after delay
  useEffect(() => {
    if (!achievement) return;
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [achievement, onDismiss]);

  const title = achievement
    ? lang === 'he'
      ? achievement.title_he
      : achievement.title_en
    : '';
  const description = achievement
    ? lang === 'he'
      ? achievement.description_he
      : achievement.description_en
    : '';

  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          key={achievement.id}
          initial={{ y: 300, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 300, opacity: 0, scale: 0.8 }}
          transition={{
            type: 'spring',
            damping: 20,
            stiffness: 300,
          }}
          className="fixed inset-x-0 bottom-6 z-[9998] mx-auto max-w-sm px-4"
          onClick={onDismiss}
          role="alert"
        >
          <div className="relative bg-surface border-2 border-primary rounded-2xl shadow-2xl p-5 cursor-pointer overflow-hidden">
            {/* Decorative gradient strip */}
            <div
              className="absolute top-0 inset-x-0 h-1 rounded-t-2xl"
              style={{ background: 'var(--gradient-main)' }}
            />

            {/* Close button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="absolute top-3 end-3 text-text-secondary hover:text-text-base transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            {/* Content */}
            <div className="flex items-center gap-4">
              {/* Icon */}
              <motion.div
                initial={{ rotate: -15, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 400 }}
                className="flex items-center justify-center w-14 h-14 rounded-full shrink-0"
                style={{ background: 'var(--gradient-main)' }}
              >
                <Trophy size={28} className="text-text-on-primary" />
              </motion.div>

              <div className="flex-1 min-w-0">
                <motion.p
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="text-xs font-bold text-primary uppercase tracking-wider"
                >
                  {lang === 'he' ? 'הישג חדש!' : 'New Achievement!'}
                </motion.p>
                <motion.h3
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="text-lg font-bold font-display text-text-base mt-0.5"
                >
                  {title}
                </motion.h3>
                <motion.p
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-sm text-text-secondary mt-0.5"
                >
                  {description}
                </motion.p>
                {achievement.xp_reward > 0 && (
                  <motion.p
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-xs font-bold text-secondary mt-1"
                  >
                    +{achievement.xp_reward} XP
                  </motion.p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
