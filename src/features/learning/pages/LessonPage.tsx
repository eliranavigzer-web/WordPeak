/**
 * LessonPage — orchestrates the full lesson flow:
 *   reading → choice → quiz | matching | true_false | scramble | hangman → summary (XP award)
 *
 * Reads the `topicSlug` from the URL, fetches the user's CEFR level,
 * invokes the generate-content Edge Function, then delegates rendering
 * to StoryReader / ActivitySelector / game views based on the current
 * `step` in the lesson store.
 *
 * XP (+20) is awarded only after completing the chosen activity.
 */

import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';

import { useAuthStore } from '@/stores/authStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useProgressStore } from '@/stores/progressStore';
import { useGamificationStore } from '@/stores/gamificationStore';
import { useSocialStore } from '@/stores/socialStore';
import { useGenerateContent } from '@/features/learning/hooks/useGenerateContent';
import { updateProfile, fetchProfile } from '@/services/supabase/auth';
import { saveCompletion, saveLearnedWords } from '@/services/supabase/progress';
import { topics } from '@/constants/topics';

import { AppShell } from '@/components/layout/AppShell';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StoryReader } from '@/features/stories/components/StoryReader';
import { ActivitySelector } from '@/features/learning/components/ActivitySelector';
import { QuizView } from '@/features/learning/components/QuizView';
import { MatchingView } from '@/features/learning/components/MatchingView';
import { TrueFalseView } from '@/features/learning/components/TrueFalseView';
import { ScrambleView } from '@/features/learning/components/ScrambleView';
import { HangmanView } from '@/features/learning/components/HangmanView';

import { ArrowRight, ArrowLeft, AlertTriangle, Sparkles, Trophy } from 'lucide-react';
import type { LessonContent } from '@/features/learning/hooks/useGenerateContent';
import type { LessonStep } from '@/stores/lessonStore';

// ─── Activity type label for persistence ────────────────────────

type ActivityType = 'quiz' | 'matching' | 'true_false' | 'scramble' | 'hangman';

function stepToActivityType(step: LessonStep): ActivityType {
  switch (step) {
    case 'quiz': return 'quiz';
    case 'matching': return 'matching';
    case 'true_false': return 'true_false';
    case 'scramble': return 'scramble';
    case 'hangman': return 'hangman';
    default: return 'quiz';
  }
}

// ─── Encouraging loading messages ───────────────────────────────

const LOADING_MESSAGES_HE = [
  'הבינה המלאכותית כותבת סיפור מיוחד רק בשבילך... ✨',
  'יוצרים חוויית למידה מותאמת אישית... 🎯',
  'הסיפור שלך בדרך! עוד רגע קטן... 📖',
  'מכינים משהו מגניב במיוחד... 🚀',
  'יוצרים תוכן ברמה שמתאימה בדיוק לך... 🎨',
];

const LOADING_MESSAGES_EN = [
  'AI is writing a unique story just for you... ✨',
  'Creating a personalized learning experience... 🎯',
  'Your story is on its way! Just a moment... 📖',
  'Cooking up something really cool... 🚀',
  'Generating content tailored to your level... 🎨',
];

// ─── Step animation variants ────────────────────────────────────

