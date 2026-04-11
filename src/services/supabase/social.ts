/**
 * Social Service — family groups & leaderboards.
 *
 * Manages group creation/joining via join codes, and
 * fetches leaderboard data from the group_leaderboard view.
 */

import { supabase } from './client';
import type { Group, LeaderboardEntry } from '@/types/database';

// ─── Group Management ───────────────────────────────────────────

/**
 * Create a new family group. The creator is auto-added as a member.
 */
export async function createGroup(
  userId: string,
  name: string
): Promise<Group | null> {
  // Create the group
  const { data: group, error: groupErr } = await supabase
    .from('groups')
    .insert({ name, created_by: userId })
    .select()
    .single();

  if (groupErr || !group) {
    console.error('[social] createGroup failed:', groupErr?.message);
    return null;
  }

  const typedGroup = group as Group;

  // Auto-add creator as member
  const { error: memberErr } = await supabase
    .from('group_members')
    .insert({ group_id: typedGroup.id, user_id: userId });

  if (memberErr) {
    console.error('[social] auto-join after create failed:', memberErr.message);
  }

  return typedGroup;
}

/**
 * Join an existing group using a 6-character join code.
 * Returns the group on success, error string on failure.
 */
export async function joinGroup(
  userId: string,
  joinCode: string
): Promise<{ group: Group | null; error: string | null }> {
  // Find the group by code
  const { data: group, error: findErr } = await supabase
    .from('groups')
    .select('*')
    .eq('join_code', joinCode.toUpperCase().trim())
    .maybeSingle();

  if (findErr) {
    console.error('[social] joinGroup lookup failed:', findErr.message);
    return { group: null, error: 'lookup_failed' };
  }

  if (!group) {
    return { group: null, error: 'group_not_found' };
  }

  const typedGroup = group as Group;

  // Try to join (unique constraint will prevent duplicates)
  const { error: joinErr } = await supabase
    .from('group_members')
    .insert({ group_id: typedGroup.id, user_id: userId });

  if (joinErr) {
    if (joinErr.code === '23505') {
      // Already a member — that's fine
      return { group: typedGroup, error: null };
    }
    console.error('[social] joinGroup insert failed:', joinErr.message);
    return { group: null, error: 'join_failed' };
  }

  return { group: typedGroup, error: null };
}

/**
 * Fetch all groups the user belongs to.
 */
export async function fetchUserGroups(userId: string): Promise<Group[]> {
  const { data: memberships, error: memErr } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', userId);

  if (memErr || !memberships?.length) {
    return [];
  }

  const groupIds = (memberships as { group_id: string }[]).map((m) => m.group_id);

  const { data: groups, error: grpErr } = await supabase
    .from('groups')
    .select('*')
    .in('id', groupIds);

  if (grpErr) {
    console.error('[social] fetchUserGroups failed:', grpErr.message);
    return [];
  }

  return (groups ?? []) as Group[];
}

// ─── Leaderboard ────────────────────────────────────────────────

/**
 * Fetch the leaderboard for a specific group, ranked by XP descending.
 */
export async function getLeaderboard(
  groupId: string
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase
    .from('group_leaderboard')
    .select('*')
    .eq('group_id', groupId)
    .order('rank', { ascending: true });

  if (error) {
    console.error('[social] getLeaderboard failed:', error.message);
    return [];
  }

  return (data ?? []) as LeaderboardEntry[];
}

/**
 * Leave a group.
 */
export async function leaveGroup(
  userId: string,
  groupId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('user_id', userId)
    .eq('group_id', groupId);

  if (error) {
    console.error('[social] leaveGroup failed:', error.message);
    return false;
  }

  return true;
}

// ─── Admin Actions ─────────────────────────────────────────────

/**
 * Update the group name. Only the creator (admin) can do this via RLS.
 */
export async function updateGroupName(
  groupId: string,
  newName: string
): Promise<boolean> {
  const { error } = await supabase
    .from('groups')
    .update({ name: newName })
    .eq('id', groupId);

  if (error) {
    console.error('[social] updateGroupName failed:', error.message);
    return false;
  }

  return true;
}

/**
 * Remove a member from the group. Only the admin can trigger this
 * (enforced by the "Admin can remove members" RLS policy).
 */
export async function removeMember(
  groupId: string,
  userId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);

  if (error) {
    console.error('[social] removeMember failed:', error.message);
    return false;
  }

  return true;
}

/**
 * Delete a group entirely. Only the creator can do this via RLS.
 */
export async function deleteGroup(groupId: string): Promise<boolean> {
  const { error } = await supabase
    .from('groups')
    .delete()
    .eq('id', groupId);

  if (error) {
    console.error('[social] deleteGroup failed:', error.message);
    return false;
  }

  return true;
}

/**
 * Regenerate the join code for a group via RPC.
 * Returns the new code on success, null on failure.
 */
export async function regenerateJoinCode(
  groupId: string
): Promise<string | null> {
  const { data, error } = await supabase.rpc('regenerate_join_code', {
    p_group_id: groupId,
  });

  if (error) {
    console.error('[social] regenerateJoinCode failed:', error.message);
    return null;
  }

  return data as string;
}

// ─── Realtime ──────────────────────────────────────────────────

/**
 * Subscribe to changes on a specific group row (name, join_code).
 * Returns an unsubscribe function.
 */
export function subscribeToGroup(
  groupId: string,
  onUpdate: (group: Partial<Group>) => void,
  onDelete: () => void
) {
  const channel = supabase
    .channel(`group-${groupId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'groups',
        filter: `id=eq.${groupId}`,
      },
      (payload) => {
        onUpdate(payload.new as Partial<Group>);
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'groups',
        filter: `id=eq.${groupId}`,
      },
      () => {
        onDelete();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Subscribe to group_members changes for a specific group.
 * Fires on INSERT (new member) and DELETE (member removed/left).
 */
export function subscribeToGroupMembers(
  groupId: string,
  onMemberChange: () => void
) {
  const channel = supabase
    .channel(`group-members-${groupId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'group_members',
        filter: `group_id=eq.${groupId}`,
      },
      () => {
        onMemberChange();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
