-- ============================================
-- EnglishApp — Family Groups & Leaderboards
-- Migration 004: groups, group_members, leaderboard view
--
-- Groups let family members (cousins) compete
-- via a shared join code. Each user can be in
-- multiple groups, and each group has a leaderboard
-- ranked by total_xp.
-- ============================================


-- ============================================
-- 1. GROUPS
-- ============================================

CREATE TABLE groups (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  join_code    TEXT UNIQUE NOT NULL DEFAULT upper(substr(md5(random()::TEXT), 1, 6)),
  created_by   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_groups_join_code ON groups(join_code);
CREATE INDEX idx_groups_created_by ON groups(created_by);


-- ============================================
-- 2. GROUP MEMBERS
-- ============================================

CREATE TABLE group_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id   UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_group_members_group ON group_members(group_id);
CREATE INDEX idx_group_members_user ON group_members(user_id);


-- ============================================
-- 3. LEADERBOARD VIEW
--    Returns group members ranked by XP.
--    Accessible to any group member via RLS below.
-- ============================================

CREATE OR REPLACE VIEW group_leaderboard AS
SELECT
  gm.group_id,
  gm.user_id,
  p.display_name,
  p.avatar_url,
  p.total_xp,
  p.streak_days,
  p.current_level,
  RANK() OVER (PARTITION BY gm.group_id ORDER BY p.total_xp DESC) AS rank
FROM group_members gm
JOIN profiles p ON p.id = gm.user_id;


-- ============================================
-- 4. ROW LEVEL SECURITY
-- ============================================

-- Groups: anyone can read groups they belong to, creator can update/delete
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their groups"
  ON groups FOR SELECT
  USING (
    id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
    OR created_by = auth.uid()
  );

CREATE POLICY "Anyone can create a group"
  ON groups FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Creator can update group"
  ON groups FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Creator can delete group"
  ON groups FOR DELETE
  USING (auth.uid() = created_by);

-- Group members: members can view co-members, users can join/leave
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see co-members"
  ON group_members FOR SELECT
  USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can join groups"
  ON group_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups"
  ON group_members FOR DELETE
  USING (auth.uid() = user_id);
