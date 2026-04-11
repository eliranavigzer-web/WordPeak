/**
 * Unit Tests — progressStore
 *
 * Tests the Zustand store logic for:
 * - Loading progress data from Supabase
 * - Adding completions optimistically
 * - Updating word stats optimistically
 * - Checking streak (delegates to DB function)
 * - Resetting state on logout
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useProgressStore } from '@/stores/progressStore';
import type { LessonCompletion, LearnedWord } from '@/types/database';

// ─── Mock the service layer ────────────────────────────────────

const mockCompletions: LessonCompletion[] = [
  {
    id: 'c1',
    user_id: 'user-1',
    topic_slug: 'animals',
    activity_type: 'quiz',
    score: 80,
    xp_earned: 25,
    duration_secs: 120,
    answers_json: null,
    content_snapshot: null,
    created_at: '2026-04-10T10:00:00Z',
  },
  {
    id: 'c2',
    user_id: 'user-1',
    topic_slug: 'animals',
    activity_type: 'matching',
    score: 100,
    xp_earned: 30,
    duration_secs: 90,
    answers_json: null,
    content_snapshot: null,
    created_at: '2026-04-10T11:00:00Z',
  },
];

const mockWords: LearnedWord[] = [
  {
    id: 'w1',
    user_id: 'user-1',
    word_en: 'cat',
    word_he: 'חתול',
    source_topic: 'animals',
    times_seen: 3,
    times_correct: 2,
    last_seen_at: '2026-04-10T10:00:00Z',
    created_at: '2026-04-09T10:00:00Z',
  },
  {
    id: 'w2',
    user_id: 'user-1',
    word_en: 'dog',
    word_he: 'כלב',
    source_topic: 'animals',
    times_seen: 5,
    times_correct: 4,
    last_seen_at: '2026-04-10T10:00:00Z',
    created_at: '2026-04-09T10:00:00Z',
  },
];

const { mockFetchCompletions, mockFetchCounts, mockFetchWords, mockUpdateWordStats, mockUpdateStreak } = vi.hoisted(() => ({
  mockFetchCompletions: vi.fn(),
  mockFetchCounts: vi.fn(),
  mockFetchWords: vi.fn(),
  mockUpdateWordStats: vi.fn(),
  mockUpdateStreak: vi.fn(),
}));

vi.mock('@/services/supabase/progress', () => ({
  fetchCompletions: mockFetchCompletions,
  fetchCompletionCounts: mockFetchCounts,
  fetchLearnedWords: mockFetchWords,
  updateWordStatsInDb: mockUpdateWordStats,
}));

vi.mock('@/services/supabase/gamification', () => ({
  updateStreak: mockUpdateStreak,
}));

// ─── Tests ─────────────────────────────────────────────────────

describe('progressStore', () => {
  beforeEach(() => {
    // Reset the store between tests
    useProgressStore.getState().reset();
    vi.clearAllMocks();

    // Set default mock return values
    mockFetchCompletions.mockResolvedValue(mockCompletions);
    mockFetchCounts.mockResolvedValue({ animals: 2 });
    mockFetchWords.mockResolvedValue(mockWords);
    mockUpdateWordStats.mockResolvedValue(undefined);
    mockUpdateStreak.mockResolvedValue({ newStreak: 3, newBest: 5 });
  });

  // ── loadProgress ──────────────────────────────────

  it('loads completions, counts, and words from Supabase', async () => {
    await useProgressStore.getState().loadProgress('user-1');

    const state = useProgressStore.getState();
    expect(state.loaded).toBe(true);
    expect(state.loading).toBe(false);
    expect(state.completions).toHaveLength(2);
    expect(state.completionCounts).toEqual({ animals: 2 });
    expect(state.learnedWords).toHaveLength(2);
  });

  it('prevents duplicate concurrent loads', async () => {
    // Fire two loads in parallel
    const p1 = useProgressStore.getState().loadProgress('user-1');
    const p2 = useProgressStore.getState().loadProgress('user-1');
    await Promise.all([p1, p2]);

    // fetchCompletions should have been called only once
    expect(mockFetchCompletions).toHaveBeenCalledTimes(1);
  });

  // ── addCompletion ─────────────────────────────────

  it('adds a completion optimistically and increments topic count', () => {
    const store = useProgressStore.getState();

    // Seed some initial data
    useProgressStore.setState({
      completions: [],
      completionCounts: { animals: 2 },
    });

    const newCompletion: LessonCompletion = {
      id: 'c3',
      user_id: 'user-1',
      topic_slug: 'animals',
      activity_type: 'quiz',
      score: 90,
      xp_earned: 25,
      duration_secs: 100,
      answers_json: null,
      content_snapshot: null,
      created_at: '2026-04-11T10:00:00Z',
    };

    useProgressStore.getState().addCompletion(newCompletion);
    const updated = useProgressStore.getState();

    expect(updated.completions[0]).toEqual(newCompletion);
    expect(updated.completionCounts.animals).toBe(3);
  });

  it('initializes count for a new topic slug', () => {
    useProgressStore.setState({ completions: [], completionCounts: {} });

    useProgressStore.getState().addCompletion({
      id: 'c-new',
      user_id: 'user-1',
      topic_slug: 'food',
      activity_type: 'matching',
      score: 100,
      xp_earned: 30,
      duration_secs: 80,
      answers_json: null,
      content_snapshot: null,
      created_at: '2026-04-11T12:00:00Z',
    });

    expect(useProgressStore.getState().completionCounts.food).toBe(1);
  });

  // ── updateWordStats ───────────────────────────────

  it('increments times_seen and times_correct for a correct answer', () => {
    useProgressStore.setState({ learnedWords: [...mockWords] });

    useProgressStore.getState().updateWordStats('cat', true);
    const word = useProgressStore.getState().learnedWords.find((w) => w.word_en === 'cat')!;

    expect(word.times_seen).toBe(4); // was 3
    expect(word.times_correct).toBe(3); // was 2
  });

  it('increments times_seen but NOT times_correct for a wrong answer', () => {
    useProgressStore.setState({ learnedWords: [...mockWords] });

    useProgressStore.getState().updateWordStats('dog', false);
    const word = useProgressStore.getState().learnedWords.find((w) => w.word_en === 'dog')!;

    expect(word.times_seen).toBe(6); // was 5
    expect(word.times_correct).toBe(4); // stays 4
  });

  it('does not mutate words that are not the target', () => {
    useProgressStore.setState({ learnedWords: [...mockWords] });

    useProgressStore.getState().updateWordStats('cat', true);
    const dog = useProgressStore.getState().learnedWords.find((w) => w.word_en === 'dog')!;

    expect(dog.times_seen).toBe(5); // unchanged
  });

  // ── checkStreak ───────────────────────────────────

  it('updates currentStreak and bestStreak from the DB function result', async () => {
    await useProgressStore.getState().checkStreak('user-1');
    const state = useProgressStore.getState();

    expect(state.currentStreak).toBe(3);
    expect(state.bestStreak).toBe(5);
  });

  it('does not crash if updateStreak returns null', async () => {
    mockUpdateStreak.mockResolvedValueOnce(null);

    await useProgressStore.getState().checkStreak('user-1');
    const state = useProgressStore.getState();

    // Should remain at defaults (0)
    expect(state.currentStreak).toBe(0);
    expect(state.bestStreak).toBe(0);
  });

  // ── reset ─────────────────────────────────────────

  it('resets all state to defaults', async () => {
    await useProgressStore.getState().loadProgress('user-1');
    useProgressStore.getState().reset();

    const state = useProgressStore.getState();
    expect(state.completions).toEqual([]);
    expect(state.completionCounts).toEqual({});
    expect(state.learnedWords).toEqual([]);
    expect(state.loaded).toBe(false);
    expect(state.currentStreak).toBe(0);
    expect(state.bestStreak).toBe(0);
  });
});
