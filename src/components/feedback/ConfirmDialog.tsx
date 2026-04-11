/**
 * ConfirmDialog — a modal "Are you sure?" dialog.
 *
 * Used for destructive actions like removing members or deleting groups.
 * Styled with framer-motion for consistent kawaii/gaming feel.
 */

import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Use 'danger' for destructive actions. */
  variant?: 'danger' | 'default';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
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
            onClick={onCancel}
          />

          {/* Dialog */}
          <motion.div
            className="relative bg-surface rounded-2xl shadow-xl max-w-sm w-full p-6 z-10"
            initial={{ scale: 0.85, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          >
            <div className="flex flex-col items-center text-center">
              <div
                className={[
                  'w-12 h-12 rounded-full flex items-center justify-center mb-3',
                  variant === 'danger' ? 'bg-error/15' : 'bg-primary/15',
                ].join(' ')}
              >
                <AlertTriangle
                  size={24}
                  className={variant === 'danger' ? 'text-error' : 'text-primary'}
                />
              </div>

              <h3 className="text-lg font-bold font-display text-text-base mb-2">
                {title}
              </h3>

              <p className="text-sm text-text-secondary mb-6">
                {message}
              </p>

              <div className="flex gap-3 w-full">
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={onCancel}
                  disabled={loading}
                >
                  {cancelLabel}
                </Button>
                <Button
                  variant={variant === 'danger' ? 'secondary' : 'primary'}
                  fullWidth
                  loading={loading}
                  onClick={onConfirm}
                  className={
                    variant === 'danger'
                      ? 'bg-error hover:bg-error/90 text-white'
                      : ''
                  }
                >
                  {confirmLabel}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
