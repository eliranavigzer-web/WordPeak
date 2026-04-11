/**
 * Learning Topics — the heart of what users study.
 *
 * Each topic targets a real-world scenario that a 13-year-old
 * Israeli teenager would find engaging and relevant.
 *
 * `icon` is a Lucide icon name (PascalCase) that the UI resolves
 * dynamically via a lookup map.
 *
 * `min_level` / `max_level` define the CEFR range in which the
 * topic is visible and playable for a given user.
 */

import type { CEFRLevel } from '@/types/learning';

export interface Topic {
  id: string;
  slug: string;
  title_he: string;
  title_en: string;
  description_he: string;
  description_en: string;
  /** Lucide icon name — must match a key in the icon lookup map. */
  icon: string;
  min_level: CEFRLevel;
  max_level: CEFRLevel;
  /** Emoji shown alongside the icon for extra visual flair. */
  emoji: string;
  /** Estimated minutes to complete all lessons in this topic. */
  estimated_minutes: number;
  /** Total lessons available within this topic. */
  total_lessons: number;
}

export const topics: Topic[] = [
  // ─── A0–A2: Beginner-friendly everyday topics ──────────────────
  {
    id: 'topic-01',
    slug: 'tiktok-social-media',
    title_he: 'טיקטוק ורשתות חברתיות',
    title_en: 'TikTok & Social Media',
    description_he: 'סלנג אינטרנטי, כתיבת קפשנים, ותגובות באנגלית',
    description_en: 'Internet slang, writing captions, and commenting in English',
    icon: 'Smartphone',
    emoji: '📱',
    min_level: 'A0',
    max_level: 'B2',
    estimated_minutes: 45,
    total_lessons: 8,
  },
  {
    id: 'topic-02',
    slug: 'summer-vacation-beach',
    title_he: 'חופשת קיץ וחוף הים',
    title_en: 'Summer Vacation & Beach',
    description_he: 'אריזת מזוודה, שדה תעופה, מלון וחופים חמים',
    description_en: 'Packing, airports, hotels, and warm beaches',
    icon: 'Palmtree',
    emoji: '🏖️',
    min_level: 'A0',
    max_level: 'B1',
    estimated_minutes: 40,
    total_lessons: 7,
  },
  {
    id: 'topic-03',
    slug: 'restaurant-food',
    title_he: 'מסעדה ואוכל',
    title_en: 'Restaurant & Food',
    description_he: 'הזמנה, תלונות, תשלום ושיחות על אוכל',
    description_en: 'Ordering, complaining, paying, and food talk',
    icon: 'UtensilsCrossed',
    emoji: '🍔',
    min_level: 'A0',
    max_level: 'B2',
    estimated_minutes: 50,
    total_lessons: 9,
  },
  {
    id: 'topic-04',
    slug: 'shopping-fashion',
    title_he: 'קניות ואופנה',
    title_en: 'Shopping & Fashion',
    description_he: 'מידות, מדידה, הנחות ותיאור בגדים',
    description_en: 'Sizes, trying on clothes, sales, and describing outfits',
    icon: 'ShoppingBag',
    emoji: '🛍️',
    min_level: 'A0',
    max_level: 'B1',
    estimated_minutes: 35,
    total_lessons: 6,
  },
  {
    id: 'topic-05',
    slug: 'gaming-esports',
    title_he: 'גיימינג ו-eSports',
    title_en: 'Gaming & eSports',
    description_he: 'צ\'אט בגיימינג, קריאות קבוצתיות, ושיחה על משחקים',
    description_en: 'In-game chat, team callouts, and talking about games',
    icon: 'Gamepad2',
    emoji: '🎮',
    min_level: 'A1',
    max_level: 'B2',
    estimated_minutes: 45,
    total_lessons: 8,
  },
  {
    id: 'topic-06',
    slug: 'music-concerts',
    title_he: 'מוזיקה והופעות',
    title_en: 'Music & Concerts',
    description_he: 'דיבור על שירים, אמנים, והזמנת כרטיסים',
    description_en: 'Talking about songs, artists, and booking tickets',
    icon: 'Music',
    emoji: '🎵',
    min_level: 'A1',
    max_level: 'B2',
    estimated_minutes: 40,
    total_lessons: 7,
  },
  {
    id: 'topic-07',
    slug: 'school-homework',
    title_he: 'בית ספר ושיעורי בית',
    title_en: 'School & Homework',
    description_he: 'שיעורים, מבחנים, פרזנטציות ושיחות עם מורים',
    description_en: 'Classes, exams, presentations, and talking to teachers',
    icon: 'GraduationCap',
    emoji: '📚',
    min_level: 'A0',
    max_level: 'B1',
    estimated_minutes: 45,
    total_lessons: 8,
  },
  {
    id: 'topic-08',
    slug: 'movies-netflix',
    title_he: 'סרטים ונטפליקס',
    title_en: 'Movies & Netflix',
    description_he: 'המלצות, ביקורות, תיאור עלילה בלי ספוילרים',
    description_en: 'Recommendations, reviews, and no-spoiler plot descriptions',
    icon: 'Clapperboard',
    emoji: '🎬',
    min_level: 'A1',
    max_level: 'B2',
    estimated_minutes: 40,
    total_lessons: 7,
  },

  // ─── A2–B2: Intermediate real-world situations ─────────────────
  {
    id: 'topic-09',
    slug: 'making-friends',
    title_he: 'להכיר חברים חדשים',
    title_en: 'Making New Friends',
    description_he: 'הצגה עצמית, שיחת חולין, הזמנות והצעות',
    description_en: 'Introductions, small talk, invitations, and suggestions',
    icon: 'Users',
    emoji: '🤝',
    min_level: 'A2',
    max_level: 'B2',
    estimated_minutes: 50,
    total_lessons: 9,
  },
  {
    id: 'topic-10',
    slug: 'sports-fitness',
    title_he: 'ספורט וכושר',
    title_en: 'Sports & Fitness',
    description_he: 'דיבור על ספורט, חדר כושר, תחרויות ותוצאות',
    description_en: 'Discussing sports, gym, competitions, and scores',
    icon: 'Dumbbell',
    emoji: '⚽',
    min_level: 'A1',
    max_level: 'B2',
    estimated_minutes: 40,
    total_lessons: 7,
  },
  {
    id: 'topic-11',
    slug: 'youtube-content-creation',
    title_he: 'יוטיוב ויצירת תוכן',
    title_en: 'YouTube & Content Creation',
    description_he: 'כתיבת סקריפט, עריכה, תגובות ו-SEO בסיסי',
    description_en: 'Scripting, editing lingo, comments, and basic SEO',
    icon: 'Video',
    emoji: '▶️',
    min_level: 'A2',
    max_level: 'C1',
    estimated_minutes: 50,
    total_lessons: 9,
  },
  {
    id: 'topic-12',
    slug: 'travel-adventure',
    title_he: 'טיולים והרפתקאות',
    title_en: 'Travel & Adventure',
    description_he: 'הזמנת טיסות, ניווט בערים, ופתרון בעיות בדרך',
    description_en: 'Booking flights, navigating cities, and solving problems on the go',
    icon: 'Plane',
    emoji: '✈️',
    min_level: 'A2',
    max_level: 'B2',
    estimated_minutes: 55,
    total_lessons: 10,
  },

  // ─── B1–C2: Advanced & professional ────────────────────────────
  {
    id: 'topic-13',
    slug: 'job-interview',
    title_he: 'ראיון עבודה',
    title_en: 'Job Interview',
    description_he: 'קורות חיים, שאלות נפוצות, ומשא ומתן על שכר',
    description_en: 'Resumes, common questions, and salary negotiation',
    icon: 'Briefcase',
    emoji: '💼',
    min_level: 'B1',
    max_level: 'C2',
    estimated_minutes: 55,
    total_lessons: 10,
  },
  {
    id: 'topic-14',
    slug: 'tech-startups',
    title_he: 'טכנולוגיה וסטארטאפים',
    title_en: 'Tech & Startups',
    description_he: 'מונחים טכניים, פיצ\'ים, ושיחות על מוצרים דיגיטליים',
    description_en: 'Tech terms, pitching ideas, and talking about digital products',
    icon: 'Rocket',
    emoji: '🚀',
    min_level: 'B1',
    max_level: 'C2',
    estimated_minutes: 50,
    total_lessons: 9,
  },
  {
    id: 'topic-15',
    slug: 'memes-internet-culture',
    title_he: 'מימס ותרבות אינטרנט',
    title_en: 'Memes & Internet Culture',
    description_he: 'הומור אינטרנטי, קיצורים, ופרשנות תרבותית',
    description_en: 'Internet humor, abbreviations, and cultural commentary',
    icon: 'Laugh',
    emoji: '😂',
    min_level: 'A2',
    max_level: 'C1',
    estimated_minutes: 35,
    total_lessons: 6,
  },
  {
    id: 'topic-16',
    slug: 'health-doctor',
    title_he: 'בריאות וביקור אצל רופא',
    title_en: 'Health & Doctor Visits',
    description_he: 'תיאור תסמינים, בית מרקחת, ושיחה עם רופא',
    description_en: 'Describing symptoms, pharmacy visits, and talking to a doctor',
    icon: 'Heart',
    emoji: '🏥',
    min_level: 'A2',
    max_level: 'B2',
    estimated_minutes: 40,
    total_lessons: 7,
  },
];