const stepVariants = {
  enter: { opacity: 0, y: 20 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

// ─── Component ────────────────────────────────────────────────────

export default function LessonPage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';

  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const setProfile = useAuthStore((s) => s.setProfile);
  const { step, setStep, completeActivity, resetLesson } = useLessonStore();
  const addCompletionToStore = useProgressStore((s) => s.addCompletion);
  const checkStreak = useProgressStore((s) => s.checkStreak);
  const checkAchievements = useGamificationStore((s) => s.checkAchievements);
  const refreshAllLeaderboards = useSocialStore((s) => s.refreshAllLeaderboards);

  const userLevel = profile?.current_level ?? 'A0';
  const [finishing, setFinishing] = useState(false);

  // Reset lesson store on mount / topic change
  useEffect(() => {
    resetLesson();
  }, [topicSlug, resetLesson]);

  // Find topic metadata
  const topic = useMemo(
    () => topics.find((t) => t.slug === topicSlug),
    [topicSlug]
  );

  // Random loading message (stable per render cycle)
  const loadingMessage = useMemo(() => {
    const messages = isHebrew ? LOADING_MESSAGES_HE : LOADING_MESSAGES_EN;
    return messages[Math.floor(Math.random() * messages.length)];
  }, [isHebrew]);

  // ── Generate lesson content ──────────────────────
  const { data: lesson, isLoading, error, refetch } =
    useGenerateContent<LessonContent>({
      contentType: 'story',
      topicSlug: topicSlug ?? '',
      userLevel,
    });

  // ── Back arrow (RTL-aware) ───────────────────────
  const BackIcon = isHebrew ? ArrowRight : ArrowLeft;

  function handleBack() {
    navigate('/learn');
  }

  // ── Activity selection ───────────────────────────
  function handleActivitySelect(activity: LessonStep) {
    setStep(activity);
  }

  // ── Activity completed → award XP + persist progress ──
  async function handleActivityComplete() {
    const currentStep = useLessonStore.getState().step;
    const currentQuizAnswers = useLessonStore.getState().quizAnswers;
    completeActivity();

    if (!user || !profile || !topicSlug || !lesson) return;

    setFinishing(true);

    // Determine activity type and score
    const activityType = stepToActivityType(currentStep);

    let score: number | null = null;
    if (activityType === 'quiz' && lesson.activities.quiz.length > 0) {
      const correctCount = currentQuizAnswers.reduce(
        (sum, answer, idx) =>
          answer === lesson.activities.quiz[idx]?.correctAnswerIndex ? sum + 1 : sum,
        0
      );
      score = Math.round((correctCount / lesson.activities.quiz.length) * 100);
    } else if (activityType === 'matching') {
      score = 100; // matching is always all-pairs-matched to complete
    } else if (activityType === 'true_false') {
      const tfAnswers = useLessonStore.getState().trueFalseAnswers;
      const tfItems = lesson.activities.true_false ?? [];
      if (tfItems.length > 0) {
        const correct = tfAnswers.reduce(
          (sum, ans, idx) => (ans === tfItems[idx]?.isTrue ? sum + 1 : sum),
          0
        );
        score = Math.round((correct / tfItems.length) * 100);
      }
    } else if (activityType === 'scramble') {
      score = 100; // must solve all sentences to complete
    } else if (activityType === 'hangman') {
      const guessed = useLessonStore.getState().hangmanGuessedLetters;
      const hangmanWords = lesson.activities.hangman_words ?? [];
      let won = 0;
      for (let i = 0; i < hangmanWords.length; i++) {
        const letters = guessed[i] ?? [];
        const target = hangmanWords[i].word.toUpperCase().split('');
        if (target.every((l) => letters.includes(l))) won++;
      }
      score = hangmanWords.length > 0 ? Math.round((won / hangmanWords.length) * 100) : 100;
    }

    const xpEarned = 20;

    // Save completion to Supabase (fire & forget errors gracefully)
    const completion = await saveCompletion(user.id, {
      topicSlug,
      activityType,
      score,
      xpEarned,
      answersJson:
        activityType === 'quiz'
          ? { answers: currentQuizAnswers }
          : undefined,
      contentSnapshot: { storyTitle: lesson.story.title },
    });

    if (completion) {
      addCompletionToStore(completion);
    }

    // Save learned words from glossary
    if (lesson.glossary.length > 0) {
      saveLearnedWords(user.id, {
        words: lesson.glossary.map((g) => ({
          wordEn: g.word,
          wordHe: g.translation,
          correct: true, // they encountered the word in context
        })),
        sourceTopic: topicSlug,
      });
    }

    // Award XP
    const newXP = profile.total_xp + xpEarned;
    const result = await updateProfile(user.id, { total_xp: newXP });

    if (result.success) {
      const freshProfile = await fetchProfile(user.id);
      if (freshProfile) {
        setProfile(freshProfile);
      }
    }

    // ── Gamification: streak + achievements ───────────
    // Update streak (atomic DB function handles the logic)
    await checkStreak(user.id);

    // Check for newly unlocked achievements
    const progressState = useProgressStore.getState();
    const freshXp = profile.total_xp + xpEarned;
    await checkAchievements(user.id, {
      totalCompletions: progressState.completions.length,
      totalWords: progressState.learnedWords.length,
      latestScore: score,
      currentStreak: progressState.currentStreak,
      totalXp: freshXp,
    });

    // Refresh leaderboard + detect overtakes (fire-and-forget)
    refreshAllLeaderboards(user.id);

    setFinishing(false);
  }

  // ── Finish (from summary) → navigate away ────────
  function handleFinish() {
    navigate('/learn', {
      state: {
        toast: isHebrew
          ? 'כל הכבוד! קיבלת +20 XP 🎉'
          : 'Great job! You earned +20 XP 🎉',
      },
    });
  }

  // ── Topic not found ──────────────────────────────
  if (!topicSlug || !topic) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <AlertTriangle size={48} className="text-text-secondary mb-4" />
          <h2 className="text-lg font-bold text-text-base mb-2">
            {t('lesson.topicNotFound')}
          </h2>
          <Button variant="outline" onClick={handleBack}>
            {t('lesson.backToTopics')}
          </Button>
        </div>
      </AppShell>
    );
  }

  // ── Loading state ────────────────────────────────
  if (isLoading) {
    const topicTitle = isHebrew ? topic.title_he : topic.title_en;

    return (
      <AppShell>
        <button
          onClick={handleBack}
          className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-base transition-colors mt-3 mb-4"
        >
          <BackIcon size={16} />
          <span>{t('lesson.backToTopics')}</span>
        </button>

        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="relative mb-6">
            <Spinner size="lg" />
            <Sparkles
              size={20}
              className="absolute -top-2 -end-2 text-primary animate-pulse"
            />
          </div>
          <h2 className="text-xl font-bold font-display text-text-base mb-2">
            {topicTitle}
          </h2>
          <p className="text-base text-text-secondary max-w-xs leading-relaxed">
            {loadingMessage}
          </p>
        </div>
      </AppShell>
    );
  }

  // ── Error state ──────────────────────────────────
  if (error || !lesson) {
    return (
      <AppShell>
        <button
          onClick={handleBack}
          className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-base transition-colors mt-3 mb-4"
        >
          <BackIcon size={16} />
          <span>{t('lesson.backToTopics')}</span>
        </button>

        <Card className="text-center py-10">
          <AlertTriangle size={40} className="text-red-400 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-text-base mb-2">
            {t('lesson.errorTitle')}
          </h2>
          <p className="text-sm text-text-secondary mb-5 max-w-xs mx-auto">
            {error || t('lesson.errorGeneric')}
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={handleBack}>
              {t('lesson.backToTopics')}
            </Button>
            <Button variant="primary" onClick={refetch}>
              {t('common.retry')}
            </Button>
          </div>
        </Card>
      </AppShell>
    );
  }

  // ── Success: render the correct step ─────────────
  return (
    <AppShell>
      {/* Back button */}
      <button
        onClick={handleBack}
        className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-base transition-colors mt-3 mb-4"
      >
        <BackIcon size={16} />
        <span>{t('lesson.backToTopics')}</span>
      </button>

      <AnimatePresence mode="wait">
        {/* ── READING ─────────────────────────────── */}
        {step === 'reading' && (
          <motion.div
            key="reading"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <StoryReader
              lesson={lesson}
              onContinue={() => setStep('choice')}
            />
          </motion.div>
        )}

        {/* ── CHOICE ──────────────────────────────── */}
        {step === 'choice' && (
          <motion.div
            key="choice"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <ActivitySelector
              onSelect={handleActivitySelect}
              lesson={lesson}
            />
          </motion.div>
        )}

        {/* ── QUIZ ────────────────────────────────── */}
        {step === 'quiz' && (
          <motion.div
            key="quiz"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <QuizView
              questions={lesson.activities.quiz}
              onComplete={handleActivityComplete}
            />
          </motion.div>
        )}

        {/* ── MATCHING ────────────────────────────── */}
        {step === 'matching' && (
          <motion.div
            key="matching"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <MatchingView
              pairs={lesson.activities.matching}
              onComplete={handleActivityComplete}
            />
          </motion.div>
        )}

        {/* ── TRUE/FALSE ─────────────────────────── */}
        {step === 'true_false' && (
          <motion.div
            key="true_false"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <TrueFalseView
              items={lesson.activities.true_false ?? []}
              onComplete={handleActivityComplete}
            />
          </motion.div>
        )}

        {/* ── SCRAMBLE ───────────────────────────── */}
        {step === 'scramble' && (
          <motion.div
            key="scramble"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <ScrambleView
              sentences={lesson.activities.scramble_sentences ?? []}
              onComplete={handleActivityComplete}
            />
          </motion.div>
        )}

        {/* ── HANGMAN ────────────────────────────── */}
        {step === 'hangman' && (
          <motion.div
            key="hangman"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <HangmanView
              words={lesson.activities.hangman_words ?? []}
              onComplete={handleActivityComplete}
            />
          </motion.div>
        )}

        {/* ── SUMMARY ─────────────────────────────── */}
        {step === 'summary' && (
          <motion.div
            key="summary"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center py-10 gap-5"
          >
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: 'var(--gradient-main)' }}
            >
              <Trophy size={40} className="text-text-on-primary" />
            </div>

            <h2 className="text-2xl font-bold font-display text-text-base">
              {t('activity.summaryTitle')}
            </h2>

            <p className="text-base text-text-secondary max-w-xs">
              {t('activity.summaryDesc', { xp: 20 })}
            </p>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={finishing}
              onClick={handleFinish}
            >
              {t('activity.backToTopics')}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-4" />
    </AppShell>
  );
}
