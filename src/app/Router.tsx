/**
 * Application Router.
 *
 * All routes are lazy-loaded for code splitting. Authentication
 * and onboarding guards use the shared AuthGuard / PublicOnly
 * components from features/auth.
 */

import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthGuard, PublicOnly } from '@/features/auth/components/AuthGuard';
import { Spinner } from '@/components/ui/Spinner';

// ─── Lazy-loaded pages ────────────────────────────────────────────

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));
const PlacementTestPage = lazy(() => import('@/features/onboarding/pages/PlacementTestPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'));
const TopicListPage = lazy(() => import('@/features/learning/pages/TopicListPage'));
const LessonPage = lazy(() => import('@/features/learning/pages/LessonPage'));
const VocabularyVaultPage = lazy(() => import('@/features/vault/pages/VocabularyVaultPage'));
const RewardsPage = lazy(() => import('@/features/rewards/pages/RewardsPage'));
const SocialPage = lazy(() => import('@/features/social/pages/SocialPage'));

// ─── Loading fallback ─────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-bg">
      <Spinner size="lg" />
    </div>
  );
}

// ─── Router ───────────────────────────────────────────────────────

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ── Public-only routes (redirect to / if logged in) ── */}
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <RegisterPage />
            </PublicOnly>
          }
        />

        {/* ── Placement test (logged in, but no onboarding gate) ── */}
        <Route
          path="/placement-test"
          element={
            <AuthGuard>
              <PlacementTestPage />
            </AuthGuard>
          }
        />

        {/* ── Main app (logged in + onboarded) ── */}
        <Route
          path="/"
          element={
            <AuthGuard requireOnboarding>
              <DashboardPage />
            </AuthGuard>
          }
        />
        <Route
          path="/settings"
          element={
            <AuthGuard>
              <SettingsPage />
            </AuthGuard>
          }
        />

        {/* Placeholder routes for bottom nav targets */}
        <Route
          path="/learn"
          element={
            <AuthGuard requireOnboarding>
              <TopicListPage />
            </AuthGuard>
          }
        />
        <Route
          path="/learn/:topicSlug/story"
          element={
            <AuthGuard requireOnboarding>
              <LessonPage />
            </AuthGuard>
          }
        />
        <Route
          path="/vault"
          element={
            <AuthGuard requireOnboarding>
              <VocabularyVaultPage />
            </AuthGuard>
          }
        />
        <Route
          path="/social"
          element={
            <AuthGuard requireOnboarding>
              <SocialPage />
            </AuthGuard>
          }
        />
        <Route
          path="/games"
          element={
            <AuthGuard requireOnboarding>
              <DashboardPage />
            </AuthGuard>
          }
        />
        <Route
          path="/rewards"
          element={
            <AuthGuard requireOnboarding>
              <RewardsPage />
            </AuthGuard>
          }
        />

        {/* ── Catch-all ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
