import type { ThemeTokens } from './types';

/**
 * Kawaii is the default theme. Its values match the :root CSS variables.
 */
export const kawaiiTheme: ThemeTokens = {
  id: 'kawaii',
  label: { he: 'קוואיי', en: 'Kawaii' },
  isDark: false,

  colors: {
    primary: '#f472b6',
    primaryHover: '#ec4899',
    primaryLight: '#fce7f3',
    secondary: '#a78bfa',
    secondaryHover: '#8b5cf6',
    accent: '#34d399',
    accentHover: '#10b981',

    bg: '#fffbfe',
    surface: '#ffffff',
    surfaceHover: '#fdf2f8',
    surfaceElevated: '#ffffff',

    text: '#1f2937',
    textSecondary: '#6b7280',
    textInverse: '#ffffff',
    textOnPrimary: '#ffffff',

    border: '#e5e7eb',
    borderFocus: '#f472b6',
  },

  gradients: {
    main: 'linear-gradient(135deg, #f472b6 0%, #a78bfa 100%)',
    hero: 'linear-gradient(180deg, #fce7f3 0%, #ede9fe 100%)',
  },

  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
  },

  fonts: {
    primary: "'Rubik', 'Segoe UI', system-ui, sans-serif",
    display: "'Fredoka', 'Rubik', sans-serif",
  },

  shadows: {
    glow: '0 0 20px rgba(244, 114, 182, 0.3)',
  },
};
