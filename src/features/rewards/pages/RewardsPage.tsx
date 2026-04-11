/**
 * RewardsPage — Achievements gallery + Claim Reward from Parents.
 *
 * Shows all available achievements (locked & unlocked), the user's
 * current streak/XP stats, and a "Claim Reward" button that opens
 * a modal with a WhatsApp share link.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Lock,
  Flame,
  Star,
  Gift,
  X,
  MessageCircle,
} from 'lucide-react';

import { AppShell } from '@/components/layout/AppShell';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { useProgressStore } from '@/stores/progressStore';
import { useGamificationStore } from '@/stores/gamificationStore';
import type { AchievementWithStatus } from '@/stores/gamificationStore';
import { buildClaimRewardLink, buildAchievementShareLink } from '@/utils/whatsapp';

/**
 * Share via Web Share API (works well on mobile — lets user pick contact).
 * Falls back to api.whatsapp.com/send which is more reliable than wa.me
 * on iOS when no phone number is specified.
 */
async function handleWhatsAppShare(_waLink: string, text: string) {
  // Try native share first — gives the best UX on mobile
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch {
      // User cancelled or share failed — fall through to WhatsApp link
    }
  }
  // Fallback: use api.whatsapp.com which handles no-number shares better than wa.me on iOS
  const fallbackUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
}

