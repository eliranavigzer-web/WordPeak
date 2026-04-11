/**
 * AdminSettingsModal — group admin management popup.
 *
 * Allows the group creator to:
 * - Rename the group
 * - Regenerate the join code
 * - Delete the group
 *
 * Uses framer-motion for consistent animation with the app.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pencil, RefreshCw, Trash2, Check } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { useSocialStore } from '@/stores/socialStore';
import type { Group } from '@/types/database';

interface AdminSettingsModalProps {
  open: boolean;
  group: Group;
  onClose: () => void;
}

export function AdminSettingsModal({
  open,
  group,
  onClose,
}: AdminSettingsModalProps) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'he' ? 'he' : 'en') as 'he' | 'en';

  const { updateGroupName, regenerateJoinCode, deleteGroup } = useSocialStore();

  // ── Rename state ──────────────────────────────────
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState(group.name);
  const [renameLoading, setRenameLoading] = useState(false);

  // ── Regen code state ──────────────────────────────
  const [regenLoading, setRegenLoading] = useState(false);
  const [regenDone, setRegenDone] = useState(false);

  // ── Delete confirm state ──────────────────────────
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  async function handleRename() {
    if (!newName.trim() || newName.trim() === group.name) {
      setEditing(false);
      return;
    }
    setRenameLoading(true);
    const ok = await updateGroupName(group.id, newName.trim());
    setRenameLoading(false);
    if (ok) {
      setEditing(false);
    }
  }

  async function handleRegenCode() {
    setRegenLoading(true);
    const code = await regenerateJoinCode(group.id);
    setRegenLoading(false);
    if (code) {
      setRegenDone(true);
      setTimeout(() => setRegenDone(false), 2000);
    }
  }

  async function handleDelete() {
    setDeleteLoading(true);
    const ok = await deleteGroup(group.id);
    setDeleteLoading(false);
    if (ok) {
      setShowDeleteConfirm(false);
      onClose();
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              className="relative bg-surface rounded-t-2xl sm:rounded-2xl shadow-xl w-full sm:max-w-md z-10 p-6"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold font-display text-text-base">
                  {t('social.admin.settings')}
                </h2>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full hover:bg-surface-hover transition-colors"
                >
                  <X size={20} className="text-text-secondary" />
                </button>
              </div>

              {/* ── Rename Group ──────────────────────── */}
              <div className="mb-5">
                <label className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2 block">
                  {t('social.admin.groupName')}
                </label>
                {editing ? (
                  <div className="flex gap-2">
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="flex-1"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename();
                        if (e.key === 'Escape') {
                          setEditing(false);
                          setNewName(group.name);
                        }
                      }}
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      loading={renameLoading}
                      onClick={handleRename}
                      disabled={!newName.trim()}
                    >
                      <Check size={16} />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-surface-hover rounded-lg px-3 py-2.5">
                    <span className="font-medium text-text-base">{group.name}</span>
                    <button
                      onClick={() => {
                        setNewName(group.name);
                        setEditing(true);
                      }}
                      className="p-1.5 rounded-full hover:bg-surface transition-colors"
                    >
                      <Pencil size={16} className="text-text-secondary" />
                    </button>
                  </div>
                )}
              </div>

              {/* ── Regenerate Join Code ──────────────── */}
              <div className="mb-5">
                <label className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2 block">
                  {t('social.admin.joinCode')}
                </label>
                <div className="flex items-center justify-between bg-surface-hover rounded-lg px-3 py-2.5">
                  <span className="font-bold font-display text-primary tracking-widest text-lg" dir="ltr">
                    {group.join_code}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={regenLoading}
                    onClick={handleRegenCode}
                  >
                    {regenDone ? (
                      <Check size={16} className="text-success" />
                    ) : (
                      <RefreshCw size={16} />
                    )}
                    <span className="ms-1">
                      {regenDone
                        ? (lang === 'he' ? 'חודש!' : 'Done!')
                        : t('social.admin.regenCode')}
                    </span>
                  </Button>
                </div>
              </div>

              {/* ── Danger Zone ───────────────────────── */}
              <div className="border-t border-border pt-5">
                <label className="text-xs font-medium text-error uppercase tracking-wider mb-3 block">
                  {t('social.admin.dangerZone')}
                </label>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowDeleteConfirm(true)}
                  className="border-error text-error hover:bg-error/10"
                >
                  <Trash2 size={16} />
                  <span className="ms-1">{t('social.admin.deleteGroup')}</span>
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={showDeleteConfirm}
        title={t('social.admin.deleteConfirmTitle')}
        message={t('social.admin.deleteConfirmMsg')}
        confirmLabel={t('social.admin.deleteGroup')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}
