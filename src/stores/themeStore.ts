import { create } from 'zustand';
import type { ThemeId } from '@/types/theme';

interface ThemeState {
  /** Currently active theme */
  themeId: ThemeId;
  /** Set the active theme and apply it to the DOM */
  setTheme: (themeId: ThemeId) => void;
}

/**
 * Applies the theme by setting the data-theme attribute on <html>.
 * The CSS variables in index.css respond to this attribute.
 */
function applyThemeToDOM(themeId: ThemeId): void {
  document.documentElement.setAttribute('data-theme', themeId);
}

export const useThemeStore = create<ThemeState>((set) => ({
  themeId: 'kawaii',

  setTheme: (themeId) => {
    applyThemeToDOM(themeId);
    set({ themeId });
  },
}));

// Apply default theme immediately on module load
applyThemeToDOM('kawaii');
