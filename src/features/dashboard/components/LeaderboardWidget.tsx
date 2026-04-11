/**
 * LeaderboardWidget — compact leaderboard for the Dashboard.
 *
 * Shows top members of the user's active family group,
 * highlights the current user's position. If the user is
 * in multiple groups, shows a dropdown to switch between them.
 */

import { useTranslation } from 'react-i18next';
import { Trophy, Crown, Flame, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useSocialStore } from '@/stores/socialStore';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import type { LeaderboardEntry } from '@/types/database';

export function LeaderboardWidget() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'he' ? 'he' : 'en';
  const user = useAuthStore((s) => s.user);
  const leaderboard = useSocialStore((s) => s.leaderboard);
  const groups = useSocialStore((s) => s.groups);
  const activeGroupId = useSocialStore((s) => s.activeGroupId);
  const selectGroup = useSocialStore((s) => s.selectGroup);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClick);
      return () => document.removeEventListener('mousedown', handleClick);
    }
  }, [dropdownOpen]);

  if (groups.length === 0 || leaderboard.length === 0) {
    return null;
  }

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const groupName = activeGroup?.name ?? (lang === 'he' ? 'קבוצה' : 'Group');
  const hasMultipleGroups = groups.length > 1;

  function handleSwitchGroup(groupId: string) {
    selectGroup(groupId);
    setDropdownOpen(false);
  }

  return (
    <Card className="mb-6">
      <CardHeader
        title={lang === 'he' ? 'טבלת הקבוצה' : 'Group Leaderboard'}
        subtitle={
          hasMultipleGroups ? undefined : groupName
        }
        action={
          hasMultipleGroups ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-hover hover:bg-primary/10 text-text-secondary hover:text-primary transition-colors"
              >
                <span className="max-w-[100px] truncate">{groupName}</span>
                <ChevronDown size={14} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute end-0 top-full mt-1 bg-surface border border-border rounded-lg shadow-lg z-20 min-w-[140px] py-1">
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => handleSwitchGroup(g.id)}
                      className={[
                        'w-full text-start px-3 py-2 text-sm transition-colors',
                        g.id === activeGroupId
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'text-text-base hover:bg-surface-hover',
                      ].join(' ')}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Trophy size={18} className="text-primary" />
          )
        }
      />
      <CardBody>
        <div className="space-y-2">
          {leaderboard.slice(0, 5).map((entry) => (
            <LeaderboardRow
              key={entry.user_id}
              entry={entry}
              isMe={entry.user_id === user?.id}
            />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

function LeaderboardRow({
  entry,
  isMe,
}: {
  entry: LeaderboardEntry;
  isMe: boolean;
}) {
  const rankIcon = entry.rank === 1
    ? <Crown size={16} className="text-yellow-500" />
    : <span className="text-sm font-bold text-text-secondary w-4 text-center">{entry.rank}</span>;

  return (
    <div
      className={[
        'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
        isMe ? 'bg-primary/10 border border-primary/30' : 'hover:bg-surface-hover',
      ].join(' ')}
    >
      {/* Rank */}
      <div className="w-6 flex justify-center shrink-0">{rankIcon}</div>

      {/* Avatar + Name */}
      <div className="flex-1 min-w-0">
        <p className={[
          'text-sm truncate',
          isMe ? 'font-bold text-primary' : 'font-medium text-text-base',
        ].join(' ')}>
          {entry.display_name}
          {isMe && ' ⭐'}
        </p>
        <p className="text-xs text-text-secondary">
          {entry.current_level} · <Flame size={10} className="inline" /> {entry.streak_days}
        </p>
      </div>

      {/* XP */}
      <div className="text-sm font-bold text-secondary shrink-0">
        {entry.total_xp.toLocaleString()} XP
      </div>
    </div>
  );
}
