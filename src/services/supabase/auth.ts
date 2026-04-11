/**
 * Supabase Auth Service
 *
 * Thin wrapper around supabase.auth — keeps all auth logic in one place
 * so pages/components never call supabase directly.
 */

import { supabase } from './client';
import type { Profile } from '@/types/database';
import type { ThemeId } from '@/types/theme';
import type { CEFRLevel } from '@/types/learning';

// ─── Types ────────────────────────────────────────────────────────

export interface RegisterParams {
  email: string;
  password: string;
  displayName: string;
  age?: number;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
}

// ─── Registration ─────────────────────────────────────────────────

/**
 * Create a new user account.
 * The `handle_new_user` DB trigger auto-creates a row in `profiles`.
 * We pass `display_name` in the metadata so the trigger can use it.
 */
export async function register({
  email,
  password,
  displayName,
  age,
}: RegisterParams): Promise<AuthResult> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
        age: age ?? null,
      },
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ─── Login ────────────────────────────────────────────────────────

/**
 * Sign in with email + password.
 */
export async function login({
  email,
  password,
}: LoginParams): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ─── Google OAuth ────────────────────────────────────────────────

/**
 * Initiate Google OAuth sign-in.
 * Supabase redirects to Google, then back to our site.
 * The `handle_new_user` trigger creates a profile row on first login.
 */
export async function signInWithGoogle(): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/`,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ─── Logout ───────────────────────────────────────────────────────

/**
 * Sign out the current user. Clears the session from local storage.
 */
export async function logout(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// ─── Session ──────────────────────────────────────────────────────

/**
 * Returns the current session, or null if not authenticated.
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}

/**
 * Returns the current authenticated user, or null.
 */
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

// ─── Profile ──────────────────────────────────────────────────────

/**
 * Fetch the profile row for a given user ID.
 */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;
  return data as Profile;
}

/**
 * Update specific fields on the user's profile.
 * Only the fields present in `updates` are changed.
 */
export async function updateProfile(
  userId: string,
  updates: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'avatar_url'
      | 'age'
      | 'ui_language'
      | 'selected_theme'
      | 'current_level'
      | 'total_xp'
      | 'streak_days'
      | 'longest_streak'
      | 'onboarding_done'
    >
  >
): Promise<AuthResult> {
  const { error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Persist the user's chosen theme to their profile.
 */
export async function saveThemePreference(
  userId: string,
  themeId: ThemeId
): Promise<AuthResult> {
  return updateProfile(userId, { selected_theme: themeId });
}

/**
 * Persist the user's chosen UI language to their profile.
 */
export async function saveLanguagePreference(
  userId: string,
  language: 'he' | 'en'
): Promise<AuthResult> {
  return updateProfile(userId, { ui_language: language });
}

/**
 * Update the user's CEFR level (e.g. after placement test).
 */
export async function saveLevel(
  userId: string,
  level: CEFRLevel
): Promise<AuthResult> {
  return updateProfile(userId, { current_level: level });
}

/**
 * Mark onboarding as done for the user.
 */
export async function completeOnboarding(
  userId: string
): Promise<AuthResult> {
  return updateProfile(userId, { onboarding_done: true });
}

// ─── Password Reset ───────────────────────────────────────────────

/**
 * Send a password reset email.
 */
export async function resetPassword(email: string): Promise<AuthResult> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
