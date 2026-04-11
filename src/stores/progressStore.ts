/**
 * Progress Store — caches lesson completions and learned words
 * fetched from Supabase, and tracks per-topic completion counts.
 *
 * Loaded on login via `loadProgress(userId)` in Providers.tsx.
 * Updated optimistically when the user completes an activity.
 */

import { create } from 'zustand';
import type { LessonCompletion, LearnedWord } from '@/types/database';
import {
  fetchCompletions,
  fetchCompletionCounts,
  fetchLearnedWords,
  updateWordStatsInDb,
} from '@/services/supabase/progress';
import { updateStreak } from '@/services/supabase/gamification';

// ─── State ───────────────────────────────────────────────────────

interface ProgressState {
  /** All lesson completions for the current user (newest first). */
  completions: LessonCompletion[];
  /** Map of topic_slug → number of completions. */
  completionCounts: Record<string, number>;
  /** All learned words for the current user. */
  learnedWords: LearnedWord[];
  /** Whether progress data has been loaded from Supabase. */
  loaded: boolean;
  /** Loading flag (prevents duplicate fetch). */
  loading: boolean;
  /** Current streak from last checkStreak call. */
  currentStreak: number;
  /** Best streak from last checkStreak call. */
  bestStreak: number;

  // ── Actions ───────────────────────────────────────
  /** Fetch all progress data from Supabase. Called once on login. */
  loadProgress: (userId: string) => Promise<void>;
  /** Add a new completion optimistically (after saving to Supabase). */
  addCompletion: (completion: LessonCompletion) => void;
  /** Update a single word's stats optimistically after flashcard review. */
  updateWordStats: (wordEn: string, isCorrect: boolean) => void;
  /**
   * Update the user's streak via DB function.
   * Called after each activity completion.
   * - If last activity was yesterday → streak++
   * - If last activity was today → no change
   * - If gap > 1 day → reset to 1
   */
  checkStreak: (userId: string) => Promise<void>;
  /** Reset store on logout. */
  reset: () => void;
}

// ─── Store ───────────────────────────────────────────────────────

export const useProgressStore = create<ProgressState>((set, get) => ({
  completions: [],
  completionCounts: {},
  learnedWords: [],
  loaded: false,
  loading: false,
  currentStreak: 0,
  bestStreak: 0,

  loadProgress: async (userId: string) => {
    // Prevent duplicate loads
    if (get().loading) return;
    set({ loading: true });

    const [completions, counts, words] = await Promise.all([
      fetchCompletions(userId),
      fetchCompletionCounts(userId),
      fetchLearnedWords(userId),
    ]);

    set({
      completions,
      completionCounts: counts,
      learnedWords: words,
      loaded: true,
      loading: false,
    });
  },

  addCompletion: (completion) =>
    set((state) => {
      const slug = completion.topic_slug;
      return {
        completions: [completion, ...state.completions],
        completionCounts: {
          ...state.completionCounts,
          [slug]: (state.completionCounts[slug] ?? 0) + 1,
        },
      };
    }),

  updateWordStats: (wordEn, isCorrect) => {
    // Optimistic update — mutate the local word immediately
    set((state) => ({
      learnedWords: state.learnedWords.map((w) =>
        w.word_en === wordEn
          ? {
              ...w,
              times_seen: w.times_seen + 1,
              times_correct: w.times_correct + (isCorrect ? 1 : 0),
              last_seen_at: new Date().toISOString(),
            }
          : w
      ),
    }));

    // Fire-and-forget DB update (no await needed; errors logged in service)
    const word = get().learnedWords.find((w) => w.word_en === wordEn);
    if (word) {
      updateWordStatsInDb(word.user_id, wordEn, isCorrect);
    }
  },

  checkStreak: async (userId: string) => {
    const result = await updateStreak(userId);
    if (result) {
      set({
        currentStreak: result.newStreak,
        bestStreak: result.newBest,
      });
    }
  },

  reset: () =>
    set({
      completions: [],
      completionCounts: {},
      learnedWords: [],
      loaded: false,
      loading: false,
      currentStreak: 0,
      bestStreak: 0,
    }),
}));
