/**
 * PlacementTestPage — adaptive CEFR placement test.
 *
 * Flow:
 *  1. Welcome screen with a "Let's start" button.
 *  2. Questions are shown one-by-one with a progress bar.
 *  3. Adaptive early-stop: if the user gets 2+ wrong in a row at a
 *     difficulty band the test stops — no need to frustrate beginners
 *     with C1 questions.
 *  4. Results screen: shows assigned level, then saves to profile
 *     (current_level + onboarding_done) and navigates to dashboard.
 */

import { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { useAuthStore } from '@/stores/authStore';
import { updateProfile, fetchProfile } from '@/services/supabase/auth';
import { PLACEMENT_QUESTIONS, LEVEL_ORDER } from '../data/questions';
import type { PlacementQuestion } from '../data/questions';
import type { CEFRLevel } from '@/types/learning';
import { CEFR_LEVEL_INFO } from '@/types/learning';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

// ─── Types ────────────────────────────────────────────────────────

interface Answer {
  questionId: string;
  selected: string;
  correct: string;
  isCorrect: boolean;
}

type Phase = 'welcome' | 'testing' | 'saving' | 'result';

// ─── Scoring logic ────────────────────────────────────────────────

/**
 * Given the answer array, determine the highest CEFR band where the
 * user answered at least half of the questions correctly.
 * Falls back to A0 if nothing was answered correctly.
 */
function calculateLevel(answers: Answer[], questions: PlacementQuestion[]): CEFRLevel {
  // Group by level
  const byLevel: Record<string, { total: number; correct: number }> = {};

  for (const a of answers) {
    const q = questions.find((q) => q.id === a.questionId);
    if (!q) continue;
    if (!byLevel[q.level]) byLevel[q.level] = { total: 0, correct: 0 };
    byLevel[q.level].total++;
    if (a.isCorrect) byLevel[q.level].correct++;
  }

  // Walk levels from highest to lowest. The assigned level is the
  // highest band where the user got >= 50% correct.
  let assigned: CEFRLevel = 'A0';
  for (const level of LEVEL_ORDER) {
    const stats = byLevel[level];
    if (stats && stats.correct / stats.total >= 0.5) {
      assigned = level;
    }
  }

  return assigned;
}

/**
 * Adaptive stop: if the user got the last `threshold` answers wrong
 * (at least 2), stop the test.
 */
function shouldStopEarly(answers: Answer[], threshold = 2): boolean {
  if (answers.length < threshold) return false;
  const recent = answers.slice(-threshold);
  return recent.every((a) => !a.isCorrect);
}

// ─── Component ────────────────────────────────────────────────────

export default function PlacementTestPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [phase, setPhase] = useState<Phase>('welcome');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [assignedLevel, setAssignedLevel] = useState<CEFRLevel>('A0');

  const questions = useMemo(() => PLACEMENT_QUESTIONS, []);
  const currentQuestion = questions[currentIndex] as PlacementQuestion | undefined;

  const totalQuestions = questions.length;
  const progress = phase === 'testing' ? (currentIndex / totalQuestions) * 100 : 0;

  // ── Handle answer selection ──────────────────────────────────

  const handleAnswer = useCallback(
    (option: string) => {
      if (!currentQuestion || selectedOption !== null) return;

      setSelectedOption(option);
      const isCorrect = option === currentQuestion.correctAnswer;

      const newAnswer: Answer = {
        questionId: currentQuestion.id,
        selected: option,
        correct: currentQuestion.correctAnswer,
        isCorrect,
      };

      const updatedAnswers = [...answers, newAnswer];
      setAnswers(updatedAnswers);

      // Short delay to show correct/incorrect visual feedback
      setTimeout(() => {
        const nextIndex = currentIndex + 1;
        const stop = shouldStopEarly(updatedAnswers) || nextIndex >= totalQuestions;

        if (stop) {
          finishTest(updatedAnswers);
        } else {
          setCurrentIndex(nextIndex);
          setSelectedOption(null);
        }
      }, 600);
    },
    [currentQuestion, selectedOption, answers, currentIndex, totalQuestions]
  );

  // ── Finish & save ────────────────────────────────────────────

  async function finishTest(finalAnswers: Answer[]) {
    setPhase('saving');
    const level = calculateLevel(finalAnswers, questions);
    setAssignedLevel(level);

    if (user) {
      await updateProfile(user.id, {
        current_level: level,
        onboarding_done: true,
      });

      // Refresh the profile in the store so the rest of the app
      // immediately picks up the new level.
      const refreshed = await fetchProfile(user.id);
      if (refreshed) setProfile(refreshed);
    }

    setPhase('result');
  }

  // ── Render: Welcome screen ───────────────────────────────────

  if (phase === 'welcome') {
    return (
      <div
        className="min-h-dvh flex items-center justify-center p-4"
        style={{ background: 'var(--gradient-hero)' }}
      >
        <Card className="w-full max-w-lg text-center" padding="lg">
          <h1 className="text-3xl font-bold font-display text-text-base mb-3">
            {t('onboarding.welcome')}
          </h1>
          <p className="text-text-secondary mb-8">
            {t('onboarding.welcomeSubtitle')}
          </p>
          <p className="text-sm text-text-secondary mb-6" dir="ltr">
            {totalQuestions} questions &middot; ~3 min
          </p>
          <Button size="lg" onClick={() => setPhase('testing')}>
            {t('onboarding.startTest')}
          </Button>
        </Card>
      </div>
    );
  }

  // ── Render: Saving spinner ───────────────────────────────────

  if (phase === 'saving') {
    return (
      <div
        className="min-h-dvh flex flex-col items-center justify-center p-4 gap-4"
        style={{ background: 'var(--gradient-hero)' }}
      >
        <Spinner size="lg" />
        <p className="text-text-secondary">{t('common.loading')}</p>
      </div>
    );
  }

  // ── Render: Result screen ────────────────────────────────────

  if (phase === 'result') {
    const levelInfo = CEFR_LEVEL_INFO[assignedLevel];
    const correctCount = answers.filter((a) => a.isCorrect).length;

    return (
      <div
        className="min-h-dvh flex items-center justify-center p-4"
        style={{ background: 'var(--gradient-hero)' }}
      >
        <Card className="w-full max-w-lg text-center" padding="lg">
          <h1 className="text-3xl font-bold font-display text-text-base mb-2">
            {t('onboarding.greatJob')}
          </h1>

          <p className="text-text-secondary mb-6">
            {correctCount}/{answers.length} correct
          </p>

          {/* Level badge — large and prominent */}
          <div className="mb-6">
            <div
              className="inline-flex items-center justify-center w-24 h-24 rounded-full text-3xl font-bold text-white shadow-lg mx-auto"
              style={{ backgroundColor: levelInfo.color }}
            >
              {assignedLevel}
            </div>
          </div>

          <h2 className="text-xl font-semibold text-text-base mb-1">
            {t('onboarding.yourLevel')}
          </h2>
          <p className="text-lg text-primary font-display font-semibold mb-1">
            {levelInfo.label_he}
          </p>
          <p className="text-sm text-text-secondary mb-8">
            {levelInfo.description_he}
          </p>

          <Button
            size="lg"
            fullWidth
            onClick={() => navigate('/', { replace: true })}
          >
            {t('onboarding.letsStart')}
          </Button>
        </Card>
      </div>
    );
  }

  // ── Render: Question screen ──────────────────────────────────

  if (!currentQuestion) return null;

  return (
    <div
      className="min-h-dvh flex flex-col p-4"
      style={{ background: 'var(--gradient-hero)' }}
    >
      {/* ── Progress bar ────────────────────────── */}
      <div className="w-full max-w-lg mx-auto mb-6 mt-4">
        <div className="flex items-center justify-between text-sm text-text-secondary mb-2">
          <span>
            {t('onboarding.question')} {currentIndex + 1} {t('onboarding.of')} {totalQuestions}
          </span>
          <span className="font-medium text-primary">{currentQuestion.level}</span>
        </div>
        <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${progress}%`,
              background: 'var(--gradient-main)',
            }}
          />
        </div>
      </div>

      {/* ── Question card ───────────────────────── */}
      <div className="flex-1 flex items-center justify-center">
        <Card className="w-full max-w-lg" padding="lg">
          {/* Hebrew instruction */}
          <p className="text-sm text-text-secondary mb-3">{currentQuestion.text_he}</p>

          {/* English question */}
          <h2 className="text-xl font-semibold font-display text-text-base mb-8" dir="ltr">
            {currentQuestion.text_en}
          </h2>

          {/* Answer buttons */}
          <div className="grid gap-3">
            {currentQuestion.options.map((option) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === currentQuestion.correctAnswer;
              const showFeedback = selectedOption !== null;

              let extraClasses = '';

              if (showFeedback) {
                if (isCorrect) {
                  extraClasses = '!bg-success !border-success !text-white';
                } else if (isSelected && !isCorrect) {
                  extraClasses = '!bg-error !border-error !text-white';
                } else {
                  extraClasses = 'opacity-50';
                }
              }

              return (
                <button
                  key={option}
                  onClick={() => handleAnswer(option)}
                  disabled={selectedOption !== null}
                  dir="ltr"
                  className={[
                    'w-full text-start px-5 py-3.5 rounded-md border-2 font-medium',
                    'transition-all duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
                    // Default state
                    !showFeedback
                      ? 'border-border bg-surface text-text-base hover:border-primary hover:bg-primary-light cursor-pointer'
                      : '',
                    // Feedback state
                    showFeedback && isCorrect
                      ? 'border-success bg-success/10 text-success font-semibold'
                      : '',
                    showFeedback && isSelected && !isCorrect
                      ? 'border-error bg-error/10 text-error'
                      : '',
                    showFeedback && !isSelected && !isCorrect
                      ? 'border-border bg-surface text-text-secondary opacity-50'
                      : '',
                    'disabled:cursor-default',
                    extraClasses,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
