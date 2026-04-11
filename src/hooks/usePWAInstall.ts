/**
 * usePWAInstall — detects platform, standalone mode, and manages
 * the `beforeinstallprompt` event for a smart "Add to Home Screen" flow.
 *
 * Returns:
 *  - platform: 'ios' | 'android' | 'desktop'
 *  - isStandalone: true when the app is already installed / running fullscreen
 *  - canPrompt: true when the native Chrome install prompt is available
 *  - promptInstall(): triggers the native install prompt (Android/Chrome only)
 *  - dismissed: true when user dismissed the banner this session
 *  - dismiss(): hide the banner for this session
 */

import { useState, useEffect, useCallback } from 'react';

/** Extend Window with the non-standard prompt event. */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type PWAPlatform = 'ios' | 'android' | 'desktop';

export interface PWAInstallState {
  platform: PWAPlatform;
  isStandalone: boolean;
  canPrompt: boolean;
  promptInstall: () => Promise<boolean>;
  dismissed: boolean;
  dismiss: () => void;
}

// ─── Platform detection ──────────────────────────────────────────

function detectPlatform(): PWAPlatform {
  const ua = navigator.userAgent || '';

  // iOS: iPhone, iPad, iPod (or iPad masquerading as Mac in iPadOS 13+)
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
  if (/Macintosh/.test(ua) && 'ontouchend' in document) return 'ios'; // iPadOS

  // Android
  if (/Android/.test(ua)) return 'android';

  return 'desktop';
}

function checkStandalone(): boolean {
  // Standard media query (Chrome, Edge, Samsung)
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  // iOS Safari
  if ('standalone' in navigator && (navigator as unknown as { standalone: boolean }).standalone) return true;
  return false;
}

// ─── Storage key for session dismiss ─────────────────────────────

const DISMISS_KEY = 'wordpeak_pwa_dismiss';

// ─── Hook ────────────────────────────────────────────────────────

export function usePWAInstall(): PWAInstallState {
  const [platform] = useState<PWAPlatform>(detectPlatform);
  const [isStandalone] = useState(checkStandalone);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Listen for the Chrome/Edge beforeinstallprompt event
  useEffect(() => {
    function handler(e: Event) {
      e.preventDefault(); // prevent mini-infobar
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener('beforeinstallprompt', handler);

    // Also listen for successful install
    function installed() {
      setDeferredPrompt(null);
    }
    window.addEventListener('appinstalled', installed);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    setDeferredPrompt(null); // one-shot
    return result.outcome === 'accepted';
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // sessionStorage unavailable — dismiss in-memory only
    }
  }, []);

  return {
    platform,
    isStandalone,
    canPrompt: !!deferredPrompt,
    promptInstall,
    dismissed,
    dismiss,
  };
}
