-- ============================================
-- EnglishApp — Gamification Layer
-- Migration 003: Seed achievements + streak update function
--
-- NOTE: The achievements, user_achievements tables already
-- exist (migration 001). profiles already has streak_days,
-- longest_streak, last_active_at. This migration seeds the
-- initial achievement definitions and adds a DB function
-- for atomic streak updates.
-- ============================================


-- ============================================
-- 1. SEED ACHIEVEMENT DEFINITIONS
-- ============================================

INSERT INTO achievements (slug, title_he, title_en, description_he, description_en, icon_name, xp_reward, condition_type, condition_value, whatsapp_message_he, whatsapp_message_en, sort_order)
VALUES
  (
    'first_lesson',
    'שיעור ראשון!',
    'First Lesson!',
    'השלמת את השיעור הראשון שלך',
    'Completed your very first lesson',
    'BookOpen',
    20,
    'lessons_count',
    '{"count": 1}',
    'היי! סיימתי את השיעור הראשון שלי באנגלית! 🎉',
    'Hey! I just completed my first English lesson! 🎉',
    1
  ),
  (
    'word_collector_50',
    'אספן מילים',
    'Word Collector',
    'אספת 50 מילים באוצר המילים',
    'Collected 50 words in your Vocabulary Vault',
    'Library',
    50,
    'lessons_count',
    '{"type": "words", "count": 50}',
    'היי! אספתי כבר 50 מילים חדשות באנגלית! 📚',
    'Hey! I''ve collected 50 new English words! 📚',
    2
  ),
  (
    'perfect_quiz',
    'ציון מושלם!',
    'Perfect Score!',
    'קיבלת 100% בחידון',
    'Scored 100% on a quiz',
    'Trophy',
    30,
    'perfect_score',
    '{"score": 100}',
    'היי! קיבלתי ציון מושלם של 100% בחידון אנגלית! 🏆',
    'Hey! I got a perfect 100% score on an English quiz! 🏆',
    3
  ),
  (
    'streak_3',
    'רצף של 3 ימים!',
    '3-Day Streak!',
    'למדת 3 ימים ברצף',
    'Studied 3 days in a row',
    'Flame',
    25,
    'streak',
    '{"days": 3}',
    'היי! אני לומד אנגלית כבר 3 ימים ברצף! 🔥',
    'Hey! I''ve been studying English for 3 days in a row! 🔥',
    4
  ),
  (
    'streak_7',
    'שבוע שלם!',
    'Week Warrior!',
    'למדת 7 ימים ברצף',
    'Studied 7 days in a row',
    'Flame',
    75,
    'streak',
    '{"days": 7}',
    'היי! אני לומד אנגלית כבר שבוע שלם ברצף! 🔥🔥',
    'Hey! I''ve been studying English for a full week straight! 🔥🔥',
    5
  ),
  (
    'streak_30',
    'אלוף החודש!',
    'Monthly Champion!',
    'למדת 30 ימים ברצף',
    'Studied 30 days in a row',
    'Crown',
    200,
    'streak',
    '{"days": 30}',
    'היי! אני לומד אנגלית כבר חודש שלם ברצף! 👑',
    'Hey! I''ve been studying English for a whole month straight! 👑',
    6
  ),
  (
    'lessons_10',
    'לומד מתמיד',
    'Dedicated Learner',
    'השלמת 10 שיעורים',
    'Completed 10 lessons',
    'GraduationCap',
    40,
    'lessons_count',
    '{"count": 10}',
    'היי! סיימתי כבר 10 שיעורי אנגלית! 🎓',
    'Hey! I''ve completed 10 English lessons! 🎓',
    7
  ),
  (
    'xp_500',
    'חצי אלף!',
    'Half a Thousand!',
    'צברת 500 נקודות ניסיון',
    'Earned 500 XP',
    'Star',
    0,
    'score_threshold',
    '{"type": "xp", "value": 500}',
    'היי! צברתי כבר 500 נקודות ניסיון באנגלית! ⭐',
    'Hey! I''ve earned 500 XP learning English! ⭐',
    8
  )
ON CONFLICT (slug) DO NOTHING;


-- ============================================
-- 2. STREAK UPDATE FUNCTION
--    Called from the client after each activity.
--    Atomically updates streak_days, longest_streak,
--    last_active_at on profiles.
-- ============================================

CREATE OR REPLACE FUNCTION update_user_streak(p_user_id UUID)
RETURNS TABLE(new_streak INT, new_best INT) AS $$
DECLARE
  v_last_active DATE;
  v_today       DATE := CURRENT_DATE;
  v_streak      INT;
  v_best        INT;
BEGIN
  SELECT
    (last_active_at AT TIME ZONE 'UTC')::DATE,
    streak_days,
    longest_streak
  INTO v_last_active, v_streak, v_best
  FROM profiles
  WHERE id = p_user_id;

  -- Already active today → no change
  IF v_last_active = v_today THEN
    new_streak := v_streak;
    new_best   := v_best;
    RETURN NEXT;
    RETURN;
  END IF;

  -- Yesterday → continue streak
  IF v_last_active = v_today - 1 THEN
    v_streak := v_streak + 1;
  ELSE
    -- Gap → reset to 1
    v_streak := 1;
  END IF;

  -- Update best
  IF v_streak > v_best THEN
    v_best := v_streak;
  END IF;

  UPDATE profiles
  SET streak_days    = v_streak,
      longest_streak = v_best,
      last_active_at = NOW()
  WHERE id = p_user_id;

  new_streak := v_streak;
  new_best   := v_best;
  RETURN NEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
