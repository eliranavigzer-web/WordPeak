-- ============================================
-- EnglishApp — Admin Group Management
-- Migration 005: RLS for admin member removal + join code regeneration
-- ============================================

-- Allow group creator (admin) to remove members from their group
CREATE POLICY "Admin can remove members"
  ON group_members FOR DELETE
  USING (
    group_id IN (SELECT id FROM groups WHERE created_by = auth.uid())
  );

-- Function to regenerate a group's join code (only creator)
CREATE OR REPLACE FUNCTION regenerate_join_code(p_group_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_new_code TEXT;
BEGIN
  -- Verify caller is the group creator
  IF NOT EXISTS (
    SELECT 1 FROM groups WHERE id = p_group_id AND created_by = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Only the group creator can regenerate the join code';
  END IF;

  v_new_code := upper(substr(md5(random()::TEXT || now()::TEXT), 1, 6));

  UPDATE groups
  SET join_code = v_new_code
  WHERE id = p_group_id;

  RETURN v_new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
