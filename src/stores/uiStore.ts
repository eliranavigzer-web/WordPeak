/**
 * UI Store — global ephemeral UI state (toasts, modals, menus).
 *
 * Toast system: call `addToast(message, type, duration)` from anywhere.
 * Toasts auto-dismiss after `duration` ms (default 4 000).
 */

import { create } from 'zustand';
import type { UILanguage } from '@/types/database';

// ─── Types ────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  /** Auto-dismiss duration in ms. */
  duration: number;
  /** Timestamp when the toast was created (for animation). */
  createdAt: number;
}

interface UIState {
  /** Current UI language */
  language: UILanguage;
  /** Active toasts (newest last) */
  toasts: Toast[];
  /** Whether the mobile nav menu is open */
  mobileMenuOpen: boolean;

  setLanguage: (language: UILanguage) => void;
  addToast: (message: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
  setMobileMenuOpen: (open: boolean) => void;
}

// ─── Store ────────────────────────────────────────────────────────

let toastCounter = 0;

export const useUIStore = create<UIState>((set) => ({
  language: 'he',
  toasts: [],
  mobileMenuOpen: false,

  setLanguage: (language) => set({ language }),

  addToast: (message, type = 'info', duration = 4000) => {
    const id = `toast-${++toastCounter}`;
    const toast: Toast = { id, message, type, duration, createdAt: Date.now() };

    set((state) => ({
      toasts: [...state.toasts, toast],
    }));

    // Auto-remove after duration
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, duration);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
}));
