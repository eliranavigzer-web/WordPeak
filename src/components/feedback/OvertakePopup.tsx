/**
 * OvertakePopup — celebration when user overtakes a rival
 * in the family leaderboard. Shows confetti + "Send Tease"
 * WhatsApp button.
 */

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Zap, X, MessageCircle } from 'lucide-react';
import { useSocialStore, type OvertakeEvent } from '@/stores/socialStore';
import { buildOvertakeLink } from '@/utils/whatsapp';
import { ConfettiOverlay } from './ConfettiOverlay';

const AUTO_DISMISS_MS = 8000;

export function OvertakeManager() {
  const pendingOvertake = useSocialStore((s) => s.pendingOvertake);
  const dismissOvertake = useSocialStore((s) => s.dismissOvertake);

  return (
    <>
      <ConfettiOverlay fire={pendingOvertake !== null} />
      <AnimatePresence>
        {pendingOvertake && (
          <OvertakePopupInner
            event={pendingOvertake}
            onDismiss={dismissOvertake}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function OvertakePopupInner({
  event,
  onDismiss,
}: {
  event: OvertakeEvent;
  onDismiss: () => void;
}) {
  const { i18n } = useTranslation();
  const lang = (i18n.language === 'he' ? 'he' : 'en') as 'he' | 'en';

  useEffect(() => {
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const teaseLink = buildOvertakeLink({
    rivalName: event.overtakenName,
    rank: event.newRank,
    lang,
  });

  return (
    <motion.div
      initial={{ y: 300, opacity: 0, scale: 0.8 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: 300, opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      className="fixed inset-x-0 bottom-6 z-[9997] mx-auto max-w-sm px-4"
    >
      <div className="relative bg-surface border-2 border-secondary rounded-2xl shadow-2xl p-5">
        <div
          className="absolute top-0 inset-x-0 h-1 rounded-t-2xl"
          style={{ background: 'var(--gradient-main)' }}
        />

        <button
          onClick={onDismiss}
          className="absolute top-3 end-3 text-text-secondary hover:text-text-base"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-4">
          <motion.div
            initial={{ rotate: -15, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 400 }}
            className="flex items-center justify-center w-14 h-14 rounded-full bg-secondary shrink-0"
          >
            <Zap size={28} className="text-text-on-primary" />
          </motion.div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-secondary uppercase tracking-wider">
              {lang === 'he' ? 'עקיפה!' : 'Overtake!'}
            </p>
            <p className="text-sm font-bold text-text-base mt-0.5">
              {lang === 'he'
                ? `עברת את ${event.overtakenName}! 🏃‍♀️💨`
                : `You passed ${event.overtakenName}! 🏃‍♀️💨`}
            </p>
            <p className="text-xs text-text-secondary mt-0.5">
              {lang === 'he'
                ? `מקום ${event.newRank} בטבלה`
                : `Now #${event.newRank} on the board`}
            </p>
          </div>
        </div>

        {/* Send Tease button */}
        <a
          href={teaseLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full mt-4 py-2.5 rounded-lg text-white font-bold text-sm"
          style={{ backgroundColor: '#25D366' }}
          onClick={(e) => e.stopPropagation()}
        >
          <MessageCircle size={16} />
          {lang === 'he' ? 'שלח עקיצה בוואטסאפ' : 'Send Tease on WhatsApp'}
        </a>
      </div>
    </motion.div>
  );
}
