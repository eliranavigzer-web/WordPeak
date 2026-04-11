/**
 * Gamification Store — achievement engine & celebration state.
 *
 * Loaded on login alongside progress data. After each activity
 * completion, `checkAchievements` is called to evaluate whether
 * any milestones have been reached.
 *
 * When an achievement is newly unlocked, it's pushed into the
 * `pendingCelebration` queue. The UI layer (ConfettiOverlay +
 * AchievementPopup) reads from this queue and clears it after
 * the animation plays.
 */

import { create } from 'zustand';
import type { Achievement, UserAchievement } from '@/types/database';
import {
  fetchAchievements,
  fetchUserAchievements,
  unlockAchievement,
} from '@/services/supabase/gamification';

// ─── Types ──────────────────────────────────────────────────────

export interface AchievementWithStatus extends Achievement {
  earned: boolean;
  earnedAt: string | null;
  userAchievementId: string | null;
  whatsappShared: boolean;
}

interface CheckContext {
  totalCompletions: number;
  totalWords: number;
  latestScore: number | null;
  currentStreak: number;
  totalXp: number;
}

// ─── State ──────────────────────────────────────────────────────

interface GamificationState {
  /** All achievement definitions with user unlock status. */
  achievements: AchievementWithStatus[];
  /** Queue of newly unlocked achievements to celebrate. */
  pendingCelebrations: AchievementWithStatus[];
  /** Whether data has been loaded from Supabase. */
  loaded: boolean;

  // ── Actions ───────────────────────────────────────
  loadGamification: (userId: string) => Promise<void>;
  checkAchievements: (userId: string, ctx: CheckContext) => Promise<void>;
  /** Dequeue the next celebration (called after animation). */
  dismissCelebration: () => void;
  reset: () => void;
}

// ─── Helpers ────────────────────────────────────────────────────

function mergeAchievements(
  definitions: Achievement[],
  userAchievements: UserAchievement[]
): AchievementWithStatus[] {
  const earnedMap = new Map(
    userAchievements.map((ua) => [ua.achievement_id, ua])
  );

  return definitions.map((a) => {
    const ua = earnedMap.get(a.id);
    return {
      ...a,
      earned: !!ua,
      earnedAt: ua?.earned_at ?? null,
      userAchievementId: ua?.id ?? null,
      whatsappShared: ua?.whatsapp_shared ?? false,
    };
  });
}

/**
 * Evaluate whether a single achievement's condition is met.
 */
function isConditionMet(a: Achievement, ctx: CheckContext): boolean {
  const val = a.condition_value as Record<string, unknown>;

  switch (a.slug) {
    // First lesson
    case 'first_lesson':
      return ctx.totalCompletions >= 1;

    // 50 words in vault
    case 'word_collector_50':
      return ctx.totalWords >= 50;

    // Perfect quiz score
    case 'perfect_quiz':
      return ctx.latestScore === 100;

    // Streak milestones
    case 'streak_3':
      return ctx.currentStreak >= 3;
    case 'streak_7':
      return ctx.currentStreak >= 7;
    case 'streak_30':
      return ctx.currentStreak >= 30;

    // 10 lessons
    case 'lessons_10':
      return ctx.totalCompletions >= 10;

    // XP threshold
    case 'xp_500':
      return ctx.totalXp >= ((val.value as number) ?? 500);

    default:
      return false;
  }
}

// ─── Store ──────────────────────────────────────────────────────

export const useGamificationStore = create<GamificationState>((set, get) => ({
  achievements: [],
  pendingCelebrations: [],
  loaded: false,

  loadGamification: async (userId: string) => {
    const [definitions, userAchievements] = await Promise.all([
      fetchAchievements(),
      fetchUserAchievements(userId),
    ]);

    set({
      achievements: mergeAchievements(definitions, userAchievements),
      loaded: true,
    });
  },

  checkAchievements: async (userId: string, ctx: CheckContext) => {
    const { achievements } = get();
    const newlyUnlocked: AchievementWithStatus[] = [];

    for (const a of achievements) {
      // Skip already earned
      if (a.earned) continue;

      if (isConditionMet(a, ctx)) {
        // Persist to Supabase
        const ua = await unlockAchievement(userId, a.id);
        if (ua) {
          const unlocked: AchievementWithStatus = {
            ...a,
            earned: true,
            earnedAt: ua.earned_at,
            userAchievementId: ua.id,
            whatsappShared: false,
          };
          newlyUnlocked.push(unlocked);
        }
      }
    }

    if (newlyUnlocked.length > 0) {
      set((state) => ({
        // Update the main list
        achievements: state.achievements.map((a) => {
          const unlocked = newlyUnlocked.find((u) => u.id === a.id);
          return unlocked ?? a;
        }),
        // Add to celebration queue
        pendingCelebrations: [
          ...state.pendingCelebrations,
          ...newlyUnlocked,
        ],
      }));
    }
  },

  dismissCelebration: () =>
    set((state) => ({
      pendingCelebrations: state.pendingCelebrations.slice(1),
    })),

  reset: () =>
    set({
      achievements: [],
      pendingCelebrations: [],
      loaded: false,
    }),
}));
