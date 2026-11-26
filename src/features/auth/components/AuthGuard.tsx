/**
 * AuthGuard — route-level protection component.
 *
 * Wraps children that require authentication.
 * While the auth state is being initialized, shows a full-screen spinner.
 * Once initialized, redirects unauthenticated users to /login.
 *
 * Optionally enforces onboarding: if `requireOnboarding` is true and
 * the user hasn't completed the placement test, they're sent to /placement-test.
 *
 * Usage in Router:
 *   <Route path="/" element={<AuthGuard requireOnboarding><DashboardPage /></AuthGuard>} />
 *   <Route path="/placement-test" element={<AuthGuard><PlacementTestPage /></AuthGuard>} />
 */

import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Spinner } from '@/components/ui/Spinner';

interface AuthGuardProps {
  children: React.ReactNode;
  /** If true, also redirect to /placement-test when onboarding is incomplete. */
  requireOnboarding?: boolean;
}

export function AuthGuard({ children, requireOnboarding = false }: AuthGuardProps) {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();

  // Still loading the initial auth check — show spinner
  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg">
        <Spinner size="lg" />
      </div>
    );
  }

  // Not logged in — redirect to login, preserving the intended destination
  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Profile still loading — show spinner (don't render children prematurely)
  if (requireOnboarding && !profile && loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg">
        <Spinner size="lg" />
      </div>
    );
  }

  // Logged in but hasn't done placement test, and this route requires it.
  // Also redirect if profile is null (no profile row yet = definitely not onboarded).
  if (requireOnboarding && (!profile || !profile.onboarding_done)) {
    return <Navigate to="/placement-test" replace />;
  }

  return <>{children}</>;
}

/**
 * PublicOnly — the inverse of AuthGuard.
 * Redirects authenticated users away from pages like /login and /register.
 */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const session = useAuthStore((s) => s.session);
  const initialized = useAuthStore((s) => s.initialized);

  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg">
        <Spinner size="lg" />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
