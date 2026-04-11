/**
 * Unit Tests — gamificationStore
 *
 * Tests the achievement engine:
 * - Loading achievements + merge with user unlocks
 * - Condition evaluation for all achievement slugs
 * - Celebration queue (pendingCelebrations)
 * - Specific scenario: 50 words → word_collector_50
 * - XP thresholds, streak milestones, perfect quiz
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGamificationStore } from '@/stores/gamificationStore';
import type { Achievement, UserAchievement } from '@/types/database';

// ─── Test Data ─────────────────────────────────────────────────

function makeAchievement(
  overrides: Partial<Achievement> & { slug: string; id: string }
): Achievement {
  return {
    title_he: '',
    title_en: '',
    description_he: '',
    description_en: '',
    icon_name: 'star',
    xp_reward: 10,
    condition_type: 'lessons_count',
    condition_value: {},
    whatsapp_message_he: null,
    whatsapp_message_en: null,
    sort_order: 0,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const achievementDefs: Achievement[] = [
  makeAchievement({ id: 'a1', slug: 'first_lesson' }),
  makeAchievement({ id: 'a2', slug: 'word_collector_50' }),
  makeAchievement({ id: 'a3', slug: 'perfect_quiz' }),
  makeAchievement({ id: 'a4', slug: 'streak_3' }),
  makeAchievement({ id: 'a5', slug: 'streak_7' }),
  makeAchievement({ id: 'a6', slug: 'streak_30' }),
  makeAchievement({ id: 'a7', slug: 'lessons_10' }),
  makeAchievement({ id: 'a8', slug: 'xp_500', condition_value: { value: 500 } }),
];

// ─── Mock Services ─────────────────────────────────────────────

const { mockFetchAchievements, mockFetchUserAchievements, mockUnlockAchievement } = vi.hoisted(() => ({
  mockFetchAchievements: vi.fn(),
  mockFetchUserAchievements: vi.fn(),
  mockUnlockAchievement: vi.fn(),
}));

vi.mock('@/services/supabase/gamification', () => ({
  fetchAchievements: mockFetchAchievements,
  fetchUserAchievements: mockFetchUserAchievements,
  unlockAchievement: mockUnlockAchievement,
}));

// ─── Tests ─────────────────────────────────────────────────────

describe('gamificationStore', () => {
  beforeEach(() => {
    useGamificationStore.getState().reset();
    vi.clearAllMocks();

    // Set default mock return values
    mockFetchAchievements.mockResolvedValue(achievementDefs);
    mockFetchUserAchievements.mockResolvedValue([]);
    mockUnlockAchievement.mockImplementation(
      (_userId: string, achievementId: string) =>
        Promise.resolve({
          id: `ua-${achievementId}`,
          user_id: 'user-1',
          achievement_id: achievementId,
          earned_at: new Date().toISOString(),
          whatsapp_shared: false,
          shared_at: null,
        } satisfies UserAchievement)
    );
  });

  // ── Loading & Merging ──────────────────────────────

  it('loads achievement definitions and merges with empty user state', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    const state = useGamificationStore.getState();
    expect(state.loaded).toBe(true);
    expect(state.achievements).toHaveLength(8);
    expect(state.achievements.every((a) => a.earned === false)).toBe(true);
  });

  it('marks previously earned achievements as earned', async () => {
    mockFetchUserAchievements.mockResolvedValueOnce([
      {
        id: 'ua-1',
        user_id: 'user-1',
        achievement_id: 'a1', // first_lesson
        earned_at: '2026-04-01T00:00:00Z',
        whatsapp_shared: false,
        shared_at: null,
      },
    ]);

    await useGamificationStore.getState().loadGamification('user-1');
    const firstLesson = useGamificationStore
      .getState()
      .achievements.find((a) => a.slug === 'first_lesson')!;

    expect(firstLesson.earned).toBe(true);
    expect(firstLesson.earnedAt).toBe('2026-04-01T00:00:00Z');
  });

  // ── Achievement Condition: first_lesson ────────────

  it('unlocks first_lesson when totalCompletions >= 1', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 1,
      totalWords: 0,
      latestScore: null,
      currentStreak: 0,
      totalXp: 0,
    });

    const state = useGamificationStore.getState();
    const firstLesson = state.achievements.find((a) => a.slug === 'first_lesson')!;
    expect(firstLesson.earned).toBe(true);
    expect(state.pendingCelebrations).toHaveLength(1);
    expect(state.pendingCelebrations[0].slug).toBe('first_lesson');
  });

  // ── Achievement Condition: word_collector_50 ───────

  it('unlocks word_collector_50 when totalWords >= 50', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 20,
      totalWords: 50,
      latestScore: null,
      currentStreak: 0,
      totalXp: 100,
    });

    const wordCollector = useGamificationStore
      .getState()
      .achievements.find((a) => a.slug === 'word_collector_50')!;
    expect(wordCollector.earned).toBe(true);
  });

  it('does NOT unlock word_collector_50 at 49 words', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 20,
      totalWords: 49,
      latestScore: null,
      currentStreak: 0,
      totalXp: 100,
    });

    const wordCollector = useGamificationStore
      .getState()
      .achievements.find((a) => a.slug === 'word_collector_50')!;
    expect(wordCollector.earned).toBe(false);
  });

  // ── Achievement Condition: perfect_quiz ────────────

  it('unlocks perfect_quiz when latestScore === 100', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 5,
      totalWords: 10,
      latestScore: 100,
      currentStreak: 1,
      totalXp: 50,
    });

    const pq = useGamificationStore
      .getState()
      .achievements.find((a) => a.slug === 'perfect_quiz')!;
    expect(pq.earned).toBe(true);
  });

  it('does NOT unlock perfect_quiz at score 99', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 5,
      totalWords: 10,
      latestScore: 99,
      currentStreak: 1,
      totalXp: 50,
    });

    const pq = useGamificationStore
      .getState()
      .achievements.find((a) => a.slug === 'perfect_quiz')!;
    expect(pq.earned).toBe(false);
  });

  // ── Achievement Condition: streak milestones ──────

  it('unlocks streak_3 but not streak_7 when streak is 3', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 3,
      totalWords: 5,
      latestScore: null,
      currentStreak: 3,
      totalXp: 30,
    });

    const s3 = useGamificationStore.getState().achievements.find((a) => a.slug === 'streak_3')!;
    const s7 = useGamificationStore.getState().achievements.find((a) => a.slug === 'streak_7')!;

    expect(s3.earned).toBe(true);
    expect(s7.earned).toBe(false);
  });

  it('unlocks streak_7 and streak_3 together at streak 7', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 7,
      totalWords: 10,
      latestScore: null,
      currentStreak: 7,
      totalXp: 70,
    });

    const s3 = useGamificationStore.getState().achievements.find((a) => a.slug === 'streak_3')!;
    const s7 = useGamificationStore.getState().achievements.find((a) => a.slug === 'streak_7')!;

    expect(s3.earned).toBe(true);
    expect(s7.earned).toBe(true);
  });

  // ── Achievement Condition: lessons_10 ──────────────

  it('unlocks lessons_10 at exactly 10 completions', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 10,
      totalWords: 20,
      latestScore: null,
      currentStreak: 2,
      totalXp: 100,
    });

    const l10 = useGamificationStore.getState().achievements.find((a) => a.slug === 'lessons_10')!;
    expect(l10.earned).toBe(true);
  });

  // ── Achievement Condition: xp_500 ─────────────────

  it('unlocks xp_500 when totalXp >= 500', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 30,
      totalWords: 80,
      latestScore: null,
      currentStreak: 5,
      totalXp: 500,
    });

    const xp = useGamificationStore.getState().achievements.find((a) => a.slug === 'xp_500')!;
    expect(xp.earned).toBe(true);
  });

  // ── Celebration Queue ─────────────────────────────

  it('queues multiple celebrations and dismisses one at a time', async () => {
    await useGamificationStore.getState().loadGamification('user-1');

    // Trigger multiple achievements at once
    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 10,
      totalWords: 50,
      latestScore: 100,
      currentStreak: 7,
      totalXp: 500,
    });

    const celebrations = useGamificationStore.getState().pendingCelebrations;
    // Should have unlocked: first_lesson, word_collector_50, perfect_quiz,
    // streak_3, streak_7, lessons_10, xp_500 (7 achievements)
    expect(celebrations.length).toBeGreaterThanOrEqual(7);

    // Dismiss one
    useGamificationStore.getState().dismissCelebration();
    expect(useGamificationStore.getState().pendingCelebrations.length).toBe(
      celebrations.length - 1
    );
  });

  // ── Skips already earned ──────────────────────────

  it('does NOT re-unlock an already earned achievement', async () => {
    // Simulate first_lesson already earned
    mockFetchUserAchievements.mockResolvedValueOnce([
      {
        id: 'ua-a1',
        user_id: 'user-1',
        achievement_id: 'a1',
        earned_at: '2026-04-01T00:00:00Z',
        whatsapp_shared: false,
        shared_at: null,
      },
    ]);

    await useGamificationStore.getState().loadGamification('user-1');

    await useGamificationStore.getState().checkAchievements('user-1', {
      totalCompletions: 1,
      totalWords: 0,
      latestScore: null,
      currentStreak: 0,
      totalXp: 0,
    });

    // unlockAchievement should NOT have been called for a1
    expect(mockUnlockAchievement).not.toHaveBeenCalledWith('user-1', 'a1');
    expect(useGamificationStore.getState().pendingCelebrations).toHaveLength(0);
  });

  // ── Reset ─────────────────────────────────────────

  it('resets all state on logout', async () => {
    await useGamificationStore.getState().loadGamification('user-1');
    useGamificationStore.getState().reset();

    const state = useGamificationStore.getState();
    expect(state.achievements).toEqual([]);
    expect(state.pendingCelebrations).toEqual([]);
    expect(state.loaded).toBe(false);
  });
});
