/**
 * CEFR Level constants & utility functions.
 *
 * The raw type definitions live in @/types/learning.ts.
 * This file adds XP thresholds, ordering helpers, and
 * everything the app needs to reason about level progression.
 */

import { CEFR_LEVELS, CEFR_LEVEL_INFO, type CEFRLevel } from '@/types/learning';

// Re-export for convenience so consumers only need one import
export { CEFR_LEVELS, CEFR_LEVEL_INFO };
export type { CEFRLevel };

/**
 * Cumulative XP thresholds required to reach each level.
 * A user at 0 XP starts at A0. Reaching 200 XP moves them to A1, etc.
 */
export const LEVEL_XP_THRESHOLDS: Record<CEFRLevel, number> = {
  A0: 0,
  A1: 200,
  A2: 600,
  B1: 1_500,
  B2: 3_500,
  C1: 7_000,
  C2: 12_000,
};

/**
 * Numeric index of each level for ordering and comparison.
 */
const LEVEL_INDEX: Record<CEFRLevel, number> = {
  A0: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

/** Returns the 0-based numeric index of a CEFR level. */
export function levelToIndex(level: CEFRLevel): number {
  return LEVEL_INDEX[level];
}

/** Returns the CEFR level for a given index (clamped to valid range). */
export function indexToLevel(index: number): CEFRLevel {
  const clamped = Math.max(0, Math.min(index, CEFR_LEVELS.length - 1));
  return CEFR_LEVELS[clamped];
}

/** Returns the next CEFR level, or the same level if already at C2. */
export function getNextLevel(level: CEFRLevel): CEFRLevel {
  return indexToLevel(LEVEL_INDEX[level] + 1);
}

/** Returns the previous CEFR level, or the same level if already at A0. */
export function getPreviousLevel(level: CEFRLevel): CEFRLevel {
  return indexToLevel(LEVEL_INDEX[level] - 1);
}

/** True if `a` is strictly above `b` in the CEFR scale. */
export function isAboveLevel(a: CEFRLevel, b: CEFRLevel): boolean {
  return LEVEL_INDEX[a] > LEVEL_INDEX[b];
}

/** True if `a` is at or above `b`. */
export function isAtOrAboveLevel(a: CEFRLevel, b: CEFRLevel): boolean {
  return LEVEL_INDEX[a] >= LEVEL_INDEX[b];
}

/**
 * Given a total XP amount, returns the CEFR level the user should be at.
 * Walks the thresholds from highest to lowest.
 */
export function levelFromXP(totalXP: number): CEFRLevel {
  for (let i = CEFR_LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVEL_XP_THRESHOLDS[CEFR_LEVELS[i]]) {
      return CEFR_LEVELS[i];
    }
  }
  return 'A0';
}

/**
 * Returns XP needed to reach the next level from the current one.
 * Returns 0 if the user is at C2 (max level).
 */
export function xpToNextLevel(currentLevel: CEFRLevel): number {
  const next = getNextLevel(currentLevel);
  if (next === currentLevel) return 0; // already at C2
  return LEVEL_XP_THRESHOLDS[next] - LEVEL_XP_THRESHOLDS[currentLevel];
}

/**
 * Returns progress (0–1) within the current level band based on total XP.
 */
export function levelProgress(totalXP: number): number {
  const current = levelFromXP(totalXP);
  const next = getNextLevel(current);
  if (next === current) return 1; // C2 → always full

  const bandStart = LEVEL_XP_THRESHOLDS[current];
  const bandEnd = LEVEL_XP_THRESHOLDS[next];
  return Math.min(1, (totalXP - bandStart) / (bandEnd - bandStart));
}

/**
 * Returns the localized label for a level (he or en).
 */
export function getLevelLabel(level: CEFRLevel, lang: 'he' | 'en'): string {
  const info = CEFR_LEVEL_INFO[level];
  return lang === 'he' ? info.label_he : info.label_en;
}
