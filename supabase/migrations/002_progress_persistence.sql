-- ============================================
-- EnglishApp — Progress Persistence
-- Migration 002: lesson_completions + learned_words
--
-- These tables work with topic_slug (TEXT) instead
-- of FK to the lessons table, because lesson content
-- is AI-generated dynamically and has no pre-existing
-- lesson rows in the DB.
-- ============================================


-- ============================================
-- 1. LESSON COMPLETIONS
-- ============================================
CREATE TABLE lesson_completions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_slug       TEXT NOT NULL,
  activity_type    TEXT NOT NULL CHECK (activity_type IN ('quiz', 'matching')),
  score            INTEGER CHECK (score >= 0 AND score <= 100),
  xp_earned        INTEGER NOT NULL DEFAULT 0,
  duration_secs    INTEGER,
  answers_json     JSONB,
  content_snapshot JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_completions_user ON lesson_completions(user_id);
CREATE INDEX idx_completions_user_topic ON lesson_completions(user_id, topic_slug);
CREATE INDEX idx_completions_created ON lesson_completions(user_id, created_at DESC);


-- ============================================
-- 2. LEARNED WORDS
-- ============================================
CREATE TABLE learned_words (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  word_en          TEXT NOT NULL,
  word_he          TEXT NOT NULL,
  source_topic     TEXT,
  times_seen       INTEGER NOT NULL DEFAULT 1,
  times_correct    INTEGER NOT NULL DEFAULT 0,
  last_seen_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, word_en)
);

CREATE INDEX idx_learned_words_user ON learned_words(user_id);
CREATE INDEX idx_learned_words_review ON learned_words(user_id, last_seen_at);


-- ============================================
-- 3. ROW LEVEL SECURITY
-- ============================================

-- Lesson completions
ALTER TABLE lesson_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own completions"
  ON lesson_completions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own completions"
  ON lesson_completions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Learned words
ALTER TABLE learned_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own words"
  ON learned_words FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own words"
  ON learned_words FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own words"
  ON learned_words FOR UPDATE USING (auth.uid() = user_id);
