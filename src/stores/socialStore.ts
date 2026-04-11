/**
 * Social Store — family groups & leaderboard state.
 *
 * Loaded on login via Providers. Tracks the user's groups,
 * active leaderboard, and any "overtake" events to celebrate.
 * Admin actions (rename, remove member, delete group, regen code)
 * are gated by checking group.created_by === currentUserId.
 *
 * Supports multiple groups per user with an active group selector
 * and cross-group overtake notifications.
 */

import { create } from 'zustand';
import type { Group, LeaderboardEntry } from '@/types/database';
import {
  fetchUserGroups,
  getLeaderboard,
  createGroup as createGroupApi,
  joinGroup as joinGroupApi,
  leaveGroup as leaveGroupApi,
  updateGroupName as updateGroupNameApi,
  removeMember as removeMemberApi,
  deleteGroup as deleteGroupApi,
  regenerateJoinCode as regenerateJoinCodeApi,
  subscribeToGroup,
  subscribeToGroupMembers,
} from '@/services/supabase/social';

// ─── Types ──────────────────────────────────────────────────────

export interface OvertakeEvent {
  overtakenName: string;
  newRank: number;
  groupName?: string;
}

// ─── State ──────────────────────────────────────────────────────

interface SocialState {
  groups: Group[];
  /** Currently viewed group's leaderboard. */
  leaderboard: LeaderboardEntry[];
  /** The group currently being viewed / active for dashboard. */
  activeGroupId: string | null;
  /** Pending overtake celebration (null = none). */
  pendingOvertake: OvertakeEvent | null;
  /** Toast message for removed/kicked users. */
  removedToast: string | null;
  loaded: boolean;

  /** Per-group leaderboard cache for cross-group overtake detection. */
  _leaderboardCache: Record<string, LeaderboardEntry[]>;

  // ── Realtime unsubscribers ──────────────────────
  _unsubGroup: (() => void) | null;
  _unsubMembers: (() => void) | null;

  // ── Actions ───────────────────────────────────────
  loadSocial: (userId: string) => Promise<void>;
  createGroup: (userId: string, name: string) => Promise<Group | null>;
  joinGroup: (userId: string, code: string) => Promise<{ group: Group | null; error: string | null }>;
  leaveGroup: (userId: string, groupId: string) => Promise<boolean>;
  selectGroup: (groupId: string) => Promise<void>;
  refreshLeaderboard: (userId: string) => Promise<void>;
  /** Refresh all groups' leaderboards and detect overtakes across any group. */
  refreshAllLeaderboards: (userId: string) => Promise<void>;
  dismissOvertake: () => void;
  dismissRemovedToast: () => void;

  // ── Admin Actions ──────────────────────────────────
  updateGroupName: (groupId: string, newName: string) => Promise<boolean>;
  removeMember: (groupId: string, userId: string) => Promise<boolean>;
  deleteGroup: (groupId: string) => Promise<boolean>;
  regenerateJoinCode: (groupId: string) => Promise<string | null>;

  // ── Realtime ───────────────────────────────────────
  _subscribeToActiveGroup: (userId: string) => void;
  _unsubscribeAll: () => void;

  reset: () => void;
}

// ─── Store ──────────────────────────────────────────────────────

