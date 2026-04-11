/**
 * QuizView — displays one quiz question at a time with immediate
 * green/red feedback and toast encouragement.
 *
 * After answering the last question, shows a score summary and
 * calls `onComplete`.
 */

import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore } from '@/stores/uiStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useTTS } from '@/hooks/useTTS';
import { CheckCircle2, XCircle, ArrowLeft, ArrowRight, Trophy, Volume2, Rabbit, Turtle } from 'lucide-react';
import type { QuizQuestion } from '@/features/learning/hooks/useGenerateContent';

// ─── Props ────────────────────────────────────────────────────────

interface QuizViewProps {
  questions: QuizQuestion[];
  onComplete: () => void;
}

// ─── Encouragement messages ──────────────────────────────────────

const CORRECT_MESSAGES_HE = ['מעולה! 🎉', 'נכון! כל הכבוד! ⭐', 'בול! 🎯', 'יופי! 💪'];
const CORRECT_MESSAGES_EN = ['Excellent! 🎉', 'Correct! Great job! ⭐', 'Spot on! 🎯', 'Nice! 💪'];
const WRONG_MESSAGES_HE = ['לא נורא, ממשיכים! 💪', 'טעות קטנה, בפעם הבאה! 🙌'];
const WRONG_MESSAGES_EN = ['No worries, keep going! 💪', 'Small miss, next time! 🙌'];

function pickRandom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Component ────────────────────────────────────────────────────

