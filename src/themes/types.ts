/**
 * Theme token structure.
 *
 * Each theme file exports a ThemeTokens object.
 * The CSS variables in index.css are the source of truth for runtime behavior
 * (via [data-theme] selectors). These TypeScript theme objects serve as:
 *
 * 1. A reference for the exact values each theme uses.
 * 2. A source for JS-side logic that needs token values (e.g. chart colors,
 *    canvas rendering, dynamic style generation that can't use CSS vars).
 * 3. A single place to edit when adding or modifying a theme.
 *
 * When you change a value here, also update the matching [data-theme]
 * block in index.css to keep them in sync.
 */

export interface ThemeTokens {
  id: string;
  label: { he: string; en: string };
  isDark: boolean;

  colors: {
    primary: string;
    primaryHover: string;
    primaryLight: string;
    secondary: string;
    secondaryHover: string;
    accent: string;
    accentHover: string;

    bg: string;
    surface: string;
    surfaceHover: string;
    surfaceElevated: string;

    text: string;
    textSecondary: string;
    textInverse: string;
    textOnPrimary: string;

    border: string;
    borderFocus: string;
  };

  gradients: {
    main: string;
    hero: string;
  };

  radius: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };

  fonts: {
    primary: string;
    display: string;
  };

  shadows: {
    glow: string;
  };
}
