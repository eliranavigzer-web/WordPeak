export const CEFR_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CEFRLevel = (typeof CEFR_LEVELS)[number];

export const LESSON_TYPES = [
  'vocabulary',
  'grammar',
  'story',
  'game',
  'quiz',
  'video',
  'conversation',
] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export const PROGRESS_STATUSES = ['not_started', 'in_progress', 'completed'] as const;
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number];

export interface CEFRLevelInfo {
  level: CEFRLevel;
  label_en: string;
  label_he: string;
  description_en: string;
  description_he: string;
  color: string;
}

export const CEFR_LEVEL_INFO: Record<CEFRLevel, CEFRLevelInfo> = {
  A0: {
    level: 'A0',
    label_en: 'Absolute Beginner',
    label_he: 'מתחיל מוחלט',
    description_en: 'No English knowledge at all',
    description_he: 'ללא ידע באנגלית',
    color: '#ef4444',
  },
  A1: {
    level: 'A1',
    label_en: 'Beginner',
    label_he: 'מתחיל',
    description_en: 'Basic words and simple phrases',
    description_he: 'מילים בסיסיות וביטויים פשוטים',
    color: '#f97316',
  },
  A2: {
    level: 'A2',
    label_en: 'Elementary',
    label_he: 'בסיסי',
    description_en: 'Simple sentences on familiar topics',
    description_he: 'משפטים פשוטים בנושאים מוכרים',
    color: '#eab308',
  },
  B1: {
    level: 'B1',
    label_en: 'Intermediate',
    label_he: 'בינוני',
    description_en: 'Can handle most travel situations',
    description_he: 'מסוגל להתמודד ברוב מצבי טיול',
    color: '#22c55e',
  },
  B2: {
    level: 'B2',
    label_en: 'Upper Intermediate',
    label_he: 'בינוני-מתקדם',
    description_en: 'Fluent interaction without strain',
    description_he: 'שיחה שוטפת ללא מאמץ',
    color: '#3b82f6',
  },
  C1: {
    level: 'C1',
    label_en: 'Advanced',
    label_he: 'מתקדם',
    description_en: 'Complex, nuanced expression',
    description_he: 'ביטוי מורכב ומדויק',
    color: '#8b5cf6',
  },
  C2: {
    level: 'C2',
    label_en: 'Proficient',
    label_he: 'שליטה מלאה',
    description_en: 'Near-native mastery',
    description_he: 'שליטה כמעט כשפת אם',
    color: '#a855f7',
  },
};
