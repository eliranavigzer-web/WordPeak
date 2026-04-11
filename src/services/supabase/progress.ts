/**
 * Progress Service — persistence layer for lesson completions
 * and learned vocabulary words.
 *
 * All functions talk to the lesson_completions and learned_words
 * tables (migration 002). Both are protected by RLS — the Supabase
 * client automatically scopes operations to the logged-in user.
 */

import { supabase } from './client';
import type { LessonCompletion, LearnedWord, ActivityType } from '@/types/database';

// ─── Lesson Completions ──────────────────────────────────────────

export interface SaveCompletionPayload {
  topicSlug: string;
  activityType: ActivityType;
  score: number | null;
  xpEarned: number;
  durationSecs?: number;
  answersJson?: Record<string, unknown>;
  contentSnapshot?: Record<string, unknown>;
}

/**
 * Save a lesson completion to Supabase.
 * Returns the inserted row on success, null on error.
 */
export async function saveCompletion(
  userId: string,
  payload: SaveCompletionPayload
): Promise<LessonCompletion | null> {
  const { data, error } = await supabase
    .from('lesson_completions')
    .insert({
      user_id: userId,
      topic_slug: payload.topicSlug,
      activity_type: payload.activityType,
      score: payload.score,
      xp_earned: payload.xpEarned,
      duration_secs: payload.durationSecs ?? null,
      answers_json: payload.answersJson ?? null,
      content_snapshot: payload.contentSnapshot ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error('[progress] saveCompletion failed:', error.message);
    return null;
  }

  return data as LessonCompletion;
}

/**
 * Fetch all completions for a user, newest first.
 * Optionally filter by topic_slug.
 */
export async function fetchCompletions(
  userId: string,
  topicSlug?: string
): Promise<LessonCompletion[]> {
  let query = supabase
    .from('lesson_completions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (topicSlug) {
    query = query.eq('topic_slug', topicSlug);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[progress] fetchCompletions failed:', error.message);
    return [];
  }

  return (data ?? []) as LessonCompletion[];
}

/**
 * Returns a map of topic_slug → number of completions for the user.
 * Used by TopicCard to show completion badges.
 */
export async function fetchCompletionCounts(
  userId: string
): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('lesson_completions')
    .select('topic_slug')
    .eq('user_id', userId);

  if (error) {
    console.error('[progress] fetchCompletionCounts failed:', error.message);
    return {};
  }

  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    const slug = (row as { topic_slug: string }).topic_slug;
    counts[slug] = (counts[slug] ?? 0) + 1;
  }
  return counts;
}

// ─── Learned Words ───────────────────────────────────────────────

export interface SaveWordsPayload {
  words: Array<{
    wordEn: string;
    wordHe: string;
    correct: boolean;
  }>;
  sourceTopic: string;
}

/**
 * Upsert learned words: if a word already exists for this user,
 * increment times_seen / times_correct. Otherwise insert it.
 *
 * Uses individual upserts because Supabase JS doesn't support
 * ON CONFLICT ... DO UPDATE with increments natively.
 */
export async function saveLearnedWords(
  userId: string,
  payload: SaveWordsPayload
): Promise<void> {
  for (const w of payload.words) {
    // Try to find existing
    const { data: existing } = await supabase
      .from('learned_words')
      .select('id, times_seen, times_correct')
      .eq('user_id', userId)
      .eq('word_en', w.wordEn)
      .maybeSingle();

    if (existing) {
      // Update existing word
      await supabase
        .from('learned_words')
        .update({
          times_seen: (existing as { times_seen: number }).times_seen + 1,
          times_correct:
            (existing as { times_correct: number }).times_correct + (w.correct ? 1 : 0),
          last_seen_at: new Date().toISOString(),
          source_topic: payload.sourceTopic,
        })
        .eq('id', (existing as { id: string }).id);
    } else {
      // Insert new word
      await supabase.from('learned_words').insert({
        user_id: userId,
        word_en: w.wordEn,
        word_he: w.wordHe,
        source_topic: payload.sourceTopic,
        times_seen: 1,
        times_correct: w.correct ? 1 : 0,
        last_seen_at: new Date().toISOString(),
      });
    }
  }
}

/**
 * Update a single word's times_seen / times_correct in the DB.
 * Called fire-and-forget from the store after an optimistic UI update.
 */
export async function updateWordStatsInDb(
  userId: string,
  wordEn: string,
  isCorrect: boolean
): Promise<void> {
  // Fetch current values so we can increment server-side
  const { data: existing, error: fetchErr } = await supabase
    .from('learned_words')
    .select('id, times_seen, times_correct')
    .eq('user_id', userId)
    .eq('word_en', wordEn)
    .maybeSingle();

  if (fetchErr || !existing) {
    console.error('[progress] updateWordStatsInDb lookup failed:', fetchErr?.message ?? 'not found');
    return;
  }

  const row = existing as { id: string; times_seen: number; times_correct: number };

  const { error } = await supabase
    .from('learned_words')
    .update({
      times_seen: row.times_seen + 1,
      times_correct: row.times_correct + (isCorrect ? 1 : 0),
      last_seen_at: new Date().toISOString(),
    })
    .eq('id', row.id);

  if (error) {
    console.error('[progress] updateWordStatsInDb failed:', error.message);
  }
}

/**
 * Fetch all learned words for a user, most recently seen first.
 */
export async function fetchLearnedWords(
  userId: string
): Promise<LearnedWord[]> {
  const { data, error } = await supabase
    .from('learned_words')
    .select('*')
    .eq('user_id', userId)
    .order('last_seen_at', { ascending: false });

  if (error) {
    console.error('[progress] fetchLearnedWords failed:', error.message);
    return [];
  }

  return (data ?? []) as LearnedWord[];
}
