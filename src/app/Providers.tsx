import { type ReactNode, useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n, { applyLanguageDirection } from '@/i18n';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { useProgressStore } from '@/stores/progressStore';
import { useGamificationStore } from '@/stores/gamificationStore';
import { useSocialStore } from '@/stores/socialStore';
import { supabase } from '@/services/supabase/client';
import { CelebrationManager } from '@/components/feedback/CelebrationManager';
import { OvertakeManager } from '@/components/feedback/OvertakePopup';
import type { Profile } from '@/types/database';
import type { ThemeId } from '@/types/theme';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const setSession = useAuthStore((s) => s.setSession);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setTheme = useThemeStore((s) => s.setTheme);
  const setLanguage = useUIStore((s) => s.setLanguage);
  const loadProgress = useProgressStore((s) => s.loadProgress);
  const resetProgress = useProgressStore((s) => s.reset);
  const loadGamification = useGamificationStore((s) => s.loadGamification);
  const resetGamification = useGamificationStore((s) => s.reset);
  const loadSocial = useSocialStore((s) => s.loadSocial);
  const resetSocial = useSocialStore((s) => s.reset);

  // Initialize auth state on mount
  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        // Get the current session
        const { data: { session } } = await supabase.auth.getSession();

        if (!mounted) return;
        setSession(session);

        if (session?.user) {
          // Fetch the user profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (!mounted) return;

          if (profile) {
            const typedProfile = profile as Profile;
            setProfile(typedProfile);

            // Apply saved preferences
            setTheme(typedProfile.selected_theme as ThemeId);
            setLanguage(typedProfile.ui_language);
            i18n.changeLanguage(typedProfile.ui_language);
            applyLanguageDirection(typedProfile.ui_language);

            // Load progress + gamification + social data from Supabase
            loadProgress(session.user.id);
            loadGamification(session.user.id);
            loadSocial(session.user.id);
          }
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
      } finally {
        if (mounted) {
          setInitialized(true);
          setLoading(false);
        }
      }
    }

    initAuth();

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        setSession(session);

        if (event === 'SIGNED_IN' && session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (mounted && profile) {
            const typedProfile = profile as Profile;
            setProfile(typedProfile);
            setTheme(typedProfile.selected_theme as ThemeId);
            setLanguage(typedProfile.ui_language);
            i18n.changeLanguage(typedProfile.ui_language);
            applyLanguageDirection(typedProfile.ui_language);

            // Load progress + gamification + social data from Supabase
            loadProgress(session.user.id);
            loadGamification(session.user.id);
            loadSocial(session.user.id);
          }
        }

        if (event === 'SIGNED_OUT') {
          setProfile(null);
          resetProgress();
          resetGamification();
          resetSocial();
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setSession, setProfile, setInitialized, setLoading, setTheme, setLanguage, loadProgress, resetProgress, loadGamification, resetGamification, loadSocial, resetSocial]);

  // Apply default language direction on mount
  useEffect(() => {
    applyLanguageDirection(i18n.language);
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      {children}
      <CelebrationManager />
      <OvertakeManager />
    </I18nextProvider>
  );
}
