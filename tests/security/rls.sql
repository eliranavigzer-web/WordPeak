-- ═══════════════════════════════════════════════════════════════
-- Row Level Security (RLS) Verification Tests
-- ═══════════════════════════════════════════════════════════════
--
-- Run these in the Supabase SQL Editor or via psql.
-- They verify that RLS policies correctly isolate user data.
--
-- Prerequisites:
--   - Two test users exist: 'user-a-id' and 'user-b-id'
--   - Test data exists in lesson_completions, learned_words, groups
-- ═══════════════════════════════════════════════════════════════

-- ─── Test 1: User A cannot read User B's lesson completions ────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-a-id"}';

  SELECT count(*) AS should_be_zero
  FROM lesson_completions
  WHERE user_id = 'user-b-id';
  -- Expected: 0
ROLLBACK;

-- ─── Test 2: User A cannot read User B's learned words ────────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-a-id"}';

  SELECT count(*) AS should_be_zero
  FROM learned_words
  WHERE user_id = 'user-b-id';
  -- Expected: 0
ROLLBACK;

-- ─── Test 3: User A cannot update User B's profile ────────────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-a-id"}';

  UPDATE profiles
  SET display_name = 'HACKED'
  WHERE id = 'user-b-id'
  RETURNING id;
  -- Expected: 0 rows returned
ROLLBACK;

-- ─── Test 4: Non-creator cannot delete a group ────────────────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-b-id"}';

  -- Assuming group-1 was created by user-a-id
  DELETE FROM groups
  WHERE id = 'group-1'
  RETURNING id;
  -- Expected: 0 rows returned
ROLLBACK;

-- ─── Test 5: Non-admin cannot remove members ─────────────────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-b-id"}';

  DELETE FROM group_members
  WHERE group_id = 'group-1'
    AND user_id = 'user-a-id'
  RETURNING id;
  -- Expected: 0 rows returned (only group creator can remove)
ROLLBACK;

-- ─── Test 6: User CAN read their own data ────────────────────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-a-id"}';

  SELECT count(*) AS should_be_nonzero
  FROM lesson_completions
  WHERE user_id = 'user-a-id';
  -- Expected: > 0 (if test data exists)
ROLLBACK;

-- ─── Test 7: User CAN read leaderboard for their group ───────

BEGIN;
  SET LOCAL ROLE authenticated;
  SET LOCAL request.jwt.claims = '{"sub": "user-a-id"}';

  SELECT count(*) AS should_be_nonzero
  FROM group_leaderboard
  WHERE group_id IN (
    SELECT group_id FROM group_members WHERE user_id = 'user-a-id'
  );
  -- Expected: > 0
ROLLBACK;
