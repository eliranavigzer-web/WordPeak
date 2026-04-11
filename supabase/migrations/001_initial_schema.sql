-- ============================================
-- EnglishApp — Initial Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- 1. PROFILES (extends Supabase Auth)
-- ============================================
CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name    TEXT NOT NULL,
  avatar_url      TEXT,
  age             INTEGER CHECK (age >= 5 AND age <= 120),
  ui_language     TEXT NOT NULL DEFAULT 'he' CHECK (ui_language IN ('he', 'en')),
  selected_theme  TEXT NOT NULL DEFAULT 'kawaii'
                  CHECK (selected_theme IN ('princess','gaming','sports','space','kawaii')),
  current_level   TEXT NOT NULL DEFAULT 'A0'
                  CHECK (current_level IN ('A0','A1','A2','B1','B2','C1','C2')),
  total_xp        INTEGER NOT NULL DEFAULT 0,
  streak_days     INTEGER NOT NULL DEFAULT 0,
  longest_streak  INTEGER NOT NULL DEFAULT 0,
  last_active_at  TIMESTAMPTZ DEFAULT NOW(),
  onboarding_done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'לומד חדש')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ============================================
-- 2. PLACEMENT TESTS
-- ============================================
CREATE TABLE placement_tests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at     TIMESTAMPTZ,
  answers          JSONB NOT NULL DEFAULT '[]',
  total_questions  INTEGER NOT NULL DEFAULT 0,
  correct_answers  INTEGER NOT NULL DEFAULT 0,
  assigned_level   TEXT CHECK (assigned_level IN ('A0','A1','A2','B1','B2','C1','C2')),
  is_retake        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placement_tests_user ON placement_tests(user_id);