export function QuizView({ questions, onComplete }: QuizViewProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const addToast = useUIStore((s) => s.addToast);
  const { quizAnswers, quizCurrentIndex, submitQuizAnswer, nextQuizQuestion } =
    useLessonStore();

  const tts = useTTS();

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const currentQ = questions[quizCurrentIndex];
  const isLastQuestion = quizCurrentIndex >= questions.length - 1;
  const hasAnsweredCurrent = quizAnswers[quizCurrentIndex] !== undefined;

  // ── Score (only used for summary) ────────────────
  const correctCount = quizAnswers.reduce(
    (sum, answer, idx) =>
      answer === questions[idx]?.correctAnswerIndex ? sum + 1 : sum,
    0
  );

  // ── Handle option click ──────────────────────────
  const handleSelect = useCallback(
    (optionIndex: number) => {
      if (showFeedback || hasAnsweredCurrent) return;

      setSelectedOption(optionIndex);
      setShowFeedback(true);
      submitQuizAnswer(quizCurrentIndex, optionIndex);

      const isCorrect = optionIndex === currentQ.correctAnswerIndex;
      const msg = isCorrect
        ? pickRandom(isHebrew ? CORRECT_MESSAGES_HE : CORRECT_MESSAGES_EN)
        : pickRandom(isHebrew ? WRONG_MESSAGES_HE : WRONG_MESSAGES_EN);

      addToast(msg, isCorrect ? 'success' : 'warning', 2500);
    },
    [showFeedback, hasAnsweredCurrent, quizCurrentIndex, currentQ, isHebrew, addToast, submitQuizAnswer]
  );

  // ── Handle next / finish ─────────────────────────
  const handleNext = useCallback(() => {
    if (isLastQuestion) {
      onComplete();
      return;
    }
    setSelectedOption(null);
    setShowFeedback(false);
    nextQuizQuestion();
  }, [isLastQuestion, nextQuizQuestion, onComplete]);

  const NextIcon = isHebrew ? ArrowLeft : ArrowRight;

  // ── Show summary after last question answered ────
  if (quizCurrentIndex >= questions.length) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <Trophy size={48} className="text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-text-base mb-2">
          {t('activity.quizDone')}
        </h2>
        <p className="text-lg text-text-secondary mb-6">
          {correctCount}/{questions.length} {t('activity.correct')}
        </p>
        <Button variant="primary" size="lg" onClick={onComplete}>
          {t('activity.continue')}
        </Button>
      </motion.div>
    );
  }

  // ── Render current question ──────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-5"
    >
      {/* Progress indicator + speed toggle */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          {t('activity.questionOf', {
            current: quizCurrentIndex + 1,
            total: questions.length,
          })}
        </span>

        <div className="flex items-center gap-3">
          {tts.supported && (
            <button
              onClick={tts.toggleSpeed}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-surface hover:bg-surface-hover transition-colors text-xs font-medium"
              aria-label={`Speed: ${tts.speed}x`}
            >
              {tts.speed === 1.0
                ? <Rabbit size={14} className="text-text-secondary" />
                : <Turtle size={14} className="text-primary" />}
              <span>{tts.speed}x</span>
            </button>
          )}
          <span className="font-medium text-primary">
            {correctCount} {t('activity.correct')}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-surface-hover rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'var(--gradient-main)' }}
          initial={false}
          animate={{ width: `${((quizCurrentIndex + 1) / questions.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={quizCurrentIndex}
          initial={{ opacity: 0, x: isHebrew ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isHebrew ? 30 : -30 }}
          transition={{ duration: 0.25 }}
        >
          <Card padding="lg">
            <div className="flex items-start gap-2 mb-5">
              <h3
                className="text-base font-bold text-text-base leading-relaxed flex-1"
                dir="ltr"
                lang="en"
              >
                {currentQ.question}
              </h3>
              {tts.supported && (
                <button
                  onClick={() => tts.speak(currentQ.question)}
                  className="shrink-0 p-1.5 rounded-full hover:bg-surface-hover transition-colors text-text-secondary hover:text-primary"
                  aria-label="Listen to question"
                >
                  <Volume2 size={18} />
                </button>
              )}
            </div>

            {/* Options */}
            <div className="flex flex-col gap-3">
              {currentQ.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctAnswerIndex;
                const answered = showFeedback;

                let borderColor = 'border-border';
                let bgColor = 'bg-surface';
                let icon = null;

                if (answered) {
                  if (isCorrect) {
                    borderColor = 'border-green-500';
                    bgColor = 'bg-green-500/10';
                    icon = <CheckCircle2 size={18} className="text-green-500 shrink-0" />;
                  } else if (isSelected && !isCorrect) {
                    borderColor = 'border-red-500';
                    bgColor = 'bg-red-500/10';
                    icon = <XCircle size={18} className="text-red-500 shrink-0" />;
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    disabled={answered}
                    className={[
                      'flex items-center gap-3 w-full px-4 py-3 rounded-lg border text-start',
                      'transition-all duration-200',
                      borderColor,
                      bgColor,
                      !answered ? 'hover:border-primary/50 hover:bg-primary/5 cursor-pointer' : '',
                      answered ? 'cursor-default' : '',
                    ].join(' ')}
                    dir="ltr"
                    lang="en"
                  >
                    {/* Letter badge */}
                    <span
                      className={[
                        'flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0',
                        answered && isCorrect
                          ? 'bg-green-500 text-white'
                          : answered && isSelected
                            ? 'bg-red-500 text-white'
                            : 'bg-surface-hover text-text-secondary',
                      ].join(' ')}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>

                    <span className="flex-1 text-sm text-text-base">{option}</span>

                    {tts.supported && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          tts.speak(option);
                        }}
                        className="shrink-0 p-1 rounded hover:bg-surface-hover transition-colors text-text-secondary hover:text-primary"
                        aria-label={`Listen to option ${String.fromCharCode(65 + idx)}`}
                      >
                        <Volume2 size={14} />
                      </button>
                    )}

                    {icon}
                  </button>
                );
              })}
            </div>

            {/* Explanation (shown after answering) */}
            {showFeedback && currentQ.explanation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 px-4 py-3 rounded-lg bg-primary/5 border border-primary/20"
              >
                <p className="text-sm text-text-secondary leading-relaxed" dir="rtl">
                  {currentQ.explanation}
                </p>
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
            {isLastQuestion ? t('activity.seeResults') : t('activity.nextQuestion')}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
