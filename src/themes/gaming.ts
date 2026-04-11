import type { ThemeTokens } from './types';

export const gamingTheme: ThemeTokens = {
  id: 'gaming',
  label: { he: 'גיימינג', en: 'Gaming' },
  isDark: true,

  colors: {
    primary: '#22d3ee',
    primaryHover: '#06b6d4',
    primaryLight: '#0c2d3e',
    secondary: '#a3e635',
    secondaryHover: '#84cc16',
    accent: '#f43f5e',
    accentHover: '#e11d48',

    bg: '#0f172a',
    surface: '#1e293b',
    surfaceHover: '#293548',
    surfaceElevated: '#334155',

    text: '#f1f5f9',
    textSecondary: '#94a3b8',
    textInverse: '#0f172a',
    textOnPrimary: '#0f172a',

    border: '#334155',
    borderFocus: '#22d3ee',
  },

  gradients: {
    main: 'linear-gradient(135deg, #22d3ee 0%, #a3e635 100%)',
    hero: 'linear-gradient(180deg, #0f172a 0%, #1a1a3e 100%)',
  },

  radius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
  },

  fonts: {
    primary: "'Rubik', 'Consolas', monospace",
    display: "'Orbitron', 'Rubik', monospace",
  },

  shadows: {
    glow: '0 0 30px rgba(34, 211, 238, 0.4)',
  },
};
