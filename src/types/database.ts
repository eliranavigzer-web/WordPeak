/**
 * Supabase Database Types
 *
 * These types mirror the Supabase schema. In production, you'd generate
 * these automatically with `supabase gen types typescript`.
 * For now, we define them manually to match our migration.
 */

import type { CEFRLevel, LessonType, ProgressStatus } from './learning';
import type { ThemeId } from './theme';

export type UILanguage = 'he' | 'en';

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  age: number | null;
  ui_language: UILanguage;
  selected_theme: ThemeId;
  current_level: CEFRLevel;
  total_xp: number;
  streak_days: number;
  longest_streak: number;
  last_active_at: string;
  onboarding_done: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlacementTest {
  id: string;
  user_id: string;
  started_at: string;
  completed_at: string | null;
  answers: PlacementAnswer[];
  total_questions: number;
  correct_answers: number;
  assigned_level: CEFRLevel | null;
  is_retake: boolean;
  created_at: string;
}

export interface PlacementAnswer {
  questionId: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeSpentMs: number;
}

export interface LearningTopic {
  id: string;
  slug: string;
  title_he: string;
  title_en: string;
  description_he: string | null;
  description_en: string | null;
  icon_name: string;
  cover_image_url: string | null;
  min_level: CEFRLevel;
  max_level: CEFRLevel;
  sort_order: number;
  is_active: boolean;
  total_lessons: number;
  estimated_minutes: number | null;
  created_at: string;
}

export interface Lesson {
  id: string;
  topic_id: string;
  level: CEFRLevel;
  lesson_type: LessonType;
  title_he: string;
  title_en: string;
  description_he: string | null;
  description_en: string | null;
  content_static: Record<string, unknown> | null;
  ai_prompt_template: string | null;
  is_ai_generated: boolean;
  duration_minutes: number;
  xp_reward: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface UserProgress {
  id: string;
  user_id: string;
  topic_id: string;
  lesson_id: string;
  status: ProgressStatus;
  score: number | null;
  best_score: number | null;
  attempts: number;
  time_spent_secs: number;
  last_answers: Record<string, unknown> | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Achievement {
  id: string;
  slug: string;
  title_he: string;
  title_en: string;
  description_he: string;
  description_en: string;
  icon_name: string;
  xp_reward: number;
  condition_type: AchievementConditionType;
  condition_value: Record<string, unknown>;
  whatsapp_message_he: string | null;
  whatsapp_message_en: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export type AchievementConditionType =
  | 'topic_complete'
  | 'score_threshold'
  | 'streak'
  | 'level_up'
  | 'lessons_count'
  | 'first_login'
  | 'perfect_score'
  | 'speed_run';

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: string;
  whatsapp_shared: boolean;
  shared_at: string | null;
}

export interface VocabularyWord {
  id: string;
  topic_id: string | null;
  word_en: string;
  word_he: string;
  pronunciation_ipa: string | null;
  audio_url: string | null;
  image_url: string | null;
  level: CEFRLevel;
  part_of_speech: string | null;
  example_en: string | null;
  example_he: string | null;
  tags: string[];
  created_at: string;
}

export interface UserVocabulary {
  id: string;
  user_id: string;
  vocabulary_id: string;
  familiarity: number;
  ease_factor: number;
  interval_days: number;
  last_reviewed: string | null;
  next_review: string | null;
  review_count: number;
}

// ─── Progress Persistence (migration 002) ─────────────────────

export type ActivityType = 'quiz' | 'matching' | 'true_false' | 'hangman' | 'story' | 'scramble';

export interface LessonCompletion {
  id: string;
  user_id: string;
  topic_slug: string;
  activity_type: ActivityType;
  score: number | null;
  xp_earned: number;
  duration_secs: number | null;
  answers_json: Record<string, unknown> | null;
  content_snapshot: Record<string, unknown> | null;
  created_at: string;
}

export interface LearnedWord {
  id: string;
  user_id: string;
  word_en: string;
  word_he: string;
  source_topic: string | null;
  times_seen: number;
  times_correct: number;
  last_seen_at: string;
  created_at: string;
}

// ─── Family Groups (migration 004) ──────────────────────────

export interface Group {
  id: string;
  name: string;
  join_code: string;
  created_by: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
}

export interface LeaderboardEntry {
  group_id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_xp: number;
  streak_days: number;
  current_level: string;
  rank: number;
}

// ─── Generated Content Cache ──────────────────────────────────

export interface GeneratedContentCache {
  id: string;
  prompt_hash: string;
  content_type: 'story' | 'quiz' | 'game' | 'conversation';
  user_level: CEFRLevel;
  topic_slug: string;
  generated_content: Record<string, unknown>;
  model_used: string | null;
  token_count: number | null;
  created_at: string;
  expires_at: string;
}
