export const THEME_IDS = ['princess', 'gaming', 'sports', 'space', 'kawaii'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeMeta {
  id: ThemeId;
  label_he: string;
  label_en: string;
  emoji: string;
  isDark: boolean;
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  princess: {
    id: 'princess',
    label_he: 'נסיכה',
    label_en: 'Princess',
    emoji: '👑',
    isDark: false,
  },
  gaming: {
    id: 'gaming',
    label_he: 'גיימינג',
    label_en: 'Gaming',
    emoji: '🎮',
    isDark: true,
  },
  sports: {
    id: 'sports',
    label_he: 'ספורט',
    label_en: 'Sports',
    emoji: '⚽',
    isDark: false,
  },
  space: {
    id: 'space',
    label_he: 'חלל',
    label_en: 'Space',
    emoji: '🚀',
    isDark: true,
  },
  kawaii: {
    id: 'kawaii',
    label_he: 'קוואיי',
    label_en: 'Kawaii',
    emoji: '🌸',
    isDark: false,
  },
};
