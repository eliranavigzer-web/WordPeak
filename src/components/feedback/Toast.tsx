/**
 * ToastContainer — renders all active toasts from the UI store.
 *
 * Toasts slide in from the top, display for their configured duration,
 * and slide out when dismissed. Uses CSS transitions for smooth animation
 * without any external animation library.
 *
 * Position: fixed at the top of the viewport, centered, above all other
 * content (z-50). Safe-area-aware for notched devices.
 */

import { useEffect, useState } from 'react';
import { useUIStore, type Toast as ToastData, type ToastType } from '@/stores/uiStore';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

// ─── Toast icon & color mapping ──────────────────────────────────

interface ToastStyle {
  bg: string;
  border: string;
  icon: string;
  iconEl: React.ReactNode;
}

function getToastStyle(type: ToastType): ToastStyle {
  switch (type) {
    case 'success':
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/60',
        border: 'border-emerald-200 dark:border-emerald-800',
        icon: 'text-emerald-600',
        iconEl: <CheckCircle size={20} />,
      };
    case 'error':
      return {
        bg: 'bg-red-50 dark:bg-red-950/60',
        border: 'border-red-200 dark:border-red-800',
        icon: 'text-red-600',
        iconEl: <AlertCircle size={20} />,
      };
    case 'warning':
      return {
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        border: 'border-amber-200 dark:border-amber-800',
        icon: 'text-amber-600',
        iconEl: <AlertTriangle size={20} />,
      };
    case 'info':
    default:
      return {
        bg: 'bg-blue-50 dark:bg-blue-950/60',
        border: 'border-blue-200 dark:border-blue-800',
        icon: 'text-blue-600',
        iconEl: <Info size={20} />,
      };
  }
}

// ─── Single Toast ────────────────────────────────────────────────

interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [visible, setVisible] = useState(false);
  const style = getToastStyle(toast.type);

  // Trigger enter animation on mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Start exit animation before the store removes it
  useEffect(() => {
    const exitDelay = toast.duration - 300; // 300ms for exit animation
    if (exitDelay <= 0) return;

    const timer = setTimeout(() => setVisible(false), exitDelay);
    return () => clearTimeout(timer);
  }, [toast.duration]);

  return (
    <div
      role="alert"
      className={[
        // Layout
        'flex items-center gap-3 w-full max-w-sm',
        'px-4 py-3 rounded-lg border shadow-lg',
        // Colors
        style.bg,
        style.border,
        // Animation
        'transition-all duration-300 ease-out',
        visible
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 -translate-y-3',
      ].join(' ')}
    >
      {/* Icon */}
      <div className={`shrink-0 ${style.icon}`}>{style.iconEl}</div>

      {/* Message */}
      <p className="flex-1 text-sm font-medium text-text-base leading-snug">
        {toast.message}
      </p>

      {/* Dismiss button */}
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 p-1 rounded-md text-text-secondary hover:text-text-base hover:bg-black/5 transition-colors"
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </div>
  );
}

// ─── Toast Container ─────────────────────────────────────────────

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts);
  const removeToast = useUIStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className={[
        'fixed top-0 inset-x-0 z-50',
        'flex flex-col items-center gap-2',
        'pt-[env(safe-area-inset-top,16px)] px-4',
        'pointer-events-none',
      ].join(' ')}
      style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)' }}
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto w-full flex justify-center">
          <ToastItem toast={toast} onDismiss={removeToast} />
        </div>
      ))}
    </div>
  );
}