export const useSocialStore = create<SocialState>((set, get) => ({
  groups: [],
  leaderboard: [],
  activeGroupId: null,
  pendingOvertake: null,
  removedToast: null,
  loaded: false,
  _leaderboardCache: {},
  _unsubGroup: null,
  _unsubMembers: null,

  loadSocial: async (userId: string) => {
    const groups = await fetchUserGroups(userId);
    set({ groups, loaded: true });

    // Restore active group from localStorage, or default to first
    const storedActive = localStorage.getItem('wordpeak_active_group');
    const validStored = storedActive && groups.some((g) => g.id === storedActive);
    const activeGroupId = validStored ? storedActive : (groups[0]?.id ?? null);

    if (activeGroupId) {
      set({ activeGroupId });
      const lb = await getLeaderboard(activeGroupId);
      set({
        leaderboard: lb,
        _leaderboardCache: { [activeGroupId]: lb },
      });
      get()._subscribeToActiveGroup(userId);
    }
  },

  createGroup: async (userId, name) => {
    const group = await createGroupApi(userId, name);
    if (group) {
      set((s) => ({
        groups: [...s.groups, group],
        activeGroupId: group.id,
      }));
      localStorage.setItem('wordpeak_active_group', group.id);
      const lb = await getLeaderboard(group.id);
      set((s) => ({
        leaderboard: lb,
        _leaderboardCache: { ...s._leaderboardCache, [group.id]: lb },
      }));
      get()._subscribeToActiveGroup(userId);
    }
    return group;
  },

  joinGroup: async (userId, code) => {
    const result = await joinGroupApi(userId, code);
    if (result.group) {
      const existing = get().groups.find((g) => g.id === result.group!.id);
      if (!existing) {
        set((s) => ({
          groups: [...s.groups, result.group!],
          activeGroupId: result.group!.id,
        }));
      } else {
        set({ activeGroupId: result.group!.id });
      }
      localStorage.setItem('wordpeak_active_group', result.group!.id);
      const lb = await getLeaderboard(result.group!.id);
      set((s) => ({
        leaderboard: lb,
        _leaderboardCache: { ...s._leaderboardCache, [result.group!.id]: lb },
      }));
      get()._subscribeToActiveGroup(userId);
    }
    return result;
  },

  leaveGroup: async (userId, groupId) => {
    const ok = await leaveGroupApi(userId, groupId);
    if (ok) {
      get()._unsubscribeAll();
      set((s) => {
        const groups = s.groups.filter((g) => g.id !== groupId);
        const activeGroupId =
          s.activeGroupId === groupId
            ? (groups[0]?.id ?? null)
            : s.activeGroupId;
        const cache = { ...s._leaderboardCache };
        delete cache[groupId];
        if (activeGroupId) localStorage.setItem('wordpeak_active_group', activeGroupId);
        return { groups, activeGroupId, leaderboard: [], _leaderboardCache: cache };
      });
      // Re-subscribe to new active group if any
      const { activeGroupId } = get();
      if (activeGroupId) {
        const lb = await getLeaderboard(activeGroupId);
        set((s) => ({
          leaderboard: lb,
          _leaderboardCache: { ...s._leaderboardCache, [activeGroupId]: lb },
        }));
        get()._subscribeToActiveGroup(userId);
      }
    }
    return ok;
  },

  selectGroup: async (groupId) => {
    set({ activeGroupId: groupId });
    localStorage.setItem('wordpeak_active_group', groupId);
    const lb = await getLeaderboard(groupId);
    set((s) => ({
      leaderboard: lb,
      _leaderboardCache: { ...s._leaderboardCache, [groupId]: lb },
    }));
  },

  refreshLeaderboard: async (userId: string) => {
    const { activeGroupId, leaderboard: oldLb, groups } = get();
    if (!activeGroupId) return;

    const newLb = await getLeaderboard(activeGroupId);

    // Detect overtakes: user's old rank vs new rank
    const oldEntry = oldLb.find((e) => e.user_id === userId);
    const newEntry = newLb.find((e) => e.user_id === userId);
    const activeGroup = groups.find((g) => g.id === activeGroupId);

    if (oldEntry && newEntry && newEntry.rank < oldEntry.rank) {
      const overtaken = oldLb.find(
        (e) =>
          e.user_id !== userId &&
          e.rank >= newEntry.rank &&
          e.rank < oldEntry.rank
      );

      if (overtaken) {
        set({
          pendingOvertake: {
            overtakenName: overtaken.display_name,
            newRank: newEntry.rank,
            groupName: activeGroup?.name,
          },
        });
      }
    }

    set((s) => ({
      leaderboard: newLb,
      _leaderboardCache: { ...s._leaderboardCache, [activeGroupId]: newLb },
    }));
  },

  refreshAllLeaderboards: async (userId: string) => {
    const { groups, _leaderboardCache } = get();
    if (groups.length === 0) return;

    for (const group of groups) {
      const oldLb = _leaderboardCache[group.id] ?? [];
      const newLb = await getLeaderboard(group.id);

      // Detect overtake in this group
      const oldEntry = oldLb.find((e) => e.user_id === userId);
      const newEntry = newLb.find((e) => e.user_id === userId);

      if (oldEntry && newEntry && newEntry.rank < oldEntry.rank) {
        const overtaken = oldLb.find(
          (e) =>
            e.user_id !== userId &&
            e.rank >= newEntry.rank &&
            e.rank < oldEntry.rank
        );

        if (overtaken) {
          set({
            pendingOvertake: {
              overtakenName: overtaken.display_name,
              newRank: newEntry.rank,
              groupName: group.name,
            },
          });
        }
      }

      set((s) => ({
        _leaderboardCache: { ...s._leaderboardCache, [group.id]: newLb },
        // Also update active leaderboard if this is the active group
        ...(s.activeGroupId === group.id ? { leaderboard: newLb } : {}),
      }));
    }
  },

  dismissOvertake: () => set({ pendingOvertake: null }),
  dismissRemovedToast: () => set({ removedToast: null }),

  // ── Admin Actions ──────────────────────────────────

  updateGroupName: async (groupId, newName) => {
    const ok = await updateGroupNameApi(groupId, newName);
    if (ok) {
      set((s) => ({
        groups: s.groups.map((g) =>
          g.id === groupId ? { ...g, name: newName } : g
        ),
      }));
    }
    return ok;
  },

  removeMember: async (groupId, userId) => {
    const ok = await removeMemberApi(groupId, userId);
    if (ok) {
      // Refresh leaderboard to reflect removal
      const lb = await getLeaderboard(groupId);
      set((s) => ({
        leaderboard: lb,
        _leaderboardCache: { ...s._leaderboardCache, [groupId]: lb },
      }));
    }
    return ok;
  },

  deleteGroup: async (groupId) => {
    const ok = await deleteGroupApi(groupId);
    if (ok) {
      get()._unsubscribeAll();
      set((s) => {
        const groups = s.groups.filter((g) => g.id !== groupId);
        const activeGroupId =
          s.activeGroupId === groupId
            ? (groups[0]?.id ?? null)
            : s.activeGroupId;
        const cache = { ...s._leaderboardCache };
        delete cache[groupId];
        if (activeGroupId) localStorage.setItem('wordpeak_active_group', activeGroupId);
        return { groups, activeGroupId, leaderboard: [], _leaderboardCache: cache };
      });
    }
    return ok;
  },

  regenerateJoinCode: async (groupId) => {
    const newCode = await regenerateJoinCodeApi(groupId);
    if (newCode) {
      set((s) => ({
        groups: s.groups.map((g) =>
          g.id === groupId ? { ...g, join_code: newCode } : g
        ),
      }));
    }
    return newCode;
  },

  // ── Realtime ───────────────────────────────────────

  _subscribeToActiveGroup: (userId: string) => {
    const { activeGroupId } = get();
    if (!activeGroupId) return;

    // Clean up old subscriptions
    get()._unsubscribeAll();

    // Subscribe to group changes (rename, code regen, delete)
    const unsubGroup = subscribeToGroup(
      activeGroupId,
      (updatedFields) => {
        set((s) => ({
          groups: s.groups.map((g) =>
            g.id === activeGroupId ? { ...g, ...updatedFields } : g
          ),
        }));
      },
      () => {
        // Group was deleted — remove from local state
        set((s) => {
          const groups = s.groups.filter((g) => g.id !== activeGroupId);
          const cache = { ...s._leaderboardCache };
          delete cache[activeGroupId];
          return {
            groups,
            activeGroupId: groups[0]?.id ?? null,
            leaderboard: [],
            _leaderboardCache: cache,
            removedToast: null, // Admin deleted — no toast for admin
          };
        });
      }
    );

    // Subscribe to member changes
    const unsubMembers = subscribeToGroupMembers(activeGroupId, async () => {
      // Check if the current user is still a member
      const refreshedGroups = await fetchUserGroups(userId);
      const stillInGroup = refreshedGroups.some((g) => g.id === activeGroupId);

      if (!stillInGroup) {
        // User was removed from the group
        get()._unsubscribeAll();
        const newActive = refreshedGroups[0]?.id ?? null;
        if (newActive) localStorage.setItem('wordpeak_active_group', newActive);
        set({
          groups: refreshedGroups,
          activeGroupId: newActive,
          leaderboard: [],
          removedToast: 'removed_from_group',
        });
        if (newActive) {
          const lb = await getLeaderboard(newActive);
          set((s) => ({
            leaderboard: lb,
            _leaderboardCache: { ...s._leaderboardCache, [newActive]: lb },
          }));
        }
      } else {
        // Another member joined or left — refresh leaderboard
        const lb = await getLeaderboard(activeGroupId);
        set((s) => ({
          leaderboard: lb,
          groups: refreshedGroups,
          _leaderboardCache: { ...s._leaderboardCache, [activeGroupId]: lb },
        }));
      }
    });

    set({ _unsubGroup: unsubGroup, _unsubMembers: unsubMembers });
  },

  _unsubscribeAll: () => {
    const { _unsubGroup, _unsubMembers } = get();
    _unsubGroup?.();
    _unsubMembers?.();
    set({ _unsubGroup: null, _unsubMembers: null });
  },

  reset: () => {
    get()._unsubscribeAll();
    set({
      groups: [],
      leaderboard: [],
      activeGroupId: null,
      pendingOvertake: null,
      removedToast: null,
      loaded: false,
      _leaderboardCache: {},
      _unsubGroup: null,
      _unsubMembers: null,
    });
  },
}));
