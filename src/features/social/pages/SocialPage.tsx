/**
 * SocialPage — Family Groups & Leaderboards.
 *
 * Shows a "My Groups" list where each group has a "View Leaderboard" button.
 * When no groups exist, shows prominent Create/Join CTAs.
 * Users can belong to multiple groups. Admin (group creator) sees settings
 * per-group and can remove members from leaderboard rows.
 */

import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  LogIn,
  Copy,
  Check,
  Crown,
  Flame,
  Trophy,
  Settings,
  Trash2,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';

import { AppShell } from '@/components/layout/AppShell';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { AdminSettingsModal } from '@/features/social/components/AdminSettingsModal';
import { useAuthStore } from '@/stores/authStore';
import { useSocialStore } from '@/stores/socialStore';
import type { Group, LeaderboardEntry } from '@/types/database';

type View = 'groups' | 'leaderboard';

export default function SocialPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'he' ? 'he' : 'en') as 'he' | 'en';
  const user = useAuthStore((s) => s.user);
  const {
    groups,
    leaderboard,
    activeGroupId,
    removedToast,
    selectGroup,
    createGroup,
    joinGroup,
    removeMember,
    dismissRemovedToast,
    _subscribeToActiveGroup,
    _unsubscribeAll,
  } = useSocialStore();

  const [view, setView] = useState<View>('groups');
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Admin UI state
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<LeaderboardEntry | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const isAdmin = !!(user && activeGroup && activeGroup.created_by === user.id);

  // ── Realtime subscription on active group change ──
  useEffect(() => {
    if (user && activeGroupId) {
      _subscribeToActiveGroup(user.id);
    }
    return () => {
      _unsubscribeAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGroupId, user?.id]);

  // ── Removed toast auto-dismiss ──
  useEffect(() => {
    if (removedToast) {
      const timer = setTimeout(() => dismissRemovedToast(), 5000);
      return () => clearTimeout(timer);
    }
  }, [removedToast, dismissRemovedToast]);

  async function handleCreate() {
    if (!user || !newGroupName.trim()) return;
    setLoading(true);
    setError('');
    const group = await createGroup(user.id, newGroupName.trim());
    setLoading(false);
    if (group) {
      setNewGroupName('');
      setShowCreate(false);
      setView('leaderboard');
    } else {
      setError(lang === 'he' ? 'שגיאה ביצירת קבוצה' : 'Failed to create group');
    }
  }

  async function handleJoin() {
    if (!user || !joinCode.trim()) return;
    setLoading(true);
    setError('');
    const result = await joinGroup(user.id, joinCode.trim());
    setLoading(false);
    if (result.error) {
      setError(
        result.error === 'group_not_found'
          ? (lang === 'he' ? 'קוד קבוצה לא נמצא' : 'Group code not found')
          : (lang === 'he' ? 'שגיאה בהצטרפות' : 'Failed to join')
      );
    } else {
      setJoinCode('');
      setShowJoin(false);
      setView('leaderboard');
    }
  }

  function handleCopyCode() {
    if (activeGroup) {
      navigator.clipboard.writeText(activeGroup.join_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  }

  function handleViewLeaderboard(group: Group) {
    selectGroup(group.id);
    setView('leaderboard');
  }

  const handleRemoveMember = useCallback(async () => {
    if (!memberToRemove || !activeGroupId) return;
    setRemoveLoading(true);
    await removeMember(activeGroupId, memberToRemove.user_id);
    setRemoveLoading(false);
    setMemberToRemove(null);
  }, [memberToRemove, activeGroupId, removeMember]);

  return (
    <AppShell>
      <h1 className="text-2xl font-bold font-display text-text-base mt-4 mb-2">
        {t('social.title')}
      </h1>
      <p className="text-sm text-text-secondary mb-6">
        {t('social.subtitle')}
      </p>

      {/* ── Removed toast ───────────────────────────── */}
      <AnimatePresence>
        {removedToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4 p-3 rounded-lg bg-error/15 text-error text-sm font-medium text-center"
          >
            {t('social.admin.removedFromGroup')}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════════════════════════════════════════ */}
      {/* ── GROUPS LIST VIEW ─────────────────────────  */}
      {/* ══════════════════════════════════════════════ */}
      {view === 'groups' && (
        <>
          {/* ── No groups — big CTAs ────────────────── */}
          {groups.length === 0 && !showCreate && !showJoin && (
            <Card padding="lg" className="text-center mb-6">
              <Users size={48} className="text-text-secondary mx-auto mb-4" />
              <p className="text-text-secondary mb-6 text-base">
                {t('social.noGroups')}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="primary" size="lg" onClick={() => setShowCreate(true)} className="flex-1">
                  <Plus size={20} />
                  <span className="ms-2">{t('social.createGroup')}</span>
                </Button>
                <Button variant="outline" size="lg" onClick={() => setShowJoin(true)} className="flex-1">
                  <LogIn size={20} />
                  <span className="ms-2">{t('social.joinGroup')}</span>
                </Button>
              </div>
            </Card>
          )}

          {/* ── Create group form ──────────────────── */}
          <AnimatePresence>
            {showCreate && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                <Card className="mb-4">
                  <CardHeader title={t('social.createGroup')} />
                  <CardBody>
                    <Input
                      label={t('social.groupName')}
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder={lang === 'he' ? 'המשפחה שלנו' : 'Our Family'}
                    />
                    {error && (
                      <p className="text-sm text-error mt-2">{error}</p>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="primary"
                        loading={loading}
                        onClick={handleCreate}
                        disabled={!newGroupName.trim()}
                      >
                        {t('social.create')}
                      </Button>
                      <Button variant="ghost" onClick={() => { setShowCreate(false); setError(''); }}>
                        {t('common.cancel')}
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Join group form ─────────────────────── */}
          <AnimatePresence>
            {showJoin && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                <Card className="mb-4">
                  <CardHeader title={t('social.joinGroup')} />
                  <CardBody>
                    <Input
                      label={t('social.joinCode')}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="ABC123"
                      dir="ltr"
                      maxLength={6}
                    />
                    {error && (
                      <p className="text-sm text-error mt-2">{error}</p>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="primary"
                        loading={loading}
                        onClick={handleJoin}
                        disabled={joinCode.trim().length < 4}
                      >
                        {t('social.join')}
                      </Button>
                      <Button variant="ghost" onClick={() => { setShowJoin(false); setError(''); }}>
                        {t('common.cancel')}
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── My Groups list ──────────────────────── */}
          {groups.length > 0 && (
            <>
              <h2 className="text-lg font-bold font-display text-text-base mb-3 flex items-center gap-2">
                <Users size={20} className="text-primary" />
                {t('social.myGroups')}
              </h2>

              <div className="space-y-3 mb-6">
                {groups.map((g) => {
                  const iAmAdmin = user?.id === g.created_by;
                  return (
                    <Card key={g.id} padding="none" hoverable>
                      <button
                        onClick={() => handleViewLeaderboard(g)}
                        className="w-full text-start px-4 py-3 flex items-center gap-3"
                      >
                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                          <Trophy size={20} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-text-base truncate">
                            {g.name}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {iAmAdmin
                              ? (lang === 'he' ? 'מנהל' : 'Admin')
                              : (lang === 'he' ? 'חבר' : 'Member')}
                            <span className="mx-1">·</span>
                            <span dir="ltr">{g.join_code}</span>
                          </p>
                        </div>
                        <ChevronRight size={18} className="text-text-secondary shrink-0 rtl:rotate-180" />
                      </button>
                    </Card>
                  );
                })}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 mb-6">
                <Button variant="outline" size="sm" onClick={() => setShowCreate(true)}>
                  <Plus size={14} />
                  <span className="ms-1">{t('social.createGroup')}</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowJoin(true)}>
                  <LogIn size={14} />
                  <span className="ms-1">{t('social.joinGroup')}</span>
                </Button>
              </div>
            </>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── LEADERBOARD VIEW ─────────────────────────  */}
      {/* ══════════════════════════════════════════════ */}
      {view === 'leaderboard' && activeGroup && (
        <>
          {/* Back button */}
          <button
            onClick={() => setView('groups')}
            className="flex items-center gap-1 text-sm text-primary font-medium mb-4 hover:underline"
          >
            <ArrowLeft size={16} className="rtl:rotate-180" />
            {t('social.backToGroups')}
          </button>

          {/* Group header with code + admin */}
          <Card padding="sm" className="mb-4">
            <CardBody className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-text-base text-base">
                  {activeGroup.name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-text-secondary">
                    {t('social.shareCode')}
                  </p>
                  <p className="text-sm font-bold font-display text-primary tracking-widest" dir="ltr">
                    {activeGroup.join_code}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyCode}
                >
                  {copiedCode ? <Check size={16} /> : <Copy size={16} />}
                  <span className="ms-1">
                    {copiedCode
                      ? (lang === 'he' ? 'הועתק!' : 'Copied!')
                      : (lang === 'he' ? 'העתק' : 'Copy')}
                  </span>
                </Button>
                {isAdmin && (
                  <button
                    onClick={() => setShowAdminModal(true)}
                    className="p-2 rounded-full hover:bg-surface-hover transition-colors"
                    title={t('social.admin.settings')}
                  >
                    <Settings size={18} className="text-text-secondary" />
                  </button>
                )}
              </div>
            </CardBody>
          </Card>

          {/* ── Full Leaderboard ──────────────────── */}
          <h2 className="text-lg font-bold font-display text-text-base mb-3 flex items-center gap-2">
            <Trophy size={20} className="text-primary" />
            {t('social.leaderboard')}
          </h2>

          {leaderboard.length === 0 ? (
            <Card padding="lg" className="text-center">
              <p className="text-text-secondary">
                {t('social.emptyLeaderboard')}
              </p>
            </Card>
          ) : (
            <Card padding="none" className="divide-y divide-border mb-6">
              {leaderboard.map((entry) => (
                <FullLeaderboardRow
                  key={entry.user_id}
                  entry={entry}
                  isMe={entry.user_id === user?.id}
                  isAdmin={isAdmin}
                  onRemove={() => setMemberToRemove(entry)}
                />
              ))}
            </Card>
          )}
        </>
      )}

      {/* ── Admin Settings Modal ──────────────────────── */}
      {activeGroup && (
        <AdminSettingsModal
          open={showAdminModal}
          group={activeGroup}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {/* ── Remove Member Confirmation ────────────────── */}
      <ConfirmDialog
        open={!!memberToRemove}
        title={t('social.admin.removeConfirmTitle')}
        message={
          lang === 'he'
            ? `להסיר את ${memberToRemove?.display_name ?? ''} מהקבוצה?`
            : `Remove ${memberToRemove?.display_name ?? ''} from the group?`
        }
        confirmLabel={t('social.admin.remove')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={removeLoading}
        onConfirm={handleRemoveMember}
        onCancel={() => setMemberToRemove(null)}
      />
    </AppShell>
  );
}

// ─── Leaderboard Row ────────────────────────────────────────────

function FullLeaderboardRow({
  entry,
  isMe,
  isAdmin,
  onRemove,
}: {
  entry: LeaderboardEntry;
  isMe: boolean;
  isAdmin: boolean;
  onRemove: () => void;
}) {
  const rankDisplay =
    entry.rank === 1 ? (
      <Crown size={20} className="text-yellow-500" />
    ) : entry.rank === 2 ? (
      <span className="text-base font-bold text-gray-400">🥈</span>
    ) : entry.rank === 3 ? (
      <span className="text-base font-bold text-amber-700">🥉</span>
    ) : (
      <span className="text-sm font-bold text-text-secondary">{entry.rank}</span>
    );

  return (
    <div
      className={[
        'flex items-center gap-3 px-4 py-3',
        isMe ? 'bg-primary/10' : '',
      ].join(' ')}
    >
      <div className="w-8 flex justify-center shrink-0">{rankDisplay}</div>

      <div className="flex-1 min-w-0">
        <p
          className={[
            'text-sm truncate',
            isMe ? 'font-bold text-primary' : 'font-medium text-text-base',
          ].join(' ')}
        >
          {entry.display_name}
          {isMe && ' ⭐'}
        </p>
        <p className="text-xs text-text-secondary flex items-center gap-1">
          {entry.current_level}
          <span className="mx-0.5">·</span>
          <Flame size={10} className="inline" /> {entry.streak_days}
          {entry.streak_days > 0
            ? (entry.streak_days === 1 ? ' day' : ' days')
            : ''}
        </p>
      </div>

      <div className="text-sm font-bold text-secondary shrink-0">
        {entry.total_xp.toLocaleString()} XP
      </div>

      {/* Admin remove button — don't show for self */}
      {isAdmin && !isMe && (
        <button
          onClick={onRemove}
          className="p-1.5 rounded-full hover:bg-error/15 transition-colors shrink-0"
          title="Remove member"
        >
          <Trash2 size={14} className="text-error/70 hover:text-error" />
        </button>
      )}
    </div>
  );
}
