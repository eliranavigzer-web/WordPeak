/**
 * DashboardPage — the user's home screen after onboarding.
 *
 * Shows real stats (level, XP, streak) from the user's Supabase profile,
 * a dynamic progress bar toward the next CEFR level, and a CTA to
 * continue learning.
 *
 * All labels are localized (Hebrew / English) based on the active language.
 */

import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useProgressStore } from '@/stores/progressStore';
import { CEFR_LEVEL_INFO } from '@/types/learning';
import { topics } from '@/constants/topics';
import {
  levelProgress,
  xpToNextLevel,
  getNextLevel,
  getLevelLabel,
  LEVEL_XP_THRESHOLDS,
} from '@/constants/levels';

import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Flame, Star, TrendingUp, BookOpen, CheckCircle2, Library } from 'lucide-react';
import { LeaderboardWidget } from '@/features/dashboard/components/LeaderboardWidget';

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const profile = useAuthStore((s) => s.profile);
  const lang = (i18n.language === 'he' ? 'he' : 'en') as 'he' | 'en';
  const completions = useProgressStore((s) => s.completions);
  const learnedWords = useProgressStore((s) => s.learnedWords);
  const progressLoaded = useProgressStore((s) => s.loaded);

  const storeStreak = useProgressStore((s) => s.currentStreak);

  const totalCompletions = completions.length;
  const totalWords = learnedWords.length;
  const recentCompletions = completions.slice(0, 5);

  // ── Derived profile data ──────────────────────────
  const level = profile?.current_level ?? 'A0';
  const levelInfo = CEFR_LEVEL_INFO[level];
  const xp = profile?.total_xp ?? 0;
  // Use store streak if available (freshest after checkStreak), fall back to profile
  const streak = storeStreak || (profile?.streak_days ?? 0);
  const displayName = profile?.display_name ?? '';

  // ── Progress toward next level ────────────────────
  const progress = levelProgress(xp);
  const nextLevel = getNextLevel(level);
  const isMaxLevel = nextLevel === level;
  const xpNeeded = xpToNextLevel(level);
  const xpInCurrentBand = xp - LEVEL_XP_THRESHOLDS[level];

  // Localized labels
  const levelLabel = getLevelLabel(level, lang);
  const levelDescription =
    lang === 'he' ? levelInfo.description_he : levelInfo.description_en;

  return (
    <AppShell>
      {/* ── Welcome greeting ──────────────────────── */}
      <h1 className="text-2xl font-bold font-display text-text-base mt-4 mb-6">
        {t('dashboard.hello', { name: displayName })}
      </h1>

      {/* ── Stats row ─────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {/* Level */}
        <Card padding="sm" className="text-center">
          <div
            className="text-2xl font-bold font-display"
            style={{ color: levelInfo.color }}
          >
            {level}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {t('dashboard.yourLevel')}
          </div>
        </Card>

        {/* XP */}
        <Card padding="sm" className="text-center">
          <div className="text-2xl font-bold font-display text-secondary flex items-center justify-center gap-1">
            <Star size={18} />
            {xp.toLocaleString()}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {t('common.xp')}
          </div>
        </Card>

        {/* Streak */}
        <Card padding="sm" className="text-center">
          <div className="text-2xl font-bold font-display text-accent flex items-center justify-center gap-1">
            <Flame size={18} />
            {streak}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {t('dashboard.streak')}
          </div>
        </Card>
      </div>

      {/* ── Level progress card ───────────────────── */}
      <Card className="mb-6">
        <CardHeader
          title={levelLabel}
          subtitle={levelDescription}
          action={
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: levelInfo.color }}
            >
              {level}
            </span>
          }
        />
        <CardBody>
          {/* Progress bar */}
          <div className="mb-2">
            <div className="w-full h-3 bg-surface-hover rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${Math.max(progress * 100, 2)}%`,
                  background: 'var(--gradient-main)',
                }}
              />
            </div>
          </div>

          {/* Progress text */}
          <div className="flex justify-between text-xs text-text-secondary">
            <span className="flex items-center gap-1">
              <TrendingUp size={12} />
              {Math.round(progress * 100)}%
            </span>
            {isMaxLevel ? (
              <span>
                {lang === 'he' ? 'הגעת לרמה הגבוהה ביותר!' : 'Max level reached!'}
              </span>
            ) : (
              <span>
                {xpInCurrentBand.toLocaleString()}/{xpNeeded.toLocaleString()} XP → {nextLevel}
              </span>
            )}
          </div>
        </CardBody>
      </Card>

      {/* ── Continue learning CTA ─────────────────── */}
      <button
        onClick={() => navigate('/learn')}
        className="w-full text-start"
      >
        <Card className="mb-6" hoverable>
          <CardBody className="flex items-center gap-4">
            <div
              className="flex items-center justify-center w-12 h-12 rounded-lg shrink-0"
              style={{ background: 'var(--gradient-main)' }}
            >
              <BookOpen size={24} className="text-text-on-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-text-base font-display">
                {t('dashboard.continueLearn')}
              </h3>
              <p className="text-sm text-text-secondary truncate">
                {t('learning.topicsSubtitle')}
              </p>
            </div>
          </CardBody>
        </Card>
      </button>

      {/* ── Progress stats row ────────────────────── */}
      {progressLoaded && totalCompletions > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card padding="sm" className="text-center">
            <div className="text-2xl font-bold font-display text-primary flex items-center justify-center gap-1">
              <CheckCircle2 size={18} />
              {totalCompletions}
            </div>
            <div className="text-xs text-text-secondary mt-1">
              {t('dashboard.lessonsDone')}
            </div>
          </Card>
          <Card padding="sm" className="text-center">
            <div className="text-2xl font-bold font-display text-primary flex items-center justify-center gap-1">
              <Library size={18} />
              {totalWords}
            </div>
            <div className="text-xs text-text-secondary mt-1">
              {t('dashboard.wordsLearned')}
            </div>
          </Card>
        </div>
      )}

      {/* ── Family leaderboard ────────────────────── */}
      <LeaderboardWidget />

      {/* ── Recent activity ───────────────────────── */}
      {progressLoaded && recentCompletions.length > 0 && (
        <>
          <h2 className="text-lg font-bold font-display text-text-base mb-3">
            {t('dashboard.recentActivity')}
          </h2>
          <Card padding="none" className="mb-6 divide-y divide-border">
            {recentCompletions.map((c) => {
              const topicData = topics.find((tp) => tp.slug === c.topic_slug);
              const topicName = topicData
                ? (lang === 'he' ? topicData.title_he : topicData.title_en)
                : c.topic_slug;
              const emoji = topicData?.emoji ?? '📖';
              const activityLabel =
                c.activity_type === 'quiz'
                  ? t('dashboard.quiz')
                  : t('dashboard.matching');
              const dateStr = new Date(c.created_at).toLocaleDateString(
                lang === 'he' ? 'he-IL' : 'en-US',
                { day: 'numeric', month: 'short' }
              );

              return (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-lg">{emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-base truncate">
                      {topicName}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {activityLabel} · {c.score != null ? `${c.score}%` : ''} · +{c.xp_earned} XP
                    </p>
                  </div>
                  <span className="text-xs text-text-secondary shrink-0">
                    {dateStr}
                  </span>
                </div>
              );
            })}
          </Card>
        </>
      )}

      {/* ── Topics section ────────────────────────── */}
      <h2 className="text-lg font-bold font-display text-text-base mb-3">
        {t('dashboard.topicsTitle')}
      </h2>

      {progressLoaded && totalCompletions === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="text-text-secondary">
            {t('dashboard.noProgress')}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => navigate('/learn')}
          >
            {t('learning.topics')}
          </Button>
        </Card>
      ) : (
        <Button
          variant="outline"
          fullWidth
          onClick={() => navigate('/learn')}
        >
          {t('learning.topics')}
        </Button>
      )}
    </AppShell>
  );
}
