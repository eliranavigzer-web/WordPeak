/**
 * InstallPrompt — smart "Add to Home Screen" banner.
 *
 * - Android / Chrome: shows a prominent "Install WordPeak" button that fires
 *   the native `beforeinstallprompt`.
 * - iOS / Safari: shows step-by-step instructions with animated arrow.
 * - Hidden when app is already in standalone mode or user dismissed.
 *
 * Props:
 *  - variant: 'banner' (floating bottom) | 'inline' (embedded in page flow)
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Share, PlusSquare, Smartphone } from 'lucide-react';

import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from './Button';

interface InstallPromptProps {
  variant?: 'banner' | 'inline';
}

export function InstallPrompt({ variant = 'banner' }: InstallPromptProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'he' ? 'he' : 'en';
  const { platform, isStandalone, canPrompt, promptInstall, dismissed, dismiss } =
    usePWAInstall();
  const [installing, setInstalling] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Don't render if already installed or dismissed
  if (isStandalone || dismissed) return null;

  // On desktop without prompt event, nothing useful to show
  if (platform === 'desktop' && !canPrompt) return null;

  async function handleInstall() {
    setInstalling(true);
    await promptInstall();
    setInstalling(false);
  }

  // ── Shared content ──────────────────────────────────────────────

  const androidContent = (
    <div className="flex items-center gap-3">
      <div
        className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: 'var(--color-primary-light)' }}
      >
        <Download size={20} style={{ color: 'var(--color-primary)' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
          {lang === 'he' ? 'התקן את WordPeak' : 'Install WordPeak'}
        </p>
        <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
          {lang === 'he'
            ? 'גישה מהירה מהמסך הראשי'
            : 'Quick access from your home screen'}
        </p>
      </div>
      <Button
        variant="primary"
        size="sm"
        loading={installing}
        onClick={handleInstall}
      >
        <Download size={14} />
        <span className="ms-1">{lang === 'he' ? 'התקן' : 'Install'}</span>
      </Button>
    </div>
  );

  const iosContent = (
    <div>
      <div className="flex items-center gap-3">
        <div
          className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: 'var(--color-primary-light)' }}
        >
          <Smartphone size={20} style={{ color: 'var(--color-primary)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
            {lang === 'he' ? 'הוסף את WordPeak למסך הבית' : 'Add WordPeak to Home Screen'}
          </p>
          <button
            onClick={() => setShowIOSGuide(!showIOSGuide)}
            className="text-xs font-medium underline"
            style={{ color: 'var(--color-primary)' }}
          >
            {lang === 'he'
              ? (showIOSGuide ? 'הסתר הוראות' : 'הצג הוראות')
              : (showIOSGuide ? 'Hide instructions' : 'Show instructions')}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showIOSGuide && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div
              className="mt-3 p-3 rounded-lg space-y-3"
              style={{ backgroundColor: 'var(--color-bg)' }}
            >
              {/* Step 1 */}
              <div className="flex items-start gap-2">
                <span
                  className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-text-on-primary)',
                  }}
                >
                  1
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm" style={{ color: 'var(--color-text)' }}>
                    {lang === 'he' ? 'לחץ על כפתור' : 'Tap the'}
                  </span>
                  <Share size={16} style={{ color: 'var(--color-primary)' }} />
                  <span className="text-sm" style={{ color: 'var(--color-text)' }}>
                    {lang === 'he' ? '(שיתוף)' : '(Share) button'}
                  </span>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-2">
                <span
                  className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-text-on-primary)',
                  }}
                >
                  2
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm" style={{ color: 'var(--color-text)' }}>
                    {lang === 'he' ? 'בחר' : 'Select'}
                  </span>
                  <PlusSquare size={16} style={{ color: 'var(--color-primary)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                    {lang === 'he' ? '"הוסף למסך הבית"' : '"Add to Home Screen"'}
                  </span>
                </div>
              </div>

              {/* Animated arrow pointing down (toward Safari toolbar) */}
              <motion.div
                className="flex justify-center pt-1"
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  style={{ color: 'var(--color-primary)' }}
                >
                  <path
                    d="M12 4v14m0 0l-5-5m5 5l5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const content = platform === 'ios' ? iosContent : androidContent;

  // ── Layout wrappers ─────────────────────────────────────────────

  if (variant === 'inline') {
    return (
      <div
        className="rounded-xl p-4 relative"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <button
          onClick={dismiss}
          className="absolute top-2 end-2 p-1 rounded-full hover:bg-surface-hover transition-colors"
          aria-label={lang === 'he' ? 'סגור' : 'Close'}
        >
          <X size={14} style={{ color: 'var(--color-text-secondary)' }} />
        </button>
        {content}
      </div>
    );
  }

  // Banner (floating)
  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-md"
      >
        <div
          className="rounded-2xl p-4 shadow-lg relative"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}
        >
          <button
            onClick={dismiss}
            className="absolute top-2 end-2 p-1.5 rounded-full hover:bg-surface-hover transition-colors"
            aria-label={lang === 'he' ? 'סגור' : 'Close'}
          >
            <X size={14} style={{ color: 'var(--color-text-secondary)' }} />
          </button>
          {content}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
