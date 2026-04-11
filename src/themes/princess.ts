import type { ThemeTokens } from './types';

export const princessTheme: ThemeTokens = {
  id: 'princess',
  label: { he: 'נסיכה', en: 'Princess' },
  isDark: false,

  colors: {
    primary: '#e879a8',
    primaryHover: '#db5a93',
    primaryLight: '#fdf2f8',
    secondary: '#c084fc',
    secondaryHover: '#a855f7',
    accent: '#fbbf24',
    accentHover: '#f59e0b',

    bg: '#fdf8fc',
    surface: '#ffffff',
    surfaceHover: '#fdf2f8',
    surfaceElevated: '#fffbfe',

    text: '#4a1942',
    textSecondary: '#9d6b9e',
    textInverse: '#ffffff',
    textOnPrimary: '#ffffff',

    border: '#f3d1e7',
    borderFocus: '#e879a8',
  },

  gradients: {
    main: 'linear-gradient(135deg, #e879a8 0%, #c084fc 50%, #fbbf24 100%)',
    hero: 'linear-gradient(180deg, #fdf2f8 0%, #f5f3ff 50%, #fffbeb 100%)',
  },

  radius: {
    sm: '0.75rem',
    md: '1rem',
    lg: '1.25rem',
    xl: '2rem',
  },

  fonts: {
    primary: "'Rubik', 'Segoe UI', system-ui, sans-serif",
    display: "'Fredoka', 'Comic Sans MS', cursive",
  },

  shadows: {
    glow: '0 0 25px rgba(232, 121, 168, 0.35)',
  },
};
