/**
 * Gamification Service — streak updates & achievement persistence.
 *
 * Streak updates use the `update_user_streak` Postgres function
 * (migration 003) for atomic, race-condition-free updates.
 * Achievement checks run client-side and persist unlocks here.
 */

import { supabase } from './client';
import type { Achievement, UserAchievement } from '@/types/database';

// ─── Streak ─────────────────────────────────────────────────────

export interface StreakResult {
  newStreak: number;
  newBest: number;
}

/**
 * Call the DB function to atomically update the user's streak.
 * Returns the new streak and best streak values.
 */
export async function updateStreak(userId: string): Promise<StreakResult | null> {
  const { data, error } = await supabase.rpc('update_user_streak', {
    p_user_id: userId,
  });

  if (error) {
    console.error('[gamification] updateStreak failed:', error.message);
    return null;
  }

  // rpc returns an array of rows from the RETURNS TABLE function
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;

  return {
    newStreak: row.new_streak as number,
    newBest: row.new_best as number,
  };
}

// ─── Achievements ───────────────────────────────────────────────

/**
 * Fetch all achievement definitions (active only).
 */
export async function fetchAchievements(): Promise<Achievement[]> {
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[gamification] fetchAchievements failed:', error.message);
    return [];
  }

  return (data ?? []) as Achievement[];
}

/**
 * Fetch all achievements unlocked by a specific user.
 */
export async function fetchUserAchievements(
  userId: string
): Promise<UserAchievement[]> {
  const { data, error } = await supabase
    .from('user_achievements')
    .select('*')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });

  if (error) {
    console.error('[gamification] fetchUserAchievements failed:', error.message);
    return [];
  }

  return (data ?? []) as UserAchievement[];
}

/**
 * Unlock an achievement for a user. Uses upsert to avoid
 * duplicate errors if the same achievement is triggered twice.
 * Returns the user_achievement row on success, null on error.
 */
export async function unlockAchievement(
  userId: string,
  achievementId: string
): Promise<UserAchievement | null> {
  const { data, error } = await supabase
    .from('user_achievements')
    .upsert(
      {
        user_id: userId,
        achievement_id: achievementId,
        earned_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,achievement_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('[gamification] unlockAchievement failed:', error.message);
    return null;
  }

  return data as UserAchievement;
}

/**
 * Mark an achievement as shared via WhatsApp.
 */
export async function markAchievementShared(
  userAchievementId: string
): Promise<void> {
  const { error } = await supabase
    .from('user_achievements')
    .update({
      whatsapp_shared: true,
      shared_at: new Date().toISOString(),
    })
    .eq('id', userAchievementId);

  if (error) {
    console.error('[gamification] markAchievementShared failed:', error.message);
  }
}
