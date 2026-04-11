/**
 * Theme registry — central access point for all theme definitions.
 */

import type { ThemeTokens } from './types';
import type { ThemeId } from '@/types/theme';
import { princessTheme } from './princess';
import { gamingTheme } from './gaming';
import { kawaiiTheme } from './kawaii';

export type { ThemeTokens } from './types';

/**
 * Registry of all available themes, keyed by ThemeId.
 *
 * Sports and Space themes are defined in CSS (index.css) but
 * their TS token files haven't been created yet. When they are,
 * import them here the same way.
 */
export const themeRegistry: Partial<Record<ThemeId, ThemeTokens>> = {
  princess: princessTheme,
  gaming: gamingTheme,
  kawaii: kawaiiTheme,
};

/**
 * Returns the ThemeTokens for a given theme, falling back to kawaii.
 */
export function getThemeTokens(id: ThemeId): ThemeTokens {
  return themeRegistry[id] ?? kawaiiTheme;
}
