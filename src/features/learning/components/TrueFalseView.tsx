/**
 * TrueFalseView — a quick-fire true/false screen where users
 * swipe or tap True/False buttons for each statement about the story.
 *
 * Shows immediate feedback with explanation, then advances.
 * After the last statement, shows a score summary and calls `onComplete`.
 */

import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore } from '@/stores/uiStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useTTS } from '@/hooks/useTTS';
import { CheckCircle2, XCircle, ArrowLeft, ArrowRight, Trophy, Volume2, ThumbsUp, ThumbsDown } from 'lucide-react';
import type { TrueFalseItem } from '@/features/learning/hooks/useGenerateContent';

// ─── Props ────────────────────────────────────────────────────────

interface TrueFalseViewProps {
  items: TrueFalseItem[];
  onComplete: () => void;
}

// ─── Encouragement messages ──────────────────────────────────────

const CORRECT_HE = ['מעולה! 🎉', 'בדיוק! כל הכבוד! ⭐', 'נכון! 🎯'];
const CORRECT_EN = ['Excellent! 🎉', 'Exactly! Great job! ⭐', 'Correct! 🎯'];
const WRONG_HE = ['לא נורא, ממשיכים! 💪', 'טעות קטנה! 🙌'];
const WRONG_EN = ['No worries, keep going! 💪', 'Small miss! 🙌'];

function pickRandom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Component ────────────────────────────────────────────────────

export function TrueFalseView({ items, onComplete }: TrueFalseViewProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const addToast = useUIStore((s) => s.addToast);
  const {
    trueFalseAnswers,
    trueFalseCurrentIndex,
    submitTrueFalseAnswer,
    nextTrueFalseQuestion,
  } = useLessonStore();
  const tts = useTTS();

  const [showFeedback, setShowFeedback] = useState(false);

  const currentItem = items[trueFalseCurrentIndex];
  const isLastItem = trueFalseCurrentIndex >= items.length - 1;
  const hasAnsweredCurrent = trueFalseAnswers[trueFalseCurrentIndex] !== undefined && trueFalseAnswers[trueFalseCurrentIndex] !== null;

  // Score
  const correctCount = trueFalseAnswers.reduce(
    (sum, answer, idx) =>
      answer === items[idx]?.isTrue ? sum + 1 : sum,
    0
  );

  // ── Handle answer ───────────────────────────────
  const handleAnswer = useCallback(
    (answer: boolean) => {
      if (showFeedback || hasAnsweredCurrent) return;

      setShowFeedback(true);
      submitTrueFalseAnswer(trueFalseCurrentIndex, answer);

      const isCorrect = answer === currentItem.isTrue;
      const msg = isCorrect
        ? pickRandom(isHebrew ? CORRECT_HE : CORRECT_EN)
        : pickRandom(isHebrew ? WRONG_HE : WRONG_EN);

      addToast(msg, isCorrect ? 'success' : 'warning', 2500);
    },
    [showFeedback, hasAnsweredCurrent, trueFalseCurrentIndex, currentItem, isHebrew, addToast, submitTrueFalseAnswer]
  );

  // ── Handle next / finish ────────────────────────
  const handleNext = useCallback(() => {
    if (isLastItem) {
      onComplete();
      return;
    }
    setShowFeedback(false);
    nextTrueFalseQuestion();
  }, [isLastItem, nextTrueFalseQuestion, onComplete]);

  const NextIcon = isHebrew ? ArrowLeft : ArrowRight;

  // ── Show summary after last question ────────────
  if (trueFalseCurrentIndex >= items.length) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <Trophy size={48} className="text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-text-base mb-2">
          {t('activity.trueFalseDone')}
        </h2>
        <p className="text-lg text-text-secondary mb-6">
          {correctCount}/{items.length} {t('activity.correct')}
        </p>
        <Button variant="primary" size="lg" onClick={onComplete}>
          {t('activity.continue')}
        </Button>
      </motion.div>
    );
  }

  // ── Render current statement ────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-5"
    >
      {/* Progress bar */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          {t('activity.questionOf', {
            current: trueFalseCurrentIndex + 1,
            total: items.length,
          })}
        </span>
        <span className="font-medium text-primary">
          {correctCount} {t('activity.correct')}
        </span>
      </div>

      <div className="w-full h-1.5 bg-surface-hover rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'var(--gradient-main)' }}
          initial={false}
          animate={{ width: `${((trueFalseCurrentIndex + 1) / items.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Statement card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={trueFalseCurrentIndex}
          initial={{ opacity: 0, x: isHebrew ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isHebrew ? 30 : -30 }}
          transition={{ duration: 0.25 }}
        >
          <Card padding="lg">
            <div className="flex items-start gap-2 mb-6">
              <h3
                className="text-base font-bold text-text-base leading-relaxed flex-1"
                dir="ltr"
                lang="en"
              >
                {currentItem.statement}
              </h3>
              {tts.supported && (
                <button
                  onClick={() => tts.speak(currentItem.statement)}
                  className="shrink-0 p-1.5 rounded-full hover:bg-surface-hover transition-colors text-text-secondary hover:text-primary"
                  aria-label="Listen to statement"
                >
                  <Volume2 size={18} />
                </button>
              )}
            </div>

            {/* True / False buttons */}
            {!showFeedback && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleAnswer(true)}
                  className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border-2 border-green-300 bg-green-50 hover:bg-green-100 hover:border-green-400 transition-all duration-200 text-green-700 font-bold text-lg"
                >
                  <ThumbsUp size={24} />
                  <span>{t('activity.true')}</span>
                </button>
                <button
                  onClick={() => handleAnswer(false)}
                  className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border-2 border-red-300 bg-red-50 hover:bg-red-100 hover:border-red-400 transition-all duration-200 text-red-700 font-bold text-lg"
                >
                  <ThumbsDown size={24} />
                  <span>{t('activity.false')}</span>
                </button>
              </div>
            )}

            {/* Feedback */}
            {showFeedback && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex flex-col gap-3"
              >
                {/* Result indicator */}
                <div
                  className={[
                    'flex items-center gap-2 px-4 py-3 rounded-lg',
                    trueFalseAnswers[trueFalseCurrentIndex] === currentItem.isTrue
                      ? 'bg-green-500/10 border border-green-500/30'
                      : 'bg-red-500/10 border border-red-500/30',
                  ].join(' ')}
                >
                  {trueFalseAnswers[trueFalseCurrentIndex] === currentItem.isTrue ? (
                    <CheckCircle2 size={20} className="text-green-500 shrink-0" />
                  ) : (
                    <XCircle size={20} className="text-red-500 shrink-0" />
                  )}
                  <span className="text-sm font-medium text-text-base">
                    {isHebrew
                      ? `התשובה הנכונה: ${currentItem.isTrue ? 'נכון' : 'לא נכון'}`
                      : `Correct answer: ${currentItem.isTrue ? 'True' : 'False'}`}
                  </span>
                </div>

                {/* Explanation */}
                <div className="px-4 py-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-sm text-text-secondary leading-relaxed" dir="rtl">
                    {currentItem.explanation_he}
                  </p>
                </div>
              </motion.div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Next / Finish button */}
      {showFeedback && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleNext}
            iconEnd={<NextIcon size={20} />}
          >
            {isLastItem ? t('activity.seeResults') : t('activity.nextQuestion')}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
