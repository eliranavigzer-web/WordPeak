import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '@/types/database';

interface AuthState {
  /** Supabase auth session */
  session: Session | null;
  /** Supabase auth user */
  user: User | null;
  /** User profile from our profiles table */
  profile: Profile | null;
  /** Whether the initial auth check has completed */
  initialized: boolean;
  /** Loading state for auth operations */
  loading: boolean;

  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setInitialized: (initialized: boolean) => void;
  setLoading: (loading: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  initialized: false,
  loading: true,

  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
    }),

  setProfile: (profile) => set({ profile }),

  setInitialized: (initialized) => set({ initialized }),

  setLoading: (loading) => set({ loading }),

  reset: () =>
    set({
      session: null,
      user: null,
      profile: null,
      loading: false,
    }),
}));