export default function RewardsPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'he' ? 'he' : 'en') as 'he' | 'en';
  const profile = useAuthStore((s) => s.profile);
  const currentStreak = useProgressStore((s) => s.currentStreak);
  const achievements = useGamificationStore((s) => s.achievements);

  const [showClaimModal, setShowClaimModal] = useState(false);
  const [selectedAchievement, setSelectedAchievement] =
    useState<AchievementWithStatus | null>(null);

  const xp = profile?.total_xp ?? 0;
  const streak = currentStreak || (profile?.streak_days ?? 0);
  const displayName = profile?.display_name ?? '';

  const earned = achievements.filter((a) => a.earned);
  const locked = achievements.filter((a) => !a.earned);

  // ── WhatsApp links ──────────────────────────────────
  const claimLink = buildClaimRewardLink({
    name: displayName,
    xp,
    streak,
    lang,
  });

  const achievementShareLink = selectedAchievement
    ? buildAchievementShareLink({
        name: displayName,
        xp,
        streak,
        lang,
        achievementTitle:
          lang === 'he'
            ? selectedAchievement.title_he
            : selectedAchievement.title_en,
      })
    : '';

  return (
    <AppShell>
      <h1 className="text-2xl font-bold font-display text-text-base mt-4 mb-2">
        {t('rewards.title')}
      </h1>

      {/* ── Stats summary ────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <Card padding="sm" className="text-center">
          <div className="text-2xl font-bold font-display text-secondary flex items-center justify-center gap-1">
            <Star size={18} />
            {xp.toLocaleString()}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {t('common.xp')}
          </div>
        </Card>
        <Card padding="sm" className="text-center">
          <div className="text-2xl font-bold font-display text-accent flex items-center justify-center gap-1">
            <Flame size={18} />
            {streak}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {t('dashboard.streak')}
          </div>
        </Card>
      </div>

      {/* ── Claim Reward CTA ─────────────────────────── */}
      {xp >= 20 ? (
        <Button
          fullWidth
          onClick={() => setShowClaimModal(true)}
          className="mb-6"
        >
          <Gift size={18} />
          <span className="ms-2">{t('rewards.claimReward')}</span>
        </Button>
      ) : (
        <Card padding="sm" className="mb-6 text-center opacity-70">
          <p className="text-sm text-text-secondary py-2">
            {lang === 'he'
              ? `🎁 השלימו לפחות שיעור אחד כדי לדרוש פרס מההורים!`
              : `🎁 Complete at least one lesson to claim a reward!`}
          </p>
        </Card>
      )}

      {/* ── Earned achievements ──────────────────────── */}
      {earned.length > 0 && (
        <>
          <h2 className="text-lg font-bold font-display text-text-base mb-3">
            {t('rewards.earned')} ({earned.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 mb-6">
            {earned.map((a) => (
              <AchievementCard
                key={a.id}
                achievement={a}
                lang={lang}
                onShare={() => setSelectedAchievement(a)}
              />
            ))}
          </div>
        </>
      )}

      {/* ── Locked achievements ──────────────────────── */}
      {locked.length > 0 && (
        <>
          <h2 className="text-lg font-bold font-display text-text-secondary mb-3">
            {lang === 'he' ? 'עוד לא הושגו' : 'Not Yet Earned'} ({locked.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 mb-6">
            {locked.map((a) => (
              <AchievementCard key={a.id} achievement={a} lang={lang} />
            ))}
          </div>
        </>
      )}

      {/* No achievements at all */}
      {achievements.length === 0 && (
        <Card padding="lg" className="text-center">
          <p className="text-text-secondary">
            {t('rewards.noAchievements')}
          </p>
        </Card>
      )}

      {/* ── Claim Reward Modal ───────────────────────── */}
      <AnimatePresence>
        {showClaimModal && (
          <ClaimRewardModal
            displayName={displayName}
            xp={xp}
            streak={streak}
            lang={lang}
            link={claimLink}
            onClose={() => setShowClaimModal(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Achievement Share Modal ───────────────────── */}
      <AnimatePresence>
        {selectedAchievement && (
          <ShareAchievementModal
            achievement={selectedAchievement}
            lang={lang}
            link={achievementShareLink}
            onClose={() => setSelectedAchievement(null)}
          />
        )}
      </AnimatePresence>
    </AppShell>
  );
}

// ─── Sub-components ─────────────────────────────────────────────

function AchievementCard({
  achievement,
  lang,
  onShare,
}: {
  achievement: AchievementWithStatus;
  lang: 'he' | 'en';
  onShare?: () => void;
}) {
  const title = lang === 'he' ? achievement.title_he : achievement.title_en;
  const description =
    lang === 'he' ? achievement.description_he : achievement.description_en;

  return (
    <Card
      padding="sm"
      className={achievement.earned ? '' : 'opacity-50'}
    >
      <CardBody className="flex items-center gap-3">
        <div
          className={[
            'flex items-center justify-center w-12 h-12 rounded-full shrink-0',
            achievement.earned ? '' : 'bg-surface-hover',
          ].join(' ')}
          style={
            achievement.earned
              ? { background: 'var(--gradient-main)' }
              : undefined
          }
        >
          {achievement.earned ? (
            <Trophy size={22} className="text-text-on-primary" />
          ) : (
            <Lock size={22} className="text-text-secondary" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-base truncate">
            {title}
          </p>
          <p className="text-xs text-text-secondary mt-0.5">{description}</p>
          {achievement.earned && achievement.xp_reward > 0 && (
            <p className="text-xs font-bold text-secondary mt-0.5">
              +{achievement.xp_reward} XP
            </p>
          )}
        </div>

        {achievement.earned && onShare && (
          <button
            onClick={onShare}
            className="shrink-0 p-2 rounded-full hover:bg-surface-hover transition-colors"
            aria-label="Share"
          >
            <MessageCircle size={18} className="text-primary" />
          </button>
        )}
      </CardBody>
    </Card>
  );
}

function ClaimRewardModal({
  displayName,
  xp,
  streak,
  lang,
  link,
  onClose,
}: {
  displayName: string;
  xp: number;
  streak: number;
  lang: 'he' | 'en';
  link: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="relative w-full max-w-sm bg-surface rounded-2xl shadow-2xl p-5 overflow-y-auto"
        style={{ maxHeight: '80dvh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 end-3 text-text-secondary hover:text-text-base z-10"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="text-center mb-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-2"
            style={{ background: 'var(--gradient-main)' }}
          >
            <Gift size={24} className="text-text-on-primary" />
          </div>
          <h2 className="text-base font-bold font-display text-text-base">
            {t('rewards.claimReward')}
          </h2>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="text-center p-2 rounded-lg bg-surface-hover">
            <div className="text-base font-bold text-secondary flex items-center justify-center gap-1">
              <Flame size={14} /> {streak}
            </div>
            <div className="text-xs text-text-secondary">
              {t('dashboard.streak')}
            </div>
          </div>
          <div className="text-center p-2 rounded-lg bg-surface-hover">
            <div className="text-base font-bold text-accent flex items-center justify-center gap-1">
              <Star size={14} /> {xp.toLocaleString()}
            </div>
            <div className="text-xs text-text-secondary">{t('common.xp')}</div>
          </div>
        </div>

        {/* Preview message */}
        <div className="text-xs text-text-secondary bg-surface-hover rounded-lg p-2.5 mb-3 whitespace-pre-line" dir={lang === 'he' ? 'rtl' : 'ltr'}>
          {lang === 'he'
            ? `היי! 🎉\nאני ${displayName} ואני לומד/ת אנגלית ב-EnglishApp!\nצברתי ${xp} נקודות ניסיון ורצף של ${streak} ימים! 🔥\nמגיע לי פרס? 🎁`
            : `Hey! 🎉\nI'm ${displayName} and I'm learning English on EnglishApp!\nI've earned ${xp} XP and a ${streak}-day streak! 🔥\nCan I get a reward? 🎁`}
        </div>

        {/* WhatsApp button */}
        <button
          onClick={() => handleWhatsAppShare(link, lang === 'he'
            ? `היי! 🎉\nאני ${displayName} ואני לומד/ת אנגלית ב-EnglishApp!\nצברתי ${xp} נקודות ניסיון ורצף של ${streak} ימים! 🔥\nמגיע לי פרס? 🎁`
            : `Hey! 🎉\nI'm ${displayName} and I'm learning English on EnglishApp!\nI've earned ${xp} XP and a ${streak}-day streak! 🔥\nCan I get a reward? 🎁`)}
          className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-white font-bold text-sm cursor-pointer"
          style={{ backgroundColor: '#25D366' }}
        >
          <MessageCircle size={18} />
          {t('rewards.shareWhatsApp')}
        </button>
      </motion.div>
    </motion.div>
  );
}

function ShareAchievementModal({
  achievement,
  lang,
  link,
  onClose,
}: {
  achievement: AchievementWithStatus;
  lang: 'he' | 'en';
  link: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const title = lang === 'he' ? achievement.title_he : achievement.title_en;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="relative w-full max-w-sm bg-surface rounded-2xl shadow-2xl p-6 text-center max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 end-4 text-text-secondary hover:text-text-base z-10"
        >
          <X size={20} />
        </button>

        <div
          className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-3"
          style={{ background: 'var(--gradient-main)' }}
        >
          <Trophy size={28} className="text-text-on-primary" />
        </div>

        <h2 className="text-lg font-bold font-display text-text-base mb-2">
          {title}
        </h2>
        <p className="text-sm text-text-secondary mb-4">
          {lang === 'he'
            ? 'שתפו את ההישג שלכם עם ההורים!'
            : 'Share your achievement with your parents!'}
        </p>

        <button
          onClick={() => {
            const shareText = lang === 'he'
              ? `היי! 🏆\nהשגתי הישג חדש ב-EnglishApp!\n${title}`
              : `Hey! 🏆\nI just unlocked: ${title} on EnglishApp!`;
            handleWhatsAppShare(link, shareText);
          }}
          className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg text-white font-bold text-base cursor-pointer"
          style={{ backgroundColor: '#25D366' }}
        >
          <MessageCircle size={20} />
          {t('rewards.shareWhatsApp')}
        </button>
      </motion.div>
    </motion.div>
  );
}