-- ============================================
-- 3. LEARNING TOPICS
-- ============================================
CREATE TABLE learning_topics (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              TEXT UNIQUE NOT NULL,
  title_he          TEXT NOT NULL,
  title_en          TEXT NOT NULL,
  description_he    TEXT,
  description_en    TEXT,
  icon_name         TEXT NOT NULL,
  cover_image_url   TEXT,
  min_level         TEXT NOT NULL DEFAULT 'A0'
                    CHECK (min_level IN ('A0','A1','A2','B1','B2','C1','C2')),
  max_level         TEXT NOT NULL DEFAULT 'C2'
                    CHECK (max_level IN ('A0','A1','A2','B1','B2','C1','C2')),
  sort_order        INTEGER NOT NULL DEFAULT 0,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  total_lessons     INTEGER NOT NULL DEFAULT 0,
  estimated_minutes INTEGER,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================
-- 4. LESSONS
-- ============================================
CREATE TABLE lessons (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id           UUID NOT NULL REFERENCES learning_topics(id) ON DELETE CASCADE,
  level              TEXT NOT NULL
                     CHECK (level IN ('A0','A1','A2','B1','B2','C1','C2')),
  lesson_type        TEXT NOT NULL
                     CHECK (lesson_type IN ('vocabulary','grammar','story','game',
                                            'quiz','video','conversation')),
  title_he           TEXT NOT NULL,
  title_en           TEXT NOT NULL,
  description_he     TEXT,
  description_en     TEXT,
  content_static     JSONB,
  ai_prompt_template TEXT,
  is_ai_generated    BOOLEAN NOT NULL DEFAULT FALSE,
  duration_minutes   INTEGER DEFAULT 5,
  xp_reward          INTEGER NOT NULL DEFAULT 10,
  sort_order         INTEGER NOT NULL DEFAULT 0,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lessons_topic ON lessons(topic_id);
CREATE INDEX idx_lessons_level ON lessons(level);


-- ============================================
-- 5. USER PROGRESS
-- ============================================
CREATE TABLE user_progress (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_id         UUID NOT NULL REFERENCES learning_topics(id) ON DELETE CASCADE,
  lesson_id        UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status           TEXT NOT NULL DEFAULT 'not_started'
                   CHECK (status IN ('not_started','in_progress','completed')),
  score            INTEGER CHECK (score >= 0 AND score <= 100),
  best_score       INTEGER CHECK (best_score >= 0 AND best_score <= 100),
  attempts         INTEGER NOT NULL DEFAULT 0,
  time_spent_secs  INTEGER NOT NULL DEFAULT 0,
  last_answers     JSONB,
  completed_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, lesson_id)
);

CREATE INDEX idx_progress_user ON user_progress(user_id);
CREATE INDEX idx_progress_user_topic ON user_progress(user_id, topic_id);

CREATE TRIGGER user_progress_updated_at
  BEFORE UPDATE ON user_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ============================================
-- 6. ACHIEVEMENTS
-- ============================================
CREATE TABLE achievements (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug               TEXT UNIQUE NOT NULL,
  title_he           TEXT NOT NULL,
  title_en           TEXT NOT NULL,
  description_he     TEXT NOT NULL,
  description_en     TEXT NOT NULL,
  icon_name          TEXT NOT NULL,
  xp_reward          INTEGER NOT NULL DEFAULT 0,
  condition_type     TEXT NOT NULL
                     CHECK (condition_type IN ('topic_complete','score_threshold',
                            'streak','level_up','lessons_count','first_login',
                            'perfect_score','speed_run')),
  condition_value    JSONB NOT NULL,
  whatsapp_message_he TEXT,
  whatsapp_message_en TEXT,
  sort_order         INTEGER NOT NULL DEFAULT 0,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================
-- 7. USER ACHIEVEMENTS
-- ============================================
CREATE TABLE user_achievements (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id   UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  whatsapp_shared  BOOLEAN NOT NULL DEFAULT FALSE,
  shared_at        TIMESTAMPTZ,

  UNIQUE(user_id, achievement_id)
);

CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);


-- ============================================
-- 8. VOCABULARY BANK
-- ============================================
CREATE TABLE vocabulary_bank (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id           UUID REFERENCES learning_topics(id) ON DELETE SET NULL,
  word_en            TEXT NOT NULL,
  word_he            TEXT NOT NULL,
  pronunciation_ipa  TEXT,
  audio_url          TEXT,
  image_url          TEXT,
  level              TEXT NOT NULL
                     CHECK (level IN ('A0','A1','A2','B1','B2','C1','C2')),
  part_of_speech     TEXT CHECK (part_of_speech IN ('noun','verb','adjective',
                      'adverb','preposition','conjunction','pronoun','interjection')),
  example_en         TEXT,
  example_he         TEXT,
  tags               TEXT[],
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vocab_topic ON vocabulary_bank(topic_id);
CREATE INDEX idx_vocab_level ON vocabulary_bank(level);


-- ============================================
-- 9. USER VOCABULARY (Spaced Repetition)
-- ============================================
CREATE TABLE user_vocabulary (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vocabulary_id   UUID NOT NULL REFERENCES vocabulary_bank(id) ON DELETE CASCADE,
  familiarity     INTEGER NOT NULL DEFAULT 0 CHECK (familiarity >= 0 AND familiarity <= 5),
  ease_factor     REAL NOT NULL DEFAULT 2.5,
  interval_days   INTEGER NOT NULL DEFAULT 0,
  last_reviewed   TIMESTAMPTZ,
  next_review     TIMESTAMPTZ,
  review_count    INTEGER NOT NULL DEFAULT 0,

  UNIQUE(user_id, vocabulary_id)
);

CREATE INDEX idx_user_vocab_review ON user_vocabulary(user_id, next_review);


-- ============================================
-- 10. GENERATED CONTENT CACHE
-- ============================================
CREATE TABLE generated_content_cache (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_hash        TEXT NOT NULL,
  content_type       TEXT NOT NULL
                     CHECK (content_type IN ('story','quiz','game','conversation')),
  user_level         TEXT NOT NULL
                     CHECK (user_level IN ('A0','A1','A2','B1','B2','C1','C2')),
  topic_slug         TEXT NOT NULL,
  generated_content  JSONB NOT NULL,
  model_used         TEXT,
  token_count        INTEGER,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at         TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days')
);

CREATE INDEX idx_cache_hash ON generated_content_cache(prompt_hash);
CREATE INDEX idx_cache_lookup ON generated_content_cache(content_type, user_level, topic_slug);


-- ============================================
-- 11. ROW LEVEL SECURITY
-- ============================================

-- Profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own profile"
  ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Placement tests
ALTER TABLE placement_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own tests"
  ON placement_tests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own tests"
  ON placement_tests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own tests"
  ON placement_tests FOR UPDATE USING (auth.uid() = user_id);

-- Learning topics (public read)
ALTER TABLE learning_topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read topics"
  ON learning_topics FOR SELECT USING (true);

-- Lessons (public read)
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read lessons"
  ON lessons FOR SELECT USING (true);

-- User progress
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own progress"
  ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own progress"
  ON user_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own progress"
  ON user_progress FOR UPDATE USING (auth.uid() = user_id);

-- Achievements (public read)
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read achievements"
  ON achievements FOR SELECT USING (true);

-- User achievements
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own achievements"
  ON user_achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own achievements"
  ON user_achievements FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own achievements"
  ON user_achievements FOR UPDATE USING (auth.uid() = user_id);

-- Vocabulary bank (public read)
ALTER TABLE vocabulary_bank ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read vocabulary"
  ON vocabulary_bank FOR SELECT USING (true);

-- User vocabulary
ALTER TABLE user_vocabulary ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own vocab"
  ON user_vocabulary FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own vocab"
  ON user_vocabulary FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own vocab"
  ON user_vocabulary FOR UPDATE USING (auth.uid() = user_id);

-- Content cache (public read — shared across users for cost savings)
ALTER TABLE generated_content_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cache"
  ON generated_content_cache FOR SELECT USING (true);
-- Insert only via Edge Functions (service role key), not client
